import { ZOOM_KERNEL } from './web-zoom-kernel';
import { cleared } from './web-room';
import { D, H, pow, tileOf, TILE, W, type Tile } from './web-zoom-law';
import { pathOf, pulledIn, weighIn, type Pull, type Pulled } from './toward-pull';

/**
 * THE WEB'S STRANDS AND HAIRS: the web gathered ANEW, finer and finer, about one place. The first run is the whole block, coarse; each after it is a ball about the place looked at, a quarter as wide,
 * whose matter alone is dealt out again in finer dots, with ripples the coarser run could not hold. Every run falls together by its own weight, on a mesh that closes in about it, and the coarser
 * one's push is carried in at every step (`low`). So a rope is a bundle of strands because so many strands fell into it, and a hollow costs nothing: hardly any dots end there.
 *
 * Time is the growth itself (`web-cloth.ts`, `movesAt`): while nothing has met, every dot goes straight on. Pure: the same ripples, place and growth give the same dots in every browser.
 */

type V3 = readonly [number, number, number];
export type ZoomKernel = Record<'waves' | 'bands' | 'slopes' | 'drift' | 'reach' | 'laid' | 'tamed' | 'pushes' | 'pushed' | 'pushedin' | 'pushedout' | 'thicks' | 'meets' | 'reread' | 'ripple' | 'cast' | 'strew' | 'between' | 'placed' | 'weft' | 'sought' | 'sown' | 'carrier_size', (...a: number[]) => number>;

export type Room = { memory: WebAssembly.Memory; run: ZoomKernel; /** Room for so many bytes, at a sixteenth; and back to where it was. */ take: (bytes: number) => number; mark: () => number; back: (to: number) => void; most: () => number };
export function newRoom(pages = 2048): Room {
  const code = Uint8Array.from(atob(ZOOM_KERNEL), (c) => c.charCodeAt(0));
  const memory = new WebAssembly.Memory({ initial: pages });
  const its = new WebAssembly.Instance(new WebAssembly.Module(code), { env: { memory } }).exports as unknown as ZoomKernel & { __heap_base: WebAssembly.Global };
  let top = Math.ceil((its.__heap_base.value as number) / 16) * 16;
  let most = top;
  return {
    memory,
    run: its,
    take: (bytes) => {
      const at = top;
      top += Math.ceil(bytes / 16) * 16;
      most = Math.max(most, top);
      const short = top - memory.buffer.byteLength;
      if (short > 0) memory.grow(Math.ceil(short / 65536));
      return at;
    },
    mark: () => top,
    back: (to) => void (top = to),
    most: () => most,
  };
}

/** How it falls. `stick`: how strongly what meets is slowed to one speed; `first`, `rung`: the growths it goes by, each `rung` times the last, the same for every moment; `steps`: so many at the most by the end of its hour (minute 36). `soft`: where a finer run takes over the pull from a coarser one, in the coarser's squares. */
export const FALL = { steps: 19, first: 0.0096, rung: 1.22, stick: 4, cool: 0.5, from: 1.8, full: 5.8, soft: 1.25, tame: 0.4, part: 0.1 };
/**
 * FIXED RUNGS: up to now by the same growths whatever the moment, and now as the last. (Counted back from now, fourteen of them, every new chain of patches began and stepped elsewhere and was another web: threads 3 to 15 cells of a picture 600 wide from where they
 * stand with steps half as long, and at depth 4 a third of them only; by these 0 to 2. `Temp/THE-WEB/rungs.cjs`.)
 */
export const growths = (top: number): number[] => {
  const all: number[] = [];
  for (let g = FALL.first; g < top * 0.9999; g *= FALL.rung) all.push(g);
  return [...all, top];
};

type Dim = readonly [number, number, number];
/**
 * WHAT A RUN LEAVES FOR A FINER ONE at a step: its push's potential, without what is finer than its squares (8 MB a step), and how what lies there moves, for the woven cloths (33 MB a step). Kept for all steps of all runs that was 450 MB a run and most of what the page held.
 * So it is NOT kept: whoever needs it goes through the run again, step by step (`Again`), and has one step at a time; the sums are the same to the last digit. Only the few squares of the potential that the finer run read are kept (`Kept`): most often a thirtieth of them.
 */
