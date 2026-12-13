// «Central geotérmica», en 3D y con el formato Búho de «¿Cómo funciona?». Un bloque de tierra cortado de frente y, encima, la
// central: el calor de la roca, el yacimiento, los pozos, el separador, la turbina, el generador, el condensador, la torre, los
// pozos de reinyección, la subestación, la RNT y las RGD. Cuatro formas de verla: vapor flasheado, vapor seco, ciclo binario y
// lo que pasa a 30 años según cuánta agua regresa. Puntos clave con su ficha, ver por dentro, desarmar, día y noche, y gráficas
// que leen las mismas cifras que mueven la central (modelo.js). Se arma con: node scripts/build-conceptos-3d.mjs geotermica
//
// Lo que se repite entre las plantas con física está en conceptos-3d/planta-comun/.
import { clamp, num } from '../planta-comun/ayudas.js';
import { MARGEN, barrasHTML, leyenda, medirGrafica, pintarGrafica, seccionBarras, seccionColores, seccionDiagrama, seccionFuentes, seccionGrafica, seccionTabla, tablaHTML } from '../planta-comun/graficas.js';
import { crearPagina } from '../planta-comun/pagina.js';
import { AGUA, DEF, FLUIDOS, LIMITES, M_TOTAL, PARTES as PARTES_M, T_COND, binario, enAnio, flash, pSepOptimo, pose, puntosCiclo, seco, tSat } from './modelo.js';
import { P_PLANTA, construir, estudio, materiales } from './planta.js';
import { crearDiagrama } from './diagrama.js';
import { FUENTES } from './fuentes.js';

const FIGURA = 'geotermica';
const ANIOS_POR_SEGUNDO = 0.6; // en «A 30 años»: 30 años en 50 segundos
const BASE = flash();
const BIN_BASE = binario();

