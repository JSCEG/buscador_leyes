import { readFileSync } from 'node:fs';
import { beforeAll, describe, expect, it } from 'vitest';

const html = readFileSync('index.html', 'utf8');
/** Runs the boot script of <head> for an address; says whether it marks the landing. */
function marks(pathname, hash = '') {
  const code = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(match => match[1]).find(text => text.includes('landing-on'));
  const added = [];
  const fakeDocument = { documentElement: { classList: { add: name => added.push(name) } }, addEventListener() {} };
  new Function('location', 'document', 'window', code)({ pathname, hash }, fakeDocument, {});
  return added.includes('landing-on');
}

describe('landing boot', () => {
  it('marks only the bare home address', () => {
    expect(marks('/')).toBe(true);
    expect(marks('/index.html')).toBe(true);
    for (const path of ['/inicio-2027.html', '/inicio-plata.html', '/buho-app.html']) {
      expect(marks(path)).toBe(true);
      expect(marks(path, '#acervo')).toBe(false);
    }
    expect(marks('/', '#acervo')).toBe(false);
    expect(marks('/', '#art-1')).toBe(false);
    expect(marks('/ley/ley-del-sector-electrico')).toBe(false);
    expect(marks('/instalar')).toBe(false);
    expect(marks('/otra')).toBe(false);
  });
  it('marks the home address when an auth email comes back to it, whose dialog opens over the landing', () => {
    expect(marks('/', '#access_token=abc&type=recovery')).toBe(true);
    expect(marks('/', '#error=access_denied&error_description=x')).toBe(true);
    expect(marks('/ley/x', '#access_token=abc')).toBe(false);
  });
  it('hides the search page while an address waits for its view', () => {
    const waits = (pathname, hash) => {
      const code = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(match => match[1]).find(text => text.includes('landing-on'));
      const added = [];
      new Function('location', 'document', 'window', code)({ pathname, hash }, { documentElement: { classList: { add: name => added.push(name) } }, addEventListener() {} }, {});
      return added.includes('route-wait');
    };
    expect(waits('/', '#cronologia')).toBe(true);
    expect(waits('/', '#art-1')).toBe(true);
    expect(waits('/', '#buscar')).toBe(false);
    expect(waits('/', '')).toBe(false);
    expect(waits('/', '#access_token=abc')).toBe(false);
    expect(html).toMatch(/html\.route-wait #hero-section/);
  });
  it('keeps the search typed before the app starts', () => {
    const code = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(match => match[1]).find(text => text.includes('landing-on'));
    let submit = null;
    const fakeDocument = { documentElement: { classList: { add() {} } }, addEventListener: (type, fn) => { if (type === 'submit') submit = fn; } };
    const fakeWindow = {};
    new Function('location', 'document', 'window', code)({ pathname: '/', hash: '' }, fakeDocument, fakeWindow);
    let prevented = false;
    submit({ target: { id: 'landing-search', elements: { q: { value: '  interconexión ' } } }, preventDefault: () => { prevented = true; } });
    expect(prevented).toBe(true);
    expect(fakeWindow.__landingQuery).toBe('interconexión');
  });
  it('never loads the live owl on arrival', () => {
    expect(html).not.toContain('/intro/buho');
    expect(readFileSync('src/main.js', 'utf8')).not.toMatch(/playIntro|shouldShowIntro/);
  });
});

describe('landing first screen', () => {
  let view;
  beforeAll(() => {
    view = new DOMParser().parseFromString(html, 'text/html').getElementById('landing-view');
  });

  it('is the page\'s main landmark while it is on screen', () => {
    expect(view.getAttribute('role')).toBe('main');
  });
  it('sits before the search area, so it paints first', () => {
    expect(html.indexOf('id="landing-view"')).toBeLessThan(html.indexOf('id="main-container"'));
  });
  it('has the approved words', () => {
    const title = view.querySelector('h1').textContent.replace(/\s+/g, ' ').trim();
    expect(title).toBe('Normativa energética de México');
    expect(view.querySelector('h1 span').textContent).toBe('de México');
    expect(view.textContent).toContain('Busca por palabra, artículo o tema en las leyes, reglamentos y acuerdos del sector energético.');
    expect(view.querySelector('#landing-search input').placeholder).toBe('Buscar en la normativa');
    expect(view.querySelector('#landing-search button[type="submit"]').textContent.trim()).toBe('Buscar');
    expect(view.querySelector('.lp-more[href="#acervo"]').textContent).toContain('Ver todo');
    expect(view.textContent).toContain('Explora el acervo');
  });
  it('renders the silver owl once, above the collection, before JavaScript starts', () => {
    expect(view.querySelectorAll('[data-owl-stage]')).toHaveLength(1);
    const stage = view.querySelector('.lp-first [data-owl-stage]');
    expect(stage.compareDocumentPosition(view.querySelector('[data-landing-card]')) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(stage.querySelector('.lp-if-claro').getAttribute('src')).toBe('/img/buho-plata-claro.webp');
    expect(stage.querySelector('.lp-if-oscuro').getAttribute('src')).toBe('/img/buho-plata-oscuro.webp');
    expect(view.innerHTML).not.toContain('buho-bio-');
  });
  it('keeps one collection summary and delegates themes and tools to the shell', () => {
    expect(view.querySelectorAll('[data-landing-card]')).toHaveLength(1);
    expect(view.querySelector('.lp-strip, .plata-books, [data-landing-gallery], .plata-mode, [data-landing-desk]')).toBeNull();
    const page = view.ownerDocument;
    expect(page.querySelector('#cab-m-actions #mobile-theme-toggle')).not.toBeNull();
    for (const menu of ['#nav-more-menu', '#mobile-menu-drawer']) {
      const choices = [...page.querySelectorAll(menu + ' [data-theme-choice]')].map(option => option.dataset.themeChoice);
      expect(choices).toEqual(['light', 'dark', 'sepia', 'contraste']);
    }
  });
  it('has the places the view fills', () => {
    ['[data-landing-bars]', '[data-landing-figures]', '[data-landing-foot]', '[data-landing-card]'].forEach(selector => {
      expect(view.querySelector(selector), selector).not.toBeNull();
    });
  });
});
