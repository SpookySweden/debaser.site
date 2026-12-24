'use client';
"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.default = ConstitutionPreview;
const jsx_runtime_1 = require("react/jsx-runtime");
const react_1 = require("react");
/**
 * A small live preview of one constitution, under the keys in PREFERENCES (SPEC-constitution.md, step 5; one shown at a
 * time since R1201-09, the one pointed at or on): a tiny window
 * (title line, a key, a filled key) over the desk's tile, made of that material, in the theme that is on now.
 *
 * Why a frame of its own: every material's rules sit on `<html>` (`app/theme/constitution.css`), so a preview drawn in the
 * page would be made of the page's own material too. A same-origin `srcdoc` frame has its own `<html>`: it is handed the
 * page's style sheets and the page's `<html>` attributes (the theme writes its colours there, the fonts their classes),
 * with its own `data-constitution`. No script runs inside it (`sandbox` without `allow-scripts`); the page keeps its
 * attributes copied across as they change, so pressing a theme recolours all eight at once.
 *
 * Cost: drawn only while PREFERENCES is open on a screen wide enough to show it, and only after the window has painted
 * (an idle moment), so opening it is no slower; once drawn the frames are still pictures and dragging anything costs
 * nothing more.
 */
/** The page's `<html>` attributes, onto a preview's, keeping the preview's own constitution. */
function mirror(into, id) {
    const from = document.documentElement;
    for (const attribute of [...into.attributes]) {
        if (!from.hasAttribute(attribute.name))
            into.removeAttribute(attribute.name);
    }
    for (const attribute of [...from.attributes])
        into.setAttribute(attribute.name, attribute.value);
    into.setAttribute('data-constitution', id);
}
/** The filled key on its own: its paper ink sits on the key's ink fill, not on the window behind it, and a string of
 *  its own keeps `check-themes` from reading the two as one pair. */
const FILLED_KEY = '<span class="key key-fill px-1 text-paper [--key-fill:var(--color-ink)]">[ OK ]</span>';
/** The preview's whole document: the page's style sheets in its head, the tiny window in its body. */
function previewDocument(id, label) {
    const sheets = [...document.head.querySelectorAll('link[rel="stylesheet"], style')].map((node) => node.outerHTML).join('');
    // The tile sits on a box inside <body>, not on <body>: with a moving background chosen, the page's `data-backdrop`
    // (copied across) paints <body> black for the canvas behind it, which a preview doesn't have (code review, step 5).
    return `<!doctype html><html data-constitution="${id}"><head><base href="${document.baseURI}">${sheets}</head><body class="m-0 h-dvh overflow-hidden"><div class="desktop-tile flex h-full items-center px-2 font-mono select-none"><div class="frame w-full bg-sun-pale" data-surface="window"><div class="title-line title-window px-2 py-0.5 text-label whitespace-nowrap text-accent-ink"><span>${label}</span></div><div class="flex gap-1 px-2 pb-1.5 text-label whitespace-nowrap"><span class="key px-1">[ OPEN ]</span>${FILLED_KEY}</div></div></div></body></html>`;
}
/** Wide enough to show the previews (they are hidden on a phone, so none is built there). */
const WIDE = '(min-width: 640px)';
function subscribeToWide(listener) {
    const query = window.matchMedia(WIDE);
    query.addEventListener('change', listener);
    return () => query.removeEventListener('change', listener);
}
const isWide = () => window.matchMedia(WIDE).matches;
function ConstitutionPreview({ id, label }) {
    const frame = (0, react_1.useRef)(null);
    const wide = (0, react_1.useSyncExternalStore)(subscribeToWide, isWide, () => false);
    const [source, setSource] = (0, react_1.useState)(null);
    // Shown once the page's colours are on it, so it never flashes in the default ones first.
    const [ready, setReady] = (0, react_1.useState)(false);
    // Built after the window's first paint, in an idle moment, so opening PREFERENCES is not held up by eight documents.
    (0, react_1.useEffect)(() => {
        if (!wide)
            return;
        const idle = window.requestIdleCallback ?? ((run) => window.setTimeout(run, 50));
        const cancel = window.cancelIdleCallback ?? window.clearTimeout;
        const handle = idle(() => setSource(previewDocument(id, label)));
        return () => cancel(handle);
    }, [wide, id, label]);
    // The page's theme (and anything else written on <html>) followed as it changes.
    (0, react_1.useEffect)(() => {
        if (source === null || !wide)
            return;
        const element = frame.current;
        if (element === null)
            return;
        const sync = () => {
            const root = element.contentDocument?.documentElement;
            if (root)
                mirror(root, id);
        };
        const loaded = () => {
            sync();
            setReady(true);
        };
        element.addEventListener('load', loaded);
        sync();
        const observer = new MutationObserver(sync);
        observer.observe(document.documentElement, { attributes: true });
        return () => {
            element.removeEventListener('load', loaded);
            observer.disconnect();
        };
    }, [source, wide, id]);
    return (
    // Drawn at twice the size and shown at half, so outlines, corners and patterns keep their real proportions in a strip
    // as wide as the keys above it and the height of one of them.
    (0, jsx_runtime_1.jsx)("span", { "aria-hidden": "true", className: "block h-8 w-80 max-w-full shrink-0 overflow-hidden max-sm:hidden", "data-constitution-preview": id, children: source === null || !wide ? null : ((0, jsx_runtime_1.jsx)("iframe", { ref: frame, srcDoc: source, sandbox: "allow-same-origin", tabIndex: -1, title: `${label} preview`, className: `pointer-events-none block h-16 w-160 origin-top-left scale-50 border-0 ${ready ? '' : 'invisible'}` })) }));
}
