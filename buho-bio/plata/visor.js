import { gunzipSync } from 'three/addons/libs/fflate.module.js';
import * as T from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { animar } from './mirada.js';
import { grabarAlas } from './grabado.js';
import { satinada } from './luz-dia.js';
import { caricia } from './caricia.js';
import { montarPlanos } from './planos.js';
import { construirLibros } from '../libros.js';
import { suave } from '../modelo.js';
const $ = (selector) => document.querySelector(selector);
const V = T.Vector3;
const query = new URLSearchParams(location.search),
    embedded = query.get('modo') === 'portada' && window !== parent;
const integrado = embedded && query.has('inicio');
document.body.classList.toggle('integrado', integrado);
const tell = (data) => {
    if (embedded) parent.postMessage(data, location.origin);
};
document.body.classList.toggle('inapp', embedded);
let dark = query.get('tema') !== 'claro';
document.body.classList.toggle('day', !dark);
if (!embedded) $('#poster').src = '/img/buho-plata-' + (dark ? 'oscuro' : 'claro') + '.webp';
async function readModel() {
    let bytes;
    if (window.buhoOffline) {
        const raw = atob(window.buhoOffline),
            data = new Uint8Array(raw.length);
        for (let i = 0; i < raw.length; i++) data[i] = raw.charCodeAt(i);
        const stream = new Blob([data]).stream().pipeThrough(new DecompressionStream('gzip'));
        bytes = await new Response(stream).arrayBuffer();
        window.buhoOffline = null;
    } else {
        const response = await fetch('vivo.bin');
        if (!response.ok) throw new Error('No se pudo cargar el modelo');
        bytes =
            'DecompressionStream' in window
                ? await new Response(response.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()
                : gunzipSync(new Uint8Array(await response.arrayBuffer())).buffer;
    }
    return (await new GLTFLoader().parseAsync(bytes, '')).scene;
}
async function display() {
    const scene = new T.Scene(),
        cam = new T.OrthographicCamera(-3, 3, 3, -3, 0.05, 80);
    const renderer = new T.WebGLRenderer({ alpha: true, antialias: true, powerPreference: 'high-performance' });
    renderer.toneMapping = T.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 0.94;
    const canvas = renderer.domElement;
    canvas.tabIndex = 0;
    canvas.setAttribute('aria-label', 'Búho de plata en 3D. Acaricia su frente o pulsa la barra espaciadora.');
    canvas.setAttribute('aria-keyshortcuts', 'Space');
    $('#model').appendChild(canvas);
    const pm = new T.PMREMGenerator(renderer),
        env = new RoomEnvironment();
    scene.environment = pm.fromScene(env, 0.042).texture;
    scene.environmentIntensity = 0.39;
    env.dispose();
    pm.dispose();
    const light = (x, y, z, color, intensity) => {
        const sun = new T.DirectionalLight(color, intensity);
        sun.position.set(x, y, z);
        scene.add(sun);
    };
    light(-5, 7, 5, 0xfff3e0, 1.38);
    light(4, 3, 4, 0xb4d9ff, 0.68);
    light(2, 3, -4, 0xffdbac, 2.6);
    light(-3, 2, -4, 0xadcfff, 1.8);
    const body = await readModel(),
        life = animar(body, canvas);
    grabarAlas(body);
    body.traverse((o) => {
        if (!o.isMesh || Array.isArray(o.material)) return;
        const m = o.material;
        if (m.name.startsWith('Material_')) o.visible = false;
        if (m.map) m.map.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
    });
    scene.add(body);
    const acabado = satinada(scene, body);
    let soft = query.get('suave') !== '0';
    // Keep a little more steel at night, with diffuse light in the wing and breast joints.
    const finish = () => soft ? (dark ? 0.7 : 1) : 0;
    let blend = finish();
    const books = construirLibros({}, { movil: innerWidth < 480 });
    const sheets = [];
    books.raiz.traverse((o) => {
        if (!o.isMesh) return;
        const m = o.material;
        if (m.map?.isCanvasTexture && o.geometry.type === 'PlaneGeometry') {
            m.envMapIntensity = 0.24;
            m.color.setRGB(0.65, 0.65, 0.65);
            sheets.push(m);
        } else {
            m.envMapIntensity = 0.21;
            if (m.clearcoat !== undefined) m.clearcoat = 0.07;
        }
    });
    scene.add(books.raiz);
    function bindBooks(night) {
        books.ponerTema(night);
        for (const m of sheets) m.color.setScalar(night ? 0.94 : 0.58);
    }
    const shadow = document.createElement('canvas');
    shadow.width = shadow.height = 256;
    const ctx = shadow.getContext('2d'),
        g = ctx.createRadialGradient(128, 128, 0, 128, 128, 126);
    for (const [s, o] of [
        [0, 0.94],
        [0.45, 0.81],
        [0.64, 0.5],
        [0.8, 0.16],
        [1, 0],
    ])
        g.addColorStop(s, 'rgba(0,4,12,' + o + ')');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 256, 256);
    const plane = new T.Mesh(
        new T.PlaneGeometry(4.7, 3.6),
        new T.MeshBasicMaterial({ map: new T.CanvasTexture(shadow), transparent: true, depthWrite: false }),
    );
    plane.position.y = -2.364;
    plane.rotation.x = -Math.PI / 2;
    scene.add(plane);
    const sombraLibro = plane.clone();
    sombraLibro.material = plane.material.clone();
    sombraLibro.position.set(0, -1.698, 0.235);
    sombraLibro.scale.set(0.45, 0.28, 1);
    scene.add(sombraLibro);
    const ctrl = new OrbitControls(cam, canvas);
    ctrl.minZoom = 0.62;
    ctrl.maxZoom = 10;
    ctrl.autoRotateSpeed = 1.6;
    ctrl.minPolarAngle = 0.03;
    ctrl.maxPolarAngle = Math.PI - 0.03;
    ctrl.enableDamping = false;
    ctrl.zoomSpeed = 0.92;
    const foot = $('footer'),
        home = $('#home'),
        spin = $('#spin');
    const positions = {
        home: { center: new V(0, -0.023, 0), yaw: 0.36, pitch: 0.158, zoom: 1 },
        flight: { center: new V(0, 0.2, 0), yaw: 0.001, pitch: 0.078, zoom: 1 },
        eyes: { center: new V(0, 1.41, 0.43), yaw: 0.09, pitch: 0.048, zoom: 2.12 },
        detail: { center: new V(0.95, 0.012, 0.26), yaw: 1.1, pitch: 0.135, zoom: 4.26 },
    };
    let motion,
        active = 'home',
        raf = 0,
        last = 0;
    const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
    let paused = reduced,
        visible = true,
        playhead = 0,
        open = 0,
        transition = null,
        tracking = 1,
        level = dark ? 1 : 0;
    const wings = $('#wings'),
        pause = $('#pause');
    const ruta =
        integrado && query.has('ruta')
            ? montarPlanos({
                  canvas,
                  cam,
                  body,
                  books: books.raiz,
                  ctrl,
                  tell,
                  home: positions.home,
                  flight: positions.flight,
                  look(key, pose, ms) {
                      intro = false;
                      rotate(false);
                      select(key || 'home');
                      const extend = key === 'polos';
                      if (extend || open || transition) deploy(extend, false);
                      move(pose, ms);
                  },
              })
            : null;
    const petFrame = caricia(
        body,
        cam,
        canvas,
        () => {
            intro = false;
            ruta?.pet();
            if (ctrl.autoRotate) rotate(false);
            request();
        },
        ruta?.eyeHit,
    );
    function theme(night) {
        dark = night;
        document.body.classList.toggle('day', !night);
        bindBooks(night);
        pressed($('#day'), !night);
        pressed($('#night'), night);
        $('#app').href = '/?tema=' + (night ? 'oscuro' : 'claro');
        if (location.protocol === 'file:') $('#app').hidden = true;
        if (paused) level = night ? 1 : 0;
        request();
    }
    $('#day').onclick = () => theme(false);
    $('#night').onclick = () => theme(true);
    function setPaused(p) {
        paused = p;
        pause.setAttribute('aria-label', p ? 'Reanudar movimiento' : 'Pausar movimiento');
        pause.title = pause.getAttribute('aria-label');
        pressed(pause, p);
        if (ruta) document.body.classList.toggle('sin-movimiento', p);
        if (p) rotate(false);
        request();
    }
    pause.onclick = () => {
        ruta?.interrupt();
        setPaused(!paused);
    };
    const showWings = (v) => {
        pressed(wings, v);
        wings.querySelector('span').textContent = v ? 'Cerrar alas' : 'Abrir alas';
        tell({ type: 'plata-alas', abiertas: v });
    };
    let intro = !reduced,
        hold = query.get('alas') === '1';
    function deploy(v, manual = true) {
        if (manual) {
            intro = false;
            ruta?.manual();
        }
        const instant = reduced || (ruta && paused);
        transition = {
            start: open,
            end: v ? 1 : 0,
            elapsed: 0,
            duration: instant ? 0.001 : Math.max(0.38, (v ? 1.75 : 1.5) * Math.abs((v ? 1 : 0) - open)),
        };
        showWings(v);
        if (manual) {
            rotate(false);
            select('home');
            move(v ? positions.flight : positions.home, 850);
        }
        request();
    }
    const toggleWings = () => deploy(wings.getAttribute('aria-pressed') !== 'true');
    wings.onclick = toggleWings;
    document.addEventListener('visibilitychange', () => {
        last = 0;
        request();
    });
    window.addEventListener('message', (e) => {
        if (!embedded || e.source !== parent || e.origin !== location.origin) return;
        const d = e.data || {};
        if (d.type === 'luz-dia') {
            soft = d.suave;
            theme(d.noche);
        }
        if (d.type === 'buho-visible') {
            visible = d.visible;
            last = 0;
            if (visible) request();
        }
        if (d.type === 'buho-tema') theme(d.tema === 'oscuro');
        if (d.type === 'plata-mouse') life.mira(d.x, d.y);
        if (d.type === 'plata-alas') toggleWings();
        if (ruta) {
            ruta.message(d);
            return;
        }
        if (d.type === 'buho-elegir' && d.seccion === 'polos') deploy(true);
        if (d.type === 'buho-elegir' && d.seccion === 'buscar') go('eyes');
    });
    function paint() {
        document.body.classList.toggle('zoomed', cam.zoom > 1.19);
        document.body.classList.toggle('spread', open > 0.35);
        renderer.render(scene, cam);
        // Proyectar con las matrices actualizadas por el render de este mismo fotograma.
        ruta?.render();
    }
    function request() {
        if (!raf && visible && !document.hidden) raf = requestAnimationFrame(frame);
    }
    function frame(ts) {
        raf = 0;
        if (!visible || document.hidden) return;
        const dt = last ? Math.min(0.1, (ts - last) / 1000) : 0.016;
        last = ts;
        if (!paused) playhead += dt;
        if (intro && playhead > 0.74 && wings.getAttribute('aria-pressed') === 'false' && playhead < 2) {
            deploy(true, false);
            move(positions.flight, 1350);
        }
        if (intro && playhead > 5.9) {
            intro = false;
            if (!hold) {
                deploy(false, false);
                move(positions.home, 1600);
            }
        }
        if (transition) {
            transition.elapsed += dt;
            const k = Math.min(1, transition.elapsed / transition.duration);
            open = T.MathUtils.lerp(transition.start, transition.end, suave(k));
            if (k >= 1) transition = null;
            fit();
        }
        if (motion) {
            const a = motion,
                t = Math.min(1, (ts - a.start) / a.ms),
                k = t * t * (3 - 2 * t);
            ctrl.target.lerpVectors(a.target, a.dest.center, k);
            const angle = T.MathUtils.lerp(a.yaw, a.yaw + a.delta, k),
                pitch = T.MathUtils.lerp(a.pitch, a.dest.pitch, k);
            cam.position.setFromSphericalCoords(14, Math.PI / 2 - pitch, angle).add(ctrl.target);
            cam.zoom = Math.exp(T.MathUtils.lerp(Math.log(a.zoom), Math.log(a.dest.zoom), k));
            cam.updateProjectionMatrix();
            if (t >= 1) motion = null;
        }
        ctrl.update(dt);
        level = T.MathUtils.damp(level, dark ? 1 : 0, 7, dt);
        scene.environmentIntensity = 0.51 - 0.045 * level;
        const goal = finish();
        blend = paused ? goal : T.MathUtils.damp(blend, goal, 10, dt);
        if (Math.abs(goal - blend) < 0.001) blend = goal;
        acabado(blend);
        renderer.toneMappingExposure = 1.03 - 0.095 * level - 0.087 * blend;
        plane.material.opacity = 0.37 - 0.09 * level;
        sombraLibro.material.opacity = (0.36 - 0.205 * open) * (1 - 0.36 * level);
        const pet = petFrame(dt, reduced);
        life.update(
            paused ? 0 : dt,
            open,
            ctrl.getAzimuthalAngle(),
            Math.PI / 2 - ctrl.getPolarAngle(),
            level,
            active === 'detail' || active === 'analisis',
            ruta?.focused ? 0.14 : tracking,
            pet,
        );
        paint();
        if (!paused || transition || motion || ctrl.autoRotate || pet.active) request();
    }
    function pressed(node, v) {
        node.setAttribute('aria-pressed', String(v));
    }
    function rotate(enabled) {
        ctrl.autoRotate = enabled;
        pressed(spin, enabled);
        request();
    }
    function select(name) {
        active = name;
        for (const id of ['eyes', 'detail']) pressed($('#' + id), id === active);
    }
    function move(dest, ms = 700) {
        const yaw = ctrl.getAzimuthalAngle();
        motion = {
            start: performance.now(),
            ms: reduced || (ruta && paused) ? 1 : ms,
            dest,
            target: ctrl.target.clone(),
            yaw,
            delta: Math.atan2(Math.sin(dest.yaw - yaw), Math.cos(dest.yaw - yaw)),
            pitch: Math.PI / 2 - ctrl.getPolarAngle(),
            zoom: cam.zoom,
        };
        request();
    }
    function go(name) {
        rotate(false);
        intro = false;
        if (open || transition) deploy(false, false);
        select(name === active ? 'home' : name);
        move(positions[active]);
    }
    function zoom(factor) {
        const zoom = T.MathUtils.clamp((motion?.dest.zoom ?? cam.zoom) * factor, ctrl.minZoom, ctrl.maxZoom);
        move(
            {
                center: ctrl.target.clone(),
                yaw: ctrl.getAzimuthalAngle(),
                pitch: Math.PI / 2 - ctrl.getPolarAngle(),
                zoom,
            },
            190,
        );
    }
    for (const name of ['home', 'eyes', 'detail']) $('#' + name).onclick = () => go(name);
    $('#plus').onclick = () => zoom(1.32);
    $('#minus').onclick = () => zoom(1 / 1.32);
    spin.onclick = () => {
        intro = false;
        motion = null;
        rotate(!ctrl.autoRotate);
    };
    ctrl.addEventListener('start', () => {
        tracking = 0;
        intro = false;
        motion = null;
        rotate(false);
    });
    ctrl.addEventListener('end', () => {
        tracking = 1;
    });
    ctrl.addEventListener('change', request);
    window.addEventListener('keydown', (e) => {
        if (e.ctrlKey || e.metaKey || e.altKey) return;
        if (e.key === 'Escape' || e.key === 'Home') go('home');
        if (e.key === '+' || e.key === '=') zoom(1.32);
        if (e.key === '-') zoom(1 / 1.32);
        if (e.key.toLowerCase() === 'a' && !e.repeat) toggleWings();
    });
    let width, height, top, bottom;
    function fit() {
        const w = width,
            h = height,
            ratio = h / w;
        const extra = embedded || (w < 870 && h > w) ? 0 : suave(open * 1.4) * Math.max(0, (w < 870 ? 70 : 77) - top);
        const zh = (h / Math.max(100, bottom - top - extra)) * (5.37 + 0.6 * open);
        const zw = (3.43 + 5.7 * suave(open * 1.42)) * ratio;
        const worldH = Math.max(zh, zw);
        cam.top = worldH * 0.5;
        cam.bottom = -cam.top;
        cam.right = (worldH * w) / (2 * h);
        cam.left = -cam.right;
        cam.setViewOffset(w, h, 0, (h - top - extra - bottom) * 0.5, w, h);
        cam.updateProjectionMatrix();
    }
    function resize() {
        let w = window.innerWidth,
            h = window.innerHeight;
        renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.65, Math.sqrt(2200000 / (w * h))));
        renderer.setSize(w, h);
        width = w;
        height = h;
        top = embedded
            ? 9
            : w < 870 && h > w
              ? Math.max($('header').getBoundingClientRect().bottom, $('.tools').getBoundingClientRect().bottom) + 5
              : Math.max(4, h * 0.012);
        bottom = foot.getBoundingClientRect().top - 2;
        const focused = ruta?.updateFrame(w, h, top, bottom);
        if (focused && !motion) cam.zoom = focused.zoom;
        fit();
        request();
    }
    const initial = positions.home;
    ctrl.target.copy(initial.center);
    cam.position.setFromSphericalCoords(14, Math.PI / 2 - initial.pitch, initial.yaw).add(ctrl.target);
    ctrl.update();
    setPaused(reduced);
    theme(dark);
    showWings(false);
    foot.hidden = false;
    resize();
    // Aplicar el acabado del tema y la pose antes de avisar a la portada.
    cancelAnimationFrame(raf);
    frame(performance.now());
    window.addEventListener('resize', resize);
    Promise.all([document.fonts.load('500 48px Fraunces'), document.fonts.load('700 36px Manrope')])
        .then(() => {
            books.repintar();
            resize();
        })
        .catch(resize);
    $('#poster').hidden = true;
    $('#status').hidden = true;
    tell({ type: 'buho-listo' });
    canvas.addEventListener('webglcontextlost', (e) => {
        e.preventDefault();
        tell({ type: 'buho-recuperando' });
        if (!embedded) $('#poster').src = '/img/buho-plata-' + (dark ? 'oscuro' : 'claro') + '.webp';
        $('#poster').hidden = false;
        foot.hidden = true;
        $('#status').hidden = false;
        $('#status').textContent = 'Recuperando la vista 3D…';
    });
    canvas.addEventListener('webglcontextrestored', () => location.reload());
}
// El modelo de la web sólo se monta en el marco de la portada del mismo sitio.
if (!(integrado && window.frameElement?.classList.contains('lp-owl-frame')) &&
    !(location.protocol === 'file:' && window.buhoOffline)) {
    location.replace('/');
} else display().catch((e) => {
    console.error(e);
    tell({ type: 'buho-error' });
    $('#status').textContent = 'No se pudo abrir el visor. Prueba con Chrome o Edge con WebGL activo.';
    $('footer').hidden = true;
});
