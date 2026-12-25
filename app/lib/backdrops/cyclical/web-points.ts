import { heldOf, type Cloth } from './web-cloth';
import { FINE } from './web-hull';
import { ease, LATTICES, SIDE, type Lattice } from './web-ripples';

/**
 * THE WEB IN DEPTH, made ready to be seen: the cloth of one moment as SINGLE POINTS. Each has a seat of its own in the cloth, the same at every moment, and stands where the cloth has carried that seat; the
 * page lays each into one cell, whatever its distance. So nothing is ever blurred: many points close together are a thread, few are a wisp, none is black; and what comes near doesn't grow, it opens.
 *
 * Where the cloth has fallen in and is drawn out along a thread there are many, strung along the way it is drawn (`stroke`); where it is thin, one piece in so many has one (`thin`), and stands for them all.
 */

/** One reading of the web: of which lattice, how far apart along a thread its points are (map widths), at most how many to a piece of cloth, and one in how many of the thin pieces is seen. `brick`: how wide its boxes are: nearer ones hide farther ones box by box. */
export type Reading = { of: 0 | 1; /** Over how many dots each way its stretch is read (`foldsOf`): as many as a thread's steps are long, and no more than a thread is wide. */ over: number; stroke: number; most: number; thin: number; /** And one in how many of those that have fallen in: a fine lattice has more of them than any picture shows. */ some: number; brick: number; /** What its points are worth against the coarsest's: finer cloth folds in more places, and the web must not grow lighter as the finer takes over. */ even: number; /** How loosely they stand about their thread and in their knot, a share of `LOOSE`: coarse cloth has wide squares. */ loose: number; /** Each point is a short line along its thread, as long as its share of it (`way`): so a third as many do. (Only the kernel makes them; without it they are dots.) */ lines?: boolean };
/** A point's place in its box is kept in ten bits each way. */
export const PLACES = 1024;
/** What a piece of cloth is counted in: a square this wide (map widths). */
export const PIECE = SIDE / 128;
export const READINGS: readonly [Reading, Reading] = [
  { of: 0, over: 1, stroke: 1 / 170, most: 4, thin: 100, some: 4, brick: 1 / 8, even: 0.3, loose: 0.55 },
  { of: 1, over: 3, stroke: 1 / 340, most: 3, thin: 48, some: 1, brick: 1 / 16, even: 0.64, loose: 1 },
];

/**
 * IN EACH BOX THEY COME IN `RANKS`: the first few stand for all of it from far, and each rank after them doubles their number as one comes near. So a point never moves and never goes out as one nears: others join it.
 * `at`: a point's place in its box, three times ten bits. `much`: how much it stands for (`MUCH`: so many steps to a doubling, a piece of the coarsest cloth that has fallen in twice is 1), 0: none.
 * `fold`: how far its cloth has fallen in (`foldsOf`), 255: all three ways. Boxes: `box` their corner (three each), `first` where each rank of their points begins (`RANKS` to a box, and one more). `held`: how much a finer reading says of the box.
 */
export type Grains = { brick: number; count: number; at: Uint32Array; much: Uint8Array; fold: Uint8Array; box: Float32Array; first: Uint32Array; held: Float32Array; /** Where each goes from there while the patch runs (three tens of bits, 128ths of a box, 512 is none), and the farthest any does (shares of the ball's width). Only strands and hairs have it, and `way` the points of ONE MORE ROLL OUT too. */ go?: Uint32Array; far?: number; /** Along what each lies, and how far each way: the room it fills in its strand (as `go`). */ way?: Uint32Array };
export const RANKS = 7;
/** A seat's rank: half of all have the last, a quarter the one before it, and so on. */
export const rankOf = (dice: number): number => RANKS - 1 - Math.min(RANKS - 1, Math.clz32(dice | 1));
export const MUCH = { from: -14, steps: 14 };
/** A thing's byte: `log2` in steps. */
export const byteOf = (v: number): number => Math.max(1, Math.min(255, Math.floor((Math.log2(v) - MUCH.from) * MUCH.steps + 0.5)));

/**
 * HOW MANY OF ITS THREE DIRECTIONS HAVE FALLEN IN, for every dot, 0 to 255: `FOLD.wall` where none or one has (a wall is hardly seen), 1 where two have (a thread), `FOLD.knot`
 * more where all three have (a knot). Out of the cloth's own stretch there: a direction that has fallen in is pressed to nearly nothing. READ OVER `over` DOTS EACH WAY: where cloth has fallen in, its places
 * snap to the planes of the gathering's own grid, so that along a thread it stands in steps; read from one dot to the next a step is a knot, and a thread shows as a pile of coils.
 * `way`: the direction that has fallen in the least (three to a dot, 127 to one): along the thread, if it is one; and how far even that one has fallen in (127: a knot).
 */
