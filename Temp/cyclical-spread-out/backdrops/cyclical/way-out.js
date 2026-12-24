"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.HELD = exports.goneAt = exports.WAY_OUT = void 0;
exports.whyGone = whyGone;
exports.drawnOut = drawnOut;
exports.darken = darken;
exports.dim = dim;
exports.holdsNow = holdsNow;
exports.holdsWords = holdsWords;
const engine_1 = require("../engine");
const cycle_1 = require("./cycle");
const fate_1 = require("./fate");
const rails_1 = require("./rails");
/**
 * OUT BEFORE THE END (Luke, 2026-12-22, his pick: inside a galaxy as a hole takes it, in, a few seconds of dark, then out above
 * the web). The law: nobody is inside a galaxy that the map says is gone. When its hole takes it, at POINT B at the latest (every
 * galaxy is taken by then), or when its cycle has turned over (a tab left alone, time jumped in SANDBOX), the picture goes to the
 * page's dark, you are put on the web over the hole that has it, and the light comes back (`dive.ts` runs it). With motion off
 * there is no dark: one still, then the next.
 * Taken by its hole you look at the hole; at the end of the cycle you look at everything, so the shrink, the fall and the next
 * opening are seen whole: put out by the hour or the turn you see the whole web, and a view over a hole that nobody has touched
 * since draws out to it between POINT B and the shrink (`drawnOut`).
 */
exports.WAY_OUT = {
    /** Steps (60 a second) the picture takes to go dark, stays dark, and takes to come back. */
    fade: 120,
    hold: 120,
    back: 60,
    /** The web's zoom over the hole. */
    zoom: 6,
};
/** Whether that galaxy is gone at this moment (`cycleAt`'s). One put back from another cycle's save has no life: gone with all the rest from POINT B. */
const goneAt = (life, now) => now.f >= cycle_1.STILL_FROM || (life !== null && (now.n !== life.n || now.f >= life.fate[fate_1.SWALLOW_AT]));
exports.goneAt = goneAt;
function whyGone(life, now) {
    if (!(0, exports.goneAt)(life, now))
        return null;
    if (life !== null && now.n !== life.n)
        return 'turned';
    return now.f >= cycle_1.STILL_FROM ? 'end' : life?.edge === undefined ? 'hole' : 'edge';
}
/** The camera at `f` of a view left over a hole at `from`: there until POINT B, then out to `to`, the whole web, by the shrink (`gone`: the cycle is over). */
function drawnOut(from, to, f, gone) {
    const u = gone ? 1 : (0, cycle_1.ease)((f - cycle_1.STILL_FROM) / (cycle_1.RESCALE_FROM - cycle_1.STILL_FROM));
    if (u >= 1)
        return { ...to };
    const z = from.z * (to.z / from.z) ** u;
    // (Its place moves with its zoom, so the view opens evenly on every side.)
    const k = (to.z * (z - from.z)) / (z * (to.z - from.z));
    const near = (d, size) => d - size * Math.round(d / size);
    const fold = (x, size) => ((x % size) + size) % size;
    return { x: fold(from.x + near(to.x - from.x, rails_1.W) * k, rails_1.W), y: fold(from.y + near(to.y - from.y, rails_1.H) * k, rails_1.H), z, lift: 0 };
}
/** The dark a step on: 0 none, 1 all of it, over 1 the hold still to run. */
function darken(dark, gone) {
    return gone ? Math.min(1, dark + 1 / exports.WAY_OUT.fade) : Math.max(0, dark - 1 / exports.WAY_OUT.back);
}
/** The dark as you come out above the web: whole, and held. */
exports.HELD = 1 + exports.WAY_OUT.hold / exports.WAY_OUT.back;
/** The picture brought down to the page's own dark (a cell of 0 shows the page). */
function dim(pixels, dark, ground) {
    if (dark <= 0)
        return;
    if (dark >= 1) {
        pixels.fill(0);
        return;
    }
    const to = ground === undefined || ground === 0 ? (0, engine_1.pixel)(0, 0, 0) : ground;
    const part = dark * dark * (3 - 2 * dark);
    for (let i = 0; i < pixels.length; i += 1)
        if (pixels[i] !== 0)
            pixels[i] = (0, engine_1.mix)(pixels[i], to, part);
}
/** What each hole of a cycle holds that you were inside of. */
const HOLDS = new WeakMap();
function holdsNow(cycle, life) {
    if (life.n !== cycle.n || life.edge !== undefined)
        return;
    if (!HOLDS.has(cycle))
        HOLDS.set(cycle, new Map());
    HOLDS.get(cycle)?.set(life.hole, life.kind);
}
/** The hole's hover: ` · HOLDS YOUR SPIRAL`, or nothing. */
function holdsWords(cycle, hole) {
    const kind = HOLDS.get(cycle)?.get(cycle.holes[hole].id);
    return kind === undefined ? '' : ` · HOLDS YOUR ${kind}`;
}
