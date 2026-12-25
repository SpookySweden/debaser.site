"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.BRUSH_ROCK = exports.REUSE = exports.RAW = exports.READ = exports.R8 = void 0;
exports.scaleEight = scaleEight;
exports.finishOver = finishOver;
/**
 * ROUND EIGHT (TERRAIN-LOOK; Luke, 2026-12-13, to "Planet ground, round 8 ... each frame costs nearly twice as much. Go
 * ahead?": "yes, once its fast, we need thinkers on this one because optimisation is a complicated art"), behind a switch.
 * ON since 2026-12-18 (Luke's D10: keep the close-up detail at about 3 ms more a frame, after the bake went to helper threads: terrain/bake-thread.ts;
 * I:\DEBASER\sessions\thinkers\OPTIMISE\DESIGN.md, step 0). Off, the world is made on today's noise ground.
 *
 * This file holds the switch and the FINISH over the noise ground (planet.ts's `sample`): steep or high ground cut in flat
 * planes, finer planes inside them as the ground comes closer, and brushes (crags, mesas, canyons, craters) by the world's
 * kind. Ported line for line from the sheet Luke judged (the same numbers come out), so change its look only on his word.
 * A world keeps the switch as it was when the world was made (`World.eight`): tiles and frames never mix the two grounds.
 */
const reefs_1 = require("./grown/reefs");
const noise_1 = require("./noise");
/**
 * `step`: the ground steps down for a slow machine (globe.ts `crispStep`, fed by the sky's governor: skydial.ts `GROUND_GOVERN`, `state.gov.ground`); true ships (Luke, D17: a step-down for slow machines is being built).
 * `on`: round eight's ground. ON since 2026-12-19 (Luke, D17: "Switch it on"; shipped off 2026-12-18 until then). `rescale`: its round-four scales (the next function): true ships; false keeps today's hills and ranges under the
 * planes and brushes, which keeps today's rivers and coasts (98% of the river cells on a temperate, an ice and a desert world; Temp/zz-keep.txt) and
 * drops the bigger look Luke asked for in round four. A world keeps what both were when it was made.
 */
exports.R8 = { on: true, rescale: true, step: true };
/**
 * TERRAIN READABLE (read.ts): round eight's ground drawn to be read at a glance and to stay put as the view moves. A world keeps the switch it was
 * made with (`World.read`), as it keeps round eight's: the checks that judge the look before it make theirs with it off.
 * OFF for visitors (Luke, 2026-12-23: "features that need work"): true is all it takes; its own check puts it on.
 */
