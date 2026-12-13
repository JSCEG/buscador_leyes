/** Índice de los años que quedan visibles tras aplicar los filtros de la cronología. */
export function updateTimelineYears(root) {
    const groups = Array.from(root.querySelectorAll('.tl-body > .tl-year'));
    let index = root.querySelector('.tl-years');
    if (groups.length < 2) {
        index?.remove();
        return;
    }
    if (!index) {
        index = document.createElement('nav');
        index.className = 'tl-years';
        index.setAttribute('aria-label', 'Saltar a un año');
        index.innerHTML = '<label>Ir al año <select aria-label="Ir al año"></select></label><div class="tl-years-track"></div>';
        root.querySelector('.tl-body').before(index);
    }
    const select = index.querySelector('select');
    const track = index.querySelector('.tl-years-track');
    const entries = groups.map(group => ({
        label: group.getAttribute('aria-label'),
        count: group.querySelectorAll('.tl-item').length,
        heading: group.querySelector('.tl-year-head'),
        group,
    }));
    function go(i) {
        const entry = entries[i];
        if (!entry) return;
        // El foco pasa al encabezado para que Tab continúe en el primer documento de ese año.
        entry.heading.tabIndex = -1;
        entry.heading.focus({ preventScroll: true });
        entry.group.scrollIntoView({ block: 'start', behavior: 'instant' });
        select.value = '';
    }
    select.replaceChildren(new Option('Elegir año', ''));
    track.replaceChildren();
    const max = Math.max(...entries.map(entry => entry.count));
    entries.forEach(({ label, count }, i) => {
        select.add(new Option(label + ' (' + count + ')', String(i)));
        const button = document.createElement('button');
        button.type = 'button';
        button.title = label + ' · ' + count + (count === 1 ? ' instrumento' : ' instrumentos');
        button.setAttribute('aria-label', button.title);
        button.style.setProperty('--cantidad', Math.round(4 + Math.sqrt(count / max) * 18) + 'px');
        button.textContent = label;
        button.addEventListener('click', () => go(i));
        track.append(button);
    });
    select.onchange = () => { if (select.value !== '') go(Number(select.value)); };
}
