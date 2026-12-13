/**
 * "Mapa de términos": terms defined across the acervo (built by scripts/build-terms.mjs), grouped by
 * sector and linked when they share fragments. Selecting a term shows where it is defined, which
 * instruments use it and its related terms.
 */
import '../styles/terms.css';

export const SECTORS = {
    electricidad: { label: 'Electricidad', color: 'var(--brand)' },
    hidrocarburos: { label: 'Hidrocarburos', color: 'var(--accent-ink)' },
    transicion: { label: 'Transición y medio ambiente', color: 'var(--col-disposicion)' },
    planeacion: { label: 'Planeación y desarrollo', color: '#3f6fb5' },
    institucional: { label: 'Institucional y transparencia', color: '#6b4c9a' },
    transversal: { label: 'Transversales', color: '#7a6f63' },
};
const esc = value => String(value ?? '').replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
const plain = value => String(value || '').normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
const number = value => new Intl.NumberFormat('es-MX').format(value);
const dateLabel = value => { const d = new Date(value); return Number.isNaN(d.getTime()) ? '' : d.toLocaleDateString('es-MX', { day: 'numeric', month: 'short', year: 'numeric' }); };

const MODE_KEY = 'terminos-vista';
const readMode = () => { try { return localStorage.getItem(MODE_KEY) === 'glosario' ? 'glosario' : 'mapa'; } catch { return 'mapa'; } };
const LETTERS = 'ABCDEFGHIJKLMNÑOPQRSTUVWXYZ'.split('');
const initial = label => { const first = String(label || '').trim().charAt(0).toUpperCase(); return first === 'Ñ' ? 'Ñ' : first.normalize('NFD').replace(/\p{M}/gu, ''); };

let dataPromise = null;
export const loadTerms = () => (dataPromise ||= import('../data/analisis-terminos.json').then(m => m.default || m));

/**
 * @param {HTMLElement} host
 * @param {{ summaries: object[], selected?: string, onSelect?: Function, onOpenLaw?: Function, onOpenArticle?: Function, onSearch?: Function }} options
 * @returns {Promise<() => void>} destroy
 */
