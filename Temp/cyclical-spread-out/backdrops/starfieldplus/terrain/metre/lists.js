"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.SITE = exports.TREE = exports.STONE = exports.ROLLS = void 0;
exports.stonesOf = stonesOf;
exports.siteAt = siteAt;
exports.comes = comes;
exports.treesOf = treesOf;
exports.finder = finder;
/**
 * METRE: what stands and lies there one by one: great stones that rolled, and trees. Each belongs to a place of its own on its own face and is worked out from that place and FIELD's land alone: so every
 * piece it reaches has it, the same, with the same number. (On a piece's own samples a stone would roll one way here and another there.)
 */
const tiles_1 = require("../tiles");
const noise_1 = require("../noise");
const ball_1 = require("../grown/ball");
const deep_1 = require("../grown/deep");
const grid_1 = require("../grown/grid");
const net_1 = require("./net");
const field_1 = require("./field");
const lines_1 = require("./lines");
const kinds_1 = require("./kinds");
/** No stone comes to lie farther from where it broke (metres): twice that and a rim is what a piece reads round it. */
exports.ROLLS = 145;
/** Numbers a stone, a tree. */
exports.STONE = 6;
exports.TREE = 10;
const smooth = (t) => (t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t));
const M = (0, net_1.newMetric)();
const P = new Float64Array(3);
const SPOT = new Float64Array(2);
/** A place of face `g` (its samples from the corner) in a kept piece (f, i, j). */
function inPiece(g, X, Y, f, i, j) {
    if (g === f) {
        SPOT[0] = X - i * ball_1.CORE + ball_1.EDGE;
        SPOT[1] = Y - j * ball_1.CORE + ball_1.EDGE;
        return;
    }
    (0, tiles_1.facePoint)(g, (X / net_1.SAMPLES) * 2 - 1, (Y / net_1.SAMPLES) * 2 - 1, P);
    (0, ball_1.onFace)(f, P[0], P[1], P[2]);
    SPOT[0] = ((ball_1.ON[0] + 1) / 2) * net_1.SAMPLES - i * ball_1.CORE + ball_1.EDGE;
    SPOT[1] = ((ball_1.ON[1] + 1) / 2) * net_1.SAMPLES - j * ball_1.CORE + ball_1.EDGE;
}
const kept = () => SPOT[0] >= 0 && SPOT[1] >= 0 && SPOT[0] <= ball_1.KEEPS - 1 && SPOT[1] <= ball_1.KEEPS - 1;
/** Steeper than this, as FIELD has it, a face sheds great stones; and how many of them for a hundred square metres of it. */
const SHEDS = 0.5;
const MANY = 0.16;
/** The stones of face `g` that end in the piece: x, y (its kept samples), size, own number, how far it rolled, and 0 for the height, which the piece itself fills in as the third. */
function stonesOf(w, kind, p, f, i, j, out) {
    const g = p.f;
    for (let y = 2; y < p.t - 2; y += 1)
        for (let x = 2; x < p.w - 2; x += 1) {
            const k = y * p.w + x;
            const I = p.i0 + x;
            const J = p.j0 + y;
            if (p.steep[k] < SHEDS || I < 0 || J < 0 || I >= net_1.NODES || J >= net_1.NODES || p.h[k] <= 0)
                continue;
            // (A sample of land is worth less toward a corner.)
            const metres = 16 * p.along[k] * p.width[k];
            const r = (n) => (0, noise_1.hash32)(I, J, w.seed + g * 64 + n) / 4294967296;
            if (r(1) >= MANY * (metres / 100) * smooth((p.steep[k] - SHEDS) / 0.12))
                continue;
            // (Is it near enough to come in at all?)
            (0, net_1.metric)((I / net_1.NODES) * 2 - 1, (J / net_1.NODES) * 2 - 1, M);
            inPiece(g, I * 4, J * 4, f, i, j);
            if (g === f) {
                const sx = SPOT[0] < 0 ? -SPOT[0] : SPOT[0] > ball_1.KEEPS ? SPOT[0] - ball_1.KEEPS : 0;
                const sy = SPOT[1] < 0 ? -SPOT[1] : SPOT[1] > ball_1.KEEPS ? SPOT[1] - ball_1.KEEPS : 0;
                if (Math.max(sx * M.over * M.along / Math.sqrt(M.gg), sy * M.over) > exports.ROLLS + 9)
                    continue;
            }
            (0, tiles_1.facePoint)(g, (I / net_1.NODES) * 2 - 1, (J / net_1.NODES) * 2 - 1, P);
            if ((0, kinds_1.hardAt)(w, (0, kinds_1.pileAt)(w, P[0], P[1], P[2], p.h[k])) < 0.35 && r(2) > 0.25)
                continue;
            const a = r(3);
            const size = (0.45 + 2.3 * a * a * a * a) * kind.blocks;
            // In metres on two square ways from where it broke; the land under it is FIELD's.
            let mx = (r(4) - 0.5) * 5;
            let my = (r(5) - 0.5) * 5;
            let vx = 0;
            let vy = 0;
            let far = 0;
            for (let t = 0; t < 600; t += 1) {
                (0, net_1.toSamples)(M, mx, my);
                const u = (0, grid_1.clamp)(x + net_1.TO[0] / 4, 1, p.w - 2.001);
                const v = (0, grid_1.clamp)(y + net_1.TO[1] / 4, 1, p.t - 2.001);
                const drag = 0.5 / (0.6 + 0.4 * size) + (0.12 * (0, noise_1.hash32)(I + t * 7919, J, w.seed + g * 64 + 6)) / 4294967296;
                vx += -(0, field_1.between)(p.east, p.w, u, v) * 1.2 + ((0, noise_1.hash32)(I + t * 7919, J, w.seed + g * 64 + 7) / 4294967296 - 0.5) * 0.35;
                vy += -(0, field_1.between)(p.north, p.w, u, v) * 1.2 + ((0, noise_1.hash32)(I + t * 7919, J, w.seed + g * 64 + 8) / 4294967296 - 0.5) * 0.35;
                const fast = Math.sqrt(vx * vx + vy * vy) || 1;
                const goes = (0, grid_1.clamp)(fast - drag, 0, 5);
                vx *= goes / fast;
                vy *= goes / fast;
                const [nx, ny] = [mx + vx * 0.5, my + vy * 0.5];
                const d = Math.sqrt(nx * nx + ny * ny);
                if (d > exports.ROLLS)
                    break;
                mx = nx;
                my = ny;
                far = d;
                if (goes === 0 && t > 3)
                    break;
            }
            (0, net_1.toSamples)(M, mx, my);
            inPiece(g, I * 4 + net_1.TO[0], J * 4 + net_1.TO[1], f, i, j);
            if (kept())
                out.push(SPOT[0], SPOT[1], 0, size, (g * 4194304 + I) * 4194304 + J, far);
        }
}
/** The valley's four kinds of tree (`trees.cjs`, KINDS): how wet they live, how much soil, how steep; how much they grow a year, how wide for their height, how much shade they bear. */
const TREES = [
    { wet: [0.42, 0.6, 1, 1.2], soil: 0.22, steep: 0.6, high: 0.58, wide: 0.36, shade: 0.55, does: 0.9 },
    { wet: [0.6, 0.8, 1.1, 1.4], soil: 0.1, steep: 0.5, high: 0.3, wide: 0.62, shade: 0.4, does: 1.15 },
    { wet: [0.08, 0.2, 0.46, 0.62], soil: 0.14, steep: 0.95, high: 0.62, wide: 0.25, shade: 0.35, does: 1 },
    { wet: [0.16, 0.3, 0.7, 0.9], soil: 0.05, steep: 1.1, high: 0.26, wide: 0.55, shade: 0.92, does: 0.62 },
];
/** A seed's own ground: so many samples a side (three metres at a face's middle). */
const SEED = 2;
/** So far another's shade is asked for (metres). */
const SHADE = 9;
/** Soil and wetness as FIELD's land alone gives them, for a seed: into `SITE`. */
exports.SITE = { soil: 0, wet: 0, steep: 0, floor: 0 };
function siteAt(p, u, v, deep) {
    const steep = (0, field_1.between)(p.steep, p.w, u, v);
    const floor = (0, field_1.between)(p.floor, p.w, u, v);
    const hollow = (0, field_1.between)(p.hollow, p.w, u, v);
    const sun = (0, field_1.between)(p.sun, p.w, u, v);
    const over = (0, field_1.between)(p.over, p.w, u, v);
    exports.SITE.steep = steep;
    exports.SITE.floor = floor;
    exports.SITE.soil = deep * (floor * 0.42 + (1 - floor) * (0, grid_1.clamp)(1.3 - steep / 0.8, 0, 1) * (0.55 + 0.5 * (0, grid_1.clamp)(hollow * 1.6 + 0.2, -0.6, 1.2)));
    exports.SITE.wet = (0, grid_1.clamp)(Math.max((0, field_1.between)(p.soak, p.w, u, v), floor * 0.95 * (0, grid_1.clamp)(1.15 - (over + 0.8) / 1.25, 0, 1)) + 0.34 - (sun - 0.42) * 1.15 + 0.36 * ((0, field_1.between)(p.rain, p.w, u, v) - 0.4), 0, 1);
}
/**
 * HOW THICK TREES COME by the share of wood the level above gives a place (0 to 1): the chance a seed there comes up, of a quarter that ever do (more and the trees by one place cost three times what they did; a wood holds some hundred and more to the hectare). In groves, as METRE has them: where only some of it is wood the trees stand together.
 * `grove`: METRE's own, about -1 to 1. (METRE's own trees along a river's bank are the river's and stay: lines have no share.)
 */
