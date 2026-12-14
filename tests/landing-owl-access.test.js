import { readFileSync } from 'node:fs';
import { describe, expect, it, vi } from 'vitest';
import { onRequest } from '../functions/intro/plata/vivo.bin.js';

const origin = 'https://example.test';
const file = '/intro/plata/vivo.bin';
const read = path => readFileSync(path, 'utf8');

describe('owl access from the app', () => {
    it('does not offer the standalone viewer or a GLB download in the published app', () => {
        expect(read('index.html')).not.toMatch(/href="[^"]*intro\/plata\/visor/);
        for (const dir of ['buho-bio/plata', 'public/intro/plata']) {
            expect(read(dir + '/visor.html')).not.toMatch(/\bdownload\b|\.glb/i);
            expect(read(dir + '/visor.js')).not.toMatch(/#download|Buho-Vivo\.glb/i);
        }
        expect(JSON.parse(read('public/_routes.json')).include).toContain(file);
    });

    it.each([
        ['document', 'same-origin', 404],
        ['iframe', 'same-origin', 404],
        ['empty', 'cross-site', 404],
        ['empty', 'same-origin', 200],
        [null, null, 404],
    ])('handles destination %s from %s', async (dest, site, code) => {
        const next = vi.fn(async () => new Response('asset'));
        const headers = dest ? { 'Sec-Fetch-Dest': dest, 'Sec-Fetch-Site': site } : {};
        const response = await onRequest({ request: new Request(origin + file, { headers }), next });
        expect(response.status).toBe(code);
        expect(next).toHaveBeenCalledTimes(code === 200 ? 1 : 0);
        if (code === 200) expect(await response.text()).toBe('asset');
    });
});
