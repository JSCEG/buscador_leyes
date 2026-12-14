import { readFileSync } from 'node:fs';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { figuresLine } from '../src/lib/landing-model.js';
import { renderLandingView } from '../src/scripts/landing-view.js';

const LSE = '8e404121-3502-4f47-937d-a43762c52da8';
const RLSH = 'bdfc48ed-5ff9-4746-9251-6e1fdc989c58';
const PLADESE = 'c30cb5dd-e944-52fd-8818-518a56b57fae';
const doc = (id, tipo, extra = {}) => ({ id, titulo: `Documento ${id}`, siglas: id.slice(0, 3).toUpperCase(), tipo, articulos: 10, fecha_publicacion: '2025-03-18', temas_clave: [], ...extra });
const summaries = [doc(LSE, 'ley'), doc(RLSH, 'reglamento'), doc(PLADESE, 'acuerdo'), doc('otra', 'ley')];

let host;
let view;
const mount = options => { view = renderLandingView(host, { onSearch: vi.fn(), ...options }); return view; };

beforeEach(() => {
  const page = new DOMParser().parseFromString(readFileSync('index.html', 'utf8'), 'text/html');
  document.body.innerHTML = '';
  host = document.adoptNode(page.getElementById('landing-view'));
  document.body.append(host);
  localStorage.clear();
  delete window.__landingQuery;
});
afterEach(() => { view?.destroy(); view = null; vi.unstubAllGlobals(); });

describe('catalog on the first screen', () => {
  it('provides ten accessible destinations around a single owl, even before the catalog arrives', () => {
    const atlas = host.querySelector('.plata-atlas');
    expect(atlas.querySelectorAll('[data-owl-stage]')).toHaveLength(1);
    expect([...atlas.querySelectorAll('nav')].map(nav => nav.children.length)).toEqual([5, 5]);
    const targets = [...atlas.querySelectorAll('.atlas-item')].map(item => item.getAttribute('href') || item.dataset.landingGo);
    expect(targets).toEqual(['#acervo', '#cronologia', '#permisos', '#mapa-permisos', '#polos', '#explorar', 'nav-stats', '#como-funciona', '#reto', '#calculadora']);
  });
  it('fills the bars with links to each collection, and the figures', () => {
    mount({});
    view.setCatalog(summaries);
    const bars = [...host.querySelectorAll('[data-landing-bars] a')];
    expect(bars.map(bar => bar.getAttribute('href'))).toEqual(['#acervo?grupo=leyes', '#acervo?grupo=reglamentos', '#acervo?grupo=acuerdos']);
    expect(bars[0].textContent).toContain('Leyes');
    expect(bars[0].textContent).toContain('2');
    expect(host.querySelector('[data-landing-card]').dataset.state).toBe('ready');
    expect(host.querySelector('[data-landing-figures]').textContent.replace(/\s+/g, ' ').trim()).toBe(figuresLine({ documentos: 4, articulos: 40 }));
  });
  it('updates the collection shelf, its accessible counts and its relative bars together', () => {
    mount({ summaries });
    const links = () => [...host.querySelectorAll('[data-landing-bars] a')];
    const labels = () => links().map(link => link.getAttribute('aria-label'));
    const widths = () => links().map(link => parseFloat(link.querySelector('.lp-meter').style.getPropertyValue('--w')));
    expect(labels()).toEqual(['Leyes, 2 documentos', 'Reglamentos, 1 documento', 'Acuerdos, 1 documento']);
    expect(widths()).toEqual([100, 50, 50]);
    for (const link of links()) {
      expect(link.querySelector('.lp-volume svg[aria-hidden="true"]')).not.toBeNull();
      expect(link.getAttribute('href')).toBe('#acervo?grupo=' + link.dataset.category);
      expect(link.target).toBe('');
    }
    view.setCatalog([doc('otra', 'ley')]);
    expect(labels()).toEqual(['Leyes, 1 documento']);
    expect(widths()).toEqual([100]);
    view.setCatalog([]);
    expect(links()).toHaveLength(0);
    expect(host.querySelector('.lp-more').getAttribute('href')).toBe('#acervo');
  });
  it('shows the last visit figures while it loads, and no number without them', () => {
    mount({});
    expect(host.querySelector('[data-landing-figures]').textContent.trim()).toBe('');
    view.destroy();
    localStorage.setItem('intro-cifras', JSON.stringify({ leyes: 126, articulos: 5879 }));
    mount({});
    expect(host.querySelector('[data-landing-figures]').textContent.replace(/\s+/g, ' ').trim()).toBe('5,879 artículos en 126 documentos');
  });
  it('hides card and figures when the catalog fails, and search still works', () => {
    const onSearch = vi.fn();
    mount({ onSearch });
    view.setFailed();
    expect(host.querySelector('[data-landing-card]').dataset.state).toBe('failed');
    expect(host.querySelector('[data-landing-figures]').textContent).toBe('');
    host.querySelector('#landing-search input').value = 'tarifa';
    host.querySelector('#landing-search').dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
    expect(onSearch).toHaveBeenCalledWith('tarifa');
  });
});


