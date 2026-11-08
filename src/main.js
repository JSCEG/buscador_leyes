// What must run right away, and little else: on a slow phone the rest of the app arrives after the first paint.
// Must run before anything imports the Supabase client, which consumes the auth link on load.
import './lib/auth-return.js';
import { prefetchCatalog } from './lib/catalog-prefetch.js';

// Chrome may fire this before the app arrives: install-page.js and install-prompt.js pick it up from here.
window.addEventListener('beforeinstallprompt', event => {
  event.preventDefault();
  window.__beforeInstallEvent = event;
});

// A stylesheet that fails to download must not stop the app: it keeps working, plainer, as with a broken <link>.
window.addEventListener('vite:preloadError', event => {
  if (/CSS/.test(event.payload?.message)) event.preventDefault();
});

prefetchCatalog();
import('./app.js');
