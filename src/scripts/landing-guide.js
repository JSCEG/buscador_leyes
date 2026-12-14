import { markWelcomeSeen } from './onboarding.js';
import { BUHO_NAV, savesData } from './site-intro.js';

const SEEN = 'recorrido-buho-v1';

/** One guide per application. Navigation only replaces the 3D frame, never the stage. */
export function initLandingGuide(goHome) {
    if (!document.querySelector('.plata-owl [data-owl-stage]') || !document.querySelector('.bu-riel__nav')) return;
    const root = document.documentElement,
        sel = (q, el = document) => el.querySelector(q);
    const items = [
        [
            'buscar',
            'Buscar',
            'Ojos',
            'Escribe “interconexión” y te muestro en qué artículos aparece.',
            'ir al buscador',
        ],
        [
            'acervo',
            'Acervo',
            'Libros',
            'Filtra por tipo de norma y abre la ley como un libro.',
            'abrir el acervo',
        ],
        [
            'cronologia',
            'Cronología',
            'Columna',
            'Te muestro cuándo se publicó cada ley, reglamento o acuerdo.',
            'ver la cronología',
        ],
        [
            'permisos',
            'Permisos',
            'Garras',
            'Filtra por sector y vigencia. En el mapa puedes ver al titular.',
            'ir a Permisos',
        ],
        [
            'polos',
            'Polos',
            'Alas',
            'Elige un polo de desarrollo en el mapa y te muestro sus actividades.',
            'ir a Polos',
        ],
        [
            'analisis',
            'Análisis',
            'Rostro',
            'Elige un tema y compara lo que dicen distintas leyes sobre él.',
            'ir a Análisis',
        ],
        [
            'aprende',
            'Aprende',
            'Núcleo',
            'Explora por dentro una central solar o una refinería en 3D.',
            'ir a Aprende',
        ],
        [
            'calculadora',
            'Calculadora',
            'Engranes',
            'Elige dos unidades y te ayudo a convertir la energía.',
            'abrir la calculadora',
        ],
    ];
    const index = (key) => items.findIndex((o) => o[0] === key);
    const pad = (n) => String(n).padStart(2, '0');
    const icon = (path, fill = false) =>
        '<svg class="bu-i" aria-hidden="true" viewBox="0 0 24 24"><path ' +
        (fill ? 'fill="currentColor" ' : '') +
        'd="' +
        path +
        '"/></svg>';
    const play = icon('M7 4.8 19 12 7 19.2Z', true),
        pause = icon('M7 5h3v14H7ZM14 5h3v14h-3Z', true);
    const again = icon('M3 12a9 9 0 1 1 2.7 6.45M3 5v7h7'),
        x = icon('M6 6l12 12M18 6 6 18');
    const owlMark = icon(
        'M3 3l4.4 2.5A13 13 0 0 1 12 4.6c1.7 0 3.2.3 4.6.9L21 3l-.9 6.4c1.4 6-3.3 10-8.1 11.6-4.8-1.6-9.5-5.6-8.1-11.6L3 3Zm3.4 8a2.5 2.5 0 1 0 5 0 2.5 2.5 0 1 0-5 0Zm6.2 0a2.5 2.5 0 1 0 5 0 2.5 2.5 0 1 0-5 0Zm-2.1 3.2L12 16l1.5-1.8',
    );
    const rootHome = () => root.classList.contains('landing-on');
    const reduced = window.matchMedia?.('(prefers-reduced-motion:reduce)') || { matches: true };
    const touch = window.matchMedia?.('(pointer: coarse), (max-width: 800px)');
    const duration = 7000;
    let panel,
        hero,
        stage,
        trigger,
        rail,
        nav,
        prev,
        next,
        autoplay,
        bubble,
        tip,
        title,
        description,
        link,
        part,
        tabs,
        live,
        idx = -1,
        playing = false,
        finished = false,
        elapsed = 0,
        frameId = 0,
        last = 0,
        hoverTimer = 0,
        onScreen = true,
        overLink = false,
        waitingUntil = 0,
        loaded = false,
        hovering = null;
    const frame = () => sel('iframe', stage || document);
    const send = (data) => {
        if (stage) frame()?.contentWindow?.postMessage(data, location.origin);
    };
    const camera = (key, tour = false) => send({ type: 'guia-plano', key, tour, still: reduced.matches });
    const mark = (key) => {
        document
            .querySelectorAll('.bu-riel [data-nav]')
            .forEach((n) => n.classList.toggle('ruta-activa', n.dataset.nav === key));
        sel('#bottom-nav .ruta-activa')?.classList.remove('ruta-activa');
        if (key) {
            const mobile = sel(`#bottom-nav [data-nav="${BUHO_NAV[key]}"]`) || sel('#bottom-nav [data-more]');
            mobile?.classList.add('ruta-activa');
        }
    };
    function paintProgress() {
        if (idx >= 0) tabs[idx].style.setProperty('--llenado', Math.min(100, (100 * elapsed) / duration) + '%');
    }
    function tick(now) {
        frameId = 0;
        if (!playing || document.hidden || !onScreen || idx < 0 || overLink) {
            last = 0;
            return;
        }
        // A slow WebGL startup should never freeze the guide on its first stop.
        if (!loaded && frame() && now < waitingUntil) {
            last = 0;
            schedule();
            return;
        }
        if (last) elapsed += Math.min(200, now - last);
        last = now;
        paintProgress();
        if (elapsed >= duration) {
            if (idx === items.length - 1) {
                terminar();
                return;
            }
            paso(idx + 1, true);
        }
        schedule();
    }
    function schedule() {
        if (playing && !frameId && !document.hidden && onScreen && !overLink) frameId = requestAnimationFrame(tick);
    }
    function setPlay(v) {
        playing = v;
        last = 0;
        if (!v) {
            cancelAnimationFrame(frameId);
            frameId = 0;
        }
        if (!panel) return;
        const verb = finished ? 'Repetir' : v ? 'Pausar' : 'Seguir';
        const label = verb + ' recorrido';
        autoplay.setAttribute('aria-label', label);
        autoplay.title = label;
        autoplay.innerHTML = (finished ? again : v ? pause : play) + '<span>' + verb + '</span>';
        schedule();
    }
    // El globo vive en la portada y el punto en el visor. Compartir el origen
    // en píxeles del visor deja que el 3D mueva el otro extremo sin medir el DOM en cada cuadro.
    function alignLabel() {
        if (!loaded || bubble.hidden || finished) return;
        const rect = tip.getBoundingClientRect();
        const view = stage.getBoundingClientRect();
        if (!rect.width || !view.width) return;
        send({
            type: 'guia-etiqueta',
            x: rect.left + rect.width / 2 - view.left,
            y: rect.top + rect.height / 2 - view.top,
            edge: rect.top < bubble.getBoundingClientRect().top ? 'bottom' : 'left',
        });
    }
    function showDestination(i) {
        bubble.hidden = i < 0;
        link.hidden = i < 0;
        part.textContent = i < 0 || finished ? '' : items[i][2];
        tip.hidden = finished;
        if (i < 0) return;
        if (!finished) {
            title.textContent = items[i][1];
            description.textContent = items[i][3];
        }
        link.querySelector('span').textContent = (touch?.matches ? 'Toca para ' : 'Haz clic para ') + items[i][4];
        alignLabel();
    }
    function paso(i, auto = playing) {
        if (i < 0 || i >= items.length) return;
        const s = items[i];
        if (idx >= 0 && (i !== idx || finished) && !reduced.matches) {
            for (const el of [title, description]) {
                el.animate?.(
                    [{ opacity: 0.55, transform: 'translateY(5px)' }, { opacity: 1, transform: 'translateY(0)' }],
                    { duration: 200, easing: 'ease-out' },
                );
            }
        }
        idx = i;
        elapsed = 0;
        finished = false;
        showDestination(i);
        sel('.ruta-num', panel).textContent = pad(i + 1) + ' / ' + pad(items.length);
        for (const [j, t] of tabs.entries()) {
            t.classList.toggle('pasado', j < i);
            t.setAttribute('aria-current', i === j ? 'step' : 'false');
            t.style.removeProperty('--llenado');
        }
        live.textContent = 'Parada ' + (i + 1) + ' de ' + items.length + '. ' + s[1] + '. ' + s[3];
        prev.disabled = i === 0;
        const end = i === items.length - 1;
        next.title = end ? 'Terminar recorrido' : 'Siguiente parada';
        next.setAttribute('aria-label', next.title);
        next.innerHTML = end ? '<span>Terminar</span>' + icon('M5 12l5 5L20 7') : '<span>Siguiente</span>' + icon('m9 5 7 7-7 7');
        mark(s[0]);
        camera(s[0], true);
        setPlay(auto);
    }
    function terminar() {
        finished = true;
        setPlay(false);
        camera(null, true);
        mark('');
        title.textContent = '¿Qué buscas?';
        description.textContent = 'Vuelve a cualquier parada o dime qué quieres buscar.';
        showDestination(0);
        sel('.ruta-num', panel).textContent = 'Fin del tour';
        live.textContent = 'Fin del recorrido. ' + description.textContent;
        for (const t of tabs) {
            t.classList.add('pasado');
            t.setAttribute('aria-current', 'false');
        }
        next.title = 'Cerrar recorrido';
        next.setAttribute('aria-label', next.title);
        next.innerHTML = '<span>Cerrar</span>' + x;
    }
    function abrir(i = 0, auto = !reduced.matches, focus = true) {
        clearTimeout(hoverTimer);
        hovering = null;
        if (!rootHome()) goHome();
        const starting = idx < 0;
        hero.classList.add('con-guia');
        panel.hidden = false;
        sel('.lp-copy', hero).inert = true;
        trigger.setAttribute('aria-expanded', 'true');
        trigger.title = 'Cerrar guía';
        trigger.innerHTML = x + '<span>Cerrar guía</span>';
        if (starting) waitingUntil = performance.now() + 2200;
        paso(i, auto);
        if (starting) {
            markWelcomeSeen();
            try { localStorage.setItem(SEEN, '1'); } catch { /* Navegación privada. */ }
        }
        // Más and Ayuda can restart a tour that has scrolled out of sight.
        if (focus) autoplay.focus({ preventScroll: true });
        if (starting || focus) window.scrollTo({ top: 0, behavior: 'instant' });
    }
    function cerrar(restore = true) {
        if (idx < 0) return;
        setPlay(false);
        idx = -1;
        finished = false;
        overLink = false;
        showDestination(-1);
        hero.classList.remove('con-guia');
        panel.hidden = true;
        sel('.lp-copy', hero).inert = false;
        trigger.setAttribute('aria-expanded', 'false');
        trigger.title = 'Iniciar recorrido';
        trigger.innerHTML = play + '<span>Tour del búho</span>';
        mark('');
        camera(null);
        if (restore) trigger.focus({ preventScroll: true });
    }
    function clearPreview() {
        clearTimeout(hoverTimer);
        if (idx >= 0 || !hovering) return;
        hovering = null;
        overLink = false;
        showDestination(-1);
        mark('');
        send({ type: 'guia-reposo' });
    }
    function releasePreview() {
        clearTimeout(hoverTimer);
        if (idx < 0 && !overLink) hoverTimer = setTimeout(clearPreview, 650);
    }
    function tecla(key) {
        if (idx < 0) return;
        if (key === 'Escape') cerrar();
        if (key === 'ArrowRight') next.click();
        if (key === 'ArrowLeft') prev.click();
    }
    function create() {
        hero = sel('#landing-view .lp-first');
        nav = sel('.bu-riel__nav');
        const copy = sel('.lp-copy', hero);
        trigger = sel('.ruta-start', hero);
        rail = document.createElement('button');
        rail.type = 'button';
        rail.className = 'bu-riel__it ruta-rail';
        rail.title = 'Tour del búho';
        rail.setAttribute('aria-label', rail.title);
        rail.innerHTML = owlMark + '<span>Tour del búho</span>';
        nav.append(rail);
        rail.onclick = () => abrir();
        const mobile = document.createElement('button');
        mobile.type = 'button';
        mobile.className = 'ruta-movil';
        mobile.setAttribute('aria-label', rail.title);
        mobile.innerHTML = owlMark + '<span>Tour</span>';
        mobile.onclick = rail.onclick;
        sel('#cab-m-actions')?.prepend(mobile);
        panel = document.createElement('section');
        panel.id = 'guia-plata';
        panel.hidden = true;
        panel.setAttribute('aria-label', 'Recorrido por las secciones');
        panel.innerHTML =
            '<div class="ruta-meta">' +
            owlMark +
            'Tour del búho <span class="ruta-num"></span></div>' +
            '<div class="ruta-tramos" role="group" aria-label="Elegir parada">' +
            items
                .map(
                    ([k, s], j) =>
                        '<button type="button" aria-label="Parada ' +
                        (j + 1) +
                        ' · ' +
                        s +
                        '" title="' +
                        s +
                        '"><i></i></button>',
                )
                .join('') +
            '</div>' +
            '<div class="ruta-mando"><button type="button" aria-label="Parada anterior" title="Parada anterior" data-prev>' +
            icon('m15 5-7 7 7 7') +
            '<span>Anterior</span></button><button type="button" data-play></button><button type="button" data-next></button></div>' +
            '<div class="sr-only" aria-live="polite" aria-atomic="true" data-live></div>';
        bubble = document.createElement('div');
        bubble.className = 'ruta-globo';
        bubble.hidden = true;
        bubble.innerHTML =
            '<span class="ruta-pico" aria-hidden="true"></span>' +
            '<div class="ruta-cabecera"><h1 class="ruta-titulo"></h1><span class="ruta-pieza"></span></div>' +
            '<p class="ruta-texto"></p>' +
            '<button type="button" class="ruta-ir" hidden><span></span>' + icon('M4 12h16M13 5l7 7-7 7') + '</button>';
        sel('.plata-owl', hero).append(bubble, panel);
        tip = sel('.ruta-pico', bubble);
        part = sel('.ruta-pieza', bubble);
        link = sel('.ruta-ir', bubble);
        title = sel('.ruta-titulo', bubble);
        description = sel('.ruta-texto', bubble);
        touch?.addEventListener?.('change', () => showDestination(finished ? 0 : idx < 0 ? index(hovering) : idx));
        tabs = Array.from(panel.querySelectorAll('.ruta-tramos button'));
        prev = sel('[data-prev]', panel);
        next = sel('[data-next]', panel);
        autoplay = sel('[data-play]', panel);
        live = sel('[data-live]', panel);
        trigger.onclick = () => (idx >= 0 ? cerrar() : abrir());
        for (const [j, t] of tabs.entries()) t.onclick = () => paso(j);
        autoplay.onclick = () => {
            if (finished) abrir(0, true);
            else setPlay(!playing);
        };
        prev.onclick = () => paso(finished ? idx : idx - 1);
        next.onclick = () => (finished ? cerrar() : idx === items.length - 1 ? terminar() : paso(idx + 1));
        // No cambiar de destino mientras alguien se dispone a pulsar el enlace.
        const holdLink = () => {
            clearTimeout(hoverTimer);
            overLink = true;
            last = 0;
        };
        const releaseLink = () => {
            overLink = false;
            releasePreview();
            schedule();
        };
        link.addEventListener('focus', holdLink);
        link.addEventListener('blur', releaseLink);
        link.addEventListener('pointerenter', holdLink);
        link.addEventListener('pointerleave', () => {
            if (document.activeElement !== link) releaseLink();
        });
        link.onclick = () => {
            if (finished) {
                cerrar(false);
                sel('#landing-search input').focus({ preventScroll: true });
                return;
            }
            const to = BUHO_NAV[idx < 0 ? hovering : items[idx][0]];
            clearPreview();
            cerrar(false);
            document.getElementById(to)?.click();
        };
        nav.addEventListener('pointerleave', releasePreview);
        nav.addEventListener('focusout', (e) => {
            if (!nav.contains(e.relatedTarget)) releasePreview();
        });
        nav.addEventListener('pointerover', (e) => {
            if (!e.target.closest('[data-nav]')) releasePreview();
        });
        hero.addEventListener('focusin', (e) => {
            if (idx < 0 && copy.contains(e.target)) clearPreview();
        });
    }
    create();
    stage = sel('[data-owl-stage]', hero);
    if (typeof ResizeObserver === 'function') {
        const labels = new ResizeObserver(alignLabel);
        labels.observe(bubble);
        labels.observe(stage);
    }
    if (typeof IntersectionObserver === 'function') {
        const observer = new IntersectionObserver(
            (list) => {
                onScreen = list[list.length - 1].isIntersecting;
                last = 0;
                if (onScreen) schedule();
                else clearPreview();
            },
            { threshold: 0.03 },
        );
        observer.observe(stage);
    }
    stage.addEventListener('owl:removed', () => {
        loaded = false;
        schedule();
    });
    window.addEventListener('message', (e) => {
        if (!stage || e.origin !== location.origin || e.source !== frame()?.contentWindow) return;
        const { type, key } = e.data || {};
        if (type === 'buho-listo') {
            loaded = true;
            alignLabel();
            if (idx >= 0 && !finished) camera(items[idx][0], true);
            schedule();
        }
        if (type === 'guia-vista' && idx < 0 && index(key) >= 0) {
            clearTimeout(hoverTimer);
            hovering = key;
            mark(key);
            showDestination(index(key));
            if (!nav.matches(':hover,:focus-within')) releasePreview();
        }
        if (type === 'guia-elegir' && index(key) >= 0) abrir(index(key), idx < 0 ? !reduced.matches : playing, false);
        if (type === 'guia-pausar' && idx >= 0) setPlay(false);
        if (type === 'guia-tecla') tecla(key);
    });
    document.addEventListener(
        'keydown',
        (e) => {
            if (
                idx < 0 ||
                e.ctrlKey ||
                e.metaKey ||
                e.altKey ||
                e.target.closest('input,textarea,select,[contenteditable=true]')
            )
                return;
            if (!['Escape', 'ArrowRight', 'ArrowLeft'].includes(e.key)) return;
            if (!hero.contains(e.target) && e.target !== document.body && e.key !== 'Escape') return;
            e.preventDefault();
            e.stopPropagation();
            tecla(e.key);
        },
        true,
    );
    document.addEventListener('visibilitychange', () => {
        last = 0;
        schedule();
    });
    document.addEventListener('landing:guide', (event) => {
        event.preventDefault();
        abrir(0, event.detail.tour && !reduced.matches);
    });
    document.addEventListener(
        'pointermove',
        (event) => {
            if (event.pointerType !== 'mouse' || event.buttons || !rootHome() || !onScreen || !loaded) return;
            const box = stage.getBoundingClientRect();
            if (box.width && box.height)
                send({
                    type: 'plata-mouse',
                    x: Math.max(-1, Math.min(1, ((event.clientX - box.left) * 2) / box.width - 1)),
                    y: ((event.clientY - box.top) * 2) / box.height - 1,
                });
        },
        { passive: true },
    );
    function onArrival() {
        if (!rootHome() || location.hash || location.pathname.startsWith('/instalar') || idx >= 0) return;
        const query = new URLSearchParams(location.search);
        const requested = query.get('guia');
        if (requested === '1' || index(requested) >= 0) {
            abrir(Math.max(0, index(requested)), requested === '1' && !reduced.matches, false);
            return;
        }
        // Only the first visit to the homepage. Respect deep links, sign-in, and early interaction.
        if (query.size || reduced.matches || savesData() || document.hidden || window.scrollY) return;
        if (document.activeElement !== document.body || sel('#landing-search input')?.value) return;
        try {
            if (localStorage.getItem(SEEN)) return;
        } catch { return; }
        abrir(0, true, false);
    }
    function reset() {
        cerrar(false);
        clearPreview();
        send({ type: 'guia-plano', key: null, tour: false, still: true });
    }
    return { reset, onArrival };
}