export const FOLD = { wall: 0.012, knot: 2, from: 0.12, soft: 0.4, /** A knot is no brighter, point for point, than so many threads: it is a crowd, not a lamp. */ bright: 1.3, /** Cloth fallen in less than this is thin: one piece in so many is seen. */ thin: 0.22 };
export const FOLD_MOST = FOLD.wall + 1 + FOLD.knot;
/** Where a point stands between two planes of the grid, in squares of it: along its thread (1: from one plane to the next, so that no step is left), about it, and how loosely a knot's crowd stands. */
export const LOOSE = { along: 1, about: 0.35, knot: 1.6 };
export function foldsOf(off: Int16Array, [nx, ny, nz]: readonly [number, number, number], over: number): { fold: Uint8Array; way: Int8Array } {
  const fold = new Uint8Array(nx * ny * nz);
  const way = new Int8Array(nx * ny * nz * 4);
  const s = over;
  const by = 0.5 / FINE / s;
  const fell = (v: number): number => 1 - ease((v - FOLD.from) / FOLD.soft);
  const round = (v: number, n: number): number => (v < 0 ? v + n : v >= n ? v - n : v);
  for (let z = 0, i = 0; z < nz; z += 1) for (let y = 0; y < ny; y += 1) for (let x = 0; x < nx; x += 1, i += 1) {
    const [xu, xd] = [((z * ny + y) * nx + round(x + s, nx)) * 3, ((z * ny + y) * nx + round(x - s, nx)) * 3];
    const [yu, yd] = [((z * ny + round(y + s, ny)) * nx + x) * 3, ((z * ny + round(y - s, ny)) * nx + x) * 3];
    const [zu, zd] = [((round(z + s, nz) * ny + y) * nx + x) * 3, ((round(z - s, nz) * ny + y) * nx + x) * 3];
    const a = 1 + by * (off[xu] - off[xd]);
    const d = 1 + by * (off[yu + 1] - off[yd + 1]);
    const f = 1 + by * (off[zu + 2] - off[zd + 2]);
    const b = (by / 2) * (off[yu] - off[yd] + off[xu + 1] - off[xd + 1]);
    const e = (by / 2) * (off[zu] - off[zd] + off[xu + 2] - off[xd + 2]);
    const g = (by / 2) * (off[zu + 1] - off[zd + 1] + off[yu + 2] - off[yd + 2]);
    // (The three stretches of an even pull: the usual sum for a square of three.)
    const q = (a + d + f) / 3;
    const p = Math.sqrt(((a - q) * (a - q) + (d - q) * (d - q) + (f - q) * (f - q) + 2 * (b * b + e * e + g * g)) / 6) + 1e-9;
    const [A, D, F, B, E, G] = [(a - q) / p, (d - q) / p, (f - q) / p, b / p, e / p, g / p];
    const half = (A * (D * F - G * G) - B * (B * F - G * E) + E * (B * G - D * E)) / 2;
    const t = Math.acos(Math.max(-1, Math.min(1, half))) / 3;
    const top = 2 * Math.cos(t);
    const most = q + p * top;
    const least = q + 2 * p * Math.cos(t + (2 * Math.PI) / 3);
    fold[i] = Math.round((255 * (FOLD.wall + fell(3 * q - most - least) + FOLD.knot * fell(most))) / FOLD_MOST);
    // The way that goes with `most`: at right angles to two rows of what is left when it is taken away; of the three pairs the clearest.
    const rows = [[A - top, B, E], [B, D - top, G], [E, G, F - top]];
    let best = [1, 0, 0];
    let clear = 1e-12;
    for (const [m, n] of [[0, 1], [0, 2], [1, 2]]) {
      const [u, v] = [rows[m], rows[n]];
      const c = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
      const l = c[0] * c[0] + c[1] * c[1] + c[2] * c[2];
      if (l > clear) [clear, best] = [l, c.map((k) => k / Math.sqrt(l))];
    }
    for (let k = 0; k < 3; k += 1) way[i * 4 + k] = Math.round(best[k] * 127);
    way[i * 4 + 3] = Math.round(fell(most) * 127);
  }
  return { fold, way };
}

/** Early on hardly anything has fallen in twice: there a sheet counts for this much, so that the thin cloth itself is seen, and the threads come out of it from 10:00 on. */
export const YOUNG = { from: 5, to: 14, wall: 0.08 };
export const wallAt = (minute: number): number => FOLD.wall + (YOUNG.wall - FOLD.wall) * (1 - ease((minute - YOUNG.from) / (YOUNG.to - YOUNG.from)));

