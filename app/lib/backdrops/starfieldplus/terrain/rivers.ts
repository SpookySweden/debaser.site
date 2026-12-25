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
import { isFrozen, isRained } from './by-cause';
import { CLIMATE, climateAt } from './biome';
import { waterNet } from './grown/water';
import { hash32, makeNoise, snoise, type Noise } from './noise';
import { sampleBare, type World } from './planet';
import { FA, faceOf, facePoint } from './tiles';

/** Cells along one side of a cube face. */
export const RIVER_N = 96;
/** The flow (in cells of full rain) where a channel begins: it fades in from half of this. */
export const RIVER_SHOW = 6;
/** A river's width, radians, is RIVER_WIDTH * sqrt(flow): the great rivers (a few hundred cells of rain) are about 0.005 across (~35 km on an Earth-sized world: wide, so they read from the air; the API run's 5e-4 made them ~70 km, a sea close in; TERRAIN T5). */
export const RIVER_WIDTH = 2.5e-4;
/** A lake is land under its filled level by more than this (height units; 1 is about 7.6 km on an Earth-sized world). */
export const LAKE_DEPTH = 0.01;
/** How far a lake's shore wanders at each scale (its mask's change there, times the scale). */
const SHORE = 12;
/**
 * Close in, the small rivers as thin lines (TERRAIN T5, coordinator-1206: "the tributaries should read as thin winding lines
 * over land, reaching inland"): under LINE_FP (fading in over a factor of two, so nothing pops) a channel is drawn at least
 * LINE_W footprints wide, and channels from LINE_SHOW cells of flow show (fading in from LINE_HALF). The great rivers keep
 * their real width; from orbit nothing changes.
 */
export const LINE_FP = 4e-3;
export const LINE_W = 3;
export const LINE_SHOW = 0.5;
export const LINE_HALF = 0.15;
/** The deepest a valley is carved (height units), and how fast it deepens with sqrt(flow). */
export const CARVE_MAX = 0.03;
export const CARVE_K = 0.0025;
/** A valley is this many river half-widths from the river's middle to its rim. */
export const VALLEY = 5;
/** The meander: the first wavelength in cells, each octave this much finer and (by its wavelength) this much bendy. */
export const MEANDER_CELLS = 6;
export const MEANDER_STEP = 2.1;
export const MEANDER_BEND = 0.12;
export const MEANDER_OCTAVES = 11;
/** ...and from this octave on (a river's own width across and finer) bendier: its banks' coves and bars, close up (T7). */
export const MEANDER_FINE = 4;
export const MEANDER_FRAY = 0.18;


export type RiverNet = {
  world: World;
  n: number;
  cells: number;
  /** Whether this world has rivers at all (its kind). */
  active: boolean;
  baked: boolean;
  /** Bake progress: phase 0 heights, 1 flood, 2 flow, 3 done; the cursor within it. */
  phase: number;
  cursor: number;
  /** Cell centres (x, y, z each) and the cell's share of the sphere (mean 1), its footprint (radians). */
  P: Float64Array;
  area: Float64Array;
  fp: Float64Array;
  /** The eight neighbours of each cell (-1: none). Order: see DIRS. */
  nbr: Int32Array;
  /** Ground height, the flood's filled level, rain (cells of full rain). */
  height: Float64Array;
  filled: Float64Array;
  rain: Float64Array;
  /** The way down (-1 at a root: the sea, a dry basin), -2 before the flood has been to it. */
  down: Int32Array;
  /** Accumulated flow. */
  flow: Float64Array;
  /** 1 on a lake cell (its level is `filled`). */
  lake: Uint8Array;
  /** CLIMATE FIRST (`w.first`; else empty): on a lake cell, how many cells its whole lake has. */
  wide: Uint16Array;
  /** Where along a cell's segment toward its way down the land ends (below 1 where that cell is the sea's). */
  tEnd: Float32Array;
  /** The flood's order (cells, first to last) and its queue. */
  order: Int32Array;
  orderN: number;
  heap: Int32Array;
  heapN: number;
  seq: Int32Array;
  seqN: number;
  /** WHO LIVES WHERE (grown/water.ts; empty on a world not grown): how high a cell stands over the water it drains to, how many cells off the nearest water is, how well its rain fed it (0 to 1). */
  over: Float32Array;
  away: Uint8Array;
  fed: Float32Array;
  /** The most flow any cell has, once baked. */
  maxFlow: number;
  /** Land cells and their wetness added up (the mean sets the world's rain). */
  land: number;
  wetSum: number;
  noise: Noise;
};

