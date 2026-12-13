// «Planta de hidrógeno», en 3D y con el formato Búho de «¿Cómo funciona?». Cuatro formas de verla: hidrógeno verde (agua y
// electricidad renovable), pirólisis de metano (hidrógeno turquesa, otra ruta), electricidad (el hidrógeno guardado regresa
// a la red) y un día completo, donde sol y viento alimentan a la red, cargan las baterías y hacen hidrógeno; en la tarde
// entregan las baterías y de madrugada el hidrógeno. Las baterías y el hidrógeno son el SAEE, el Sistema de Almacenamiento de
// Energía. Puntos clave con su ficha, ver por dentro, desarmar, día y noche, y gráficas que leen las mismas cifras que mueven
// la planta (modelo.js). Se arma con: node scripts/build-conceptos-3d.mjs hidrogeno
//
// Lo que se repite entre las plantas con física está en conceptos-3d/planta-comun/. Lo propio de esta: en «Un día» la hora decide
// la noche, los tanques y las baterías se llenan y se vacían, y sus gráficas llevan áreas apiladas y líneas de referencia.
import { clamp, clamp01, num } from '../planta-comun/ayudas.js';
import { leyenda, seccionColores, seccionFuentes, seccionGrafica, tablaHTML } from '../planta-comun/graficas.js';
import { crearPagina } from '../planta-comun/pagina.js';
import { AGUA_POR_KG, BATERIA, C_POR_KG, FLUIDOS, O2_POR_KG, PARTES as PARTES_M, PASO_HORAS, PLANTA, V_REVERSIBLE, V_TERMONEUTRO, calcular, conversionEquilibrio, diaCompleto, energiaUtil, idaYVuelta, nocheEnHora, pose, voltajeElectrolisis, voltajePila } from './modelo.js';
import { P_PLANTA, construir, estudio, materiales } from './planta.js';
import { crearDiagrama } from './diagrama.js';
import { FUENTES } from './fuentes.js';

