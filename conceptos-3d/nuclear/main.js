// «Central nuclear», en 3D y con el formato Búho de «¿Cómo funciona?». Una franja de costa con un reactor de agua en ebullición, el
// tipo de Laguna Verde: el combustible, la reacción en cadena, las barras de control, la vasija que hierve, la contención, las turbinas,
// el generador, el condensador, el agua de mar, lo que pasa al apagarlo, el combustible usado, la subestación, la RNT y las RGD. Cuatro
// formas de verla: operando, apagada, con agua a presión para comparar, y el ciclo del combustible. Puntos clave con su ficha, ver por
// dentro, desarmar, día y noche, y gráficas que leen las mismas cifras que mueven la central (modelo.js). Se arma con:
// node scripts/build-conceptos-3d.mjs nuclear
//
// Lo que se repite entre las plantas con física está en conceptos-3d/planta-comun/.
import { clamp, num } from '../planta-comun/ayudas.js';
import { MARGEN, barrasHTML, leyenda, medirGrafica, pintarGrafica, seccionBarras, seccionColores, seccionDiagrama, seccionFuentes, seccionGrafica, seccionTabla, tablaHTML } from '../planta-comun/graficas.js';
import { crearPagina } from '../planta-comun/pagina.js';
import { AGUA, DEF, FLUIDOS, LIMITES, MESES_DENTRO, NUCLEO, PARTES as PARTES_M, QUEMADO_FINAL, T_UNO, UNIDAD, aguaAPresion, aguaParaEnfriar, calorResidual, cicloVapor, composicion, enElCiclo, equilibrio, estadoReactor, kwPorTonelada, pasoReactor, pose, puntosCiclo, sat, u235Dia } from './modelo.js';
import { P_PLANTA, construir, escenario, materiales } from './planta.js';
import { crearDiagrama } from './diagrama.js';
import { FUENTES } from './fuentes.js';

const FIGURA = 'nuclear';
const MESES_POR_SEGUNDO = 1.1; // en «Ciclo del combustible»: cinco años en menos de un minuto
const LOG_MAX = Math.log10(T_UNO.sem);
const LOG_POR_SEGUNDO = LOG_MAX / 45; // en «Apagado»: de un segundo a una semana en 45 segundos, con la escala en potencias de diez
const ACELERA = 3; // la reacción responde tres veces más rápido que en la realidad, para alcanzar a verla
const MES_RECARGA = 17.2; // a la mitad de la primera recarga

const BASE = cicloVapor();
const PWR_BASE = aguaAPresion();
const SALE = composicion(MESES_DENTRO);

