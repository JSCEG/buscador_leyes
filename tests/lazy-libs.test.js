import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { loadAnime, loadD3, loadMarked, mayBeMarkdown, readyToDraw } from '../src/lib/lazy-libs.js';
import { articleHtml } from '../src/lib/article-html.js';

describe('libraries loaded on demand', () => {
  afterEach(() => {
    delete globalThis.d3;
    delete globalThis.marked;
    delete globalThis.anime;
  });

  it('marked: draws Markdown tables once an article asks for it', async () => {
    const table = '| a | b |\n|---|---|\n| 1 | 2 |';
    expect(articleHtml(table)).not.toContain('<table');
    await readyToDraw([{ texto: table }]);
    expect(articleHtml(table)).toContain('<table');
  });
  it('marked: does not download it for plain text', async () => {
    await readyToDraw([{ texto: 'Artículo 1. Texto sin formato.' }, { texto: '' }, {}]);
    expect(globalThis.marked).toBeUndefined();
  });
  it('recognizes what may be Markdown', () => {
    expect(mayBeMarkdown('uno | dos')).toBe(true);
    expect(mayBeMarkdown('**uno**')).toBe(true);
    expect(mayBeMarkdown('### uno')).toBe(true);
    expect(mayBeMarkdown('uno * dos # tres')).toBe(false);
    expect(mayBeMarkdown(null)).toBe(false);
  });
  it('d3: brings what the views draw with', async () => {
    const d3 = await loadD3();
    for (const part of ['axisLeft', 'drag', 'forceCollide', 'forceLink', 'forceManyBody', 'forceSimulation', 'forceX', 'forceY', 'max', 'scaleBand', 'scaleLinear', 'select', 'selectAll', 'zoom', 'zoomIdentity']) {
      expect(typeof d3[part] === 'function' || typeof d3[part] === 'object', part).toBe(true);
    }
    expect(globalThis.d3).toBe(d3);
  });
  it('anime: arrives as a function with its stagger', async () => {
    const anime = await loadAnime();
    expect(typeof anime).toBe('function');
    expect(typeof anime.stagger).toBe('function');
    expect(globalThis.anime).toBe(anime);
  });
  it('asks only once', async () => {
    expect(loadMarked()).toBe(loadMarked());
    await loadMarked();
  });
});

describe('the search map while d3 arrives', () => {
  const options = { query: 'red', lawCounts: [], summaries: [] };
  beforeEach(() => { document.body.innerHTML = '<div id="host"></div>'; });
  afterEach(() => { delete globalThis.d3; vi.resetModules(); });

  it('says it is loading, then draws', async () => {
    const { renderSearchGraph } = await import('../src/scripts/search-graph-view.js');
    const host = document.getElementById('host');
    const destroy = renderSearchGraph(host, options);
    expect(host.textContent).toContain('Cargando el mapa');
    await loadD3();
    await vi.waitFor(() => expect(host.querySelector('.sg-canvas')).not.toBeNull());
    destroy();
  });
  it('does not draw into a view that was left', async () => {
    const { renderSearchGraph } = await import('../src/scripts/search-graph-view.js');
    const host = document.getElementById('host');
    renderSearchGraph(host, options)();
    await loadD3();
    await new Promise(resolve => setTimeout(resolve, 0));
    expect(host.querySelector('.sg-canvas')).toBeNull();
  });
});
