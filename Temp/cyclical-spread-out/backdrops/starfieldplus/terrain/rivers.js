"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.DISP = exports.MZ = exports.MY = exports.MX = exports.WET_EYE = exports.WET_ICE = exports.WET_MOST = exports.WET_MEAN = exports.rainOf = exports.makeRiverOut = exports.DIRS = exports.MEANDER_FRAY = exports.MEANDER_FINE = exports.MEANDER_OCTAVES = exports.MEANDER_BEND = exports.MEANDER_STEP = exports.MEANDER_CELLS = exports.VALLEY = exports.CARVE_K = exports.CARVE_MAX = exports.LINE_HALF = exports.LINE_SHOW = exports.LINE_W = exports.LINE_FP = exports.LAKE_DEPTH = exports.RIVER_WIDTH = exports.RIVER_SHOW = exports.RIVER_N = void 0;
exports.makeRivers = makeRivers;
exports.riverSteps = riverSteps;
exports.bakeRiversSome = bakeRiversSome;
exports.meander = meander;
exports.cellAt = cellAt;
exports.riverAt = riverAt;
exports.nbrOf = nbrOf;
/**
 * TERRAIN's rivers and lakes (SPEC-starfield-terrain.md, "Rivers"; R1206-09 T5), as pure functions of a world: no drawing, no
 * pixels. mapgen4's IDEA (priority-flood the land so no water is trapped, send every cell's water to its lowest neighbour,
 * add the rain up from the highest cells down), our own code, on a coarse cube-sphere grid of 6 x RIVER_N x RIVER_N cells.
 *
 *   makeRivers(w)              the grid, nothing baked (no height read yet)
 *   bakeRiversSome(net, ms)    the bake in slices of at most `ms`: heights and rain, the flood, the flow; true when done
 *   riverAt(net, x, y, z, fp, out)   at a unit point seen with footprint `fp` (radians): the river, its flow and width, the
 *                              lake and its level, how far to carve the ground into a valley
 *
 * The bake, in order:
 *   1 each cell's height (`sample` at the cell's own footprint) and its rain (`climateAt`'s wetness, squared, weighted by
 *     the cell's share of the sphere), and its eight neighbours (across a cube face's edge too: the point past the edge is
 *     mapped back to the face it lies on, so the grid has no seam);
 *   2 PRIORITY FLOOD from the sea (the cells under height 0; a world with no sea has dry basins, and a world with none even
 *     of those starts from its lowest 1%): the lowest unvisited cell next to what is done is taken first, its level is
 *     max(its ground, the level it was reached from), and the cell it was reached from is its way DOWN. So every pit is
 *     filled to its spill, and following the ways down always ends at a root: no loop, no pit, by construction. Flats
 *     drain along the order the flood reached them (the "tiny slope" without needing one);
 *   3 LAKES: land under its filled level by more than LAKE_DEPTH. One basin has one level (the flood gives it), so a lake
 *     is flat;
 *   4 FLOW: each cell's rain added to its way down, highest level first (reverse flood order: a cell is always after its
 *     way down in the order), so flow never falls going downstream.
 *
 * At a point: the channels are the segments between a cell and its way down, widening as sqrt(flow) (the flow along a
 * segment grows from its own to its mouth's, late, so a river's width never steps at a cell). The point is first moved by
 * a meander noise (octaves of wavelength 6 cells and finer, each shown only while it spans two footprints, fading out over
 * the next doubling), so no channel is grid-straight and a closer view adds bends rather than changing the old ones. A
 * channel thinner than a footprint is gone, and one thinner than two is partly there: from orbit only the great rivers
 * show. Worlds with rain: temperate, ocean, ice (frozen: still reported, the caller draws the ice), desert (few: little
 * rain). None on airless, volcanic, metal, gas, anomaly.
 *
 * One thread, no allocation per lookup (module scratch only); the world and the net's inputs are never written.
 */
