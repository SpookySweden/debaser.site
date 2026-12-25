"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.newLifted = exports.baseOf = exports.openAt = exports.keepLifts = exports.LIFT = void 0;
exports.liftsOf = liftsOf;
exports.webLiftAt = webLiftAt;
exports.heightOf = heightOf;
exports.zoomOf = zoomOf;
exports.lightOf = lightOf;
exports.refocus = refocus;
exports.placeDots = placeDots;
exports.pickDot = pickDot;
const places_1 = require("./places");
const rails_1 = require("./rails");
/**
 * CYCLICAL OMEGA's web in depth (DIVE part 3; Luke, 2026-12-11: "you really feel yourself going to it and becoming surrounded
 * by everything that surrounds it and weeding through the universe on the way to it"). Each galaxy has a height over the map,
 * its LIFT: the web's voids stand high and its knots lie deep, and each galaxy a little of its own. The view comes down as it
 * is rolled in, to the height of the galaxy aimed at: those above it grow, slide out past the edges and are gone, those below
 * lag and stay behind as the far field.
 *
 * As a place: the cosmos is a slab a tenth as thick as it is wide, the camera coming straight down into it. How high over the
 * slab's middle it is (`heightOf`) is the one number the picture is made from; the zoom is that height seen from the galaxy aimed
 * at (one over how far off it is). So aiming at another changes what the zoom says and not one cell of the picture (`refocus`).
 *
 * PORTABLE: pure, seeded, no clock; the same on every machine and at every DETAIL (a galaxy's lift is its patch's, places.ts).
 */
