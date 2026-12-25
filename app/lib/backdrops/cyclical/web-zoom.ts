import { ZOOM_KERNEL } from './web-zoom-kernel';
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
export type ZoomKernel = Record<'waves' | 'bands' | 'slopes' | 'drift' | 'reach' | 'laid' | 'tamed' | 'pushes' | 'pushed' | 'pushedin' | 'pushedout' | 'meets' | 'reread' | 'ripple' | 'cast' | 'strew' | 'between' | 'placed' | 'weft' | 'sought' | 'sown' | 'carrier_size', (...a: number[]) => number>;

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

/** How it falls. `stick`: how strongly what meets is slowed to one speed; `steps`: from `first` (a share of the last growth) on. `soft`: where a finer run takes over the pull from a coarser one, in the coarser's squares. */
export const FALL = { steps: 14, first: 0.06, stick: 4, cool: 0.5, from: 1.8, full: 5.8, soft: 1.25, tame: 0.4, part: 0.1 };
export const growths = (top: number): number[] => Array.from({ length: FALL.steps + 1 }, (_, s) => top * pow(FALL.first, 1 - s / FALL.steps));

type Dim = readonly [number, number, number];
/**
 * WHAT A RUN LEAVES FOR A FINER ONE at a step: its push's potential, without what is finer than its squares (8 MB a step), and how what lies there moves, for the woven cloths (33 MB a step). Kept for all steps of all runs that was 450 MB a run and most of what the page held.
 * So it is NOT kept: whoever needs it goes through the run again, step by step (`Again`), and has one step at a time; the sums are the same to the last digit. Only the few squares of the potential that the finer run read are kept (`Kept`): most often a thirtieth of them.
 */