// ------------------------------------------------------------------ puntos clave
// En el mismo orden y con el mismo número que las partes de la ficha de Aprende (src/data/como-funciona.js).
const FICHAS = [
    { parte: 'roca', nombre: 'Roca caliente', modo: 'flash', accion: 'desarme', recorrido: { noche: false, adentro: false },
        icono: '<path d="M12 3c1 3-3 5-3 9a3 3 0 0 0 6 0c0-1-.4-1.8-1-2.6 2.6 1 4 3.2 4 5.6a6 6 0 0 1-12 0c0-5 5-7 6-12Z"/>',
        texto: 'Todo empieza con calor. Aquí no se quema nada. A varios kilómetros, una cámara de magma o una roca muy caliente calienta lo que tiene encima, y ese calor sube despacio. Por eso hay campos en zonas volcánicas, como Los Azufres, y donde la corteza se adelgaza, como Cerro Prieto.' },
    { parte: 'yacimiento', nombre: 'Yacimiento', modo: 'flash', accion: 'desarme', eq: 'Para la Ley de Geotermia: agua a 80 °C o más', recorrido: { noche: false },
        icono: '<path d="M12 3s6.5 7 6.5 11.5a6.5 6.5 0 0 1-13 0C5.5 10 12 3 12 3Z"/>',
        texto: 'Es agua muy caliente guardada en las grietas y poros de la roca. Una capa sello, que no deja pasar el agua, la mantiene apretada: por esa presión sigue líquida aunque esté a 280 °C. Si una falla rompe el sello, el vapor se asoma arriba, como en la fumarola que se ve junto a los tubos.' },
    { parte: 'pozo', nombre: 'Pozos productores', modo: 'flash', accion: 'desarme', recorrido: { adentro: false },
        icono: '<path d="M12 21V8M8 8h8M9 4h6M12 4v4"/><path d="M9 12h6M9 16h6"/>',
        texto: `Cuatro pozos sacan ${num(BASE.m * 3.6)} toneladas de agua por hora. En México miden de 600 a 4,400 metros. Son tubos de acero, cada vez más angostos, y abajo van ranurados para que entre el agua. Al subir pierde presión y empieza a hervir: arriba llega agua con vapor. La chimenea ancha es el silenciador: ahí se descarga un pozo cuando no va a la central.` },
    { parte: 'separador', nombre: 'Separador', modo: 'flash', abrir: true, accion: 'desarme', eq: `Con ${num(BASE.tempYac)} °C y ${num(BASE.pSep)} bar: ${num(BASE.x * 100)} % de vapor`,
        icono: '<rect x="7" y="3" width="10" height="18" rx="5"/><path d="M7 15h10M12 3v6"/>',
        texto: 'Aquí baja la presión de golpe y parte del agua se vuelve vapor: a eso se le llama flasheo. La mezcla entra girando. El agua, más pesada, se pega a las paredes y cae; el vapor sale por arriba. Sigue por el vaporducto, cuyas curvas en U dejan que el tubo se estire con el calor sin romperse.' },
    { parte: 'turbina', nombre: 'Turbina', modo: 'flash', abrir: true, accion: 'desarme', eq: `${num(BASE.consumo, 1)} toneladas de vapor por MWh`,
        icono: '<path d="M4 12h16"/><path d="M8 7v10M12 5v14M16 3v18"/>',
        texto: 'Dentro de esta casa de máquinas, el vapor empuja filas de álabes y hace girar el eje. Al avanzar se expande, y por eso los álabes son cada vez más largos. Como sale casi sin presión, le saca mucha energía. En Cerro Prieto, las unidades gastan de 6.8 a 10.6 toneladas de vapor por cada MWh.' },
    { parte: 'generador', nombre: 'Generador', modo: 'flash', abrir: true, accion: 'desarme', eq: `${num(BASE.bruta, 1)} MW en el generador`,
        icono: '<circle cx="12" cy="12" r="7.5"/><path d="M12.8 7.5 9.7 12.6h4.6l-3 4"/>',
        texto: `El mismo eje hace girar un imán de cobre dentro de las bobinas y ahí nace la electricidad. Gira 3,600 veces por minuto para dar los 60 ciclos por segundo de la red mexicana. Bombas y ventiladores se quedan con cerca de 7 de cada 100 MW; a la red salen ${num(BASE.neta, 1)} MW.` },
    { parte: 'condensador', nombre: 'Condensador', modo: 'flash', abrir: true, accion: 'desarme', eq: `${num(T_COND)} °C y 0.12 bar`,
        icono: '<rect x="3" y="7" width="18" height="10" rx="5"/><path d="M8 10v1M12 10v1M16 10v1M8 14v1M12 14v1M16 14v1"/>',
        texto: 'Aquí el vapor se encuentra con una lluvia de agua fría y se vuelve líquido. Al ocupar mucho menos espacio deja un vacío que jala más vapor por la turbina. Los gases que traía, sobre todo CO₂ con algo de H₂S, no se vuelven líquidos: un extractor los saca y suben a la torre por el tubo verde olivo.' },
    { parte: 'torre', nombre: 'Torre de enfriamiento', modo: 'flash', abrir: true, accion: 'desarme', eq: `Se evaporan ${num((BASE.evap / BASE.m) * 100)} de cada 100 kilos que suben`,
        icono: '<path d="M6 21 8 8h8l2 13"/><path d="M8 3c1 1-1 2 0 3M12 2c1 1.3-1 2.5 0 4M16 3c1 1-1 2 0 3"/>',
        texto: `Enfría el agua del condensador. El agua tibia cae por una rejilla mientras tres ventiladores jalan aire, y una parte se evapora y se lleva el calor. Lo blanco que sale no es humo: es vapor de agua. Esa agua ya no regresa; por cada hora se van unas ${num(BASE.evap * 3.6)} toneladas.` },
    { parte: 'reinyeccion', nombre: 'Pozos de reinyección', modo: 'anios', accion: 'desarme', eq: 'Ley de Geotermia, art. 29: el agua debe regresar', recorrido: { adentro: false },
        icono: '<path d="M12 3v14M7 12l5 5 5-5"/><path d="M5 21h14"/>',
        texto: 'El agua que no se evaporó regresa bajo tierra, empujada por una bomba, lejos de los pozos productores. Así se sostiene la presión y el yacimiento dura más. Si entra demasiado cerca, lo enfría: un pozo de Palinpinon, en Filipinas, perdió 50 °C en 4 años. La alberca de la orilla es una laguna de evaporación; Cerro Prieto tiene una de 15 km² para lo que no reinyecta.' },
    { parte: 'binaria', nombre: 'Planta binaria', modo: 'binario', abrir: true, accion: 'desarme', eq: `Con agua a ${num(BIN_BASE.tempBin)} °C: ${num(BIN_BASE.neta, 1)} MW`,
        icono: '<circle cx="8" cy="12" r="4.5"/><circle cx="16" cy="12" r="4.5"/>',
        texto: 'Sirve con agua de menos de 182 °C, que da poco vapor, o con la que sobra del separador. El agua no toca la turbina: calienta isopentano, un líquido que hierve más fácil, en un circuito cerrado. Su vapor mueve una turbina chica y unos ventiladores lo enfrían con aire. No suelta gases ni evapora agua. En Berlín, El Salvador, una así da 9.2 MW.' },
    { parte: 'subestacion', nombre: 'Subestación', modo: 'flash', abrir: true, accion: 'desarme', eq: `${num(BASE.neta, 1)} MW: ${num((BASE.neta * 1e3) / (Math.sqrt(3) * 13.8))} A a 13.8 kV, ${num((BASE.neta * 1e3) / (Math.sqrt(3) * 115))} A a 115 kV`,
        icono: '<circle cx="9" cy="12" r="5"/><circle cx="15" cy="12" r="5"/>',
        texto: 'El generador da unos 13.8 kV, muy poco para viajar lejos. Este transformador sube el voltaje a 115 kV: con más voltaje, la misma potencia viaja con menos corriente y los cables se calientan menos. El pórtico de al lado conecta la central con la línea.' },
    { parte: 'red', nombre: 'RNT y RGD', modo: 'flash', accion: 'noche', recorrido: { noche: true, adentro: false },
        icono: '<path d="M12 3 6 21M12 3l6 18M8 9h8M7 14h10"/>',
        texto: 'La electricidad sale por la RNT, la Red Nacional de Transmisión, que la lleva lejos y a grandes usuarios. Cerca del pueblo, otra subestación baja el voltaje y las RGD, las Redes Generales de Distribución, la reparten al público. No depende del sol ni del viento: da lo mismo de día que de noche. Los Azufres trabajó en 2017 al 89 % de su capacidad.' },
];
const VISTAS = Object.fromEntries(PARTES_M.map(p => [p.id, p.vista]));

