"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.IN = exports.ARM = exports.F = exports.ARMS_FROM = exports.BEFORE = exports.NOWHERE = exports.FAN = exports.KNOWN_FAR = exports.KNOWN = exports.SQUARES = exports.SQUARE = exports.LINE = exports.INSIDE = exports.OUTSIDE = exports.STEPS = exports.PER_RADIAN = exports.HALF = exports.ACROSS = exports.canBuild = exports.GROWN = void 0;
exports.fields = fields;
exports.armAt = armAt;
exports.inSquare = inSquare;
exports.muddy = muddy;
exports.fanAt = fanAt;
exports.readFan = readFan;
exports.liesOn = liesOn;
exports.landed = landed;
/**
 * DELTAS (Luke, 2026-12-23, of the sheet that shows one: "i like all"; docs/lanes/deltas/): where a great river ends it builds its own land. Here: the one switch, a delta as it is kept
 * (on the world itself, `World.deltas`, so a helper's copy has those that are made), and the one way to read it: `fanAt`. Whoever asks a height has it from there, by `sample` (planet.ts)
 * or by the grown land (`ground.ts`). How one is made: `deltas-make.ts`.
 *
 * Imports nothing of the terrain that runs, as `seas.ts` does not and for the same reason: `planet.ts` reads this file for every height.
 */
const noise_1 = require("../noise");
/** The one switch. A world keeps what it was made with (`World.deltas`). It needs land grown by rain (`GROWN.rain`): there are no great rivers without. OFF: Luke sees a film first. */
exports.GROWN = { deltas: false };
const KINDS = new Set(['temperate', 'ocean', 'desert']);
const canBuild = (w) => w.hasSea && KINDS.has(w.kind);
exports.canBuild = canBuild;
/** A mouth is worked out on a square of so many samples a side, half of it so wide (radians); so many samples are a radian. */
exports.ACROSS = 176;
exports.HALF = 0.066;
exports.PER_RADIAN = exports.ACROSS / (2 * exports.HALF);
/** Its fields are kept in so many steps to a sample; how far outside and inside they know. */
exports.STEPS = 256;
exports.OUTSIDE = 12;
exports.INSIDE = 14;
/** Its arms are lines of so many numbers a piece (x, y, half its width at one end, then at the other: samples; from samples how wide apart it is drawn: radians), found by squares of so many samples. */
exports.LINE = 7;
exports.SQUARE = 8;
exports.SQUARES = exports.ACROSS / exports.SQUARE;
/** How far from an arm's middle one still knows of it (samples). */
exports.KNOWN = 6;
/** ...and of one that is drawn from as far off as its river is: there a line is a sample wide, and a sample is broad. */
exports.KNOWN_FAR = 16;
/** What the last `fanAt` found: how far inside the new land (0, samples; under 0 outside), its height there (1) and slope (2 to 4: x, y, z, heights a radian); how far off the middle of the nearest arm is and half its width (5, 6: radians); how far the sea before it is (7, samples). */
exports.FAN = new Float64Array(8);
/** `FAN` 0 where there is no delta. */
exports.NOWHERE = -99;
/** The grown land as it was before its delta (height and slope): its fine noise goes on that (tiles.ts). */
exports.BEFORE = new Float64Array(4);
/** The land by the mouth stands so high, and at its outer edge so high; so many samples from the one to the other; its shore rises over so many. */
const BY_MOUTH = 0.0075;
const OUT_THERE = 0.0042;
const FALLS_OVER = 60;
const SHORE = 3;
/** Before it the sea is shallow: its floor falls so, the first sample and more with each. */
const FLOOR = 0.005;
const FLOOR_MORE = 0.0006;
/** An arm's banks (samples), and the height over which the river still runs in its own bed and digs none here. */
const BANK = 1.3;
const OWN_BED = [0.008, 0.02];
/** The edge and the arms are bent aside together, by the world's own noise, longest wave first (samples), so much of a wave: too little to fold, so nothing is torn off and no arm is cut. */
const WAVE = 7;
const BENT = 0.075;
/**
 * ONE RIVER AT EVERY HEIGHT (LANDS TOGETHER 2). The river's main way over its delta is drawn from as far off as the river itself; all other arms come in together, as thin lines (no thinner than any river, tiles.ts RIVER_LEAST), from samples
 * so wide apart (radians: their ends lie some three such asunder). Each by its own width, as it was, a delta seen from between was a river that forked and ended in the land.
 */