export type Low = { from: V3; cell: number; kept: Kept | null; /** Which of its squares the finer run reads: known also when they have been let go (`ready`). */ on?: Uint8Array };
/** In bricks of 8 by 8 by 8 squares: which (`on`, one for each there is), and their numbers, one after the other. */
export type Kept = { on: Uint8Array; at: Float32Array };
/** One step of a run as it lies in the kernel, till the next: the potential, and (x, y, z and how much, four a square) how matter moves; 0: nowhere told, for in the block and the box nothing is slowed by it. */
export type Step = { from: V3; cell: number; hill: number; flow: number };
/** What lies thinner than this never meets (`FALL.from`): how it moves is told only in bricks of 8 by 8 by 8 near which something does. */
export const FLOWS = { least: 1.7 };
/** Whether a brick is told: by the squares in it and beside it. */
function bricksOf(f: Float32Array, at: number, [nx, ny, nz]: Dim): Uint8Array {
  const [bx, by, bz] = [nx / 8, ny / 8, nz / 8];
  const on = new Uint8Array(bx * by * bz);
  for (let z = 0, i = at / 4 + 3; z < nz; z += 1) for (let y = 0; y < ny; y += 1) for (let x = 0; x < nx; x += 1, i += 4) {
    if (f[i] <= FLOWS.least) continue;
    for (let c = 0; c < 8; c += 1) {
      const [a, b, d] = [(x + (c & 1 ? 1 : -1)) >> 3, (y + (c & 2 ? 1 : -1)) >> 3, (z + (c & 4 ? 1 : -1)) >> 3];
      if (a >= 0 && b >= 0 && d >= 0 && a < bx && b < by && d < bz) on[(d * by + b) * bx + a] = 1;
    }
  }
  return on;
}
/** The others are emptied. */
export function bared(f: Float32Array, at: number, dim: Dim): void {
  const on = bricksOf(f, at, dim);
  const [nx, ny] = dim;
  const [bx, by] = [nx / 8, ny / 8];
  for (let k = 0; k < on.length; k += 1) {
    if (on[k] === 1) continue;
    const [x, y, z] = [(k % bx) * 8, (Math.floor(k / bx) % by) * 8, Math.floor(k / bx / by) * 8];
    for (let q = 0; q < 64; q += 1) {
      const o = at / 4 + (((z + (q >> 3)) * ny + y + (q & 7)) * nx + x) * 4;
      f.fill(0, o, o + 32);
    }
  }
}
/** What is kept of a run's squares is less than what is asked for in the middle of a step, where it can't be gone through again any more: all is begun anew, with that from the start. */
const BEYOND = { beyond: true };
/** Something that reads a coarser run: first by what is kept of it (`again` false), and once more if that wasn't enough. */
export function tried<T>(room: Room, what: (again: boolean) => T): T {
  const mark = room.mark();
  try {
    return what(false);
  } catch (failure) {
    if (failure !== BEYOND) throw failure;
    room.back(mark);
    return what(true);
  }
}
/** What lies in the bricks that are `on`, one after the other; or, `back`, laid out from there. */
function bricked(f: Float32Array, hill: number, [nx, ny, nz]: Dim, on: Uint8Array, at: Float32Array, back: boolean): void {
  const [bx, by] = [nx / 8, ny / 8];
  void nz;
  for (let k = 0, o = 0; k < on.length; k += 1) {
    if (on[k] === 0) continue;
    const from = hill / 4 + (Math.floor(k / bx / by) * 8 * ny + (Math.floor(k / bx) % by) * 8) * nx + (k % bx) * 8;
    for (let q = 0; q < 64; q += 1, o += 8) {
      const i = from + ((q >> 3) * ny + (q & 7)) * nx;
      if (back) f.set(at.subarray(o, o + 8), i);
      else at.set(f.subarray(i, i + 8), o);
    }
  }
}
/** SO MUCH IS KEPT of all runs together (bytes): of those last read; the others are gone through again should they be asked for. */
export const KEEPING = { most: 40e6 };
let lately: Low[][] = [];
const bytesOf = (low: readonly Low[]): number => low.reduce((sum, { kept }) => sum + (kept?.at.byteLength ?? 0), 0);
function used(low: Low[]): void {
  lately = [low, ...lately.filter((it) => it !== low && it.some(({ kept }) => kept !== null))];
  let sum = 0;
  for (const [i, it] of lately.entries()) {
    sum += bytesOf(it);
    if (i > 0 && sum > KEEPING.most) for (const one of it) one.kept = null;
  }
}
const manyOn = (on: Uint8Array): number => on.reduce((sum, v) => sum + v, 0);
/** THE COARSER RUN AS A FINER ONE OR A LEAF READS IT, step after step. */
export type Reads = {
  /** Its next step begins: where that one's squares lie. */ step: (s: number) => { from: V3; cell: number };
  /** All squares between these two are read in this step (counted from its first; its mesh goes round). */ box: (lo: readonly number[], hi: readonly number[]) => void;
  /** That was all. `begins`: said before anything of this step is laid out: if not all of it is kept the run is gone through again from here on. */ asked: (begins: boolean) => void;
  /** The potential of this step, on all its squares; what isn't kept is nothing there. (Lies in the kernel till the caller's own mark.) */ hill: () => number;
  /** What was read, by step, is kept from now on. */ keeps: () => void;
};
/**
 * WHAT WAS LET GO OF A RUN IS LAID READY AGAIN, before whoever reads it begins: which of its squares are read is known from the last time, so it is gone through by itself, and the one it reads before it (`falls` begins with that). Else each is gone through inside the next: four runs lay
 * in the kernel at once for the deepest leaves, 386 MB.
 */