export type Low = { from: V3; cell: number; kept: Kept | null };
/** `lo`: the first square of what is kept, `n`: how many each way. */
export type Kept = { lo: Dim; n: Dim; at: Float32Array };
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
/** No more numbers than this are kept of a step. */
const KEEPS = 300_000;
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
/** THE COARSER RUN AS A FINER ONE OR A LEAF READS IT, step after step. */
export type Reads = {
  /** Its next step begins: where that one's squares lie. */ step: (s: number) => { from: V3; cell: number };
  /** These squares of it are read (the first and the last, each way), at the most. `begins`: said before anything of this step is laid out: if they aren't kept the run is gone through again from here on. */ needs: (lo: readonly number[], hi: readonly number[], begins?: boolean) => void;
  /** The potential of this step, on all its squares; what isn't kept is nothing there. (Lies in the kernel till the caller's own mark.) */ hill: () => number;
  /** Which squares were read, by step, are kept from now on. */ keeps: () => void;
};
/** Read by what is kept of it, as long as that is enough; then, or `whole` from the start, it is gone through again beside. `adds`: what is read now is kept beside what was, not in its place. */
export function readsOf(room: Room, run: Run, whole = false, adds = false): Reads {
  // (The block and the box go round: all of them is read, and they are gone through quickly.)
  let again = whole || run.above === null ? falls(room, run.of, null) : null;
  let [at, now]: [number, Step | null] = [-1, null];
  const read: { lo: number[]; hi: number[]; at: Float32Array | null }[] = [];
  const [nx, ny, nz] = run.dim;
  const low = (): Low => run.low[at];
  const save = (): void => {
    // (Only while it lies there.)
    const its = read[at];
    if (its === undefined || now === null || run.above === null) return;
    const { kept } = low();
    if (adds && kept !== null) Object.assign(its, { lo: its.lo.map((v, c) => Math.min(v, kept.lo[c])), hi: its.hi.map((v, c) => Math.max(v, kept.lo[c] + kept.n[c] - 1)) });
    const n = its.hi.map((v, c) => v - its.lo[c] + 1);
    if (n.some((v) => v <= 0)) return;
    const f = new Float32Array(room.memory.buffer);
    const out = new Float32Array(n[0] * n[1] * n[2]);
    for (let z = 0, o = 0; z < n[2]; z += 1) for (let y = 0; y < n[1]; y += 1, o += n[0]) {
      const i = now.hill / 4 + ((z + its.lo[2]) * ny + y + its.lo[1]) * nx + its.lo[0];
      out.set(f.subarray(i, i + n[0]), o);
    }
    its.at = out;
  };
  return {
    step: (s) => {
      save();
      at = s;
      if (again !== null) now = again.next().value as Step;
      return low();
    },
    needs: (lo, hi, begins = false) => {
      const { dim, low: all } = run;
      // (Its mesh goes round in the transforms: what lies at one edge reads the other. Then all of that way.)
      const [a, b] = [lo.slice(), hi.slice()];
      for (let c = 0; c < 3; c += 1) if (a[c] < 0 || b[c] > dim[c] - 1) [a[c], b[c]] = [0, dim[c] - 1];
      const { kept } = all[at];
      if (again === null && (kept === null || a.some((v, c) => v < kept.lo[c] || b[c] > kept.lo[c] + kept.n[c] - 1))) {
        if (!begins) throw BEYOND;
        again = falls(room, run.of, null);
        for (let s = 0; s <= at; s += 1) now = again.next().value as Step;
      }
      const had = read[at];
      read[at] = { lo: a.map((v, c) => Math.min(v, had?.lo[c] ?? v)), hi: b.map((v, c) => Math.max(v, had?.hi[c] ?? v)), at: null };
    },
    hill: () => {
      if (now !== null) return now.hill;
      const { kept } = low();
      const to = room.take(nx * ny * nz * 4);
      if (kept === null) throw BEYOND;
      const f = new Float32Array(room.memory.buffer);
      f.fill(0, to / 4, to / 4 + nx * ny * nz);
      for (let z = 0, o = 0; z < kept.n[2]; z += 1) for (let y = 0; y < kept.n[1]; y += 1, o += kept.n[0]) f.set(kept.at.subarray(o, o + kept.n[0]), to / 4 + ((z + kept.lo[2]) * ny + y + kept.lo[1]) * nx + kept.lo[0]);
      return to;
    },
    keeps: () => {
      if (again === null || run.above === null) return;
      save();
      read.forEach((its, s) => {
        // (Where matter from far and wide ends in one knot nearly all of it is read: that is not kept.)
        if (its?.at != null) run.low[s].kept = its.at.length > KEEPS ? null : { lo: its.lo as unknown as Dim, n: its.hi.map((v, c) => v - its.lo[c] + 1) as unknown as Dim, at: its.at };
      });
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
  const [ar, ai, br, bi] = [0, 1, 2, 3].map(() => room.take(n * 4));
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
export type Law = { amp: number; tiles: Tile[]; kernel: Room; seed: (k: number) => number; /** The galaxy one steers at, whose dark halo pulls (`toward-pull.ts`); none: the web alone. */ pull?: Pull | null };
export function lawOf(first: Float32Array, amp: number, seed: (k: number) => number, room: Room): Law {
  const half = (first.length / 2) | 0;
  const at = new Float32Array(first.length);
  // (The block's lattice begins at its back face, half the block before depth 0.)
  for (let i = 0; i < at.length; i += 1) at[i] = first[(i + half) % at.length];
  return { amp, tiles: [{ at, dim: [256, 128, 128], cell: 1 / 256 }], kernel: room, seed };
}
export function tileAt(law: Law, k: number): Tile {
  while (law.tiles.length <= k) law.tiles.push(tileOf(law.tiles.length, law.seed(law.tiles.length)));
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

/** How thick matter lies, all but the thinnest `FALL.part` of it (by weight), in the squares it is laid into. */
function thickOf(f: Float32Array, at: number, cells: number): number {
  const steps = new Float64Array(256);
  let all = 0;
  for (let i = at / 4; i < at / 4 + cells; i += 1) {
    const v = f[i];
    if (v <= 0) continue;
    steps[Math.max(0, Math.min(255, Math.floor((Math.log2(v) + 8) * 8)))] += v;
    all += v;
  }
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
      const own = reachOf(room, at, count, its.from.map((v, c) => v + above.middle[c] - middle[c]), its.cell, above.dim);
      coarser.needs(own === null ? lo : lo.map((v, c) => Math.min(v, Math.floor(own[0][c]) - 3)), own === null ? hi : hi.map((v, c) => Math.max(v, Math.ceil(own[1][c]) + 3)), true);
    }
    // (From here on only for this step.)
    const step = room.mark();
    const re = room.take(cells * 4);
    run.laid(mesh, at, count, mass, re);
    if (FALL.tame > 0) run.tamed(re, cells, FALL.tame * Math.max(1, thickOf(F(), re, cells)));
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
    // (The block and the box hold all their dots, and those are many: there every square's push is worked out once.)
    if (above === null) {
      const push = room.take(cells * 16);
      run.pushes(re, mesh, cell, push);
      run.pushed(mesh, at, go, count, push, 0, 0, keep, (1 - keep) / mid, mass, flow2);
    } else run.pushedin(mesh, at, go, count, re, cell, keep, (1 - keep) / mid, mass, flow2);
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
/** Between which of the coarser run's squares its dots lie (those outside its mesh read nothing: null, all of them). */
function reachOf(room: Room, at: number, count: number, [X, Y, Z]: readonly number[], cell: number, [nx, ny, nz]: Dim): [number[], number[]] | null {
  const by = 1 / cell;
  // (Most often none lies outside, and the kernel says how far they reach.)
  const mark = room.mark();
  const ends = room.take(32);
  room.run.reach(at, count, ends);
  const f = new Float32Array(room.memory.buffer);
  const e = ends / 4;
  const [a, b] = [[(f[e] - X) * by, (f[e + 1] - Y) * by, (f[e + 2] - Z) * by], [(f[e + 4] - X) * by, (f[e + 5] - Y) * by, (f[e + 6] - Z) * by]];
  room.back(mark);
  if (a.every((v) => v >= 0) && b[0] <= nx && b[1] <= ny && b[2] <= nz) return [a, b];
  const [lo, hi] = [[1e9, 1e9, 1e9], [-1e9, -1e9, -1e9]];
  for (let i = at / 4, end = i + count * 4; i < end; i += 4) {
    const x = (f[i] - X) * by;
    const y = (f[i + 1] - Y) * by;
    const z = (f[i + 2] - Z) * by;
    if (x < 0 || y < 0 || z < 0 || x > nx || y > ny || z > nz) continue;
    if (x < lo[0]) lo[0] = x;
    if (x > hi[0]) hi[0] = x;
    if (y < lo[1]) lo[1] = y;
    if (y > hi[1]) hi[1] = y;
    if (z < lo[2]) lo[2] = z;
    if (z > hi[2]) hi[2] = z;
  }
  return lo[0] > hi[0] ? null : [lo, hi];
}
/** (No list.) */
const NONE = new Float32Array(0);
/** A run as those read it that go through it again: without its dots, which are the most of it. (What is kept of its potential is the run's own, not a copy.) */
export const bareOf = (run: Run): Run => (run.dots.length === 0 ? run : { ...run, dots: NONE, on: NONE, go: null, beside: null });
/** What is kept of a run's potential when it is made, before anybody has read it: the middle of it, this share each way (a finer run most often lies there). */
const MIDDLE = 0.5;
function keptOf(room: Room, { hill }: Step, dim: Dim): Kept {
  const n = dim.map((v) => v * MIDDLE) as unknown as Dim;
  const lo = dim.map((v, c) => (v - n[c]) / 2) as unknown as Dim;
  const f = new Float32Array(room.memory.buffer);
  const at = new Float32Array(n[0] * n[1] * n[2]);
  for (let z = 0, o = 0; z < n[2]; z += 1) for (let y = 0; y < n[1]; y += 1, o += n[0]) {
    const i = hill / 4 + ((z + lo[2]) * dim[1] + y + lo[1]) * dim[0] + lo[0];
    at.set(f.subarray(i, i + n[0]), o);
  }
  return { lo, n, at };
}
/** One run through all growths. `above`: the coarser one, already run; null: the whole block. `onward`: a finer one will be made of it. */
export function fall(law: Law, { q, d, r, middle, dim, sure, wide = W }: { q: Int32Array; d: number; r: number; middle: V3; dim: Dim; /** So many parents end within: the mesh follows them. */ sure: number; /** How wide what goes round is, if it isn't the block (`boxRun`). */ wide?: number }, above: Run | null, top: number | readonly number[], onward = true, ahead = 0, begun: Run | null = null, pulled: Pulled | null = null, watch: ((dots: Float32Array, step: number) => void) | null = null): Run {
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
  const low: Low[] = begun === null ? [] : begun.low.map((it) => ({ ...it }));
  const ends = ({ at, go }: Ends, last: boolean): void => {
    const f = new Float32Array(room.memory.buffer);
    if (!last) here = past ? f.slice(at / 4, at / 4 + count * 4) : here;
    else [on, moves] = [f.slice(at / 4, at / 4 + count * 4), past ? f.slice(go / 4, go / 4 + count * 4) : null];
  };
  for (const step of falls(room, of, begun, watch, ends)) low.push({ from: step.from, cell: step.cell, kept: onward && above !== null ? keptOf(room, step, dim) : null });
  room.back(mark);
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
  return fall(law, { q, d: W / n, r: 2, middle: [W / 2, H / 2, 0], dim, sure: 0 }, null, top, true, ahead);
}
/** The law of THE WHOLE BOX the block lies in (`web-ripples.ts`): its ripples in place of the block's own, on `n` squares each way. `from`: where its first square is. */
export function boxLawOf(at0: Float32Array, n: number, wide: number, from: V3, amp: number, seed: (k: number) => number, room: Room): Law {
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
export function nearer(law: Law, above: Run, place: V3, ball: number, top: number | readonly number[], budget: number, dim: Dim, onward = true, ahead = 0): Run {
  const { q, sure } = endsIn(above, place, ball);
  const r = Math.max(1, Math.min(16, Math.round(Math.cbrt(budget / (q.length / 3)))));
  // (A galaxy's weight rides with the matter that ends at it: the first run that feels it is run once before, coarse and without it, to see which way that went.)
  const ridden = (): V3[] => {
    const steps: Float32Array[] = [];
    const bare = fall(law, { q, d: above.d, r: 1, middle: place, dim: [64, 64, 64], sure }, above, top, false, ahead, null, null, (dots, s) => void (steps[s] = dots.slice()));
    return pathOf(steps, bare.dots, sure, (law.pull as Pull).at.map((v, c) => v - place[c]));
  };
  return fall(law, { q, d: above.d / r, r, middle: place, dim, sure }, above, top, onward, ahead, null, pulledIn(law.pull ?? null, above.pulled ?? null, place, ball, ridden));
}
/** The same run a step further, `gs`: all its steps with the new last one. Its dots go on as they were going: so where one piece ends the next begins, to the last digit. */
export const further = (law: Law, run: Run, above: Run | null, gs: readonly number[], onward = true): Run => fall(law, { q: run.q, d: run.d, r: run.r, middle: run.middle, dim: run.dim, sure: run.sure }, above, gs, onward, gs[gs.length - 1], run, run.pulled ?? null);