// lo que se evapora en la torre ya no regresa: cuánta agua puede volver depende del yacimiento y del separador
const rMaxDe = p => flash({ tempYac: p.tempYac, pSep: p.pSep }).rMax;
const MODOS = {
    flash: { nombre: 'Vapor flasheado', corto: 'Flasheo', resumen: 'La forma más común, y la de las unidades grandes de México. El agua del pozo baja de presión, parte se vuelve vapor y ese vapor mueve la turbina.',
        aclara: 'El agua del pozo entra por un lado. Aquí, al bajar la presión, una parte se vuelve vapor; el vapor sube y el agua baja.',
        mando: { nombre: 'Presión del separador', campo: 'pSep', rango: LIMITES.pSep, texto: v => `${num(v, 1)} bar · ${num(tSat(AGUA, v))} °C` },
        mando2: { nombre: 'Temperatura del yacimiento', campo: 'tempYac', rango: LIMITES.tempYac, texto: v => `${num(v)} °C` } },
    seco: { nombre: 'Vapor seco', corto: 'Seco', resumen: 'El pozo da vapor, sin agua: va directo a la turbina y no hace falta separador. Es muy raro; se conoce en Larderello, en Italia, y en The Geysers, en Estados Unidos.',
        aclara: 'En un campo de vapor seco no hay agua que separar. El vapor pierde presión y temperatura al pasar por los álabes.',
        mando: { nombre: 'Presión a la turbina', campo: 'pSeco', rango: LIMITES.pSeco, texto: v => `${num(v, 1)} bar · ${num(tSat(AGUA, v))} °C` } },
    binario: { nombre: 'Ciclo binario', corto: 'Binaria', resumen: 'Para agua de menos de 182 °C. El agua calienta isopentano en un circuito cerrado y todo regresa al subsuelo: no hay vapor de pozo, ni torre, ni gases.',
        aclara: 'El agua caliente y el isopentano corren en sentidos contrarios, separados por una pared: pasa el calor, no el líquido.',
        mando: { nombre: 'Temperatura del agua', campo: 'tempBin', rango: LIMITES.tempBin, texto: v => `${num(v)} °C` } },
    anios: { nombre: 'A 30 años', corto: '30 años', resumen: 'Sacar agua baja la presión del yacimiento, y con ella la potencia. Mueve cuánta agua regresa y mira qué pasa en 30 años. Es un modelo sencillo: un campo real, además, perfora pozos nuevos.',
        aclara: 'El yacimiento es como un tanque: lo baja lo que se saca y lo sube lo que regresa, más la recarga natural de la lluvia y los acuíferos.',
        mando: { nombre: 'Agua que regresa', campo: 'reinyecta', rango: p => [0, rMaxDe(p)], texto: (v, p) => `${num(Math.min(v, rMaxDe(p)) * 100)} % del agua` },
        mando2: { nombre: 'Año', campo: 'anio', rango: [0, 30], texto: v => `Año ${num(v)}`, detiene: true },
        reloj: { texto: 'los años', avanzar: (p, dt) => { p.anio = Math.min(30, p.anio + ANIOS_POR_SEGUNDO * dt); return p.anio >= 30; }, alSeguir: p => { if (p.anio >= 29.99) p.anio = 0; } } },
};

// ------------------------------------------------------------------ el tablero
const MEXICO = [
    { campo: 'Cerro Prieto', estado: 'Baja California', mw: 570, gwh: 3554, factor: 71.1 },
    { campo: 'Los Azufres', estado: 'Michoacán', mw: 246.6, gwh: 1767, factor: 89.1 },
    { campo: 'Los Humeros', estado: 'Puebla', mw: 93.9, gwh: 416, factor: 81.6 },
    { campo: 'Domo San Pedro', estado: 'Nayarit', mw: 35.5, gwh: 153, factor: null },
    { campo: 'Las Tres Vírgenes', estado: 'Baja California Sur', mw: 10, gwh: 47, factor: 53.6 },
];
const secciones = () => `
    ${seccionDiagrama()}
    ${seccionGrafica('b')}
    ${seccionGrafica('c')}
    ${seccionBarras()}
    ${seccionTabla('Tres maneras de usar el calor', 'h-comparar', 'Para esta central de ejemplo, con cuatro pozos. La principal aquí es el flasheo porque es la más usada en el mundo y la de las unidades grandes de México.', 'h-tabla-texto')}
    ${seccionTabla('Geotermia en México, 2017', 'h-mexico', 'Suman 956 MW. Cerro Prieto llegó a 740 MW en 2007; en 2011 y 2012 la CFE sacó de operación cuatro unidades porque bajó la producción de vapor.')}
    ${seccionColores(FLUIDOS, 'Central de ejemplo de 25 MW, del tamaño de las unidades de Los Azufres y Los Humeros; no es una central real. La regla mide el subsuelo; la central de arriba no está a esa escala.')}
    ${seccionFuentes(FUENTES, [
        { para: 'Yacimiento, concesión y agua que debe regresar', titulo: 'Ley de Geotermia, arts. 2, 8, 21 y 29', nota: 'Diario Oficial de la Federación, 18 de marzo de 2025. Está en el acervo de este sitio' },
        { para: 'Energía limpia, RNT y RGD', titulo: 'Ley del Sector Eléctrico, arts. 3 y 19', nota: 'Diario Oficial de la Federación, 18 de marzo de 2025. Está en el acervo de este sitio' },
    ])}`;

