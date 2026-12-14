import { describe, expect, it, vi } from 'vitest';
import { LEVELS, rotateTile, traceGrid } from '../src/lib/reto-red.js';
import { mountGridGame } from '../src/scripts/reto-red.js';

const solutions = [
    [1, 5, 7],
    [1, 1, 2, 3, 5, 6, 7, 7],
    [1, 1, 2, 2, 2, 3, 3, 3, 4, 5, 5, 5, 6, 8, 10, 11, 12, 13, 13, 15, 15],
];

describe('Enciende la ciudad', () => {
    it('turns clockwise and returns to the same edges in four moves', () => {
        let tile = 'NE';
        for (const pair of ['ES', 'SW', 'WN', 'NE']) {
            tile = rotateTile(tile);
            expect(tile).toBe(pair);
        }
    });

    it('requires both terminals, matching edges and no wrapping across rows', () => {
        expect(traceGrid(['NS', 'EW', 'EW', 'EW']).live.size).toBe(0);
        expect(traceGrid(['WE', 'NS', 'EW', 'EW']).live.size).toBe(1);
        expect(traceGrid(['WE', 'WE', 'WE', 'WE']).won).toBe(false);
        expect(traceGrid(['WE', 'WS', 'NE', 'NW']).won).toBe(false);
        const connected = traceGrid(['WS', 'NS', 'NE', 'WE']);
        expect(connected.won).toBe(true);
        expect([...connected.live.values()]).toEqual(['W', 'N', 'W']);
        expect(traceGrid(['WS', 'SE', 'NE', 'NW']).live.size).toBe(4);
    });

    it.each([0, 1, 2])('has a solvable board at level index %i', level => {
        const tiles = [...LEVELS[level].tiles];
        expect(traceGrid(tiles).won).toBe(false);
        for (const i of solutions[level]) tiles[i] = rotateTile(tiles[i]);
        expect(traceGrid(tiles).won).toBe(true);
    });

    it('preserves the quiz, resets, advances through every level and replays', () => {
        const root = document.createElement('section');
        root.innerHTML = '<div class="rt-stage">El reto de hoy</div>';
        const quiz = root.firstChild;
        const get = selector => root.querySelector(selector);
        const turn = i => get('.red-board').children[i].click();
        mountGridGame(root);
        for (const node of [root, get('.red-game'), get('.red-next')]) node.scrollIntoView = vi.fn();
        get('.red-launch button').click();
        turn(1);
        expect(get('.red-progress').textContent).toContain('1 giro');
        get('.red-reset').click();
        expect(get('.red-progress').textContent).toContain('0 giros');
        for (const moves of solutions) {
            moves.forEach(turn);
            expect(get('.red-next').hidden).toBe(false);
            expect(get('.red-learn').getAttribute('href')).toMatch(/^#como-funciona=/);
            get('.red-next').click();
        }
        expect(get('.red-level').textContent).toBe('Nivel 1 de 3');
        get('.red-back').click();
        expect(get('.red-game').hidden).toBe(true);
        expect(get('.rt-stage')).toBe(quiz);
        expect(root.classList.contains('show-grid')).toBe(false);
    });
});