export function ready(room: Room, run: Run): void {
  if (run.above === null || run.low.every(({ kept }) => kept !== null) || run.low.some(({ on }) => on === undefined)) return;
  const mark = room.mark();
  let s = 0;
  for (const { hill } of falls(room, run.of, null)) {
    const its = run.low[s++];
    const on = its.on as Uint8Array;
    const at = new Float32Array(manyOn(on) * 512);
    bricked(new Float32Array(room.memory.buffer), hill, run.dim, on, at, false);
    its.kept = { on, at };
  }
  room.back(mark);
  used(run.low);
  // (Seconds go by till this piece of work is done: what the run left behind goes now.)
  cleared();
}
/** Read by what is kept of it, as long as that is enough; then, or `whole` from the start, it is gone through again beside. `adds`: what is read now is kept beside what was, not in its place. */
export function readsOf(room: Room, run: Run, whole = false, adds = false): Reads {
  // (The block and the box go round: all of them is read, and they are gone through quickly.)
  const round = run.above === null;
  let again = whole || round ? falls(room, run.of, null) : null;
  let [at, now]: [number, Step | null] = [-1, null];
  const { dim, low } = run;
  const [bx, by, bz] = dim.map((n) => n / 8);
  const read: { on: Uint8Array; at: Float32Array | null }[] = [];
  const save = (): void => {
    // (Only while it lies there.)
    const its = read[at];
    if (its === undefined || now === null || round) return;
    const { kept } = low[at];
    if (adds && kept !== null) for (let k = 0; k < its.on.length; k += 1) its.on[k] |= kept.on[k];
    its.at = new Float32Array(manyOn(its.on) * 512);
    bricked(new Float32Array(room.memory.buffer), now.hill, dim, its.on, its.at, false);
  };
  return {
    step: (s) => {
      save();
      at = s;
      if (again !== null) now = again.next().value as Step;
      return low[at];
    },
    box: (lo, hi) => {
      if (round) return;
      const { on } = (read[at] ??= { on: new Uint8Array(bx * by * bz), at: null });
      const [a, b] = [lo.map((v) => v >> 3), hi.map((v, c) => Math.min(v >> 3, (lo[c] >> 3) + [bx, by, bz][c] - 1))];
      for (let z = a[2]; z <= b[2]; z += 1) for (let y = a[1]; y <= b[1]; y += 1) for (let x = a[0]; x <= b[0]; x += 1) on[((z & (bz - 1)) * by + (y & (by - 1))) * bx + (x & (bx - 1))] = 1;
    },
    asked: (begins) => {
      const its = read[at];
      if (again !== null || its === undefined) return;
      const { kept } = low[at];
      if (kept !== null && its.on.every((v, k) => v === 0 || kept.on[k] === 1)) return;
      if (!begins) throw BEYOND;
      again = falls(room, run.of, null);
      for (let s = 0; s <= at; s += 1) now = again.next().value as Step;
    },
    hill: () => {
      if (now !== null) return now.hill;
      const { kept } = low[at];
      if (kept === null) throw BEYOND;
      const cells = dim[0] * dim[1] * dim[2];
      const to = room.take(cells * 4);
      const f = new Float32Array(room.memory.buffer);
      f.fill(0, to / 4, to / 4 + cells);
      bricked(f, to, dim, kept.on, kept.at, true);
      return to;
    },
    keeps: () => {
      if (round) return;
      if (again !== null) {
        save();
        read.forEach((its, s) => {
          if (its.at === null) return;
          low[s].kept = { on: its.on, at: its.at };
          low[s].on = its.on;
        });
      }
      used(low);
    },
  };
}
/** One run. A dot is a `r`th of a parent each way; `q`: the parents, whole numbers on the lattice of parents. `middle`: what its dots' places are counted from. */
export type Run = { d: number; r: number; q: Int32Array; count: number; middle: V3; dots: Float32Array; /** The same a step of growth further on (`ahead`); without one, `dots` itself. */ on: Float32Array; /** How they move there, so that the run can go on (`further`), and how many steps it has gone. */ go: Float32Array | null; steps: number; low: Low[]; /** All that is needed to go through it again. */ of: Falling; dim: Dim; /** So many parents end within the ball. */ sure: number; /** Null: this is the whole block, which goes round. */ above: true | null; beside: Int32Array | null; /** A galaxy's own weight in it (`toward-pull.ts`): where that sets out from, and how soft it was taken here. */ pulled?: Pulled | null; ms: number };

const tables = new Map<number, Float32Array>();
const tableOf = (n: number): Float32Array => {
  let t = tables.get(n);
  if (t === undefined) {
    t = Float32Array.from({ length: n * 2 }, (_, i) => (i < n ? Math.cos((2 * Math.PI * i) / n) : Math.sin((2 * Math.PI * (i - n)) / n)));
    tables.set(n, t);
  }
  return t;
};
const wavesOf = (n: number, size: number): number[] => Array.from({ length: n }, (_, i) => (2 * Math.PI * (i < n / 2 ? i : i - n)) / size);
const put = (room: Room, list: ArrayLike<number>): number => {
  const at = room.take(list.length * 4);
  new Float32Array(room.memory.buffer, at, list.length).set(list);
  return at;
};
/** The tables of a transform of `dim`, put into the kernel. */
const turning = (room: Room, dim: Dim): number[] => dim.map((n) => put(room, tableOf(n)));

/** The slope of a tile's potential, four numbers a square, made ready to be read smoothly (`ripple`): divided by what that reading takes away. It is four times as large as the tile and quickly made: so it is made in the kernel wherever it is read, lies there as long as that, and is kept nowhere. Where it lies. */
export function slopeIn(room: Room, { at, dim, cell }: Tile): number {
  const n = dim[0] * dim[1] * dim[2];
  // (It lies in the end where at first the waves do.)
  const out = room.take(n * 16);
  const [re, im] = [out, out + n * 4];
  const mark = room.mark();
  // (Two of the four lie in its own second half, which is laid out last: from the front, so that nothing is written over before it has been read.)
  const [ar, ai] = [0, 1].map(() => room.take(n * 4));
  const [bi, br] = [out + n * 8, out + n * 12];
  const F = (): Float32Array => new Float32Array(room.memory.buffer);
  F().set(at, re / 4);
  F().fill(0, im / 4, im / 4 + n);
  const t = turning(room, dim);
  room.run.waves(re, im, ...dim, ...t);
  const K = dim.map((m) => put(room, wavesOf(m, m * cell).map((k, i) => (i === m / 2 ? 0 : k))));
  room.run.slopes(re, im, ar, ai, br, bi, ...dim, ...K, 1 / n);
  // (Divided on the way back's own waves, which is the same.)
  const near = dim.map((m) => Float64Array.from({ length: m }, (_, i) => 3 / (2 + Math.cos((2 * Math.PI * i) / m))));
  const f = F();
  for (const list of [ar, ai, br, bi]) for (let z = 0, i = list / 4; z < dim[2]; z += 1) for (let y = 0; y < dim[1]; y += 1) {
    const by = near[2][z] * near[1][y];
    for (let x = 0; x < dim[0]; x += 1, i += 1) f[i] *= by * near[0][x];
  }
  room.run.waves(ai, ar, ...dim, ...t);
  room.run.waves(bi, br, ...dim, ...t);
  const g = F();
  for (let i = 0, o = out / 4; i < n; i += 1, o += 4) {
    g[o] = g[ar / 4 + i];
    g[o + 1] = g[ai / 4 + i];
    g[o + 2] = g[br / 4 + i];
    g[o + 3] = 0;
  }
  room.back(mark);
  return out;
}

