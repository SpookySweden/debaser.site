import { pow } from './web-zoom-law';
import type { Run } from './web-zoom';
import type { Asked } from './web-places';
import { livesOf, type Lives } from './web-births';
import { MIDDLE, SIDE } from './web-ripples';

/**
 * THE GALAXIES OF THE WEB: there from the start, at every distance, and always the same ones. Each has a seat of its own in the cloth, and a true brightness: a few giants, very many small ones. The seats
 * lie on lattices of their own, each twice as fine as the one before with eight times as many, fainter by `GALAXY.fainter`. What the matter does carries them; so a finer run's stand where the coarser's stood. How deep one
 * looks never switches one on: its light grows as one nears (by the square of the distance), and it is seen as soon as that is more than the web about it.
 */
export const GALAXY = {
  /** The coarsest lattice (map widths). */
  cell: 1 / 8,
  fainter: 5.66,
  /** Light at one map's width from the brightest. */
  glare: 110,
  /** THE EYE TAKES TO THE LIGHT: where more than `eases` (all of it before one, each at most 1) comes from them, all are seen dimmer by this power of it. So when ten thousand come into the picture at once, or a knot, they don't all come up together, and among few the faint ones show. By the picture alone, never by the time. */
  eases: 600,
  /** And so many times more with each depth: each step nearer brings a few. */
  more: 1.5,
  by: 0.9,
  /** NONE IS EVER SWITCHED ON: whatever brings it nearer, a galaxy is shown with at most so much more light a step, or this share more: a second and longer from hardly seen to plain. */
  grows: 0.005,
  growsBy: 0.02,
  /** The most one cell gets from one. */
  most: 2.4,
  /** Down to which class a patch has them, by its depth: a little fainter than can be seen before the next depth comes in. */
  down: (depth: number): number => (depth === 1 ? 2.2 : 1.6 * depth + 1.3),
};
const mix = (a: number, b: number): number => {
  let v = Math.imul(a ^ Math.imul(b, 0x9e3779b1), 0x85ebca6b);
  v ^= v >>> 13;
  v = Math.imul(v, 0xc2b2ae35);
  return v ^ (v >>> 16);
};
const unit = (v: number): number => (v >>> 8) / 16777216;
const LOG8 = Math.log(8);
/** Where in its square a seat is (0 to 1, three), how faint it is (classes), and its three dice for its life (`web-births.ts`), into `out`. The squares are counted round the block: a seat a whole block further is the same one. */
function seat(k: number, x: number, y: number, z: number, seed: number, out: Float64Array): void {
  const h = mix(mix(mix(mix(seed, k + 1), x), y), z);
  out[0] = unit(mix(h, 1));
  out[1] = unit(mix(h, 2));
  out[2] = unit(mix(h, 3));
  out[3] = k + Math.log(1 + 7 * unit(mix(h, 4))) / LOG8;
  for (let q = 0; q < 3; q += 1) out[4 + q] = unit(mix(h, 5 + q));
}
const lightOf = (faint: number): number => pow(GALAXY.fainter, -faint);
/** One number for a seat. */
const nameOf = (k: number, x: number, y: number, z: number): number => ((k * 4096 + z) * 4096 + y) * 8192 + x;
const turn = (v: number, n: number): number => ((v % n) + n) % n;

/** Those the page has of its own, from the shape on: the giants of the whole box, the next about the block, and those after in it. Brightest first. */
export type Seats = Asked & { name: Float64Array; light: Float32Array };
export function seatsOf(id: number, seed: number): Seats {
  // (Eight numbers each: its name, where it is, how faint, its dice. In one list: made of twenty thousand little ones it took the page two pictures' time.)
  const got: number[] = [];
  const s = new Float64Array(7);
  [[SIDE / 2, SIDE / 2, SIDE / 2], [1, 0.5, 0.5], [0.5, 0.25, 0.25]].forEach((half, k) => {
    const cell = GALAXY.cell / (1 << k);
    const [low, high] = [0, 1].map((e) => half.map((v, q) => Math.round((MIDDLE[q] + (e === 0 ? -v : v)) / cell)));
    const per = [1, 0.5, 0.5].map((v) => Math.round(v / cell));
    for (let z = low[2]; z < high[2]; z += 1) for (let y = low[1]; y < high[1]; y += 1) for (let x = low[0]; x < high[0]; x += 1) {
      const own = x >= 0 && y >= 0 && x < per[0] && y < per[1] && z >= -per[2] / 2 && z < per[2] / 2;
      // (Beside the block the web is another one, and so are they.)
      seat(k, x, y, own ? turn(z, per[2]) : z + 4096, seed, s);
      got.push(own ? nameOf(k, x, y, turn(z, per[2])) : -1, (x + s[0]) * cell, (y + s[1]) * cell, (z + s[2]) * cell, s[3], s[4], s[5], s[6]);
    }
  });
  const n = got.length / 8;
  const order = Uint32Array.from({ length: n }, (_, i) => i * 8).sort((a, b) => got[a + 4] - got[b + 4]);
  const out = { id, weigh: true, dice: new Float32Array(n * 3), q: new Float32Array(n * 3), name: new Float64Array(n), light: new Float32Array(n) };
  for (let i = 0; i < n; i += 1) {
    const o = order[i];
    for (let c = 0; c < 3; c += 1) {
      out.q[i * 3 + c] = got[o + 1 + c];
      out.dice[i * 3 + c] = got[o + 5 + c];
    }
    out.name[i] = got[o];
    out.light[i] = lightOf(got[o + 4]);
  }
  return out;
}

