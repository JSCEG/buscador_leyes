import { ACERVO_GROUPS } from '../lib/acervo-model.js';
import { permitsRoute } from '../lib/cne-api.js';

const sections = {
    'nav-inicio': 'Buscar',
    'nav-leyes': 'Acervo',
    'nav-cronologia': 'Cronología',
    'nav-polos': 'Polos',
    'nav-calculadora': 'Calculadora',
    'nav-usuarios': 'Usuarios',
    'nav-ayuda': 'Ayuda',
    'nav-favorites': 'Guardados',
};
const authorities = {
    permisos: 'CNE', sener: 'SENER', mapa: 'Mapa', resoluciones: 'Resoluciones',
    tramites: 'Trámites', panorama: 'Panorama CNE',
};

function routeParts(id, hash) {
    if (hash.startsWith('#lectura-')) return [['Acervo', '#acervo'], ['Artículo']];
    // The reader and shelf own their paths, including the return to filtered results.
    if (hash.startsWith('#ley-') || hash.startsWith('#ficha-') || hash === '#estante') return [];
    if (id === 'nav-leyes') {
        const group = new URLSearchParams(hash.split('?')[1]).get('grupo');
        const label = ACERVO_GROUPS.find(item => item.id === group && item.id !== 'all')?.label;
        if (label) return [['Acervo', '#acervo'], [label]];
    }
    if (id === 'nav-permisos') {
        const tab = permitsRoute(hash)?.tab;
        if (!tab || tab === 'permisos') return [['Permisos CNE']];
        return [['Permisos', '#permisos'], [authorities[tab]]];
    }
    if (id === 'nav-reto') return [['Aprende', '#como-funciona'], ['Reto']];
    if (id === 'nav-como-funciona') return hash.includes('=') ? [['Aprende', '#como-funciona'], ['Cómo funciona']] : [['Aprende']];
    if (id === 'nav-polos' && hash.startsWith('#polo=')) return [['Polos', '#polos'], ['Ficha del polo']];
    if (id === 'nav-stats') return [['Análisis', '#explorar'], ['Estadísticas']];
    if (id === 'nav-analisis') return hash.includes('?') ? [['Análisis', '#explorar'], ['Tema transversal']] : [['Análisis']];
    return sections[id] ? [[sections[id]]] : [];
}

// Keep the home link (and its existing handler) in place across SPA navigation.
export function updateSitePath(activeId, hash = location.hash) {
    const nav = document.getElementById('site-path');
    if (!nav) return;
    const parts = routeParts(activeId, hash);
    const slot = nav.querySelector('[data-path-parts]');
    nav.hidden = !parts.length;
    slot.replaceChildren();
    for (const [label, href] of parts) {
        const arrow = document.createElement('span');
        arrow.setAttribute('aria-hidden', 'true');
        arrow.textContent = '›';
        const item = document.createElement(href ? 'a' : 'span');
        if (href) item.href = href;
        else item.setAttribute('aria-current', 'page');
        item.textContent = label;
        slot.append(arrow, item);
    }
}
