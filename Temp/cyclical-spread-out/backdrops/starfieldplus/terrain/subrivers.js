"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.nearChords = exports.MOVED = exports.makeSubOut = exports.SUB_CARVE = exports.SHOW = exports.SUB_MAIN_T = exports.SUB_SHARE = exports.SUB_MAX = exports.SUB_G = exports.SUB_STRIDE = exports.SUB_SEG_MAX = exports.SUB_START = exports.SUB_BRANCH = exports.SUB_LEVELS = void 0;
exports.displace = displace;
exports.subTreeOf = subTreeOf;
exports.streamGround = streamGround;
exports.streamsNear = streamsNear;
exports.streamAt = streamAt;
exports.subriverAt = subriverAt;
exports.subriverMoved = subriverMoved;
/**
 * TERRAIN's small streams underfoot (TERRAIN-API-SUBRIVERS, for T5, R1206-09): a finer network INSIDE the cells of
 * rivers.ts's coarse grid, joined to it, as a pure function of a baked `RiverNet`. Simulation only: no drawing, no pixels.
 *
 *   streamsNear(net, ...), streamAt(...)  how the tiles read them (tiles.ts): the chords near a whole tile gathered once,
 *                                       then each of its samples read against that handful (no cost a tile that shows)
 *   subriverAt(net, x, y, z, fp, out)   at a unit point seen with footprint `fp` (radians): `out` = { river, flow, width,
 *                                       carve }, the same meanings as RiverOut's (makeSubOut() makes one)
 *   subTreeOf(net, s, levels, buf)      the segments of one cell's tree, for the check and for anything that wants to look
 *
 * The method (our own; published ideas only, named here): a DENDRITIC TREE per land cell, grown from the top down in the
 * manner of Horton-Strahler stream orders and of the "river networks by recursive branching" generators (Rosenzweig et al.'s
 * and Genevaux et al.'s hierarchical river drawing are the idea: each finer level is a branch that runs into the next coarser
 * one at an acute angle, so the whole is one tree). Level 0 is the cell's own channel (rivers.ts's segment from P[s] toward
 * P[down[s]]); level 1 has SUB_BRANCH[0] branches that end ON it; each branch has SUB_BRANCH[k] children that end ON it, and
 * so on for SUB_LEVELS levels (each about half to two thirds the length of its parent, and each a chain of three bent chords).
 * Everything of a cell is generated from hash32(world seed, cell index, segment, k): nothing is stored in the net, and the
 * same cell always grows the same tree whatever the footprint (the footprint only chooses how many levels are looked at).
 *
 * FLOW is handed down. A branch's flow along it is mouth * (G + (1 - G) t^2): G of the mouth's flow at its head, all of it at
 * the mouth, never falling downstream. The level-1 branches of a cell share at most SUB_SHARE (0.95) of the cell's own rain (rain[s]; it
 * already carries the cell's share of the sphere), each at most SUB_MAX (under LINE_HALF, where riverAt's own lines begin);
 * a branch's children share at most SUB_SHARE * G of its mouth flow. So whatever joins a parent is at most the parent's flow
 * where it joins (it is at most the parent's head flow), and never reaches LINE_HALF.
 *
 * SPACE. The point is first moved by rivers.ts's own meander (so every bend of a coarse channel is
 * every sub-channel's bend too and they stay joined; `meander` and `DISP` are rivers.ts's own since T7); in that moved space the main channel and every branch are straight
 * chords joined end to end, distances taken along the sphere (the chord's sag below the surface is not counted). A join is
 * exact there. Across a cell's edge nothing is cut: a query looks at the cell of the moved point, its eight neighbours
 * and theirs (the table rivers.ts baked, across cube faces too), and a tree is looked for within REACH (2) cells of its
 * cell's centre.
 *
 * SHOWN. A channel's width is RIVER_WIDTH * sqrt(flow); it shows only once that is over SHOW (0.35) of a footprint and is fully
 * there at twice that (smooth), its valley with it, is drawn at least LINE_W footprints wide, and everything is 0 from LINE_FP up (fading in over its
 * last half), so from orbit nothing changes. A cell's tree fades in with its main channel's flow (LINE_HALF to LINE_SHOW: the
 * same ramp riverAt draws its own thin lines with), so a tree never hangs on a channel riverAt does not draw. None on the
 * sea, on lakes or within three quarters of a cell of them, none on a net that is not active (airless, volcanic, metal, gas)
 * or not yet baked. A small valley: at most a quarter of CARVE_MAX.
 *
 * rivers.ts, tiles.ts and this import each other: nothing of theirs may be READ while the files load (SUB_MAX came out NaN
 * that way once, and no stream was ever drawn).
 *
 * One thread, no allocation per call (module scratch, and a cache of the last trees grown); the net's inputs and the world
 * are never written. The cache is keyed on the net itself and holds trees only as seen from the same net.
 */
