/** Helpers shared by the CNE tabs (permits, resolutions, panorama). */
export const esc = value => String(value ?? '').replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
export const fold = value => String(value ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
export const number = n => Number(n || 0).toLocaleString('es-MX');
export const plural = (n, one, many) => `${number(n)} ${Number(n) === 1 ? one : many}`;

const MONTHS = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
/** "08/09/2026" → "8 sep 2026". */
export const dateLabel = value => {
    const m = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(String(value || '').trim());
    return m ? `${Number(m[1])} ${MONTHS[Number(m[2]) - 1]} ${m[3]}` : '';
};

export const skeleton = n => `<div class="pm-list">${'<div class="pm-card pm-skel"><i></i><i></i><i></i></div>'.repeat(n)}</div>`;

export const failure = (what, url) => `
    <div class="pm-error">
        <p role="alert"><strong>No pudimos consultar ${what}.</strong> Intenta de nuevo en unos momentos o consulta el portal oficial.</p>
        <a class="pm-btn" href="${url}" target="_blank" rel="noopener">Abrir el sitio de la CNE</a>
    </div>`;

export function showRetry(host, message, retry) {
    host.innerHTML = message;
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'pm-btn pm-btn-primary pm-retry';
    button.textContent = 'Reintentar';
    button.addEventListener('click', retry, { once: true });
    host.querySelector('.pm-error a').before(button);
}

const TITLES = {
    LSE: 'ley del sector electrico',
    RLSE: 'reglamento de la ley del sector electrico',
    LSH: 'ley del sector hidrocarburos',
    RLSH: 'reglamento de la ley del sector hidrocarburos',
    LCNE: 'ley de la comision nacional de energia',
    LPTE: 'ley de planeacion y transicion energetica',
    RLPTE: 'reglamento de la ley de planeacion y transicion energetica',
    'LEPE-CFE': 'ley de la empresa publica del estado, comision federal de electricidad',
    'LEPE-PEMEX': 'ley de la empresa publica del estado, petroleos mexicanos',
    LASEA: 'ley de la agencia nacional de seguridad industrial',
    PLADESE: 'plan de desarrollo del sector electrico',
    PLADESHi: 'plan de desarrollo del sector hidrocarburos',
    PROSENER: 'programa sectorial de energia',
};

/** Acervo instrument by acronym (LSE, RLSH…), falling back to the start of its title. */
export function lawBySiglas(summaries, siglas) {
    return summaries.find(law => fold(law.siglas) === fold(siglas))
        || (TITLES[siglas] && summaries.find(law => fold(law.titulo).startsWith(TITLES[siglas])))
        || null;
}

/** Acervo instrument by the name a resolution cites ("Reglamento de la Ley del Sector Hidrocarburos"). */
export function lawByCitedName(summaries, name) {
    // "Ley del Sector Hidrocarburos" and "Ley del Sector de Hidrocarburos" are the same instrument.
    const key = text => fold(text).replace(/[^a-z0-9 ]/g, ' ').split(/\s+/).filter(word => word && !/^(de|del|la|las|los|el|y)$/.test(word)).join(' ');
    const wanted = key(name);
    if (!wanted) return null;
    return summaries.find(law => key(law.titulo) === wanted) || null;
}

export const PDF_ICON = '<svg aria-hidden="true" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9z"/><path d="M14 3v6h6"/></svg>';

const GUIDE_ICON = '<svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 5a2 2 0 0 1 2-2h12v16H6a2 2 0 0 0-2 2z"/><path d="M4 19V5"/><path d="M9 8h6M9 12h4"/></svg>';

/** Call to action that opens a trámite guide (#tramite=<id>). */
export function guideLinkHtml(guide, label = 'Guía de trámite') {
    return `<a class="pm-guide-link" href="#tramite=${encodeURIComponent(guide.id)}">${GUIDE_ICON}<span><small>${esc(label)}</small>${esc(guide.title)}</span><b aria-hidden="true">→</b></a>`;
}
