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
  share: [0, 0.12, 0.15, 0.15, 0.15, 0.15] as readonly number[],
  /** Looked for in so many rounds: how far off a thread may lie, and how wide the ways are run together, in cells of the depth's own picture (600 to its width). */
  rounds: [[[9, 26], [7, 16], [5, 10], [4, 7]], [[26, 60], [22, 40], [16, 26], [11, 16], [8, 12]]] as readonly (readonly (readonly [number, number])[])[],
  /** The one steered at is brought all the way: what is left over for it goes with a hump about it, so many times as wide as that is long, and no narrower than so many cells. */
  pin: [13, 60] as readonly number[],
  /** How much a thread's thickness counts against how near it lies. */
  thick: 1.2,
};

/** Thickness on squares about a place: what a galaxy looks for its thread in. */
export type Lies = { from: V3; cell: number; dim: readonly [number, number, number]; at: Float32Array; /** The whole map's: it goes round along and across. */ round: boolean };
/** One level: where cloth goes from a place, three numbers a node, on a flat net; less with depth (`deep`: nothing from there on) and, a patch's, less to its edge (`ball`). */
export type Level = { from: readonly [number, number]; cell: number; nx: number; ny: number; round: boolean; way: Float32Array; middle: V3; deep: number; ball: number };
const ease = (t: number): number => (t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t));
const wrap = (v: number, n: number): number => ((v % n) + n) % n;

