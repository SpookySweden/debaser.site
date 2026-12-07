/**
 * TERRAIN's small streams underfoot (TERRAIN-API-SUBRIVERS, for T5, R1206-09): a finer network INSIDE the cells of
 * rivers.ts's coarse grid, joined to it, as a pure function of a baked `RiverNet`. Simulation only: no drawing, no pixels.
 *
 *   subriverAt(net, x, y, z, fp, out)   at a unit point seen with footprint `fp` (radians): `out` = { river, flow, width,
 *                                       carve }, the same meanings as RiverOut's (makeSubOut() makes one)
 *   subTreeOf(net, s, levels, buf)      the segments of one cell's tree, for the check and for anything that wants to look
 *
 * The method (our own; published ideas only, named here): a DENDRITIC TREE per land cell, grown from the top down in the
 * manner of Horton-Strahler stream orders and of the "river networks by recursive branching" generators (Rosenzweig et al.'s
 * and Genevaux et al.'s hierarchical river drawing are the idea: each finer level is a branch that runs into the next coarser
 * one at an acute angle, so the whole is one tree). Level 0 is the cell's own channel (rivers.ts's segment from P[s] toward
 * P[down[s]]); level 1 has SUB_BRANCH[0] branches that end ON it; each branch has SUB_BRANCH[k] children that end ON it, and
 * so on for SUB_LEVELS levels (each a little over half the length of its parent: about a third of a cell, then a fifth, a ninth, a sixteenth).
 * Everything of a cell is generated from hash32(world seed, cell index, segment, k): nothing is stored in the net, and the
 * same cell always grows the same tree whatever the footprint (the footprint only chooses how many levels are looked at).
 *
 * FLOW is handed down. A branch's flow along it is mouth * (G + (1 - G) t^2): G of the mouth's flow at its head, all of it at
 * the mouth, never falling downstream. The level-1 branches of a cell share at most 0.9 of the cell's own rain (rain[s]; it
 * already carries the cell's share of the sphere), each at most SUB_MAX (under LINE_HALF, where riverAt's own lines begin);
 * a branch's children share at most 0.9 * G of its mouth flow. So whatever joins a parent is at most the parent's flow
 * where it joins (it is at most the parent's head flow), and never reaches LINE_HALF.
 *
 * SPACE. The point is first moved by rivers.ts's own meander (copied: the same octaves, so every bend of a coarse channel is
 * every sub-channel's bend too and they stay joined); in that moved space the main channel and every branch are straight
 * chords joined end to end, distances taken along the sphere (the chord's sag below the surface is not counted). A join is
 * exact there. Across a cell's edge nothing is cut: a query looks at the cell of the moved point and its eight neighbours
 * (the table rivers.ts baked, across cube faces too), and a tree reaches at most about 2 cells from its cell's centre at the very most.
 *
 * SHOWN. A channel's width is RIVER_WIDTH * sqrt(flow); it shows only once that is over about a footprint and is fully there
 * at two (smooth), is drawn at least LINE_W * 0.6 footprints wide, and everything is 0 from LINE_FP up (fading in over its
 * last half), so from orbit nothing changes. A cell's tree fades in with its main channel's flow (LINE_HALF to LINE_SHOW: the
 * same ramp riverAt draws its own thin lines with), so a tree never hangs on a channel riverAt does not draw. None on the
 * sea, on lakes or within three quarters of a cell of them, none on a net that is not active (airless, volcanic, metal, gas)
 * or not yet baked. A small valley: at most a quarter of CARVE_MAX.
 *
 * One thread, no allocation per call (module scratch, and a cache of the last trees grown); the net's inputs and the world
 * are never written. The cache is keyed on the net itself and holds trees only as seen from the same net.
 */