/** Which boxes a lattice's cloth lies in, each way: the first, and how many. */
export function boundsOf(cloth: Cloth, { of, brick }: Reading): [number[], number[]] {
  const l = LATTICES[of];
  if (of === 0) return [l.from.map((v) => Math.floor(v / brick + 1e-6)), [0, 1, 2].map(() => Math.round(SIDE / brick))];
  const { off } = cloth.at[of];
  const [nx, ny, nz] = l.dim;
  const low = [1e9, 1e9, 1e9];
  const high = [-1e9, -1e9, -1e9];
  for (let z = 0, i = 0; z < nz; z += 1) for (let y = 0; y < ny; y += 1) for (let x = 0; x < nx; x += 1, i += 3) {
    const [a, b, c] = [x * FINE + off[i], y * FINE + off[i + 1], z * FINE + off[i + 2]];
    if (a < low[0]) low[0] = a;
    if (a > high[0]) high[0] = a;
    if (b < low[1]) low[1] = b;
    if (b > high[1]) high[1] = b;
    if (c < low[2]) low[2] = c;
    if (c > high[2]) high[2] = c;
  }
  const from = low.map((v, q) => Math.floor((l.from[q] + (v / FINE) * l.cell) / brick + 1e-6));
  return [from, high.map((v, q) => Math.floor((l.from[q] + (v / FINE) * l.cell) / brick + 1e-6) + 1 - from[q])];
}

/** A number for a seat, the same at every moment and in every browser. */
export const diceAt = (i: number, k: number): number => {
  let v = Math.imul(i ^ Math.imul(k, 0x9e3779b1), 0x85ebca6b);
  v ^= v >>> 13;
  v = Math.imul(v, 0xc2b2ae35);
  return (v ^ (v >>> 16)) >>> 0;
};

