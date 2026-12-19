import { catalogFigures, figuresLine, typeBars } from '../lib/landing-model.js';
import { collectionIcon } from '../lib/collection-icons.js';
import { savedFigures } from './site-intro.js';
import { mountLandingOwl } from './landing-owl.js';
import '../styles/landing.css';

const esc = value => String(value ?? '').replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));

// The static landing is usable before the catalog and the interactive owl arrive.
export function renderLandingView(host, { summaries = null, onSearch = () => {}, onLegal = () => {}, onFeedback = () => {} } = {}) {
    const listeners = new AbortController();
    const { signal } = listeners;
    const card = host.querySelector('[data-landing-card]');
    const bars = host.querySelector('[data-landing-bars]');
    const figures = host.querySelector('[data-landing-figures]');
    const form = host.querySelector('#landing-search');
    const field = form.querySelector('input');
    let destroyed = false;
    const owlStage = host.querySelector('[data-owl-stage]');
    const owl = owlStage ? mountLandingOwl(owlStage) : null;

    function showFigures(data) {
        const [number, ...rest] = figuresLine(data).split(' ');
        figures.innerHTML = `<strong>${esc(number)}</strong> <span>${esc(rest.join(' '))}</span>`;
    }

    function setCatalog(list) {
        if (destroyed) return;
        bars.innerHTML = typeBars(list).map(({ id, label, count, share, latest }) => `
            <li>
                <a class="lp-bar" data-category="${esc(id)}" href="#acervo?grupo=${encodeURIComponent(id)}"
                    aria-label="${esc(label)}, ${count} ${count === 1 ? 'documento' : 'documentos'}">
                    <span class="lp-volume" aria-hidden="true">${collectionIcon(id, 22)}</span>
                    <b>${count}</b>
                    <span class="lp-label">${esc(label)}</span>
                    <span class="lp-meter" aria-hidden="true" style="--w:${(share * 100).toFixed(2)}%"></span>
                    ${latest ? `<span class="lp-latest"><span>Lo más reciente</span> ${esc(latest.name)}${latest.date ? ` <time>${esc(latest.date)}</time>` : ''}</span>` : ''}
                </a>
            </li>`).join('');
        card.dataset.state = 'ready';
        showFigures(catalogFigures(list));
    }

    function setFailed() {
        if (destroyed) return;
        card.dataset.state = 'failed';
        figures.textContent = '';
    }

    form.addEventListener('submit', event => {
        event.preventDefault();
        event.stopPropagation(); // the boot script of index.html is only for before the app starts
        const query = field.value.trim();
        if (query) onSearch(query);
    }, { signal });

    host.addEventListener('click', event => {
        const example = event.target.closest('[data-query]');
        if (example) { onSearch(example.dataset.query); return; }
        const legal = event.target.closest('[data-legal]');
        if (legal) { event.preventDefault(); onLegal(legal.dataset.legal); return; }
        if (event.target.closest('[data-feedback]')) { onFeedback(); return; }
        const go = event.target.closest('[data-landing-go]');
        if (!go || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return; // a new tab is the browser's
        event.preventDefault();
        document.getElementById(go.dataset.landingGo)?.click();
    }, { signal });

    const saved = savedFigures();
    if (saved) showFigures({ documentos: saved.leyes, articulos: saved.articulos });
    if (summaries) setCatalog(summaries);

    return {
        setCatalog,
        setFailed,
        /** Runs what was searched before the app started (index.html kept it), once. */
        runPendingSearch() {
            const pending = window.__landingQuery;
            delete window.__landingQuery;
            if (pending) onSearch(pending);
        },
        destroy() {
            destroyed = true;
            listeners.abort();
            owl?.destroy();
            field.value = '';
        },
    };
}
