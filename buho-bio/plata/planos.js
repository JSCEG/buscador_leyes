import * as T from 'three';
import { LIBRO, PARTES } from '../modelo.js';
import { montarSenal } from './senal.js';

// Probar al presionar, antes de que la mirada alcance el puntero y desplace las pupilas.
export function detectorOjos(body) {
    const lentes = [body.getObjectByName('Lente0'), body.getObjectByName('Lente1')];
    const center = new T.Vector3(),
        normal = new T.Vector3();
    return (ray) =>
        lentes.some((eye) => {
            eye.updateWorldMatrix(true, false);
            normal.set(0, 0, 1).transformDirection(eye.matrixWorld);
            if (normal.dot(ray.direction) > -0.18) return false;
            center.set(0, 0, 0.109).applyMatrix4(eye.matrixWorld);
            return ray.distanceSqToPoint(center) < 0.27 ** 2;
        });
}

// El diámetro es el campo visible del objetivo en unidades del GLB.
const planos = {
    buscar: ['ojos', [0, 1.4, 0.46], 3, 4, 2.47],
    acervo: ['libro', [0, -1.93, 0.42], -11, 17, 3.54],
    cronologia: ['columna', [0, -0.02, -0.41], 169, 10, 2.54],
    permisos: ['garras', [0.23, -1.48, 0.38], 23, 11, 1.92],
    polos: ['alas', [0, 0.2, 0], 0, 5, 0],
    analisis: ['cara', [0, 1.32, 0.34], -46, 9, 2.85],
    aprende: ['nucleo', [0, 0.01, 0.62], 12, 5, 1.76],
    calculadora: ['alas', [0.94, 0.08, 0.14], 58, 6, 1.53],
};
export function montarPlanos({ canvas, cam, body, books, ctrl, tell, home, flight, look }) {
    const doc = document.body,
        ray = new T.Raycaster(),
        mouse = new T.Vector2(),
        objetivos = {},
        eyeHit = detectorOjos(body);
    const view = document.createElement('div');
    view.className = 'lente-guia';
    view.setAttribute('aria-hidden', 'true');
    const marcas = Array.from(
        { length: 120 },
        (_, i) =>
            '<path transform="rotate(' +
            i * 3 +
            ' 250 250)" d="M250 5v' +
            (i % 10 === 0 ? 11 : i % 5 === 0 ? 7 : 3) +
            '"/>',
    ).join('');
    view.innerHTML =
        '<svg viewBox="0 0 500 500" fill="none" stroke="currentColor" stroke-width="1"><circle cx="250" cy="250" r="232" opacity=".4"/><g opacity=".59">' +
        marcas +
        '</g><path d="M250 4v14M250 482v14M4 250h14M482 250h14" stroke-width="2"/></svg>';
    canvas.before(view);
    // Puntos locales del modelo de plata. La posición de cámara de cada plano es
    // distinta del centro de la pieza, en especial al desplegar las alas.
    const senal = montarSenal(canvas);
    const point = new T.Vector3();
    const anchors = {
        buscar: [body.getObjectByName('Lente1'), -0.135, 0.035, 0.109],
        acervo: [books.children[0], -0.98, 0, LIBRO.ancho / 2],
        cronologia: [body.getObjectByName('Torax'), 0, 0.01, -0.53],
        permisos: [body.getObjectByName('Pata0'), 0.13, -0.78, 0.34],
        polos: [body.getObjectByName('Pluma3_4_1'), 0, 0.65, 0.06],
        analisis: [body.getObjectByName('Cuello'), -0.09, 0.54, 0.82],
        aprende: [body.getObjectByName('Anillo'), 0, 0, 0.106],
        calculadora: [body.getObjectByName('Rueda0_0'), 0, 0, 0.055],
    };
    let width, height, centerY, radius;
    ctrl.enableZoom = false;
    ctrl.enablePan = false;
    let current = null,
        held = false,
        down = null,
        clipped = false;
    for (const [key, [part, xyz, yaw, pitch, diameter]] of Object.entries(planos)) {
        const anchor = PARTES.find((p) => p.parte === part);
        if (!anchor) throw new Error('Falta ancla ' + part);
        objetivos[key] = diameter
            ? { center: new T.Vector3(...xyz), yaw: (yaw * Math.PI) / 180, pitch: (pitch * Math.PI) / 180, zoom: 1 }
            : flight;
    }
    const updateFrame = (w, h, top, bottom) => {
        const dia = Math.min(w * 0.92, (bottom - top) * 0.91);
        const cy = (bottom + top) * 0.5;
        width = w;
        height = h;
        centerY = cy;
        radius = dia / 2 - 3;
        doc.style.setProperty('--centro', cy + 'px');
        doc.style.setProperty('--diametro', dia + 'px');
        for (const key of Object.keys(planos)) {
            const diameter = planos[key][4];
            if (diameter) objetivos[key].zoom = (Math.max(5.37 / (bottom - top), 3.43 / w) * dia) / diameter;
        }
        if (current && current !== 'polos') return objetivos[current];
    };
    const show = (key, lock = false, immediate = false) => {
        if (key && !Object.hasOwn(objetivos, key)) return;
        if (current === key && !held && !lock && !immediate) return;
        if (current !== key) senal.hide();
        current = key;
        held = lock;
        // Mantener el borde circular hasta que el plano general quepa de nuevo.
        if (key && key !== 'polos') {
            clipped = true;
            doc.classList.add('con-lente');
        }
        doc.classList.toggle('en-guia', lock);
        doc.classList.toggle('con-destino', !!key);
        const pose = objetivos[key] || home;
        const diff = pose.yaw - ctrl.getAzimuthalAngle();
        const arc = Math.abs(Math.atan2(Math.sin(diff), Math.cos(diff)));
        look(key, pose, immediate ? 1 : lock ? Math.min(1450, 820 + arc * 255) : Math.min(950, 540 + arc * 155));
    };
    function interrupt() {
        if (held) tell({ type: 'guia-pausar' });
    }
    function manual() {
        interrupt();
        current = null;
        doc.classList.remove('con-destino');
        senal.hide();
    }
    function render() {
        if (clipped && (!current || current === 'polos') && cam.zoom <= 1.06) {
            clipped = false;
            doc.classList.remove('con-lente');
        }
        if (!current) return;
        // No señalar la cara opuesta durante el giro ni lo que queda fuera de la lente.
        if (Math.cos(ctrl.getAzimuthalAngle() - objetivos[current].yaw) < 0.35) return senal.hide();
        const [piece, x, y, z] = anchors[current];
        if (!piece) return senal.hide();
        point.set(x, y, z).applyMatrix4(piece.matrixWorld).project(cam);
        const px = (point.x + 1) * width / 2;
        const py = (1 - point.y) * height / 2;
        if (Math.abs(point.z) > 1 || px < 8 || px > width - 8 || Math.abs(py - centerY) > radius ||
            (clipped && Math.hypot(px - width / 2, py - centerY) > radius)) return senal.hide();
        senal.draw(px, py);
    }
    function pet() {
        interrupt();
        if (held && current && !['buscar', 'analisis', 'polos'].includes(current)) {
            tell({ type: 'guia-elegir', key: 'buscar' });
        }
    }
    const message = (d) => {
        if (d.type === 'guia-etiqueta') {
            senal.start(d.x, d.y, d.edge);
            render();
        }
        if (d.type === 'guia-plano') show(d.key || null, !!d.tour, !!d.still);
        if (d.type === 'buho-elegir' && !held && !doc.classList.contains('sin-movimiento')) {
            show(d.seccion);
            tell({ type: 'guia-vista', key: d.seccion });
        }
        if (d.type === 'guia-reposo' && !held && current) show(null);
    };
    function apuntar(e) {
        const box = canvas.getBoundingClientRect();
        mouse.set(((e.clientX - box.left) * 2) / box.width - 1, 1 - ((e.clientY - box.top) * 2) / box.height);
        ray.setFromCamera(mouse, cam);
    }
    // La pieza enfocada abre su sección. Tocar otra conserva la exploración del modelo.
    function elegir(key) {
        if (current === key) tell({ type: 'buho-ir', seccion: key });
        else tell({ type: 'guia-elegir', key });
    }
    canvas.addEventListener('pointerdown', (e) => {
        if (e.button || !e.isPrimary || e.defaultPrevented) {
            down = null;
            return;
        }
        apuntar(e);
        down = [e.pointerId, e.clientX, e.clientY, eyeHit(ray.ray), senal.hit(e) ? current : null];
    });
    canvas.addEventListener('pointercancel', () => (down = null));
    canvas.addEventListener('pointermove', (e) => {
        // OrbitControls también dispara "start" al tocar una pieza sin arrastrarla.
        if (down && Math.hypot(e.clientX - down[1], e.clientY - down[2]) > 6) {
            down = null;
            interrupt();
        }
    });
    canvas.addEventListener('pointerup', (e) => {
        const start = down;
        down = null;
        if (!start || e.pointerId !== start[0] || Math.hypot(e.clientX - start[1], e.clientY - start[2]) > 6) return;
        if (start[4]) {
            if (start[4] === current) elegir(current);
            return;
        }
        apuntar(e);
        if (start[3] || eyeHit(ray.ray)) {
            elegir('buscar');
            return;
        }
        const hit = ray
            .intersectObjects([body, books], true)
            .find(({ object: o }) => o.isMesh && o.visible && o.material.visible !== false);
        if (!hit) return;
        let key;
        for (let o = hit.object; o; o = o.parent) {
            if (o === books) {
                key = 'acervo';
                break;
            }
            if (/^(Lente|Pupila)/.test(o.name)) {
                key = 'buscar';
                break;
            }
            if (/^Pata/.test(o.name)) {
                key = 'permisos';
                break;
            }
            if (/^(Rueda|Tren|Casquillo)/.test(o.name)) {
                key = 'calculadora';
                break;
            }
            if (/^(Ala|Hombro|Pluma|Brazo)/.test(o.name)) {
                key = 'polos';
                break;
            }
            if (o.name === 'Cuello') {
                key = 'analisis';
                break;
            }
        }
        key ??=
            hit.point.z < -0.1
                ? 'cronologia'
                : hit.point.y > 0.8
                  ? 'analisis'
                  : hit.point.y < -1.12
                    ? 'permisos'
                    : 'aprende';
        elegir(key);
    });
    window.addEventListener(
        'keydown',
        (e) => {
            if (e.altKey || e.metaKey || e.ctrlKey || !held) return;
            if (['ArrowLeft', 'ArrowRight', 'Escape'].includes(e.key)) {
                e.preventDefault();
                e.stopImmediatePropagation();
                tell({ type: 'guia-tecla', key: e.key });
            }
        },
        true,
    );
    return {
        updateFrame,
        message,
        interrupt,
        manual,
        render,
        pet,
        eyeHit,
        get focused() {
            return !!current;
        },
    };
}