/** What all runs of a cycle share. `tiles`: its ripples, the block's own first. */
export type Law = { amp: number; tiles: Tile[]; kernel: Room; /** (None: ripples of its own alone.) */ seed: ((k: number) => number) | null; /** The galaxy one steers at, whose dark halo pulls (`toward-pull.ts`); none: the web alone. */ pull?: Pull | null };
export function lawOf(first: Float32Array, amp: number, seed: ((k: number) => number) | null, room: Room): Law {
  const half = (first.length / 2) | 0;
  const at = new Float32Array(first.length);
  // (The block's lattice begins at its back face, half the block before depth 0.)
  for (let i = 0; i < at.length; i += 1) at[i] = first[(i + half) % at.length];
  return { amp, tiles: [{ at, dim: [256, 128, 128], cell: 1 / 256 }], kernel: room, seed };
}
export function tileAt(law: Law, k: number): Tile {
  while (law.tiles.length <= k) law.tiles.push(tileOf(law.tiles.length, law.seed?.(law.tiles.length) ?? 0));
  return law.tiles[k];
}

/** A row of one mesh read out of another: for each new square four old ones and their shares (a cubic through them). */
function sharesOf(n: number, from: number, cell: number, old: number, oldFrom: number, oldCell: number, round: boolean): { which: Int32Array; w: Float32Array } {
  const which = new Int32Array(n * 4);
  const w = new Float32Array(n * 4);
  for (let i = 0; i < n; i += 1) {
    const u = (from + (i + 0.5) * cell - oldFrom) / oldCell - 0.5;
    const f = Math.floor(u);
    const t = u - f;
    for (let k = 0; k < 4; k += 1) which[i * 4 + k] = round ? (((f - 1 + k) % old) + old) % old : Math.max(0, Math.min(old - 1, f - 1 + k));
    w[i * 4] = (-t * (t - 1) * (t - 2)) / 6;
    w[i * 4 + 1] = ((t + 1) * (t - 1) * (t - 2)) / 2;
    w[i * 4 + 2] = (-(t + 1) * t * (t - 2)) / 2;
    w[i * 4 + 3] = ((t + 1) * t * (t - 1)) / 6;
  }
  return { which, w };
}
/** The box the most of some dots lie in: all but a few of the outermost each way. */
function boxOf(f: Float32Array, at: number, count: number): { low: number[]; high: number[] } {
  const step = Math.max(1, Math.floor(count / 20000));
  const low: number[] = [];
  const high: number[] = [];
  for (let c = 0; c < 3; c += 1) {
    const some = new Float32Array(Math.floor(count / step));
    for (let i = 0; i < some.length; i += 1) some[i] = f[at / 4 + i * step * 4 + c];
    some.sort();
    low.push(some[Math.floor(some.length * 0.004)]);
    high.push(some[Math.ceil(some.length * 0.996) - 1]);
  }
  return { low, high };
}

