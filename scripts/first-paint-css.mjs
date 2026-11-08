/**
 * The landing's first screen paints from index.html alone. So that it paints styled without waiting for the stylesheet,
 * the build copies into index.html the rules that touch that screen: the shell, the landing and the outer box of every
 * other piece of the page. The whole stylesheet still arrives with the app and repeats them in the same order, so the
 * final look does not depend on this copy, which comes out of the real CSS on each build and cannot fall behind.
 * Whatever is not on the landing keeps the page hidden until that stylesheet arrives (see index.html).
 */
import { JSDOM } from 'jsdom';
import postcss from 'postcss';

const STATE_ONLY = /:(hover|active|focus|focus-visible|focus-within)\b/;
const THEME = /\[data-theme[^\]]*\]|\.dark-mode\b/g;
// The minifier writes ::before as :before.
const PSEUDO_ELEMENT = /::?(before|after|first-line|first-letter)\b|::[\w-]+(\([^)]*\))?|:-(webkit|moz|ms)-[\w-]+(\([^)]*\))?/g;

function firstScreen(html) {
    const { document } = new JSDOM(html).window;
    const root = document.documentElement;
    root.classList.add('landing-on');
    const shown = new Set([root, document.body, ...document.body.children]);
    for (const selector of ['.bu-riel', '.bu-cab-m', '#landing-view']) {
        document.querySelectorAll(`${selector}, ${selector} *`).forEach(element => shown.add(element));
    }
    return { document, shown };
}

/** Whether the selector can touch the first screen. When in doubt (a selector the parser does not know) it stays. */
function reachesFirstScreen(selector, { document, shown }) {
    if (STATE_ONLY.test(selector)) return false;
    const plain = selector.replace(PSEUDO_ELEMENT, '').replace(THEME, '').trim();
    if (!plain) return true; // a theme's own variables: [data-theme="dark"] { … }
    try {
        return [...document.querySelectorAll(plain)].some(element => shown.has(element));
    } catch {
        return true;
    }
}

/** @returns {string} the rules of `css` that the static first screen of `html` needs, in their original order */
export function firstPaintCss(css, html) {
    const screen = firstScreen(html);
    const tree = postcss.parse(css);
    const animations = new Set();
    const keyframes = [];
    tree.walk(node => {
        if (node.type === 'comment') { node.remove(); return; }
        if (node.type === 'atrule') {
            const name = node.name.toLowerCase();
            if (name === 'keyframes' || name.endsWith('-keyframes')) { keyframes.push(node); return; }
            if (name === 'page' || name === 'charset' || (name === 'media' && /^print\b/.test(node.params.trim()))) node.remove();
            return;
        }
        if (node.type !== 'rule' || node.parent?.type === 'atrule' && /keyframes$/i.test(node.parent.name)) return;
        const kept = node.selectors.filter(selector => reachesFirstScreen(selector, screen));
        if (!kept.length) { node.remove(); return; }
        node.selectors = kept;
        node.walkDecls(/^animation(-name)?$/, decl => decl.value.split(/[\s,]+/).forEach(word => animations.add(word)));
    });
    keyframes.filter(node => !animations.has(node.params.trim())).forEach(node => node.remove());
    // What the walk left empty, innermost first.
    let emptied = true;
    while (emptied) {
        emptied = false;
        tree.walkAtRules(node => {
            if (node.nodes && !node.nodes.length) { node.remove(); emptied = true; }
        });
    }
    return tree.toString().replace(/<\/style/gi, '<\\/style');
}

/** The app chunk's stylesheet goes from a link to the rules of the first screen, and the app is asked for right away. */
export function firstPaintCssPlugin({ entry = 'src/app.js' } = {}) {
    return {
        name: 'first-paint-css',
        apply: 'build',
        transformIndexHtml: {
            order: 'post',
            handler(html, { bundle }) {
                if (!bundle) return html;
                const app = Object.values(bundle).find(file => file.type === 'chunk' && file.moduleIds.some(id => id.replace(/\\/g, '/').endsWith(entry)));
                if (!app) throw new Error(`first-paint-css: no encontré ${entry} en el paquete`);
                const sheets = [...app.viteMetadata.importedCss];
                const chunks = [app.fileName, ...app.imports];
                const css = sheets.map(file => String(bundle[file].source)).join('\n');
                const tags = [
                    `<style>${firstPaintCss(css, html)}</style>`,
                    ...sheets.map(file => `<link rel="preload" as="style" crossorigin href="/${file}">`),
                    // Any other address waits for the whole sheet to paint: it applies it without waiting for main.js.
                    `<script>if(!document.documentElement.classList.contains('landing-on'))${JSON.stringify(sheets)}.forEach(function(f){var l=document.createElement('link');l.rel='stylesheet';l.crossOrigin='';l.href='/'+f;document.head.append(l)})</script>`,
                    ...chunks.map(file => `<link rel="modulepreload" crossorigin href="/${file}">`),
                    `<noscript>${sheets.map(file => `<link rel="stylesheet" href="/${file}">`).join('')}</noscript>`,
                ].join('\n');
                return html.replace('</head>', `${tags}\n</head>`);
            },
        },
    };
}
