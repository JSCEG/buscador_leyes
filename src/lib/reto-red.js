// Directions run clockwise. Each solution starts at the central's west
// terminal on tile 0 and leaves the last tile eastwards towards the city.
const next = { N: 'E', E: 'S', S: 'W', W: 'N' };
const opposite = { N: 'S', E: 'W', S: 'N', W: 'E' };
export const rotateTile = tile => next[tile[0]] + next[tile[1]];

function level(name, concept, link, route, layout) {
    const tiles = layout.split(' ');
    const size = Math.sqrt(tiles.length);
    let index = 0, input = 'W';
    const path = [...route].map(output => {
        const entry = { index, input, output };
        index += { N: -size, E: 1, S: size, W: -1 }[output];
        input = opposite[output];
        return entry;
    });
    return { name, concept, link, tiles, path };
}

export const LEVELS = [
    level('La central', 'generador', 'Cómo funciona un generador',
        'EESWWSEEE', 'WE NS SW ES WE SW NE NS WE'),
    level('Las líneas de transmisión', 'red-transmision', 'Cómo viaja la energía a grandes distancias',
        'SSENNESSE', 'SW WN ES WE NS WE WN ES NE'),
    level('La red de distribución', 'distribucion', 'Cómo llega la electricidad a tu casa',
        'ESWSSENENNESSSE', 'WE NE SW WN NE NE WE NS WE ES SW WE WN ES NS SW'),
    level('Cambio de voltaje', 'transformador', 'Para qué sirve un transformador',
        'SENEESWSWWSEEEE', 'WS SE WE SE SW NE SW SE NE EW EN WN SW EW NS WE'),
    level('La subestación', 'subestacion', 'Qué ocurre en una subestación',
        'EEESWWWSSENESEE', 'WE SN EW NW WN NS EW EN SN EN SE SW ES WN SW NS'),
    level('El parque solar', 'fotovoltaica', 'Cómo se convierte la luz en electricidad',
        'SSSENNNESESWSEE', 'WS EN SE SW NS SN SW NW WE WE ES NW SW ES WN EW'),
    level('El viento de la sierra', 'eolica', 'Cómo funciona un aerogenerador',
        'EESWWSSENEENNESSSSE', 'WE NS WS SE SE WN NS WS WE SN EW EN EW NE SN NE WN WN NS EW WE NE ES WN NE'),
    level('La presa', 'hidroelectrica', 'Cómo se aprovecha la fuerza del agua',
        'SENEEESWWSWWSSENEENESSE', 'WS SE WE SN EN SW NE ES SN EN WN WE WS SE WS EW EN EW NE WE NE SW NS SW SW'),
    level('El calor de la Tierra', 'geotermica', 'Cómo funciona una central geotérmica',
        'EEEESSSWNNWWWSSENESSEEE', 'WE SN EW NS NW WN NS NS SW NS EW EN EN WE WE NE WN EW WS SE NS SW ES WE SN'),
    level('Dos fuentes de energía', 'ciclo-combinado', 'Cómo funciona el ciclo combinado',
        'ESWSSSEENWNENNEESWSESWSEE', 'WE WS NW NS NW WN WS EW NE NW SN SE WN SW EN EW SE NE ES EN NE SN SW WN SN'),
    level('Energía de reserva', 'almacenamiento-energia', 'Cómo se almacena la energía',
        'SSSSENNNNESSSSENNNNESSSSE', 'WS EN EN EN SE EW SN EW SN SN NS SN EW WE EW WE WE NS NS NS WN ES WN ES NE'),
    level('La red en equilibrio', 'equilibrio-red', 'Cómo se equilibra la red eléctrica',
        'SENESENESSWWWWSSENESENESE', 'WS SE WS WS NW SW NE WN ES NS ES SN WE WE WS WE WS WS NW NW WN ES NE SW ES'),
];

// A different working route is also a win. Until then, guide the player from
// the first break on a known route without undoing the correct prefix.
export function gridHint(level, tiles) {
    if (traceGrid(tiles).won) return null;
    for (const [progress, { index, input, output }] of level.path.entries()) {
        let piece = tiles[index];
        for (let turns = 0; turns < 4; turns++) {
            if (piece.includes(input) && piece.includes(output)) {
                if (turns) return { index, turns, progress, input, output };
                break;
            }
            piece = rotateTile(piece);
        }
    }
    return null;
}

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
