import { type Piece, type View } from './web-still';
import { LEAF, waysOf, type Leaf, type V3 } from './web-leaves';
import { WEAVE_KERNEL } from './web-weave-kernel';
import { TILE } from './web-zoom-law';
import { tileAt, type Law, type Low, type Room, type Run } from './web-zoom';

/**
 * THE WOVEN WEB: thin cloths, each a flat sheet of the even beginning (`web-leaves.ts`), folded by the same gravity as the web. The web's own run (`web-zoom.ts`) pushes a sheet all three ways: that bends, tilts and gathers it. What that run's mesh can't hold, the sheet's
 * own gravity does, strip by strip, on a mesh about half a cell wide; what meets is slowed to its neighbours' speed. So a hollow gets its close net and a rope its threads.
 * Three steps: `gather` (dear, once a sheet), `partsOf` (once a sheet: cut into parts of ten bytes, in boxes), `layWoven` (once a picture: only throws them).
 * The sums are lane A's (`Temp/WEAVE-A/maker.cjs`, `door.cjs`), after lane C's (`Temp/WEAVE-C/cloth.py`).
 */
type WeaveKernel = Record<'even' | 'rippled' | 'coarse' | 'spans' | 'strip' | 'eased' | 'waves' | 'weighs' | 'told' | 'moved' | 'loose' | 'parted' | 'inboxes' | 'thrown' | 'dealt' | 'shining', (...a: number[]) => number>;
export type WeaveRoom = Omit<Room, 'run'> & { run: WeaveKernel };
let code: WebAssembly.Module | null = null;
export function newWeaveRoom(pages = 256): WeaveRoom {
  code ??= new WebAssembly.Module(Uint8Array.from(atob(WEAVE_KERNEL), (c) => c.charCodeAt(0)));
  const memory = new WebAssembly.Memory({ initial: pages });
  const its = new WebAssembly.Instance(code, { env: { memory } }).exports as unknown as WeaveKernel & { __heap_base: WebAssembly.Global };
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
const floats = (room: WeaveRoom): Float32Array => new Float32Array(room.memory.buffer);
const put = (room: WeaveRoom, list: ArrayLike<number>): number => {
  const at = room.take(list.length * 4 + 16);
  floats(room).set(list, at / 4);
  return at;
};
const putWhole = (room: WeaveRoom, list: ArrayLike<number>): number => {
  const at = room.take(list.length * 4 + 16);
  new Int32Array(room.memory.buffer, at, list.length).set(list);
  return at;
};

/** How it is gathered. `mesh`: a strip's squares at the end (picture widths; `early`: so much wider at the first step). `strip`: how wide a strip began; `lap`: what share of that two lie over one another. `fine`: how much stronger every finer tile of ripples is, `tame`: what lies thicker pulls by its logarithm. `calm`: ripples shorter than that are left out, by depth. */
export const WEAVE = { mesh: 0.0018, early: 0.8, slack: 1.35, strip: 0.5, lap: 0.25, fine: 1.15, tame: 1.5, calm: [0.003, 0.003, 0.0018, 0, 0, 0], soft: 1.25, stick: 4, cool: 0.5 };
/** What the web hands a sheet: its finest run, the one round that (the same, where it is the block itself), and the law of its ripples. `ends`: how many of the steps lie before now. */
export type Ground = { law: Law; near: Run; far: Run; gs: readonly number[]; /** Its picture's width (map widths). */ wide: number; depth: number };
/** A gathered sheet: its dots, in squares: x y z heat, in picture widths from the ground's middle; and how they move, with what a dot weighs. */
export type Sheet = { leaf: Leaf; at: Float32Array; go: Float32Array; ms: number; dots: number };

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
const { side: SIDE } = LEAF;
/** One sheet gathered. */
export function gather(room: WeaveRoom, { law, near, far, gs, wide: P, depth }: Ground, leaf: Leaf): Sheet {
  const t0 = performance.now();
  const { run, take } = room;
  const start = room.mark();
  const F = (): Float32Array => floats(room);
  const { blocks: which, way, number } = leaf;
  const [a, b] = waysOf(way);
  const gap = 1 / LEAF.dots;
  const unit = (c: number): number[] => [0, 1, 2].map((k) => (k === c ? 1 : 0));
  const [E1, E2, E3] = [a, b, way].map((c) => put(room, [...unit(c), 0]));
  const mid = near.middle;
  // (Counted from the ground's middle, in picture widths: where the leaf's own first dot began.)
  const first = [0, 0, 0];
  first[a] = 0.5 * gap - mid[a] / P;
  first[b] = 0.5 * gap - mid[b] / P;
  first[way] = number / LEAF.per - mid[way] / P;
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
  for (let k = 0; k === 0 || TILE.cell(k) / P / gap >= 0.72; k += 1) {
    const { slope, tile } = tileAt(law, k);
    const m = room.mark();
    const dots = tile.cell / P / gap;
    const it = put(room, slope);
    new Float64Array(room.memory.buffer, place, 3).set(mid);
    const calm = (WEAVE.calm[depth] * P) / tile.cell;
    let more = 1;
    for (let i = 0; i < k; i += 1) more *= WEAVE.fine;
    run.rippled(it, ...tile.dim, tile.cell, place, P, at, go, blocks, (law.amp / P) * more * (k > 0 ? Math.exp(-2 * calm * calm) : 1), dots > 24 ? 8 : dots > 12 ? 4 : dots > 6 ? 2 : 1, DS, DT);
    room.back(m);
  }
  const boxOf = (r: Run, low: Low): [number, number] => {
    const c = low.cell / P;
    const box = take(32);
    new Int32Array(room.memory.buffer, box, 4).set([...r.dim, r.above === null ? 1 : 0]);
    F().set([...low.from.map((v, i) => (v + r.middle[i] - mid[i]) / P), 1 / c], box / 4 + 4);
    return [box, c];
  };
  /** The flow's bricks laid out on their mesh. */
  const flowIn = (r: Run, { flow }: Low): number => {
    if (flow === undefined || r.above === null) return 0;
    const [nx, ny, nz] = r.dim;
    const to = take(nx * ny * nz * 16);
    const f = F();
    f.fill(0, to / 4, to / 4 + nx * ny * nz * 4);
    const [bx, by] = [nx / 8, ny / 8];
    flow.bricks.forEach((k, j) => {
      const [x, y, z] = [(k % bx) * 8, (Math.floor(k / bx) % by) * 8, Math.floor(k / bx / by) * 8];
      for (let q = 0; q < 64; q += 1) f.set(flow.at.subarray(j * 2048 + q * 32, j * 2048 + q * 32 + 32), to / 4 + (((z + (q >> 3)) * ny + y + (q & 7)) * nx + x) * 4);
    });
    return to;
  };
  // The strips, side by side; where two lie over one another the squares of their shares sum to one.
  const many = Math.max(1, Math.round((nt * gap) / WEAVE.strip));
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
  for (let s = 0; s < steps; s += 1) {
    const m0 = room.mark();
    const [g, to] = [gs[s], gs[s + 1]];
    const middle = Math.sqrt(g * to);
    const keep = (g / to) * Math.sqrt(g / to);
    const by = (1 - keep) / middle;
    const over = Math.log(to / g);
    const hold = put(room, Float32Array.from({ length: 64 }, (_, i) => Math.exp((-WEAVE.stick * over * i) / 63)));
    const [box, c] = boxOf(near, near.low[s]);
    const [box2] = boxOf(far, far.low[s]);
    const hill = put(room, near.low[s].at);
    const hill2 = near === far ? hill : put(room, far.low[s].at);
    run.coarse(at, go, push, blocks, middle - g, box, hill, box2, hill2, flowIn(near, near.low[s]), 1 / (P * P), 1 / P, hold, 1.8, 5.8, Math.exp(-WEAVE.cool * over));
    const soft = (WEAVE.soft * c * (WEAVE.soft * c)) / 2;
    const pad = 5 * WEAVE.soft * c;
    for (const { list, count, share } of strips) {
      const m1 = room.mark();
      run.spans(at, list, count, E1, E2, 0.003, lies);
      const [s0, s1, t1, t2] = F().slice(lies / 4, lies / 4 + 4);
      const [cell, nx, ny] = meshOf(s1 - s0 + 2 * pad, t2 - t1 + 2 * pad, WEAVE.mesh * (1 + WEAVE.early * (1 - s / (steps - 1))));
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
      run.told(at, go, push, slow, list, count, B0, share, E1, E2, E3, s0 - pad, t1 - pad, 1 / cell, nx, ny, m, f, re, im, hold, 1.5, 4.5, 2 * c, 0.4 / (to - g) / by);
      room.back(m1);
    }
    run.moved(at, go, push, slow, n, keep, by, to - middle);
    room.back(m0);
  }
  const f = F();
  const out: Sheet = { leaf, at: f.slice(at / 4, at / 4 + n * 4), go: f.slice(go / 4, go / 4 + n * 4), ms: performance.now() - t0, dots: n };
  room.back(start);
  return out;
}

/** How a sheet is cut and shown. `boxes`: so many a way over `reach` (picture widths) each way. `cells`: parts to a picture's width, `per`: so many at the most in one of a rope's cells, from one leaf. `half`: how deep in full light, before and behind; it dies away over as much again. */
export const PARTS = { boxes: 24, reach: 0.8, cells: 380, per: 3, half: 0.2, loose: 96, seats: 200_000, shine: [0, 0, 0, 0, 0.55, 1.3, 1.3], gap: 1 / 2000 };
/** A sheet ready to be thrown: five numbers a part, in boxes; and its galaxies (x, y, z, luck, dice). */
export type Woven = { way: number; number: number; count: number; first: Int32Array; parts: Uint16Array; stars: Float32Array; many: number };
/** A sheet cut into its parts: every piece between four dots a part to a cell. */
export function partsOf(room: WeaveRoom, { leaf, at: X, go: V }: Sheet, P: number, depth: number, laid = 9): Woven {
  const { run, take } = room;
  const start = room.mark();
  const { boxes, reach, loose } = PARTS;
  const { blocks: which, way, number } = leaf;
  const blocks = which.length / 2;
  const n = X.length / 4;
  const gap = 1 / LEAF.dots;
  const cell = (2 * reach) / loose;
  const box = putWhole(room, [loose, loose, loose, 0, 0, 0, 0, 0]);
  floats(room).set([-reach, -reach, -reach, 1 / cell], box / 4 + 4);
  const [at, go] = [put(room, X), put(room, V)];
  const m = take(loose * loose * loose * 16);
  floats(room).fill(0, m / 4, m / 4 + loose * loose * loose * 4);
  run.loose(box, at, go, n, (gap * gap) / (cell * cell), m);
  const id = new Map<number, number>();
  for (let b = 0; b < blocks; b += 1) id.set(which[b * 2] * 131072 + which[b * 2 + 1], b);
  const beside = (b: number, x: number, y: number): number => id.get((which[b * 2] + x) * 131072 + which[b * 2 + 1] + y) ?? -1;
  const next = putWhole(room, Array.from({ length: blocks }, (_, b) => [beside(b, 1, 0), beside(b, 0, 1), beside(b, 1, 1)]).flat());
  // (`laid`: about so many leaves lie in one rope: together they give no cell more parts than one can see.)
  const most = 4e6;
  const parts = take(most * 10);
  const where = take(most * 2);
  const count = run.parted(at, go, next, blocks, gap * gap, box, m, 1, PARTS.cells, (PARTS.per * 3) / laid, reach, boxes, parts, where, most);
  const first = take((boxes ** 3 + 1) * 4);
  const out = take((count + 8) * 10);
  run.inboxes(parts, where, count, boxes ** 3, first, out);
  const seats = PARTS.seats;
  const stars = take(seats * 20 + 16);
  const rate = (gap * P * gap * P * (P / LEAF.per)) / (PARTS.gap * PARTS.gap * PARTS.gap);
  const many = depth >= 4 ? run.dealt(at, go, putWhole(room, which), next, blocks, number * 3 + way, rate, reach, stars, seats) : 0;
  const { buffer } = room.memory;
  const made: Woven = { way, number, count, first: new Int32Array(buffer, first, boxes ** 3 + 1).slice(), parts: new Uint16Array(buffer, out, ((count + 7) & ~3) * 5).slice(), stars: new Float32Array(buffer, stars, many * 5).slice(), many };
  room.back(start);
  return made;
}

/** A patch's leaves as the helper of the pictures holds them, in a kernel of their own. */
export type Held = { room: WeaveRoom; leaves: { way: number; number: number; count: number; first: number; parts: number; stars: number; many: number }[]; wide: number };
export const holdNone = (wide: number): Held => ({ room: newWeaveRoom(64), leaves: [], wide });
export function holdLeaf({ room, leaves }: Held, { way, number, count, first, parts, stars, many }: Woven): void {
  const p = room.take(parts.byteLength + 16);
  new Uint16Array(room.memory.buffer, p, parts.length).set(parts);
  leaves.push({ way, number, count, many, first: putWhole(room, first), parts: p, stars: put(room, stars) });
}
/** Once a picture and patch: its leaves thrown, ADDED to `lit` and `far` (`web-still.ts`). `shares`: how much each way's leaves count for. */
export function layWoven({ room, leaves, wide: P }: Held, piece: Piece, view: View, lit: Float32Array, far: Float32Array, shares: readonly number[] = [1, 1, 1]): void {
  const { run, take } = room;
  const start = room.mark();
  const { w, h, right, down, ahead, lens, size, depth } = view;
  const width = 2 * lens * size;
  const cells = w * h;
  const L = take((cells + 1) * 16);
  const D = take((cells + 1) * 4);
  const F = (): Float32Array => floats(room);
  F().fill(0, L / 4, L / 4 + (cells + 1) * 4);
  F().fill(0, D / 4, D / 4 + cells + 1);
  const zoom = P / width;
  const off = (v: V3 | readonly number[]): number => -(v[0] * piece.at[0] + v[1] * piece.at[1] + v[2] * piece.at[2]) / width;
  const e = take(80);
  const { half } = PARTS;
  // (Even matter weighs 1 in a cell: a leaf stands for a layer a quarter of its own picture thick, and what is lit is one and a half times twice `half` deep.)
  const gain = (zoom * zoom * zoom) / LEAF.per / (3 * half);
  const shine = PARTS.shine[Math.max(0, Math.min(6, Math.round(depth)))];
  for (const leaf of leaves) {
    const share = shares[leaf.way];
    if (share < 0.004) continue;
    F().set([...right.map((v) => v * zoom), off(right), ...down.map((v) => v * zoom), off(down), ...ahead.map((v) => v * zoom), off(ahead) - size / width, size / width, w / 2, h / 2, w, half, gain * share, piece.ball / P, 0], e / 4);
    run.thrown(leaf.parts, leaf.count, leaf.first, PARTS.boxes, PARTS.reach, e, w, h, L, D);
    if (leaf.many > 0 && shine > 0) run.shining(leaf.stars, leaf.many, e, shine * share, w, h, L);
  }
  const f = F();
  for (let i = 0; i < cells * 4; i += 1) lit[i] += f[L / 4 + i];
  for (let i = 0; i < cells; i += 1) far[i] += f[D / 4 + i];
  room.back(start);
}
