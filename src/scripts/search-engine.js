import { supabase } from '../lib/supabase.js';
import articleRedirects from '../lib/article-redirects.json';
import { friendlyLabel, friendlyText } from '../lib/friendly-text.js';
import { takeCatalog } from '../lib/catalog-prefetch.js';
import { readyToDraw } from '../lib/lazy-libs.js';

function mapRowToLocalItem(row) {
    return {
        id: row.id,
        ley_id: row.ley_id || null,
        ley_origen: row.leyes?.titulo || 'Desconocida',
        siglas_ley: row.leyes?.siglas || null,
        fecha_publicacion: row.leyes?.fecha_publicacion || null,
        articulo_label: friendlyLabel(row.identificador),
        tipo_articulo: row.tipo_articulo || 'ordinario',
        titulo_nombre: friendlyText(row.titulo_nombre || ''),
        capitulo_nombre: friendlyText(row.capitulo_nombre || ''),
        texto: friendlyText(row.contenido),
        url_original: row.leyes?.url_original || null,
        score: row.score || 1
    };
}

// Relaciones entre instrumentos: qué ley fue modificada/reformada/abrogada por cuál.
// Tolerante a que la tabla aún no exista en el proyecto Supabase.
export async function getLeyRelaciones() {
    try {
        const { data, error } = await supabase
            .from('ley_relaciones')
            .select('id, ley_afectada_id, ley_nueva_id, tipo, fecha');
        if (error) throw error;
        return (data || []).map(theme => ({ ...theme, nombre: friendlyText(theme.nombre) }));
    } catch (e) {
        console.warn('[Search] ley_relaciones no disponible:', e.message);
        return [];
    }
}

// Instruments with their number of provisions (supabase/migrations/202610290002_leyes_conteo.sql).
// The REST embed articulos(count) built every whole article row on each visit; it stays only as the
// fallback while the function is not in the project.
const withCount = laws => laws.map(l => ({ ...l, total_articulos: Number(l.total_articulos) || 0 }));
async function lawsWithCounts(titulo = null) {
    const { data, error } = await supabase.rpc('leyes_con_conteo', { p_titulo: titulo });
    if (!error) return withCount(data || []);
    if (!missingFunction(error)) throw error;
    let q = supabase.from('leyes').select('id, titulo, siglas, fecha_publicacion, fecha_ultima_reforma, temas_clave, url_original, tipo, articulos(count)');
    if (titulo) q = q.eq('titulo', titulo);
    const { data: rows, error: legacyError } = await q;
    if (legacyError) throw legacyError;
    return (rows || []).map(({ articulos, ...l }) => ({ ...l, total_articulos: articulos?.[0]?.count || 0 }));
}

export async function initSearch() {
    try {
        console.log('[Search] Conectando a Supabase...');
        // ley_relaciones does not exist in this project: asking for it on every visit only produced a 404.
        const relaciones = [];
        const early = await takeCatalog(); // main.js asked as soon as the page ran
        const leyesData = early ? withCount(early) : await lawsWithCounts();

        const totalArticulos = leyesData.reduce((acc, l) => acc + l.total_articulos, 0);
        const uniqueLeyes = leyesData.map(l => l.titulo);

        const summaries = leyesData.map(l => ({
            id: l.id,
            titulo: l.titulo,
            siglas: l.siglas || null,
            fecha_publicacion: l.fecha_publicacion,
            fecha_ultima_reforma: l.fecha_ultima_reforma,
            articulos: l.total_articulos,
            temas_clave: l.temas_clave || [],
            resumen: l.titulo,
            url_original: l.url_original || null,
            tipo: l.tipo || null
        }));

        // Views loaded later (Análisis) read the acervo from here; the event only reaches early listeners.
        window.__acervoSummaries = summaries;
        window.dispatchEvent(new CustomEvent('search-ready', {
            detail: {
                totalLeyes: uniqueLeyes.length,
                totalArticulos,
                leyes: uniqueLeyes,
                summaries,
                relaciones
            }
        }));
        console.log('[Search] Conectado a Supabase y metadatos listos.');
    } catch (e) {
        console.error('[Search] Error inicializando Supabase:', e);
        window.dispatchEvent(new CustomEvent('search-failed'));
    }
}

// Helper: aplica filtros de ley/tipo/articulo a cualquier query base
function applyFilters(q, filters) {
    if (!filters) return q;
    
    if (filters.law && filters.law !== 'all') {
        q = q.eq('leyes.titulo', filters.law);
    }
    if (filters.type && filters.type !== 'all') {
        q = q.eq('leyes.tipo', filters.type);
    }
    if (Array.isArray(filters.lawIds) && filters.lawIds.length) {
        q = q.in('ley_id', filters.lawIds);
    }
    if (filters.artNum) {
        q = q.ilike('identificador', '%' + filters.artNum + '%');
    }
    return q;
}

