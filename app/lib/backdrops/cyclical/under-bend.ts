import { pow } from './web-zoom-law';

/**
 * INTO THE ROPE, the bend: the map says where across, the web says how deep. The web's cloth is moved, never the map's galaxies: a smooth field over places, so that the threads come to lie under the galaxies
 * that stand on them. It is a field over PLACES and nowhere steeper than `BEND.steep`: so no thread can break, none can double, and every depth of the web goes the same way by it.
 *
 * Level 1 is the whole map's; each finer level is one patch's, for what the coarser ones left over, and it is nothing at that patch's own edge: so what lies about the patch need not know of it.
 * Pure: the same galaxies and threads give the same field.
 */
type V3 = readonly [number, number, number];
export const BEND = {
  /** Nowhere is cloth drawn or pressed by more than this through all levels together; each level's own share of it. */
  steep: 0.25,
  share: [0, 0.09, 0.09, 0.09, 0.09, 0.09] as readonly number[],
  /** And at a level's own edges by no more than this. */
  edges: 0.09,
  /** Looked for in so many rounds: how far off a thread may lie, and how wide the ways are run together, in cells of the depth's own picture (600 to its width). */
  rounds: [[[18, 45], [13, 30], [9, 20], [6, 12], [4, 7]], [[26, 60], [22, 40], [16, 26], [11, 16], [8, 12]]] as readonly (readonly (readonly [number, number])[])[],
  /** The one steered at is brought all the way: what is left over for it goes with a hump about it, so many times as wide as that is long, and no narrower than so many cells. */
  pin: [13, 60] as readonly number[],
  /** The one steered at looks so many times farther, and thickness counts so many times more to it. */
  steered: [1.45, 1.7] as readonly number[],
  /** And at the last, within so many cells of its thread, to where the layer is thickest as one sees it: through all of its depth. */
  last: 9,
  /** How much a thread's thickness counts against how near it lies. */
  thick: 1.2,
};

/** Thickness on squares about a place: what a galaxy looks for its thread in. */
export type Lies = { from: V3; cell: number; dim: readonly [number, number, number]; at: Float32Array; /** The whole map's: it goes round along and across. */ round: boolean };
/** One level: where cloth goes from a place, three numbers a node, on a flat net; less with depth (`deep`: nothing from there on) and, a patch's, less to its edge (`ball`). */
export type Level = { from: readonly [number, number]; cell: number; nx: number; ny: number; round: boolean; way: Float32Array; middle: V3; deep: number; ball: number; /** Laid on more than the map: so far outside its faces it has died away (map widths). */ beside?: number };
const ease = (t: number): number => (t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t));
const wrap = (v: number, n: number): number => ((v % n) + n) % n;

/** Where a level takes a place: added to `p`, in place. */
export function bentBy(level: Level, p: Float64Array | Float32Array | number[], o = 0): void {
  const { from, cell, nx, ny, round, way, middle, deep, ball, beside } = level;
  const z = Math.abs(p[o + 2] - middle[2]) / deep;
  if (z >= 1) return;
  let much = 1 - z * z * (3 - 2 * z);
  if (ball > 0) {
    const x = p[o] - middle[0];
    const y = p[o + 1] - middle[1];
    const q = (x * x + y * y) / (ball * ball);
    if (q >= 1) return;
    if (q > 0.01) much *= 1 - ease((Math.sqrt(q) - 0.1) / 0.9);
  }
  if (beside !== undefined) {
    const out = Math.max(from[0] - p[o], p[o] - from[0] - nx * cell, from[1] - p[o + 1], p[o + 1] - from[1] - ny * cell, 0);
    if (out >= beside) return;
    much *= 1 - ease(out / beside);
  }
  const u = (p[o] - from[0]) / cell;
  const v = (p[o + 1] - from[1]) / cell;
  let a0 = Math.floor(u);
  let b0 = Math.floor(v);
  if (!round && (a0 < 0 || b0 < 0 || a0 >= nx - 1 || b0 >= ny - 1)) return;
  const s = u - a0;
  const t = v - b0;
  let a1 = a0 + 1;
  let b1 = b0 + 1;
  if (round) {
    a0 = wrap(a0, nx);
    a1 = wrap(a1, nx);
    b0 = wrap(b0, ny);
    b1 = wrap(b1, ny);
  }
  const k0 = (1 - s) * (1 - t) * much;
  const k1 = s * (1 - t) * much;
  const k2 = (1 - s) * t * much;
  const k3 = s * t * much;
  const i0 = (b0 * nx + a0) * 3;
  const i1 = (b0 * nx + a1) * 3;
  const i2 = (b1 * nx + a0) * 3;
  const i3 = (b1 * nx + a1) * 3;
  p[o] += k0 * way[i0] + k1 * way[i1] + k2 * way[i2] + k3 * way[i3];
  p[o + 1] += k0 * way[i0 + 1] + k1 * way[i1 + 1] + k2 * way[i2 + 1] + k3 * way[i3 + 1];
  p[o + 2] += k0 * way[i0 + 2] + k1 * way[i1 + 2] + k2 * way[i2 + 2] + k3 * way[i3 + 2];
}
/** Through all levels, coarse before fine. */
export function bent(levels: readonly Level[], p: Float64Array | Float32Array | number[], o = 0): void {
  for (let k = 0; k < levels.length; k += 1) bentBy(levels[k], p, o);
}

