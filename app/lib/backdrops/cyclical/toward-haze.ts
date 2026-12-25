import type { Run } from './web-zoom';

/**
 * FROM THE ROPE TO ONE GALAXY, law 2: COLD IS THREAD, HOT IS HAZE. Every piece of cloth knows how much speed it lost where it met others. What lost much is thin hot gas: it goes out of the thread (`cold` of a piece in `web-throw.ts`) and in here as a soft warm glow. The same matter once.
 */
export const HAZE = { /** So much heat (map widths to a growth, squared), and half of it is no thread any more: what lost some 50 km/s, which makes gas of 100,000 degrees (a map width a growth is 8,000 km/s at three hours of ten). */ half: 4e-5, /** Squares each way, over so many picture widths. */ side: 40, reach: 0.72 };
/** How much of what has so much heat is haze: the same sum as `cold_` in weave.c, the other way round. */
export const hotOf = (heat: number, half = HAZE.half): number => {
  const x = heat / half;
  return 1 - 1 / (1 + x * Math.sqrt(x));
};
/** Glowing squares: where (map widths from the patch's middle), and how much even matter's worth of volume is in it (map widths cubed). `wide`: a square's. `matter`: thread, haze, all of the run in there. */
export type Haze = { at: Float32Array; wide: number; matter: readonly [number, number, number] };
/** A run's hot matter, in squares. `without`: where the cloth has gone (`toward-halo.ts`) the haze has too: how much is left at a distance. */
export function hazeOf(run: Run, picture: number): Haze {
  const { side, reach } = HAZE;
  const cell = (2 * reach * picture) / side;
  const sum = new Float32Array(side * side * side);
  const where = new Float32Array(side * side * side * 3);
  const one = run.d * run.d * run.d;
  const { dots } = run;
  let [cold, hot] = [0, 0];
  for (let i = 0; i < dots.length; i += 4) {
    const [x, y, z] = [dots[i] / cell + side / 2, dots[i + 1] / cell + side / 2, dots[i + 2] / cell + side / 2];
    if (!(x >= 0 && y >= 0 && z >= 0 && x < side && y < side && z < side)) continue;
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
