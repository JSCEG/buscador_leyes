import { readFileSync } from 'node:fs';
import { afterAll, beforeAll, expect, it } from 'vitest';

const styles = document.createElement('style');
const page = document.createElement('main');
const css = selector => getComputedStyle(page.querySelector(selector));

beforeAll(() => {
    // Include the view sheets too. They used to force paragraphs back to left alignment.
    styles.textContent = ['design/buho/prosa', 'polos', 'search', 'como-funciona', 'permits', 'reto', 'reader']
        .map(file => readFileSync('src/styles/' + file + '.css', 'utf8')).join('\n');
    document.head.append(styles);
    page.innerHTML = `
        <section class="pl-view"><details class="pl-about" open>
            <summary>Definición y fundamento legal</summary>
            <p class="pl-basis">Un Polo de Desarrollo para el Bienestar...</p>
            <p class="pl-cut">Fuente oficial</p>
        </details></section>
        <section class="sr-view"><p class="sr-snippet">Ley de <mark>Geotermia</mark></p></section>
        <section class="cf-section"><p>Explicación</p><p class="cf-expr">E = P × t</p></section>
        <section class="pm-view"><p class="pm-intro">Permisos</p></section>
        <section class="rt-view"><blockquote class="rt-body">Artículo 1</blockquote></section>
        <section class="reader-settings-panel"><p class="reader-settings-preview">Lectura</p></section>
        <table><tbody><tr><td><p>42</p></td></tr></tbody></table>
        <p class="lr-tit">Título</p><footer><p>Aviso</p></footer>`;
    document.body.append(page);
});

afterAll(() => { page.remove(); styles.remove(); });

it('justifies prose in the catalog, search, explanations, permits and quiz', () => {
    for (const selector of ['.pl-basis', '.sr-snippet', '.cf-section p', '.pm-intro', '.rt-body', '.reader-settings-preview']) {
        expect(css(selector).textAlign, selector).toBe('justify');
        expect(css(selector).hyphens, selector).toBe('auto');
    }
    expect(css('.sr-snippet mark').hyphens).toBe('manual');
});

it('keeps the alignment of headings, sources, equations, table cells and footers', () => {
    for (const selector of ['summary', '.pl-cut', '.cf-expr', 'td p', '.lr-tit', 'footer p']) {
        expect(css(selector).textAlign, selector).not.toBe('justify');
    }
});
