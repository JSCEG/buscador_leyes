import { getPermisos, MARKETS } from '../lib/permisos-api.js';
import { filtrosCne } from '../lib/permisos-mapa.js';
import { esc, number } from './cne-shared.js';
import '../styles/permit-summary.css';

const statuses = [['Vigente', 'Vigentes'], ['No vigente', 'No vigentes']];
const percent = new Intl.NumberFormat('es-MX', { style: 'percent', maximumFractionDigits: 1 });

// The register counts a permit once. A permit can belong to several markets.
export function mountPermitSummary(panel, select, showResults) {
    const cache = new Map();
    let controller, previous, currentState;
    panel.innerHTML = `
        <div class="pm-balance">
            <button type="button" class="pm-total" data-estatus="" title="Ver todos los permisos de este grupo">
                <svg class="pm-dial" viewBox="0 0 72 72" aria-hidden="true">
                    <circle class="pm-escala" cx="36" cy="36" r="34" pathLength="120" stroke-dasharray="1 3"/>
                    <circle class="pm-base" cx="36" cy="36" r="28"/>
                    <g transform="rotate(-90 36 36)">
                        <circle class="pm-arco" cx="36" cy="36" r="28" pathLength="100"/>
                        <circle class="pm-arco" cx="36" cy="36" r="28" pathLength="100" transform="translate(0 72) scale(1 -1)"/>
                    </g>
                    <use href="#buho-mark" x="24" y="22" width="24" height="28"/>
                </svg>
                <span data-scope></span><strong data-count>—</strong>
            </button>
            <div class="pm-pair">${statuses.map(([value, label]) => `
                <button type="button" data-estatus="${value}">
                    <span>${label}</span><strong data-count>—</strong> <small></small>
                </button>`).join('')}</div>
            <button type="button" class="pm-to-results"><span data-jump></span> <span aria-hidden="true">↓</span></button>
        </div>
        <details class="pm-markets" open>
            <summary>Por mercado<span data-subset></span></summary>
            <div class="pm-breakdown">${MARKETS.map(market => `
                <button type="button" data-mercado="${esc(market)}">
                    <span>${esc(market)}</span><strong data-count>—</strong>
                    <span class="pm-meter" aria-hidden="true"><i></i></span>
                </button>`).join('')}</div>
            <p>Elige un mercado para filtrar. Un permiso puede pertenecer a varios.</p>
        </details>
        <div class="pm-count-error" hidden>Faltan cifras del registro. <button type="button" data-retry-counts>Reintentar</button></div>`;
    const scope = panel.querySelector('[data-scope]');
    const subset = panel.querySelector('[data-subset]');
    const error = panel.querySelector('.pm-count-error');
    const jump = panel.querySelector('[data-jump]');
    const totals = [...panel.querySelectorAll('[data-estatus]')];
    const markets = [...panel.querySelectorAll('[data-mercado]')];
    const parts = [...panel.querySelectorAll('.pm-arco')];

    function update(state, retry = false) {
        panel.hidden = false;
        currentState = state;
        const filters = filtrosCne(state);
        const key = JSON.stringify(filters);
        jump.textContent = state.registro ? 'Ver resultados' : 'Ver registro completo';
        totals[0].setAttribute('aria-pressed', String(!state.estatus && !!state.registro));
        if (!retry && previous === key) return;
        previous = key;
        controller?.abort();
        controller = new AbortController();
        const { signal } = controller;
        const narrowed = filters.tabla || filters.numero || filters.q;
        scope.textContent = filters.mercado ? `Total · ${filters.mercado}` : (narrowed ? 'Permisos encontrados' : 'Permisos en el registro');
        subset.textContent = statuses.find(([value]) => value === filters.estatus)?.[1] || '';
        error.hidden = true;
        panel.setAttribute('aria-busy', 'true');

        // Compare both statuses within the selected market, and all markets within the selected status.
        const jobs = [...totals, ...markets].map(button => {
            const field = button.hasAttribute('data-mercado') ? 'mercado' : 'estatus';
            const value = button.dataset[field];
            if (value) button.setAttribute('aria-pressed', String(filters[field] === value));
            const params = { ...filters, [field]: value, pageSize: 1 };
            const id = JSON.stringify(params, Object.keys(params).sort());
            const label = button.querySelector('[data-count]');
            label.textContent = '—';
            return { params, id, label };
        });
        const paint = () => {
            const [total, ...counts] = jobs.map(j => cache.get(j.id));
            const complete = total > 0 && counts[0] + counts[1] === total;
            parts.forEach((part, i) => {
                // Dos arcos desde las doce. Un registro incompleto deja el anillo vacío.
                part.setAttribute('stroke-dasharray', `${complete ? 100 * counts[i] / total : 0} 100`);
                totals[i + 1].querySelector('small').textContent = complete ? ` (${percent.format(counts[i] / total)})` : '';
            });
            const values = counts.slice(2);
            const max = Math.max(1, ...values.map(n => n ?? 0));
            markets.forEach((button, i) => {
                button.querySelector('i').style.width = values[i] ? `max(3px, ${100 * values[i] / max}%)` : '0';
            });
        };
        const pending = jobs.filter(({ id, label }) => {
            if (!cache.has(id)) return true;
            label.textContent = number(cache.get(id));
            return false;
        });
        paint();
        async function worker() {
            while (pending.length && !signal.aborted) {
                const { params, id, label } = pending.shift();
                try {
                    const data = await getPermisos('permisos', params, signal);
                    if (signal.aborted) return;
                    if (!Number.isSafeInteger(data?.total) || data.total < 0) throw new Error('Sin conteo');
                    cache.set(id, data.total);
                    label.textContent = number(data.total);
                    paint();
                } catch {
                    if (!signal.aborted) error.hidden = false;
                }
            }
        }
        return Promise.all([worker(), worker(), worker()]).then(() => {
            if (!signal.aborted) panel.setAttribute('aria-busy', 'false');
        });
    }

    panel.addEventListener('click', event => {
        const button = event.target.closest('button');
        if (!button) return;
        if (button.matches('.pm-to-results')) { showResults(); return; }
        if (button.hasAttribute('data-retry-counts')) { update(currentState, true); return; }
        const field = button.hasAttribute('data-mercado') ? 'mercado' : 'estatus';
        select(field, button.getAttribute('aria-pressed') === 'true' ? '' : button.dataset[field]);
    });
    return { update, destroy: () => controller?.abort() };
}
