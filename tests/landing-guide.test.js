import { afterEach, beforeAll, beforeEach, expect, it, vi } from 'vitest';
import { initLandingGuide } from '../src/scripts/landing-guide.js';
import { openOwlGuide } from '../src/scripts/site-intro.js';

const get = selector => document.querySelector(selector);
const panel = () => get('#guia-plata');
const title = () => get('.ruta-titulo').textContent;
const button = attr => get('[data-' + attr + ']');
const playing = () => button('play').getAttribute('aria-label') === 'Pausar recorrido';
const reduced = { matches: false };
const touch = { matches: false };
const home = vi.fn(() => document.documentElement.classList.add('landing-on'));
let guide, frame, observe;

beforeAll(() => {
  document.body.innerHTML = `
    <aside class="bu-riel"><nav class="bu-riel__nav"><div data-nav="permisos"></div></nav></aside>
    <header id="cab-m-actions"></header>
    <div id="landing-view"><div class="lp-first">
      <button class="ruta-start">Tour del búho</button>
      <div class="lp-copy"><div id="landing-search"><input></div></div>
      <div class="plata-owl"><div data-owl-stage><iframe></iframe></div></div>
    </div></div>
    <nav id="bottom-nav"><button data-nav="nav-permisos"></button><button data-more></button></nav>
    <button id="nav-permisos"></button><button id="nav-calculadora"></button>`;
  frame = get('iframe').contentWindow;
  vi.stubGlobal('scrollTo', vi.fn());
  vi.stubGlobal('matchMedia', query => query.includes('coarse') ? touch : reduced);
  vi.stubGlobal('requestAnimationFrame', callback => setTimeout(() => callback(performance.now()), 16));
  vi.stubGlobal('cancelAnimationFrame', id => clearTimeout(id));
  vi.stubGlobal('IntersectionObserver', class {
    constructor(cb) { observe = isIntersecting => cb([{ isIntersecting }]); }
    observe() {}
  });
  guide = initLandingGuide(home);
});
beforeEach(() => {
  vi.useFakeTimers();
  const start = Date.now();
  vi.spyOn(performance, 'now').mockImplementation(() => Date.now() - start);
  document.documentElement.classList.add('landing-on');
  history.replaceState(null, '', '/');
  document.activeElement.blur();
  localStorage.clear();
  reduced.matches = false;
  touch.matches = false;
  observe(true);
});
afterEach(() => {
  guide.reset();
  get('[data-owl-stage]').dispatchEvent(new Event('owl:removed'));
  delete navigator.connection;
  vi.restoreAllMocks();
  vi.useRealTimers();
});
const send = (type, key, source = frame) =>
  window.dispatchEvent(new MessageEvent('message', { source, origin: location.origin, data: { type, key } }));

it('keeps search available on the first visit and starts the tour on request', () => {
  guide.onArrival();
  expect(panel().hidden).toBe(true);
  expect(get('.lp-copy').inert).not.toBe(true);
  history.replaceState(null, '', '/?guia=1');
  guide.onArrival();
  expect(title()).toBe('Buscar');
  expect(playing()).toBe(true);
  expect(get('.lp-copy').inert).toBe(true);
  expect(document.activeElement).toBe(document.body);
  get('.ruta-start').click();
  document.activeElement.blur();
  history.replaceState(null, '', '/');
  guide.onArrival();
  expect(panel().hidden).toBe(true);
  expect(get('.lp-copy').inert).toBe(false);
  expect(get('.ruta-start').textContent).toBe('Tour del búho');
  history.replaceState(null, '', '/?guia=1');
  guide.onArrival();
  expect(playing()).toBe(true);
});

it.each(['/#permisos', '/?guia=1#buscar', '/instalar', '/?code=callback', '/#access_token=test'])(
  'leaves %s alone', url => {
    history.replaceState(null, '', url);
    guide.onArrival();
    expect(panel().hidden).toBe(true);
  },
);

it('respects a search in progress, data saving and reduced motion', () => {
  const input = get('#landing-search input');
  input.focus();
  guide.onArrival();
  expect(panel().hidden).toBe(true);
  input.blur();
  navigator.connection = { saveData: true };
  guide.onArrival();
  expect(panel().hidden).toBe(true);
  delete navigator.connection;
  reduced.matches = true;
  guide.onArrival();
  expect(panel().hidden).toBe(true);
  get('.ruta-start').click();
  expect(panel().hidden).toBe(false);
  expect(playing()).toBe(false);
  button('next').click();
  expect(title()).toBe('Acervo');
  expect(playing()).toBe(false);
});

it('recovers from slow 3D startup and sends the current shot when ready', () => {
  const tell = vi.spyOn(frame, 'postMessage').mockImplementation(() => {});
  history.replaceState(null, '', '/?guia=1');
  guide.onArrival();
  vi.advanceTimersByTime(9600);
  expect(title()).toBe('Acervo');
  send('buho-listo');
  expect(tell).toHaveBeenLastCalledWith({ type: 'guia-plano', key: 'acervo', tour: true, still: false }, location.origin);
  observe(false);
  vi.advanceTimersByTime(8000);
  expect(title()).toBe('Acervo');
  observe(true);
  vi.advanceTimersByTime(7200);
  expect(title()).toBe('Cronología');
});