/** The eight neighbours' offsets in cells (i, j). */
export const DIRS = [-1, -1, 0, -1, 1, -1, -1, 0, 1, 0, -1, 1, 0, 1, 1, 1];

/** What `riverAt` found. */
export type RiverOut = { river: number; flow: number; width: number; lake: number; level: number; carve: number };
export const makeRiverOut = (): RiverOut => ({ river: 0, flow: 0, width: 0, lake: 0, level: 0, carve: 0 });

const NP = new Float64Array(3);
const now = (): number => (typeof performance !== 'undefined' ? performance.now() : Date.now());
const smooth = (e0: number, e1: number, x: number): number => {
  const t = Math.min(1, Math.max(0, (x - e0) / (e1 - e0)));
  return t * t * (3 - 2 * t);
};

/**
 * A cell's rain (cells of full rain) from its wetness 0 to 1. A world's own mean wetness over its land then scales all its
 * rain (WET_MEAN): a world that is dry on the whole has few rivers whatever its few wet pockets.
 */
export const rainOf = (wet: number): number => 3 * wet * wet;
/** The mean land wetness at which rain is as rainOf says; the scale is (mean / this) squared, at most WET_MOST. */
export const WET_MEAN = 0.35;
export const WET_MOST = 2;
/** An ice world keeps at least this scale: its rivers are frozen but still there to report. */
export const WET_ICE = 2;
/** ...and an EYE world's: nearly all its rain falls in the one ring, so its land's mean says little of its rivers. */
export const WET_EYE = 1.6;

/** The cell (face, i, j) -> index. */
const cellOf = (n: number, face: number, i: number, j: number): number => (face * n + j) * n + i;

export function makeRivers(w: World): RiverNet {
  const steps = riverSteps(w);
  for (;;) {
    const step = steps.next();
    if (step.done === true) return step.value;
  }
}

/** T7 SPEED: `makeRivers` a face a step, for a world made a slice a frame. */
export function* riverSteps(w: World): Generator<undefined, RiverNet> {
  const n = RIVER_N;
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
        facePoint(face, a, b, NP);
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
  for (let c = 0; c < cells; c += 1) area[c] /= mean;
  const active = (isRained(w) && w.hasSea) || isFrozen(w) || w.kind === 'eye';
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
    wide: new Uint16Array(w.first === undefined ? 0 : cells),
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
    noise: makeNoise(hash32(w.seed, 0x7a1b3)),
  };
}

/* ------------------------------------------------------------------ the queue */

const before = (net: RiverNet, a: number, b: number): boolean => {
  const fa = net.filled[a];
  const fb = net.filled[b];
  return fa < fb || (fa === fb && net.seq[a] < net.seq[b]);
};

function push(net: RiverNet, c: number): void {
  net.seq[c] = net.seqN;
  net.seqN += 1;
  const h = net.heap;
  let k = net.heapN;
  net.heapN += 1;
  while (k > 0) {
    const p = (k - 1) >> 1;
    if (!before(net, c, h[p])) break;
    h[k] = h[p];
    k = p;
  }
  h[k] = c;
}

function pop(net: RiverNet): number {
  const h = net.heap;
  const top = h[0];
  net.heapN -= 1;
  const last = h[net.heapN];
  const size = net.heapN;
  let k = 0;
  for (;;) {
    let child = 2 * k + 1;
    if (child >= size) break;
    if (child + 1 < size && before(net, h[child + 1], h[child])) child += 1;
    if (!before(net, h[child], last)) break;
    h[k] = h[child];
    k = child;
  }
  if (size > 0) h[k] = last;
  return top;
}

/* ------------------------------------------------------------------ the bake */