import { hash32, snoise } from './noise';
import {
  CARVE_K,
  CARVE_MAX,
  LINE_FP,
  LINE_HALF,
  LINE_SHOW,
  LINE_W,
  MEANDER_BEND,
  MEANDER_CELLS,
  MEANDER_OCTAVES,
  MEANDER_STEP,
  RIVER_WIDTH,
  VALLEY,
  DIRS,
  type RiverNet,
} from './rivers';
import { FA, faceOf } from './tiles';

/** Levels of branches finer than the cell's own channel. */
export const SUB_LEVELS = 4;
/** Children each parent has, per level: level 1 on the cell's channel, then on each branch. */
export const SUB_BRANCH = [8, 4, 3, 2];
/** The first segment of each level in a tree's list, and the list's end. */
export const SUB_START = [0, 8, 40, 136, 328];
/** The most segments a tree has. */
export const SUB_SEG_MAX = 328;
/** Numbers per segment: start xyz, end xyz, level (1..), parent (-1: the cell's channel), t on the parent, mouth flow, length squared. */
export const SUB_STRIDE = 18;
/** The share of its mouth's flow a branch has at its head. */
export const SUB_G = 0.7;
/** No flow of any sub-channel reaches this (a little under LINE_HALF, where riverAt's own lines begin). */
export const SUB_MAX = LINE_HALF * 0.9;
/** The most of its parent's flow the children share (a branch: of its mouth; the cell: of its rain). */
export const SUB_SHARE = 0.95;
/** Branches join the cell's channel within this share of its length (and of the land of it). */
export const SUB_MAIN_T = 0.5;
/** How far from a cell's centre (in cells) a tree is looked for. */
const REACH = 2;
/** A valley is at most this many CARVE_MAX. */
export const SUB_CARVE = 0.25;
/** What a query reports. */
export type SubOut = { river: number; flow: number; width: number; carve: number };
export const makeSubOut = (): SubOut => ({ river: 0, flow: 0, width: 0, carve: 0 });

const smooth = (e0: number, e1: number, x: number): number => {
  const t = Math.min(1, Math.max(0, (x - e0) / (e1 - e0)));
  return t * t * (3 - 2 * t);
};

/* ------------------------------------------------------------------ the meander (rivers.ts's, copied) */

const MX = [0.0, 31.7, -17.3];
const MY = [13.1, -5.9, 47.3];
const MZ = [-29.9, 8.3, 21.1];
/** The moved point of the last `displace`. */
export const MOVED = new Float64Array(3);

/** The point (x, y, z) moved by the meander, into MOVED (a point rivers.ts's riverAt would test channels at). */
export function displace(net: RiverNet, x: number, y: number, z: number, fp: number): void {
  const cell = 2 / net.n;
  let lambda = MEANDER_CELLS * cell;
  let dx = 0;
  let dy = 0;
  let dz = 0;
  for (let k = 0; k < MEANDER_OCTAVES && lambda > fp; k += 1) {
    const fade = Math.min(1, Math.max(0, 2 * (1 - fp / lambda)));
    const f = 1 / lambda;
    const amp = MEANDER_BEND * lambda * fade;
    const o = k * 7.37;
    dx += amp * snoise(net.noise, x * f + MX[0] + o, y * f + MX[1], z * f + MX[2]);
    dy += amp * snoise(net.noise, x * f + MY[0], y * f + MY[1] + o, z * f + MY[2]);
    dz += amp * snoise(net.noise, x * f + MZ[0], y * f + MZ[1], z * f + MZ[2] + o);
    lambda /= MEANDER_STEP;
  }
  const radial = dx * x + dy * y + dz * z;
  MOVED[0] = x + dx - radial * x;
  MOVED[1] = y + dy - radial * y;
  MOVED[2] = z + dz - radial * z;
}

/* ------------------------------------------------------------------ one cell's tree */

const WGT = new Float64Array(8);
/** A number from 0 to 1 for (world seed, cell, segment, purpose): the same whenever asked. */
const rnd = (seed: number, s: number, id: number, k: number): number => hash32(seed, s, id * 8 + k) / 4294967296;

