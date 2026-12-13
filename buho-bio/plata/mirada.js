import * as T from 'three';
import { motor } from './vida.js';
import { suave } from '../modelo.js';
const clamp = T.MathUtils.clamp;
function parpado(ojo, arriba, metal, filo) {
    // Curved pairs of eyelids meet over the convex lens.
    const m = 64,
        n = 15,
        coords = new Float32Array(3 * (m + 1) * (n + 1)),
        faces = [];
    for (let j = 0; j < n; j++)
        for (let i = 0; i < m; i++) {
            const a = i + j * (m + 1),
                b = a + m + 1;
            if (arriba) faces.push(a, b, a + 1, b, b + 1, a + 1);
            else faces.push(a, a + 1, b, b, a + 1, b + 1);
        }
    const g = new T.BufferGeometry();
    g.setIndex(faces);
    g.setAttribute('position', new T.BufferAttribute(coords, 3));
    g.clearGroups();
    g.addGroup(0, (n - 1) * 6 * m, 0);
    g.addGroup((n - 1) * 6 * m, 6 * m, 1);
    const lid = new T.Mesh(g, [metal, filo]);
    lid.frustumCulled = false;
    ojo.add(lid);
    return (b) => {
        lid.visible = b > 0.001;
        if (!lid.visible) return;
        let k = 0;
        for (let j = 0; j <= n; j++)
            for (let i = 0; i <= m; i++) {
                const angle = Math.PI * (i / m - 0.5),
                    u = Math.sin(angle),
                    h = Math.cos(angle);
                const l = j === n ? 1 : (j / (n - 1)) * 0.961;
                const y = (arriba ? 1 : -1) * h * (1 - b * l * (arriba ? 1.155 : 0.849));
                coords[k++] = 0.178 * u;
                coords[k++] = 0.178 * y;
                coords[k++] = 0.084 + 0.067 * (1 - u * u - y * y);
            }
        g.attributes.position.needsUpdate = true;
        g.computeVertexNormals();
    };
}
export function animar(body, canvas) {
    const posar = motor(body),
        lids = [];
    const metal = new T.MeshStandardMaterial({ color: 0x334055, metalness: 0.84, roughness: 0.29, side: T.DoubleSide });
    const filo = new T.MeshStandardMaterial({ color: 0xdba252, metalness: 0.9, roughness: 0.26, side: T.DoubleSide });
    for (const q of [0, 1])
        for (const superior of [true, false])
            lids.push(parpado(body.getObjectByName('Lente' + q), superior, metal, filo));
    const lamps = new Map();
    body.traverse((o) => {
        if (!o.isMesh || !o.material.emissiveIntensity) return;
        const m = o.material;
        if (/^(Luz|Iris)/.test(m.name)) lamps.set(m, m.emissiveIntensity);
    });
    const cursor = { x: 0, y: 0, active: 0, held: false },
        focus = { x: 0, y: 0 };
    let yaw = 0,
        pitch = 0,
        roll = 0,
        time = 0,
        gearTime = 0,
        blinkAt = 2.75,
        blink = 0,
        twitch = 0,
        twitchAt = 3.9,
        offset = 0;
    const mira = (x, y, held = true) => {
        const dx = clamp(x, -1, 1),
            dy = clamp(y, -1, 1);
        cursor.active = 1;
        cursor.x = dx;
        cursor.y = dy;
        cursor.held = held;
    };
    canvas.addEventListener('pointermove', (e) => {
        if (e.buttons || e.pointerType === 'touch') return;
        const r = canvas.getBoundingClientRect();
        mira((2 * (e.clientX - r.left)) / r.width - 1, (2 * (e.clientY - r.top)) / r.height - 1);
    });
    canvas.addEventListener('pointerleave', () => {
        cursor.active = 0;
    });
    canvas.addEventListener('pointerdown', (e) => {
        if (e.pointerType === 'touch') mira((2 * e.clientX) / innerWidth - 1, (2 * e.clientY) / innerHeight - 1, false);
    });
    const update = (dt, a, camYaw, camEl, night, detail, tracking, pet) => {
        time += dt;
        gearTime += dt * (1 + 0.26 * a + 0.36 * cursor.active);
        const damp = (x, y, k) => T.MathUtils.damp(x, y, k, dt);
        if (!cursor.held) cursor.active = Math.max(0, cursor.active - dt * 0.38);
        if (time > twitchAt) {
            twitch = (Math.random() > 0.5 ? -1 : 1) * (0.055 + Math.random() * 0.061);
            twitchAt = time + 3 + Math.random() * 4;
            offset = time;
        }
        const idle = twitch * Math.sin(Math.PI * suave((time - offset) / 2.1)) * (1 - cursor.active);
        const amount = suave(cursor.active * 3) * tracking * (1 - 0.89 * pet.k);
        focus.x = damp(focus.x, cursor.x * amount, 17);
        focus.y = damp(focus.y, cursor.y * amount, 17);
        const target = clamp(camYaw, -2.15, 2.15) * (1 - suave((Math.abs(camYaw) - 2.42) / 0.72));
        yaw = damp(yaw, clamp(target * (detail ? 0.22 : 0.8) + focus.x * 0.47 + idle, -2.28, 2.28), 7.7);
        pitch = damp(pitch, clamp(-camEl * 0.44 + focus.y * 0.22 + idle * 0.44, -0.275, 0.238), 7);
        roll = damp(roll, -0.055 * focus.x + idle * 0.92, 4);
        if (pet.active) {
            blinkAt = time + 2.5;
            blink = 0;
        } else if (time >= blinkAt) {
            blink = 0.218;
            blinkAt = time + 3.4 + Math.random() * 3.6;
        }
        blink = Math.max(0, blink - dt);
        const aperture = blink > 0 ? Math.sin(Math.PI * (blink / 0.218)) ** 1.42 : 0;
        for (const lid of lids) lid(Math.max(pet.k, aperture));
        posar({
            a,
            yaw: yaw + pet.k * pet.tilt * 0.1,
            pitch: pitch + pet.k * (0.127 + 0.02 * pet.breath),
            roll: roll + pet.k * (-0.125 * pet.tilt + 0.037 * pet.breath),
            t: time,
            phase: gearTime,
            gazeX: focus.x,
            gazeY: focus.y,
            night,
            boost: amount,
            caricia: pet.k,
        });
        const pulse = (0.5 + 0.5 * Math.cos(time * 3.72)) ** 4;
        for (const [m, base] of lamps) {
            m.emissiveIntensity =
                base *
                (m.name.startsWith('Iris')
                    ? (0.75 + night * 0.73 + 0.15 * amount) * (1 - pet.k)
                    : 0.58 + 0.55 * night + 0.62 * pulse + 0.28 * a + 0.46 * pet.k);
        }
    };
    return { mira, update };
}