exports.ARMS_FROM = 0.0032;
/** The two fields at (x, y) by a smooth curve through nine samples: 0 the land, 1 and 2 how it changes, 3 the rim. */
exports.F = new Float64Array(4);
function fields(fan, x, y) {
    const i = Math.floor(x + 0.5);
    const j = Math.floor(y + 0.5);
    const s = x - i;
    const t = y - j;
    const a0 = 0.5 * (0.5 - s) * (0.5 - s);
    const a1 = 0.75 - s * s;
    const a2 = 0.5 * (0.5 + s) * (0.5 + s);
    const { land: g, rim } = fan;
    exports.F.fill(0);
    for (let r = 0; r < 3; r += 1) {
        const k = (j + r - 1) * exports.ACROSS + i;
        const b = r === 0 ? 0.5 * (0.5 - t) * (0.5 - t) : r === 1 ? 0.75 - t * t : 0.5 * (0.5 + t) * (0.5 + t);
        const c = r === 0 ? t - 0.5 : r === 1 ? -2 * t : t + 0.5;
        const row = g[k - 1] * a0 + g[k] * a1 + g[k + 1] * a2;
        exports.F[0] += row * b;
        exports.F[1] += (g[k - 1] * (s - 0.5) - g[k] * 2 * s + g[k + 1] * (s + 0.5)) * b;
        exports.F[2] += row * c;
        exports.F[3] += (rim[k - 1] * a0 + rim[k] * a1 + rim[k + 1] * a2) * b;
    }
    for (let n = 0; n < 4; n += 1)
        exports.F[n] /= exports.STEPS;
}
/** The nearest arm to (x, y), of those drawn with samples `fine` radians apart: how far inside it (samples; under 0 outside) into `ARM` 0, how far off its middle 1, half its width 2. */
const ARM = new Float64Array(3);
exports.ARM = ARM;
function armAt(fan, x, y, fine) {
    ARM[0] = -exports.KNOWN_FAR;
    ARM[1] = exports.KNOWN_FAR;
    ARM[2] = 0;
    const c = Math.floor(y / exports.SQUARE) * exports.SQUARES + Math.floor(x / exports.SQUARE);
    const { arms, list } = fan;
    for (let n = fan.from[c]; n < fan.from[c + 1]; n += 1) {
        const o = list[n] * exports.LINE;
        if (fine > arms[o + 6])
            continue;
        const lx = arms[o + 3] - arms[o];
        const ly = arms[o + 4] - arms[o + 1];
        const px = x - arms[o];
        const py = y - arms[o + 1];
        let t = (px * lx + py * ly) / (lx * lx + ly * ly || 1e-9);
        t = t < 0 ? 0 : t > 1 ? 1 : t;
        const ex = px - lx * t;
        const ey = py - ly * t;
        const off = Math.sqrt(ex * ex + ey * ey);
        const half = arms[o + 2] + (arms[o + 5] - arms[o + 2]) * t;
        if (half - off <= ARM[0])
            continue;
        ARM[0] = half - off;
        ARM[1] = off;
        ARM[2] = half;
    }
}
/** Where a place lies in a delta's square (samples), into `IN`; false: not in it. */
exports.IN = new Float64Array(2);
function inSquare(fan, x, y, z) {
    const { at } = fan;
    const out = x * at[0] + y * at[1] + z * at[2];
    if (out < 0.99)
        return false;
    exports.IN[0] = ((x * at[3] + y * at[4] + z * at[5]) / out + exports.HALF) * exports.PER_RADIAN - 0.5;
    exports.IN[1] = ((x * at[6] + y * at[7] + z * at[8]) / out + exports.HALF) * exports.PER_RADIAN - 0.5;
    return exports.IN[0] > 2 && exports.IN[1] > 2 && exports.IN[0] < exports.ACROSS - 3 && exports.IN[1] < exports.ACROSS - 3;
}
/** How far a great river's mud clouds the sea (radians from its mouth's middle): no coral grows there. (Within the square a delta is worked out on, whose tiles are baked anew when it comes in.) */
const MUD = 0.055;
function muddy(d, x, y, z) {
    for (const { at } of d.fans) {
        const [a, b, c] = [x - at[0], y - at[1], z - at[2]];
        if (a * a + b * b + c * c < MUD * MUD)
            return true;
    }
    return false;
}
/** A world's delta at a unit point, looked at with samples `fine` radians apart, into `FAN`; false where there is none. */
function fanAt(w, x, y, z, fine) {
    const { deltas } = w;
    exports.FAN[0] = exports.NOWHERE;
    if (deltas === undefined)
        return false;
    for (const fan of deltas.fans)
        if (inSquare(fan, x, y, z) && readFan(w, fan, x, y, z, fine))
            return true;
    return false;
}
/** One delta at a place in its square (`IN`), into `FAN`; false where it has nothing to say. */
function readFan(w, fan, x, y, z, fine) {
    let [u, v] = exports.IN;
    // (Nothing near: most of the square is open sea and old land.)
    const square = Math.floor(v / exports.SQUARE) * exports.SQUARES + Math.floor(u / exports.SQUARE);
    if (fan.from[square] === fan.from[square + 1] && fan.land[Math.floor(v + 0.5) * exports.ACROSS + Math.floor(u + 0.5)] <= -exports.OUTSIDE * exports.STEPS)
        return false;
    let wave = WAVE;
    for (let n = 0; n < 5 && wave > 3 * fine * exports.PER_RADIAN; n += 1) {
        const f = exports.PER_RADIAN / wave;
        u += BENT * wave * (0, noise_1.snoise)(w.hillNoise, x * f + 4.7 * n, y * f + 1.9, z * f - 6.1);
        v += BENT * wave * (0, noise_1.snoise)(w.ridgeNoise, x * f - 2.3, y * f + 3.7 * n, z * f + 8.9);
        wave /= 2.4;
    }
    fields(fan, u, v);
    armAt(fan, u, v, fine);
    // (Only the river's own bed inland lies so far from the new land.)
    if (exports.F[0] <= -exports.OUTSIDE + 0.01 && ARM[2] <= 0)
        return false;
    exports.FAN[0] = exports.F[0];
    exports.FAN[5] = ARM[1] / exports.PER_RADIAN;
    exports.FAN[6] = ARM[2] / exports.PER_RADIAN;
    exports.FAN[7] = exports.F[3];
    const dx = u - fan.mouth[0];
    const dy = v - fan.mouth[1];
    let far = Math.sqrt(dx * dx + dy * dy) / FALLS_OVER;
    if (far > 1)
        far = 1;
    let h;
    let by;
    if (exports.F[0] > 0) {
        const top = BY_MOUTH + (OUT_THERE - BY_MOUTH) * far;
        const t = exports.F[0] >= SHORE ? 1 : exports.F[0] / SHORE;
        h = top * t * (2 - t);
        by = (top * (2 - 2 * t)) / SHORE;
    }
    else {
        h = exports.F[0] * (FLOOR - FLOOR_MORE * exports.F[0]);
        by = FLOOR - 2 * FLOOR_MORE * exports.F[0];
    }
    exports.FAN[1] = h;
    by *= exports.PER_RADIAN;
    for (let n = 0; n < 3; n += 1)
        exports.FAN[2 + n] = by * (exports.F[1] * fan.at[3 + n] + exports.F[2] * fan.at[6 + n]);
    return true;
}
/** What lies on the new land, where the last `fanAt` was (`h` its height): sand along the sea, reed behind it and in patches, then wet grass, in dry country too: the river waters it. 0 none of ours, 1 sand, 2 reed, 3 grass. */
function liesOn(w, h, x, y, z) {
    if (exports.FAN[0] <= 0 || h > BY_MOUTH * 1.2)
        return 0;
    const n = (0, noise_1.snoise)(w.warpNoise, x * 210 + 2.2, y * 210 - 9.4, z * 210 + 5.1);
    if (exports.FAN[7] < SAND_TO + 0.5 * n)
        return 1;
    return exports.FAN[7] < REED_TO + 6 * n || n > REED_PATCH ? 2 : 3;
}
/** (Samples from the sea.) */
const SAND_TO = 1.9;
const REED_TO = 6;
const REED_PATCH = 0.45;
/** A height `h` at a place where `fanAt` has just found a delta: with the new land on it and its arms in it. Its slope from `o` on in `S` goes with it. */
function landed(h, S, o, slope) {
    let to = h;
    // (Soil only adds: what stands higher already stays as it is, and beyond the new land's edge only a sea's floor rises.)
    if ((exports.FAN[0] > 0 || h <= 0) && exports.FAN[0] > -exports.OUTSIDE + 0.5 && exports.FAN[1] > h) {
        to = exports.FAN[1];
        if (slope)
            for (let n = 0; n < 3; n += 1)
                S[o + n] = exports.FAN[2 + n];
    }
    if (to <= 0)
        return to;
    const past = (exports.FAN[5] - exports.FAN[6]) * exports.PER_RADIAN;
    if (past >= BANK || exports.FAN[6] <= 0)
        return to;
    // (An arm is the sea's own height; its river farther up runs in its own bed.)
    const above = to <= OWN_BED[0] ? 0 : to >= OWN_BED[1] ? 1 : (to - OWN_BED[0]) / (OWN_BED[1] - OWN_BED[0]);
    // (On the delta itself it cuts through whatever stood there.)
    const t = exports.FAN[0] <= 0 ? above : exports.FAN[0] >= 2 ? 0 : above * (1 - exports.FAN[0] / 2);
    const share = past <= 0 ? 0 : past / BANK;
    const left = t + (1 - t) * share;
    if (slope)
        for (let n = 0; n < 3; n += 1)
            S[o + n] *= left;
    return to * left;
}
