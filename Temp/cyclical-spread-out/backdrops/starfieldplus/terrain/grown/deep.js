"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.OWN = exports.TOLD = exports.STRETCH = exports.floorOf = exports.channelOf = exports.SKY_EVERY = exports.SKY_SIDE = exports.BROOK_FROM = exports.HANDED = exports.GROUND = exports.RADIUS = exports.METRES = void 0;
exports.deepestFor = deepestFor;
exports.aboveOf = aboveOf;
exports.riversOf = riversOf;
exports.deepSteps = deepSteps;
exports.shapeOf = shapeOf;
exports.neededFor = neededFor;
exports.landOver = landOver;
exports.wetness = wetness;
/**
 * WORLD LADDER (`docs/lanes/world-ladder/PIECE.md`): the land under COUNTRY, five levels of it, each four times finer than the one before, down to 6 m a sample. One law for all
 * five: THE FINER MAY ADD, NEVER OVERTURN. A river of the level above is a line that the finer land is laid round: its way, its water and its fall are told, and only the ground between the
 * rivers is worn anew. A piece reads its parents, the lakes and the sky, and nothing else: so two neighbours agree without ever seeing each other.
 *
 * All in metres, on a ball as large as the Earth (`RADIUS`): a world of another size is the same land at another scale.
 */