/** Where each of its 256 steps of thickness begins, eight to a doubling: the least number that `Math.floor((Math.log2(v) + 8) * 8)` puts there, found by halving, so that not one lies in another step than by that sum. */
let begins: Float32Array | null = null;
function thickFrom(): Float32Array {
  if (begins !== null) return begins;
  const f = new Float32Array(1);
  const as = new Int32Array(f.buffer);
  const stepOf = (bits: number): number => {
    as[0] = bits;
    return Math.max(0, Math.min(255, Math.floor((Math.log2(f[0]) + 8) * 8)));
  };
  begins = new Float32Array(256);
  for (let k = 1; k < 256; k += 1) {
    let [low, high] = [1, 0x7f7fffff];
    while (high - low > 1) {
      const middle = Math.floor((low + high) / 2);
      if (stepOf(middle) >= k) high = middle;
      else low = middle;
    }
    as[0] = high;
    begins[k] = f[0];
  }
  return begins;
}
/** How thick matter lies, all but the thinnest `FALL.part` of it (by weight), in the squares it is laid into. */
function thickOf(room: Room, at: number, cells: number): number {
  const mark = room.mark();
  const from = put(room, thickFrom());
  const list = room.take(256 * 8);
  const steps = new Float64Array(room.memory.buffer, list, 256).fill(0);
  const all = room.run.thicks(at, cells, from, list);
  room.back(mark);
  let sum = 0;
  let i = 0;
  while (i < 255 && sum + steps[i] < all * FALL.part) sum += steps[i++];
  return pow(2, i / 8 - 8);
}
/** What a run is, whole: from this it can be gone through again and gives the same to the last digit. */
export type Falling = { law: Law; /** (The law's own may be another's by then.) */ pull: Pull | null; pulled: Pulled | null; above: Run | null; q: Int32Array; d: number; r: number; middle: V3; dim: Dim; sure: number; wide: number; gs: readonly number[] };
/** What there is of it when a step is done, for whoever asks. */
type Ends = { at: number; go: number; count: number };
/** A run, step by step, in `room`: after each its potential and how matter moves lie there till the next (whatever is taken from the kernel meanwhile has to be given back first). `begun`: it goes on where that one ended. */
export function* falls(room: Room, { law, pull, pulled, above, q, d, r, middle, dim, sure, wide: round, gs }: Falling, begun: Run | null, /** Shown its dots at every step's middle, where the pushes are read. */ watch: ((dots: Float32Array, step: number) => void) | null = null, /** Told before its last step, and at the end, where its dots lie. */ ends: ((it: Ends, last: boolean) => void) | null = null, /** How matter moves is wanted after each step too; else that has its room only within one. */ tells = false): Generator<Step, void> {
  if (above !== null) ready(room, above);
  const { run } = room;
  const parents = q.length / 3;
  const count = parents * r * r * r;
  const cells = dim[0] * dim[1] * dim[2];
  const at = room.take(count * 16);
  const go = room.take(count * 16);
  const F = (): Float32Array => new Float32Array(room.memory.buffer);
  F().fill(0, go / 4, go / 4 + count * 4);
  // The ripples: every tile a dot's own spacing can hold.
  if (begun === null) for (let k = 0; k === 0 || TILE.cell(k) > d * 0.72; k += 1) {
    const tile = tileAt(law, k);
    const m = room.mark();
    const it = slopeIn(room, tile);
    const list = room.take(q.length * 4);
    new Int32Array(room.memory.buffer, list, q.length).set(q);
    run.ripple(it, ...tile.dim, list, parents, r, d / tile.cell, (0.5 * d) / tile.cell, go, law.amp);
    room.back(m);
  }
  if (begun !== null) {
    F().set(begun.on, at / 4);
    if (begun.go !== null) F().set(begun.go, go / 4);
  } else {
    const f = F();
    for (let i = 0, o = 0; i < parents; i += 1) for (let z = 0; z < r; z += 1) for (let y = 0; y < r; y += 1) for (let x = 0; x < r; x += 1, o += 4) {
      const s = [q[i * 3] * r + x, q[i * 3 + 1] * r + y, q[i * 3 + 2] * r + z];
      for (let c = 0; c < 3; c += 1) f[at / 4 + o + c] = (s[c] + 0.5) * d - middle[c] + gs[0] * f[go / 4 + o + c];
      f[at / 4 + o + 3] = 0;
    }
  }
  const coarser = above === null ? null : readsOf(room, above);
  // (What was gone through before it began again.)
  if (coarser !== null && begun !== null) for (let s = 0; s < begun.steps; s += 1) coarser.step(s);
  const t = turning(room, dim);
  const im = room.take(cells * 4);
  const told = tells && above !== null ? room.take(cells * 16) : 0;
  const mesh = room.take(32);
  const beyond = room.take(32);
  const hold = room.take(64 * 4);
  for (let s = begun === null ? 1 : begun.steps + 1; s < gs.length; s += 1) {
    const [g, to] = [gs[s - 1], gs[s]];
    const mid = Math.sqrt(g * to);
    const keep = (g / to) * Math.sqrt(g / to);
    const over = Math.log(to / g);
    run.drift(at, go, count, mid - g);
    watch?.(F().subarray(at / 4, at / 4 + count * 4), s - 1);
    // The mesh: the block's own, or a box that closes in about the dots.
    let cell = above === null ? round / dim[0] : 0;
    let from: [number, number, number] = [-middle[0], -middle[1], -middle[2]];
    const its = coarser?.step(s - 1);
    const wide = its === undefined ? 0 : (FALL.soft * its.cell * (FALL.soft * its.cell)) / 2;
    if (above !== null && its !== undefined) {
      const { low: a, high: b } = boxOf(F(), at, sure * r * r * r);
      // (Room beside them for the near pull to die away in, so that one side doesn't feel the other round the back.)
      cell = Math.max(...dim.map((n, c) => Math.max((b[c] - a[c]) / (n - 12), (b[c] - a[c] + 3 * FALL.soft * its.cell) / n)));
      from = [0, 1, 2].map((c) => (a[c] + b[c]) / 2 - (dim[c] * cell) / 2) as [number, number, number];
    }
    new Int32Array(room.memory.buffer, mesh, 4).set([...dim, above === null ? 1 : 0]);
    F().set([...from, 1 / cell], mesh / 4 + 4);
    const mass = (d / cell) * (d / cell) * (d / cell);
    // (What it reads of the coarser run, before anything of this step is laid out.)
    const shares = above === null || its === undefined ? [] : [0, 1, 2].map((c) => sharesOf(dim[c], from[c] + middle[c], cell, above.dim[c], its.from[c] + above.middle[c], its.cell, above.above === null));
    if (above !== null && its !== undefined && coarser !== null && above.above !== null) {
      const [lo, hi] = [shares.map(({ which }) => which.reduce((u, v) => Math.min(u, v), 1e9)), shares.map(({ which }) => which.reduce((u, v) => Math.max(u, v), 0))];
      // (And a rim about them: the leaves woven beside this run reach a little beyond its squares.)
      coarser.box(lo.map((v) => v - RIM), hi.map((v) => v + RIM));
      strays(F(), at, count, from, cell, dim, its.from.map((v, c) => v + above.middle[c] - middle[c]), its.cell, above.dim, coarser);
      coarser.asked(true);
    }
    // (From here on only for this step.)
    const step = room.mark();
    const re = room.take(cells * 4);
    run.laid(mesh, at, count, mass, re);
    if (FALL.tame > 0) run.tamed(re, cells, FALL.tame * Math.max(1, thickOf(room, re, cells)));
    F().fill(0, im / 4, im / 4 + cells);
    run.waves(re, im, ...dim, ...t);
    const m = room.mark();
    const K = dim.map((n) => wavesOf(n, n * cell).map((k) => k * k));
    const own = (FALL.soft * cell * (FALL.soft * cell)) / 2;
    const k2 = K.map((l) => put(room, l));
    const a = K.map((l) => put(room, l.map((k) => (above === null ? 0 : Math.exp(-k * wide)))));
    const b = K.map((l) => put(room, l.map((k) => Math.exp(-k * own))));
    run.bands(re, im, ...dim, ...k2, ...a, ...b, 1 / cells);
    run.waves(im, re, ...dim, ...t);
    if (above !== null && its !== undefined && coarser !== null) {
      // The coarser web's push, read smoothly onto this mesh: depth, then height, then along.
      let [now, shape] = [coarser.hill(), [...above.dim]];
      new Int32Array(room.memory.buffer, beyond, 4).set([...above.dim, above.above === null ? 1 : 0]);
      F().set([...its.from.map((v, c) => v + above.middle[c] - middle[c]), 1 / its.cell], beyond / 4 + 4);
      // (Dots its own mesh doesn't hold are pushed by the coarser one now, while that lies there.)
      run.pushedout(mesh, at, go, count, now, beyond, its.cell, keep, (1 - keep) / mid);
      for (const c of [2, 1, 0]) {
        const next = [...shape];
        next[c] = dim[c];
        const share = shares[c];
        const which = room.take(dim[c] * 16);
        new Int32Array(room.memory.buffer, which, dim[c] * 4).set(share.which);
        const w = put(room, share.w);
        const inside = c === 0 ? 1 : c === 1 ? next[0] : next[0] * next[1];
        const outside = c === 0 ? next[1] * next[2] : c === 1 ? next[2] : 1;
        const out = room.take(next[0] * next[1] * next[2] * 4);
        run.reread(now, out, dim[c], which, w, inside, outside, shape[c]);
        [now, shape] = [out, next];
      }
      const f = F();
      for (let i = 0; i < cells; i += 1) {
        const v = f[now / 4 + i];
        f[re / 4 + i] += v;
        f[im / 4 + i] += v;
      }
    }
    room.back(m);
    if (pulled !== null && pull !== null) weighIn(new Float32Array(room.memory.buffer), [re, im], dim, from, cell, middle, pull, pulled, above?.pulled ?? null, mid, s - 1);
    const flow2 = told !== 0 ? told : room.take(cells * 16);
    // (Every square's push, where the coarser hill lay before.)
    const push = room.take(cells * 16);
    run.pushes(re, mesh, cell, push);
    if (above === null) run.pushed(mesh, at, go, count, push, 0, 0, keep, (1 - keep) / mid, mass, flow2);
    else run.pushedin(mesh, at, go, count, push, keep, (1 - keep) / mid, mass, flow2);
    if (FALL.stick > 0) {
      F().set(Float32Array.from({ length: 64 }, (_, i) => Math.exp((-FALL.stick * over * i) / 63)), hold / 4);
      run.meets(mesh, at, go, count, flow2, hold, FALL.from, FALL.full, Math.exp(-FALL.cool * over));
    }
    run.drift(at, go, count, to - mid);
    if (s === gs.length - 2) ends?.({ at, go, count }, false);
    room.back(step);
    yield { from, cell, hill: im, flow: told };
  }
  coarser?.keeps();
  ends?.({ at, go, count }, true);
}
/** The dots a mesh doesn't hold read the coarser run's squares: those about each are asked for. */
function strays(f: Float32Array, at: number, count: number, [x0, y0, z0]: readonly number[], cell: number, dim: Dim, [X, Y, Z]: readonly number[], cell2: number, dim2: Dim, coarser: Reads): void {
  const [by, by2] = [1 / cell, 1 / cell2];
  const [a, b, c] = dim.map((n) => n - 1.6);
  let last = -1;
  for (let i = at / 4, end = i + count * 4; i < end; i += 4) {
    const [x, y, z] = [(f[i] - x0) * by, (f[i + 1] - y0) * by, (f[i + 2] - z0) * by];
    if (x > 0.6 && y > 0.6 && z > 0.6 && x < a && y < b && z < c) continue;
    const [u, v, w] = [(f[i] - X) * by2, (f[i + 1] - Y) * by2, (f[i + 2] - Z) * by2];
    if (u < 0 || v < 0 || w < 0 || u > dim2[0] || v > dim2[1] || w > dim2[2]) continue;
    // (Most lie beside the one before.)
    const [p, q, r] = [Math.floor(u), Math.floor(v), Math.floor(w)];
    const name = (r * 1024 + q) * 1024 + p;
    if (name === last) continue;
    last = name;
    coarser.box([p - 3, q - 3, r - 3], [p + 3, q + 3, r + 3]);
  }
}
/** (No list.) */
const NONE = new Float32Array(0);
/** A run as those read it that go through it again: without its dots, which are the most of it. (What is kept of its potential is the run's own, not a copy.) */
export const bareOf = (run: Run): Run => (run.dots.length === 0 ? run : { ...run, dots: NONE, on: NONE, go: null, beside: null });
/** So many of the coarser run's squares more than a run reads are kept for its leaves, to every side. */
const RIM = 8;
/** One run through all growths. `above`: the coarser one, already run; null: the whole block. */
export function fall(law: Law, { q, d, r, middle, dim, sure, wide = W }: { q: Int32Array; d: number; r: number; middle: V3; dim: Dim; /** So many parents end within: the mesh follows them. */ sure: number; /** How wide what goes round is, if it isn't the block (`boxRun`). */ wide?: number }, above: Run | null, top: number | readonly number[], ahead = 0, begun: Run | null = null, pulled: Pulled | null = null, watch: ((dots: Float32Array, step: number) => void) | null = null): Run {
  const t0 = performance.now();
  const room = law.kernel;
  // (Told all its steps, or how far to go. It may go one step past now: what stands between the two is seen to move, `web-near.ts`.)
  const gs = typeof top === 'number' ? [...growths(top), ...(ahead > top ? [ahead] : [])] : top.slice();
  const past = ahead > 0 && ahead === gs[gs.length - 1];
  const of: Falling = { law, pull: law.pull ?? null, pulled, above: above === null ? null : bareOf(above), q, d, r, middle, dim, sure, wide, gs };
  const count = (q.length / 3) * r * r * r;
  const mark = room.mark();
  let here: Float32Array | null = begun === null ? null : begun.on;
  let [on, moves]: [Float32Array, Float32Array | null] = [new Float32Array(0), null];
  // (What was kept goes on with it.)
  const low: Low[] = begun === null ? [] : begun.low.map((it) => ({ ...it }));
  for (const it of begun?.low ?? []) it.kept = null;
  const ends = ({ at, go }: Ends, last: boolean): void => {
    const f = new Float32Array(room.memory.buffer);
    if (!last) here = past ? f.slice(at / 4, at / 4 + count * 4) : here;
    else [on, moves] = [f.slice(at / 4, at / 4 + count * 4), past ? f.slice(go / 4, go / 4 + count * 4) : null];
  };
  for (const step of falls(room, of, begun, watch, ends)) low.push({ from: step.from, cell: step.cell, kept: null });
  room.back(mark);
  cleared();
  return { d, r, q, count, middle, dots: here ?? on, on, go: moves, steps: gs.length - 1, low, of, dim, sure, above: above === null ? null : true, beside: null, pulled, ms: performance.now() - t0 };
}