const noise_1 = require("./noise");
const rivers_1 = require("./rivers");
const tiles_1 = require("./tiles");
/** Levels of branches finer than the cell's own channel. */
exports.SUB_LEVELS = 4;
/** Children each parent has, per level: level 1 on the cell's channel, then on each branch. */
exports.SUB_BRANCH = [8, 4, 3, 2];
/** The first segment of each level in a tree's list, and the list's end. */
exports.SUB_START = [0, 8, 40, 136, 328];
/** The most segments a tree has. */
exports.SUB_SEG_MAX = 328;
/** Numbers per segment: start xyz, end xyz, level (1..), parent (-1: the cell's channel), t on the parent, mouth flow, length squared. */
exports.SUB_STRIDE = 18;
/** The share of its mouth's flow a branch has at its head. */
exports.SUB_G = 0.7;
/**
 * No flow of any sub-channel reaches this (nine tenths of LINE_HALF, where riverAt's own lines begin). Written out: rivers,
 * tiles and this file import each other, so nothing of theirs may be read while this file loads.
 */
exports.SUB_MAX = 0.135;
/** The most of its parent's flow the children share (a branch: of its mouth; the cell: of its rain). */
exports.SUB_SHARE = 0.95;
/** Branches join the cell's channel within this share of its length (and of the land of it). */
exports.SUB_MAIN_T = 0.5;
/** How far from a cell's centre (in cells) a tree is looked for. */
const REACH = 2;
/** A stream starts to show once its real width is over this many footprints (thin lines LINE_W wide till then), whole at twice that. */
exports.SHOW = 0.35;
/** A valley is at most this many CARVE_MAX. */
exports.SUB_CARVE = 0.25;
const makeSubOut = () => ({ river: 0, flow: 0, width: 0, carve: 0, bank: 0 });
exports.makeSubOut = makeSubOut;
const smooth = (e0, e1, x) => {
    const t = Math.min(1, Math.max(0, (x - e0) / (e1 - e0)));
    return t * t * (3 - 2 * t);
};
/* ------------------------------------------------------------------ the meander (rivers.ts's own) */
/** The moved point of the last `displace`. */
exports.MOVED = new Float64Array(3);
/** The point (x, y, z) moved by the meander, into MOVED (the point rivers.ts's riverAt tests channels at). */
function displace(net, x, y, z, fp) {
    (0, rivers_1.meander)(net, x, y, z, fp);
    exports.MOVED[0] = x + rivers_1.DISP[0];
    exports.MOVED[1] = y + rivers_1.DISP[1];
    exports.MOVED[2] = z + rivers_1.DISP[2];
}
/* ------------------------------------------------------------------ one cell's tree */
const WGT = new Float64Array(8);
/** A number from 0 to 1 for (world seed, cell, segment, purpose): the same whenever asked. */
const rnd = (seed, s, id, k) => (0, noise_1.hash32)(seed, s, id * 8 + k) / 4294967296;
/** The point (unit) and direction (a chord vector) of the last `onSegment`, `kink` and join. */
const PT = new Float64Array(3);
const DR = new Float64Array(3);
/**
 * The point at t (0 to 1) along a segment (three chords: head, V1, V2, mouth) of `buf` at offset `o`, put on the sphere, into
 * PT, and the direction of its chord into DR.
 */
