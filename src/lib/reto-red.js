// Edges of each tile in clockwise order. The central feeds the west edge
// of tile 0. The city is on the east edge of the last tile.
export const LEVELS = [
    {
        name: 'La central', concept: 'generador', link: 'Cómo funciona un generador',
        tiles: ['WE', 'NS', 'SW', 'ES', 'WE', 'SW', 'NE', 'NS', 'WE'],
    },
    {
        name: 'Las líneas de transmisión', concept: 'red-transmision', link: 'Cómo viaja la energía a grandes distancias',
        tiles: ['SW', 'WN', 'ES', 'WE', 'NS', 'WE', 'WN', 'ES', 'NE'],
    },
    {
        name: 'La red de distribución', concept: 'distribucion', link: 'Cómo llega la electricidad a tu casa',
        tiles: ['WE', 'NE', 'SW', 'WN', 'NE', 'NE', 'WE', 'NS', 'WE', 'ES', 'SW', 'WE', 'WN', 'ES', 'NS', 'SW'],
    },
];

const next = { N: 'E', E: 'S', S: 'W', W: 'N' };
const opposite = { N: 'S', E: 'W', S: 'N', W: 'E' };
export const rotateTile = tile => next[tile[0]] + next[tile[1]];

export function traceGrid(tiles) {
    const size = Math.sqrt(tiles.length);
    const step = { N: -size, E: 1, S: size, W: -1 };
    // Each segment has two ends. Record its input so pulses follow the route.
    const live = new Map();
    let i = 0, input = 'W';
    while (tiles[i]?.includes(input) && !live.has(i)) {
        live.set(i, input);
        const [a, b] = tiles[i];
        const output = a === input ? b : a;
        if (output === 'W' && i % size === 0) break;
        if (output === 'E' && i % size === size - 1) return { live, won: i === tiles.length - 1 };
        i += step[output];
        input = opposite[output];
    }
    return { live, won: false };
}
