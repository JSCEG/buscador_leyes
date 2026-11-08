/**
 * d3, anime and marked download when a view asks for them, not on arrival. The views keep reading them from
 * globalThis, the way they did when index.html brought them, and still work (or say so) if they do not arrive.
 */
const once = load => {
    let pending = null;
    return () => (pending ||= load().catch(error => { pending = null; throw error; }));
};

/** Only what the site draws with: the map of terms, the search map and the law's chart. */
export const loadD3 = once(() => import('./d3-subset.js').then(d3 => (globalThis.d3 = d3)));

export const loadMarked = once(() => import('marked').then(({ marked }) => (globalThis.marked = marked)));

/** Entrances only: nothing waits for it. Who calls it animates from the next time on. */
export const loadAnime = once(() => import('animejs').then(({ default: anime }) => (globalThis.anime = anime)));
export const wantAnime = () => { loadAnime().catch(() => {}); };

/** An article's text may be Markdown (articleHtml and the reader decide with stricter tests). */
export const mayBeMarkdown = text => /\||\*\*|###/.test(String(text || ''));

/** Resolves when `items` can be drawn: with the parser if any of them needs it, or without it if it failed to load. */
export async function readyToDraw(items) {
    if (items.some(item => mayBeMarkdown(item?.texto))) await loadMarked().catch(() => {});
    return items;
}
