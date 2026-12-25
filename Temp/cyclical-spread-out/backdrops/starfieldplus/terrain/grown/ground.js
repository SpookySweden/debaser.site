"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.RUNS = exports.GREAT_FROM = exports.PER = exports.widthOf = exports.GREAT = exports.UNIT = exports.S = void 0;
exports.curve = curve;
exports.sayOf = sayOf;
exports.groundAt = groundAt;
exports.bedOf = bedOf;
exports.bedAt = bedAt;
/**
 * THE GROUND THE TILES READ (`../tiles.ts` `landUnder`): the grown land at a place as a picture of a given fineness needs it, with its slope, and what river runs there.
 *
 * Read by a smooth curve through the samples (a quadratic spline, nine of them), so that a slope never shows the grid it was grown on. A finer land comes in where it is kept; toward a
 * neighbour that is not in yet it goes out again over `FADE` samples, so that no joint between a fine and a coarse piece is a line in the picture. Nothing is grown by asking.
 */
const noise_1 = require("../noise");
const planet_1 = require("../planet");
const tiles_1 = require("../tiles");
const ball_1 = require("./ball");
const ask_1 = require("./ask");
const lakes_1 = require("./lakes");
const deep_switch_1 = require("./deep-switch");
const deltas_1 = require("./deltas");
const seas_1 = require("./seas");
const grid_1 = require("./grid");
const ice_1 = require("./ice");
const strata_1 = require("./strata");
const pieces_1 = require("./pieces");
/** Where a neighbour is missing a piece's say begins so many samples inside its side, and is whole at so many. */
const FADE_FROM = 3;
const FADE = 44;
/** The whole world's net with a rim of its neighbours' cells, face by face: read as a piece is. */
const RIM = 2;
const WIDE = ball_1.NET + 2 * RIM;
/** What is read, summed: height, and its slope over the ball. */
exports.S = new Float64Array(4);
/** ...and how much of its beds the land shows there, and that one's slope (`Piece.shown`). */
const SHOWN = new Float64Array(4);
const P = new Float64Array(3);
/** Each face's outward, right and up. */
const AXES = Array.from({ length: 6 }, (_, f) => {
    const at = (a, b) => {
        (0, tiles_1.facePoint)(f, a, b, P);
        return [...P];
    };
    const out = at(0, 0);
    return [out, at(1, 0).map((v, k) => Math.round(v * Math.SQRT2 - out[k])), at(0, 1).map((v, k) => Math.round(v * Math.SQRT2 - out[k]))].flat();
});
/** A square of samples `g` (`n` a side, from `o` on) read at (u, v) by the spline, `share` of it into `S`; `to` samples to one of the face's plane, on face `f` at the unit point (x, y, z). */
function curve(g, o, n, u, v, to, f, x, y, z, share) {
    const most = n - 2;
    let i = Math.floor(u + 0.5);
    let j = Math.floor(v + 0.5);
    i = i < 1 ? 1 : i > most ? most : i;
    j = j < 1 ? 1 : j > most ? most : j;
    const s = u - i;
    const t = v - j;
    const a0 = 0.5 * (0.5 - s) * (0.5 - s);
    const a1 = 0.75 - s * s;
    const a2 = 0.5 * (0.5 + s) * (0.5 + s);
    const b0 = 0.5 * (0.5 - t) * (0.5 - t);
    const b1 = 0.75 - t * t;
    const b2 = 0.5 * (0.5 + t) * (0.5 + t);
    const k = o + j * n + i;
    const r0 = g[k - n - 1] * a0 + g[k - n] * a1 + g[k - n + 1] * a2;
    const r1 = g[k - 1] * a0 + g[k] * a1 + g[k + 1] * a2;
    const r2 = g[k + n - 1] * a0 + g[k + n] * a1 + g[k + n + 1] * a2;
    const d0 = g[k - n - 1] * (s - 0.5) - g[k - n] * 2 * s + g[k - n + 1] * (s + 0.5);
    const d1 = g[k - 1] * (s - 0.5) - g[k] * 2 * s + g[k + 1] * (s + 0.5);
    const d2 = g[k + n - 1] * (s - 0.5) - g[k + n] * 2 * s + g[k + n + 1] * (s + 0.5);
    const du = (d0 * b0 + d1 * b1 + d2 * b2) * to * share;
    const dv = (r0 * (t - 0.5) - r1 * 2 * t + r2 * (t + 0.5)) * to * share;
    exports.S[0] += (r0 * b0 + r1 * b1 + r2 * b2) * share;
    // (From the face's plane to the ball: a place on it is (right / outward, up / outward).)
    const e = AXES[f];
    const out = x * e[0] + y * e[1] + z * e[2];
    const a = (x * e[3] + y * e[4] + z * e[5]) / out;
    const b = (x * e[6] + y * e[7] + z * e[8]) / out;
    exports.S[1] += (du * (e[3] - a * e[0]) + dv * (e[6] - b * e[0])) / out;
    exports.S[2] += (du * (e[4] - a * e[1]) + dv * (e[7] - b * e[1])) / out;
    exports.S[3] += (du * (e[5] - a * e[2]) + dv * (e[8] - b * e[2])) / out;
}
/** Numbers to a line: from (x, y, z), to (x, y, z), its water, its cell. */
const LINE = 8;
const readied = new WeakMap();
/** Water in radians of ground squared, times rain (`pieces.ts`): what a REGION piece needs to draw a river, and what counts as a great one. */
exports.UNIT = 1300 * 2.35e-4 * 2.35e-4;
exports.GREAT = 40 * exports.UNIT;
/** Half a river's width for its water (radians), true in size at every fineness; `pieces.ts` has lines in samples: what one of them is, at each. */
const THIN = 0.34 * ball_1.SIZE[2];
const widthOf = (water) => {
    const r = Math.sqrt(water / (2.5 * exports.UNIT));
    return THIN * Math.sqrt(r) * Math.sqrt(Math.sqrt(r));
};
exports.widthOf = widthOf;
exports.PER = [0, 1.47 * 0.45 * ball_1.SIZE[2], 0.45 * ball_1.SIZE[2]];
/** Its bends, as `beds.ts` has them, so that a river is where the finer land will have it. */
const ASIDE = 0.55;
const LONG = 5;
function readyOf(land, world) {
    const had = readied.get(world);
    if (had !== undefined)
        return had;
    const h = new Float32Array(6 * WIDE * WIDE);
    const tilt = world.tilt === undefined ? null : new Float32Array(h.length);
    for (let f = 0; f < 6; f += 1) {
        for (let y = 0; y < WIDE; y += 1) {
            for (let x = 0; x < WIDE; x += 1) {
                (0, tiles_1.facePoint)(f, ((x - RIM + 0.5) / ball_1.NET) * 2 - 1, ((y - RIM + 0.5) / ball_1.NET) * 2 - 1, P);
                const c = (0, ball_1.cellAt)(P[0], P[1], P[2]);
                const k = (f * WIDE + y) * WIDE + x;
                h[k] = world.h[c] + (world.ice === undefined ? 0 : world.ice[c]);
                if (tilt !== null)
                    tilt[k] = world.tilt[c];
            }
        }
    }
    const { w } = land;
    const { rec, area, at } = world;
    const s = ball_1.SIZE[0];
    const wave = 1 / (s * LONG);
    const eased = (c) => {
        const own = [at[c * 3], at[c * 3 + 1], at[c * 3 + 2]];
        if (world.h[c] <= 0)
            return own;
        const d = rec[c] < 0 ? c : rec[c];
        const e = rec[d] < 0 ? d : rec[d];
        const q = own.map((v, k) => v * 0.5 + at[d * 3 + k] * 0.35 + at[e * 3 + k] * 0.15);
        const [a, b, g] = q.map((v) => v * wave);
        return [q[0] + ASIDE * s * (0, noise_1.snoise)(w.warpNoise, a, b, g), q[1] + ASIDE * s * (0, noise_1.snoise)(w.contNoise, a, b, g), q[2] + ASIDE * s * (0, noise_1.snoise)(w.ridgeNoise, a, b, g)];
    };
    const list = [];
    const near = new Map();
    for (let c = 0; c < area.length; c += 1) {
        if (area[c] < exports.GREAT || rec[c] < 0 || world.h[c] <= 0)
            continue;
        const from = eased(c);
        const to = eased(rec[c]);
        const n = list.length / LINE;
        list.push(...from, ...to, area[c], c);
        const met = new Set();
        for (let k = 0; k <= 4; k += 1) {
            const m = from.map((v, i) => v + ((to[i] - v) * k) / 4);
            (0, tiles_1.faceOf)(m[0], m[1], m[2]);
            const [f, a, b] = tiles_1.FA;
            for (let y = -1; y <= 1; y += 1) {
                for (let x = -1; x <= 1; x += 1) {
                    (0, tiles_1.facePoint)(f, a + (x * 2) / ball_1.NET, b + (y * 2) / ball_1.NET, P);
                    met.add((0, ball_1.cellAt)(P[0], P[1], P[2]));
                }
            }
        }
        for (const m of met) {
            const l = near.get(m);
            if (l === undefined)
                near.set(m, [n]);
            else
                l.push(n);
        }
    }
    const made = { h, tilt, lines: Float64Array.from(list), near };
    readied.set(world, made);
    return made;
}
/** A great one is drawn from samples so wide apart on (radians), and one with more water from farther off. */
exports.GREAT_FROM = 0.008;
/** The great river nearest a place on the whole world's land: how far off its middle runs and how wide it is, into `UNDER`. */
function greatRiver(r, x, y, z, wide) {
    const { lines } = r;
    const list = r.near.get((0, ball_1.cellAt)(x, y, z));
    if (list === undefined)
        return;
    // (From far out only the greatest: as many as can be told apart.)
    const least = exports.GREAT * Math.max(1, (wide / exports.GREAT_FROM) * (wide / exports.GREAT_FROM));
    for (const n of list) {
        const o = n * LINE;
        if (lines[o + 6] < least)
            continue;
        const [ax, ay, az] = [lines[o], lines[o + 1], lines[o + 2]];
        const [lx, ly, lz] = [lines[o + 3] - ax, lines[o + 4] - ay, lines[o + 5] - az];
        let t = ((x - ax) * lx + (y - ay) * ly + (z - az) * lz) / (lx * lx + ly * ly + lz * lz || 1e-12);
        t = t < 0 ? 0 : t > 1 ? 1 : t;
        const [ex, ey, ez] = [x - ax - lx * t, y - ay - ly * t, z - az - lz * t];
        const off = Math.sqrt(ex * ex + ey * ey + ez * ez);
        if (off < tiles_1.UNDER[4]) {
            tiles_1.UNDER[4] = off;
            tiles_1.UNDER[5] = (0, exports.widthOf)(lines[o + 6]);
            exports.RUNS.l = 0;
            exports.RUNS.at = lines[o + 7];
        }
    }
}
/** The pieces round a piece: left, right, below, above, then the corners. */
const ROUND = new Map();
function roundOf(name) {
    let list = ROUND.get(name);
    if (list !== undefined)
        return list;
    const { l, f, a0, b0, side } = (0, ball_1.whereIs)(name);
    const past = side * 0.02;
    const [a, b] = [[a0 - past, a0 + side / 2, a0 + side + past], [b0 - past, b0 + side / 2, b0 + side + past]];
    list = Float64Array.from([[0, 1], [2, 1], [1, 0], [1, 2], [0, 0], [2, 0], [0, 2], [2, 2]], ([i, j]) => {
        (0, tiles_1.facePoint)(f, a[i], b[j], P);
        return (0, ball_1.pieceAt)(l, P[0], P[1], P[2]);
    });
    if (ROUND.size > 4000)
        ROUND.clear();
    ROUND.set(name, list);
    return list;
}
/** How much say a fineness has at a place in its piece `name`, (u, v) from the corner of its own ground: 1, and toward a side where the neighbour is missing less and less, to none. */
function sayOf(kept, name, u, v) {
    const left = u < FADE;
    const right = u > ball_1.CORE - FADE;
    const low = v < FADE;
    const high = v > ball_1.CORE - FADE;
    if (!left && !right && !low && !high)
        return 1;
    const list = roundOf(name);
    let far = FADE;
    if (left && !kept.has(list[0]))
        far = Math.min(far, u);
    if (right && !kept.has(list[1]))
        far = Math.min(far, ball_1.CORE - u);
    if (low && !kept.has(list[2]))
        far = Math.min(far, v);
    if (high && !kept.has(list[3]))
        far = Math.min(far, ball_1.CORE - v);
    if (left && low && !kept.has(list[4]))
        far = Math.min(far, Math.max(u, v));
    if (right && low && !kept.has(list[5]))
        far = Math.min(far, Math.max(ball_1.CORE - u, v));
    if (left && high && !kept.has(list[6]))
        far = Math.min(far, Math.max(u, ball_1.CORE - v));
    if (right && high && !kept.has(list[7]))
        far = Math.min(far, Math.max(ball_1.CORE - u, ball_1.CORE - v));
    return (0, grid_1.smooth)(FADE_FROM, FADE, far);
}
/** Two pieces' rivers are one where they lie within so many samples. And a line's middle, read between samples, is too low by up to this much: given back, or a thin river has gaps. */
const AGREE = 1.2;
const BLUNT = 0.35;
/** Ice so thick is a body of ice (heights). */
const ICED = 0.012;
/**
 * The river `UNDER` was last told of, for `banks.ts`: the fineness it was read from; the piece and the place in it (samples), and how far inside a great river that is there
 * (samples), or (0, the whole world's land) the net's cell it comes from.
 */
