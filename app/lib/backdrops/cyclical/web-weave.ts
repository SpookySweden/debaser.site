import { LEAF, perOf, rankOf, roundOf, waysOf, type Leaf, type V3 } from './web-leaves';
import { DRAWN, tideOf, type Laid } from './web-strands';
import { WEAVE_KERNEL } from './web-weave-kernel';
import { pow, TILE } from './web-zoom-law';
import { tileAt, type Law, type Low, type Room, type Run } from './web-zoom';

/**
 * THE WOVEN WEB: thin cloths, each a flat sheet of the even beginning (`web-leaves.ts`), folded by the same gravity as the web. The web's own run (`web-zoom.ts`) pushes a sheet all three ways: that bends, tilts and gathers it. What that run's mesh can't hold, the sheet's
 * own gravity does, strip by strip, on a mesh about half a cell wide; what meets is slowed to its neighbours' speed. So a hollow gets its close net and a rope its threads.
 * Three steps: `gather` (dear, once a sheet), `partsOf` (once a sheet: cut into parts of ten bytes, in boxes), `layWoven` (`web-throw.ts`, once a picture: only throws them).
 * The sums are lane A's (`Temp/WEAVE-A/maker.cjs`, `door.cjs`), after lane C's (`Temp/WEAVE-C/cloth.py`).
 */