/** One slice of the bake, at most `ms` long (a slice always does some work). True when the whole bake is done. */
export function bakeRiversSome(net: RiverNet, ms: number): boolean {
  if (net.baked) return true;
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
      const h = sampleBare(w, x, y, z, net.fp[c], false);
      net.height[c] = h;
      if (h >= 0) {
        climateAt(w, x, y, z, h);
        net.rain[c] = rainOf(CLIMATE[1]) * net.area[c];
        net.land += 1;
        net.wetSum += CLIMATE[1];
      }
      // The neighbours: the point one cell over, mapped back to the face it lies on.
      const face = Math.floor(c / (n * n));
      const i = c % n;
      const j = ((c / n) | 0) % n;
      const a = -1 + (i + 0.5) * step;
      const b = -1 + (j + 0.5) * step;
      for (let d = 0; d < 8; d += 1) {
        facePoint(face, a + DIRS[d * 2] * step, b + DIRS[d * 2 + 1] * step, NP);
        faceOf(NP[0], NP[1], NP[2]);
        const ni = Math.min(n - 1, Math.max(0, Math.floor((FA[1] + 1) / step)));
        const nj = Math.min(n - 1, Math.max(0, Math.floor((FA[2] + 1) / step)));
        const to = cellOf(n, FA[0], ni, nj);
        net.nbr[c * 8 + d] = to === c ? -1 : to;
      }
      net.cursor += 1;
      if ((net.cursor & 127) === 0 && now() >= stop) return false;
    }
    const mean = net.land > 0 ? net.wetSum / net.land : 0;
    const scale = Math.min(WET_MOST, Math.max(isFrozen(w) ? WET_ICE : w.kind === 'eye' ? WET_EYE : 0, (mean / WET_MEAN) * (mean / WET_MEAN)));
    for (let c = 0; c < cells; c += 1) net.rain[c] *= scale;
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
        if (to < 0 || net.down[to] !== -2) continue;
        net.down[to] = c;
        const g = net.height[to];
        net.filled[to] = g > lc ? g : lc;
        push(net, to);
      }
      count += 1;
      if ((count & 255) === 0 && now() >= stop) return false;
    }
    // Lakes, and where each segment's land ends.
    for (let c = 0; c < cells; c += 1) {
      const h = net.height[c];
      net.lake[c] = h >= 0 && net.filled[c] - h > LAKE_DEPTH ? 1 : 0;
      const d = net.down[c];
      if (d >= 0 && h >= 0 && net.height[d] < 0) net.tEnd[c] = Math.min(1, Math.max(0.15, h / (h - net.height[d])));
    }
    for (let c = 0; c < cells; c += 1) net.flow[c] = net.rain[c];
    net.phase = 2;
    net.cursor = net.orderN - 1;
  }
  if (net.phase === 2) {
    let count = 0;
    while (net.cursor >= 0) {
      const c = net.order[net.cursor];
      const d = net.down[c];
      if (d >= 0) net.flow[d] += net.flow[c];
      net.cursor -= 1;
      count += 1;
      if ((count & 1023) === 0 && now() >= stop) return false;
    }
    if (w.first !== undefined) paidLakes(net);
    let most = 0;
    for (let c = 0; c < cells; c += 1) if (net.height[c] >= 0 && net.flow[c] > most) most = net.flow[c];
    net.maxFlow = most;
    if (w.grown) waterNet(net);
    net.phase = 3;
    net.baked = true;
  }
  return net.baked;
}

/** How much water a cell of open lake loses to the air (cells of full rain, as `rainOf`): so much at nought degrees, twice that for every so many warmer; under ice next to nothing. (Held against ALL the rain round it, of which a third or so runs off, the rest the ground keeps: on the Earth some 1.2 m a year off a lake at 15 degrees, where some 0.7 fall and 0.25 run off. The numbers are from memory, not looked up.) */
const DRIES = 0.86;
const DRIES_TWICE = 14;
/**
 * CLIMATE FIRST: A LAKE HOLDS WHAT ITS RAIN PAYS FOR. The flood fills every hollow to its brim, as if it rained for ever: so a desert stood full of water. Here what a lake is given (all the rain that runs to it) is
 * held against what its face loses to the air. One that is given more runs over, as before. One that isn't sinks until its face is small enough to be paid for, dry ground round it; it has no way out then, so the river
 * below it loses that water, and the lakes further down are asked with what is left. (On the Earth the same: Tchad, Eyre, the Great Salt Lake.)
 */