function onSegment(buf, o, t) {
    const i = t >= 1 ? 2 : Math.floor(t * 3);
    const f = t * 3 - i;
    const a = i === 0 ? o : i === 1 ? o + 12 : o + 15;
    const b = i === 0 ? o + 12 : i === 1 ? o + 15 : o + 3;
    const ex = buf[b] - buf[a];
    const ey = buf[b + 1] - buf[a + 1];
    const ez = buf[b + 2] - buf[a + 2];
    const x = buf[a] + f * ex;
    const y = buf[a + 1] + f * ey;
    const z = buf[a + 2] + f * ez;
    const l = Math.sqrt(x * x + y * y + z * z);
    PT[0] = x / l;
    PT[1] = y / l;
    PT[2] = z / l;
    DR[0] = ex;
    DR[1] = ey;
    DR[2] = ez;
}
/** Into PT: the unit point `f` of the way along the chord from the point at buf[a] to the one at buf[b], moved `off` (times the chord's length) across it. */
function kink(buf, a, b, f, off) {
    const ex = buf[b] - buf[a];
    const ey = buf[b + 1] - buf[a + 1];
    const ez = buf[b + 2] - buf[a + 2];
    let x = buf[a] + f * ex;
    let y = buf[a + 1] + f * ey;
    let z = buf[a + 2] + f * ez;
    const l = Math.sqrt(x * x + y * y + z * z);
    x /= l;
    y /= l;
    z /= l;
    // across the chord, along the sphere: the point cross the chord's direction
    let cx = y * ez - z * ey;
    let cy = z * ex - x * ez;
    let cz = x * ey - y * ex;
    const cl = Math.sqrt(cx * cx + cy * cy + cz * cz) || 1;
    const len = Math.sqrt(ex * ex + ey * ey + ez * ez);
    cx = (cx / cl) * off * len;
    cy = (cy / cl) * off * len;
    cz = (cz / cl) * off * len;
    const nx = x + cx;
    const ny = y + cy;
    const nz = z + cz;
    const nl = Math.sqrt(nx * nx + ny * ny + nz * nz);
    PT[0] = nx / nl;
    PT[1] = ny / nl;
    PT[2] = nz / nl;
}
/**
 * Grows cell `s`'s tree, SUB_LEVELS at most `levels` of it, into `buf` (SUB_SEG_MAX * SUB_STRIDE numbers); returns how many
 * segments. The cell must be land with a way down. The first segments are level 1, then level 2 (see SUB_START). A segment
 * is a head (xyz at 0..2), a mouth (3..5: ON its parent, at `t`) and two bends between them (12..14 and 15..17: the thirds of
 * the way, pushed to opposite sides, so a branch is three chords and winds), then: level (6), the parent's index (7; -1: the
 * cell's own channel, P[s] toward P[down[s]], a plain chord), t on the parent (8), mouth flow (9), the three chords' length
 * (10), the head-to-mouth distance squared (11).
 */
