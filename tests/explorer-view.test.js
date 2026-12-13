import { beforeEach, afterEach, describe, expect, it, vi } from 'vitest';
import seed from '../src/data/explorer-catalog.json';

const services = vi.hoisted(() => ({ load: vi.fn(), allowed: vi.fn(), editor: vi.fn(), authCallbacks: [] }));
vi.mock('../src/lib/explorer-store.js', () => ({ loadExplorerCatalog: services.load, canPublishExplorer: services.allowed }));
vi.mock('../src/scripts/explorer-editor.js', () => ({ openExplorerEditor: services.editor }));
vi.mock('../src/scripts/auth.js', () => ({ onAuthChange: callback => { services.authCallbacks.push(callback); } }));
import { renderAnalisisView } from '../src/scripts/explorer-view.js';

let container;
const clone = value => JSON.parse(JSON.stringify(value));
beforeEach(() => {
  vi.clearAllMocks(); services.authCallbacks.length = 0;
  services.load.mockResolvedValue({ catalog: clone(seed), source: 'bundled' });
  services.allowed.mockResolvedValue(false);
  container = document.createElement('div'); document.body.replaceChildren(container);
});
afterEach(() => { document.body.replaceChildren(); vi.restoreAllMocks(); });

describe('explorador parametrizable en la vista pública', () => {
  it('renders a new collection and entity from data without adding a renderer branch', async () => {
    const catalog = clone(seed);
    catalog.entities.push({ id: 'concepto-prueba', type: 'concepto', title: 'Tema adicional de prueba', description: 'Contenido de prueba, no publicado.', aliases: ['Ejemplo'], references: [] });
    catalog.topics.push({ id: 'coleccion-prueba', title: 'Colección adicional', summary: 'Prueba del contrato', entityIds: ['concepto-prueba'], rootEntityId: 'concepto-prueba' });
    services.load.mockResolvedValue({ catalog });
    await renderAnalisisView(container, { topicId: 'coleccion-prueba', entityId: 'concepto-prueba' });
    expect(container.querySelector('h2').textContent).toBe('Tema adicional de prueba');
    expect(container.querySelector('[data-select-topic="coleccion-prueba"]').getAttribute('aria-pressed')).toBe('true');
    expect(container.textContent).toContain('Todavía no hay artículos enlazados a esta ficha');
    expect(container.querySelector('main')).toBeNull();
  });

  it('searches an alias, changes entity and emits the established navigation and article contracts', async () => {
    const navigate = vi.fn(), openArticle = vi.fn();
    document.addEventListener('analisis:stateChange', navigate);
    document.addEventListener('analisis:openArticle', openArticle);
    await renderAnalisisView(container);
    const search = container.querySelector('#explorer-search');
    search.value = 'pladese'; search.dispatchEvent(new Event('input'));
    const results = container.querySelectorAll('[data-explorer-results] button');
    expect(results).toHaveLength(1); results[0].click();
    expect(container.querySelector('h2').textContent).toContain('Sector Eléctrico');
    expect(navigate.mock.calls[0][0].detail).toEqual({ topicId: 'planeacion-vinculante', entityId: 'pladese' });
    container.querySelector('[data-open-article]').click();
    expect(openArticle.mock.calls[0][0].detail.id).toMatch(/^[0-9a-f-]{36}$/);
    document.removeEventListener('analisis:stateChange', navigate);
    document.removeEventListener('analisis:openArticle', openArticle);
  });

  it('keeps unlinked evidence visible and does not create broken article buttons', async () => {
    await renderAnalisisView(container, { topicId: 'consejos-comites', entityId: 'comite-cientifico' });
    expect(container.textContent).toContain('Aún no está enlazada al acervo');
    const articleIds = [...container.querySelectorAll('[data-open-article]')].map(button => button.dataset.openArticle);
    expect(articleIds.every(id => /^[0-9a-f-]{36}$/.test(id))).toBe(true);
  });

  it('escapes imported markup and ignores unsafe source URLs at the rendering boundary', async () => {
    const catalog = clone(seed);
    const entity = catalog.entities.find(item => item.id === 'tema-planeacion-vinculante');
    entity.title = '<img src=x onerror=alert(1)>';
    entity.description = '<script>bad()</script>';
    entity.references = [{ label: '<b>malicious</b>', url: 'javascript:alert(1)' }];
    services.load.mockResolvedValue({ catalog });
    await renderAnalisisView(container);
    expect(container.querySelector('h2').textContent).toBe(entity.title);
    expect(container.querySelector('script, img, a[href^="javascript:"]')).toBeNull();
  });

  it('does not replace the search field when a late permissions response arrives', async () => {
    let resolvePermission;
    services.allowed.mockReturnValue(new Promise(resolve => { resolvePermission = resolve; }));
    await renderAnalisisView(container);
    const search = container.querySelector('#explorer-search');
    search.focus(); search.value = 'pla'; search.dispatchEvent(new Event('input'));
    resolvePermission(false); await Promise.resolve(); await Promise.resolve();
    expect(container.querySelector('#explorer-search')).toBe(search);
    expect(document.activeElement).toBe(search);
    expect(search.value).toBe('pla');
  });

  it('hides content management from visitors the server does not recognize as admins', async () => {
    await renderAnalisisView(container);
    await Promise.resolve(); await Promise.resolve();
    expect(container.querySelector('[data-edit-catalog]')).toBeNull();
  });

  it('previews a local revision explicitly and returns to the published catalog', async () => {
    services.allowed.mockResolvedValue(true);
    services.editor.mockImplementation(({ catalog, onPreview }) => {
      const draft = clone(catalog); draft.entities[0].title = 'Cambio en borrador'; onPreview(draft);
    });
    await renderAnalisisView(container);
    await vi.waitFor(() => expect(container.querySelector('[data-edit-catalog]')).not.toBeNull());
    container.querySelector('[data-edit-catalog]').click(); await Promise.resolve();
    expect(container.querySelector('h2').textContent).toBe('Cambio en borrador');
    expect(container.textContent).toContain('Vista previa de un borrador local');
    container.querySelector('[data-return-published]').click();
    expect(container.querySelector('h2').textContent).toBe(seed.entities[0].title);
    expect(container.querySelector('[data-return-published]')).toBeNull();
  });
});

