"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.ON_STEP = exports.OUTWARD = exports.isBareUpland = exports.RISER = exports.TALL = exports.APART = exports.SHORES = exports.PANS = exports.SMOOTHED = void 0;
exports.pansOf = pansOf;
exports.askPans = askPans;
exports.saltAt = saltAt;
exports.sandOnShores = sandOnShores;
exports.saltGround = saltGround;
const drowned_1 = require("./drowned");
const dry_1 = require("./grown/dry");
const noise_1 = require("./noise");
/** How much of a younger world's hills are left. */
exports.SMOOTHED = 0.07;
/** How many pans; their radius (radians), the least and how much more; how softly two near ones flow into one. */
exports.PANS = 6;
const PAN_LEAST = 0.4;
const PAN_MORE = 0.26;
const PAN_JOIN = 0.07;
/** A shore wanders by this much (radians) in waves this wide, and by WANDER_FALL of it at each 2.1 times finer. */
const WANDER = 0.1;
const WANDER_F = 1.9;
const WANDER_FALL = 0.3;
const WANDER_OCTAVES = 11;
/** The great shores round a pan: how many, how far apart (radians), and how high one stands over the last. */
exports.SHORES = 2;
exports.APART = 0.15;
exports.TALL = 0.2;
/** What a tread keeps of its step's rise (its lesser shores climb it), and the share of the way that is the step up. */
const TREAD = 0.35;
exports.RISER = 0.015;
/** The lesser shores on a tread, and the finer ones on theirs: how many to each. */
const LESSER = 3;
/** A step is never drawn narrower than this many samples (thinner it broke into dots), nor wider than this share of its tread. */
const SEEN = 1.7;
const RISER_MOST = 0.42;
/** The rock laid bare on a step is a line of one width: on ground that hardly rises it was a dark blot, on the quickest a broken thread (this many times as wide there at most). */
const LINE_MOST = 1.8;
/** The lip over a step, in widths of the step: lit whichever way it faces (read.ts), so a step reads as higher and lower. */
const LIP = 0.8;
/** The pan's floor under its edge, and how soon it is level (radians). */
const PAN_DEEP = 0.03;
const PAN_LEVEL = 0.05;
/** How much of the old hills stands on the bare uplands, and how far over the last shore it is whole (radians). */
const HILLS = 0.3;
const HILLS_FULL = 0.2;
const smooth = (edge0, edge1, x) => {
    const t = Math.min(1, Math.max(0, (x - edge0) / (edge1 - edge0)));
    return t * t * (3 - 2 * t);
};
const smoothSlope = (edge0, edge1, x) => {
    const t = (x - edge0) / (edge1 - edge0);
    return t <= 0 || t >= 1 ? 0 : (6 * t * (1 - t)) / (edge1 - edge0);
};
const MADE = new WeakMap();
/** A world's pans: middle (x, y, z) and radius, four each. */
function pansOf(w) {
    let out = MADE.get(w);
    if (out === undefined) {
        out = new Float64Array(exports.PANS * 4);
        const at = (n, k) => (0, noise_1.hash32)((0, noise_1.hash32)(w.seed, 0x5a17, n), k) / 4294967296;
        const turn = at(exports.PANS, 0) * 6.283185307179586;
        for (let n = 0; n < exports.PANS; n += 1) {
            const y = 1 - (2 * (n + 0.15 + 0.7 * at(n, 1))) / exports.PANS;
            const q = Math.sqrt(1 - y * y);
            const a = turn + n * 2.399963229728653 + 0.9 * (at(n, 2) - 0.5);
            // (Turned so their row's own poles are not the planet's.)
            const x = q * Math.cos(a);
            out[n * 4] = x * 0.6 + y * 0.8;
            out[n * 4 + 1] = y * 0.6 - x * 0.8;
            out[n * 4 + 2] = q * Math.sin(a);
            out[n * 4 + 3] = PAN_LEAST + PAN_MORE * at(n, 3);
        }
        MADE.set(w, out);
    }
    return out;
}
/** Each pan's say in where a place lies (they sum to 1), and how that says it changes: what the dried sea (grown/dry.ts) asks. */
const SAID = { count: exports.PANS, at: new Float64Array(3), out: new Float64Array(7), share: new Float64Array(exports.PANS), way: new Float64Array(exports.PANS * 3) };
const BYS = new Float64Array(exports.PANS * 4);
/** How far out a place lies changes so with a shore's finest waves (all but the first few) left out. */
const WIDELY = new Float64Array(3);
const BROAD = 4;
/** The place `askPans` was last asked, and how finely: asked again straight after, it is not worked out again. */
let lastWorld = null;
let lastFp = -1;
/** A place against the pans, for grown/dry.ts. */
function askPans(w, x, y, z, fp) {
    const { at, out, share, way } = SAID;
    if (lastWorld === w && at[0] === x && at[1] === y && at[2] === z && lastFp === fp)
        return SAID;
    outward(w, x, y, z, fp, true);
    lastWorld = w;
    lastFp = fp;
    at[0] = x;
    at[1] = y;
    at[2] = z;
    for (let m = 0; m < 4; m += 1)
        out[m] = exports.OUTWARD[m];
    for (let m = 0; m < 3; m += 1)
        out[4 + m] = WIDELY[m];
    let sum = 0;
    let mx = 0;
    let my = 0;
    let mz = 0;
    for (let n = 0; n < exports.PANS; n += 1)
        sum += BYS[n * 4];
    for (let n = 0; n < exports.PANS; n += 1) {
        const s = (share[n] = BYS[n * 4] / sum);
        mx += s * BYS[n * 4 + 1];
        my += s * BYS[n * 4 + 2];
        mz += s * BYS[n * 4 + 3];
    }
    for (let n = 0; n < exports.PANS; n += 1) {
        const k = -share[n] / PAN_JOIN;
        way[n * 3] = k * (BYS[n * 4 + 1] - mx);
        way[n * 3 + 1] = k * (BYS[n * 4 + 2] - my);
        way[n * 3 + 2] = k * (BYS[n * 4 + 3] - mz);
    }
    return SAID;
}
/** Whether a place's height hangs on its younger ground at all (only the bare uplands' does), so that needn't be worked out: grown/dry.ts pays for its cracks with it. */
const isBareUpland = (w, x, y, z, fp) => askPans(w, x, y, z, fp).out[0] >= exports.SHORES * exports.APART;
exports.isBareUpland = isBareUpland;
/** How far a place lies out from the pans' edge (radians; under 0, in a pan), how that changes (x, y, z), and how fast along the ground (1 where nothing was asked). */
exports.OUTWARD = new Float64Array(5);
function outward(w, x, y, z, fp, slope) {
    const pans = pansOf(w);
    let sum = 0;
    let gx = 0;
    let gy = 0;
    let gz = 0;
    for (let n = 0; n < pans.length; n += 4) {
        const ex = x - pans[n];
        const ey = y - pans[n + 1];
        const ez = z - pans[n + 2];
        const d = Math.sqrt(ex * ex + ey * ey + ez * ez);
        const by = Math.exp((pans[n + 3] - d) / PAN_JOIN);
        sum += by;
        BYS[n] = by;
        BYS[n + 1] = d > 1e-9 ? ex / d : 0;
        BYS[n + 2] = d > 1e-9 ? ey / d : 0;
        BYS[n + 3] = d > 1e-9 ? ez / d : 0;
        if (d > 1e-9) {
            gx += (by * ex) / d;
            gy += (by * ey) / d;
            gz += (by * ez) / d;
        }
    }
    let out = -PAN_JOIN * Math.log(sum);
    gx /= sum;
    gy /= sum;
    gz /= sum;
    let amp = WANDER;
    let f = WANDER_F;
    for (let o = 0; o < WANDER_OCTAVES; o += 1) {
        const k = f * fp;
        const fade = k <= 0.5 ? 1 : k >= 1 ? 0 : 2 - 2 * k;
        if (fade <= 0)
            break;
        out += amp * fade * (0, noise_1.snoise)(w.warpNoise, x * f - 14.2 + 5.1 * o, y * f + 3.8, z * f + 27.5, slope);
        if (slope) {
            const g = amp * fade * f;
            gx += g * noise_1.GRAD[0];
            gy += g * noise_1.GRAD[1];
            gz += g * noise_1.GRAD[2];
        }
        amp *= WANDER_FALL;
        f *= 2.1;
        if (o < BROAD) {
            WIDELY[0] = gx;
            WIDELY[1] = gy;
            WIDELY[2] = gz;
        }
    }
    exports.OUTWARD[0] = out;
    exports.OUTWARD[1] = gx;
    exports.OUTWARD[2] = gy;
    exports.OUTWARD[3] = gz;
    const off = gx * x + gy * y + gz * z;
    exports.OUTWARD[4] = slope ? Math.min(LINE_MOST, Math.sqrt(Math.max(0, gx * gx + gy * gy + gz * gz - off * off))) : 1;
}
/** One stair's climb at `t` (0 to 1 over its tread, then its step up): RISE[0] how far up (0 to 1), RISE[1] its slope. `tiers`: how many sizes of lesser shore may still share its tread. */
const RISE = new Float64Array(2);
/** Whether the last place read lies on a step up (great, lesser or finer): 1; on the lip over one, the outer edge of the tread it climbs to: 2; else 0. */
exports.ON_STEP = new Float64Array(1);
function stair(t, wide, fp, tiers, over) {
    const share = Math.min(RISER_MOST, Math.max(exports.RISER, (SEEN * fp) / wide));
    const from = 1 - share;
    // (The lesser shores rise out of the tread as a sample grows small enough to hold them.)
    const less = (wide * from) / LESSER;
    const seen = tiers > 0 ? 1 - smooth(0.17, 0.23, fp / less) : 0;
    let up = Math.min(1, t / from);
    let by = t < from ? 1 / from : 0;
    // (A step seen whole is bare all over.)
    if (1 - t < share * exports.OUTWARD[4] || (t >= from && share === exports.RISER))
        exports.ON_STEP[0] = 1;
    else if (over && t < share * LIP * exports.OUTWARD[4])
        exports.ON_STEP[0] = 2;
    if (t < from && seen > 0) {
        const s = up * LESSER;
        const n = Math.min(LESSER - 1, Math.floor(s));
        const was = exports.ON_STEP[0];
        stair(s - n, less, fp, tiers - 1, over || n > 0);
        if (seen < 0.5)
            exports.ON_STEP[0] = was;
        up += seen * ((n + RISE[0]) / LESSER - up);
        by += seen * (RISE[1] - 1) * by;
    }
    RISE[0] = TREAD * up + (1 - TREAD) * smooth(from, 1, t);
    RISE[1] = TREAD * by + (1 - TREAD) * smoothSlope(from, 1, t);
}
/** The height of a SALT world at a point of the unit sphere, its younger ground's height there `lin`. */
function saltAt(w, lin, x, y, z, fp, slope) {
    if (w.dry !== undefined) {
        const p = askPans(w, x, y, z, fp);
        if (p.out[0] < 0) {
            // (Its cracks ask other places of the pans: what this one is, is kept from that.)
            const here = exports.OUTWARD.slice();
            (0, dry_1.panAt)(w, w.dry, p, x, y, z, fp, askPans);
            exports.OUTWARD.set(here);
            lastWorld = null;
            exports.ON_STEP[0] = 0;
            drowned_1.SHAPE[0] = 0;
            drowned_1.SHAPE[1] = dry_1.PAN[1];
            drowned_1.SHAPE[2] = dry_1.PAN[2];
            drowned_1.SHAPE[3] = dry_1.PAN[3];
            return dry_1.PAN[0];
        }
    }
    else
        outward(w, x, y, z, fp, slope);
    const out = exports.OUTWARD[0];
    exports.ON_STEP[0] = 0;
    drowned_1.SHAPE[0] = 0;
    let h;
    let by;
    const last = exports.SHORES * exports.APART;
    if (out < 0) {
        const e = Math.exp(out / PAN_LEVEL);
        h = PAN_DEEP * (e - 1);
        by = (PAN_DEEP / PAN_LEVEL) * e;
    }
    else if (out < last) {
        const s = out / exports.APART;
        const n = Math.min(exports.SHORES - 1, Math.floor(s));
        stair(s - n, exports.APART, fp, 3, n > 0);
        h = exports.TALL * (n + RISE[0]);
        by = (exports.TALL * RISE[1]) / exports.APART;
    }
    else {
        const k = HILLS * smooth(0, HILLS_FULL, out - last);
        h = exports.TALL * exports.SHORES + k * lin;
        by = HILLS * smoothSlope(0, HILLS_FULL, out - last) * lin;
        drowned_1.SHAPE[0] = k;
        if (out - last < exports.APART * Math.max(exports.RISER, Math.min(RISER_MOST, (SEEN * fp) / exports.APART)) * LIP * exports.OUTWARD[4])
            exports.ON_STEP[0] = 2;
    }
    drowned_1.SHAPE[1] = by * exports.OUTWARD[1];
    drowned_1.SHAPE[2] = by * exports.OUTWARD[2];
    drowned_1.SHAPE[3] = by * exports.OUTWARD[3];
    return h;
}
/** No sand lies nearer the pan's edge than this (radians): the wind sweeps the rim, and the floor itself holds none (what the sea left there is a crust). */
const SWEPT_RIM = 0.012;
/**
 * LANDS TOGETHER: how much loose sand can lie where `saltAt` last was, 0 to 1 (GROWN.dunes; `dunes.ts` `sandOf`): on the level treads of the old shores, which is where the wind drops what it lifts off the dried
 * floors; none in a pan, on a step or its lip, nor on the bare uplands.
 */
function sandOnShores() {
    const out = exports.OUTWARD[0];
    const last = exports.SHORES * exports.APART;
    return out <= 0 || out >= last || exports.ON_STEP[0] !== 0 ? 0 : smooth(0, SWEPT_RIM, out) * smooth(last, last - SWEPT_RIM, out);
}
/** What the land is made of where `saltAt` last was (`w` that world; call it straight after): the pan (or what the dried sea left there), the sand of the treads, and the rock of the steps and the uplands. */
function saltGround(w) {
    if (exports.OUTWARD[0] < 0)
        return w.dry === undefined ? 'SALT' : (0, dry_1.panKind)();
    if (exports.ON_STEP[0] === 2)
        return 'SAND';
    return exports.ON_STEP[0] === 1 || exports.OUTWARD[0] >= exports.SHORES * exports.APART ? 'RUST' : 'DUNES';
}