/** The points of one reading, in plain sums. (What the helper runs is `web-points-fast.ts`: the same, quicker.) */
export function pointsPlain(cloth: Cloth, reading: Reading): Grains {
  const { of, stroke, most, thin, brick, even } = reading;
  const l: Lattice = LATTICES[of];
  const { off, lit } = cloth.at[of];
  const [nx, ny, nz] = l.dim;
  const { fold: folds, way: ways } = foldsOf(off, l.dim, reading.over);
  const [from, [bx, by, bz]] = boundsOf(cloth, reading);
  const whole = of === 0;
  const wall = wallAt(cloth.minute);
  const cell = l.cell / FINE;
  /** A piece of this cloth against one of the coarsest. */
  const share = even * (l.cell / PIECE) * (l.cell / PIECE) * (l.cell / PIECE);
  const boxes: { at: number[]; much: number[]; fold: number[] }[] = Array.from({ length: bx * by * bz * RANKS }, () => ({ at: [], much: [], fold: [] }));
  const P = new Float64Array(24);
  for (let z = 0; z < (whole ? nz : nz - 1); z += 1) for (let y = 0; y < (whole ? ny : ny - 1); y += 1) for (let x = 0; x < (whole ? nx : nx - 1); x += 1) {
    const i = (z * ny + y) * nx + x;
    const f = Math.max(wall, (folds[i] / 255) * FOLD_MOST);
    const few = f < FOLD.thin;
    const stands = few ? thin : reading.some;
    if (diceAt(i, 99) % stands !== 0) continue;
    const face = l.edge === 0 ? 1 : ease(Math.min(x + 0.5, nx - x - 0.5, y + 0.5, ny - y - 0.5, z + 0.5, nz - z - 0.5) / (l.edge / l.cell));
    const light = lit === undefined ? 1 : lit[i] / 255;
    if (face * light === 0) continue;
    for (let q = 0; q < 8; q += 1) {
      const [u, v, w] = [q & 1, (q >> 1) & 1, q >> 2];
      const j = ((((z + w) % nz) * ny + ((y + v) % ny)) * nx + ((x + u) % nx)) * 3;
      P[q * 3] = l.from[0] + (x + u) * l.cell + off[j] * cell;
      P[q * 3 + 1] = l.from[1] + (y + v) * l.cell + off[j + 1] * cell;
      P[q * 3 + 2] = l.from[2] + (z + w) * l.cell + off[j + 2] * cell;
    }
    // Along the way the piece is drawn out the longest there are as many as it is long.
    let long = 0;
    let way = 0;
    for (let q = 0; q < 3; q += 1) {
      const a = 3 << q;
      const s = Math.sqrt((P[a] - P[0]) * (P[a] - P[0]) + (P[a + 1] - P[1]) * (P[a + 1] - P[1]) + (P[a + 2] - P[2]) * (P[a + 2] - P[2]));
      if (s > long) [long, way] = [s, q];
    }
    const n = few ? 1 : Math.max(1, Math.min(most, Math.ceil(long / stroke)));
    const much = byteOf((Math.min(FOLD.bright, f) * share * face * light * stands) / n);
    for (let k = 0; k < n; k += 1) {
      const t = [0, 1, 2].map((q) => (q === way ? (k + (diceAt(i, k * 3 + q) >>> 8) / 16777216) / n : (diceAt(i, k * 3 + q) >>> 8) / 16777216));
      // Between the planes of the grid: along its thread, a little about it, and in a knot as a crowd stands, dense in the middle and loose at its edge.
      const w = [0, 1, 2].map((q) => ways[i * 4 + q] / 127);
      const knot = ways[i * 4 + 3] / 127;
      const along = ((((diceAt(i, 20 + k) >>> 8) / 16777216 - 0.5) * LOOSE.along) / Math.max(0.5, Math.abs(w[0]), Math.abs(w[1]), Math.abs(w[2]))) * (l.cell / brick);
      const loose = [0, 1, 2].map((q) => {
        const v = 2 * ((diceAt(i, 30 + k * 3 + q) >>> 8) / 16777216) - 1;
        return (w[q] * along + (LOOSE.about * v + LOOSE.knot * knot * v * v * v * (1 + 2 * v * v * v * v)) * reading.loose * (l.cell / brick));
      });
      const p = [0, 1, 2].map((d) => {
        let v = 0;
        for (let q = 0; q < 8; q += 1) v += P[q * 3 + d] * (q & 1 ? t[0] : 1 - t[0]) * ((q >> 1) & 1 ? t[1] : 1 - t[1]) * (q >> 2 ? t[2] : 1 - t[2]);
        return v / brick - from[d] + loose[d];
      });
      const at = p.map((v, d) => (whole ? v - [bx, by, bz][d] * Math.floor(v / [bx, by, bz][d]) : v));
      const [a, b, c] = at.map(Math.floor);
      if (a < 0 || b < 0 || c < 0 || a >= bx || b >= by || c >= bz) continue;
      const box = boxes[((c * by + b) * bx + a) * RANKS + rankOf(diceAt(i, 50 + k))];
      const in10 = (v: number, whole1: number): number => Math.min(PLACES - 1, Math.floor((v - whole1) * PLACES));
      box.at.push((in10(at[2], c) << 20) | (in10(at[1], b) << 10) | in10(at[0], a));
      box.much.push(much);
      box.fold.push(folds[i]);
    }
  }
  const count = boxes.reduce((sum, b) => sum + b.at.length, 0);
  const some: number[] = [];
  for (let i = 0; i < boxes.length; i += RANKS) if (boxes.slice(i, i + RANKS).some((b) => b.at.length > 0)) some.push(i / RANKS);
  const out: Grains = { brick, count, at: new Uint32Array(count), much: new Uint8Array(count), fold: new Uint8Array(count), box: new Float32Array(some.length * 3), first: new Uint32Array(some.length * RANKS + 1), held: new Float32Array(some.length) };
  let to = 0;
  some.forEach((i, j) => {
    for (let k = 0; k < RANKS; k += 1) {
      const b = boxes[i * RANKS + k];
      out.at.set(b.at, to);
      out.much.set(b.much, to);
      out.fold.set(b.fold, to);
      to += b.at.length;
      out.first[j * RANKS + k + 1] = to;
    }
    frameOf(out, j, i, from, [bx, by], of);
  });
  return out;
}
/** A box written down: its corner, and how much a finer reading says of it. */
export function frameOf(out: Grains, j: number, i: number, from: readonly number[], [bx, by]: readonly [number, number], of: 0 | 1): void {
  const { brick } = out;
  const corner = [(from[0] + (i % bx)) * brick, (from[1] + (Math.floor(i / bx) % by)) * brick, (from[2] + Math.floor(i / (bx * by))) * brick];
  out.box.set(corner, j * 3);
  out.held[j] = of === 1 ? 0 : heldOf(LATTICES[of + 1], corner[0] + brick / 2, corner[1] + brick / 2, corner[2] + brick / 2);
}
export const listsOf = (grains: Grains): ArrayBuffer[] => [grains.at, grains.much, grains.fold, grains.box, grains.first, grains.held, ...(grains.go === undefined ? [] : [grains.go]), ...(grains.way === undefined ? [] : [grains.way])].map((list) => list.buffer as ArrayBuffer);
/** ONE MORE ROLL OUT reads the same cloth into a third as many points, each a short line along its thread. The thin cloth is thinned so far only as the threads come out of it: at 5:00 it is all there is to see. */
export const readingsOut = (minute: number): readonly Reading[] => READINGS.map((r) => ({ ...r, lines: true, most: 1, thin: Math.round(r.thin * (1 + 2 * ease((minute - YOUNG.from) / (YOUNG.to - YOUNG.from)))) }));
