"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.lightOfBand = exports.OPENS = exports.BINS = exports.LINE = exports.SIDE = void 0;
exports.skySteps = skySteps;
/**
 * THE NEAR WAYS, THE BAND ALL ROUND, being made: every line of sight from one sun, its galaxy's suns added up along it, dimmed by the dust before them, and the points of light that stand for them (`skySteps`). Some 1.3 seconds'
 * work: for a thread of its own (`band-helper.ts`), so a file here never leads to the one that starts it. No clock and no chance: the same sky for everybody.
 */
const folds_1 = require("./nebula/folds");
exports.SIDE = 96;
const WAYS = 6 * exports.SIDE * exports.SIDE;
/**
 * The line of sight: so many steps, each so much longer than the last, out to 2.4 radii; how much the dust on it hides; how large a block of its folds is, as a share of how far off it lies (stirred gas has folds
 * of every size, and an eye makes out those that are as wide as this from where it is), and how much flatter than wide they lie, as all the disc's gas does; how the sum becomes light. `most`: of the light of its
 * suns too close together to tell apart, so little, and only where they are thickest: the band is points. (Smooth light was a brown smoke before one.)
 */
exports.LINE = { steps: 20, first: 0.012, growth: 1.245, hides: 48, fold: 0.9, flat: 2.2, gain: 2, bend: 3.4, most: 38 };
/** How high the suns and the dust stand over a spiral's plane, in its radii: as the galaxy is drawn from outside and on the way in (its field has the suns 0.118 high: a wall, not a band); the dust half as high. */
const THIN = { stars: 1 / 0.045 - 1 / 0.118, dust: 1 / 0.024 - 1 / 0.041 };
const smooth = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
/** So many lines of sight, and so many of its grains, in one piece of the work. */
const A_PIECE = 256;
/** The band is suns: so many ways round, each with its own turn at being lit and its own light; the dust before them puts them out. */
const GRAINS = 640000;
const DEALT = 4000;
/** They are kept by the part of the sky they lie in, so many to a side of each of its six faces (so those behind one cost nothing). */
exports.BINS = 8;
/** Looking away from the heart the sky is darker, and the eye opens: so many times at the most. */
exports.OPENS = 1.9;
function wayOf(n, out) {
    const face = Math.floor(n / (exports.SIDE * exports.SIDE));
    const u = (((n % exports.SIDE) + 0.5) / exports.SIDE) * 2 - 1;
    const v = (((Math.floor(n / exports.SIDE) % exports.SIDE) + 0.5) / exports.SIDE) * 2 - 1;
    const [x, y, z] = face === 0 ? [1, v, u] : face === 1 ? [-1, v, u] : face === 2 ? [u, 1, v] : face === 3 ? [u, -1, v] : face === 4 ? [u, v, 1] : [u, v, -1];
    const l = Math.hypot(x, y, z);
    [out[0], out[1], out[2]] = [x / l, y / l, z / l];
}
const read = { stars: 0, young: 0, gas: 0, dust: 0 };
/** How thick the threads are at a place so far off (all in blocks a radius wide): of the size an eye makes out from here, going over from one size to the next. 1 on the whole. */
function threadsAt(folds, x, y, z, t) {
    const size = Math.log2(t * exports.LINE.fold), k = Math.floor(size), over = size - k;
    const one = 2 ** -k, two = one / 2, fine = one * 3.3, up = y * exports.LINE.flat;
    const f = 0.6 * ((0, folds_1.foldsAt)(folds, x * one, up * one, z * one) * (1 - over) + (0, folds_1.foldsAt)(folds, x * two, up * two, z * two) * over) + 0.4 * (0, folds_1.foldsAt)(folds, x * fine, up * fine, z * fine);
    return 9 * (f * f * f) ** 2;
}
const line = new Float64Array(3);
/** The block of stirred gas its dust lies in: made once. */
let block = null;
/** The sky of one place, a piece at a time. */
function* skySteps(field, radius, x, y, z, age) {
    if (block === null)
        block = yield* (0, folds_1.foldsBySlices)();
    // (An old galaxy's dust is mostly gone into its suns: a third of it stands before its heart still.)
    const hides = exports.LINE.hides * (1 - 0.72 * smooth(0.45, 0.95, age)), spiral = field.kind === 'spiral';
    const band = { field, radius, spiral, hides, veil: new Float32Array(WAYS), x, y, z, folds: block, old: new Float32Array(WAYS), young: new Float32Array(WAYS), dim: new Float32Array(WAYS), eye: 0, bins: Array.from({ length: 6 * exports.BINS * exports.BINS }, () => []) };
    for (let at = 0; at < WAYS; at += A_PIECE) {
        waysOf(band, at, Math.min(WAYS, at + A_PIECE));
        yield;
    }
    band.eye = Float32Array.from(band.old).sort()[Math.floor(WAYS * 0.985)];
    for (let at = 0; at < GRAINS; at += DEALT) {
        grainsOf(band, at, Math.min(GRAINS, at + DEALT));
        yield;
    }
    return { old: band.old, young: band.young, eye: band.eye, veil: band.veil, grains: band.bins.map(byNeed) };
}
/** A part's grains, those an eye sees first before the rest. */
function byNeed(one) {
    const many = one.length / 6, order = Array.from({ length: many }, (_, k) => k).sort((a, b) => one[a * 6 + 5] - one[b * 6 + 5]), out = new Float32Array(one.length);
    order.forEach((from, to) => { for (let c = 0; c < 6; c += 1)
        out[to * 6 + c] = one[from * 6 + c]; });
    return out;
}
/** The light and the dust along so many lines of sight. */
function waysOf(band, from, end) {
    const { field, radius, spiral, hides } = band, wide = 1 / radius, heartOff = Math.hypot(band.x, band.y, band.z) * wide;
    for (let way = from; way < end; way += 1) {
        wayOf(way, line);
        let t = 0, step = exports.LINE.first, clear = 1, old = 0, young = 0, dim = 0, veil = 1;
        for (let k = 0; k < exports.LINE.steps && clear > 0.02; k += 1) {
            const d = (t + step / 2) * radius;
            const px = band.x + line[0] * d, py = band.y + line[1] * d, pz = band.z + line[2] * d;
            // (Dust outlasts the gas it came with: an old galaxy has its black lanes still.)
            read.dust = 0;
            const at = field.at(px, py, pz, read);
            const over = Math.abs(py) * wide;
            const gas = at.gas ?? 0, dust = spiral ? read.dust * Math.exp(-over * THIN.dust) : read.dust;
            const light = (spiral ? at.stars * Math.exp(-over * THIN.stars) : at.stars) * step * clear;
            old += light;
            young += light * at.young + gas * at.young * step * clear * 0.5;
            if (dust > 0.004) {
                // (Threads with thin gas between: as much on the whole as if it lay evenly.)
                clear *= Math.exp(-hides * dust * step * threadsAt(band.folds, px * wide, py * wide, pz * wide, t + step / 2));
                dim += dust * step;
            }
            t += step;
            if (t < heartOff)
                veil = clear;
            step *= exports.LINE.growth;
        }
        band.old[way] = old;
        band.veil[way] = veil;
        band.dim[way] = dim * hides;
        band.young[way] = Math.min(1, young / Math.max(1e-9, old) / 0.16);
    }
}
/** A grain's own numbers, the same everywhere: 0 to 1. */
const dealt = (n, salt) => {
    let h = Math.imul(n + 1, 0x9e3779b1) ^ Math.imul(salt, 0x85ebca6b);
    h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d);
    h = Math.imul(h ^ (h >>> 12), 0x297a2d39);
    return ((h ^ (h >>> 15)) >>> 0) / 4294967296;
};
/** Which grains are lit in this sky: those whose turn comes before the light there. */
function grainsOf(band, from, end) {
    const { folds } = band, wide = 1 / band.radius;
    for (let k = from; k < end; k += 1) {
        // (More of them near the plane, where there is anything for them to be: three times as many as over one's head, and evenly fewer between.)
        const up = 2 * dealt(k, 1) - 1, turn = dealt(k, 2) * Math.PI * 2, y = up * (0.35 + 0.65 * Math.abs(up)), across = Math.sqrt(1 - y * y);
        const x = across * Math.cos(turn), z = across * Math.sin(turn);
        const ax = Math.abs(x), ay = Math.abs(y), az = Math.abs(z);
        const face = ax >= ay && ax >= az ? (x > 0 ? 0 : 1) : ay >= az ? (y > 0 ? 2 : 3) : z > 0 ? 4 : 5;
        const [u, v] = face < 2 ? [z / ax, y / ax] : face < 4 ? [x / ay, z / ay] : [x / az, y / az];
        const at = (face * exports.SIDE + Math.min(exports.SIDE - 1, ((v + 1) / 2) * exports.SIDE | 0)) * exports.SIDE + Math.min(exports.SIDE - 1, ((u + 1) / 2) * exports.SIDE | 0);
        const turn3 = dealt(k, 3);
        let seen = band.old[at] / band.eye;
        if (turn3 > (0, exports.lightOfBand)(seen * exports.OPENS))
            continue;
        // (The table's ways lie a degree apart; the finest threads are finer: read for each sun by itself, on two shells about one, as dark as there is dust that way.)
        if (band.dim[at] > 0.02) {
            const [ox, oy, oz] = [band.x * wide, band.y * wide * exports.LINE.flat, band.z * wide];
            const near = 9 / exports.LINE.fold / 0.12, far = 9 / exports.LINE.fold / 0.4;
            const f = 0.5 * (0, folds_1.foldsAt)(folds, (ox + x * 0.12) * near, (oy + y * 0.12 * exports.LINE.flat) * near, (oz + z * 0.12) * near) + 0.5 * (0, folds_1.foldsAt)(folds, (ox + x * 0.4) * far, (oy + y * 0.4 * exports.LINE.flat) * far, (oz + z * 0.4) * far);
            seen *= Math.exp(-Math.min(2.5, band.dim[at]) * 6 * (f * f * f) ** 2);
            if (turn3 > (0, exports.lightOfBand)(seen * exports.OPENS))
                continue;
        }
        // (Few bright and many faint, as suns are.)
        const bin = (face * exports.BINS + Math.min(exports.BINS - 1, ((v + 1) / 2) * exports.BINS | 0)) * exports.BINS + Math.min(exports.BINS - 1, ((u + 1) / 2) * exports.BINS | 0);
        // (Each the brighter the more suns stand behind it: where they are few, faint points on black, not snow.)
        band.bins[bin].push(x, y, z, (0.38 + 0.62 * dealt(k, 4) ** 3) * (0.45 + 0.55 * (0, exports.lightOfBand)(seen * 1.6)), band.young[at] * 0.7 + 0.3 * dealt(k, 5) ** 3, neededFor(turn3) / Math.max(1e-6, seen));
    }
}
/** How much light a grain whose turn that is needs to be lit (`lightOfBand` turned round). */
const neededFor = (turn) => (-Math.log(Math.max(1e-9, 1 - turn)) / 0.45) ** (1 / exports.LINE.bend) / exports.LINE.gain;
/** How much of all there could be a way of so much light has (1: as bright as the eye calls bright). */
const lightOfBand = (seen) => 1 - Math.exp(-((seen * exports.LINE.gain) ** exports.LINE.bend) * 0.45);
exports.lightOfBand = lightOfBand;
