/**
 * Closing that dematerializes: the element breaks into noise, drifts up a little and fades, then `done` runs. It only
 * changes how the closing looks; callers keep their state in step and run `done` for the visual end (hide, remove).
 * With reduced motion (or no requestAnimationFrame) `done` runs at once, so the closing is exactly as before.
 */
const ID = 'filtro-desmaterializa';
const SVG = 'http://www.w3.org/2000/svg';

export const sinMovimiento = () => typeof requestAnimationFrame !== 'function'
    || (typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches);

/** The SVG filter, once per document: fractal noise that displaces the element more and more. */
function filtro(doc) {
    let mapa = doc.querySelector(`#${ID} feDisplacementMap`);
    if (mapa) return mapa;
    const svg = doc.createElementNS(SVG, 'svg');
    svg.setAttribute('width', '0');
    svg.setAttribute('height', '0');
    svg.setAttribute('aria-hidden', 'true');
    svg.style.position = 'absolute';
    svg.innerHTML = `<filter id="${ID}" x="-20%" y="-20%" width="140%" height="140%">
        <feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves="2" seed="7" result="ruido"/>
        <feDisplacementMap in="SourceGraphic" in2="ruido" scale="0" xChannelSelector="R" yChannelSelector="G"/>
    </filter>`;
    doc.body.append(svg);
    return svg.querySelector('feDisplacementMap');
}

/** Runs the effect on `el` and calls `done` when it ends (or at once without motion). Returns a promise. */
export function desmaterializar(el, done = () => {}, { duracion = 520, doc = document } = {}) {
    if (!el || !el.isConnected || sinMovimiento() || !el.getClientRects().length) {
        done();
        return Promise.resolve();
    }
    const mapa = filtro(doc);
    const antes = { filter: el.style.filter, opacity: el.style.opacity, translate: el.style.translate, pointerEvents: el.style.pointerEvents };
    el.style.pointerEvents = 'none';
    el.style.filter = `url(#${ID})`;
    return new Promise(resolve => {
        const t0 = performance.now();
        const cuadro = ahora => {
            const p = Math.min(1, (ahora - t0) / duracion);
            const e = p * p * (3 - 2 * p); // smoothstep
            mapa.setAttribute('scale', String(Math.round(e * 90)));
            el.style.opacity = String(1 - e);
            el.style.translate = `0 ${(-10 * e).toFixed(1)}px`;
            if (p < 1) { requestAnimationFrame(cuadro); return; }
            done();
            Object.assign(el.style, antes);
            mapa.setAttribute('scale', '0');
            resolve();
        };
        requestAnimationFrame(cuadro);
    });
}
