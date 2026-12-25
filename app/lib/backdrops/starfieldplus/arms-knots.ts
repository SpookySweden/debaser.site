/**
 * GALAXY SUNS (docs/lanes/galaxy-suns/BRIEF.md): the suns of a galaxy that are there one by one or as clusters, dealt once for a galaxy from its own number: its heart's crowd, the stream of a small galaxy torn long ago, the halo's
 * balls of old suns on every side, and the clusters in its disc. Lengths in radii of the galaxy (0.02: a thousand light-years). How they are drawn: `arms-suns.ts`.
 */
import { BOX, MAPS, SIDE } from './hearth';

const TAU = Math.PI * 2;
const hash = (a: number, b: number, c: number, d: number): number => {
  let h = Math.imul(a, 0x9e3779b1) ^ Math.imul(b, 0x85ebca6b) ^ Math.imul(c, 0xc2b2ae35) ^ Math.imul(d, 0x27d4eb2f);
  h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d);
  h = Math.imul(h ^ (h >>> 12), 0x297a2d39);
  return (h ^ (h >>> 15)) >>> 0;
};
const part = (h: number): number => h / 4294967296;

/** How many of each at the most, and how they lie. `heart`: its crowd thins out by `tight`. `halo`: balls, the most of them in an old galaxy, a young one has `few` of that. `disc`: clusters among its suns. `loose`: how many of both a small galaxy that is no disc has. */
export const KNOTS = { heart: 2600, tight: 0.045, flat: 0.62, stream: 1000, halo: 260, few: 0.25, disc: 3600, size: [0.0005, 0.0024] as readonly [number, number], loose: [3, 160] as readonly [number, number] };
/** The most suns a cluster has, and five numbers for each: where, in its own radii (thick in the middle), how bright, its ink. One set for all of them, turned for each. */
export const BALL = 512;
export function ballTable(): Float32Array {
  const out = new Float32Array(BALL * 5);
  for (let n = 0; n < BALL; n += 1) {
    const r = Math.min(3, 0.55 / Math.sqrt((0.02 + 0.98 * part(hash(n, 1, 2, 3))) ** (-2 / 3) - 1 + 1e-6));
    const [t, u] = [part(hash(n, 4, 5, 6)) * TAU, part(hash(n, 7, 8, 9)) * 2 - 1];
    const q = Math.sqrt(1 - u * u);
    // (Its bright ones first: what one sees of it from afar; the faint come up as one comes near.)
    const bright = (0.14 + 0.9 * part(hash(n, 10, 11, 12)) ** 3 + 0.5 * Math.max(0, 1 - n / 24)) * Math.max(0.25, 1.15 - 0.5 * r);
    out.set([r * q * Math.cos(t), r * u, r * q * Math.sin(t), bright, hash(n, 13, 14, 15) & 15], n * 5);
  }
  return out;
}

/** Five numbers a sun (where, how bright, which ink): the heart's crowd first, then the stream. */
export function ownSuns(seed: number): { readonly list: Float32Array; readonly heart: number } {
  const { heart, tight, flat, stream } = KNOTS;
  const list = new Float32Array((heart + stream) * 5);
  for (let n = 0; n < heart; n += 1) {
    const [a, b, c] = [hash(seed, n, 1, 3), hash(seed, n, 2, 5), hash(seed, n, 3, 7)];
    const r = -Math.log(1 - 0.985 * part(a)) * tight;
    const [t, u] = [part(b) * TAU, part(c) * 2 - 1];
    const q = Math.sqrt(1 - u * u);
    list.set([r * q * Math.cos(t), r * u * flat, r * q * Math.sin(t), 0.22 + 0.78 * part(hash(seed, n, 4, 9)) ** 3, b & 15], n * 5);
  }
  // One great leaning ring of suns, thinner the longer ago they were torn off.
  const [lean, way] = [0.9 + 0.4 * part(hash(seed, 1, 51, 1)), part(hash(seed, 2, 51, 1)) * TAU];
  for (let n = 0; n < stream; n += 1) {
    const s = part(hash(seed, n, 52, 1));
    const t = s * 5.2;
    const wide = 0.024 + 0.04 * s;
    const off = (salt: number): number => (part(hash(seed, n, 52, salt)) + part(hash(seed, n, 52, salt + 1)) - 1) * wide;
    const r = 1.02 + 0.22 * Math.sin(t * 1.3 + 1) + off(2);
    const [X, Z] = [r * Math.cos(t), r * Math.sin(t)];
    const z = Z * Math.cos(lean);
    const h = hash(seed, n, 52, 6);
    list.set([X * Math.cos(way) - z * Math.sin(way), Z * Math.sin(lean) + off(4), X * Math.sin(way) + z * Math.cos(way), 0.16 + 0.5 * part(h) ** 3, h & 15], (heart + n) * 5);
  }
  return { list, heart };
}

