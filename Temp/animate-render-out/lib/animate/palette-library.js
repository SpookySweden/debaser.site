"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.useLibrary = exports.MAX_PALETTE = void 0;
exports.loadLibrary = loadLibrary;
exports.uniqueSwatches = uniqueSwatches;
exports.swatchesOf = swatchesOf;
exports.shownOrder = shownOrder;
exports.keepPalette = keepPalette;
exports.renamePalette = renamePalette;
exports.toggleStar = toggleStar;
exports.deletePalette = deletePalette;
exports.movePalette = movePalette;
exports.replacePalettes = replacePalettes;
exports.markUsed = markUsed;
exports.lastUsedPalette = lastUsedPalette;
/**
 * MY PALETTES (SPEC-pixel-mode.md, "Palettes"): palettes a person keeps, named, ordered, starred ones on top, and the last one used,
 * which a new pixel project opens with. Kept in this browser, and signed in also on the server (push 5, `palette-sync.ts`).
 */
const zustand_1 = require("zustand");
const KEY = 'debaser.animate.palettes';
exports.MAX_PALETTE = 256;
exports.useLibrary = (0, zustand_1.create)(() => ({ palettes: [], last: null, loaded: false }));
function readStored() {
    try {
        const raw = localStorage.getItem(KEY);
        if (raw !== null) {
            const stored = JSON.parse(raw);
            const palettes = Array.isArray(stored.palettes) ? stored.palettes.filter((p) => typeof p?.id === 'string' && Array.isArray(p.swatches)) : [];
            return { palettes, last: Array.isArray(stored.last) ? stored.last : null };
        }
    }
    catch {
        // A blocked store: start empty.
    }
    return { palettes: [], last: null };
}
/** Reads MY PALETTES from the browser, once, when the colours panel first opens. */
function loadLibrary() {
    if (exports.useLibrary.getState().loaded)
        return;
    exports.useLibrary.setState({ ...readStored(), loaded: true });
}
function write(change) {
    loadLibrary();
    exports.useLibrary.setState(change);
    const { palettes, last } = exports.useLibrary.getState();
    try {
        localStorage.setItem(KEY, JSON.stringify({ palettes, last }));
    }
    catch {
        // Kept for this visit only.
    }
}
/** One swatch per colour, in the order they came, at most 256: a palette strip has no use for the same colour twice. */
function uniqueSwatches(swatches) {
    const seen = new Set();
    const out = [];
    for (const swatch of swatches) {
        const colour = swatch.colour.toLowerCase();
        if (seen.has(colour) || out.length >= exports.MAX_PALETTE)
            continue;
        seen.add(colour);
        out.push({ name: (swatch.name || colour.slice(1)).toUpperCase().slice(0, 24), colour });
    }
    return out;
}
function swatchesOf(colours) {
    return uniqueSwatches(colours.map((colour) => ({ name: colour.slice(1), colour })));
}
/** Starred first, otherwise in the order the person put them. */
function shownOrder(palettes) {
    return [...palettes.filter((p) => p.starred), ...palettes.filter((p) => !p.starred)];
}
function keepPalette(name, swatches) {
    loadLibrary();
    const id = `pal_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
    const palettes = exports.useLibrary.getState().palettes;
    const clean = name.trim().toUpperCase().slice(0, 32) || `MY PALETTE ${palettes.length + 1}`;
    write({ palettes: [...palettes, { id, name: clean, swatches: uniqueSwatches(swatches), starred: false }] });
    return id;
}
function renamePalette(id, name) {
    const clean = name.trim().toUpperCase().slice(0, 32);
    if (clean === '')
        return;
    write({ palettes: exports.useLibrary.getState().palettes.map((p) => (p.id === id ? { ...p, name: clean } : p)) });
}
function toggleStar(id) {
    write({ palettes: exports.useLibrary.getState().palettes.map((p) => (p.id === id ? { ...p, starred: !p.starred } : p)) });
}
function deletePalette(id) {
    write({ palettes: exports.useLibrary.getState().palettes.filter((p) => p.id !== id) });
}
/** Moves a palette one place up (-1) or down (1) among those shown with it (starred among starred, the rest among the rest). */
function movePalette(id, by) {
    const shown = shownOrder(exports.useLibrary.getState().palettes);
    const at = shown.findIndex((p) => p.id === id);
    const to = at + by;
    if (at < 0 || to < 0 || to >= shown.length || shown[to].starred !== shown[at].starred)
        return;
    [shown[at], shown[to]] = [shown[to], shown[at]];
    write({ palettes: shown });
}
/** The whole list at once: the server copy's merge (`palette-sync.ts`) and its answers (a palette's server id). */
function replacePalettes(palettes) {
    write({ palettes });
}
/** Remembers the palette just loaded into the strip, for the next new pixel project. */
function markUsed(swatches) {
    write({ last: uniqueSwatches(swatches) });
}
/** The palette a new pixel project opens with: the last one used, or null for the house palette. */
function lastUsedPalette() {
    const last = readStored().last;
    return last !== null && last.length > 0 ? last : null;
}
