/** The app shell's small behaviours: the phone's «Más» sheet and the rail's collapsible groups. */

export function openMoreSheet(doc = document) {
    doc.getElementById('mobile-menu-btn')?.click();
}

/** The group holding the current section stays open and marked. On the icon rail the groups fly out, so they close. */
export function syncRailGroups(doc = document) {
    doc.querySelectorAll('.bu-riel__grupo').forEach(group => {
        const current = Boolean(group.querySelector('[aria-current="page"]'));
        group.classList.toggle('is-current', current);
        if (current && !isIconRail(doc)) group.open = true;
        else if (isIconRail(doc)) group.open = false;
    });
}

function isIconRail(doc) {
    return doc.documentElement.classList.contains('riel-iconos');
}

/** Opening one flyout closes the other; choosing a section or clicking away closes both. */
export function initRailGroups(doc = document) {
    const groups = [...doc.querySelectorAll('.bu-riel__grupo')];
    const view = doc.defaultView;
    const tablet = view?.matchMedia?.('(max-width: 1199px)');
    const toggle = doc.querySelector('.bu-riel__toggle');
    let compact = false;
    try { compact = view.localStorage.getItem('buho-riel') === 'compacto'; } catch { /* Private browsing. */ }
    function applyLayout() {
        const icons = tablet?.matches || compact;
        doc.documentElement.classList.toggle('riel-iconos', icons);
        if (toggle) {
            toggle.title = icons ? 'Expandir menú' : 'Compactar menú';
            toggle.setAttribute('aria-label', toggle.title);
            toggle.setAttribute('aria-expanded', String(!icons));
        }
        syncRailGroups(doc);
    }
    applyLayout();
    tablet?.addEventListener?.('change', () => {
        if (!compact) applyLayout();
    });
    toggle?.addEventListener('click', () => {
        compact = !compact;
        applyLayout();
        try { view.localStorage.setItem('buho-riel', compact ? 'compacto' : 'completo'); } catch { /* Keep this session's layout. */ }
    });
    groups.forEach(group => {
        group.addEventListener('toggle', () => {
            if (!group.open || !isIconRail(doc)) return;
            const offset = group.getBoundingClientRect().top - group.closest('.bu-riel').getBoundingClientRect().top;
            group.style.setProperty('--grupo-y', `${offset - 6}px`);
            groups.forEach(other => { if (other !== group) other.open = false; });
        });
        group.querySelector('.bu-riel__subs')?.addEventListener('click', event => {
            if (event.target.closest('a') && isIconRail(doc)) group.open = false;
        });
    });
    doc.addEventListener('keydown', event => {
        if (event.key !== 'Escape' || !isIconRail(doc)) return;
        const open = groups.find(group => group.open);
        if (!open) return;
        open.open = false;
        open.querySelector('summary').focus();
    });
    doc.addEventListener('click', event => {
        if (!isIconRail(doc) || event.target.closest('.bu-riel__grupo')) return;
        groups.forEach(group => { group.open = false; });
    });
}