/** The whole block, coarse: `n` dots along it. */
export function wholeRun(law: Law, top: number | readonly number[], n = 256, dim: Dim = [256, 128, 128], ahead = 0): Run {
  const p = n / 2;
  const q = new Int32Array(p * (p / 2) * (p / 2) * 3);
  for (let z = 0, i = 0; z < p / 2; z += 1) for (let y = 0; y < p / 2; y += 1) for (let x = 0; x < p; x += 1, i += 3) {
    q[i] = x;
    q[i + 1] = y;
    q[i + 2] = z - p / 4;
  }
  return fall(law, { q, d: W / n, r: 2, middle: [W / 2, H / 2, 0], dim, sure: 0 }, null, top, ahead);
}
/** The law of THE WHOLE BOX the block lies in (`web-ripples.ts`): its ripples in place of the block's own, on `n` squares each way. `from`: where its first square is. */
export function boxLawOf(at0: Float32Array, n: number, wide: number, from: V3, amp: number, seed: ((k: number) => number) | null, room: Room): Law {
  const cell = wide / n;
  const by = from.map((v) => ((-Math.round(v / cell) % n) + n) % n);
  const at = new Float32Array(at0.length);
  for (let z = 0, i = 0; z < n; z += 1) for (let y = 0; y < n; y += 1) for (let x = 0; x < n; x += 1, i += 1) at[i] = at0[(((z + by[2]) % n) * n + ((y + by[1]) % n)) * n + ((x + by[0]) % n)];
  return { amp, tiles: [{ at, dim: [n, n, n], cell }], kernel: room, seed };
}
/** The whole box, coarse: `n` dots along it, a cube `wide` across that goes round. `from`: where it begins (whole parents). */
export function boxRun(law: Law, top: number | readonly number[], n: number, wide: number, from: V3, ahead = 0): Run {
  const p = n / 2;
  const d = wide / n;
  const first = from.map((v) => Math.round(v / d / 2));
  const q = new Int32Array(p * p * p * 3);
  for (let z = 0, i = 0; z < p; z += 1) for (let y = 0; y < p; y += 1) for (let x = 0; x < p; x += 1, i += 3) {
    q[i] = first[0] + x;
    q[i + 1] = first[1] + y;
    q[i + 2] = first[2] + z;
  }
  // (Nobody asks where its dots end, only its leaves are woven, and those go through it: so it is told, and not run here.)
  const middle = from.map((v) => v + wide / 2) as unknown as V3;
  const dim: Dim = [n, n, n];
  const gs = typeof top === 'number' ? [...growths(top), ...(ahead > top ? [ahead] : [])] : top.slice();
  return { d, r: 2, q, count: (q.length / 3) * 8, middle, dots: NONE, on: NONE, go: null, steps: gs.length - 1, low: gs.slice(1).map(() => ({ from: middle.map((v) => -v) as unknown as V3, cell: wide / n, kept: null })), of: { law, pull: null, pulled: null, above: null, q, d, r: 2, middle, dim, sure: 0, wide, gs }, dim, sure: 0, above: null, beside: null, pulled: null, ms: 0 };
}
const BLOCK = [W, H, D];
/** The dots of a run that end within `ball` of a place, and those beside them, as the parents of a finer run (whole numbers on the run's own lattice of dots; unrolled about the place). */
export function endsIn(run: Run, place: V3, ball: number): { q: Int32Array; sure: number } {
  const { dots, q, r, d, middle } = run;
  const round = run.above === null;
  const found: number[] = [];
  const low = [1e9, 1e9, 1e9];
  const high = [-1e9, -1e9, -1e9];
  const to = place.map((v, c) => v - middle[c]);
  const per = BLOCK.map((v) => Math.round(v / d));
  for (let i = 0, o = 0; i < q.length; i += 3) for (let z = 0; z < r; z += 1) for (let y = 0; y < r; y += 1) for (let x = 0; x < r; x += 1, o += 4) {
    let a = dots[o] - to[0];
    let b = dots[o + 1] - to[1];
    let c = dots[o + 2] - to[2];
    let [ka, kb, kc] = [0, 0, 0];
    if (round) {
      ka = Math.round(a / W);
      kb = Math.round(b / H);
      kc = Math.round(c / D);
      a -= ka * W;
      b -= kb * H;
      c -= kc * D;
    }
    if (a * a + b * b + c * c > ball * ball) continue;
    const s = [q[i] * r + x - ka * per[0], q[i + 1] * r + y - kb * per[1], q[i + 2] * r + z - kc * per[2]];
    found.push(s[0], s[1], s[2]);
    for (let k = 0; k < 3; k += 1) {
      low[k] = Math.min(low[k], s[k] - 1);
      high[k] = Math.max(high[k], s[k] + 1);
    }
  }
  const [nx, ny, nz] = [0, 1, 2].map((k) => high[k] - low[k] + 1);
  const on = new Uint8Array(nx * ny * nz);
  for (let i = 0; i < found.length; i += 3) for (let z = -1; z <= 1; z += 1) for (let y = -1; y <= 1; y += 1) for (let x = -1; x <= 1; x += 1) on[((found[i + 2] + z - low[2]) * ny + found[i + 1] + y - low[1]) * nx + found[i] + x - low[0]] = 1;
  for (let i = 0; i < found.length; i += 3) on[((found[i + 2] - low[2]) * ny + found[i + 1] - low[1]) * nx + found[i] - low[0]] = 2;
  let many = 0;
  for (let i = 0; i < on.length; i += 1) many += on[i] > 0 ? 1 : 0;
  const out = new Int32Array(many * 3);
  let o = 0;
  // (Those that end within first.)
  for (const kind of [2, 1]) for (let z = 0, i = 0; z < nz; z += 1) for (let y = 0; y < ny; y += 1) for (let x = 0; x < nx; x += 1, i += 1) if (on[i] === kind) {
    out[o++] = x + low[0];
    out[o++] = y + low[1];
    out[o++] = z + low[2];
  }
  return { q: out, sure: found.length / 3 };
}
/** For each parent its seven neighbours on one side each way, -1 where there is none: the cloth between the dots hangs by them. */
export function besideOf(q: Int32Array): Int32Array {
  const low = [1e9, 1e9, 1e9];
  const high = [-1e9, -1e9, -1e9];
  for (let i = 0; i < q.length; i += 1) {
    low[i % 3] = Math.min(low[i % 3], q[i]);
    high[i % 3] = Math.max(high[i % 3], q[i]);
  }
  const [nx, ny, nz] = [0, 1, 2].map((k) => high[k] - low[k] + 2);
  const id = new Int32Array(nx * ny * nz).fill(-1);
  const at = (i: number): number => ((q[i + 2] - low[2]) * ny + q[i + 1] - low[1]) * nx + q[i] - low[0];
  for (let i = 0; i < q.length; i += 3) id[at(i)] = i / 3;
  const out = new Int32Array((q.length / 3) * 7);
  for (let i = 0; i < q.length; i += 3) for (let w = 1; w < 8; w += 1) out[(i / 3) * 7 + w - 1] = id[at(i) + (w & 1) + ((w >> 1) & 1) * nx + (w >> 2) * nx * ny];
  return out;
}
/** One step nearer: what ends within `ball` of the place, dealt out again as finely as `budget` dots allow. */
export function nearer(law: Law, above: Run, place: V3, ball: number, top: number | readonly number[], budget: number, dim: Dim, ahead = 0): Run {
  const { q, sure } = endsIn(above, place, ball);
  const r = Math.max(1, Math.min(16, Math.round(Math.cbrt(budget / (q.length / 3)))));
  // (A galaxy's weight rides with the matter that ends at it: the first run that feels it is run once before, coarse and without it, to see which way that went.)
  const ridden = (): V3[] => {
    const steps: Float32Array[] = [];
    const bare = fall(law, { q, d: above.d, r: 1, middle: place, dim: [64, 64, 64], sure }, above, top, ahead, null, null, (dots, s) => void (steps[s] = dots.slice()));
    return pathOf(steps, bare.dots, sure, (law.pull as Pull).at.map((v, c) => v - place[c]));
  };
  return fall(law, { q, d: above.d / r, r, middle: place, dim, sure }, above, top, ahead, null, pulledIn(law.pull ?? null, above.pulled ?? null, place, ball, ridden));
}
/** The same run a step further, `gs`: all its steps with the new last one. Its dots go on as they were going: so where one piece ends the next begins, to the last digit. */
export const further = (law: Law, run: Run, above: Run | null, gs: readonly number[]): Run => fall(law, { q: run.q, d: run.d, r: run.r, middle: run.middle, dim: run.dim, sure: run.sure }, above, gs, gs[gs.length - 1], run, run.pulled ?? null);
