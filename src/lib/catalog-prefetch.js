/**
 * The catalog's request starts as soon as the page runs, without waiting for the app and the Supabase client to arrive
 * on a slow connection. It asks what lawsWithCounts (search-engine.js) asks; if it fails, that one asks again.
 */
let pending = null;

export function prefetchCatalog() {
    const url = import.meta.env.VITE_SUPABASE_URL;
    const key = import.meta.env.VITE_SUPABASE_ANON_KEY;
    if (!url || !key) return;
    pending = fetch(`${url}/rest/v1/rpc/leyes_con_conteo`, {
        method: 'POST',
        headers: { apikey: key, Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ p_titulo: null }),
    }).then(response => (response.ok ? response.json() : null)).catch(() => null);
}

/** The rows of the request already on its way, or null. Only once: later reads must be fresh. */
export function takeCatalog() {
    const rows = pending;
    pending = null;
    return rows || Promise.resolve(null);
}
