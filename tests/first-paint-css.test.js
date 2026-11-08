import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { firstPaintCss, firstPaintCssPlugin } from '../scripts/first-paint-css.mjs';

const html = `<!doctype html><html><head></head><body class="escena">
  <aside class="bu-riel"><a class="riel-it">Buscar</a></aside>
  <div id="auth-modal" class="hidden"><button class="dentro-modal">Entrar</button></div>
  <section id="landing-view"><h1 class="lp-title">Título</h1><ul class="lista"></ul><div data-state="loading" class="tarjeta"></div></section>
  <main id="main-container"><p class="fuera">Búsqueda</p></main>
</body></html>`;
const pick = css => firstPaintCss(css, html);

describe('rules copied into index.html for the first paint', () => {
  it('keeps what the first screen shows and leaves out the rest', () => {
    const css = pick('.lp-title{color:red}.fuera{color:blue}.riel-it{color:green}.no-existe{color:pink}');
    expect(css).toContain('.lp-title');
    expect(css).toContain('.riel-it');
    expect(css).not.toContain('.fuera');
    expect(css).not.toContain('.no-existe');
  });
  it('keeps how every other piece of the page stays out of sight, not what it has inside', () => {
    const css = pick('.hidden{display:none}#main-container{margin:0}.dentro-modal{color:red}');
    expect(css).toContain('.hidden');
    expect(css).toContain('#main-container');
    expect(css).not.toContain('.dentro-modal');
  });
  it('splits selector lists, in the original order', () => {
    expect(pick('.fuera,.lp-title{color:red}.lista{color:blue}')).toBe('.lp-title{color:red}.lista{color:blue}');
  });
  it('keeps the variables of every theme, and themed rules', () => {
    const css = pick(':root{--a:1}[data-theme="dark"]{--a:2}[data-theme="dark"] .lp-title{color:red}.dark-mode .lp-title{color:blue}[data-theme="dark"] .fuera{color:pink}');
    expect(css).toContain(':root{--a:1}');
    expect(css).toContain('[data-theme="dark"]{--a:2}');
    expect(css).toContain('[data-theme="dark"] .lp-title');
    expect(css).toContain('.dark-mode .lp-title');
    expect(css).not.toContain('.fuera');
  });
  it('keeps pseudo-elements, also as the minifier writes them', () => {
    const css = pick('.escena::before{content:""}.tarjeta[data-state=loading]:after{content:"x"}.fuera:before{content:"y"}');
    expect(css).toContain('.escena::before');
    expect(css).toContain('.tarjeta[data-state=loading]:after');
    expect(css).not.toContain('.fuera');
  });
  it('leaves out hover and focus: nobody needs them before the stylesheet', () => {
    expect(pick('.riel-it:hover{color:red}.riel-it:focus-visible{color:blue}')).toBe('');
  });
  it('keeps a selector it cannot judge', () => {
    expect(pick('.lp-title:unknown-state(1){color:red}')).toContain(':unknown-state');
  });
  it('keeps responsive rules and drops the printed ones', () => {
    const css = pick('@media (min-width:600px){.lp-title{color:red}.fuera{color:blue}}@media (min-width:900px){.fuera{color:blue}}@media print{.lp-title{color:black}}');
    expect(css).toBe('@media (min-width:600px){.lp-title{color:red}}');
  });
  it('keeps fonts, and only the animations in use', () => {
    const css = pick('@font-face{font-family:F;src:url(/f.woff2)}.lp-title{animation:entra 1s}@keyframes entra{to{opacity:1}}@keyframes otra{to{opacity:0}}');
    expect(css).toContain('@font-face');
    expect(css).toContain('@keyframes entra');
    expect(css).not.toContain('@keyframes otra');
  });
  it('cannot close its own style tag', () => {
    expect(pick('.lp-title{background:url("data:image/svg+xml,</style>")}')).not.toContain('</style>');
  });
});

describe('what the build adds to index.html', () => {
  const app = { type: 'chunk', fileName: 'assets/app-1.js', imports: ['assets/supabase-1.js'], moduleIds: ['C:\\sitio\\src\\app.js'], viteMetadata: { importedCss: new Set(['assets/app-1.css']) } };
  const bundle = { 'assets/app-1.js': app, 'assets/app-1.css': { type: 'asset', source: '.lp-title{color:red}.fuera{color:blue}' } };
  const { handler } = firstPaintCssPlugin().transformIndexHtml;

  it('the rules of the first screen, and the rest of the app asked for right away', () => {
    const built = handler(html, { bundle });
    expect(built).toContain('<style>.lp-title{color:red}</style>');
    expect(built).toContain('<link rel="preload" as="style" crossorigin href="/assets/app-1.css">');
    expect(built).toContain('<link rel="modulepreload" crossorigin href="/assets/app-1.js">');
    expect(built).toContain('<link rel="modulepreload" crossorigin href="/assets/supabase-1.js">');
    expect(built.indexOf('<style>')).toBeLessThan(built.indexOf('</head>'));
  });
  it('another address applies the whole sheet from the head, the landing does not', () => {
    const script = handler(html, { bundle }).match(/<script>(.*?)<\/script>/)[1];
    const run = landing => {
      const added = [];
      const fakeDocument = { documentElement: { classList: { contains: () => landing } }, createElement: () => ({}), head: { append: link => added.push(link) } };
      new Function('document', script)(fakeDocument);
      return added;
    };
    expect(run(true)).toEqual([]);
    expect(run(false)).toEqual([{ rel: 'stylesheet', crossOrigin: '', href: '/assets/app-1.css' }]);
  });
  it('works without JavaScript', () => {
    expect(handler(html, { bundle })).toContain('<noscript><link rel="stylesheet" href="/assets/app-1.css"></noscript>');
  });
  it('does nothing in development, and fails the build if it cannot find the app', () => {
    expect(handler(html, {})).toBe(html);
    expect(() => handler(html, { bundle: {} })).toThrow(/src\/app\.js/);
  });
});

describe('page without the whole stylesheet', () => {
  const page = readFileSync('index.html', 'utf8');
  it('only the landing paints before it arrives, and the stylesheet shows the rest', () => {
    expect(page).toMatch(/html:not\(\.landing-on\) body \{ visibility: hidden;/);
    expect(readFileSync('src/styles/index.css', 'utf8')).toMatch(/html:not\(\.landing-on\) body \{ visibility: visible; animation: none; \}/);
  });
  it('does not make the first screen wait for other sites', () => {
    expect(page).not.toMatch(/<script[^>]+src="https?:/);
  });
});