exports.RUNS = { l: 0, at: 0, u: 0, v: 0, great: -1e9, /** WORLD LADDER draws a river as wide as it is: half as wide as COUNTRY has it, for who lives by it (0: as `UNDER` says). */ broad: 0 };
/** A line field read between its samples. */
const lineAt = (g, u, v) => {
    const i = u | 0;
    const j = v | 0;
    const s = u - i;
    const t = v - j;
    const k = j * ball_1.KEEPS + i;
    return (g[k] * (1 - s) + g[k + 1] * s) * (1 - t) + (g[k + ball_1.KEEPS] * (1 - s) + g[k + ball_1.KEEPS + 1] * s) * t;
};
/** Up to this much of the way from the last water to the old shore a floor lies as the world's own does, and from this much on as it was grown. */
const AS_OWN = 0.3;
const AS_GROWN = 0.7;
/** (Water deeper than this is no matter of a shore.) */
const WELL_UNDER = 0.4;
/** THE SEAS THAT SHRINK: a dried floor falls to its last water far more gently than the water's bed goes on under it, and read by a curve through samples that line ran in teeth. So by the water the floor is the world's own, as fine as it is looked at. */
function byLastWater(w, x, y, z, wide) {
    if (w.seas === undefined || !(0, seas_1.fallAt)(w.seas, x, y, z, false) || seas_1.FALLEN[1] < 0.5)
        return;
    const h = (0, planet_1.sampleBare)(w, x, y, z, wide > tiles_1.GROWN_FINE ? wide : tiles_1.GROWN_FINE, true);
    const k = (0, seas_1.floorShare)(w) * (0, grid_1.smooth)(seas_1.LIP * AS_GROWN, seas_1.LIP * AS_OWN, h);
    // (No water where the world's own floor is dry: between two samples the curve dips after a steep bank.)
    if (h > seas_1.DRY && tiles_1.UNDER[0] < seas_1.DRY)
        tiles_1.UNDER[0] = seas_1.DRY;
    if (k <= 0)
        return;
    tiles_1.UNDER[0] += (h - tiles_1.UNDER[0]) * k;
    for (let m = 1; m < 4; m += 1)
        tiles_1.UNDER[m] += (planet_1.OUT[m] - tiles_1.UNDER[m]) * k;
    tiles_1.UNDER[17] += (Math.sqrt(planet_1.OUT[1] * planet_1.OUT[1] + planet_1.OUT[2] * planet_1.OUT[2] + planet_1.OUT[3] * planet_1.OUT[3]) - tiles_1.UNDER[17]) * k;
}
/** DELTAS: what a great river has built at its mouth, laid on the grown land; its arms are rivers as the others are. */
function onDelta(w, x, y, z, wide) {
    if (!(0, deltas_1.fanAt)(w, x, y, z, wide))
        return;
    // (On land that was sea no other river runs: its line went on over the water.)
    if (deltas_1.FAN[0] > 0 && tiles_1.UNDER[0] <= 0)
        tiles_1.UNDER[5] = 0;
    for (let m = 0; m < 4; m += 1)
        deltas_1.BEFORE[m] = tiles_1.UNDER[m];
    tiles_1.UNDER[0] = (0, deltas_1.landed)(tiles_1.UNDER[0], tiles_1.UNDER, 1, true);
    if (deltas_1.FAN[6] > 0 && (tiles_1.UNDER[5] <= 0 || deltas_1.FAN[5] - deltas_1.FAN[6] < tiles_1.UNDER[4] - tiles_1.UNDER[5])) {
        tiles_1.UNDER[4] = deltas_1.FAN[5];
        tiles_1.UNDER[5] = deltas_1.FAN[6];
    }
    // (The beds in the rock have made none of its slope.)
    if (tiles_1.UNDER[0] !== deltas_1.BEFORE[0])
        tiles_1.UNDER[17] = Math.sqrt(tiles_1.UNDER[1] * tiles_1.UNDER[1] + tiles_1.UNDER[2] * tiles_1.UNDER[2] + tiles_1.UNDER[3] * tiles_1.UNDER[3]);
}
/** Whether a fineness has all the say at a place: its own piece is kept, and no neighbour missing near by. */
function hasAll(kept, l, x, y, z) {
    (0, ball_1.whoAt)(l, x, y, z);
    const own = kept.get(ball_1.WHO.name[0]);
    return own !== undefined && sayOf(kept, own.name, ball_1.WHO.x[0] - ball_1.EDGE, ball_1.WHO.y[0] - ball_1.EDGE) >= 1;
}
/** The grown land under a unit point, seen with samples `wide` radians apart, into `UNDER` (tiles.ts); false where this world has none yet. */
function groundAt(land, x, y, z, wide) {
    const { world, kept } = land;
    if (land.w.deltas !== undefined)
        deltas_1.FAN[0] = deltas_1.NOWHERE;
    if (world === null)
        return false;
    const ready = readyOf(land, world);
    const want = (0, ask_1.levelFor)(wide);
    // (Where a finer land has the whole say, what lies under it is not read at all: `from` is the first that has.)
    const from = want >= ball_1.FINEST && wide <= ask_1.RIVERS_FROM[ball_1.FINEST] && hasAll(kept, ball_1.FINEST, x, y, z) ? ball_1.FINEST : want >= 1 && hasAll(kept, 1, x, y, z) ? 1 : 0;
    (0, tiles_1.faceOf)(x, y, z);
    exports.S[0] = exports.S[1] = exports.S[2] = exports.S[3] = 0;
    if (from === 0)
        curve(ready.h, tiles_1.FA[0] * WIDE * WIDE, WIDE, ((tiles_1.FA[1] + 1) / 2) * ball_1.NET - 0.5 + RIM, ((tiles_1.FA[2] + 1) / 2) * ball_1.NET - 0.5 + RIM, ball_1.NET / 2, tiles_1.FA[0], x, y, z, 1);
    tiles_1.UNDER[0] = exports.S[0];
    tiles_1.UNDER[1] = exports.S[1];
    tiles_1.UNDER[2] = exports.S[2];
    tiles_1.UNDER[3] = exports.S[3];
    tiles_1.UNDER[4] = 9;
    tiles_1.UNDER[5] = 0;
    tiles_1.UNDER[6] = from > 1 ? from - 1 : 0;
    SHOWN[0] = SHOWN[1] = SHOWN[2] = SHOWN[3] = 0;
    tiles_1.UNDER[7] = tiles_1.UNDER[8] = tiles_1.UNDER[9] = 0;
    tiles_1.UNDER[11] = 9;
    tiles_1.UNDER[10] = world.sky === undefined ? 0 : 1;
    if (from === 0 && world.ice !== undefined && world.bal !== undefined) {
        (0, ball_1.netAt)(x, y, z);
        tiles_1.UNDER[7] = (0, ball_1.onNet)(world.ice);
        tiles_1.UNDER[8] = (0, ball_1.onNet)(world.bal);
    }
    if (world.flow !== undefined)
        (0, ice_1.tongueUnder)(world, x, y, z, wide);
    let seen = 0;
    for (let l = from > 1 ? from : 1; l <= ball_1.FINEST && want > l - 1; l += 1) {
        const n = (0, ball_1.whoAt)(l, x, y, z);
        const own = kept.get(ball_1.WHO.name[0]);
        if (own === undefined)
            break;
        let t = sayOf(kept, own.name, ball_1.WHO.x[0] - ball_1.EDGE, ball_1.WHO.y[0] - ball_1.EDGE);
        if (want < l)
            t *= want - l + 1;
        if (t <= 0)
            continue;
        exports.S[0] = exports.S[1] = exports.S[2] = exports.S[3] = 0;
        let all = 0;
        for (let k = 0; k < n; k += 1)
            if (kept.has(ball_1.WHO.name[k]))
                all += ball_1.WHO.k[k];
        let river = -1e9;
        let agree = 0;
        let half = 0;
        let ice = 0;
        let bal = 0;
        let lake = 0;
        let its = 0;
        // (COUNTRY has all its rivers from where it draws them at all: with its great ones alone, one that REGION had drawn from afar was gone as one came nearer.)
        const far = l < ball_1.FINEST && wide > ball_1.SIZE[l] * 1.3;
        for (let k = 0; k < n; k += 1) {
            const p = kept.get(ball_1.WHO.name[k]);
            if (p === undefined)
                continue;
            curve(p.top ?? p.h, 0, ball_1.KEEPS, ball_1.WHO.x[k], ball_1.WHO.y[k], (ball_1.CORE * ball_1.ACROSS[l]) / 2, (0, ball_1.faceIn)(p.name), x, y, z, ball_1.WHO.k[k] / all);
            if (p.cut !== undefined)
                curve(p.cut, 0, ball_1.KEEPS, ball_1.WHO.x[k], ball_1.WHO.y[k], (ball_1.CORE * ball_1.ACROSS[l]) / 2, (0, ball_1.faceIn)(p.name), x, y, z, -ball_1.WHO.k[k] / all);
            if (p.ice !== undefined && p.bal !== undefined) {
                ice += ((0, grid_1.read)(p.ice, ball_1.KEEPS, ball_1.WHO.x[k], ball_1.WHO.y[k]) * ball_1.WHO.k[k]) / all;
                bal += ((0, grid_1.read)(p.bal, ball_1.KEEPS, ball_1.WHO.x[k], ball_1.WHO.y[k]) * ball_1.WHO.k[k]) / all;
            }
            else
                bal -= ball_1.WHO.k[k] / all;
            // (A lake is as high as whoever has it says: two that are one have one height.)
            if (p.level !== undefined) {
                lake = Math.max(lake, p.level[Math.floor(ball_1.WHO.y[k] + 0.5) * ball_1.KEEPS + Math.floor(ball_1.WHO.x[k] + 0.5)]);
            }
            // (A river is where any of those who have a say has it: two that lie a sample apart are one there, not a thinner one between.)
            const inside = lineAt(far ? p.great : p.line, ball_1.WHO.x[k], ball_1.WHO.y[k]) / pieces_1.LINES;
            const broad = lineAt(p.broad, ball_1.WHO.x[k], ball_1.WHO.y[k]) / pieces_1.BROADS;
            if (inside > -AGREE)
                agree += ball_1.WHO.k[k] / all;
            if ((inside > river && broad > 0) || river < -1e8) {
                river = inside;
                half = broad;
                its = k;
            }
        }
        for (let k = 0; k < 4; k += 1) {
            tiles_1.UNDER[k] += (exports.S[k] - tiles_1.UNDER[k]) * t;
            exports.S[k] = 0;
        }
        // (Its beds: only the finest land has them. Seen from where that is not looked at they are under a cell.)
        if (l === ball_1.FINEST && ready.tilt !== null) {
            for (let k = 0; k < n; k += 1) {
                const p = kept.get(ball_1.WHO.name[k]);
                if (p?.shown !== undefined)
                    curve(p.shown, 0, ball_1.KEEPS, ball_1.WHO.x[k], ball_1.WHO.y[k], (ball_1.CORE * ball_1.ACROSS[l]) / 2, (0, ball_1.faceIn)(p.name), x, y, z, (ball_1.WHO.k[k] / all) * t);
            }
            SHOWN.set(exports.S);
        }
        tiles_1.UNDER[6] += t;
        tiles_1.UNDER[7] += (ice - tiles_1.UNDER[7]) * t;
        tiles_1.UNDER[8] += (bal - tiles_1.UNDER[8]) * t;
        if (t >= 0.5)
            tiles_1.UNDER[9] = lake;
        if (t >= 0.5 && wide <= ask_1.RIVERS_FROM[l]) {
            seen = l;
            exports.RUNS.l = l;
            exports.RUNS.at = ball_1.WHO.name[its];
            exports.RUNS.u = ball_1.WHO.x[its];
            exports.RUNS.v = ball_1.WHO.y[its];
            exports.RUNS.great = river <= -15 ? -1e9 : lineAt(kept.get(exports.RUNS.at).great, exports.RUNS.u, exports.RUNS.v) / pieces_1.LINES;
            tiles_1.UNDER[4] = river <= -15 ? 9 : Math.max(0, half - river - BLUNT) * ball_1.SIZE[l];
            // (Nor is a river drawn that most of the say here knows nothing of: it would stand in their land alone.)
            tiles_1.UNDER[5] = half <= 0.15 || agree < 0.49 ? 0 : half * exports.PER[l];
        }
    }
    if (seen === 0)
        greatRiver(ready, x, y, z, wide);
    exports.RUNS.broad = 0;
    if (deep_switch_1.DOOR.at !== null)
        deep_switch_1.DOOR.at(land, x, y, z, wide);
    // (Under ice no river is seen: it begins at the snout. And on a frozen world none runs.)
    if (tiles_1.UNDER[7] > ICED || tiles_1.UNDER[10] === 2 || tiles_1.UNDER[11] < 1)
        tiles_1.UNDER[5] = 0;
    if (tiles_1.UNDER[11] < 1)
        tiles_1.UNDER[9] = 0;
    tiles_1.UNDER[16] = 0;
    // (Nor is a lake, where a tongue lies over it.)
    if (world.lakes !== null && tiles_1.UNDER[7] <= ICED && tiles_1.UNDER[11] >= 1 && (0, lakes_1.lakeAt)(land.w, world.lakes, x, y, z, wide)) {
        if (lakes_1.LAKE[0] > 0) {
            // (Its surface lies level, from every height the same; water as wide as it is, for `grownRiver`.)
            tiles_1.UNDER[0] = lakes_1.LAKE[1];
            tiles_1.UNDER[1] = tiles_1.UNDER[2] = tiles_1.UNDER[3] = tiles_1.UNDER[4] = 0;
            tiles_1.UNDER[5] = 1;
            tiles_1.UNDER[16] = lakes_1.LAKE[0];
            tiles_1.UNDER[9] = 0;
            tiles_1.UNDER[17] = LIES.h = LIES.share = 0;
            return true;
        }
        // (Its shore stands over it: the beds lower the land, never under a lake.)
        if (ready.tilt !== null)
            throughBeds(land.w, ready.tilt, x, y, z, wide);
        if (lakes_1.LAKE[0] > -0.499 && tiles_1.UNDER[0] < lakes_1.LAKE[1] + seas_1.DRY && !(tiles_1.UNDER[4] < tiles_1.UNDER[5]))
            tiles_1.UNDER[0] = lakes_1.LAKE[1] + seas_1.DRY;
    }
    else if (ready.tilt !== null)
        throughBeds(land.w, ready.tilt, x, y, z, wide);
    if (land.w.seas !== undefined && tiles_1.UNDER[0] < seas_1.LIP && tiles_1.UNDER[0] > -WELL_UNDER)
        byLastWater(land.w, x, y, z, wide);
    if (land.w.deltas !== undefined)
        onDelta(land.w, x, y, z, wide);
    return true;
}
/** The land's height at the last place asked, not yet drawn through its beds, and with the beds' own tilt there: what says which bed it lies in. */
const LIES = { h: 0, tilt: 0, share: 0 };
/** A step of the beds is as wide as two samples of the picture or it is only a slope (narrower, and one that runs aslant is a rope of dots). */
const CELLS = 1;
/** Nor is one there that is under three cells tall: from samples so wide apart on (radians) a great bed's cliff goes over into its slope. */
const TALL = 1.4e-3;
/** The low beds: whole to samples so wide apart (radians), gone from there. */
const LOW_BEDS = [7e-5, 1.5e-4];
/** How far the beds are tilted at a place, and how that changes, into `S`. */
function tiltAt(tilt, x, y, z) {
    (0, tiles_1.faceOf)(x, y, z);
    const [f, a, b] = tiles_1.FA;
    exports.S[0] = exports.S[1] = exports.S[2] = exports.S[3] = 0;
    curve(tilt, f * WIDE * WIDE, WIDE, ((a + 1) / 2) * ball_1.NET - 0.5 + RIM, ((b + 1) / 2) * ball_1.NET - 0.5 + RIM, ball_1.NET / 2, f, x, y, z, 1);
}
/** The land in `UNDER` drawn through its beds: the last thing done to it, whatever it was read from. `UNDER[17]` keeps how steep it was without. */
function throughBeds(w, tilt, x, y, z, wide) {
    const h = tiles_1.UNDER[0];
    const steep = Math.sqrt(tiles_1.UNDER[1] * tiles_1.UNDER[1] + tiles_1.UNDER[2] * tiles_1.UNDER[2] + tiles_1.UNDER[3] * tiles_1.UNDER[3]);
    tiles_1.UNDER[17] = steep;
    LIES.h = h;
    LIES.share = 0;
    if (h <= 0 || SHOWN[0] <= 0)
        return;
    const share = SHOWN[0] < 1 ? SHOWN[0] : 1;
    tiltAt(tilt, x, y, z);
    LIES.tilt = exports.S[0];
    LIES.share = share;
    const far = wide / TALL;
    const soft = steep * wide * CELLS + strata_1.SOFT * ((far < 1 ? far * far : 1) + (1 - share));
    const low = (0, grid_1.smooth)(LOW_BEDS[1], LOW_BEDS[0], wide);
    let add = 0;
    let more = 0;
    if (low > 0) {
        (0, strata_1.drawn)((0, strata_1.bedsOf)(w), h + exports.S[0], soft);
        add = low * strata_1.DRAWN[0];
        more = low * strata_1.DRAWN[1];
    }
    if (low < 1) {
        (0, strata_1.drawn)((0, strata_1.bedsOf)(w, false), h + exports.S[0], soft);
        add += (1 - low) * strata_1.DRAWN[0];
        more += (1 - low) * strata_1.DRAWN[1];
    }
    tiles_1.UNDER[0] = h + share * add;
    // (Its slope: the curve's own steepness times the land's, and a little for how the beds come out from place to place.)
    const by = share * more;
    const k = SHOWN[0] < 1 ? add : 0;
    tiles_1.UNDER[1] += by * (tiles_1.UNDER[1] + exports.S[1]) + k * SHOWN[1];
    tiles_1.UNDER[2] += by * (tiles_1.UNDER[2] + exports.S[2]) + k * SHOWN[2];
    tiles_1.UNDER[3] += by * (tiles_1.UNDER[3] + exports.S[3]) + k * SHOWN[3];
}
/** The same for a height that whoever draws the rock names (a place on its own wall): so a wall and what is laid on it are of one bed. */
function bedOf(land, x, y, z, height) {
    const { world, w } = land;
    if (world === null || world.bare === undefined || height <= 0)
        return null;
    const { tilt } = readyOf(land, world);
    if (tilt === null)
        return null;
    (0, ball_1.netAt)(x, y, z);
    const bare = (0, ball_1.onNet)(world.bare);
    if (bare <= 0)
        return null;
    tiltAt(tilt, x, y, z);
    return { ...(0, strata_1.rockAt)((0, strata_1.bedsOf)(w), height + exports.S[0]), bare, shows: 1 };
}
/**
 * THE DOOR FOR THE NEW GROUND (`docs/lanes/canyons/BRIEF.md`, 6): which bed of the rock comes to light at a unit point, seen with samples `wide` radians apart. The cliff and what is laid on it come
 * from the same number and can't disagree. Null: no beds here (off, no land grown yet, sea, or where no rock lies bare). No colour is said: `ink` is one of four. `UNDER` is left as `groundAt` leaves it.
 */
function bedAt(land, x, y, z, wide) {
    const { world, w } = land;
    if (world === null || world.bare === undefined || world.tilt === undefined || !groundAt(land, x, y, z, wide) || LIES.h <= 0)
        return null;
    const { h, share } = LIES;
    (0, ball_1.netAt)(x, y, z);
    const bare = (0, ball_1.onNet)(world.bare);
    if (bare <= 0)
        return null;
    const tilt = share <= 0 ? (0, ball_1.onNet)(world.tilt) : LIES.tilt;
    return { ...(0, strata_1.rockAt)((0, strata_1.bedsOf)(w), h + tilt), bare, shows: share };
}
