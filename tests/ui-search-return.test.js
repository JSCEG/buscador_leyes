import { afterEach, expect, it, vi } from 'vitest';
import { searchArticles, searchCountsByLawId, getArticlesByLaw, getThemesByLawName } from '../src/scripts/search-engine.js';
import { catalogArrives, closePage, openPage } from './helpers/ui-page.js';

vi.mock('../src/lib/supabase.js', () => ({ supabase: {} }));
vi.mock('../src/scripts/search-engine.js', () => ({
  searchArticles: vi.fn(), searchCountsByLawId: vi.fn(), getArticleById: vi.fn(), getArticlesByLaw: vi.fn(),
  getThemesByLawName: vi.fn(), updateArticle: vi.fn(),
}));
vi.mock('../src/scripts/law-presentation.js', () => ({ openLawPresentationDeck: vi.fn(), renderLawPresentationEmbed: vi.fn() }));
afterEach(closePage);

it('vuelve desde una ley a la misma consulta y sus filtros sin publicar la consulta en el enlace', async () => {
  const article = { id: 'a1', ley_origen: 'Ley A', ley_id: 'ley-a', tipo: 'ley', numero: '48',
    articulo_label: 'Artículo 48', texto: 'Texto de interconexión', contenido: '<p>Texto de interconexión</p>' };
  searchArticles.mockResolvedValue({ data: [article], total: 1 });
  searchCountsByLawId.mockResolvedValue([{ ley_id: 'ley-a', count: 1 }]);
  getArticlesByLaw.mockResolvedValue([article]);
  getThemesByLawName.mockResolvedValue([]);
  openPage('/#buscar');
  const { initUI } = await import('../src/scripts/ui.js');
  initUI();
  catalogArrives();
  await vi.advanceTimersByTimeAsync(700);
  const find = q => document.querySelector(q);
  const set = (q, value) => {
    find(q).value = value;
    find(q).dispatchEvent(new Event('input', { bubbles: true }));
  };
  set('#search-input', 'interconexión');
  await vi.advanceTimersByTimeAsync(800);
  find('[data-sheet-open]').click();
  const type = find('#sr-type-filter');
  type.value = 'leyes';
  type.dispatchEvent(new Event('change'));
  await vi.advanceTimersByTimeAsync(500);
  expect(find('.sr-view').classList.contains('is-sheet-open')).toBe(true);
  set('#sr-art-filter', '48');
  await vi.advanceTimersByTimeAsync(600);
  expect(find('#sr-art-filter').value).toBe('48');
  find('.sr-sheet-done').click();
  find('.sr-group-open').click();
  await vi.advanceTimersByTimeAsync(500);
  expect(location.hash).toBe('#ley-ley-a');
  // A selection from the map can be in list mode even when the saved default is the map.
  localStorage.setItem('buscador-vista', 'mapa');
  find('#crumb-resultados').click();
  await vi.advanceTimersByTimeAsync(900);
  expect(location.hash).toBe('#buscar');
  expect(location.search).toBe('');
  expect(find('#search-input').value).toBe('interconexión');
  expect(find('#sr-type-filter').value).toBe('leyes');
  expect(find('#sr-art-filter').value).toBe('48');
  expect(find('.sr-group-title').textContent).toContain('Ley A');
  expect(find('[data-view-mode="lista"]').getAttribute('aria-pressed')).toBe('true');
  expect(localStorage.getItem('buscador-vista')).toBe('mapa');
  localStorage.removeItem('buscador-vista');
  expect(find('[data-sheet-open]').getAttribute('aria-expanded')).toBe('false');
  expect(searchArticles).toHaveBeenLastCalledWith('interconexión', expect.objectContaining({ artNum: '48', lawIds: ['ley-a'] }));
  history.forward();
  await vi.advanceTimersByTimeAsync(900);
  expect(location.hash).toBe('#ley-ley-a');
  expect(find('#crumb-resultados')).toBeTruthy();
});