/** A gathered leaf laid by it, in place: its dots are counted from `from` in pictures `wide` across, and afterwards from `to`, which is where the bend takes the patch's own middle. So the leaves go by the very field the galaxies' threads were found with. */
export function bentLeaf(levels: readonly Level[], at: Float32Array, from: V3, to: V3, wide: number): void {
  const p = new Float64Array(3);
  for (let i = 0; i < at.length; i += 4) {
    for (let c = 0; c < 3; c += 1) p[c] = at[i + c] * wide + from[c];
    bent(levels, p);
    for (let c = 0; c < 3; c += 1) at[i + c] = (p[c] - to[c]) / wide;
  }
}
/** THE BEND'S DOOR, for whoever else lays the web on the map: a place of the web and a depth in (1: the whole map's level alone; 2 to 5: with those of the patches there), how far cloth is moved there out. */
export function shiftAt(levels: readonly Level[], place: V3, depth = levels.length): V3 {
  const p = [place[0], place[1], place[2]];
  for (let k = 0; k < Math.min(depth, levels.length); k += 1) bentBy(levels[k], p);
  return [p[0] - place[0], p[1] - place[1], p[2] - place[2]];
}

/** A list run together with a bell `s` nodes wide, along both ways of the net. */
function soft(list: Float64Array, nx: number, ny: number, s: number, round: boolean): Float64Array {
  const r = Math.ceil(2.6 * s);
  const bell = Float64Array.from({ length: 2 * r + 1 }, (_, i) => Math.exp((-0.5 * (i - r) * (i - r)) / (s * s)));
  const all = bell.reduce((sum, v) => sum + v, 0);
  let now = list;
  for (const way of [0, 1]) {
    const to = new Float64Array(list.length);
    const [n, step] = way === 0 ? [nx, 1] : [ny, nx];
    for (let i = 0; i < list.length; i += 1) {
      const k = way === 0 ? i % nx : Math.floor(i / nx);
      let sum = 0;
      for (let j = -r; j <= r; j += 1) {
        const at = round ? wrap(k + j, n) : k + j;
        if (at >= 0 && at < n) sum += bell[j + r] * now[i + (at - k) * step];
      }
      to[i] = sum / all;
    }
    now = to;
  }
  return now;
}
/** Where it is steeper than it may be it is run together with what lies about it, until it is nowhere so. (Only what changed is looked at again.) */
function tamed(level: Pick<Level, 'way' | 'nx' | 'ny' | 'cell' | 'round'>, share: number): void {
  const { way, nx, ny, cell, round } = level;
  // (What is too steep over a wide stretch is made so on a net of half as many nodes first, and what that changed is laid over this one: node by node it would take hundreds of turns. The last word is this net's own.)
  if (nx >= 48 && ny >= 48) {
    const [mx, my] = round ? [nx / 2, ny / 2] : [(nx + 1) >> 1, (ny + 1) >> 1];
    const at = (x: number, y: number): number => (round ? wrap(y, ny) * nx + wrap(x, nx) : Math.max(0, Math.min(ny - 1, y)) * nx + Math.max(0, Math.min(nx - 1, x))) * 3;
    const wide = new Float32Array(mx * my * 3);
    for (let y = 0, o = 0; y < my; y += 1) for (let x = 0; x < mx; x += 1, o += 3) for (let c = 0; c < 3; c += 1) {
      let sum = 0;
      for (let j = -1; j <= 1; j += 1) for (let i = -1; i <= 1; i += 1) sum += (2 - Math.abs(i)) * (2 - Math.abs(j)) * way[at(2 * x + i, 2 * y + j) + c];
      wide[o + c] = sum / 16;
    }
    const was = wide.slice();
    tamed({ way: wide, nx: mx, ny: my, cell: 2 * cell, round }, share);
    for (let i = 0; i < wide.length; i += 1) was[i] = wide[i] - was[i];
    const on = (x: number, y: number): number => ((round ? wrap(y, my) : Math.min(my - 1, y)) * mx + (round ? wrap(x, mx) : Math.min(mx - 1, x))) * 3;
    for (let y = 0, o = 0; y < ny; y += 1) for (let x = 0; x < nx; x += 1, o += 3) {
      const [a, b, u, v] = [x >> 1, y >> 1, (x & 1) / 2, (y & 1) / 2];
      const [p, q, k, l] = [on(a, b), on(a + 1, b), on(a, b + 1), on(a + 1, b + 1)];
      for (let c = 0; c < 3; c += 1) way[o + c] += (was[p + c] * (1 - u) + was[q + c] * u) * (1 - v) + (was[k + c] * (1 - u) + was[l + c] * u) * v;
    }
  }
  const n = nx * ny;
  const most = share * 0.98 * cell * (share * 0.98 * cell);
  // (The node beside each, along and across; at an edge itself.)
  const [e, w, s, t] = [0, 1, 2, 3].map(() => new Int32Array(n));
  for (let y = 0, i = 0; y < ny; y += 1) for (let x = 0; x < nx; x += 1, i += 1) {
    e[i] = x < nx - 1 ? i + 1 : round ? i + 1 - nx : i;
    w[i] = x > 0 ? i - 1 : round ? i - 1 + nx : i;
    s[i] = y < ny - 1 ? i + nx : round ? i + nx - n : i;
    t[i] = y > 0 ? i - nx : round ? i - nx + n : i;
  }
  const steep = (p: number, q: number): number => {
    const a = way[p * 3] - way[q * 3];
    const b = way[p * 3 + 1] - way[q * 3 + 1];
    const c = way[p * 3 + 2] - way[q * 3 + 2];
    return a * a + b * b + c * c;
  };
  // (The nodes to look at, and those that are too steep with what lies about them: as lists, each node once a turn, for after the first few turns they are few of all.)
  let look = Int32Array.from({ length: n }, (_, i) => i);
  let many = n;
  let other = new Int32Array(n);
  const hot = new Int32Array(n);
  const had = new Int32Array(n).fill(-1);
  const seen = new Int32Array(n).fill(-1);
  const next = new Float32Array(way.length);
  for (let turn = 0; turn < 400; turn += 1) {
    let count = 0;
    const add = (i: number): void => {
      if (had[i] === turn) return;
      had[i] = turn;
      hot[count] = i;
      count += 1;
    };
    for (let k = 0; k < many; k += 1) {
      const i = look[k];
      if (steep(e[i], i) + steep(s[i], i) <= most) continue;
      add(i);
      add(e[i]);
      add(s[i]);
    }
    if (count === 0) return;
    for (let wider = 0, from = 0; wider < 2; wider += 1) {
      const till = count;
      for (let k = from; k < till; k += 1) {
        const i = hot[k];
        add(e[i]);
        add(w[i]);
        add(s[i]);
        add(t[i]);
      }
      from = till;
    }
    for (let k = 0; k < count; k += 1) {
      const i = hot[k] * 3;
      const [e3, w3, s3, t3] = [e[hot[k]] * 3, w[hot[k]] * 3, s[hot[k]] * 3, t[hot[k]] * 3];
      next[i] = 0.2 * (way[i] + way[e3] + way[w3] + way[s3] + way[t3]);
      next[i + 1] = 0.2 * (way[i + 1] + way[e3 + 1] + way[w3 + 1] + way[s3 + 1] + way[t3 + 1]);
      next[i + 2] = 0.2 * (way[i + 2] + way[e3 + 2] + way[w3 + 2] + way[s3 + 2] + way[t3 + 2]);
    }
    let to = 0;
    const see = (i: number): void => {
      if (seen[i] === turn) return;
      seen[i] = turn;
      other[to] = i;
      to += 1;
    };
    for (let k = 0; k < count; k += 1) {
      const i = hot[k];
      way[i * 3] = next[i * 3];
      way[i * 3 + 1] = next[i * 3 + 1];
      way[i * 3 + 2] = next[i * 3 + 2];
      see(i);
      see(w[i]);
      see(t[i]);
    }
    [look, other, many] = [other, look, to];
  }
  // (Never reached so far; if ever: less of all of it.)
  let worst = 0;
  for (let i = 0; i < n; i += 1) worst = Math.max(worst, steep(e[i], i) + steep(s[i], i));
  if (worst > most) for (let i = 0; i < way.length; i += 1) way[i] *= Math.sqrt(most / worst);
}