function subTreeOf(net, s, levels, buf) {
    const d = net.down[s];
    const P = net.P;
    const seed = net.world.seed;
    const cs = net.fp[s];
    const rain = net.rain[s];
    const tE = Math.min(exports.SUB_MAIN_T, net.tEnd[s]);
    const top = Math.min(exports.SUB_LEVELS, levels);
    let count = 0;
    for (let lv = 1; lv <= top; lv += 1) {
        const first = exports.SUB_START[lv - 1];
        const last = exports.SUB_START[lv];
        const gs = exports.SUB_BRANCH[lv - 1];
        let sum = 0;
        for (let id = first; id < last; id += 1) {
            const rel = id - first;
            const j = rel % gs;
            const gfirst = id - j;
            let pid = -1;
            let plen = 0;
            let pflow = 0;
            if (lv > 1) {
                pid = exports.SUB_START[lv - 2] + Math.floor(rel / gs);
                plen = buf[pid * exports.SUB_STRIDE + 10];
                pflow = buf[pid * exports.SUB_STRIDE + 9];
            }
            // The flow: this child's share of what its parent hands down (weights 0.6 to 1.4).
            if (j === 0) {
                sum = 0;
                for (let k = 0; k < gs; k += 1) {
                    WGT[k] = 0.6 + 0.8 * rnd(seed, s, gfirst + k, 5);
                    sum += WGT[k];
                }
            }
            let flow;
            if (lv === 1)
                flow = Math.min(exports.SUB_MAX, rain * exports.SUB_SHARE * (WGT[j] / sum));
            else
                flow = pflow * exports.SUB_SHARE * exports.SUB_G * (WGT[j] / sum);
            // Where it joins, and the parent's direction there.
            const r0 = rnd(seed, s, id, 0);
            const t = lv === 1 ? tE * (0.06 + 0.88 * ((j + 0.15 + 0.7 * r0) / gs)) : 0.12 + 0.76 * ((j + 0.15 + 0.7 * r0) / gs);
            if (lv === 1) {
                const ax = P[s * 3];
                const ay = P[s * 3 + 1];
                const az = P[s * 3 + 2];
                DR[0] = P[d * 3] - ax;
                DR[1] = P[d * 3 + 1] - ay;
                DR[2] = P[d * 3 + 2] - az;
                const x = ax + t * DR[0];
                const y = ay + t * DR[1];
                const z = az + t * DR[2];
                const l = Math.sqrt(x * x + y * y + z * z);
                PT[0] = x / l;
                PT[1] = y / l;
                PT[2] = z / l;
            }
            else {
                onSegment(buf, pid * exports.SUB_STRIDE, t);
            }
            const jx = PT[0];
            const jy = PT[1];
            const jz = PT[2];
            const ex = DR[0];
            const ey = DR[1];
            const ez = DR[2];
            // across the parent there (along the sphere)
            const rad = ex * jx + ey * jy + ez * jz;
            let tx = ex - rad * jx;
            let ty = ey - rad * jy;
            let tz = ez - rad * jz;
            const tl = Math.sqrt(tx * tx + ty * ty + tz * tz) || 1;
            tx /= tl;
            ty /= tl;
            tz /= tl;
            const px = jy * tz - jz * ty;
            const py = jz * tx - jx * tz;
            const pz = jx * ty - jy * tx;
            // The head: upstream of the join, at an acute angle (35 to 75 degrees), alternating sides.
            const ang = 0.6 + 0.7 * rnd(seed, s, id, 1);
            const side = (j + ((0, noise_1.hash32)(seed, s, id) & 1)) & 1 ? 1 : -1;
            const len = lv === 1 ? cs * (0.25 + 0.3 * rnd(seed, s, id, 2)) : plen * (0.5 + 0.15 * rnd(seed, s, id, 2));
            const ca = Math.cos(ang) * len;
            const sa = Math.sin(ang) * len * side;
            let sx = jx - ca * tx - sa * px;
            let sy = jy - ca * ty - sa * py;
            let sz = jz - ca * tz - sa * pz;
            const sl = Math.sqrt(sx * sx + sy * sy + sz * sz);
            sx /= sl;
            sy /= sl;
            sz /= sl;
            const o = id * exports.SUB_STRIDE;
            buf[o] = sx;
            buf[o + 1] = sy;
            buf[o + 2] = sz;
            buf[o + 3] = jx;
            buf[o + 4] = jy;
            buf[o + 5] = jz;
            buf[o + 6] = lv;
            buf[o + 7] = pid;
            buf[o + 8] = t;
            buf[o + 9] = flow;
            buf[o + 11] = (jx - sx) * (jx - sx) + (jy - sy) * (jy - sy) + (jz - sz) * (jz - sz);
            // The bends: a third and two thirds of the way, pushed across by 14 to 26% of the length, to opposite sides.
            const bend = rnd(seed, s, id, 3) < 0.5 ? 1 : -1;
            const b1 = 0.14 + 0.12 * rnd(seed, s, id, 4);
            const b2 = 0.14 + 0.12 * rnd(seed, s, id, 6);
            kink(buf, o, o + 3, 1 / 3, bend * b1);
            buf[o + 12] = PT[0];
            buf[o + 13] = PT[1];
            buf[o + 14] = PT[2];
            kink(buf, o, o + 3, 2 / 3, -bend * b2);
            buf[o + 15] = PT[0];
            buf[o + 16] = PT[1];
            buf[o + 17] = PT[2];
            const l1 = Math.hypot(buf[o + 12] - sx, buf[o + 13] - sy, buf[o + 14] - sz);
            const l2 = Math.hypot(buf[o + 15] - buf[o + 12], buf[o + 16] - buf[o + 13], buf[o + 17] - buf[o + 14]);
            const l3 = Math.hypot(jx - buf[o + 15], jy - buf[o + 16], jz - buf[o + 17]);
            buf[o + 10] = l1 + l2 + l3;
            count += 1;
        }
    }
    return count;
}
/** The most flow a segment of each level can have, from the cell's rain: no weight takes more than 1.4 / (1.4 + 0.6 * (others)) of its group. */
const levelsNeeded = (rain, fp) => {
    let bound = Math.min(exports.SUB_MAX, rain * exports.SUB_SHARE * (1.4 / (1.4 + 0.6 * (exports.SUB_BRANCH[0] - 1))));
    let n = 0;
    while (n < exports.SUB_LEVELS && rivers_1.RIVER_WIDTH * Math.sqrt(bound) > exports.SHOW * fp) {
        n += 1;
        if (n < exports.SUB_LEVELS)
            bound *= exports.SUB_SHARE * exports.SUB_G * (1.4 / (1.4 + 0.6 * (exports.SUB_BRANCH[n] - 1)));
    }
    return n;
};
/** Trees kept (the least lately used goes): a tile asks for at most nine cells', and the next tile mostly for the same. */
const SLOTS = 32;
const slots = [];
let clock = 0;
/** A cell's whole tree (every level: a closer look then needs nothing grown). */
function treeOf(net, s) {
    clock += 1;
    let old = null;
    for (const slot of slots) {
        if (slot.net === net && slot.s === s) {
            slot.used = clock;
            return slot.data;
        }
        if (old === null || slot.used < old.used)
            old = slot;
    }
    if (old === null || slots.length < SLOTS) {
        old = { net: null, s: -1, used: 0, data: new Float64Array(exports.SUB_SEG_MAX * exports.SUB_STRIDE) };
        slots.push(old);
    }
    old.net = net;
    old.s = s;
    old.used = clock;
    subTreeOf(net, s, exports.SUB_LEVELS, old.data);
    return old.data;
}
/* ------------------------------------------------------------------ at a point */
const cellAt = (net, x, y, z) => {
    (0, tiles_1.faceOf)(x, y, z);
    const n = net.n;
    const step = 2 / n;
    const i = Math.min(n - 1, Math.max(0, Math.floor((tiles_1.FA[1] + 1) / step)));
    const j = Math.min(n - 1, Math.max(0, Math.floor((tiles_1.FA[2] + 1) / step)));
    return (tiles_1.FA[0] * n + j) * n + i;
};
const nbrOf = (net, c, dx, dy) => {
    for (let d = 0; d < 8; d += 1)
        if (rivers_1.DIRS[d * 2] === dx && rivers_1.DIRS[d * 2 + 1] === dy)
            return net.nbr[c * 8 + d];
    return -1;
};
const isLand = (net, c) => (net.height[c] >= 0 && net.lake[c] === 0 ? 1 : 0);
/**
 * How much of a stream the unit point (x, y, z) may show (0 to 1): the share of land round it (the nearest cell and its
 * three neighbours toward the point, as rivers.ts reads its lakes; none within a cell's three quarters of sea or lake) and
 * the fade in under LINE_FP.
 */
