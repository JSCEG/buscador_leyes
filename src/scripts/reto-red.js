import { LEVELS, gridHint, rotateTile, traceGrid } from '../lib/reto-red.js';
import '../styles/reto-red.css';

const edges = { N: '32 0', E: '64 32', S: '32 64', W: '0 32' };
const names = { N: 'arriba', E: 'derecha', S: 'abajo', W: 'izquierda' };
const progressKey = 'buho-red-completados-v1';
const completedLevels = () => {
    try {
        const ids = JSON.parse(localStorage.getItem(progressKey));
        if (Array.isArray(ids)) return new Set(ids);
    } catch { /* The game also works without storage. */ }
    return new Set();
};
const central = `<svg viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="20" r="18"/><path d="m23 7-13 16h9l-2 10 13-17h-9z" fill="currentColor"/></svg>`;
const city = `<svg viewBox="0 0 40 40" aria-hidden="true"><path d="M2 35h36M5 35V19h10v16m0-16V9l12-4v30m0-18h8v18M10 24v2m0 3v2m10-17h2m-2 5h2m-2 5h2m-2 5h2m9-6v2m0 4v2"/></svg>`;

function tileButton(tile) {
    const path = `M${edges[tile[0]]} L32 32 L${edges[tile[1]]}`;
    return `<button type="button" class="red-tile">
        <svg aria-hidden="true" viewBox="0 0 64 64">
            <path d="${path}"/><path class="red-pulse" d="${path}"/>
            <circle cx="32" cy="32" r="8"/><circle cx="32" cy="32" r="3" fill="currentColor" stroke="none"/>
        </svg>
    </button>`;
}

