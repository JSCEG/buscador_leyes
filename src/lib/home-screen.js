/**
 * «Agregar a pantalla de inicio» in the menu. The site is a web app (PWA): nothing is downloaded. Where the browser has
 * its own dialog (Chrome, Edge, Samsung: `beforeinstallprompt`) the button opens it; elsewhere (iPhone, Firefox…) it
 * shows the two steps in a small sheet. There is no page of its own: an old /instalar link lands on the home page.
 */
import '../styles/install-prompt.css';

let deferred = null;

const isIos = () => /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);

/** The steps for a browser without its own dialog. */
export function homeScreenSteps({ ios = isIos(), touch = globalThis.matchMedia?.('(pointer: coarse)').matches } = {}) {
    if (ios) return 'Toca <b>Compartir</b> <span class="install-share" aria-hidden="true">⬆</span> y luego <b>Agregar a inicio</b>.';
    if (touch) return 'Abre el menú del navegador (<b>⋮</b>) y elige <b>Agregar a pantalla de inicio</b>.';
    return 'En la barra de direcciones, usa el ícono de <b>app</b> o el menú del navegador para agregarla como app.';
}

function showSteps() {
    document.querySelector('.install-sheet[data-pasos]')?.remove();
    const sheet = document.createElement('aside');
    sheet.className = 'install-sheet';
    sheet.dataset.pasos = '';
    sheet.setAttribute('role', 'dialog');
    sheet.setAttribute('aria-labelledby', 'home-screen-title');
    sheet.innerHTML = `
        <img class="install-mark" src="/img/icon-192.png" alt="" width="36" height="36" decoding="async">
        <div class="install-text">
            <p id="home-screen-title" class="install-title">Agrega el buscador a tu pantalla de inicio</p>
            <p class="install-body">${homeScreenSteps()} Es una app web: no se descarga ningún archivo.</p>
        </div>
        <div class="install-actions">
            <button type="button" class="install-no" aria-label="Cerrar" title="Cerrar"><svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg></button>
        </div>`;
    document.body.append(sheet);
    requestAnimationFrame(() => sheet.classList.add('is-open'));
    const close = () => { sheet.classList.remove('is-open'); setTimeout(() => sheet.remove(), 300); };
    sheet.querySelector('.install-no').addEventListener('click', close);
    sheet.querySelector('.install-no').focus({ preventScroll: true });
}

/** Opens the browser's own dialog when it offered one; otherwise the steps. */
export async function addToHomeScreen() {
    const prompt = deferred;
    if (!prompt) { showSteps(); return 'steps'; }
    deferred = null;
    try {
        await prompt.prompt();
        return (await prompt.userChoice)?.outcome || 'dismissed';
    } catch { showSteps(); return 'steps'; }
}

export function initHomeScreen() {
    window.addEventListener('beforeinstallprompt', event => { event.preventDefault(); deferred = event; });
    window.addEventListener('appinstalled', () => { deferred = null; });
    document.addEventListener('click', event => {
        const button = event.target.closest?.('[data-pantalla-inicio]');
        if (!button) return;
        event.preventDefault();
        addToHomeScreen();
    });
}
