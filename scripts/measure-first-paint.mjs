/**
 * Mide la primera pantalla en un celular con 4G lento (1.6 Mbps, 150 ms, CPU x4), siempre con el mismo método.
 *
 *   node scripts/measure-first-paint.mjs --build despues        # arma .local/perf/despues y mide
 *   node scripts/measure-first-paint.mjs despues --ruta "/#acervo" --listo "#results-container"
 *   node scripts/measure-first-paint.mjs despues --vista escritorio --tema dark --corridas 5
 *
 * Sirve el build con compresión, como Cloudflare, y contesta a Supabase desde disco: la primera vez pregunta a
 * producción y guarda la respuesta en .local/perf/supabase, así las mediciones no cargan la base compartida, no
 * dependen de cómo amaneció y no cuentan visitas. El build apunta a ese servidor local; por eso se arma aparte y
 * nunca se publica. Cada corrida es una visita nueva, sin caché. Deja el resultado y una tira de imágenes en
 * .local/perf/<nombre>-<vista>-<tema>/.
 */
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { brotliCompressSync, constants, gzipSync } from 'node:zlib';

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const PERF = path.join(RAIZ, '.local', 'perf');
const PUERTO = 4599;
const REDES = {
    celular: { latency: 150, downloadThroughput: 1.6e6 / 8, uploadThroughput: 750e3 / 8, cpu: 4, viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true },
    tableta: { latency: 150, downloadThroughput: 1.6e6 / 8, uploadThroughput: 750e3 / 8, cpu: 4, viewport: { width: 820, height: 1180 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true },
    escritorio: { latency: 40, downloadThroughput: 10e6 / 8, uploadThroughput: 5e6 / 8, cpu: 1, viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1, isMobile: false, hasTouch: false },
};
const TIPOS = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.woff2': 'font/woff2', '.ico': 'image/x-icon', '.mp4': 'video/mp4', '.pdf': 'application/pdf', '.xml': 'application/xml', '.txt': 'text/plain' };
const COMPRIMIBLE = /^(text\/|application\/(json|xml)|image\/svg)/;

function opciones(argv) {
    const salida = { corridas: 5, vista: 'celular', tema: 'light', ruta: '/', listo: '[data-landing-card][data-state="ready"]', build: false, env: null, nombre: null };
    for (let i = 0; i < argv.length; i++) {
        const arg = argv[i];
        if (arg === '--build') salida.build = true;
        else if (arg.startsWith('--')) salida[arg.slice(2)] = argv[++i];
        else salida.nombre = arg;
    }
    if (!salida.nombre) throw new Error('Falta el nombre del build: node scripts/measure-first-paint.mjs [--build] <nombre>');
    if (!REDES[salida.vista]) throw new Error(`Vista desconocida: ${salida.vista}`);
    salida.corridas = Number(salida.corridas);
    return salida;
}

/** Solo las variables públicas del sitio. Sin .env en esta carpeta, se pasa --env <archivo>. */
function variables(archivo) {
    const fuente = archivo || path.join(RAIZ, '.env');
    const texto = existsSync(fuente) ? readFileSync(fuente, 'utf8') : '';
    const leer = nombre => process.env[nombre] || texto.match(new RegExp(`^${nombre}=(.*)$`, 'm'))?.[1]?.trim().replace(/^["']|["']$/g, '');
    const url = leer('VITE_SUPABASE_URL');
    const key = leer('VITE_SUPABASE_ANON_KEY');
    if (!url || !key) throw new Error(`Faltan VITE_SUPABASE_URL y VITE_SUPABASE_ANON_KEY (busqué en ${fuente})`);
    return { url: url.replace(/\/$/, ''), key };
}

function armar(nombre, { key }) {
    const salida = path.join(PERF, nombre);
    const correr = (comando, args) => {
        const hecho = spawnSync(comando, args, { cwd: RAIZ, stdio: 'inherit', shell: process.platform === 'win32', env: { ...process.env, VITE_SUPABASE_URL: `http://localhost:${PUERTO}/sb`, VITE_SUPABASE_ANON_KEY: key } });
        if (hecho.status !== 0) throw new Error(`Falló: ${comando} ${args.join(' ')}`);
    };
    correr('node', ['generate-manifest.js']);
    correr('npx', ['vite', 'build', '--outDir', JSON.stringify(path.relative(RAIZ, salida)), '--emptyOutDir']);
}

function servidor(carpeta, { url: supabase, key }) {
    const memoria = new Map();
    const guardadas = path.join(PERF, 'supabase');
    mkdirSync(guardadas, { recursive: true });
    const comprimir = (cuerpo, tipo, pide) => {
        if (!COMPRIMIBLE.test(tipo)) return { cuerpo, codificacion: null };
        const llave = `${tipo}:${pide}:${createHash('sha1').update(cuerpo).digest('hex')}`;
        if (!memoria.has(llave)) {
            memoria.set(llave, /\bbr\b/.test(pide)
                ? { cuerpo: brotliCompressSync(cuerpo, { params: { [constants.BROTLI_PARAM_QUALITY]: 11 } }), codificacion: 'br' }
                : { cuerpo: gzipSync(cuerpo, { level: 9 }), codificacion: 'gzip' });
        }
        return memoria.get(llave);
    };
    const responderSupabase = async (req, res, ruta, cuerpo) => {
        const comun = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': '*', 'Access-Control-Allow-Methods': '*' };
        if (req.method === 'OPTIONS') { res.writeHead(204, comun).end(); return; }
        // Solo se graba lo que lee el catálogo; lo demás (cuenta, contadores) no sale de esta máquina.
        const permitida = /^\/rest\/v1\/rpc\/leyes_con_conteo\b/.test(ruta);
        if (!permitida) { res.writeHead(200, { ...comun, 'Content-Type': 'application/json' }).end(req.method === 'GET' ? '[]' : 'null'); return; }
        const llave = createHash('sha1').update(`${req.method} ${ruta} ${cuerpo}`).digest('hex');
        const archivo = path.join(guardadas, `${llave}.json`);
        if (!existsSync(archivo)) {
            const respuesta = await fetch(`${supabase}${ruta}`, { method: req.method, headers: { apikey: key, Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' }, body: cuerpo || undefined });
            if (!respuesta.ok) { res.writeHead(respuesta.status, comun).end(); return; }
            writeFileSync(archivo, await respuesta.text());
        }
        const { cuerpo: enviado, codificacion } = comprimir(readFileSync(archivo), 'application/json', req.headers['accept-encoding'] || '');
        res.writeHead(200, { ...comun, 'Content-Type': 'application/json', ...(codificacion ? { 'Content-Encoding': codificacion } : {}) }).end(enviado);
    };
    const server = createServer(async (req, res) => {
        const direccion = new URL(req.url, `http://localhost:${PUERTO}`);
        const trozos = [];
        for await (const trozo of req) trozos.push(trozo);
        if (direccion.pathname.startsWith('/sb/')) {
            await responderSupabase(req, res, direccion.pathname.slice(3) + direccion.search, Buffer.concat(trozos).toString());
            return;
        }
        let archivo = path.join(carpeta, decodeURIComponent(direccion.pathname));
        if (!archivo.startsWith(carpeta) || !existsSync(archivo) || statSync(archivo).isDirectory()) archivo = path.join(carpeta, 'index.html');
        const tipo = TIPOS[path.extname(archivo)] || 'application/octet-stream';
        const { cuerpo, codificacion } = comprimir(readFileSync(archivo), tipo, req.headers['accept-encoding'] || '');
        res.writeHead(200, { 'Content-Type': tipo, ...(codificacion ? { 'Content-Encoding': codificacion } : {}) }).end(cuerpo);
    });
    return new Promise(resolve => server.listen(PUERTO, () => resolve(server)));
}

const espia = listo => {
    const m = window.__medida = { fcp: null, lcp: null, cls: 0, tareas: 0, listo: null, conectada: null, alPintar: null };
    const cajas = () => ['.lp-title', '.lp-search', '.lp-stage', '.bu-riel', '.bu-cab-m', '#bottom-nav', '#auth-modal', '#mobile-menu-drawer', '#main-container', '#institutional-footer', 'h1'].map(selector => {
        const el = document.querySelector(selector);
        if (!el) return [selector, null];
        const caja = el.getBoundingClientRect();
        return [selector, { visible: getComputedStyle(el).display !== 'none' && caja.width > 0 && caja.height > 0, x: Math.round(caja.x), y: Math.round(caja.y), w: Math.round(caja.width), h: Math.round(caja.height) }];
    });
    window.__cajas = () => Object.fromEntries(cajas());
    new PerformanceObserver(lista => lista.getEntries().forEach(e => { if (e.name === 'first-contentful-paint') { m.fcp = e.startTime; m.alPintar = window.__cajas(); } })).observe({ type: 'paint', buffered: true });
    new PerformanceObserver(lista => lista.getEntries().forEach(e => { m.lcp = e.startTime; })).observe({ type: 'largest-contentful-paint', buffered: true });
    new PerformanceObserver(lista => lista.getEntries().forEach(e => { if (!e.hadRecentInput) m.cls += e.value; })).observe({ type: 'layout-shift', buffered: true });
    new PerformanceObserver(lista => lista.getEntries().forEach(e => { m.tareas += e.duration; })).observe({ type: 'longtask', buffered: true });
    const revisar = () => {
        if (m.listo === null && document.querySelector(listo)) m.listo = performance.now();
        if (m.conectada === null && document.querySelector('[data-landing-gallery] > *')) m.conectada = performance.now();
    };
    new MutationObserver(revisar).observe(document, { subtree: true, childList: true, attributes: true, attributeFilter: ['data-state', 'class'] });
};

async function corrida(navegador, op, indice, carpetaSalida) {
    const red = REDES[op.vista];
    const contexto = await navegador.newContext({ viewport: red.viewport, deviceScaleFactor: red.deviceScaleFactor, isMobile: red.isMobile, hasTouch: red.hasTouch, serviceWorkers: 'block', locale: 'es-MX' });
    await contexto.addInitScript(tema => { try { localStorage.setItem('app-theme', tema); } catch { /* */ } }, op.tema);
    const pagina = await contexto.newPage();
    await pagina.addInitScript(espia, op.listo);
    const cdp = await contexto.newCDPSession(pagina);
    await cdp.send('Network.enable');
    await cdp.send('Network.emulateNetworkConditions', { offline: false, latency: red.latency, downloadThroughput: red.downloadThroughput, uploadThroughput: red.uploadThroughput });
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: red.cpu });
    const peticiones = new Map();
    const bytes = { total: 0, porTipo: {}, lista: [] };
    cdp.on('Network.responseReceived', ({ requestId, type, response }) => peticiones.set(requestId, { tipo: type, url: response.url }));
    cdp.on('Network.loadingFinished', ({ requestId, encodedDataLength }) => {
        const p = peticiones.get(requestId);
        if (!p) return;
        bytes.total += encodedDataLength;
        bytes.porTipo[p.tipo] = (bytes.porTipo[p.tipo] || 0) + encodedDataLength;
        bytes.lista.push([p.url.replace(`http://localhost:${PUERTO}`, ''), Math.round(encodedDataLength / 102.4) / 10, p.tipo]);
    });
    const cuadros = [];
    if (indice === 0) {
        await cdp.send('Page.enable');
        cdp.on('Page.screencastFrame', ({ data, sessionId, metadata }) => {
            cuadros.push({ data, t: metadata.timestamp });
            cdp.send('Page.screencastFrameAck', { sessionId }).catch(() => {});
        });
        await cdp.send('Page.startScreencast', { format: 'jpeg', quality: 55, maxWidth: red.viewport.width, maxHeight: red.viewport.height, everyNthFrame: 1 });
    }
    const errores = [];
    pagina.on('pageerror', error => errores.push(String(error)));
    const inicio = Date.now() / 1000;
    await pagina.goto(`http://localhost:${PUERTO}${op.ruta}`, { waitUntil: 'commit' });
    await pagina.waitForFunction(() => window.__medida?.listo !== null, null, { timeout: 45000, polling: 100 }).catch(() => errores.push('no llegó a «listo» en 45 s'));
    await pagina.waitForTimeout(1500);
    const medida = await pagina.evaluate(() => ({ ...window.__medida, alFinal: window.__cajas(), hojas: [...document.styleSheets].length }));
    if (indice === 0) {
        await cdp.send('Page.stopScreencast').catch(() => {});
        mkdirSync(carpetaSalida, { recursive: true });
        cuadros.forEach(({ data, t }) => writeFileSync(path.join(carpetaSalida, `cuadro-${String(Math.round((t - inicio) * 1000)).padStart(5, '0')}.jpg`), Buffer.from(data, 'base64')));
        writeFileSync(path.join(carpetaSalida, 'peticiones.json'), JSON.stringify(bytes.lista.sort((a, b) => b[1] - a[1]), null, 1));
    }
    await contexto.close();
    return { ...medida, bytes: bytes.total, porTipo: bytes.porTipo, errores };
}

const mediana = lista => { const orden = lista.filter(v => v !== null).sort((a, b) => a - b); return orden.length ? orden[Math.floor(orden.length / 2)] : null; };
const seg = ms => (ms === null ? '—' : `${(ms / 1000).toFixed(2)} s`);

/** Lo que estaba a la vista al primer pintado y dejó de estarlo, o se movió, cuando ya llegó todo. */
function saltos(primera) {
    const cambios = [];
    for (const [selector, antes] of Object.entries(primera.alPintar || {})) {
        const despues = primera.alFinal?.[selector];
        if (!antes || !despues) continue;
        if (antes.visible !== despues.visible) cambios.push(`${selector}: ${antes.visible ? 'visible' : 'oculto'} → ${despues.visible ? 'visible' : 'oculto'}`);
        else if (antes.visible && (Math.abs(antes.x - despues.x) > 2 || Math.abs(antes.y - despues.y) > 2 || Math.abs(antes.w - despues.w) > 2 || Math.abs(antes.h - despues.h) > 2)) cambios.push(`${selector}: ${antes.x},${antes.y} ${antes.w}×${antes.h} → ${despues.x},${despues.y} ${despues.w}×${despues.h}`);
    }
    return cambios;
}

const op = opciones(process.argv.slice(2));
const env = variables(op.env);
if (op.build) armar(op.nombre, env);
const carpeta = path.join(PERF, op.nombre);
if (!existsSync(path.join(carpeta, 'index.html'))) throw new Error(`No hay build en ${carpeta}: usa --build`);

const { chromium } = createRequire(path.join(os.homedir(), '.claude', 'skills', 'teardown', 'node_modules', 'x.js'))('playwright');
const CHROMIUM = process.env.CHROMIUM || [1234, 1223, 1208].map(v => path.join(os.homedir(), 'AppData', 'Local', 'ms-playwright', `chromium-${v}`, 'chrome-win64', 'chrome.exe')).find(existsSync);
const server = await servidor(carpeta, env);
const navegador = await chromium.launch({ executablePath: CHROMIUM });
const salida = path.join(PERF, `${op.nombre}-${op.vista}-${op.tema}${op.ruta === '/' ? '' : `-${op.ruta.replace(/\W+/g, '')}`}`);
const corridas = [];
try {
    // Una corrida de calentamiento: graba a Supabase si hace falta y no se cuenta.
    await corrida(navegador, op, 1, salida);
    for (let i = 0; i < op.corridas; i++) corridas.push(await corrida(navegador, op, i, salida));
} finally {
    await navegador.close();
    server.close();
    server.closeAllConnections?.();
}
const resumen = {
    nombre: op.nombre, vista: op.vista, tema: op.tema, ruta: op.ruta, listo: op.listo, corridas: op.corridas,
    primerPintado: mediana(corridas.map(c => c.fcp)),
    primerPintadoMinMax: [Math.min(...corridas.map(c => c.fcp ?? Infinity)), Math.max(...corridas.map(c => c.fcp ?? 0))],
    mayorPintado: mediana(corridas.map(c => c.lcp)),
    conectada: mediana(corridas.map(c => c.conectada)),
    catalogo: mediana(corridas.map(c => c.listo)),
    catalogoMinMax: [Math.min(...corridas.map(c => c.listo ?? Infinity)), Math.max(...corridas.map(c => c.listo ?? 0))],
    cls: mediana(corridas.map(c => c.cls)),
    tareasLargas: mediana(corridas.map(c => c.tareas)),
    kb: Math.round(mediana(corridas.map(c => c.bytes)) / 1024),
    kbPorTipo: Object.fromEntries(Object.entries(corridas[0].porTipo).map(([tipo, valor]) => [tipo, Math.round(valor / 1024)])),
    saltos: saltos(corridas[0]),
    errores: [...new Set(corridas.flatMap(c => c.errores))],
};
writeFileSync(`${salida}.json`, JSON.stringify(resumen, null, 2));
console.log(`\n${op.nombre} · ${op.vista} · ${op.tema} · ${op.ruta} (${op.corridas} corridas, mediana)`);
console.log(`  primer pintado  ${seg(resumen.primerPintado)}  [${seg(resumen.primerPintadoMinMax[0])} – ${seg(resumen.primerPintadoMinMax[1])}]`);
console.log(`  mayor pintado   ${seg(resumen.mayorPintado)}`);
console.log(`  app conectada   ${seg(resumen.conectada)}`);
console.log(`  catálogo/listo  ${seg(resumen.catalogo)}  [${seg(resumen.catalogoMinMax[0])} – ${seg(resumen.catalogoMinMax[1])}]`);
console.log(`  CLS ${resumen.cls?.toFixed(3)} · tareas largas ${seg(resumen.tareasLargas)} · ${resumen.kb} KB ${JSON.stringify(resumen.kbPorTipo)}`);
if (resumen.saltos.length) console.log(`  saltos: ${resumen.saltos.join(' | ')}`);
if (resumen.errores.length) console.log(`  errores: ${resumen.errores.join(' | ')}`);
console.log(`  detalle: ${salida}`);
