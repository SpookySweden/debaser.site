import { LEAF } from './web-leaves';
import { KEEPS, type Woven } from './web-weave';

/**
 * FROM THE ROPE TO ONE GALAXY, law 2: COLD IS THREAD, HOT IS HAZE. Every piece of cloth knows how much speed it lost where it met others. What lost much is thin hot gas: it goes out of the thread (`cold` of a piece in `web-throw.ts`) and in here as a soft warm glow. The same matter once.
 */
export const HAZE = { /** So much heat (map widths to a growth, squared), and half of it is no thread any more: what lost some 100 km/s, which makes gas of half a million degrees, too thin and too hot to be thread (a map width a growth is 8,000 km/s in the middle of the hour). Told by the leaves' own heat. */ half: 1.6e-4, /** Squares each way, over so many picture widths. */ side: 40, reach: 0.72 };
/** How much of what has so much heat is haze: the same sum as `cold_` in weave.c, the other way round. */
export const hotOf = (heat: number, half = HAZE.half): number => {
  const x = heat / half;
  return 1 - 1 / (1 + x * Math.sqrt(x));
};
/** Glowing squares: where (map widths from the patch's middle), and how much even matter's worth of volume is in it (map widths cubed). `wide`: a square's. `matter`: thread, haze, all of the run in there. */
export type Haze = { at: Float32Array; wide: number; matter: readonly [number, number, number] };
/** The matter of a patch as its leaves have it: x, y, z (map widths from the patch's middle) and heat, four a dot; and how much even matter's worth each weighs (map widths cubed). What is thread, what is haze and what falls on into the galaxy are all dealt out of these. */
export type Matter = { dots: Float32Array; weigh: Float32Array };
export function matterOf(leaves: readonly Pick<Woven, 'kept' | 'step' | 'stands' | 'wide'>[]): Matter {
  const all = leaves.reduce((sum, { kept }) => sum + (kept?.length ?? 0), 0);
  const [dots, weigh] = [new Float32Array(all), new Float32Array(all / 4)];
  let o = 0;
  for (const { kept, step, stands, wide } of leaves) {
    if (kept === null) continue;
    const one = ((step * step) / (LEAF.dots * LEAF.dots)) * (stands / LEAF.per) * wide * wide * wide;
    for (let i = 0; i < kept.length; i += 4, o += 4) {
      for (let c = 0; c < 3; c += 1) dots[o + c] = (kept[i + c] / KEEPS) * wide;
      dots[o + 3] = Math.pow(2, (kept[i + 3] + 16384) / 256 - 64);
      weigh[o / 4] = one;
    }
  }
  return { dots, weigh };
}
/** A patch's hot matter, in squares. `without`: where the cloth has gone (`toward-halo.ts`) the haze has too: how much is left at a distance. */
export function hazeOf({ dots, weigh }: Matter, picture: number): Haze {
  const { side, reach } = HAZE;
  const cell = (2 * reach * picture) / side;
  const sum = new Float32Array(side * side * side);
  const where = new Float32Array(side * side * side * 3);
  let [cold, hot] = [0, 0];
  for (let i = 0; i < dots.length; i += 4) {
    const [x, y, z] = [dots[i] / cell + side / 2, dots[i + 1] / cell + side / 2, dots[i + 2] / cell + side / 2];
    if (!(x >= 0 && y >= 0 && z >= 0 && x < side && y < side && z < side)) continue;
    const one = weigh[i >> 2];
    const h = hotOf(dots[i + 3]);
    cold += one * (1 - h);
    hot += one * h;
    if (h <= 0) continue;
    const c = ((z | 0) * side + (y | 0)) * side + (x | 0);
    sum[c] += one * h;
    for (let k = 0; k < 3; k += 1) where[c * 3 + k] += one * h * dots[i + k];
  }
  const out: number[] = [];
  // (Next to nothing isn't kept: a tenth of even matter.)
  for (let c = 0; c < sum.length; c += 1) if (sum[c] > 0.1 * cell * cell * cell) out.push(where[c * 3] / sum[c], where[c * 3 + 1] / sum[c], where[c * 3 + 2] / sum[c], sum[c]);
  return { at: Float32Array.from(out), wide: cell, matter: [cold, hot, cold + hot] };
}
