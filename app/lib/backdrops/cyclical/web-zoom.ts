import { ZOOM_KERNEL } from './web-zoom-kernel';
import { D, H, pow, tileOf, TILE, W, type Tile } from './web-zoom-law';

/**
 * THE WEB'S STRANDS AND HAIRS: the web gathered ANEW, finer and finer, about one place. The first run is the whole block, coarse; each after it is a ball about the place looked at, a quarter as wide,
 * whose matter alone is dealt out again in finer dots, with ripples the coarser run could not hold. Every run falls together by its own weight, on a mesh that closes in about it, and the coarser
 * one's push is carried in at every step (`low`). So a rope is a bundle of strands because so many strands fell into it, and a hollow costs nothing: hardly any dots end there.
 *
 * Time is the growth itself (`web-cloth.ts`, `movesAt`): while nothing has met, every dot goes straight on. Pure: the same ripples, place and growth give the same dots in every browser.
 */

type V3 = readonly [number, number, number];
export type ZoomKernel = Record<'waves' | 'bands' | 'slopes' | 'drift' | 'reach' | 'laid' | 'tamed' | 'pushes' | 'pushed' | 'flows' | 'meets' | 'reread' | 'ripple' | 'cast' | 'spread' | 'carry' | 'weave' | 'strew', (...a: number[]) => number>;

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
/** What a run leaves for a finer one at a step: its push's potential, without what is finer than its squares. */
type Low = { at: Float32Array; from: V3; cell: number };
/** Parents of a run that are split alike: which, and into how many each way. Where matter lies thin its cloth is dealt out finer (`dealt`). */
export type Part = { /** Its first parent and how many. */ of: number; n: number; r: number; /** Its first dot. */ at: number; /** How wide a dot of it is. */ d: number };
/** One run. A dot is a `r`th of a parent each way; `q`: the parents, whole numbers on the lattice of parents. `middle`: what its dots' places are counted from. */
export type Run = { parts: Part[]; d: number; r: number; q: Int32Array; count: number; middle: V3; dots: Float32Array; /** The same a step of growth further on (`ahead`); without one, `dots` itself. */ on: Float32Array; /** How they move there, so that the run can go on (`further`), and how many steps it has gone. */ go: Float32Array | null; steps: number; low: Low[]; dim: Dim; fine: number; /** So many parents end within the ball. */ sure: number; /** Null: this is the whole block, which goes round. */ above: true | null; beside: Int32Array | null; ms: number };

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

/** The slope of a tile's potential, four numbers a square, made ready to be read smoothly (`ripple`): divided by what that reading takes away. */
export function slopeOf(room: Room, { at, dim, cell }: Tile): Float32Array {
  const mark = room.mark();
  const n = dim[0] * dim[1] * dim[2];
  const [re, im, br, bi] = [0, 1, 2, 3].map(() => room.take(n * 4));
  const ar = room.take(n * 4);
  const ai = room.take(n * 4);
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
  const out = new Float32Array(n * 4);
  const g = F();
  for (let i = 0; i < n; i += 1) {
    out[i * 4] = g[ar / 4 + i];
    out[i * 4 + 1] = g[ai / 4 + i];
    out[i * 4 + 2] = g[br / 4 + i];
  }
  room.back(mark);
  return out;
}

