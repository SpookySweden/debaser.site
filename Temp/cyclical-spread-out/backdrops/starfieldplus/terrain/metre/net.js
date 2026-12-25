"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.RIM = exports.FAR = exports.reachY = exports.reachX = exports.TO = exports.newMetric = exports.UNIT = exports.NODES = exports.SAMPLES = exports.METRE = void 0;
exports.metric = metric;
exports.toSamples = toSamples;
exports.roundOf = roundOf;
exports.metreParents = metreParents;
/**
 * METRE (`docs/lanes/metre/METRE.md`): level 8 of the ladder, 1.52 m a sample, 195 m a piece. Names and places are the ladder's own (`grown/ball.ts`, level 8). Here: how long a step of a sample is, and what a piece reads. No land is read.
 * Nothing on the site reads this folder.
 */
const tiles_1 = require("../tiles");
const ball_1 = require("../grown/ball");
const deep_1 = require("../grown/deep");
exports.METRE = ball_1.DEEPEST + 1;
/** Samples along a face's side; FIELD's samples along it. */
exports.SAMPLES = ball_1.ACROSS[exports.METRE] * ball_1.CORE;
exports.NODES = exports.SAMPLES / 4;
/** A sample at a face's middle (metres). */
exports.UNIT = ball_1.SIZE[exports.METRE] * deep_1.RADIUS;
const P = new Float64Array(3);
const newMetric = () => ({ ee: 0, ff: 0, gg: 0, along: 0, skew: 0, over: 0 });
exports.newMetric = newMetric;
function metric(a, b, into = (0, exports.newMetric)()) {
    const m = 1 + a * a + b * b;
    const k = (exports.UNIT * exports.UNIT) / (m * m);
    into.ee = k * (1 + b * b);
    into.gg = k * (1 + a * a);
    into.ff = -k * a * b;
    into.along = Math.sqrt(into.ee);
    into.skew = into.ff / into.along;
    into.over = Math.sqrt(into.gg - into.skew * into.skew);
    return into;
}
/** Metres on those two square ways, as samples: into `TO`. */
exports.TO = new Float64Array(2);
function toSamples(m, east, north) {
    exports.TO[1] = north / m.over;
    exports.TO[0] = (east - m.skew * exports.TO[1]) / m.along;
}
/** How many samples aside, along a and along b, a circle of so many metres reaches. */
const reachX = (m, metres) => (metres * Math.sqrt(m.gg)) / (m.along * m.over);
exports.reachX = reachX;
const reachY = (m, metres) => metres / m.over;
exports.reachY = reachY;
/** What a piece may read lies within so many metres of what it keeps: a stone's way there twice, and a river's bends. */
exports.FAR = 300;
/** So many nodes (FIELD's samples) round what a piece keeps are asked for all they are: a tree's shade, twice; the samples grown all round. */
exports.RIM = 8;
const M = (0, exports.newMetric)();
function round(g, box) {
    metric(((box[0] + box[2]) / 2 / exports.NODES) * 2 - 1, ((box[1] + box[3]) / 2 / exports.NODES) * 2 - 1, M);
    const mx = Math.ceil((0, exports.reachX)(M, exports.FAR - 8) / 4);
    const my = Math.ceil((0, exports.reachY)(M, exports.FAR - 8) / 4);
    return { g, box, i0: box[0] - mx, j0: box[1] - my, w: box[2] - box[0] + 2 * mx + 1, t: box[3] - box[1] + 2 * my + 1, inner: Math.min(mx, my) - exports.RIM - 4 };
}
/** Its own face first, then those beyond the cube's edges that lie so near. */
function roundOf(name) {
    const { f, i, j } = (0, ball_1.whereIs)(name);
    const e = ball_1.EDGE / 4;
    const own = round(f, [i * 32 - e, j * 32 - e, i * 32 + 32 + e, j * 32 + 32 + e]);
    const out = [own];
    const [x0, y0] = own.box;
    const wide = ball_1.KEEPS / 4;
    for (const [a, b, past] of [[-1, 0, own.i0 < 0], [1, 0, own.i0 + own.w > exports.NODES], [0, -1, own.j0 < 0], [0, 1, own.j0 + own.t > exports.NODES]]) {
        if (!past)
            continue;
        // (The face beyond that edge: the one a point just past it is on.)
        (0, tiles_1.facePoint)(f, a === 0 ? ((x0 + wide / 2) / exports.NODES) * 2 - 1 : a * 1.001, b === 0 ? ((y0 + wide / 2) / exports.NODES) * 2 - 1 : b * 1.001, P);
        (0, tiles_1.faceOf)(P[0], P[1], P[2]);
        const g = tiles_1.FA[0];
        if (g === f || out.some((o) => o.g === g))
            continue;
        const box = [1e9, 1e9, -1e9, -1e9];
        for (let y = 0; y <= 4; y += 1)
            for (let x = 0; x <= 4; x += 1) {
                (0, tiles_1.facePoint)(f, ((x0 + (wide * x) / 4) / exports.NODES) * 2 - 1, ((y0 + (wide * y) / 4) / exports.NODES) * 2 - 1, P);
                (0, ball_1.onFace)(g, P[0], P[1], P[2]);
                const u = ((ball_1.ON[0] + 1) / 2) * exports.NODES;
                const v = ((ball_1.ON[1] + 1) / 2) * exports.NODES;
                box[0] = Math.min(box[0], Math.floor(u) - 1);
                box[1] = Math.min(box[1], Math.floor(v) - 1);
                box[2] = Math.max(box[2], Math.ceil(u) + 1);
                box[3] = Math.max(box[3], Math.ceil(v) + 1);
            }
        out.push(round(g, box));
    }
    return out;
}
const PARENTS = new Map();
/** The FIELD pieces that must be there first, in a fixed order. */
function metreParents(name) {
    const had = PARENTS.get(name);
    if (had !== undefined)
        return had;
    const found = new Set();
    for (const r of roundOf(name)) {
        // (Two nodes over: what a curve reads. A step is under a joint's band, so none is stepped over.)
        const nx = Math.ceil((r.w + 3) / 8);
        const ny = Math.ceil((r.t + 3) / 8);
        for (let y = 0; y <= ny; y += 1)
            for (let x = 0; x <= nx; x += 1) {
                (0, tiles_1.facePoint)(r.g, ((r.i0 - 2 + ((r.w + 3) * x) / nx) / exports.NODES) * 2 - 1, ((r.j0 - 2 + ((r.t + 3) * y) / ny) / exports.NODES) * 2 - 1, P);
                const n = (0, ball_1.whoAt)(ball_1.DEEPEST, P[0], P[1], P[2]);
                for (let k = 0; k < n; k += 1)
                    found.add(ball_1.WHO.name[k]);
            }
    }
    const list = [...found].sort((p, q) => p - q);
    if (PARENTS.size > 4000)
        PARENTS.clear();
    PARENTS.set(name, list);
    return list;
}