/** Independent of the quiz's question generator, results and streak. */
export function mountGridGame(root) {
    root.insertAdjacentHTML('beforeend', `
        <div class="rt-card rt-start red-launch">
            <p class="rt-start-title">Enciende la ciudad</p>
            <p class="rt-start-meta">Minijuego · ${LEVELS.length} niveles · Pistas del búho</p>
            <button class="rt-btn rt-ghost rt-go" type="button">${central} Jugar</button>
        </div>
        <section class="rt-card red-game" aria-labelledby="red-title" hidden>
            <div class="red-bar">
                <button type="button" class="red-back">← Volver al reto</button>
                <select class="red-level" aria-label="Elegir nivel"></select>
            </div>
            <h1 id="red-title" tabindex="-1">Enciende la ciudad</h1>
            <p class="red-guide">Gira las piezas para llevar la electricidad de la central a la ciudad.</p>
            <div class="red-field">
                <span class="red-source">${central}Central</span>
                <div class="red-board" role="group" aria-label="Tramos de la red"></div>
                <span class="red-target">${city}Ciudad</span>
            </div>
            <div class="red-bar">
                <output class="red-progress" aria-live="polite"></output>
                <button type="button" class="red-reset">Reiniciar nivel</button>
                <button type="button" class="rt-btn red-next" hidden></button>
            </div>
            <div class="red-owl">
                <img src="/img/buho-plata-claro.webp" width="46" height="46" alt="Búho">
                <span role="status" aria-live="polite" aria-atomic="true"></span>
                <button type="button" aria-label="Pedir una pista al búho">Pista</button>
            </div>
            <a class="red-learn" hidden></a>
        </section>`);
    const get = selector => root.querySelector(selector);
    const launch = get('.red-launch button');
    const game = get('.red-game');
    const board = get('.red-board');
    const next = get('.red-next');
    const learn = get('.red-learn');
    const picker = get('.red-level');
    const owl = get('.red-owl span');
    const help = get('.red-owl button');
    const completed = completedLevels();
    let level = Math.max(0, LEVELS.findIndex(item => !completed.has(item.concept)));
    let moves, turns, tiles, size;
    let bestPrefix, stalled, hint;

    function offerHint() {
        if (!hint) return;
        const { index, turns: count, output } = hint;
        const row = Math.floor(index / size) + 1, col = index % size + 1;
        const button = board.children[index];
        button.classList.add('has-hint');
        owl.textContent = `Fila ${row}, columna ${col}. Gira la pieza ${count === 1 ? 'una vez' : count + ' veces'} para llevar la corriente hacia ${output === 'E' || output === 'W' ? 'la ' : ''}${names[output]}.`;
        stalled = 0;
    }

    function showLevels() {
        picker.replaceChildren(...LEVELS.map((item, i) => {
            const option = document.createElement('option');
            option.textContent = `Nivel ${i + 1} de ${LEVELS.length}${completed.has(item.concept) ? ' ✓' : ''}`;
            option.value = String(i);
            return option;
        }));
        picker.value = String(level);
    }

    function update() {
        const { live, won } = traceGrid(tiles);
        const final = won && LEVELS.every((item, i) => i === level || completed.has(item.concept));
        const previous = hint;
        const showingHint = board.querySelector('.has-hint');
        showingHint?.classList.remove('has-hint');
        hint = won ? null : gridHint(LEVELS[level], tiles);
        tiles.forEach((tile, i) => {
            const button = board.children[i];
            const row = Math.floor(i / size) + 1;
            const col = i % size + 1;
            button.style.setProperty('--turn', `${turns[i] * 90}deg`);
            button.classList.toggle('is-live', live.has(i));
            button.classList.toggle('is-reversed', live.get(i) === tile[1]);
            button.setAttribute('aria-label', `Fila ${row}, columna ${col}. ${names[tile[0]]} y ${names[tile[1]]}. ${live.has(i) ? 'Con corriente' : 'Sin corriente'}. Girar`);
            button.disabled = won;
        });
        const status = won ? (final ? '¡Completaste la red!' : '¡Ciudad encendida!') : LEVELS[level].name;
        get('.red-progress').textContent = `${status} · ${moves} ${moves === 1 ? 'giro' : 'giros'}`;
        game.classList.toggle('is-won', won);
        help.hidden = won;
        get('.red-reset').hidden = won;
        next.hidden = learn.hidden = !won;
        if (won) {
            completed.add(LEVELS[level].concept);
            try { localStorage.setItem(progressKey, JSON.stringify([...completed])); } catch { /* Private mode. */ }
            showLevels();
            owl.textContent = completed.size === LEVELS.length
                ? `¡Encendiste las ${LEVELS.length} ciudades!` : `Niveles completos: ${completed.size} de ${LEVELS.length}.`;
            next.textContent = level === LEVELS.length - 1 && final ? 'Volver a jugar' : 'Siguiente nivel';
            learn.href = `#como-funciona=${LEVELS[level].concept}`;
            learn.textContent = `${LEVELS[level].link} →`;
            next.focus({ preventScroll: true });
            next.scrollIntoView({ block: 'nearest' });
        } else if (hint) {
            if (hint.progress > bestPrefix) {
                bestPrefix = hint.progress;
                stalled = 0;
            } else stalled++;
            if (stalled >= 4 || (showingHint && hint.index === previous?.index)) offerHint();
            else if (showingHint) owl.textContent = '¡Bien! Sigue la línea encendida hasta la siguiente pieza.';
        }
    }

    function startLevel() {
        tiles = [...LEVELS[level].tiles];
        size = Math.sqrt(tiles.length);
        turns = tiles.map(() => 0);
        moves = stalled = 0;
        bestPrefix = -1;
        showLevels();
        owl.textContent = 'Sigue la línea iluminada. Si te atoras, te doy una pista.';
        get('.red-field').style.setProperty('--size', size);
        board.innerHTML = tiles.map(tileButton).join('');
        update();
        get('#red-title').focus({ preventScroll: true });
        game.scrollIntoView({ block: 'start' });
    }

    launch.addEventListener('click', () => {
        root.classList.add('show-grid');
        root.setAttribute('aria-labelledby', 'red-title');
        game.hidden = false;
        if (!tiles) startLevel();
        else {
            get('#red-title').focus({ preventScroll: true });
            game.scrollIntoView({ block: 'start' });
        }
    });
    get('.red-back').addEventListener('click', () => {
        game.hidden = true;
        root.classList.remove('show-grid');
        root.setAttribute('aria-labelledby', 'rt-title');
        launch.focus();
        root.scrollIntoView({ block: 'start' });
    });
    board.addEventListener('click', event => {
        const button = event.target.closest('button');
        if (!button || button.disabled) return;
        const index = [...board.children].indexOf(button);
        tiles[index] = rotateTile(tiles[index]);
        turns[index]++;
        moves++;
        update();
    });
    get('.red-reset').addEventListener('click', startLevel);
    help.addEventListener('click', offerHint);
    picker.addEventListener('change', () => {
        level = Number(picker.value);
        startLevel();
    });
    next.addEventListener('click', () => {
        level = level + 1 < LEVELS.length ? level + 1 : Math.max(0, LEVELS.findIndex(item => !completed.has(item.concept)));
        startLevel();
    });
}
