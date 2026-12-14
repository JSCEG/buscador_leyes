// El visor carga el recurso con fetch. Evitar navegaciones y enlaces externos.
// El navegador que dibuja la escena siempre tiene acceso a sus datos.
export async function onRequest({ request, next }) {
    const dest = request.headers.get('Sec-Fetch-Dest');
    const site = request.headers.get('Sec-Fetch-Site');
    const origin = new URL(request.url).origin;
    const viewer = request.headers.get('Referer')?.startsWith(origin + '/intro/plata/visor');
    const internal = dest === 'empty' && site === 'same-origin';
    const legacy = !dest && !site && viewer;
    if (request.method !== 'GET' || !(internal || legacy)) {
        return new Response(null, { status: 404, headers: { 'Cache-Control': 'no-store' } });
    }
    const file = await next();
    const response = new Response(file.body, file);
    response.headers.set('Cross-Origin-Resource-Policy', 'same-origin');
    response.headers.set('Cache-Control', 'private, max-age=86400');
    response.headers.append('Vary', 'Sec-Fetch-Dest, Sec-Fetch-Site, Referer');
    return response;
}
