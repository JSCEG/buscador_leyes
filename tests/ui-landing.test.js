import { readFileSync } from 'node:fs';
import { afterEach, expect, it, vi } from 'vitest';
import { searchArticles, searchCountsByLawId } from '../src/scripts/search-engine.js';
import { mountAuthModal, mountAdminPanel } from '../src/lib/deferred-markup.js';

vi.mock('../src/lib/supabase.js', () => ({ supabase: {} }));
vi.mock('../src/scripts/search-engine.js', () => ({
  searchArticles: vi.fn(), searchCountsByLawId: vi.fn(), getArticleById: vi.fn(), getArticlesByLaw: vi.fn(),
  getThemesByLawName: vi.fn(), updateArticle: vi.fn(),
}));
vi.mock('../src/scripts/law-presentation.js', () => ({ openLawPresentationDeck: vi.fn(), renderLawPresentationEmbed: vi.fn() }));

const summaries = [
  { id: '8e404121-3502-4f47-937d-a43762c52da8', titulo: 'Ley del Sector Eléctrico', siglas: 'LSE', tipo: 'ley', fecha_publicacion: '2025-03-18', articulos: 207, temas_clave: [], url_original: null },
];

afterEach(() => {
  vi.clearAllTimers();
  vi.useRealTimers();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

it('keeps the same landing and owl when coming back from the guide and the search', async () => {
  vi.useFakeTimers();
  vi.stubGlobal('requestAnimationFrame', cb => setTimeout(() => cb(Date.now()), 0));
  vi.stubGlobal('cancelAnimationFrame', clearTimeout);
  vi.stubGlobal('matchMedia', q => ({ matches: q.includes('reduce'), addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {} }));
  vi.spyOn(window, 'scrollTo').mockImplementation(() => {});
  searchArticles.mockResolvedValue({ data: [], total: 0 });
  searchCountsByLawId.mockResolvedValue([]);
  document.body.innerHTML = new DOMParser().parseFromString(readFileSync('index.html', 'utf8'), 'text/html').body.innerHTML; mountAuthModal(); mountAdminPanel();
  history.replaceState(null, '', '/');
  document.documentElement.classList.add('landing-on');
  localStorage.clear();

  // index.html already painted the landing: starting the app must not take it away, not even for a moment
  const removed = vi.spyOn(document.documentElement.classList, 'remove');
  const { initUI } = await import('../src/scripts/ui.js');
  initUI();
  await vi.advanceTimersByTimeAsync(150);

  const landing = () => document.documentElement.classList.contains('landing-on');
  expect(landing()).toBe(true);
  expect(removed).not.toHaveBeenCalledWith('landing-on');
  expect(window.scrollTo).not.toHaveBeenCalled();
  removed.mockRestore();
  expect(document.body.classList.contains('home-active')).toBe(false);
  expect(document.querySelector('#home-view .sh-tome')).toBeNull();
  expect(document.getElementById('site-intro')).toBeNull();
  expect(document.querySelectorAll('html.landing-on #landing-view .atlas-item')).toHaveLength(10);
  expect(location.hash).toBe('');

  window.dispatchEvent(new CustomEvent('search-ready', { detail: { summaries, relaciones: [] } }));
  await vi.advanceTimersByTimeAsync(2000);
  expect(document.querySelector('#landing-view [data-landing-bars] a')).not.toBeNull();
  expect(document.querySelector('#landing-view [data-landing-figures]').textContent).toContain('207');
  expect(landing()).toBe(true);
  // the landing is the welcome: the tour never covers it, and a late catalog does not pull the visitor away
  expect(document.getElementById('welcome-tour')).toBeNull();

  const stage = document.querySelector('.lp-first [data-owl-stage]');
  document.querySelector('.ruta-start').click();
  expect(document.querySelector('#guia-plata').hidden).toBe(false);
  expect(document.querySelectorAll('.ruta-tramos button')).toHaveLength(8);
  expect(document.querySelector('.ruta-tramos button:last-child').title).toBe('Calculadora');
  document.querySelector('[data-next]').click();
  expect(document.querySelector('.ruta-titulo').textContent).toBe('Acervo');
  document.getElementById('brand-home').click();
  await vi.advanceTimersByTimeAsync(150);
  expect(landing()).toBe(true);
  expect(window.scrollTo).toHaveBeenCalledWith({ top: 0, behavior: 'instant' });
  expect(document.querySelector('#guia-plata').hidden).toBe(true);
  expect(document.querySelector('.lp-copy').inert).toBe(false);
  expect(document.getElementById('site-intro')).toBeNull();
  const theme = document.querySelector('#mobile-theme-toggle');
  theme.click();
  expect(theme.getAttribute('aria-label')).toBe('Activar modo día');
  expect(document.querySelector('[data-quick-theme="dark"]').getAttribute('aria-pressed')).toBe('true');
  document.querySelector('[data-quick-theme="light"]').click();
  expect(theme.getAttribute('aria-label')).toBe('Activar modo noche');
  expect(localStorage.getItem('app-theme')).toBe('light');
  theme.click();
  expect(localStorage.getItem('app-theme')).toBe('dark');

  const form = document.getElementById('landing-search');
  form.querySelector('input').value = 'interconexión';
  form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
  await vi.advanceTimersByTimeAsync(150);
  expect(landing()).toBe(false);
  expect(document.getElementById('search-input').value).toBe('interconexión');
  expect(document.querySelectorAll('html.landing-on #landing-view .atlas-item')).toHaveLength(0);

  document.querySelector('[data-brand-home]').click();
  await vi.advanceTimersByTimeAsync(150);
  expect(landing()).toBe(true);
  expect(document.querySelectorAll('[data-owl-stage]')).toHaveLength(1);
  expect(document.querySelector('.lp-first [data-owl-stage]')).toBe(stage);
  expect(document.documentElement.dataset.theme).toBe('dark');
  expect(document.querySelector('a[href*="/intro/plata/visor"]')).toBeNull();
  document.querySelector('[data-abrir-buho]').click();
  expect(document.getElementById('site-intro')).toBeNull();
  expect(document.querySelector('#guia-plata').hidden).toBe(false);
});
