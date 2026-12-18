/**
 * The animated map of Mexico behind every section. The site used to paint it as a still background image
 * (public/img/fondo-mexico-*.svg, still the fallback without JavaScript); this draws the same states inline so they can
 * move: they trace themselves on arrival, and pulses of light travel between neighbouring states like current on a
 * network. With reduced motion it stays still, already drawn. Colours come from the theme (mapa-fondo.css).
 */
import { MEXICO_VIEWBOX, MEXICO_STATES } from './mexico-map.js';
import '../styles/mapa-fondo.css';

const SVG = 'http://www.w3.org/2000/svg';
const VECINOS = 2; // each state links to its nearest neighbours
const PULSOS = 14; // links that carry a travelling pulse

const distancia = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);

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

    const enlaces = enlacesDeEstados();
    const red = nodo('g', { class: 'mf-red' });
    const pulsos = nodo('g', { class: 'mf-pulsos' });
    enlaces.forEach(({ a, b }, i) => {
        const d = `M${a[0]} ${a[1]}L${b[0]} ${b[1]}`;
        red.append(nodo('path', { d }));
        // spread the pulses over the whole network, not only the shortest links
        if (i % Math.max(1, Math.floor(enlaces.length / PULSOS)) === 0) {
            const p = nodo('path', { d, pathLength: 1 });
            p.style.setProperty('--i', pulsos.childElementCount);
            pulsos.append(p);
        }
    });

    const puntos = nodo('g', { class: 'mf-puntos' });
    MEXICO_STATES.forEach((s, i) => {
        const c = nodo('circle', { cx: s.at[0], cy: s.at[1], r: 2.4 });
        c.style.setProperty('--i', i);
        if (i % 4 === 0) c.classList.add('mf-late');
        puntos.append(c);
    });

    svg.append(estados, red, pulsos, puntos);
    capa.append(svg);
    doc.body.prepend(capa);
    doc.documentElement.classList.add('mapa-vivo');
    return capa;
}