exports.LIFT = {
    /** How much of a lift is the web's, how much a galaxy's own. */
    web: 0.09,
    own: 0.03,
    /** The zooms the depth opens between: the flat map up to the first. */
    from: 2,
    to: 8,
    /** The lowest anything lies: the web's haze and its black holes, behind every galaxy. */
    floor: -0.12,
    /** How big a galaxy has grown (its own zoom) as it starts to fade, and as it is gone by. */
    fade: 60,
    gone: 120,
    /** The least and the most a galaxy's light is changed by. */
    light: [0.6, 1.3],
    /** How far round a place its smooth lift is read, in universe widths. */
    round: 0.015,
};
const clamp01 = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);
const smooth = (v) => clamp01(v) ** 2 * (3 - 2 * clamp01(v));
/** The shortest way round a thing that goes round: from minus a half to a half of it. */
const nearest = (v, span) => v - span * Math.round(v / span);
const kept = new WeakMap();
/** The heights of a cycle that is one cut of THE BLOCK (`block-cut.ts`): the true ones, which `liftsOf` then says. */
const keepLifts = (cycle, lifts) => void kept.set(cycle, lifts);
exports.keepLifts = keepLifts;
/** The patches' lifts spread over their neighbours, `half` patches each way, three times over (a smooth hump). */
function spread(values, cols, rows, half) {
    let from = values;
    const size = half * 2 + 1;
    for (let pass = 0; pass < 6; pass += 1) {
        const to = new Float32Array(values.length);
        const along = pass % 2 === 0;
        const [lines, length] = along ? [rows, cols] : [cols, rows];
        for (let line = 0; line < lines; line += 1) {
            const at = (n) => (along ? line * cols + ((n + length) % length) : ((n + length) % length) * cols + line);
            let sum = 0;
            for (let n = -half; n <= half; n += 1)
                sum += from[at(n)];
            for (let n = 0; n < length; n += 1) {
                to[at(n)] = sum / size;
                sum += from[at(n + half + 1)] - from[at(n - half)];
            }
        }
        from = to;
    }
    return from;
}
/** A cycle's lifts, made once and kept with it (a few milliseconds). */
function liftsOf(cycle) {
    const had = kept.get(cycle);
    if (had !== undefined)
        return had;
    const places = (0, places_1.placesOf)(cycle);
    const { cols, rows, place } = places;
    const size = cols * rows;
    const raw = new Float32Array(size);
    for (let n = 0; n < size; n += 1)
        raw[n] = 1 - place[n];
    // Spread a little, so a thread is one slope, and a lot, so a void's middle is higher than its edge.
    const near = spread(raw, cols, rows, 2);
    const far = spread(raw, cols, rows, 7);
    // Then each by how many are under it: the deepest is at -1 and the highest at 1, and there are as many at every height.
    const ranks = new Float32Array(2049);
    const rung = (n) => Math.round(((near[n] + far[n]) / 4 + 0.5) * 2048);
    for (let n = 0; n < size; n += 1)
        ranks[rung(n)] += 1 / size;
    for (let n = 0, under = 0; n < ranks.length; n += 1) {
        const here = ranks[n];
        ranks[n] = (under + here / 2) * 2 - 1;
        under += here;
    }
    const { matter } = cycle;
    const made = { web: new Float32Array(matter.n), lift: new Float32Array(matter.n), holes: new Float32Array(cycle.holes.length) };
    for (let i = 0; i < matter.n; i += 1) {
        const patch = (0, places_1.patchIndexOf)(matter.qx[i], matter.qy[i]);
        made.web[i] = exports.LIFT.web * ranks[rung(patch)];
        made.lift[i] = made.web[i] + exports.LIFT.own * (((0, rails_1.hash)(cycle.u, cycle.n, patch, 0x11f7) / 4294967296) * 2 - 1);
    }
    for (let k = 0; k < cycle.holes.length; k += 1)
        made.holes[k] = exports.LIFT.web * ranks[rung(places.seatPatch[k])];
    kept.set(cycle, made);
    return made;
}
/** The web's own height at a place of the cosmos now: the galaxies' round it, the nearest counting most. */
function webLiftAt(cycle, rails, x, y) {
    const { web } = liftsOf(cycle);
    const reach = exports.LIFT.round * exports.LIFT.round;
    let sum = 0;
    let all = 0;
    for (let i = 0; i < web.length; i += 1) {
        if (rails.matterIn[i] === 1)
            continue;
        const dy = nearest(rails.matterY[i] - y, rails_1.H);
        const dx = nearest(rails.matterX[i] - x, rails_1.W);
        const left = 1 - (dx * dx + dy * dy) / reach;
        if (left <= 0)
            continue;
        sum += web[i] * left * left;
        all += left * left;
    }
    // (A place with none round it is the middle of a void.)
    return all === 0 ? exports.LIFT.web : sum / all;
}
/** How far the depth is open with the view so high: 0 (the flat map, from zoom `from` out) to 1. */
const openAt = (height) => (height <= 1 / exports.LIFT.to ? 1 : smooth(Math.log(1 / exports.LIFT.from / height) / Math.log(exports.LIFT.to / exports.LIFT.from)));
exports.openAt = openAt;
/** How high the view is, at zoom `z` of a galaxy of some lift. */
function heightOf(z, lift) {
    const flat = 1 / z;
    if (flat >= 1 / exports.LIFT.from || lift === 0)
        return flat;
    if (flat + lift <= 1 / exports.LIFT.to)
        return flat + lift;
    // Between the two (the higher the view the higher what is worked out from it, so one height fits).
    let low = flat - Math.abs(lift);
    let high = flat + Math.abs(lift);
    for (let k = 0; k < 44; k += 1) {
        const mid = (low + high) / 2;
        if (mid - (0, exports.openAt)(mid) * lift > flat)
            high = mid;
        else
            low = mid;
    }
    return (low + high) / 2;
}
/** A galaxy's own zoom, the view being so high; 0 when the view has gone by it. */
function zoomOf(height, lift) {
    const off = height - (0, exports.openAt)(height) * lift;
    return off * exports.LIFT.gone > 1 ? 1 / off : 0;
}
/** The light a galaxy is drawn at, times its own: its own zoom against the one the view is at, and its fade as it goes by. */
function lightOf(zoom, seen) {
    const [least, most] = exports.LIFT.light;
    return Math.min(most, Math.max(least, Math.sqrt(zoom / seen))) * (1 - smooth((zoom - exports.LIFT.fade) / (exports.LIFT.gone - exports.LIFT.fade)));
}
/** Cells a unit of the cosmos at zoom 1 (`viewAt`'s). */
const baseOf = (w, h) => Math.max(w / rails_1.W, h / rails_1.H);
exports.baseOf = baseOf;
/** The same view, its zoom read from a galaxy of another lift (`null`: it has gone by that one). */
function refocus(z, lift, to) {
    const height = heightOf(z, lift);
    if (to === lift || (0, exports.openAt)(height) === 0)
        return z;
    return zoomOf(height, to) || null;
}
const newLifted = () => ({ n: 0, dot: new Int32Array(0), x: new Float32Array(0), y: new Float32Array(0), zoom: new Float32Array(0), light: new Float32Array(0) });
exports.newLifted = newLifted;
/**
 * Every galaxy in view, `margin` cells past the edges counted (at zoom 2 and over; under it each may be in view twice: the old way).
 * `over`: only these dots are looked at (its first `n`, in their order); `least`: only galaxies seen at a zoom above it. `until`: when what the edge of the
 * dark takes is gone from the picture, a moment past its date (`rim-look.ts`).
 */