// ------------------------------------------------------------------ puntos clave
// En el mismo orden y con el mismo número que las partes de la ficha de Aprende (src/data/como-funciona.js).
const FICHAS = [
    { parte: 'combustible', nombre: 'Combustible', modo: 'operar', accion: 'desarme', eq: `${num(UNIDAD.ensambles)} ensambles: unas ${num(UNIDAD.ensambles * UNIDAD.tEnsamble)} toneladas de uranio`, recorrido: { noche: false, adentro: false },
        icono: '<rect x="8" y="3" width="8" height="18" rx="1.5"/><path d="M8 8h8M8 13h8M8 18h8"/>',
        texto: 'Es uranio. De cada 1,000 átomos en la mina, solo unos 7 son de uranio-235, el que se parte con facilidad; por eso se enriquece hasta unos 40 de cada 1,000. Se hace polvo y se hornea en pastillas de cerámica. Las pastillas se apilan en tubos de metal, y decenas de tubos forman un ensamble. Esta muestra está mucho más grande que los del reactor.' },
    { parte: 'reaccion', nombre: 'Reacción en cadena', modo: 'operar', abrir: true, accion: 'desarme', eq: `Se parten ${num(u235Dia(UNIDAD.termica), 1)} kilos de uranio-235 al día`,
        icono: '<circle cx="12" cy="12" r="3"/><circle cx="5" cy="6" r="1.6"/><circle cx="19" cy="6" r="1.6"/><circle cx="19" cy="18" r="1.6"/><circle cx="5" cy="18" r="1.6"/><path d="m7 7 3 3M17 7l-3 3M17 17l-3-3M7 17l3-3"/>',
        texto: 'Un neutrón golpea un átomo de uranio-235 y lo parte en dos. Eso suelta mucho calor y unos 2.5 neutrones más, que pueden partir otros átomos. El agua los frena, y así chocan más fácil. De cada fisión debe seguir justo un neutrón; los demás se pierden. Aquí están los 444 ensambles, contados uno por uno. Los puntos blancos son neutrones y la luz azul, el brillo de partículas rápidas en el agua.' },
    { parte: 'barras', nombre: 'Barras de control', modo: 'operar', abrir: true, accion: 'apagar', eq: `${num(UNIDAD.barras)} barras en cruz, que entran por abajo`, recorrido: { adentro: false },
        icono: '<path d="M12 3v18M7 8h10M7 16h10"/>',
        texto: 'Son las piezas guindas, en forma de cruz, hechas de un material que se traga neutrones. Entran por abajo, entre los ensambles. Más adentro, menos neutrones siguen la cadena y baja la potencia; más afuera, sube. El vapor también frena la reacción: por eso la potencia se asienta sola. Y si las bombas mueven más agua, hay menos vapor y sube la potencia, sin tocar las barras.' },
    { parte: 'vapor', nombre: 'Vasija y vapor', modo: 'operar', abrir: true, accion: 'desarme', eq: `${num(BASE.tVapor)} °C y ${num(BASE.pVapor)} bar: ${num(BASE.mv * 3.6)} t/h de vapor`,
        icono: '<path d="M7 21h10a2 2 0 0 0 2-2V8a7 7 0 0 0-14 0v11a2 2 0 0 0 2 2Z"/><path d="M9 4c1 1-1 2 0 3M15 4c1 1-1 2 0 3"/>',
        texto: `Es una olla de acero de paredes gruesas. El agua sube entre los ensambles y hierve ahí mismo: por eso se llama de agua en ebullición. Solo ${num((BASE.mv / 8800) * 100)} de cada 100 kilos se vuelven vapor en cada pasada; arriba, separadores y secadores le quitan las gotas. El agua que sobra baja por la orilla y las bombas de chorro la vuelven a empujar. El vapor sale por cuatro tubos a las turbinas.` },
    { parte: 'contencion', nombre: 'Contención', modo: 'operar', abrir: true, accion: 'desarme', eq: 'Mark II: pozo seco arriba, alberca abajo', recorrido: { adentro: false },
        icono: '<path d="M4 21V10a8 8 0 0 1 16 0v11"/><path d="M4 21h16M9 21v-7h6v7"/>',
        texto: 'Lo importante es que el material radiactivo no salga. Por eso hay barreras, una dentro de otra: la pastilla, el tubo sellado, la vasija de acero y esta contención de concreto forrada de acero. Abajo hay una alberca: si se rompe un tubo, el vapor baja por conductos al agua y se vuelve líquido. La tapa guinda de acero se quita en cada recarga.' },
    { parte: 'turbina', nombre: 'Turbinas', modo: 'operar', abrir: true, accion: 'desarme', eq: 'Una de alta presión y dos de baja, en un solo eje',
        icono: '<path d="M4 12h16"/><path d="M8 7v10M12 5v14M16 3v18"/>',
        texto: 'El vapor empuja los álabes y hace girar el eje. Entra por el centro de cada turbina y se abre hacia los lados, con álabes cada vez más largos porque se expande. El cilindro de enfrente le quita agua y lo recalienta entre la turbina de alta y las de baja. Como es el mismo vapor que cruzó el núcleo, trae nitrógeno-16, radiactivo pero que dura segundos: por eso lleva este muro de concreto.' },
    { parte: 'generador', nombre: 'Generador', modo: 'operar', abrir: true, accion: 'desarme', eq: `${num(BASE.bruta)} MW en el generador`,
        icono: '<circle cx="12" cy="12" r="7.5"/><path d="M12.8 7.5 9.7 12.6h4.6l-3 4"/>',
        texto: `El mismo eje hace girar un imán de cobre dentro de las bobinas y ahí nace la electricidad. Con cuatro polos, como este, 1,800 vueltas por minuto dan los 60 ciclos por segundo de la red mexicana. La central se queda con una parte para sus bombas y equipos: salen ${num(BASE.bruta)} MW y a la red llegan ${num(BASE.neta)}.` },
    { parte: 'condensador', nombre: 'Condensador', modo: 'operar', abrir: true, accion: 'desarme', eq: `${num(BASE.tC)} °C y ${num(BASE.pC, 2)} bar`,
        icono: '<rect x="3" y="7" width="18" height="10" rx="2"/><path d="M7 10h10M7 14h10"/>',
        texto: 'Abajo de las turbinas, el vapor cae sobre miles de tubos con agua de mar y se vuelve líquido. Al ocupar mucho menos lugar deja un vacío que jala más vapor. El agua del reactor y la del mar nunca se tocan: las separa la pared del tubo. Luego unas bombas regresan el agua a la vasija, pasando por el cilindro de adelante, donde un poco de vapor la calienta.' },
    { parte: 'enfriamiento', nombre: 'Agua de mar', modo: 'operar', abrir: true, accion: 'noche', eq: `${num(BASE.m3Mar)} m³ por segundo; regresa a unos ${num(BASE.tDescarga)} °C`, recorrido: { adentro: false },
        icono: '<path d="M3 9c3-3 6 3 9 0s6 3 9 0M3 15c3-3 6 3 9 0s6 3 9 0"/>',
        texto: `Aquí no hay torre de enfriamiento: se usa el Golfo de México. Las bombas toman el agua entre dos brazos de roca que protegen la toma, la pasan por el condensador y la devuelven por un canal, unos ${num(BASE.tDescarga - BASE.tMar)} °C más caliente. El canal termina abierto, en el mar, a propósito: la mancha anaranjada es esa agua tibia que se mezcla. Se lleva ${num(BASE.reparto.mar * 100)} de cada 100 de calor del reactor.` },
    { parte: 'emergencia', nombre: 'Apagado y emergencia', modo: 'apagar', abrir: true, accion: 'sinred', eq: `A la hora: ${num(UNIDAD.termica * calorResidual(T_UNO.h))} MW de calor`, recorrido: { noche: false },
        icono: '<path d="M12 3 3 20h18L12 3Z"/><path d="M12 10v5M12 18v.5"/>',
        texto: 'Al apagar entran todas las barras en segundos y la fisión casi se detiene, pero el combustible sigue soltando calor y hay que seguir enfriando. Lo normal es mandar el vapor directo al condensador. Si se va la luz de fuera, arrancan los generadores diésel, y una bomba movida por el propio vapor (la guinda) mete agua del tanque a la vasija; ese vapor termina en la alberca de abajo.' },
    { parte: 'residuos', nombre: 'Combustible usado', modo: 'ciclo', mes: MES_RECARGA, abrir: true, accion: 'recarga', eq: `Se cambian ${num(UNIDAD.recambio)} de ${num(UNIDAD.ensambles)} ensambles cada ${num(UNIDAD.mesesCiclo)} meses`, recorrido: { noche: false },
        icono: '<path d="M8 3h8l1 4v13a1 1 0 0 1-1 1H8a1 1 0 0 1-1-1V7l1-4Z"/><path d="M7 7h10M7 17h10"/>',
        texto: `Cada ${num(UNIDAD.mesesCiclo)} meses se para el reactor, se quitan las tapas y la grúa cambia cerca de un tercio de los ensambles. Los usados siguen calientes y radiactivos, así que van a la alberca del piso de arriba, donde el agua los enfría y blinda. Tras unos años pasan a contenedores de metal y concreto. Esos están afuera, junto al edificio: en Laguna Verde la losa tiene lugar para 130.` },
    { parte: 'subestacion', nombre: 'Subestación', modo: 'operar', abrir: true, accion: 'desarme', eq: `${num(BASE.neta)} MW: ${num((BASE.neta * 1e3) / (Math.sqrt(3) * 400))} amperes a 400 kV`, recorrido: { noche: false, adentro: false },
        icono: '<circle cx="9" cy="12" r="5"/><circle cx="15" cy="12" r="5"/>',
        texto: 'El voltaje que da el generador es muy poco para viajar lejos. Este transformador lo sube a 400 kV: con más voltaje, la misma potencia viaja con menos corriente y los cables se calientan menos. El pórtico de al lado conecta la central con la línea.' },
    { parte: 'red', nombre: 'RNT y RGD', modo: 'operar', accion: 'noche', recorrido: { noche: true, adentro: false },
        icono: '<path d="M12 3 6 21M12 3l6 18M8 9h8M7 14h10"/>',
        texto: 'La electricidad sale por la RNT, la Red Nacional de Transmisión, que la lleva lejos y a grandes usuarios. Cerca del pueblo, otra subestación baja el voltaje y las RGD, las Redes Generales de Distribución, la reparten al público. Da lo mismo de día que de noche: no depende del sol ni del viento. En 2024, Laguna Verde entregó 11,978 GWh, trabajando al 87.9 % de su capacidad.' },
];
const VISTAS = Object.fromEntries(PARTES_M.map(p => [p.id, p.vista]));

