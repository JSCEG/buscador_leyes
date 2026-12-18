import { afterEach, describe, expect, it } from 'vitest';
import { enlacesDeEstados, montarMapaFondo } from '../src/lib/mapa-fondo.js';
import { MEXICO_STATES } from '../src/lib/mexico-map.js';

describe('animated map of Mexico behind the site', () => {
  afterEach(() => { document.body.innerHTML = ''; document.documentElement.classList.remove('mapa-vivo'); });

  it('links every state to its nearest neighbours once, shortest first', () => {
    const enlaces = enlacesDeEstados();
    const claves = enlaces.map(({ a, b }) => [a.join(), b.join()].sort().join('|'));
    expect(new Set(claves).size).toBe(enlaces.length);
    expect(enlaces.length).toBeGreaterThanOrEqual(MEXICO_STATES.length);
    expect(enlaces.every((e, i) => i === 0 || enlaces[i - 1].d <= e.d)).toBe(true);
  });

  it('mounts one hidden layer with every state, the network and its pulses', () => {
    document.body.innerHTML = '<main></main>';
    const capa = montarMapaFondo();
    expect(montarMapaFondo()).toBeNull();
    expect(document.querySelectorAll('#mapa-fondo')).toHaveLength(1);
    expect(document.body.firstElementChild).toBe(capa);
    expect(capa.getAttribute('aria-hidden')).toBe('true');
    expect(capa.querySelectorAll('.mf-estados path')).toHaveLength(MEXICO_STATES.length);
    expect(capa.querySelectorAll('.mf-puntos rect')).toHaveLength(MEXICO_STATES.length);
    expect(capa.querySelectorAll('.mf-torres path')).toHaveLength(capa.querySelectorAll('.mf-red path').length);
    expect(capa.querySelectorAll('.mf-pulso').length).toBeGreaterThan(12);
    expect(capa.querySelectorAll('.mf-llegadas circle')).toHaveLength(capa.querySelectorAll('.mf-pulso').length);
    expect(capa.querySelectorAll('.mf-barrido path')).toHaveLength(MEXICO_STATES.length);
    expect(document.documentElement.classList.contains('mapa-vivo')).toBe(true);
  });
});