describe('análisis conectado al acervo', () => {
  const laws = [
    { id: 'l-pladese', titulo: 'Acuerdo por el que la Secretaría de Energía emite el Plan de Desarrollo del Sector Eléctrico', siglas: 'PLADESE', tipo: 'acuerdo', temas_clave: ['Planeación vinculante'] },
    { id: 'l-lse', titulo: 'Ley del Sector Eléctrico', siglas: 'LSE', tipo: 'ley', temas_clave: ['Planeación Vinculante', 'Interconexión', 'Texto original'] },
  ];
  const ready = () => window.dispatchEvent(new CustomEvent('search-ready', { detail: { summaries: laws } }));

  it('activa el panel correspondiente al pulsar el texto o el contador de las pestañas', async () => {
    ready();
    await renderAnalisisView(container, { topicId: 'planeacion-vinculante' });
    for (const selector of ['[data-tab="themes"] span', '[data-tab="routes"] .nx-count']) {
      const label = container.querySelector(selector);
      label.click();
      const tab = label.closest('[role=tab]');
      expect(container.querySelectorAll('[role=tab][aria-selected=true]')).toHaveLength(1);
      expect(tab.getAttribute('aria-selected')).toBe('true');
      expect(document.getElementById(tab.getAttribute('aria-controls')).hidden).toBe(false);
    }
  });

  it('hides boilerplate thematic links and opens matching acervo instruments', async () => {
    ready();
    const openLaw = vi.fn();
    document.addEventListener('analisis:openLaw', openLaw);
    await renderAnalisisView(container, { topicId: 'planeacion-vinculante', entityId: 'pladese' });
    expect(container.textContent).not.toContain('recorrido editorial «Planeación Vinculante»');
    container.querySelector('[data-open-law="l-pladese"]').click();
    expect(openLaw.mock.calls[0][0].detail).toEqual({ id: 'l-pladese' });
    document.removeEventListener('analisis:openLaw', openLaw);
  });

  it('draws the collection map on the fly and opens loaded laws from it', async () => {
    ready();
    const openLaw = vi.fn();
    document.addEventListener('analisis:openLaw', openLaw);
    await renderAnalisisView(container, { topicId: 'planeacion-vinculante' });
    const graph = container.querySelector('[data-graph]');
    expect(graph.querySelectorAll('.nx-node-entity')).toHaveLength(11);
    expect(graph.querySelector('[data-node="law:lpte"]').classList.contains('is-external')).toBe(true);
    graph.querySelector('[data-node="law:pladese"]').click();
    expect(openLaw.mock.calls[0][0].detail).toEqual({ id: 'l-pladese' });
    graph.querySelector('[data-node="pladese"]').click();
    expect(container.querySelector('h2').textContent).toContain('Sector Eléctrico');
    expect(graph.isConnected).toBe(true); // selecting inside the topic keeps the drawn map
    document.removeEventListener('analisis:openLaw', openLaw);
  });

  it('switches topics from the cards and lists acervo themes without editorial tags', async () => {
    ready();
    await renderAnalisisView(container);
    container.querySelector('[data-select-topic="justicia-energetica"]').click();
    expect(container.querySelector('[data-select-topic="justicia-energetica"]').getAttribute('aria-pressed')).toBe('true');
    container.querySelector('[data-tab="themes"]').click();
    const themes = [...container.querySelectorAll('.nx-theme-label')].map(node => node.textContent);
    expect(themes).toEqual(['Planeación vinculante', 'Interconexión']);
    container.querySelector('[data-theme="planeacion vinculante"]').click();
    expect(container.querySelectorAll('.nx-theme-detail [data-open-law]')).toHaveLength(2);
  });
});

