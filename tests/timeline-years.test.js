import { afterEach, describe, expect, it, vi } from 'vitest';
import { renderTimelineView } from '../src/scripts/timeline-view.js';

const doc = (id, year) => ({ id, titulo: 'Ley ' + id, tipo: 'ley', fecha_publicacion: year + '-01-02' });
const docs = [doc('uno', 2026), doc('dos', 2026), doc('tres', 2024)];
const find = q => document.querySelector(q);
const years = () => Array.from(document.querySelectorAll('.tl-years-track button'), b => b.textContent);
afterEach(() => document.body.replaceChildren());

describe('Navegación por año', () => {
    it('conserva la dependencia al plegar los filtros del teléfono', () => {
        renderTimelineView(document.body, docs);
        const toggle = find('.tl-issuer-toggle');
        const issuer = find('.tl-chip:not([data-issuer="all"])');
        expect(toggle.getAttribute('aria-expanded')).toBe('false');
        toggle.click();
        expect(toggle.getAttribute('aria-expanded')).toBe('true');
        issuer.click();
        toggle.click();
        expect(toggle.getAttribute('aria-expanded')).toBe('false');
        expect(issuer.getAttribute('aria-pressed')).toBe('true');
        expect(toggle.querySelector('span').textContent).not.toBe('Todas');
        toggle.click();
        find('[data-issuer="all"]').click();
        expect(toggle.querySelector('span').textContent).toBe('Todas');
        expect(years()).toEqual(['2026', '2024']);
    });

    it('respeta el orden, la selección y los filtros sin duplicar el índice', () => {
        const onOpenLaw = vi.fn();
        const view = renderTimelineView(document.body, docs, { onOpenLaw });
        expect(years()).toEqual(['2026', '2024']);
        expect(find('.tl-years-track button').title).toBe('2026 · 2 instrumentos');
        find('.tl-order').click();
        expect(years()).toEqual(['2024', '2026']);
        const year = find('.tl-year');
        year.scrollIntoView = vi.fn();
        find('.tl-years-track button').click();
        expect(year.scrollIntoView).toHaveBeenCalledOnce();
        expect(document.activeElement).toBe(year.querySelector('h2'));
        const select = find('.tl-years select');
        select.value = '0';
        select.dispatchEvent(new Event('change'));
        expect(year.scrollIntoView).toHaveBeenCalledTimes(2);
        expect(onOpenLaw).not.toHaveBeenCalled();
        find('.tl-main').click();
        expect(onOpenLaw).toHaveBeenCalledWith(docs[2]);
        const search = find('.tl-search input');
        for (const term of ['tres', 'nada', '']) {
            search.value = term;
            search.dispatchEvent(new Event('input'));
            expect(years()).toEqual(term ? [] : ['2024', '2026']);
        }
        view.destroy();
        expect(find('.tl-years')).toBeNull();
    });
});
