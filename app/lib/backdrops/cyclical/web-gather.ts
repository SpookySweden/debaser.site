import { helperKernels, roomTo, sixteenth } from './web-helper-kernels';
import { FINE, gatherAtOnce, type Gathered } from './web-hull';
import { LATTICES, sizeOf, type Lattice } from './web-ripples';

/**
 * THE WEB IN DEPTH, a lattice of it gathered: in one step (`web-hull.ts`). What could follow, DRAWING IT TOGETHER in small steps, each piece up the slope of what lies near by, is off: it was the cure for a web gathered
 * no farther than the map; at `GROW` 2 the knots are knots without it, the threads fray into strands as they should, and a moment costs 2 s less (docs/lanes/one-more-roll/stills/undrawn.png). The kernel does both (`scripts/web-kernel/gather.c`); where there is none, the sums as written.
 */
export const TOGETHER = { /** How wide "near by" is at each step (squares); no steps: not drawn together. (It was 3, then 2.) */ reach: [] as readonly number[], /** How much of the way up a piece goes, and of `reach` at most. */ part: 0.8, most: 0.9, /** Only where more lies than this (1: even), wholly from `from + over` on. */ from: 1.2, over: 2 };

/** Run together over `r` squares each way, along one way of the grid. */
function along(from: Float32Array, to: Float32Array, [nx, ny, nz]: Lattice['dim'], way: 0 | 1 | 2, r: number, round: boolean): void {
  const n = [nx, ny, nz][way];
  const step = [1, nx, nx * ny][way];
  const by = 1 / (2 * r + 1);
  const wrap = (i: number): number => (round ? ((i % n) + n) % n : Math.max(0, Math.min(n - 1, i))) * step;
  if (way === 0) {
    const [lead, last] = [0, 1].map((e) => Int32Array.from({ length: n }, (_, i) => wrap(e === 0 ? i + r + 1 : i - r)));
    for (let o = 0; o < from.length; o += nx) {
      let sum = 0;
      for (let j = -r; j <= r; j += 1) sum += from[o + wrap(j)];
      for (let i = 0; i < n; i += 1) {
        to[o + i] = sum * by;
        sum += from[o + lead[i]] - from[o + last[i]];
      }
    }
    return;
  }
  // (Whole rows at once, so that memory is read in its own order.)
  const [outer, wide] = way === 1 ? [nz, nx * ny] : [ny, nx];
  const sum = new Float32Array(nx);
  for (let q = 0; q < outer; q += 1) {
    const o = q * wide;
    sum.fill(0);
    for (let j = -r; j <= r; j += 1) for (let x = 0, a = o + wrap(j); x < nx; x += 1, a += 1) sum[x] += from[a];
    for (let i = 0; i < n; i += 1) {
      const [t, a, b] = [o + i * step, o + wrap(i + r + 1), o + wrap(i - r)];
      for (let x = 0; x < nx; x += 1) {
        to[t + x] = sum[x] * by;
        sum[x] += from[a + x] - from[b + x];
      }
    }
  }
}