/** Diagrama temperatura y entropía: la campana del fluido y el camino del ciclo, con sus puntos numerados. */
function pintarTS(el, L) {
    const [ANCHO, ALTO] = medirGrafica(el);
    const c = puntosCiclo(L);
    const tabla = c.tabla;
    const esAgua = tabla === AGUA;
    const [sMin, sMax, tMax] = esAgua ? [0, 9, 400] : [-0.2, 1.6, 200];
    const sx = s => MARGEN.i + ((s - sMin) / (sMax - sMin)) * (ANCHO - MARGEN.i - MARGEN.d);
    const sy = t => MARGEN.a + (1 - t / tMax) * (ALTO - MARGEN.a - MARGEN.b);
    const izq = tabla.filas.map(f => [f[4], f[0]]);
    const der = tabla.filas.map(f => [f[5], f[0]]).reverse();
    const camp = [...izq, [tabla.critico[4], tabla.critico[0]], ...der];
    const dCamp = camp.map(([s, t], i) => `${i ? 'L' : 'M'}${sx(s).toFixed(1)} ${sy(t).toFixed(1)}`).join('');
    const dRuta = c.ruta.map(([s, t], i) => `${i ? 'L' : 'M'}${sx(s).toFixed(1)} ${sy(t).toFixed(1)}`).join('');
    const dOtra = c.otra ? c.otra.map(([s, t], i) => `${i ? 'L' : 'M'}${sx(s).toFixed(1)} ${sy(t).toFixed(1)}`).join('') : '';
    const ticksS = esAgua ? [0, 3, 6, 9] : [0, 0.5, 1, 1.5];
    const ticksT = esAgua ? [0, 100, 200, 300, 400] : [0, 50, 100, 150, 200];
    el.innerHTML = `<svg viewBox="0 0 ${ANCHO} ${ALTO}" role="img" aria-label="Diagrama de temperatura contra entropía del ${tabla.nombre}, con el camino del ciclo">
        ${ticksT.map(t => `<line class="h-g-rejilla" x1="${MARGEN.i}" x2="${ANCHO - MARGEN.d}" y1="${sy(t)}" y2="${sy(t)}"/><text class="h-g-t" x="${MARGEN.i - 5}" y="${sy(t) + 3.5}" text-anchor="end">${t}</text>`).join('')}
        ${ticksS.map(s => `<text class="h-g-t" x="${sx(s)}" y="${ALTO - MARGEN.b + 13}" text-anchor="middle">${num(s, s % 1 ? 1 : 0)}</text>`).join('')}
        <text class="h-g-t" x="${(MARGEN.i + ANCHO - MARGEN.d) / 2}" y="${ALTO - 3}" text-anchor="middle">Entropía (kJ/kg·K)</text>
        <text class="h-g-t" x="${MARGEN.i}" y="${MARGEN.a - 3}" text-anchor="start">Temperatura (°C)</text>
        <path class="h-ts-campana" d="${dCamp}"/>
        ${dOtra ? `<path class="h-ts-otra" d="${dOtra}"/>` : ''}
        <path class="h-ts-ruta" d="${dRuta}"/>
        ${c.puntos.map(p => `<g class="h-ts-p" data-n="${p.n}"><circle cx="${sx(p.s)}" cy="${sy(p.T)}" r="7.5"/><text x="${sx(p.s)}" y="${sy(p.T) + 3.2}" text-anchor="middle">${p.n}</text></g>`).join('')}
        <rect x="${MARGEN.i}" y="${MARGEN.a}" width="${ANCHO - MARGEN.i - MARGEN.d}" height="${ALTO - MARGEN.a - MARGEN.b}" fill="transparent"/>
    </svg><div class="h-g-punta" hidden></div>`;
    const svgEl = el.querySelector('svg');
    const punta = el.querySelector('.h-g-punta');
    svgEl.addEventListener('pointermove', e => {
        const r = svgEl.getBoundingClientRect();
        const [x, y] = [((e.clientX - r.left) / r.width) * ANCHO, ((e.clientY - r.top) / r.height) * ALTO];
        let mejor = null;
        let dm = 1e9;
        for (const p of c.puntos) { const d = Math.hypot(sx(p.s) - x, sy(p.T) - y); if (d < dm) { dm = d; mejor = p; } }
        if (!mejor) return;
        punta.hidden = false;
        punta.textContent = `${mejor.n}. ${mejor.nombre}: ${num(mejor.T)} °C · ${num(mejor.P, mejor.P < 1 ? 2 : 1)} bar`;
        punta.style.left = `${clamp((sx(mejor.s) / ANCHO) * 100, 26, 74)}%`;
        el.querySelectorAll('.h-ts-p').forEach(g => g.classList.toggle('es-elegido', Number(g.dataset.n) === mejor.n));
    });
    svgEl.addEventListener('pointerleave', () => { punta.hidden = true; el.querySelectorAll('.h-ts-p').forEach(g => g.classList.remove('es-elegido')); });
    return c;
}
function alPintarGraficas(L, pag) {
    const { $, pide, graficas } = pag;
    const m = pide.modo;
    if (m === 'flash') {
        const op = pSepOptimo(pide.tempYac);
        const f = p => flash({ tempYac: pide.tempYac, pSep: p }).neta;
        const yMax = Math.max(10, Math.ceil((f(op) * 1.2) / 10) * 10);
        $('#h-b-t').textContent = 'Potencia según la presión del separador';
        $('#h-b-ley').textContent = '';
        $('#h-b-pie').textContent = `Con poca presión sale mucho vapor, pero débil; con mucha, poco vapor pero fuerte. El mejor punto para ${num(pide.tempYac)} °C está cerca de ${num(op, 1)} bar.`;
        graficas.b = pintarGrafica($('#h-b-grafica'), { titulo: 'Potencia según la presión del separador', xMin: LIMITES.pSep[0], xMax: LIMITES.pSep[1], yMin: 0, yMax, ticksX: [5, 10, 15, 20, 25], ticksY: [0, yMax / 2, yMax], etX: 'Presión del separador (bar)', etY: 'Potencia a la red (MW)', f, fx: x => num(x), fy: y => num(y), punta: x => `${num(x, 1)} bar · ${num(f(x), 1)} MW` });
        graficas.b.marcar(pide.pSep, f(pide.pSep));
        $('#h-tabla-b').innerHTML = tablaHTML(['bar', '°C', 'Vapor %', 't/h de vapor', 'MW a la red'], [2, 4, 6, 8, 12, 16, 20].map(p => { const q = flash({ tempYac: pide.tempYac, pSep: p }); return [num(p), num(q.Ts), num(q.x * 100), num(q.mv * 3.6), num(q.neta, 1)]; }));
    } else if (m === 'seco') {
        const f = p => seco({ pSeco: p }).neta;
        $('#h-b-t').textContent = 'Potencia según la presión a la turbina';
        $('#h-b-ley').textContent = '';
        $('#h-b-pie').textContent = 'Entre más presión se le pide al pozo, menos vapor entrega, pero cada kilo vale más. La curva del pozo es de ejemplo.';
        graficas.b = pintarGrafica($('#h-b-grafica'), { titulo: 'Potencia según la presión a la turbina', xMin: LIMITES.pSeco[0], xMax: LIMITES.pSeco[1], yMin: 0, yMax: 60, ticksX: [5, 10, 15, 20, 25], ticksY: [0, 20, 40, 60], etX: 'Presión a la turbina (bar)', etY: 'Potencia a la red (MW)', f, fx: x => num(x), fy: y => num(y), punta: x => `${num(x, 1)} bar · ${num(f(x), 1)} MW` });
        graficas.b.marcar(pide.pSeco, f(pide.pSeco));
        $('#h-tabla-b').innerHTML = tablaHTML(['bar', '°C', 't/h de vapor', 'MW a la red'], [2, 5, 8, 12, 16, 20, 25].map(p => { const q = seco({ pSeco: p }); return [num(p), num(q.Ts), num(q.mv * 3.6), num(q.neta, 1)]; }));
    } else if (m === 'binario') {
        const f = t => binario({ tempBin: t }).neta;
        $('#h-b-t').textContent = 'Potencia según la temperatura del agua';
        $('#h-b-ley').textContent = '';
        $('#h-b-pie').textContent = `Con la misma agua (${num(M_TOTAL * 3.6)} t/h), menos temperatura da mucho menos. Arriba de 182 °C suele convenir más el flasheo.`;
        graficas.b = pintarGrafica($('#h-b-grafica'), { titulo: 'Potencia según la temperatura del agua', xMin: LIMITES.tempBin[0], xMax: LIMITES.tempBin[1], yMin: 0, yMax: 16, ticksX: [100, 125, 150, 175, 200], ticksY: [0, 4, 8, 12, 16], etX: 'Temperatura del agua (°C)', etY: 'Potencia a la red (MW)', f, fx: x => num(x), fy: y => num(y), refsX: [{ x: 182, texto: '182 °C' }], punta: x => `${num(x)} °C · ${num(f(x), 1)} MW` });
        graficas.b.marcar(pide.tempBin, f(pide.tempBin));
        $('#h-tabla-b').innerHTML = tablaHTML(['°C', 'Hierve a °C', 'Regresa a °C', 'MW a la red'], [100, 120, 140, 160, 180, 200].map(t => { const q = binario({ tempBin: t }); return [num(t), num(q.Te), num(q.Tout), num(q.neta, 1)]; }));
    } else {
        const rMax = rMaxDe(pide);
        const R = Math.min(pide.reinyecta, rMax);
        const fila = (r, x) => enAnio(x, r, pide.tempYac, pide.pSep);
        const series = [
            { clase: 'h-s-sin', nombre: 'Sin reinyección', f: x => fila(0, x).mw },
            { clase: 'h-s-max', nombre: 'Todo lo posible', f: x => fila(rMax, x).mw },
            { clase: 'h-s-actual', nombre: 'Con tu control', f: x => fila(R, x).mw },
        ];
        const yMax = Math.ceil((series[1].f(0) * 1.15) / 5) * 5;
        $('#h-b-t').textContent = 'Potencia a lo largo de 30 años';
        $('#h-b-ley').innerHTML = leyenda(series);
        $('#h-b-pie').textContent = `Sin reinyección, a 30 años queda en ${num((series[0].f(30) / series[0].f(0)) * 100)} %; regresando todo lo posible, en ${num((series[1].f(30) / series[1].f(0)) * 100)} %. Es un modelo sencillo para ver la tendencia.`;
        graficas.b = pintarGrafica($('#h-b-grafica'), { titulo: 'Potencia a lo largo de 30 años', xMin: 0, xMax: 30, yMin: 0, yMax, ticksX: [0, 10, 20, 30], ticksY: [0, yMax / 2, yMax], etX: 'Años de operación', etY: 'Potencia a la red (MW)', lineas: series, fx: x => `${x}`, fy: y => num(y), punta: x => `Año ${num(x)} · sin: ${num(series[0].f(x), 1)} · todo: ${num(series[1].f(x), 1)} · tuyo: ${num(series[2].f(x), 1)} MW` });
        $('#h-tabla-b').innerHTML = tablaHTML(['Año', 'Sin reinyección (MW)', 'Todo lo posible (MW)', 'Con tu control (MW)'], [0, 5, 10, 15, 20, 25, 30].map(a => [num(a), num(series[0].f(a), 1), num(series[1].f(a), 1), num(series[2].f(a), 1)]));
        const pres = [
            { clase: 'h-s-sin', nombre: 'Sin reinyección', f: x => fila(0, x).dp },
            { clase: 'h-s-max', nombre: 'Todo lo posible', f: x => fila(rMax, x).dp },
            { clase: 'h-s-actual', nombre: 'Con tu control', f: x => fila(R, x).dp },
        ];
        $('#h-c-t').textContent = 'Cuánta presión pierde el yacimiento';
        $('#h-c-ley').innerHTML = leyenda(pres);
        $('#h-c-pie').textContent = `Cuando sube tanta agua como entra, la presión se estabiliza. Con reinyección, además, el agua fría enfría poco a poco el yacimiento: unos ${num(pide.tempYac - fila(rMax, 30).T)} °C en 30 años, en este modelo.`;
        graficas.c = pintarGrafica($('#h-c-grafica'), { titulo: 'Cuánta presión pierde el yacimiento', xMin: 0, xMax: 30, yMin: 0, yMax: 25, ticksX: [0, 10, 20, 30], ticksY: [0, 5, 10, 15, 20, 25], etX: 'Años de operación', etY: 'Presión perdida (bar)', lineas: pres, fx: x => `${x}`, fy: y => num(y), punta: x => `Año ${num(x)} · sin: ${num(pres[0].f(x), 1)} · todo: ${num(pres[1].f(x), 1)} · tuyo: ${num(pres[2].f(x), 1)} bar` });
        $('#h-tabla-c').innerHTML = tablaHTML(['Año', 'Sin reinyección (bar)', 'Todo lo posible (bar)', 'Con tu control (bar)'], [0, 5, 10, 15, 20, 25, 30].map(a => [num(a), num(pres[0].f(a), 1), num(pres[1].f(a), 1), num(pres[2].f(a), 1)]));
    }
    if (m !== 'anios') {
        const c = pintarTS($('#h-c-grafica'), L);
        graficas.c = null;
        const esAgua = c.tabla === AGUA;
        $('#h-c-t').textContent = esAgua ? 'El ciclo, en un mapa del agua' : 'El ciclo, en un mapa del isopentano';
        $('#h-c-ley').textContent = '';
        $('#h-c-pie').textContent = esAgua
            ? 'Bajo la campana hay agua y vapor mezclados. A la izquierda es solo líquido; a la derecha, solo vapor. Pasa el dedo por los puntos.'
            : 'Bajo la campana, el isopentano hierve. Su campana se inclina al revés que la del agua: sale seco de la turbina y no moja los álabes.';
        $('#h-tabla-c').innerHTML = tablaHTML(['Punto', '°C', 'bar', 'kJ/kg'], c.puntos.map(p => [`${p.n}. ${p.nombre}`, num(p.T), num(p.P, p.P < 1 ? 2 : 1), num(p.h)]));
    }
    pintarBarras(L, $);
}
function pintarBarras(L, $) {
    let filas;
    if (L.anios) {
        const a = L.anios;
        const ev = 1 - a.rMax;
        filas = [{ t: 'Se evapora en la torre', v: ev }, { t: 'Regresa al subsuelo', v: a.R, activa: true }, { t: 'Se queda en la laguna', v: Math.max(0, a.rMax - a.R) }];
        $('#h-d-t').textContent = 'A dónde va cada 100 kilos de agua';
        $('#h-d-pie').textContent = 'Lo que se evapora en la torre ya no regresa: por eso no se puede reinyectar todo. La Ley de Geotermia pide regresar el agua para cuidar el yacimiento (art. 29).';
    } else {
        const r = (L.flash || L.seco || L.binario).reparto;
        filas = [{ t: 'Se vuelve electricidad', v: r.electricidad, activa: true }, { t: L.binario ? 'Se va al aire' : 'Se va en la torre', v: r.torre }, { t: 'Regresa en el agua', v: r.regresa }];
        $('#h-d-t').textContent = 'A dónde va cada 100 de calor';
        $('#h-d-pie').textContent = 'Medido contra regresar el agua a 50 °C. Es poco porque el calor es de baja temperatura, comparado con una flama, pero no cuesta combustible.';
    }
    $('#h-barras').innerHTML = barrasHTML(filas);
}
function alPintarFijas({ $ }) {
    const fs = flash();
    const fb = binario();
    const fv = seco();
    const porCien = (mw, m) => num((mw / (m * 3.6)) * 100, 1);
    $('#h-comparar').innerHTML = tablaHTML(['', 'A la turbina', 'Temperatura', 'MW por 100 t/h que suben'], [
        ['Vapor seco', 'Vapor del pozo', 'Pozo solo con vapor', porCien(fv.neta, fv.mv)],
        ['Flasheo', 'Vapor que se separa', 'Más de 182 °C', porCien(fs.neta, fs.m)],
        ['Binaria', 'Isopentano', 'Menos de 182 °C', porCien(fb.neta, fb.m)],
    ]);
    const maxMw = Math.max(...MEXICO.map(c => c.mw));
    $('#h-mexico').innerHTML = `<thead><tr><th scope="col">Campo</th><th scope="col" class="h-col-barra">MW</th><th scope="col">GWh</th><th scope="col">Trabajó al</th></tr></thead><tbody>${MEXICO.map(c => `<tr><td><b>${c.campo}</b><small>${c.estado}</small></td><td class="h-col-barra"><span class="h-celda-barra"><u style="width:${(c.mw / maxMw) * 100}%"></u><em>${num(c.mw, c.mw % 1 ? 1 : 0)}</em></span></td><td>${num(c.gwh)}</td><td>${c.factor ? `${num(c.factor)} %` : 's. d.'}</td></tr>`).join('')}</tbody>`;
}
function alActualizar(L, pag) {
    const { ponerCifra, ponerLecturas, nivel, graficas } = pag;
    if (L.flash) {
        const f = L.flash;
        const aviso = f.x <= 0.002 ? 'El separador está tan caliente como el pozo: ya no sale vapor.' : f.x < 0.08 ? 'Sale muy poco vapor: con agua así conviene una planta binaria.' : null;
        ponerLecturas([['A la red', num(f.neta, 1), 'MW'], ['Vapor', num(f.mv * 3.6), 't/h'], ['Se vuelve vapor', num(f.x * 100, 1), '% del agua'], ['Gasta', num(f.consumo, 1), 't de vapor por MWh'], ['Regresa', num(f.regresa * 3.6), 't/h al subsuelo'], ['Aprovecha', num(f.eficiencia * 100, 1), '% del calor']], aviso);
        ponerCifra('hud', `${num(f.neta, 1)} MW`);
        ponerCifra('hud2', 'a la red, de día y de noche');
        graficas.b?.marcar(f.pSep, f.neta);
        nivel(1, 'Vapor', f.x / 0.5, `${num(f.x * 100)} %`);
        nivel(2, 'Regresa', f.rMax, `${num(f.rMax * 100)} %`);
    } else if (L.seco) {
        const f = L.seco;
        ponerLecturas([['A la red', num(f.neta, 1), 'MW'], ['Vapor', num(f.mv * 3.6), 't/h'], ['Se vuelve vapor', '100', '% del fluido'], ['Gasta', num(f.consumo, 1), 't de vapor por MWh'], ['Regresa', num(f.regresa * 3.6), 't/h al subsuelo'], ['Aprovecha', num(f.eficiencia * 100, 1), '% del calor']], null);
        ponerCifra('hud', `${num(f.neta, 1)} MW`);
        ponerCifra('hud2', 'a la red, con vapor seco');
        graficas.b?.marcar(f.pSeco, f.neta);
        nivel(1, 'Vapor', 1, '100 %');
        nivel(2, 'Regresa', f.rMax, `${num(f.rMax * 100)} %`);
    } else if (L.binario) {
        const f = L.binario;
        const aviso = f.tempBin > 182 ? 'Arriba de 182 °C ya conviene el flasheo.' : null;
        ponerLecturas([['A la red', num(f.neta, 1), 'MW'], ['Agua caliente', num(f.m * 3.6), 't/h'], ['Isopentano', num(f.mf * 3.6), 't/h, en circuito'], ['Hierve a', num(f.Te), '°C'], ['Regresa a', num(f.Tout), '°C'], ['Aprovecha', num(f.eficiencia * 100, 1), '% del calor']], aviso);
        ponerCifra('hud', `${num(f.neta, 1)} MW`);
        ponerCifra('hud2', 'a la red, con ciclo binario');
        graficas.b?.marcar(f.tempBin, f.neta);
        nivel(1, 'Isopentano', f.mf / 400, `${num(f.mf * 3.6)} t/h`);
        nivel(2, 'Regresa', 1, '100 %');
    } else {
        const a = L.anios;
        const aviso = a.R < 0.2 ? 'Casi nada regresa: la presión cae rápido y sobra agua caliente que hay que tratar.' : null;
        ponerLecturas([['A la red', num(a.mw, 1), 'MW'], ['Sube', num(a.m * 3.6), 't/h'], ['Regresa', num(a.regresa * 3.6), 't/h'], ['Presión perdida', num(a.dp, 1), 'bar'], ['Yacimiento', num(a.T), '°C'], ['Vapor', num(a.mv * 3.6), 't/h']], aviso);
        ponerCifra('hud', `${num(a.mw, 1)} MW`);
        ponerCifra('hud2', `en el año ${num(a.anio)}, regresando ${num(a.R * 100)} %`);
        graficas.b?.ahora(a.anio);
        graficas.c?.ahora(a.anio);
        nivel(1, 'Presión', 1 - a.dp / 25, `−${num(a.dp, 1)} bar`);
        nivel(2, 'Regresa', a.R, `${num(a.R * 100)} %`);
    }
}

