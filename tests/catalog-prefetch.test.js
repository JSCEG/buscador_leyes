import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const rpc = vi.fn();
vi.mock('../src/lib/supabase.js', () => ({ supabase: { rpc } }));

const law = { id: '1', titulo: 'Ley', total_articulos: '7' };
const ready = () => new Promise(resolve => window.addEventListener('search-ready', event => resolve(event.detail), { once: true }));

describe('the catalog asked before the app arrives', () => {
  beforeEach(() => {
    vi.resetModules();
    rpc.mockReset();
    vi.stubEnv('VITE_SUPABASE_URL', 'https://base.example');
    vi.stubEnv('VITE_SUPABASE_ANON_KEY', 'llave');
  });
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });

  it('asks what the Supabase client would ask', async () => {
    const fetchMock = vi.fn(() => Promise.resolve({ ok: true, json: () => Promise.resolve([law]) }));
    vi.stubGlobal('fetch', fetchMock);
    const { prefetchCatalog } = await import('../src/lib/catalog-prefetch.js');
    prefetchCatalog();
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe('https://base.example/rest/v1/rpc/leyes_con_conteo');
    expect(init.method).toBe('POST');
    expect(init.headers.apikey).toBe('llave');
    expect(JSON.parse(init.body)).toEqual({ p_titulo: null });
  });
  it('the app uses that answer, with the same numbers, and does not ask again', async () => {
    vi.stubGlobal('fetch', vi.fn(() => Promise.resolve({ ok: true, json: () => Promise.resolve([law]) })));
    const { prefetchCatalog } = await import('../src/lib/catalog-prefetch.js');
    const { initSearch } = await import('../src/scripts/search-engine.js');
    prefetchCatalog();
    const detail = ready();
    await initSearch();
    expect((await detail).totalArticulos).toBe(7);
    expect(rpc).not.toHaveBeenCalled();
  });
  it.each([
    ['answers with an error', () => Promise.resolve({ ok: false, json: () => Promise.resolve({}) })],
    ['fails', () => Promise.reject(new Error('sin red'))],
  ])('if it %s, the app asks the usual way', async (_, answer) => {
    vi.stubGlobal('fetch', vi.fn(answer));
    rpc.mockResolvedValue({ data: [law], error: null });
    const { prefetchCatalog } = await import('../src/lib/catalog-prefetch.js');
    const { initSearch } = await import('../src/scripts/search-engine.js');
    prefetchCatalog();
    const detail = ready();
    await initSearch();
    expect((await detail).totalLeyes).toBe(1);
    expect(rpc).toHaveBeenCalledTimes(1);
  });
  it('gives its answer only once: later reads are fresh', async () => {
    vi.stubGlobal('fetch', vi.fn(() => Promise.resolve({ ok: true, json: () => Promise.resolve([law]) })));
    const { prefetchCatalog, takeCatalog } = await import('../src/lib/catalog-prefetch.js');
    prefetchCatalog();
    expect(await takeCatalog()).toEqual([law]);
    expect(await takeCatalog()).toBeNull();
  });
});
