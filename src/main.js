// Must run before anything imports the Supabase client, which consumes the auth link on load.
import './lib/auth-return.js';
import './styles/index.css';

// Import Search Engine Logic
import { initSearch } from './scripts/search-engine.js';
import { initUI } from './scripts/ui.js';
import { initPasswordRecovery } from './scripts/password-recovery.js';
import { initAuth, isAdmin, onAuthChange } from './scripts/auth.js';
import { mountAuthModal, mountAdminPanel } from './lib/deferred-markup.js';
import { montarMapaFondo } from './lib/mapa-fondo.js';

// The content manager (PDF parsing, editing) is only for admins: load it when the server says so.
let adminReady = null;
const loadAdmin = () => (adminReady ||= (mountAdminPanel(), Promise.all([import('./scripts/admin-ingest.js'), import('./scripts/admin-management.js')])
  .then(([ingest, management]) => { ingest.initAdminIngest(); management.initAdminManagement(); })));
import { initMarquee } from './lib/marquee.js';
import { initPrintBrand } from './lib/print-brand.js';
import { initConnectionBanner } from './lib/connection-banner.js';
import { initMaintenance } from './lib/maintenance.js';
import { initCardTip } from './lib/card-tip.js';
import { initTocAttention } from './lib/toc-attention.js';
import { initReadingProgress } from './lib/reading-progress.js';
import { initInstallPrompt } from './lib/install-prompt.js';
import { initAppLinks } from './lib/app-links.js';
// Imported up front: it listens for Chrome's own «add to home screen» event from the first moment.
import { initHomeScreen } from './lib/home-screen.js';
import { initAccountPanel } from './scripts/account-panel.js';
import { trackVisit } from './lib/usage.js';
import { takeSeoRoute } from './lib/seo-route.js';
import '../buho-bio/plata/inicio.css';
import '../buho-bio/plata/recorrido.css';
import '../buho-bio/plata/acabado.css';
import './styles/design/buho/lectura.css';
import './styles/design/buho/catalogo.css';
import './styles/design/buho/metales.css';
import './styles/design/buho/atlas.css';

/** Addresses the app itself answers; the rest of the server's fallback is a broken link. */
const isAppPath = (pathname = location.pathname) => ['/', '/index.html'].includes(pathname.replace(/\/{2,}/g, '/'));

document.addEventListener('DOMContentLoaded', () => {
  // The sign-in dialog is not in index.html (see deferred-markup.js): add it before anything wires it.
  mountAuthModal();
  // The map of Mexico behind every section, now alive (the still image stays as the fallback).
  montarMapaFondo();
  // /ley/… and /aprende/… (search engines, shared links): open that content.
  const fromSeoPage = takeSeoRoute();
  // An old /instalar link (it was a page of its own) lands on the home page; adding the app is a menu button now.
  if (/^\/instalar\/?$/i.test(location.pathname)) history.replaceState(null, '', '/');
  // Any other address the server answered with the app (a typo, an old link): the error page.
  if (!fromSeoPage && !isAppPath()) {
    window.__notFoundPath = location.pathname;
    history.replaceState(null, '', '/#no-encontrado');
  }
  initHomeScreen();
  initAppLinks();
  initPasswordRecovery();
  initMarquee();
  initPrintBrand();
  initConnectionBanner();
  initMaintenance();
  initCardTip();
  initTocAttention();
  initReadingProgress();
  initInstallPrompt();
  initAccountPanel();
  trackVisit();
  initAuth();
  initUI();
  initSearch();
  onAuthChange(() => { if (isAdmin()) loadAdmin(); });

  // Setup Admin Nav Clicks (injecting directly into UI's existing navigation flow)
  const navAdminBtn = document.getElementById('nav-admin');
  const mobileNavAdminBtn = document.getElementById('mobile-nav-admin');

  const showAdminView = async () => {
      if (!isAdmin()) return;
      await loadAdmin();
      document.getElementById('hero-section').classList.add('hidden');
      document.getElementById('global-search-wrapper').classList.add('hidden');
      document.getElementById('results-container').classList.add('hidden');
      document.getElementById('law-detail-container').classList.add('hidden');
      document.getElementById('analisis-container').classList.add('hidden');
      document.getElementById('quick-filters')?.classList.add('hidden');
      document.getElementById('stats-minimal')?.classList.add('hidden');
      
      const adminContainer = document.getElementById('admin-ingest-container');
      adminContainer.classList.remove('hidden');
      setTimeout(() => adminContainer.classList.remove('opacity-0'), 50);
  };

  if (navAdminBtn) {
      navAdminBtn.addEventListener('click', (e) => {
          e.preventDefault();
          showAdminView();
      });
  }

  if (mobileNavAdminBtn) {
      mobileNavAdminBtn.addEventListener('click', (e) => {
          e.preventDefault();
          showAdminView();
          // Hide mobile menu overlay if present (assuming ID from ui.js)
          const mobileMenuOverlay = document.getElementById('mobile-menu-overlay');
          if(mobileMenuOverlay) mobileMenuOverlay.classList.add('hidden');
      });
  }

  // Hook up "Inicio" links to also hide the admin view
  const navInicioBtn = document.getElementById('nav-inicio');
  const mobileNavInicioBtn = document.getElementById('mobile-nav-inicio');
  
  const hideAdminView = () => {
      document.getElementById('admin-ingest-container')?.classList.add('opacity-0');
      setTimeout(() => {
          document.getElementById('admin-ingest-container')?.classList.add('hidden');
      }, 500);
  };

  if (navInicioBtn) navInicioBtn.addEventListener('click', hideAdminView);
  if (mobileNavInicioBtn) mobileNavInicioBtn.addEventListener('click', hideAdminView);
});

// En desarrollo: recarga la página completa cuando cambie ui.js o search-engine.js
// para que los event listeners siempre usen la versión más reciente del código.
if (import.meta.hot) {
  import.meta.hot.accept(['./scripts/ui.js', './scripts/search-engine.js', './scripts/admin-ingest.js'], () => {
    import.meta.hot.invalidate();
  });
}

// ── Service Worker ────────────────────────────────────────────────────────────
// __BUILD_TIME__ es reemplazado por Vite en cada build (ver vite.config.js →
// define). Pasarlo como query string al SW garantiza que un nuevo deploy
// fuerza al browser a descargar el nuevo SW, que a su vez limpia cachés viejos.
if ('serviceWorker' in navigator && !import.meta.env.DEV) {
  window.addEventListener('load', () => {
    navigator.serviceWorker
      .register(`/sw.js?v=${__BUILD_TIME__}`)
      .then((reg) => {
        console.log('[SW] Registrado:', reg.scope);
        // Comprueba si hay una actualización disponible inmediatamente
        reg.update();
      })
      .catch((err) => console.warn('[SW] Registro fallido:', err));
  });
}
