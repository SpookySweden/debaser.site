"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.newPassage = exports.FADES = exports.PASSAGE = void 0;
exports.passageBegins = passageBegins;
exports.passageOver = passageOver;
exports.passageFades = passageFades;
/**
 * FOUR WAYS OF SEEING, one layer passing into the next: the picture as it was stands still, and the new one takes it over dot by dot, in the
 * dither's own order and from the middle out, over `PASSAGE.seconds`. One picture is worked out a frame, never two: the old one is only kept.
 * Pure but for the buffers; the clock is the caller's.
 */
exports.PASSAGE = { seconds: 0.7, spread: 0.6 };
/** A galaxy seen whole (HEARTH) goes over as light does, every cell at once and evenly, for so long; and the longest it waits for what the new way needs (seconds). */
exports.FADES = { seconds: 0.5, waits: 0.6 };
const newPassage = () => ({ was: new Uint32Array(0), seen: '', began: -Infinity, asked: -Infinity });
exports.newPassage = newPassage;
const BAYER = [0, 32, 8, 40, 2, 34, 10, 42, 48, 16, 56, 24, 50, 18, 58, 26, 12, 44, 4, 36, 14, 46, 6, 38, 60, 28, 52, 20, 62, 30, 54, 22, 3, 35, 11, 43, 1, 33, 9, 41, 51, 19, 59, 27, 49, 17, 57, 25, 15, 47, 7, 39, 13, 45, 5, 37, 63, 31, 55, 23, 61, 29, 53, 21].map((n) => (n + 0.5) / 64);
/** Before the new picture is drawn over `pixels`: keeps the one there now, when what it was seen through is about to change. `still`: motion off, no passage. */
function passageBegins(p, pixels, seen, seconds, still) {
    if (p.seen === seen)
        return;
    const first = p.seen === '';
    p.seen = seen;
    if (first || still) {
        p.began = -Infinity;
        return;
    }
    if (p.was.length !== pixels.length)
        p.was = new Uint32Array(pixels.length);
    p.was.set(pixels);
    p.began = p.asked = seconds;
}
/** After it: the cells the new picture has not come to yet are given back to the old one. */
function passageOver(p, pixels, w, h, seconds, still) {
    const along = (seconds - p.began) / exports.PASSAGE.seconds;
    if (still || !(along >= 0 && along < 1) || p.was.length !== pixels.length)
        return;
    const far = Math.hypot(w, h) / 2;
    const own = 1 - exports.PASSAGE.spread;
    for (let y = 0; y < h; y += 1) {
        const dy = y + 0.5 - h / 2;
        const row = (y & 7) << 3;
        for (let x = 0; x < w; x += 1) {
            const dx = x + 0.5 - w / 2;
            const turn = (Math.sqrt(dx * dx + dy * dy) / far) * exports.PASSAGE.spread + BAYER[row | (x & 7)] * own;
            if (turn > along)
                pixels[y * w + x] = p.was[y * w + x];
        }
    }
}
/** The same for a galaxy seen whole: the old light goes down as the new comes up. `waits`: the new way is still being made, so the old picture stands. `ground`: what an empty cell is. */
function passageFades(p, pixels, seconds, still, waits, ground) {
    if (still || p.was.length !== pixels.length)
        return;
    if (waits && seconds - p.asked < exports.FADES.waits)
        p.began = seconds;
    const along = (seconds - p.began) / exports.FADES.seconds;
    if (!(along >= 0 && along < 1))
        return;
    const k = (along * along * (3 - 2 * along) * 256) | 0;
    for (let i = 0; i < pixels.length; i += 1) {
        if (pixels[i] === p.was[i])
            continue;
        const [a, b] = [p.was[i] || ground, pixels[i] || ground];
        pixels[i] = (0xff000000 | ((((a & 0xff00ff) * (256 - k) + (b & 0xff00ff) * k) >>> 8) & 0xff00ff) | ((((a & 0xff00) * (256 - k) + (b & 0xff00) * k) >>> 8) & 0xff00)) >>> 0;
    }
}