const FIGURA = 'hidrogeno';
const HORAS_POR_SEGUNDO = 0.04; // en los procesos sueltos: cada segundo, unos dos minutos y medio de planta
const DIA_HORAS_POR_SEGUNDO = 0.5; // en «Un día»: 24 horas en 48 segundos
const horaTexto = h => { const m = Math.floor((((h % 24) + 24) % 24) * 60); return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`; };

const UTIL = energiaUtil();
const IDA = idaYVuelta();
const REGRESA_H2 = num(IDA.fraccion * 100);
const REGRESA_BAT = num(BATERIA.eficiencia * 100);

// ------------------------------------------------------------------ puntos clave
// En el mismo orden y con el mismo número que las partes de la ficha de Aprende (src/data/como-funciona.js).
const FICHAS = [
    { parte: 'renovable', nombre: 'Sol y viento', modo: 'verde', accion: 'noche', recorrido: { noche: false, adentro: false },
        icono: '<circle cx="12" cy="12" r="4"/><path d="M12 2.5v2.5M12 19v2.5M2.5 12H5M19 12h2.5M5.3 5.3 7 7M17 17l1.7 1.7M5.3 18.7 7 17M17 7l1.7-1.7"/>',
        texto: `${PLANTA.solarMW} MW de paneles y ${PLANTA.vientoMW} MW de viento. Esta electricidad es la que hace verde al hidrógeno: si viniera de gas o carbón, ya no lo sería. De noche solo queda el viento y la planta baja su producción.` },
    { parte: 'agua', nombre: 'Agua pura', modo: 'verde', abrir: true, accion: 'desarme',
        icono: '<path d="M12 3s6.5 7 6.5 11.5a6.5 6.5 0 0 1-13 0C5.5 10 12 3 12 3Z"/>',
        texto: `El electrolizador necesita agua muy limpia. Pasa por ósmosis inversa y resinas que le quitan las sales. Cada kilo de hidrógeno consume ${num(AGUA_POR_KG, 1)} litros, más lo que se desecha al purificarla.` },
    { parte: 'electrolizador', nombre: 'Electrolizador', modo: 'verde', abrir: true, accion: 'desarme', eq: '2 H₂O + electricidad → 2 H₂ + O₂',
        icono: '<path d="M4 7h16M4 12h16M4 17h16"/><path d="M8 4v16M16 4v16"/>',
        texto: 'Aquí nace el hidrógeno verde. La electricidad parte el agua en una membrana: el hidrógeno sale por un lado y el oxígeno por el otro, dos de hidrógeno por cada uno de oxígeno. Gasta unos 55 kWh por kilo.' },
    { parte: 'separadores', nombre: 'Separadores', modo: 'verde', abrir: true, accion: 'desarme',
        icono: '<rect x="5" y="4" width="6" height="16" rx="3"/><rect x="13" y="7" width="6" height="13" rx="3"/><path d="M5 13h6M13 14h6"/>',
        texto: `El gas sale mezclado con agua. En estos recipientes el agua cae y regresa al electrolizador, y el hidrógeno sigue su camino. Por cada kilo de hidrógeno salen ${num(O2_POR_KG, 1)} kilos de oxígeno, que se venden o se liberan al aire por el tubo azul.` },
    { parte: 'refinacion', nombre: 'Refinación', modo: 'verde', abrir: true, accion: 'desarme', eq: `Pureza: ${PLANTA.pureza} %`,
        icono: '<rect x="4" y="3" width="7" height="18" rx="3.5"/><rect x="13" y="3" width="7" height="18" rx="3.5"/><path d="M4 11h7M13 15h7"/>',
        texto: 'Aquí se refina el gas. Un catalizador convierte los restos de oxígeno en agua, y dos torres rellenas de material absorbente atrapan lo demás. Se turnan: mientras una limpia, la otra se regenera.' },
    { parte: 'compresor', nombre: 'Compresor', modo: 'verde', abrir: true, accion: 'desarme',
        icono: '<circle cx="8" cy="12" r="4.5"/><path d="M12.5 12H21M17 8v8"/>',
        texto: `El hidrógeno pesa tan poco que hay que apretarlo para guardarlo: de 30 a ${PLANTA.presionBar} bar. Un pistón lo hace, y gasta cerca de 3 kWh por kilo.` },
    { parte: 'tanques', nombre: 'Tanques', modo: 'verde', abrir: true, accion: 'desarme',
        icono: '<rect x="3" y="7" width="18" height="10" rx="5"/><path d="M8 7v10M16 7v10"/>',
        texto: `Guardan el hidrógeno para cuando no hay sol: ${num(PLANTA.tanqueKg)} kilos a ${PLANTA.presionBar} bar. A esa presión, un kilo ocupa unos 42 litros y guarda casi tanta energía como 4 litros de gasolina. La tira de luces marca el nivel.` },
    // se ven a las 18 h, cuando empiezan a entregar (ver alElegir)
    { parte: 'baterias', nombre: 'SAEE de baterías', modo: 'dia', hora: 18, abrir: true, accion: 'desarme', eq: `${BATERIA.mw} MW · ${BATERIA.mwh} MWh · regresan unos ${REGRESA_BAT} de cada 100 kWh`, recorrido: { adentro: false },
        icono: '<rect x="3" y="7" width="16" height="10" rx="2"/><path d="M21.5 10.5v3M7 10v4M11 10v4M15 10v4"/>',
        texto: 'SAEE quiere decir Sistema de Almacenamiento de Energía Eléctrica. Estas baterías no guardan hidrógeno: guardan electricidad. De día se cargan con lo que sobra del sol y, al caer la tarde, la entregan a la red en un instante. Rinden mucho, pero solo alcanzan para unas horas.' },
    { parte: 'pila', nombre: 'SAEE de hidrógeno', modo: 'pila', abrir: true, accion: 'noche', eq: '2 H₂ + O₂ → 2 H₂O + electricidad + calor', recorrido: { noche: true },
        icono: '<rect x="3" y="7" width="15" height="10" rx="2"/><path d="M21 10v4M11 9.5 8.5 12.5H12L9.5 15"/>',
        texto: 'Cuando se agotan las baterías entra el hidrógeno de los tanques. Una celda de combustible hace lo contrario del electrolizador: el hidrógeno suelta electrones, que salen por un cable, y luego se une con el oxígeno del aire. Solo sale agua y calor. El agua no es el combustible: es lo que queda cuando el hidrógeno ya entregó su energía.' },
    { parte: 'red', nombre: 'RNT y RGD', modo: 'pila', accion: 'noche', recorrido: { noche: true, adentro: false },
        icono: '<path d="M12 3 6 21M12 3l6 18M8 9h8M7 14h10"/>',
        texto: `Un inversor y un transformador suben el voltaje y la electricidad sale por la RNT, la Red Nacional de Transmisión. Las RGD, las Redes Generales de Distribución, la llevan hasta las casas. De cada 100 kWh guardados regresan unos ${REGRESA_BAT} en baterías y unos ${REGRESA_H2} con hidrógeno.` },
    { parte: 'pirolisis', nombre: 'Pirólisis', modo: 'turquesa', abrir: true, accion: 'desarme', eq: 'CH₄ + calor → C + 2 H₂', recorrido: { noche: false },
        icono: '<path d="M7 21h10M9 21V8a3 3 0 0 1 6 0v13"/><path d="M12 14v3M10.5 11h3"/>',
        texto: `Otra ruta, que da hidrógeno turquesa, no verde. El metano llega del tanque esférico de franja morada, burbujea en metal fundido a unos 1,000 °C y se parte en hidrógeno y carbono sólido: ${num(C_POR_KG)} kilos de carbono por cada kilo de hidrógeno. El reactor no suelta CO₂, pero usa gas natural, que puede fugarse al extraerlo.` },
];
const VISTAS = Object.fromEntries(PARTES_M.map(p => [p.id, p.vista]));

// lo que marca el mando del electrolizador y el de la pila sale de las lecturas: la corriente que de verdad corre, aunque falte sol
const textoMando = { verde: '', pila: '' };
const MODOS = {
    verde: { nombre: 'Hidrógeno verde', corto: 'Verde', resumen: 'Agua + electricidad renovable → hidrógeno + oxígeno', eq: '2 H₂O + electricidad → 2 H₂ + O₂',
        mando: { nombre: 'Corriente al electrolizador', campo: 'carga', rango: [0, 1], texto: () => textoMando.verde } },
    turquesa: { nombre: 'Pirólisis', corto: 'Pirólisis', resumen: 'Metano + calor → hidrógeno + carbono sólido. Da hidrógeno turquesa, no verde.', eq: 'CH₄ + calor → C + 2 H₂',
        mando: { nombre: 'Temperatura del reactor', campo: 'temp', rango: [500, 1300], texto: v => `${num(v)} °C` } },
    pila: { nombre: 'Electricidad', corto: 'Electricidad', resumen: 'Hidrógeno + oxígeno del aire → electricidad + agua. El agua es lo que sale, no el combustible.', eq: '2 H₂ + O₂ → 2 H₂O + electricidad + calor',
        mando: { nombre: 'Demanda al SAEE de hidrógeno', campo: 'demanda', rango: [0, 1], texto: () => textoMando.pila } },
    dia: { nombre: 'Un día', corto: 'Un día', resumen: 'De día, sol y viento alimentan a la red, cargan las baterías y hacen hidrógeno. En la tarde entregan las baterías; de madrugada, el hidrógeno.', eq: '',
        mando: { nombre: 'Hora del día', campo: 'hora', rango: [0, 24], texto: v => horaTexto(v), detiene: true },
        reloj: { texto: 'el día', avanzar: (p, dt) => { p.hora = (p.hora + DIA_HORAS_POR_SEGUNDO * dt) % 24; return false; } } },
};

// ------------------------------------------------------------------ el tablero
const secciones = () => `
    <section class="g-curva h-media">
        <div class="g-curva-cab"><b id="h-a-t">Qué pasa adentro</b><span class="h-leyenda" id="h-a-ley"></span></div>
        <canvas class="h-diagrama" id="h-diagrama" aria-hidden="true"></canvas>
        <div class="h-grafica" id="h-a-grafica" hidden></div>
        <p id="h-a-pie" hidden></p>
    </section>
    ${seccionGrafica('b')}
    <section class="g-curva h-media">
        <div class="g-curva-cab"><b id="h-c-t"></b><span class="h-leyenda" id="h-c-ley"></span></div>
        <div class="h-barras" id="h-barras"></div>
        <div class="h-grafica" id="h-c-grafica" hidden></div>
        <p id="h-c-pie"></p>
    </section>
    ${seccionColores(FLUIDOS, 'Planta de ejemplo con cifras típicas de estos equipos, no de una planta real.')}
    ${seccionFuentes(FUENTES, [
        { para: 'Hidrógeno como energía limpia y almacenamiento', titulo: 'Ley del Sector Eléctrico, arts. 3, 19 y 82 a 85', nota: 'Diario Oficial de la Federación, 18 de marzo de 2025. Está en el acervo de este sitio' },
    ])}`;

const GRAFICAS = {
    verde: {
        titulo: 'Curva de polarización de una celda', xMin: 0, xMax: 2, yMin: 1.1, yMax: 2.1, ticksX: [0, 0.5, 1, 1.5, 2], ticksY: [1.2, 1.5, 1.8, 2.1],
        etX: 'Densidad de corriente (A/cm²)', etY: 'Voltaje (V)', f: voltajeElectrolisis, fx: x => num(x, 1), fy: y => num(y, 1),
        refs: [{ y: V_REVERSIBLE, texto: `Mínimo: ${num(V_REVERSIBLE, 2)} V` }, { y: V_TERMONEUTRO, texto: `Sin pérdida de calor: ${num(V_TERMONEUTRO, 2)} V` }],
        punta: x => `${num(x, 2)} A/cm² · ${num(voltajeElectrolisis(x), 2)} V`, pie: 'Más corriente da más hidrógeno, pero cada celda pide más voltaje. Lo que queda arriba de 1.48 V se pierde como calor.',
        tabla: { cab: ['A/cm²', 'V', 'kWh/kg (celda)'], filas: [0.25, 0.5, 1, 1.5, 2].map(i => [num(i, 2), num(voltajeElectrolisis(i), 2), num(voltajeElectrolisis(i) * 26.59, 1)]) },
    },
    pila: {
        titulo: 'Curva de la celda de combustible', xMin: 0, xMax: 1.3, yMin: 0.3, yMax: 1.3, ticksX: [0, 0.4, 0.8, 1.2], ticksY: [0.4, 0.8, 1.2],
        etX: 'Densidad de corriente (A/cm²)', etY: 'Voltaje (V)', f: x => voltajePila(Math.max(x, 0.002)), fx: x => num(x, 1), fy: y => num(y, 1),
        refs: [{ y: V_REVERSIBLE, texto: `Máximo teórico: ${num(V_REVERSIBLE, 2)} V` }],
        punta: x => `${num(x, 2)} A/cm² · ${num(voltajePila(Math.max(x, 0.002)), 2)} V`, pie: 'Entre más corriente se le pide, menos voltaje da cada celda. Lo que le falta para llegar a 1.23 V sale como calor.',
        tabla: { cab: ['A/cm²', 'V', 'kWh/kg'], filas: [0.2, 0.4, 0.8, 1, 1.2].map(i => [num(i, 2), num(voltajePila(i), 2), num(voltajePila(i) * 26.59, 1)]) },
    },
    turquesa: {
        titulo: 'Metano que se puede partir, según la temperatura', xMin: 400, xMax: 1300, yMin: 0, yMax: 100, ticksX: [400, 700, 1000, 1300], ticksY: [0, 50, 100],
        etX: 'Temperatura (°C)', etY: 'Conversión (%)', f: x => conversionEquilibrio(x) * 100, fx: x => num(x), fy: y => num(y),
        refs: [], punta: x => `${num(x)} °C · ${num(conversionEquilibrio(x) * 100)} %`, pie: 'Es el límite teórico de equilibrio a presión atmosférica; un reactor real convierte menos.',
        tabla: { cab: ['°C', 'Conversión %'], filas: [500, 700, 900, 1000, 1200].map(t => [num(t), num(conversionEquilibrio(t) * 100)]) },
    },
};
// Las gráficas de esta planta: 320 × 170, con líneas de referencia y las áreas apiladas de «Un día», que las de planta-comun no traen.
const ANCHO = 320;
const ALTO = 170;
const MARGEN = { i: 32, d: 8, a: 10, b: 32 };
/** Dibuja una gráfica en SVG: una línea, varias líneas o áreas apiladas. Una sola escala, cruz y punta al pasar. */
function pintarGrafica(el, cfg) {
    const sx = x => MARGEN.i + ((x - cfg.xMin) / (cfg.xMax - cfg.xMin)) * (ANCHO - MARGEN.i - MARGEN.d);
    const sy = y => MARGEN.a + (1 - (y - cfg.yMin) / (cfg.yMax - cfg.yMin)) * (ALTO - MARGEN.a - MARGEN.b);
    const linea = (f, n = 70) => {
        let d = '';
        for (let k = 0; k <= n; k++) { const x = cfg.xMin + ((cfg.xMax - cfg.xMin) * k) / n; d += `${k ? 'L' : 'M'}${sx(x).toFixed(1)} ${sy(clamp(f(x), cfg.yMin, cfg.yMax)).toFixed(1)}`; }
        return d;
    };
    let marcas = '';
    if (cfg.f) {
        const d = linea(cfg.f);
        marcas += `<path class="h-g-area" d="${d}L${sx(cfg.xMax)} ${sy(cfg.yMin)}L${sx(cfg.xMin)} ${sy(cfg.yMin)}Z"/><path class="h-g-linea" d="${d}"/>`;
    }
    if (cfg.apiladas) {
        const filas = diaCompleto();
        const xs = [...filas.map(f => f.h), 24];
        const fila = i => filas[i % filas.length];
        const base = xs.map(() => 0);
        for (const capa of cfg.apiladas) {
            const arriba = xs.map((_, i) => base[i] + capa.valor(fila(i)));
            const d = xs.map((x, i) => `${i ? 'L' : 'M'}${sx(x).toFixed(1)} ${sy(arriba[i]).toFixed(1)}`).join('') + [...xs].reverse().map((x, i) => `L${sx(x).toFixed(1)} ${sy(base[xs.length - 1 - i]).toFixed(1)}`).join('') + 'Z';
            marcas += `<path class="h-g-capa ${capa.clase}" d="${d}"/>`;
            xs.forEach((_, i) => { base[i] = arriba[i]; });
        }
    }
    for (const l of cfg.lineas || []) marcas += `<path class="h-g-serie ${l.clase}" d="${linea(l.f, 96)}"/>`;
    el.innerHTML = `<svg viewBox="0 0 ${ANCHO} ${ALTO}" role="img" aria-label="${cfg.titulo}: ${cfg.etY} según ${cfg.etX}">
        ${cfg.ticksY.map(y => `<line class="h-g-rejilla" x1="${MARGEN.i}" x2="${ANCHO - MARGEN.d}" y1="${sy(y)}" y2="${sy(y)}"/><text class="h-g-t" x="${MARGEN.i - 5}" y="${sy(y) + 3.5}" text-anchor="end">${cfg.fy(y)}</text>`).join('')}
        ${cfg.ticksX.map(x => `<text class="h-g-t" x="${sx(x)}" y="${ALTO - MARGEN.b + 13}" text-anchor="middle">${cfg.fx(x)}</text>`).join('')}
        <text class="h-g-t" x="${(MARGEN.i + ANCHO - MARGEN.d) / 2}" y="${ALTO - 3}" text-anchor="middle">${cfg.etX}</text>
        ${marcas}
        ${(cfg.refs || []).map(r => `<line class="h-g-ref" x1="${MARGEN.i}" x2="${ANCHO - MARGEN.d}" y1="${sy(r.y)}" y2="${sy(r.y)}"/><text class="h-g-rt" x="${ANCHO - MARGEN.d}" y="${sy(r.y) - 3}" text-anchor="end">${r.texto}</text>`).join('')}
        <line class="h-g-ahora" y1="${MARGEN.a}" y2="${ALTO - MARGEN.b}" visibility="hidden"/>
        <line class="h-g-guia" y1="${MARGEN.a}" y2="${ALTO - MARGEN.b}" visibility="hidden"/>
        <circle class="h-g-marca" r="5" visibility="hidden"/>
    </svg><div class="h-g-punta" hidden></div>`;
    const svgEl = el.querySelector('svg');
    const guia = el.querySelector('.h-g-guia');
    const punta = el.querySelector('.h-g-punta');
    const ahora = el.querySelector('.h-g-ahora');
    const marca = el.querySelector('.h-g-marca');
    svgEl.addEventListener('pointermove', e => {
        const r = svgEl.getBoundingClientRect();
        const px = ((e.clientX - r.left) / r.width) * ANCHO;
        const x = clamp(cfg.xMin + ((px - MARGEN.i) / (ANCHO - MARGEN.i - MARGEN.d)) * (cfg.xMax - cfg.xMin), cfg.xMin, cfg.xMax);
        guia.setAttribute('x1', sx(x));
        guia.setAttribute('x2', sx(x));
        guia.setAttribute('visibility', 'visible');
        punta.hidden = false;
        punta.textContent = cfg.punta(x);
        punta.style.left = `${clamp((sx(x) / ANCHO) * 100, 26, 74)}%`;
    });
    svgEl.addEventListener('pointerleave', () => { guia.setAttribute('visibility', 'hidden'); punta.hidden = true; });
    return {
        cfg,
        marcar(x, y) { marca.setAttribute('cx', sx(x)); marca.setAttribute('cy', sy(y)); marca.setAttribute('visibility', 'visible'); },
        ahora(x) { ahora.setAttribute('x1', sx(x)); ahora.setAttribute('x2', sx(x)); ahora.setAttribute('visibility', 'visible'); },
    };
}
const horaFila = h => { const f = diaCompleto(); return f[Math.round(clamp(h, 0, 24) / PASO_HORAS) % f.length]; };
const SERIES = { directo: 'h-s-directo', bateria: 'h-s-bateria', h2: 'h-s-h2' };
const ejeHoras = { xMin: 0, xMax: 24, ticksX: [0, 6, 12, 18, 24], fx: x => `${x} h`, etX: 'Hora del día' };
const USOS = [
    { clase: SERIES.directo, nombre: 'A la red', valor: f => f.directo },
    { clase: SERIES.bateria, nombre: 'A las baterías', valor: f => f.carga },
    { clase: SERIES.h2, nombre: 'A hacer hidrógeno', valor: f => f.elec },
];
const ENTREGAS = [
    { clase: SERIES.directo, nombre: 'Sol y viento', valor: f => f.directo },
    { clase: SERIES.bateria, nombre: 'SAEE de baterías', valor: f => f.descarga },
    { clase: SERIES.h2, nombre: 'SAEE de hidrógeno', valor: f => f.saeH2 },
];
const GUARDADO = [
    { clase: SERIES.bateria, nombre: 'Baterías', f: x => horaFila(x).soc * 100 },
    { clase: SERIES.h2, nombre: 'Tanques', f: x => horaFila(x).nivel * 100 },
];
const puntaApilada = capas => x => `${horaTexto(x)} · ${capas.map(c => `${c.nombre}: ${num(c.valor(horaFila(x)), 1)} MW`).join(' · ')}`;
function pintarDia({ $, graficas }) {
    $('#h-a-t').textContent = 'Para qué se usa lo que generan sol y viento';
    $('#h-a-ley').innerHTML = leyenda(USOS);
    $('#h-a-pie').textContent = `Primero se cumple con la red; lo que sobra carga las baterías y lo demás hace hidrógeno. En un día esta planta genera unos ${num(diaCompleto().reduce((a, f) => a + f.ren * PASO_HORAS, 0))} MWh.`;
    graficas.a = pintarGrafica($('#h-a-grafica'), { ...ejeHoras, titulo: 'Para qué se usa lo que generan sol y viento', etY: 'Potencia (MW)', yMin: 0, yMax: 12, ticksY: [0, 4, 8, 12], fy: y => num(y), apiladas: USOS, punta: puntaApilada(USOS) });
    $('#h-b-t').textContent = 'De dónde sale lo que recibe la red';
    $('#h-b-ley').innerHTML = leyenda(ENTREGAS);
    const conBat = diaCompleto().filter(f => f.descarga > 0.01).map(f => f.h);
    const conH2 = diaCompleto().filter(f => f.saeH2 > 0.01 && f.h < 12).map(f => f.h);
    $('#h-b-pie').textContent = `Las baterías entregan de ${horaTexto(conBat[0])} a ${horaTexto(conBat.at(-1))}. Al terminarse entra el hidrógeno, hasta las ${horaTexto(conH2.at(-1))}.`;
    graficas.b = pintarGrafica($('#h-b-grafica'), { ...ejeHoras, titulo: 'De dónde sale lo que recibe la red', etY: 'Potencia (MW)', yMin: 0, yMax: 5, ticksY: [0, 1, 2, 3, 4, 5], fy: y => num(y), apiladas: ENTREGAS, punta: puntaApilada(ENTREGAS) });
    $('#h-tabla-b').innerHTML = tablaHTML(['Hora', 'Sol y viento (MW)', 'Baterías (MW)', 'Hidrógeno (MW)', 'Electrolizador (MW)', 'Baterías (%)', 'Tanques (%)'],
        [0, 3, 6, 9, 12, 15, 18, 21].map(h => { const f = horaFila(h); return [horaTexto(h), num(f.directo, 1), num(f.descarga - f.carga, 1), num(f.saeH2, 1), num(f.elec, 1), num(f.soc * 100), num(f.nivel * 100)]; }));
    $('#h-c-t').textContent = 'Cuánta energía hay guardada';
    $('#h-c-ley').innerHTML = leyenda(GUARDADO);
    $('#h-c-pie').textContent = `De cada 100 kWh guardados regresan unos ${REGRESA_BAT} en baterías y unos ${REGRESA_H2} con hidrógeno. A cambio, los tanques llenos guardan unos ${num(UTIL.tanques)} MWh útiles contra ${num(UTIL.baterias)} de las baterías.`;
    graficas.c = pintarGrafica($('#h-c-grafica'), { ...ejeHoras, titulo: 'Cuánta energía hay guardada', etY: 'Nivel (%)', yMin: 0, yMax: 100, ticksY: [0, 50, 100], fy: y => num(y), lineas: GUARDADO, punta: x => `${horaTexto(x)} · Baterías: ${num(horaFila(x).soc * 100)} % · Tanques: ${num(horaFila(x).nivel * 100)} %` });
}
function pintarBarras({ $, pide }) {
    const ref = calcular({ proceso: 'verde', carga: 1, sol: 1 }).verde.kwhKg;
    const piro = calcular({ proceso: 'turquesa', temp: pide.temp }).turquesa.kwhKg;
    const filas = [{ id: 'verde', t: 'Electrólisis usa', v: ref }, { id: 'turquesa', t: 'Pirólisis usa (calor)', v: piro }, { id: 'pila', t: 'SAEE de hidrógeno devuelve', v: IDA.sale }];
    $('#h-barras').innerHTML = filas.map(f => `<div class="h-barra-f${f.id === pide.modo ? ' es-activa' : ''}" title="${f.t}: ${num(f.v, 1)} kWh por kilo de hidrógeno"><span>${f.t}</span><i><u style="width:${(f.v / 60) * 100}%"></u></i><b>${num(f.v)} kWh</b></div>`).join('');
    $('#h-c-t').textContent = 'Energía por kilo de hidrógeno';
    $('#h-c-ley').textContent = '';
    $('#h-c-pie').textContent = `De cada 100 kWh que entran al electrolizador, el SAEE de hidrógeno regresa unos ${REGRESA_H2}.`;
}
// la ecuación del proceso va bajo su resumen
function alPintarFijas({ $ }) {
    $('.g-control [data-c="resumen"]').insertAdjacentHTML('afterend', '<p class="h-eq" data-eq></p>');
}
function alPintarGraficas(L, pag) {
    const { $, pide, graficas } = pag;
    const P = MODOS[pide.modo];
    const esDia = pide.modo === 'dia';
    $('[data-eq]').textContent = P.eq;
    $('[data-eq]').hidden = !P.eq;
    $('#h-diagrama').hidden = esDia;
    $('#h-a-grafica').hidden = !esDia;
    $('#h-a-pie').hidden = !esDia;
    $('#h-barras').hidden = esDia;
    $('#h-c-grafica').hidden = !esDia;
    if (esDia) pintarDia(pag);
    else {
        $('#h-a-t').textContent = 'Qué pasa adentro';
        $('#h-a-ley').textContent = '';
        const cfg = GRAFICAS[pide.modo];
        $('#h-b-t').textContent = cfg.titulo;
        $('#h-b-ley').textContent = '';
        $('#h-b-pie').textContent = cfg.pie;
        Object.assign(graficas, { a: null, b: pintarGrafica($('#h-b-grafica'), cfg), c: null });
        $('#h-tabla-b').innerHTML = tablaHTML(cfg.tabla.cab, cfg.tabla.filas);
        pintarBarras(pag);
    }
}
function alActualizar(L, pag) {
    const { ponerCifra, ponerLecturas, nivel, graficas } = pag;
    let aviso = null;
    if (L.verde) {
        const v = L.verde;
        textoMando.verde = `${num(v.i, 2)} A/cm²`;
        ponerCifra('mandoValor', textoMando.verde);
        if (estado.nivel >= 0.999) aviso = 'Los tanques están llenos: la producción se detiene.';
        else if (v.limitada) aviso = `Solo hay ${num(L.disponible, 1)} MW disponibles${L.sol < 0.05 ? ': de noche, solo el viento' : ''}.`;
        ponerLecturas([['Consume', num(v.total, 1), 'MW'], ['Voltaje', num(v.v, 2), 'V por celda'], ['Hidrógeno', num(v.kgH), 'kg/h'], ['Agua', num(v.aguaLH), 'L/h'], ['Oxígeno', num(v.o2KgH), 'kg/h'], ['Gasto', num(v.kwhKg, 1), 'kWh/kg']], aviso);
        ponerCifra('hud', `${num(v.kgH)} kg/h`);
        ponerCifra('hud2', 'de hidrógeno verde');
        if (graficas.b?.cfg === GRAFICAS.verde) graficas.b.marcar(v.i, v.v);
    } else if (L.turquesa) {
        const q = L.turquesa;
        if (estado.nivel >= 0.999) aviso = 'Los tanques están llenos: la producción se detiene.';
        else if (q.x < 0.9) aviso = 'A esta temperatura queda metano sin partir, y hay que separarlo después.';
        ponerLecturas([['Conversión', num(q.x * 100), '% (límite)'], ['Hidrógeno', num(q.kgH), 'kg/h'], ['Metano', num(q.ch4KgH), 'kg/h'], ['Carbono', num(q.cKgH), 'kg/h'], ['Calor', num(q.kwhKg, 1), 'kWh/kg'], ['CO₂ directo', '0', 'kg/h']], aviso);
        ponerCifra('hud', `${num(q.kgH)} kg/h`);
        ponerCifra('hud2', 'de hidrógeno turquesa');
        if (graficas.b?.cfg === GRAFICAS.turquesa) graficas.b.marcar(q.temp, q.x * 100);
    } else if (L.pila) {
        const c = L.pila;
        textoMando.pila = `${num(c.i, 2)} A/cm²`;
        ponerCifra('mandoValor', textoMando.pila);
        if (estado.nivel <= 0.002) aviso = 'Los tanques están vacíos: el SAEE de hidrógeno se detiene.';
        ponerLecturas([['Entrega', num(c.mw, 2), 'MW'], ['Voltaje', num(c.v, 2), 'V por celda'], ['Hidrógeno', num(c.kgH), 'kg/h'], ['Agua que sale', num(c.aguaLH), 'L/h'], ['Calor', num(c.calorMW, 1), 'MW'], ['Rinde', num(c.kwhKg, 1), 'kWh/kg']], aviso);
        ponerCifra('hud', `${num(c.mw, 2)} MW`);
        ponerCifra('hud2', 'a la red, desde el hidrógeno');
        if (graficas.b?.cfg === GRAFICAS.pila) graficas.b.marcar(Math.max(c.i, 0.002), clamp(c.v, 0.3, 1.3));
    } else if (L.dia) {
        const d = L.dia;
        const bat = d.descarga > 0.01 ? [`${num(d.descarga, 1)}`, 'MW que entregan'] : d.carga > 0.01 ? [`${num(d.carga, 1)}`, 'MW que reciben'] : ['0', 'MW, en reposo'];
        ponerLecturas([['Sol y viento', num(d.ren, 1), 'MW'], ['A la red', num(d.red, 1), 'MW'], ['Baterías', bat[0], bat[1]], ['Electrolizador', num(d.elec, 1), 'MW'], ['SAEE de hidrógeno', num(d.saeH2, 1), 'MW'], ['Hidrógeno', num(d.kgEntra - d.kgSale), 'kg/h netos']], null);
        ponerCifra('hud', horaTexto(d.h));
        ponerCifra('hud2', d.descarga > d.saeH2 && d.descarga > 0.05 ? `Entregan las baterías: ${num(d.descarga, 1)} MW` : d.saeH2 > 0.05 ? `Entrega el hidrógeno: ${num(d.saeH2, 1)} MW` : d.carga > 0.05 ? `Se cargan las baterías: ${num(d.carga, 1)} MW` : d.elec > 0.05 ? `Se hace hidrógeno: ${num(d.kgEntra)} kg/h` : `A la red: ${num(d.red, 1)} MW`);
        for (const g of Object.values(graficas)) g?.ahora(d.h);
    }
    nivel(1, 'Tanques', estado.nivel, `${num(estado.nivel * 100)} % · ${num(estado.nivel * PLANTA.presionBar)} bar`);
    nivel(2, 'Baterías', estado.soc, `${num(estado.soc * 100)} % · ${num(estado.soc * BATERIA.mwh, 1)} MWh`);
}

// ------------------------------------------------------------------ la planta
// lo guardado: en «Un día» sale del reparto del día; en los demás, los tanques se integran con lo que entra y lo que sale
const estado = { nivel: 0.35, soc: 0.6, f: {}, temp: 1000 };
const parametros = new URLSearchParams(location.search);
const horaPedida = Number(parametros.get('hora'));

function nocheDeLaHora(p, pag) {
    const esNoche = nocheEnHora(p.hora) > 0.5;
    if (esNoche !== p.noche) { p.noche = esNoche; pag.rotular(); }
}

const pagina = crearPagina({
    saltarAlModo0: false,
    figura: FIGURA,
    fichas: FICHAS,
    vistas: VISTAS,
    modos: MODOS,
    modo0: 'verde',
    // antes la dirección decía ?proceso=; sigue valiendo si no trae ?modo=
    pide: { carga: 0.85, demanda: 0.8, temp: 1000, hora: Number.isFinite(horaPedida) && parametros.has('hora') ? horaPedida : 9, corre: !parametros.has('hora'),
        ...(MODOS[parametros.get('proceso')] && !parametros.has('modo') ? { modo: parametros.get('proceso') } : {}) },
    // pagina.js deja 1.1 veces de aire alrededor; esta planta usaba 0.94, y con la medida a escala queda igual
    general: { Lx: (12.9 * 0.94) / 1.1, Lz: (9.7 * 0.94) / 1.1, alto: (4.2 * 0.94) / 1.1, mira: [0, 0.55, -0.15], az: 22, el: 30, azVertical: 74, elVertical: 52, alejarDesarme: 0.16, miraDesarme: 0.5 },
    etiquetas: { modos: 'Qué ver en la planta', lienzo: 'Planta de hidrógeno en 3D: arrastra para girarla, toca un punto para conocerlo', puntos: 'Puntos clave de la planta', desarmar: 'Desarmar la planta', lecturas: 'Lo que mide la planta' },
    textoFinal: 'Toca cualquier punto para volver a verlo. Elige «Un día» para ver las 24 horas de la planta: quién le entrega a la red a cada hora y cuánta energía queda guardada.',
    colores: { elec: FLUIDOS.elec.color, h2: FLUIDOS.h2.color, o2: FLUIDOS.o2.color, agua: FLUIDOS.agua.color, ch4: FLUIDOS.ch4.color },
    // «Un día» no lleva diagrama; en los demás se mueve con la fuerza de su proceso
    crearDiagrama: lienzo => {
        const d = crearDiagrama(lienzo);
        return { dibujar: (modo, t, L, colores) => { if (modo !== 'dia') d.dibujar(modo, t, Math.max(0.15, estado.f[modo] ?? 0), colores, estado.temp); } };
    },
    secciones,
    escena: (renderer, scene, { movil, oscuro }) => {
        const M = materiales(P_PLANTA);
        const est = estudio(renderer, scene, M, { movil, oscuro });
        return { planta: construir(M), est };
    },
    // al salir de «Un día» la noche es la de su hora; al entrar, la hora es la de la noche que había
    alCambiarModo: (p, m, reducir) => {
        if (p.modo === 'dia' && m !== 'dia') p.noche = nocheEnHora(p.hora) > 0.5;
        if (m === 'dia' && p.modo !== 'dia') { p.hora = p.noche ? 20 : 9; p.corre = !reducir; }
    },
    // un punto con hora (las baterías) lleva el día a esa hora y lo deja correr
    alElegir: (p, f, pag) => {
        if (f.modo !== 'dia' || f.hora === undefined) return;
        p.hora = f.hora;
        p.corre = !pag.REDUCIR;
        pag.ponerMando();
    },
    // en «Un día» la noche llega con la hora, con su amanecer y su atardecer
    metaNoche: p => (p.modo === 'dia' ? [nocheEnHora(p.hora), 6] : null),
    // y si la hora ya es de noche, el botón de la luna lo dice
    alCuadro: ({ pide, pagina: pag }) => { if (pide.modo === 'dia') nocheDeLaHora(pide, pag); },
    poseDe: ({ pide, ve, encendido, t, dt, camara }) => {
        const esDia = pide.modo === 'dia';
        const cargaPedida = pide.modo === 'pila' ? pide.demanda : pide.carga;
        const lleno = !esDia && pide.modo !== 'pila' && estado.nivel >= 0.999;
        const vacio = pide.modo === 'pila' && estado.nivel <= 0.002;
        const e = pose({ proceso: pide.modo, carga: lleno || vacio ? 0 : cargaPedida, temp: pide.temp, noche: ve.noche, adentro: ve.adentro, desarme: ve.desarme, encendido, nivel: estado.nivel, soc: estado.soc, hora: pide.hora, t, dt, camara });
        if (lleno) e.flujos.alta = 0;
        const seguir = (actual, meta, rapidez) => actual + (meta - actual) * (1 - Math.exp(-rapidez * dt));
        if (esDia) {
            estado.nivel = seguir(estado.nivel, e.lectura.dia.nivel, 5);
            estado.soc = seguir(estado.soc, e.lectura.dia.soc, 5);
        } else if (!pagina.REDUCIR) estado.nivel = clamp01(estado.nivel + ((e.lectura.h2Entra * (lleno ? 0 : 1) - e.lectura.h2Sale) * HORAS_POR_SEGUNDO * dt) / PLANTA.tanqueKg);
        estado.f = e.f;
        estado.temp = pide.temp;
        return e;
    },
    alPintarFijas,
    alPintarGraficas,
    alActualizar,
    prueba: p => ({ proceso: p.modo, nivel: +estado.nivel.toFixed(3), soc: +estado.soc.toFixed(3), hora: +p.hora.toFixed(2) }),
});
// En «Un día» la luna lleva a las 21 h y el sol a las 12 h, y el día se detiene. Escucha después de pagina.js, que ya cambió la noche.
pagina.app.querySelectorAll('[data-luz]').forEach(b => b.addEventListener('click', () => {
    const p = pagina.pide;
    if (p.modo !== 'dia') return;
    p.hora = p.noche ? 21 : 12;
    p.corre = false;
    pagina.ponerMando();
    pagina.rotular();
}));
// la hora que se elige con el mando dice enseguida si es de noche
pagina.app.querySelectorAll('[data-control="1"]').forEach(d => d.addEventListener('input', () => { if (pagina.pide.modo === 'dia') nocheDeLaHora(pagina.pide, pagina); }));
