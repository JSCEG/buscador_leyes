import { afterEach, expect, it, vi } from 'vitest';
import { mountPermitSummary } from '../src/scripts/permit-summary.js';
import { getPermisos, MARKETS } from '../src/lib/permisos-api.js';

vi.mock('../src/lib/permisos-api.js', async original => ({ ...(await original()), getPermisos: vi.fn() }));

function setup() {
    const panel = document.createElement('section');
    const view = mountPermitSummary(panel, vi.fn(), vi.fn());
    const count = selector => panel.querySelector(selector + ' [data-count]').textContent;
    return { panel, view, count };
}

afterEach(() => vi.resetAllMocks());

it('draws both arcs only when the two statuses account for the whole group', async () => {
    const { panel, view } = setup();
    const arcs = () => [...panel.querySelectorAll('.pm-arco')].map(el => el.getAttribute('stroke-dasharray'));
    getPermisos.mockImplementation(async (_, params) => ({
        total: params.q === 'vacío' ? 0 : params.estatus === 'Vigente' ? 3
            : params.estatus === 'No vigente' ? 1 : params.q === 'parcial' ? 6 : 4,
    }));
    await view.update({});
    expect(arcs()).toEqual(['75 100', '25 100']);
    await view.update({ titular: 'parcial' });
    expect(arcs()).toEqual(['0 100', '0 100']);
    await view.update({ titular: 'vacío' });
    expect(arcs()).toEqual(['0 100', '0 100']);
});

it('keeps overlapping market counts separate from the register total and caches them across pages', async () => {
    const { view, count } = setup();
    getPermisos.mockImplementation(async (_, params) => ({ total: params.mercado ? 6 : params.estatus ? 5 : 10 }));
    await view.update({ titular: 'Luz', tabla: 'transporte' });
    expect(count('.pm-total')).toBe('10');
    expect(count('[data-mercado="Petróleo crudo"]')).toBe('6');
    expect(getPermisos).toHaveBeenCalledTimes(3 + MARKETS.length);
    for (const [, params] of getPermisos.mock.calls) {
        expect(params).toMatchObject({ autoridad: 'CNE', pageSize: 1, q: 'Luz', tabla: 'transporte' });
    }
    await view.update({ titular: 'Luz', tabla: 'transporte', start: 20 });
    expect(getPermisos).toHaveBeenCalledTimes(3 + MARKETS.length);
});

it('shows zero only for real zeros and can retry an incomplete breakdown', async () => {
    const { panel, view, count } = setup();
    getPermisos.mockImplementation(async (_, params) => ({ total: params.mercado === 'Gas LP' ? null : 0 }));
    await view.update({});
    expect(count('[data-mercado="Gas LP"]')).toBe('—');
    expect(count('[data-mercado="Gas natural"]')).toBe('0');
    expect(panel.querySelector('.pm-count-error').hidden).toBe(false);
    getPermisos.mockClear().mockResolvedValue({ total: 3 });
    await view.update({}, true);
    expect(getPermisos).toHaveBeenCalledTimes(1);
    expect(count('[data-mercado="Gas LP"]')).toBe('3');
    expect(panel.querySelector('.pm-count-error').hidden).toBe(true);
});

it('ignores a slow previous selection and cancels requests on leaving', async () => {
    const { view, count } = setup();
    let finish;
    const pending = new Promise(resolve => { finish = resolve; });
    getPermisos.mockImplementation(async (_, params) => params.q === 'primera' ? pending : { total: 9 });
    const old = view.update({ titular: 'primera' });
    const firstSignal = getPermisos.mock.calls[0][2];
    await view.update({ titular: 'segunda' });
    expect(firstSignal.aborted).toBe(true);
    finish({ total: 42 });
    await old;
    expect(count('.pm-total')).toBe('9');
    const last = getPermisos.mock.lastCall[2];
    view.destroy();
    expect(last.aborted).toBe(true);
});