// ------------------------------------------------------------------ la central
const parametros = new URLSearchParams(location.search);
const anioPedido = Number(parametros.get('anio'));

crearPagina({
    figura: FIGURA,
    fichas: FICHAS,
    vistas: VISTAS,
    modos: MODOS,
    modo0: 'flash',
    // ?anio= deja la central quieta en ese año de «A 30 años»
    pide: { tempYac: DEF.tempYac, pSep: DEF.pSep, pSeco: DEF.pSeco, tempBin: DEF.tempBin, reinyecta: BASE.rMax, anio: Number.isFinite(anioPedido) && parametros.has('anio') ? anioPedido : 0, corre: !parametros.has('anio') },
    // las capas de la tierra bajan al desarmar: la vista baja con ellas, más que en las otras plantas
    general: { Lx: 12.3, Lz: 7.9, alto: 8.2, mira: [0, -1.02, -0.05], az: -16, el: 18, azVertical: -10, elVertical: 20, alejarDesarme: 0.26, miraDesarme: -0.5 },
    etiquetas: { lienzo: 'Central geotérmica en 3D: arrastra para girarla, toca un punto para conocerlo' },
    textoFinal: 'Toca cualquier punto para volver a verlo. Mueve la presión del separador y mira cómo cambia la potencia, o elige «A 30 años» para ver qué pasa si el agua no regresa al subsuelo.',
    colores: { caliente: FLUIDOS.caliente.color, vapor: FLUIDOS.vapor.color, separada: FLUIDOS.separada.color, regresa: FLUIDOS.regresa.color, isopentano: FLUIDOS.isopentano.color },
    crearDiagrama,
    secciones,
    escena: (renderer, scene, { movil, oscuro }) => {
        const M = materiales(P_PLANTA, { movil });
        const est = estudio(renderer, scene, M, { movil, oscuro });
        return { planta: construir(M, P_PLANTA, { movil }), est };
    },
    // al entrar a «A 30 años» los años empiezan de cero; el modo pedido por la dirección conserva su ?anio=
    alCambiarModo: (p, m, reducir) => { if (m === 'anios' && p.modo !== m) { p.anio = 0; p.corre = !reducir; } },
    poseDe: ({ pide, ve, encendido, t, dt, camara }) => pose({ modo: pide.modo, tempYac: pide.tempYac, pSep: pide.pSep, pSeco: pide.pSeco, tempBin: pide.tempBin, reinyecta: pide.reinyecta, anio: pide.anio, noche: ve.noche, adentro: ve.adentro, desarme: ve.desarme, encendido, t, dt, camara }),
    firma: p => [p.modo, p.tempYac, p.pSep, p.pSeco, p.tempBin, p.reinyecta],
    alPintarFijas,
    alPintarGraficas,
    alActualizar,
    prueba: p => ({ anio: +p.anio.toFixed(1) }),
});