/** Where a run has carried the piece of cloth that began at a place, into `out` (from the run's own middle); false: it holds none there. */
export function carriedBy(run: Run, dots = run.dots, /** Where the fine net takes it first (`netTo`). */ first: ((u: number[]) => void) | null = null): (x: number, y: number, z: number, out: Float64Array) => boolean {
  const { q, r, d } = run;
  const low = [1e9, 1e9, 1e9];
  const high = [-1e9, -1e9, -1e9];
  for (let i = 0; i < q.length; i += 1) {
    low[i % 3] = Math.min(low[i % 3], q[i]);
    high[i % 3] = Math.max(high[i % 3], q[i]);
  }
  const [nx, ny, nz] = [0, 1, 2].map((k) => high[k] - low[k] + 1);
  const id = new Int32Array(nx * ny * nz).fill(-1);
  for (let i = 0; i < q.length; i += 3) id[((q[i + 2] - low[2]) * ny + q[i + 1] - low[1]) * nx + q[i] - low[0]] = i / 3;
  const round = run.above === null;
  const box = [1, 0.5, 0.5];
  return (x, y, z, out) => {
    const u = [x / d - 0.5, y / d - 0.5, z / d - 0.5];
    first?.(u);
    const f = u.map(Math.floor);
    out[0] = out[1] = out[2] = 0;
    for (let c = 0; c < 8; c += 1) {
      let part = 1;
      const p = [0, 0, 0];
      const c3 = [0, 0, 0];
      const over = [0, 0, 0];
      for (let k = 0; k < 3; k += 1) {
        const up = (c >> k) & 1;
        part *= up === 1 ? u[k] - f[k] : 1 - (u[k] - f[k]);
        const s = f[k] + up;
        p[k] = Math.floor(s / r);
        c3[k] = s - p[k] * r;
        p[k] -= low[k];
        const n = k === 0 ? nx : k === 1 ? ny : nz;
        if (round) {
          const t = turn(p[k], n);
          over[k] = ((p[k] - t) / n) * box[k];
          p[k] = t;
        } else if (p[k] < 0 || p[k] >= n) return false;
      }
      const at = id[(p[2] * ny + p[1]) * nx + p[0]];
      if (at < 0) return false;
      const o = (at * r * r * r + (c3[2] * r + c3[1]) * r + c3[0]) * 4;
      for (let k = 0; k < 3; k += 1) out[k] += part * (dots[o + k] + over[k]);
    }
    return true;
  };
}

/** A patch's galaxies, brightest first: which they are, their light, where the coarser web had them and where this one has them (map widths from the patch's middle), how thick it lies about each there (0 to 1); `known`: whether the coarser had them at all. */
export type Galaxies = { name: Float64Array; light: Float32Array; was: Float32Array; at: Float32Array; /** How far each goes from there while the patch runs (`Patch.until`). */ go: Float32Array; weight: Float32Array; known: Uint8Array; /** When each lights and how long it burns (`web-births.ts`). */ lives: Lives };
export function galaxiesIn(run: Run, depth: number, seed: number, before: (x: number, y: number, z: number, out: Float64Array) => boolean, weigh: (x: number, y: number, z: number) => number, first: Float32Array, amp: number, moved: readonly number[] = [0, 0, 0], nets: readonly [((u: number[]) => void) | null, ((u: number[]) => void) | null] = [null, null]): Galaxies {
  const now = carriedBy(run, run.dots, nets[0]);
  const then = carriedBy(run, run.on, nets[1]);
  const { q, r, d } = run;
  const wide = d * r;
  const down = GALAXY.down(depth);
  const got: number[][] = [];
  const s = new Float64Array(7);
  const [a, b, e] = [new Float64Array(3), new Float64Array(3), new Float64Array(3)];
  for (let k = 0; k < down; k += 1) {
    const cell = GALAXY.cell / (1 << k);
    const per = [1, 0.5, 0.5].map((v) => Math.round(v / cell));
    // (Which squares of theirs a parent's cube touches; one whose seat lies in the cube is this parent's.)
    for (let i = 0; i < q.length; i += 3) {
      const [x0, y0, z0] = [q[i] * wide, q[i + 1] * wide, q[i + 2] * wide];
      for (let z = Math.floor(z0 / cell); z * cell < z0 + wide; z += 1) for (let y = Math.floor(y0 / cell); y * cell < y0 + wide; y += 1) for (let x = Math.floor(x0 / cell); x * cell < x0 + wide; x += 1) {
        const [X, Y, Zz] = [turn(x, per[0]), turn(y, per[1]), turn(z, per[2])];
        seat(k, X, Y, Zz, seed, s);
        if (s[3] > down) continue;
        const [px, py, pz] = [(x + s[0]) * cell, (y + s[1]) * cell, (z + s[2]) * cell];
        if (px < x0 || py < y0 || pz < z0 || px >= x0 + wide || py >= y0 + wide || pz >= z0 + wide) continue;
        if (!now(px, py, pz, b)) continue;
        if (!then(px, py, pz, e)) e.set(b);
        const had = before(px, py, pz, a);
        if (!had) a.set(b);
        // (Counted from where the ball's middle has come to.)
        for (let c = 0; c < 3; c += 1) {
          a[c] -= moved[c];
          b[c] -= moved[c];
          e[c] -= moved[c];
        }
        got.push([s[3], nameOf(k, X, Y, Zz), a[0], a[1], a[2], b[0], b[1], b[2], weigh(b[0], b[1], b[2]), had && s[3] < (depth === 1 ? 3 : GALAXY.down(depth - 1)) ? 1 : 0, px, py, pz, s[4], s[5], s[6], e[0] - b[0], e[1] - b[1], e[2] - b[2]]);
      }
    }
  }
  got.sort((p, o) => p[0] - o[0]);
  const own = { at: first, lattice: 1, amp } as const;
  return { name: Float64Array.from(got, (g) => g[1]), light: Float32Array.from(got, (g) => lightOf(g[0])), was: Float32Array.from(got.flatMap((g) => [g[2], g[3], g[4]])), at: Float32Array.from(got.flatMap((g) => [g[5], g[6], g[7]])), go: Float32Array.from(got.flatMap((g) => g.slice(16))), weight: Float32Array.from(got, (g) => g[8]), known: Uint8Array.from(got, (g) => g[9]), lives: livesOf(() => own, Float32Array.from(got.flatMap((g) => g.slice(10, 13))), Float32Array.from(got.flatMap((g) => g.slice(13, 16)))) };
}

