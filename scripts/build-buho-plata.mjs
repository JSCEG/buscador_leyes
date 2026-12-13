/** Compila el visor y comprime el modelo de Blender para la portada. */
import { build } from 'esbuild';
import { createHash } from 'node:crypto';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { gzipSync } from 'node:zlib';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const root = fileURLToPath(new URL('../', import.meta.url));
const src = path.join(root, 'buho-bio/plata');
const out = path.join(root, 'public/intro/plata');
await mkdir(out, { recursive: true });
const [html, css, model] = await Promise.all([
    readFile(path.join(src, 'visor.html'), 'utf8'),
    readFile(path.join(src, 'planos.css'), 'utf8'),
    readFile(path.join(root, 'buho-bio/blender/Buho-Vivo.glb')),
]);
await build({
    entryPoints: [path.join(src, 'visor.js')],
    nodePaths: [path.resolve(process.env.TEARDOWN_DIR || path.join(root, '.agents/skills/teardown'), 'node_modules')],
    bundle: true,
    minify: true,
    format: 'iife',
    outfile: path.join(out, 'visor.js'),
});
// El SW puede conservar un script anterior aunque ya haya llegado el HTML nuevo del visor.
const version = createHash('sha256').update(await readFile(path.join(out, 'visor.js'))).digest('hex').slice(0, 12);
const page = html.replace('</style>', css + '</style>').replace('src="visor.js"', `src="visor.js?v=${version}"`);
await writeFile(path.join(out, 'visor.html'), page);
await writeFile(path.join(out, 'vivo.bin'), gzipSync(model, { level: 9 }));