/** A long way that dies away towards a patch's rim, or with depth, is steep by that alone: then all of the level is made so much shorter that it isn't (`BEND.edges`). */
function gentle({ way, nx, ny, cell, from, middle, deep, ball }: Level): void {
  let worst = 0;
  for (let i = 0; i < nx * ny; i += 1) {
    const long = Math.sqrt(way[i * 3] * way[i * 3] + way[i * 3 + 1] * way[i * 3 + 1] + way[i * 3 + 2] * way[i * 3 + 2]);
    worst = Math.max(worst, (1.5 * long) / deep);
    if (ball <= 0) continue;
    const [x, y] = [from[0] + (i % nx) * cell - middle[0], from[1] + Math.floor(i / nx) * cell - middle[1]];
    const t = Math.max(0, Math.min(1, (Math.sqrt(x * x + y * y) / ball - 0.1) / 0.9));
    worst = Math.max(worst, (long * 6 * t * (1 - t)) / (0.9 * ball));
  }
  if (worst > BEND.edges) for (let i = 0; i < way.length; i += 1) way[i] *= BEND.edges / worst;
}

/** One who looks for its thread: where the map has it (depth: what it was given, NaN: it takes its thread's), and how much it counts. */
export type Seeker = { at: V3; much: number; /** Steered at. */ pin?: boolean };
/** The squares where a thread lies, by boxes of eight, and how much each says for itself: so that who looks for one goes through few. */
type Threads = { lies: Lies; box: readonly [number, number, number]; first: Uint32Array; cells: Int32Array; says: Float32Array };
function threadsIn(lies: Lies, least: number): Threads {
  const { dim: [nx, ny, nz], at } = lies;
  const box = [Math.ceil(nx / 8), Math.ceil(ny / 8), Math.ceil(nz / 8)] as const;
  const first = new Uint32Array(box[0] * box[1] * box[2] + 1);
  const of = (i: number): number => ((Math.floor(i / nx / ny) >> 3) * box[1] + ((Math.floor(i / nx) % ny) >> 3)) * box[0] + ((i % nx) >> 3);
  for (let i = 0; i < at.length; i += 1) if (at[i] >= least) first[of(i) + 1] += 1;
  for (let i = 1; i < first.length; i += 1) first[i] += first[i - 1];
  const next = first.slice();
  const cells = new Int32Array(first[first.length - 1]);
  const says = new Float32Array(cells.length);
  for (let i = 0; i < at.length; i += 1) if (at[i] >= least) {
    const j = next[of(i)]++;
    cells[j] = i;
    says[j] = BEND.thick * Math.log2(at[i] / least);
  }
  return { lies, box, first, cells, says };
}
/** The nearest thick thread to a place, `far` (map widths) off at most across, `deep` in depth: its place into `out`. False: there is none. */
function threadBy({ lies: { from, cell, dim: [nx, ny], round }, box: [bx, by, bz], first, cells, says }: Threads, p: readonly number[], far: number, deep: number, out: Float64Array, bold = 1): boolean {
  const u = [0, 1, 2].map((c) => (p[c] - from[c]) / cell - 0.5);
  const [ux, uy, uz] = u;
  const [r, q] = [far / cell, deep / cell];
  const [flat, tall] = [1 / (r * r), 0.5 / (q * q)];
  let best = -Infinity;
  for (let c = Math.max(0, Math.floor((u[2] - q) / 8)); c <= Math.min(bz - 1, Math.floor((u[2] + q) / 8)); c += 1) for (let b = Math.floor((u[1] - r) / 8); b <= Math.floor((u[1] + r) / 8); b += 1) for (let a = Math.floor((u[0] - r) / 8); a <= Math.floor((u[0] + r) / 8); a += 1) {
    if (!round && (a < 0 || b < 0 || a >= bx || b >= by)) continue;
    const at = (c * by + (round ? wrap(b, by) : b)) * bx + (round ? wrap(a, bx) : a);
    // (Gone round: as if it lay beside.)
    const [ox, oy] = round ? [Math.floor(a / bx) * nx, Math.floor(b / by) * ny] : [0, 0];
    for (let j = first[at]; j < first[at + 1]; j += 1) {
      const i = cells[j];
      const line = (i / nx) | 0;
      const z = (line / ny) | 0;
      const x = i - line * nx + ox;
      const y = line - z * ny + oy;
      const d = ((x - ux) * (x - ux) + (y - uy) * (y - uy)) * flat + (z - uz) * (z - uz) * tall;
      if (d > 1) continue;
      const score = says[j] * bold - 4 * d;
      if (score <= best) continue;
      best = score;
      out[0] = from[0] + (x + 0.5) * cell;
      out[1] = from[1] + (y + 0.5) * cell;
      out[2] = from[2] + (z + 0.5) * cell;
    }
  }
  return best > -Infinity;
}
/** The spot near a place where most lies in the line of sight; its depth is where the most of that lies. In place. */
function seenBy({ from, cell, dim: [nx, ny, nz], at }: Lies, place: Float64Array, o: number, far: number): void {
  const [u, v, w] = [0, 1, 2].map((c) => (place[o + c] - from[c]) / cell - 0.5);
  const r = Math.ceil(far / cell);
  const [a0, b0] = [Math.round(u), Math.round(v)];
  const n = 2 * r + 5;
  const sum = new Float64Array(n * n);
  for (let b = 0; b < n; b += 1) for (let a = 0; a < n; a += 1) {
    const [x, y] = [a0 + a - r - 2, b0 + b - r - 2];
    if (x < 0 || y < 0 || x >= nx || y >= ny) continue;
    for (let z = 0; z < nz; z += 1) sum[b * n + a] += at[(z * ny + y) * nx + x];
  }
  let best = -1;
  let [X, Y] = [a0, b0];
  for (let b = 2; b < n - 2; b += 1) for (let a = 2; a < n - 2; a += 1) {
    const [x, y] = [a0 + a - r - 2, b0 + b - r - 2];
    const d = ((x - u) * (x - u) + (y - v) * (y - v)) / (r * r);
    if (d > 1) continue;
    let near = 0;
    for (let j = -2; j <= 2; j += 1) for (let i = -2; i <= 2; i += 1) near += sum[(b + j) * n + a + i] * (3 - Math.abs(i)) * (3 - Math.abs(j));
    const score = near * (1 - 0.6 * d);
    if (score > best) [best, X, Y] = [score, x, y];
  }
  if (best <= 0) return;
  let [most, Z] = [-1, w];
  for (let z = 0; z < nz; z += 1) {
    let near = 0;
    for (let j = -1; j <= 1; j += 1) for (let i = -1; i <= 1; i += 1) if (X + i >= 0 && Y + j >= 0 && X + i < nx && Y + j < ny) near += at[(z * ny + Y + j) * nx + X + i];
    const score = near / (1 + ((z - w) * (z - w)) / (r * r));
    if (score > most) [most, Z] = [score, z];
  }
  [X, Y, Z].forEach((c, k) => void (place[o + k] = from[k] + (c + 0.5) * cell));
}
/** Run together with the squares beside, so that single points are no strands. */
export function softened(lies: Lies): Lies {
  const { at, dim: [nx, ny] } = lies;
  const from = new Float32Array(at.length);
  for (const step of [1, nx, nx * ny]) {
    from.set(at);
    for (let i = step; i < at.length - step; i += 1) at[i] = 0.25 * from[i - step] + 0.5 * from[i] + 0.25 * from[i + step];
  }
  return lies;
}
/** A strand shows by how far it stands out from what lies about it, in a hollow as in a rope (`HAIRS.stand` has the same rule): the thickness made so, in place. `r`: squares each way. */
export function stoodOut(lies: Lies, r = 5): Lies {
  const { at, dim: [nx, ny, nz] } = lies;
  let now = at;
  const rooms = [new Float32Array(at.length), new Float32Array(at.length)];
  for (const [pass, [step, n]] of [[1, nx], [nx, ny], [nx * ny, nz]].entries()) {
    const to = rooms[pass % 2];
    for (let i = 0; i < at.length; i += 1) {
      if (Math.floor(i / step) % n !== 0) continue;
      let sum = 0;
      for (let j = 0; j <= r && j < n; j += 1) sum += now[i + j * step];
      for (let j = 0; j < n; j += 1) {
        to[i + j * step] = sum / (2 * r + 1);
        sum += (j + r + 1 < n ? now[i + (j + r + 1) * step] : 0) - (j - r >= 0 ? now[i + (j - r) * step] : 0);
      }
    }
    now = to;
  }
  for (let i = 0; i < at.length; i += 1) if (at[i] > 0) at[i] *= Math.max(0.1, Math.min(4, at[i] / Math.max(1e-9, now[i])));
  return lies;
}
/** So thick that the thicker squares hold `share` of all that lies there. */
export function leastOf({ at }: Lies, share: number): number {
  const steps = new Float64Array(256);
  let all = 0;
  for (const v of at) if (v > 0) {
    steps[Math.max(0, Math.min(255, Math.floor((Math.log2(v) + 16) * 8)))] += v;
    all += v;
  }
  let [sum, i] = [0, 255];
  while (i > 0 && sum + steps[i] < share * all) sum += steps[i--];
  return pow(2, i / 8 - 16);
}

