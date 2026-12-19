import { afterEach, describe, expect, it, vi } from 'vitest';
import { desmaterializar } from '../src/lib/desmaterializar.js';

describe('closing that dematerializes', () => {
  afterEach(() => { vi.unstubAllGlobals(); document.body.innerHTML = ''; });

  it('closes at once with reduced motion, exactly as before', async () => {
    vi.stubGlobal('matchMedia', () => ({ matches: true }));
    document.body.innerHTML = '<div id="m">Mensaje</div>';
    const done = vi.fn();
    await desmaterializar(document.getElementById('m'), done);
    expect(done).toHaveBeenCalledTimes(1);
    expect(document.querySelector('filter')).toBeNull();
  });

  it('runs the closing even for an element that is not on the page', async () => {
    const done = vi.fn();
    await desmaterializar(document.createElement('div'), done);
    expect(done).toHaveBeenCalledTimes(1);
  });
});