// Ranked search lives in Postgres (supabase/migrations/202609230001_search_ranking.sql).
// Until that migration is applied, callers transparently get the previous tiered search.
let rankedSearchAvailable = null;
const missingFunction = error => ['PGRST202', '42883'].includes(error?.code) || /could not find the function/i.test(error?.message || '');

/**
 * Relevance-ordered search. Returns { data, total, ranked } where each item may carry
 * `fragmento` (matches wrapped in [[[ ]]]). Law metadata is left to the caller's catalogue.
 */
export async function searchArticles(query, { page = 1, limit = 20, lawIds = null, artNum = '' } = {}) {
    const queryTrim = String(query || '').trim();
    if (queryTrim.length < 3) return { data: [], total: 0, ranked: false };
    if (rankedSearchAvailable !== false) {
        const { data, error } = await supabase.rpc('buscar_articulos', {
            q: queryTrim, p_ley_ids: lawIds?.length ? lawIds : null, p_articulo: artNum || null,
            p_limit: limit, p_offset: (page - 1) * limit,
        });
        if (!error) {
            rankedSearchAvailable = true;
            const rows = data || [];
            const ids = rows.map(row => row.id);
            // Full text is still needed by the reader modal and favourites.
            const { data: texts } = ids.length ? await supabase.from('articulos').select('id, contenido').in('id', ids) : { data: [] };
            const byId = new Map((texts || []).map(row => [row.id, row.contenido]));
            return {
                ranked: true,
                total: Number(rows[0]?.total || 0),
                data: await readyToDraw(rows.map(row => ({ ...mapRowToLocalItem({ ...row, contenido: byId.get(row.id) || '' }), fragmento: friendlyText(row.fragmento || ''), score: row.rank }))),
            };
        }
        if (missingFunction(error)) rankedSearchAvailable = false;
        else console.warn('[Search] buscar_articulos falló; se usa la búsqueda anterior:', error.message);
    }
    const legacy = await performSearch(queryTrim, page, limit, { lawIds, artNum });
    await readyToDraw(legacy.data);
    return { ...legacy, ranked: false };
}

/** Matches per instrument: [{ ley_id, count }]. */
export async function searchCountsByLawId(query, { lawIds = null, artNum = '' } = {}) {
    const queryTrim = String(query || '').trim();
    if (queryTrim.length < 3) return [];
    if (rankedSearchAvailable !== false) {
        const { data, error } = await supabase.rpc('buscar_conteo_por_ley', { q: queryTrim, p_ley_ids: lawIds?.length ? lawIds : null, p_articulo: artNum || null });
        if (!error) return (data || []).map(row => ({ ley_id: row.ley_id, count: Number(row.coincidencias) }));
        if (missingFunction(error)) rankedSearchAvailable = false;
    }
    const filters = { lawIds, artNum };
    for (const type of ['phrase', 'websearch', 'ilike']) {
        let q = applyFilters(supabase.from('articulos').select('ley_id'), filters);
        if (type === 'ilike') { for (const word of queryTrim.split(/\s+/)) if (word.length > 2) q = q.ilike('contenido', '%' + word + '%'); }
        else q = q.textSearch('fts', queryTrim, { config: 'spanish', type });
        const { data, error } = await q;
        if (error) { console.warn('[Search] Conteo por instrumento:', error.message); continue; }
        if (data?.length) {
            const counts = new Map();
            for (const row of data) counts.set(row.ley_id, (counts.get(row.ley_id) || 0) + 1);
            return [...counts].map(([ley_id, count]) => ({ ley_id, count })).sort((a, b) => b.count - a.count);
        }
    }
    return [];
}

