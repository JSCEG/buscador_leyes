import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { openOwlGuide } from '../src/scripts/site-intro.js';

const layer = () => document.getElementById('site-intro');
const flush = async () => { for (let i = 0; i < 5; i++) await Promise.resolve(); };

describe('the owl guide', () => {
  const frame = () => layer()?.querySelector('iframe.si-buho3d');
  const say = data => window.dispatchEvent(new MessageEvent('message', { data, origin: location.origin, source: frame().contentWindow }));
  beforeEach(() => {
    vi.useFakeTimers();
    vi.stubGlobal('requestAnimationFrame', callback => setTimeout(() => callback(performance.now() + 2000), 0));
    document.body.innerHTML = '<a id="nav-leyes" href="#acervo"></a>';
  });
  afterEach(() => {
    vi.clearAllTimers();
    vi.useRealTimers();
    vi.unstubAllGlobals();
    delete navigator.connection;
    document.body.innerHTML = '';
    delete document.documentElement.dataset.theme;
    document.documentElement.classList.remove('intro-on');
  });

  it('loads the owl in the theme of the site, and shows it once it draws', async () => {
    document.documentElement.dataset.theme = 'dark';
    openOwlGuide();
    expect(frame().getAttribute('src')).toBe('/intro/buho.html?tema=oscuro&modo=guia');
    expect(layer().classList.contains('is-oscuro')).toBe(true);
    expect(layer().classList.contains('is-buho3d-on')).toBe(false);
    say({ type: 'buho-listo' });
    await flush();
    expect(layer().classList.contains('is-buho3d-on')).toBe(true);
    // it waits for the visitor: no timer closes it
    await vi.advanceTimersByTimeAsync(30000);
    expect(layer()).toBeTruthy();
  });
  it('can open straight on its menu, without the tour', () => {
    openOwlGuide({ tour: false });
    expect(frame().getAttribute('src')).toBe('/intro/buho.html?tema=claro&recorrido=no&modo=guia');
  });
  it('goes to the section the visitor picks, opening from the eye', async () => {
    const click = vi.fn();
    document.getElementById('nav-leyes').addEventListener('click', click);
    const done = openOwlGuide();
    say({ type: 'buho-listo' });
    await flush();
    say({ type: 'buho-ir', seccion: 'acervo', ojo: [300, 200] });
    expect(layer().style.getPropertyValue('--ix')).toBe('300px');
    await vi.advanceTimersByTimeAsync(1000);
    await done;
    await flush();
    expect(layer()).toBeNull();
    expect(click).toHaveBeenCalledTimes(1);
  });
  it('ignores messages from other windows', async () => {
    openOwlGuide();
    window.dispatchEvent(new MessageEvent('message', { data: { type: 'buho-listo' }, origin: location.origin, source: window }));
    await flush();
    expect(layer().classList.contains('is-buho3d-on')).toBe(false);
  });
  it('can be skipped while the owl loads', async () => {
    const done = openOwlGuide();
    layer().querySelector('.si-skip').click();
    await vi.advanceTimersByTimeAsync(50);
    await done;
    expect(layer()).toBeNull();
  });
  it('«Guía rápida» opens the owl with its tour, as a quick tutorial', () => {
    document.body.insertAdjacentHTML('beforeend', '<button data-abrir-buho><svg></svg></button>');
    document.querySelector('[data-abrir-buho] svg').dispatchEvent(new MouseEvent('click', { bubbles: true }));
    expect(frame().getAttribute('src')).toBe('/intro/buho.html?tema=claro&modo=guia');
    // a second click while it is open does not stack another one
    document.querySelector('[data-abrir-buho]').click();
    expect(document.querySelectorAll('#site-intro')).toHaveLength(1);
  });
  it('its tour replaces the classic welcome tour', async () => {
    localStorage.removeItem('bienvenida-v1');
    openOwlGuide();
    say({ type: 'buho-listo' });
    await flush();
    expect(localStorage.getItem('bienvenida-v1')).toBe('1');
  });
  const playsTheClassicTour = async () => {
    await vi.advanceTimersByTimeAsync(1000);
    await flush();
    expect(layer()).toBeNull();
    expect(document.getElementById('welcome-tour')).toBeTruthy();
    document.getElementById('welcome-tour').remove();
  };
  it('without WebGL, it plays the classic tour', async () => {
    openOwlGuide();
    say({ type: 'buho-error' });
    await flush();
    await playsTheClassicTour();
  });
  it('plays the classic tour if the owl does not answer in time', async () => {
    openOwlGuide();
    await vi.advanceTimersByTimeAsync(7100);
    await playsTheClassicTour();
  });
  it('does not load the owl when the visitor saves data', async () => {
    navigator.connection = { saveData: true };
    openOwlGuide();
    expect(frame()).toBeFalsy();
    await flush();
    await playsTheClassicTour();
  });
  it('the brand (the S) only goes home: it does not load the owl', () => {
    document.body.insertAdjacentHTML('beforeend', '<a href="#x" id="brand-home"><svg></svg></a>');
    document.querySelector('#brand-home svg').dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
    expect(layer()).toBeNull();
  });
  it('«Abrir la guía» of the landing opens the owl as a quick guide', () => {
    document.body.insertAdjacentHTML('beforeend', '<button type="button" data-abrir-buho>Abrir la guía</button>');
    document.querySelector('[data-abrir-buho]').click();
    expect(frame().getAttribute('src')).toBe('/intro/buho.html?tema=claro&modo=guia');
  });
});
