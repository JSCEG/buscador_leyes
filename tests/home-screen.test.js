import { afterEach, describe, expect, it, vi } from 'vitest';
import { addToHomeScreen, homeScreenSteps, initHomeScreen } from '../src/lib/home-screen.js';

describe('agregar a pantalla de inicio', () => {
  afterEach(() => { document.body.innerHTML = ''; });

  it('explains the steps without the words «instalar» or «descargar» as an action', () => {
    for (const steps of [homeScreenSteps({ ios: true }), homeScreenSteps({ ios: false, touch: true }), homeScreenSteps({ ios: false, touch: false })]) {
      expect(steps.replace(/<[^>]+>/g, '')).not.toMatch(/instal|descarg/i);
    }
  });

  it('opens the browser’s own dialog when it offered one, and the steps otherwise', async () => {
    initHomeScreen();
    expect(await addToHomeScreen()).toBe('steps');
    expect(document.querySelector('.install-sheet[data-pasos]').textContent).toContain('no se descarga ningún archivo');
    const prompt = vi.fn();
    const event = new Event('beforeinstallprompt');
    Object.assign(event, { prompt, userChoice: Promise.resolve({ outcome: 'accepted' }) });
    window.dispatchEvent(event);
    expect(await addToHomeScreen()).toBe('accepted');
    expect(prompt).toHaveBeenCalledTimes(1);
  });
});