export async function renderTermsView(host, { summaries = [], selected = '', onSelect = () => {}, onOpenLaw = () => {}, onOpenArticle = () => {}, onSearch = () => {} } = {}) {
    host.innerHTML = '<p class="tm-loading" role="status">Cargando el mapa de términos…</p>';
    const data = await loadTerms();
    const lawById = new Map(summaries.map(law => [String(law.id), law]));
    const terms = data.terms;
    const byId = new Map(terms.map(t => [t.id, t]));
    const sectorCounts = terms.reduce((acc, t) => acc.set(t.sector, (acc.get(t.sector) || 0) + 1), new Map());
    const state = { selected: byId.has(selected) ? selected : '', hidden: new Set(), query: '', mode: readMode() };

    host.innerHTML = `<div class="tm-view">
        <p class="tm-intro"><strong>${terms.length} términos</strong> detectados automáticamente en varios instrumentos. Las líneas conectan términos que aparecen juntos en los artículos. <span class="tm-meta">${number(data.fragments)} disposiciones analizadas · ${esc(dateLabel(data.generatedAt))}</span></p>
        <div class="tm-tools">
            <div class="tm-search"><svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="10.8" cy="10.8" r="6.8"/><path d="m16 16 4.5 4.5"/></svg>
                <input type="search" data-tm-search placeholder="Buscar un término" aria-label="Buscar un término" autocomplete="off" list="tm-term-list">
                <datalist id="tm-term-list">${terms.map(t => `<option value="${esc(t.label)}">`).join('')}</datalist></div>
            <div class="bux-seg tm-mode" role="radiogroup" aria-label="Cómo ver los términos">
                <button type="button" role="radio" class="bux-seg__opt" data-tm-mode="mapa" aria-checked="${state.mode === 'mapa'}">Mapa</button>
                <button type="button" role="radio" class="bux-seg__opt" data-tm-mode="glosario" aria-checked="${state.mode === 'glosario'}">Glosario A–Z</button>
            </div>
            <div class="tm-sectors" role="group" aria-label="Mostrar sectores">${Object.entries(SECTORS).filter(([id]) => sectorCounts.get(id)).map(([id, s]) =>
                `<button type="button" class="tm-sector" data-tm-sector="${id}" aria-pressed="true" style="--c:${s.color}"><i></i>${esc(s.label)} <span>${sectorCounts.get(id)}</span></button>`).join('')}</div>
        </div>
        <div class="tm-layout" data-mode="${state.mode}">
            <section class="tm-glossary" aria-label="Glosario de términos"></section>
            <div class="tm-graph">
                <div class="tm-zoom" role="group" aria-label="Escala del mapa" hidden>
                    <button type="button" data-zoom="out" aria-label="Alejar mapa">−</button>
                    <button type="button" data-zoom="fit">Ver todo</button>
                    <button type="button" data-zoom="in" aria-label="Acercar mapa">+</button>
                </div>
                <div class="tm-canvas" role="group" aria-label="Mapa de ${terms.length} términos agrupados por sector"></div>
                <p class="tm-hint">Selecciona un término para ver su ficha. Arrastra para mover el mapa.</p>
            </div>
            <aside class="tm-detail" aria-live="polite"></aside>
        </div>
    </div>`;

    const detail = host.querySelector('.tm-detail');
    const drawDetail = () => {
        const term = byId.get(state.selected);
        if (!term) {
            const top = [...terms].sort((a, b) => b.instruments.length - a.instruments.length).slice(0, 8);
            detail.innerHTML = `<h3 class="tm-detail-empty-title">Elige un término</h3><p class="tm-muted">Verás dónde se define, en qué instrumentos aparece y con qué otros términos se relaciona.</p>
                <p class="tm-label">Los más presentes en el acervo</p><div class="tm-chips">${top.map(t => `<button type="button" class="tm-chip" data-tm-term="${esc(t.id)}" style="--c:${SECTORS[t.sector]?.color}">${esc(t.label)}</button>`).join('')}</div>`;
            return;
        }
        const sector = SECTORS[term.sector] || SECTORS.transversal;
        const max = Math.max(...term.instruments.map(i => i.count));
        const definedIn = term.definedIn.map(d => ({ ...d, law: lawById.get(String(d.lawId)) })).filter(d => d.law);
        const instruments = term.instruments.map(i => ({ ...i, law: lawById.get(String(i.lawId)) })).filter(i => i.law);
        detail.innerHTML = `<p class="tm-sector-tag" style="--c:${sector.color}"><i></i>${esc(sector.label)}</p>
            <h3 class="tm-title">${esc(term.label)}</h3>
            <p class="tm-muted">Aparece en <strong>${instruments.length}</strong> instrumentos y <strong>${number(term.fragments)}</strong> disposiciones.</p>
            <button type="button" class="tm-primary" data-tm-searchterm>Buscar «${esc(term.label)}» en el acervo</button>
            ${definedIn.length ? `<p class="tm-label">Dónde se define</p><ul class="tm-defs">${definedIn.map(d => `<li><button type="button" data-tm-article="${esc(d.articleId)}"><strong>${esc(d.law.siglas || d.law.titulo)}</strong><span>Ver la definición →</span></button></li>`).join('')}</ul>` : ''}
            ${term.related.length ? `<p class="tm-label">Términos relacionados</p><div class="tm-chips">${term.related.filter(r => byId.has(r.id)).map(r => { const t = byId.get(r.id); return `<button type="button" class="tm-chip" data-tm-term="${esc(t.id)}" style="--c:${SECTORS[t.sector]?.color}" title="Comparten ${r.shared} disposiciones">${esc(t.label)}</button>`; }).join('')}</div>` : ''}
            <p class="tm-label">Dónde se usa más</p>
            <ol class="tm-bars">${instruments.slice(0, 12).map(i => `<li><button type="button" data-tm-law="${esc(i.lawId)}" title="${esc(i.law.titulo)}"><span class="tm-bar-name">${esc(i.law.siglas || i.law.titulo)}</span><span class="tm-bar"><i style="width:${Math.max(4, (i.count / max) * 100)}%"></i></span><span class="tm-bar-n">${i.count}</span></button></li>`).join('')}</ol>
            ${instruments.length > 12 ? `<p class="tm-muted">y ${instruments.length - 12} instrumentos más.</p>` : ''}`;
    };

    // ── Glossary (A–Z list) ──
    const glossary = host.querySelector('.tm-glossary');
    const drawGlossary = () => {
        if (state.mode !== 'glosario') return;
        const q = plain(state.query).trim();
        const visible = [...terms]
            .filter(t => !state.hidden.has(t.sector) && (!q || plain(t.label).includes(q)))
            .sort((a, b) => a.label.localeCompare(b.label, 'es'));
        const present = new Set(visible.map(t => initial(t.label)));
        let lastLetter = '';
        const rows = visible.map(t => {
            const letter = initial(t.label);
            const anchor = letter !== lastLetter ? ` id="tm-letra-${esc(letter)}"` : '';
            lastLetter = letter;
            const defined = t.definedIn.map(d => ({ ...d, law: lawById.get(String(d.lawId)) })).filter(d => d.law).slice(0, 3);
            return `<div class="tm-entry${t.id === state.selected ? ' is-selected' : ''}"${anchor}>
                <dt><button type="button" data-tm-term="${esc(t.id)}">${esc(t.label)}</button><span class="tm-entry-sector" style="--c:${SECTORS[t.sector]?.color}"><i></i>${esc(SECTORS[t.sector]?.label || '')}</span></dt>
                <dd><span class="tm-entry-stats">${t.instruments.length} instrumentos · ${number(t.fragments)} disposiciones</span>
                    ${defined.length ? `<span class="tm-entry-cites">${defined.map(d => `<button type="button" class="tm-cite" data-tm-article="${esc(d.articleId)}">Definición en ${esc(d.law.siglas || d.law.titulo)}</button>`).join('')}</span>` : ''}</dd>
            </div>`;
        }).join('');
        glossary.innerHTML = `<nav class="tm-letters" aria-label="Ir a la letra">${LETTERS.map(l => present.has(l)
            ? `<a href="#tm-letra-${l}" data-tm-letter="${l}">${l}</a>` : `<span aria-hidden="true">${l}</span>`).join('')}</nav>
            ${visible.length ? `<dl class="tm-entries">${rows}</dl>` : '<p class="tm-muted">Ningún término coincide con la búsqueda.</p>'}`;
    };
    glossary.addEventListener('click', event => {
        const link = event.target.closest('[data-tm-letter]');
        if (!link) return;
        event.preventDefault();
        glossary.querySelector(`#tm-letra-${CSS.escape(link.dataset.tmLetter)}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });

    // ── Graph ──
    const d3 = globalThis.d3;
    const canvas = host.querySelector('.tm-canvas');
    let destroy = () => {};
    let lightTerm = () => {};
    let applyFilters = () => {};
    if (d3) {
        // The canvas is hidden when opening a saved glossary preference.
        const width = canvas.clientWidth || Math.min(host.clientWidth, 800) || 800;
        const height = width < 600 ? Math.round(width * 1.05) : Math.max(460, Math.min(640, Math.round(width * 0.72)));
        const svg = d3.select(canvas).append('svg').attr('viewBox', [-width / 2, -height / 2, width, height]).attr('width', '100%').attr('height', height);
        const layer = svg.append('g');
        const controls = host.querySelector('.tm-zoom');
        controls.hidden = false;
        // The SVG viewBox also scales when the device rotates or the side panel moves.
        let viewScale = 1;
        let zoomScale = 1;
        const sizeLabels = () => {
            const fontSize = Math.min(23, Math.max(10.5, 10 / (viewScale * zoomScale)));
            canvas.style.setProperty('--tm-label-size', fontSize + 'px');
        };
        const zoom = d3.zoom().scaleExtent([0.3, 3]).on('zoom', e => {
            layer.attr('transform', e.transform);
            zoomScale = e.transform.k;
            sizeLabels();
        });
        svg.call(zoom);
        if (width < 600) svg.call(zoom.transform, d3.zoomIdentity.scale(0.62));
        controls.addEventListener('click', event => {
            const action = event.target.closest('[data-zoom]')?.dataset.zoom;
            if (!action) return;
            if (action !== 'fit') {
                svg.call(zoom.scaleBy, action === 'in' ? 1.35 : 1 / 1.35);
                return;
            }
            const box = layer.node().getBBox();
            if (!box.width || !box.height) return;
            const scale = Math.max(0.3, Math.min(3, (width - 20) / box.width, (height - 20) / box.height));
            svg.call(zoom.transform, d3.zoomIdentity.scale(scale).translate(-box.x - box.width / 2, -box.y - box.height / 2));
        });
        const sectors = Object.keys(SECTORS).filter(id => sectorCounts.get(id));
        const ring = Math.min(width, height) * 0.3;
        const center = new Map(sectors.map((id, i) => { const a = (i / sectors.length) * Math.PI * 2 - Math.PI / 2; return [id, { x: Math.cos(a) * ring, y: Math.sin(a) * ring }]; }));
        const maxInst = Math.max(...terms.map(t => t.instruments.length));
        const nodes = terms.map(t => ({ ...t, r: 4 + Math.sqrt(t.instruments.length / maxInst) * 14, x: center.get(t.sector).x + (Math.random() - 0.5) * 60, y: center.get(t.sector).y + (Math.random() - 0.5) * 60 }));
        const seen = new Set();
        const links = [];
        for (const t of terms) for (const r of t.related.slice(0, 3)) {
            if (!byId.has(r.id)) continue;
            const key = [t.id, r.id].sort().join('|');
            if (seen.has(key)) continue;
            seen.add(key); links.push({ source: t.id, target: r.id, shared: r.shared });
        }
        const ranked = [...terms].sort((a, b) => b.instruments.length - a.instruments.length).map(t => t.id);
        const labelsFor = (w, h) => new Set(ranked.slice(0, Math.min(w, h) < 400 ? 7 : w < 600 ? 10 : 34));
        const labelled = labelsFor(width, height);
        const simulation = d3.forceSimulation(nodes)
            .force('link', d3.forceLink(links).id(d => d.id).distance(70).strength(0.05))
            .force('charge', d3.forceManyBody().strength(-60))
            .force('collide', d3.forceCollide().radius(d => d.r + (labelled.has(d.id) ? 14 : 5)))
            .force('x', d3.forceX(d => center.get(d.sector).x).strength(0.12))
            .force('y', d3.forceY(d => center.get(d.sector).y).strength(0.12));
        const link = layer.append('g').selectAll('line').data(links).join('line').attr('class', 'tm-link');
        const node = layer.append('g').selectAll('g').data(nodes).join('g')
            .attr('class', d => `tm-node${labelled.has(d.id) ? '' : ' is-minor'}`)
            .attr('tabindex', 0).attr('role', 'button').attr('aria-label', d => `${d.label}, ${d.instruments.length} instrumentos`);
        node.append('circle').attr('r', d => d.r).style('fill', d => SECTORS[d.sector].color);
        node.append('text').attr('dy', d => d.r + 12).text(d => d.label.length > 28 ? `${d.label.slice(0, 27)}…` : d.label);
        const resize = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(([{ contentRect }]) => {
            if (!contentRect.width || !contentRect.height) return;
            viewScale = Math.min(contentRect.width / width, contentRect.height / height);
            const visible = labelsFor(contentRect.width, contentRect.height);
            node.classed('is-minor', d => !visible.has(d.id));
            sizeLabels();
        });
        resize?.observe(svg.node());
        const neighbours = new Map(nodes.map(n => [n.id, new Set([n.id])]));
        links.forEach(l => { neighbours.get(l.source.id || l.source).add(l.target.id || l.target); neighbours.get(l.target.id || l.target).add(l.source.id || l.source); });
        lightTerm = id => {
            const near = id ? neighbours.get(id) : null;
            canvas.classList.toggle('is-focus', Boolean(id));
            node.classed('is-lit', d => Boolean(near?.has(d.id))).classed('is-selected', d => d.id === state.selected);
            link.classed('is-lit', l => Boolean(id) && (l.source.id === id || l.target.id === id));
        };
        applyFilters = () => {
            const q = plain(state.query).trim();
            node.classed('is-hidden', d => state.hidden.has(d.sector)).classed('is-match', d => Boolean(q) && plain(d.label).includes(q));
            link.classed('is-hidden', l => state.hidden.has(l.source.sector) || state.hidden.has(l.target.sector));
        };
        node.on('pointerenter', (_, d) => lightTerm(d.id)).on('pointerleave', () => lightTerm(state.selected))
            .on('click', (event, d) => { if (!event.defaultPrevented) select(d.id); })
            .on('keydown', (event, d) => { if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); select(d.id); } });
        node.call(d3.drag()
            .on('start', (e, d) => { if (!e.active) simulation.alphaTarget(0.2).restart(); d.fx = d.x; d.fy = d.y; })
            .on('drag', (e, d) => { d.fx = e.x; d.fy = e.y; })
            .on('end', (e, d) => { if (!e.active) simulation.alphaTarget(0); d.fx = null; d.fy = null; }));
        simulation.on('tick', () => {
            link.attr('x1', d => d.source.x).attr('y1', d => d.source.y).attr('x2', d => d.target.x).attr('y2', d => d.target.y);
            node.attr('transform', d => `translate(${d.x},${d.y})`);
        });
        if (globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches) { simulation.stop(); for (let i = 0; i < 300; i++) simulation.tick(); simulation.on('tick')(); }
        destroy = () => {
            resize?.disconnect();
            simulation.stop();
        };
    } else {
        canvas.innerHTML = '<p class="tm-muted" style="padding:40px;text-align:center">El mapa no pudo cargarse; usa el buscador de términos.</p>';
    }

    function select(id) {
        state.selected = byId.has(id) ? id : '';
        drawDetail();
        glossary.querySelectorAll('.tm-entry').forEach(entry => entry.classList.toggle('is-selected', Boolean(entry.querySelector(`[data-tm-term="${CSS.escape(state.selected)}"]`))));
        lightTerm(state.selected);
        onSelect(state.selected);
        if (state.selected && window.innerWidth < 900) detail.scrollIntoView({
            behavior: globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth',
            block: 'start',
        });
    }

    host.addEventListener('click', event => {
        const b = event.target.closest('button');
        if (!b || !host.contains(b)) return;
        if (b.dataset.tmMode) {
            state.mode = b.dataset.tmMode;
            try { localStorage.setItem(MODE_KEY, state.mode); } catch { /* private mode */ }
            host.querySelectorAll('[data-tm-mode]').forEach(o => o.setAttribute('aria-checked', String(o === b)));
            host.querySelector('.tm-layout').dataset.mode = state.mode;
            drawGlossary();
        } else if (b.dataset.tmTerm) select(b.dataset.tmTerm);
        else if (b.dataset.tmSector) {
            const id = b.dataset.tmSector;
            if (state.hidden.has(id)) state.hidden.delete(id); else state.hidden.add(id);
            b.setAttribute('aria-pressed', String(!state.hidden.has(id)));
            applyFilters();
            drawGlossary();
        } else if (b.hasAttribute('data-tm-searchterm')) onSearch(byId.get(state.selected)?.label || '');
        else if (b.dataset.tmLaw) onOpenLaw(b.dataset.tmLaw);
        else if (b.dataset.tmArticle) onOpenArticle(b.dataset.tmArticle);
    });
    const search = host.querySelector('[data-tm-search]');
    search.addEventListener('input', () => {
        state.query = search.value;
        applyFilters();
        drawGlossary();
        const exact = terms.find(t => plain(t.label) === plain(search.value).trim());
        if (exact) select(exact.id);
    });
    search.addEventListener('keydown', event => {
        if (event.key !== 'Enter') return;
        const q = plain(search.value).trim();
        const hit = terms.find(t => plain(t.label).startsWith(q)) || terms.find(t => plain(t.label).includes(q));
        if (hit) select(hit.id);
    });

    drawDetail();
    drawGlossary();
    lightTerm(state.selected);
    return destroy;
}
