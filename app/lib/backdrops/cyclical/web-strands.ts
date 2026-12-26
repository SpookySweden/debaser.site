import { bentLeaf, type Level } from './under-bend';
import type { V3 } from './web-leaves';
import type { Ground } from './web-weave';
import { bared, falls, type Room, type Step } from './web-zoom';

/**
 * A ROPE HAS A WAY ALONG, A KNOT HAS A MIDDLE: where matter lies in a heap a leaf is torn, its dots lie many cells apart, and what lies between them would be laid evenly over the gap: a brown wash with stubs in it.
 * What cools there falls together, and the web's own tide says how: at every place there is one way in which it presses least. In a rope that is along it; about a knot it is towards its middle. So matter draws together ACROSS that way and never along it:
 * a rope's strands run on with the rope, a knot's run into its middle, and between them it is black. One law for both, with nothing looked for: no rope is found and no middle chosen.
 * It is the same tide for all leaves of a patch, and nothing goes by the view.
 */
/** `nodes`: the tide is read at so many places a way over `PARTS.reach` each way, over `apart` (picture widths). `mesh`: how thick matter lies, squares a way over the same; evened out `soft` times, and along the tide over `along` places before and behind, `far` squares apart: so a ridge is one that runs that way, and all leaves' run alike. `turns`: so many times each bit goes on towards the ridge beside it, `first` squares at the most to begin with and `last` at the end, `gain`: how soon so far. `athwart`: evened out along the tide a thread that runs another way is thinned to a fraction: under the first of these shares it lies athwart, over the second it doesn't; and such a one keeps its own way if it runs on, along any, with at least the third of what lies in it, wholly from the fourth on. What runs on nowhere is a clump, and is drawn out. From `full` to `torn` thick that ends: in the heart of a great heap a leaf is torn everywhere, and nothing there has a way of its own. (The web's tide is coarse and knows only the greatest rope there: without this a smaller one beside it was combed the wrong way and drawn over into it.) `from`, `full`: how thick the web must lie (even matter is 1): only in a true heap is a leaf torn; where less lies its own threads are right, and combing them would break them. `clear`: where the least pressed way is less than so much of the whole press apart from the next one, there is no way along, and the law holds the less. */
export const DRAWN = { on: 1, nodes: 56, apart: 0.03, mesh: 160, soft: 2, turns: 30, first: 1, last: 0.15, gain: 4, athwart: [0.3, 0.6, 0.35, 0.6], along: 4, far: 2.5, from: 30, full: 90, torn: 400, clear: 0.25 };
/** The way each place is pressed least, as six numbers (its products with itself: so that two that point against each other are the same), and how much of the law holds there; and how surely a leaf is torn there everywhere. */
export type Tide = { n: number; at: Float32Array };

