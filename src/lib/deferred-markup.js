/**
 * Markup that does not travel in index.html. The sign-in form (with its password field and the Google button) and the
 * content manager are written into the page by JavaScript: sign-in on startup, the manager only for admins. Anti-phishing
 * filters (Bitdefender blocked the site as «Phishing») read the HTML the server sends, and a young domain that ships a
 * hidden password form and a Google button in it looks like a credential trap.
 */

const AUTH_MODAL = `
    <div id="auth-modal"
        class="fixed inset-0 bg-black/60 z-[60] hidden items-center justify-center p-4 backdrop-blur-sm">
        <div id="auth-panel" class="bg-white rounded-2xl shadow-2xl w-full max-w-sm p-8 relative">
            <button id="close-auth-modal"
                class="absolute top-4 right-4 p-1 text-gray-400 hover:text-gray-600 transition-colors"
                aria-label="Cerrar">
                <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12" />
                </svg>
            </button>

            <!-- Tabs (login / register) -->
            <div id="auth-tabs" class="flex mb-6 bg-gray-100 rounded-xl p-1 gap-1">
                <button data-tab="login"
                    class="auth-tab flex-1 py-2 text-sm font-semibold rounded-lg transition-all bg-white shadow text-guinda">Iniciar
                    sesión</button>
                <button data-tab="register"
                    class="auth-tab flex-1 py-2 text-sm font-semibold rounded-lg transition-all text-gray-500 hover:text-guinda">Registrarse</button>
            </div>

            <!-- Error / success message -->
            <div id="auth-msg" class="hidden mb-4 p-3 rounded-lg text-sm font-medium"></div>

            <!-- Form (visible when not logged in) -->
            <form id="auth-form" autocomplete="on" novalidate>
                <!-- Shown only when the Google provider is on in Supabase (auth.js googleSignInAvailable) -->
                <div id="auth-google" class="hidden mb-5">
                    <button type="button" id="auth-google-btn"
                        class="w-full flex items-center justify-center gap-3 py-3 bg-white border border-gray-300 rounded-xl font-semibold text-sm text-gray-700 hover:bg-gray-50 transition-colors">
                        <svg class="w-5 h-5" viewBox="0 0 48 48" aria-hidden="true"><path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z"/><path fill="#FF3D00" d="m6.3 14.7 6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"/><path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-7.9l-6.5 5C9.5 39.6 16.2 44 24 44z"/><path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z"/></svg>
                        Continuar con Google
                    </button>
                    <div class="flex items-center gap-3 mt-5 text-[11px] font-bold uppercase tracking-widest text-gray-400">
                        <span class="flex-1 h-px bg-gray-200"></span>o con tu correo<span class="flex-1 h-px bg-gray-200"></span>
                    </div>
                </div>
                <div class="mb-4 hidden" id="auth-name-group">
                    <label for="auth-name" class="block text-xs font-bold text-gray-500 uppercase tracking-widest mb-1.5">Nombre de
                        usuario</label>
                    <input type="text" id="auth-name" autocomplete="name"
                        class="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-guinda/30 focus:border-guinda transition-colors text-sm"
                        placeholder="Nombre y apellido">
                    <p id="auth-name-error" class="hidden mt-2 text-[11px] font-medium text-red-600"></p>
                </div>
                <div class="mb-4">
                    <label for="auth-email" class="block text-xs font-bold text-gray-500 uppercase tracking-widest mb-1.5">Correo
                        electrónico</label>
                    <input type="email" id="auth-email" autocomplete="email"
                        class="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-guinda/30 focus:border-guinda transition-colors text-sm"
                        placeholder="tucorreo@ejemplo.com">
                    <!-- Gmail typed while registering: suggest Google (no confirmation email needed) -->
                    <div id="auth-gmail-hint" class="hidden mt-2 p-3 rounded-xl bg-guinda/5 border border-guinda/15 text-[12.5px] leading-snug text-gray-600">
                        <b class="text-gray-800">¿Tienes Gmail?</b> Entra con <b>Continuar con Google</b>: es más rápido y no tienes que confirmar tu correo.
                        <button type="button" id="auth-gmail-google" class="block mt-2 font-semibold text-guinda underline">Usar Continuar con Google</button>
                    </div>
                </div>
                <div class="mb-6">
                    <label for="auth-password"
                        class="block text-xs font-bold text-gray-500 uppercase tracking-widest mb-1.5">Contraseña</label>
                    <input type="password" id="auth-password" autocomplete="current-password"
                        class="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-guinda/30 focus:border-guinda transition-colors text-sm"
                        placeholder="••••••••">
                </div>
                <button type="submit" id="auth-submit-btn"
                    class="w-full py-3 bg-guinda text-white rounded-xl font-semibold text-sm hover:bg-guinda/90 transition-colors shadow-lg shadow-guinda/20">
                    Iniciar sesión
                </button>
            </form>

            <!-- Logged-in state (visible when authenticated) -->
            <div id="auth-logged-in" class="hidden bu-cuenta" role="group" aria-label="Mi cuenta">
                <div class="bu-cuenta-id">
                    <span class="bu-cuenta-libro" id="auth-user-initials" aria-hidden="true"></span>
                    <div class="bu-cuenta-quien">
                        <p class="bu-cuenta-nombre" id="auth-user-name"></p>
                        <p class="bu-cuenta-correo" id="auth-user-email"></p>
                    </div>
                </div>
                <nav class="bu-cuenta-accesos" aria-label="Lo tuyo">
                    <button type="button" data-account-go="favorites"><b data-account-count="saved">0</b><span>Guardados</span></button>
                    <button type="button" data-account-go="desk"><b data-account-count="desks">0</b><span>Mesas</span></button>
                    <button type="button" data-account-go="favorites"><b data-account-count="notes">0</b><span>Notas</span></button>
                </nav>
                <!-- Owner/admin tools: only accounts the database recognizes see them. -->
                <div id="auth-admin-tools" class="auth-admin-tools hidden">
                    <p class="auth-admin-title">Administración</p>
                    <a href="#" id="nav-admin" class="hidden auth-admin-link"><svg class="bux-icon" width="16" height="16" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 6h9M17 6h3M4 12h3M11 12h9M4 18h11M19 18h1"/><circle cx="15" cy="6" r="2"/><circle cx="9" cy="12" r="2"/><circle cx="17" cy="18" r="2"/></svg> Gestor de ingesta</a>
                    <a href="#usuarios" id="nav-usuarios" class="hidden auth-admin-link"><svg class="w-4 h-4" aria-hidden="true" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M17 20h5v-2a4 4 0 00-5-3.9M9 20H2v-2a4 4 0 014-4h3a4 4 0 014 4v2zm4-12a4 4 0 11-8 0 4 4 0 018 0zm6 2a3 3 0 11-6 0 3 3 0 016 0z"/></svg> Usuarios registrados</a>
                </div>
                <button id="auth-logout-btn" type="button" class="bu-btn bu-btn-fantasma bu-cuenta-salir"><svg class="bux-icon" width="18" height="18" viewBox="0 0 24 24" aria-hidden="true"><path d="M10 4H6a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h4"/><path d="M15 16l4-4-4-4M19 12H9"/></svg>Cerrar sesión</button>
            </div>
        </div>
    </div>`;