const numTiempo = s => (s < 60 ? `${num(s)} s` : s < 3600 ? `${num(s / 60)} min` : s < 86400 ? `${num(s / 3600, s < 36000 ? 1 : 0)} h` : `${num(s / 86400, 1)} días`);
const textoPct = v => `${num(v)} %`;
const MODOS = {
    operar: { nombre: 'Agua en ebullición', corto: 'Ebullición', resumen: 'La de Laguna Verde. El agua hierve dentro de la vasija y ese mismo vapor mueve la turbina. Mueve las barras o las bombas y mira cómo responde: el vapor frena la reacción y la potencia se asienta sola.',
        aclara: 'Un neutrón parte un átomo, salen más neutrones y uno sigue la cadena. Los demás se los quedan el agua, el uranio-238 o las barras de control.',
        mando: { nombre: 'Barras de control adentro', campo: 'barras', rango: LIMITES.barras, texto: textoPct }, mando2: { nombre: 'Bombas de recirculación', campo: 'flujo', rango: LIMITES.flujo, texto: textoPct } },
    apagar: { nombre: 'Apagado', corto: 'Apagado', resumen: 'Las barras entran en segundos y se frena la fisión, pero el combustible sigue soltando calor. Mira cuánto queda y cuánta agua hace falta para llevárselo.',
        aclara: 'Lo que se ve es lo que hay que resolver: el calor sigue saliendo y tiene que irse a algún lado, con luz de fuera o sin ella.',
        mando: { nombre: 'Tiempo desde que se apagó', campo: 'horaLog', rango: [0, LOG_MAX], texto: v => numTiempo(10 ** v), detiene: true },
        reloj: { texto: 'el tiempo', avanzar: (p, dt) => { p.horaLog = Math.min(LOG_MAX, p.horaLog + LOG_POR_SEGUNDO * dt); return p.horaLog >= LOG_MAX; }, alSeguir: p => { if (p.horaLog >= LOG_MAX - 0.01) p.horaLog = 0; } } },
    presion: { nombre: 'Agua a presión', corto: 'A presión', resumen: 'La más común del mundo, pero no la de México; va aquí para comparar. El agua del reactor va tan apretada que no hierve, y el vapor se hace en un segundo circuito, separado.',
        aclara: 'El agua que cruza el núcleo le pasa su calor a otra por la pared de unos tubos. Así el agua del reactor nunca llega a la turbina.',
        mando: { nombre: 'Presión del primer circuito', campo: 'pPrim', rango: LIMITES.pPrim, texto: v => `${num(v)} bar` }, mando2: { nombre: 'Temperatura al salir del núcleo', campo: 'tSale', rango: LIMITES.tSale, texto: v => `${num(v)} °C` } },
    ciclo: { nombre: 'Ciclo del combustible', corto: 'Combustible', resumen: `La vida de un ensamble: unos ${num(MESES_DENTRO / 12)} años dentro del reactor. Cada ${num(UNIDAD.mesesCiclo)} meses el reactor se para unas semanas y se cambia cerca de un tercio del combustible.`,
        aclara: 'De la mina a la losa de contenedores. Lo que hace México en Laguna Verde es la parte del reactor, la alberca y el almacén en seco.',
        mando: { nombre: 'Mes', campo: 'mes', rango: LIMITES.mes, texto: v => `Mes ${num(clamp(v, ...LIMITES.mes))}`, detiene: true },
        reloj: { texto: 'los meses', avanzar: (p, dt) => { const lento = enElCiclo(p.mes).recarga ? 0.12 : 1; p.mes = Math.min(LIMITES.mes[1], p.mes + MESES_POR_SEGUNDO * lento * dt); return p.mes >= LIMITES.mes[1]; }, alSeguir: p => { if (p.mes >= LIMITES.mes[1] - 0.01) p.mes = 0; } } },
};
const BOTONES = [
    { id: 'sinred', visible: p => p.modo === 'apagar', pulsado: p => p.sinRed, texto: p => (p.sinRed ? 'Regresa la luz de fuera' : 'Se va la luz de fuera'), alTocar: p => { p.sinRed = !p.sinRed; } },
];
// lleva el ciclo del combustible a la recarga y deja correr los meses
const verRecarga = (p, pag) => { p.mes = MES_RECARGA; p.corre = !pag.REDUCIR; pag.ponerMando(); };
const ACCIONES = {
    apagar: { texto: p => (p.modo === 'apagar' ? 'Encenderlo otra vez' : 'Apagar el reactor'), hacer: (p, pag) => pag.cambiarModo(p.modo === 'apagar' ? 'operar' : 'apagar') },
    sinred: { texto: p => (p.sinRed ? 'Regresa la luz de fuera' : 'Se va la luz de fuera'), hacer: (p, pag) => { p.sinRed = !p.sinRed; pag.invalidar(); } },
    recarga: { texto: () => 'Ver otra recarga', hacer: (p, pag) => { pag.cambiarModo('ciclo'); verRecarga(p, pag); } },
};