it('anchors the guide to the speech bubble in viewer coordinates on either layout', () => {
  const tell = vi.spyOn(frame, 'postMessage').mockImplementation(() => {});
  const bubble = get('.plata-owl .ruta-globo');
  const view = vi.spyOn(get('[data-owl-stage]'), 'getBoundingClientRect');
  const tip = vi.spyOn(get('.ruta-pico'), 'getBoundingClientRect');
  vi.spyOn(bubble, 'getBoundingClientRect').mockReturnValue({ top: 200 });
  view.mockReturnValue({ left: 480, top: 140, width: 460 });
  tip.mockReturnValue({ left: 488, top: 290, width: 20, height: 20 });
  history.replaceState(null, '', '/?guia=1');
  guide.onArrival();
  send('buho-listo');
  expect(tell).toHaveBeenCalledWith({ type: 'guia-etiqueta', x: 18, y: 160, edge: 'left' }, location.origin);
  view.mockReturnValue({ left: 18, top: -120, width: 340 });
  tip.mockReturnValue({ left: 82, top: 190, width: 20, height: 20 });
  button('next').click();
  expect(tell).toHaveBeenCalledWith({ type: 'guia-etiqueta', x: 74, y: 320, edge: 'bottom' }, location.origin);
  expect(bubble.querySelector('.ruta-titulo').textContent).toBe('Acervo');
  expect(bubble.querySelector('.ruta-pieza').textContent).toBe('Libros');
  expect(bubble.querySelector('.ruta-texto').textContent).toContain('ley');
  expect(bubble.querySelector('.ruta-ir').textContent).toContain('abrir el acervo');
  get('.ruta-start').click();
  expect(bubble.hidden).toBe(true);
});

it('keeps playback across taps, arrows and step buttons, without overriding a pause', () => {
  send('guia-elegir', 'buscar', window);
  expect(panel().hidden).toBe(true);
  send('guia-elegir', 'cronologia');
  expect(playing()).toBe(true);
  button('next').click();
  expect(title()).toBe('Permisos');
  expect(playing()).toBe(true);
  expect(get('#bottom-nav .ruta-activa').dataset.nav).toBe('nav-permisos');
  expect(get('.bu-riel .ruta-activa').dataset.nav).toBe('permisos');
  send('guia-tecla', 'ArrowLeft');
  expect(title()).toBe('Cronología');
  expect(playing()).toBe(true);
  get('[aria-label="Parada 5 · Polos"]').click();
  expect(playing()).toBe(true);
  button('play').click();
  button('prev').click();
  send('guia-elegir', 'calculadora');
  expect(title()).toBe('Calculadora');
  expect(playing()).toBe(false);
  button('play').click();
  send('guia-pausar');
  expect(playing()).toBe(false);
  send('guia-tecla', 'Escape');
  expect(panel().hidden).toBe(true);
  expect(get('.ruta-activa')).toBeNull();
});

it('names the destination beside the owl on touchscreens and holds it until activation', () => {
  touch.matches = true;
  send('buho-listo');
  send('guia-elegir', 'permisos');
  const link = get('.plata-owl .ruta-ir');
  expect(link.hidden).toBe(false);
  expect(link.textContent).toBe('Toca para ir a Permisos');
  link.focus();
  vi.advanceTimersByTime(9000);
  expect(title()).toBe('Permisos');
  const click = vi.spyOn(get('#nav-permisos'), 'click');
  link.click();
  expect(click).toHaveBeenCalledOnce();
  expect(panel().hidden).toBe(true);
  expect(link.hidden).toBe(true);
});

it('makes the rail preview clickable even before a tour starts', () => {
  send('guia-vista', 'calculadora');
  const link = get('.plata-owl .ruta-ir');
  expect(get('.ruta-globo').hidden).toBe(false);
  expect(get('.ruta-globo .ruta-texto').textContent).toContain('energía');
  expect(panel().hidden).toBe(true);
  expect(link.hidden).toBe(false);
  expect(link.textContent).toBe('Haz clic para abrir la calculadora');
  link.dispatchEvent(new Event('pointerenter'));
  vi.advanceTimersByTime(1100);
  const click = vi.spyOn(get('#nav-calculadora'), 'click');
  link.click();
  expect(click).toHaveBeenCalledOnce();
  expect(link.hidden).toBe(true);
});

it('opens from the mobile header, the rail and Help, including the last stop and its action', () => {
  document.documentElement.classList.remove('landing-on');
  get('.ruta-movil').click();
  expect(home).toHaveBeenCalled();
  expect(playing()).toBe(true);
  guide.reset();
  get('.ruta-rail').click();
  expect(playing()).toBe(true);
  window.scrollTo.mockClear();
  openOwlGuide();
  expect(window.scrollTo).toHaveBeenCalledWith({ top: 0, behavior: 'instant' });
  expect(get('#site-intro')).toBeNull();
  send('buho-listo');
  vi.advanceTimersByTime(56600);
  expect(get('.ruta-num').textContent).toBe('Fin del tour');
  expect(playing()).toBe(false);
  button('play').click();
  expect(playing()).toBe(true);
  expect(title()).toBe('Buscar');
  guide.reset();
  history.replaceState(null, '', '/?guia=calculadora');
  guide.onArrival();
  expect(title()).toBe('Calculadora');
  expect(playing()).toBe(false);
  const click = vi.spyOn(get('#nav-calculadora'), 'click');
  get('.ruta-ir').click();
  expect(click).toHaveBeenCalledOnce();
  expect(panel().hidden).toBe(true);
});

it('opens and closes the tour from the same mobile header button', () => {
  const button = get('#cab-m-actions .ruta-movil');
  button.click();
  expect(button.getAttribute('aria-expanded')).toBe('true');
  expect(get('#guia-plata').hidden).toBe(false);
  button.click();
  expect(get('#guia-plata').hidden).toBe(true);
  expect(button.getAttribute('aria-expanded')).toBe('false');
  expect(button.getAttribute('aria-label')).toBe('Tour del búho');
});
