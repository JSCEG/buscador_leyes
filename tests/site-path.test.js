import { beforeEach, expect, it } from 'vitest';
import { updateSitePath } from '../src/scripts/site-path.js';

let nav;
beforeEach(() => {
    document.body.innerHTML = '<nav id="site-path" hidden><a href="/" data-brand-home>Inicio</a><span data-path-parts></span></nav>';
    nav = document.querySelector('#site-path');
});

it.each([
    ['nav-reto', '#reto', 'Aprende', '#como-funciona', 'Reto'],
    ['nav-permisos', '#mapa-permisos?permiso=1', 'Permisos', '#permisos', 'Mapa'],
    ['nav-permisos', '#sener', 'Permisos', '#permisos', 'SENER'],
    ['nav-leyes', '#acervo?grupo=leyes', 'Acervo', '#acervo', 'Leyes'],
    [null, '#lectura-001', 'Acervo', '#acervo', 'Artículo'],
])('shows the parent and current page for %s %s', (id, hash, parent, href, label) => {
    updateSitePath(id, hash);
    expect(nav.hidden).toBe(false);
    expect(nav.querySelector('[aria-current="page"]').textContent).toBe(label);
    expect([...nav.querySelectorAll('a')].map(a => [a.textContent, a.getAttribute('href'), a.target]))
        .toEqual([['Inicio', '/', ''], [parent, href, '']]);
});

it.each(['#ley-LGeo', '#ficha-LGeo', '#estante'])('leaves the dedicated reader path alone on %s', hash => {
    updateSitePath('nav-leyes', '#acervo');
    updateSitePath('nav-leyes', hash);
    expect(nav.hidden).toBe(true);
    expect(nav.querySelector('[aria-current]')).toBeNull();
});

it('updates a section in place and preserves the home action', () => {
    const home = nav.firstChild;
    updateSitePath('nav-permisos', '#mapa-permisos');
    updateSitePath('nav-permisos', '#sener');
    expect(nav.textContent).not.toContain('Mapa');
    expect(nav.querySelectorAll('[aria-current]')).toHaveLength(1);
    updateSitePath(null, '');
    expect(nav.hidden).toBe(true);
    expect(nav.firstChild).toBe(home);
});