function streamGround(net, x, y, z, fp) {
    if (!net.baked || !net.active || !(fp < rivers_1.LINE_FP))
        return 0;
    const low = 1 - smooth(rivers_1.LINE_FP * 0.5, rivers_1.LINE_FP, fp);
    if (low <= 0)
        return 0;
    const n = net.n;
    const step = 2 / n;
    const c0 = cellAt(net, x, y, z);
    if (!isLand(net, c0))
        return 0;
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
    const l10 = dirX >= 0 ? isLand(net, dirX) : 1;
    const l01 = dirY >= 0 ? isLand(net, dirY) : 1;
    const l11 = dirXY >= 0 ? isLand(net, dirXY) : 1;
    return smooth(0.75, 0.95, (1 - au) * (1 - av) + l10 * au * (1 - av) + l01 * (1 - au) * av + l11 * au * av) * low;
}
/** The chords of the last `streamsNear`: start xyz, chord xyz, 1 / its length squared, which of its branch's three, mouth flow, gate. */
const NEAR_STRIDE = 10;
/** The cells looked in: a cell, its eight neighbours, and theirs. */
const RING = new Int32Array(81);
let near = new Float64Array(256 * NEAR_STRIDE);
let nearN = 0;
/**
 * Gather the streams that can touch any point within `radius` of the moved point (qx, qy, qz) seen with footprints from
 * `fpLeast` to `fpMost`, for `streamAt` to read: a whole tile asks once (tiles.ts), and each of its samples then looks at a
 * handful of chords instead of nine cells' trees. Returns how many chords there are.
 */