const biome_1 = require("./biome");
const water_1 = require("./grown/water");
const noise_1 = require("./noise");
const planet_1 = require("./planet");
const tiles_1 = require("./tiles");
/** Cells along one side of a cube face. */
exports.RIVER_N = 96;
/** The flow (in cells of full rain) where a channel begins: it fades in from half of this. */
exports.RIVER_SHOW = 6;
/** A river's width, radians, is RIVER_WIDTH * sqrt(flow): the great rivers (a few hundred cells of rain) are about 0.005 across (~35 km on an Earth-sized world: wide, so they read from the air; the API run's 5e-4 made them ~70 km, a sea close in; TERRAIN T5). */
exports.RIVER_WIDTH = 2.5e-4;
/** A lake is land under its filled level by more than this (height units; 1 is about 7.6 km on an Earth-sized world). */
exports.LAKE_DEPTH = 0.01;
/** How far a lake's shore wanders at each scale (its mask's change there, times the scale). */
const SHORE = 12;
/**
 * Close in, the small rivers as thin lines (TERRAIN T5, coordinator-1206: "the tributaries should read as thin winding lines
 * over land, reaching inland"): under LINE_FP (fading in over a factor of two, so nothing pops) a channel is drawn at least
 * LINE_W footprints wide, and channels from LINE_SHOW cells of flow show (fading in from LINE_HALF). The great rivers keep
 * their real width; from orbit nothing changes.
 */
exports.LINE_FP = 4e-3;
exports.LINE_W = 3;
exports.LINE_SHOW = 0.5;
exports.LINE_HALF = 0.15;
/** The deepest a valley is carved (height units), and how fast it deepens with sqrt(flow). */
exports.CARVE_MAX = 0.03;
exports.CARVE_K = 0.0025;
/** A valley is this many river half-widths from the river's middle to its rim. */
exports.VALLEY = 5;
/** The meander: the first wavelength in cells, each octave this much finer and (by its wavelength) this much bendy. */
exports.MEANDER_CELLS = 6;
exports.MEANDER_STEP = 2.1;
exports.MEANDER_BEND = 0.12;
exports.MEANDER_OCTAVES = 11;
/** ...and from this octave on (a river's own width across and finer) bendier: its banks' coves and bars, close up (T7). */
exports.MEANDER_FINE = 4;
exports.MEANDER_FRAY = 0.18;
const KINDS_WITH_RIVERS = ['temperate', 'ocean', 'ice', 'desert', 'eye'];
/** The eight neighbours' offsets in cells (i, j). */
exports.DIRS = [-1, -1, 0, -1, 1, -1, -1, 0, 1, 0, -1, 1, 0, 1, 1, 1];
const makeRiverOut = () => ({ river: 0, flow: 0, width: 0, lake: 0, level: 0, carve: 0 });
exports.makeRiverOut = makeRiverOut;
const NP = new Float64Array(3);
const now = () => (typeof performance !== 'undefined' ? performance.now() : Date.now());
const smooth = (e0, e1, x) => {
    const t = Math.min(1, Math.max(0, (x - e0) / (e1 - e0)));
    return t * t * (3 - 2 * t);
};
/**
 * A cell's rain (cells of full rain) from its wetness 0 to 1. A world's own mean wetness over its land then scales all its
 * rain (WET_MEAN): a world that is dry on the whole has few rivers whatever its few wet pockets.
 */
