import { D, fft3 } from './block-fields';
import { H, power, W } from './rails';

export { D, H, W };
/**
 * THE WEB'S STRANDS AND HAIRS (`web-zoom.ts`), its ripples: finer than the block's own lattice holds, by one law at every depth. Tiles that go round, each half as wide as the one before and with ripples
 * half as fine: so together they never come round, and wherever one looks there is always a finer one under it.
 */
export type Tile = { /** A potential for a growth of 1, in map widths² (its slope is the push). */ at: Float32Array; dim: readonly [number, number, number]; cell: number };
/** `side`: squares each way. `cell`: how wide a tile's squares are; 0 is the block's own lattice. `more`: by how much every doubling adds to how strongly it is rippled (0: every size falls in at about the same time). `strong`: against the block's own at `at` waves a map. `until`: from so many waves on it grows by `after` with every doubling (0: every size alike; less: what is finer was smoothed out by its own warmth). */
export const TILE = { side: 64, cell: (k: number): number => 1 / 256 / (1 << k), more: 0.2, strong: 2.5, at: 40, until: 1e9, after: 0 };
const TAU = 2 * Math.PI;
/** `a` to the `b`, by sums that are the same in every browser once the helper has put its own in (`web-same.ts`; `**` is not). */
export const pow = (a: number, b: number): number => Math.exp(b * Math.log(a));
/** The block's own law, as `web-ripples.ts` has it for the finest. */
const block = (k: number): number => (1.0e-3 * (1 + 2 * (k / TAU / 25) * (k / TAU / 25)) * power(k)) / k;
/** The strength of a wave of thickness, for a box of 1: the block's law as far as `at`, then steady. */
export function strengthOf(k: number): number {
  const k0 = TAU * TILE.at;
  const k1 = TAU * TILE.until;
  return k <= k0 ? block(k) : TILE.strong * block(k0) * pow(k / k0, TILE.more - 3) * (k > k1 ? pow(k / k1, TILE.after - TILE.more) : 1);
}
/** How much of a wave a tile's squares hold, squared (`heldBy` in `web-ripples.ts`). */
const held = (k2: number, cell: number): number => (k2 >= (Math.PI / cell) * (Math.PI / cell) ? 0 : Math.exp(-0.25 * k2 * cell * cell));

function dice(seed: number): () => number {
  let a = seed | 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
/** Tile `k` (1 and on): what its squares hold and the ones before it did not. */
export function tileOf(k: number, seed: number): Tile {
  const n = TILE.side;
  const cell = TILE.cell(k);
  const all = n * n * n;
  const re = new Float64Array(all);
  const im = new Float64Array(all);
  const K = Float64Array.from({ length: n }, (_, i) => (TAU * (i < n / 2 ? i : i - n)) / (n * cell));
  const random = dice(seed);
  for (let z = 0, i = 0; z < n; z += 1) for (let y = 0; y < n; y += 1) for (let x = 0; x < n; x += 1, i += 1) {
    const a = random();
    const b = random();
    const k2 = K[x] * K[x] + K[y] * K[y] + K[z] * K[z];
    if (k2 === 0 || x === n / 2 || y === n / 2 || z === n / 2) continue;
    const g = Math.sqrt((-2 * Math.log(Math.max(1e-12, a)) * strengthOf(Math.sqrt(k2)) * Math.max(0, held(k2, cell) - held(k2, cell * 2))) / (n * cell * (n * cell) * (n * cell))) / k2;
    re[i] = g * Math.cos(TAU * b);
    im[i] = g * Math.sin(TAU * b);
  }
  fft3(re, im, n, n, n, true);
  // (The way back divides by their number.)
  return { at: Float32Array.from(re, (v) => v * all), dim: [n, n, n], cell };
}