describe('search', () => {
  const submit = text => {
    host.querySelector('#landing-search input').value = text;
    host.querySelector('#landing-search').dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
  };
  it('searches what was typed, trimmed, and ignores an empty box', () => {
    const onSearch = vi.fn();
    mount({ onSearch });
    submit('  interconexión ');
    expect(onSearch).toHaveBeenCalledWith('interconexión');
    submit('   ');
    expect(onSearch).toHaveBeenCalledTimes(1);
  });
  it('runs once what was typed before the app started, when it is told to and not while it mounts', () => {
    const onSearch = vi.fn();
    window.__landingQuery = 'artículo 12';
    mount({ onSearch });
    expect(onSearch).not.toHaveBeenCalled();
    view.runPendingSearch();
    expect(onSearch).toHaveBeenCalledTimes(1);
    expect(onSearch).toHaveBeenCalledWith('artículo 12');
    expect(window.__landingQuery).toBeUndefined();
    view.runPendingSearch();
    view.destroy();
    mount({ onSearch });
    view.runPendingSearch();
    expect(onSearch).toHaveBeenCalledTimes(1);
  });
  it('searches from the landing examples', () => {
    const onSearch = vi.fn();
    mount({ onSearch });
    host.querySelector('[data-query="interconexión"]').click();
    expect(onSearch).toHaveBeenCalledWith('interconexión');
  });
});

describe('links of the landing', () => {
  it('uses same-tab navigation unless the user explicitly modifies the click', () => {
    const target = document.createElement('a');
    target.id = 'nav-leyes';
    const opened = vi.fn(event => event.preventDefault());
    target.addEventListener('click', opened);
    document.body.append(target);
    mount({});
    const link = host.querySelector('.plata-census');
    const modified = new MouseEvent('click', { bubbles: true, cancelable: true, ctrlKey: true });
    link.dispatchEvent(modified);
    expect(modified.defaultPrevented).toBe(false);
    expect(opened).not.toHaveBeenCalled();
    const plain = new MouseEvent('click', { bubbles: true, cancelable: true });
    link.dispatchEvent(plain);
    expect(plain.defaultPrevented).toBe(true);
    expect(opened).toHaveBeenCalledTimes(1);
  });
});

describe('compact landing', () => {
  it('keeps the same owl before and after navigating, without duplicating the controls', () => {
    mount({});
    expect(host.querySelectorAll('[target="_blank"]')).toHaveLength(0);
    const stage = host.querySelector('.lp-first [data-owl-stage]');
    expect(stage.querySelectorAll('img')).toHaveLength(2);
    expect(host.querySelector('.ruta-start').textContent).toContain('Tour del búho');
    expect(host.querySelector('[data-landing-gallery] [data-owl-stage]')).toBeNull();
    view.destroy();
    mount({});
    expect(host.querySelectorAll('[data-owl-stage]')).toHaveLength(1);
    expect(host.querySelector('[data-owl-stage]')).toBe(stage);
    expect(host.querySelector('iframe')).toBeNull();
  });
  it('does not rebuild twice nor keep old listeners when it comes back', () => {
    const onSearch = vi.fn();
    mount({ onSearch });
    view.destroy();
    mount({ onSearch });
    expect(host.querySelectorAll('.atlas-item')).toHaveLength(10);
    host.querySelector('#landing-search input').value = 'tarifa';
    host.querySelector('#landing-search').dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
    expect(onSearch).toHaveBeenCalledTimes(1);
  });
  it('answers the links of its footer', () => {
    const onLegal = vi.fn();
    const onFeedback = vi.fn();
    mount({ onLegal, onFeedback });
    const link = host.querySelector('[data-legal="privacidad"]');
    const click = new MouseEvent('click', { bubbles: true, cancelable: true });
    link.dispatchEvent(click);
    expect(onLegal).toHaveBeenCalledWith('privacidad');
    expect(click.defaultPrevented).toBe(true);
    host.querySelector('[data-feedback]').click();
    expect(onFeedback).toHaveBeenCalledTimes(1);
  });
});
