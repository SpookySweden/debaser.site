import { fft3 } from './block-fields';
import { pow, type Tile } from './web-zoom-law';
import { FALL, slopeOf, wholeRun, type Law, type Room, type Run } from './web-zoom';

/**
 * THE FINE NET OF THE HOLLOWS, AND THE THREADS OF A ROPE. What is small falls together long before what is large does, and is then carried along by it. So the fine is gathered once, by itself, by the same gravity, in a box that goes
 * round (`netOf`); and every depth's cloth carries it (`carried`): in a hollow, where cloth is drawn wide, it opens to a net; in a rope, where cloth is drawn long, its threads lie side by side.
 * The same net at every depth, each a quarter as wide as the one before and carried by it: what one saw as a thread stays there and opens into its own.
 */
export const NET = {
  /** Its box, in dots; a power of two each way. */
  dim: [256, 128, 128] as const,
  /** Its ripples: so strong (once grown) at `at` waves along the box, by `more` stronger with every doubling. */
  strong: 5, at: 9, more: 1,
  steps: 24, first: 0.03,
  /** What lies thick pulls less (`FALL.tame`): threads, no beads. */
  tame: 0.1,
};
export type Net = { /** How far each dot has gone, in its own dots, and its heat; four numbers each. */ at: Float32Array; dim: readonly [number, number, number] };
const TAU = 2 * Math.PI;
function dice(seed: number): () => number {
  let a = seed | 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function ripplesOf(seed: number): Tile {
  const [nx, ny, nz] = NET.dim;
  const all = nx * ny * nz;
  const [re, im] = [new Float64Array(all), new Float64Array(all)];
  const K = NET.dim.map((n) => Float64Array.from({ length: n }, (_, i) => (TAU * (i < n / 2 ? i : i - n) * nx) / n));
  const random = dice(seed);
  for (let z = 0, i = 0; z < nz; z += 1) for (let y = 0; y < ny; y += 1) for (let x = 0; x < nx; x += 1, i += 1) {
    const a = random();
    const b = random();
    const k2 = K[0][x] * K[0][x] + K[1][y] * K[1][y] + K[2][z] * K[2][z];
    if (k2 === 0 || x === nx / 2 || y === ny / 2 || z === nz / 2) continue;
    const k = Math.sqrt(k2);
    const strong = NET.strong * pow(k / TAU / NET.at, NET.more);
    // (As in `tileOf`; the box is 1 by a half by a half.)
    const g = Math.sqrt((-2 * Math.log(Math.max(1e-12, a)) * ((strong * strong * TAU * Math.PI) / (k2 * k)) * Math.exp((-0.25 * k2) / (nx * nx))) / 0.25) / k2;
    re[i] = g * Math.cos(TAU * b);
    im[i] = g * Math.sin(TAU * b);
  }
  fft3(re, im, nx, ny, nz, true);
  return { at: Float32Array.from(re, (v) => v * all), dim: [nx, ny, nz], cell: 1 / nx };
}
export function netOf(room: Room, seed: number): Net {
  const tile = ripplesOf(seed);
  const law: Law = { amp: 1, tiles: [{ tile, slope: slopeOf(room, tile) }], kernel: room, seed: () => seed };
  const was = FALL.tame;
  FALL.tame = NET.tame;
  const run = wholeRun(law, Array.from({ length: NET.steps + 1 }, (_, s) => pow(NET.first, 1 - s / NET.steps)), NET.dim[0], NET.dim);
  FALL.tame = was;
  const [nx, ny, nz] = NET.dim;
  const at = new Float32Array(nx * ny * nz * 4);
  const { q, r, d, dots, middle } = run;
  let hot = 0;
  for (let i = 0, o = 0; i < q.length; i += 3) for (let z = 0; z < r; z += 1) for (let y = 0; y < r; y += 1) for (let x = 0; x < r; x += 1, o += 4) {
    const s = [q[i] * r + x, q[i + 1] * r + y, q[i + 2] * r + z];
    const to = (((s[2] + nz) % nz) * ny + s[1]) * nx + s[0];
    for (let c = 0; c < 3; c += 1) at[to * 4 + c] = (dots[o + c] + middle[c]) / d - s[c] - 0.5;
    at[to * 4 + 3] = dots[o + 3];
    hot += dots[o + 3];
  }
  // (Its heat against its own mean.)
  const by = run.count / Math.max(1e-30, hot);
  for (let i = 3; i < at.length; i += 4) at[i] *= by;
  return { at, dim: NET.dim };
}
/** A run's cloth carrying nets. `q`: which pieces, in the run's parents; `split`: into how many dots each way, part by part. `scales`: how many of a net's dots go to one of the run's, the finest first; `gains`: how far each has gone (0 to 1). */
export function carried(room: Room, net: Net, run: Run, q: Int32Array, split: readonly { n: number; r: number }[], scales: readonly number[], gains: readonly number[], hot: number): Run {
  const mark = room.mark();
  const put = (list: Float32Array | Int32Array): number => {
    const at = room.take(list.byteLength);
    new Uint8Array(room.memory.buffer, at, list.byteLength).set(new Uint8Array(list.buffer, list.byteOffset, list.byteLength));
    return at;
  };
  const t0 = performance.now();
  const lo = [1e9, 1e9, 1e9];
  const hi = [-1e9, -1e9, -1e9];
  for (let i = 0; i < run.q.length; i += 1) {
    lo[i % 3] = Math.min(lo[i % 3], run.q[i]);
    hi[i % 3] = Math.max(hi[i % 3], run.q[i]);
  }
  const dim = [0, 1, 2].map((c) => (hi[c] - lo[c] + 1) * run.r);
  const first = lo.map((v) => v * run.r);
  const parts: Run['parts'] = [];
  let [of, count] = [0, 0];
  for (const p of split) {
    parts.push({ of, n: p.n, r: p.r, at: count, d: (run.d * run.r) / p.r });
    of += p.n;
    count += p.n * p.r * p.r * p.r;
  }
  const [a, qa, c, d, e, f, g, h, l] = [put(run.dots), put(run.q), put(Int32Array.from(first)), put(Int32Array.from(dim)), put(q), put(net.at), put(Int32Array.from(net.dim)), put(Float32Array.from(scales)), put(Float32Array.from(gains))];
  const all = room.take(dim[0] * dim[1] * dim[2] * 16);
  room.run.spread(a, qa, run.q.length / 3, run.r, c, d, all);
  const out = room.take(count * 16);
  for (const p of parts) room.run.carry(all, c, d, run.r, e + p.of * 12, p.n, p.r, f, g, scales.length, h, l, out + p.at * 16, hot);
  const dots = new Float32Array(room.memory.buffer, out, count * 4).slice();
  room.back(mark);
  return { ...run, parts, q, count, dots, on: dots, go: null, beside: null, ms: performance.now() - t0 };
}