function placeDots(out, cycle, rails, view, margin, least = 0, over, until) {
    const { lift } = liftsOf(cycle);
    const count = lift.length;
    if (out.dot.length < count) {
        out.dot = new Int32Array(count);
        out.x = new Float32Array(count);
        out.y = new Float32Array(count);
        out.zoom = new Float32Array(count);
        out.light = new Float32Array(count);
    }
    const { w, h, height, seen } = view;
    const base = (0, exports.baseOf)(w, h);
    const spread = view.k ?? 1;
    const open = (0, exports.openAt)(height);
    const { matterX, matterY, matterIn } = rails;
    let n = 0;
    const many = over === undefined ? count : over.n;
    for (let k = 0; k < many; k += 1) {
        const i = over === undefined ? k : over.dot[k];
        if (matterIn[i] === 1 && (until === undefined || rails.t >= until[i]))
            continue;
        const off = height - open * lift[i];
        if (off * exports.LIFT.gone <= 1 || off * least >= 1)
            continue;
        const zoom = 1 / off;
        let dx = matterX[i] - view.x;
        if (dx > rails_1.W / 2)
            dx -= rails_1.W;
        else if (dx < -rails_1.W / 2)
            dx += rails_1.W;
        const x = w / 2 + dx * base * zoom * spread;
        if (x < -margin || x >= w + margin)
            continue;
        let dy = matterY[i] - view.y;
        if (dy > rails_1.H / 2)
            dy -= rails_1.H;
        else if (dy < -rails_1.H / 2)
            dy += rails_1.H;
        const y = h / 2 + dy * base * zoom * spread;
        if (y < -margin || y >= h + margin)
            continue;
        out.dot[n] = i;
        out.x[n] = x;
        out.y[n] = y;
        out.zoom[n] = zoom;
        out.light[n] = lightOf(zoom, seen);
        n += 1;
    }
    out.n = n;
}
/**
 * Which of those placed is nearest a cell, within `reach` of it (one going by, half faded, is not to be picked): its dot, or -1.
 * `half`: how far out from its middle a galaxy of this zoom is drawn; pointed at on it (or 8 cells off) it is always in reach.
 */
function pickDot(placed, x, y, reach, half) {
    let best = -1;
    let bestD = Infinity;
    for (let n = 0; n < placed.n; n += 1) {
        if (placed.zoom[n] > (exports.LIFT.fade + exports.LIFT.gone) / 2)
            continue;
        const off = Math.hypot(placed.x[n] - x, placed.y[n] - y);
        const drawn = half === undefined ? 0 : half(placed.dot[n], placed.zoom[n]);
        if (off >= Math.max(reach, drawn === 0 ? 0 : drawn + 8))
            continue;
        const d = drawn === 0 ? off : Math.max(0, off - drawn) + off * 0.01;
        if (d < bestD)
            [best, bestD] = [placed.dot[n], d];
    }
    return best;
}