/** A list of them as the page draws it: each goes from where it was (`from`) to where this list has it (`to`), and its light with it. `own`: where the page's own list has it, which moves with the hour; -1: nowhere. `hers`: a finer list has it now. */
export type Drawn = { count: number; light: Float32Array; lives: Lives; from: Float64Array; to: Float64Array; go: Float32Array; was: Float32Array; weight: Float32Array; own: Int32Array; hers: Uint8Array; /** Where each was last drawn, and how much of its light there was for what lies about it: from there it goes on when a finer list takes it over. */ now: Float64Array; /** The light it was last shown with. */ lit: Float32Array; names: Map<number, number> };
/** `before`: the lists that may have had them (the older one of this depth, the coarser one). */
export function drawnOf(g: Galaxies, middle: readonly [number, number, number], before: readonly Drawn[], own: Map<number, number>, ownLit: Float32Array): Drawn {
  const n = g.name.length;
  const out: Drawn = { count: n, light: g.light, lives: g.lives, from: new Float64Array(n * 3), to: new Float64Array(n * 3), go: g.go, was: new Float32Array(n), weight: g.weight, own: new Int32Array(n).fill(-1), hers: new Uint8Array(n), now: new Float64Array(n * 4).fill(NaN), lit: new Float32Array(n), names: new Map() };
  for (let i = 0; i < n; i += 1) {
    const name = g.name[i];
    out.names.set(name, i);
    for (let c = 0; c < 3; c += 1) {
      out.from[i * 3 + c] = middle[c] + g.was[i * 3 + c];
      out.to[i * 3 + c] = middle[c] + g.at[i * 3 + c];
    }
    let found = false;
    for (const list of before) {
      const j = list.names.get(name);
      if (j === undefined) continue;
      // (The block goes round: one a whole block further is another picture of the same.)
      if (Math.abs(list.to[j * 3] - out.to[i * 3]) + Math.abs(list.to[j * 3 + 1] - out.to[i * 3 + 1]) + Math.abs(list.to[j * 3 + 2] - out.to[i * 3 + 2]) > 0.1) continue;
      const drawn = !Number.isNaN(list.now[j * 4]);
      for (let c = 0; c < 3; c += 1) out.from[i * 3 + c] = drawn ? list.now[j * 4 + c] : list.to[j * 3 + c];
      out.lit[i] = list.lit[j];
      out.was[i] = drawn ? list.now[j * 4 + 3] : list.weight[j];
      found = true;
      break;
    }
    if (!found && g.known[i] === 1) out.own[i] = own.get(name) ?? -1;
    if (out.own[i] >= 0) out.lit[i] = ownLit[out.own[i]];
  }
  return out;
}
/** Which of a coarser list a finer one has now. */
export function handed(coarse: Drawn, fine: Drawn | null): void {
  coarse.hers.fill(0);
  if (fine === null) return;
  for (const [name, i] of fine.names) {
    const j = coarse.names.get(name);
    if (j !== undefined && Math.abs(coarse.to[j * 3] - fine.to[i * 3]) + Math.abs(coarse.to[j * 3 + 1] - fine.to[i * 3 + 1]) + Math.abs(coarse.to[j * 3 + 2] - fine.to[i * 3 + 2]) < 0.1) coarse.hers[j] = 1;
  }
}