/** What all runs of a cycle share. */
export type Law = { amp: number; tiles: { slope: Float32Array; tile: Tile }[]; kernel: Room; seed: (k: number) => number };
export function lawOf(first: Float32Array, amp: number, seed: (k: number) => number, room: Room): Law {
  const half = (first.length / 2) | 0;
  const at = new Float32Array(first.length);
  // (The block's lattice begins at its back face, half the block before depth 0.)
  for (let i = 0; i < at.length; i += 1) at[i] = first[(i + half) % at.length];
  const tile: Tile = { at, dim: [256, 128, 128], cell: 1 / 256 };
  return { amp, tiles: [{ tile, slope: slopeOf(room, tile) }], kernel: room, seed };
}
function tileAt(law: Law, k: number): { slope: Float32Array; tile: Tile } {
  while (law.tiles.length <= k) {
    const tile = tileOf(law.tiles.length, law.seed(law.tiles.length));
    law.tiles.push({ tile, slope: slopeOf(law.kernel, tile) });
  }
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

/** The box most of the dots that end within lie in, whatever part they are of: all but a share `but` of the outermost each way. */
function mostOf(f: Float32Array, at: number, parts: readonly Part[], many: readonly number[], but: number): { low: number[]; high: number[] } {
  const step = Math.max(1, Math.floor(many.reduce((a, b) => a + b, 0) / 60000));
  const low: number[] = [];
  const high: number[] = [];
  for (let c = 0; c < 3; c += 1) {
    const some = Float32Array.from(parts.flatMap((p, k) => Array.from({ length: Math.floor(many[k] / step) }, (_, i) => f[at / 4 + (p.at + i * step) * 4 + c]))).sort();
    low.push(some[Math.floor(some.length * but)]);
    high.push(some[Math.ceil(some.length * (1 - but)) - 1]);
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
/** One run through all growths. `above`: the coarser one, already run; null: the whole block. */
export function fall(law: Law, { q, d, r, middle, dim, sure, split, held }: { q: Int32Array; d: number; r: number; middle: V3; dim: Dim; /** So many parents end within: the mesh follows them. */ sure: number; /** In parts of their own fineness: so many parents, each way so many, and how many of them end within. */ split?: readonly { n: number; r: number; sure: number }[]; /** A second mesh of `dim` in the first, about what is dealt out `of` ways and finer, the hollows' own matter, which begins close together and only spreads; both boxes leave a share `but` of the outermost out each way. */ held?: { dim: Dim; but: number; of: number } }, above: Run | null, top: number | readonly number[], onward = true, ahead = 0, begun: Run | null = null): Run {
  const t0 = performance.now();
  const room = law.kernel;
  const { run } = room;
  const mark = room.mark();
  const parents = q.length / 3;
  const parts: Part[] = [];
  let count = 0;
  for (const p of split ?? [{ n: parents, r, sure }]) {
    parts.push({ of: parts.reduce((a, b) => a + b.n, 0), n: p.n, r: p.r, at: count, d: (d * r) / p.r });
    count += p.n * p.r * p.r * p.r;
  }
  const at = room.take(count * 16);
  const go = room.take(count * 16);
  const F = (): Float32Array => new Float32Array(room.memory.buffer);
  F().fill(0, go / 4, go / 4 + count * 4);
  const list = room.take(q.length * 4);
  new Int32Array(room.memory.buffer, list, q.length).set(q);
  // (Told all its steps, or how far to go. It may go one step past now: what stands between the two is seen to move, `web-near.ts`.)
  const gs = typeof top === 'number' ? [...growths(top), ...(ahead > top ? [ahead] : [])] : top;
  const past = ahead > 0 && ahead === gs[gs.length - 1];
  let here: Float32Array | null = begun === null ? null : begun.on;
  // The ripples: every tile a dot's own spacing can hold.
  if (begun === null) for (let k = 0; k === 0 || TILE.cell(k) > Math.min(...parts.map((p) => p.d)) * 0.72; k += 1) {
    const { slope, tile } = tileAt(law, k);
    const m = room.mark();
    const it = put(room, slope);
    for (const p of parts) if (k === 0 || TILE.cell(k) > p.d * 0.72) run.ripple(it, ...tile.dim, list + p.of * 12, p.n, p.r, p.d / tile.cell, (0.5 * p.d) / tile.cell, go + p.at * 16, law.amp);
    room.back(m);
  }
  if (begun !== null) {
    F().set(begun.on, at / 4);
    if (begun.go !== null) F().set(begun.go, go / 4);
  } else {
    const f = F();
    for (const { of, n, r: k, at: begins, d: e } of parts) for (let i = of, o = begins * 4; i < of + n; i += 1) for (let z = 0; z < k; z += 1) for (let y = 0; y < k; y += 1) for (let x = 0; x < k; x += 1, o += 4) {
      const s = [q[i * 3] * k + x, q[i * 3 + 1] * k + y, q[i * 3 + 2] * k + z];
      for (let c = 0; c < 3; c += 1) f[at / 4 + o + c] = (s[c] + 0.5) * e - middle[c] + gs[0] * f[go / 4 + o + c];
      f[at / 4 + o + 3] = 0;
    }
  }
  // Its meshes: one about all of it (the block's own, or a box that closes in), and where a finer one is asked for, that one about the place itself.
  type Mesh = { dim: Dim; cells: number; t: number[]; re: number; im: number; push: number; flow: number; mesh: number; cell: number; from: [number, number, number] };
  const made = (of: Dim): Mesh => {
    const cells = of[0] * of[1] * of[2];
    return { dim: of, cells, t: turning(room, of), re: room.take(cells * 4), im: room.take(cells * 4), push: room.take(cells * 16), flow: room.take(cells * 16), mesh: room.take(32), cell: 0, from: [0, 0, 0] };
  };
  const whole = made(dim);
  const inner = held === undefined ? null : made(held.dim);
  const beyond = room.take(32);
  const wider = above === null ? 0 : room.take(above.dim[0] * above.dim[1] * above.dim[2] * 16);
  const hold = room.take(64 * 4);
  const low: Low[] = begun === null ? [] : [...begun.low];
  /** One mesh's push: what lies in it, laid down, and its potential; what is coarser than it can tell is taken from `its`, a coarser one's. */
  function pull(m: Mesh, its: (Low & { dim: Dim; round: boolean }) | null, round: boolean): void {
    const { cells, cell, from, re, im } = m;
    const n3 = m.dim;
    new Int32Array(room.memory.buffer, m.mesh, 4).set([...n3, round ? 1 : 0]);
    F().set([...from, 1 / cell], m.mesh / 4 + 4);
    parts.forEach((p, k) => run.laid(m.mesh, at + p.at * 16, p.n * p.r * p.r * p.r, (p.d / cell) * (p.d / cell) * (p.d / cell), re, k));
    if (FALL.tame > 0) run.tamed(re, cells, FALL.tame * Math.max(1, thickOf(F(), re, cells)));
    F().fill(0, im / 4, im / 4 + cells);
    run.waves(re, im, ...n3, ...m.t);
    const mark1 = room.mark();
    const wide = its === null ? 0 : (FALL.soft * its.cell * (FALL.soft * its.cell)) / 2;
    const own = (FALL.soft * cell * (FALL.soft * cell)) / 2;
    const K = n3.map((n) => wavesOf(n, n * cell).map((k) => k * k));
    const k2 = K.map((l) => put(room, l));
    const a = K.map((l) => put(room, l.map((k) => (its === null ? 0 : Math.exp(-k * wide)))));
    const b = K.map((l) => put(room, l.map((k) => Math.exp(-k * own))));
    run.bands(re, im, ...n3, ...k2, ...a, ...b, 1 / cells);
    run.waves(im, re, ...n3, ...m.t);
    if (its !== null) {
      // The coarser web's push, read smoothly onto this mesh: depth, then height, then along.
      const shares = [0, 1, 2].map((c) => sharesOf(n3[c], from[c], cell, its.dim[c], its.from[c], its.cell, its.round));
      let [now, shape] = [put(room, its.at), [...its.dim]];
      for (const c of [2, 1, 0]) {
        const next = [...shape];
        next[c] = n3[c];
        const share = shares[c];
        const which = room.take(n3[c] * 16);
        new Int32Array(room.memory.buffer, which, n3[c] * 4).set(share.which);
        const w = put(room, share.w);
        const inside = c === 0 ? 1 : c === 1 ? next[0] : next[0] * next[1];
        const outside = c === 0 ? next[1] * next[2] : c === 1 ? next[2] : 1;
        const out = room.take(next[0] * next[1] * next[2] * 4);
        run.reread(now, out, n3[c], which, w, inside, outside, shape[c]);
        [now, shape] = [out, next];
      }
      const f = F();
      for (let i = 0; i < cells; i += 1) {
        const v = f[now / 4 + i];
        f[re / 4 + i] += v;
        f[im / 4 + i] += v;
      }
    }
    room.back(mark1);
    run.pushes(re, m.mesh, cell, m.push);
  }
  for (let s = begun === null ? 1 : begun.steps + 1; s < gs.length; s += 1) {
    const [g, to] = [gs[s - 1], gs[s]];
    const mid = Math.sqrt(g * to);
    const keep = (g / to) * Math.sqrt(g / to);
    const over = Math.log(to / g);
    run.drift(at, go, count, mid - g);
    const its = above?.low[s - 1];
    const sures = parts.map((p, k) => (split?.[k].sure ?? sure) * p.r * p.r * p.r);
    let coarse: (Low & { dim: Dim; round: boolean }) | null = null;
    whole.cell = W / dim[0];
    whole.from = [-middle[0], -middle[1], -middle[2]];
    if (above !== null && its !== undefined) {
      coarse = { at: its.at, cell: its.cell, from: its.from.map((v, c) => v + above.middle[c] - middle[c]) as unknown as V3, dim: above.dim, round: above.above === null };
      const boxes = parts.flatMap((p, k) => (sures[k] > 0 ? [boxOf(F(), at + p.at * 16, sures[k])] : []));
      const all = held === undefined ? null : mostOf(F(), at, parts, sures, held.but);
      const a = all?.low ?? [0, 1, 2].map((c) => Math.min(...boxes.map((v) => v.low[c])));
      const b = all?.high ?? [0, 1, 2].map((c) => Math.max(...boxes.map((v) => v.high[c])));
      // (Room beside them for the near pull to die away in, so that one side doesn't feel the other round the back.)
      const roomy = (m: Mesh, lo: readonly number[], hi: readonly number[], cell: number): void => {
        m.cell = Math.max(...m.dim.map((n, c) => Math.max((hi[c] - lo[c]) / (n - 12), (hi[c] - lo[c] + 3 * FALL.soft * cell) / n)));
        m.from = [0, 1, 2].map((c) => (lo[c] + hi[c]) / 2 - (m.dim[c] * m.cell) / 2) as [number, number, number];
      };
      roomy(whole, a, b, its.cell);
      if (inner !== null && held !== undefined) {
        const most = mostOf(F(), at, parts, sures.map((v, k) => (parts[k].r >= held.of ? v : 0)), held.but);
        roomy(inner, most.low, most.high, whole.cell);
      }
      const mark1 = room.mark();
      new Int32Array(room.memory.buffer, beyond, 4).set([...above.dim, above.above === null ? 1 : 0]);
      F().set([...coarse.from, 1 / its.cell], beyond / 4 + 4);
      run.pushes(put(room, its.at), beyond, its.cell, wider);
      room.back(mark1);
    }
    if ((globalThis as any).SAY && inner) console.log(s, 'whole', whole.from.map((v,c)=>[v, v+whole.cell*dim[c]].map((x)=>(x/(globalThis as any).SAY).toFixed(2)).join('..')).join('  '), ' inner', inner.from.map((v,c)=>[v, v+inner.cell*inner.dim[c]].map((x)=>(x/(globalThis as any).SAY).toFixed(2)).join('..')).join('  '));
    pull(whole, coarse, above === null);
    if (onward) low.push({ at: F().slice(whole.im / 4, whole.im / 4 + whole.cells), from: whole.from, cell: whole.cell });
    if (inner !== null) pull(inner, { at: F().slice(whole.im / 4, whole.im / 4 + whole.cells), from: whole.from, cell: whole.cell, dim, round: false }, false);
    const out = above === null ? 0 : beyond;
    const fine = inner ?? whole;
    const massOf = (p: Part, m: Mesh): number => (p.d / m.cell) * (p.d / m.cell) * (p.d / m.cell);
    const many = (p: Part): number => p.n * p.r * p.r * p.r;
    parts.forEach((p, k) => run.pushed(fine.mesh, at + p.at * 16, go + p.at * 16, many(p), fine.push, ...(inner === null ? [out, wider, 0, 0] : [whole.mesh, whole.push, out, wider]), keep, (1 - keep) / mid, massOf(p, fine), fine.flow, k));
    if (FALL.stick > 0) {
      F().set(Float32Array.from({ length: 64 }, (_, i) => Math.exp((-FALL.stick * over * i) / 63)), hold / 4);
      if (inner !== null) {
        parts.forEach((p, k) => run.flows(whole.mesh, at + p.at * 16, go + p.at * 16, many(p), massOf(p, whole), whole.flow, k));
        run.meets(whole.mesh, at, go, count, whole.flow, hold, FALL.from, FALL.full, Math.exp(-FALL.cool * over), inner.mesh);
      }
      run.meets(fine.mesh, at, go, count, fine.flow, hold, FALL.from, FALL.full, inner === null ? Math.exp(-FALL.cool * over) : 1, 0);
    }
    run.drift(at, go, count, to - mid);
    if (past && s === gs.length - 2) here = F().slice(at / 4, at / 4 + count * 4);
  }
  const on = F().slice(at / 4, at / 4 + count * 4);
  const dots = here ?? on;
  const moves = past ? F().slice(go / 4, go / 4 + count * 4) : null;
  room.back(mark);
  return { parts, d, r, q, count, middle, dots, on, go: moves, steps: gs.length - 1, low, dim, sure, /** (Of the finer one, for the benches.) */ fine: inner?.cell ?? whole.cell, above: above === null ? null : true, beside: null, ms: performance.now() - t0 };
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
  return fall(law, { q, d: above.d / r, r, middle: place, dim, sure }, above, top, onward, ahead);
}
/** The same run a step further, `gs`: all its steps with the new last one. Its dots go on as they were going: so where one piece ends the next begins, to the last digit. */
export const further = (law: Law, run: Run, above: Run | null, gs: readonly number[], onward = true): Run => fall(law, { q: run.q, d: run.d, r: run.r, middle: run.middle, dim: run.dim, sure: run.sure }, above, gs, onward, gs[gs.length - 1], run);
