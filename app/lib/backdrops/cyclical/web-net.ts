import { fft3 } from './block-fields';
import { movesAt } from './web-cloth';
import { pow, type Tile } from './web-zoom-law';
import { FALL, slopeOf, wholeRun, type Law, type Room } from './web-zoom';

/**
 * THE FINE NET OF THE HOLLOWS, AND THE THREADS OF A ROPE. What is small falls together long before what is large does, and is then carried along by it. So the fine is gathered once, by itself, by the same gravity, in a box that goes
 * round (`netOf`); and every depth's cloth carries it (`web-still.ts`, and `strewn` in `web-hairs.ts`): in a hollow, where cloth is drawn wide, it opens to a net; in a rope, where cloth is drawn long, its threads lie side by side.
 * The same net at every depth, a quarter as wide each time: so there is always a finer one under it.
 */
export const NET = {
  /** Its box, in dots; a power of two each way. */
  dim: [256, 128, 128] as const,
  /** Its ripples: so strong (once grown) at `at` waves along the box, by `more` stronger with every doubling. */
  strong: 5, at: 9, more: 1,
  steps: 12, first: 0.05,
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

/** A run's cloth, as it is handed to the helper that makes the pictures at rest (`web-still.ts`). Its dots are counted from the ball's own middle. */
export type Cloth = { q: Int32Array; r: number; d: number; dots: Float32Array; on: Float32Array; /** How far its net has come at `dots` and at `on` (0 to 1). */ grown: readonly [number, number] };
/** The net falls together with the web: by the same growth, and all of it is there by the 27th minute. */
export const grownAt = (minute: number): number => Math.min(1, movesAt(minute) / movesAt(27));
/** So many of a net's dots go across a picture: finer than that a thread would be thinner than a cell. */
export const PER = 300;
/** Where the net takes a place of a run's lattice (counted in the run's own dots, half a dot off its middle, as in `carriedBy`), added to `u`. As `netted` in the kernel. */
export function netTo(at: Float32Array, scale: number, gain: number): (u: number[]) => void {
  const [nx, ny, nz] = NET.dim;
  return (u) => {
    const e = u.map((v) => (v + 0.5) * scale - 0.5);
    const f = e.map(Math.floor);
    const add = [0, 0, 0];
    for (let c = 0; c < 8; c += 1) {
      const part = (c & 1 ? e[0] - f[0] : 1 - e[0] + f[0]) * ((c >> 1) & 1 ? e[1] - f[1] : 1 - e[1] + f[1]) * (c >> 2 ? e[2] - f[2] : 1 - e[2] + f[2]);
      const o = ((((f[2] + (c >> 2)) & (nz - 1)) * ny + ((f[1] + ((c >> 1) & 1)) & (ny - 1))) * nx + ((f[0] + (c & 1)) & (nx - 1))) * 4;
      for (let k = 0; k < 3; k += 1) add[k] += part * at[o + k];
    }
    for (let k = 0; k < 3; k += 1) u[k] += (add[k] * gain) / scale;
  };
}
/** A cloth laid out in the kernel, ready to carry. `width`: of the picture its depth is made for (map widths). `share`: how far on its way from `dots` to `on`; `later`: laid out at both ends. */
export type Laid = { carrier: number; all: number; later: number; q: number; parents: number };
export function laidOut(room: Room, net: number, cloth: Cloth, width: number, share: number, both = false): Laid {
  const { q, r, d, dots, on, grown } = cloth;
  const lo = [1e9, 1e9, 1e9];
  const hi = [-1e9, -1e9, -1e9];
  for (let i = 0; i < q.length; i += 1) {
    lo[i % 3] = Math.min(lo[i % 3], q[i]);
    hi[i % 3] = Math.max(hi[i % 3], q[i]);
  }
  const dim = lo.map((v, c) => (hi[c] - v + 1) * r);
  const first = lo.map((v) => v * r);
  const put = (list: Float32Array | Int32Array): number => {
    const at = room.take(list.byteLength);
    new Uint8Array(room.memory.buffer, at, list.byteLength).set(new Uint8Array(list.buffer, list.byteOffset, list.byteLength));
    return at;
  };
  const parents = q.length / 3;
  const list = put(q);
  const [F, D] = [put(Int32Array.from(first)), put(Int32Array.from(dim))];
  const cells = dim[0] * dim[1] * dim[2];
  const all = room.take(cells * 16);
  const later = both ? room.take(cells * 16) : 0;
  const mark = room.mark();
  const a = put(dots);
  const b = on === dots ? a : put(on);
  room.run.spread(a, b, both ? 0 : share, list, parents, r, F, D, all);
  if (both) room.run.spread(a, b, 1, list, parents, r, F, D, later);
  room.back(mark);
  const carrier = room.take(room.run.carrier_size());
  new Int32Array(room.memory.buffer, carrier, 12).set([all, net, ...first, ...dim, ...NET.dim, r]);
  new Float32Array(room.memory.buffer, carrier + 48, 2).set([(d * PER) / width, grown[0] + (grown[1] - grown[0]) * share]);
  return { carrier, all, later, q: list, parents };
}