/** The steps in plain sums, in place: for where there is no kernel (slower, and the same but for the last digits). */
export function togetherPlain(g: Gathered, l: Lattice): void {
  const [nx, ny, nz] = l.dim;
  const { round } = l;
  const { off } = g;
  const n = nx * ny * nz;
  const flat = nx * ny;
  let [lies, other] = [new Float32Array(n), new Float32Array(n)];
  const by = 1 / FINE;
  const [mx, my, mz] = [nx - 1, ny - 1, nz - 1];
  for (const reach of TOGETHER.reach) {
    lies.fill(0);
    // (The lattices are powers of two each way: going round is cutting off.)
    for (let z = 0, i = 0; z < nz; z += 1) for (let y = 0; y < ny; y += 1) for (let x = 0; x < nx; x += 1, i += 3) {
      const [u, v, w] = [x + off[i] * by, y + off[i + 1] * by, z + off[i + 2] * by];
      const [a, b, c] = [Math.floor(u), Math.floor(v), Math.floor(w)];
      if (!round && (a < 0 || b < 0 || c < 0 || a >= mx || b >= my || c >= mz)) continue;
      const [fu, fv, fw] = [u - a, v - b, w - c];
      const [a0, a1] = [a & mx, (a + 1) & mx];
      const [b0, b1] = [(b & my) * nx, ((b + 1) & my) * nx];
      const [c0, c1] = [(c & mz) * flat, ((c + 1) & mz) * flat];
      const [p, q, r, s] = [(1 - fu) * (1 - fv), fu * (1 - fv), (1 - fu) * fv, fu * fv];
      lies[c0 + b0 + a0] += p * (1 - fw);
      lies[c0 + b0 + a1] += q * (1 - fw);
      lies[c0 + b1 + a0] += r * (1 - fw);
      lies[c0 + b1 + a1] += s * (1 - fw);
      lies[c1 + b0 + a0] += p * fw;
      lies[c1 + b0 + a1] += q * fw;
      lies[c1 + b1 + a0] += r * fw;
      lies[c1 + b1 + a1] += s * fw;
    }
    // (Three times over so many squares is a bell as wide as `reach`.)
    for (let pass = 0; pass < 3; pass += 1) for (const way of [0, 1, 2] as const) {
      along(lies, other, l.dim, way, reach, round);
      [lies, other] = [other, lies];
    }
    const far = TOGETHER.most * reach;
    const up = (TOGETHER.part * reach * reach) / 2;
    for (let z = 0, i = 0; z < nz; z += 1) for (let y = 0; y < ny; y += 1) for (let x = 0; x < nx; x += 1, i += 3) {
      const [u, v, w] = [x + off[i] * by + 0.5, y + off[i + 1] * by + 0.5, z + off[i + 2] * by + 0.5];
      const [a, b, c] = [Math.floor(u), Math.floor(v), Math.floor(w)];
      if (!round && (a < 1 || b < 1 || c < 1 || a >= mx || b >= my || c >= mz)) continue;
      const [A, B, E] = [a & mx, (b & my) * nx, (c & mz) * flat];
      const m = lies[E + B + A];
      if (m <= TOGETHER.from) continue;
      const k = (up * Math.min(1, (m - TOGETHER.from) / TOGETHER.over)) / m;
      // (The slope at the place itself: it leans from this square's middle by how it bends.)
      for (let q = 0; q < 3; q += 1) {
        const [hi, lo] = q === 0 ? [E + B + ((a + 1) & mx), E + B + ((a - 1) & mx)] : q === 1 ? [E + ((b + 1) & my) * nx + A, E + ((b - 1) & my) * nx + A] : [((c + 1) & mz) * flat + B + A, ((c - 1) & mz) * flat + B + A];
        const past = (q === 0 ? u - a : q === 1 ? v - b : w - c) - 0.5;
        const slope = lies[hi] - lies[lo] + 2 * past * (lies[hi] + lies[lo] - 2 * m);
        off[i + q] = Math.max(-32768, Math.min(32767, Math.round(off[i + q] + Math.max(-far, Math.min(far, k * slope)) * FINE)));
      }
    }
  }
}

/** How much lies in each part of a lattice that goes round, `wide` squares each way to a part (1: even), as the kernel counts it: for places that are lent. Else null. */
export function liesLent({ off }: Gathered, l: Lattice, wide: number): Float32Array | null {
  const got = helperKernels();
  if (got === null || off.buffer !== got.memory.buffer) return null;
  const { work } = layoutOf(got.from);
  got.gathers.lies(off.byteOffset, work, l.dim[0], l.dim[1], l.dim[2], 1, wide);
  const much = 1 / (wide * wide * wide);
  const out = new Float32Array(got.memory.buffer, work, sizeOf(l) * much).slice();
  for (let i = 0; i < out.length; i += 1) out[i] *= much;
  return out;
}
/**
 * THE HELPER'S MEMORY, one piece after another: the far lattice's ripples (the only copy there is, `TAKEN`); room to work in; that lattice's places, written over its hull, and what each gave up; then the block's.
 * It is all asked for at once, so nothing that looks at it is left behind when it grows. (Until 27 December the ripples lay in a list as well, and were copied for every moment: 80 MB more in the tab.)
 */