const ADMIN_PANEL = `
        <div id="admin-ingest-container"
            class="w-full mt-8 hidden opacity-0 transition-opacity duration-500 max-w-5xl mx-auto">
            
            <!-- Admin Navigation Tabs -->
            <div class="flex gap-2 mb-6 bg-gray-100 p-1.5 rounded-2xl w-fit mx-auto shadow-inner">
                <button id="admin-tab-ingest" class="px-6 py-2.5 text-xs font-bold rounded-xl transition-all bg-white shadow-sm text-guinda">
                    Nueva Ingesta PDF
                </button>
                <button id="admin-tab-manage" class="px-6 py-2.5 text-xs font-bold rounded-xl transition-all text-gray-500 hover:text-guinda">
                    Gestión de Acervo
                </button>
            </div>

            <!-- Ingest View -->
            <div id="admin-ingest-view" class="bg-white rounded-2xl border border-gray-200 shadow-xl shadow-gray-200/40 p-8 sm:p-10 relative overflow-hidden">

                <h2 class="text-2xl font-bold text-gray-800 mb-2 font-head flex items-center gap-2">
                    <svg class="w-6 h-6 text-amber-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2"
                            d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 002-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10">
                        </path>
                    </svg>
                    Gestor de Ingesta Serverless
                </h2>
                <p class="text-sm text-gray-500 mb-8 max-w-2xl">Sube documentos PDF oficiales. El sistema extraerá el
                    texto, lo dividirá inteligentemente en artículos y transitorios, verificará colisiones en la base de
                    datos y lo cargará al acervo, todo desde tu navegador.</p>

                <!-- Anti-duplicate Warning Banner -->
                <div id="admin-alert-box"
                    class="hidden mb-6 p-4 rounded-xl border flex items-start gap-3 text-sm text-left">
                    <!-- Dynamic Alert Content -->
                </div>

                <div class="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
                    <div>
                        <label for="admin-input-title" class="block text-xs font-bold text-gray-500 uppercase tracking-widest mb-2">Título de la
                            Ley / Reglamento <span class="text-red-500">*</span></label>
                        <input type="text" id="admin-input-title"
                            class="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-amber-500/50 focus:border-amber-500 transition-colors"
                            placeholder="Ej. Ley de Transición Energética">
                    </div>
                    <div>
                        <label for="admin-input-siglas" class="block text-xs font-bold text-gray-500 uppercase tracking-widest mb-2">Siglas
                            (Opcional)</label>
                        <input type="text" id="admin-input-siglas"
                            class="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-amber-500/50 focus:border-amber-500 transition-colors"
                            placeholder="Ej. LTE">
                    </div>
                </div>

                <div class="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
                    <div>
                        <label for="admin-input-url" class="block text-xs font-bold text-gray-500 uppercase tracking-widest mb-2">Enlace al Documento Original (Opcional)</label>
                        <input type="url" id="admin-input-url"
                            class="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-amber-500/50 focus:border-amber-500 transition-colors"
                            placeholder="https://dof.gob.mx/nota_detalle.php?codigo=...">
                        <p class="text-[10px] text-gray-400 mt-1.5">Si se deja vacío, se generará automáticamente al subir el PDF.</p>
                    </div>
                    <div>
                        <label for="admin-input-fecha" class="block text-xs font-bold text-gray-500 uppercase tracking-widest mb-2">Fecha de Publicación (Opcional)</label>
                        <input type="date" id="admin-input-fecha"
                            class="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-amber-500/50 focus:border-amber-500 transition-colors">
                        <p class="text-[10px] text-gray-400 mt-1.5">Detectada del encabezado "DOF: dd/mm/yyyy" o pie del documento.</p>
                    </div>
                </div>

                <div class="mb-8">
                    <label for="admin-input-temas" class="block text-xs font-bold text-gray-500 uppercase tracking-widest mb-2">
                        Temas Conceptuales <span class="text-gray-400 font-normal normal-case">(separados por
                            coma)</span>
                    </label>
                    <input type="text" id="admin-input-temas"
                        class="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-amber-500/50 focus:border-amber-500 transition-colors"
                        placeholder="Ej. Generación Eléctrica, Planeación Vinculante, Transición Energética, Obligaciones">
                    <p class="text-[10px] text-gray-400 mt-1.5">De qué trata la ley: conceptos clave que aborda. Se
                        mostrarán en la vista de detalle.</p>
                </div>

                <div class="mb-8">
                    <label for="admin-input-tipo" class="block text-xs font-bold text-gray-500 uppercase tracking-widest mb-2">Tipo de Instrumento Jurídico</label>
                    <select id="admin-input-tipo"
                        class="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-amber-500/50 focus:border-amber-500 transition-colors">
                        <option value="ley">Ley</option>
                        <option value="reglamento">Reglamento</option>
                        <option value="acuerdo">Acuerdo</option>
                        <option value="decreto">Decreto</option>
                        <option value="dacg">DACG (Disposición Administrativa)</option>
                        <option value="nom">NOM (Norma Oficial Mexicana)</option>
                        <option value="permiso">Permiso</option>
                        <option value="manual">Manual / Lineamiento</option>
                        <option value="otros">Otros / No clasificado</option>
                    </select>
                </div>
                <!-- Relación con instrumento existente -->
                <div class="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
                    <div class="md:col-span-2">
                        <label for="admin-input-modifica" class="block text-xs font-bold text-gray-500 uppercase tracking-widest mb-2">¿Modifica un Instrumento Existente? (Opcional)</label>
                        <select id="admin-input-modifica"
                            class="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-amber-500/50 focus:border-amber-500 transition-colors">
                            <option value="">— No, es un instrumento independiente —</option>
                        </select>
                        <p class="text-[10px] text-gray-400 mt-1.5">El instrumento afectado mostrará un aviso de "modificación más reciente" en búsquedas y detalle.</p>
                    </div>
                    <div>
                        <label for="admin-input-modifica-tipo" class="block text-xs font-bold text-gray-500 uppercase tracking-widest mb-2">Tipo de Relación</label>
                        <select id="admin-input-modifica-tipo"
                            class="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-amber-500/50 focus:border-amber-500 transition-colors">
                            <option value="modifica">Modifica</option>
                            <option value="reforma">Reforma</option>
                            <option value="adiciona">Adiciona</option>
                            <option value="abroga">Abroga</option>
                            <option value="sustituye">Sustituye</option>
                        </select>
                    </div>
                </div>

                <!-- Importar desde URL del DOF -->
                <div class="mb-6">
                    <label for="admin-input-dof-url" class="block text-xs font-bold text-gray-500 uppercase tracking-widest mb-2">Importar desde URL del DOF</label>
                    <div class="flex flex-col sm:flex-row gap-3">
                        <input type="text" id="admin-input-dof-url"
                            class="flex-1 px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-amber-500/50 focus:border-amber-500 transition-colors"
                            placeholder="https://dof.gob.mx/nota_detalle.php?codigo=5751234... o solo el código">
                        <button id="admin-btn-dof-import"
                            class="px-6 py-3 bg-amber-600 hover:bg-amber-700 text-white rounded-xl font-medium transition-colors shadow-lg shadow-amber-600/20 disabled:opacity-50 disabled:cursor-not-allowed whitespace-nowrap">
                            Importar nota
                        </button>
                    </div>
                    <p class="text-[10px] text-gray-400 mt-1.5">El texto se descarga directo del API oficial del DOF (SIDOF), sin necesidad de bajar y subir el PDF. Metadatos se autocompletan.</p>
                </div>

                <div class="relative mb-6 text-center">
                    <span class="relative z-10 px-4 bg-white text-xs font-bold text-gray-400 uppercase tracking-widest">o sube el PDF</span>
                    <div class="absolute inset-x-0 top-1/2 h-px bg-gray-200"></div>
                </div>

                <!-- Dropzone -->
                <div id="admin-dropzone"
                    class="border-2 border-dashed border-gray-300 rounded-2xl p-12 text-center hover:border-amber-500 hover:bg-amber-50/30 transition-all duration-300 cursor-pointer group flex flex-col items-center justify-center">
                    <input type="file" id="admin-file-input" class="hidden" accept="application/pdf">
                    <div
                        class="w-16 h-16 bg-gray-100 text-gray-400 group-hover:bg-amber-100 group-hover:text-amber-500 rounded-full flex items-center justify-center mb-4 transition-colors">
                        <svg class="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"
                                d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12">
                            </path>
                        </svg>
                    </div>
                    <h3 class="text-gray-800 font-semibold mb-1">Arrastra tu documento PDF aquí</h3>
                    <p class="text-xs text-gray-400">o haz clic para buscar en tu dispositivo (.pdf)</p>
                    <p id="admin-file-name" class="mt-4 text-sm font-bold text-amber-600 hidden"></p>
                </div>

                <!-- Parse Controls -->
                <div class="mt-6">
                    <label for="admin-structure-mode" class="block text-sm font-semibold text-gray-700 mb-2">Estructura del documento</label>
                    <select id="admin-structure-mode" class="w-full rounded-lg border border-gray-300 p-3 text-sm">
                        <option value="auto">Detectar estructura</option>
                        <option value="articles">Artículos (1, 2, Bis, Primero…)</option>
                        <option value="ordinals">Disposiciones (Primero, Segundo…)</option>
                        <option value="numbered">Numerales principales (1, 2, 3…)</option>
                        <option value="decimal">Apartados decimales (1.1, 1.2…)</option>
                    </select>
                    <p class="mt-2 text-xs text-gray-500">Revisa la numeración y los límites antes de guardar. Si el documento combina varios instrumentos, conserva cada uno por separado.</p>
                </div>
                <div class="mt-8 flex items-center justify-center gap-4">
                    <button id="admin-btn-parse"
                        class="px-8 py-3 bg-primary hover:bg-primary-hover text-on-primary rounded-full font-medium transition-colors shadow-md disabled:opacity-50 disabled:cursor-not-allowed"
                        disabled>
                        Verificar y preprocesar documento
                    </button>
                    <div id="admin-loading-spinner" class="hidden">
                        <svg class="animate-spin h-6 w-6 text-amber-500" xmlns="http://www.w3.org/2000/svg" fill="none"
                            viewBox="0 0 24 24">
                            <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4">
                            </circle>
                            <path class="opacity-75" fill="currentColor"
                                d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z">
                            </path>
                        </svg>
                    </div>
                </div>

                <!-- Preview Area -->
                <div id="admin-preview-area" class="mt-10 pt-10 border-t border-gray-100 hidden">
                    <div class="flex items-center justify-between mb-4">
                        <h4 class="font-bold text-gray-800">Previsualización de Fragmentos (<span
                                id="admin-preview-count">0</span>)</h4>
                        <button id="admin-btn-ingest"
                            disabled
                            class="px-6 py-2 bg-green-600 hover:bg-green-700 text-white rounded-full font-medium text-sm transition-colors shadow-lg shadow-green-600/20 flex items-center gap-2">
                            <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2"
                                    d="M5 13l4 4L19 7"></path>
                            </svg>
                            Guardar fragmentos revisados
                        </button>
                    </div>

                    <div id="admin-review-summary" class="mb-6 text-sm"></div>
                    <!-- Progress Bar -->
                    <div id="admin-progress-wrapper" class="hidden mb-6">
                        <div class="flex justify-between text-xs font-bold text-gray-500 mb-1">
                            <span id="admin-progress-text">Cargando al acervo...</span>
                            <span id="admin-progress-pct">0%</span>
                        </div>
                        <div class="w-full bg-gray-100 rounded-full h-2.5 overflow-hidden">
                            <div id="admin-progress-bar"
                                class="bg-green-600 h-2.5 rounded-full transition-all duration-300"
                                style="width: 0%"></div>
                        </div>
                    </div>

                    <div id="admin-preview-cards"
                        class="grid grid-cols-1 md:grid-cols-2 gap-4 max-h-[400px] overflow-y-auto p-2">
                        <!-- Preview cards injected here -->
                    </div>
                </div>

            </div> <!-- End admin-ingest-view -->

            <!-- Management View (CRUD) -->
            <div id="admin-manage-view" class="bg-white rounded-2xl border border-gray-200 shadow-xl shadow-gray-200/40 p-8 sm:p-10 relative overflow-hidden hidden">
                <div class="flex items-center justify-between mb-8">
                    <div>
                        <h2 class="text-2xl font-bold text-gray-800 mb-2 font-head flex items-center gap-2">
                            <svg class="w-6 h-6 text-guinda" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z"></path>
                            </svg>
                            Gestión de Acervo Jurídico
                        </h2>
                        <p class="text-sm text-gray-500">Edita metadatos, actualiza enlaces o elimina leyes cargadas del sistema.</p>
                    </div>
                    <button id="admin-refresh-laws" class="p-2 text-gray-400 hover:text-guinda transition-colors" title="Actualizar lista">
                        <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"></path></svg>
                    </button>
                </div>

                <div class="overflow-x-auto -mx-8 sm:mx-0">
                    <table class="w-full text-left text-xs">
                        <thead>
                            <tr class="bg-gray-50 border-y border-gray-100">
                                <th class="px-6 py-4 font-bold text-gray-400 uppercase tracking-widest">Instrumento</th>
                                <th class="px-4 py-4 font-bold text-gray-400 uppercase tracking-widest">Siglas</th>
                                <th class="px-4 py-4 font-bold text-gray-400 uppercase tracking-widest text-center">Tipo</th>
                                <th class="px-4 py-4 font-bold text-gray-400 uppercase tracking-widest">Publicación</th>
                                <th class="px-6 py-4 font-bold text-gray-400 uppercase tracking-widest text-right">Acciones</th>
                            </tr>
                        </thead>
                        <tbody id="admin-laws-list" class="divide-y divide-gray-50">
                            <!-- Laws rows injected here -->
                            <tr><td colspan="5" class="py-12 text-center text-gray-400 opacity-0"></td></tr>
                        </tbody>
                    </table>
                </div>
            </div> <!-- End admin-manage-view -->
        </div> <!-- End admin-ingest-container -->`;

/** Adds the sign-in dialog at the end of <body>, once. Run it before anything looks up #auth-*. */
export function mountAuthModal(doc = document) {
    if (doc.getElementById('auth-modal')) return;
    doc.body.insertAdjacentHTML('beforeend', AUTH_MODAL);
}

/** Adds the content manager after #analisis-container, once. Only admins get it. */
export function mountAdminPanel(doc = document) {
    if (doc.getElementById('admin-ingest-container')) return;
    const anchor = doc.getElementById('analisis-container');
    if (anchor) anchor.insertAdjacentHTML('afterend', ADMIN_PANEL);
    else (doc.querySelector('main') || doc.body).insertAdjacentHTML('beforeend', ADMIN_PANEL);
}