function paidLakes(net: RiverNet): void {
  const { lake, wide, filled, height, flow, down, nbr } = net;
  const seen = new Uint8Array(net.cells);
  const lakes: { cells: number[]; out: number }[] = [];
  for (let s = 0; s < net.cells; s += 1) {
    if (lake[s] === 0 || seen[s] === 1) continue;
    const mine = [s];
    seen[s] = 1;
    for (let q = 0; q < mine.length; q += 1) {
      for (let d = 0; d < 8; d += 1) {
        const to = nbr[mine[q] * 8 + d];
        if (to < 0 || lake[to] === 0 || seen[to] === 1 || filled[to] !== filled[s]) continue;
        seen[to] = 1;
        mine.push(to);
      }
    }
    // (Where it runs over: of all its cells the one most water goes through.)
    let out = s;
    for (const c of mine) if (flow[c] > flow[out]) out = c;
    lakes.push({ cells: mine, out });
  }
  // (From the highest down: what one above keeps doesn't reach the next.)
  lakes.sort((a, b) => filled[b.out] - filled[a.out] || a.out - b.out);
  for (const { cells, out } of lakes) {
    cells.sort((a, b) => height[a] - height[b] || a - b);
    const low = cells[0] * 3;
    climateAt(net.world, net.P[low], net.P[low + 1], net.P[low + 2], filled[cells[0]]);
    const loses = DRIES * Math.max(0.02, CLIMATE[0] < 0 ? 0.3 : 2 ** (Math.min(45, CLIMATE[0]) / DRIES_TWICE));
    const given = flow[out];
    let face = 0;
    let holds = 0;
    while (holds < cells.length && (face + net.area[cells[holds]]) * loses <= given) {
      face += net.area[cells[holds]];
      holds += 1;
    }
    if (holds < cells.length) {
      const level = height[cells[holds]];
      for (let k = 0; k < cells.length; k += 1) {
        if (k < holds) filled[cells[k]] = level;
        else {
          lake[cells[k]] = 0;
          filled[cells[k]] = height[cells[k]];
        }
      }
      // (Nothing leaves it.)
      for (let c = down[out], n = 0; c >= 0 && n < net.cells; c = down[c], n += 1) flow[c] = Math.max(net.rain[c], flow[c] - given);
    }
    for (let k = 0; k < holds; k += 1) wide[cells[k]] = holds;
  }
}

/** The roots: every cell under sea level (the sea, or a dry world's basins); with none, the lowest 1%. */
function seed(net: RiverNet): void {
  const cells = net.cells;
  let low = 0;
  for (let c = 0; c < cells; c += 1) if (net.height[c] < 0) low += 1;
  const few = low < cells * 0.01;
  let limit = 0;
  if (few) limit = net.height.slice().sort()[Math.floor(cells * 0.01)];
  for (let c = 0; c < cells; c += 1) {
    if (few ? net.height[c] <= limit : net.height[c] < 0) {
      net.down[c] = -1;
      net.filled[c] = net.height[c];
      push(net, c);
    }
  }
}

/* ------------------------------------------------------------------ at a point */

export const MX = [0.0, 31.7, -17.3];
export const MY = [13.1, -5.9, 47.3];
export const MZ = [-29.9, 8.3, 21.1];
/** The last `meander` (riverAt leaves its own here: tiles.ts reads the small streams at the same moved point). */
export const DISP = new Float64Array(3);

/**
 * The meander: a displacement of the point (tangent to the sphere) from octaves each shown while it spans two footprints.
 * Into DISP.
 */
export function meander(net: RiverNet, x: number, y: number, z: number, fp: number): void {
  const cell = 2 / net.n;
  let lambda = MEANDER_CELLS * cell;
  let dx = 0;
  let dy = 0;
  let dz = 0;
  for (let k = 0; k < MEANDER_OCTAVES && lambda > fp; k += 1) {
    const fade = Math.min(1, Math.max(0, 2 * (1 - fp / lambda)));
    const f = 1 / lambda;
    const amp = (k < MEANDER_FINE ? MEANDER_BEND : MEANDER_FRAY) * lambda * fade;
    const o = k * 7.37;
    dx += amp * snoise(net.noise, x * f + MX[0] + o, y * f + MX[1], z * f + MX[2]);
    dy += amp * snoise(net.noise, x * f + MY[0], y * f + MY[1] + o, z * f + MY[2]);
    dz += amp * snoise(net.noise, x * f + MZ[0], y * f + MZ[1], z * f + MZ[2] + o);
    lambda /= MEANDER_STEP;
  }
  const radial = dx * x + dy * y + dz * z;
  DISP[0] = dx - radial * x;
  DISP[1] = dy - radial * y;
  DISP[2] = dz - radial * z;
}