function comes(share, grove) { const t = (share + 0.22 * grove * (share < 0.98 ? 1 : 0) - 0.3) / 0.35, s = t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t); return share < 0.02 ? 0 : s; }
/** The trees of face `g` in the piece: ten numbers each (METRE.md, 5), the height still 0. `line` says what running water is near a place of face `g`. */
function treesOf(w, kind, p, box, f, i, j, line, out, wood) {
    if (kind.life < 3)
        return;
    const g = p.f;
    // The seeds whose shade can matter: two goes of shade round what the piece keeps.
    const rim = net_1.RIM * 4;
    const x0 = Math.max(0, Math.floor((box[0] * 4 - rim) / SEED));
    const y0 = Math.max(0, Math.floor((box[1] * 4 - rim) / SEED));
    const x1 = Math.min(net_1.SAMPLES / SEED, Math.ceil((box[2] * 4 + rim) / SEED));
    const y1 = Math.min(net_1.SAMPLES / SEED, Math.ceil((box[3] * 4 + rim) / SEED));
    if (x1 <= x0 || y1 <= y0)
        return;
    const wide = x1 - x0;
    const at = new Map();
    for (let J = y0; J < y1; J += 1)
        for (let I = x0; I < x1; I += 1) {
            const r = (n) => (0, noise_1.hash32)(I, J, w.seed + g * 64 + n) / 4294967296;
            const chance = r(21);
            // (Half the seeds never come up anywhere: the valley's own count, for sixteen square metres.)
            metricAt(p, (I * SEED) / 4 - p.i0, (J * SEED) / 4 - p.j0);
            const share = (SEED * SEED * AREA[0]) / 16;
            if (chance > 0.5 * share)
                continue;
            const X = (I + r(22)) * SEED;
            const Y = (J + r(23)) * SEED;
            const u = X / 4 - p.i0;
            const v = Y / 4 - p.j0;
            const q = Math.floor(v + 0.5) * p.w + Math.floor(u + 0.5);
            if (p.kind[q] === deep_1.GROUND.SEA || p.kind[q] === deep_1.GROUND.LAKE || p.h[q] < 0.5 || p.cold[q] < 0)
                continue;
            siteAt(p, u, v, kind.soil);
            if (exports.SITE.soil < 0.05 || exports.SITE.steep > 1.1)
                continue;
            const c = line(X, Y);
            const from = c === null ? 1e9 : Math.abs(c.aside) - c.half;
            if (from < 0.6)
                continue;
            const beside = from < 5 + (c === null ? 0 : Math.min(8, c.half));
            (0, tiles_1.facePoint)(g, (X / net_1.SAMPLES) * 2 - 1, (Y / net_1.SAMPLES) * 2 - 1, P);
            // (Seeds come with the water and with each other: groves, and gaps between them.)
            const grove = 1.4 * ((0, field_1.grain)(w, 0, 90, P[0], P[1], P[2], 5.5) + 0.5 * (0, field_1.grain)(w, 1, 34, P[0], P[1], P[2], 9.5));
            const wet = smooth((exports.SITE.wet - 0.42) / 0.3) * (1 - 0.75 * smooth((exports.SITE.wet - 0.86) / 0.1));
            const slope = smooth((exports.SITE.steep - 0.14) / 0.2);
            const come = 0.55 * ((beside ? 1 : 0) * smooth((grove + 0.5) / 0.5) * 0.95 + slope * wet * smooth((grove - 0.05) / 0.4) * 0.8 + (1 - slope) * wet * smooth((grove - 0.62) / 0.3) * 0.5 + 0.006);
            // (THE LAND'S RECORD: where the level above says how much is wood, that decides, and only the bank keeps METRE's own.)
            const told = wood === undefined ? -1 : wood(P[0], P[1], P[2]);
            const share_ = told > 1 ? told - 1 : told;
            const thick = told < 0 ? 0 : comes(share_, grove);
            const dry = slope * smooth((grove - 0.02) / 0.4) * 0.3;
            const stony = exports.SITE.soil < 0.24 ? 0.16 * smooth((grove + 0.2) / 0.5) : 0.02;
            let which = -1;
            let well = 0;
            TREES.forEach((K, n) => {
                if (exports.SITE.soil < K.soil || exports.SITE.steep > K.steep || (n === 1 && !beside))
                    return;
                const s = smooth((exports.SITE.wet - K.wet[0]) / (K.wet[1] - K.wet[0])) * (1 - smooth((exports.SITE.wet - K.wet[2]) / (K.wet[3] - K.wet[2]))) * K.does * (0.6 + 0.8 * r(30 + n));
                if (s > well) {
                    well = s;
                    which = n;
                }
            });
            if (told >= 0) {
                if (which < 0 || (which !== 1 && which !== 3))
                    which = which < 0 || told > 1 ? (told > 1 ? 2 : 0) : which;
                well = Math.max(well, 0.45);
                if (chance > share * Math.max(0.24 * thick, beside ? Math.min(0.5, come) : 0))
                    continue;
            }
            else {
                if (which < 0)
                    continue;
                if (chance > share * Math.min(0.5, [come, come, dry * 1.4 + 0.008, Math.max(stony, come * 0.35)][which]))
                    continue;
            }
            const luck = r(24);
            const years = r(25) < 0.055 ? 26 + Math.floor(30 * luck) : 4 + Math.floor(15 * luck * (0.55 + 0.45 * r(26)));
            const good = (0, grid_1.clamp)(0.62 + 0.5 * well, 0, 1) * (0, grid_1.clamp)(0.5 + exports.SITE.soil, 0, 1);
            const high = (0.75 + (years > 19 ? 19 + (years - 19) * 0.12 : years) * TREES[which].high) * good;
            at.set((J - y0) * wide + I - x0, { X, Y, high, wide: high * TREES[which].wide + 0.35, years, kind: which, dead: years > 13 && r(27) < 0.2 ? (r(28) < 0.45 ? 2 : 1) : 0, well: good, no: (g * 8388608 + I) * 8388608 + J });
        }
    // WHO STANDS IN A BIGGER ONE'S SHADE stays small or is gone: asked twice, the second time only of those that lived through the first. (Asked to the end, a tree here could hang on one a mile off.)
    let lives = at;
    const shadeOn = (t, key) => {
        let most = 0;
        (0, net_1.metric)((t.X / net_1.SAMPLES) * 2 - 1, (t.Y / net_1.SAMPLES) * 2 - 1, M);
        const nx = Math.ceil((0, net_1.reachX)(M, SHADE) / SEED);
        const ny = Math.ceil((0, net_1.reachY)(M, SHADE) / SEED);
        const cx = key % wide;
        const cy = Math.floor(key / wide);
        for (let b = Math.max(0, cy - ny); b <= cy + ny; b += 1)
            for (let a = Math.max(0, cx - nx); a <= Math.min(wide - 1, cx + nx); a += 1) {
                const q = lives.get(b * wide + a);
                if (q === undefined || q === t || q.dead > 0 || q.high < t.high || (q.high === t.high && q.no < t.no))
                    continue;
                const ex = M.along * (q.X - t.X) + M.skew * (q.Y - t.Y);
                const ey = M.over * (q.Y - t.Y);
                const d = Math.sqrt(ex * ex + ey * ey);
                if (d > SHADE)
                    continue;
                most = Math.max(most, (0, grid_1.clamp)(1.15 - d / (q.wide + 0.6 * t.wide), 0, 1) * (0, grid_1.clamp)(q.high / t.high - 0.8, 0, 1));
            }
        return most;
    };
    const first = new Map();
    for (const [key, t] of at)
        if (shadeOn(t, key) <= TREES[t.kind].shade)
            first.set(key, t);
    lives = first;
    for (const [key, t] of first) {
        inPiece(g, t.X, t.Y, f, i, j);
        if (!kept())
            continue;
        const [x, y] = [SPOT[0], SPOT[1]];
        const shade = shadeOn(t, key);
        if (shade > TREES[t.kind].shade)
            continue;
        const k = 1 - (t.kind === 3 ? 0.35 : 0.6) * shade;
        out.push(x, y, 0, t.high * k, t.wide * k, Math.max(4, Math.floor(t.years * k + 0.5)), t.kind, t.dead, t.well, t.no);
    }
}
const AREA = new Float64Array(1);
/** Square metres to one of our samples at a node of the patch. */
function metricAt(p, u, v) {
    const k = Math.floor(v) * p.w + Math.floor(u);
    AREA[0] = p.along[k] * p.width[k];
}
/** The nearest line to a place, asked one by one: a net over the lines, so that few are looked at. `x`, `y` and the lines in the same samples; `most` metres beside its banks. */
function finder(L, m, most) {
    const SQ = 16;
    const squares = new Map();
    const key = (a, b) => (a + 4096) * 16384 + b + 4096;
    const least = Math.min(m.along, m.over) * 0.85;
    for (let k = 0; k * lines_1.KNOT < L.length; k += 1) {
        const o = k * lines_1.KNOT;
        if (L[o + lines_1.AT.next] < 0)
            continue;
        const q = L[o + lines_1.AT.next] * lines_1.KNOT;
        const r = (Math.max(L[o + lines_1.AT.half], L[q + lines_1.AT.half]) + most) / least;
        for (let b = Math.floor((Math.min(L[o + 1], L[q + 1]) - r) / SQ); b <= Math.floor((Math.max(L[o + 1], L[q + 1]) + r) / SQ); b += 1)
            for (let a = Math.floor((Math.min(L[o], L[q]) - r) / SQ); a <= Math.floor((Math.max(L[o], L[q]) + r) / SQ); a += 1) {
                const s = squares.get(key(a, b));
                if (s === undefined)
                    squares.set(key(a, b), [k]);
                else
                    s.push(k);
            }
    }
    return (x, y, c) => {
        const s = squares.get(key(Math.floor(x / SQ), Math.floor(y / SQ)));
        c.knot = -1;
        if (s === undefined)
            return false;
        let best = most;
        let [bk, bt, bn] = [-1, 0, 0];
        for (const k of s) {
            const o = k * lines_1.KNOT;
            const q = L[o + lines_1.AT.next] * lines_1.KNOT;
            const ux = m.along * (L[q] - L[o]) + m.skew * (L[q + 1] - L[o + 1]);
            const uy = m.over * (L[q + 1] - L[o + 1]);
            const px = m.along * (x - L[o]) + m.skew * (y - L[o + 1]);
            const py = m.over * (y - L[o + 1]);
            const l = ux * ux + uy * uy;
            const t = l > 1e-9 ? (0, grid_1.clamp)((px * ux + py * uy) / l, 0, 1) : 0;
            const [ex, ey] = [px - ux * t, py - uy * t];
            const d = Math.sqrt(ex * ex + ey * ey);
            const half = L[o + lines_1.AT.half] + (L[q + lines_1.AT.up] === k ? (L[q + lines_1.AT.half] - L[o + lines_1.AT.half]) * t : 0);
            if (d - half < best) {
                best = d - half;
                [bk, bt, bn] = [k, t, ux * ey - uy * ex > 0 ? d : -d];
            }
        }
        if (bk < 0)
            return false;
        (0, lines_1.alongLine)(L, bk, bt, bn, c);
        return true;
    };
}