export async function performSearch(query, page = 1, limit = 20, filters = {}) {
    if (!query || query.trim().length < 3) return { data: [], total: 0 };

    const from = (page - 1) * limit;
    const to = from + limit - 1;
    const queryTrim = query.trim();

    // 1) Tiered Search Attempt
    try {
        // A) Intentar coincidencia de frase exacta primero (más relevante)
        let qPhrase = applyFilters(
            supabase.from('articulos')
                .select('id, identificador, contenido, tipo_articulo, titulo_nombre, capitulo_nombre, ley_id, leyes!inner ( titulo, siglas, fecha_publicacion, url_original )', { count: 'exact' }),
            filters
        ).textSearch('fts', queryTrim, { config: 'spanish', type: 'phrase' });
        
        const { data: dataP, error: errorP, count: countP } = await qPhrase.range(from, to);
        
        if (!errorP && (countP > 0 || (dataP && dataP.length > 0))) {
            const total = (countP !== null && countP !== undefined) ? countP : dataP.length;
            console.log('[Search] Coincidencia de frase exacta: ' + total + ' resultados');
            return { 
                data: dataP.map((row, i) => Object.assign({}, mapRowToLocalItem(row), { score: 1000 - i })), 
                total: total 
            };
        }

        // B) Fallback a WebSearch (soporta operadores implícitos y es más flexible que FTS puro)
        let qWeb = applyFilters(
            supabase.from('articulos')
                .select('id, identificador, contenido, tipo_articulo, titulo_nombre, capitulo_nombre, ley_id, leyes!inner ( titulo, siglas, fecha_publicacion, url_original )', { count: 'exact' }),
            filters
        ).textSearch('fts', queryTrim, { config: 'spanish', type: 'websearch' });
        
        const { data: dataW, error: errorW, count: countW } = await qWeb.range(from, to);

        if (!errorW && (countW > 0 || (dataW && dataW.length > 0))) {
            const total = (countW !== null && countW !== undefined) ? countW : dataW.length;
            console.log('[Search] Coincidencia WebSearch: ' + total + ' resultados');
            return { 
                data: dataW.map((row, i) => Object.assign({}, mapRowToLocalItem(row), { score: 500 - i })), 
                total: total 
            };
        }

        if (errorP || errorW) console.warn('[Search] Errores en FTS, usando fallback ilike');
    } catch (e) {
        console.warn('[Search] Excepción en búsqueda optimizada:', e.message);
    }

    // 2) Fallback: ilike sobre contenido (siempre funciona)
    try {
        const words = queryTrim.split(/\s+/);
        let q = applyFilters(
            supabase.from('articulos')
                .select('id, identificador, contenido, tipo_articulo, titulo_nombre, capitulo_nombre, ley_id, leyes!inner ( titulo, siglas, fecha_publicacion, url_original )', { count: 'exact' }),
            filters
        );
        // Aplica un ilike por cada palabra (AND implicito)
        for (const word of words) {
            if (word.length > 2) q = q.ilike('contenido', '%' + word + '%');
        }
        const { data, error, count } = await q.range(from, to);
        if (error) throw error;
        console.log('[Search] ilike fallback: ' + count + ' resultados');
        return { data: (data || []).map(function(row, i) { return Object.assign({}, mapRowToLocalItem(row), { score: 100 - i }); }), total: count || 0 };
    } catch (e) {
        console.error('[Search] Error en busqueda:', e.message);
        return { data: [], total: 0 };
    }
}

/** Several articles in one request, returned in the order asked for (missing ids are skipped). */
export async function getArticlesByIds(ids) {
    const requested = [...new Set((ids || []).filter(Boolean))];
    if (!requested.length) return [];
    const resolved = requested.map(id => articleRedirects[id] || id);
    const { data, error } = await supabase
        .from('articulos')
        .select('id, identificador, contenido, tipo_articulo, titulo_nombre, capitulo_nombre, ley_id, leyes ( titulo, siglas, fecha_publicacion, url_original )')
        .in('id', [...new Set(resolved)]);
    if (error) throw error;
    const byId = new Map((data || []).map(row => [row.id, mapRowToLocalItem(row)]));
    return readyToDraw(resolved.map(id => byId.get(id)).filter(Boolean));
}

export async function getArticleById(id) {
    if (!id) return null;
    // Cinco cortes falsos se reunieron con su disposición original en septiembre de 2026.
    // Mantiene los enlaces y favoritos locales que apuntaban a esos fragmentos.
    id = articleRedirects[id] || id;
    try {
        const { data, error } = await supabase
            .from('articulos')
            .select('id, identificador, contenido, tipo_articulo, titulo_nombre, capitulo_nombre, ley_id, leyes ( titulo, siglas, fecha_publicacion, url_original )')
            .eq('id', id)
            .single();

        if (error || !data) return null;
        const [item] = await readyToDraw([mapRowToLocalItem(data)]);
        return item;
    } catch (e) {
        console.error('[Search] Error obteniendo articulo:', e);
        return null;
    }
}

/**
 * Ids of articles of one instrument by number: { '76': id, '5 Bis': id }. Numbers that the
 * acervo does not have are left out. Used to link the articles cited by CNE resolutions.
 */
export async function getArticleIdsByNumber(lawId, numbers = []) {
    const wanted = [...new Set(numbers.map(n => String(n).trim()).filter(Boolean))];
    if (!lawId || !wanted.length) return {};
    const { data, error } = await supabase
        .from('articulos')
        .select('id, identificador')
        .eq('ley_id', lawId)
        .in('identificador', wanted.map(n => `Artículo ${n}`));
    if (error) return {};
    return Object.fromEntries((data || []).map(row => [row.identificador.replace(/^Artículo\s+/, ''), row.id]));
}