export const workRoom = (): number => sixteenth(Math.max(WORK, 8 * sizeOf(LATTICES[1])));
/** Room for four million points as the kernel hands them (12 bytes each): twice what a moment has. */
const WORK = 48 << 20;
type Layout = { ripples: number; work: number; places: number; hull: number; hot: number; own: { places: number; hot: number }; end: number };
export function layoutOf(from: number): Layout {
  const [far, own] = LATTICES.map(sizeOf);
  const flat = LATTICES[0].dim[0] * LATTICES[0].dim[1];
  const work = from + sixteenth(far * 4);
  const places = work + workRoom();
  const hull = places + sixteenth(far * 2 + flat * 4 + 16);
  const hot = hull + sixteenth(far * 4);
  const its = hot + sixteenth(far * 2);
  const ownHot = its + sixteenth(own * 6 + 16);
  return { ripples: from, work, places, hull, hot, own: { places: its, hot: ownHot }, end: ownHot + sixteenth(own * 2) };
}
/** Whose ripples lie there (known by their list, which nothing here keeps alive), and how many numbers they are; 0: none do. */
const TAKEN = { of: new WeakSet<Float32Array>(), many: 0 };
/** The far lattice's ripples as they lie in the helper's memory, for as long as nothing there grows; null: they don't. */
export function ripplesTaken(): Float32Array | null {
  const got = helperKernels();
  return got === null || TAKEN.many === 0 ? null : new Float32Array(got.memory.buffer, got.from, TAKEN.many);
}
/** What the centre pulls: added to the potential at a square, in squares². Each way's own distance² from it, and its share of how the pull dies away. */
export type Pull = { mass: number; soft: number; away: readonly Float64Array[]; dies: readonly Float64Array[] };
/** (Farther off than the root of this many map widths it isn't felt.) */
const FELT = 0.6;
/** In plain sums, onto a potential. */
function pulled(T: Float32Array, { mass, soft, away: [DX, DY, DZ], dies: [EX, EY, EZ] }: Pull): void {
  const [nx, ny, nz] = [DX.length, DY.length, DZ.length];
  for (let z = 0, i = 0; z < nz; z += 1) for (let y = 0; y < ny; y += 1) {
    const far = DZ[z] + DY[y];
    if (far >= FELT) {
      i += nx;
      continue;
    }
    const much = mass * EZ[z] * EY[y];
    for (let x = 0; x < nx; x += 1, i += 1) {
      const q = far + DX[x];
      if (q < FELT) T[i] += (much * EX[x]) / Math.sqrt(q + soft);
    }
  }
}
/**
 * `T0` times `by`: the potential in squares², a growth in it. `pull`: what else pulls (the centre's mass). `keep`: the share of its way past its thread a dot still goes.
 * `lent`: the lists are the helper's own memory, good until the same lattice is gathered again or anything that isn't lent is asked for; else they are the asker's to keep. An empty `T0` then stands for the ripples
 * that lie there already (`ripplesTaken`).
 */
export function gathered(T0: Float32Array, by: number, l: Lattice, keep: number, pull: Pull | null = null, lent = false): Gathered {
  const [nx, ny, nz] = l.dim;
  const n = nx * ny * nz;
  const got = helperKernels();
  if (got === null) {
    let extra: Float32Array | null = null;
    if (pull !== null) pulled((extra = new Float32Array(n)), pull);
    const g = gatherAtOnce(T0, by, l, l.reach, keep, extra);
    togetherPlain(g, l);
    return g;
  }
  const { gathers, memory } = got;
  const lies = layoutOf(got.from);
  const round = l.round ? 1 : 0;
  const drawn = (off: number, room: number): void => {
    for (const reach of TOGETHER.reach) gathers.together(off, room, nx, ny, nz, round, reach, (TOGETHER.part * reach * reach) / 2, TOGETHER.most * reach, TOGETHER.from, TOGETHER.over);
  };
  if (lent && l === LATTICES[0]) {
    roomTo(got, lies.end);
    if (T0.length > 0 && !TAKEN.of.has(T0)) {
      new Float32Array(memory.buffer, lies.ripples, n).set(T0);
      Object.assign(TAKEN, { of: new WeakSet([T0]), many: n });
    }
    if (TAKEN.many !== n) throw new Error('no ripples to gather');
    const told = lies.work;
    if (pull !== null) new Float64Array(memory.buffer, told, 2 + 2 * (nx + ny + nz)).set([pull.mass, pull.soft, ...pull.away.flatMap((w) => [...w]), ...pull.dies.flatMap((w) => [...w])]);
    const far = gathers.gather_lean(lies.ripples, by, pull === null ? 0 : told, lies.hull, lies.places, lies.hot, nx, ny, nz, round, l.reach, keep);
    // (What draws together needs a number a dot to work in: after all else, as it is off.)
    if (TOGETHER.reach.length > 0) roomTo(got, lies.end + n * 4);
    drawn(lies.places, lies.end);
    return { off: new Int16Array(memory.buffer, lies.places, n * 3), hot: new Uint16Array(memory.buffer, lies.hot, n), far };
  }
  // (The block's lattice works in the room to work in, and its lists have their own place; what isn't lent is made after all that lies there, or where that would lie if none does.)
  const free = TAKEN.many === 0 ? got.from : lies.end;
  const its = lent ? { T: lies.work, places: lies.own.places, hot: lies.own.hot, end: lies.end } : { T: free, places: free + n * 8, hot: free + n * 8 + sixteenth(n * 6 + 16), end: free + n * 8 + sixteenth(n * 6 + 16) + n * 2 };
  roomTo(got, its.end);
  const T = new Float32Array(memory.buffer, its.T, n);
  for (let i = 0; i < n; i += 1) T[i] = T0[i] * by;
  if (pull !== null) pulled(T, pull);
  const far = gathers.gather(its.T, its.T + n * 4, its.places, its.hot, nx, ny, nz, round, l.reach, keep);
  drawn(its.places, its.T);
  const [a, b] = [new Int16Array(memory.buffer, its.places, n * 3), new Uint16Array(memory.buffer, its.hot, n)];
  return lent ? { off: a, hot: b, far } : { off: a.slice(), hot: b.slice(), far };
}