const tiles_1 = require("../tiles");
const noise_1 = require("../noise");
const ball_1 = require("./ball");
const grid_1 = require("./grid");
const lakes_1 = require("./lakes");
const pieces_1 = require("./pieces");
const rough_1 = require("./rough");
/** Metres to one height of the world's own land; and to a radian. */
exports.METRES = 6100;
exports.RADIUS = 6371000;
/** What kind of ground a sample is. */
exports.GROUND = { SLOPE: 0, SEA: 1, LAKE: 2, BED: 3, FLOOR: 4, BROOK: 5, ICE: 6 };
/** Ice so thick (heights) is a body of ice, and not snow on the ground (`ground.ts`). */
const ICED = 0.012;
/** From so many samples of land a river is handed down to the next level; and from so many it is called a brook here. */
exports.HANDED = 4;
exports.BROOK_FROM = 16;
/** Warmth and rain: so many a side, every so many samples. */
exports.SKY_SIDE = 5;
exports.SKY_EVERY = 40;
/** The first level whose samples are no wider than so many metres, on a world of this radius (metres). */
function deepestFor(radius, sample) {
    let l = ball_1.FINEST;
    while (l < ball_1.DEEPEST && ball_1.SIZE[l] * radius > sample)
        l += 1;
    return l;
}
/** The least rain anywhere (`pieces.ts`): a desert has its rivers too. */
const DEW = 0.08;
const countries = new WeakMap();
function ofCountry(p) {
    const had = countries.get(p);
    if (had !== undefined)
        return had;
    const h = new Float32Array(p.h.length);
    const water = new Float32Array(p.h.length);
    for (let k = 0; k < h.length; k += 1) {
        h[k] = ((p.top ?? p.h)[k] - (p.cut === undefined ? 0 : p.cut[k])) * exports.METRES;
        water[k] = p.area[k] * exports.RADIUS * exports.RADIUS;
    }
    const made = { name: p.name, h, water, rec: p.rec, ground: null, ice: p.ice ?? null, up: p.up, upTo: exports.METRES / pieces_1.UPS, wet: p.wet, side: pieces_1.SKIES, every: pieces_1.EVERY };
    countries.set(p, made);
    return made;
}
const ofDeep = (p) => ({ ...p, ice: null, upTo: 0.1, side: exports.SKY_SIDE, every: exports.SKY_EVERY });
function aboveOf(land, name) {
    if ((0, ball_1.whereIs)(name).l <= ball_1.FINEST) {
        const p = land.kept.get(name);
        return p === undefined ? undefined : ofCountry(p);
    }
    const p = land.deep?.get(name);
    return p === undefined ? undefined : ofDeep(p);
}
/** Whether ice lies there: no river runs on it, one that comes to it ends, and another begins at its foot. */
const isIce = (p, k) => (p.ground === null ? p.ice !== null && p.ice[k] > ICED : p.ground[k] === exports.GROUND.ICE);
const isSea = (p, k) => (p.ground === null ? p.h[k] <= 0 && p.rec[k] === 8 : p.ground[k] === exports.GROUND.SEA);
/** The next sample down the water (-1: none in this piece). */
function down(p, k) {
    const d = p.rec[k];
    if (d > 7)
        return -1;
    const x = (k % ball_1.KEEPS) + grid_1.DX[d];
    const y = Math.floor(k / ball_1.KEEPS) + grid_1.DY[d];
    return x < 0 || y < 0 || x >= ball_1.KEEPS || y >= ball_1.KEEPS ? -1 : y * ball_1.KEEPS + x;
}
/** What a sample of land is worth in water there: square metres times rain. */
function oneAt(p, o, x, y) {
    const a = o.a0 + ((x - ball_1.EDGE) / ball_1.CORE) * o.side;
    const b = o.b0 + ((y - ball_1.EDGE) / ball_1.CORE) * o.side;
    const m = 1 + a * a + b * b;
    const s = ball_1.SIZE[o.l] * exports.RADIUS;
    return ((s * s) / (m * Math.sqrt(m))) * (DEW + (0, grid_1.read)(p.wet, p.side, x / p.every, y / p.every));
}
/** Small water is under so many samples of land; and what is many times. */
const SMALL = 24;
const TIMES = 6;
const nets = new WeakMap();
function netOf(p, o) {
    const had = nets.get(p.h);
    if (had !== undefined)
        return had;
    const cells = ball_1.KEEPS * ball_1.KEEPS;
    const { h, rec } = p;
    const to = new Int32Array(cells);
    const water = p.water.slice();
    const runs = new Uint8Array(cells);
    const least = new Float32Array(cells);
    const some = [];
    for (let k = 0; k < cells; k += 1) {
        to[k] = isSea(p, k) || isIce(p, k) ? -1 : down(p, k);
        least[k] = oneAt(p, o, k % ball_1.KEEPS, Math.floor(k / ball_1.KEEPS));
    }
    /** The greatest water a step or two ahead of `k`, a little to either side, that lies lower: how much, and the first step there. */
    const best = { water: 0, step: -1, at: -1 };
    const look = (k) => {
        best.water = 0;
        best.step = best.at = -1;
        const d = rec[k];
        for (let e = -1; e <= 1; e += 1) {
            const n = stepTo(k, (d + e + 8) & 7);
            if (n < 0 || h[n] >= h[k] || isSea(p, n) || isIce(p, n))
                continue;
            if (p.water[n] > best.water) {
                best.water = p.water[n];
                best.step = best.at = n;
            }
            for (let g = -1; g <= 1; g += 1) {
                const m = stepTo(n, (d + e + g + 8) & 7);
                if (m < 0 || h[m] >= h[n] || isSea(p, m) || isIce(p, m) || p.water[m] <= best.water * 1.01)
                    continue;
                best.water = p.water[m];
                best.step = n;
                best.at = m;
            }
        }
    };
    for (let k = 0; k < cells; k += 1) {
        if (to[k] < 0 || p.water[k] < exports.HANDED * least[k])
            continue;
        some.push(k);
        // (What was laid by a level above keeps its way: it has been looked at there.)
        if (p.ground !== null && p.ground[k] === exports.GROUND.BED)
            continue;
        const own = p.water[k];
        const next = to[k];
        const after = to[next];
        look(k);
        if (best.at < 0 || best.at === next || best.at === after || best.water <= p.water[after < 0 ? next : after] * 1.05)
            continue;
        if (own >= SMALL * least[k] && best.water < own * TIMES)
            continue;
        to[k] = best.step;
        if (best.at !== best.step && p.water[best.step] < exports.HANDED * least[best.step]) {
            // (Dry ground between: the river's own bed is told there.)
            to[best.step] = best.at;
            if (runs[best.step] === 0)
                some.push(best.step);
            runs[best.step] = 2;
        }
    }
    // From the highest down: a river begins where none of its size comes in, and what no river comes to any more is dry.
    const fed = new Uint8Array(cells);
    for (const k of some) {
        if (runs[k] === 2)
            continue;
        const d = down(p, k);
        if (d >= 0 && p.water[k] >= exports.HANDED * least[k])
            fed[d] = 1;
    }
    some.sort((a, b) => h[b] - h[a] || p.water[a] - p.water[b] || a - b);
    const comes = new Uint8Array(cells);
    for (const k of some) {
        const dry = runs[k] === 2;
        const is = comes[k] === 1 || (!dry && (fed[k] === 0 || p.water[k] >= SMALL * least[k] || (p.ground !== null && p.ground[k] === exports.GROUND.BED)));
        runs[k] = is ? 1 : 0;
        if (!is)
            continue;
        const n = to[k];
        if (n < 0)
            continue;
        comes[n] = 1;
        if (water[n] < water[k])
            water[n] = water[k];
    }
    const made = { to, water, runs };
    nets.set(p.h, made);
    return made;
}
/** The sample one of the eight ways from another (-1: past the rim). */
function stepTo(k, d) {
    const x = (k % ball_1.KEEPS) + grid_1.DX[d];
    const y = Math.floor(k / ball_1.KEEPS) + grid_1.DY[d];
    return x < 0 || y < 0 || x >= ball_1.KEEPS || y >= ball_1.KEEPS ? -1 : y * ball_1.KEEPS + x;
}
/* ------------------------------------------------------------------ rivers as lines */
/** How far a line bends aside (samples of its own level) and over what length: by a noise fixed to the place, so that everybody has the same bend. On flat ground so much more. */
const ASIDE = 0.34;
const ASIDE_FLAT = 0.7;
const ASIDE_GREAT = 0.15;
const BROOKS = [0.5, 0.35, 0.15];
const RIVERS = [0.25, 0.25, 0.2, 0.15, 0.1, 0.05];
const LONG = 5;
const P = new Float64Array(3);
/** A river's fall (metres a metre) from which it runs straight down, and to which it has all its bends. */
const STEEP_FALL = 0.03;
const FLAT_FALL = 0.004;
/** So many samples down its way a river's fall and its valley's lie are read. */
const AHEAD = 4;
const makeKnot = () => ({ x: 0, y: 0, z: 0, ax: 0, ay: 0, az: 0, h: 0, swing: 0, wide: 0 });
const KNOTS = [makeKnot(), makeKnot()];
const placeAt = (o, x, y) => (0, tiles_1.facePoint)(o.f, o.a0 + ((x - ball_1.EDGE) / ball_1.CORE) * o.side, o.b0 + ((y - ball_1.EDGE) / ball_1.CORE) * o.side, P);
/** How high a parent's sample lies: near its joints as those have it who have a say there, or a river would jump from one's height to the other's. (`P` is left alone.) */
function heightIn(all, p, o, k) {
    const x = k % ball_1.KEEPS;
    const y = Math.floor(k / ball_1.KEEPS);
    if (x > ball_1.EDGE + ball_1.BAND && y > ball_1.EDGE + ball_1.BAND && x < ball_1.EDGE + ball_1.CORE - ball_1.BAND && y < ball_1.EDGE + ball_1.CORE - ball_1.BAND)
        return p.h[k];
    const [a, b, c] = P;
    placeAt(o, x, y);
    const n = (0, ball_1.whoAt)(o.l, P[0], P[1], P[2]);
    let sum = 0;
    for (let m = 0; m < n; m += 1) {
        const q = all.get(ball_1.WHO.name[m]);
        if (q === undefined) {
            sum = p.h[k];
            break;
        }
        sum += ball_1.WHO.k[m] * (0, grid_1.read)(q.h, ball_1.KEEPS, ball_1.WHO.x[m], ball_1.WHO.y[m]);
    }
    P[0] = a;
    P[1] = b;
    P[2] = c;
    return sum;
}
/** The river's line at sample `k`, into `to` (`all`: the parents, where they are all there): half of the way there, the rest farther down, and a bend. */
function knot(land, p, o, net, k, to, all) {
    const { w } = land;
    const { water } = net;
    const sea = isSea(p, k);
    const d = sea ? -1 : net.to[k];
    const next = d < 0 ? k : d;
    const cell = ball_1.SIZE[o.l] * exports.RADIUS;
    const half = FLOOR * Math.sqrt(water[k]);
    // (Small water goes by the next two samples; a river with a floor of its own by the next six, so that its great bends are round and not cut from squares.)
    const parts = half < cell ? BROOKS : RIVERS;
    let [px, py] = [0, 0];
    for (let n = k, m = 0; m < parts.length; m += 1) {
        px += parts[m] * (n % ball_1.KEEPS);
        py += parts[m] * Math.floor(n / ball_1.KEEPS);
        const e = sea ? -1 : net.to[n];
        if (e >= 0)
            n = e;
    }
    placeAt(o, px, py);
    [to.x, to.y, to.z] = P;
    to.h = sea ? 0 : Math.max(LEAST, all === null ? p.h[next] : heightIn(all, p, o, next));
    to.swing = 0;
    to.wide = CHANNEL * Math.sqrt(water[k]);
    if (d < 0)
        return;
    let ahead = next;
    let far = 1;
    for (let n = net.to[ahead]; far < AHEAD && n >= 0; n = net.to[ahead]) {
        ahead = n;
        far += 1;
    }
    const s = ball_1.SIZE[o.l];
    const fall = Math.max(0, p.h[k] - Math.max(0, p.h[ahead])) / (far * s * exports.RADIUS);
    const flat = (0, grid_1.smooth)(STEEP_FALL, FLAT_FALL, fall);
    const wave = 1 / (s * LONG);
    const [a, b, c] = [to.x * wave, to.y * wave, to.z * wave];
    const much = (half < cell ? ASIDE + (ASIDE_FLAT - ASIDE) * flat : ASIDE_GREAT) * s;
    const { x, y, z } = to;
    to.x += much * (0, noise_1.snoise)(w.warpNoise, a, b, c);
    to.y += much * (0, noise_1.snoise)(w.contNoise, a, b, c);
    to.z += much * (0, noise_1.snoise)(w.ridgeNoise, a, b, c);
    // THE GREAT BENDS: a river on the floor it has worn swings from side to side. The level under the one that laid that floor decides it, inside the floor; every finer one takes the line over.
    if (o.l <= ball_1.FINEST || p.ground === null || half < cell || flat <= 0)
        return;
    const kept = o.l === ball_1.FINEST + 1 ? 1 : (0, grid_1.smooth)(4 * cell, 3.4 * cell, half);
    let level = 0;
    for (let v = -1; v <= 1; v += 1)
        for (let u = -1; u <= 1; u += 1) {
            const q = k + v * ball_1.KEEPS + u;
            if (q >= 0 && q < p.h.length && (p.ground[q] === exports.GROUND.FLOOR || p.ground[q] === exports.GROUND.BED))
                level += 1;
        }
    // (Across the way the valley goes: the place, and the way there from it, turned by a quarter.)
    placeAt(o, ahead % ball_1.KEEPS, Math.floor(ahead / ball_1.KEEPS));
    const [tx, ty, tz] = [P[0], P[1], P[2]];
    placeAt(o, k % ball_1.KEEPS, Math.floor(k / ball_1.KEEPS));
    const [vx, vy, vz] = [tx - P[0], ty - P[1], tz - P[2]];
    to.ax = y * vz - z * vy;
    to.ay = z * vx - x * vz;
    to.az = x * vy - y * vx;
    const size = Math.sqrt(to.ax * to.ax + to.ay * to.ay + to.az * to.az) || 1;
    to.ax /= size;
    to.ay /= size;
    to.az /= size;
    to.swing = flat * kept * (0, grid_1.smooth)(cell, 1.2 * cell, half) * (0, grid_1.smooth)(2, 6, level);
}
/** A wave along a river that is so many of its widths long: a noise fixed to the place whose length goes with the river's width. (Its frequency can't follow the width itself: the ball is thousands of such waves round, and the hundredth part more of water would shift them all. So two fixed ones, one twice as long as the other, go over into each other.) */
function waveAt(noise, x, y, z, wide, long) {
    let u = wide > 0.01 ? wide : 0.01;
    let e = 1;
    while (u >= 2) {
        u /= 2;
        e *= 2;
    }
    while (u < 1) {
        u *= 2;
        e /= 2;
    }
    const t = u - 1;
    const f = (1.4 * exports.RADIUS) / (long * e);
    const g = f / 2;
    return ((1 - t) * (0, noise_1.snoise)(noise, x * f, y * f, z * f) + t * (0, noise_1.snoise)(noise, x * g + 31, y * g, z * g)) / Math.sqrt(t * t + (1 - t) * (1 - t));
}
/** How long a swing is and how far it goes to either side, in widths of the channel (about eleven, and two to three: what is told of rivers on flat floors all over the Earth); an arm beside it, how far off, how long the stretches with and without one are, and its share of the water. */
const SWING_LONG = 11;
const SWING = 2.6;
const ARM = 3.4;
const ARM_LONG = 60;
const ARM_FROM = 0.3;
const ARM_FULL = 0.6;
const ARM_WATER = 0.3;
/** One stretch of river as a line of points (x, y, z on the ball, metres high each), the river's own and, where there is one, an arm's: how many of each, straight after `stretchOf`. */
const LINE = new Float64Array(4 * 16);
const SIDE = new Float64Array(4 * 16);
const DRAWN = { points: 0, arm: false };
function stretchOf(land, p, o, net, k, d, all = null) {
    const [a, b] = KNOTS;
    knot(land, p, o, net, k, a, all);
    knot(land, p, o, net, d, b, all);
    const swings = a.swing > 0 || b.swing > 0;
    // (Six points to a sample of the piece's own: the shortest wave has five of the next level's.)
    const n = swings ? 6 : 1;
    DRAWN.points = n + 1;
    DRAWN.arm = false;
    const { w } = land;
    for (let q = 0; q <= n; q += 1) {
        const t = q / n;
        const x = a.x + (b.x - a.x) * t;
        const y = a.y + (b.y - a.y) * t;
        const z = a.z + (b.z - a.z) * t;
        const h = a.h + (b.h - a.h) * t;
        let off = 0;
        let arm = 0;
        let [ax, ay, az] = [0, 0, 0];
        if (swings) {
            const swing = a.swing + (b.swing - a.swing) * t;
            const wide = a.wide + (b.wide - a.wide) * t;
            // (The end of a line has no way across of its own.)
            const [f, g] = [a.swing > 0 ? 1 - t : 0, b.swing > 0 ? t : 0];
            ax = a.ax * f + b.ax * g;
            ay = a.ay * f + b.ay * g;
            az = a.az * f + b.az * g;
            const v = 1.9 * waveAt(w.warpNoise, x, y, z, wide, SWING_LONG);
            off = (SWING * wide * swing * (0, grid_1.clamp)(v, -1, 1)) / exports.RADIUS;
            const s = waveAt(w.ridgeNoise, x, y, z, wide, ARM_LONG);
            arm = (ARM * wide * swing * (s < 0 ? -1 : 1) * (0, grid_1.smooth)(ARM_FROM, ARM_FULL, s < 0 ? -s : s)) / exports.RADIUS;
            if (arm !== 0)
                DRAWN.arm = true;
        }
        LINE[q * 4] = x + ax * off;
        LINE[q * 4 + 1] = y + ay * off;
        LINE[q * 4 + 2] = z + az * off;
        LINE[q * 4 + 3] = h;
        SIDE[q * 4] = x + ax * (off + arm);
        SIDE[q * 4 + 1] = y + ay * (off + arm);
        SIDE[q * 4 + 2] = z + az * (off + arm);
        SIDE[q * 4 + 3] = h;
    }
}
/** How wide a river's channel is by the root of its water; and at a place (metres), wider here and narrower there. */
const CHANNEL = 0.0021;
const channelOf = (land, water, x, y, z) => {
    const wide = CHANNEL * Math.sqrt(water);
    return wide * (1 + 0.32 * (0, grid_1.clamp)(1.4 * waveAt(land.w.contNoise, x, y, z, wide, 7), -1, 1));
};
exports.channelOf = channelOf;
/** Land is never lower than this (metres). */
const LEAST = 0.02;
/** Half the floor a river has worn beside itself (metres), by its water and the place (a unit point). */
const FLOOR = 0.0165;
const FLOOR_LONG = 2300 * 9;
const floorOf = (land, water, x, y, z) => {
    const k = exports.RADIUS / FLOOR_LONG;
    return Math.sqrt(water) * FLOOR * (1 + 0.4 * (0, noise_1.snoise)(land.w.hillNoise, x * k, y * k, z * k));
};
exports.floorOf = floorOf;
/** A piece's rivers as lines (PIECE.md, 5): x0, y0, z0, x1, y1, z1, water, floor; every one with at least so many samples of land. */
exports.STRETCH = 8;
function riversOf(land, name, least = exports.HANDED) {
    const p = aboveOf(land, name);
    if (p === undefined)
        return new Float64Array(0);
    const o = (0, ball_1.whereIs)(name);
    const out = [];
    const line = (g, water, floor) => {
        for (let q = 0; q < DRAWN.points; q += 1) {
            (0, ball_1.onFace)(o.f, g[q * 4], g[q * 4 + 1], g[q * 4 + 2]);
            const [x, y] = [((ball_1.ON[0] - o.a0) / o.side) * ball_1.CORE + ball_1.EDGE, ((ball_1.ON[1] - o.b0) / o.side) * ball_1.CORE + ball_1.EDGE];
            if (q > 0)
                out.push(x, y, g[q * 4 + 3], water, floor);
            if (q < DRAWN.points - 1)
                out.push(x, y, g[q * 4 + 3]);
        }
    };
    const net = netOf(p, o);
    for (let k = 0; k < ball_1.KEEPS * ball_1.KEEPS; k += 1) {
        const d = net.to[k];
        if (d < 0 || net.runs[k] === 0 || (least > exports.HANDED && net.water[k] < least * oneAt(p, o, k % ball_1.KEEPS, Math.floor(k / ball_1.KEEPS))))
            continue;
        stretchOf(land, p, o, net, k, d);
        const floor = (0, exports.floorOf)(land, net.water[k], LINE[0], LINE[1], LINE[2]);
        line(LINE, net.water[k], floor);
        if (DRAWN.arm)
            line(SIDE, net.water[k] * ARM_WATER, floor);
    }
    return Float64Array.from(out);
}
/* ------------------------------------------------------------------ water's way */
/** Places that wait their turn, in rows by height: first come first served in each. Fast, and no hollow is filled higher than a row is tall for it (a sixteen thousandth of the piece's own relief). */
const ROWS = 16384;
const head = new Int32Array(ROWS);
const tail = new Int32Array(ROWS);
const after = new Int32Array(ball_1.GROWS * ball_1.GROWS);
const STEP = Int32Array.from(grid_1.DX, (x, d) => x + grid_1.DY[d] * ball_1.GROWS);
const makeWork = () => {
    const f = () => new Float32Array(ball_1.GROWS * ball_1.GROWS);
    return { h: f(), from: f(), old: f(), full: f(), floor: f(), bed: f(), area: new Float64Array(ball_1.GROWS * ball_1.GROWS), to: new Int32Array(ball_1.GROWS * ball_1.GROWS), order: new Int32Array(ball_1.GROWS * ball_1.GROWS), own: new Int32Array(ball_1.GROWS * ball_1.GROWS), whose: new Int32Array(ball_1.GROWS * ball_1.GROWS), seen: new Uint8Array(ball_1.GROWS * ball_1.GROWS), fixed: new Uint8Array(ball_1.GROWS * ball_1.GROWS), flat: new Uint8Array(ball_1.GROWS * ball_1.GROWS), like: f(), at: new Float64Array(ball_1.GROWS * ball_1.GROWS * 3) };
};
const spare = [];
/** A drowned hollow's surface rises by this from sample to sample (metres). */
const RISE = 1e-3;
/** From every sea, lake, river and the open rim uphill, the lowest first; then each free place's own way down. `far` the eight ways' lengths. */
function flow(W, far) {
    const { h, full, to, order, seen, fixed, like } = W;
    let got = 0;
    let least = 1e9;
    let most = -1e9;
    for (let k = 0; k < ball_1.GROWS * ball_1.GROWS; k += 1) {
        if (h[k] < least)
            least = h[k];
        if (h[k] > most)
            most = h[k];
    }
    // (Under the sea nothing runs: its floor takes up no rows.)
    if (least < 0)
        least = 0;
    const by = (ROWS - 2) / Math.max(1e-3, most - least);
    head.fill(-1);
    /** `now`: the row being emptied, which is never gone back behind. */
    const push = (k, v, now) => {
        let at = v <= least ? 0 : ((v - least) * by) | 0;
        if (at < now)
            at = now;
        else if (at >= ROWS)
            at = ROWS - 1;
        after[k] = -1;
        if (head[at] < 0)
            head[at] = k;
        else
            after[tail[at]] = k;
        tail[at] = k;
    };
    for (let k = 0; k < ball_1.GROWS * ball_1.GROWS; k += 1) {
        const x = k % ball_1.GROWS;
        const rim = x === 0 || x === ball_1.GROWS - 1 || k < ball_1.GROWS || k >= ball_1.GROWS * (ball_1.GROWS - 1);
        seen[k] = 0;
        if (fixed[k] === 0 && !rim)
            continue;
        seen[k] = 1;
        full[k] = h[k];
        if (fixed[k] === 0)
            to[k] = -1;
        push(k, h[k], 0);
    }
    for (let now = 0; now < ROWS; now += 1)
        while (head[now] >= 0) {
            const k = head[now];
            head[now] = after[k];
            const x = k % ball_1.GROWS;
            const rim = x === 0 || x === ball_1.GROWS - 1 || k < ball_1.GROWS || k >= ball_1.GROWS * (ball_1.GROWS - 1);
            seen[k] = 2;
            if (fixed[k] === 0) {
                order[got] = k;
                got += 1;
                if (!rim) {
                    let best = 0;
                    for (let d = 0; d < 8; d += 1) {
                        const q = k + STEP[d];
                        if (seen[q] !== 2 || full[q] >= full[k])
                            continue;
                        const s = ((full[k] - full[q]) / far[d]) * like[q];
                        if (s > best) {
                            best = s;
                            to[k] = q;
                        }
                    }
                }
            }
            for (let d = 0; d < 8; d += 1) {
                if (rim) {
                    const a = x + grid_1.DX[d];
                    const b = (k - x) / ball_1.GROWS + grid_1.DY[d];
                    if (a < 0 || b < 0 || a >= ball_1.GROWS || b >= ball_1.GROWS)
                        continue;
                }
                const q = k + STEP[d];
                if (seen[q] !== 0)
                    continue;
                seen[q] = 1;
                to[q] = k;
                const v = full[k] + RISE;
                full[q] = h[q] > v ? h[q] : v;
                push(q, full[q], now);
            }
        }
    return got;
}
/* ------------------------------------------------------------------ a piece */
/** Sixteen samples through a curve (Catmull and Rom's), held at the rim. */
function curved(g, x, y) {
    const u = x < 1 ? 1 : x > ball_1.KEEPS - 2.001 ? ball_1.KEEPS - 2.001 : x;
    const v = y < 1 ? 1 : y > ball_1.KEEPS - 2.001 ? ball_1.KEEPS - 2.001 : y;
    const i = u | 0;
    const j = v | 0;
    const s = u - i;
    const t = v - j;
    const a0 = s * (-0.5 + s * (1 - 0.5 * s));
    const a1 = 1 + s * s * (1.5 * s - 2.5);
    const a2 = s * (0.5 + s * (2 - 1.5 * s));
    const a3 = s * s * (0.5 * s - 0.5);
    let k = (j - 1) * ball_1.KEEPS + i - 1;
    let sum = t * (-0.5 + t * (1 - 0.5 * t)) * (g[k] * a0 + g[k + 1] * a1 + g[k + 2] * a2 + g[k + 3] * a3);
    k += ball_1.KEEPS;
    sum += (1 + t * t * (1.5 * t - 2.5)) * (g[k] * a0 + g[k + 1] * a1 + g[k + 2] * a2 + g[k + 3] * a3);
    k += ball_1.KEEPS;
    sum += t * (0.5 + t * (2 - 1.5 * t)) * (g[k] * a0 + g[k + 1] * a1 + g[k + 2] * a2 + g[k + 3] * a3);
    k += ball_1.KEEPS;
    return sum + t * t * (0.5 * t - 0.5) * (g[k] * a0 + g[k + 1] * a1 + g[k + 2] * a2 + g[k + 3] * a3);
}
/** A child is so many times finer; its samples in the parent's blocks, and so many blocks a side. */
const STEPS = 4;
const BLOCKS = ball_1.GROWS / STEPS;
/** How rough the ground between two of the parent's samples is (a share of one's width): on the flat, and with the land's own steepness. */
const ROUGH = 0.004;
const ROUGH_STEEP = 0.42;
/** Its waves (samples of the parent) and how high each is. */
const WAVES = [1.6, 0.78];
const TALL = [1, 0.55];
/** So near the sea's level (a share of the parent's sample) the coast bends aside, so far and over such a length (samples of the parent). */
const COAST_NEAR = 0.03;
const COAST_ASIDE = 0.8;
const COAST_LONG = 2.6;
/** How often the rain is solved for; how hard it cuts; what creeps; and the steepest that ground stands. */
const ROUNDS = 4;
const CUTS = 0.12;
/** (From so many samples of land on it begins to, and with so many it does all it can: under that a slope is one slope.) */
const CUTS_FROM = 3;
const CUTS_FULL = 30;
const CREEP = 0.15;
/** How a floor rises from its river to its foot, and its sides from there. */
const FLOOR_RISE = 0.006;
const SIDES = 0.5;
/** The banks of a river handed down stand over it by this much of a sample. */
const BANK = 0.002;
/** A river that breaks off is led on to water no farther than this (samples). */
const BRIDGES = 16;
/** Climbing by this share of a sample is as far as going a sample on; and how wide a pool is where a river finds no water at all. */
const DAMS = 0.004;
const POOL = 2;
/** Two rivers join within so many stretches or they don't join here. */
const JOINS = 12;
/** ...and so soon that what lay between is no river of its own any more. */
const SOON = 5;
/** What the last piece was told and what became of it (for the checks and the bench). */
exports.TOLD = { stretches: 0, strays: 0, strayWater: 0, /** Rivers that end on dry land. */ ends: 0 };
/** A piece grown (its parents first, if they are not kept): put in `land.deep` by its last step and not before. */
function* deepSteps(land, name) {
    const store = (land.deep ?? (land.deep = new Map()));
    const had = store.get(name);
    if (had !== undefined)
        return had;
    const here = (0, ball_1.whereIs)(name);
    const { l, f, i: pi, j: pj, a0, b0, side } = here;
    const names = (0, pieces_1.parentsOf)(name);
    for (const n of names) {
        if (l - 1 > ball_1.FINEST)
            yield* deepSteps(land, n);
        else
            yield* (0, pieces_1.pieceSteps)(land, n);
    }
    const above = new Map(names.map((n) => [n, aboveOf(land, n)]));
    const { w } = land;
    const W = spare.pop() ?? makeWork();
    const { h, from, old, full, floor, bed, area, to, order, own, fixed, flat, like, at } = W;
    // Its samples' size: over a cube's face they lie askew, and closer toward a corner.
    const am = a0 + side / 2;
    const bm = b0 + side / 2;
    const mm = 1 + am * am + bm * bm;
    const unit = ball_1.SIZE[l] * exports.RADIUS;
    const { far, area: ground, xx, xy, yy } = shapeOf(name);
    const apart = (x, y) => Math.sqrt(xx * x * x + 2 * xy * x * y + yy * y * y);
    const cell = Math.sqrt(ground);
    const wide = cell * STEPS;
    /* 1. the land above, read smoothly; and what lies there */
    /** Whether ice lies at our sample `c`, (u, v) in the parent: by its four samples there, and a noise fixed to the place, or the ice would end in steps. */
    const iceUnder = (p, u, v, c) => {
        if (p.ground === null && p.ice === null)
            return false;
        const k = Math.floor(v) * ball_1.KEEPS + Math.floor(u);
        const [a, b, d, e] = [isIce(p, k), isIce(p, k + 1), isIce(p, k + ball_1.KEEPS), isIce(p, k + ball_1.KEEPS + 1)];
        if (a === b && a === d && a === e)
            return a;
        const [s, t] = [u - Math.floor(u), v - Math.floor(v)];
        const is = ((a ? 1 - s : 0) + (b ? s : 0)) * (1 - t) + ((d ? 1 - s : 0) + (e ? s : 0)) * t;
        const n = 1 / (COAST_LONG * ball_1.SIZE[l - 1]);
        return is > 0.5 + 0.4 * (0, noise_1.snoise)(w.contNoise, at[c * 3] * n, at[c * 3 + 1] * n, at[c * 3 + 2] * n);
    };
    (0, tiles_1.facePoint)(f, am, bm, P);
    const over = above.get((0, ball_1.pieceAt)(l - 1, P[0], P[1], P[2]));
    const overAt = (0, ball_1.whereIs)(over.name);
    const low = ball_1.EDGE + ball_1.BAND;
    const high = ball_1.EDGE + ball_1.CORE - ball_1.BAND;
    for (let y = 0; y < ball_1.GROWS; y += 1) {
        const b = b0 + ((y - ball_1.PAD) / ball_1.CORE) * side;
        const v = ((b - overAt.b0) / overAt.side) * ball_1.CORE + ball_1.EDGE;
        for (let x = 0; x < ball_1.GROWS; x += 1) {
            const c = y * ball_1.GROWS + x;
            const a = a0 + ((x - ball_1.PAD) / ball_1.CORE) * side;
            (0, tiles_1.facePoint)(f, a, b, P);
            at[c * 3] = P[0];
            at[c * 3 + 1] = P[1];
            at[c * 3 + 2] = P[2];
            const u = ((a - overAt.a0) / overAt.side) * ball_1.CORE + ball_1.EDGE;
            flat[c] = 0;
            if (u > low && v > low && u < high && v < high) {
                from[c] = curved(over.h, u, v);
                const its = Math.round(v) * ball_1.KEEPS + Math.round(u);
                if (iceUnder(over, u, v, c))
                    flat[c] = 3;
                else if (over.ground !== null && over.ground[its] === exports.GROUND.FLOOR)
                    flat[c] = 2;
                continue;
            }
            const n = (0, ball_1.whoAt)(l - 1, P[0], P[1], P[2]);
            let sum = 0;
            for (let k = 0; k < n; k += 1) {
                const o = above.get(ball_1.WHO.name[k]);
                // (`parentsOf` names every one that has a say: one missing would be a fault, and is told as one.)
                if (o === undefined)
                    throw new Error('a parent that nobody named');
                sum += ball_1.WHO.k[k] * curved(o.h, ball_1.WHO.x[k], ball_1.WHO.y[k]);
                if (k > 0)
                    continue;
                const its = Math.round(ball_1.WHO.y[0]) * ball_1.KEEPS + Math.round(ball_1.WHO.x[0]);
                if (iceUnder(o, ball_1.WHO.x[0], ball_1.WHO.y[0], c))
                    flat[c] = 3;
                else if (o.ground !== null && o.ground[its] === exports.GROUND.FLOOR)
                    flat[c] = 2;
            }
            from[c] = sum;
        }
        if ((y & 31) === 31)
            yield;
    }
    const heat = new Float32Array(exports.SKY_SIDE * exports.SKY_SIDE);
    const wet = new Float32Array(exports.SKY_SIDE * exports.SKY_SIDE);
    for (let y = 0; y < exports.SKY_SIDE; y += 1)
        for (let x = 0; x < exports.SKY_SIDE; x += 1) {
            (0, tiles_1.facePoint)(f, a0 + ((x * exports.SKY_EVERY - ball_1.EDGE) / ball_1.CORE) * side, b0 + ((y * exports.SKY_EVERY - ball_1.EDGE) / ball_1.CORE) * side, P);
            (0, rough_1.skyAt)(w, P[0], P[1], P[2]);
            heat[y * exports.SKY_SIDE + x] = rough_1.SKY[0];
            wet[y * exports.SKY_SIDE + x] = rough_1.SKY[1];
        }
    const rainAt = (c) => DEW + (0, grid_1.read)(wet, exports.SKY_SIDE, ((c % ball_1.GROWS) - ball_1.PAD + ball_1.EDGE) / exports.SKY_EVERY, (Math.floor(c / ball_1.GROWS) - ball_1.PAD + ball_1.EDGE) / exports.SKY_EVERY);
    // What each four by four of ours is to mean.
    const says = new Float32Array(BLOCKS * BLOCKS);
    const gave = new Float32Array(BLOCKS * BLOCKS);
    const means = (g, into) => {
        into.fill(0);
        for (let y = 0; y < ball_1.GROWS; y += 1)
            for (let x = 0; x < ball_1.GROWS; x += 1)
                into[(y >> 2) * BLOCKS + (x >> 2)] += g[y * ball_1.GROWS + x];
        for (let k = 0; k < into.length; k += 1)
            into[k] /= STEPS * STEPS;
    };
    means(from, says);
    // (A coast is ragged at every size: near the sea's level the land above is read a little aside, by a noise fixed to the place. Its own coast steps by samples.)
    const near = COAST_NEAR * wide;
    for (let c = 0; c < ball_1.GROWS * ball_1.GROWS; c += 1) {
        if (from[c] > near || from[c] < -near)
            continue;
        const [x, y, z] = [at[c * 3], at[c * 3 + 1], at[c * 3 + 2]];
        const much = COAST_ASIDE * ball_1.SIZE[l - 1] * (0, grid_1.smooth)(near, near / 3, Math.abs(from[c]));
        for (let k = 0; k < 3; k += 1)
            P[k] = k === 0 ? x : k === 1 ? y : z;
        for (let r = 0, s = 1 / (COAST_LONG * ball_1.SIZE[l - 1]), m = much; r < 2; r += 1, s *= 2.3, m *= 0.5) {
            P[0] += m * (0, noise_1.snoise)(w.contNoise, x * s + 11 * l, y * s, z * s);
            P[1] += m * (0, noise_1.snoise)(w.hillNoise, x * s + 11 * l, y * s, z * s);
            P[2] += m * (0, noise_1.snoise)(w.warpNoise, x * s + 11 * l, y * s, z * s);
        }
        const n = (0, ball_1.whoAt)(l - 1, P[0], P[1], P[2]);
        let sum = 0;
        let all = 0;
        for (let k = 0; k < n; k += 1) {
            const o = above.get(ball_1.WHO.name[k]);
            if (o === undefined)
                continue;
            sum += ball_1.WHO.k[k] * (0, grid_1.read)(o.h, ball_1.KEEPS, ball_1.WHO.x[k], ball_1.WHO.y[k]);
            all += ball_1.WHO.k[k];
        }
        if (all > 0)
            from[c] = sum / all;
    }
    yield;
    /* 2. what is narrower than two of the parent's samples: as rough as the land there is steep; and seas and lakes, whose heights are given */
    const { world } = land;
    const lakes = world === null ? null : world.lakes;
    for (let y = 0; y < ball_1.GROWS; y += 1)
        for (let x = 0; x < ball_1.GROWS; x += 1) {
            const c = y * ball_1.GROWS + x;
            bed[c] = floor[c] = 1e9;
            own[c] = -1;
            fixed[c] = 0;
            area[c] = 0;
            // (Every sample's own liking for its eight ways: by its place, the same in every piece of this face.)
            like[c] = 0.45 + (1.1 * (0, noise_1.hash32)(pi * ball_1.CORE + x, pj * ball_1.CORE + y, f * 8 + l)) / 4294967296;
            if (lakes !== null && (0, lakes_1.lakeAt)(w, lakes, at[c * 3], at[c * 3 + 1], at[c * 3 + 2], ball_1.SIZE[l]) && lakes_1.LAKE[0] > -0.499) {
                const level = lakes_1.LAKE[1] * exports.METRES;
                if (lakes_1.LAKE[0] > 0) {
                    fixed[c] = exports.GROUND.LAKE;
                    h[c] = level;
                    continue;
                }
                if (from[c] < level + LEAST)
                    from[c] = level + LEAST;
            }
            if (from[c] <= 0) {
                fixed[c] = exports.GROUND.SEA;
                h[c] = from[c];
                continue;
            }
            if (flat[c] === 3) {
                // (Ice lies as the land above has it, smooth: no rain wears it.)
                fixed[c] = exports.GROUND.ICE;
                h[c] = from[c];
                continue;
            }
            const i = (0, grid_1.clamp)(x, 4, ball_1.GROWS - 5);
            const j = (0, grid_1.clamp)(y, 4, ball_1.GROWS - 5);
            const q = j * ball_1.GROWS + i;
            const gx = from[q + 4] - from[q - 4];
            const gy = from[q + 4 * ball_1.GROWS] - from[q - 4 * ball_1.GROWS];
            const steep = Math.sqrt(gx * gx + gy * gy) / (8 * cell);
            let v = 0;
            for (let k = 0; k < WAVES.length; k += 1) {
                const s = exports.RADIUS / (WAVES[k] * ball_1.SIZE[l - 1] * exports.RADIUS);
                v += TALL[k] * (0, noise_1.snoise)(k === 0 ? w.ridgeNoise : w.hillNoise, at[c * 3] * s + 7.3 * l, at[c * 3 + 1] * s, at[c * 3 + 2] * s);
            }
            h[c] = Math.max(LEAST, from[c] + (ROUGH + ROUGH_STEEP * Math.min(steep, 0.5)) * wide * v * (0, grid_1.smooth)(0, 0.01 * wide, from[c]) * (flat[c] === 2 ? 0.1 : 1));
        }
    yield;
    /* 3. the rivers handed down: each a line, laid sample by sample; what comes to one is that river's */
    const list = [];
    const byId = new Map();
    const K2 = ball_1.KEEPS * ball_1.KEEPS;
    const spot = new Float64Array(2);
    const onOurs = () => {
        (0, ball_1.onFace)(f, P[0], P[1], P[2]);
        spot[0] = ((ball_1.ON[0] - a0) / side) * ball_1.CORE + ball_1.PAD;
        spot[1] = ((ball_1.ON[1] - b0) / side) * ball_1.CORE + ball_1.PAD;
    };
    /** A sample's own number on its whole face: so a river goes on from one parent into the next. */
    const idOf = (o, k) => (o.f * 4194304 + o.i * ball_1.CORE + (k % ball_1.KEEPS)) * 4194304 + o.j * ball_1.CORE + Math.floor(k / ball_1.KEEPS);
    for (const n of names) {
        const p = above.get(n);
        const o = (0, ball_1.whereIs)(n);
        const net = netOf(p, o);
        const same = o.f === f;
        // (On one face only the rows that run near.)
        const reach = 11;
        const row = (v, base, more) => (0, grid_1.clamp)(Math.floor(((v - base) / o.side) * ball_1.CORE) + ball_1.EDGE + more, ball_1.EDGE, ball_1.EDGE + ball_1.CORE);
        const margin = (ball_1.PAD / ball_1.CORE) * side;
        const [x0, x1] = same ? [row(a0 - margin, o.a0, -reach), row(a0 + side + margin, o.a0, reach)] : [ball_1.EDGE, ball_1.EDGE + ball_1.CORE];
        const [y0, y1] = same ? [row(b0 - margin, o.b0, -reach), row(b0 + side + margin, o.b0, reach)] : [ball_1.EDGE, ball_1.EDGE + ball_1.CORE];
        for (let y = y0; y < y1; y += 1)
            for (let x = x0; x < x1; x += 1) {
                const k = y * ball_1.KEEPS + x;
                const d = net.to[k];
                if (d < 0 || net.runs[k] === 0)
                    continue;
                if (!same) {
                    (0, tiles_1.facePoint)(o.f, o.a0 + ((x - ball_1.EDGE) / ball_1.CORE) * o.side, o.b0 + ((y - ball_1.EDGE) / ball_1.CORE) * o.side, P);
                    onOurs();
                    if (!(spot[0] > -48 && spot[1] > -48 && spot[0] < ball_1.GROWS + 48 && spot[1] < ball_1.GROWS + 48))
                        continue;
                }
                stretchOf(land, p, o, net, k, d, above);
                const sea = isSea(p, d);
                const floor = (0, exports.floorOf)(land, net.water[k], LINE[0], LINE[1], LINE[2]);
                const add = (g, water, id, next) => {
                    const n = DRAWN.points;
                    const line = new Float64Array(n * 3);
                    for (let q = 0; q < n; q += 1) {
                        for (let m = 0; m < 3; m += 1)
                            P[m] = g[q * 4 + m];
                        onOurs();
                        line[q * 3] = spot[0];
                        line[q * 3 + 1] = spot[1];
                        line[q * 3 + 2] = Math.max(LEAST, g[q * 4 + 3]);
                    }
                    byId.set(id, list.length);
                    list.push({ x0: line[0], y0: line[1], z0: line[2], x1: line[n * 3 - 3], y1: line[n * 3 - 2], z1: line[n * 3 - 1], line, water, id, next, floor, sea });
                };
                add(LINE, net.water[k], idOf(o, k), idOf(o, d));
                // (An arm is told of by numbers under nought. It goes on in the next stretch's arm, or ends at the river.)
                if (DRAWN.arm)
                    add(SIDE, net.water[k] * ARM_WATER, -1 - idOf(o, k), -1 - idOf(o, d));
            }
    }
    yield;
    const nextOf = (n) => byId.get(list[n].next) ?? -1;
    /** Whether two rivers come together soon. */
    const joins = (a, b) => {
        const met = new Set();
        for (let n = a, k = 0; n >= 0 && k < JOINS; n = nextOf(n), k += 1)
            met.add(n).add(-2 - list[n].next);
        for (let n = b, k = 0; n >= 0 && k < JOINS; n = nextOf(n), k += 1)
            if (met.has(n) || met.has(-2 - list[n].next))
                return true;
        return false;
    };
    exports.TOLD.stretches = list.length;
    exports.TOLD.strays = exports.TOLD.strayWater = 0;
    const laid = new Uint8Array(list.length);
    /** Stretches that ran into other water than their own before their end: whose, and one more (0: none). */
    const early = new Int32Array(list.length);
    const path = new Int32Array(512);
    const tall = new Float32Array(512);
    /** Whether a river ends there: in the sea, or under ice. */
    const ends = (c) => fixed[c] === exports.GROUND.SEA || fixed[c] === exports.GROUND.ICE;
    const lay = (n) => {
        const r = list[n];
        laid[n] = 1;
        const { line } = r;
        let steps = 0;
        let was = -2;
        for (let m = 0; m + 3 < line.length; m += 3) {
            const ax = Math.round(line[m]);
            const ay = Math.round(line[m + 1]);
            const bx = Math.round(line[m + 3]);
            const by = Math.round(line[m + 4]);
            const many = Math.max(Math.abs(bx - ax), Math.abs(by - ay));
            for (let q = 0; q <= many; q += 1) {
                const t = many === 0 ? 0 : q / many;
                const x = Math.round(ax + (bx - ax) * t);
                const y = Math.round(ay + (by - ay) * t);
                const c = x < 0 || y < 0 || x >= ball_1.GROWS || y >= ball_1.GROWS ? -1 : y * ball_1.GROWS + x;
                if ((c === was && c >= 0) || steps >= path.length)
                    continue;
                was = c;
                path[steps] = c;
                tall[steps] = line[m + 2] + (line[m + 5] - line[m + 2]) * t;
                steps += 1;
            }
        }
        // (A line that comes back on its own track is cut short there.)
        steps -= 1;
        for (let q = 0; q < steps; q += 1) {
            if (path[q] < 0)
                continue;
            let again = -1;
            for (let m = steps; m > q; m -= 1)
                if (path[m] === path[q]) {
                    again = m;
                    break;
                }
            if (again < 0)
                continue;
            path.copyWithin(q, again, steps + 1);
            tall.copyWithin(q, again, steps + 1);
            steps -= again - q;
        }
        let end = steps;
        // (An arm leaves its river and comes back to it: it has whatever of its way is still free.)
        const arm = r.id < 0;
        for (let q = 0; q <= steps && !arm; q += 1) {
            const c = path[q];
            if (c < 0 || (own[c] < 0 && !ends(c)))
                continue;
            end = q;
            if (own[c] >= 0 && own[c] !== n) {
                let mine = false;
                for (let m = nextOf(n), k = 0; m >= 0 && k < 2 * SOON && !mine; m = nextOf(m), k += 1)
                    mine = m === own[c];
                if (!mine)
                    early[n] = own[c] + 1;
                if (!joins(n, own[c])) {
                    exports.TOLD.strays += 1;
                    exports.TOLD.strayWater = Math.max(exports.TOLD.strayWater, r.water);
                }
            }
            break;
        }
        // (From its lower end up, so that each sample's next is there, and none lies lower than that.)
        const met = path[end] >= 0 && (own[path[end]] >= 0 || ends(path[end]));
        for (let q = met ? end - 1 : steps; q >= 0; q -= 1) {
            const c = path[q];
            if (c < 0 || own[c] >= 0 || ends(c))
                continue;
            const next = q < steps ? path[q + 1] : -1;
            const z = tall[q];
            own[c] = n;
            to[c] = next;
            const lake = fixed[c] === exports.GROUND.LAKE;
            bed[c] = lake ? h[c] : z < from[c] ? z : from[c];
            if (!lake)
                fixed[c] = exports.GROUND.BED;
            area[c] = r.water;
        }
    };
    // (The greatest first, and of one river its lower end first: a lesser one ends at a greater, never the other way.)
    const sorted = list.map((_, n) => n).sort((a, b) => list[b].water - list[a].water || list[a].id - list[b].id);
    const chain = [];
    for (const n of sorted) {
        chain.length = 0;
        for (let m = n; m >= 0 && laid[m] === 0; m = nextOf(m)) {
            laid[m] = 2;
            chain.push(m);
        }
        for (let k = chain.length - 1; k >= 0; k -= 1)
            lay(chain[k]);
    }
    // (A river that came upon a greater one sooner than the land above had it, for that one swings, is taken up there: what was its bed from there to where they met before is no river any more.)
    const gone = new Uint8Array(list.length);
    let some = false;
    for (let n = 0; n < list.length; n += 1) {
        if (early[n] === 0)
            continue;
        // (Only where they meet soon after. One that has far to go beside it, or elsewhere, keeps the rest of its bed.)
        const theirs = new Set();
        for (let m = early[n] - 1, k = 0; m >= 0 && k < 2 * SOON; m = nextOf(m), k += 1)
            theirs.add(m);
        const between = [];
        let m = nextOf(n);
        // (Where it came upon the greater one below the place they had met, its own way ends at that place: what follows is the greater one's.)
        let met = false;
        while (m >= 0 && !met && between.length <= SOON) {
            met = theirs.has(m) || list[m].water >= 1.5 * list[n].water;
            if (met)
                break;
            between.push(m);
            m = nextOf(m);
        }
        if (!met)
            continue;
        for (const b of between) {
            gone[b] = 1;
            some = true;
            const arm = byId.get(-1 - list[b].id);
            if (arm !== undefined)
                gone[arm] = 1;
        }
    }
    if (some) {
        for (let c = 0; c < ball_1.GROWS * ball_1.GROWS; c += 1)
            if (own[c] >= 0 && gone[own[c]] === 1) {
                own[c] = to[c] = -1;
                bed[c] = 1e9;
                area[c] = 0;
                if (fixed[c] === exports.GROUND.BED)
                    fixed[c] = 0;
            }
        for (let c = 0; c < ball_1.GROWS * ball_1.GROWS; c += 1)
            if (own[c] >= 0 && to[c] >= 0 && own[to[c]] < 0 && !ends(to[c]))
                to[c] = -1;
    }
    // (Where two COUNTRY pieces each tell of a river in their own way it may break off at their joint, and a little before a coast that lies otherwise in the finer land: it goes on to the nearest water that isn't its own.)
    exports.TOLD.ends = 0;
    const broken = [];
    for (let y = 1; y < ball_1.GROWS - 1; y += 1)
        for (let x = 1; x < ball_1.GROWS - 1; x += 1)
            if (own[y * ball_1.GROWS + x] >= 0 && to[y * ball_1.GROWS + x] < 0)
                broken.push(y * ball_1.GROWS + x);
    broken.sort((a, b) => area[b] - area[a] || a - b);
    for (const c of broken) {
        const x = c % ball_1.GROWS;
        const y = (c - x) / ball_1.GROWS;
        // (All that runs into it: no water for it to go to, nor to go across, or it went round and round.)
        const mine = W.seen.fill(0);
        chain.length = 0;
        chain.push(c);
        mine[c] = 1;
        while (chain.length > 0) {
            const q = chain.pop();
            const u = q % ball_1.GROWS;
            const v = (q - u) / ball_1.GROWS;
            for (let d = 0; d < 8; d += 1) {
                const a = u + grid_1.DX[d];
                const b = v + grid_1.DY[d];
                if (a < 0 || b < 0 || a >= ball_1.GROWS || b >= ball_1.GROWS)
                    continue;
                const n = q + STEP[d];
                if (own[n] < 0 || to[n] !== q || mine[n] === 1)
                    continue;
                mine[n] = 1;
                chain.push(n);
            }
        }
        /** The way to a place: the first water on it, or -1 where its own lies between. */
        const meets = (gx, gy) => {
            const steps = Math.max(Math.abs(gx - x), Math.abs(gy - y));
            for (let q = 1; q <= steps; q += 1) {
                const n = Math.round(y + ((gy - y) * q) / steps) * ball_1.GROWS + Math.round(x + ((gx - x) * q) / steps);
                if (own[n] >= 0)
                    return mine[n] === 1 ? -1 : n;
                if (ends(n))
                    return n;
            }
            return -1;
        };
        let goal = -1;
        let least = BRIDGES + 0.5;
        for (let b = Math.max(1, y - BRIDGES); b <= Math.min(ball_1.GROWS - 2, y + BRIDGES); b += 1)
            for (let a = Math.max(1, x - BRIDGES); a <= Math.min(ball_1.GROWS - 2, x + BRIDGES); a += 1) {
                const q = b * ball_1.GROWS + a;
                const d = Math.sqrt((a - x) * (a - x) + (b - y) * (b - y));
                if (d >= least || mine[q] === 1 || (own[q] < 0 && !ends(q)))
                    continue;
                const n = meets(a, b);
                if (n < 0)
                    continue;
                // (Water that stands higher counts as farther off: it would be dammed up to there.)
                const cost = d + (own[n] < 0 || bed[n] <= bed[c] ? 0 : (bed[n] - bed[c]) / (DAMS * cell));
                if (cost >= least)
                    continue;
                least = cost;
                goal = q;
            }
        if (goal < 0) {
            // (None: it ends in a pool of its own, the sea's where the land above has a sea too small for ours to show.)
            exports.TOLD.ends += 1;
            const sea = bed[c] <= LEAST * 2;
            for (let b = Math.max(0, y - POOL); b <= Math.min(ball_1.GROWS - 1, y + POOL); b += 1)
                for (let a = Math.max(0, x - POOL); a <= Math.min(ball_1.GROWS - 1, x + POOL); a += 1) {
                    const q = b * ball_1.GROWS + a;
                    if (q !== c && (fixed[q] !== 0 || (a - x) * (a - x) + (b - y) * (b - y) > POOL * POOL))
                        continue;
                    fixed[q] = sea ? exports.GROUND.SEA : exports.GROUND.LAKE;
                    h[q] = sea ? 0 : bed[c];
                    if (sea)
                        own[q] = to[q] = -1;
                }
            continue;
        }
        const gx = goal % ball_1.GROWS;
        const gy = (goal - gx) / ball_1.GROWS;
        const steps = Math.max(Math.abs(gx - x), Math.abs(gy - y));
        let last = c;
        for (let q = 1; q <= steps; q += 1) {
            const n = Math.round(y + ((gy - y) * q) / steps) * ball_1.GROWS + Math.round(x + ((gx - x) * q) / steps);
            to[last] = n;
            if (own[n] >= 0 || ends(n))
                break;
            own[n] = own[c];
            area[n] = area[c];
            bed[n] = fixed[n] === exports.GROUND.LAKE ? h[n] : bed[c];
            if (fixed[n] !== exports.GROUND.LAKE)
                fixed[n] = exports.GROUND.BED;
            last = n;
            to[n] = -1;
        }
    }
    // HOW HIGH IT RUNS. No river climbs: down its own way it cuts through whatever stands higher (from each spring on, a sample once all that comes to it is done), but not into a lake; and lesser water that comes to a greater
    // river lying higher stands as high as that, back up its way.
    const comes = W.whose.fill(0);
    for (let c = 0; c < ball_1.GROWS * ball_1.GROWS; c += 1)
        if (own[c] >= 0 && to[c] >= 0 && own[to[c]] >= 0)
            comes[to[c]] += 1;
    let many = 0;
    for (let c = 0; c < ball_1.GROWS * ball_1.GROWS; c += 1)
        if (own[c] >= 0 && comes[c] === 0)
            order[many++] = c;
    for (let k = 0; k < many; k += 1) {
        const c = order[k];
        const next = to[c];
        if (next < 0 || own[next] < 0)
            continue;
        if (bed[next] > bed[c] && fixed[next] !== exports.GROUND.LAKE && area[c] * 2 > area[next])
            bed[next] = bed[c];
        comes[next] -= 1;
        if (comes[next] === 0)
            order[many++] = next;
    }
    for (let k = many - 1; k >= 0; k -= 1) {
        const c = order[k];
        const next = to[c];
        if (next >= 0 && own[next] >= 0 && bed[next] > bed[c])
            bed[c] = bed[next];
    }
    yield;
    /* 4. floors: laid by the one level where they are a sample wide. A place is the floor of the river it is nearest to, for that one's size; where two meet that don't join, a sill of the old ground is left between them. */
    const whose = W.whose.fill(-1);
    const near2 = old.fill(1e9);
    const widest = l === ball_1.FINEST + 1 ? 1.5 * wide : wide;
    for (let n = 0; n < list.length; n += 1) {
        const r = list[n];
        const half = l === ball_1.FINEST + 1 ? Math.min(r.floor, widest) : r.floor;
        if (half < cell || half >= wide * (l === ball_1.FINEST + 1 ? 2 : 1))
            continue;
        const reachM = half * 1.25 + 2 * cell;
        const R = Math.ceil((reachM / unit) * mm);
        const steps = Math.max(1, Math.ceil(Math.max(Math.abs(r.x1 - r.x0), Math.abs(r.y1 - r.y0)) / 2));
        for (let q = 0; q < steps; q += 1) {
            const t = q / steps;
            const px = r.x0 + (r.x1 - r.x0) * t;
            const py = r.y0 + (r.y1 - r.y0) * t;
            const pz = r.z0 + (r.z1 - r.z0) * t;
            for (let y = Math.max(0, Math.ceil(py - R)); y <= Math.min(ball_1.GROWS - 1, py + R); y += 1)
                for (let x = Math.max(0, Math.ceil(px - R)); x <= Math.min(ball_1.GROWS - 1, px + R); x += 1) {
                    const c = y * ball_1.GROWS + x;
                    if (fixed[c] !== 0)
                        continue;
                    const d = apart(x - px, y - py);
                    if (d > reachM)
                        continue;
                    if (d / half >= near2[c])
                        continue;
                    near2[c] = d / half;
                    whose[c] = n;
                    floor[c] = pz + d * FLOOR_RISE + (d > half ? (d - half) * SIDES : 0);
                }
        }
    }
    const pairs = new Map();
    for (let y = 1; y < ball_1.GROWS - 1; y += 1)
        for (let x = 1; x < ball_1.GROWS - 1; x += 1) {
            const c = y * ball_1.GROWS + x;
            const a = whose[c];
            if (a < 0)
                continue;
            let sill = false;
            for (let d = 0; d < 8 && !sill; d += 1) {
                const b = whose[c + STEP[d]];
                if (b < 0 || b === a)
                    continue;
                const pair = a < b ? a * 65536 + b : b * 65536 + a;
                let one = pairs.get(pair);
                if (one === undefined)
                    pairs.set(pair, (one = joins(a, b)));
                sill = !one;
            }
            if (sill)
                near2[c] = 9;
        }
    for (let c = 0; c < ball_1.GROWS * ball_1.GROWS; c += 1) {
        if (whose[c] < 0)
            continue;
        if (near2[c] === 9)
            floor[c] = 1e9;
        else if (near2[c] < 1)
            flat[c] = 1;
    }
    const settle = () => {
        for (let c = 0; c < ball_1.GROWS * ball_1.GROWS; c += 1) {
            if (fixed[c] === 0) {
                if (h[c] > floor[c])
                    h[c] = floor[c];
            }
            else if (own[c] >= 0)
                h[c] = bed[c];
        }
        for (let y = 1; y < ball_1.GROWS - 1; y += 1)
            for (let x = 1; x < ball_1.GROWS - 1; x += 1) {
                const c = y * ball_1.GROWS + x;
                if (own[c] < 0)
                    continue;
                const bank = h[c] + BANK * cell;
                for (let d = 0; d < 8; d += 1) {
                    const q = c + STEP[d];
                    if (fixed[q] === 0 && h[q] < bank)
                        h[q] = bank;
                }
            }
    };
    settle();
    yield;
    /* 5. rain on what is free, held all the while to what the land above says */
    /** How many samples of each block may move (0: a shore's, whose heights are given; and one where this level lays a floor: that is what it adds, and nothing beside it is heaped up for it). */
    const loose = new Uint8Array(BLOCKS * BLOCKS);
    for (let y = 0; y < ball_1.GROWS; y += 1)
        for (let x = 0; x < ball_1.GROWS; x += 1)
            if (fixed[y * ball_1.GROWS + x] === 0)
                loose[(y >> 2) * BLOCKS + (x >> 2)] += 1;
    for (let y = 0; y < ball_1.GROWS; y += 1)
        for (let x = 0; x < ball_1.GROWS; x += 1)
            if (fixed[y * ball_1.GROWS + x] === exports.GROUND.SEA || fixed[y * ball_1.GROWS + x] === exports.GROUND.LAKE || fixed[y * ball_1.GROWS + x] === exports.GROUND.ICE || flat[y * ball_1.GROWS + x] === 1 || floor[y * ball_1.GROWS + x] < from[y * ball_1.GROWS + x])
                loose[(y >> 2) * BLOCKS + (x >> 2)] = 0;
    const hold = (much) => {
        means(h, gave);
        for (let k = 0; k < gave.length; k += 1)
            gave[k] = loose[k] === 0 ? 0 : (((says[k] - gave[k]) * STEPS * STEPS) / Math.max(5, loose[k])) * much;
        for (let y = 0; y < ball_1.GROWS; y += 1)
            for (let x = 0; x < ball_1.GROWS; x += 1) {
                const c = y * ball_1.GROWS + x;
                if (fixed[c] !== 0 || flat[c] === 1)
                    continue;
                h[c] = Math.max(LEAST, h[c] + (0, grid_1.read)(gave, BLOCKS, (x - 1.5) / STEPS, (y - 1.5) / STEPS));
            }
    };
    const gather = (got) => {
        for (let k = 0; k < got; k += 1)
            area[order[k]] = ground * rainAt(order[k]);
        for (let k = got - 1; k >= 0; k -= 1) {
            const c = order[k];
            const n = to[c];
            if (n >= 0 && fixed[n] === 0)
                area[n] += area[c];
        }
    };
    for (let round = 0; round < ROUNDS; round += 1) {
        const got = flow(W, far);
        gather(got);
        yield;
        for (let k = 0; k < got; k += 1) {
            const c = order[k];
            const n = to[c];
            if (n < 0)
                continue;
            let d = 0;
            while (STEP[d] !== n - c)
                d += 1;
            const cut = (CUTS * Math.sqrt(area[c]) * (0, grid_1.smooth)(CUTS_FROM * ground, CUTS_FULL * ground, area[c])) / far[d];
            const base = Math.max(0, h[n]);
            const v = (Math.max(h[c], full[c]) + cut * base) / (1 + cut);
            const most = base + STEEP[l] * far[d];
            h[c] = Math.max(LEAST, v > most ? most : v);
        }
        old.set(h);
        for (let y = 1; y < ball_1.GROWS - 1; y += 1)
            for (let x = 1; x < ball_1.GROWS - 1; x += 1) {
                const c = y * ball_1.GROWS + x;
                if (fixed[c] !== 0)
                    continue;
                h[c] += CREEP * (Math.max(0, old[c - 1]) + Math.max(0, old[c + 1]) + Math.max(0, old[c - ball_1.GROWS]) + Math.max(0, old[c + ball_1.GROWS]) - 4 * old[c]);
            }
        hold(0.9);
        settle();
        yield;
    }
    for (let k = 0; k < 8; k += 1) {
        hold(1);
        settle();
    }
    yield;
    /* 6. its water, and nothing climbs */
    const got = flow(W, far);
    for (let k = 0; k < got; k += 1)
        if (full[order[k]] > h[order[k]])
            h[order[k]] = full[order[k]];
    gather(got);
    yield;
    /* 7. kept */
    const p = { name, h: new Float32Array(K2), water: new Float32Array(K2), rec: new Uint8Array(K2), ground: new Uint8Array(K2), up: new Uint16Array(K2), heat, wet };
    // (How high a place stands over its water: a river, a brook, a lake or the sea; where its way leaves the piece first, as the land above has it.)
    const base = old;
    const brook = exports.BROOK_FROM * ground;
    for (let c = 0; c < ball_1.GROWS * ball_1.GROWS; c += 1)
        if (fixed[c] !== 0)
            base[c] = Math.max(0, h[c]);
    for (let k = 0; k < got; k += 1) {
        const c = order[k];
        if (area[c] >= brook * rainAt(c))
            base[c] = h[c];
        else if (to[c] >= 0)
            base[c] = base[to[c]];
        else {
            (0, ball_1.whoAt)(l - 1, at[c * 3], at[c * 3 + 1], at[c * 3 + 2]);
            const o = above.get(ball_1.WHO.name[0]);
            base[c] = h[c] - (0, grid_1.read)(o.up, ball_1.KEEPS, ball_1.WHO.x[0], ball_1.WHO.y[0]) * o.upTo;
        }
    }
    const cut = ball_1.PAD - ball_1.EDGE;
    for (let y = 0; y < ball_1.KEEPS; y += 1)
        for (let x = 0; x < ball_1.KEEPS; x += 1) {
            const c = (y + cut) * ball_1.GROWS + x + cut;
            const k = y * ball_1.KEEPS + x;
            p.h[k] = h[c];
            p.water[k] = area[c];
            const n = to[c];
            let d = 8;
            if (!ends(c) && (fixed[c] !== exports.GROUND.LAKE || own[c] >= 0) && n >= 0) {
                d = 0;
                while (d < 8 && STEP[d] !== n - c)
                    d += 1;
                const [a, b] = [x + (grid_1.DX[d] ?? 0), y + (grid_1.DY[d] ?? 0)];
                // (What runs in under ice that stands higher ends before it.)
                if (a < 0 || b < 0 || a >= ball_1.KEEPS || b >= ball_1.KEEPS || h[n] > h[c])
                    d = 8;
            }
            p.rec[k] = d;
            p.ground[k] = fixed[c] !== 0 ? fixed[c] : flat[c] !== 0 ? exports.GROUND.FLOOR : area[c] >= brook * rainAt(c) ? exports.GROUND.BROOK : exports.GROUND.SLOPE;
            p.up[k] = (0, grid_1.clamp)(Math.floor((h[c] - base[c]) * 10 + 0.5), 0, 65535);
        }
    spare.push(W);
    store.set(name, p);
    return p;
}
/** The steepest that ground stands at each level (metres a metre): the finer the steeper. */
const STEEP = ball_1.ACROSS.map((_, l) => (0, grid_1.clamp)(0.4 + 0.06 * (l - ball_1.FINEST), 0.4, 0.7));
function shapeOf(name) {
    const { l, a0, b0, side } = (0, ball_1.whereIs)(name);
    const a = a0 + side / 2;
    const b = b0 + side / 2;
    const m = 1 + a * a + b * b;
    const unit = ball_1.SIZE[l] * exports.RADIUS;
    const [xx, yy, xy] = [(unit * unit * (1 + b * b)) / (m * m), (unit * unit * (1 + a * a)) / (m * m), (-unit * unit * a * b) / (m * m)];
    return { far: Float64Array.from(grid_1.DX, (x, d) => Math.sqrt(xx * x * x + 2 * xy * x * grid_1.DY[d] + yy * grid_1.DY[d] * grid_1.DY[d])), area: (unit * unit) / (m * Math.sqrt(m)), xx, xy, yy };
}
/** A piece's own land as it is read, its neighbours' say already in it: so it never changes again. */
exports.OWN = ball_1.CORE + 1;
/** Every piece that must be there first for `landOver`: itself and all that have a say on its own ground. */
function neededFor(name) {
    const { l, f, a0, b0, side } = (0, ball_1.whereIs)(name);
    const found = new Set([name]);
    for (let y = 0; y <= ball_1.CORE; y += 4)
        for (let x = 0; x <= ball_1.CORE; x += 4) {
            if (x > ball_1.BAND && y > ball_1.BAND && x < ball_1.CORE - ball_1.BAND && y < ball_1.CORE - ball_1.BAND)
                continue;
            (0, tiles_1.facePoint)(f, a0 + (x / ball_1.CORE) * side, b0 + (y / ball_1.CORE) * side, P);
            const n = (0, ball_1.whoAt)(l, P[0], P[1], P[2]);
            for (let k = 0; k < n; k += 1)
                found.add(ball_1.WHO.name[k]);
        }
    return [...found];
}
/** Its 129 by 129 heights (metres; sample 0 is its first own one, 128 its neighbour's first), or null while one of `neededFor` isn't in. */
function landOver(land, name) {
    const all = new Map();
    for (const n of neededFor(name)) {
        const p = aboveOf(land, n);
        if (p === undefined)
            return null;
        all.set(n, p);
    }
    const { l, f, a0, b0, side } = (0, ball_1.whereIs)(name);
    const own = all.get(name);
    const out = new Float32Array(exports.OWN * exports.OWN);
    for (let y = 0; y < exports.OWN; y += 1)
        for (let x = 0; x < exports.OWN; x += 1) {
            if (x > ball_1.BAND && y > ball_1.BAND && x < ball_1.CORE - ball_1.BAND && y < ball_1.CORE - ball_1.BAND) {
                out[y * exports.OWN + x] = own.h[(y + ball_1.EDGE) * ball_1.KEEPS + x + ball_1.EDGE];
                continue;
            }
            (0, tiles_1.facePoint)(f, a0 + (x / ball_1.CORE) * side, b0 + (y / ball_1.CORE) * side, P);
            const n = (0, ball_1.whoAt)(l, P[0], P[1], P[2]);
            let sum = 0;
            for (let k = 0; k < n; k += 1)
                sum += ball_1.WHO.k[k] * (0, grid_1.read)(all.get(ball_1.WHO.name[k]).h, ball_1.KEEPS, ball_1.WHO.x[k], ball_1.WHO.y[k]);
            out[y * exports.OWN + x] = sum;
        }
    return out;
}
/** How wet the ground is, 0 to 1: by its height over its water (metres), the rain (0 to 1) and how steep it is (metres a metre). A bank is wet in a desert too, a flat holds what falls on it, a slope sheds it. */
function wetness(up, rain, steep) {
    const u = up > 0 ? up / 3 : 0;
    const bank = 1 / (1 + u * u);
    const falls = (0, grid_1.smooth)(0.05, 0.85, rain);
    const has = 0.75 * falls + bank * (0.6 + 0.4 * falls) * (1 - 0.75 * falls);
    return (0, grid_1.clamp)(has * (1 - 0.6 * (0, grid_1.smooth)(0.08, 0.6, steep)), 0, 1);
}