/**
 * One level made: `lies` is the cloth as the coarser levels have bent it already; `width`: how wide the depth's own picture is. Hands the level, and for each seeker its thread's place as it lies
 * then (three each; NaN where it found none). `alone`: no finer level follows (`out-bend.ts`): its own rounds, and how much of `BEND.steep` it may take.
 */
export function levelOf(k: number, lies: Lies, seekers: readonly Seeker[], net: Omit<Level, 'way'>, width: number, share: number, alone: { rounds: readonly (readonly [number, number])[]; steep: number } | null = null): { level: Level; threads: Float64Array } {
  const level: Level = { ...net, way: new Float32Array(net.nx * net.ny * 3) };
  const { nx, ny, cell, from, round } = level;
  const one = width / 600;
  const there = threadsIn(lies, leastOf(lies, share));
  let thin: Threads | null = null;
  const threads = new Float64Array(seekers.length * 3).fill(NaN);
  const got = new Float64Array(3);
  const deep = k === 1 ? 12 : 20;
  const steep = alone?.steep ?? BEND.share[k];
  for (const [far, wide] of alone?.rounds ?? BEND.rounds[k === 1 ? 0 : 1]) {
    const lists = [0, 1, 2, 3].map(() => new Float64Array(nx * ny));
    seekers.forEach(({ at, much, pin }, i) => {
      // (Where cloth would have to lie now to come to it: looked for from there.)
      const back = [at[0], at[1], Number.isNaN(at[2]) ? level.middle[2] : at[2]];
      for (let turn = 0; turn < 3; turn += 1) {
        const p = [...back];
        bentBy(level, p);
        for (let c = 0; c < 3; c += 1) back[c] += at[c] - p[c] || 0;
      }
      // (The one steered at looks farther, and more for a thick one: one goes all the way in along it.)
      const [wider, bold] = pin === true ? BEND.steered : [1, 1];
      // (Nothing thick in reach: then a thinner one.)
      if (!threadBy(there, back, wider * far * one, wider * deep * one, got, bold) && !(pin === true && !round && threadBy((thin ??= threadsIn(lies, leastOf(lies, 0.8))), back, wider * far * one, wider * deep * one, got, bold))) return void threads.fill(NaN, i * 3, i * 3 + 3);
      threads.set(got, i * 3);
      const way = [0, 1, 2].map((c) => (Number.isNaN(at[c]) ? 0 : at[c] - got[c]));
      if (round) for (const [c, span] of [[0, nx * cell], [1, ny * cell]]) way[c] -= span * Math.round(way[c] / span);
      const [u, v] = [(got[0] - from[0]) / cell, (got[1] - from[1]) / cell];
      const [a, b] = [Math.floor(u), Math.floor(v)];
      for (let q = 0; q < 4; q += 1) {
        const [x, y] = [a + (q & 1), b + (q >> 1)];
        const part = much * (q & 1 ? u - a : 1 - u + a) * (q >> 1 ? v - b : 1 - v + b);
        const j = round ? wrap(y, ny) * nx + wrap(x, nx) : x < 0 || y < 0 || x >= nx || y >= ny ? -1 : y * nx + x;
        if (j < 0) continue;
        lists[3][j] += part;
        for (let c = 0; c < 3; c += 1) lists[c][j] += part * way[c];
      }
    });
    const s = Math.max(0.7, (wide * one) / cell);
    const [X, Y, Z, all] = lists.map((list) => soft(list, nx, ny, s, round));
    // (Where hardly anyone asks it is left as it lies.)
    const few = 0.15 / (2 * Math.PI * s * s);
    for (let i = 0; i < all.length; i += 1) [X, Y, Z].forEach((list, c) => void (level.way[i * 3 + c] = list[i] / (all[i] + few)));
    tamed(level, steep);
    // (Made gentler it may stop short: then again, wider, till it is there.)
    seekers.forEach(({ at, pin }, i) => {
      if (pin !== true || Number.isNaN(threads[i * 3])) return;
      if (!round) seenBy(lies, threads, i * 3, BEND.last * one);
      const its = threads.slice(i * 3, i * 3 + 3);
      for (let turn = 0; turn < 6; turn += 1) {
        const now = [...its];
        bentBy(level, now);
        const left = [0, 1, 2].map((c) => (Number.isNaN(at[c]) ? 0 : at[c] - now[c]));
        if (round) for (const [c, span] of [[0, nx * cell], [1, ny * cell]]) left[c] -= span * Math.round(left[c] / span);
        const long = Math.sqrt(left[0] * left[0] + left[1] * left[1] + left[2] * left[2]);
        if (long < 0.3 * one) break;
        const hump = Math.max(BEND.pin[1] * one, BEND.pin[0] * long) * (1 + 0.4 * turn);
        for (let j = 0; j < nx * ny; j += 1) {
          let [x, y] = [from[0] + (j % nx) * cell - its[0], from[1] + Math.floor(j / nx) * cell - its[1]];
          if (round) [x, y] = [x - nx * cell * Math.round(x / nx / cell), y - ny * cell * Math.round(y / ny / cell)];
          const part = Math.exp((-2 * (x * x + y * y)) / (hump * hump));
          for (let c = 0; c < 3; c += 1) level.way[j * 3 + c] += part * left[c];
        }
        tamed(level, steep);
      }
    });
  }
  // (Alone it says for itself how fast it dies away.)
  if (alone === null) gentle(level);
  return { level, threads };
}