/** What a leaf was gathered on, and by what it was bent since (`web-loom.ts`). */
export type Laid = { ground: Ground; bend?: { levels: readonly Level[]; to: V3 } };
const tides = new WeakMap<Ground, { tide: Tide | null; bent: boolean }>();
/** (All leaves of a patch are woven; whoever weaves one again reads it again.) */
export const tideGone = (ground: Ground): void => void tides.delete(ground);
export const tideHad = (ground: Ground): boolean => tides.has(ground);
/** The tide of a patch, bent as its leaves are: read when they were gathered; else its run is gone through again for it. (`reach`: of the parts, picture widths.) */
export function tideOf(room: Room, { ground, bend }: Laid, reach: number): Tide | null {
  const { near, gs } = ground;
  if (near.above === null) return null;
  if (!tides.has(ground)) {
    const mark = room.mark();
    const again = falls(room, near.of, null, null, null, true);
    let its = again.next().value as Step;
    for (let s = 1; s < gs.length - 1; s += 1) its = again.next().value as Step;
    const f = new Float32Array(room.memory.buffer);
    bared(f, its.flow, near.dim);
    readTide(ground, reach, f.subarray(its.hill / 4), f.subarray(its.flow / 4), its);
    room.back(mark);
  }
  const its = tides.get(ground) as { tide: Tide | null; bent: boolean };
  if (!its.bent && its.tide !== null && bend !== undefined) its.tide = bentTide(its.tide, ground, bend, reach);
  its.bent = true;
  return its.tide;
}
/** THE TIDE BENT AS ITS LEAVES ARE: each node goes where the bend takes it and gives what it holds to the nodes about it there; its way is the one between two places close beside it, bent. */
function bentTide({ n, at }: Tide, { middle, wide }: Ground, { levels, to }: Required<Laid>['bend'], reach: number): Tide {
  const gap = (2 * reach) / (n - 1);
  const nodes: number[] = [];
  for (let i = 0; i < n * n * n; i += 1) if (at[i * 8 + 6] > 0) nodes.push(i);
  // (Its place, and one a third of a node before and behind.)
  const p = new Float32Array(nodes.length * 12);
  nodes.forEach((i, q) => {
    const o = i * 8;
    const c = at[o] >= at[o + 1] && at[o] >= at[o + 2] ? 0 : at[o + 1] >= at[o + 2] ? 1 : 2;
    const d = [[at[o], at[o + 3], at[o + 4]], [at[o + 3], at[o + 1], at[o + 5]], [at[o + 4], at[o + 5], at[o + 2]]][c];
    const l = gap / 3 / Math.sqrt(d[0] * d[0] + d[1] * d[1] + d[2] * d[2]);
    const x = [i % n, Math.floor(i / n) % n, Math.floor(i / n / n)];
    for (let k = 0; k < 3; k += 1) for (let j = 0; j < 3; j += 1) p[q * 12 + j * 4 + k] = x[k] * gap - reach + (j === 0 ? 0 : j === 1 ? -l : l) * d[k];
  });
  bentLeaf(levels, p, middle, to, wide);
  const out = new Float32Array(at.length);
  const all = new Float32Array(n * n * n);
  nodes.forEach((i, q) => {
    const o = q * 12;
    const d = [0, 1, 2].map((k) => p[o + 8 + k] - p[o + 4 + k]);
    const l = d[0] * d[0] + d[1] * d[1] + d[2] * d[2] + 1e-30;
    const its = [(d[0] * d[0]) / l, (d[1] * d[1]) / l, (d[2] * d[2]) / l, (d[0] * d[1]) / l, (d[0] * d[2]) / l, (d[1] * d[2]) / l, at[i * 8 + 6], at[i * 8 + 7]];
    const u = [0, 1, 2].map((k) => (p[o + k] + reach) / gap);
    const f = u.map(Math.floor);
    if (f.some((v) => v < 0 || v >= n - 1)) return;
    for (let c = 0; c < 8; c += 1) {
      const w = (c & 1 ? u[0] - f[0] : 1 - u[0] + f[0]) * (c & 2 ? u[1] - f[1] : 1 - u[1] + f[1]) * (c & 4 ? u[2] - f[2] : 1 - u[2] + f[2]);
      const j = ((f[2] + (c >> 2)) * n + f[1] + ((c >> 1) & 1)) * n + f[0] + (c & 1);
      all[j] += w;
      for (let k = 0; k < 8; k += 1) out[j * 8 + k] += w * its[k];
    }
  });
  // (Where only a rim of one reaches it holds as much less; where several do, their mean.)
  for (let j = 0; j < all.length; j += 1) if (all[j] > 1) for (let k = 0; k < 8; k += 1) out[j * 8 + k] /= all[j];
  return { n, at: out };
}
/** The eigenvector of the least eigenvalue of a symmetric 3 x 3: by turns of two axes at a time. */
function least(m: number[]): [number, number, number, /** How far it is from the next, against all of them. */ number] {
  const a = [[m[0], m[3], m[4]], [m[3], m[1], m[5]], [m[4], m[5], m[2]]];
  const v = [[1, 0, 0], [0, 1, 0], [0, 0, 1]];
  for (let turn = 0; turn < 6; turn += 1) for (const [p, q] of [[0, 1], [0, 2], [1, 2]]) {
    if (Math.abs(a[p][q]) < 1e-12) continue;
    const th = (a[q][q] - a[p][p]) / (2 * a[p][q]);
    const t = (th < 0 ? -1 : 1) / (Math.abs(th) + Math.sqrt(th * th + 1));
    const c = 1 / Math.sqrt(t * t + 1);
    const s = t * c;
    for (let k = 0; k < 3; k += 1) [a[k][p], a[k][q]] = [c * a[k][p] - s * a[k][q], s * a[k][p] + c * a[k][q]];
    for (let k = 0; k < 3; k += 1) [a[p][k], a[q][k]] = [c * a[p][k] - s * a[q][k], s * a[p][k] + c * a[q][k]];
    for (let k = 0; k < 3; k += 1) [v[k][p], v[k][q]] = [c * v[k][p] - s * v[k][q], s * v[k][p] + c * v[k][q]];
  }
  const i = a[0][0] <= a[1][1] && a[0][0] <= a[2][2] ? 0 : a[1][1] <= a[2][2] ? 1 : 2;
  const l = [a[0][0], a[1][1], a[2][2]].sort((x, y) => x - y);
  return [v[0][i], v[1][i], v[2][i], (l[1] - l[0]) / (Math.abs(l[0]) + Math.abs(l[1]) + Math.abs(l[2]) + 1e-30)];
}
/** Read off the last step of the patch's run, as it lies there: the hill, and how matter moves. */
export function readTide(ground: Ground, reach: number, hill: Float32Array, flow: Float32Array, { cell, from }: { cell: number; from: V3 }): void {
  const { near, gs, middle, wide } = ground;
  const steps = gs.length - 1;
  const { nodes: n } = DRAWN;
  const [nx, ny, nz] = near.dim;
  // (How thick, and how it moves.)
  const flowAt = (x: number, y: number, z: number, c: number): number => {
    if (x < 0 || y < 0 || z < 0 || x >= nx || y >= ny || z >= nz) return 0;
    return flow[((z * ny + y) * nx + x) * 4 + c];
  };
  // (The hill was taken at the last step's middle: all of it is carried on to now as the matter there goes on the whole.)
  const since = gs[steps] - Math.sqrt(gs[steps] * gs[steps - 1]);
  const start = middle.map((v, c) => v - near.middle[c] - from[c]);
  const on = [0, 0, 0];
  const gap = (2 * reach) / (n - 1);
  for (let pass = 0; pass < 2; pass += 1) {
    const sum = [0, 0, 0, 0];
    for (let k = 0; k < n; k += 2) for (let j = 0; j < n; j += 2) for (let i = 0; i < n; i += 2) {
      const p = [i, j, k].map((v) => v * gap - reach);
      if (p[0] * p[0] + p[1] * p[1] + p[2] * p[2] > 0.3) continue;
      const u = p.map((v, c) => Math.floor((v * wide + start[c] - on[c]) / cell));
      for (let c = 0; c < 4; c += 1) sum[c] += flowAt(u[0], u[1], u[2], c);
    }
    if (sum[3] > 0) for (let c = 0; c < 3; c += 1) on[c] = (sum[c] / sum[3]) * since;
  }
  let holds = false;
  const raw = new Float32Array(n * n * n * 8);
  // (Read as one smooth hill, through three squares each way: read straight between them it has a kink at every square, and the second slope is made of those.)
  const read = (x: number, y: number, z: number): number => {
    const p = [x, y, z];
    const f = [0, 0, 0];
    const w = [0, 1, 2].map((c) => {
      const u = Math.max(1, Math.min(near.dim[c] - 2.001, (p[c] - on[c] + start[c]) / cell - 0.5));
      f[c] = Math.round(u);
      const t = u - f[c];
      return [0.5 * (0.5 - t) * (0.5 - t), 0.75 - t * t, 0.5 * (0.5 + t) * (0.5 + t)];
    });
    let sum = 0;
    for (let c = 0; c < 3; c += 1) for (let b = 0; b < 3; b += 1) {
      const o = ((f[2] + c - 1) * ny + f[1] + b - 1) * nx + f[0];
      sum += w[2][c] * w[1][b] * (w[0][0] * hill[o - 1] + w[0][1] * hill[o] + w[0][2] * hill[o + 1]);
    }
    return sum;
  };
  const s = Math.max(DRAWN.apart * wide, 1.5 * cell);
  for (let k = 0, o = 0; k < n; k += 1) for (let j = 0; j < n; j += 1) for (let i = 0; i < n; i += 1, o += 8) {
    const [x, y, z] = [i, j, k].map((v) => (v * gap - reach) * wide);
    const u = [x, y, z].map((v, c) => (v - on[c] + start[c]) / cell - 0.5);
    // (Near where its mesh ends nothing can be read: there the law ends.)
    if (u.some((v, c) => v < 6 + s / cell || v > near.dim[c] - 7 - s / cell)) continue;
    let q = 0;
    for (let c = 0; c < 8; c += 1) q += flowAt(Math.floor(u[0]) + (c & 1), Math.floor(u[1]) + ((c >> 1) & 1), Math.floor(u[2]) + (c >> 2), 3) / 8;
    if (q <= DRAWN.from) continue;
    holds = true;
    const m = read(x, y, z);
    const [xp, xm, yp, ym, zp, zm] = [read(x + s, y, z), read(x - s, y, z), read(x, y + s, z), read(x, y - s, z), read(x, y, z + s), read(x, y, z - s)];
    const cross = (a: number[], b: number[]): number => (read(x + s * (a[0] + b[0]), y + s * (a[1] + b[1]), z + s * (a[2] + b[2])) + read(x - s * (a[0] + b[0]), y - s * (a[1] + b[1]), z - s * (a[2] + b[2])) - read(x + s * (a[0] - b[0]), y + s * (a[1] - b[1]), z + s * (a[2] - b[2])) - read(x - s * (a[0] - b[0]), y - s * (a[1] - b[1]), z - s * (a[2] - b[2]))) / 4;
    const [X, Y, Z] = [[1, 0, 0], [0, 1, 0], [0, 0, 1]];
    const v = least([xp + xm - 2 * m, yp + ym - 2 * m, zp + zm - 2 * m, cross(X, Y), cross(X, Z), cross(Y, Z)]);
    const t = Math.min(1, (q - DRAWN.from) / (DRAWN.full - DRAWN.from)) * Math.min(1, v[3] / DRAWN.clear);
    raw.set([v[0] * v[0], v[1] * v[1], v[2] * v[2], v[0] * v[1], v[0] * v[2], v[1] * v[2], t * t * (3 - 2 * t), Math.max(0, Math.min(1, (q - DRAWN.full) / (DRAWN.torn - DRAWN.full)))], o);
  }
  // (Nowhere a heap, as in most hollows: then nothing is drawn together, and nothing need be reckoned.)
  tides.set(ground, { tide: holds ? { n, at: raw } : null, bent: false });
}
