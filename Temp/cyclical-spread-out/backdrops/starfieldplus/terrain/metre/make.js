"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.parentsReady = exports.FELL = exports.RAIN = exports.SLIDES = exports.PAD = exports.RIVERS = exports.LIES = void 0;
exports.metreSteps = metreSteps;
exports.makeMetre = makeMetre;
/**
 * METRE (`docs/lanes/metre/METRE.md`): a piece of the ground one stands on, 1.52 m a sample, out of FIELD's (6 m) and the place alone. In the order of causes: FIELD's land; rock in its beds; what falls
 * from the faces; four by four held to what FIELD says; what a river's bends leave beside it; soil, wetness, what lies on top; stones and trees.
 *
 * ON ONE FACE TWO NEIGHBOURS ARE THE SAME TO THE LAST BIT where both keep a sample. That is so since every step reads only so many samples round each (they add up to less than `PAD - EDGE`), counts along the
 * whole face and not from a corner of its own, and takes its lengths from the nearest node of FIELD's and not from the piece's middle.
 */
const tiles_1 = require("../tiles");
const ball_1 = require("../grown/ball");
const deep_1 = require("../grown/deep");
const grid_1 = require("../grown/grid");
const net_1 = require("./net");
const field_1 = require("./field");
const lines_1 = require("./lines");
const kinds_1 = require("./kinds");
const lists_1 = require("./lists");
/** What can lie on top: the valley's numbers (`Temp/valley/land.cjs`), and two more. `RIVERS`: added where a river made it. */
exports.LIES = { ROCK: 0, GRAVEL: 1, SCREE: 2, SAND: 3, SOIL: 4, GRASS: 5, DRY: 6, HEATH: 7, SEDGE: 8, REED: 9, SNOW: 10, ICE: 13, LAVA: 14, DUST: 16, MAT: 17, SEA: 18, LAKE: 19 };
exports.RIVERS = 128;
/** So many samples are grown round a piece's own; of them EDGE are kept. */
exports.PAD = 36;
const G = ball_1.CORE + 2 * exports.PAD;
const CUT = exports.PAD - ball_1.EDGE;
const BLOCKS = G / 4;
/** Loose stone lies no steeper than this; how often it is let slide: it goes a sample each time, and never past the rim. */
const LIES_AT = 0.7;
exports.SLIDES = 8;
/** Steeper than this a sample is a face, and sheds. */
const FACE = 1.05;
/** So near a cube's edge (samples) our own shapes begin to sink away. */
const SINK = 48;
/** Evened so often, two samples to either side each time. */
const BLURS = 2;
/** The rain at which the valley's own rule for wetness holds as it is; more or less of it shifts it. */
exports.RAIN = 0.4;
/** A ledge and its foot (metres). */
const LEDGE = 3.4;
const DX = [1, 1, 0, -1, -1, -1, 0, 1];
const DY = [0, 1, 1, 1, 0, -1, -1, -1];
const smooth = (t) => (t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t));
const makeWork = () => {
    const f = () => new Float32Array(G * G);
    return { at: new Float64Array(G * G * 3), from: f(), z: f(), loose: f(), move: f(), best: f(), line: new Int32Array(G * G), along: f(), aside: f(), bend: f() };
};
const spare = [];
/** What fell in the last piece and what of it lies there (metres, all samples together): the same, or earth is lost. */
exports.FELL = { shed: 0, lies: 0 };
const P = new Float64Array(3);
const M = (0, net_1.newMetric)();
/** FIELD round about, on each face the piece reaches: heights all over, the rest only near what it keeps. */
const patchRound = (fields, r) => (0, field_1.patchOf)(fields, r.g, r.i0, r.j0, r.w, r.t, r.inner);
/** A piece made: its parents (`metreParents`) must be in `land.deep`. */
function* metreSteps(land, name) {
    const { f, i, j, a0, b0, side } = (0, ball_1.whereIs)(name);
    const { w } = land;
    const kind = (0, kinds_1.kindOf)(w);
    const parents = (0, net_1.metreParents)(name).map((n) => {
        const p = land.deep?.get(n);
        if (p === undefined)
            throw new Error(`FIELD ${n} must be there first`);
        return p;
    });
    const byName = new Map(parents.map((p) => [p.name, p]));
    const fields = (n) => {
        const p = byName.get(n);
        if (p === undefined)
            throw new Error(`a parent that nobody named: ${n}`);
        return p;
    };
    const W = spare.pop() ?? makeWork();
    const { at, from, z, loose, move, best, line, along, aside } = W;
    /* 1. FIELD round about, and its land read smoothly at every sample */
    const [here, ...there] = (0, net_1.roundOf)(name);
    const { box } = here;
    const p = patchRound(fields, here);
    yield;
    const own = fields((0, ball_1.nameOf)(ball_1.DEEPEST, f, i >> 2, j >> 2));
    const ox = (i & 3) * 32 + ball_1.EDGE;
    const oy = (j & 3) * 32 + ball_1.EDGE;
    const low = ball_1.EDGE + ball_1.BAND;
    const high = ball_1.EDGE + ball_1.CORE - ball_1.BAND;
    for (let y = 0; y < G; y += 1)
        for (let x = 0; x < G; x += 1) {
            const c = y * G + x;
            (0, tiles_1.facePoint)(f, a0 + ((x - exports.PAD) / ball_1.CORE) * side, b0 + ((y - exports.PAD) / ball_1.CORE) * side, P);
            at[c * 3] = P[0];
            at[c * 3 + 1] = P[1];
            at[c * 3 + 2] = P[2];
            const u = ox + (x - exports.PAD) / 4;
            const v = oy + (y - exports.PAD) / 4;
            from[c] = u > low && v > low && u < high && v < high ? (0, field_1.curved)(own.h, u, v) : (0, field_1.fieldHeight)(fields, f, i * 32 + (x - exports.PAD) / 4, j * 32 + (y - exports.PAD) / 4);
        }
    yield;
    // (Where sample 0 lies in the patch, and the node nearest to a sample.)
    const px = i * 32 - exports.PAD / 4 - p.i0;
    const py = j * 32 - exports.PAD / 4 - p.j0;
    const nodeOf = (x, y) => (py + ((y + 2) >> 2)) * p.w + px + ((x + 2) >> 2);
    const of = (g, x, y) => (0, field_1.between)(g, p.w, px + x / 4, py + y / 4);
    const still = (k) => p.kind[k] === deep_1.GROUND.SEA || p.kind[k] === deep_1.GROUND.LAKE;
    /* 2. ROCK: rougher the steeper; where a hard bed stands steep it breaks in ledges */
    for (let y = 0; y < G; y += 1)
        for (let x = 0; x < G; x += 1) {
            const c = y * G + x;
            z[c] = from[c];
            if (kind.bare || from[c] <= 0 || still(nodeOf(x, y)))
                continue;
            const steep = of(p.steep, x, y);
            const flat = of(p.floor, x, y);
            const [X, Y, Z] = [at[c * 3], at[c * 3 + 1], at[c * 3 + 2]];
            z[c] += (0.05 + 0.75 * Math.min(steep, 0.7)) * (1 - 0.8 * flat) * (0.6 * (0, field_1.grain)(w, 0, 8.3, X, Y, Z) + 0.35 * (0, field_1.grain)(w, 1, 3.9, X, Y, Z, 3.5));
            if (steep < 0.4)
                continue;
            const pile = (0, kinds_1.pileAt)(w, X, Y, Z, from[c]);
            const face = smooth((steep - 0.4) / 0.2) * smooth(((0, kinds_1.hardAt)(w, pile) - 0.25) / 0.35);
            if (face <= 0)
                continue;
            const t = pile / LEDGE + 0.45 * (0, field_1.grain)(w, 2, 19, X, Y, Z, 7.5);
            const u = t - Math.floor(t);
            z[c] += face * LEDGE * 0.9 * (smooth((u - 0.28) / 0.44) - u);
        }
    yield;
    /* 3. WHAT FALLS: a face sheds; that slides until it lies at its own angle. All that is shed lies somewhere: what one sample loses its neighbour gets, and nothing goes out at the rim. */
    loose.fill(0);
    exports.FELL.shed = exports.FELL.lies = 0;
    if (!kind.bare) {
        for (let y = 1; y < G - 1; y += 1)
            for (let x = 1; x < G - 1; x += 1) {
                const c = y * G + x;
                const k = nodeOf(x, y);
                if (p.steep[k] < 0.35 || still(k))
                    continue;
                const east = (z[c + 1] - z[c - 1]) / (2 * p.along[k]);
                const north = ((z[c + G] - z[c - G]) / 2 - p.skew[k] * east) / p.width[k];
                const steep = Math.sqrt(east * east + north * north);
                if (steep > FACE)
                    loose[c] = smooth((steep - FACE) / 0.5) * (0.42 + 0.2 * (0, field_1.grain)(w, 3, 3.1, at[c * 3], at[c * 3 + 1], at[c * 3 + 2], 1.5));
                exports.FELL.shed += loose[c];
            }
        // (The rock is lower by it: what lies on top of what is told apart, the top as it was.)
        for (let c = 0; c < G * G; c += 1)
            z[c] -= loose[c];
        for (let t = 0; t < exports.SLIDES; t += 1) {
            move.fill(0);
            for (let y = 1; y < G - 1; y += 1)
                for (let x = 1; x < G - 1; x += 1) {
                    const c = y * G + x;
                    if (loose[c] < 0.02)
                        continue;
                    const k = nodeOf(x, y) * 8;
                    const top = z[c] + loose[c];
                    let to = -1;
                    let most = LIES_AT;
                    let far = 0;
                    for (let d = 0; d < 8; d += 1) {
                        const q = c + DX[d] + DY[d] * G;
                        const s = (top - z[q] - loose[q]) / p.far[k + d];
                        if (s > most) {
                            most = s;
                            to = q;
                            far = p.far[k + d];
                        }
                    }
                    if (to < 0)
                        continue;
                    const goes = Math.min(loose[c], ((most - LIES_AT) * far) / 2);
                    move[c] -= goes;
                    move[to] += goes;
                }
            for (let c = 0; c < G * G; c += 1)
                loose[c] += move[c];
        }
        for (let c = 0; c < G * G; c += 1) {
            exports.FELL.lies += loose[c];
            z[c] += loose[c];
        }
    }
    yield;
    /* 4. HELD TO FIELD: four by four mean what it says. First evenly from block to block, then what is left block by block, by a hump that ends at its rim. */
    const off = new Float64Array(BLOCKS * BLOCKS);
    const apart = () => {
        off.fill(0);
        for (let y = 0; y < G; y += 1)
            for (let x = 0; x < G; x += 1)
                off[(y >> 2) * BLOCKS + (x >> 2)] += (from[y * G + x] - z[y * G + x]) / 16;
    };
    if (!kind.bare) {
        apart();
        for (let y = 0; y < G; y += 1)
            for (let x = 0; x < G; x += 1) {
                const u = (0, grid_1.clamp)((x - 1.5) / 4, 0, BLOCKS - 1.001);
                const v = (0, grid_1.clamp)((y - 1.5) / 4, 0, BLOCKS - 1.001);
                const a = Math.floor(u);
                const b = Math.floor(v);
                const k = b * BLOCKS + a;
                const s = u - a;
                const t = v - b;
                z[y * G + x] += (off[k] * (1 - s) + off[k + 1] * s) * (1 - t) + (off[k + BLOCKS] * (1 - s) + off[k + BLOCKS + 1] * s) * t;
            }
        apart();
        for (let y = 0; y < G; y += 1)
            for (let x = 0; x < G; x += 1)
                z[y * G + x] += off[(y >> 2) * BLOCKS + (x >> 2)] * HUMP[(y & 3) * 4 + (x & 3)];
        // (Along a cube's edge two nets lie askew to each other, and fours of the one are no fours of the other: there our own shapes sink away into FIELD's land, or a step would show.)
        for (let y = 0; y < G; y += 1)
            for (let x = 0; x < G; x += 1) {
                const X = i * ball_1.CORE + x - exports.PAD;
                const Y = j * ball_1.CORE + y - exports.PAD;
                const edge = Math.min(Math.abs(X), Math.abs(net_1.SAMPLES - X), Math.abs(Y), Math.abs(net_1.SAMPLES - Y));
                if (edge < SINK)
                    z[y * G + x] = from[y * G + x] + (z[y * G + x] - from[y * G + x]) * (0.25 + 0.75 * smooth((edge - ball_1.EDGE) / (SINK - ball_1.EDGE)));
            }
    }
    yield;
    /* 5. THE RIVERS' LINES, and which is nearest to each sample */
    (0, net_1.metric)(a0 + side / 2, b0 + side / 2, M);
    const mx = (0, net_1.reachX)(M, net_1.FAR - 12) / 4;
    const my = (0, net_1.reachY)(M, net_1.FAR - 12) / 4;
    const lines = kind.bare ? new Float64Array(0) : (0, lines_1.intoPiece)((0, lines_1.linesNear)(land, parents, f, box[0] - mx, box[1] - my, box[2] + mx, box[3] + my), i, j);
    line.fill(-1);
    best.fill(1e9);
    const knots = lines.length / lines_1.KNOT;
    for (let k = 0; k < knots; k += 1) {
        const o = k * lines_1.KNOT;
        if (lines[o + lines_1.AT.next] < 0)
            continue;
        const q = lines[o + lines_1.AT.next] * lines_1.KNOT;
        const own1 = lines[q + lines_1.AT.up] === k;
        const [h0, h1] = [lines[o + lines_1.AT.half], own1 ? lines[q + lines_1.AT.half] : lines[o + lines_1.AT.half]];
        const [x0, y0, x1, y1] = [lines[o] + CUT, lines[o + 1] + CUT, lines[q] + CUT, lines[q + 1] + CUT];
        // (Lengths from where the stretch itself lies: it is as long for every piece.)
        (0, net_1.metric)((((x0 - exports.PAD + i * ball_1.CORE) / net_1.SAMPLES) * 2) - 1, (((y0 - exports.PAD + j * ball_1.CORE) / net_1.SAMPLES) * 2) - 1, M);
        const r = Math.max(h0, h1) + besideOf(Math.max(h0, h1));
        const [rx, ry] = [(0, net_1.reachX)(M, r), (0, net_1.reachY)(M, r)];
        const [xa, xb] = [Math.max(0, Math.ceil(Math.min(x0, x1) - rx)), Math.min(G - 1, Math.floor(Math.max(x0, x1) + rx))];
        const [ya, yb] = [Math.max(0, Math.ceil(Math.min(y0, y1) - ry)), Math.min(G - 1, Math.floor(Math.max(y0, y1) + ry))];
        if (xa > xb || ya > yb)
            continue;
        const { along: ma, skew: ms, over: mo } = M;
        const ux = ma * (x1 - x0) + ms * (y1 - y0);
        const uy = mo * (y1 - y0);
        const l = ux * ux + uy * uy;
        for (let y = ya; y <= yb; y += 1) {
            const dy = mo * (y - y0);
            for (let x = xa; x <= xb; x += 1) {
                const dx = ma * (x - x0) + ms * (y - y0);
                let t = l > 1e-9 ? (dx * ux + dy * uy) / l : 0;
                t = t < 0 ? 0 : t > 1 ? 1 : t;
                const ex = dx - ux * t;
                const ey = dy - uy * t;
                const d = Math.sqrt(ex * ex + ey * ey);
                const mark = d - h0 - (h1 - h0) * t;
                const c = y * G + x;
                if (mark > r - Math.max(h0, h1) || mark >= best[c])
                    continue;
                best[c] = mark;
                line[c] = k;
                along[c] = t;
                aside[c] = ux * ey - uy * ex > 0 ? d : -d;
            }
        }
    }
    // (How sharply the nearest stretch bends, evened from sample to sample: at the middle of a bend's round one limb is as near as the other, and what lies there would jump from the one's to the other's.)
    const { bend } = W;
    if (knots > 0) {
        for (let c = 0; c < G * G; c += 1)
            bend[c] = line[c] < 0 ? -1 : Math.abs((0, lines_1.alongLine)(lines, line[c], along[c], aside[c]).turn);
        for (let t = 0; t < 2 * BLURS; t += 1) {
            const step = t % 2 === 0 ? 1 : G;
            move.set(bend);
            for (let y = 2; y < G - 2; y += 1)
                for (let x = 2; x < G - 2; x += 1) {
                    const c = y * G + x;
                    if (move[c] < 0)
                        continue;
                    let sum = 0;
                    let n = 0;
                    for (let q = c - 2 * step; q <= c + 2 * step; q += step)
                        if (move[q] >= 0) {
                            sum += move[q];
                            n += 1;
                        }
                    bend[c] = sum / n;
                }
        }
    }
    yield;
    /* 6. LAYERS: what the river's bends leave, soil elsewhere; how wet; what lies on top */
    const made = { name, h: new Float32Array(ball_1.KEEPS * ball_1.KEEPS), gravel: new Uint16Array(ball_1.KEEPS * ball_1.KEEPS), sand: new Uint16Array(ball_1.KEEPS * ball_1.KEEPS), soil: new Uint16Array(ball_1.KEEPS * ball_1.KEEPS), wet: new Uint8Array(ball_1.KEEPS * ball_1.KEEPS), sun: new Uint8Array(ball_1.KEEPS * ball_1.KEEPS), lies: new Uint8Array(ball_1.KEEPS * ball_1.KEEPS), lines, stones: new Float64Array(0), trees: new Float64Array(0) };
    for (let y = 0; y < ball_1.KEEPS; y += 1)
        for (let x = 0; x < ball_1.KEEPS; x += 1) {
            const [gx, gy] = [x + CUT, y + CUT];
            const c = gy * G + gx;
            const k = nodeOf(gx, gy);
            const o = y * ball_1.KEEPS + x;
            if (still(k) || from[c] <= 0) {
                made.h[o] = from[c];
                made.wet[o] = 255;
                made.lies[o] = p.kind[k] === deep_1.GROUND.LAKE ? exports.LIES.LAKE : exports.LIES.SEA;
                continue;
            }
            const sun = of(p.sun, gx, gy);
            made.sun[o] = Math.floor(sun * 255 + 0.5);
            const cold = of(p.cold, gx, gy);
            if (kind.bare) {
                made.h[o] = z[c];
                made.lies[o] = p.kind[k] === deep_1.GROUND.ICE ? exports.LIES.ICE : kind.name === 'ice' ? (cold < 0 ? exports.LIES.SNOW : exports.LIES.SCREE) : w.kind === 'volcanic' ? exports.LIES.LAVA : exports.LIES.DUST;
                continue;
            }
            layers(w, kind, p, of, gx, gy, c, W, lines, o, made, sun, cold, k);
        }
    yield;
    /* 7. STONES AND TREES, each from its own face */
    const stones = [];
    const trees = [];
    const more = there.map((r) => ({ p: patchRound(fields, r), box: r.box }));
    (0, net_1.metric)(a0 + side / 2, b0 + side / 2, M);
    const find = (0, lists_1.finder)(lines, M, 14);
    const near = { ...lines_1.CH };
    for (const { p: q, box: b } of [{ p, box }, ...more]) {
        if (!kind.bare)
            (0, lists_1.stonesOf)(w, kind, q, f, i, j, stones);
        (0, lists_1.treesOf)(w, kind, q, b, f, i, j, (X, Y) => {
            if (q.f === f)
                return find(X - i * ball_1.CORE + ball_1.EDGE, Y - j * ball_1.CORE + ball_1.EDGE, near) ? near : null;
            (0, tiles_1.facePoint)(q.f, (X / net_1.SAMPLES) * 2 - 1, (Y / net_1.SAMPLES) * 2 - 1, P);
            (0, ball_1.onFace)(f, P[0], P[1], P[2]);
            return find(((ball_1.ON[0] + 1) / 2) * net_1.SAMPLES - i * ball_1.CORE + ball_1.EDGE, ((ball_1.ON[1] + 1) / 2) * net_1.SAMPLES - j * ball_1.CORE + ball_1.EDGE, near) ? near : null;
        }, trees, land.wood);
    }
    const heightAt = (x, y) => {
        const u = Math.min(x, ball_1.KEEPS - 1.001);
        const v = Math.min(y, ball_1.KEEPS - 1.001);
        return (0, field_1.between)(made.h, ball_1.KEEPS, u, v);
    };
    for (const [list, n] of [[stones, lists_1.STONE], [trees, lists_1.TREE]])
        for (let k = 0; k < list.length; k += n)
            list[k + 2] = heightAt(list[k], list[k + 1]);
    made.stones = Float64Array.from(stones);
    made.trees = Float64Array.from(trees);
    made.lines = reaching(lines);
    spare.push(W);
    return made;
}
/** A hump over four by four, its mean 1, low at its rim. */
const HUMP = Float64Array.from({ length: 16 }, (_, k) => [0.55, 1.45, 1.45, 0.55][k & 3] * [0.55, 1.45, 1.45, 0.55][k >> 2]);
/** So far beside its banks a river's own forms reach (metres): its gravel, sand, older beds. */
const besideOf = (half) => Math.min(half > 20 ? 40 : 64, 3 + half * 7);
/** How wide the gravel lies inside a bend: hardly any where it runs straight, broad where it swings, more here and less there (`much`, 0 to 1). */
const barOf = (half, bend, much) => Math.min(40, half * (0.12 + 4.2 * bend * (0.45 + 0.8 * much)));
/** One sample's ground: its height, what lies on the rock there, how wet it is, and its top. */
function layers(w, kind, p, of, gx, gy, c, W, lines, o, made, sun, cold, k) {
    const { at, z, loose, line, along, aside } = W;
    const [X, Y, Z] = [at[c * 3], at[c * 3 + 1], at[c * 3 + 2]];
    const east = (z[c + 1] - z[c - 1]) / (2 * p.along[k]);
    const north = ((z[c + G] - z[c - G]) / 2 - p.skew[k] * east) / p.width[k];
    const steep = Math.sqrt(east * east + north * north);
    const flat = of(p.floor, gx, gy);
    const over = of(p.over, gx, gy);
    const patchy = 1.3 * (0, field_1.grain)(w, 0, 23, X, Y, Z, 11.5);
    const fine = 1.3 * (0, field_1.grain)(w, 1, 7, X, Y, Z, 13.5);
    let h = z[c];
    // On the open slopes: soil where it can lie, none on a face; broken stone under it.
    const hollow = of(p.hollow, gx, gy);
    let soil = kind.soil * (0, grid_1.clamp)(1.3 - steep / 0.8, 0, 1) * (0.55 + 0.5 * (0, grid_1.clamp)(hollow * 1.6 + 0.2, -0.6, 1.2)) * (0, grid_1.clamp)(0.85 - loose[c] * 1.4, 0, 1) * (1 + 0.35 * fine);
    let sand = 0;
    let gravel = loose[c] + (steep < 0.9 ? 0.25 * (0, grid_1.clamp)(steep / 0.5, 0, 1) * (1 + 0.6 * patchy) : 0);
    let river = false;
    let damp = 0;
    let top = -1;
    // ON A FLOOR: gravel to a metre under the top, sand on it, mud on that; as the rivers left it that wandered there before.
    if (flat > 0) {
        const s = (0, grid_1.clamp)(0.33 + 0.14 * patchy, 0.05, 1);
        const m = (0, grid_1.clamp)(0.42 + 0.17 * fine, 0.06, 1);
        soil += (m * Math.max(kind.soil, 0.25) - soil) * flat;
        sand += s * flat;
        gravel += (2.3 + 0.4 * patchy - gravel) * flat;
    }
    if (line[c] >= 0) {
        const n = (0, lines_1.alongLine)(lines, line[c], along[c], aside[c]);
        const bend = W.bend[c];
        const e = (n.turn < 0 ? -1 : 1) * n.aside;
        const d = Math.abs(n.aside) - n.half;
        const brim = n.level + n.bank;
        const bar = barOf(n.half, bend, (0, grid_1.clamp)(0.5 + 0.8 * (0, field_1.grain)(w, 3, 140, X, Y, Z, 21.5), 0, 1));
        const inside = e < 0;
        // (Under six metres nobody has laid its floor: a brook's is laid here, a few steps wide.)
        const floor = 0.0165 * Math.sqrt(n.water);
        if (floor < 6.6) {
            const t = 1 - smooth((d - floor * 0.45) / (floor * 0.55 + 2));
            if (t > 0) {
                h += (brim + 0.03 * Math.max(0, d) + 0.05 * fine - h) * t;
                soil += (0.3 * Math.max(0.3, kind.soil) - soil) * t;
                gravel += (0.5 - gravel) * t;
                damp = 0.55 * t;
                river = true;
            }
        }
        const nearBank = 1 - smooth((d - 1) / (3 + 2 * n.bank));
        if (nearBank > 0) {
            // (Its brim: the land beside it stands so high over the low water, neither buried nor hanging over it.)
            h += ((0, grid_1.clamp)(h, brim - 0.15, brim + 0.25 + Math.max(0, d) * 0.5) - h) * nearBank;
            river = true;
            // (Where it cuts into a hillside and not into its own floor, the bank is the hill's rock with a skin of broken stone.)
            gravel = Math.max(gravel, (n.bank + 0.9 * n.deep) * nearBank * (0.25 + 0.75 * flat));
        }
        if (inside && d < bar + 6) {
            // INSIDE A BEND: a bank of gravel rising from the water, sand on its back, mud only behind.
            const t = (0, grid_1.clamp)(d / Math.max(bar, 0.5), 0, 1);
            const much = smooth((bend - 0.08) / 0.25) * smooth(-e / (0.7 * n.half)); // (From the river's middle on: nowhere a step.)
            const rise = n.level + 0.08 + (n.bank - 0.08) * (0.35 * t + 0.65 * t * t) + 0.06 * fine;
            const here = much * (1 - smooth((d - bar) / 6));
            if (here > 0) {
                const was = h;
                h += (Math.min(h, rise) - h) * here;
                const gone = was - h;
                soil = Math.max(0, soil - gone) * (1 - here * (1 - smooth((t - 0.75) / 0.25)));
                sand = (sand + 0.22 * smooth((t - 0.45) / 0.3) * here) * (1 - 0.9 * here * (1 - smooth((t - 0.4) / 0.2)));
                gravel = Math.max(gravel, n.bank + n.deep);
                if (d < bar + 1.5)
                    river = true;
                if (t < 0.55 + 0.2 * patchy && here > 0.4)
                    top = exports.LIES.GRAVEL;
                else if (t < 0.74 + 0.25 * fine && here > 0.55 && patchy > -0.25)
                    top = exports.LIES.SAND;
                else if (t < 0.7 && here > 0.4)
                    top = exports.LIES.GRAVEL;
            }
            if (d < 0)
                top = exports.LIES.GRAVEL;
        }
        else if (d < 0) {
            top = exports.LIES.GRAVEL;
            river = true;
        }
        if (inside && flat > 0.3 && d > bar) {
            // OLDER BEDS, one behind the other, as shallow hollows along the river's line: it has moved away from them.
            const back = d - bar;
            const t = back / (n.half * 1.7 + 3) + 0.5 * (0, field_1.grain)(w, 2, 90, X, Y, Z, 17.5);
            const u = t - Math.floor(t);
            const wave = u < 0.5 ? 1 - 4 * u : 4 * u - 3;
            const much = flat * smooth(bend / 0.3) * smooth(back / 6) * (1 - smooth((back - n.half * 3) / (n.half * 2 + 4))) * (0, grid_1.clamp)(n.half / 5, 0, 1);
            h += 0.2 * wave * much;
            damp = Math.max(damp, 0.45 * much * smooth(-wave));
        }
        damp = Math.max(damp, 0.5 * smooth((1.1 - (h - n.level)) / 1.1));
    }
    // (Water in the ground: what drains through, how near the river's level it lies, less where the sun dries it.)
    const near = flat * 0.95 * (0, grid_1.clamp)(1.15 - (over + 0.75) / 1.25, 0, 1);
    let wet = Math.max(of(p.soak, gx, gy), near) + 0.34 - (sun - 0.42) * 1.15 + 0.1 * patchy + damp + 0.36 * (of(p.rain, gx, gy) - exports.RAIN);
    if (kind.name === 'dry')
        wet -= 0.08;
    wet = (0, grid_1.clamp)(wet, 0, 1);
    soil = soil < 0.02 ? 0 : soil;
    if (top < 0) {
        if (cold < -1.5 - 3 * (0.42 - sun) * -1 + 0.8 * patchy && steep < 0.95)
            top = exports.LIES.SNOW;
        else if (soil < 0.055)
            top = steep > 0.86 ? exports.LIES.ROCK : gravel > 0.06 ? exports.LIES.SCREE : exports.LIES.ROCK;
        else if (steep > 1.1)
            top = exports.LIES.SOIL;
        else if (kind.life === 1)
            top = wet + 0.12 * fine > 0.55 ? exports.LIES.MAT : gravel > 0.15 && soil < 0.12 ? exports.LIES.SCREE : exports.LIES.SOIL;
        else if (kind.life === 2 && wet < 0.33)
            top = flat > 0.5 ? exports.LIES.SAND : exports.LIES.SOIL;
        else {
            const g = wet + 0.07 * fine;
            top = g > 0.93 ? exports.LIES.REED : g > 0.74 ? exports.LIES.SEDGE : soil + 0.08 * patchy < 0.2 && g < 0.55 ? exports.LIES.HEATH : g > 0.36 ? exports.LIES.GRASS : exports.LIES.DRY;
        }
    }
    made.h[o] = h;
    made.gravel[o] = Math.floor(Math.max(0, gravel) * 1000 + 0.5);
    made.sand[o] = Math.floor(Math.max(0, sand) * 1000 + 0.5);
    made.soil[o] = Math.floor(Math.max(0, soil) * 1000 + 0.5);
    made.wet[o] = Math.floor(wet * 255 + 0.5);
    made.lies[o] = top + (river ? exports.RIVERS : 0);
}
/** Of the lines near a piece those that reach what it keeps; the places in the list told anew. */
function reaching(L) {
    const count = L.length / lines_1.KNOT;
    const keep = new Uint8Array(count);
    const inside = (k) => {
        const o = k * lines_1.KNOT;
        const r = (L[o + lines_1.AT.half] + 6) / 0.7;
        return L[o] > -r && L[o + 1] > -r && L[o] < ball_1.KEEPS + r && L[o + 1] < ball_1.KEEPS + r;
    };
    for (let k = 0; k < count; k += 1) {
        if (!inside(k))
            continue;
        keep[k] = 1;
        if (L[k * lines_1.KNOT + lines_1.AT.next] >= 0)
            keep[L[k * lines_1.KNOT + lines_1.AT.next]] = 1;
    }
    const to = new Int32Array(count).fill(-1);
    let n = 0;
    for (let k = 0; k < count; k += 1)
        if (keep[k] === 1) {
            to[k] = n;
            n += 1;
        }
    const out = new Float64Array(n * lines_1.KNOT);
    for (let k = 0; k < count; k += 1) {
        if (to[k] < 0)
            continue;
        const o = to[k] * lines_1.KNOT;
        for (let c = 0; c < lines_1.KNOT; c += 1)
            out[o + c] = L[k * lines_1.KNOT + c];
        for (const c of [lines_1.AT.next, lines_1.AT.up])
            out[o + c] = out[o + c] < 0 ? -1 : to[out[o + c]];
    }
    return out;
}
/** A piece made at one go. */
function makeMetre(land, name) {
    const steps = metreSteps(land, name);
    let s = steps.next();
    while (s.done !== true)
        s = steps.next();
    return s.value;
}
const parentsReady = (land, name) => (0, net_1.metreParents)(name).filter((n) => land.deep?.has(n) !== true);
exports.parentsReady = parentsReady;