/** Where a level takes a place: added to `p`, in place. */
export function bentBy(level: Level, p: Float64Array | Float32Array | number[], o = 0): void {
  const { from, cell, nx, ny, round, way, middle, deep, ball } = level;
  const z = p[o + 2] - middle[2];
  let much = 1 - ease(Math.abs(z) / deep);
  if (much <= 0) return;
  if (ball > 0) {
    const [x, y] = [p[o] - middle[0], p[o + 1] - middle[1]];
    much *= 1 - ease((Math.sqrt(x * x + y * y) / ball - 0.35) / 0.65);
    if (much <= 0) return;
  }
  const u = (p[o] - from[0]) / cell;
  const v = (p[o + 1] - from[1]) / cell;
  const a = Math.floor(u);
  const b = Math.floor(v);
  if (!round && (a < 0 || b < 0 || a >= nx - 1 || b >= ny - 1)) return;
  const [s, t] = [u - a, v - b];
  const [a0, a1, b0, b1] = round ? [wrap(a, nx), wrap(a + 1, nx), wrap(b, ny) * nx, wrap(b + 1, ny) * nx] : [a, a + 1, b * nx, (b + 1) * nx];
  for (let c = 0; c < 3; c += 1) p[o + c] += much * ((way[(b0 + a0) * 3 + c] * (1 - s) + way[(b0 + a1) * 3 + c] * s) * (1 - t) + (way[(b1 + a0) * 3 + c] * (1 - s) + way[(b1 + a1) * 3 + c] * s) * t);
}
/** Through all levels, coarse before fine. */
export function bent(levels: readonly Level[], p: Float64Array | Float32Array | number[], o = 0): void {
  for (const level of levels) bentBy(level, p, o);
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
/** The steepest a net is between any two nodes side by side, about each node. */
function steepAt({ way, nx, ny, cell, round }: Level, i: number): number {
  const [x, y] = [i % nx, Math.floor(i / nx)];
  let most = 0;
  const at = (a: number, b: number): number => (round ? wrap(b, ny) * nx + wrap(a, nx) : Math.max(0, Math.min(ny - 1, b)) * nx + Math.max(0, Math.min(nx - 1, a)));
  const [e, w, s, n] = [at(x + 1, y), at(x - 1, y), at(x, y + 1), at(x, y - 1)];
  // (The most by which any way is drawn or pressed: never more than the whole of its slopes.)
  for (const [p, q] of [[e, i], [i, w], [s, i], [i, n]]) {
    let sum = 0;
    for (let c = 0; c < 3; c += 1) sum += (way[p * 3 + c] - way[q * 3 + c]) * (way[p * 3 + c] - way[q * 3 + c]);
    most = Math.max(most, sum);
  }
  return Math.sqrt(most) / cell;
}
/** Where it is steeper than it may be it is run together with what lies about it, until it is nowhere so. */
function tamed(level: Level, most: number): void {
  const { way, nx, ny, round } = level;
  for (let turn = 0; turn < 400; turn += 1) {
    const hot = new Uint8Array(nx * ny);
    let any = 0;
    for (let i = 0; i < hot.length; i += 1) if (steepAt(level, i) > most * 0.98) {
      any += 1;
      const [x, y] = [i % nx, Math.floor(i / nx)];
      for (let b = -2; b <= 2; b += 1) for (let a = -2; a <= 2; a += 1) {
        const [u, v] = round ? [wrap(x + a, nx), wrap(y + b, ny)] : [x + a, y + b];
        if (u >= 0 && v >= 0 && u < nx && v < ny) hot[v * nx + u] = 1;
      }
    }
    if (any === 0) return;
    const was = way.slice();
    for (let i = 0; i < hot.length; i += 1) if (hot[i] === 1) {
      const [x, y] = [i % nx, Math.floor(i / nx)];
      const at = (a: number, b: number): number => (round ? wrap(b, ny) * nx + wrap(a, nx) : Math.max(0, Math.min(ny - 1, b)) * nx + Math.max(0, Math.min(nx - 1, a)));
      for (let c = 0; c < 3; c += 1) way[i * 3 + c] = 0.2 * (was[i * 3 + c] + was[at(x + 1, y) * 3 + c] + was[at(x - 1, y) * 3 + c] + was[at(x, y + 1) * 3 + c] + was[at(x, y - 1) * 3 + c]);
    }
  }
  // (Never reached so far; if ever: less of all of it.)
  let worst = 0;
  for (let i = 0; i < nx * ny; i += 1) worst = Math.max(worst, steepAt(level, i));
  if (worst > most) for (let i = 0; i < way.length; i += 1) way[i] *= most / worst;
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
function threadBy({ lies: { from, cell, dim: [nx, ny], round }, box: [bx, by, bz], first, cells, says }: Threads, p: readonly number[], far: number, deep: number, out: Float64Array): boolean {
  const u = [0, 1, 2].map((c) => (p[c] - from[c]) / cell - 0.5);
  const [r, q] = [far / cell, deep / cell];
  let best = -Infinity;
  for (let c = Math.max(0, Math.floor((u[2] - q) / 8)); c <= Math.min(bz - 1, Math.floor((u[2] + q) / 8)); c += 1) for (let b = Math.floor((u[1] - r) / 8); b <= Math.floor((u[1] + r) / 8); b += 1) for (let a = Math.floor((u[0] - r) / 8); a <= Math.floor((u[0] + r) / 8); a += 1) {
    if (!round && (a < 0 || b < 0 || a >= bx || b >= by)) continue;
    const at = (c * by + (round ? wrap(b, by) : b)) * bx + (round ? wrap(a, bx) : a);
    // (Gone round: as if it lay beside.)
    const [ox, oy] = round ? [Math.floor(a / bx) * nx, Math.floor(b / by) * ny] : [0, 0];
    for (let j = first[at]; j < first[at + 1]; j += 1) {
      const i = cells[j];
      const [x, y, z] = [(i % nx) + ox, (Math.floor(i / nx) % ny) + oy, Math.floor(i / nx / ny)];
      const d = ((x - u[0]) * (x - u[0]) + (y - u[1]) * (y - u[1])) / (r * r) + (0.5 * (z - u[2]) * (z - u[2])) / (q * q);
      if (d > 1) continue;
      const score = says[j] - 4 * d;
      if (score <= best) continue;
      best = score;
      [x, y, z].forEach((v, w) => void (out[w] = from[w] + (v + 0.5) * cell));
    }
  }
  return best > -Infinity;
}
/** Run together with the squares beside, so that single points are no strands. */
export function softened(lies: Lies): Lies {
  const { at, dim: [nx, ny] } = lies;
  for (const step of [1, nx, nx * ny]) {
    const from = at.slice();
    for (let i = step; i < at.length - step; i += 1) at[i] = 0.25 * from[i - step] + 0.5 * from[i] + 0.25 * from[i + step];
  }
  return lies;
}
/** A strand shows by how far it stands out from what lies about it, in a hollow as in a rope (`HAIRS.stand` has the same rule): the thickness made so, in place. `r`: squares each way. */
export function stoodOut(lies: Lies, r = 5): Lies {
  const { at, dim: [nx, ny, nz] } = lies;
  let now = at;
  for (const [step, n] of [[1, nx], [nx, ny], [nx * ny, nz]]) {
    const to = new Float32Array(at.length);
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
  return 2 ** (i / 8 - 16);
}

/**
 * One level made: `lies` is the cloth as the coarser levels have bent it already; `width`: how wide the depth's own picture is. Hands the level, and for each seeker its thread's place as it lies
 * then (three each; NaN where it found none).
 */
export function levelOf(k: number, lies: Lies, seekers: readonly Seeker[], net: Omit<Level, 'way'>, width: number, share: number): { level: Level; threads: Float64Array } {
  const level: Level = { ...net, way: new Float32Array(net.nx * net.ny * 3) };
  const { nx, ny, cell, from, round } = level;
  const one = width / 600;
  const there = threadsIn(lies, leastOf(lies, share));
  const threads = new Float64Array(seekers.length * 3).fill(NaN);
  const got = new Float64Array(3);
  const deep = k === 1 ? 8 : 20;
  for (const [far, wide] of BEND.rounds[k === 1 ? 0 : 1]) {
    const lists = [0, 1, 2, 3].map(() => new Float64Array(nx * ny));
    seekers.forEach(({ at, much, pin }, i) => {
      // (Where cloth would have to lie now to come to it: looked for from there.)
      const back = [at[0], at[1], Number.isNaN(at[2]) ? level.middle[2] : at[2]];
      for (let turn = 0; turn < 3; turn += 1) {
        const p = [...back];
        bentBy(level, p);
        for (let c = 0; c < 3; c += 1) back[c] += at[c] - p[c] || 0;
      }
      // (The one steered at looks farther, if there is nothing near.)
      if (!threadBy(there, back, far * one, deep * one, got) && !(pin === true && threadBy(there, back, 1.7 * far * one, 1.7 * deep * one, got))) return void threads.fill(NaN, i * 3, i * 3 + 3);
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
    tamed(level, BEND.share[k]);
    // (Made gentler it may stop short: then again, wider, till it is there.)
    seekers.forEach(({ at, pin }, i) => {
      if (pin !== true || Number.isNaN(threads[i * 3])) return;
      const its = threads.slice(i * 3, i * 3 + 3);
      for (let turn = 0; turn < 6; turn += 1) {
        const now = [...its];
        bentBy(level, now);
        const left = [0, 1, 2].map((c) => at[c] - now[c]);
        const long = Math.sqrt(left[0] * left[0] + left[1] * left[1] + left[2] * left[2]);
        if (long < 0.3 * one) break;
        const hump = Math.max(BEND.pin[1] * one, BEND.pin[0] * long) * (1 + 0.4 * turn);
        for (let j = 0; j < nx * ny; j += 1) {
          const [x, y] = [from[0] + (j % nx) * cell - its[0], from[1] + Math.floor(j / nx) * cell - its[1]];
          const part = Math.exp((-2 * (x * x + y * y)) / (hump * hump));
          for (let c = 0; c < 3; c += 1) level.way[j * 3 + c] += part * left[c];
        }
        tamed(level, BEND.share[k]);
      }
    });
  }
  return { level, threads };
}