/**
 * Its clusters, eight numbers each: where, how large, how many suns, how bright, the first of its inks (0: old, 16: young), its own number. The halo's first (`halo` of them), as many between any distance and twice that; then the disc's,
 * where its suns stand. By the one law: `young`, what the galaxy has left, says how many are young, and how bright those still are; `loose`: 0 a disc, 1 a loose heap.
 */
export function clusters(seed: number, map: Float32Array, young: number, loose = 0): { readonly list: Float32Array; readonly halo: number; readonly many: number } {
  const halo = Math.round((KNOTS.halo * (1 - (1 - KNOTS.few) * Math.min(1, young * 1.5))) * (1 - loose) + KNOTS.loose[0] * loose);
  const disc = Math.round(KNOTS.disc * (1 - loose) + KNOTS.loose[1] * loose);
  const list = new Float32Array((halo + disc) * 8);
  for (let n = 0; n < halo; n += 1) {
    const r = 0.1 * 14 ** part(hash(seed, n, 41, 1));
    const [u, t] = [part(hash(seed, n, 41, 2)) * 2 - 1, part(hash(seed, n, 41, 3)) * TAU];
    const q = Math.sqrt(1 - u * u);
    list.set([r * q * Math.cos(t), r * u, r * q * Math.sin(t), 0.0013 + 0.002 * part(hash(seed, n, 41, 4)), BALL, 1, 0, hash(seed, n, 41, 5) & 0xffff], n * 8);
  }
  let many = halo;
  for (let n = 0; n < disc; n += 1) {
    const [r, t] = [Math.sqrt(part(hash(seed, n, 61, 1))), part(hash(seed, n, 61, 2)) * TAU];
    const [x, z] = [r * Math.cos(t), r * Math.sin(t)];
    const [i, j] = [Math.floor((x / BOX + 0.5) * SIDE), Math.floor((z / BOX + 0.5) * SIDE)];
    if (i < 0 || j < 0 || i >= SIDE || j >= SIDE) continue;
    const at = (j * SIDE + i) * MAPS;
    const [old, blue] = [map[at], map[at + 2]];
    if (part(hash(seed, n, 61, 3)) > old + blue) continue;
    const isYoung = part(hash(seed, n, 61, 4)) * (old + blue) < blue;
    // (An old galaxy's young clusters have gone out: what is left of them is a few old suns.)
    const lit = isYoung ? Math.min(1, young * 2) : 1;
    if (lit < 0.05) continue;
    const y = (part(hash(seed, n, 61, 5)) + part(hash(seed, n, 61, 6)) - 1) * ((isYoung ? 0.012 : 0.04) + 0.2 * loose);
    const luck = part(hash(seed, n, 61, 7));
    list.set([x, y, z, KNOTS.size[0] + (KNOTS.size[1] - KNOTS.size[0]) * luck ** 1.3, 40 + 420 * part(hash(seed, n, 61, 8)) ** 2, lit, isYoung ? 16 : 0, hash(seed, n, 61, 9) & 0xffff], many * 8);
    many += 1;
  }
  return { list: list.subarray(0, many * 8), halo, many };
}
