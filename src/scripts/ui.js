import { searchArticles, searchCountsByLawId, getArticleById, getArticlesByIds, getArticlesByLaw, getThemesByLawName, updateArticle } from './search-engine.js';
import { officialUrl } from '../lib/official-url.js';
import { withProgress } from '../lib/nav-progress.js';
import { indexLabel, KIND_BADGE, isGuide } from '../lib/index-label.js';
import { initDesk, pinButtonHtml, syncPinButtons } from './desk-view.js';
import { createDesk, deleteDesk, getDesks, parseDeskHash, setActiveDesk } from '../lib/desk-store.js';
import { initDeskSync } from './desk-sync.js';
import { renderArticlePage, articlePageHash, parseArticlePageHash } from './article-page-view.js';
import { renderSearchLanding } from './search-landing.js';
import { renderShelfView } from './shelf-view.js';
import { initRailGroups, openMoreSheet, syncRailGroups } from './shell-more.js';
import { articlePickerHtml, initArticlePicker, openPickerSheet } from '../lib/article-picker.js';
import { renderBookView } from './book-view.js';
import { hasSeenWelcome, startWelcomeTour } from './onboarding.js';
import { initLandingGuide } from './landing-guide.js';
import { openOwlGuide } from './site-intro.js';
import { renderLandingView } from './landing-view.js';
import { openDialog, openFeedback, openLegalPage } from './site-dialogs.js';
import { getTextPreview, highlightText, highlightHtml } from '../lib/article-preview.js';
import { sanitizeArticleHtml, markScrollableTables, articlePreviewHtml } from '../lib/article-html.js';
// Heavy, rarely used views load on demand so the library opens fast.
const loadPresentation = () => import('./law-presentation.js');
import { initReaderControls, readerControlsHtml } from './reader-controls.js';
import { mountReaderSource } from './reader-source-view.js';
import { renderAcervoView } from './acervo-view.js';
import { renderSearchResults } from './search-results-view.js';
import { renderFavoritesView } from './favorites-view.js';
import { renderHelpView } from './help-view.js';
import { collectionIcon } from '../lib/collection-icons.js';
import '../styles/law-reader.css';
import '../styles/reader-modal.css';
import '../styles/view-band.css';
import { ACERVO_GROUPS, getAcervoGroup } from '../lib/acervo-model.js';
import { isJudgment, instrumentTypeLabel, judgmentCase, fragmentNoun, countFragments, judgmentEffectsSections } from '../lib/judgment.js';
import { relatedDocumentLabel } from '../lib/related-document.js';
import { renderInstrumentTimeline } from './instrument-timeline-view.js';
import { isLoggedIn, getCurrentUser, onAuthChange, login, register, logout, resendConfirmation, dbGetFavorites, dbAddFavorite, dbRemoveFavorite, dbGetAllNotes, dbSaveNote, isAdmin, isSiteOwner, googleSignInAvailable, loginWithGoogle, takeReturnHash } from './auth.js';
import { skeleton } from '../lib/skeleton.js';
import { permitsRoute, permitsHash } from '../lib/cne-api.js';
import { comoFuncionaRoute } from '../lib/como-funciona-route.js';
import { polosRoute } from '../lib/polos.js';
import { calcRoute } from '../lib/calc/ruta.js';
import { decorateDefinitions } from '../lib/definitions.js';
import { tramitesForLaw } from '../data/tramites.js';
import { authError } from '../lib/auth-errors.js';
import { trackLaw, trackRead, trackSearch, trackSearchTerm } from '../lib/usage.js';
import { suggestDomain } from './password-recovery.js';
import { requireAccount, lockLabel } from '../lib/require-account.js';
import { emptyState, errorPage } from '../lib/empty-art.js';
import { lawPath, articlePath, shareUrl } from '../lib/seo-paths.js';
import { bookLink, bookRoute } from '../lib/book-share.js';
import { renderLawTree, splitHeading } from '../lib/law-tree.js';
import { wordDiff } from '../lib/word-diff.js';
import { separatorHtml } from '../lib/separator.js';
import { shortTitle } from '../lib/short-title.js';