const rainOf = (wet) => 3 * wet * wet;
exports.rainOf = rainOf;
/** The mean land wetness at which rain is as rainOf says; the scale is (mean / this) squared, at most WET_MOST. */
exports.WET_MEAN = 0.35;
exports.WET_MOST = 2;
/** An ice world keeps at least this scale: its rivers are frozen but still there to report. */
exports.WET_ICE = 2;
/** ...and an EYE world's: nearly all its rain falls in the one ring, so its land's mean says little of its rivers. */
exports.WET_EYE = 1.6;
/** The cell (face, i, j) -> index. */
const cellOf = (n, face, i, j) => (face * n + j) * n + i;
function makeRivers(w) {
    const steps = riverSteps(w);
    for (;;) {
        const step = steps.next();
        if (step.done === true)
            return step.value;
    }
}
/** T7 SPEED: `makeRivers` a face a step, for a world made a slice a frame. */
function* riverSteps(w) {
    const n = exports.RIVER_N;
    const cells = 6 * n * n;
    const P = new Float64Array(cells * 3);
    const area = new Float64Array(cells);
    const fp = new Float64Array(cells);
    const step = 2 / n;
    let total = 0;
    for (let face = 0; face < 6; face += 1) {
        for (let j = 0; j < n; j += 1) {
            for (let i = 0; i < n; i += 1) {
                const c = cellOf(n, face, i, j);
                const a = -1 + (i + 0.5) * step;
                const b = -1 + (j + 0.5) * step;
                (0, tiles_1.facePoint)(face, a, b, NP);
                P[c * 3] = NP[0];
                P[c * 3 + 1] = NP[1];
                P[c * 3 + 2] = NP[2];
                const s = 1 + a * a + b * b;
                area[c] = 1 / (s * Math.sqrt(s));
                fp[c] = step / Math.sqrt(s);
                total += area[c];
            }
        }
        yield;
    }
    const mean = total / cells;
    for (let c = 0; c < cells; c += 1)
        area[c] /= mean;
    const active = KINDS_WITH_RIVERS.includes(w.kind);
    return {
        world: w,
        n,
        cells,
        active,
        baked: !active,
        phase: active ? 0 : 3,
        cursor: 0,
        P,
        area,
        fp,
        nbr: new Int32Array(cells * 8).fill(-1),
        height: new Float64Array(cells),
        filled: new Float64Array(cells),
        rain: new Float64Array(cells),
        down: new Int32Array(cells).fill(-2),
        flow: new Float64Array(cells),
        lake: new Uint8Array(cells),
        tEnd: new Float32Array(cells).fill(1),
        order: new Int32Array(cells),
        orderN: 0,
        heap: new Int32Array(cells),
        heapN: 0,
        seq: new Int32Array(cells),
        seqN: 0,
        over: new Float32Array(w.grown ? cells : 0),
        away: new Uint8Array(w.grown ? cells : 0),
        fed: new Float32Array(w.grown ? cells : 0),
        maxFlow: 0,
        land: 0,
        wetSum: 0,
        noise: (0, noise_1.makeNoise)((0, noise_1.hash32)(w.seed, 0x7a1b3)),
    };
}
/* ------------------------------------------------------------------ the queue */
const before = (net, a, b) => {
    const fa = net.filled[a];
    const fb = net.filled[b];
    return fa < fb || (fa === fb && net.seq[a] < net.seq[b]);
};
function push(net, c) {
    net.seq[c] = net.seqN;
    net.seqN += 1;
    const h = net.heap;
    let k = net.heapN;
    net.heapN += 1;
    while (k > 0) {
        const p = (k - 1) >> 1;
        if (!before(net, c, h[p]))
            break;
        h[k] = h[p];
        k = p;
    }
    h[k] = c;
}
function pop(net) {
    const h = net.heap;
    const top = h[0];
    net.heapN -= 1;
    const last = h[net.heapN];
    const size = net.heapN;
    let k = 0;
    for (;;) {
        let child = 2 * k + 1;
        if (child >= size)
            break;
        if (child + 1 < size && before(net, h[child + 1], h[child]))
            child += 1;
        if (!before(net, h[child], last))
            break;
        h[k] = h[child];
        k = child;
    }
    if (size > 0)
        h[k] = last;
    return top;
}
/* ------------------------------------------------------------------ the bake */
/** One slice of the bake, at most `ms` long (a slice always does some work). True when the whole bake is done. */
function bakeRiversSome(net, ms) {
    if (net.baked)
        return true;
    const w = net.world;
    const n = net.n;
    const cells = net.cells;
    const stop = now() + ms;
    if (net.phase === 0) {
        const step = 2 / n;
        const P = net.P;
        while (net.cursor < cells) {
            const c = net.cursor;
            const x = P[c * 3];
            const y = P[c * 3 + 1];
            const z = P[c * 3 + 2];
            const h = (0, planet_1.sampleBare)(w, x, y, z, net.fp[c], false);
            net.height[c] = h;
            if (h >= 0) {
                (0, biome_1.climateAt)(w, x, y, z, h);
                net.rain[c] = (0, exports.rainOf)(biome_1.CLIMATE[1]) * net.area[c];
                net.land += 1;
                net.wetSum += biome_1.CLIMATE[1];
            }
            // The neighbours: the point one cell over, mapped back to the face it lies on.
            const face = Math.floor(c / (n * n));
            const i = c % n;
            const j = ((c / n) | 0) % n;
            const a = -1 + (i + 0.5) * step;
            const b = -1 + (j + 0.5) * step;
            for (let d = 0; d < 8; d += 1) {
                (0, tiles_1.facePoint)(face, a + exports.DIRS[d * 2] * step, b + exports.DIRS[d * 2 + 1] * step, NP);
                (0, tiles_1.faceOf)(NP[0], NP[1], NP[2]);
                const ni = Math.min(n - 1, Math.max(0, Math.floor((tiles_1.FA[1] + 1) / step)));
                const nj = Math.min(n - 1, Math.max(0, Math.floor((tiles_1.FA[2] + 1) / step)));
                const to = cellOf(n, tiles_1.FA[0], ni, nj);
                net.nbr[c * 8 + d] = to === c ? -1 : to;
            }
            net.cursor += 1;
            if ((net.cursor & 127) === 0 && now() >= stop)
                return false;
        }
        const mean = net.land > 0 ? net.wetSum / net.land : 0;
        const scale = Math.min(exports.WET_MOST, Math.max(w.kind === 'ice' ? exports.WET_ICE : w.kind === 'eye' ? exports.WET_EYE : 0, (mean / exports.WET_MEAN) * (mean / exports.WET_MEAN)));
        for (let c = 0; c < cells; c += 1)
            net.rain[c] *= scale;
        seed(net);
        net.phase = 1;
        net.cursor = 0;
    }
    if (net.phase === 1) {
        let count = 0;
        while (net.heapN > 0) {
            const c = pop(net);
            net.order[net.orderN] = c;
            net.orderN += 1;
            const lc = net.filled[c];
            for (let d = 0; d < 8; d += 1) {
                const to = net.nbr[c * 8 + d];
                if (to < 0 || net.down[to] !== -2)
                    continue;
                net.down[to] = c;
                const g = net.height[to];
                net.filled[to] = g > lc ? g : lc;
                push(net, to);
            }
            count += 1;
            if ((count & 255) === 0 && now() >= stop)
                return false;
        }
        // Lakes, and where each segment's land ends.
        for (let c = 0; c < cells; c += 1) {
            const h = net.height[c];
            net.lake[c] = h >= 0 && net.filled[c] - h > exports.LAKE_DEPTH ? 1 : 0;
            const d = net.down[c];
            if (d >= 0 && h >= 0 && net.height[d] < 0)
                net.tEnd[c] = Math.min(1, Math.max(0.15, h / (h - net.height[d])));
        }
        for (let c = 0; c < cells; c += 1)
            net.flow[c] = net.rain[c];
        net.phase = 2;
        net.cursor = net.orderN - 1;
    }
    if (net.phase === 2) {
        let count = 0;
        while (net.cursor >= 0) {
            const c = net.order[net.cursor];
            const d = net.down[c];
            if (d >= 0)
                net.flow[d] += net.flow[c];
            net.cursor -= 1;
            count += 1;
            if ((count & 1023) === 0 && now() >= stop)
                return false;
        }
        let most = 0;
        for (let c = 0; c < cells; c += 1)
            if (net.height[c] >= 0 && net.flow[c] > most)
                most = net.flow[c];
        net.maxFlow = most;
        if (w.grown)
            (0, water_1.waterNet)(net);
        net.phase = 3;
        net.baked = true;
    }
    return net.baked;
}
/** The roots: every cell under sea level (the sea, or a dry world's basins); with none, the lowest 1%. */
function seed(net) {
    const cells = net.cells;
    let low = 0;
    for (let c = 0; c < cells; c += 1)
        if (net.height[c] < 0)
            low += 1;
    const few = low < cells * 0.01;
    let limit = 0;
    if (few)
        limit = net.height.slice().sort()[Math.floor(cells * 0.01)];
    for (let c = 0; c < cells; c += 1) {
        if (few ? net.height[c] <= limit : net.height[c] < 0) {
            net.down[c] = -1;
            net.filled[c] = net.height[c];
            push(net, c);
        }
    }
}
/* ------------------------------------------------------------------ at a point */
exports.MX = [0.0, 31.7, -17.3];
exports.MY = [13.1, -5.9, 47.3];
exports.MZ = [-29.9, 8.3, 21.1];
/** The last `meander` (riverAt leaves its own here: tiles.ts reads the small streams at the same moved point). */
exports.DISP = new Float64Array(3);
/**
 * The meander: a displacement of the point (tangent to the sphere) from octaves each shown while it spans two footprints.
 * Into DISP.
 */