/** Fetch many article excerpts in one request, keyed by the id the caller asked for. */
export async function getArticlePreviews(ids) {
    const requested = [...new Set((ids || []).filter(Boolean))];
    const previews = new Map();
    if (!requested.length) return previews;
    const resolved = new Map(requested.map(id => [id, articleRedirects[id] || id]));
    const { data, error } = await supabase
        .from('articulos')
        .select('id, identificador, contenido, leyes ( titulo, siglas )')
        .in('id', [...new Set(resolved.values())]);
    if (error) throw error;
    const rows = new Map((data || []).map(row => [row.id, row]));
    for (const [id, target] of resolved) {
        const row = rows.get(target);
        if (row) previews.set(id, { id: row.id, identificador: friendlyLabel(row.identificador), texto: friendlyText(row.contenido || ''), ley: row.leyes?.titulo || '', siglas: row.leyes?.siglas || '' });
    }
    return previews;
}

export async function getArticlesByLaw(lawName) {
    if (!lawName) return [];
    try {
        const { data: lawData } = await supabase
            .from('leyes')
            .select('id')
            .eq('titulo', lawName)
            .single();

        if (!lawData) return [];

        const { data, error } = await supabase
            .from('articulos')
            .select('id, identificador, contenido, tipo_articulo, titulo_nombre, capitulo_nombre, ley_id, leyes ( titulo, siglas, fecha_publicacion, url_original )')
            .eq('ley_id', lawData.id)
            .order('orden', { ascending: true });

        if (error) throw error;
        return await readyToDraw((data || []).map(mapRowToLocalItem));
    } catch (e) {
        console.error('[Search] Error obteniendo articulos de ley:', e);
        return [];
    }
}

export async function getLawMetadata(lawName) {
    if (!lawName) return null;
    try {
        const [data] = await lawsWithCounts(lawName);
        if (!data) return null;
        return {
            id: data.id,
            titulo: data.titulo,
            siglas: data.siglas || null,
            fecha_publicacion: data.fecha_publicacion,
            fecha_ultima_reforma: data.fecha_ultima_reforma || null,
            url_original: data.url_original || null,
            temas_clave: data.temas_clave || [],
            total_articulos: data.total_articulos
        };
    } catch (e) {
        console.error('[Search] Error obteniendo metadatos de ley:', e);
        return null;
    }
}

export async function getLawTemas(lawId) {
    if (!lawId) return [];
    try {
        const { data, error } = await supabase
            .from('temas')
            .select('nivel, nombre, orden')
            .eq('ley_id', lawId)
            .order('orden', { ascending: true });

        if (error) throw error;
        return data || [];
    } catch (e) {
        console.error('[Search] Error obteniendo temas:', e);
        return [];
    }
}

export async function getThemesByLawName(lawName) {
    if (!lawName) return [];
    try {
        const { data: lawData } = await supabase
            .from('leyes')
            .select('id')
            .eq('titulo', lawName)
            .single();

        if (!lawData) return [];

        const { data, error } = await supabase
            .from('temas')
            .select('nivel, nombre, orden')
            .eq('ley_id', lawData.id)
            .order('orden', { ascending: true });

        if (error) throw error;
        return data || [];
    } catch (e) {
        console.error('[Search] Error obteniendo temas por ley:', e);
        return [];
    }
}

export async function getAllLeyesAdmin() {
    try {
        const { data, error } = await supabase
            .from('leyes')
            .select('*')
            .order('titulo', { ascending: true });
        if (error) throw error;
        return data || [];
    } catch (e) {
        console.error('[Search] Error obteniendo todas las leyes:', e);
        return [];
    }
}

export async function updateLaw(id, payload) {
    try {
        const { data, error } = await supabase
            .from('leyes')
            .update(payload)
            .eq('id', id)
            .select()
            .single();
        if (error) throw error;
        return data;
    } catch (e) {
        console.error('[Search] Error actualizando ley:', e);
        throw e;
    }
}

export async function deleteLaw(id) {
    try {
        // Al ser una tabla con FKs, hay que tener cuidado. 
        // Si no hay ON DELETE CASCADE en la DB, fallará si tiene artículos.
        const { error } = await supabase
            .from('leyes')
            .delete()
            .eq('id', id);
        if (error) throw error;
        return true;
    } catch (e) {
        console.error('[Search] Error eliminando ley:', e);
        throw e;
    }
}

/**
 * Actualiza el contenido de un artículo específico en la base de datos.
 * @param {string} id - UUID del artículo.
 * @param {Object} payload - Objeto con los campos a actualizar (ej. { texto: 'nuevo contenido' }).
 */
export async function updateArticle(id, payload) {
    try {
        const { data, error } = await supabase
            .from('articulos')
            .update(payload)
            .eq('id', id)
            .select()
            .single();
        if (error) throw error;
        return data;
    } catch (e) {
        console.error('[Search] Error actualizando artículo:', e);
        throw e;
    }
}