/** The cell a point is in (clamped to its face). */
export function cellAt(net: RiverNet, x: number, y: number, z: number): number {
  faceOf(x, y, z);
  const n = net.n;
  const step = 2 / n;
  const i = Math.min(n - 1, Math.max(0, Math.floor((FA[1] + 1) / step)));
  const j = Math.min(n - 1, Math.max(0, Math.floor((FA[2] + 1) / step)));
  return cellOf(n, FA[0], i, j);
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
export function riverAt(net: RiverNet, x: number, y: number, z: number, fp: number, out: RiverOut): void {
  out.river = 0;
  out.flow = 0;
  out.width = 0;
  out.lake = 0;
  out.level = 0;
  out.carve = 0;
  if (!net.baked || !net.active) return;

  // The lake: the nearest cell and its three neighbours toward the point, mask bilinear, a wobble in the shore.
  const n = net.n;
  const step = 2 / n;
  const c0 = cellAt(net, x, y, z);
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
  const w00 = (1 - au) * (1 - av);
  const w10 = au * (1 - av);
  const w01 = (1 - au) * av;
  const w11 = au * av;
  // (CLIMATE FIRST: a lake too small to be more than a crumb from here isn't told, as a channel under a footprint wide isn't.)
  const least = net.wide.length > 0 ? LAKE_SEEN * (fp / step) * (fp / step) : 0;
  const l00 = lakeOf(net, c0, least);
  const l10 = dirX >= 0 ? lakeOf(net, dirX, least) : l00;
  const l01 = dirY >= 0 ? lakeOf(net, dirY, least) : l00;
  const l11 = dirXY >= 0 ? lakeOf(net, dirXY, least) : l00;
  const mask = l00 * w00 + l10 * w10 + l01 * w01 + l11 * w11;
  if (mask > 0) {
    let wobble = 0.12 * snoise(net.noise, x * 9 + 3.3, y * 9 - 1.9, z * 9 + 6.1);
    // T7: the shore's bays and inlets, finer and finer as it is seen closer (a lake close up was a straight-sided slab).
    if (mask < 1) for (let f = 27; f * fp < 0.35 && f < 60000; f *= 2.7) wobble += (SHORE / f) * snoise(net.noise, x * f + 3.3, y * f - 1.9, z * f + 6.1);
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
  const qx = x + DISP[0];
  const qy = y + DISP[1];
  const qz = z + DISP[2];
  const c = cellAt(net, qx, qy, qz);
  const half = RIVER_SHOW * 0.5;
  // How far in the thin lines are: 1 under half of LINE_FP, 0 from LINE_FP.
  const low = 1 - smooth(LINE_FP * 0.5, LINE_FP, fp);
  const faint = low > 0 ? LINE_HALF : half;
  let river = 0;
  let carve = 0;
  let bestScore = 0;
  let shownFlow = 0;
  let shownWidth = 0;
  for (let k = 0; k < 9; k += 1) {
    const s = k === 0 ? c : net.nbr[c * 8 + k - 1];
    if (s < 0) continue;
    const d = net.down[s];
    if (d < 0) continue;
    const fd = net.flow[d];
    if (fd < faint || net.height[s] < 0) continue;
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
    if (f < faint) continue;
    const width = RIVER_WIDTH * Math.sqrt(f);
    const hw = width * 0.5;
    const head = smooth(half, RIVER_SHOW, f);
    // Drawn: the real width, or close in at least the thin line's; shown by the real width against the footprint, or
    // close in as a thin line from a lower flow.
    const lw = Math.max(width, LINE_W * fp * low) * 0.5;
    // Close in a footprint soft (half of one from LINE_FP out): a line about a sample wide with a harder edge would jump
    // between neighbouring points as the meander bends it (the seam claim, 3e-6 apart).
    const soft = Math.max(0.3 * lw, 0.5 * fp * (1 + low));
    const thin = low * smooth(LINE_HALF, LINE_SHOW, f);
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
    const vhw = VALLEY * hw;
    const depth = Math.min(CARVE_MAX, CARVE_K * Math.sqrt(f)) * head;
    const cv = depth * (1 - smooth(0, vhw, dist)) * smooth(fp, 2 * fp, 2 * vhw);
    if (cv > carve) carve = cv;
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

/** From how many footprints of face on a lake shows. */
const LAKE_SEEN = 14;
const lakeOf = (net: RiverNet, c: number, least: number): number => (net.lake[c] === 1 && (least === 0 || net.wide[c] >= least) ? 1 : 0);

/** The neighbour of cell `c` in direction (dx, dy) (each -1, 0 or 1; not both 0): the table's index, -1 if none. */
export function nbrOf(net: RiverNet, c: number, dx: number, dy: number): number {
  for (let d = 0; d < 8; d += 1) if (DIRS[d * 2] === dx && DIRS[d * 2 + 1] === dy) return net.nbr[c * 8 + d];
  return -1;
}
