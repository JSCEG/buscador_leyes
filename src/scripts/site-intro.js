/**
 * The owl's guide: the mechanical owl in real time (public/intro/buho.html, built from intro-3d/vivo/ with
 * scripts/build-intro-3d.mjs). It opens its wings and shows the site's sections; picking one, or «Cerrar guía», opens
 * the site from its eye like an iris and goes there. The visitor can also turn it, open and close the wings, and take
 * it apart. It only opens when someone asks for it, through [data-abrir-buho] («Abrir la guía», «Guía rápida») or
 * Ayuda's tour button. Without WebGL, on a saving connection or if it does not answer in time, the classic tour plays.
 */
import { markWelcomeSeen, startWelcomeTour } from './onboarding.js';
import '../styles/site-intro.css';

const FIGURES_KEY = 'intro-cifras';
const OPEN_MS = 800;
// The live owl: about 0.7 MB with three.js. It must say it is drawing within this time, or the classic tour plays.
const BUHO_SRC = '/intro/buho.html';
const BUHO_WAIT_MS = 7000; // phones on mobile data
// Where each section of the owl's menu goes: the rail link that opens it.
const BUHO_NAV = {
    buscar: 'nav-inicio', acervo: 'nav-leyes', cronologia: 'nav-cronologia', permisos: 'nav-permisos',
    polos: 'nav-polos', analisis: 'nav-analisis', aprende: 'nav-como-funciona',
};

// The acervo's size arrives after the landing paints, so it shows the figures of the last visit meanwhile.
window.addEventListener('search-ready', event => {
    const { totalLeyes, totalArticulos } = event.detail || {};
    if (!totalLeyes || !totalArticulos) return;
    try { localStorage.setItem(FIGURES_KEY, JSON.stringify({ leyes: totalLeyes, articulos: totalArticulos })); } catch { /* ignore */ }
});
export function savedFigures() {
    try {
        const { leyes, articulos } = JSON.parse(localStorage.getItem(FIGURES_KEY)) || {};
        return leyes > 0 && articulos > 0 ? { leyes, articulos } : null;
    } catch { return null; }
}

const darkTheme = () => ['dark', 'contraste'].includes(document.documentElement.dataset.theme);

/**
 * Loads the live owl out of sight. Calls `onMessage` with every message it sends; resolves with the iframe once it
 * draws its first frame, or with null (no answer in time, an error, or the visitor saves data).
 */
function startBuho3d(layer, onMessage, tour) {
    const connection = navigator.connection;
    if (connection?.saveData || /(^|-)2g$/.test(connection?.effectiveType || '')) return Promise.resolve(null);
    const frame = document.createElement('iframe');
    frame.className = 'si-buho3d';
    frame.title = 'Búho mecánico: elige una sección del sitio';
    // as a guide, the owl is a way to pick a section: «Entrar al sitio» becomes «Cerrar guía»
    frame.src = `${BUHO_SRC}?tema=${darkTheme() ? 'oscuro' : 'claro'}${tour ? '' : '&recorrido=no'}&modo=guia`;
    frame.setAttribute('allowtransparency', 'true');
    layer.prepend(frame);
    return new Promise(resolve => {
        let settled = false;
        const settle = ready => {
            if (settled) return;
            settled = true;
            clearTimeout(waiting);
            if (!ready) { window.removeEventListener('message', listen); frame.remove(); }
            resolve(ready ? frame : null);
        };
        const listen = event => {
            if (event.source !== frame.contentWindow || event.origin !== location.origin) return;
            const { type } = event.data || {};
            if (type === 'buho-listo') settle(true);
            else if (type === 'buho-error') settle(false);
            else if (settled) onMessage(event.data);
        };
        const waiting = setTimeout(() => settle(false), BUHO_WAIT_MS);
        window.addEventListener('message', listen);
        frame.addEventListener('error', () => settle(false), { once: true });
        layer.addEventListener('si-done', () => window.removeEventListener('message', listen), { once: true });
    });
}

/** Opens a growing hole centred on the eye; the ring traces its edge. */
function openIris(layer, point = null) {
    const x = point ? point.x : innerWidth / 2;
    const y = point ? point.y : innerHeight / 2;
    const max = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y)) + 40;
    const ring = layer.querySelector('.si-ring');
    layer.style.setProperty('--ix', `${x}px`);
    layer.style.setProperty('--iy', `${y}px`);
    layer.classList.add('is-opening');
    const start = performance.now();
    return new Promise(resolve => {
        const step = now => {
            const t = Math.min(1, (now - start) / OPEN_MS);
            const eased = t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2;
            const r = eased * max;
            layer.style.setProperty('--r', `${r}px`);
            if (ring) {
                ring.style.width = ring.style.height = `${r * 2}px`;
                ring.style.opacity = String(1 - t);
            }
            if (t < 1) requestAnimationFrame(step); else resolve();
        };
        requestAnimationFrame(step);
    });
}

/**
 * Opens the live owl on purpose, as a quick tutorial: «Abrir la guía» (landing), «Guía rápida» (Aprende menu and the
 * phone's «Más») and Ayuda's tour button play its tour of the sections. `tour: false` opens it straight on its menu.
 * Resolves when it has left the screen.
 */
export function openOwlGuide({ tour = true } = {}) {
    if (document.getElementById('site-intro')) return null;
    const layer = document.createElement('div');
    layer.id = 'site-intro';
    layer.setAttribute('role', 'presentation');
    layer.className = darkTheme() ? 'is-oscuro' : 'is-claro';
    layer.innerHTML = '<span class="si-ring" style="left:var(--ix);top:var(--iy)"></span><button type="button" class="si-skip">Saltar</button>';
    document.body.append(layer);
    document.documentElement.classList.add('intro-on');
    return new Promise(resolve => {
        let done = false;
        let eye = null; // where the live owl's eye is, in px, when the visitor leaves it
        const finish = async () => {
            if (done) return;
            done = true;
            document.removeEventListener('keydown', onKey);
            document.documentElement.classList.remove('intro-on');
            layer.dispatchEvent(new Event('si-done'));
            await openIris(layer, eye);
            layer.remove();
            resolve();
        };
        const onKey = event => { if (event.key === 'Escape' || event.key === 'Enter') finish(); };
        layer.querySelector('.si-skip').addEventListener('click', finish);
        document.addEventListener('keydown', onKey);
        const onMessage = ({ type, seccion, ojo } = {}) => {
            if (type !== 'buho-ir' && type !== 'buho-entrar') return;
            if (Array.isArray(ojo)) eye = { x: ojo[0], y: ojo[1] };
            finish().then(() => { if (type === 'buho-ir') document.getElementById(BUHO_NAV[seccion])?.click(); });
        };
        // the owl stays until the visitor picks a section or enters
        startBuho3d(layer, onMessage, tour).then(frame => {
            if (done) return;
            if (!frame) { finish().then(startWelcomeTour); return; }
            layer.classList.add('is-buho3d-on');
            if (tour) markWelcomeSeen(); // the owl tours the sections: the classic welcome tour is not needed
            frame.focus();
        });
    });
}
document.addEventListener('click', event => {
    if (!event.target.closest?.('[data-abrir-buho]')) return;
    event.preventDefault();
    // from the phone's «Más» sheet: close it, so the site is there when the owl leaves
    if (document.getElementById('mobile-menu-drawer')?.contains(event.target)) document.getElementById('close-mobile-menu')?.click();
    openOwlGuide();
});