describe('video explicativo del recorrido', () => {
  it('shows the planeación vinculante video without autoplay, with subtitles and citable sources', async () => {
    const openArticle = vi.fn();
    document.addEventListener('analisis:openArticle', openArticle);
    await renderAnalisisView(container, { topicId: 'planeacion-vinculante' });
    const video = container.querySelector('[data-explorer-topic] .nx-video video');
    expect(video).not.toBeNull();
    expect(video.hasAttribute('autoplay')).toBe(false);
    expect(video.getAttribute('preload')).toBe('none');
    expect(video.getAttribute('poster')).toBe('/video/planeacion-vinculante.webp');
    expect(video.querySelector('source').getAttribute('src')).toMatch(/^https:\/\/cdn\.sassoapps\.com\/.+\/planeacion-vinculante-[0-9a-f]{10}\.mp4$/);
    const track = video.querySelector('track');
    expect(track.getAttribute('src')).toBe('/video/planeacion-vinculante.vtt');
    expect(track.getAttribute('srclang')).toBe('es');
    const sources = container.querySelectorAll('[data-video-article]');
    expect(sources).toHaveLength(7);
    sources[1].click();
    const detail = openArticle.mock.calls[0][0].detail;
    expect(detail.id).toBe(sources[1].dataset.videoArticle);
    expect(detail.list).toHaveLength(7);
    document.removeEventListener('analisis:openArticle', openArticle);
  });

  it('keeps the video when an entity changes and leaves topics without a video untouched', async () => {
    await renderAnalisisView(container, { topicId: 'planeacion-vinculante' });
    const video = container.querySelector('.nx-video video');
    container.querySelector('[data-select-entity="pladese"]').click();
    expect(container.querySelector('.nx-video video')).toBe(video);
    container.querySelector('.nx-topic-card[data-select-topic="consejos-comites"]').click();
    expect(container.querySelector('.nx-video')).toBeNull();
  });
});
