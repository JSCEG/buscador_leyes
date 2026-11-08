// What must run right away, and little else: on a slow phone the rest of the app arrives after the first paint.
// Must run before anything imports the Supabase client, which consumes the auth link on load.
import './lib/auth-return.js';
import { prefetchCatalog } from './lib/catalog-prefetch.js';

// Chrome may fire this before the app arrives: install-page.js and install-prompt.js pick it up from here.
window.addEventListener('beforeinstallprompt', event => {
  event.preventDefault();
  window.__beforeInstallEvent = event;
});

prefetchCatalog();
import('./app.js');
