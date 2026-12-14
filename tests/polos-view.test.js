import { afterEach, describe, expect, it, vi } from 'vitest';
import { renderPolosView } from '../src/scripts/polos-view.js';

vi.mock('../src/lib/map-common.js', () => ({
  baseLayers: () => () => {},
  networkLayers: () => ({}),
  NETWORKS: [],
}));

let view;
afterEach(() => {
  view?.destroy();
  document.body.replaceChildren();
  vi.unstubAllGlobals();
});

describe('navegación de Polos', () => {
  it('mantiene la definición, los filtros y la ruta al saltar entre mapa y estados', async () => {
    const host = document.createElement('div');
    document.body.append(host);
    const data = {
      corte: '2026-11-10',
      definicion: 'Definición oficial. La figura nació en el Istmo.',
      polos: [
        { id: 'p1', figura: 'PODEBI', estado: 'Chiapas', nombre: 'Arriaga', estatus: 'vigente', lat: 16.23, lng: -93.9 },
        { id: 'p2', figura: 'PODECOBI', estado: 'Campeche', nombre: 'Campeche', estatus: 'vigente' },
      ],
    };
    vi.stubGlobal('fetch', async url => ({ ok: true, json: async () => url.endsWith('polos.json') ? data : { features: [] } }));
    vi.stubGlobal('matchMedia', () => ({ matches: true }));
    const onRoute = vi.fn();
    view = renderPolosView(host, { onRoute });
    await vi.waitFor(() => expect(host.querySelector('[data-list] button')).toBeTruthy());
    const row = host.querySelector('[data-polo="p1"]');
    row.focus();
    expect(host.querySelector('.pl-pin.pl-preview')).toBeTruthy();
    expect(row.getAttribute('aria-pressed')).toBe('false');
    row.blur();
    expect(host.querySelector('.pl-pin.pl-preview')).toBeNull();
    const about = host.querySelector('details');
    about.querySelector('summary').click();
    expect(about.open).toBe(true);
    expect(about.textContent).toContain('La figura nació en el Istmo.');
    host.querySelector('[data-figura="PODEBI"]').click();
    expect(host.querySelector('[data-figura][aria-pressed=true]').dataset.figura).toBe('PODEBI');
    expect(host.querySelectorAll('[data-list] button')).toHaveLength(1);
    for (const button of host.querySelectorAll('[data-jump]')) {
      const target = document.getElementById(button.getAttribute('aria-controls'));
      target.scrollIntoView = vi.fn();
      button.click();
      expect(document.activeElement).toBe(target);
      expect(target.scrollIntoView).toHaveBeenCalledWith({ behavior: 'instant', block: 'start' });
    }
    expect(host.querySelector('[data-list]').textContent).toContain('Arriaga');
    expect(host.querySelector('[data-list]').textContent).not.toContain('Campeche');
    expect(onRoute).not.toHaveBeenCalled();
  });
});