// ------------------------------------------------------------------ el tablero
const MEXICO = [
    { campo: 'Unidad 1', desde: 1990, neta: 777, hasta: 2050 },
    { campo: 'Unidad 2', desde: 1995, neta: 775, hasta: 2055 },
];
const secciones = () => `
    ${seccionDiagrama('Qué pasa adentro')}
    ${seccionGrafica('b')}
    ${seccionGrafica('c')}
    ${seccionBarras()}
    ${seccionTabla('Dos formas de hacer vapor', 'h-comparar', 'La principal aquí es la de agua en ebullición porque es la de Laguna Verde, la única central nuclear de México.', 'h-tabla-texto')}
    ${seccionTabla('Laguna Verde, Veracruz', 'h-mexico', 'Dos reactores iguales en Alto Lucero. CFE informa 810 MW por unidad y, en 2024, 11,978 GWh entregados: el 8.1 % de la energía que CFE inyectó al sistema. Es cerca del 3 % de la electricidad del país (WNA, con cifras de 2023).')}
    ${seccionColores(FLUIDOS, 'Central de ejemplo con las cifras de una unidad de Laguna Verde; no es el plano real ni un simulador. No está a escala: la vasija y los equipos se dibujaron más grandes para poder verlos. Lo que no sale de una fuente (cuánto frena el vapor, cuánto se calienta el mar) es de ejemplo, para ver la tendencia.')}
    ${seccionFuentes(FUENTES, [
        { para: 'Energía Limpia, permiso de generación, RNT y RGD', titulo: 'Ley del Sector Eléctrico, arts. 3 y 19', nota: 'Diario Oficial de la Federación, 18 de marzo de 2025. Está en el acervo de este sitio' },
        { para: 'Quién conduce la política nuclear y quién vigila la seguridad', titulo: 'Reglamento Interior de la SENER, arts. 18 y 72 a 74', nota: 'Está en el acervo de este sitio' },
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
const ETIQUETAS_TIEMPO = [[0, '1 s'], [Math.log10(T_UNO.min), '1 min'], [Math.log10(T_UNO.h), '1 h'], [Math.log10(T_UNO.d), '1 día'], [LOG_MAX, '1 sem.']];
const etiquetaLog = (lista, x) => lista.find(([v]) => Math.abs(v - x) < 0.01)?.[1] ?? '';
function alPintarGraficas(L, pag) {
    const { $, pide, graficas } = pag;
    const m = pide.modo;
    graficas.c = null;
    if (m === 'operar') {
        const F = pide.flujo / 100;
        const f = b => equilibrio({ barras: b / 100, flujo: F }) * 100;
        $('#h-b-t').textContent = 'Potencia según las barras de control';
        $('#h-b-ley').textContent = '';
        $('#h-b-pie').textContent = `Con las bombas al ${num(pide.flujo)} %. Casi todo el control está cerca de la orilla: con las barras a media entrada la reacción ya se apaga. Bajar las bombas da más vapor en el núcleo y la potencia baja sola.`;
        graficas.b = pintarGrafica($('#h-b-grafica'), { titulo: 'Potencia según las barras de control', xMin: LIMITES.barras[0], xMax: LIMITES.barras[1], yMin: 0, yMax: 120, ticksX: [0, 10, 20, 30, 40, 50, 60, 70], ticksY: [0, 25, 50, 75, 100], etX: 'Barras de control adentro (%)', etY: 'Potencia del reactor (%)', f, fx: x => num(x), fy: y => num(y), punta: x => `${num(x)} % adentro · ${num(f(x))} % de potencia` });
        $('#h-tabla-b').innerHTML = tablaHTML(['Barras adentro', 'Potencia', 'Vapor t/h', 'MW a la red'], [0, 12, 20, 30, 40, 50].map(b => { const P = equilibrio({ barras: b / 100, flujo: F }); const q = cicloVapor({ Q: UNIDAD.termica * P }); return [`${num(b)} %`, `${num(P * 100)} %`, num(q.mv * 3.6), num(q.neta)]; }));
    } else if (m === 'apagar') {
        const Qf = x => UNIDAD.termica * calorResidual(10 ** x);
        const Af = x => aguaParaEnfriar(Qf(x));
        const ticks = ETIQUETAS_TIEMPO.map(e => e[0]);
        $('#h-b-t').textContent = 'Calor que sigue saliendo del combustible';
        $('#h-b-ley').textContent = '';
        $('#h-b-pie').textContent = 'El tiempo va en potencias de diez: cada marca es mucho más lejos que la anterior. El calor cae rápido, pero nunca de golpe.';
        graficas.b = pintarGrafica($('#h-b-grafica'), { titulo: 'Calor que sigue saliendo del combustible', xMin: 0, xMax: LOG_MAX, yMin: 0, yMax: 160, ticksX: ticks, ticksY: [0, 40, 80, 120, 160], etX: 'Tiempo desde que se apagó', etY: 'Calor (MW)', f: Qf, fx: x => etiquetaLog(ETIQUETAS_TIEMPO, x), fy: y => num(y), punta: x => `${numTiempo(10 ** x)} · ${num(Qf(x), 1)} MW` });
        $('#h-tabla-b').innerHTML = tablaHTML(['Tiempo', 'Parte del calor', 'MW'], [[1, '1 s'], [T_UNO.min, '1 min'], [T_UNO.h, '1 h'], [T_UNO.d, '1 día'], [T_UNO.sem, '1 semana']].map(([s, t]) => [t, `${num(calorResidual(s) * 100, 1)} %`, num(UNIDAD.termica * calorResidual(s), 1)]));
        $('#h-c-t').textContent = 'Agua que hay que hervir para llevárselo';
        $('#h-c-ley').textContent = '';
        $('#h-c-pie').textContent = 'Si el agua entra a 40 °C y sale como vapor. Por eso hace falta agua y una forma de moverla durante días, aunque el reactor ya no genere nada.';
        graficas.c = pintarGrafica($('#h-c-grafica'), { titulo: 'Agua que hay que hervir para llevárselo', xMin: 0, xMax: LOG_MAX, yMin: 0, yMax: 240, ticksX: ticks, ticksY: [0, 60, 120, 180, 240], etX: 'Tiempo desde que se apagó', etY: 'Agua (t/h)', f: Af, fx: x => etiquetaLog(ETIQUETAS_TIEMPO, x), fy: y => num(y), punta: x => `${numTiempo(10 ** x)} · ${num(Af(x))} t/h` });
        $('#h-tabla-c').innerHTML = tablaHTML(['Tiempo', 't/h de agua'], [[1, '1 s'], [T_UNO.min, '1 min'], [T_UNO.h, '1 h'], [T_UNO.d, '1 día'], [T_UNO.sem, '1 semana']].map(([s, t]) => [t, num(aguaParaEnfriar(UNIDAD.termica * calorResidual(s)))]));
    } else if (m === 'presion') {
        const f = T => sat(AGUA, T).P;
        const p = L.presion;
        $('#h-b-t').textContent = 'Cuándo hierve el agua';
        $('#h-b-ley').textContent = '';
        $('#h-b-pie').textContent = `Arriba de la curva el agua sigue líquida; debajo ya es vapor. El agua en ebullición trabaja justo sobre la curva. El agua a presión va arriba: a ${num(p.pPrim)} bar no hierve hasta ${num(p.tHierve)} °C.`;
        graficas.b = pintarGrafica($('#h-b-grafica'), { titulo: 'Cuándo hierve el agua', xMin: 250, xMax: 350, yMin: 0, yMax: 180, ticksX: [250, 275, 300, 325, 350], ticksY: [0, 60, 120, 180], etX: 'Temperatura (°C)', etY: 'Presión (bar)', f, fx: x => num(x), fy: y => num(y), puntos: [{ x: BASE.tVapor, y: BASE.pVapor, texto: 'Ebullición' }, { x: p.tSale, y: p.pPrim, texto: 'A presión', izq: true }], punta: x => `A ${num(x)} °C hierve con ${num(f(x))} bar` });
        $('#h-tabla-b').innerHTML = tablaHTML(['bar', 'Hierve a °C'], [50, 70, 100, 125, 155, 170].map(b => [num(b), num(aguaAPresion({ pPrim: b }).tHierve)]));
    } else {
        const lineas = [
            { clase: 'h-s-max', nombre: 'Uranio-235', f: x => composicion(x).u235 },
            { clase: 'h-s-actual', nombre: 'Plutonio que se parte', f: x => composicion(x).pu },
            { clase: 'h-s-sin', nombre: 'Residuos', f: x => composicion(x).residuos },
        ];
        $('#h-b-t').textContent = 'Qué trae un ensamble, mes con mes';
        $('#h-b-ley').innerHTML = leyenda(lineas);
        $('#h-b-pie').textContent = `Al salir, tras unos ${num(MESES_DENTRO / 12)} años y ${num(QUEMADO_FINAL)} GWd por tonelada, aún le queda uranio-235 y ya hizo plutonio. Lo demás, cerca de ${num(SALE.u238)} %, es uranio-238.`;
        graficas.b = pintarGrafica($('#h-b-grafica'), { titulo: 'Qué trae un ensamble, mes con mes', xMin: 0, xMax: 60, yMin: 0, yMax: 5, ticksX: [0, 18, 36, 54], ticksY: [0, 1, 2, 3, 4, 5], etX: 'Meses dentro del reactor', etY: '% del peso', lineas, fx: x => num(x), fy: y => num(y), refsX: [{ x: 18, texto: 'recarga' }, { x: 36, texto: '' }, { x: 54, texto: '' }], punta: x => `Mes ${num(x)} · U-235: ${num(lineas[0].f(x), 1)} · Pu: ${num(lineas[1].f(x), 1)} · residuos: ${num(lineas[2].f(x), 1)} %` });
        $('#h-tabla-b').innerHTML = tablaHTML(['Mes', 'U-235 %', 'Plutonio %', 'Residuos %', 'GWd/t'], [0, 18, 36, 54, 60].map(a => { const q = composicion(a); return [num(a), num(q.u235, 1), num(q.pu, 1), num(q.residuos, 1), num(q.bu)]; }));
        const Kf = x => Math.log10(kwPorTonelada(10 ** x * T_UNO.anio));
        const X_ANIOS = [[Math.log10(1 / 12), '1 mes'], [0, '1 año'], [Math.log10(5), '5 años'], [1, '10 años']];
        const Y_KW = [[0, '1'], [1, '10'], [2, '100']];
        $('#h-c-t').textContent = 'Calor del combustible usado';
        $('#h-c-ley').textContent = '';
        $('#h-c-pie').textContent = 'Las dos escalas suben de diez en diez. Por eso primero va a la alberca y, cuando ya calienta menos, se puede guardar en seco. A los 40 años su radiactividad es cerca de una milésima de la que traía.';
        graficas.c = pintarGrafica($('#h-c-grafica'), { titulo: 'Calor del combustible usado', xMin: X_ANIOS[0][0], xMax: 1, yMin: -0.2, yMax: 2.1, ticksX: X_ANIOS.map(e => e[0]), ticksY: Y_KW.map(e => e[0]), etX: 'Tiempo fuera del reactor', etY: 'kW por tonelada', f: Kf, fx: x => etiquetaLog(X_ANIOS, x), fy: y => etiquetaLog(Y_KW, y), punta: x => `${num(10 ** x, 1)} años · ${num(10 ** Kf(x), 1)} kW/t` });
        $('#h-tabla-c').innerHTML = tablaHTML(['Tiempo', 'kW por tonelada'], [[1 / 12, '1 mes'], [1, '1 año'], [5, '5 años'], [10, '10 años']].map(([a, t]) => [t, num(kwPorTonelada(a * T_UNO.anio), 1)]));
    }
    if (m === 'operar' || m === 'presion') {
        const c = pintarTS($('#h-c-grafica'), L);
        $('#h-c-t').textContent = m === 'presion' ? 'El segundo circuito, en un mapa del agua' : 'El ciclo, en un mapa del agua';
        $('#h-c-ley').textContent = '';
        $('#h-c-pie').textContent = m === 'presion'
            ? 'Bajo la campana hay agua y vapor mezclados. El tramo punteado es el primer circuito: se calienta sin llegar a hervir. Pasa el dedo por los puntos.'
            : 'Bajo la campana hay agua y vapor mezclados. A la izquierda es solo líquido; a la derecha, solo vapor. El agua hierve en el reactor sin subir de temperatura: tramo de 2 a 3. Pasa el dedo por los puntos.';
        $('#h-tabla-c').innerHTML = tablaHTML(['Punto', '°C', 'bar', 'kJ/kg'], c.puntos.map(p => [`${p.n}. ${p.nombre}`, num(p.T), num(p.P, p.P < 1 ? 2 : 0), num(p.h)]));
    }
    pintarBarras(L, pag);
}
function pintarBarras(L, { $ }) {
    let filas;
    if (L.apagar) {
        const t = L.apagar.t;
        const marca = [[1, 'Al apagar'], [T_UNO.h, 'A la hora'], [T_UNO.d, 'Al día'], [T_UNO.sem, 'A la semana']];
        const activa = marca.reduce((b, m, i) => (t >= m[0] ? i : b), 0);
        filas = marca.map(([s, n], i) => ({ t: n, v: calorResidual(s), activa: i === activa, d: 1, escala: 0.08 }));
        $('#h-d-t').textContent = 'Cuánto calor queda, de cada 100';
        $('#h-d-pie').textContent = L.apagar.sinRed ? 'Sin luz de fuera: el vapor mueve una bomba, el agua sale del tanque y la alberca de abajo recibe el vapor. Los generadores diésel dan luz a lo demás.' : 'Con la red disponible, el vapor pasa directo al condensador sin tocar la turbina, y el agua de mar sigue enfriando.';
    } else if (L.ciclo) {
        const q = L.ciclo.comp;
        filas = [{ t: 'Uranio-238', v: q.u238 / 100, activa: true }, { t: 'Uranio-235', v: q.u235 / 100, d: 1 }, { t: 'Plutonio que se parte', v: q.pu / 100, d: 1 }, { t: 'Residuos', v: q.residuos / 100, d: 1 }];
        $('#h-d-t').textContent = `Qué trae el ensamble en el mes ${num(L.ciclo.mes)}`;
        $('#h-d-pie').textContent = 'Casi todo sigue siendo uranio-238, que casi no se parte. La parte de residuos es la que hace peligroso al combustible usado.';
    } else {
        const c = L.operar?.c || L.presion.ciclo;
        const r = c.reparto;
        filas = [{ t: 'Electricidad a la red', v: r.red, activa: true }, { t: 'La usa la propia central', v: r.propia, d: 1 }, { t: 'Se va al mar', v: r.mar }];
        $('#h-d-t').textContent = 'A dónde va cada 100 de calor';
        $('#h-d-pie').textContent = 'Es como en cualquier central de vapor: la mayor parte del calor se va en el condensador. Sin esa parte fría la turbina no podría girar.';
    }
    $('#h-barras').innerHTML = barrasHTML(filas);
}
function alPintarFijas({ $ }) {
    $('#h-comparar').innerHTML = tablaHTML(['', 'En ebullición', 'A presión'], [
        ['Dónde hierve', 'En la vasija', 'En otro circuito'],
        ['Presión', `${num(BASE.pVapor)} bar`, `${num(PWR_BASE.pPrim)} bar`],
        ['Temperatura', `${num(BASE.tVapor)} °C`, `${num(PWR_BASE.tSale)} °C`],
        ['Barras de control', 'Por abajo, en cruz', 'Por arriba'],
        ['Vapor a la turbina', 'El que cruzó el núcleo', 'De otro circuito, limpio'],
        ['Aprovecha el calor', `${num(BASE.eficiencia * 100)} %`, `${num(PWR_BASE.ciclo.eficiencia * 100)} %`],
        ['En el mundo', '60 reactores, 61 GW', '316 reactores, 306 GW'],
    ]);
    $('#h-mexico').innerHTML = `<thead><tr><th scope="col">Reactor</th><th scope="col">Opera desde</th><th scope="col">MW netos</th><th scope="col">Licencia hasta</th></tr></thead><tbody>${MEXICO.map(c => `<tr><td><b>${c.campo}</b><small>BWR-5, Mark II</small></td><td>${c.desde}</td><td>${num(c.neta)}</td><td>${c.hasta}</td></tr>`).join('')}</tbody>`;
}
function alActualizar(L, pag) {
    const { ponerCifra, ponerLecturas, nivel, graficas, pide } = pag;
    // la cifra de cada mando se lee de nuevo en cada repaso, como antes, aunque el valor cambie sin tocar el mando (por ejemplo, desde las pruebas)
    for (const [cual, cifra] of [['mando', 'mandoValor'], ['mando2', 'mando2Valor']]) {
        const m = MODOS[pide.modo][cual];
        if (m) ponerCifra(cifra, m.texto(pide[m.campo]));
    }
    if (L.operar) {
        const O = L.operar;
        const c = O.c;
        const aviso = O.P > 1.003 ? 'Arriba de 100 %: la central no opera más allá de su potencia autorizada.' : O.P < 0.01 ? 'La reacción en cadena se apagó: se pierden más neutrones de los que salen. Todavía queda calor en el combustible.' : null;
        ponerLecturas([['A la red', num(c.neta), 'MW'], ['Calor', num(c.Q), 'MW'], ['Vapor', num(c.mv * 3.6), 't/h'], ['Se vuelve vapor', num(O.calidad * 100), '% en cada pasada'], ['Uranio-235', num(O.u235, 1), 'kg al día'], ['Aprovecha', num(c.eficiencia * 100, 1), '% del calor']], aviso);
        ponerCifra('hud', `${num(c.neta)} MW`);
        ponerCifra('hud2', 'a la red, de día y de noche');
        graficas.b?.marcar(O.barras * 100, Math.min(120, O.P * 100));
        nivel(1, 'Potencia', O.P, `${num(O.P * 100)} %`);
        nivel(2, 'Vapor', O.vacio, `${num(O.vacio * 100)} % del núcleo`);
    } else if (L.apagar) {
        const A = L.apagar;
        ponerLecturas([['A la red', '0', 'MW'], ['Calor', num(A.Q, A.Q < 20 ? 1 : 0), 'MW'], ['De lo que daba', num(A.pct * 100, 1), '%'], ['Agua', num(A.agua), 't/h que hervir'], ['Tiempo', numTiempo(A.t), 'desde el apagado'], ['Barras', num(UNIDAD.barras), 'adentro']], A.sinRed ? 'Sin luz de fuera: arrancan los generadores diésel, y una bomba movida por el vapor sigue metiendo agua a la vasija.' : null);
        ponerCifra('hud', `${num(A.Q, A.Q < 20 ? 1 : 0)} MW de calor`);
        ponerCifra('hud2', A.sinRed ? 'sin red: con diésel y vapor' : 'sin generar, y hay que seguir enfriando');
        pintarBarras(L, pag);
        graficas.b?.ahora(Math.log10(A.t));
        graficas.b?.marcar(Math.log10(A.t), A.Q);
        graficas.c?.ahora(Math.log10(A.t));
        graficas.c?.marcar(Math.log10(A.t), A.agua);
        nivel(1, 'Calor', A.pct / 0.065, `${num(A.pct * 100, 1)} %`);
        nivel(2, 'Barras', 1, '100 %');
    } else if (L.presion) {
        const p = L.presion;
        const c = p.ciclo;
        const aviso = p.hierve ? 'A esta presión el agua del primer circuito herviría. Para eso está el presurizador: mantiene la presión arriba.' : p.margen < 10 ? 'Queda poco margen antes de que hierva el primer circuito.' : null;
        ponerLecturas([['A la red', num(L.neta), 'MW'], ['Primer circuito', num(p.mPrim * 3.6), 't/h'], ['Hierve a', num(p.tHierve), '°C'], ['Margen', num(p.margen), '°C antes de hervir'], ['Vapor', num(c.mv * 3.6), 't/h'], ['Aprovecha', num(c.eficiencia * 100, 1), '% del calor']], aviso);
        ponerCifra('hud', `${num(L.neta)} MW`);
        ponerCifra('hud2', 'con agua a presión, para comparar');
        graficas.b?.marcar(p.tSale, p.pPrim);
        nivel(1, 'Margen', p.margen / 40, `${num(p.margen)} °C`);
        nivel(2, 'Vapor', c.mv / 1400, `${num(c.mv * 3.6)} t/h`);
    } else {
        const C = L.ciclo;
        ponerLecturas([['A la red', num(L.neta), 'MW'], ['Ciclo', num(C.ciclo), `de 18 meses`], ['Quemado', num(C.comp.bu), 'GWd por tonelada'], ['Uranio-235', num(C.comp.u235, 1), '% del ensamble'], ['Plutonio', num(C.comp.pu, 1), '% que se parte'], ['Uranio nuevo', num(C.usoAnual), 't al año']], C.recarga ? `Recarga: el reactor está parado. Se cambian ${num(UNIDAD.recambio)} de los ${num(UNIDAD.ensambles)} ensambles y los usados van a la alberca.` : null);
        ponerCifra('hud', C.recarga ? 'En recarga' : `${num(L.neta)} MW`);
        ponerCifra('hud2', C.recarga ? 'reactor parado, se cambia combustible' : `mes ${num(C.mes)} de la vida del ensamble`);
        pintarBarras(L, pag);
        graficas.b?.ahora(C.mes);
        nivel(1, 'Quemado', C.comp.bu / QUEMADO_FINAL, `${num((C.comp.bu / QUEMADO_FINAL) * 100)} %`);
        nivel(2, 'Barras', C.barras / 0.4, `${num(C.barras * 100)} % adentro`);
    }
}

// ------------------------------------------------------------------ la central
const parametros = new URLSearchParams(location.search);
let reactor = estadoReactor();
// el edificio que se ve (0 ebullición, 1 a presión) y las barras, que se mueven con calma aunque se cambie de modo
const mover = { pwr: parametros.get('modo') === 'presion' ? 1 : 0, barras: NUCLEO.b0 };

crearPagina({
    figura: FIGURA,
    fichas: FICHAS,
    vistas: VISTAS,
    modos: MODOS,
    botones: BOTONES,
    acciones: ACCIONES,
    modo0: 'operar',
    pide: { barras: DEF.barras, flujo: DEF.flujo, pPrim: DEF.pPrim, tSale: DEF.tSale, mes: Number(parametros.get('mes')) || 0, horaLog: 0, sinRed: parametros.get('sinred') === '1', corre: !parametros.has('mes') },
    general: { Lx: 14.6, Lz: 9, alto: 6.9, mira: [0, 1.55, -0.05], az: -16, el: 18, azVertical: -10, elVertical: 20 },
    etiquetas: { lienzo: 'Central nuclear en 3D: arrastra para girarla, toca un punto para conocerlo' },
    textoFinal: 'Toca cualquier punto para volver a verlo. Mueve las barras de control y mira cómo se asienta la potencia, elige «Apagado» para ver el calor que queda, o «Agua a presión» para comparar con el otro tipo de reactor.',
    colores: { vapor: FLUIDOS.vapor.color, agua: FLUIDOS.agua.color, mar: FLUIDOS.mar.color, primario: FLUIDOS.primario.color },
    crearDiagrama,
    secciones,
    escena: (renderer, scene, { movil, oscuro }) => {
        const M = materiales(P_PLANTA);
        const est = escenario(renderer, scene, M, { movil, oscuro });
        return { planta: construir(M, P_PLANTA, { movil }), est };
    },
    alCambiarModo: (p, m, reducir) => {
        // el modo que pide la dirección ya trae lo suyo (?mes=, ?sinred=)
        if (p.modo === m) return;
        if (m === 'apagar') { p.horaLog = 0; p.corre = !reducir; p.sinRed = false; }
        if (m === 'ciclo') { p.mes = 0; p.corre = !reducir; }
        if (p.modo === 'apagar') reactor = estadoReactor({ barras: p.barras / 100, flujo: p.flujo / 100 });
    },
    alElegir: (p, f, pag) => { if (f.mes !== undefined) verRecarga(p, pag); },
    alCuadro: ({ dt, pide }) => {
        reactor = pasoReactor(reactor, { barras: pide.barras / 100, flujo: pide.flujo / 100, apagado: pide.modo === 'apagar' }, dt * ACELERA);
        mover.pwr += clamp((pide.modo === 'presion' ? 1 : 0) - mover.pwr, -dt / 1.1, dt / 1.1);
    },
    poseDe: ({ pide, ve, encendido, t, dt, camara }) => {
        const e = pose({ modo: pide.modo, reactor, tApagado: 10 ** pide.horaLog, sinRed: pide.sinRed, pPrim: pide.pPrim, tSale: pide.tSale, mes: pide.mes, noche: ve.noche, adentro: ve.adentro, desarme: ve.desarme, encendido, pwr: mover.pwr, t, dt, camara });
        mover.barras += (e.barras - mover.barras) * (1 - Math.exp(-3 * dt));
        e.barras = mover.barras;
        return e;
    },
    firma: p => [p.modo, p.flujo, p.pPrim, p.tSale, p.sinRed],
    alPintarFijas,
    alPintarGraficas,
    alActualizar,
    prueba: p => ({ P: +reactor.P.toFixed(3), barras: +mover.barras.toFixed(3), mes: +p.mes.toFixed(1), horaLog: +p.horaLog.toFixed(2), sinRed: p.sinRed }),
});