function streamsNear(net, qx, qy, qz, radius, fpLeast, fpMost) {
    nearN = 0;
    if (!net.baked || !net.active || !(fpLeast < rivers_1.LINE_FP))
        return 0;
    const P = net.P;
    // The cell, its neighbours and theirs (a tree reaches 1.5 cells at most, which at a cube's edge is past the nearest eight).
    RING[0] = cellAt(net, qx, qy, qz);
    let cells = 1;
    for (let k = 0, inner = 1; k < inner; k += 1) {
        for (let d = 0; d < 8; d += 1) {
            const to = net.nbr[RING[k] * 8 + d];
            let had = to < 0;
            for (let m = 0; m < cells && !had; m += 1)
                had = RING[m] === to;
            if (!had)
                RING[cells++] = to;
        }
        if (k === 0)
            inner = cells;
    }
    for (let k = 0; k < cells; k += 1) {
        const s = RING[k];
        const dn = net.down[s];
        if (dn < 0 || net.height[s] < 0 || net.lake[s])
            continue;
        const gate = smooth(rivers_1.LINE_HALF, rivers_1.LINE_SHOW, net.flow[s]);
        if (gate <= 0)
            continue;
        const levels = levelsNeeded(net.rain[s], fpLeast);
        if (levels === 0)
            continue;
        const reach = REACH * net.fp[s] + radius;
        const mx = qx - P[s * 3];
        const my = qy - P[s * 3 + 1];
        const mz = qz - P[s * 3 + 2];
        if (mx * mx + my * my + mz * mz > reach * reach)
            continue;
        const data = treeOf(net, s);
        const count = exports.SUB_START[Math.min(exports.SUB_LEVELS, levels)];
        for (let id = 0; id < count; id += 1) {
            const o = id * exports.SUB_STRIDE;
            const mouth = data[o + 9];
            const wmax = rivers_1.RIVER_WIDTH * Math.sqrt(mouth);
            if (wmax <= exports.SHOW * fpLeast)
                continue;
            // How far a branch reaches from its line: its drawn half-width and soft edge, or its valley.
            const line = Math.max(wmax, rivers_1.LINE_W * fpMost) * 0.5;
            const wide = radius + Math.max(line + Math.max(0.3 * line, 0.5 * fpMost), rivers_1.VALLEY * 0.5 * wmax);
            // (The chords lie within a quarter of its length of the line from head to mouth.)
            const far = 0.75 * Math.sqrt(data[o + 11]) + wide;
            const hx = qx - 0.5 * (data[o] + data[o + 3]);
            const hy = qy - 0.5 * (data[o + 1] + data[o + 4]);
            const hz = qz - 0.5 * (data[o + 2] + data[o + 5]);
            if (hx * hx + hy * hy + hz * hz > far * far)
                continue;
            for (let piece = 0; piece < 3; piece += 1) {
                const a = piece === 0 ? o : piece === 1 ? o + 12 : o + 15;
                const b = piece === 0 ? o + 12 : piece === 1 ? o + 15 : o + 3;
                const ax = data[a];
                const ay = data[a + 1];
                const az = data[a + 2];
                const ex = data[b] - ax;
                const ey = data[b + 1] - ay;
                const ez = data[b + 2] - az;
                const inv = 1 / (ex * ex + ey * ey + ez * ez);
                let t = ((qx - ax) * ex + (qy - ay) * ey + (qz - az) * ez) * inv;
                t = t < 0 ? 0 : t > 1 ? 1 : t;
                const dx = qx - ax - t * ex;
                const dy = qy - ay - t * ey;
                const dz = qz - az - t * ez;
                // (A chord's sag under the sphere is far below a footprint: 1.05 takes it in.)
                if (dx * dx + dy * dy + dz * dz > wide * wide * 1.05)
                    continue;
                if ((nearN + 1) * NEAR_STRIDE > near.length) {
                    const more = new Float64Array(near.length * 2);
                    more.set(near);
                    near = more;
                }
                const w = nearN * NEAR_STRIDE;
                near[w] = ax;
                near[w + 1] = ay;
                near[w + 2] = az;
                near[w + 3] = ex;
                near[w + 4] = ey;
                near[w + 5] = ez;
                near[w + 6] = inv;
                near[w + 7] = piece;
                near[w + 8] = mouth;
                near[w + 9] = gate;
                nearN += 1;
            }
        }
    }
    return nearN;
}
/** The chords the last `streamsNear` gathered, NEAR_STRIDE numbers each, and how many (FIRE AND TIME's ground, grown/fire-land.ts, finds its water by them). */
const nearChords = () => ({ chords: near, count: nearN, stride: NEAR_STRIDE });
exports.nearChords = nearChords;
/** The streams of the last `streamsNear` at the moved point (qx, qy, qz), seen with footprint `fp`; `scale` as `streamGround` has it. */
function streamAt(qx, qy, qz, fp, scale, out) {
    out.river = 0;
    out.flow = 0;
    out.width = 0;
    out.carve = 0;
    out.bank = 0;
    let river = 0;
    let carve = 0;
    let bank = 0;
    const N = near;
    for (let w = 0, end = nearN * NEAR_STRIDE; w < end; w += NEAR_STRIDE) {
        const rx = qx - N[w];
        const ry = qy - N[w + 1];
        const rz = qz - N[w + 2];
        const ex = N[w + 3];
        const ey = N[w + 4];
        const ez = N[w + 5];
        let t = (rx * ex + ry * ey + rz * ez) * N[w + 6];
        t = t < 0 ? 0 : t > 1 ? 1 : t;
        // The nearest point of the chord, put on the sphere: the distance along the surface, not through it.
        let cx = N[w] + t * ex;
        let cy = N[w + 1] + t * ey;
        let cz = N[w + 2] + t * ez;
        const cl = Math.sqrt(cx * cx + cy * cy + cz * cz);
        cx = qx - cx / cl;
        cy = qy - cy / cl;
        cz = qz - cz / cl;
        const dist = Math.sqrt(cx * cx + cy * cy + cz * cz);
        const u = (N[w + 7] + t) / 3;
        const f = N[w + 8] * (exports.SUB_G + (1 - exports.SUB_G) * u * u);
        const width = rivers_1.RIVER_WIDTH * Math.sqrt(f);
        const gate = N[w + 9];
        const shown = smooth(exports.SHOW * fp, 2 * exports.SHOW * fp, width) * gate;
        const lw = Math.max(width, rivers_1.LINE_W * fp) * 0.5;
        const soft = Math.max(0.3 * lw, 0.5 * fp);
        if (shown > 0 && dist < lw + soft) {
            const r = (1 - smooth(lw - soft, lw + soft, dist)) * shown;
            if (r > river) {
                river = r;
                out.flow = f;
                out.width = width;
            }
        }
        const vhw = rivers_1.VALLEY * width * 0.5;
        if (dist < vhw) {
            // (Its valley comes in with it, so one too narrow to show is never half there.)
            const side = (1 - smooth(0, vhw, dist)) * shown;
            const cv = Math.min(exports.SUB_CARVE * rivers_1.CARVE_MAX, rivers_1.CARVE_K * Math.sqrt(f)) * side;
            if (cv > carve)
                carve = cv;
            if (side > bank)
                bank = side;
        }
    }
    out.river = river * scale;
    out.carve = carve * scale;
    out.bank = bank * scale;
}
/**
 * The small streams at the unit point (x, y, z) seen with footprint `fp` radians, into `out` (one point at a time: the
 * check's way in; a tile gathers once):
 *   river  0..1, inside a stream (0 from LINE_FP up, on the sea and lakes, and where a stream is under about a footprint wide)
 *   flow   the strongest stream's flow there (cells of full rain; under LINE_HALF), 0 off any
 *   width  its width, radians (RIVER_WIDTH * sqrt(flow))
 *   carve  how far to lower the ground for a valley (height units, at most SUB_CARVE * CARVE_MAX)
 *   bank   0..1, how deep in its valley (1 at the stream)
 */
function subriverAt(net, x, y, z, fp, out) {
    nearN = 0;
    const scale = streamGround(net, x, y, z, fp);
    if (scale > 0) {
        displace(net, x, y, z, fp);
        streamsNear(net, exports.MOVED[0], exports.MOVED[1], exports.MOVED[2], 0, fp, fp);
    }
    streamAt(exports.MOVED[0], exports.MOVED[1], exports.MOVED[2], fp, scale, out);
}
/** The same at a point already moved by `displace` (so the trees can be read in the space they are drawn in). For the check. */
function subriverMoved(net, qx, qy, qz, fp, scale, out) {
    streamsNear(net, qx, qy, qz, 0, fp, fp);
    streamAt(qx, qy, qz, fp, scale, out);
}
