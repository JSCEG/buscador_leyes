import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { authorityTag, renderCneView } from '../src/scripts/cne-view.js';
import { resetTechIndexForTests } from '../src/lib/permit-type.js';
import { buscarPermisos, ligasDePermiso } from '../src/lib/permisos-mapa.js';

vi.mock('../src/lib/supabase.js', () => ({ supabase: {} }));
vi.mock('../src/lib/permisos-mapa.js', async original => ({ ...(await original()), buscarPermisos: vi.fn(), ligasDePermiso: vi.fn(async () => ({ encontrado: false, resoluciones: [] })) }));

const row = { tabla: 'electricidad', numero: 'E/1/GEN/2020', razonSocial: 'Titular', estatus: 'Vigente', ligaPermiso: 'https://drive.cne.gob.mx/x' };
const tick = () => new Promise(resolve => setTimeout(resolve, 5));

describe('permits section', () => {
  let host, view;
  const tabsOf = aut => [...host.querySelectorAll(`.pm-tab-grupo[data-aut="${aut}"] .pm-tab`)].map(tab => tab.textContent.replace('Nuevo', '').trim());
  beforeEach(() => {
    document.body.innerHTML = '<div id="h"></div>';
    host = document.getElementById('h');
    resetTechIndexForTests();
    buscarPermisos.mockResolvedValue({ rows: [{ ...row }], total: 1 });
    vi.stubGlobal('fetch', vi.fn(async () => { throw new Error('sin red'); }));
  });
  afterEach(() => { view?.destroy(); view = null; vi.unstubAllGlobals(); });

  it('groups tabs by authority', () => {
    view = renderCneView(host, () => [], {});
    expect(tabsOf('cne')).toEqual(['Permisos', 'Resoluciones', 'Panorama', 'Trámites', 'Mapa']);
    expect(tabsOf('sener')).toEqual(['Títulos y permisos']);
  });
  it('opens the complete register from the summary instead of limiting the list to recent permits', async () => {
    view = renderCneView(host, () => [], {});
    await tick();
    const status = host.querySelector('.pm-status');
    status.scrollIntoView = vi.fn();
    host.querySelector('.pm-to-results').click();
    await tick();
    expect(buscarPermisos.mock.lastCall[0]).toMatchObject({ registro: true, start: 0 });
    expect(status.scrollIntoView).toHaveBeenCalled();
    expect(host.querySelector('.pm-total').getAttribute('aria-pressed')).toBe('true');
  });
  it('filters by market, status, text and activity together and resets to recent permits', async () => {
    vi.stubGlobal('fetch', vi.fn(async url => {
      if (!url.startsWith('/api/permisos/permisos?')) throw new Error('unavailable');
      const params = new URL(url, 'https://x').searchParams;
      const total = params.get('estatus') === 'Vigente' ? 13 : params.get('estatus') ? 4 : 17;
      return { ok: true, json: async () => ({ total }) };
    }));
    view = renderCneView(host, () => [], {});
    await tick();
    expect(host.querySelector('.pm-total strong').textContent).toBe('17');
    expect(host.querySelector('[data-estatus="Vigente"] small').textContent).toContain('76.5%');
    host.querySelector('[name=titular]').value = 'Solar';
    host.querySelector('[name=tabla]').value = 'electricidad';
    host.querySelector('[data-mercado="Electricidad"]').click();
    host.querySelector('[data-estatus="No vigente"]').click();
    await tick();
    expect(buscarPermisos.mock.lastCall[0]).toMatchObject({ titular: 'Solar', tabla: 'electricidad', mercado: 'Electricidad', estatus: 'No vigente', registro: true, start: 0 });
    expect(host.querySelector('[name=estatus]').value).toBe('No vigente');
    expect(host.querySelector('[data-mercado="Electricidad"]').getAttribute('aria-pressed')).toBe('true');
    expect(host.querySelector('.pm-status').textContent).toContain('Electricidad · No vigente');
    host.querySelector('.pm-form').reset();
    await tick();
    expect(buscarPermisos.mock.lastCall[0]).toMatchObject({ titular: '', tabla: '', mercado: '', estatus: '', registro: false });
    expect(host.querySelector('.pm-market-clear').hidden).toBe(true);
  });
  it('retries a failed permit search with the same filters and displays the recovered page', async () => {
    buscarPermisos.mockRejectedValueOnce(new Error('sin conexión'));
    view = renderCneView(host, () => [], {});
    await tick();
    const firstRequest = buscarPermisos.mock.lastCall[0];
    expect(host.querySelector('.pm-error [role=alert]').textContent).toContain('los permisos');
    host.querySelector('.pm-retry').click();
    await tick();
    expect(buscarPermisos).toHaveBeenLastCalledWith(firstRequest);
    expect(host.querySelector('.pm-error')).toBeNull();
    expect(host.querySelector('.pm-card').textContent).toContain(row.numero);
  });
  it('labels each view with its authority', () => {
    expect(authorityTag('cne')).toContain('Comisión Nacional de Energía');
    expect(authorityTag('sener')).toContain('Secretaría de Energía');
    view = renderCneView(host, () => [], {});
    expect(host.querySelector('[data-authority]').textContent).toContain('CNE');
    expect(host.querySelector('.pm-view').classList.contains('en-sener')).toBe(false);
  });
  it('keeps SENER scrollable and leaves the full-screen map lock to its owner', async () => {
    const { renderCneSenerView } = await import('../src/scripts/cne-sener-view.js');
    vi.stubGlobal('matchMedia', () => ({ matches: true, removeEventListener: vi.fn() }));
    view = renderCneSenerView(host);
    expect(document.body.classList.contains('pmm-open')).toBe(false);
    expect(host.querySelector('[data-map-drag]').getAttribute('aria-pressed')).toBe('false');
    document.body.classList.add('pmm-open');
    try {
      view.destroy();
      view = null;
      expect(document.body.classList.contains('pmm-open')).toBe(true);
    } finally {
      document.body.classList.remove('pmm-open');
    }
  });
  it('shows only the tabs of the authority on screen', () => {
    const shown = aut => !host.querySelector(`.pm-tab-grupo[data-aut="${aut}"]`).hidden;
    view = renderCneView(host, () => [], {});
    expect(shown('cne')).toBe(true);
    expect(shown('sener')).toBe(false);
    view.go({ tab: 'sener' });
    expect(shown('cne')).toBe(false);
    expect(host.querySelector('.pm-view').classList.contains('en-sener')).toBe(true);
    // One tab is no choice: the SENER page has no tab row.
    expect(host.querySelector('.pm-tabs').hidden).toBe(true);
    view.go({ tab: 'mapa' });
    expect(shown('cne')).toBe(true);
    expect(host.querySelector('.pm-tabs').hidden).toBe(false);
  });
  it('switches authority from the page, for phones without the side menu', () => {
    view = renderCneView(host, () => [], {});
    const links = [...host.querySelectorAll('.pm-aut-switch a')];
    expect(links.map(link => [link.textContent, link.getAttribute('href')])).toEqual([['CNE', '#permisos'], ['SENER', '#sener']]);
    expect(links[0].getAttribute('aria-current')).toBe('page');
    view.go({ tab: 'sener' });
    expect(links[1].getAttribute('aria-current')).toBe('page');
    expect(links[0].hasAttribute('aria-current')).toBe(false);
  });
  it('makes the map stand out: its own tab look and an invitation on the permits page', () => {
    view = renderCneView(host, () => [], {});
    const tab = host.querySelector('#pm-tab-mapa');
    expect(tab.classList.contains('is-destacado')).toBe(true);
    expect(tab.querySelector('svg')).not.toBeNull();
    const promo = host.querySelector('.pm-mapa-promo');
    expect(promo.getAttribute('href')).toBe('#mapa-permisos');
    expect(promo.hidden).toBe(false);
    view.go({ tab: 'resoluciones' });
    expect(promo.hidden).toBe(true);
    view.go({ tab: 'sener' });
    expect(promo.hidden).toBe(true);
  });
  it('cards still render, with a type tile, if the technology index fails', async () => {
    view = renderCneView(host, () => [], {});
    for (let i = 0; i < 6; i++) await tick();
    const card = host.querySelector('.pm-card');
    expect(card).not.toBeNull();
    expect(card.querySelector('.bu-ico svg')).not.toBeNull();
    expect(card.querySelector('.pm-tipo').textContent).toContain('Generación');
  });
  it('each card says how many resolutions the permit has, from the Azure links', async () => {
    ligasDePermiso.mockResolvedValueOnce({ encontrado: true, ligaPermiso: 'https://d/p', ligaResolucion: null, resoluciones: [{ numero: 'RES/1', liga: 'https://d/1' }, { numero: 'RES/2', liga: 'https://d/2' }] });
    view = renderCneView(host, () => [], {});
    for (let i = 0; i < 6; i++) await tick();
    expect(host.querySelector('.pm-card .pm-res-count')?.textContent).toBe('2 resoluciones');
  });
  it('a permit joins its resolutions from the table with the newer ones only the links have', async () => {
    const { resolucionesDelPermiso } = await import('../src/scripts/permits-view.js');
    vi.stubGlobal('fetch', vi.fn(async url => ({ ok: true, status: 200, json: async () => (String(url).includes('permiso-resoluciones')
      ? { total: 1, items: [{ numero: 'CNE/RES/062/2026', fecha: '2026-02-11', tipo: 'Modificación de permiso', ligaResolucion: 'https://d/62' }] }
      : {}) })));
    ligasDePermiso.mockResolvedValueOnce({ encontrado: true, ligaPermiso: 'https://d/p', ligaResolucion: 'https://d/62', resoluciones: [{ numero: 'RES/62/2026', liga: 'https://d/62' }, { numero: 'CNE/RES/1379/2026', liga: null }] });
    const { list } = await resolucionesDelPermiso('E/1/GEN/2020');
    expect(list.map(r => [r.numero, r.enTabla])).toEqual([['CNE/RES/062/2026', true], ['CNE/RES/1379/2026', false]]);
  });
});