// Coming back from an auth email: the address still carries its token, and it is the home address all the same.
const AUTH_RETURN = /access_token|error_description|(^|[#&])type=/;
const isBareAddress = () => !location.hash || AUTH_RETURN.test(location.hash);

export function initUI() {
    const searchInput = document.getElementById('search-input');
    const resultsContainer = document.getElementById('results-container');
    const lawDetailContainer = document.getElementById('law-detail-container');
    const statsMinimal = document.getElementById('stats-minimal');
    const heroSection = document.getElementById('hero-section');
    const mainContainer = document.getElementById('main-container');
    const quickFilters = document.getElementById('quick-filters');
    const globalSearchWrapper = document.getElementById('global-search-wrapper');
    const featuresSection = document.getElementById('features-section');
    const detailModal = document.getElementById('detail-modal');
    const modalPanel = document.getElementById('modal-panel');
    const modalContent = document.getElementById('modal-content');
    const modalTitle = document.getElementById('modal-title');
    const modalLey = document.getElementById('modal-ley');
    const closeModal = document.getElementById('close-modal');
    const copyBtn = document.getElementById('copy-btn');
    const loadingIndicator = document.getElementById('loading-indicator');
    const modalEditBtn = document.getElementById('modal-edit-btn');
    const readerControls = initReaderControls();
    const readerOriginal = document.getElementById('reader-original');
    const readerBody = document.getElementById('reader-body');
    document.getElementById('reader-settings-slot').innerHTML = readerControlsHtml();
    readerControls.sync();
    let readerSource = null;
    let readerMode = 'text';
    let readerOpenRequest = 0;
    let readerReturnFocus = null;
    const setReaderMode = mode => {
        readerMode = mode;
        readerBody.dataset.mode = mode;
        modalPanel.classList.toggle('reader-wide', mode === 'split');
        modalContent.classList.toggle('hidden', mode === 'original');
        readerOriginal.classList.toggle('hidden', mode === 'text');
        document.querySelectorAll('[data-reader-mode]').forEach(button => button.setAttribute('aria-pressed', String(button.dataset.readerMode === mode)));
        if (mode !== 'text') readerSource?.open();
    };
    document.querySelectorAll('[data-reader-mode]').forEach(button => button.addEventListener('click', () => setReaderMode(button.dataset.readerMode)));
    const readerMedia = window.matchMedia?.('(min-width: 1000px)');
    readerMedia?.addEventListener('change', e => { if (!e.matches && readerMode === 'split') setReaderMode('text'); });
    // While a long official PDF loads, the loader offers the text: side by side where it fits.
    readerOriginal.addEventListener('reader-source:show-text', () => setReaderMode(readerMedia?.matches ? 'split' : 'text'));
    const releaseReader = () => {
        readerOpenRequest++;
        readerSource?.destroy();
        readerSource = null;
        document.body.classList.remove('reader-modal-open');
    };

    // Nav elements
    const navInicio = document.getElementById('nav-inicio');
    const navLeyes = document.getElementById('nav-leyes');

    // Mobile Menu Elements
    const mobileMenuBtn = document.getElementById('mobile-menu-btn');
    const mobileMenuOverlay = document.getElementById('mobile-menu-overlay');
    const mobileMenuDrawer = document.getElementById('mobile-menu-drawer');
    const closeMobileMenu = document.getElementById('close-mobile-menu');
    const mobileNavInicio = document.getElementById('mobile-nav-inicio');
    const mobileNavLeyes = document.getElementById('mobile-nav-leyes');

    // ── Auth DB caches (null = not loaded / user not logged in) ───────────────
    let dbFavoritesSet = null; // Set<string> when loaded
    let dbNotesMap = null;     // Map<string,string> when loaded
    const HISTORY_KEY = 'busquedas-recientes';
    let searchHistory = (() => { try { const v = JSON.parse(localStorage.getItem(HISTORY_KEY) || '[]'); return Array.isArray(v) ? v.filter(q => typeof q === 'string').slice(0, 10) : []; } catch { return []; } })();
    let openAuthModal = () => {};
    // CNE section (permits, resolutions, map), Polos and the calculator: declared early so any section change can close them.
    let cneView = null;
    let polosView = null;
    let calculadoraView = null;
    let closeAuthModal = () => {};

    // ── Tema global ────────────────────────────────────────────────────────────
    // data-theme en <html> elige los tokens (light|dark|sepia|contraste); la clase
    // dark-mode se conserva para las reglas oscuras de cada hoja de estilo.
    const THEMES = ['light', 'dark', 'sepia', 'contraste'];
    const requested = new URLSearchParams(location.search).get('tema');
    const previewTheme = requested === 'claro' ? 'light' : requested === 'oscuro' ? 'dark' : null;
    const storedTheme = previewTheme || localStorage.getItem('app-theme');
    let isDark = THEMES.includes(storedTheme)
        ? storedTheme === 'dark'
        : localStorage.getItem('app-dark-mode') === 'true';

    function applyGlobalDark(dark, theme = dark ? 'dark' : 'light', persist = true) {
        isDark = dark;
        if (persist) {
            localStorage.setItem('app-dark-mode', dark);
            localStorage.setItem('app-theme', theme);
            if (previewTheme && new URLSearchParams(location.search).has('tema')) {
                const url = new URL(location.href);
                url.searchParams.delete('tema');
                history.replaceState(history.state, '', url);
            }
        }
        const night = dark;
        document.querySelectorAll('.plata-mode [data-mode]').forEach(button => {
            button.setAttribute('aria-pressed', String(button.dataset.mode === (night ? 'dark' : 'light')));
        });
        const expand = document.querySelector('.plata-expand');
        if (expand) expand.href = '/intro/plata/visor.html?tema=' + (night ? 'oscuro' : 'claro');
        document.documentElement.dataset.theme = theme;
        document.documentElement.classList.toggle('dark-mode', dark);

        // Update icons
        document.getElementById('darkmode-icon-moon')?.classList.toggle('hidden', dark);
        document.getElementById('darkmode-icon-sun')?.classList.toggle('hidden', !dark);
        document.querySelectorAll('[data-theme-choice]').forEach(option => {
            const checked = option.dataset.themeChoice === theme;
            option.setAttribute('aria-checked', String(checked));
            option.tabIndex = checked ? 0 : -1; // the group is one stop for Tab; the arrows move inside it
        });
    }

    // Mobile Menu Logic
    function toggleMobileMenu(show) {
        if (!mobileMenuDrawer || !mobileMenuOverlay) return;

        if (show) {
            mobileMenuOverlay.classList.remove('hidden');
            // Force reflow
            void mobileMenuOverlay.offsetWidth;
            mobileMenuOverlay.classList.remove('opacity-0');
            mobileMenuDrawer.classList.remove('translate-x-full');
            document.body.style.overflow = 'hidden'; // Prevent scrolling
        } else {
            mobileMenuOverlay.classList.add('opacity-0');
            mobileMenuDrawer.classList.add('translate-x-full');
            document.body.style.overflow = ''; // Restore scrolling
            setTimeout(() => {
                mobileMenuOverlay.classList.add('hidden');
            }, 300);
        }
    }

    if (mobileMenuBtn) mobileMenuBtn.addEventListener('click', () => toggleMobileMenu(true));
    if (closeMobileMenu) closeMobileMenu.addEventListener('click', () => toggleMobileMenu(false));
    if (mobileMenuOverlay) mobileMenuOverlay.addEventListener('click', () => toggleMobileMenu(false));

    // Mobile Nav Links
    if (mobileNavInicio) {
        mobileNavInicio.addEventListener('click', (e) => {
            e.preventDefault();
            resetToHero();
            toggleMobileMenu(false);
        });
    }

    if (mobileNavLeyes) {
        mobileNavLeyes.addEventListener('click', (e) => {
            e.preventDefault();
            showAcervo();
            toggleMobileMenu(false);
        });
    }



    // Initialize dark mode from saved preference
    applyGlobalDark(isDark, THEMES.includes(storedTheme) ? storedTheme : undefined, !previewTheme);
    document.querySelectorAll('.plata-mode [data-mode]').forEach(button => {
        button.addEventListener('click', () => applyGlobalDark(button.dataset.mode === 'dark'));
    });

    document.getElementById('darkmode-toggle')?.addEventListener('click', () => applyGlobalDark(!isDark));
    // Theme selectors (drawer and reading preferences): light, dark, sepia or high contrast.
    // Delegated, because the law reader renders its preferences after start-up.
    document.addEventListener('click', event => {
        const option = event.target.closest('[data-theme-choice]');
        if (!option) return;
        const theme = option.dataset.themeChoice;
        applyGlobalDark(theme === 'dark', theme);
    });
    document.addEventListener('keydown', event => {
        const option = event.target.closest?.('[data-theme-choice]');
        const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[event.key];
        if (!option || !step) return;
        event.preventDefault();
        const group = [...option.parentElement.querySelectorAll('[data-theme-choice]')];
        const next = group[(group.indexOf(option) + step + group.length) % group.length];
        next.click();
        next.focus();
    });
    // ── Fin Modo Oscuro ────────────────────────────────────────────────────────

    // Mobile Menu Logic
    function toggleMobileMenu(show) {
        if (!mobileMenuDrawer || !mobileMenuOverlay) return;

        if (show) {
            mobileMenuOverlay.classList.remove('hidden');
            // Force reflow
            void mobileMenuOverlay.offsetWidth;
            mobileMenuOverlay.classList.remove('opacity-0');
            mobileMenuDrawer.classList.remove('translate-x-full');
            document.body.style.overflow = 'hidden'; // Prevent scrolling
        } else {
            mobileMenuOverlay.classList.add('opacity-0');
            mobileMenuDrawer.classList.add('translate-x-full');
            document.body.style.overflow = ''; // Restore scrolling
            setTimeout(() => {
                mobileMenuOverlay.classList.add('hidden');
            }, 300);
        }
    }

    if (mobileMenuBtn) mobileMenuBtn.addEventListener('click', () => toggleMobileMenu(true));
    if (closeMobileMenu) closeMobileMenu.addEventListener('click', () => toggleMobileMenu(false));
    if (mobileMenuOverlay) mobileMenuOverlay.addEventListener('click', () => toggleMobileMenu(false));

    // Mobile Nav Links
    if (mobileNavInicio) {
        mobileNavInicio.addEventListener('click', (e) => {
            e.preventDefault();
            resetToHero();
            toggleMobileMenu(false);
        });
    }

    if (mobileNavLeyes) {
        mobileNavLeyes.addEventListener('click', (e) => {
            e.preventDefault();
            showAcervo();
            toggleMobileMenu(false);
        });
    }

    // Admin visibility logic
    const updateAdminVisibility = () => {
        const adminBtn = document.getElementById('nav-admin');
        const mobileAdminBtn = document.getElementById('mobile-nav-admin');
        const isUserAdmin = isAdmin();
        
        if (adminBtn) adminBtn.classList.toggle('hidden', !isUserAdmin);
        if (mobileAdminBtn) mobileAdminBtn.classList.toggle('hidden', !isUserAdmin);
    };

    onAuthChange(() => {
        updateAdminVisibility();
    });

    let cachedSummaries = [];
    // Shared links use the readable addresses (/ley/…), which search engines index too.
    const lawShareUrl = law => shareUrl(lawPath(law), `#ley-${encodeURIComponent(law.id)}`, location.origin);
    const articleShareUrl = item => shareUrl(
        articlePath(cachedSummaries.find(l => String(l.id) === String(item.ley_id)) || { siglas: item.siglas_ley }, { id: item.id, label: item.articulo_label }),
        `#art-${encodeURIComponent(item.id)}`, location.origin);
    let catalogLoaded = false;
    let activeNavId = 'nav-inicio';
    // Opens the article picker of the document on screen; null outside a document.
    let docPicker = null;
    let lawBookView = null;
    let acervoState = { query: '', group: 'all', issuer: 'all', sort: 'date-newest', rowScroll: {}, scrollY: 0 };
    let acervoView = null;
    let homeView = null;
    let landingView = null;
    const arrivedAtLanding = isBareAddress();
    // Typed, and then a link touched before the app started: the last thing touched wins.
    if (!arrivedAtLanding) delete window.__landingQuery;
    const endRouteWait = () => document.documentElement.classList.remove('route-wait');
    let sheetPushed = false;
    let catalogFailed = false;
    let statsView = null;
    let statsViewRequest = 0;
    let lawOutlineSync = null;
    let lawOutlineObserver = null;
    const formatLawDate = value => {
        if (!/^\d{4}-\d{2}-\d{2}/.test(String(value || ''))) return '';
        const date = new Date(`${String(value).slice(0, 10)}T00:00:00Z`);
        return Number.isNaN(date.getTime()) ? '' : new Intl.DateTimeFormat('es-MX', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }).format(date);
    };
    const safeHttpUrl = officialUrl;
    let acervoReturnFocusId = null;
    let lawOpenRequest = 0;
    let searchDebounceTimer = null;
    let searchRenderRequest = 0;
    let currentLawArticles = [];
    let currentLawNoun = fragmentNoun(null);
    // Collection and acronym of the open law: its article cards wear them like search results.
    let currentLawCard = { group: 'otros', sigla: '' };
    let cachedRelaciones = [];           // filas de ley_relaciones
    let relacionesPorAfectada = {};      // ley_id afectada -> [relaciones]

    const REL_TIPO_LABELS = {
        modifica: 'Modificado por',
        reforma: 'Reformado por',
        adiciona: 'Adicionado por',
        abroga: 'Abrogado por',
        sustituye: 'Sustituido por'
    };

    function indexRelaciones(relaciones) {
        cachedRelaciones = relaciones || [];
        relacionesPorAfectada = {};
        for (const rel of cachedRelaciones) {
            (relacionesPorAfectada[rel.ley_afectada_id] ||= []).push(rel);
        }
    }

    function summaryById(leyId) {
        return cachedSummaries.find(s => s.id === leyId) || null;
    }

    // Badge compacto para tarjetas de resultados: la ley de este artículo
    // tiene una modificación posterior cargada en el acervo.
    function buildRelacionBadge(leyId) {
        const rels = relacionesPorAfectada[leyId] || [];
        if (!rels.length) return '';
        const rel = rels[0];
        const nueva = summaryById(rel.ley_nueva_id);
        if (!nueva) return '';
        const label = REL_TIPO_LABELS[rel.tipo] || 'Modificado por';
        const fecha = rel.fecha || nueva.fecha_publicacion;
        const fechaTxt = fecha ? ` (${new Date(fecha).toLocaleDateString('es-MX', { year: 'numeric', month: 'short', timeZone: 'UTC' })})` : '';
        const ref = nueva.siglas || (nueva.titulo.length > 28 ? nueva.titulo.substring(0, 28) + '...' : nueva.titulo);
        return `
            <button class="rel-open-law inline-flex items-center gap-1 px-2 py-0.5 bg-amber-50 border border-amber-200 rounded text-[9px] font-bold text-amber-700 hover:bg-amber-100 transition-colors uppercase tracking-wide w-fit"
                data-ley-id="${nueva.id}" title="${label}: ${nueva.titulo.replace(/"/g, '&quot;')}">
                <svg class="w-2.5 h-2.5 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"/></svg>
                ${label}: ${ref}${fechaTxt}
            </button>`;
    }

    // Listener delegado para los badges de relaciones en resultados.
    document.addEventListener('click', (e) => {
        const btn = e.target.closest('.rel-open-law');
        if (!btn) return;
        e.stopPropagation();
        const summary = summaryById(btn.dataset.leyId);
        if (summary) openLawDetail(summary);
    });

    window.addEventListener('search-failed', () => {
        catalogFailed = true;
        endRouteWait();
        homeView?.setFailed();
        landingView?.setFailed();
    });

    // Stats Listener
    window.addEventListener('search-ready', (e) => {
        const { summaries, relaciones } = e.detail;
        cachedSummaries = summaries;
        catalogLoaded = true;
        // DotsLoader: the search says where it looks («Buscando en 5,778 artículos…»).
        const fragments = summaries.reduce((sum, law) => sum + (Number.isFinite(law.articulos) && law.articulos > 0 ? law.articulos : 0), 0);
        const loadingLabel = loadingIndicator?.querySelector('[data-loading-label]');
        if (loadingLabel && fragments) loadingLabel.textContent = `Buscando en ${fragments.toLocaleString('es-MX')} artículos…`;
        indexRelaciones(relaciones);

        // Si se abrió una vista durante la consulta, sustituir su indicador de carga.
        homeView?.setCatalog(summaries);
        landingView?.setCatalog(summaries);
        if (activeNavId === 'nav-leyes' && !location.hash && !homeView) showLawsView(acervoState, { updateHistory: false });
        if (activeNavId === 'nav-stats' && !location.hash) showStatsView();
        if (activeNavId === 'nav-inicio') renderLanding();
        // First visit: a short welcome tour once the page has settled. Never over the install screen
        // (/instalar): the tour would cover its button; it plays on the next visit instead.
        // Nor for whoever arrived at the landing: it is the welcome, and it offers the owl's guide.
        if (!arrivedAtLanding && !hasSeenWelcome() && !landingView && !location.hash.startsWith('#lectura-') && !location.hash.startsWith('#art-')) setTimeout(() => { if (!landingView && !hasSeenWelcome() && !document.getElementById('welcome-tour') && !document.body.classList.contains('ip-open')) startWelcomeTour(); }, 600); // the owl's own tour marks it seen

        // No longer auto-rendering on home, user wants it only in stats

        // Handle URL hash (deep link) once data is ready. A search made while the catalog was loading stays:
        // routing #buscar again would put the search page back over its results.
        setTimeout(async () => {
            if (location.hash === '#buscar' && searchInput.value.trim()) return;
            try { await handleInitialHash(); } finally { endRouteWait(); }
        }, 0);
    });

    // Favorites nav buttons
    const navFavBtn = document.getElementById('nav-favorites');
    const mobileFavBtn = document.getElementById('mobile-nav-favorites');
    if (navFavBtn) navFavBtn.addEventListener('click', () => showFavoritesView());
    if (mobileFavBtn) mobileFavBtn.addEventListener('click', () => { showFavoritesView(); toggleMobileMenu(false); });

    // Análisis nav buttons
    const navAnalisis = document.getElementById('nav-analisis');
    const mobileNavAnalisis = document.getElementById('mobile-nav-analisis');
    if (navAnalisis) navAnalisis.addEventListener('click', (e) => { e.preventDefault(); showAnalisisView(); });
    if (mobileNavAnalisis) mobileNavAnalisis.addEventListener('click', (e) => { e.preventDefault(); showAnalisisView(); toggleMobileMenu(false); });

    // Stats nav buttons
    const navStatsBtn = document.getElementById('nav-stats');
    const mobileNavStats = document.getElementById('mobile-nav-stats');
    if (navStatsBtn) navStatsBtn.addEventListener('click', (e) => { e.preventDefault(); showStatsView(); });
    if (mobileNavStats) mobileNavStats.addEventListener('click', (e) => { e.preventDefault(); showStatsView(); toggleMobileMenu(false); });

    // Ayuda nav buttons
    const navAyudaBtn = document.getElementById('nav-ayuda');
    const mobileNavAyuda = document.getElementById('mobile-nav-ayuda');
    if (navAyudaBtn) navAyudaBtn.addEventListener('click', (e) => { e.preventDefault(); showAyudaView(); });
    if (mobileNavAyuda) mobileNavAyuda.addEventListener('click', (e) => { e.preventDefault(); showAyudaView(); toggleMobileMenu(false); });

    // Custom events from análisis module
    document.addEventListener('analisis:openArticle', async (e) => {
        const { id, list } = e.detail;
        const request = ++readerOpenRequest;
        const originHash = location.hash;
        if (location.hash.startsWith('#explorar')) {
            explorerModalReturn = explorerReturnContext(location.hash);
        } else if (permitsRoute(location.hash) || location.hash === '#reto' || location.hash.startsWith('#reto-ley=')) {
            // Articles opened from a CNE resolution or the reto: closing the reader goes back to it.
            explorerModalReturn = { hash: location.hash };
        }
        if (list && list.length) {
            const promises = list.map(lid => getArticleById(lid));
            const items = (await Promise.all(promises)).filter(Boolean);
            if (request !== readerOpenRequest || location.hash !== originHash) return;
            currentModalList = items;
        }
        openDetail(id);
    });
    document.addEventListener('analisis:stateChange', (e) => {
        explorerViewHash = explorerHash(e.detail);
        setHash(explorerViewHash);
    });
    document.addEventListener('analisis:goHome', () => showAcervo());
    document.addEventListener('analisis:search', (e) => {
        const query = String(e.detail?.query || '').trim();
        if (!query) return;
        resetToHero();
        searchInput.value = query;
        searchInput.dispatchEvent(new Event('input'));
    });
    document.addEventListener('analisis:openLaw', (e) => {
        const summary = summaryById(e.detail?.id);
        if (summary) openLawDetail(summary);
    });

    // Compare modal close
    document.getElementById('close-compare-modal')?.addEventListener('click', closeCompareModal);
    document.getElementById('compare-modal')?.addEventListener('click', (e) => {
        if (e.target === document.getElementById('compare-modal')) closeCompareModal();
    });

    // ── Deep Linking, Toast & Skeleton Loaders ────────────────────────────────
    // The view behind the reader, so closing an article returns the address to it.
    let viewBehindReader = '';
    const noteViewBehindReader = () => { if (!location.hash.startsWith('#art-')) viewBehindReader = location.hash; };

    function setHash(hash, state = null) {
        // pushState en lugar de replaceState para que el botón Atrás del navegador
        // pueda retroceder entre artículos, leyes y la vista de inicio.
        if (location.hash === (hash || '')) return;
        const theme = new URLSearchParams(location.search).get('tema');
        const query = theme === 'oscuro' || theme === 'claro' ? '?tema=' + theme : '';
        history.pushState(state, '', location.pathname + query + (hash || ''));
    }

    function explorerHash({ topicId, entityId } = {}) {
        const params = new URLSearchParams();
        if (topicId) params.set('tema', topicId);
        if (entityId) params.set('entidad', entityId);
        return `#explorar${params.size ? `?${params}` : ''}`;
    }

    function explorerRoute(hash) {
        if (hash !== '#explorar' && !hash.startsWith('#explorar?')) return null;
        const params = new URLSearchParams(hash.split('?')[1] || '');
        return { topicId: params.get('tema') || undefined, entityId: params.get('entidad') || undefined };
    }

    function acervoHash(state) {
        const params = new URLSearchParams();
        if (state.query) params.set('q', state.query);
        if (state.group !== 'all') params.set('grupo', state.group);
        if (state.issuer && state.issuer !== 'all') params.set('dep', state.issuer);
        if (state.sort !== 'date-newest') params.set('orden', state.sort);
        const query = params.toString();
        return query ? `#acervo?${query}` : '#acervo';
    }

    function acervoRoute(hash) {
        if (hash !== '#acervo' && !hash.startsWith('#acervo?')) return null;
        const params = new URLSearchParams(hash.split('?')[1] || '');
        return {
            ...acervoState,
            query: (params.get('q') || '').slice(0, 500),
            group: params.get('grupo') === 'planeacion' || ACERVO_GROUPS.some(group => group.id === params.get('grupo')) ? params.get('grupo') : 'all',
            issuer: params.get('dep') || 'all',
            sort: ['title', 'date-oldest'].includes(params.get('orden')) ? params.get('orden') : 'date-newest',
        };
    }

    function explorerReturnContext(hash) {
        const focus = document.activeElement;
        return {
            hash, focus, scrollY: window.scrollY,
            articleId: focus?.closest('[data-open-article]')?.dataset.openArticle,
            entityId: focus?.closest('[data-select-entity]')?.dataset.selectEntity,
        };
    }

    function restoreExplorerPosition(context) {
        if (!context) return;
        const container = document.getElementById('analisis-container');
        const restoredArticle = context.articleId && [...(container?.querySelectorAll('[data-open-article]') || [])]
            .find(button => button.dataset.openArticle === context.articleId);
        const restoredEntity = context.entityId && [...(container?.querySelectorAll('[data-select-entity]') || [])]
            .find(button => button.dataset.selectEntity === context.entityId);
        const focus = context.focus?.isConnected ? context.focus : restoredArticle || restoredEntity || container?.querySelector('#explorer-entity-title');
        focus?.focus({ preventScroll: true });
        window.scrollTo({ top: context.scrollY, behavior: 'instant' });
    }

    function decodeHashId(value) {
        try { return decodeURIComponent(value); } catch { return ''; }
    }

    async function handleInitialHash() {
        const hash = location.hash;
        noteViewBehindReader();
        if (!hash) return;
        if (hash === '#estante') {
            clearTimeout(closeModalTimer);
            detailModal.classList.add('hidden');
            detailModal.classList.remove('flex');
            releaseReader();
            explorerModalReturn = null;
            if (homeView) homeView.closeSheet({ silent: true });
            else showHomeView({ updateHistory: false });
            return;
        }
        if (hash.startsWith('#ficha-')) {
            clearTimeout(closeModalTimer);
            detailModal.classList.add('hidden');
            detailModal.classList.remove('flex');
            releaseReader();
            explorerModalReturn = null;
            showHomeView({ updateHistory: false });
            if (catalogLoaded && !homeView.openSheet(decodeHashId(hash.slice(7)), { silent: true })) {
                homeView.closeSheet({ silent: true });
                history.replaceState(null, '', `${location.pathname}#estante`);
            }
            return;
        }
        const pageId = parseArticlePageHash(hash);
        if (pageId) {
            clearTimeout(closeModalTimer);
            detailModal.classList.add('hidden');
            detailModal.classList.remove('flex');
            releaseReader();
            destroyTOC();
            hideAllViews();
            setActiveNav(null);
            mainContainer.classList.remove('justify-center', 'pt-24');
            mainContainer.classList.add('pt-8');
            resultsContainer.classList.remove('hidden', 'opacity-0');
            resultsContainer.innerHTML = skeleton('article', 'Cargando artículo');
            const item = await withProgress(getArticleById(pageId));
            if (parseArticlePageHash(location.hash) !== pageId) return;
            if (!item) { showErrorView({ title: 'No encontramos este artículo', body: 'Quizá cambió de identificador o se retiró del acervo. Búscalo por su nombre o explora el acervo.', actions: [['Ir al acervo', '#acervo'], ['Buscar', '#buscar']] }); return; }
            const law = cachedSummaries.find(l => String(l.id) === String(item.ley_id)) || null;
            renderArticlePage(resultsContainer, {
                item, law, sourceUrl: safeHttpUrl(item.url_original || law?.url_original),
                onOpenLaw: target => openLawDetail(target),
                onOpenInApp: id => { history.pushState(null, '', `${location.pathname}#art-${encodeURIComponent(id)}`); handleInitialHash(); },
            });
            window.scrollTo({ top: 0, behavior: 'instant' });
            return;
        }
        const sharedDesk = parseDeskHash(hash);
        if (sharedDesk) {
            history.replaceState(null, '', location.pathname + location.search);
            landIfBare();
            const same = getDesks().find(d => d.ids.join('|') === sharedDesk.ids.join('|'));
            const [onlyDesk, ...rest] = getDesks();
            const untouched = !rest.length && !onlyDesk.ids.length ? onlyDesk.id : null;
            if (same) setActiveDesk(same.id);
            else if (!createDesk(sharedDesk.name || 'Mesa compartida', sharedDesk.ids).ok) {
                showToast('Ya tienes 20 mesas; borra una para abrir la mesa compartida.', '!');
                return;
            }
            // Someone opening a shared link with no desks of their own gets just that desk.
            if (untouched && !same) deleteDesk(untouched);
            desk.open();
            return;
        }
        const explorer = explorerRoute(hash);
        const acervo = acervoRoute(hash);
        const permits = permitsRoute(hash);
        if (permits) {
            clearTimeout(closeModalTimer);
            detailModal.classList.add('hidden');
            detailModal.classList.remove('flex');
            releaseReader();
            showPermitsView({ ...permits, updateHistory: false });
        } else if (hash === '#reto' || hash.startsWith('#reto-ley=')) {
            clearTimeout(closeModalTimer);
            detailModal.classList.add('hidden');
            detailModal.classList.remove('flex');
            releaseReader();
            showRetoView({ updateHistory: false, lawId: hash.startsWith('#reto-ley=') ? decodeURIComponent(hash.slice('#reto-ley='.length)) : null });
        } else if (polosRoute(hash)) {
            clearTimeout(closeModalTimer);
            detailModal.classList.add('hidden');
            detailModal.classList.remove('flex');
            releaseReader();
            showPolosView({ ...polosRoute(hash), updateHistory: false });
        } else if (calcRoute(hash)) {
            clearTimeout(closeModalTimer);
            detailModal.classList.add('hidden');
            detailModal.classList.remove('flex');
            releaseReader();
            showCalculadoraView(calcRoute(hash));
        } else if (comoFuncionaRoute(hash)) {
            clearTimeout(closeModalTimer);
            detailModal.classList.add('hidden');
            detailModal.classList.remove('flex');
            releaseReader();
            showComoFuncionaView({ ...comoFuncionaRoute(hash), updateHistory: false });
        } else if (hash === '#usuarios') {
            clearTimeout(closeModalTimer);
            detailModal.classList.add('hidden');
            detailModal.classList.remove('flex');
            releaseReader();
            showUsersView({ updateHistory: false });
        } else if (hash === '#cronologia') {
            clearTimeout(closeModalTimer);
            detailModal.classList.add('hidden');
            detailModal.classList.remove('flex');
            releaseReader();
            showTimelineView({ updateHistory: false });
        } else if (hash === '#buscar') {
            clearTimeout(closeModalTimer);
            detailModal.classList.add('hidden');
            detailModal.classList.remove('flex');
            releaseReader();
            explorerModalReturn = null;
            if (history.state?.searchResults) await restoreResults(history.state.searchResults);
            else resetToHero({ updateHistory: false });
        } else if (acervo) {
            clearTimeout(closeModalTimer);
            detailModal.classList.add('hidden');
            detailModal.classList.remove('flex');
            releaseReader();
            explorerModalReturn = null;
            showLawsView(acervo, { updateHistory: false });
        } else if (explorer) {
            const returnContext = explorerModalReturn?.hash === hash ? explorerModalReturn : null;
            clearTimeout(closeModalTimer);
            detailModal.classList.add('hidden');
            detailModal.classList.remove('flex');
            releaseReader();
            await showAnalisisView(explorer, { updateHistory: false });
            restoreExplorerPosition(returnContext);
            explorerModalReturn = null;
        } else if (hash.startsWith('#art-')) {
            const request = ++readerOpenRequest;
            const id = decodeURIComponent(hash.slice(5));
            const item = await getArticleById(id);
            if (request !== readerOpenRequest || location.hash !== hash) return;
            if (!item) { showToast('No se encontró este artículo en el acervo.', '!'); return; }
            const instrumentArticles = await getArticlesByLaw(item.ley_origen);
            if (request !== readerOpenRequest || location.hash !== hash) return;
            currentModalList = instrumentArticles.some(article => article.id === id)
                ? [...instrumentArticles.filter(article => !relatedDocumentLabel(article)), ...instrumentArticles.filter(article => relatedDocumentLabel(article))]
                : [item];
            await openDetail(id, { updateHistory: false });
        } else if (hash.startsWith('#ley-')) {
            clearTimeout(closeModalTimer);
            detailModal.classList.add('hidden');
            detailModal.classList.remove('flex');
            releaseReader();
            explorerModalReturn = null;
            const { lawId: leyId, book } = bookRoute(hash);
            const law = cachedSummaries.find(l => l.id === leyId);
            if (law) await openLawDetail(law, { updateHistory: false, book, fromSearch: history.state?.searchOrigin });
            else showErrorView({ title: 'No encontramos este instrumento', body: 'El enlace puede ser antiguo o el instrumento ya no forma parte del acervo. Búscalo por su nombre o revisa la lista completa.', actions: [['Ir al acervo', '#acervo'], ['Buscar', '#buscar']] });
        } else if (hash === '#no-encontrado') {
            clearTimeout(closeModalTimer);
            detailModal.classList.add('hidden');
            detailModal.classList.remove('flex');
            releaseReader();
            showErrorView({
                title: 'Esta página no existe',
                body: 'La dirección puede tener un error de escritura o venir de un enlace antiguo. Desde aquí puedes volver a buscar o revisar el acervo.',
                detail: window.__notFoundPath || '',
                actions: [['Ir al inicio', '/'], ['Ver el acervo', '#acervo']],
            });
        }
    }

    /** ErrorPage in the results area: the address leads nowhere. */
    function showErrorView(options) {
        destroyTOC();
        hideAllViews();
        setActiveNav(null);
        mainContainer.classList.remove('justify-center', 'pt-24');
        mainContainer.classList.add('pt-8');
        resultsContainer.classList.remove('hidden', 'opacity-0');
        resultsContainer.innerHTML = errorPage(options);
        window.scrollTo({ top: 0, behavior: 'instant' });
        resultsContainer.querySelector('#bux-error-title')?.focus({ preventScroll: true });
    }

    document.getElementById('institutional-footer')?.addEventListener('click', event => {
        const legal = event.target.closest('[data-legal]');
        if (legal) { event.preventDefault(); openLegalPage(legal.dataset.legal); return; }
        if (event.target.closest('[data-feedback]')) openFeedback({ context: activeNavId || '' });
    });

    // Mesa de consulta: several articles kept open while navigating.
    const desk = initDesk({
        loadArticles: ids => getArticlesByIds(ids),
        onOpenArticle: (id, items) => { if (items.length) currentModalList = items; desk.close(); openDetail(id); },
        lawFor: item => cachedSummaries.find(law => String(law.id) === String(item.ley_id)) || null,
        notify: (message, icon) => showToast(message, icon),
    });
    initDeskSync({ onStatus: status => desk.setStatus(status) });

    // Maneja el botón Atrás / Adelante del navegador.
    // Restaura la vista correcta según el hash de la URL.
    window.addEventListener('popstate', async () => {
        noteViewBehindReader();
        if (!location.hash) {
            // Sin hash → regresar a la pantalla de inicio
            clearTimeout(closeModalTimer);
            detailModal.classList.add('hidden');
            detailModal.classList.remove('flex');
            releaseReader();
            explorerModalReturn = null;
            showLandingView({ updateHistory: false });
        } else {
            await handleInitialHash();
        }
    });
    // El explorador local, Polos y la calculadora no necesitan esperar a que termine la consulta del acervo.
    if (location.hash === '#estante' || location.hash.startsWith('#ficha-') || explorerRoute(location.hash) || acervoRoute(location.hash) || polosRoute(location.hash) || calcRoute(location.hash)) setTimeout(handleInitialHash, 0);

    // Toast del sistema: sin emoji, un ícono de trazo según el tono ('!' avisa, lo demás confirma).
    const TOAST_ICONS = {
        alert: '<circle cx="12" cy="12" r="9"/><path d="M12 7.5v5.5M12 16.5h.01"/>',
        done: '<circle cx="12" cy="12" r="9"/><path d="m8 12.5 2.8 2.8L16.5 9.5"/>',
    };
    function showToast(message, icon = '✓') {
        const existing = document.getElementById('app-toast');
        if (existing) existing.remove();
        const toast = document.createElement('div');
        toast.id = 'app-toast';
        toast.setAttribute('role', 'status');
        toast.className = 'fixed bottom-12 md:bottom-24 left-1/2 z-[10000] flex items-center gap-3 px-5 py-3 transition-all duration-500 opacity-0 pointer-events-none whitespace-nowrap';
        toast.style.transform = 'translateX(-50%) scale(0.95)';
        toast.style.left = '50%';

        const tone = icon === '!' || icon === '🔐' ? 'alert' : 'done';
        toast.innerHTML = `<svg class="bux-icon" width="20" height="20" viewBox="0 0 24 24" aria-hidden="true">${TOAST_ICONS[tone]}</svg><span>${message}</span>`;
        document.body.appendChild(toast);
        
        // Use timeout to ensure DOM insertion before animation
        setTimeout(() => {
            toast.style.transform = 'translateX(-50%) scale(1)';
            toast.classList.remove('opacity-0');
            toast.classList.add('opacity-100');
        }, 10);

        setTimeout(() => {
            toast.style.transform = 'translateX(-50%) scale(0.95)';
            toast.classList.remove('opacity-100');
            toast.classList.add('opacity-0');
            setTimeout(() => toast.remove(), 500);
        }, 3000);
    }

    function showSkeletons(count = 5) {
        // While the search box lives inside the results header, replacing the results would
        // remove the box being typed in (it loses focus after one letter). Dim them instead.
        const view = resultsContainer.querySelector('.sr-view');
        const box = document.getElementById('global-search-wrapper');
        if (view && box && view.contains(box)) {
            view.classList.add('is-refreshing');
            return;
        }
        resultsContainer.innerHTML = Array(count).fill('').map(() => `
            <div class="animate-pulse rounded-xl p-5 border border-gray-50 bg-white">
                <div class="flex gap-2 mb-3">
                    <div class="h-4 bg-gray-100 rounded-full w-24"></div>
                    <div class="h-4 bg-gray-100 rounded-full w-36"></div>
                    <div class="h-4 bg-gray-100 rounded-full w-10 ml-auto"></div>
                </div>
                <div class="h-6 bg-gray-100 rounded-lg w-48 mb-3"></div>
                <div class="space-y-2">
                    <div class="h-3 bg-gray-100 rounded w-full"></div>
                    <div class="h-3 bg-gray-100 rounded w-5/6"></div>
                    <div class="h-3 bg-gray-100 rounded w-4/6"></div>
                </div>
            </div>
        `).join('');
    }
    // ── End Utilities ──────────────────────────────────────────────────────────

    let currentSearchQuery = '';
    let currentSearchResults = [];
    let currentPage = 1;
    let currentFilters = { type: 'all', law: 'all', artNum: '' };
    let currentModalList = [];
    let explorerModalReturn = null;
    let explorerViewHash = '#explorar';
    let closeModalTimer;
    let compareSelection = [];
    const itemsPerPage = 10;

    function renderPaginationControls(totalItems, containerId, renderFunction) {
        const container = document.getElementById(containerId);
        if (!container) return;

        // Remove existing pagination if any
        const existingNav = container.nextElementSibling;
        if (existingNav && existingNav.classList.contains('pagination-nav')) {
            existingNav.remove();
        }

        if (totalItems <= itemsPerPage) return;

        const totalPages = Math.ceil(totalItems / itemsPerPage);

        const nav = document.createElement('nav');
        nav.className = 'pagination-nav flex justify-center items-center gap-2 mt-8 mb-4';

        // Prev Button
        const prevBtn = document.createElement('button');
        prevBtn.innerHTML = `<svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 19l-7-7 7-7"></path></svg>`;
        prevBtn.className = `p-2 rounded-full border border-gray-200 text-gray-500 hover:bg-guinda hover:text-white hover:border-guinda transition-all ${currentPage === 1 ? 'opacity-50 cursor-not-allowed' : ''}`;
        prevBtn.disabled = currentPage === 1;
        prevBtn.onclick = () => {
            if (currentPage > 1) {
                currentPage--;
                renderFunction();
                window.scrollTo({ top: container.offsetTop - 100, behavior: 'smooth' });
            }
        };

        // Page Info
        const pageInfo = document.createElement('span');
        pageInfo.className = 'text-xs text-gray-500 font-medium';
        pageInfo.innerText = `Página ${currentPage} de ${totalPages}`;

        // Next Button
        const nextBtn = document.createElement('button');
        nextBtn.innerHTML = `<svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 5l7 7-7 7"></path></svg>`;
        nextBtn.className = `p-2 rounded-full border border-gray-200 text-gray-500 hover:bg-guinda hover:text-white hover:border-guinda transition-all ${currentPage === totalPages ? 'opacity-50 cursor-not-allowed' : ''}`;
        nextBtn.disabled = currentPage === totalPages;
        nextBtn.onclick = () => {
            if (currentPage < totalPages) {
                currentPage++;
                renderFunction();
                window.scrollTo({ top: container.offsetTop - 100, behavior: 'smooth' });
            }
        };

        nav.appendChild(prevBtn);
        nav.appendChild(pageInfo);
        nav.appendChild(nextBtn);

        container.parentNode.insertBefore(nav, container.nextSibling);
    }

    // Navigation Logic
    if (navInicio) {
        navInicio.addEventListener('click', (e) => {
            e.preventDefault();
            resetToHero();
        });
    }

    if (navLeyes) {
        navLeyes.addEventListener('click', (e) => {
            e.preventDefault();
            showAcervo();
        });
    }
    // The content manager (main.js) lives inside #main-container, which the landing and the shelf hide.
    ['nav-admin', 'mobile-nav-admin'].forEach(id => document.getElementById(id)?.addEventListener('click', event => {
        event.preventDefault();
        if (isAdmin()) releaseHome();
    }));
    // The brand in the header goes home: the landing.
    document.querySelectorAll('#brand-home, [data-brand-home]').forEach(link => link.addEventListener('click', (e) => {
        if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
        e.preventDefault();
        showLandingView();
        resetGuide?.();
        window.scrollTo({ top: 0, behavior: 'instant' });
    }));
    initRailGroups();
    const resetGuide = initLandingGuide(showLandingView);

    // ── Limpieza global del TOC ────────────────────────────────────────────────
    function destroyTOC() {
        lawOutlineObserver?.disconnect();
        lawOutlineSync = null;
        document.body.classList.remove('law-reading');
        document.getElementById('toc-toggle-btn')?.remove();
        const panel = document.getElementById('toc-panel');
        if (panel) {
            panel.classList.add('translate-y-full');
            setTimeout(() => panel.remove(), 310);
        }
        document.body.style.overflow = '';
    }
    // ── Fin limpieza TOC ───────────────────────────────────────────────────────

    // ── Nav activo ─────────────────────────────────────────────────────────────
    // ── Nav activo ──
    const NAV_IDS = ['nav-inicio', 'nav-leyes', 'nav-usuarios', 'mobile-nav-usuarios', 'nav-como-funciona', 'mobile-nav-como-funciona', 'nav-cronologia', 'mobile-nav-cronologia', 'nav-permisos', 'mobile-nav-permisos', 'nav-reto', 'mobile-nav-reto', 'nav-polos', 'mobile-nav-polos', 'nav-calculadora', 'mobile-nav-calculadora', 'nav-analisis', 'nav-favorites', 'nav-stats', 'nav-ayuda',
                     'mobile-nav-inicio', 'mobile-nav-leyes', 'mobile-nav-analisis', 'mobile-nav-stats', 'mobile-nav-ayuda'];
    function setActiveNav(activeId) {
        endRouteWait();
        undockSearch();
        cancelPendingSearch();
        // A law keeps the shelf on screen until its articles arrive, like the library does.
        if (activeId && activeId !== 'nav-leyes') releaseHome();
        if (activeId !== 'nav-leyes') releaseAcervo();
        // Leaving the CNE section closes it (the map's timers, its full-screen state on phones).
        if (activeId !== 'nav-permisos' && cneView) { cneView.destroy(); cneView = null; }
        if (activeId !== 'nav-polos' && polosView) { polosView.destroy(); polosView = null; }
        if (activeId !== 'nav-calculadora' && calculadoraView) { calculadoraView.destroy(); calculadoraView = null; }
        // Moving to another section fades the page in instead of swapping it at once.
        if (activeNavId && activeId !== activeNavId && mainContainer) {
            mainContainer.classList.remove('view-fade');
            void mainContainer.offsetWidth;
            mainContainer.classList.add('view-fade');
        }
        activeNavId = activeId;
        if (activeId !== 'nav-permisos') ['nav-permisos-sener', 'mobile-nav-permisos-sener'].forEach(id => document.getElementById(id)?.removeAttribute('aria-current'));
        NAV_IDS.forEach(id => {
            const el = document.getElementById(id);
            if (!el) return;
            // The look of the current section comes from aria-current (shell.css).
            if (id === activeId || id === 'mobile-' + activeId) el.setAttribute('aria-current', 'page');
            else el.removeAttribute('aria-current');
        });
        document.querySelectorAll('#bottom-nav [data-nav]').forEach(button => {
            if (button.dataset.nav === activeId) button.setAttribute('aria-current', 'page'); else button.removeAttribute('aria-current');
        });
        syncRailGroups();
    }

    // The rail's settings menu: theme and shortcuts.
    document.addEventListener('click', event => { if (event.target.closest('[data-doc-picker]')) docPicker?.(); });
    (() => {
        const button = document.getElementById('nav-more-btn');
        const menu = document.getElementById('nav-more-menu');
        if (!button || !menu) return;
        const setOpen = open => {
            menu.classList.toggle('hidden', !open);
            button.setAttribute('aria-expanded', String(open));
        };
        button.addEventListener('click', event => { event.stopPropagation(); setOpen(menu.classList.contains('hidden')); });
        menu.addEventListener('click', event => { if (event.target.closest('a, button')) setOpen(false); });
        document.addEventListener('click', event => { if (!event.target.closest('#nav-more')) setOpen(false); });
        document.addEventListener('keydown', event => {
            if (event.key !== 'Escape' || menu.classList.contains('hidden')) return;
            setOpen(false);
            button.focus();
        });
    })();

    // Phones: a fixed bar with the main destinations; "Más" opens the sheet with the rest.
    (() => {
        const items = [
            ['nav-inicio', 'Buscar', '<circle cx="10.6" cy="10.6" r="7.2"/><path d="m16 16 5 5"/>'],
            ['nav-leyes', 'Acervo', '<rect x="3" y="4" width="4" height="16" rx="1"/><rect x="7" y="4" width="4" height="16" rx="1"/><path d="M3 16h8m3-11 3.8-1 3.5 15-3.9 1z"/>'],
            ['nav-cronologia', 'Cronología', '<path d="M3.3 10A9 9 0 1 1 4.1 16M3 5v5h5m4-3v5l3.5 2"/>'],
            ['nav-permisos', 'Permisos', '<path d="M13 21H6a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h8l5 5v3m-6-8v6h6M8 9h2m-2 4h3m-3 4h2"/><circle cx="17.5" cy="16.5" r="4.6"/><path d="m15.6 16.5 1.3 1.3 2.4-2.6"/>'],
            ['more', 'Más', '<circle cx="5" cy="12" r="1.3"/><circle cx="12" cy="12" r="1.3"/><circle cx="19" cy="12" r="1.3"/>'],
        ];
        const bar = document.createElement('nav');
        bar.id = 'bottom-nav';
        bar.className = 'bu-minf bu-cristal-fuerte';
        bar.setAttribute('aria-label', 'Navegación principal');
        bar.innerHTML = items.map(([id, label, path]) => `<button type="button" class="bu-minf__it" ${id === 'more' ? 'data-more' : `data-nav="${id}"`}><svg class="bux-icon" aria-hidden="true" width="22" height="22" viewBox="0 0 24 24">${path}</svg><span>${label}</span></button>`).join('');
        document.body.append(bar);
        document.body.classList.add('has-bottom-nav');
        bar.addEventListener('click', event => {
            const button = event.target.closest('button');
            if (!button) return;
            if (button.hasAttribute('data-more')) openMoreSheet();
            else document.getElementById(button.dataset.nav)?.click();
        });
    })();

    // Phones hide the floating «Mi mesa» button while the desk is empty; the menu always reaches it.
    document.getElementById('mobile-nav-desk')?.addEventListener('click', () => {
        document.getElementById('close-mobile-menu')?.click();
        document.getElementById('desk-toggle')?.click();
    });

    // On results the search box moves into the results band; everywhere else it sits on the page.
    const searchWrapper = document.getElementById('global-search-wrapper');
    const searchHome = searchWrapper ? document.createComment('global-search-home') : null;
    if (searchWrapper) searchWrapper.before(searchHome);
    // The box travels from the centre to the top: measured before and after, animated only with transform.
    function travelSearchBox(change) {
        const before = searchWrapper?.getBoundingClientRect();
        change();
        const after = searchWrapper?.getBoundingClientRect();
        if (!before?.width || !after?.width || window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
        const dx = before.left - after.left;
        const dy = before.top - after.top;
        if (dx || dy) searchWrapper.animate?.([{ transform: `translate(${dx}px, ${dy}px)` }, { transform: 'none' }], { duration: 620, easing: 'cubic-bezier(.32,.72,0,1)' });
    }
    document.getElementById('search-go')?.addEventListener('click', () => {
        searchInput.focus();
        if (searchInput.value.trim()) searchInput.dispatchEvent(new Event('input'));
    });
    function undockSearch() {
        if (!searchWrapper || !searchHome?.isConnected || searchWrapper.previousSibling === searchHome) return;
        const focused = [searchInput, searchWrapper].find(element => element === document.activeElement); // moving it drops the focus
        searchHome.after(searchWrapper);
        searchWrapper.classList.remove('is-docked');
        focused?.focus({ preventScroll: true });
    }
    function dockSearch() {
        const slot = resultsContainer?.querySelector('.sr-head');
        if (!searchWrapper || !slot) return;
        const focused = [searchInput, searchWrapper].find(element => element === document.activeElement); // moving it drops the focus
        slot.prepend(searchWrapper);
        searchWrapper.classList.add('is-docked');
        searchWrapper.classList.remove('hidden', 'opacity-0');
        focused?.focus({ preventScroll: true });
    }

    function showGlobalSearch() {
        undockSearch();
        document.getElementById('global-search-wrapper')?.classList.remove('hidden', 'opacity-0');
    }
    function hideGlobalSearch() {
        undockSearch();
        document.getElementById('global-search-wrapper')?.classList.add('hidden');
        // Clear value so no stale query lingers
        if (searchInput) searchInput.value = '';
    }

    function cancelPendingSearch() {
        clearTimeout(searchDebounceTimer);
        searchRenderRequest++;
        loadingIndicator?.classList.add('hidden');
    }

    function releaseAcervo() {
        if (!acervoView) return;
        acervoState = acervoView.captureState();
        acervoView.destroy();
        acervoView = null;
    }

    // The picker and the book belong to the document on screen.
    function releaseDocumentTools() {
        docPicker = null;
        document.body.classList.remove('has-doc-picker');
        lawBookView?.destroy();
        lawBookView = null;
    }

    function hideAllViews() {
        releaseDocumentTools();
        releaseHome();
        undockSearch();
        cancelPendingSearch();
        releaseAcervo();
        const containers = [
            'hero-section',
            'global-search-wrapper',
            'quick-filters',
            'results-container',
            'law-detail-container',
            'analisis-container',
            'admin-ingest-container',
            'stats-minimal',
            'help-view-container',
            'features-section'
        ];
        containers.forEach(id => {
            const el = document.getElementById(id);
            if (el) {
                el.classList.add('hidden');
                el.classList.add('opacity-0');
            }
        });
    }

    function showSearchResultsView() {
        destroyTOC();
        if (lawDetailContainer) lawDetailContainer.classList.add('hidden', 'opacity-0');
        travelSearchBox(() => {
            heroSection.classList.add('hidden');
            heroSection.classList.remove('block');
            quickFilters.classList.add('hidden');
            statsMinimal.classList.add('hidden');
        });

        mainContainer.classList.remove('justify-center', 'pt-24');
        mainContainer.classList.add('pt-8');

        resultsContainer.classList.remove('hidden');
        setTimeout(() => resultsContainer.classList.remove('opacity-0'), 50);

        if (loadingIndicator) loadingIndicator.classList.remove('hidden');
        showSkeletons();
    }

    // Keep this visit's filters out of shared links. Back restores the page and its scroll position.
    function rememberResults() {
        if (!currentSearchQuery || (location.hash && location.hash !== '#buscar') ||
            resultsContainer.classList.contains('hidden') || !resultsContainer.querySelector('.sr-view')) return null;
        const viewMode = resultsContainer.querySelector('[data-view-mode][aria-pressed="true"]')?.dataset.viewMode;
        const searchResults = { query: currentSearchQuery, page: currentPage, filters: { ...currentFilters }, viewMode, scrollY: window.scrollY };
        history.replaceState({ ...history.state, searchResults }, '', location.pathname + location.search + '#buscar');
        return searchResults;
    }

    async function restoreResults(snapshot) {
        resetToHero({ updateHistory: false });
        searchInput.value = currentSearchQuery = snapshot.query;
        currentPage = snapshot.page;
        currentFilters = { ...snapshot.filters };
        showSearchResultsView();
        await renderResults({ restoring: true, viewMode: snapshot.viewMode });
        if (location.hash === '#buscar' && currentSearchQuery === snapshot.query) {
            window.scrollTo({ top: snapshot.scrollY, behavior: 'instant' });
        }
    }

    function resetToHero({ updateHistory = true } = {}) {
        if (updateHistory) setHash('#buscar');
        destroyTOC();
        hideAllViews();
        
        if (heroSection) heroSection.classList.remove('hidden');
        if (globalSearchWrapper) globalSearchWrapper.classList.remove('hidden');
        if (quickFilters) quickFilters.classList.remove('hidden');
        if (statsMinimal) statsMinimal.classList.remove('hidden');
        if (featuresSection) featuresSection.classList.remove('hidden');
        
        setTimeout(() => {
            if (heroSection) heroSection.classList.remove('opacity-0');
            if (globalSearchWrapper) globalSearchWrapper.classList.remove('opacity-0');
            if (featuresSection) featuresSection.classList.remove('opacity-0');
        }, 50);

        setActiveNav('nav-inicio');
        animateHero();
        renderLanding();
    }

    function renderLanding() {
        const cutoff = document.getElementById('acervo-cutoff');
        const latest = cachedSummaries.map(l => l.fecha_publicacion).filter(Boolean).sort().at(-1);
        if (cutoff && latest) {
            const date = new Date(`${String(latest).slice(0, 10)}T12:00:00`).toLocaleDateString('es-MX', { day: 'numeric', month: 'long', year: 'numeric' });
            cutoff.innerHTML = `Acervo con <strong>${cachedSummaries.length} documentos</strong> · publicación más reciente: <strong>${date}</strong>`;
            cutoff.hidden = false;
        }
        if (!statsMinimal || heroSection?.classList.contains('hidden')) return;
        statsMinimal.classList.remove('hidden', 'opacity-0');
        void renderSearchLanding(statsMinimal, {
            summaries: cachedSummaries,
            onSearch: query => { searchInput.value = query; searchInput.dispatchEvent(new Event('input')); },
            onOpenLaw: id => { const law = cachedSummaries.find(l => String(l.id) === String(id)); if (law) openLawDetail(law); },
            onOpenTerms: () => showAnalisisView({}),
        });
    }

    function animateHero() {
        if (typeof anime !== 'undefined') {
            anime({
                targets: '#hero-section .relative, #global-search-wrapper',
                translateY: [30, 0],
                opacity: [0, 1],
                delay: anime.stagger(150),
                easing: 'easeOutExpo',
                duration: 1500
            });
        }
    }

        mainContainer.classList.add('justify-center', 'pt-24');
        mainContainer.classList.remove('pt-8');

        resultsContainer.classList.add('hidden', 'opacity-0');
        resultsContainer.innerHTML = '';

        if (lawDetailContainer) lawDetailContainer.classList.add('hidden', 'opacity-0');
        document.getElementById('analisis-container')?.classList.add('hidden', 'opacity-0');
        document.getElementById('admin-ingest-container')?.classList.add('hidden', 'opacity-0');

        // Clean up external controls (Filters & Pagination)
        const filters = document.getElementById('search-filters');
        if (filters) filters.remove();

        const pagination = document.querySelector('.pagination-nav');
        if (pagination) pagination.remove();

        // Reset state
        currentPage = 1;
        currentFilters = { type: 'all', law: 'all', artNum: '' };
        setActiveNav('nav-inicio');
        // index.html painted the landing for a bare address, but a link was touched before the app started.
        if (!isBareAddress()) document.documentElement.classList.remove('landing-on');
    
    function releaseLanding() {
        if (!landingView) return; // on arrival the landing is already on screen: it stays, without a flicker
        resetGuide?.();
        landingView.destroy();
        landingView = null;
        document.documentElement.classList.remove('landing-on');
    }

    /** Home: the landing, on arrival and from the logo. index.html already painted its first screen. */
    function showLandingView({ updateHistory = true } = {}) {
        lawOpenRequest++;
        if (updateHistory) setHash('');
        if (landingView) return;
        acervoReturnFocusId = null;
        destroyTOC();
        hideAllViews();
        setActiveNav(null);
        // Already on screen means this is the arrival: whoever has started reading or scrolling stays where they are.
        const root = document.documentElement;
        if (!root.classList.contains('landing-on')) window.scrollTo({ top: 0, behavior: 'instant' });
        root.classList.add('landing-on');
        landingView = renderLandingView(document.getElementById('landing-view'), {
            summaries: catalogLoaded ? cachedSummaries : null,
            onSearch: query => {
                resetToHero();
                searchInput.value = query;
                searchInput.dispatchEvent(new Event('input'));
                // What had the focus just left. Not the box itself: on a phone it would open the keyboard over the results.
                globalSearchWrapper.tabIndex = -1;
                globalSearchWrapper.focus({ preventScroll: true });
            },
            onLegal: kind => openLegalPage(kind),
            onFeedback: () => openFeedback({ context: 'inicio' }),
        });
        if (catalogFailed) landingView.setFailed();
        landingView.runPendingSearch(); // after landingView is set, so leaving for the results really releases it
    }

    /** An empty address shows the landing. The views that keep it empty (favorites, stats, help) hide the search page. */
    function landIfBare() {
        if (location.hash || landingView || homeView || heroSection?.classList.contains('hidden') || searchInput.value.trim()) return;
        showLandingView({ updateHistory: false });
    }

    function releaseHome() {
        releaseLanding();
        if (!homeView) return;
        homeView.destroy();
        homeView = null;
        sheetPushed = false;
        document.getElementById('home-view')?.classList.add('hidden');
        document.body.classList.remove('home-active');
    }

    function shareLaw(law) {
        const url = lawShareUrl(law);
        if (navigator.share) {
            navigator.share({ title: law.titulo, url }).catch(() => {});
            return;
        }
        navigator.clipboard?.writeText(url).then(() => showToast('¡Enlace copiado!', '🔗', 'bg-blue-600'));
    }

    /** The 3D shelf, at #estante. Other sections release it through hideAllViews or setActiveNav. */
    function showHomeView({ updateHistory = true } = {}) {
        lawOpenRequest++;
        if (updateHistory) setHash('#estante');
        if (homeView) return;
        acervoReturnFocusId = null;
        destroyTOC();
        hideAllViews();
        setActiveNav(null);
        const host = document.getElementById('home-view');
        document.body.classList.add('home-active');
        host.classList.remove('hidden');
        window.scrollTo({ top: 0, behavior: 'instant' });
        homeView = renderShelfView(host, {
            summaries: cachedSummaries,
            status: catalogLoaded ? 'ready' : 'loading',
            onSearch: query => { resetToHero(); searchInput.value = query; searchInput.dispatchEvent(new Event('input')); },
            onOpenLaw: law => openLawDetail(law),
            onShare: shareLaw,
            onBrowse: () => showLawsView(),
            onLegal: kind => openLegalPage(kind),
            onFeedback: () => openFeedback({ context: 'inicio' }),
            onSheetChange: law => {
                if (law) {
                    sheetPushed = true;
                    setHash(`#ficha-${encodeURIComponent(law.id)}`);
                } else if (sheetPushed) {
                    sheetPushed = false;
                    history.back();
                } else {
                    history.replaceState(null, '', `${location.pathname}#estante`);
                }
            },
        });
        if (catalogFailed) homeView.setFailed();
    }

    const showAcervo = () => showLawsView();

    function showLawsView(state = acervoState, { updateHistory = true } = {}) {
        lawOpenRequest++;
        acervoState = { ...state };
        acervoView?.destroy();
        acervoView = null;
        destroyTOC();
        hideAllViews();
        hideGlobalSearch();
        setActiveNav('nav-leyes');
        if (updateHistory) setHash(acervoHash(acervoState));
        mainContainer.classList.remove('justify-center', 'pt-24');
        mainContainer.classList.add('pt-8');
        resultsContainer.classList.remove('hidden', 'opacity-0');
        if (searchInput) searchInput.value = '';
        currentSearchQuery = '';
        currentFilters = { type: 'all', law: 'all', artNum: '' };
        currentPage = 1;
        document.getElementById('search-filters')?.remove();
        document.querySelector('.pagination-nav')?.remove();
        if (!catalogLoaded) {
            resultsContainer.innerHTML = skeleton('acervo', 'Cargando acervo');
            return;
        }
        acervoView = renderAcervoView(resultsContainer, cachedSummaries, {
            onOpenStats: () => showStatsView(),
            onShowShelf: () => showHomeView(),
            state: acervoState,
            onStateChange(next) {
                acervoState = { ...next };
                // Typing changes this view's route without adding one history entry per letter.
                if (activeNavId === 'nav-leyes' && !resultsContainer.classList.contains('hidden')) {
                    history.replaceState(null, '', `${location.pathname}${acervoHash(acervoState)}`);
                }
            },
            onOpenLaw(law, next) {
                acervoState = { ...next, scrollY: window.scrollY };
                acervoReturnFocusId = law.id;
                openLawDetail(law);
            },
        });
        const currentView = acervoView;
        requestAnimationFrame(() => {
            if (currentView !== acervoView || activeNavId !== 'nav-leyes' || (location.hash && !acervoRoute(location.hash)) || resultsContainer.classList.contains('hidden')) return;
            if (acervoReturnFocusId) {
                const button = [...resultsContainer.querySelectorAll('[data-law-id]')].find(el => el.dataset.lawId === acervoReturnFocusId);
                button?.focus({ preventScroll: true });
                acervoReturnFocusId = null;
            }
            window.scrollTo({ top: acervoState.scrollY || 0, behavior: 'instant' });
        });
    }

    function openLawDetail(...args) { return withProgress(() => openLawDetailNow(...args)); }
    async function openLawDetailNow(law, { updateHistory = true, book = null, fromSearch = null } = {}) {
        if (!lawDetailContainer) return;
        const request = ++lawOpenRequest;
        const originHash = location.hash;
        releaseDocumentTools();
        trackLaw(law);
        destroyTOC(); // Remove any previous TOC before building a new one
        hideGlobalSearch(); // Single search bar: use the scoped one inside the law view

        cancelPendingSearch();
        // Limpiar el query, filtros y barra de filtros flotante al entrar a una ley
        currentSearchQuery = '';
        currentFilters = { type: 'all', law: 'all', artNum: '' };
        if (searchInput) searchInput.value = '';
        document.getElementById('search-filters')?.remove();
        document.querySelector('.pagination-nav')?.remove();
        setActiveNav('nav-leyes');

        // A later selection or return to the library cancels this navigation.
        const [articles, dbThemes] = await Promise.all([
            getArticlesByLaw(law.titulo), getThemesByLawName(law.titulo),
        ]);
        if (request !== lawOpenRequest || location.hash !== originHash || activeNavId !== 'nav-leyes') return;
        releaseHome();
        releaseAcervo();
        currentLawArticles = articles;

        // Calculate detailed stats
        const chapters = [...new Set(currentLawArticles.map(a => a.capitulo_nombre).filter(Boolean))];
        const titles = [...new Set(currentLawArticles.map(a => a.titulo_nombre).filter(Boolean))];
        const transitorios = currentLawArticles.filter(a => a.articulo_label.toLowerCase().includes('transitorio')).length;

        // Fetch themes from DB
        const dbCapitulos = dbThemes.filter(t => t.nivel === 'capitulo').length;
        const dbTitulos = dbThemes.filter(t => t.nivel === 'titulo').length;
        const chaptersCount = dbCapitulos > 0 ? dbCapitulos : chapters.length;
        const lawGroup = getAcervoGroup(law);
        const lawGuides = tramitesForLaw(law.siglas);
        const lawGroupLabel = ACERVO_GROUPS.find(group => group.id === lawGroup)?.label || 'Instrumento';
        const judgment = isJudgment(law);
        const noun = fragmentNoun(law);
        currentLawNoun = noun;
        currentLawCard = { group: lawGroup, sigla: law.siglas || '' };
        const caseFile = judgment ? judgmentCase(law) : null;
        const resolutivosCount = judgment ? currentLawArticles.filter(a => indexLabel(a).kind === 'resolutivo').length : 0;
        const { effects: effectsSection, resolutions: resolutionsSection } = judgment ? judgmentEffectsSections(currentLawArticles) : {};
        const eyebrowText = judgment ? instrumentTypeLabel(law) : `${lawGroupLabel}${law.siglas ? ` · ${law.siglas}` : ''}`;
        const sectionLink = (article, text) => article ? `<button type="button" class="lr-effects-link" data-open-article="${escapeHtml(article.id)}">${escapeHtml(text)}</button>` : '';
        // A ruling's effects are set by the ruling itself, never by its publication date.
        const effectsNote = judgment ? `<p class="lr-effects-note" role="note"><strong>La fecha de publicación no es la fecha en que surte efectos.</strong> La propia sentencia fija cuándo y cómo surten sus efectos${effectsSection || resolutionsSection ? `: consulta ${[sectionLink(effectsSection, effectsSection?.articulo_label), sectionLink(resolutionsSection, 'los puntos resolutivos')].filter(Boolean).join(' y ')}` : ''}.</p>` : '';

        // Hide other views
        resultsContainer.classList.add('hidden');
        heroSection.classList.add('hidden');
        quickFilters.classList.add('hidden');
        statsMinimal.classList.add('hidden');
        document.getElementById('analisis-container')?.classList.add('hidden', 'opacity-0');

        // Show Law Detail
        lawDetailContainer.classList.remove('hidden');
        setTimeout(() => lawDetailContainer.classList.remove('opacity-0'), 50);
        if (updateHistory) setHash(`#ley-${encodeURIComponent(law.id)}`, fromSearch ? { searchOrigin: fromSearch } : null);

        lawDetailContainer.innerHTML = `
            <div id="law-header-area" class="lr-header animate-fade-in-up" data-category="${lawGroup}">
                <nav aria-label="Ruta de navegación" class="lr-crumbs">
                    <button id="crumb-inicio" aria-label="Ir al inicio">Inicio</button><span aria-hidden="true">›</span>
                    ${fromSearch ? '<button type="button" id="crumb-resultados">Resultados</button><span aria-hidden="true">›</span>' : ''}
                    <button id="crumb-categoria" aria-label="Volver al acervo">Acervo</button><span aria-hidden="true">›</span>
                    <span class="lr-crumb-current" title="${escapeHtml(law.titulo)}">${escapeHtml(law.siglas || law.titulo)}</span>
                </nav>
                <div class="lr-head-main">
                    <div class="lr-head-text">
                        <p class="lr-eyebrow" data-category="${lawGroup}"><span class="lr-eyebrow-ico">${collectionIcon(lawGroup, 16)}</span>${escapeHtml(eyebrowText)}</p>
                        <h1 class="lr-title${law.titulo.length > 90 ? ' lr-title-long' : ''}">${escapeHtml(law.titulo)}</h1>
                        <ul class="lr-meta" aria-label="Datos del instrumento">
                            ${caseFile ? `<li><span>Expediente</span><strong>${escapeHtml(caseFile.label)}</strong></li>` : ''}
                            <li><span>Publicación</span><strong>${escapeHtml(formatLawDate(law.fecha_publicacion) || 'Sin fecha')}</strong></li>
                            ${judgment ? '<li><span>Surte efectos</span><strong>Según la sentencia</strong></li>' : ''}
                            ${law.fecha_ultima_reforma ? `<li><span>Última reforma</span><strong>${escapeHtml(formatLawDate(law.fecha_ultima_reforma))}</strong></li>` : ''}
                            <li><span>${judgment ? noun.Many : 'Disposiciones'}</span><strong>${currentLawArticles.length}</strong></li>
                            ${resolutivosCount ? `<li><span>Resolutivos</span><strong>${resolutivosCount}</strong></li>` : ''}
                            ${chaptersCount && !judgment ? `<li><span>Capítulos</span><strong>${chaptersCount}</strong></li>` : ''}
                            ${transitorios && !judgment ? `<li><span>Transitorios</span><strong>${transitorios}</strong></li>` : ''}
                        </ul>
                        ${effectsNote}
                    </div>
                    <div class="lr-actions">
                        <a href="#reto-ley=${encodeURIComponent(law.id)}" class="lr-btn lr-btn-quiz" id="law-quiz-btn" title="Preguntas rápidas sobre esta ley" hidden>Ponte a prueba</a>
                        ${safeHttpUrl(law.url_original) ? `<a href="${escapeHtml(safeHttpUrl(law.url_original))}" target="_blank" rel="noopener noreferrer" class="lr-btn lr-btn-primary">Fuente oficial <svg aria-hidden="true" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5"/></svg></a>` : ''}
                        <!-- Share button for the law -->
                        <div class="relative" id="law-share-wrapper">
                            <button id="law-share-btn" class="lr-btn">
                                <svg class="bu-i" viewBox="0 0 24 24" aria-hidden="true"><circle cx="6" cy="12" r="3"/><circle cx="18" cy="5" r="3"/><circle cx="18" cy="19" r="3"/><path d="m8.6 10.5 6.8-4m-6.8 7 6.8 4"/></svg>
                                Compartir
                            </button>
                            <div id="law-share-menu" class="hidden absolute top-full mt-2 right-0 bg-white border border-gray-100 shadow-2xl rounded-2xl overflow-hidden w-56 z-20">
                                <div class="px-4 py-2 bg-gray-50/80 border-b border-gray-50">
                                    <span class="text-[9px] font-bold text-gray-400 uppercase tracking-widest">Compartir ley</span>
                                </div>
                                <button id="law-share-whatsapp-btn" class="flex items-center gap-3 w-full px-4 py-2.5 text-xs text-gray-700 hover:bg-gray-50 transition-colors">
                                    <span class="w-7 h-7 rounded-full flex-shrink-0 flex items-center justify-center" style="background:#25D366">
                                        <svg viewBox="0 0 24 24" fill="white" class="w-4 h-4"><path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z"/></svg>
                                    </span>
                                    WhatsApp
                                </button>
                                <div class="border-t border-gray-50 mx-3 my-0.5"></div>
                                <button id="law-share-telegram-btn" class="flex items-center gap-3 w-full px-4 py-2.5 text-xs text-gray-700 hover:bg-gray-50 transition-colors">
                                    <span class="w-7 h-7 rounded-full flex-shrink-0 flex items-center justify-center" style="background:#229ED9">
                                        <svg viewBox="0 0 24 24" fill="white" class="w-4 h-4"><path d="M11.944 0A12 12 0 0 0 0 12a12 12 0 0 0 12 12 12 12 0 0 0 12-12A12 12 0 0 0 12 0a12 12 0 0 0-.056 0zm4.962 7.224c.1-.002.321.023.465.14a.506.506 0 0 1 .171.325c.016.093.036.306.02.472-.18 1.898-.962 6.502-1.36 8.627-.168.9-.499 1.201-.82 1.23-.696.065-1.225-.46-1.9-.902-1.056-.693-1.653-1.124-2.678-1.8-1.185-.78-.417-1.21.258-1.91.177-.184 3.247-2.977 3.307-3.23.007-.032.014-.15-.056-.212s-.174-.041-.249-.024c-.106.024-1.793 1.14-5.061 3.345-.48.33-.913.49-1.302.48-.428-.008-1.252-.241-1.865-.44-.752-.245-1.349-.374-1.297-.789.027-.216.325-.437.893-.663 3.498-1.524 5.83-2.529 6.998-3.014 3.332-1.386 4.025-1.627 4.476-1.635z"/></svg>
                                    </span>
                                    Telegram
                                </button>
                                <button id="law-share-twitter-btn" class="flex items-center gap-3 w-full px-4 py-2.5 text-xs text-gray-700 hover:bg-gray-50 transition-colors">
                                    <span class="w-7 h-7 rounded-full flex-shrink-0 flex items-center justify-center bg-black">
                                        <svg viewBox="0 0 24 24" fill="white" class="w-4 h-4"><path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-4.714-6.231-5.401 6.231H2.744l7.737-8.835L1.254 2.25H8.08l4.253 5.622 5.91-5.622zm-1.161 17.52h1.833L7.084 4.126H5.117z"/></svg>
                                    </span>
                                    Twitter / X
                                </button>
                                <button id="law-share-email-btn" class="flex items-center gap-3 w-full px-4 py-2.5 text-xs text-gray-700 hover:bg-gray-50 transition-colors">
                                    <span class="w-7 h-7 rounded-full flex-shrink-0 flex items-center justify-center bg-gray-500">
                                        <svg viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="2" class="w-4 h-4"><path stroke-linecap="round" stroke-linejoin="round" d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z"/></svg>
                                    </span>
                                    Correo electrónico
                                </button>
                                <div class="border-t border-gray-50 mx-3 my-0.5"></div>
                                <button id="law-share-link-btn" class="flex items-center gap-3 w-full px-4 py-2.5 text-xs text-gray-700 hover:bg-blue-50 hover:text-blue-600 transition-colors">
                                    <span class="w-7 h-7 rounded-full flex-shrink-0 flex items-center justify-center bg-blue-100">
                                        <svg viewBox="0 0 24 24" fill="none" stroke="#2563eb" stroke-width="2" class="w-4 h-4"><path stroke-linecap="round" stroke-linejoin="round" d="M13.828 10.172a4 4 0 00-5.656 0l-4 4a4 4 0 105.656 5.656l1.102-1.101m-.758-4.899a4 4 0 005.656 0l4-4a4 4 0 00-5.656-5.656l-1.1 1.1"/></svg>
                                    </span>
                                    Copiar enlace
                                </button>
                            </div>
                        </div>
                        <details class="lr-more">
                            <summary class="lr-btn">Más</summary>
                            <div class="lr-more-menu">
                                <button id="present-law-btn" class="lr-more-item"><span class="present-label">Presentar en pantalla completa</span></button>
                                <button id="print-btn" class="lr-more-item">Imprimir o guardar PDF</button>
                            </div>
                        </details>
                    </div>
                </div>
            </div>

            <nav class="lr-tabs" role="tablist" aria-label="Secciones del instrumento">
                <button role="tab" id="lr-tab-texto" aria-controls="lr-panel-texto" aria-selected="true" data-law-tab="texto"><svg class="lr-tab-ico" aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8Z"/><path d="M14 3v5h5M9 13h6M9 17h4"/></svg><span class="lr-tab-text"><span class="lr-tab-title">Documento</span><span class="lr-tab-desc">Texto completo, ${noun.one} por ${noun.one}</span></span></button>
                <button role="tab" id="lr-tab-linea" aria-controls="lr-panel-linea" aria-selected="false" data-law-tab="linea"><svg class="lr-tab-ico" aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="8.5"/><path d="M12 7v5l3 2"/></svg><span class="lr-tab-text"><span class="lr-tab-title">Línea del tiempo</span><span class="lr-tab-desc">Publicación, reformas y relacionados</span></span></button>
                <button role="tab" id="lr-tab-presentacion" aria-controls="lr-panel-presentacion" aria-selected="false" data-law-tab="presentacion"><svg class="lr-tab-ico" aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="12" rx="1.5"/><path d="M12 16v4M8 20h8M7 12l3-3 2 2 4-4"/></svg><span class="lr-tab-text"><span class="lr-tab-title">Presentación</span><span class="lr-tab-desc">Resumen visual para exponer</span></span></button>
                <button role="tab" id="lr-tab-estructura" aria-controls="lr-panel-estructura" aria-selected="false" data-law-tab="estructura"><svg class="lr-tab-ico" aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="3" width="6" height="5" rx="1"/><rect x="3" y="16" width="6" height="5" rx="1"/><rect x="15" y="16" width="6" height="5" rx="1"/><path d="M12 8v4M6 16v-2h12v2"/></svg><span class="lr-tab-text"><span class="lr-tab-title">Estructura y temas</span><span class="lr-tab-desc">${judgment ? 'Apartados y temas' : 'Títulos, capítulos y temas'}</span></span></button>
            </nav>

            <section id="lr-panel-texto" class="lr-panel" role="tabpanel" aria-labelledby="lr-tab-texto" data-law-panel="texto">
                <div class="lr-modo"><span>Cómo leer</span><div class="bu-seg" role="group" aria-label="Cómo leer">
                    <button type="button" data-read-mode="articulo" aria-pressed="true">Por artículo</button>
                    <button type="button" data-read-mode="libro" aria-pressed="false">Como libro</button>
                </div></div>
                <div id="law-book" hidden></div>
                <div class="lr-reading">
                    <aside class="lr-outline" aria-label="Índice del instrumento">
                        <div class="bu-seg lr-idx-tabs" role="tablist" aria-label="Índice">
                            <button type="button" role="tab" aria-selected="true" data-idx-tab="articulos">Artículos</button>
                            <button type="button" role="tab" aria-selected="false" data-idx-tab="capitulos">Capítulos</button>
                        </div>
                        <div id="law-picker" data-idx-panel="articulos"></div>
                        <nav id="law-outline" data-idx-panel="capitulos" hidden></nav>
                    </aside>
                    <div class="lr-body">
                        <!-- Search and reading settings share one row, so the text starts right below. -->
                        <div class="lr-tools-row">
                            <div class="lr-search">
                                <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="11" cy="11" r="7"/><path d="m16 16 4 4"/></svg>
                                <input type="text" id="law-search-input" autocomplete="off" placeholder="Buscar dentro de ${escapeHtml(law.siglas || 'este instrumento')}…" aria-label="Buscar dentro de ${escapeHtml(law.titulo)}">
                            </div>
                            <div class="reader-toolbar reader-law-toolbar">${readerControlsHtml()}</div>
                        </div>
                        ${lawGuides.length ? `<details class="lr-guide-strip">
                            <summary>${lawGuides.length === 1 ? '1 guía de trámite usa' : `${lawGuides.length} guías de trámite usan`} este instrumento</summary>
                            <nav class="lr-guide-list" aria-label="Guías de trámite que usan este instrumento">
                                ${lawGuides.map(guide => `<a class="lr-guide-chip" href="#tramite=${encodeURIComponent(guide.id)}">${escapeHtml(guide.title)}</a>`).join('')}
                            </nav>
                        </details>` : ''}
                        <div id="law-articles-list" class="lr-articles"></div>
                        <div id="load-more-container" class="mt-8 mb-12 flex justify-center"></div>
                    </div>
                </div>
            </section>

            <section id="lr-panel-linea" class="lr-panel" role="tabpanel" aria-labelledby="lr-tab-linea" data-law-panel="linea" hidden>
                <div id="law-timeline"></div>
            </section>

            <section id="lr-panel-presentacion" class="lr-panel" role="tabpanel" aria-labelledby="lr-tab-presentacion" data-law-panel="presentacion" hidden>
                <p class="lr-panel-intro">Recorrido visual del instrumento. Usa las flechas o haz clic en las tarjetas; activa pantalla completa para presentar.</p>
                <div id="law-presentation-embed" class="w-full"></div>
            </section>

            <section id="lr-panel-estructura" class="lr-panel" role="tabpanel" aria-labelledby="lr-tab-estructura" data-law-panel="estructura" hidden>
                <div class="lr-structure">
                    <div class="lr-card lr-tree-card">
                        <h2 class="lr-card-title">Índice de la ley</h2>
                        <div id="law-tree"></div>
                    </div>
                    <div class="lr-card">
                        <h2 class="lr-card-title">Distribución del contenido</h2>
                        <div id="law-structure-chart" class="w-full h-64"></div>
                    </div>
                    <div class="lr-card">
                        <h2 class="lr-card-title">Temas principales</h2>
                        <div class="flex flex-wrap gap-2 content-start" id="themes-container">
                            ${law.temas_clave && law.temas_clave.length > 0 ? law.temas_clave.map(t => `<button class="theme-tag lr-theme" data-theme="${escapeHtml(t)}">${escapeHtml(t)}</button>`).join('') : '<span class="text-xs text-gray-400">Este instrumento todavía no tiene temas registrados.</span>'}
                        </div>
                    </div>
                    ${lawGuides.length ? `<div class="lr-card lr-guides">
                        <h2 class="lr-card-title">Guías de trámite</h2>
                        <p class="lr-guides-note">Trámites que regula este instrumento, con su normativa, formatos y antecedentes de la CNE.</p>
                        <div class="lr-guides-list">${lawGuides.map(guide => `<a class="lr-guide" href="#tramite=${encodeURIComponent(guide.id)}"><span>${escapeHtml(guide.title)}</span><b aria-hidden="true">→</b></a>`).join('')}</div>
                    </div>` : ''}
                </div>
            </section>
        `;

        revealLawQuiz(law, currentLawArticles);

        renderInstrumentTimeline(document.getElementById('law-timeline'), {
            law, summaries: cachedSummaries, articles: currentLawArticles, relations: cachedRelaciones,
        }, {
            onOpenLaw: id => openLawDetail(summaryById(id)),
            onOpenArticle: id => {
                currentModalList = [...currentLawArticles.filter(article => !relatedDocumentLabel(article)), ...currentLawArticles.filter(article => relatedDocumentLabel(article))];
                openDetail(id);
            },
        });

        // Secondary panels render the first time they are opened: hidden containers have no size.
        const renderedPanels = new Set(['texto', 'linea']);
        const panelRenderers = {
            presentacion: async () => {
                const target = document.getElementById('law-presentation-embed');
                target.innerHTML = '<p class="lr-panel-intro" role="status">Cargando presentación…</p>';
                const { renderLawPresentationEmbed } = await withProgress(loadPresentation());
                if (target.isConnected) renderLawPresentationEmbed(target, law, currentLawArticles, dbThemes);
            },
            estructura: () => {
                renderLawTree(document.getElementById('law-tree'), {
                    sigla: law.siglas || '', title: shortTitle(law.titulo) || law.titulo, articles: currentLawArticles, noun: currentLawNoun.many,
                    onOpenArticle: id => {
                        currentModalList = [...currentLawArticles.filter(article => !relatedDocumentLabel(article)), ...currentLawArticles.filter(article => relatedDocumentLabel(article))];
                        openDetail(id);
                    },
                });
                renderLawStructureChart(currentLawArticles, dbThemes, law);
            },
        };
        const showLawPanel = (name, { focusTab = false } = {}) => {
            lawDetailContainer.querySelectorAll('[data-law-tab]').forEach(tab => {
                const active = tab.dataset.lawTab === name;
                tab.setAttribute('aria-selected', String(active));
                tab.tabIndex = active ? 0 : -1;
                if (active && focusTab) tab.focus();
            });
            lawDetailContainer.querySelectorAll('[data-law-panel]').forEach(panel => { panel.hidden = panel.dataset.lawPanel !== name; });
            if (!renderedPanels.has(name)) { renderedPanels.add(name); panelRenderers[name]?.(); }
            document.body.classList.toggle('law-reading', name === 'texto');
        };
        const lawTabs = [...lawDetailContainer.querySelectorAll('[data-law-tab]')];
        lawTabs.forEach((tab, index) => {
            tab.tabIndex = index === 0 ? 0 : -1;
            tab.addEventListener('click', () => showLawPanel(tab.dataset.lawTab));
            tab.addEventListener('keydown', event => {
                const step = event.key === 'ArrowRight' ? 1 : event.key === 'ArrowLeft' ? -1 : 0;
                if (!step) return;
                event.preventDefault();
                showLawPanel(lawTabs[(index + step + lawTabs.length) % lawTabs.length].dataset.lawTab, { focusTab: true });
            });
        });
        showLawPanel('texto');
        window.scrollTo({ top: 0, behavior: 'instant' });

        // ── Tabla de contenidos (índice flotante) ──────────────────────────────
        const tocBtn = document.createElement('button');
        tocBtn.id = 'toc-toggle-btn';
        tocBtn.className = 'fixed bottom-24 left-4 z-40 bg-white border border-gray-200 shadow-xl rounded-2xl px-4 py-2.5 text-xs font-bold text-gray-600 flex items-center gap-2 hover:text-guinda hover:border-guinda transition-all duration-300 group animate-fade-in-up';
        tocBtn.innerHTML = `
            <svg class="w-4 h-4 group-hover:scale-110 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 6h16M4 10h16M4 14h10M4 18h6"/></svg>
            Índice
            <span class="bg-guinda/10 text-guinda px-1.5 py-0.5 rounded-full text-[9px] font-bold">${currentLawArticles.length}</span>
        `;
        document.body.appendChild(tocBtn);

        // Build grid buttons HTML (separated by type)
        const guias = currentLawArticles.filter(a => isGuide(a));
        const relacionados = currentLawArticles.filter(a => relatedDocumentLabel(a));
        const ordinarios = currentLawArticles.filter(a => a.tipo_articulo !== 'transitorio' && !relatedDocumentLabel(a) && !isGuide(a));
        const officialCount = currentLawArticles.length - guias.length;
        const transitoriosArr = currentLawArticles.filter(a => a.tipo_articulo === 'transitorio');

        const buildGrid = (arr) => arr.map((art) => {
            const { loggedIn, fav: isFav } = getFavoriteUiState(art.id);
            const hasNote = !!getNote(art.id);
            const label = escapeHtml(indexLabel(art).short);

            return `<button class="toc-art-btn toc-art-grid-btn text-[10px] font-bold rounded-lg py-2 px-1 border transition-all text-center relative
                ${isFav ? 'border-guinda/30 bg-guinda/5 text-guinda' : loggedIn ? 'border-gray-100 bg-white text-gray-600 hover:border-guinda hover:text-guinda hover:bg-guinda/5' : 'border-gray-200 bg-gray-50 text-gray-500 hover:border-guinda/40 hover:text-guinda'}"
                style="display:flex; width:100%; min-width:0; justify-content:center; align-items:center; box-sizing:border-box;"
                data-id="${art.id}" title="${loggedIn ? art.articulo_label : `${art.articulo_label} · Requiere inicio de sesión para guardar`}">
                ${label}
                ${!loggedIn && !isFav ? '<span class="absolute top-1 left-1 w-3.5 h-3.5 rounded-full bg-white border border-guinda/20 text-guinda flex items-center justify-center shadow-sm"><svg class="w-2 h-2" fill="currentColor" viewBox="0 0 20 20"><path fill-rule="evenodd" d="M10 2a4 4 0 00-4 4v2H5a1 1 0 00-1 1v5a2 2 0 002 2h8a2 2 0 002-2V9a1 1 0 00-1-1h-1V6a4 4 0 00-4-4zm-2 6V6a2 2 0 114 0v2H8z" clip-rule="evenodd"></path></svg></span>' : ''}
                ${hasNote ? '<span class="absolute top-0.5 right-0.5 w-1.5 h-1.5 bg-amber-400 rounded-full"></span>' : ''}
            </button>`;
        }).join('');

        const gridHTML = `
            <div class="toc-grid-scroll space-y-6 px-5 pb-10 overflow-y-auto h-full scroll-smooth" style="width:100%; min-width:100%; max-width:100%; box-sizing:border-box;">
                ${guias.length ? `
                    <div class="toc-guide-group">
                        <p class="toc-guide-title">Guía de consulta</p>
                        <p class="toc-guide-note">No forma parte del texto oficial; la agregamos para orientarte.</p>
                        <div class="toc-grid-layout" style="display:grid; grid-template-columns:repeat(auto-fit, minmax(72px, 1fr)); gap:0.5rem;">
                            ${buildGrid(guias)}
                        </div>
                    </div>
                ` : ''}
                ${ordinarios.length > 0 ? `
                    <div class="mb-6">
                        <p class="text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-3">Cuerpo Principal</p>
                        <div class="toc-grid-layout" style="display:grid; width:100%; min-width:100%; max-width:100%; grid-template-columns:repeat(auto-fit, minmax(72px, 1fr)); gap:0.5rem; align-items:stretch;">
                            ${buildGrid(ordinarios)}
                        </div>
                    </div>
                ` : ''}
                ${transitoriosArr.length > 0 ? `
                    <div>
                        <p class="text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-3">Artículos Transitorios</p>
                        <div class="toc-grid-layout" style="display:grid; width:100%; min-width:100%; max-width:100%; grid-template-columns:repeat(auto-fit, minmax(72px, 1fr)); gap:0.5rem; align-items:stretch;">
                            ${buildGrid(transitoriosArr)}
                        </div>
                    </div>
                ` : ''}
                ${relacionados.length ? `
                    <div class="related-documents-index">
                        <p class="related-documents-title">Documentos relacionados</p>
                        <p class="related-documents-description">Anexos y notas que vienen con este documento.</p>
                        <div class="toc-grid-layout" style="display:grid; grid-template-columns:repeat(auto-fit, minmax(72px, 1fr)); gap:0.5rem;">
                            ${buildGrid(relacionados)}
                        </div>
                    </div>
                ` : ''}
            </div>
        `;

        // Build list items HTML (grouped)
        const buildList = (arr) => arr.map((art) => {
            const hasNote = !!getNote(art.id);
            const { loggedIn, fav: isFav } = getFavoriteUiState(art.id);
            const preview = escapeHtml(getTextPreview(art.texto, 100));
            const typeLabel = KIND_BADGE[indexLabel(art).kind] || 'SECC';
            
            return `<button class="toc-art-btn w-full flex flex-col gap-2 px-3 py-2.5 rounded-xl text-left transition-all hover:bg-guinda/5 group/item
                ${isFav ? 'text-guinda' : loggedIn ? 'text-gray-700 hover:text-guinda' : 'text-gray-600'}"
                data-id="${art.id}" title="${loggedIn ? art.articulo_label : `${art.articulo_label} · Requiere inicio de sesión para guardar`}">
                <div class="flex items-center gap-3">
                    <span class="flex-shrink-0 text-[9px] font-bold min-w-[42px] text-center py-1 rounded-md
                        ${isFav ? 'bg-guinda/10 text-guinda' : loggedIn ? 'bg-gray-100 text-gray-500 group-hover/item:bg-guinda/10 group-hover/item:text-guinda' : 'bg-gray-100 text-gray-500'}">
                        ${typeLabel}
                    </span>
                    <span class="text-xs font-medium flex-1 leading-snug truncate">
                        ${art.articulo_label}
                    </span>
                    ${isFav
                ? '<svg class="w-3 h-3 text-guinda" fill="currentColor" viewBox="0 0 24 24"><path d="M5 5a2 2 0 012-2h10a2 2 0 012 2v16l-7-3.5L5 21V5z"/></svg>'
                : (!loggedIn ? '<span class="w-5 h-5 rounded-full bg-white border border-guinda/20 text-guinda flex items-center justify-center shadow-sm"><svg class="w-2.5 h-2.5" fill="currentColor" viewBox="0 0 20 20"><path fill-rule="evenodd" d="M10 2a4 4 0 00-4 4v2H5a1 1 0 00-1 1v5a2 2 0 002 2h8a2 2 0 002-2V9a1 1 0 00-1-1h-1V6a4 4 0 00-4-4zm-2 6V6a2 2 0 114 0v2H8z" clip-rule="evenodd"></path></svg></span>' : '')}
                </div>
                ${preview ? `<span class="text-[10px] text-gray-400 leading-tight line-clamp-1">${preview}</span>` : ''}
            </button>`;
        }).join('');

        const structureHTML = dbThemes.length > 0 ? dbThemes.map(t => {
            const icon = t.nivel === 'titulo' ? '📕' : t.nivel === 'capitulo' ? '📘' : '📗';
            const indent = t.nivel === 'capitulo' ? 'pl-6' : t.nivel === 'seccion' ? 'pl-10' : 'pl-2';
            const textClass = t.nivel === 'titulo' ? 'font-bold text-gray-800' : 'font-medium text-gray-600 text-xs';
            return `<button class="toc-structure-btn w-full text-left py-2 ${indent} hover:bg-guinda/5 rounded-lg transition-all group" data-query="${t.nombre}">
                <span class="inline-block w-4 text-center mr-1">${icon}</span>
                <span class="${textClass} group-hover:text-guinda transition-colors">${t.nombre}</span>
            </button>`;
        }).join('') : '<p class="text-center py-10 text-gray-400 text-xs italic">No hay estructura temática detectada para esta ley.</p>';

        const listHTML = `
            <div class="space-y-4 px-5 pb-10 overflow-y-auto h-full scroll-smooth">
                ${guias.length ? `
                    <div class="toc-guide-group">
                        <p class="toc-guide-title">Guía de consulta</p>
                        <p class="toc-guide-note">No forma parte del texto oficial; la agregamos para orientarte.</p>
                        <div class="flex flex-col gap-1">${buildList(guias)}</div>
                    </div>
                ` : ''}
                ${ordinarios.length > 0 ? `
                    <div class="mb-4">
                        <p class="text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-2">Cuerpo Principal</p>
                        <div class="flex flex-col gap-1">${buildList(ordinarios)}</div>
                    </div>
                ` : ''}
                ${transitoriosArr.length > 0 ? `
                    <div>
                        <p class="text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-2">Transitorios</p>
                        <div class="flex flex-col gap-1">${buildList(transitoriosArr)}</div>
                    </div>
                ` : ''}
                ${relacionados.length ? `
                    <div class="related-documents-index">
                        <p class="related-documents-title">Documentos relacionados</p>
                        <div class="flex flex-col gap-1">${buildList(relacionados)}</div>
                    </div>
                ` : ''}
            </div>
        `;

        const tocPanel = document.createElement('div');
        tocPanel.id = 'toc-panel';
        tocPanel.className = 'fixed bottom-0 left-0 right-0 z-50 bg-white rounded-t-3xl shadow-2xl border-t border-gray-100 transform translate-y-full transition-transform duration-300 flex flex-col';
        tocPanel.style.maxHeight = '75vh';
        tocPanel.innerHTML = `
            <!-- Handle bar -->
            <div class="flex justify-center pt-3 pb-1 flex-shrink-0">
                <div class="w-10 h-1 bg-gray-200 rounded-full"></div>
            </div>
            <!-- Header -->
            <div class="flex items-center justify-between px-5 pt-2 pb-3 flex-shrink-0 border-b border-gray-50">
                <div>
                    <p class="text-sm font-bold text-gray-800">Índice del instrumento</p>
                    <p class="text-[10px] text-gray-400 mt-0.5">${officialCount} ${judgment ? (officialCount === 1 ? 'apartado oficial' : 'apartados oficiales') : officialCount === 1 ? 'disposición oficial' : 'disposiciones oficiales'}${guias.length ? ` · ${guias.length} ${guias.length === 1 ? 'guía' : 'guías'}` : ''} · clic para abrir</p>
                </div>
                <button id="toc-close-btn" class="p-2 text-gray-400 hover:text-guinda transition-colors rounded-full hover:bg-guinda/5" aria-label="Cerrar índice">
                    <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12"/></svg>
                </button>
            </div>
            <!-- Tabs -->
            <div class="flex gap-1 px-5 py-2 flex-shrink-0 bg-gray-50/50">
                <button id="toc-tab-grid" class="flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[10px] font-bold transition-all bg-guinda text-white shadow-sm">
                    Cuadrícula
                </button>
                <button id="toc-tab-list" class="flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[10px] font-bold transition-all text-gray-500 hover:text-guinda hover:bg-guinda/5">
                    Lista
                </button>
                <button id="toc-tab-structure" class="flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[10px] font-bold transition-all text-gray-500 hover:text-guinda hover:bg-guinda/5">
                    Estructura
                </button>
                <!-- Quick search inside TOC -->
                <div class="ml-auto relative flex items-center">
                    <svg class="absolute left-2.5 w-3 h-3 text-gray-300 pointer-events-none" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"/></svg>
                    <input id="toc-search" type="text" placeholder="Filtrar…"
                        class="text-[10px] border border-gray-200 rounded-full pl-7 pr-3 py-1 w-24 focus:outline-none focus:border-guinda focus:ring-1 focus:ring-guinda/20 transition-all bg-white placeholder-gray-300">
                </div>
            </div>
            <!-- Content: Grid view (default) -->
            <div id="toc-content-grid" class="overflow-y-auto flex-1 px-4 py-3" style="display:block; width:100%; min-width:0; flex:1 1 auto; box-sizing:border-box;">
                <div style="display:block; width:100%;">
                    ${gridHTML}
                </div>
            </div>
            <!-- Content: List view (hidden) -->
            <div id="toc-content-list" class="hidden overflow-y-auto flex-1 px-3 py-2 space-y-0.5">
                ${listHTML}
            </div>
            <!-- Content: Structure view (hidden) -->
            <div id="toc-content-structure" class="hidden overflow-y-auto flex-1 px-5 py-4 space-y-1">
                ${structureHTML}
            </div>
        `;
        document.body.appendChild(tocPanel);

        const tabGrid = tocPanel.querySelector('#toc-tab-grid');
        const tabList = tocPanel.querySelector('#toc-tab-list');
        const tabStructure = tocPanel.querySelector('#toc-tab-structure');
        const contentGrid = tocPanel.querySelector('#toc-content-grid');
        const contentList = tocPanel.querySelector('#toc-content-list');
        const contentStructure = tocPanel.querySelector('#toc-content-structure');
        const tocSearch = tocPanel.querySelector('#toc-search');

        const activeTabCls = ['bg-guinda', 'text-white', 'shadow-sm'];
        const inactiveTabCls = ['text-gray-500', 'hover:text-guinda', 'hover:bg-guinda/5'];

        const switchTab = (activeTab, activeContent) => {
            [tabGrid, tabList, tabStructure].forEach(t => {
                t.classList.remove(...activeTabCls);
                t.classList.add(...inactiveTabCls);
            });
            [contentGrid, contentList, contentStructure].forEach(c => c.classList.add('hidden'));
            
            activeTab.classList.add(...activeTabCls);
            activeTab.classList.remove(...inactiveTabCls);
            activeContent.classList.remove('hidden');
        };

        tabGrid.addEventListener('click', () => switchTab(tabGrid, contentGrid));
        tabList.addEventListener('click', () => switchTab(tabList, contentList));
        tabStructure.addEventListener('click', () => switchTab(tabStructure, contentStructure));

        // Structure navigation
        tocPanel.querySelectorAll('.toc-structure-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                const query = btn.dataset.query;
                toggleToc(false);
                const lawSearch = document.getElementById('law-search-input');
                if (lawSearch) {
                    lawSearch.value = query;
                    lawSearch.dispatchEvent(new Event('input'));
                    // Optional: scroll to first result
                    setTimeout(() => {
                        const first = document.querySelector('#law-articles-list article');
                        if (first) first.scrollIntoView({ behavior: 'smooth', block: 'center' });
                    }, 300);
                }
            });
        });

        // TOC search filter
        if (tocSearch) {
            tocSearch.addEventListener('input', (e) => {
                const q = e.target.value.toLowerCase().trim();
                const activeContent = contentList.classList.contains('hidden') ? contentGrid : contentList;
                activeContent.querySelectorAll('.toc-art-btn').forEach(btn => {
                    const matches = !q || btn.title?.toLowerCase().includes(q) || btn.textContent.toLowerCase().includes(q);
                    btn.style.display = matches ? '' : 'none';
                });
            });
            tocSearch.addEventListener('click', (e) => e.stopPropagation());
        }

        let tocOpen = false;
        const toggleToc = (show) => {
            tocOpen = show;
            if (show) {
                tocPanel.classList.remove('translate-y-full');
                document.body.style.overflow = 'hidden';
            } else {
                tocPanel.classList.add('translate-y-full');
                document.body.style.overflow = '';
            }
        };

        tocBtn.addEventListener('click', () => toggleToc(!tocOpen));
        tocPanel.querySelector('#toc-close-btn')?.addEventListener('click', () => toggleToc(false));

        tocPanel.querySelectorAll('.toc-art-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                toggleToc(false);
                openDetail(btn.dataset.id);
            });
        });

        // ── Fin Tabla de contenidos ────────────────────────────────────────────

        // Theme tag filtering
        tocPanel.querySelectorAll('.theme-tag').forEach(tag => {
            tag.addEventListener('click', () => {
                const theme = tag.dataset.theme;
                const lawSearch = document.getElementById('law-search-input');
                if (lawSearch) {
                    lawSearch.value = theme;
                    lawSearch.dispatchEvent(new Event('input'));
                    lawSearch.scrollIntoView({ behavior: 'smooth', block: 'center' });
                }
            });
        });

        // Also add listeners to the themes cloud above
        document.querySelectorAll('#themes-container .theme-tag').forEach(tag => {
            tag.addEventListener('click', () => {
                const theme = tag.dataset.theme;
                const lawSearch = document.getElementById('law-search-input');
                if (lawSearch) {
                    lawSearch.value = theme;
                    lawSearch.dispatchEvent(new Event('input'));
                    lawSearch.scrollIntoView({ behavior: 'smooth', block: 'center' });
                }
            });
        });

        // Pagination for law articles
        let articlesShown = 20;
        const updateLoadMore = (totalItems) => {
            const container = document.getElementById('load-more-container');
            if (!container) return;
            
            if (articlesShown >= totalItems) {
                container.innerHTML = '';
            } else {
                container.innerHTML = `
                    <button id="btn-load-more-law" class="px-8 py-3 bg-white border border-gray-200 text-gray-600 rounded-full text-xs font-bold hover:border-guinda hover:text-guinda transition-all shadow-sm flex items-center gap-2">
                        Ver más ${noun.many}
                        <span class="text-[10px] opacity-60">(${totalItems - articlesShown} restantes)</span>
                        <svg class="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 9l-7 7-7-7"/></svg>
                    </button>
                `;
                document.getElementById('btn-load-more-law')?.addEventListener('click', () => {
                    articlesShown += 50;
                    const query = document.getElementById('law-search-input')?.value || '';
                    const filtered = query.length > 2 
                        ? currentLawArticles.filter(a => a.texto.toLowerCase().includes(query.toLowerCase()) || a.articulo_label.toLowerCase().includes(query.toLowerCase()))
                        : currentLawArticles;
                    
                    renderLawArticles(filtered.slice(0, articlesShown), query);
                    updateLoadMore(filtered.length);
                });
            }
        };

        // Render initial articles
        renderLawArticles(currentLawArticles.slice(0, articlesShown), '');
        updateLoadMore(currentLawArticles.length);

        // ── Índice lateral: títulos y capítulos, con la sección en lectura resaltada ──
        function buildLawOutline() {
            const outline = document.getElementById('law-outline');
            if (!outline) return;
            const ordered = [...currentLawArticles.filter(a => !relatedDocumentLabel(a)), ...currentLawArticles.filter(a => relatedDocumentLabel(a))];
            const entries = [];
            const sectionOf = new Map();
            let title = null, chapter = null, inTransitorios = false, inRelated = false;
            const push = (level, label, id) => { entries.push({ level, label, id, key: String(entries.length) }); };
            for (const article of ordered) {
                if (relatedDocumentLabel(article)) {
                    if (!inRelated) { inRelated = true; push(1, 'Documentos relacionados', article.id); }
                } else if (article.tipo_articulo === 'transitorio') {
                    if (!inTransitorios) { inTransitorios = true; push(1, 'Transitorios', article.id); }
                } else {
                    if ((article.titulo_nombre || null) !== title) { title = article.titulo_nombre || null; chapter = null; if (title) push(1, title, article.id); }
                    if ((article.capitulo_nombre || null) !== chapter) { chapter = article.capitulo_nombre || null; if (chapter) push(title ? 2 : 1, chapter, article.id); }
                }
                if (entries.length) sectionOf.set(article.id, entries.at(-1).key);
            }
            // Instruments without titles or chapters get a plain article list instead.
            if (entries.length < 2) {
                entries.length = 0;
                ordered.slice(0, 120).forEach(article => { push(1, article.articulo_label, article.id); sectionOf.set(article.id, entries.at(-1).key); });
            }
            // LawTree of the design system: each título folds its capítulos, numeral in mono guinda, chapter count.
            const label = entry => {
                const { num, name } = splitHeading(String(entry.label).replace(/\s+[—–-]\s+/, ' '));
                return `${num ? `<strong>${escapeHtml(num)}</strong>` : ''}<span>${escapeHtml(name || num)}</span>`;
            };
            const item = (entry, count = 0) => `<button class="lr-outline-item lr-level-${entry.level}" data-outline-id="${escapeHtml(entry.id)}" data-outline-key="${entry.key}">${label(entry)}${count ? `<em class="lr-tree-count" aria-label="${count} capítulos">${count}</em>` : ''}</button>`;
            const nodes = [];
            entries.forEach(entry => { if (entry.level === 1 || !nodes.length) nodes.push({ head: entry, children: [] }); else nodes.at(-1).children.push(entry); });
            const CHEVRON = '<svg class="bux-icon" width="14" height="14" viewBox="0 0 24 24" aria-hidden="true"><path d="m9 6 6 6-6 6"/></svg>';
            outline.innerHTML = nodes.map(({ head, children }, index) => children.length
                ? `<div class="lr-tree-node${index === 0 ? ' is-open' : ''}" data-tree-node>
                    <div class="lr-tree-row"><button type="button" class="lr-tree-toggle" data-outline-toggle aria-expanded="${index === 0}" aria-label="Capítulos de ${escapeHtml(head.label)}">${CHEVRON}</button>${item(head, children.length)}</div>
                    <div class="lr-tree-children">${children.map(child => item(child)).join('')}</div>
                </div>`
                : `<div class="lr-tree-node is-leaf" data-tree-node><div class="lr-tree-row">${item(head)}</div></div>`).join('');
            const openNode = (node, open) => {
                node.classList.toggle('is-open', open);
                node.querySelector('[data-outline-toggle]')?.setAttribute('aria-expanded', String(open));
            };
            const goToArticle = id => {
                const lawSearch = document.getElementById('law-search-input');
                if (lawSearch?.value) { lawSearch.value = ''; lawSearch.dispatchEvent(new Event('input')); }
                const index = ordered.findIndex(article => article.id === id);
                if (index >= articlesShown) {
                    articlesShown = index + 20;
                    renderLawArticles(currentLawArticles.slice(0, articlesShown), '');
                    updateLoadMore(currentLawArticles.length);
                }
                const card = document.querySelector(`#law-articles-list .result-item[data-id="${CSS.escape(id)}"]`);
                if (!card) return;
                card.scrollIntoView({ behavior: 'smooth', block: 'start' });
                card.classList.remove('lr-flash'); void card.offsetWidth; card.classList.add('lr-flash');
            };
            outline.onclick = event => {
                const toggle = event.target.closest('[data-outline-toggle]');
                if (toggle) { const node = toggle.closest('[data-tree-node]'); openNode(node, !node.classList.contains('is-open')); return; }
                const button = event.target.closest('[data-outline-id]');
                if (button) goToArticle(button.dataset.outlineId);
            };
            // With an article open, choosing another one opens it directly.
            const pickArticle = id => { if (document.body.classList.contains('reader-modal-open')) openDetail(id); else goToArticle(id); };
            const picker = document.getElementById('law-picker');
            if (picker) {
                picker.innerHTML = articlePickerHtml(ordered, { indexLabel: article => indexLabel(article).short });
                initArticlePicker(picker, pickArticle);
                picker.closest('.lr-outline').querySelector('.lr-idx-tabs').onclick = event => {
                    const tab = event.target.closest('[data-idx-tab]');
                    if (!tab) return;
                    tab.parentElement.querySelectorAll('[data-idx-tab]').forEach(other => other.setAttribute('aria-selected', String(other === tab)));
                    picker.hidden = tab.dataset.idxTab !== 'articulos';
                    outline.hidden = tab.dataset.idxTab !== 'capitulos';
                };
            }
            docPicker = () => openPickerSheet(ordered, pickArticle, { indexLabel: article => indexLabel(article).short, chaptersHtml: entries.length > 1 ? outline.innerHTML : '' });
            document.body.classList.add('has-doc-picker');

            // Como libro: the same articles on pages; coming back continues on the same article.
            const bookHost = document.getElementById('law-book');
            const reading = bookHost?.parentElement.querySelector('.lr-reading');
            const showReadMode = mode => {
                bookHost.parentElement.querySelectorAll('[data-read-mode]').forEach(button => button.setAttribute('aria-pressed', String(button.dataset.readMode === mode)));
                bookHost.hidden = mode !== 'libro';
                reading.hidden = mode === 'libro';
            };
            const leaveBook = articleId => {
                lawBookView?.destroy();
                lawBookView = null;
                if (location.hash.includes('?libro')) history.replaceState(null, '', `${location.pathname}${location.hash.split('?')[0]}`);
                showReadMode('articulo');
                if (articleId) goToArticle(articleId);
            };
            const bookAction = async (action, id) => {
                if (action === 'guardar') { toggleFavorite(id); return; }
                leaveBook(id);
                await openDetail(id);
                if (action === 'original') document.querySelector('[data-reader-mode="original"]')?.click();
                else if (action === 'cita') document.getElementById('cite-btn')?.click();
                else if (action === 'copiar') document.getElementById('copy-btn')?.click();
                else if (action === 'compartir') document.getElementById('share-btn')?.click();
                else if (action === 'fijar') document.getElementById('modal-pin-btn')?.click();
            };
            bookHost?.parentElement.querySelector('.lr-modo')?.addEventListener('click', event => {
                const mode = event.target.closest('[data-read-mode]')?.dataset.readMode;
                if (!mode) return;
                if (mode === 'articulo') { leaveBook(lawBookView?.currentArticle()); return; }
                if (lawBookView) return;
                showReadMode('libro');
                lawBookView = renderBookView(bookHost, {
                    law,
                    articles: ordered.map(article => ({ id: article.id, label: article.articulo_label, titulo: article.titulo_nombre, capitulo: article.capitulo_nombre, texto: article.texto, badge: relatedDocumentLabel(article) || (isGuide(article) ? 'Guía de trámite' : '') })),
                    pickerArticles: ordered,
                    indexLabel: article => indexLabel(article).short,
                    onArticleAction: bookAction,
                    onExit: leaveBook,
                    notify: message => showToast(message, '!'),
                    getShareUrl: articleId => bookLink(lawShareUrl(law), articleId),
                    initialArticle: book?.articleId ?? null,
                });
            });
            if (book) bookHost?.parentElement.querySelector('[data-read-mode="libro"]')?.click();
            lawOutlineSync = () => {
                lawOutlineObserver?.disconnect();
                if (typeof IntersectionObserver !== 'function') return;
                lawOutlineObserver = new IntersectionObserver(items => {
                    const visible = items.filter(item => item.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top)[0];
                    if (!visible) return;
                    const key = sectionOf.get(visible.target.dataset.id);
                    outline.querySelectorAll('.lr-outline-item').forEach(item => item.classList.toggle('is-active', item.dataset.outlineKey === key));
                    const active = outline.querySelector('.is-active');
                    const node = active?.closest('[data-tree-node]');
                    if (node && !node.classList.contains('is-open')) openNode(node, true);
                    if (active && outline.scrollHeight > outline.clientHeight) active.scrollIntoView({ block: 'nearest' });
                }, { rootMargin: '-90px 0px -65% 0px' });
                document.querySelectorAll('#law-articles-list .result-item').forEach(card => lawOutlineObserver.observe(card));
            };
            lawOutlineSync();
        }

        // Update pagination on search
        const lawSearchInput = document.getElementById('law-search-input');
        if (lawSearchInput) {
            lawSearchInput.addEventListener('input', (e) => {
                const query = e.target.value.toLowerCase().trim();
                let filtered = currentLawArticles;

                if (query.length > 2) {
                    filtered = currentLawArticles.filter(a =>
                        a.texto.toLowerCase().includes(query) ||
                        a.articulo_label.toLowerCase().includes(query) ||
                        (a.titulo_nombre && a.titulo_nombre.toLowerCase().includes(query)) ||
                        (a.capitulo_nombre && a.capitulo_nombre.toLowerCase().includes(query))
                    );
                }

                articlesShown = 50; // Reset shown count on new search
                renderLawArticles(filtered.slice(0, articlesShown), query);
                updateLoadMore(filtered.length);
            });
        }

        buildLawOutline();

        readerControls.sync();

        // Law share button wiring
        const lawShareBtn = document.getElementById('law-share-btn');
        const lawShareMenu = document.getElementById('law-share-menu');
        const lawShareTextBtn = document.getElementById('law-share-text-btn');
        const lawShareLinkBtn = document.getElementById('law-share-link-btn');

        if (lawShareBtn && lawShareMenu) {
            lawShareBtn.addEventListener('click', (e) => {
                e.stopPropagation();
                lawShareMenu.classList.toggle('hidden');
                // On phones the button can sit near either edge; keep the whole menu on screen.
                lawShareMenu.style.translate = '';
                if (!lawShareMenu.classList.contains('hidden')) {
                    const { left, right } = lawShareMenu.getBoundingClientRect();
                    const shift = Math.max(8 - left, 0) - Math.max(right - (window.innerWidth - 8), 0);
                    if (shift) lawShareMenu.style.translate = `${Math.round(shift)}px 0`;
                }
            });
            document.addEventListener('click', function hideLawShareMenu(e) {
                if (!e.target.closest('#law-share-wrapper')) {
                    lawShareMenu.classList.add('hidden');
                    document.removeEventListener('click', hideLawShareMenu);
                }
            });
        }

        // Law share platform buttons
        const lawShareActions = {
            'law-share-whatsapp-btn': () => shareLawVia(law, 'whatsapp'),
            'law-share-telegram-btn': () => shareLawVia(law, 'telegram'),
            'law-share-twitter-btn': () => shareLawVia(law, 'twitter'),
            'law-share-email-btn': () => shareLawVia(law, 'email'),
            'law-share-link-btn': () => {
                const url = lawShareUrl(law);
                navigator.clipboard.writeText(url).then(() => showToast('¡Enlace copiado!', '🔗', 'bg-blue-600'));
            }
        };
        Object.entries(lawShareActions).forEach(([id, action]) => {
            document.getElementById(id)?.addEventListener('click', () => {
                lawShareMenu?.classList.add('hidden');
                action();
            });
        });

        // Print / PDF
        document.getElementById('print-btn')?.addEventListener('click', () => window.print());

        const presentBtn = document.getElementById('present-law-btn');
        presentBtn?.addEventListener('click', async () => {
            const label = presentBtn.querySelector('.present-label');
            const originalLabel = label?.textContent || 'Presentar';
            try {
                presentBtn.disabled = true;
                if (label) label.textContent = 'Abriendo...';
                const { openLawPresentationDeck } = await loadPresentation();
                openLawPresentationDeck(law, currentLawArticles, dbThemes);
            } catch (error) {
                console.error('[Presentation] Error:', error);
                showToast(error.message || 'No se pudo generar la presentación', '!', 'bg-gray-800');
            } finally {
                presentBtn.disabled = false;
                if (label) label.textContent = originalLabel;
            }
        });

        // Breadcrumb listeners
        document.getElementById('crumb-inicio')?.addEventListener('click', () => showLandingView());
        document.getElementById('crumb-resultados')?.addEventListener('click', () => {
            if (history.state?.searchOrigin) return history.back();
            // Closing a nested article may have pushed another law entry.
            setHash('#buscar', { searchResults: fromSearch });
            restoreResults(fromSearch);
        });
        // Back to where the document was opened: the filtered list, or the shelf.
        document.getElementById('crumb-categoria')?.addEventListener('click', () => (acervoReturnFocusId ? showLawsView() : showAcervo()));
        lawDetailContainer.querySelectorAll('[data-open-article]').forEach(button => button.addEventListener('click', () => {
            currentModalList = [...currentLawArticles.filter(article => !relatedDocumentLabel(article)), ...currentLawArticles.filter(article => relatedDocumentLabel(article))];
            openDetail(button.dataset.openArticle);
        }));

        // Theme Filter Listeners
        document.querySelectorAll('.theme-filter-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const theme = e.target.dataset.theme;
                const searchInput = document.getElementById('law-search-input');
                if (searchInput) {
                    searchInput.value = theme;
                    searchInput.dispatchEvent(new Event('input'));
                }
            });
        });
    }

    function renderLawStructureChart(articles, themes = [], law = null) {
        const chartContainer = document.getElementById('law-structure-chart');
        if (!chartContainer) return;

        if (!window.d3) {
            chartContainer.innerHTML = '<div class="flex items-center justify-center h-full text-xs text-gray-400">&nbsp;</div>';
            setTimeout(() => renderLawStructureChart(articles, themes, law), 1000);
            return;
        }

        chartContainer.innerHTML = '';

        if (!articles || articles.length === 0) {
            chartContainer.innerHTML = '<div class="flex items-center justify-center h-full text-xs text-gray-400">No hay datos para visualizar</div>';
            return;
        }

        // Use themes from DB if available, otherwise fallback to article fields
        let data;
        if (isJudgment(law)) {
            // A ruling has no titles or chapters: its official apartados and its decision points.
            const resolutivos = articles.filter(a => indexLabel(a).kind === 'resolutivo').length;
            data = [{ name: 'Apartados', value: articles.length - resolutivos, color: '#6b7280' }];
            if (resolutivos) data.push({ name: 'Puntos resolutivos', value: resolutivos, color: '#7A1C3A' });
        } else if (themes && themes.length > 0) {
            // Count themes by nivel
            const titulos = themes.filter(t => t.nivel === 'titulo');
            const capitulos = themes.filter(t => t.nivel === 'capitulo');
            const secciones = themes.filter(t => t.nivel === 'seccion');
            const transitorios = articles.filter(a => a.articulo_label?.toLowerCase().includes('transitorio')).length;
            const ordinarios = articles.length - transitorios;

            data = [];
            if (titulos.length > 0) data.push({ name: `Títulos`, value: titulos.length, color: '#7A1C3A' });
            if (capitulos.length > 0) data.push({ name: `Capítulos`, value: capitulos.length, color: '#2563eb' });
            if (secciones.length > 0) data.push({ name: `Secciones`, value: secciones.length, color: '#059669' });
            data.push({ name: `Artículos`, value: ordinarios, color: '#6b7280' });
            if (transitorios > 0) data.push({ name: `Transitorios`, value: transitorios, color: '#d97706' });
        } else {
            const dataMap = {};
            articles.forEach(a => {
                const tipo = a.articulo_label?.toLowerCase().includes('transitorio') ? 'Transitorios' :
                             a.tipo_articulo === 'preambulo' ? 'Preámbulo' : 'Artículos';
                dataMap[tipo] = (dataMap[tipo] || 0) + 1;
            });
            data = Object.entries(dataMap)
                .map(([name, value]) => ({ name, value }))
                .sort((a, b) => b.value - a.value);
        }

        if (data.length === 0) {
            chartContainer.innerHTML = '<div class="flex items-center justify-center h-full text-xs text-gray-400">Datos insuficientes</div>';
            return;
        }

        const margin = { top: 10, right: 30, bottom: 20, left: 220 }; // Increased left margin for long titles
        const width = chartContainer.clientWidth;
        // Dynamic height based on data
        const barHeight = 35; // Thicker bars
        const height = Math.max(chartContainer.clientHeight, data.length * barHeight + margin.top + margin.bottom);

        // Clear previous SVG if any
        d3.select(chartContainer).select("svg").remove();

        const svg = d3.select(chartContainer)
            .append("svg")
            .attr("width", "100%")
            .attr("height", height)
            .attr("viewBox", [0, 0, width, height])
            .attr("style", "max-width: 100%; height: auto; font: 11px sans-serif;"); // Slightly larger font

        const x = d3.scaleLinear()
            .domain([0, d3.max(data, d => d.value)])
            .range([margin.left, width - margin.right]);

        const y = d3.scaleBand()
            .domain(data.map(d => d.name))
            .rangeRound([margin.top, height - margin.bottom])
            .padding(0.3);

        // Clean up any existing tooltips
        d3.selectAll(".d3-tooltip").remove();

        const tooltip = d3.select("body").append("div")
            .attr("class", "d3-tooltip absolute bg-surface-inverse/90 backdrop-blur text-ink-inverse text-[10px] rounded-lg py-1.5 px-3 pointer-events-none opacity-0 transition-opacity z-50 shadow-xl border border-gray-700")
            .style("display", "none");

        svg.append("g")
            .style("fill", "var(--brand)")
            .selectAll("rect")
            .data(data)
            .join("rect")
            .attr("x", x(0))
            .attr("y", d => y(d.name))
            .attr("width", d => Math.max(0, x(d.value) - x(0)))
            .attr("height", y.bandwidth())
            .attr("rx", 4)
            .on("mouseover", (event, d) => {
                d3.select(event.target).style("fill", "var(--brand-hover)");
                tooltip.style("opacity", "1").style("display", "block").text(isJudgment(law) ? `${d.name}: ${d.value}` : `${d.name}: ${d.value} artículos`);
            })
            .on("mousemove", (event) => {
                tooltip.style("left", (event.pageX + 10) + "px").style("top", (event.pageY - 10) + "px");
            })
            .on("mouseout", (event) => {
                d3.select(event.target).style("fill", null);
                tooltip.style("opacity", "0").style("display", "none");
            });

        svg.append("g")
            .attr("fill", "black")
            .attr("text-anchor", "start")
            .attr("font-size", "10px")
            .selectAll("text")
            .data(data)
            .join("text")
            .attr("x", d => x(d.value) + 4)
            .attr("y", d => y(d.name) + y.bandwidth() / 2)
            .attr("dy", "0.35em")
            .text(d => d.value);

        // Y Axis with labels
        svg.append("g")
            .call(d3.axisLeft(y).tickSize(0))
            .attr("transform", `translate(${margin.left},0)`)
            .call(g => g.select(".domain").remove())
            .call(g => g.selectAll("text")
                .attr("fill", "#4B5563")
                .attr("font-weight", "500")
                .style("text-anchor", "end")
                .attr("dx", "-6")
            );
    }

    function renderLawArticles(articles, highlightQuery) {
        const list = document.getElementById('law-articles-list');
        if (!list) return;

        if (articles.length === 0) {
            list.innerHTML = emptyState({ title: `Sin ${currentLawNoun.many} que coincidan`, body: 'Prueba con otra palabra o con el número del artículo.' });
            return;
        }

        const primary = articles.filter(item => !relatedDocumentLabel(item));
        const related = articles.filter(item => relatedDocumentLabel(item));
        // Card pagination must not truncate navigation through the instrument.
        const navigationQuery = (highlightQuery || '').toLowerCase().trim();
        const navigationArticles = navigationQuery.length > 2
            ? currentLawArticles.filter(item => [item.texto, item.articulo_label, item.titulo_nombre, item.capitulo_nombre].some(value => value?.toLowerCase().includes(navigationQuery)))
            : currentLawArticles;
        currentModalList = [...navigationArticles.filter(item => !relatedDocumentLabel(item)), ...navigationArticles.filter(item => relatedDocumentLabel(item))];

        const renderCard = item => {
            const relatedLabel = relatedDocumentLabel(item);
            // An article with a table previews as HTML, so the table reads as a table in the card.
            const tablePreview = /<table\b/i.test(item.texto || '') ? articlePreviewHtml(item.texto) : null;
            const highlightedText = tablePreview ? null : highlightText(getTextPreview(item.texto, 900), highlightQuery);
            // A table preview is clipped to the card height, so it always offers the full article.
            const longText = tablePreview ? true : getTextPreview(item.texto, 100000).length > 900;
            const hasNote = !!getNote(item.id);
            const { loggedIn, fav: isFav, title: favTitle } = getFavoriteUiState(item.id);
            const bookmarkIcon = isFav
                ? `<svg class="w-3.5 h-3.5 text-guinda" fill="currentColor" viewBox="0 0 24 24"><path d="M5 5a2 2 0 012-2h10a2 2 0 012 2v16l-7-3.5L5 21V5z"></path></svg>`
                : (!loggedIn
                    ? `<span class="w-6 h-6 rounded-full bg-white border border-guinda/20 text-guinda flex items-center justify-center shadow-sm"><svg class="w-3 h-3" fill="currentColor" viewBox="0 0 20 20"><path fill-rule="evenodd" d="M10 2a4 4 0 00-4 4v2H5a1 1 0 00-1 1v5a2 2 0 002 2h8a2 2 0 002-2V9a1 1 0 00-1-1h-1V6a4 4 0 00-4-4zm-2 6V6a2 2 0 114 0v2H8z" clip-rule="evenodd"></path></svg></span>`
                    : `<svg class="w-3.5 h-3.5 text-gray-300" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 5a2 2 0 012-2h10a2 2 0 012 2v16l-7-3.5L5 21V5z"></path></svg>`);
            const isSelected = compareSelection.includes(item.id);

            const path = [item.titulo_nombre, item.capitulo_nombre].filter(Boolean).join(' · ');
            // Same anatomy as a search result (search.css .sr-item): collection stripe, acronym, display title.
            return `
            <div class="relative result-item lr-art${isSelected ? ' is-selected' : ''}${relatedLabel ? ' related-document-card' : ''}${isGuide(item) ? ' guide-card' : ''}" data-id="${item.id}" data-category="${currentLawCard.group}">
                ${relatedLabel ? `<div class="related-document-badge-row"><span class="related-document-badge">${relatedLabel}</span></div>` : ''}
                ${isGuide(item) ? '<div class="related-document-badge-row"><span class="guide-badge">Guía de consulta · no es texto oficial</span></div>' : ''}
                <div class="lr-art-top">
                    ${currentLawCard.sigla ? `<span class="lr-art-sigla">${escapeHtml(currentLawCard.sigla)}</span>` : ''}
                    ${path ? `<span class="lr-art-path" title="${escapeHtml(path)}">${escapeHtml(path)}</span>` : ''}
                    ${hasNote ? '<span class="lr-art-note" title="Tiene nota">Nota</span>' : ''}
                </div>
                <h3 class="lr-art-title"><span class="lr-card-label">${item.articulo_label}</span></h3>
                ${tablePreview ? `<div class="reader-preview lr-card-preview">${highlightHtml(tablePreview.html, highlightQuery)}</div>` : `<p class="reader-preview">${highlightedText}</p>`}${longText ? '<span class="lr-read-more">Seguir leyendo →</span>' : ''}
                <div class="lr-card-actions">
                    ${pinButtonHtml(item.id)}
                    <button type="button" class="compare-card-btn lr-card-action${isSelected ? ' is-on' : ''}" data-id="${item.id}" aria-pressed="${isSelected}" ${!isSelected && compareSelection.length >= 2 ? 'disabled title="Ya elegiste dos artículos para comparar"' : 'title="Compara este artículo con otro, lado a lado"'}>
                        <svg aria-hidden="true" width="15" height="15" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 17V7m0 10a2 2 0 01-2 2H5a2 2 0 01-2-2V7a2 2 0 012-2h2a2 2 0 012 2m0 10a2 2 0 002 2h2a2 2 0 002-2M9 7a2 2 0 012-2h2a2 2 0 012 2m0 10V7"/></svg>
                        <span>${isSelected ? 'En comparación' : 'Comparar'}</span>
                    </button>
                    <button type="button" class="bookmark-card-btn lr-card-action${isFav ? ' is-on' : ''}" data-id="${item.id}" title="${favTitle}" aria-pressed="${isFav}">${bookmarkIcon}<span>${isFav ? 'Guardado' : 'Guardar'}</span></button>
                </div>
            </div>
            `;
        };
        list.innerHTML = primary.map(renderCard).join('') + (related.length ? `
            <section class="related-documents" aria-labelledby="related-documents-title">
                <div class="related-documents-intro">
                    <h2 id="related-documents-title" class="related-documents-title">Documentos relacionados</h2>
                    <p class="related-documents-description">Anexos, notas y otros documentos que vienen con esta ley. Aparecen aparte del texto principal.</p>
                </div>
                <div class="space-y-4">${related.map(renderCard).join('')}</div>
            </section>
        ` : '');

        lawOutlineSync?.();
        markScrollableTables(list);
        document.querySelectorAll('#law-articles-list .result-item').forEach(el => {
            el.addEventListener('click', (e) => {
                if (e.target.closest('.bookmark-card-btn') || e.target.closest('.compare-card-btn')) return;
                openDetail(el.dataset.id);
            });
        });
        document.querySelectorAll('#law-articles-list .bookmark-card-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                e.stopPropagation();
                const lawSearchInput = document.getElementById('law-search-input');
                if (!toggleFavorite(btn.dataset.id)) return;
                const q = lawSearchInput ? lawSearchInput.value.toLowerCase().trim() : '';
                renderLawArticles(currentLawArticles.slice(0, 50), q);
            });
        });
        document.querySelectorAll('#law-articles-list .compare-card-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                e.stopPropagation();
                const id = btn.dataset.id;
                const idx = compareSelection.indexOf(id);
                if (idx >= 0) {
                    compareSelection.splice(idx, 1);
                } else if (compareSelection.length < 2) {
                    compareSelection.push(id);
                }
                updateCompareBar();
                const q = document.getElementById('law-search-input')?.value.toLowerCase().trim() || '';
                renderLawArticles(currentLawArticles.slice(0, 50), q);
            });
        });
    }

    function getRelevanceBadge(score, maxScore) {
        const ratio = maxScore > 0 ? score / maxScore : 0;
        if (ratio >= 0.6) return `<span class="text-[9px] font-bold text-guinda bg-guinda/10 px-1.5 py-0.5 rounded-full">Alta</span>`;
        if (ratio >= 0.25) return `<span class="text-[9px] font-bold text-amber-600 bg-amber-50 px-1.5 py-0.5 rounded-full">Media</span>`;
        return `<span class="text-[9px] font-bold text-gray-400 bg-gray-50 px-1.5 py-0.5 rounded-full">Baja</span>`;
    }

    // Search History Helpers
    function setHistory(list) {
        searchHistory = list.slice(0, 10);
        try { localStorage.setItem(HISTORY_KEY, JSON.stringify(searchHistory)); } catch { /* private mode */ }
    }

    function saveToHistory(query) {
        setHistory([query, ...getHistory().filter(q => q !== query)]);
    }

    function getHistory() {
        return searchHistory;
    }

    // Quick Filters
    if (quickFilters) {
        quickFilters.addEventListener('click', (e) => {
            const example = e.target.closest('button');
            if (example) {
                searchInput.value = example.dataset.query || example.textContent;
                searchInput.dispatchEvent(new Event('input'));
            }
        });
    }

    // ── Autocomplete helpers ───────────────────────────────────────────────────
    function normalizeText(str) {
        return str.toLowerCase()
            .normalize('NFD')
            .replace(/[\u0300-\u036f]/g, '');
    }

    function highlightMatch(text, query) {
        const normText = normalizeText(text);
        const normQuery = normalizeText(query);
        const idx = normText.indexOf(normQuery);
        if (idx === -1) return escapeHtml(text);
        return escapeHtml(text.slice(0, idx))
            + `<mark>${escapeHtml(text.slice(idx, idx + query.length))}</mark>`
            + escapeHtml(text.slice(idx + query.length));
    }

    // ArticleReader: a paragraph that opens with a roman fraction ("I. ...") becomes a row with the
    // numeral in its own mono column. Works on plain-text and reviewed-HTML articles alike.
    const FRACTION = /^\s*([IVXL]{1,7})\.\s+/;
    function decorateFractions(root) {
        root?.querySelectorAll('p').forEach(p => {
            const first = p.firstChild;
            if (first?.nodeType !== Node.TEXT_NODE || p.closest('table')) return;
            const match = first.textContent.match(FRACTION);
            if (!match) return;
            first.textContent = first.textContent.slice(match[0].length);
            const body = document.createElement('span');
            body.append(...p.childNodes);
            const numeral = document.createElement('span');
            numeral.className = 'bux-frac__n';
            numeral.textContent = match[1];
            p.className = 'bux-frac';
            p.append(numeral, body);
        });
    }

    function escapeHtml(str) {
        return str.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
    }

    // ── Search Input Listener ─────────────────────────────────────────────────
    if (searchInput) {
        // Autocomplete Container
        const autocompleteContainer = document.createElement('div');
        autocompleteContainer.id = 'autocomplete-results';
        // SearchSuggest of the design system: grouped suggestions under the search bar.
        autocompleteContainer.className = 'bux-menu sr-suggest hidden';
        autocompleteContainer.setAttribute('role', 'listbox');
        autocompleteContainer.setAttribute('aria-label', 'Sugerencias');
        searchInput.parentNode.appendChild(autocompleteContainer);

        // Keyboard navigation state
        let activeIndex = -1;

        function getNavigableItems() {
            return Array.from(autocompleteContainer.querySelectorAll('[data-navigable]'));
        }

        function setActiveItem(index) {
            const items = getNavigableItems();
            items.forEach((el, i) => {
                el.classList.toggle('is-active', i === index);
                el.setAttribute('aria-selected', i === index ? 'true' : 'false');
            });
            activeIndex = index;
            if (items[index]) items[index].scrollIntoView({ block: 'nearest' });
        }

    function closeAutocomplete() {
        autocompleteContainer.classList.add('hidden');
        activeIndex = -1;
    }

    function getAutocompleteArticlePool() {
        if (currentLawArticles.length > 0) return currentLawArticles;
        if (currentSearchResults.length > 0) return currentSearchResults;
        return [];
    }

        // Hide on click outside
        document.addEventListener('click', (e) => {
            if (!searchInput.contains(e.target) && !autocompleteContainer.contains(e.target)) {
                closeAutocomplete();
            }
        });

        // Keyboard navigation
        searchInput.addEventListener('keydown', (e) => {
            if (autocompleteContainer.classList.contains('hidden')) return;
            const items = getNavigableItems();
            if (e.key === 'ArrowDown') {
                e.preventDefault();
                setActiveItem(Math.min(activeIndex + 1, items.length - 1));
            } else if (e.key === 'ArrowUp') {
                e.preventDefault();
                setActiveItem(Math.max(activeIndex - 1, -1));
                if (activeIndex === -1) items.forEach(el => el.classList.remove('is-active'));
            } else if (e.key === 'Enter' && activeIndex >= 0) {
                e.preventDefault();
                items[activeIndex]?.click();
            } else if (e.key === 'Enter') {
                closeAutocomplete(); // the search itself already runs as the user types
            } else if (e.key === 'Escape') {
                closeAutocomplete();
            }
        });

        // Render autocomplete dropdown
        function renderAutocomplete(query) {
            activeIndex = -1;
            const sections = [];

            if (!query) {
                // Show recent history
                const history = getHistory();
                if (history.length === 0) { closeAutocomplete(); return; }
                sections.push({
                    label: 'Búsquedas recientes',
                    extra: `<button type="button" id="clear-all-history" class="sr-suggest-clear">Borrar todo</button>`,
                    items: history.slice(0, 7).map(q => ({
                        html: `<svg class="bux-icon" width="16" height="16" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/></svg>
                            <span class="sr-suggest-main">${escapeHtml(q)}</span>
                            <button type="button" class="remove-history-item" data-query="${escapeHtml(q)}" aria-label="Quitar ${escapeHtml(q)} del historial">×</button>`,
                        attrs: `data-navigable role="option" data-query="${escapeHtml(q)}" class="bux-menu__item history-item"`,
                    }))
                });
            } else {
                // The whole archive comes first: it is what a term search means.
                sections.push({
                    label: 'Buscar',
                    items: [{
                        html: `<svg class="bux-icon" width="16" height="16" viewBox="0 0 24 24" aria-hidden="true"><circle cx="10.8" cy="10.8" r="6.8"/><path d="m16 16 4.5 4.5"/></svg>
                            <span class="sr-suggest-main">Buscar «${escapeHtml(query)}» en todo el acervo</span>`,
                        attrs: `data-navigable role="option" data-query="${escapeHtml(query)}" class="bux-menu__item history-item"`,
                    }],
                });
                // Law-level suggestions
                const lawMatches = cachedSummaries
                    .filter(s => normalizeText(s.titulo).includes(normalizeText(query)))
                    .slice(0, 4);

                if (lawMatches.length > 0) {
                    sections.push({
                        label: 'Documentos',
                        items: lawMatches.map(s => ({
                            html: `<svg class="bux-icon" width="16" height="16" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 6.5C10 5 7 4.5 4 5v14c3-.5 6 0 8 1.5 2-1.5 5-2 8-1.5V5c-3-.5-6 0-8 1.5Z"/><path d="M12 6.5V20"/></svg>
                                <span class="sr-suggest-main">${highlightMatch(s.titulo, query)}</span>
                                ${s.siglas ? `<span class="sr-suggest-meta">${escapeHtml(s.siglas)}</span>` : ''}`,
                            attrs: `data-navigable role="option" data-law-title="${escapeHtml(s.titulo)}" class="bux-menu__item suggestion-law"`,
                        }))
                    });
                }

                // In Supabase mode there is no full in-memory corpus.
                // Restrict article suggestions to the currently open law or current results page.
                const allArticles = getAutocompleteArticlePool();
                const normQ = normalizeText(query);
                const artMatches = [];
                for (const art of allArticles) {
                    if (artMatches.length >= 4) break;
                    const label = art.articulo_label || '';
                    const titulo = art.titulo_nombre || '';
                    const capitulo = art.capitulo_nombre || '';
                    const matchField = [label, titulo, capitulo].find(f => f && normalizeText(f).includes(normQ));
                    if (matchField) {
                        artMatches.push({ art, matchField });
                    }
                }

                if (artMatches.length > 0) {
                    sections.push({
                        label: currentLawArticles.length > 0 ? 'Artículos de esta ley' : 'Artículos visibles',
                        items: artMatches.map(({ art, matchField }) => ({
                            html: `<svg class="bux-icon" width="16" height="16" viewBox="0 0 24 24" aria-hidden="true"><path d="M7 3h7l5 5v12a1 1 0 0 1-1 1H7a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1Z"/><path d="M14 3v5h5"/></svg>
                                <span class="sr-suggest-main">${highlightMatch(matchField, query)}<small>${escapeHtml(art.ley_origen || '')}</small></span>
                                ${art.siglas_ley ? `<span class="sr-suggest-meta">${escapeHtml(art.siglas_ley)}</span>` : ''}`,
                            attrs: `data-navigable role="option" data-article-id="${escapeHtml(art.id)}" class="bux-menu__item suggestion-article"`,
                        }))
                    });
                }
            }

            if (sections.length === 0) { closeAutocomplete(); return; }

            // Groups with an overline title, then the search help (SearchSuggest of the design system).
            autocompleteContainer.innerHTML = sections.map(sec => `
                <div class="sr-suggest-group"><span>${sec.label}</span>${sec.extra || ''}</div>
                ${sec.items.map(it => `<div ${it.attrs}>${it.html}</div>`).join('')}
            `).join('') + `<div class="bux-menu__sep" role="separator"></div>
                <p class="sr-suggest-help"><span><kbd class="bux-kbd">↑↓</kbd> navegar</span><span><kbd class="bux-kbd">↵</kbd> abrir</span><span><kbd class="bux-kbd">"…"</kbd> frase exacta</span><span><kbd class="bux-kbd">-palabra</kbd> excluir</span></p>`;

            autocompleteContainer.classList.remove('hidden');

            // Bind: clear all history
            document.getElementById('clear-all-history')?.addEventListener('click', (e) => {
                e.stopPropagation();
                setHistory([]);
                closeAutocomplete();
            });

            // Bind: history items
            autocompleteContainer.querySelectorAll('.history-item').forEach(item => {
                item.addEventListener('click', (e) => {
                    if (e.target.classList.contains('remove-history-item')) {
                        e.stopPropagation();
                        const q = e.target.dataset.query;
                        setHistory(getHistory().filter(h => h !== q));
                        item.remove();
                        if (autocompleteContainer.querySelectorAll('.history-item').length === 0) closeAutocomplete();
                        return;
                    }
                    searchInput.value = item.dataset.query;
                    searchInput.dispatchEvent(new Event('input'));
                    closeAutocomplete();
                });
            });

            // Bind: law suggestions
            autocompleteContainer.querySelectorAll('.suggestion-law').forEach(item => {
                item.addEventListener('click', () => {
                    const title = item.dataset.lawTitle;
                    const law = cachedSummaries.find(l => l.titulo === title);
                    if (law) {
                        openLawDetail(law);
                        closeAutocomplete();
                        searchInput.value = '';
                    }
                });
            });

            // Bind: article suggestions
            autocompleteContainer.querySelectorAll('.suggestion-article').forEach(item => {
                item.addEventListener('click', () => {
                    const articleId = item.dataset.articleId;
                    if (articleId) {
                        openDetail(articleId);
                        closeAutocomplete();
                        searchInput.value = '';
                    }
                });
            });
        }

        // Show history on focus (empty input)
        searchInput.addEventListener('focus', () => {
            if (searchInput.value.trim().length > 0) return;
            renderAutocomplete('');
        });

        // Prevent document click handler from closing autocomplete when user
        // taps/clicks directly on the search input (covers both desktop and mobile).
        searchInput.addEventListener('click', (e) => {
            e.stopPropagation();
            if (!searchInput.value.trim()) {
                renderAutocomplete('');
            }
        });

        searchInput.addEventListener('input', (e) => {
            if (location.hash === '#buscar' && history.state?.searchResults) {
                const state = { ...history.state };
                delete state.searchResults;
                history.replaceState(state, '');
            }
            const query = e.target.value.trim();
            cancelPendingSearch();
            releaseAcervo();

            if (query.length > 2) {
                showSearchResultsView();

                // Autocomplete suggestions
                renderAutocomplete(query);

                // Debounced search
                clearTimeout(searchDebounceTimer);
                searchDebounceTimer = setTimeout(async () => {
                    currentSearchQuery = query;
                    currentPage = 1;
                    currentFilters = { type: 'all', law: 'all', artNum: '' };
                    saveToHistory(query);
                    await renderResults();
                }, 250);

            } else if (query.length === 0) {
                // Reset to "Hero Mode"
                destroyTOC();
                if (lawDetailContainer) lawDetailContainer.classList.add('hidden', 'opacity-0');
                heroSection.classList.remove('hidden');
                quickFilters.classList.remove('hidden');
                statsMinimal.classList.remove('hidden');

                mainContainer.classList.add('justify-center', 'pt-24');
                mainContainer.classList.remove('pt-8');

                resultsContainer.classList.add('hidden', 'opacity-0');
                resultsContainer.innerHTML = '';

                // Remove sibling pagination/filters (not children of resultsContainer)
                document.querySelector('.pagination-nav')?.remove();
                document.getElementById('search-filters')?.remove();

                // Reset search state
                currentPage = 1;
                currentSearchResults = [];
                currentSearchQuery = '';

                // Mostrar historial si existe, en lugar de cerrar el autocomplete
                renderAutocomplete('');
            }
        });
    }



    // ── Favorites helpers (Supabase only) ──────────────────────────────────────
    function getFavorites() {
        if (!isLoggedIn() || dbFavoritesSet === null) return [];
        return [...dbFavoritesSet];
    }
    function isFavorite(id) {
        if (!isLoggedIn() || dbFavoritesSet === null) return false;
        return dbFavoritesSet.has(id);
    }
    function toggleFavorite(id) {
        if (!isLoggedIn()) {
            requireAccount('guardar', { reason: 'guardar' });
            return false;
        }
        if (dbFavoritesSet === null) {
            showToast('Espera un momento: estamos cargando tus guardados', '⏳', 'bg-gray-800');
            return false;
        }

        if (dbFavoritesSet.has(id)) {
            dbFavoritesSet.delete(id);
            dbRemoveFavorite(id).catch(e => console.error('[Auth] Error removing favorite:', e));
        } else {
            dbFavoritesSet.add(id);
            dbAddFavorite(id).catch(e => console.error('[Auth] Error adding favorite:', e));
        }
        updateFavoritesBtn();
        return true;
    }
    function updateFavoritesBtn() {
        const count = getFavorites().length;
        const notesCount = Object.keys(getAllNotes()).length;
        document.querySelectorAll('#nav-favorites, #mobile-nav-favorites').forEach(btn => {
            if (!btn) return;
            btn.querySelectorAll('.fav-count').forEach(el => el.textContent = count);
        });
    }

    // ── Notes helpers (Supabase only) ──────────────────────────────────────────
    function getAllNotes() {
        if (!isLoggedIn() || dbNotesMap === null) return {};
        return Object.fromEntries(dbNotesMap);
    }
    function getNote(id) {
        if (!isLoggedIn() || dbNotesMap === null) return '';
        return dbNotesMap.get(id) || '';
    }
    function saveNote(id, text) {
        if (!isLoggedIn()) {
            requireAccount('escribir notas', { reason: 'guardar' });
            return false;
        }
        if (dbNotesMap === null) {
            showToast('Espera un momento: estamos cargando tus notas', '⏳', 'bg-gray-800');
            return false;
        }
        if (text.trim()) dbNotesMap.set(id, text.trim());
        else dbNotesMap.delete(id);
        dbSaveNote(id, text).catch(e => console.error('[Auth] Error saving note:', e));
        return true;
    }
    // ── End Notes/Favorites helpers ───────────────────────────────────────────

    function getFavoriteUiState(id) {
        const loggedIn = isLoggedIn();
        const fav = isFavorite(id);
        return {
            loggedIn,
            fav,
            title: loggedIn
                ? (fav ? 'Quitar de favoritos' : 'Guardar en favoritos')
                : 'Inicia sesión para guardar favoritos',
        };
    }

    // ── Exportar notas y favoritos ─────────────────────────────────────────────
    function exportItemsAsHTML(items, title, includeNotes = false) {
        const today = new Date().toLocaleDateString('es-MX', { day: 'numeric', month: 'long', year: 'numeric' });
        const rows = items.map(item => {
            const note = includeNotes ? getNote(item.id) : '';
            return `
            <div style="margin-bottom:28px;padding-bottom:24px;border-bottom:1px solid #f0f0f0;page-break-inside:avoid;">
                <div style="display:flex;align-items:center;gap:8px;margin-bottom:6px;">
                    <span style="font-size:10px;font-weight:700;color:#9B2247;background:#fdf2f5;padding:2px 8px;border-radius:99px;text-transform:uppercase;letter-spacing:0.08em;">${escapeHtml(item.ley_origen || '')}</span>
                    ${item.titulo_nombre ? `<span style="font-size:10px;color:#6b7280;">${escapeHtml(item.titulo_nombre)}</span>` : ''}
                </div>
                <h3 style="font-size:15px;font-weight:700;color:#111;margin:0 0 8px;">${escapeHtml(item.articulo_label || '')}</h3>
                <p style="font-size:13px;color:#374151;line-height:1.7;margin:0 0 ${note ? '10px' : '0'};">${escapeHtml(getTextPreview(item.texto, 800))}</p>
                ${note ? `<div style="background:#fffbeb;border:1px solid #fde68a;border-radius:8px;padding:10px 12px;margin-top:8px;">
                    <span style="font-size:10px;font-weight:700;color:#92400e;display:block;margin-bottom:4px;">📝 Mi nota</span>
                    <p style="font-size:12px;color:#78350f;margin:0;line-height:1.6;white-space:pre-line;">${escapeHtml(note)}</p>
                </div>` : ''}
            </div>`;
        }).join('');

        const html = `<!DOCTYPE html><html lang="es"><head><meta charset="UTF-8">
        <title>${escapeHtml(title)} — Buscador Jurídico</title>
        <style>
            body{font-family:'Manrope',Arial,sans-serif;max-width:860px;margin:40px auto;padding:0 24px;color:#1f2937;}
            h1{font-size:22px;font-weight:700;color:#9B2247;margin-bottom:4px;}
            .meta{font-size:11px;color:#9ca3af;margin-bottom:32px;padding-bottom:16px;border-bottom:2px solid #f3f4f6;}
            @media print{body{margin:16px;}h1{font-size:18px;}}
        </style></head><body>
        <h1>${title}</h1>
        <div class="meta">Buscador Jurídico · Exportado el ${today} · ${items.length} artículo${items.length !== 1 ? 's' : ''}</div>
        ${rows}
        </body></html>`;

        const blob = new Blob([html], { type: 'text/html;charset=utf-8;' });
        const a = document.createElement('a');
        a.href = URL.createObjectURL(blob);
        a.download = `${title.replace(/\s+/g, '_')}_${today.replace(/\s/g, '-')}.html`;
        a.click();
        URL.revokeObjectURL(a.href);
    }

    // ── Fin Exportar ───────────────────────────────────────────────────────────

    function showFavoritesView(...args) { return withProgress(() => showFavoritesViewNow(...args)); }
    async function showFavoritesViewNow() {
        setActiveNav('nav-favorites');
        setHash(null);
        destroyTOC();
        hideGlobalSearch();
        const favIds = getFavorites();
        heroSection.classList.add('hidden');
        quickFilters.classList.add('hidden');
        statsMinimal.classList.add('hidden');
        if (lawDetailContainer) lawDetailContainer.classList.add('hidden', 'opacity-0');
        document.getElementById('analisis-container')?.classList.add('hidden', 'opacity-0');
        document.getElementById('admin-ingest-container')?.classList.add('hidden', 'opacity-0');
        mainContainer.classList.remove('justify-center', 'pt-24');
        mainContainer.classList.add('pt-8');
        resultsContainer.classList.remove('hidden');
        setTimeout(() => resultsContainer.classList.remove('opacity-0'), 50);

        const existingFilters = document.getElementById('search-filters');
        if (existingFilters) existingFilters.remove();
        // La pagination-nav es sibling de results-container (no hijo), hay que limpiarla explícitamente
        document.querySelector('.pagination-nav')?.remove();

        resultsContainer.innerHTML = skeleton('list', 'Cargando guardados');
        // Favourites and articles with a note live together; the filter separates them.
        const ids = [...new Set([...favIds, ...Object.keys(getAllNotes())])];
        let items = [];
        try { items = await getArticlesByIds(ids); }
        catch (error) { console.error('[Guardados]', error); showToast('No pudimos cargar tus guardados', '!', 'bg-gray-800'); }
        if (activeNavId !== 'nav-favorites') return;
        let filter = 'todos';
        const draw = () => renderFavoritesView(resultsContainer, {
            items: items.filter(item => isFavorite(item.id) || getNote(item.id)),
            summaries: cachedSummaries, favoriteIds: new Set(getFavorites()), getNote, filter, compareIds: compareSelection,
            onOpenArticle: (id, list) => { currentModalList = list; openDetail(id); },
            onRemoveFavorite: id => { if (toggleFavorite(id)) draw(); },
            onToggleCompare: id => {
                const index = compareSelection.indexOf(id);
                if (index >= 0) compareSelection.splice(index, 1);
                else if (compareSelection.length < 2) compareSelection.push(id);
                updateCompareBar(); draw();
            },
            onExport: (format, list) => {
                exportItemsAsHTML(list, 'Mis guardados', true);
                showToast('Descargando documento', '⬇', 'bg-gray-800');
            },
            onFilter: next => { filter = next; draw(); },
            onBrowse: () => showLawsView(),
        });
        draw();
    }

    function updateCompareBar() {
        const rc = document.getElementById('reading-controls');
        let bar = document.getElementById('compare-bar');
        if (compareSelection.length === 0) {
            bar?.remove();
            // Restore reading controls position
            if (rc) { rc.classList.remove('bottom-16'); rc.classList.add('bottom-6'); }
            return;
        }
        if (!bar) {
            bar = document.createElement('div');
            bar.id = 'compare-bar';
            document.body.appendChild(bar);
        }
        // Push desktop reading controls up so they don't overlap the bar
        if (rc) { rc.classList.remove('bottom-6'); rc.classList.add('bottom-16'); }
        bar.className = 'fixed bottom-0 left-0 right-0 z-30 bg-white border-t border-gray-200 shadow-2xl py-3 px-6 flex items-center justify-between';
        bar.innerHTML = `
            <div class="flex items-center gap-3">
                <svg class="w-4 h-4 text-guinda" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 17V7m0 10a2 2 0 01-2 2H5a2 2 0 01-2-2V7a2 2 0 012-2h2a2 2 0 012 2m0 10a2 2 0 002 2h2a2 2 0 002-2M9 7a2 2 0 012-2h2a2 2 0 012 2m0 10V7"/></svg>
                <span class="text-xs font-bold text-gray-700">${compareSelection.length} de 2 seleccionados</span>
                ${compareSelection.length < 2 ? '<span class="text-xs text-gray-400">Selecciona un artículo más para comparar</span>' : ''}
            </div>
            <div class="flex items-center gap-2">
                <button id="compare-clear-btn" class="text-xs text-gray-400 hover:text-guinda transition-colors px-3 py-1.5">Limpiar</button>
                ${compareSelection.length === 2
                ? `<button id="compare-go-btn" class="px-4 py-2 bg-guinda text-white text-xs font-bold rounded-full hover:bg-guinda/90 transition-colors">Comparar →</button>`
                : ''}
            </div>
        `;
        document.getElementById('compare-clear-btn')?.addEventListener('click', () => {
            compareSelection = [];
            updateCompareBar();
            refreshCompareButtons();
        });
        document.getElementById('compare-go-btn')?.addEventListener('click', () => {
            openCompare(compareSelection[0], compareSelection[1]);
        });
    }

    /** Article text as the reader shows it: reviewed HTML, Markdown tables or legal text with each fracción on its own line. */
    function readerArticleHtml(texto) {
        const item = { texto: String(texto ?? '') };
        // 1. Detectar si el contenido es Markdown (especialmente si tiene tablas)
        const hasMarkdown = item.texto.includes('|') || item.texto.includes('**') || item.texto.includes('###');
        
        let finalHtml = '';
        if (/<(?:div|p|table|section|ul|ol|h[1-6])\b/i.test(item.texto)) {
            // Reviewed HTML already carries its paragraph/table structure; keep it, made safe, with
            // the reader's table presentation (scroll box, header scopes).
            finalHtml = sanitizeArticleHtml(item.texto);
        } else if (hasMarkdown && globalThis.marked?.parse) {
            // Usar marked para el renderizado (especialmente para tablas); si el CDN no carga, sigue como texto simple
            finalHtml = `<div class="prose-container">
                <div class="prose prose-sm max-w-none prose-p:leading-relaxed">
                    ${sanitizeArticleHtml(globalThis.marked.parse(item.texto))}
                </div>
            </div>`;
        } else {
            // Lógica de formateo legal tradicional (Legacy)
            let cleanText = item.texto
                .replace(/\r\n/g, '\n')
                .replace(/\n\s*\n/g, '\n\n')
                .replace(/([a-z,;])\n([a-z])/ig, '$1 $2')
                .replace(/(?<=^|\s)(I|II|III|IV|V|VI|VII|VIII|IX|X|XI|XII|XIII|XIV|XV|XVI|XVII|XVIII|XIX|XX|XXI|XXII|XXIII|XXIV|XXV|XXVI|XXVII|XXVIII|XXIX|XXX)\.\s/g, '\n\n$1. ')
                .replace(/(?<=^|\s)([A-Z]+|\d+)\.\s/g, '\n\n$1. ')
                .replace(/(?<=^|\s)([a-z])\)\s/g, '\n\n$1) ')
                .replace(/\n{3,}/g, '\n\n');

            finalHtml = `<div class="legal-text">
                ${cleanText.split('\n\n').map(p => {
                    let extraClass = '';
                    const trimmed = p.trim();
                    if (/^(I|II|III|IV|V|VI|VII|VIII|IX|X|XI|XII|XIII|XIV|XV|XVI|XVII|XVIII|XIX|XX|XXI|XXII|XXIII|XXIV|XXV|XXVI|XXVII|XXVIII|XXIX|XXX)\.\s/.test(trimmed)) {
                        extraClass = 'legal-frac';
                    } else if (/^[a-z]\)\s/.test(trimmed)) {
                        extraClass = 'legal-inciso';
                    } else if (/^\d+\.\s/.test(trimmed) || /^[A-Z]+\.\s/.test(trimmed)) {
                        extraClass = 'legal-num';
                    }
                    return `<p class="legal-p${extraClass ? ` ${extraClass}` : ''}">${p}</p>`;
                }).join('')}
            </div>`;
        }
        return finalHtml;
    }

    function openCompare(...args) { return withProgress(() => openCompareNow(...args)); }
    async function openCompareNow(id1, id2) {
        const item1 = await getArticleById(id1);
        const item2 = await getArticleById(id2);
        if (!item1 || !item2) return;
        const compareModal = document.getElementById('compare-modal');
        const compareContent = document.getElementById('compare-content');
        const comparePanel = document.getElementById('compare-panel');
        if (!compareModal || !compareContent) return;

        // CompareView: each article with its sigla, number in display guinda and its text as the reader
        // formats it (fracciones on their own lines); «Resaltar diferencias» marks what each one says alone.
        const plain = text => String(text ?? '').replace(/<br\s*\/?>/gi, '\n').replace(/<\/(p|li|div|tr)>/gi, '\n').replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>');
        const diff = wordDiff(plain(item1.texto), plain(item2.texto));
        const renderItem = (item, marked) => {
            const path = [item.titulo_nombre, item.capitulo_nombre].map(v => (v && v !== 'null' ? String(v).trim() : '')).filter(Boolean).join(' · ');
            return `<article class="cmp-col">
                <header class="cmp-head">
                    <p class="cmp-law">${item.siglas_ley ? `<span class="cmp-sigla">${escapeHtml(item.siglas_ley)}</span>` : ''}${escapeHtml(item.ley_origen || '')}</p>
                    <h4>${escapeHtml(item.articulo_label || '')}</h4>
                    ${path ? `<p class="cmp-path">${escapeHtml(path)}</p>` : ''}
                </header>
                <div class="cmp-text reader-text" data-cmp-text>${readerArticleHtml(item.texto)}</div>
                ${diff ? `<div class="cmp-text cmp-diff" data-cmp-diff hidden>${marked}</div>` : ''}
            </article>`;
        };

        compareContent.innerHTML = `${diff ? `<div class="cmp-tools">
                <button type="button" class="cmp-diff-btn" data-cmp-toggle aria-pressed="false">Resaltar diferencias</button>
                <p class="cmp-legend" hidden><del>Solo en ${escapeHtml(item1.articulo_label || '')}</del> <ins>Solo en ${escapeHtml(item2.articulo_label || '')}</ins>${diff.changed ? '' : ' · Los dos textos dicen lo mismo.'}</p>
            </div>` : ''}${renderItem(item1, diff?.left)}${renderItem(item2, diff?.right)}`;
        markScrollableTables(compareContent);
        compareContent.querySelector('[data-cmp-toggle]')?.addEventListener('click', event => {
            const on = event.currentTarget.getAttribute('aria-pressed') !== 'true';
            event.currentTarget.setAttribute('aria-pressed', String(on));
            compareContent.querySelectorAll('[data-cmp-text]').forEach(el => { el.hidden = on; });
            compareContent.querySelectorAll('[data-cmp-diff]').forEach(el => { el.hidden = !on; });
            compareContent.querySelector('.cmp-legend').hidden = !on;
        });
        compareModal.classList.remove('hidden');
        compareModal.classList.add('flex');
        
        if (typeof anime !== 'undefined') {
            comparePanel?.classList.remove('scale-95', 'opacity-0');
            comparePanel?.classList.add('scale-100', 'opacity-100');
            anime({
                targets: comparePanel,
                scale: [0.9, 1],
                opacity: [0, 1],
                easing: 'easeOutElastic(1, .6)',
                duration: 800
            });
        } else {
            setTimeout(() => {
                comparePanel?.classList.remove('scale-95', 'opacity-0');
                comparePanel?.classList.add('scale-100', 'opacity-100');
            }, 10);
        }

        // Compare share button wiring
        const cShareBtn = document.getElementById('compare-share-btn');
        const cShareMenu = document.getElementById('compare-share-menu');
        const cShareTextBtn = document.getElementById('compare-share-text-btn');
        if (cShareBtn && cShareMenu) {
            cShareBtn.onclick = (e) => {
                e.stopPropagation();
                cShareMenu.classList.toggle('hidden');
            };
            document.addEventListener('click', function hideCShareMenu(e) {
                if (!e.target.closest('#compare-share-menu-wrapper')) {
                    cShareMenu.classList.add('hidden');
                    document.removeEventListener('click', hideCShareMenu);
                }
            });
        }
        if (cShareTextBtn) cShareTextBtn.onclick = () => { cShareMenu?.classList.add('hidden'); shareComparisonText(item1, item2); };
    }

    function closeCompareModal() {
        const compareModal = document.getElementById('compare-modal');
        const comparePanel = document.getElementById('compare-panel');
        comparePanel?.classList.remove('scale-100', 'opacity-100');
        comparePanel?.classList.add('scale-95', 'opacity-0');
        setTimeout(() => {
            compareModal?.classList.add('hidden');
            compareModal?.classList.remove('flex');
        }, 300);
    }

    // Actualiza el estado visual de todos los botones de comparación en el DOM
    // sin re-renderizar la vista completa. Usado tras cambios en compareSelection.
    function refreshCompareButtons() {
        document.querySelectorAll('.compare-card-btn').forEach(btn => {
            const id = btn.dataset.id;
            const isSelected = compareSelection.includes(id);
            const disabled = !isSelected && compareSelection.length >= 2;
            btn.classList.toggle('text-guinda', isSelected);
            btn.classList.toggle('bg-guinda/10', isSelected);
            btn.classList.toggle('text-gray-100', disabled);
            btn.classList.toggle('cursor-not-allowed', disabled);
            btn.classList.toggle('text-gray-300', !isSelected && !disabled);
            btn.classList.toggle('hover:text-guinda', !isSelected && !disabled);
            btn.classList.toggle('hover:bg-guinda/10', !isSelected && !disabled);
        });
    }

    // ── WhatsApp Share ──────────────────────────────────────────────────────
    async function generateArticleImage(item) {
        const canvas = document.createElement('canvas');
        canvas.width = 800;
        canvas.height = 500;
        const ctx = canvas.getContext('2d');

        // Background gradient
        const grad = ctx.createLinearGradient(0, 0, 0, canvas.height);
        grad.addColorStop(0, '#9B2247');
        grad.addColorStop(1, '#6b1532');
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, canvas.width, canvas.height);

        // Decorative circle
        ctx.beginPath();
        ctx.arc(canvas.width - 60, 60, 120, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(255,255,255,0.06)';
        ctx.fill();

        // Law badge
        ctx.fillStyle = 'rgba(255,255,255,0.15)';
        ctx.beginPath();
        ctx.roundRect(40, 40, 20 + ctx.measureText(item.ley_origen).width + 16, 28, 14);
        ctx.fill();
        ctx.fillStyle = '#fff';
        ctx.font = 'bold 13px system-ui, sans-serif';
        ctx.fillText(item.ley_origen, 56, 59);

        // Article title
        ctx.fillStyle = '#fff';
        ctx.font = 'bold 28px system-ui, sans-serif';
        const titleLines = wrapText(ctx, item.articulo_label, canvas.width - 80, 28);
        titleLines.forEach((line, i) => ctx.fillText(line, 40, 110 + i * 38));

        // Divider
        const dividerY = 110 + titleLines.length * 38 + 16;
        ctx.strokeStyle = 'rgba(255,255,255,0.3)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(40, dividerY);
        ctx.lineTo(canvas.width - 40, dividerY);
        ctx.stroke();

        // Article text snippet
        const snippetStart = dividerY + 24;
        const maxTextHeight = canvas.height - snippetStart - 60;
        ctx.fillStyle = 'rgba(255,255,255,0.88)';
        ctx.font = '16px Georgia, serif';
        const snippet = item.texto.replace(/\s+/g, ' ').trim().substring(0, 500);
        const textLines = wrapText(ctx, snippet, canvas.width - 80, 16);
        let linesDone = 0;
        for (const line of textLines) {
            if (linesDone * 24 > maxTextHeight) {
                ctx.fillStyle = 'rgba(255,255,255,0.5)';
                ctx.font = '13px system-ui, sans-serif';
                ctx.fillText('...', 40, snippetStart + linesDone * 24);
                break;
            }
            ctx.fillText(line, 40, snippetStart + linesDone * 24);
            linesDone++;
        }

        // Footer
        ctx.fillStyle = 'rgba(255,255,255,0.35)';
        ctx.fillRect(0, canvas.height - 44, canvas.width, 44);
        ctx.fillStyle = 'rgba(255,255,255,0.8)';
        ctx.font = '12px system-ui, sans-serif';
        ctx.fillText('Buscador Jurídico · Normativa del sector energético', 40, canvas.height - 16);

        return canvas.toDataURL('image/png');
    }

    function wrapText(ctx, text, maxWidth, fontSize) {
        const words = text.split(' ');
        const lines = [];
        let current = '';
        for (const word of words) {
            const test = current ? current + ' ' + word : word;
            if (ctx.measureText(test).width > maxWidth && current) {
                lines.push(current);
                current = word;
            } else {
                current = test;
            }
        }
        if (current) lines.push(current);
        return lines;
    }

    async function shareArticleText(item) {
        const artUrl = articleShareUrl(item);
        const text = `📋 *${item.articulo_label}*\n🏛️ ${item.ley_origen}\n\n${item.texto.substring(0, 800)}${item.texto.length > 800 ? '...' : ''}\n\nVer artículo: ${artUrl}`;
        
        if (navigator.share) {
            try {
                await navigator.share({
                    title: item.articulo_label,
                    text: text,
                    url: artUrl
                });
            } catch (err) {
                console.log('Error sharing:', err);
            }
        } else {
            const url = `https://wa.me/?text=${encodeURIComponent(text)}`;
            window.open(url, '_blank');
        }
    }

    async function shareArticleImage(item) {
        const dataUrl = await generateArticleImage(item);
        // Try Web Share API first (mobile), else download
        const blob = await (await fetch(dataUrl)).blob();
        const file = new File([blob], 'articulo.png', { type: 'image/png' });
        if (navigator.canShare && navigator.canShare({ files: [file] })) {
            await navigator.share({
                title: item.articulo_label,
                text: `${item.articulo_label} · ${item.ley_origen}`,
                files: [file]
            });
        } else {
            const a = document.createElement('a');
            a.href = dataUrl;
            a.download = `${item.articulo_label.replace(/\s+/g, '_')}.png`;
            a.click();
        }
    }

    async function shareComparisonText(item1, item2) {
        const text = `⚖️ *Comparación de Artículos*\n\n` +
            `📋 *${item1.articulo_label}* – ${item1.ley_origen}\n${item1.texto.substring(0, 400)}${item1.texto.length > 400 ? '...' : ''}\n\n` +
            `📋 *${item2.articulo_label}* – ${item2.ley_origen}\n${item2.texto.substring(0, 400)}${item2.texto.length > 400 ? '...' : ''}`;
        
        if (navigator.share) {
            try {
                await navigator.share({
                    title: 'Comparación de artículos · Buscador Jurídico',
                    text: text
                });
            } catch (err) {
                console.log('Error sharing:', err);
            }
        } else {
            const url = `https://wa.me/?text=${encodeURIComponent(text)}`;
            window.open(url, '_blank');
        }
    }

    function shareArticleVia(item, platform) {
        const artUrl = articleShareUrl(item);
        const title = `${item.articulo_label} · ${item.ley_origen}`;
        const body = `📋 *${item.articulo_label}*\n🏛️ ${item.ley_origen}\n\n${item.texto.substring(0, 500)}${item.texto.length > 500 ? '...' : ''}\n\n${artUrl}`;
        const shortText = `${item.articulo_label} · ${item.ley_origen} — Buscador Jurídico`;
        const map = {
            telegram: `https://t.me/share/url?url=${encodeURIComponent(artUrl)}&text=${encodeURIComponent(title)}`,
            twitter: `https://twitter.com/intent/tweet?text=${encodeURIComponent(shortText)}&url=${encodeURIComponent(artUrl)}`,
            email: `mailto:?subject=${encodeURIComponent(title)}&body=${encodeURIComponent(body)}`
        };
        if (map[platform]) window.open(map[platform], '_blank');
    }

    async function shareLawVia(law, platform) {
        const lawUrl = lawShareUrl(law);
        const title = law.titulo;
        const resumen = law.resumen ? law.resumen.split('\n\n')[0].substring(0, 400) : countFragments(law.articulos, law);
        const body = `🏛️ *${law.titulo}*\n📅 Publicado: ${law.fecha}\n📖 ${countFragments(law.articulos, law)}\n\n${resumen}\n\n${lawUrl}`;
        const shortText = `${law.titulo} — Buscador Jurídico`;

        if (platform === 'whatsapp' && navigator.share) {
            try {
                await navigator.share({
                    title: title,
                    text: body,
                    url: lawUrl
                });
                return;
            } catch (err) {
                console.log('Error sharing:', err);
            }
        }

        const map = {
            whatsapp: `https://wa.me/?text=${encodeURIComponent(body)}`,
            telegram: `https://t.me/share/url?url=${encodeURIComponent(lawUrl)}&text=${encodeURIComponent(title)}`,
            twitter: `https://twitter.com/intent/tweet?text=${encodeURIComponent(shortText)}&url=${encodeURIComponent(lawUrl)}`,
            email: `mailto:?subject=${encodeURIComponent(title)}&body=${encodeURIComponent(body)}`
        };
        if (map[platform]) window.open(map[platform], '_blank');
    }
    // ── End Share ────────────────────────────────────────────────────────────

    function showStatsView() {
        setHash(null);
        destroyTOC();
        hideAllViews();
        
        setActiveNav('nav-stats');
        mainContainer.classList.remove('justify-center', 'pt-24');
        mainContainer.classList.add('pt-8');
        
        if (!catalogLoaded) {
            resultsContainer.classList.remove('hidden');
            resultsContainer.innerHTML = skeleton('results', 'Cargando resultados');
            return;
        }

        resultsContainer.classList.remove('hidden', 'opacity-0');
        statsView?.destroy();
        const statsRequest = ++statsViewRequest;
        withProgress(import('./stats-view.js')).then(({ renderStatsView }) => {
            if (statsRequest !== statsViewRequest || activeNavId !== 'nav-stats') return;
            statsView = renderStatsView(resultsContainer, cachedSummaries, {
                onOpenLaw: law => openLawDetail(law),
                onOpenGroup: group => showLawsView({ ...acervoState, group, query: '' }),
                onSearch: query => { resetToHero(); searchInput.value = query; searchInput.dispatchEvent(new Event('input')); },
            });
        });
    }

    let timelineView = null;
    let timelineRequest = 0;
    /** General timeline (#cronologia): every instrument by date, coloured by issuing authority. */
    function showTimelineView({ updateHistory = true } = {}) {
        if (updateHistory) setHash('#cronologia');
        destroyTOC();
        hideAllViews();
        setActiveNav('nav-cronologia');
        mainContainer.classList.remove('justify-center', 'pt-24');
        mainContainer.classList.add('pt-8');
        resultsContainer.classList.remove('hidden', 'opacity-0');
        if (!catalogLoaded) {
            resultsContainer.innerHTML = skeleton('list', 'Cargando la línea del tiempo');
            return;
        }
        timelineView?.destroy();
        const request = ++timelineRequest;
        withProgress(import('./timeline-view.js')).then(({ renderTimelineView }) => {
            if (request !== timelineRequest || location.hash !== '#cronologia') return;
            timelineView = renderTimelineView(resultsContainer, cachedSummaries, { onOpenLaw: law => openLawDetail(law) });
            window.scrollTo({ top: 0 });
        });
    }
    // Other views and links ask for it by event or by link.
    document.addEventListener('app:timeline', () => showTimelineView());
    // The mobile menu closes when its Cronología link is chosen.
    document.getElementById('mobile-nav-cronologia')?.addEventListener('click', () => toggleMobileMenu(false));

    let cneRequest = 0;
    /** CNE section (#permisos, #resoluciones, #panorama-cne and their details): live CNE data. */
    function showPermitsView({ tab = 'permisos', permit = null, resolution = null, tramite = null, filters = null, mapPermit = null, record = null, updateHistory = true } = {}) {
        const route = { tab, permit, resolution, tramite, filters, mapPermit, record };
        if (updateHistory) setHash(permitsHash(route));
        // Back and forward inside the section keep its tabs instead of rebuilding them.
        if (cneView && activeNavId === 'nav-permisos' && resultsContainer.querySelector('.pm-view')) {
            cneView.go(route);
            markPermitsAuthority(tab);
            return;
        }
        destroyTOC();
        hideAllViews();
        setActiveNav('nav-permisos');
        mainContainer.classList.remove('justify-center', 'pt-24');
        mainContainer.classList.add('pt-8');
        resultsContainer.classList.remove('hidden', 'opacity-0');
        resultsContainer.innerHTML = skeleton('list', 'Cargando la sección de la CNE');
        cneView?.destroy();
        cneView = null;
        const request = ++cneRequest;
        withProgress(import('./cne-view.js')).then(({ renderCneView }) => {
            if (request !== cneRequest || !permitsRoute(location.hash)) return;
            markPermitsAuthority(route.tab);
            cneView = renderCneView(resultsContainer, () => cachedSummaries, {
                route,
                onOpenLaw: law => openLawDetail(law),
                setHash,
            });
            window.scrollTo({ top: 0 });
        });
    }
    /** Permisos is split in the menus: the CNE or the SENER is the current one, not both. */
    function markPermitsAuthority(tab) {
        const sener = tab === 'sener';
        const pairs = [['nav-permisos', !sener], ['nav-permisos-sener', sener], ['mobile-nav-permisos', !sener], ['mobile-nav-permisos-sener', sener]];
        for (const [id, on] of pairs) {
            const link = document.getElementById(id);
            if (!link) continue;
            if (on) link.setAttribute('aria-current', 'page'); else link.removeAttribute('aria-current');
        }
        syncRailGroups();
    }
    document.getElementById('mobile-nav-permisos')?.addEventListener('click', () => toggleMobileMenu(false));
    document.getElementById('mobile-nav-permisos-sener')?.addEventListener('click', () => toggleMobileMenu(false));

    let comoView = null;
    let comoRequest = 0;
    /** "¿Cómo funciona?" (#como-funciona, #como-funciona=<id>): explainers around an interactive figure. */
    function showComoFuncionaView({ id = null, updateHistory = true } = {}) {
        const hash = id ? `#como-funciona=${id}` : '#como-funciona';
        if (updateHistory) setHash(hash);
        if (comoView && activeNavId === 'nav-como-funciona' && resultsContainer.querySelector('.cf-view')) {
            comoView.show(id);
            window.scrollTo({ top: 0 });
            return;
        }
        destroyTOC();
        hideAllViews();
        setActiveNav('nav-como-funciona');
        mainContainer.classList.remove('justify-center', 'pt-24');
        mainContainer.classList.add('pt-8');
        resultsContainer.classList.remove('hidden', 'opacity-0');
        resultsContainer.innerHTML = skeleton('list', 'Preparando la explicación');
        comoView?.destroy();
        comoView = null;
        const request = ++comoRequest;
        withProgress(import('./como-funciona-view.js')).then(({ renderComoFuncionaView }) => {
            if (request !== comoRequest || !comoFuncionaRoute(location.hash)) return;
            comoView = renderComoFuncionaView(resultsContainer, () => cachedSummaries, {
                id,
                onOpenLaw: law => openLawDetail(law),
                onRoute: next => setHash(next),
            });
            window.scrollTo({ top: 0 });
        });
    }
    document.getElementById('mobile-nav-como-funciona')?.addEventListener('click', () => toggleMobileMenu(false));

    let polosRequest = 0;
    /** Polos de Desarrollo para el Bienestar (#polos, #polo=<id>): official information and the map. */
    function showPolosView({ id = null, updateHistory = true } = {}) {
        const hash = id ? `#polo=${encodeURIComponent(id)}` : '#polos';
        if (updateHistory) setHash(hash);
        if (polosView && activeNavId === 'nav-polos' && resultsContainer.querySelector('.pl-view')) {
            polosView.show(id);
            return;
        }
        destroyTOC();
        hideAllViews();
        setActiveNav('nav-polos');
        mainContainer.classList.remove('justify-center', 'pt-24');
        mainContainer.classList.add('pt-8');
        resultsContainer.classList.remove('hidden', 'opacity-0');
        resultsContainer.innerHTML = skeleton('list', 'Cargando los polos de desarrollo');
        polosView?.destroy();
        polosView = null;
        const request = ++polosRequest;
        withProgress(import('./polos-view.js')).then(({ renderPolosView }) => {
            if (request !== polosRequest || !polosRoute(location.hash)) return;
            polosView = renderPolosView(resultsContainer, { id, onRoute: next => setHash(next) });
            window.scrollTo({ top: 0 });
        });
    }
    document.getElementById('mobile-nav-polos')?.addEventListener('click', () => toggleMobileMenu(false));

    let calculadoraRequest = 0;
    /** Calculadora de energía (#calculadora, #calculadora=<pestaña>&…). The address has already changed. */
    function showCalculadoraView(ruta) {
        if (calculadoraView && activeNavId === 'nav-calculadora' && resultsContainer.querySelector('.ce-view')) {
            calculadoraView.show(ruta);
            return;
        }
        destroyTOC();
        hideAllViews();
        setActiveNav('nav-calculadora');
        mainContainer.classList.remove('justify-center', 'pt-24');
        mainContainer.classList.add('pt-8');
        resultsContainer.classList.remove('hidden', 'opacity-0');
        resultsContainer.innerHTML = skeleton('list', 'Cargando la calculadora');
        calculadoraView?.destroy();
        calculadoraView = null;
        const request = ++calculadoraRequest;
        withProgress(import('./calculadora-view.js')).then(({ renderCalculadoraView }) => {
            if (request !== calculadoraRequest || !calcRoute(location.hash)) return;
            calculadoraView = renderCalculadoraView(resultsContainer, { ruta, onRoute: next => setHash(next) });
            window.scrollTo({ top: 0 });
        });
    }
    document.getElementById('mobile-nav-calculadora')?.addEventListener('click', () => toggleMobileMenu(false));

    let usersView = null;
    let usersRequest = 0;
    let usersShownFor = null;
    /** Registered users (#usuarios), owner only; the database refuses the list to anyone else. */
    function showUsersView({ updateHistory = true } = {}) {
        if (updateHistory) setHash('#usuarios');
        destroyTOC();
        hideAllViews();
        setActiveNav('nav-usuarios');
        mainContainer.classList.remove('justify-center', 'pt-24');
        mainContainer.classList.add('pt-8');
        resultsContainer.classList.remove('hidden', 'opacity-0');
        resultsContainer.innerHTML = skeleton('list', 'Cargando usuarios');
        usersView?.destroy();
        usersView = null;
        const request = ++usersRequest;
        withProgress(import('./users-view.js')).then(({ renderUsersView }) => {
            if (request !== usersRequest || location.hash !== '#usuarios') return;
            usersView = renderUsersView(resultsContainer);
            window.scrollTo({ top: 0 });
        });
    }
    document.getElementById('mobile-nav-usuarios')?.addEventListener('click', () => toggleMobileMenu(false));

    let retoView = null;
    let retoRequest = 0;
    /** "Ponte a prueba" appears on a law page only when the law gives at least three questions. */
    function revealLawQuiz(law, articles) {
        const button = document.getElementById('law-quiz-btn');
        if (!button || !articles?.length) return;
        Promise.all([import('../lib/reto-engine.js'), import('./reto-data.js')]).then(async ([engine, data]) => {
            const glossary = await data.loadAllDefinitions(cachedSummaries);
            const rows = articles.map(item => ({ id: item.id, identificador: item.articulo_label, contenido: item.texto }));
            const questions = engine.buildLawPractice({ law, rows, glossary, seed: 'disponible' });
            if (questions.length >= 3 && button.isConnected) button.hidden = false;
        }).catch(() => {});
    }

    let retoHash = '';
    /** Reto Jurídico (#reto) and the practice on one law (#reto-ley=<id>), built from the acervo. */
    function showRetoView({ updateHistory = true, lawId = null } = {}) {
        const hash = lawId ? `#reto-ley=${encodeURIComponent(lawId)}` : '#reto';
        if (updateHistory) setHash(hash);
        if (retoView && retoHash === hash && activeNavId === 'nav-reto' && resultsContainer.querySelector('.rt-view')) return;
        retoHash = hash;
        destroyTOC();
        hideAllViews();
        setActiveNav('nav-reto');
        mainContainer.classList.remove('justify-center', 'pt-24');
        mainContainer.classList.add('pt-8');
        resultsContainer.classList.remove('hidden', 'opacity-0');
        if (!catalogLoaded) {
            resultsContainer.innerHTML = skeleton('list', 'Preparando el reto');
            return;
        }
        retoView?.destroy();
        retoView = null;
        const request = ++retoRequest;
        withProgress(import('./reto-view.js')).then(({ renderRetoView }) => {
            if (request !== retoRequest || location.hash !== hash) return;
            retoView = renderRetoView(resultsContainer, () => cachedSummaries, { onOpenLaw: law => openLawDetail(law), lawId });
            window.scrollTo({ top: 0 });
        });
    }
    document.getElementById('mobile-nav-reto')?.addEventListener('click', () => toggleMobileMenu(false));

    function showAyudaView() {
        setHash(null);
        destroyTOC();
        hideGlobalSearch();
        setActiveNav('nav-ayuda');
        heroSection.classList.add('hidden');
        quickFilters.classList.add('hidden');
        statsMinimal.classList.add('hidden');
        if (lawDetailContainer) lawDetailContainer.classList.add('hidden', 'opacity-0');
        document.getElementById('analisis-container')?.classList.add('hidden', 'opacity-0');
        document.getElementById('admin-ingest-container')?.classList.add('hidden', 'opacity-0');
        mainContainer.classList.remove('justify-center', 'pt-24');
        mainContainer.classList.add('pt-8');
        resultsContainer.classList.remove('hidden');
        setTimeout(() => resultsContainer.classList.remove('opacity-0'), 50);

        renderHelpView(resultsContainer, {
            onGo: target => {
                if (target === 'acervo') showAcervo();
                else if (target === 'analisis') showAnalisisView();
                else if (target === 'buscar') { resetToHero(); searchInput?.focus(); }
            },
            onShortcuts: () => showKeyboardHelp(),
            onTour: () => openOwlGuide({ tour: true }),
            onFeedback: () => openFeedback({ context: 'Ayuda' }),
        });
        window.scrollTo({ top: 0, behavior: 'instant' });
    }

    // ...

    function renderResults(...args) { return withProgress(() => renderResultsNow(...args)); }
    async function renderResultsNow({ restoring = false, viewMode } = {}) {
        if (!resultsContainer) return;
        const request = ++searchRenderRequest;
        const query = currentSearchQuery;
        if (!restoring) trackSearch(query);
        
        if (loadingIndicator) loadingIndicator.classList.remove('hidden');

        const filters = { ...currentFilters };
        // Collection and instrument facets filter by law id; the acervo model decides collections.
        const lawIds = filters.law !== 'all' ? [filters.law]
            : filters.type !== 'all' ? cachedSummaries.filter(law => getAcervoGroup(law) === filters.type).map(law => law.id) : null;
        const [{ data: results, total: totalResults, ranked }, lawCounts] = await Promise.all([
            searchArticles(query, { page: currentPage, limit: itemsPerPage, lawIds, artNum: filters.artNum }),
            searchCountsByLawId(query, { artNum: filters.artNum }),
        ]);
        if (request !== searchRenderRequest) return;
        // «Lo más buscado»: only terms that found something, and only unfiltered first pages.
        if (!restoring && currentPage === 1 && !lawIds && !filters.artNum) trackSearchTerm(query, totalResults);
        currentSearchResults = results;
        currentModalList = results; // modal prev/next follows the visible page
        if (loadingIndicator) loadingIndicator.classList.add('hidden');
        document.getElementById('search-filters')?.remove();

        undockSearch();
        renderSearchResults(resultsContainer, {
            query, results, total: totalResults, ranked, lawCounts, summaries: cachedSummaries, filters, viewMode,
            favoriteState: id => { const { fav, title } = getFavoriteUiState(id); return { fav, title }; },
            relationBadge: buildRelacionBadge,
            onOpenArticle: id => { rememberResults(); openDetail(id); },
            onOpenLaw: id => {
                const law = cachedSummaries.find(item => String(item.id) === String(id));
                if (!law) return;
                openLawDetail(law, { fromSearch: rememberResults() });
            },
            onToggleFavorite: id => { if (toggleFavorite(id)) renderResults(); },
            onFilter: next => {
                currentFilters = { type: next.type, law: next.law, artNum: next.artNum };
                currentPage = 1;
                renderResults();
            },
        });
        dockSearch();
        if (results.length) renderPaginationControls(totalResults, 'results-container', renderResults);
        else if (resultsContainer.nextElementSibling?.classList.contains('pagination-nav')) resultsContainer.nextElementSibling.remove();
    }

    function openDetail(...args) { return withProgress(() => openDetailNow(...args)); }
    async function openDetailNow(id, { updateHistory = true } = {}) {
        const request = ++readerOpenRequest;
        noteViewBehindReader();
        trackRead(id);
        // También preserva el regreso al usar Adelante del navegador desde el explorador.
        if (!explorerModalReturn && activeNavId === 'nav-analisis') {
            explorerModalReturn = explorerReturnContext(explorerViewHash);
        }
        const item = await getArticleById(id);
        if (request !== readerOpenRequest) return;
        if (!item) {
            if (detailModal.classList.contains('hidden')) explorerModalReturn = null;
            showToast('No se encontró este artículo en el acervo.', '!');
            return;
        }
        clearTimeout(closeModalTimer);
        const firstOpen = detailModal.classList.contains('hidden');
        if (firstOpen) readerReturnFocus = document.activeElement;

        modalLey.textContent = item.ley_origen;
        modalTitle.textContent = item.articulo_label;
        // ArticleReader head: acronym beside the law, publication under the number.
        const modalLaw = cachedSummaries.find(l => String(l.id) === String(item.ley_id));
        const modalSigla = document.getElementById('modal-sigla');
        const modalPublished = document.getElementById('modal-published');
        const sigla = item.siglas_ley || modalLaw?.siglas || '';
        if (modalSigla) { modalSigla.textContent = sigla; modalSigla.hidden = !sigla; }
        const published = item.resultPublication?.date || item.fecha_publicacion || modalLaw?.fecha_publicacion;
        const publishedDate = published ? new Date(`${String(published).slice(0, 10)}T12:00:00`) : null;
        if (modalPublished) {
            const valid = publishedDate && !Number.isNaN(publishedDate.getTime());
            const publicationLabel = item.resultPublication ? `Resultados publicados en ${item.resultPublication.publisher} el` : 'Publicada en el DOF el';
            modalPublished.textContent = valid ? `${publicationLabel} ${publishedDate.toLocaleDateString('es-MX', { day: 'numeric', month: 'long', year: 'numeric' })}` : '';
            modalPublished.hidden = !valid;
        }
        const relatedLabel = relatedDocumentLabel(item);
        const relatedNotice = document.getElementById('reader-related-notice');
        relatedNotice.hidden = !relatedLabel;
        relatedNotice.querySelector('.related-document-badge').textContent = relatedLabel || '';
        // Make law label clickable — goes to that law's detail
        modalLey.onclick = () => {
            const law = cachedSummaries.find(l => l.titulo === item.ley_origen);
            if (law) {
                closeModalFunc();
                setTimeout(() => openLawDetail(law, { fromSearch: rememberResults() }), 310);
            }
        };

        const finalHtml = readerArticleHtml(item.texto);

        // Highlight search terms in modal content
        // Usa el query global o, si estamos en la vista de ley, el del buscador interno
        const activeQuery = currentSearchQuery || document.getElementById('law-search-input')?.value.trim() || '';
        const hl = (html) => highlightHtml(html, activeQuery);

        // Sanitizar título y capítulo
        const sanitize = v => (v && v !== 'null' && v !== 'undefined' && v.trim()) ? v.trim() : null;
        const tituloStr = sanitize(item.titulo_nombre);
        const capituloStr = sanitize(item.capitulo_nombre);
        const locationParts = [tituloStr, capituloStr].filter(Boolean);

        modalContent.innerHTML = `
            ${locationParts.length ? `<nav class="rm-location" aria-label="Ubicación en el documento">${locationParts.map(part => `<span>${escapeHtml(part)}</span>`).join('<span class="rm-sep" aria-hidden="true">›</span>')}</nav>${separatorHtml({ className: 'rm-sep-block' })}` : ''}
            ${activeQuery ? `
            <div class="mb-5 flex items-center gap-2 text-[11px] text-guinda/70 bg-guinda/5 border border-guinda/10 px-3 py-2 rounded-lg">
                <svg class="w-3 h-3 flex-shrink-0 text-guinda/50" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"/></svg>
                <span class="font-medium">Búsqueda:</span> <mark class="hl">${escapeHtml(activeQuery)}</mark>
            </div>` : ''}
            <div class="reader-text">${hl(finalHtml)}</div>
        `;
        // Defined terms of the instrument show their official definition on hover or tap.
        const readerText = modalContent.querySelector('.reader-text');
        decorateFractions(readerText);
        markScrollableTables(readerText);
        decorateDefinitions(readerText, {
            law: cachedSummaries.find(l => String(l.id) === String(item.ley_id))
                || (item.ley_id ? { id: item.ley_id, titulo: item.ley_origen, siglas: item.siglas_ley } : null),
            articleId: item.id,
            summaries: cachedSummaries,
            isCurrent: () => readerText.isConnected,
        }).catch(() => {});

        // Prev/Next navigation
        const currentIndex = currentModalList.findIndex(a => a.id === id);
        const total = currentModalList.length;

        const prevBtn = document.getElementById('modal-prev-btn');
        const nextBtn = document.getElementById('modal-next-btn');
        const navCounter = document.getElementById('modal-nav-counter');
        const previousArticle = currentIndex > 0 ? currentModalList[currentIndex - 1] : null;
        const nextArticle = currentIndex >= 0 ? currentModalList[currentIndex + 1] : null;
        const labelNavigation = (button, labelId, destination, direction) => {
            if (!button) return;
            const label = destination?.articulo_label || `Sin ${direction.toLowerCase()}`;
            document.getElementById(labelId).textContent = label;
            button.setAttribute('aria-label', destination ? `${direction}: ${label}` : label);
            button.title = destination ? `${direction}: ${label}` : label;
        };
        labelNavigation(prevBtn, 'modal-prev-label', previousArticle, 'Anterior');
        labelNavigation(nextBtn, 'modal-next-label', nextArticle, 'Siguiente');

        if (prevBtn) {
            prevBtn.disabled = currentIndex <= 0;
            prevBtn.onclick = () => {
                if (currentIndex > 0) openDetail(currentModalList[currentIndex - 1].id);
            };
        }
        if (nextBtn) {
            nextBtn.disabled = currentIndex < 0 || currentIndex >= total - 1;
            nextBtn.onclick = () => {
                if (currentIndex < total - 1) openDetail(currentModalList[currentIndex + 1].id);
            };
        }
        const progress = document.getElementById('modal-progress');
        if (progress) progress.style.width = currentIndex >= 0 && total ? `${Math.round((currentIndex + 1) / total * 100)}%` : '0%';
        if (navCounter) {
            navCounter.textContent = currentIndex >= 0 ? `${currentIndex + 1} de ${total}` : '';
        }

        // Bookmark button in modal header
        const bookmarkBtn = document.getElementById('modal-bookmark-btn');
        let pinBtn = document.getElementById('modal-pin-btn');
        if (!pinBtn && bookmarkBtn) {
            bookmarkBtn.insertAdjacentHTML('beforebegin', pinButtonHtml(id));
            pinBtn = bookmarkBtn.previousElementSibling;
            pinBtn.id = 'modal-pin-btn';
        }
        if (pinBtn) { pinBtn.dataset.pinArticle = id; syncPinButtons(pinBtn.parentElement); }
        let tabLink = document.getElementById('modal-newtab-btn');
        if (!tabLink && pinBtn) {
            pinBtn.insertAdjacentHTML('beforebegin', '<a id="modal-newtab-btn" class="modal-newtab" target="_blank" rel="noopener" title="Abrir en una pestaña nueva, a pantalla completa" aria-label="Abrir en una pestaña nueva"><svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5"/></svg></a>');
            tabLink = document.getElementById('modal-newtab-btn');
        }
        if (tabLink) tabLink.href = `${location.pathname}${articlePageHash(id)}`;
        if (bookmarkBtn) {
            const { loggedIn, fav, title: favTitle } = getFavoriteUiState(id);
            bookmarkBtn.innerHTML = fav
                ? `<svg class="w-5 h-5 text-guinda" fill="currentColor" viewBox="0 0 24 24"><path d="M5 5a2 2 0 012-2h10a2 2 0 012 2v16l-7-3.5L5 21V5z"></path></svg>`
                : (loggedIn
                    ? `<svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 5a2 2 0 012-2h10a2 2 0 012 2v16l-7-3.5L5 21V5z"></path></svg>`
                    : `<span class="w-8 h-8 rounded-full bg-guinda/5 border border-guinda/10 text-guinda flex items-center justify-center"><svg class="w-4 h-4" fill="currentColor" viewBox="0 0 20 20"><path fill-rule="evenodd" d="M10 2a4 4 0 00-4 4v2H5a1 1 0 00-1 1v5a2 2 0 002 2h8a2 2 0 002-2V9a1 1 0 00-1-1h-1V6a4 4 0 00-4-4zm-2 6V6a2 2 0 114 0v2H8z" clip-rule="evenodd"></path></svg></span>`);
            bookmarkBtn.title = favTitle;
            bookmarkBtn.classList.toggle('text-guinda', !loggedIn || fav);
            bookmarkBtn.onclick = () => {
                if (toggleFavorite(id)) {
                    openDetail(id); // re-render to update icon
                }
            };
        }

        // Admin Edit Button
        if (modalEditBtn) {
            const userIsAdmin = isAdmin();
            modalEditBtn.classList.toggle('hidden', !userIsAdmin);
            
            if (userIsAdmin) {
                modalEditBtn.onclick = () => {
                    const chunkModal = document.getElementById('edit-chunk-modal');
                    const chunkModalPanel = document.getElementById('chunk-modal-panel');
                    const chunkContentInput = document.getElementById('edit-chunk-content');
                    const chunkTitleLabel = document.getElementById('chunk-modal-identificador');
                    const saveBtn = document.getElementById('save-chunk-edit');
                    const cancelBtn = document.getElementById('cancel-chunk-edit');
                    const closeBtn = document.getElementById('close-chunk-modal');

                    chunkTitleLabel.textContent = `Editar: ${item.articulo_label}`;
                    chunkContentInput.value = item.texto;

                    // Toolbar logic
                    const addTableBtn = document.getElementById('editor-add-table');
                    const addBoldBtn = document.getElementById('editor-add-bold');

                    const insertAtCursor = (text) => {
                        const start = chunkContentInput.selectionStart;
                        const end = chunkContentInput.selectionEnd;
                        const val = chunkContentInput.value;
                        chunkContentInput.value = val.substring(0, start) + text + val.substring(end);
                        chunkContentInput.focus();
                        chunkContentInput.selectionStart = chunkContentInput.selectionEnd = start + text.length;
                    };

                    if (addTableBtn) {
                        addTableBtn.onclick = () => {
                            const tableTemplate = "\n| Columna 1 | Columna 2 | Columna 3 |\n|-----------|-----------|-----------|\n| Dato 1    | Dato 2    | Dato 3    |\n| Dato 4    | Dato 5    | Dato 6    |\n";
                            insertAtCursor(tableTemplate);
                        };
                    }

                    if (addBoldBtn) {
                        addBoldBtn.onclick = () => {
                            const start = chunkContentInput.selectionStart;
                            const end = chunkContentInput.selectionEnd;
                            const selected = chunkContentInput.value.substring(start, end);
                            if (selected) {
                                insertAtCursor(`**${selected}**`);
                            } else {
                                insertAtCursor("**Negrita**");
                            }
                        };
                    }

                    // Mostrar modal
                    chunkModal.classList.remove('hidden');
                    chunkModal.classList.add('flex');
                    setTimeout(() => {
                        chunkModalPanel.classList.remove('scale-95', 'opacity-0');
                        chunkModalPanel.classList.add('scale-100', 'opacity-100');
                    }, 10);

                    // Funciones de cierre
                    const closeEdit = () => {
                        chunkModalPanel.classList.remove('scale-100', 'opacity-100');
                        chunkModalPanel.classList.add('scale-95', 'opacity-0');
                        setTimeout(() => {
                            chunkModal.classList.add('hidden');
                            chunkModal.classList.remove('flex');
                        }, 300);
                    };

                    cancelBtn.onclick = closeEdit;
                    closeBtn.onclick = closeEdit;

                    // Función de guardado real en DB
                    saveBtn.onclick = async () => {
                        const newText = chunkContentInput.value;
                        try {
                            saveBtn.disabled = true;
                            saveBtn.textContent = 'Guardando...';
                            
                            // IMPORTANTE: El nombre de la columna en la DB es 'contenido'
                            await updateArticle(item.id, { contenido: newText });
                            
                            item.texto = newText; // Actualizar objeto local para la UI
                            closeEdit();
                            // Refrescar la vista de detalle
                            openDetail(item.id);
                        } catch (err) {
                            alert('Error al guardar: ' + err.message);
                        } finally {
                            saveBtn.disabled = false;
                            saveBtn.textContent = 'Guardar Cambios';
                        }
                    };
                };
            }
        }

        // Copy button (static in HTML)
        const copyBtnEl = document.getElementById('copy-btn');
        if (copyBtnEl) {
            copyBtnEl.onclick = () => {
                navigator.clipboard.writeText(modalContent.innerText).then(() => {
                    showToast('¡Texto copiado!', '📋');
                });
            };
        }

        // Share button wiring
        const shareBtn = document.getElementById('share-btn');
        const shareMenu = document.getElementById('share-menu');
        const shareTextBtn = document.getElementById('share-text-btn');
        const shareImageBtn = document.getElementById('share-image-btn');
        if (shareBtn && shareMenu) {
            shareBtn.onclick = (e) => {
                e.stopPropagation();
                // En móviles, si existe navigator.share, lo usamos directamente para el texto
                // evitando el menú desplegable que puede verse mal
                if (window.innerWidth < 640 && navigator.share) {
                    shareArticleText(item);
                    return;
                }
                shareMenu.classList.toggle('hidden');
            };
            document.addEventListener('click', function hideShareMenu(e) {
                if (!e.target.closest('#share-menu-wrapper')) {
                    shareMenu.classList.add('hidden');
                    document.removeEventListener('click', hideShareMenu);
                }
            });
        }
        // Notes panel — append after article content
        const existingNote = getNote(id);
        // insertAdjacentHTML keeps the article nodes (and their defined-term marks) in place.
        modalContent.insertAdjacentHTML('beforeend', `
            <div class="mt-8 pt-6 border-t border-gray-100 ${isLoggedIn() ? '' : 'bg-gradient-to-br from-white to-guinda/5 rounded-2xl px-4 pb-4'}" id="notes-section">
                <div class="flex items-center justify-between mb-3">
                    <span class="text-xs font-bold text-gray-500 flex items-center gap-1.5">
                        <svg class="w-3.5 h-3.5 text-amber-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z"></path></svg>
                        Mis notas
                    </span>
                    <button id="delete-note-btn" class="text-[10px] text-red-300 hover:text-red-500 transition-colors ${existingNote ? '' : 'hidden'}" aria-label="Borrar nota">Borrar</button>
                </div>
                <textarea id="article-note-input"
                    placeholder="${isLoggedIn() ? 'Escribe tus anotaciones sobre este artículo...' : 'Inicia sesión para guardar notas de este artículo en tu cuenta.'}"
                    class="w-full text-xs ${isLoggedIn() ? 'text-gray-700 border-amber-100 focus:ring-2 focus:ring-amber-200 focus:border-amber-300 bg-amber-50/40' : 'text-gray-500 border-guinda/20 bg-white placeholder:text-gray-400 cursor-not-allowed'} border rounded-xl p-3 resize-none focus:outline-none transition-all leading-relaxed font-light"
                    rows="3" aria-label="Notas del artículo" ${isLoggedIn() ? '' : 'readonly'}>${existingNote}</textarea>
                <div class="flex items-center justify-between mt-2">
                    <span id="note-saved-indicator" class="text-[10px] ${isLoggedIn() ? 'text-amber-500' : 'text-guinda'} flex items-center gap-1 ${isLoggedIn() ? (existingNote ? '' : 'invisible') : ''}">
                        ${isLoggedIn()
                ? '<svg class="w-3 h-3" fill="currentColor" viewBox="0 0 20 20"><path fill-rule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clip-rule="evenodd"></path></svg>Guardada'
                : '<svg class="w-3 h-3" fill="currentColor" viewBox="0 0 20 20"><path fill-rule="evenodd" d="M18 8a6 6 0 10-12 0v2H5a1 1 0 00-1 1v5a2 2 0 002 2h8a2 2 0 002-2v-5a1 1 0 00-1-1h-1V8a4 4 0 10-8 0v2h6V8a2 2 0 114 0v2h-1a1 1 0 00-1 1v5h1a2 2 0 002-2v-5a1 1 0 00-1-1h-1V8z" clip-rule="evenodd"></path></svg>Solo con cuenta'}
                    </span>
                    <button id="save-note-btn" class="text-xs font-semibold transition-colors px-3 py-1.5 rounded-lg ${isLoggedIn() ? 'text-guinda hover:text-guinda/70 bg-guinda/5 hover:bg-guinda/10' : 'text-white bg-guinda hover:bg-guinda-dk shadow-sm'}" aria-label="Guardar nota">${isLoggedIn() ? 'Guardar' : 'Iniciar sesión'}</button>
                </div>
            </div>
        `);

        // Wire notes buttons
        const noteInput = document.getElementById('article-note-input');
        const saveNoteBtn = document.getElementById('save-note-btn');
        const deleteNoteBtn = document.getElementById('delete-note-btn');
        const noteSavedIndicator = document.getElementById('note-saved-indicator');

        if (saveNoteBtn && noteInput) {
            saveNoteBtn.addEventListener('click', () => {
                if (!saveNote(id, noteInput.value)) return;
                showToast('¡Nota guardada!', '📝', 'bg-amber-600');
                noteSavedIndicator?.classList.remove('invisible');
                if (deleteNoteBtn) deleteNoteBtn.classList.toggle('hidden', !noteInput.value.trim());
            });
        }
        if (deleteNoteBtn && noteInput) {
            deleteNoteBtn.addEventListener('click', () => {
                if (!saveNote(id, '')) return;
                noteInput.value = '';
                noteSavedIndicator?.classList.add('invisible');
                deleteNoteBtn.classList.add('hidden');
                showToast('Nota eliminada', '🗑️', 'bg-gray-600');
            });
        }

        // Cite button — formal citation
        const citeBtn = document.getElementById('cite-btn');
        if (citeBtn) {
            citeBtn.onclick = () => {
                const today = new Date().toLocaleDateString('es-MX', { day: 'numeric', month: 'long', year: 'numeric' });
                const artUrl = articleShareUrl(item);
                const itemLaw = cachedSummaries.find(l => String(l.id) === String(item.ley_id));
                const citedPart = isJudgment(itemLaw) ? `Apartado «${item.articulo_label.replace(/\.$/, '')}»` : item.articulo_label;
                const citation = `${citedPart} de la ${item.ley_origen.replace(/\.$/, '')}${item.fecha_publicacion ? ', publicada el ' + item.fecha_publicacion : ''}. Buscador Jurídico. Consultado el ${today}. Disponible en: ${artUrl}`;

                // Try clipboard API; fall back to a selectable popover (required on mobile/HTTP)
                const tryClipboard = navigator.clipboard && typeof navigator.clipboard.writeText === 'function'
                    ? navigator.clipboard.writeText(citation)
                    : Promise.reject(new Error('Clipboard API not available'));

                tryClipboard
                    .then(() => showToast('¡Cita copiada!', '📖', 'bg-guinda'))
                    .catch(() => {
                        // Fallback: show citation in a selectable popover
                        const existingPopover = document.getElementById('citation-popover');
                        if (existingPopover) { existingPopover.remove(); return; }

                        const popover = document.createElement('div');
                        popover.id = 'citation-popover';
                        popover.className = 'fixed inset-0 z-[200] bg-black/50 backdrop-blur-sm flex items-end sm:items-center justify-center p-4';
                        popover.innerHTML = `
                            <div class="bg-white rounded-2xl shadow-2xl w-full max-w-lg overflow-hidden">
                                <div class="flex items-center justify-between px-5 py-3 border-b border-gray-100 bg-guinda/5">
                                    <span class="text-xs font-bold text-guinda uppercase tracking-widest flex items-center gap-2">
                                        <svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M7 8h10M7 12h4m1 8l-4-4H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-3l-4 4z"></path></svg>
                                        Cita formal
                                    </span>
                                    <button id="citation-popover-close" class="text-gray-400 hover:text-guinda transition-colors text-lg leading-none">×</button>
                                </div>
                                <div class="p-5">
                                    <p class="text-[11px] text-gray-400 mb-2">Mantén pulsado el texto para seleccionar y copiar:</p>
                                    <textarea id="citation-text-area" readonly
                                        class="w-full text-xs text-gray-700 border border-gray-100 rounded-xl p-3 resize-none focus:outline-none bg-gray-50 leading-relaxed font-light select-all"
                                        rows="4">${citation}</textarea>
                                    <button id="citation-copy-btn" class="mt-3 w-full py-2.5 bg-guinda text-white text-xs font-semibold rounded-xl hover:bg-guinda/90 transition-colors">
                                        Copiar cita
                                    </button>
                                </div>
                            </div>`;

                        document.body.appendChild(popover);

                        // Auto-select text for easy copying
                        setTimeout(() => {
                            const ta = document.getElementById('citation-text-area');
                            if (ta) { ta.focus(); ta.select(); }
                        }, 100);

                        // Copy button inside popover (second attempt, now with user gesture)
                        document.getElementById('citation-copy-btn')?.addEventListener('click', () => {
                            const ta = document.getElementById('citation-text-area');
                            if (ta) {
                                ta.select();
                                try { document.execCommand('copy'); } catch (_) {}
                                if (navigator.clipboard) {
                                    navigator.clipboard.writeText(citation).catch(() => {});
                                }
                                showToast('¡Cita copiada!', '📖', 'bg-guinda');
                                popover.remove();
                            }
                        });

                        // Close handlers
                        document.getElementById('citation-popover-close')?.addEventListener('click', () => popover.remove());
                        popover.addEventListener('click', (e) => { if (e.target === popover) popover.remove(); });
                    });
            };
        }

        // Wire all share platform buttons
        const shareActions = {
            'share-text-btn': () => shareArticleText(item),
            'share-image-btn': () => shareArticleImage(item),
            'share-telegram-btn': () => shareArticleVia(item, 'telegram'),
            'share-twitter-btn': () => shareArticleVia(item, 'twitter'),
            'share-email-btn': () => shareArticleVia(item, 'email'),
        };
        Object.entries(shareActions).forEach(([btnId, action]) => {
            const btn = document.getElementById(btnId);
            if (btn) btn.onclick = () => { shareMenu?.classList.add('hidden'); action(); };
        });

        readerSource?.destroy();
        readerSource = mountReaderSource(readerOriginal, item);
        modalContent.scrollTop = 0;
        setReaderMode(readerMode);
        readerControls.sync();

        // Update URL for sharing
        if (updateHistory) setHash(`#art-${encodeURIComponent(id)}`);

        detailModal.classList.remove('hidden');
        detailModal.classList.add('flex');
        document.body.classList.add('reader-modal-open');
        if (firstOpen) closeModal.focus({ preventScroll: true });
        
        if (typeof anime !== 'undefined') {
            anime({
                targets: modalPanel,
                scale: [0.9, 1],
                opacity: [0, 1],
                easing: 'easeOutElastic(1, .6)',
                duration: 800
            });
        }

        // Wire share-link-btn if present
        const shareLinkBtn = document.getElementById('share-link-btn');
        if (shareLinkBtn) {
            shareLinkBtn.onclick = () => {
                shareMenu?.classList.add('hidden');
                const url = articleShareUrl(item);
                navigator.clipboard.writeText(url).then(() => showToast('¡Enlace copiado!', '🔗', 'bg-blue-600'));
            };
        }

        // Animation
        setTimeout(() => {
            modalPanel.classList.remove('scale-95', 'opacity-0');
            modalPanel.classList.add('scale-100', 'opacity-100');
        }, 10);
    }

    function closeModalFunc() {
        readerOpenRequest++;
        const returnContext = explorerModalReturn;
        explorerModalReturn = null;
        setHash(returnContext?.hash || viewBehindReader || null);
        modalPanel.classList.remove('scale-100', 'opacity-100');
        modalPanel.classList.add('scale-95', 'opacity-0');

        closeModalTimer = setTimeout(() => {
            detailModal.classList.add('hidden');
            detailModal.classList.remove('flex');
            releaseReader();
            restoreExplorerPosition(returnContext);
            landIfBare(); // arrived straight at the article: there was nothing behind it
            if (!returnContext && readerReturnFocus?.isConnected) readerReturnFocus.focus({ preventScroll: true });
        }, 300);
    }

    // ── Atajos de teclado ─────────────────────────────────────────────────────
    function showKeyboardHelp() {
        let helpModal = document.getElementById('keyboard-help-modal');
        if (helpModal) { helpModal.remove(); return; }
        helpModal = document.createElement('div');
        helpModal.id = 'keyboard-help-modal';
        helpModal.className = 'fixed inset-0 z-[200] bg-black/60 backdrop-blur-sm flex items-center justify-center p-4';
        helpModal.innerHTML = `
            <div class="bg-white rounded-2xl shadow-2xl w-full max-w-sm p-6 animate-fade-in-up">
                <div class="flex items-center justify-between mb-5">
                    <h3 class="font-bold text-gray-800 text-sm flex items-center gap-2">
                        <svg class="w-4 h-4 text-guinda" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 18h.01M8 21h8a2 2 0 002-2V5a2 2 0 00-2-2H8a2 2 0 00-2 2v14a2 2 0 002 2z"/></svg>
                        Atajos de Teclado
                    </h3>
                    <button id="kbd-help-close" class="text-gray-400 hover:text-guinda transition-colors text-lg leading-none">×</button>
                </div>
                <div class="space-y-2.5 text-xs">
                    ${[
                ['/', 'Enfocar el buscador'],
                ['Esc', 'Cerrar modal / panel'],
                ['← →', 'Artículo anterior / siguiente'],
                ['?', 'Mostrar esta ayuda'],
                ['f', 'Agregar/quitar de favoritos'],
                ['c', 'Copiar texto del artículo'],
            ].map(([key, desc]) => `
                        <div class="flex items-center justify-between">
                            <span class="text-gray-500">${desc}</span>
                            <kbd class="bg-gray-100 border border-gray-200 rounded px-2 py-0.5 font-mono text-[11px] text-gray-700 shadow-sm">${key}</kbd>
                        </div>
                    `).join('')}
                </div>
                <div class="mt-5 pt-4 border-t border-gray-50 text-[10px] text-gray-400 text-center">
                    Presiona <kbd class="bg-gray-100 border border-gray-200 rounded px-1.5 py-0.5 font-mono text-[10px]">?</kbd> para abrir esta ayuda
                </div>
            </div>
        `;
        document.body.appendChild(helpModal);
        helpModal.addEventListener('click', (e) => { if (e.target === helpModal) helpModal.remove(); });
        document.getElementById('kbd-help-close')?.addEventListener('click', () => helpModal.remove());
    }

    // ── Análisis de Temas Transversales ──────────────────────────────────────────
    function showAnalisisView(...args) { return withProgress(() => showAnalisisViewNow(...args)); }
    async function showAnalisisViewNow(state = {}, { updateHistory = true } = {}) {
        if (searchInput) searchInput.value = '';
        currentSearchQuery = '';
        currentFilters = { type: 'all', law: 'all', artNum: '' };
        
        explorerViewHash = explorerHash(state);
        if (updateHistory) setHash(explorerViewHash);
        destroyTOC();
        hideGlobalSearch();
        setActiveNav('nav-analisis');
        document.getElementById('search-filters')?.remove();
        document.querySelector('.pagination-nav')?.remove();
        heroSection.classList.add('hidden');
        quickFilters.classList.add('hidden');
        statsMinimal.classList.add('hidden');
        resultsContainer.classList.add('hidden', 'opacity-0');
        resultsContainer.innerHTML = '';
        if (lawDetailContainer) lawDetailContainer.classList.add('hidden', 'opacity-0');
        document.getElementById('admin-ingest-container')?.classList.add('hidden', 'opacity-0');

        mainContainer.classList.remove('justify-center', 'pt-24');
        mainContainer.classList.add('pt-8');

        const analisisContainer = document.getElementById('analisis-container');
        if (!analisisContainer) return;
        analisisContainer.classList.remove('hidden');
        setTimeout(() => analisisContainer.classList.remove('opacity-0'), 50);

        const { renderAnalisisView } = await import('./analisis.js');
        await renderAnalisisView(analisisContainer, state);
    }
    // ── Fin Análisis ─────────────────────────────────────────────────────────────

    document.getElementById('keyboard-help-btn')?.addEventListener('click', showKeyboardHelp);
    
    // Wire Ayuda nav items to show the help modal

    document.addEventListener('keydown', (e) => {
        const tag = e.target.tagName;
        const inInput = tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || e.target.isContentEditable;
        const modalOpen = !detailModal.classList.contains('hidden');

        if (modalOpen && e.key === 'Tab' && modalPanel.contains(document.activeElement)) {
            const focusable = [...modalPanel.querySelectorAll('button:not([disabled]), a[href], input, select, textarea, summary, [tabindex="0"]')]
                .filter(el => el.getClientRects().length && !el.closest('[hidden], .hidden') && (!el.closest('details:not([open])') || el.tagName === 'SUMMARY'));
            const first = focusable[0], last = focusable[focusable.length - 1];
            if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last?.focus(); }
            if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first?.focus(); }
        }

        // ? — keyboard help (anywhere except inputs)
        if (e.key === '?' && !inInput) {
            e.preventDefault();
            showKeyboardHelp();
            return;
        }

        // Esc — close things
        if (e.key === 'Escape') {
            const settings = modalOpen && modalPanel.querySelector('.reader-settings[open]');
            if (settings) { settings.open = false; settings.querySelector('summary').focus(); return; }
            // Close keyboard help
            const khm = document.getElementById('keyboard-help-modal');
            if (khm) { khm.remove(); return; }
            // Close TOC panel
            const tocPanel = document.getElementById('toc-panel');
            if (tocPanel && !tocPanel.classList.contains('translate-y-full')) {
                tocPanel.classList.add('translate-y-full');
                document.body.style.overflow = '';
                return;
            }
            // Close detail modal
            if (modalOpen) { closeModalFunc(); return; }
            // Close compare modal
            const compareModalEl = document.getElementById('compare-modal');
            if (compareModalEl && !compareModalEl.classList.contains('hidden')) { closeCompareModal(); return; }
            return;
        }

        // / — focus search (not in input)
        if (e.key === '/' && !inInput) {
            e.preventDefault();
            // The landing has its own box on screen.
            const landingBox = !modalOpen && landingView ? document.querySelector('#landing-search input') : null;
            if (landingBox) {
                landingBox.focus();
                landingBox.select();
                return;
            }
            if (!modalOpen && (globalSearchWrapper.classList.contains('hidden') || document.documentElement.classList.contains('route-wait'))) resetToHero();
            if (searchInput) {
                searchInput.focus();
                searchInput.select();
            }
            return;
        }

        // Arrow navigation (only when modal is open and not in input)
        if (modalOpen && !inInput && !e.target.closest('button, a, summary, #reader-original')) {
            if (e.key === 'ArrowRight') {
                e.preventDefault();
                document.getElementById('modal-next-btn')?.click();
                return;
            }
            if (e.key === 'ArrowLeft') {
                e.preventDefault();
                document.getElementById('modal-prev-btn')?.click();
                return;
            }
            // f — toggle favorite
            if (e.key === 'f' || e.key === 'F') {
                e.preventDefault();
                document.getElementById('modal-bookmark-btn')?.click();
                return;
            }
            // c — copy text
            if ((e.key === 'c' || e.key === 'C') && !e.ctrlKey && !e.metaKey) {
                e.preventDefault();
                document.getElementById('copy-btn')?.click();
                return;
            }
        }
    });
    // ── Fin Atajos ────────────────────────────────────────────────────────────

    if (closeModal) closeModal.addEventListener('click', closeModalFunc);

    // Close on click outside
    detailModal?.addEventListener('click', (e) => {
        if (e.target === detailModal) closeModalFunc();
    });

    // Copy functionality
    if (copyBtn) {
        copyBtn.addEventListener('click', () => {
            const text = modalContent.innerText;
            navigator.clipboard.writeText(text).then(() => {
                const originalText = copyBtn.innerHTML;
                copyBtn.innerHTML = `<span class="text-verde font-bold">¡Copiado!</span>`;
                setTimeout(() => {
                    copyBtn.innerHTML = originalText;
                }, 2000);
            });
        });
    }

    // ── Auth UI ───────────────────────────────────────────────────────────────
    function initAuthUI() {
        const loginBtn = document.getElementById('nav-login-btn');
        const mobileLoginBtn = document.getElementById('mobile-nav-login-btn');
        const authModal = document.getElementById('auth-modal');
        const closeAuthModalBtn = document.getElementById('close-auth-modal');
        const authForm = document.getElementById('auth-form');
        const authNameGroup = document.getElementById('auth-name-group');
        const authNameInput = document.getElementById('auth-name');
        const authNameError = document.getElementById('auth-name-error');
        const authEmailInput = document.getElementById('auth-email');
        const authPasswordInput = document.getElementById('auth-password');
        const authSubmitBtn = document.getElementById('auth-submit-btn');
        const authLogoutBtn = document.getElementById('auth-logout-btn');
        const authMsgEl = document.getElementById('auth-msg');
        const authLoggedIn = document.getElementById('auth-logged-in');
        const authUserName = document.getElementById('auth-user-name');
        const authUserEmail = document.getElementById('auth-user-email');
        const navUserLabel = document.getElementById('nav-user-label');
        const mobileUserLabel = document.getElementById('mobile-user-label');
        const authTabsEl = document.getElementById('auth-tabs');
        const authTabBtns = document.querySelectorAll('.auth-tab');

        let currentTab = 'login';
        // Admin tools in the account window close it when used.
        document.getElementById('auth-admin-tools')?.addEventListener('click', event => { if (event.target.closest('a')) closeAuthModalBtn?.click(); });
        // Shortcuts: close the account window, then open saved articles or the desk.
        authLoggedIn?.addEventListener('click', event => {
            const go = event.target.closest('[data-account-go]')?.dataset.accountGo;
            if (!go) return;
            closeAuthModalBtn?.click();
            if (go === 'favorites') document.getElementById('nav-favorites')?.click();
            else document.getElementById('desk-toggle')?.click();
        });

        openAuthModal = function () {
            authModal.classList.remove('hidden');
            authModal.classList.add('flex');
            updateAuthModalState();
            if (typeof anime !== 'undefined') {
                const authPanel = document.getElementById('auth-panel');
                if (authPanel) {
                    anime({
                        targets: authPanel,
                        scale: [0.9, 1],
                        opacity: [0, 1],
                        easing: 'easeOutElastic(1, .6)',
                        duration: 800
                    });
                }
            }
        };

        // Other modules (e.g. a locked download) ask for the sign-in modal on a given tab.

        window.addEventListener('auth:open', event => {

            document.querySelector(`.auth-tab[data-tab="${event.detail?.tab === 'register' ? 'register' : 'login'}"]`)?.click();

            openAuthModal();

        });


        closeAuthModal = function () {
            authModal.classList.add('hidden');
            authModal.classList.remove('flex');
            authMsgEl.classList.add('hidden');
        };

        function getUserDisplayName(user) {
            if (!user) return 'Entrar';

            const metadataName = user.user_metadata?.full_name
                || user.user_metadata?.name
                || user.user_metadata?.username;

            if (typeof metadataName === 'string' && metadataName.trim()) {
                return formatUserDisplayName(metadataName);
            }

            if (typeof user.email === 'string' && user.email.includes('@')) {
                return formatUserDisplayName(user.email.split('@')[0].replace(/[._-]+/g, ' '));
            }

            return 'Usuario';
        }

        function normalizeUserName(value) {
            return value.replace(/\s+/g, ' ').trim();
        }

        function formatUserDisplayName(value) {
            const normalized = normalizeUserName(value);
            if (!normalized) return '';

            return normalized
                .split(' ')
                .filter(Boolean)
                .map(part => {
                    if (part.includes('-')) {
                        return part
                            .split('-')
                            .map(token => token ? token.charAt(0).toUpperCase() + token.slice(1).toLowerCase() : '')
                            .join('-');
                    }

                    return part.charAt(0).toUpperCase() + part.slice(1).toLowerCase();
                })
                .join(' ');
        }

        function validateUserName(value) {
            const normalized = normalizeUserName(value);

            if (!normalized) {
                return 'Ingresa tu nombre para crear la cuenta.';
            }

            if (normalized.length < 3) {
                return 'El nombre debe tener al menos 3 caracteres.';
            }

            if (/\d/.test(normalized)) {
                return 'El nombre no puede contener números.';
            }

            if (!/^[A-Za-zÁÉÍÓÚÜÑáéíóúüñ' -]+$/.test(normalized)) {
                return 'Usa solo letras, espacios, apóstrofes o guiones.';
            }

            const letterCount = (normalized.match(/[A-Za-zÁÉÍÓÚÜÑáéíóúüñ]/g) || []).length;
            if (letterCount < 3) {
                return 'El nombre debe contener al menos 3 letras.';
            }

            return null;
        }

        function renderNameValidation(message = '') {
            if (!authNameInput || !authNameError) return;

            const hasError = Boolean(message);
            authNameInput.classList.toggle('border-red-300', hasError);
            authNameInput.classList.toggle('focus:ring-red-100', hasError);
            authNameInput.classList.toggle('focus:border-red-400', hasError);
            authNameError.textContent = message;
            authNameError.classList.toggle('hidden', !hasError);
        }

        function updateAuthSubmitState() {
            if (!authSubmitBtn) return;

            if (currentTab !== 'register') {
                authSubmitBtn.disabled = false;
                authSubmitBtn.classList.remove('opacity-60', 'cursor-not-allowed');
                return;
            }

            const nameError = validateUserName(authNameInput?.value || '');
            const canSubmit = !nameError;
            authSubmitBtn.disabled = !canSubmit;
            authSubmitBtn.classList.toggle('opacity-60', !canSubmit);
            authSubmitBtn.classList.toggle('cursor-not-allowed', !canSubmit);
        }

        function updateAuthModalState() {
            const user = getCurrentUser();
            if (user) {
                authForm.classList.add('hidden');
                authTabsEl.classList.add('hidden');
                authLoggedIn.classList.remove('hidden');
                if (authUserName) authUserName.textContent = getUserDisplayName(user);
                authUserEmail.textContent = user.email;
                // Counts on the shortcuts of the account window.
                const counts = { saved: getFavorites().length, desks: getDesks().filter(d => d.ids.length).length, notes: Object.keys(getAllNotes()).length };
                authLoggedIn.querySelectorAll('[data-account-count]').forEach(el => { el.textContent = counts[el.dataset.accountCount] ?? 0; });
                // The little book of the account window: the initials of the display name (or of the e-mail).
                const initialsEl = document.getElementById('auth-user-initials');
                if (initialsEl) {
                    const words = (getUserDisplayName(user) || user.email || '').replace(/@.*/, '').split(/[\s._-]+/).filter(Boolean);
                    initialsEl.textContent = (words.length > 1 ? words[0][0] + words[1][0] : (words[0] || '?').slice(0, 2)).toUpperCase();
                }
            } else {
                authForm.classList.remove('hidden');
                authTabsEl.classList.remove('hidden');
                authLoggedIn.classList.add('hidden');
            }
        }

        // After sign-up: where the email went, that new senders often land in spam, and a resend.
        function showSignupSent(email) {
            const safe = escapeHtml(email);
            const { wrap } = openDialog(`<header><h2 id="sd-title">Confirma tu correo</h2><button type="button" class="sd-x" data-sd-close aria-label="Cerrar">×</button></header>
                <div class="sd-body">
                    <p>Te enviamos un correo a <strong>${safe}</strong> para activar tu cuenta. Abre el mensaje «Confirma tu cuenta del Buscador Jurídico» y toca <strong>Confirmar mi cuenta</strong>.</p>
                    <div class="signup-spam">
                        <strong>¿No lo ves en unos minutos?</strong>
                        <ul>
                            <li>Revisa <strong>Spam</strong> o <strong>Correo no deseado</strong>; en Gmail, también «Promociones».</li>
                            <li>Llega de <strong>avisos@buscador-juridico.com</strong>. Márcalo como «No es spam» para que los siguientes lleguen a tu bandeja.</li>
                            <li>Revisa que el correo esté bien escrito.</li>
                        </ul>
                    </div>
                    <p class="sd-status" role="status" aria-live="polite"></p>
                    <div class="sd-actions"><button type="button" class="sd-secondary" data-resend>Reenviar correo</button><button type="button" class="sd-primary" data-sd-close>Entendido</button></div>
                </div>`, 'sd-title');
            const resend = wrap.querySelector('[data-resend]');
            const status = wrap.querySelector('.sd-status');
            resend.addEventListener('click', async () => {
                resend.disabled = true; status.textContent = 'Enviando…';
                try {
                    await resendConfirmation(email);
                    status.textContent = 'Listo, te lo enviamos de nuevo. Revisa también Spam.';
                } catch (err) {
                    status.textContent = authError(err).text;
                    resend.disabled = false;
                }
            });
        }

        function showAuthMsg(msg, isError = true) {
            authMsgEl.textContent = msg;
            authMsgEl.className = `mb-4 p-3 rounded-lg text-sm font-medium ${isError
                ? 'bg-red-50 text-red-600 border border-red-100'
                : 'bg-green-50 text-green-600 border border-green-100'}`;
        }

        function updateNavLoginBtn(user) {
            const label = user ? getUserDisplayName(user) : 'Entrar';
            if (navUserLabel) navUserLabel.textContent = label;
            // On medium screens the button shows only its icon; the name stays in its tooltip.
            document.getElementById('nav-login-btn')?.setAttribute('title', user ? `Cuenta: ${label}` : 'Entrar');
            if (mobileUserLabel) mobileUserLabel.textContent = label;
            
            // Gestor Visibility (Admin only)
            const navAdmin = document.getElementById('nav-admin');
            const mobileNavAdmin = document.getElementById('mobile-nav-admin');
            // Only accounts the database recognizes as admins see the Gestor.
            const showAdmin = Boolean(user) && isAdmin();
            
            if (navAdmin) navAdmin.classList.toggle('hidden', !showAdmin);
            if (mobileNavAdmin) mobileNavAdmin.classList.toggle('hidden', !showAdmin);
            // Registered users: the owner account only (the database refuses the list to anyone else).
            const showUsers = Boolean(user) && isSiteOwner();
            document.getElementById('nav-usuarios')?.classList.toggle('hidden', !showUsers);
            document.getElementById('mobile-nav-usuarios')?.classList.toggle('hidden', !showUsers);
            // Gestor and Usuarios live in the account window («Administración»), shown when either applies.
            document.getElementById('auth-admin-tools')?.classList.toggle('hidden', !(showAdmin || showUsers));
            if (!user && usersView) { usersView.destroy(); usersView = null; usersShownFor = null; if (location.hash === '#usuarios') setHash(null); }
            // Opened at #usuarios before the session was known: load the list once the owner is confirmed.
            if (showUsers && location.hash === '#usuarios' && usersShownFor !== user.id) { usersShownFor = user.id; showUsersView({ updateHistory: false }); }

            if (loginBtn) {
                loginBtn.classList.toggle('text-guinda', !!user);
                loginBtn.classList.toggle('border-guinda/30', !!user);
            }
        }

        function setAuthTab(nextTab) {
            currentTab = nextTab;
            if (authNameGroup) authNameGroup.classList.toggle('hidden', currentTab !== 'register');
            if (currentTab !== 'register') renderNameValidation('');
            authTabBtns.forEach(t => {
                const active = t.dataset.tab === currentTab;
                t.classList.toggle('bg-white', active);
                t.classList.toggle('shadow', active);
                t.classList.toggle('text-guinda', active);
                t.classList.toggle('text-gray-500', !active);
            });
            authSubmitBtn.textContent = currentTab === 'login' ? 'Iniciar sesión' : 'Crear cuenta';
            updateAuthSubmitState();
            updateGmailHint();
        }

        // Registering with a Gmail address: Google proves the address, so no confirmation email is
        // needed. Suggest it (only when the Google button is on).
        function updateGmailHint() {
            const hint = document.getElementById('auth-gmail-hint');
            const googleOn = !document.getElementById('auth-google')?.classList.contains('hidden');
            const gmail = /@(gmail|googlemail)\.com$/i.test(authEmailInput?.value.trim() || '');
            hint?.classList.toggle('hidden', !(googleOn && gmail && currentTab === 'register'));
        }

        // Open modal
        if (loginBtn) loginBtn.addEventListener('click', openAuthModal);
        if (mobileLoginBtn) mobileLoginBtn.addEventListener('click', () => {
            openAuthModal();
            toggleMobileMenu(false);
        });

        // Close modal
        if (closeAuthModalBtn) closeAuthModalBtn.addEventListener('click', closeAuthModal);
        authModal.addEventListener('click', (e) => { if (e.target === authModal) closeAuthModal(); });

        // Tabs
        authTabBtns.forEach(tab => {
            tab.addEventListener('click', () => {
                setAuthTab(tab.dataset.tab);
                authMsgEl.classList.add('hidden');
            });
        });

        authNameInput?.addEventListener('input', () => {
            if (currentTab !== 'register') return;
            renderNameValidation(validateUserName(authNameInput.value) || '');
            updateAuthSubmitState();
        });

        authNameInput?.addEventListener('blur', () => {
            if (currentTab !== 'register') return;
            renderNameValidation(validateUserName(authNameInput.value) || '');
            updateAuthSubmitState();
        });

        // Google sign-in: the button shows only when the provider is on in Supabase.
        const googleBox = document.getElementById('auth-google');
        googleSignInAvailable().then(on => { if (googleBox) googleBox.classList.toggle('hidden', !on); updateGmailHint(); });
        authEmailInput?.addEventListener('input', updateGmailHint);
        document.getElementById('auth-gmail-google')?.addEventListener('click', () => document.getElementById('auth-google-btn')?.click());
        document.getElementById('auth-google-btn')?.addEventListener('click', async event => {
            const button = event.currentTarget;
            button.disabled = true;
            try {
                await loginWithGoogle();
            } catch {
                button.disabled = false;
                showAuthMsg('No fue posible abrir el acceso con Google. Intenta de nuevo o entra con tu correo.');
            }
        });

        // Form submit
        authForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            const fullName = normalizeUserName(authNameInput?.value || '');
            const email = authEmailInput.value.trim();
            const password = authPasswordInput.value;
            if (!email) { showAuthMsg('Escribe tu correo.'); authEmailInput.focus(); return; }
            if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) { showAuthMsg('Revisa el correo: no tiene un formato válido (ejemplo: nombre@dominio.com).'); authEmailInput.focus(); return; }
            if (!password) { showAuthMsg('Escribe tu contraseña.'); authPasswordInput.focus(); return; }
            if (currentTab === 'register') {
                const nameError = validateUserName(fullName);
                if (nameError) {
                    renderNameValidation(nameError);
                    showAuthMsg(nameError);
                    return;
                }
                renderNameValidation('');
                // Common domain typos (gmial.com…): ask once before creating the account.
                const fixed = suggestDomain(email);
                if (fixed && authForm.dataset.checkedEmail !== email) {
                    authForm.dataset.checkedEmail = email;
                    showAuthMsg(`¿Quisiste decir ${fixed}? Corrígelo o presiona «Crear cuenta» otra vez si tu correo está bien.`);
                    const fix = document.createElement('button');
                    fix.type = 'button'; fix.className = 'auth-resend'; fix.textContent = `Usar ${fixed}`;
                    fix.addEventListener('click', () => { authEmailInput.value = fixed; authMsgEl.classList.add('hidden'); authPasswordInput.focus(); });
                    authMsgEl.append(document.createElement('br'), fix);
                    return;
                }
                const passwordError = password.length < 8 ? 'La contraseña debe tener al menos 8 caracteres.'
                    : !/[A-Za-zÁÉÍÓÚÑáéíóúñ]/.test(password) || !/\d/.test(password) ? 'La contraseña debe combinar letras y números.'
                        : password.toLowerCase() === email.toLowerCase() || password.toLowerCase().includes(email.split('@')[0].toLowerCase()) ? 'La contraseña no debe contener tu correo.'
                            : '';
                if (passwordError) { showAuthMsg(passwordError); authPasswordInput.focus(); return; }
            }

            authSubmitBtn.disabled = true;
            authSubmitBtn.textContent = 'Procesando…';
            authMsgEl.classList.add('hidden');

            try {
                if (currentTab === 'login') {
                    await login(email, password);
                    closeAuthModal();
                    showToast('¡Sesión iniciada!', '✓', 'bg-green-600');
                } else {
                    await register(email, password, fullName);
                    setAuthTab('login');
                    authPasswordInput.value = '';
                    if (authNameInput) authNameInput.value = fullName;
                    closeAuthModal();
                    showSignupSent(email);
                }
            } catch (err) {
                const { text, notConfirmed } = authError(err);
                showAuthMsg(text);
                if (err?.code === 'user_already_exists') {
                    // Shortcuts: go to sign-in with the email ready, or recover the password.
                    const toLogin = document.createElement('button');
                    toLogin.type = 'button'; toLogin.className = 'auth-resend'; toLogin.textContent = 'Iniciar sesión';
                    toLogin.addEventListener('click', () => { setAuthTab('login'); authMsgEl.classList.add('hidden'); authPasswordInput.value = ''; authPasswordInput.focus(); });
                    const toForgot = document.createElement('button');
                    toForgot.type = 'button'; toForgot.className = 'auth-resend'; toForgot.textContent = 'Recuperar contraseña';
                    toForgot.addEventListener('click', () => document.getElementById('auth-forgot')?.click());
                    authMsgEl.append(document.createElement('br'), toLogin, ' ', toForgot);
                }
                if (notConfirmed) {
                    // Offer to send the confirmation email again from here.
                    const resend = document.createElement('button');
                    resend.type = 'button';
                    resend.className = 'auth-resend';
                    resend.textContent = 'Reenviar correo de confirmación';
                    resend.addEventListener('click', async () => {
                        resend.disabled = true; resend.textContent = 'Enviando…';
                        try {
                            await resendConfirmation(email);
                            showAuthMsg(`Te enviamos de nuevo el correo de confirmación a ${email}. Revisa también Spam.`, false);
                        } catch (resendErr) {
                            showAuthMsg(authError(resendErr).text);
                        }
                    });
                    authMsgEl.append(document.createElement('br'), resend);
                }
            } finally {
                authSubmitBtn.disabled = false;
                authSubmitBtn.textContent = currentTab === 'login' ? 'Iniciar sesión' : 'Crear cuenta';
            }
        });

        // Logout
        if (authLogoutBtn) {
            authLogoutBtn.addEventListener('click', async () => {
                await logout();
                closeAuthModal();
                showToast('Sesión cerrada', '👋', 'bg-gray-600');
            });
        }

        // React to auth state changes (login / logout)
        onAuthChange(async (user) => {
            updateNavLoginBtn(user);
            updateAuthModalState();
            // Back from Google: return to the page the reader was on.
            if (user) {
                const back = takeReturnHash();
                if (back && back !== location.hash) location.hash = back;
            }

            if (user) {
                // Load DB data into caches
                try {
                    const [favIds, allNotes] = await Promise.all([dbGetFavorites(), dbGetAllNotes()]);
                    dbFavoritesSet = new Set(favIds);
                    dbNotesMap = new Map(Object.entries(allNotes));
                } catch (e) {
                    console.error('[Auth] Error cargando datos del usuario:', e);
                    dbFavoritesSet = new Set();
                    dbNotesMap = new Map();
                }
            } else {
                dbFavoritesSet = null;
                dbNotesMap = null;
            }

            updateFavoritesBtn();
            // Refresh favorites view if it is currently open
            if (!resultsContainer.classList.contains('hidden') && document.getElementById('fav-cards')) {
                showFavoritesView();
            }
        });
    }
    initAuthUI();
    // ── Fin Auth UI ───────────────────────────────────────────────────────────
    function initAnimations() {
        if (typeof anime === 'undefined') return;

        // Hero cascading entry animation
        anime({
            targets: [
                '#hero-section .flex.items-center.justify-center.gap-3', 
                '#hero-section h1', 
                '#hero-section p'
            ],
            translateY: [20, 0],
            opacity: [0, 1],
            easing: 'easeOutElastic(1, .8)',
            duration: 1200,
            delay: anime.stagger(150, {start: 100})
        });

        // Search container animation
        anime({
            targets: '#global-search-wrapper',
            translateY: [30, 0],
            opacity: [0, 1],
            easing: 'easeOutQuint',
            duration: 1000,
            delay: 400
        });

        // "Busquedas Rapidas" pills animation
        anime({
            targets: '#quick-filters button',
            translateY: [15, 0],
            opacity: [0, 1],
            easing: 'easeOutExpo',
            duration: 800,
            delay: anime.stagger(50, {start: 600})
        });

        // Watermark breathing animation
        anime({
            targets: '#watermark-symbol',
            opacity: [0.02, 0.06],
            scale: [0.95, 1.05],
            easing: 'easeInOutSine',
            duration: 4000,
            direction: 'alternate',
            loop: true
        });

        // Search Input Interactive Focus
        const searchInputEl = document.getElementById('search-input');
        const searchContainerEl = document.getElementById('search-input-container') || searchInputEl.parentElement;
        
        if (searchInputEl && searchContainerEl) {
            searchInputEl.addEventListener('focus', () => {
                anime({
                    targets: searchContainerEl,
                    scale: 1.03,
                    boxShadow: '0 10px 25px -5px rgba(155, 34, 71, 0.15), 0 8px 10px -6px rgba(155, 34, 71, 0.1)',
                    duration: 400,
                    easing: 'easeOutElastic(1, .8)'
                });
            });
            
            searchInputEl.addEventListener('blur', () => {
                anime({
                    targets: searchContainerEl,
                    scale: 1,
                    boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -1px rgba(0, 0, 0, 0.06)',
                    duration: 300,
                    easing: 'easeOutCubic'
                });
            });
        }
    }

    // Initialize initial animations
    initAnimations();

    // Trigger hero animation when resetToHero is called
    const originalResetToHero = resetToHero;
    resetToHero = function(options) {
        originalResetToHero(options);
        if (typeof anime !== 'undefined') {
            anime({
                targets: ['#hero-section', '#global-search-wrapper', '#quick-filters'],
                opacity: [0, 1],
                translateY: [10, 0],
                easing: 'easeOutQuad',
                duration: 600,
                delay: anime.stagger(100)
            });
        }
    };
    if (isBareAddress()) showLandingView({ updateHistory: false });
    else if (location.hash !== '#buscar') document.documentElement.classList.add('route-wait');
}