exports.READ = { on: false };
/** Round eight's scales over the plates' world (set after its sea level is found, as the judged sheet had them). */
function scaleEight(w) {
    if (!exports.R8.rescale)
        return;
    w.rangeWidth *= 1;
    w.rangeAmp *= 0.65;
    w.ridgeFreq *= 1.4;
    w.hillFreq *= 0.6;
    w.hillAmp *= 1.5;
}
/** The noise ground's own slope at the last finished sample (the planes' slope is in planet.ts's OUT). */
exports.RAW = new Float64Array(3);
/** Speed T5 (planet.ts, nz): [0] 0 off, 1 keep the noise values of this read, 2 take them back; [1] which read. */
exports.REUSE = new Int32Array(2);
/** [0]: how much of a brush's bare rock lay over the last sample that had brushes (0 none). */
exports.BRUSH_ROCK = new Float64Array(1);
/** The plane's side (radians) and the coarse reads' share of it; a facet's size; how calm the gentle ground's light is. */
const D = 0.003;
const FACET_D = 0.009;
const CALM = 2;
const STEEP_FROM = 8;
const STEEP_FULL = 20;
const HIGH_FROM = 0.5;
const HIGH_FULL = 1.1;
const LEVELS = 2;
const SPLIT = 4;
const LOD_A = 0.3;
const LOD_B = 0.8;
/** [type, cell (radians), share of cells, height]. */
const B_TYPES = {
    temperate: [['canyon', 0.06, 0.35, 0.6]],
    desert: [['mesa', 0.045, 0.55, 0.5], ['canyon', 0.06, 0.5, 0.8], ['crag', 0.05, 0.2, 0.6], ['crater', 0.08, 0.06, 0.5]],
    airless: [['crater', 0.035, 0.45, 0.5], ['crater', 0.09, 0.3, 0.8], ['crag', 0.06, 0.12, 0.6]],
    ice: [['crag', 0.045, 0.35, 0.6], ['canyon', 0.06, 0.3, 0.6]],
    volcanic: [['crag', 0.045, 0.4, 0.7], ['crater', 0.05, 0.35, 0.6]],
    eye: [['canyon', 0.06, 0.35, 0.6], ['mesa', 0.045, 0.25, 0.5]],
    shattered: [['canyon', 0.06, 0.4, 0.6]],
};
/** Brushes grow out of the land: broken outlines, varied and worn, a skirt, only where the ground already rises. */
const GROW = { layerFrom: 0.5, layerTo: 0.8, rise: { crag: 2, mesa: 0.8, canyon: 0.6, crater: 0 }, vary: 0.55, warp: 0.28, erode: 0.45, skirt: 0.22, skirtTo: 1.7 };
const smooth = (edge0, edge1, x) => {
    const t = Math.min(1, Math.max(0, (x - edge0) / (edge1 - edge0)));
    return t * t * (3 - 2 * t);
};
/** Each cube face's axes (the one it faces, then the two along it). */
const F_AX = [[0, 1, 2], [0, 1, 2], [1, 2, 0], [1, 2, 0], [2, 0, 1], [2, 0, 1]];
const F_P = new Float64Array(3);
const F_CACHE = new WeakMap();
const fHash = (a, b, c) => {
    let h = Math.imul(a | 0, 374761393) ^ Math.imul(b | 0, 668265263) ^ Math.imul(c | 0, 1440670441);
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    h ^= h >>> 16;
    return (h >>> 0) / 4294967296;
};
const fFace = (x, y, z) => {
    const ax = Math.abs(x);
    const ay = Math.abs(y);
    const az = Math.abs(z);
    if (ax >= ay && ax >= az)
        return x > 0 ? 0 : 1;
    if (ay >= az)
        return y > 0 ? 2 : 3;
    return z > 0 ? 4 : 5;
};
/** `raw` is the noise ground (planet.ts's `sampleRaw`) and `OUT` what it writes; returns the finished ground's sampler. */
function finishOver(raw, OUT) {
    /** The coarse height at a grid corner (no fine octave: a plane has no small hills on it), kept per world. */
    function fCorner(w, face, i, j, d, fp) {
        const coarse = Math.max(fp, d * 0.6);
        let map = null;
        let key = 0;
        if (coarse === d * 0.6) {
            let kept = F_CACHE.get(w);
            if (kept === undefined)
                F_CACHE.set(w, (kept = new Map()));
            if (kept.size > 400000)
                kept.clear();
            key = (face * 8192 + (i + 4096)) * 8192 + (j + 4096) + d;
            const got = kept.get(key);
            if (got !== undefined)
                return got;
            map = kept;
        }
        const [m, a, b] = F_AX[face];
        const s = face % 2 === 0 ? 1 : -1;
        F_P[m] = s;
        F_P[a] = i * d * s;
        F_P[b] = j * d * s;
        const l = Math.hypot(F_P[0], F_P[1], F_P[2]);
        const h = raw(w, F_P[0] / l, F_P[1] / l, F_P[2] / l, coarse, false);
        if (map !== null)
            map.set(key, h);
        return h;
    }
    /** Writes R[0] height, R[1..3] its slope (3D, along the sphere) for a (u, v)-plane slope at point p on face. */
    const G = [0, 0, 0];
    function fToSphere(R, face, x, y, z, h, dhdu, dhdv) {
        const [m, a, b] = F_AX[face];
        const pm = m === 0 ? x : m === 1 ? y : z;
        const u = (a === 0 ? x : a === 1 ? y : z) / pm;
        const v = (b === 0 ? x : b === 1 ? y : z) / pm;
        G[0] = 0;
        G[1] = 0;
        G[2] = 0;
        G[a] += dhdu / pm;
        G[m] -= (dhdu * u) / pm;
        G[b] += dhdv / pm;
        G[m] -= (dhdv * v) / pm;
        const out = G[0] * x + G[1] * y + G[2] * z;
        R[0] = h;
        R[1] = G[0] - out * x;
        R[2] = G[1] - out * y;
        R[3] = G[2] - out * z;
    }
    const F_FACET = new Float64Array(4);
    const F_COARSE = new Float64Array(4);
    const F_STAMP = new Float64Array(4);
    /** Flat tilted planes: two triangles a grid square, the height read off the plane through its corners. */
    function fFacet(w, x, y, z, fp, d) {
        const face = fFace(x, y, z);
        const [m, a, b] = F_AX[face];
        const pm = m === 0 ? x : m === 1 ? y : z;
        const gu = (a === 0 ? x : a === 1 ? y : z) / pm / d;
        const gv = (b === 0 ? x : b === 1 ? y : z) / pm / d;
        const i = Math.floor(gu);
        const j = Math.floor(gv);
        const fu = gu - i;
        const fv = gv - j;
        if (fu + fv < 1) {
            const h00 = fCorner(w, face, i, j, d, fp);
            const h10 = fCorner(w, face, i + 1, j, d, fp);
            const h01 = fCorner(w, face, i, j + 1, d, fp);
            fToSphere(F_FACET, face, x, y, z, h00 + (h10 - h00) * fu + (h01 - h00) * fv, (h10 - h00) / d, (h01 - h00) / d);
        }
        else {
            const h11 = fCorner(w, face, i + 1, j + 1, d, fp);
            const h01 = fCorner(w, face, i, j + 1, d, fp);
            const h10 = fCorner(w, face, i + 1, j, d, fp);
            fToSphere(F_FACET, face, x, y, z, h11 + (h01 - h11) * (1 - fu) + (h10 - h11) * (1 - fv), (h11 - h01) / d, (h11 - h10) / d);
        }
    }
    /** The ground smoothed: the fine octaves dropped. */
    function fCoarse(w, x, y, z, fp, d) {
        const h = raw(w, x, y, z, Math.max(fp, d * 0.6), true);
        F_COARSE[0] = h;
        F_COARSE[1] = OUT[1];
        F_COARSE[2] = OUT[2];
        F_COARSE[3] = OUT[3];
    }
    /** Finer planes inside the big ones, level by level, each arriving as the footprint falls below its own size. */
    const DT_OUT = new Float64Array(4);
    function fDetail(w, x, y, z, h, g1, g2, g3, t, fp) {
        let hf = h;
        let f1 = g1;
        let f2 = g2;
        let f3 = g3;
        let size = FACET_D;
        for (let level = 0; level < LEVELS; level += 1) {
            size /= SPLIT;
            const k = (1 - smooth(LOD_A * size, LOD_B * size, fp)) * t;
            if (k <= 0)
                break;
            fFacet(w, x, y, z, fp, size);
            hf += (F_FACET[0] - hf) * k;
            f1 += (F_FACET[1] - f1) * k;
            f2 += (F_FACET[2] - f2) * k;
            f3 += (F_FACET[3] - f3) * k;
        }
        DT_OUT[0] = hf;
        DT_OUT[1] = f1;
        DT_OUT[2] = f2;
        DT_OUT[3] = f3;
    }
    const B_CELLS = new WeakMap();
    const B_P = [0, 0, 0];
    function bCell(w, ti, type, C, share, face, i, j) {
        let map = B_CELLS.get(w);
        if (map === undefined)
            B_CELLS.set(w, (map = new Map()));
        const key = ((ti * 6 + face) * 65536 + (i + 32768)) * 65536 + (j + 32768);
        const got = map.get(key);
        if (got !== undefined)
            return got;
        let out = null;
        const seed = (w.seed | 0) + ti * 977;
        const cu = (i + 0.35 + 0.3 * fHash(seed + 11, i, j)) * C;
        const cv = (j + 0.35 + 0.3 * fHash(seed + 23, i, j)) * C;
        const [m, a, b] = F_AX[face];
        const s = face % 2 === 0 ? 1 : -1;
        B_P[m] = s;
        B_P[a] = cu * s;
        B_P[b] = cv * s;
        const l = Math.hypot(B_P[0], B_P[1], B_P[2]);
        const x = B_P[0] / l;
        const y = B_P[1] / l;
        const z = B_P[2] / l;
        // The weight layer: low-frequency noise, so brushes come in fields and gaps.
        const layer = 0.5 + 0.5 * (0, noise_1.snoise)(w.hillNoise, x * 2.6 + ti * 5.1, y * 2.6 - ti * 3.7, z * 2.6 + 1.3, false);
        if (fHash(seed + 5, i, j) < share * smooth(GROW.layerFrom, GROW.layerTo, layer)) {
            const hc = raw(w, x, y, z, C * 0.4, true);
            const sc = Math.hypot(OUT[1], OUT[2], OUT[3]);
            let ok = !w.hasSea || hc > 0.08;
            ok = ok && sc > GROW.rise[type];
            if (type === 'crag')
                ok = ok && (sc > 0.9 || hc > 0.9);
            else if (type === 'mesa')
                ok = ok && sc > 0.35 && sc < 3.5;
            else if (type === 'canyon')
                ok = ok && sc > 0.3 && sc < 4 && hc > 0.15;
            if (ok) {
                const r = fHash(seed + 37, i, j);
                out = {
                    cu,
                    cv,
                    hc,
                    R: C * (type === 'canyon' ? 0.3 : type === 'crag' ? 0.26 + 0.08 * r : type === 'mesa' ? 0.26 + 0.08 * r : 0.17 + 0.1 * r),
                    n: type === 'crater' ? 9 : type === 'mesa' ? 6 + ((r * 3) | 0) : 5 + ((r * 3) | 0),
                    turn: fHash(seed + 41, i, j) * Math.PI * 2,
                    lean: (fHash(seed + 43, i, j) - 0.5) * 0.5,
                    ph: fHash(seed + 47, i, j) * 6.2832,
                    ph2: fHash(seed + 51, i, j) * 6.2832,
                    vary: 1 - GROW.vary * fHash(seed + 53, i, j),
                };
            }
        }
        map.set(key, out);
        return out;
    }
    /** The polygon's distance (1 on its edge) of an offset (du, dv) from a brush's middle, its outline broken. */
    const bPoly = (B, du0, dv0) => {
        const k0 = GROW.warp * B.R;
        const a = du0 / B.R;
        const b = dv0 / B.R;
        const du = du0 + k0 * (Math.sin(b * 3.1 + B.ph) * 0.6 + Math.sin(b * 7.9 + a * 2.3 + B.ph2) * 0.3 + Math.sin(a * 17.3 - b * 11.1 + B.ph) * 0.12);
        const dv = dv0 + k0 * (Math.sin(a * 3.7 + B.ph2) * 0.6 + Math.sin(a * 8.3 - b * 2.9 + B.ph) * 0.3 + Math.sin(b * 16.1 + a * 12.7 + B.ph2) * 0.12);
        let most = -Infinity;
        for (let k = 0; k < B.n; k += 1) {
            const t = B.turn + (k / B.n) * Math.PI * 2;
            const d = du * Math.cos(t) + dv * Math.sin(t);
            if (d > most)
                most = d;
        }
        return most / (B.R * Math.cos(Math.PI / B.n));
    };
    /** A brush's profile at an offset: crag 0..1 (apex 1), mesa 0..1, crater (bowl -1 .. rim +0.45), canyon (floor -1). */
    function bProfile(type, B, du, dv) {
        if (type === 'crag' || type === 'mesa') {
            const p = bPoly(B, du - (type === 'crag' ? B.lean * B.R * 0.4 : 0), dv + (type === 'crag' ? B.lean * B.R * 0.3 : 0));
            const skirt = GROW.skirt * (1 - smooth(0.85, GROW.skirtTo, p));
            // A worn top: the highest part pulled down by a slow wave, so it is a ragged crest, never a point or a flat lid.
            const wear = GROW.erode * (0.5 + 0.5 * Math.sin((du / B.R) * 5.3 + (dv / B.R) * 4.1 + B.ph));
            if (type === 'crag') {
                const v = p >= 1 ? 0 : 1 - p;
                const worn = v - wear * v * v;
                return worn > skirt ? worn : skirt;
            }
            const v = 1 - smooth(0.82, 1, p) * 0.55 - smooth(1.1, 1.3, p) * 0.45;
            const worn = v - wear * 0.35 * smooth(0, 0.8, 1 - p);
            return worn > skirt ? worn : skirt;
        }
        if (type === 'crater') {
            const p = bPoly(B, du, dv);
            const bowl = -(1 - smooth(0.42, 0.9, p));
            const rim = p < 1 ? 0.45 * smooth(0.75, 1, p) : 0.45 * (1 - smooth(1, 1.45, p));
            return bowl + rim;
        }
        // Canyon: a cut along a line through the middle, its walls in two steps, its ends tapered, through a low table.
        const ct = Math.cos(B.turn);
        const st = Math.sin(B.turn);
        const along = du * ct + dv * st;
        const across = Math.abs(-du * st + dv * ct);
        const L = B.R * 1.15;
        const Wd = B.R * 0.32;
        const end = 1 - smooth(0.75, 1, Math.abs(along) / L);
        const table = 0.25 * (1 - smooth(1.2 * Wd, 3 * Wd, across));
        return table * (0.5 * smooth(0.9 * Wd, Wd, across) + 0.5 * smooth(0.42 * Wd, 0.5 * Wd, across)) * end;
    }
    const B_OUT = new Float64Array(4);
    /** Every brush over the point, in order, onto height h with slope (g1, g2, g3): writes B_OUT. */
    function fBrushes(w, x, y, z, h, g1, g2, g3, footprint) {
        exports.BRUSH_ROCK[0] = 0;
        let rockMost = 0;
        B_OUT[0] = h;
        B_OUT[1] = g1;
        B_OUT[2] = g2;
        B_OUT[3] = g3;
        const types = B_TYPES[w.kind];
        if (!types)
            return;
        const face = fFace(x, y, z);
        const [m, a, b] = F_AX[face];
        const pm = m === 0 ? x : m === 1 ? y : z;
        const u = (a === 0 ? x : a === 1 ? y : z) / pm;
        const v = (b === 0 ? x : b === 1 ? y : z) / pm;
        for (let ti = 0; ti < types.length; ti += 1) {
            const [type, C, share, A0] = types[ti];
            const B = bCell(w, ti, type, C, share, face, Math.floor(u / C), Math.floor(v / C));
            if (B === null)
                continue;
            const du = u - B.cu;
            const dv = v - B.cv;
            if (Math.abs(du) > B.R * 1.6 || Math.abs(dv) > B.R * 1.6)
                continue;
            const pr = bProfile(type, B, du, dv);
            if (pr === 0 && type !== 'mesa')
                continue;
            const e = B.R * 0.004;
            const pu = (bProfile(type, B, du + e, dv) - pr) / e;
            const pv = (bProfile(type, B, du, dv + e) - pr) / e;
            // Gone from orbit: faded out as the ground is sampled coarser than a part of the brush (the land keeps its tones).
            const fade = 1 - smooth(0.15 * B.R, 0.35 * B.R, footprint);
            if (fade <= 0)
                continue;
            // A canyon or a crater never cuts below the shore (its floor would fill as sea).
            const A = (type === 'crater' ? Math.min(A0, Math.max(0, B.hc - 0.08)) : A0) * fade * B.vary;
            const rock = (type === 'crag' ? smooth(0.02, 0.1, pr) : type === 'mesa' ? smooth(0.15, 0.3, pr) : smooth(0.08, 0.18, Math.abs(pr))) * fade;
            if (rock > rockMost) {
                rockMost = rock;
                exports.BRUSH_ROCK[0] = rock;
            }
            if (type === 'mesa') {
                if (pr <= 0)
                    continue;
                // A flat top at the middle's height plus A (sheer walls), the ledge at part of it.
                const top = B.hc + A;
                const hh = B_OUT[0];
                if (top <= hh)
                    continue;
                const k = pr;
                fToSphere(F_STAMP, face, x, y, z, 0, (top - hh) * pu, (top - hh) * pv);
                B_OUT[0] = hh + (top - hh) * k;
                B_OUT[1] = B_OUT[1] * (1 - k) + F_STAMP[1];
                B_OUT[2] = B_OUT[2] * (1 - k) + F_STAMP[2];
                B_OUT[3] = B_OUT[3] * (1 - k) + F_STAMP[3];
            }
            else {
                fToSphere(F_STAMP, face, x, y, z, 0, A * pu, A * pv);
                B_OUT[0] += A * pr;
                B_OUT[1] += F_STAMP[1];
                B_OUT[2] += F_STAMP[2];
                B_OUT[3] += F_STAMP[3];
            }
        }
    }
    /** The finished ground: gentle ground keeps its height with calm light; steep or high ground is planes; then brushes. */
    return (w, x, y, z, footprint, withSlope = true) => {
        // (Kept only where the calm slope's second read will want them back.)
        const reuse = footprint < D * CALM * 0.6;
        if (reuse) {
            exports.REUSE[0] = 1;
            exports.REUSE[1] += 1;
        }
        const h = raw(w, x, y, z, footprint, true);
        exports.REUSE[0] = 0;
        const g1 = OUT[1];
        const g2 = OUT[2];
        const g3 = OUT[3];
        exports.RAW[0] = g1;
        exports.RAW[1] = g2;
        exports.RAW[2] = g3;
        // (A SALT world has its own shape whole: no planes, no brushes on its steps.)
        const land = w.hasSea ? smooth(0, 0.015, h) : w.kind === 'salt' ? 0 : 1;
        if (land <= 0)
            return h;
        // (The plate's edge at THIS point, which biome.ts reads for lava: every read below would leave another point's.)
        const edge = OUT[4];
        const meeting = OUT[5];
        const lift = OUT[6];
        // Speed (same numbers): a tile sampled this coarse reads nothing finer for its calm slope, so the first read serves.
        if (footprint >= D * CALM * 0.6) {
            F_COARSE[0] = h;
            F_COARSE[1] = g1;
            F_COARSE[2] = g2;
            F_COARSE[3] = g3;
        }
        else {
            exports.REUSE[0] = reuse ? 2 : 0;
            fCoarse(w, x, y, z, footprint, D * CALM);
            exports.REUSE[0] = 0;
        }
        const steep = Math.hypot(g1, g2, g3);
        const tS = smooth(STEEP_FROM, STEEP_FULL, steep);
        const tH = smooth(HIGH_FROM, HIGH_FULL, h);
        // (No flat planes on a DROWNED world: a stack narrower than a plane would be cut to a pyramid. Nor on a SHATTERED one: on walls as tall as theirs a plane's corners lie kilometres off the ground, and it jumped as you came down.)
        const t = (0, reefs_1.onRim)(w) || w.kind === 'drowned' || w.kind === 'shattered' ? 0 : tS > tH ? tS : tH;
        if (t > 0) {
            fFacet(w, x, y, z, footprint, FACET_D);
            fDetail(w, x, y, z, h + (F_FACET[0] - h) * t, F_COARSE[1] + (F_FACET[1] - F_COARSE[1]) * t, F_COARSE[2] + (F_FACET[2] - F_COARSE[2]) * t, F_COARSE[3] + (F_FACET[3] - F_COARSE[3]) * t, t, footprint);
        }
        else {
            // (Gentle low ground: no plane shows on it.)
            DT_OUT[0] = h;
            DT_OUT[1] = F_COARSE[1];
            DT_OUT[2] = F_COARSE[2];
            DT_OUT[3] = F_COARSE[3];
        }
        fBrushes(w, x, y, z, DT_OUT[0], DT_OUT[1], DT_OUT[2], DT_OUT[3], footprint);
        const out = h + (B_OUT[0] - h) * land;
        OUT[0] = out;
        OUT[4] = edge;
        OUT[5] = meeting;
        OUT[6] = lift;
        if (withSlope) {
            OUT[1] = g1 + (B_OUT[1] - g1) * land;
            OUT[2] = g2 + (B_OUT[2] - g2) * land;
            OUT[3] = g3 + (B_OUT[3] - g3) * land;
        }
        return out;
    };
}