function meander(net, x, y, z, fp) {
    const cell = 2 / net.n;
    let lambda = exports.MEANDER_CELLS * cell;
    let dx = 0;
    let dy = 0;
    let dz = 0;
    for (let k = 0; k < exports.MEANDER_OCTAVES && lambda > fp; k += 1) {
        const fade = Math.min(1, Math.max(0, 2 * (1 - fp / lambda)));
        const f = 1 / lambda;
        const amp = (k < exports.MEANDER_FINE ? exports.MEANDER_BEND : exports.MEANDER_FRAY) * lambda * fade;
        const o = k * 7.37;
        dx += amp * (0, noise_1.snoise)(net.noise, x * f + exports.MX[0] + o, y * f + exports.MX[1], z * f + exports.MX[2]);
        dy += amp * (0, noise_1.snoise)(net.noise, x * f + exports.MY[0], y * f + exports.MY[1] + o, z * f + exports.MY[2]);
        dz += amp * (0, noise_1.snoise)(net.noise, x * f + exports.MZ[0], y * f + exports.MZ[1], z * f + exports.MZ[2] + o);
        lambda /= exports.MEANDER_STEP;
    }
    const radial = dx * x + dy * y + dz * z;
    exports.DISP[0] = dx - radial * x;
    exports.DISP[1] = dy - radial * y;
    exports.DISP[2] = dz - radial * z;
}
/** The cell a point is in (clamped to its face). */
function cellAt(net, x, y, z) {
    (0, tiles_1.faceOf)(x, y, z);
    const n = net.n;
    const step = 2 / n;
    const i = Math.min(n - 1, Math.max(0, Math.floor((tiles_1.FA[1] + 1) / step)));
    const j = Math.min(n - 1, Math.max(0, Math.floor((tiles_1.FA[2] + 1) / step)));
    return cellOf(n, tiles_1.FA[0], i, j);
}
/**
 * The rivers and lakes at the unit point (x, y, z), seen with footprint `fp` radians, into `out`:
 *   river  0..1, inside a channel, soft at its banks, 0 for a channel under about a footprint wide
 *   flow   the accumulated rain at the strongest channel there (cells of full rain), 0 off any channel
 *   width  that channel's width, radians (RIVER_WIDTH * sqrt(flow))
 *   lake   0..1, a lake's surface here (the caller meets it with the real ground: `level` against the height)
 *   level  the lake's one surface, in planet.ts height units (0 off a lake)
 *   carve  how far to lower the ground for a valley (height units, 0 or more)
 */