/** The point (unit) and direction (a chord vector) of the last `onSegment`, `kink` and join. */
const PT = new Float64Array(3);
const DR = new Float64Array(3);

/**
 * The point at t (0 to 1) along a segment (three chords: head, V1, V2, mouth) of `buf` at offset `o`, put on the sphere, into
 * PT, and the direction of its chord into DR.
 */
function onSegment(buf: Float64Array, o: number, t: number): void {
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
function kink(buf: Float64Array, a: number, b: number, f: number, off: number): void {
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
export function subTreeOf(net: RiverNet, s: number, levels: number, buf: Float64Array): number {
  const d = net.down[s];
  const P = net.P;
  const seed = net.world.seed;
  const cs = net.fp[s];
  const rain = net.rain[s];
  const tE = Math.min(SUB_MAIN_T, net.tEnd[s]);
  const top = Math.min(SUB_LEVELS, levels);
  let count = 0;
  for (let lv = 1; lv <= top; lv += 1) {
    const first = SUB_START[lv - 1];
    const last = SUB_START[lv];
    const gs = SUB_BRANCH[lv - 1];
    for (let id = first; id < last; id += 1) {
      const rel = id - first;
      const j = rel % gs;
      const gfirst = id - j;
      let pid = -1;
      let plen = 0;
      let pflow = 0;
      if (lv > 1) {
        pid = SUB_START[lv - 2] + Math.floor(rel / gs);
        plen = buf[pid * SUB_STRIDE + 10];
        pflow = buf[pid * SUB_STRIDE + 9];
      }
      // The flow: this child's share of what its parent hands down (weights 0.6 to 1.4).
      let sum = 0;
      for (let k = 0; k < gs; k += 1) {
        WGT[k] = 0.6 + 0.8 * rnd(seed, s, gfirst + k, 5);
        sum += WGT[k];
      }
      let flow: number;
      if (lv === 1) flow = Math.min(SUB_MAX, rain * SUB_SHARE * (WGT[j] / sum));
      else flow = pflow * SUB_SHARE * SUB_G * (WGT[j] / sum);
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
      } else {
        onSegment(buf, pid * SUB_STRIDE, t);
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
      const side = (j + (hash32(seed, s, id) & 1)) & 1 ? 1 : -1;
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
      const o = id * SUB_STRIDE;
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
const levelsNeeded = (rain: number, fp: number): number => {
  let bound = Math.min(SUB_MAX, rain * SUB_SHARE * (1.4 / (1.4 + 0.6 * (SUB_BRANCH[0] - 1))));
  let n = 0;
  while (n < SUB_LEVELS && RIVER_WIDTH * Math.sqrt(bound) > 0.75 * fp) {
    n += 1;
    if (n < SUB_LEVELS) bound *= SUB_SHARE * SUB_G * (1.4 / (1.4 + 0.6 * (SUB_BRANCH[n] - 1)));
  }
  return n;
};

/* ------------------------------------------------------------------ the cache of trees */

type Slot = { net: RiverNet | null; s: number; levels: number; count: number; data: Float64Array };
/** Two ways to a set: a cell's tree may sit in either of its set's two slots. */
const SLOTS = 96;
let flip = 0;
const slots: Slot[] = [];
for (let k = 0; k < SLOTS; k += 1) slots.push({ net: null, s: -1, levels: 0, count: 0, data: new Float64Array(SUB_SEG_MAX * SUB_STRIDE) });

function treeSlot(net: RiverNet, s: number, levels: number): Slot {
  const set = (Math.imul(s, 0x9e3779b1) >>> 0) % (SLOTS / 2);
  const first = slots[set * 2];
  if (first.net === net && first.s === s && first.levels >= levels) return first;
  const second = slots[set * 2 + 1];
  if (second.net === net && second.s === s && second.levels >= levels) return second;
  // a miss: grow the tree into this cell's own slot if it has one (deeper), else into the older of the two
  const slot = first.net === net && first.s === s ? first : second.net === net && second.s === s ? second : flip === 0 ? first : second;
  flip = 1 - flip;
  slot.net = net;
  slot.s = s;
  slot.levels = levels;
  slot.count = subTreeOf(net, s, levels, slot.data);
  return slot;
}

/* ------------------------------------------------------------------ at a point */

const cellAt = (net: RiverNet, x: number, y: number, z: number): number => {
  faceOf(x, y, z);
  const n = net.n;
  const step = 2 / n;
  const i = Math.min(n - 1, Math.max(0, Math.floor((FA[1] + 1) / step)));
  const j = Math.min(n - 1, Math.max(0, Math.floor((FA[2] + 1) / step)));
  return (FA[0] * n + j) * n + i;
};

const nbrOf = (net: RiverNet, c: number, dx: number, dy: number): number => {
  for (let d = 0; d < 8; d += 1) if (DIRS[d * 2] === dx && DIRS[d * 2 + 1] === dy) return net.nbr[c * 8 + d];
  return -1;
};

const isLand = (net: RiverNet, c: number): number => (net.height[c] >= 0 && net.lake[c] === 0 ? 1 : 0);

/**
 * The small streams at the unit point (x, y, z) seen with footprint `fp` radians, into `out`:
 *   river  0..1, inside a stream (0 from LINE_FP up, on the sea and lakes, and where a stream is under about a footprint wide)
 *   flow   the strongest stream's flow there (cells of full rain; under LINE_HALF), 0 off any
 *   width  its width, radians (RIVER_WIDTH * sqrt(flow))
 *   carve  how far to lower the ground for a valley (height units, at most SUB_CARVE * CARVE_MAX)
 */
export function subriverAt(net: RiverNet, x: number, y: number, z: number, fp: number, out: SubOut): void {
  out.river = 0;
  out.flow = 0;
  out.width = 0;
  out.carve = 0;
  if (!net.baked || !net.active || !(fp < LINE_FP)) return;
  const low = 1 - smooth(LINE_FP * 0.5, LINE_FP, fp);
  if (low <= 0) return;

  // Land: the nearest cell and its three neighbours toward the point, as rivers.ts reads its lakes; none within a cell's
  // three quarters of sea or lake.
  const n = net.n;
  const step = 2 / n;
  const c0 = cellAt(net, x, y, z);
  if (!isLand(net, c0)) return;
  const fa = FA[1];
  const fb = FA[2];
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
  const l00 = 1;
  const l10 = dirX >= 0 ? isLand(net, dirX) : l00;
  const l01 = dirY >= 0 ? isLand(net, dirY) : l00;
  const l11 = dirXY >= 0 ? isLand(net, dirXY) : l00;
  const mask = l00 * (1 - au) * (1 - av) + l10 * au * (1 - av) + l01 * (1 - au) * av + l11 * au * av;
  const dry = smooth(0.75, 0.95, mask) * low;
  if (dry <= 0) return;

  displace(net, x, y, z, fp);
  subriverMoved(net, MOVED[0], MOVED[1], MOVED[2], fp, dry, out);
}

/**
 * The same at a point already moved by `displace` (so the trees can be read in the space they are drawn in), `scale` (0 to 1)
 * being the share of land and of footprint it is seen at. For the check; `subriverAt` is the way in.
 */
export function subriverMoved(net: RiverNet, qx: number, qy: number, qz: number, fp: number, scale: number, out: SubOut): void {
  out.river = 0;
  out.flow = 0;
  out.width = 0;
  out.carve = 0;
  if (!net.baked || !net.active || !(fp < LINE_FP)) return;
  const dry = scale;
  const c = cellAt(net, qx, qy, qz);
  const P = net.P;
  let river = 0;
  let carve = 0;
  let bestFlow = 0;
  let bestWidth = 0;
  for (let k = 0; k < 9; k += 1) {
    const s = k === 0 ? c : net.nbr[c * 8 + k - 1];
    if (s < 0) continue;
    const dn = net.down[s];
    if (dn < 0 || net.height[s] < 0 || net.lake[s]) continue;
    const gate = smooth(LINE_HALF, LINE_SHOW, net.flow[s]);
    if (gate <= 0) continue;
    const reach = REACH * net.fp[s];
    const mx = qx - P[s * 3];
    const my = qy - P[s * 3 + 1];
    const mz = qz - P[s * 3 + 2];
    if (mx * mx + my * my + mz * mz > reach * reach) continue;
    const levels = levelsNeeded(net.rain[s], fp);
    if (levels === 0) continue;
    const slot = treeSlot(net, s, levels);
    const data = slot.data;
    const count = SUB_START[Math.min(SUB_LEVELS, levels)];
    for (let id = 0; id < count; id += 1) {
      const o = id * SUB_STRIDE;
      const mouth = data[o + 9];
      const wmax = RIVER_WIDTH * Math.sqrt(mouth);
      // Far from the segment (the chords lie within a quarter of its length of the line from head to mouth): skip.
      const near = 0.75 * Math.sqrt(data[o + 11]) + wmax + (VALLEY * 0.5) * wmax + 4 * fp;
      const mx = qx - 0.5 * (data[o] + data[o + 3]);
      const my = qy - 0.5 * (data[o + 1] + data[o + 4]);
      const mz = qz - 0.5 * (data[o + 2] + data[o + 5]);
      if (mx * mx + my * my + mz * mz > near * near) continue;
      for (let piece = 0; piece < 3; piece += 1) {
        const a = piece === 0 ? o : piece === 1 ? o + 12 : o + 15;
        const b = piece === 0 ? o + 12 : piece === 1 ? o + 15 : o + 3;
        const ax = data[a];
        const ay = data[a + 1];
        const az = data[a + 2];
        const ex = data[b] - ax;
        const ey = data[b + 1] - ay;
        const ez = data[b + 2] - az;
        let t = ((qx - ax) * ex + (qy - ay) * ey + (qz - az) * ez) / (ex * ex + ey * ey + ez * ez);
        t = t < 0 ? 0 : t > 1 ? 1 : t;
        // The nearest point of the chord, put on the sphere: the distance along the surface, not through it.
        let cx = ax + t * ex;
        let cy = ay + t * ey;
        let cz = az + t * ez;
        const cl = Math.sqrt(cx * cx + cy * cy + cz * cz);
        cx = qx - cx / cl;
        cy = qy - cy / cl;
        cz = qz - cz / cl;
        const dist = Math.sqrt(cx * cx + cy * cy + cz * cz);
        const u = (piece + t) / 3;
        const f = mouth * (SUB_G + (1 - SUB_G) * u * u);
        const width = RIVER_WIDTH * Math.sqrt(f);
        const shown = smooth(0.75 * fp, 1.5 * fp, width) * gate;
        const lw = Math.max(width, LINE_W * fp) * 0.5;
        const soft = Math.max(0.3 * lw, 0.5 * fp);
        if (shown > 0 && dist < lw + soft) {
          const r = (1 - smooth(lw - soft, lw + soft, dist)) * shown;
          if (r > river) {
            river = r;
            bestFlow = f;
            bestWidth = width;
          }
        }
        const vhw = VALLEY * width * 0.5;
        if (dist < vhw) {
          const depth = Math.min(SUB_CARVE * CARVE_MAX, CARVE_K * Math.sqrt(f));
          const cv = depth * (1 - smooth(0, vhw, dist)) * smooth(fp, 2 * fp, 2 * vhw) * gate;
          if (cv > carve) carve = cv;
        }
      }
    }
  }
  out.river = river * dry;
  out.flow = river > 0 ? bestFlow : 0;
  out.width = river > 0 ? bestWidth : 0;
  out.carve = carve * dry;
}