type WeaveKernel = Record<'even' | 'rippled' | 'coarse' | 'spans' | 'strip' | 'eased' | 'waves' | 'weighs' | 'told' | 'moved' | 'loose' | 'cut' | 'seated' | 'heaped' | 'softer' | 'combed' | 'ridged' | 'ridgedat' | 'afresh' | 'joined' | 'joinedstars' | 'glided' | 'sliced' | 'hazed' | 'veiled' | 'evened' | 'starred', (...a: number[]) => number>;
/** `stays`: what lies in it from one sheet to the next: the ripples, and room for the web's flow with the bricks last put there. */
export type WeaveRoom = Omit<Room, 'run'> & { run: WeaveKernel; stays: { tiles: Map<Float32Array, number>; flow: { at: number; squares: number; bricks: Int32Array } | null } };
let code: WebAssembly.Module | null = null;
export function newWeaveRoom(pages = 256): WeaveRoom {
  code ??= new WebAssembly.Module(Uint8Array.from(atob(WEAVE_KERNEL), (c) => c.charCodeAt(0)));
  const memory = new WebAssembly.Memory({ initial: pages });
  const its = new WebAssembly.Instance(code, { env: { memory } }).exports as unknown as WeaveKernel & { __heap_base: WebAssembly.Global };
  let top = Math.ceil((its.__heap_base.value as number) / 16) * 16;
  let most = top;
  return {
    memory,
    stays: { tiles: new Map(), flow: null },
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
export const floats = (room: WeaveRoom): Float32Array => new Float32Array(room.memory.buffer);
export const put = (room: WeaveRoom, list: ArrayLike<number>): number => {
  const at = room.take(list.length * 4 + 16);
  floats(room).set(list, at / 4);
  return at;
};
export const putWhole = (room: WeaveRoom, list: ArrayLike<number>): number => {
  const at = room.take(list.length * 4 + 16);
  new Int32Array(room.memory.buffer, at, list.length).set(list);
  return at;
};

/** How it is gathered. `mesh`: a strip's squares at the end (picture widths; `early`: so much wider at the first step). `strip`: how wide a strip began (where the dots lie wider apart, by as much wider: such a leaf is pressed together as much); `least`: so many squares each has at the least, on average; `fills`: its mesh has at the most so many squares to a dot; `lap`: what share of that two lie over one another. `fine`: how much stronger every finer tile of ripples is, `tame`: what lies thicker pulls by its logarithm. `calm`: ripples shorter than that are left out, by depth.
 * `pass`, `parts`: IN A HEAP matter flies through one another. Where a leaf's dots pass each other by more than `pass` of a picture in one of the web's steps, that step goes in parts, at the most so many: in one leap across the heap they would come down anywhere, and a leaf be torn to a wash (12 cells between two that were neighbours; 2 so).
 * `own`, `clots`, `heap`: what meets is slowed by `stick`; where matter lies thicker still, by more, till it lies `heap` times the even: up to `own`, and up to `clots` against the web's flow, which all leaves share, as far as it lies ROUND there (`roundish` in cloth.c). At one number for both, as now, that makes no difference: slowed harder where it lies round, a knot came to lumps and a rope's strands to kinks; what draws a knot's strands into its middle is `web-strands.ts`. */
export const WEAVE = { mesh: 0.0018, early: 0.8, slack: 1.35, strip: 0.5, lap: 0.25, least: 60, fills: 5, fine: 1.15, tame: 1.5, calm: [0.003, 0.003, 0.0018, 0, 0, 0, 0, 0, 0], soft: 1.25, stick: 4, cool: 0.5, pass: 0.12, parts: 4, clots: 8, own: 8, heap: 24 };
/** What the web hands a sheet: its finest run, the one round that (the same, where it is the block itself), and the law of its ripples. `ends`: how many of the steps lie before now. */
export type Ground = { law: Law; near: Run; far: Run; gs: readonly number[]; /** The place it is all counted from, its picture's width (map widths). */ middle: V3; wide: number; depth: number };
/** A gathered sheet: its dots, in squares: x y z heat, in picture widths from the ground's middle; and how they move, with what a dot weighs. */
export type Sheet = { leaf: Leaf; middle: V3; wide: number; at: Float32Array; go: Float32Array; ms: number; dots: number };

const tables = new Map<number, Float32Array>();
const tableOf = (n: number): Float32Array => {
  let t = tables.get(n);
  if (t === undefined) tables.set(n, (t = Float32Array.from({ length: n * 2 }, (_, i) => (i < n ? Math.cos((2 * Math.PI * i) / n) : Math.sin((2 * Math.PI * (i - n)) / n)))));
  return t;
};
/** A strip's mesh: powers of two both ways, its squares between `least` and `slack` times that: whatever is fewest. */
function meshOf(ls: number, lt: number, least: number): [number, number, number] {
  const up = (v: number): number => {
    let n = 8;
    while (n < v - 1e-6) n *= 2;
    return n;
  };
  let best = [0, 1e9, 1e9];
  for (let i = 0; i <= 12; i += 1) {
    const cell = Math.max(least * (1 + ((WEAVE.slack - 1) * i) / 12), ls / 1024, lt / 1024);
    const [nx, ny] = [up(ls / cell), up(lt / cell)];
    if (nx * ny < best[1] * best[2]) best = [cell, nx, ny];
  }
  return [Math.max(least, ls / best[1], lt / best[2]), best[1], best[2]];
}
/** THE BLOCK'S OWN RIPPLES, CALMER, for a leaf seen from so far that a cell is as wide as they are: gas holds up against its finest ripples, so fewer threads form, and greater ones (lane C's law 5). Only for the leaf: the web that pushes it stays as it is. `by`: how far each is spread, in its squares. */
const calmed = new WeakMap<Float32Array, { by: number; slope: Float32Array }>();
function calmer(slope: Float32Array, dim: readonly number[], by: number): Float32Array {
  const had = calmed.get(slope);
  if (had?.by === by) return had.slope;
  const reach = Math.ceil(4 * by);
  const share = Array.from({ length: reach + 1 }, (_, i) => Math.exp((-0.5 * i * i) / (by * by)));
  const all = share[0] + 2 * share.slice(1).reduce((a, b) => a + b, 0);
  let from = slope;
  let step = 4;
  for (const n of dim) {
    const to = new Float32Array(from.length);
    const row = step * n;
    for (let b = 0; b < from.length; b += row) for (let i = 0; i < row; i += 1) {
      let sum = (share[0] / all) * from[b + i];
      for (let j = 1; j <= reach; j += 1) sum += (share[j] / all) * (from[b + ((i + j * step) % row)] + from[b + ((i - j * step + row) % row)]);
      to[b + i] = sum;
    }
    from = to;
    step = row;
  }
  calmed.set(slope, { by, slope: from });
  return from;
}
const { side: SIDE } = LEAF;
/** One sheet gathered. */
export function gather(room: WeaveRoom, { law, near, far, gs, middle: mid, wide: P, depth }: Ground, leaf: Leaf): Sheet {
  const t0 = performance.now();
  const { run, take, stays } = room;
  // (What stays is put in once, below all else: so a small sheet doesn't cost as much to begin as a great one.)
  const gap = leaf.step / LEAF.dots;
  const holds = (k: number): boolean => k === 0 || TILE.cell(k) / P / gap >= 0.72;
  const slopeAt = (k: number): Float32Array => {
    const { slope, tile } = tileAt(law, k);
    const by = (WEAVE.calm[depth] * P) / tile.cell;
    return k === 0 && by > 0.3 ? calmer(slope, tile.dim, by) : slope;
  };
  for (let k = 0; holds(k); k += 1) {
    const slope = slopeAt(k);
    if (!stays.tiles.has(slope)) stays.tiles.set(slope, put(room, slope));
  }
  // (The block's own mesh, at the first depth, is smaller than all the others: then a larger room is taken.)
  const squares = near.dim[0] * near.dim[1] * near.dim[2] * 4;
  if (stays.flow === null || stays.flow.squares < squares) {
    stays.flow = { at: take(squares * 4), squares, bricks: new Int32Array(0) };
    floats(room).fill(0, stays.flow.at / 4, stays.flow.at / 4 + squares);
  }
  const flows = stays.flow;
  const start = room.mark();
  const F = (): Float32Array => floats(room);
  const { blocks: which, way, number, step: apart } = leaf;
  const [a, b] = waysOf(way);
  const unit = (c: number): number[] => [0, 1, 2].map((k) => (k === c ? 1 : 0));
  const [E1, E2, E3] = [a, b, way].map((c) => put(room, [...unit(c), 0]));
  // (Counted from the ground's middle, in picture widths: where the leaf's own first dot began.)
  const first = [0, 0, 0];
  first[a] = 0.5 * gap - mid[a] / P;
  first[b] = 0.5 * gap - mid[b] / P;
  first[way] = number / perOf(depth) - mid[way] / P;
  // (Its squares are counted from the first row there is.)
  let [u0, v0, v1] = [1e9, 1e9, -1e9];
  for (let i = 0; i < which.length; i += 2) {
    u0 = Math.min(u0, which[i]);
    v0 = Math.min(v0, which[i + 1]);
    v1 = Math.max(v1, which[i + 1] + 1);
  }
  first[a] += u0 * SIDE * gap;
  first[b] += v0 * SIDE * gap;
  const nt = (v1 - v0) * SIDE;
  const mine = which.map((v, i) => v - (i % 2 === 0 ? u0 : v0));
  const blocks = which.length / 2;
  const n = blocks * SIDE * SIDE;
  const B0 = putWhole(room, mine);
  const DS = put(room, [...unit(a).map((v) => v * gap), 0]);
  const DT = put(room, [...unit(b).map((v) => v * gap), 0]);
  const [at, go, push, slow] = [0, 1, 2, 3].map(() => take(n * 16));
  F().fill(0, slow / 4, slow / 4 + n * 4);
  run.even(B0, blocks, put(room, first), DS, DT, put(room, new Float32Array(nt).fill(1)), at, go);
  // The ripples: every tile its dots can hold.
  const place = take(24);
  for (let k = 0; holds(k); k += 1) {
    const { tile } = tileAt(law, k);
    const dots = tile.cell / P / gap;
    const it = stays.tiles.get(slopeAt(k)) as number;
    new Float64Array(room.memory.buffer, place, 3).set(mid);
    const calm = (WEAVE.calm[depth] * P) / tile.cell;
    let more = 1;
    for (let i = 0; i < k; i += 1) more *= WEAVE.fine;
    run.rippled(it, ...tile.dim, tile.cell, place, P, at, go, blocks, (law.amp / P) * more * (k > 0 ? Math.exp(-2 * calm * calm) : 1), dots > 24 ? 8 : dots > 12 ? 4 : dots > 6 ? 2 : 1, DS, DT);
  }
  /** `on`: how far the web has gone on since its hill was taken. */
  const boxOf = (r: Run, low: Low, on: readonly number[]): [number, number] => {
    const c = low.cell / P;
    const box = take(32);
    new Int32Array(room.memory.buffer, box, 4).set([...r.dim, r.above === null ? 1 : 0]);
    F().set([...low.from.map((v, i) => (v + r.middle[i] - mid[i]) / P + on[i]), 1 / c], box / 4 + 4);
    return [box, c];
  };
  /** The flow's bricks laid out on their mesh. */
  const flowIn = (r: Run, { flow }: Low): number => {
    if (flow === undefined || r.above === null) return 0;
    const [nx, ny] = r.dim;
    const f = F();
    const [bx, by] = [nx / 8, ny / 8];
    const rows = (k: number, each: (at: number, q: number) => void): void => {
      const [x, y, z] = [(k % bx) * 8, (Math.floor(k / bx) % by) * 8, Math.floor(k / bx / by) * 8];
      for (let q = 0; q < 64; q += 1) each(flows.at / 4 + (((z + (q >> 3)) * ny + y + (q & 7)) * nx + x) * 4, q);
    };
    for (const k of flows.bricks) rows(k, (at) => f.fill(0, at, at + 32));
    flow.bricks.forEach((k, j) => rows(k, (at, q) => f.set(flow.at.subarray(j * 2048 + q * 32, j * 2048 + q * 32 + 32), at)));
    flows.bricks = flow.bricks;
    return flows.at;
  };
  // The strips, side by side; where two lie over one another the squares of their shares sum to one.
  // (Never so many that one holds hardly anything: each costs a mesh of its own.)
  const many = Math.max(1, Math.min(Math.round((nt * gap) / (WEAVE.strip * apart)), Math.ceil(blocks / WEAVE.least)));
  const step = nt / many;
  const half = (WEAVE.lap * step) / 2;
  const turn = (x: number): number => Math.max(0, Math.min(1, x));
  const strips: { list: number; count: number; share: number }[] = [];
  for (let j = 0; j < many; j += 1) {
    const [from, to] = [j * step, (j + 1) * step];
    const share = Float32Array.from({ length: nt }, (_, i) => {
      const r = i + 0.5;
      const v = (j === 0 ? 1 : Math.sin((Math.PI / 2) * turn((r - from + half) / (2 * half)))) * (j === many - 1 ? 1 : Math.cos((Math.PI / 2) * turn((r - to + half) / (2 * half))));
      return v < 1e-6 ? 0 : v;
    });
    const list: number[] = [];
    for (let k = 0; k < blocks; k += 1) {
      const r = mine[k * 2 + 1] * SIDE;
      if (r + SIDE > from - half && r < to + half) list.push(k);
    }
    if (list.length > 0) strips.push({ list: putWhole(room, list), count: list.length, share: put(room, share) });
  }
  {
    const f = F();
    for (let o = 0; o < n * 4; o += 4) for (let c = 0; c < 3; c += 1) f[at / 4 + o + c] += gs[0] * f[go / 4 + o + c];
  }
  const lies = take(16);
  const steps = gs.length - 1;
  /** How the leaf goes as a whole, and how fast its dots pass one another (by some of them). */
  const goes = (): [number[], number] => {
    const f = F();
    const mean = [0, 0, 0];
    let [all, many] = [0, 0];
    for (let i = go / 4; i < go / 4 + n * 4; i += 61 * 4) {
      many += 1;
      for (let c = 0; c < 3; c += 1) {
        mean[c] += f[i + c];
        all += f[i + c] * f[i + c];
      }
    }
    for (let c = 0; c < 3; c += 1) mean[c] /= many;
    return [mean, Math.sqrt(Math.max(0, all / many - mean[0] * mean[0] - mean[1] * mean[1] - mean[2] * mean[2]))];
  };
  /** One of the web's steps, whole or in parts. */
  const next = (s: number): [number, number][] => {
    const long = gs[s + 1] - gs[s];
    const parts = Math.max(1, Math.min(WEAVE.parts, Math.ceil((goes()[1] * long) / WEAVE.pass)));
    return Array.from({ length: parts }, (_, i) => [gs[s] + (long * i) / parts, i === parts - 1 ? gs[s + 1] : gs[s] + (long * (i + 1)) / parts]);
  };
  for (let s = 0; s < steps; s += 1) for (const [g, to] of next(s)) {
    const m0 = room.mark();
    const middle = Math.sqrt(g * to);
    // (The web's hill is there once a step, at its middle: for a part before or after that it is carried along with the leaf.)
    const since = middle - Math.sqrt(gs[s] * gs[s + 1]);
    const on = g === gs[s] && to === gs[s + 1] ? [0, 0, 0] : goes()[0].map((v) => v * since);
    const keep = (g / to) * Math.sqrt(g / to);
    const by = (1 - keep) / middle;
    const over = Math.log(to / g);
    // (Read by how thick matter lies, evenly from where slowing begins to `heap`: up to the first `full` as ever, from there on to `clots`.)
    const holds1 = (from: number, full: number, clots: number): number => put(room, Float32Array.from({ length: 64 }, (_, i) => {
      const k = from + ((WEAVE.heap - from) * i) / 63;
      return Math.exp(-over * (k < full ? (WEAVE.stick * (k - from)) / (full - from) : WEAVE.stick + ((clots - WEAVE.stick) * (k - full)) / (WEAVE.heap - full)));
    }));
    const [hold, rest, hold2] = [holds1(1.8, 5.8, WEAVE.own), holds1(1.8, 5.8, WEAVE.clots), holds1(1.5, 4.5, WEAVE.own)];
    const [box, c] = boxOf(near, near.low[s], on);
    const [box2] = boxOf(far, far.low[s], on);
    const hill = put(room, near.low[s].at);
    const hill2 = near === far ? hill : put(room, far.low[s].at);
    run.coarse(at, go, push, blocks, middle - g, box, hill, box2, hill2, flowIn(near, near.low[s]), 1 / (P * P), 1 / P, hold, rest, 5.8, 1.8, WEAVE.heap, Math.exp(-WEAVE.cool * over));
    const soft = (WEAVE.soft * c * (WEAVE.soft * c)) / 2;
    const pad = 5 * WEAVE.soft * c;
    for (const { list, count, share } of strips) {
      const m1 = room.mark();
      run.spans(at, list, count, E1, E2, 0.003, lies);
      const [s0, s1, t1, t2] = F().slice(lies / 4, lies / 4 + 4);
      const [ls, lt] = [s1 - s0 + 2 * pad, t2 - t1 + 2 * pad];
      const [cell, nx, ny] = meshOf(ls, lt, Math.max(WEAVE.mesh * (1 + WEAVE.early * (1 - s / (steps - 1))), Math.sqrt((ls * lt) / (WEAVE.fills * count * SIDE * SIDE))));
      const q = nx * ny;
      const [m, re, im] = [0, 1, 2].map(() => take(q * 4));
      const f = take(q * 16);
      const waves = (N: number): Float32Array => Float32Array.from({ length: N }, (_, x) => (x === N / 2 ? 0 : (2 * Math.PI * (x < N / 2 ? x : x - N)) / (N * cell)));
      const held = (N: number): Float32Array => Float32Array.from({ length: N }, (_, x) => {
        const k = (2 * Math.PI * (x <= N / 2 ? x : x - N)) / (N * cell);
        return Math.exp(-k * k * soft);
      });
      run.strip(at, go, list, count, B0, share, E1, E2, E3, s0 - pad, t1 - pad, 1 / cell, nx, ny, (gap / cell) * (gap / cell), m, f);
      run.eased(m, re, im, q, WEAVE.tame);
      const [tx, ty] = [put(room, tableOf(nx)), put(room, tableOf(ny))];
      run.waves(re, im, nx, ny, 1, tx, ty, ty);
      run.weighs(re, im, nx, ny, put(room, waves(nx)), put(room, waves(ny)), put(room, held(nx)), put(room, held(ny)), 1 / q);
      run.waves(im, re, nx, ny, 1, tx, ty, ty);
      run.told(at, go, push, slow, list, count, B0, share, E1, E2, E3, s0 - pad, t1 - pad, 1 / cell, nx, ny, m, f, re, im, hold2, 1.5, WEAVE.heap, 2 * c, 0.4 / (to - g) / by);
      room.back(m1);
    }
    run.moved(at, go, push, slow, n, keep, by, to - middle);
    room.back(m0);
  }
  const f = F();
  const out: Sheet = { leaf, middle: mid, wide: P, at: f.slice(at / 4, at / 4 + n * 4), go: f.slice(go / 4, go / 4 + n * 4), ms: performance.now() - t0, dots: n };
  room.back(start);
  return out;
}

/**
 * WHERE A FINER LEAF COMES FROM: every bit of it lies in a leaf of the depth before, or beside it: that one stands for four, and each of the four begins as that one. So on the way in the four set out from one place, and nothing is there twice.
 * A part only knows where on its own leaf it is; whoever holds both leaves joins them (`web-throw.ts`): so they can be woven in any order, by anybody.
 */
export const KEEPS = 20_000;
const idOf = (u: number, v: number): number => (v + 65536) * 131072 + u + 65536;
const idsOf = (which: Int32Array): Map<number, number> => {
  const id = new Map<number, number>();
  for (let b = 0; b < which.length; b += 2) id.set(idOf(which[b], which[b + 1]), b / 2);
  return id;
};
/** The leaf of the depth before that a leaf begins in, and which of the four it is (0 to 3). */
const comesFrom = (number: number): readonly [number, number] => {
  const m = Math.floor((number + 1) / 4);
  return [m, number + 1 - 4 * m];
};
/** A sheet's dots in sixteen bits, for the finer ones that set out from it, and to be drawn afresh from nearer: place, and heat by its logarithm (256 to a doubling, from -64; map widths). */
function keptOf({ at, wide }: Pick<Sheet, 'at' | 'wide'>): Int16Array {
  const out = new Int16Array(at.length);
  for (let i = 0; i < at.length; i += 4) {
    for (let c = 0; c < 3; c += 1) out[i + c] = Math.max(-32767, Math.min(32767, Math.round(at[i + c] * KEEPS)));
    out[i + 3] = Math.max(-32767, Math.min(32767, Math.round((Math.log2(at[i + 3] * wide * wide + 1e-18) + 64) * 256) - 16384));
  }
  return out;
}
/** The first of a leaf's squares, along and across. */
const firstOf = (which: Int32Array): readonly [number, number] => {
  let [u0, v0] = [1e9, 1e9];
  for (let i = 0; i < which.length; i += 2) {
    u0 = Math.min(u0, which[i]);
    v0 = Math.min(v0, which[i + 1]);
  }
  return [u0, v0];
};

/** How a sheet is cut. `boxes`: so many a way over `reach` (picture widths) each way. `cells`: parts to a picture's width, `per`: so many at the most in one of a rope's cells, from three leaves together. `gap`: a galaxy to a cube of even matter so wide (map widths); `stars`: from which depth on they are dealt, and which: those of a `luck` from so much to so much (the brightest have least). A finer depth has all those of the ones before, and its own. `on`: they shine where matter has drawn together: on a piece of leaf less than so many times as thick as it began one is as faint as one of so much more luck, by the power `by`; those with more than `none` aren't kept, by depth; `seen`: of a leaf that has more than so many (one through a heap may have a million) only the brightest are. `most`: a leaf that fills a heap would come to twenty million parts: it is cut into about so many, each worth as much more. */
export const PARTS = { boxes: 24, reach: 0.8, cells: 380, per: 3, loose: 96, gap: 1 / 2000, stars: [{ depth: 3, luck: [0, 1 / 32] }, { depth: 4, luck: [1 / 32, 1] }, { depth: 5, luck: [1, 9] }], on: 5, by: 1.6, none: [6, 6, 6, 6, 6, 20, 20, 20, 20], seen: 24000, most: 4.5e6 };
/** A sheet ready to be thrown: eight numbers a part, in boxes, with the balls those lie in; and its galaxies, eight numbers each (`weave.c`). */
export type Woven = { /** Its rank, for how many leaves it stands and how far apart its dots lie (`web-leaves.ts`). */ rank: number; stands: number; step: number; depth: number; way: number; number: number; /** Where it is counted from, and its picture's width (map widths). */ middle: V3; wide: number; /** Its squares, and the first of them; its dots, if a finer one may set out from it. */ blocks: Int32Array; begins: readonly [number, number]; kept: Int16Array | null; count: number; first: Int32Array; balls: Float32Array; parts: Uint16Array; stars: Float32Array };
const mixed = (a: number, b: number): number => {
  let t = Math.imul(a ^ (a >>> 15), 1 | a) ^ b;
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return (t ^ (t >>> 14)) >>> 0;
};
const fold = (v: number, n: number): number => ((v % n) + n) % n;
/** THE GALAXIES BEYOND THE MAP: as many to its own leaf's ground as the map has (`all` to a map's width squared), on the other leaves of the box a few; anywhere on the cloth, as the map's are, and always the same ones. */
export const BEYOND = { all: 36_000, others: 0.1 };
function boxStars({ leaf: { way, number, blocks: which, step, seen = which.length / 2 }, at, wide }: Sheet): Float32Array {
  const gap = (wide / LEAF.dots) * step;
  const rate = BEYOND.all * gap * gap * (way === 2 && number === 0 ? 1 : BEYOND.others);
  const [u1, v1] = firstOf(which);
  const id = idsOf(which);
  const out: number[] = [];
  for (let b = 0; b < seen; b += 1) for (let j = 0; j < SIDE; j += 1) for (let i = 0; i < SIDE; i += 1) {
    const [u, v] = [which[b * 2] * SIDE + i, which[b * 2 + 1] * SIDE + j];
    const name = mixed(mixed(u + 7919 * (number * 3 + way), 71), v);
    let many = Math.floor(rate);
    if (name / 4294967296 < rate - many) many += 1;
    for (let q = 0; q < many; q += 1) {
      const [fu, fv, luck, dice] = [1, 2, 3, 4].map((c) => mixed(name + c * 7919, q * 31 + c) / 4294967296);
      const dot = (x: number, y: number): number => ((id.get(idOf((u + x) >> 5, (v + y) >> 5)) as number) * SIDE * SIDE + ((v + y) & 31) * SIDE + ((u + x) & 31)) * 4;
      const four = [dot(0, 0), dot(1, 0), dot(0, 1), dot(1, 1)];
      const p = [0, 1, 2].map((c) => (at[four[0] + c] * (1 - fu) + at[four[1] + c] * fu) * (1 - fv) + (at[four[2] + c] * (1 - fu) + at[four[3] + c] * fu) * fv);
      // (By their dice they are as old as most of the map's: gold, a few white and blue.)
      out.push(...p, luck, u + fu - u1 * SIDE, v + fv - v1 * SIDE, 0, 0.6 + 2 * dice);
    }
  }
  return Float32Array.from(out);
}
/** ITS GALAXIES, by the matter and by where on the even beginning they are: the same ones for everybody, from every side, and in the finer depth the same again, dealt out among its four leaves. */
function starsOf(sheet: Sheet): Float32Array {
  const { leaf: { depth, way, number, blocks: which, step }, at } = sheet;
  if (depth === 0) return boxStars(sheet);
  const out: number[] = [];
  const id = idsOf(which);
  const [u1, v1] = firstOf(which);
  const dot = (u: number, v: number): number => {
    const block = id.get(idOf(u >> 5, v >> 5));
    return block === undefined ? -1 : (block * SIDE * SIDE + (v & 31) * SIDE + (u & 31)) * 4;
  };
  for (const { depth: base, luck } of PARTS.stars) {
    // (The lists go from the brightest on: once there are more than may be seen, no fainter ones are dealt.)
    if (depth < base || out.length / 8 > PARTS.seen) continue;
    const per = 4 ** (depth - base) / step;
    let [m, own, of] = [number, 0, 1];
    for (let k = depth; k > base; k -= 1) {
      const [a, b] = comesFrom(m);
      own += b * of;
      of *= 4;
      m = a;
    }
    const { leaves, along, across } = roundOf(base, way);
    const wide = 4 ** (1 - base);
    const gap = wide / LEAF.dots;
    const rate = ((gap * gap) / (PARTS.gap * PARTS.gap)) * (wide / LEAF.per / PARTS.gap) * (luck[1] - luck[0]);
    const leaf = mixed(fold(m, leaves) * 3 + way, 0x5bd1e995 + base);
    const edge = SIDE / per;
    for (let b = 0; b < which.length; b += 2) for (let j = -1; j < edge; j += 1) for (let i = -1; i < edge; i += 1) {
      const [u0, v0] = [Math.floor((which[b] * SIDE) / per) + i, Math.floor((which[b + 1] * SIDE) / per) + j];
      const name = mixed(mixed(fold(u0, along * SIDE) + leaf, 71), fold(v0, across * SIDE));
      let many = Math.floor(rate);
      if (name / 4294967296 < rate - many) many += 1;
      for (let q = 0; q < many; q += 1) {
        const dice = [1, 2, 3, 4, 5].map((c) => mixed(name + c * 7919, q * 31 + c) / 4294967296);
        if (of > 1 && Math.floor(dice[4] * of) !== own) continue;
        const u = (u0 + 0.5 + dice[0]) * per - 0.5;
        const v = (v0 + 0.5 + dice[1]) * per - 0.5;
        const [x, y] = [Math.floor(u), Math.floor(v)];
        if (x >> 5 !== which[b] || y >> 5 !== which[b + 1]) continue;
        const four = [dot(x, y), dot(x + 1, y), dot(x, y + 1), dot(x + 1, y + 1)];
        if (four.some((o) => o < 0)) continue;
        const [fu, fv] = [u - x, v - y];
        const on = (c: number): number => (at[four[0] + c] * (1 - fu) + at[four[1] + c] * fu) * (1 - fv) + (at[four[2] + c] * (1 - fu) + at[four[3] + c] * fu) * fv;
        const p = [0, 1, 2].map(on);
          // (How thick its own piece has become: by the ground it covers.)
          const [e, f] = [1, 2].map((k) => [0, 1, 2].map((c) => at[four[k] + c] - at[four[0] + c]));
          const across = [e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]];
          const lies = (step * step) / (LEAF.dots * LEAF.dots) / Math.max(1e-12, Math.sqrt(across[0] * across[0] + across[1] * across[1] + across[2] * across[2]));
          const own1 = (luck[0] + dice[2] * (luck[1] - luck[0])) * (lies >= PARTS.on ? 1 : pow(PARTS.on / lies, PARTS.by));
          if (own1 > PARTS.none[depth]) continue;
        if (p[0] * p[0] + p[1] * p[1] + p[2] * p[2] > PARTS.reach * PARTS.reach) continue;
        out.push(...p, own1, u - u1 * SIDE, v - v1 * SIDE, 0, dice[3]);
      }
    }
  }
  if (out.length / 8 > PARTS.seen) {
    const lucks = Float32Array.from({ length: out.length / 8 }, (_, i) => out[i * 8 + 3]).sort();
    const last = lucks[PARTS.seen];
    return Float32Array.from(out.filter((_, i) => out[i - (i % 8) + 3] < last));
  }
  return Float32Array.from(out);
}
/** A sheet cut into its parts: every piece between four dots a part to a cell. `laid`: about so many leaves lie in one rope: together they give no cell more parts than one can see. `on`: what it was gathered on and by what it was bent since, for its strands; without it there are none. */
export function partsOf(room: WeaveRoom, sheet: Sheet, laid = 9, /** Its heat is only what it lost where it met others (`toward-haze.ts`). */ lost = false, on: Laid | null = null): Woven {
  const { run, take } = room;
  const start = room.mark();
  const { boxes, reach, loose } = PARTS;
  const { leaf, at: X, go: V, wide } = sheet;
  const { blocks: which, way, number, depth, step, stands } = leaf;
  const blocks = which.length / 2;
  const n = X.length / 4;
  const gap = step / LEAF.dots;
  const cell = (2 * reach) / loose;
  const box = putWhole(room, [loose, loose, loose, 0, 0, 0, 0, 0]);
  floats(room).set([-reach, -reach, -reach, 1 / cell], box / 4 + 4);
  // (Heat goes by true speed, so that two depths can stand in one picture.)
  const at = take(n * 16);
  const go = take(n * 16);
  {
    const f = floats(room);
    f.set(X, at / 4);
    f.set(V, go / 4);
    for (let i = 0; i < n * 4; i += 4) {
      f[at / 4 + i + 3] *= wide * wide;
      for (let c = 0; c < 3; c += 1) f[go / 4 + i + c] *= wide;
    }
  }
  const begins = firstOf(which);
  const mine = putWhole(room, which.map((v, i) => v - begins[i % 2]));
  const m = take(loose * loose * loose * 16);
  floats(room).fill(0, m / 4, m / 4 + loose * loose * loose * 4);
  run.loose(box, at, go, n, (gap * gap) / (cell * cell), m);
  const id = idsOf(which);
  const beside = (b: number, x: number, y: number): number => id.get(idOf(which[b * 2] + x, which[b * 2 + 1] + y)) ?? -1;
  const next = putWhole(room, Array.from({ length: blocks }, (_, b) => [beside(b, 1, 0), beside(b, 0, 1), beside(b, 1, 1)]).flat());
  // (So many at the most come of every square of the loose mesh where anything lies.)
  let filled = 0;
  for (let f = floats(room), i = m / 4 + 3; i < m / 4 + loose * loose * loose * 4; i += 4) if (f[i] > 0) filled += 1;
  const per = (PARTS.per * 3) / laid;
  const coming = filled * (cell * PARTS.cells) * (cell * PARTS.cells) * per;
  const most = 3e6;
  const parts = take(most * 16);
  const where = take(most * 2);
  const all = boxes * boxes * boxes;
  const count = run.cut(at, go, mine, next, leaf.seen ?? blocks, gap * gap, box, m, PARTS.cells, per * Math.min(1, PARTS.most / coming), reach, boxes, parts, where, most, lost ? 1 : 0);
  // (Where it lies in a heap it draws together into strands: `web-strands.ts`.)
  const stars = starsOf(sheet);
  let rests = X;
  const tide = on === null || DRAWN.on === 0 ? null : tideOf(on, reach);
  if (tide !== null) {
    rests = X.slice();
    const before = room.mark();
    const [N, e] = [DRAWN.mesh, put(room, [DRAWN.turns, DRAWN.first, DRAWN.last, DRAWN.gain, ...DRAWN.athwart])];
    const [m1, spare, its] = [take(N * N * N * 4), take(N * N * N * 4), put(room, tide.at)];
    run.heaped(parts, count, N, m1);
    run.softer(m1, N, DRAWN.soft, spare);
    run.combed(m1, N, its, tide.n, DRAWN.along, DRAWN.far, spare);
    run.ridged(parts, where, count, boxes, spare, m1, N, its, tide.n, e);
    // (Its galaxies go with their matter, and so do the dots a finer leaf sets out from.)
    const along = (list: Float32Array, stride: number): void => {
      const its1 = put(room, list);
      run.ridgedat(its1, Math.floor(list.length / stride), stride, reach, spare, m1, N, its, tide.n, e);
      list.set(floats(room).subarray(its1 / 4, its1 / 4 + list.length));
    };
    along(stars, 8);
    along(rests, 4);
    room.back(before);
  }
  const first = take((all + 1) * 4);
  const balls = take(all * 32);
  const out = take((count + 8) * 16);
  // (Its rows are made up to four: what fills them up is nothing, not what lay there before.)
  new Uint8Array(room.memory.buffer, out, (count + 8) * 16).fill(0);
  new Uint8Array(room.memory.buffer, balls, all * 32).fill(0);
  run.seated(parts, where, count, all, reach, first, out, balls);
  const { buffer } = room.memory;
  const made: Woven = { rank: rankOf(number, stands), stands, step, depth, way, number, middle: sheet.middle, wide, blocks: which, begins, kept: keptOf({ at: rests, wide }), count, first: new Int32Array(buffer, first, all + 1).slice(), balls: new Float32Array(buffer, balls, all * 8).slice(), parts: new Uint16Array(buffer, out, ((count + 7) & ~3) * 8).slice(), stars };
  room.back(start);
  return made;
}
