"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.MORPH = void 0;
exports.levelOf = levelOf;
exports.heightAt = heightAt;
/**
 * T5: the ground's height for raycast.ts (SPEC T5: "LOD by distance from the tiles with morphing"), read from the baked
 * tiles at a footprint. The level is the continuous one whose samples are about a footprint apart; over the last MORPH of
 * each octave the next level down fades in, so as the footprint shrinks the height slides from one level's to the next
 * with no step (no LOD seam), and a newly baked tile fades in over DISSOLVE from its parent's height. Until a tile is
 * baked the coarser one stands in; with `ask` it is wished for (globe.ts reads without: the drawn ground asks for what is
 * seen, and the heights must not keep the bake going under a settled view). The sea (and anything under it) reads 0: the
 * water's surface.
 */
const tiles_1 = require("./tiles");
const STEPS = tiles_1.TILE - 1;
/** The share of each octave (the finer end) over which the next level down fades in. */
exports.MORPH = 0.5;
const smooth = (e0, e1, x) => {
    const t = x <= e0 ? 0 : x >= e1 ? 1 : (x - e0) / (e1 - e0);
    return t * t * (3 - 2 * t);
};
/** A tile's height at (a, b), faded from its parent's while it dissolves in. */
function tileHeight(t, a, b, clock) {
    const h = (0, tiles_1.readTile)(t, t.height, a, b);
    const age = clock - t.born;
    if (age >= tiles_1.DISSOLVE || t.parent === null)
        return h;
    const p = (0, tiles_1.readTile)(t.parent, t.parent.height, a, b);
    return p + (h - p) * (age > 0 ? age / tiles_1.DISSOLVE : 0);
}
/** The continuous tile level for footprint `fp` (radians) at (a, b) on a face. */
function levelOf(a, b, fp) {
    const lx = 2 / STEPS / (Math.sqrt(1 + a * a + b * b) * fp);
    if (!(lx > 1))
        return 0;
    // T7 SPEED: its whole part is lx's bit count, its fraction a straight line to the next power of two (it only fades the
    // next level in: continuous, and the same at both ends).
    if (lx >= 1 << tiles_1.MOST_LEVEL)
        return tiles_1.MOST_LEVEL;
    const l = 31 - Math.clz32(lx);
    return l + lx / (1 << l) - 1;
}
/**
 * The ground's height (planet.ts height units, 0 at the sea) at the unit point (x, y, z) in the planet's frame, read at
 * footprint `fp` (radians). `frame` marks the tiles used; `clock` times their dissolve. `ask`: tiles not baked yet are
 * wished for (as globe.ts's ground does); globe.ts passes false, reading only what is baked.
 */
function heightAt(wt, x, y, z, fp, frame, clock, ask = true) {
    (0, tiles_1.faceOf)(x, y, z);
    const face = tiles_1.FA[0];
    const a = tiles_1.FA[1];
    const b = tiles_1.FA[2];
    const level = levelOf(a, b, fp);
    const l0 = Math.floor(level);
    // The last call's tile, when it is this one (a march's next point mostly is): the same tile finest() would find, and
    // already marked used this frame, so the walk down from the root is skipped.
    let t0 = LAST.tile;
    if (t0 === null ||
        LAST.wt !== wt ||
        LAST.frame !== frame ||
        t0.level !== l0 ||
        t0.face !== face ||
        a < t0.a0 ||
        a >= t0.a0 + t0.side ||
        b < t0.b0 ||
        b >= t0.b0 + t0.side) {
        t0 = ask ? (0, tiles_1.finest)(wt, face, a, b, l0, frame) : baked(wt, face, a, b, l0, frame);
        // Only a tile at its full level is kept (a coarser stand-in may have its child baked by the next call).
        LAST.tile = t0.level === l0 ? t0 : null;
        LAST.wt = wt;
        LAST.frame = frame;
    }
    let h = tileHeight(t0, a, b, clock);
    if (t0.level === l0 && l0 < tiles_1.MOST_LEVEL) {
        const m = smooth(1 - exports.MORPH, 1, level - l0);
        if (m > 0) {
            // The next level down is t0's child here: one step, as finest() would take it from t0.
            const t1 = finest1(wt, t0, a, b, frame, ask);
            if (t1.level === l0 + 1)
                h += (tileHeight(t1, a, b, clock) - h) * m;
        }
    }
    return h > 0 ? h : 0;
}
/** heightAt's last tile (module scratch: one galaxy state per thread, and checked against the tiles and frame). */
const LAST = { tile: null, wt: null, frame: -1 };
/**
 * finest() without asking: the finest tile already baked at (a, b) down to `level`, marked used, nothing wished for (the
 * frame's heights read only what the drawn ground asked for, so they never keep the bake queue going: a settled view stays
 * the same from one frame to the next).
 */
function baked(wt, face, a, b, level, frame) {
    let t = wt.roots[face];
    t.used = frame;
    while (t.level < level) {
        const half = t.side / 2;
        const child = t.children[(a >= t.a0 + half ? 1 : 0) + (b >= t.b0 + half ? 2 : 0)];
        if (child === null || child.asked)
            return t;
        t = child;
        t.used = frame;
    }
    return t;
}
/** finest() one level below `t`, from `t` (asks for the child, as finest() does, when it is not there yet). */
function finest1(wt, t, a, b, frame, ask) {
    const half = t.side / 2;
    const ci = a >= t.a0 + half ? 1 : 0;
    const cj = b >= t.b0 + half ? 1 : 0;
    const c = ci + cj * 2;
    const child = t.children[c];
    if (child === null)
        return ask ? (0, tiles_1.finest)(wt, t.face, a, b, t.level + 1, frame) : t;
    if (child.asked)
        return t;
    child.used = frame;
    return child;
}
