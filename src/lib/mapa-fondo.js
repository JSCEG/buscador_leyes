/**
 * The animated map of Mexico behind every section. The site used to paint it as a still background image
 * (public/img/fondo-mexico-*.svg, still the fallback without JavaScript); this draws the same states inline so they can
 * move: they trace themselves on arrival, and pulses of light travel between neighbouring states like current on a
 * network, each one lighting up the state it reaches, and a slow sweep of light crosses the country. With reduced motion
 * it stays still, already drawn. Colours come from the theme (mapa-fondo.css).
 */
import { MEXICO_VIEWBOX, MEXICO_STATES } from './mexico-map.js';
import '../styles/mapa-fondo.css';

const SVG = 'http://www.w3.org/2000/svg';
const VECINOS = 2; // each state links to its nearest neighbours
const PULSOS = 22; // links that carry a travelling pulse

const distancia = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const r1 = n => Math.round(n * 10) / 10;

/** A transmission line between two substations: not straight, it turns once, like a real line follows the land. */
export function trazoDeLinea(a, b, i = 0) {
    const [dx, dy] = [b[0] - a[0], b[1] - a[1]];
    const largo = Math.hypot(dx, dy) || 1;
    const lado = i % 2 ? 1 : -1;
    const desvio = 0.12 * largo * lado;
    const m = [a[0] + dx * 0.45 - (dy / largo) * desvio, a[1] + dy * 0.45 + (dx / largo) * desvio];
    return `M${r1(a[0])} ${r1(a[1])}L${r1(m[0])} ${r1(m[1])}L${r1(b[0])} ${r1(b[1])}`;
}

/** Links between each state's centre and its nearest neighbours, without repeats, shortest first. */
export function enlacesDeEstados(estados = MEXICO_STATES, vecinos = VECINOS) {
    const vistos = new Set();
    const enlaces = [];
    estados.forEach((estado, i) => {
        estados
            .map((otro, j) => ({ j, d: distancia(estado.at, otro.at) }))
            .filter(({ j }) => j !== i)
            .sort((a, b) => a.d - b.d)
            .slice(0, vecinos)
            .forEach(({ j, d }) => {
                const clave = i < j ? `${i}-${j}` : `${j}-${i}`;
                if (vistos.has(clave)) return;
                vistos.add(clave);
                enlaces.push({ a: estados[i].at, b: estados[j].at, d });
            });
    });
    return enlaces.sort((x, y) => x.d - y.d);
}

const nodo = (tag, attrs = {}) => {
    const el = document.createElementNS(SVG, tag);
    for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, String(v));
    return el;
};

/** Mounts the map once, as the first thing in <body>. Returns the layer, or null where it does not belong. */
export function montarMapaFondo(doc = document) {
    if (!doc.body || doc.getElementById('mapa-fondo')) return null;
    const capa = doc.createElement('div');
    capa.id = 'mapa-fondo';
    capa.setAttribute('aria-hidden', 'true');
    const svg = nodo('svg', { viewBox: MEXICO_VIEWBOX, class: 'mf-svg', focusable: 'false' });

    const estados = nodo('g', { class: 'mf-estados' });
    MEXICO_STATES.forEach((s, i) => {
        const p = nodo('path', { d: s.d, pathLength: 1 });
        p.style.setProperty('--i', i);
        estados.append(p);
    });

    // a sweep of light: the same states again, stroked with a glow that crosses the country slowly
    const defs = nodo('defs');
    const brillo = nodo('radialGradient', { id: 'mf-barrido', gradientUnits: 'userSpaceOnUse', cx: -200, cy: 320, r: 230 });
    brillo.append(nodo('stop', { offset: 0, class: 'mf-barrido-luz' }), nodo('stop', { offset: 1, class: 'mf-barrido-luz', 'stop-opacity': 0 }));
    brillo.append(nodo('animate', { attributeName: 'cx', values: '-200;1200', dur: '16s', begin: '3s', repeatCount: 'indefinite' }));
    defs.append(brillo);
    const barrido = nodo('g', { class: 'mf-barrido', stroke: 'url(#mf-barrido)' });
    MEXICO_STATES.forEach(s => barrido.append(nodo('path', { d: s.d })));

    const enlaces = enlacesDeEstados();
    // the transmission network: a faint line, its towers as short ticks across it (the map symbol), substations at the
    // states' centres
    const red = nodo('g', { class: 'mf-red' });
    const torres = nodo('g', { class: 'mf-torres' });
    const pulsos = nodo('g', { class: 'mf-pulsos' });
    const llegadas = nodo('g', { class: 'mf-llegadas' });
    const cada = Math.max(1, Math.floor(enlaces.length / PULSOS));
    enlaces.forEach(({ a, b }, i) => {
        const d = trazoDeLinea(a, b, i);
        red.append(nodo('path', { d }));
        torres.append(nodo('path', { d }));
        // spread the pulses over the whole network, not only the shortest links
        if (i % cada !== 0 || pulsos.childElementCount >= PULSOS) return;
        const n = pulsos.childElementCount;
        // a soft halo under a bright core, and a flash where the pulse arrives (same timing, see the CSS)
        const pulso = nodo('g', { class: 'mf-pulso' });
        pulso.style.setProperty('--i', n);
        pulso.append(nodo('path', { d, pathLength: 1, class: 'mf-halo' }), nodo('path', { d, pathLength: 1, class: 'mf-nucleo' }));
        pulsos.append(pulso);
        const llegada = nodo('circle', { cx: b[0], cy: b[1], r: 7 });
        llegada.style.setProperty('--i', n);
        llegadas.append(llegada);
    });

    const puntos = nodo('g', { class: 'mf-puntos' });
    MEXICO_STATES.forEach((s, i) => {
        const c = nodo('rect', { x: s.at[0] - 2.2, y: s.at[1] - 2.2, width: 4.4, height: 4.4, rx: .6 });
        c.style.setProperty('--i', i);
        if (i % 4 === 0) c.classList.add('mf-late');
        puntos.append(c);
    });

    svg.append(defs, estados, barrido, red, torres, pulsos, llegadas, puntos);
    capa.append(svg);
    doc.body.prepend(capa);
    doc.documentElement.classList.add('mapa-vivo');
    return capa;
}
