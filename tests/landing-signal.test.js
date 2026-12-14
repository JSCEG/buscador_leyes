import { beforeEach, expect, it } from 'vitest';
import { montarSenal } from '../buho-bio/plata/senal.js';

let signal, svg;

beforeEach(() => {
  const stage = document.createElement('div');
  const canvas = document.createElement('canvas');
  stage.append(canvas);
  signal = montarSenal(canvas);
  svg = stage.querySelector('svg');
});

it('waits for the label, then keeps the end of the line and the touch target on the moving part', () => {
  signal.draw(190, 178);
  expect(svg.classList.contains('visible')).toBe(false);
  signal.start(36, 295, 'bottom');
  signal.draw(190, 178);
  expect(svg.classList.contains('visible')).toBe(true);
  expect(svg.querySelector('path').getAttribute('d')).toMatch(/^M36,295 V.*178 H190$/);
  expect(svg.querySelector('g').getAttribute('transform')).toBe('translate(190 178)');
  expect(signal.hit({ clientX: 190, clientY: 178 })).toBe(true);
  signal.draw(86.21, 109.34);
  expect(svg.querySelector('g').getAttribute('transform')).toBe('translate(86.2 109.3)');
  expect(signal.hit({ clientX: 190, clientY: 178 })).toBe(false);
  expect(signal.hit({ clientX: 102, clientY: 109, pointerType: 'touch' })).toBe(true);
  expect(signal.hit({ clientX: 102, clientY: 109, pointerType: 'mouse' })).toBe(false);
});

it('moves the origin on resize and removes the hit area when the target is hidden', () => {
  signal.start(32, 280, 'bottom');
  signal.draw(160, 173);
  signal.start(46, 40, 'left');
  signal.draw(160, 173);
  expect(svg.querySelector('path').getAttribute('d')).toMatch(/^M46,40 H.* V173$/);
  signal.hide();
  expect(svg.classList.contains('visible')).toBe(false);
  expect(signal.hit({ clientX: 160, clientY: 173 })).toBe(false);
  signal.draw(42, 25);
  expect(svg.classList.contains('visible')).toBe(false);
  signal.draw(160, 173);
  signal.draw(NaN, 173);
  expect(signal.hit({ clientX: 160, clientY: 173 })).toBe(false);
});
