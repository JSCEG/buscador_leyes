import { expect, it, vi } from 'vitest';
import { renderComoFuncionaView } from '../src/scripts/como-funciona-view.js';

it('al recorrer temas con el teclado se destaca su posición sin marcarlos como vistos', () => {
    const host = document.createElement('div');
    document.body.append(host);
    const onRoute = vi.fn();
    const view = renderComoFuncionaView(host, [], { onOpenLaw: vi.fn(), onRoute });
    try {
        const progress = () => host.querySelectorAll('.cf-progress-bar span');
        const topics = () => host.querySelectorAll('a.cf-tema');
        expect(progress().length).toBe(topics().length);
        const saved = localStorage.getItem('cf-vistos');
        topics()[1].focus();
        expect(progress()[1].classList.contains('is-preview')).toBe(true);
        topics()[0].focus();
        expect(progress()[1].classList.contains('is-preview')).toBe(false);
        expect(progress()[0].classList.contains('is-preview')).toBe(true);
        const other = host.querySelector('.cf-mercado:not(.is-active)');
        other.focus();
        other.click();
        expect(document.activeElement).toBe(host.querySelector('.cf-mercado.is-active'));
        expect(progress().length).toBe(topics().length);
        expect(onRoute).not.toHaveBeenCalled();
        expect(localStorage.getItem('cf-vistos')).toBe(saved);
    } finally {
        view.destroy();
        host.remove();
    }
});