function riverAt(net, x, y, z, fp, out) {
    out.river = 0;
    out.flow = 0;
    out.width = 0;
    out.lake = 0;
    out.level = 0;
    out.carve = 0;
    if (!net.baked || !net.active)
        return;
    // The lake: the nearest cell and its three neighbours toward the point, mask bilinear, a wobble in the shore.
    const n = net.n;
    const step = 2 / n;
    const c0 = cellAt(net, x, y, z);
    const fa = tiles_1.FA[1];
    const fb = tiles_1.FA[2];
    const ci = c0 % n;
    const cj = ((c0 / n) | 0) % n;
    const u = (fa + 1) / step - (ci + 0.5);
    const v = (fb + 1) / step - (cj + 0.5);
    const sx = u < 0 ? -1 : 1;
    const sy = v < 0 ? -1 : 1;
    const au = Math.min(1, Math.abs(u));
    const av = Math.min(1, Math.abs(v));
    const dirX = nbrOf(net, c0, sx, 0);
    const dirY = nbrOf(net, c0, 0, sy);
    const dirXY = nbrOf(net, c0, sx, sy);
    const w00 = (1 - au) * (1 - av);
    const w10 = au * (1 - av);
    const w01 = (1 - au) * av;
    const w11 = au * av;
    const l00 = net.lake[c0];
    const l10 = dirX >= 0 ? net.lake[dirX] : l00;
    const l01 = dirY >= 0 ? net.lake[dirY] : l00;
    const l11 = dirXY >= 0 ? net.lake[dirXY] : l00;
    const mask = l00 * w00 + l10 * w10 + l01 * w01 + l11 * w11;
    if (mask > 0) {
        let wobble = 0.12 * (0, noise_1.snoise)(net.noise, x * 9 + 3.3, y * 9 - 1.9, z * 9 + 6.1);
        // T7: the shore's bays and inlets, finer and finer as it is seen closer (a lake close up was a straight-sided slab).
        if (mask < 1)
            for (let f = 27; f * fp < 0.35 && f < 60000; f *= 2.7)
                wobble += (SHORE / f) * (0, noise_1.snoise)(net.noise, x * f + 3.3, y * f - 1.9, z * f + 6.1);
        // (None of it where the grid's lake begins or ends: a wobble that still moved the shore there was cut off dead straight
        // along the grid's lines, with square corners.)
        out.lake = smooth(0.35, 0.65, mask + wobble * 4 * mask * (1 - mask));
        if (out.lake > 0) {
            // The level of the lake corner with the most weight: one lake, one surface.
            let best = -1;
            let bw = -1;
            if (l00 && w00 > bw) {
                best = c0;
                bw = w00;
            }
            if (l10 && w10 > bw) {
                best = dirX;
                bw = w10;
            }
            if (l01 && w01 > bw) {
                best = dirY;
                bw = w01;
            }
            if (l11 && w11 > bw) {
                best = dirXY;
                bw = w11;
            }
            out.level = best >= 0 ? net.filled[best] : 0;
        }
    }
    // The channels: the point moved by the meander, then the nearest segments of its cell and the eight round it.
    meander(net, x, y, z, fp);
    const qx = x + exports.DISP[0];
    const qy = y + exports.DISP[1];
    const qz = z + exports.DISP[2];
    const c = cellAt(net, qx, qy, qz);
    const half = exports.RIVER_SHOW * 0.5;
    // How far in the thin lines are: 1 under half of LINE_FP, 0 from LINE_FP.
    const low = 1 - smooth(exports.LINE_FP * 0.5, exports.LINE_FP, fp);
    const least = low > 0 ? exports.LINE_HALF : half;
    let river = 0;
    let carve = 0;
    let bestScore = 0;
    let shownFlow = 0;
    let shownWidth = 0;
    for (let k = 0; k < 9; k += 1) {
        const s = k === 0 ? c : net.nbr[c * 8 + k - 1];
        if (s < 0)
            continue;
        const d = net.down[s];
        if (d < 0)
            continue;
        const fd = net.flow[d];
        if (fd < least || net.height[s] < 0)
            continue;
        const ax = net.P[s * 3];
        const ay = net.P[s * 3 + 1];
        const az = net.P[s * 3 + 2];
        const ex = net.P[d * 3] - ax;
        const ey = net.P[d * 3 + 1] - ay;
        const ez = net.P[d * 3 + 2] - az;
        const len2 = ex * ex + ey * ey + ez * ez;
        let t = ((qx - ax) * ex + (qy - ay) * ey + (qz - az) * ez) / len2;
        const end = net.tEnd[s];
        t = t < 0 ? 0 : t > end ? end : t;
        const rx = qx - (ax + t * ex);
        const ry = qy - (ay + t * ey);
        const rz = qz - (az + t * ez);
        const dist = Math.sqrt(rx * rx + ry * ry + rz * rz);
        const fc = net.flow[s];
        const f = fc + (fd - fc) * t * t;
        if (f < least)
            continue;
        const width = exports.RIVER_WIDTH * Math.sqrt(f);
        const hw = width * 0.5;
        const head = smooth(half, exports.RIVER_SHOW, f);
        // Drawn: the real width, or close in at least the thin line's; shown by the real width against the footprint, or
        // close in as a thin line from a lower flow.
        const lw = Math.max(width, exports.LINE_W * fp * low) * 0.5;
        // Close in a footprint soft (half of one from LINE_FP out): a line about a sample wide with a harder edge would jump
        // between neighbouring points as the meander bends it (the seam claim, 3e-6 apart).
        const soft = Math.max(0.3 * lw, 0.5 * fp * (1 + low));
        const thin = low * smooth(exports.LINE_HALF, exports.LINE_SHOW, f);
        const seen = Math.max(head * smooth(fp, 2 * fp, width), thin);
        const edge = 1 - smooth(lw - soft, lw + soft, dist);
        const cover = edge * Math.max(head, thin);
        const r = edge * seen;
        if (r > river) {
            river = r;
            shownFlow = f;
            shownWidth = width;
        }
        if (cover > bestScore) {
            bestScore = cover;
            out.flow = f;
            out.width = width;
        }
        const vhw = exports.VALLEY * hw;
        const depth = Math.min(exports.CARVE_MAX, exports.CARVE_K * Math.sqrt(f)) * head;
        const cv = depth * (1 - smooth(0, vhw, dist)) * smooth(fp, 2 * fp, 2 * vhw);
        if (cv > carve)
            carve = cv;
    }
    // The channel that shows is the one reported; with none showing, the nearest one.
    if (river > 0) {
        out.flow = shownFlow;
        out.width = shownWidth;
    }
    const dry = 1 - out.lake;
    out.river = river * dry;
    out.carve = carve * dry;
}
/** The neighbour of cell `c` in direction (dx, dy) (each -1, 0 or 1; not both 0): the table's index, -1 if none. */
function nbrOf(net, c, dx, dy) {
    for (let d = 0; d < 8; d += 1)
        if (exports.DIRS[d * 2] === dx && exports.DIRS[d * 2 + 1] === dy)
            return net.nbr[c * 8 + d];
    return -1;
}
