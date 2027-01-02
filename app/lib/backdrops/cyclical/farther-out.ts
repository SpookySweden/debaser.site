import { widthAt } from './cosmology';
import { STILL_FROM } from './cycle';

/**
 * FARTHER OUT IS EARLIER (`through-journey.ts`): past the whole there is no farther out left, for it closes on itself; what lies beyond it on every side is its beginning. So a roll out from there takes the hour back, and the universe with it:
 * younger, and smaller, to a point.
 *
 * How far back a roll goes: by the universe's width, which halves with each doubling outwards. But about 36:00 it hardly changes its width at all, and by that alone the hour would leap there. So the way is measured by both together, as the length of a
 * road is that goes down and along: `MINUTES` is how much of the hour counts as much as one doubling. It is a law of no physics, and CHOSEN; the widths themselves are the universe's own (`widthAt`).
 *
 * Pure: no clock, nothing drawn.
 */
const MINUTES = 7.5;
const STEPS = 2048;
/** The way from 0:00 to each step of the hour, up to where time stops (`STILL_FROM`). */
let ways: Float64Array | null = null;
function waysNow(): Float64Array {
  if (ways !== null) return ways;
  const made = new Float64Array(STEPS + 1);
  const along = (STILL_FROM * 60) / STEPS / MINUTES;
  for (let k = 1; k <= STEPS; k += 1) {
    const down = Math.log2(widthAt(Math.min(0.8499999, (k / STEPS) * STILL_FROM)) / widthAt(((k - 1) / STEPS) * STILL_FROM));
    made[k] = made[k - 1] + Math.hypot(down, along);
  }
  ways = made;
  return made;
}
/** How long the way is from the hour `f` (a share of the cycle) back to its beginning. */
export function wayBackFrom(f: number): number {
  const all = waysNow();
  const at = (Math.min(STILL_FROM, Math.max(0, f)) / STILL_FROM) * STEPS;
  const k = Math.min(STEPS - 1, at | 0);
  return all[k] + (all[k + 1] - all[k]) * (at - k);
}
/** The hour one is at after going `way` back from `f`; 0 at the beginning and past it. */
export function hourBack(f: number, way: number): number {
  const left = wayBackFrom(f) - way;
  if (way <= 0) return f;
  if (left <= 0) return 0;
  const all = waysNow();
  let [lo, hi] = [0, STEPS];
  while (hi - lo > 1) {
    const mid = (lo + hi) >> 1;
    if (all[mid] <= left) lo = mid;
    else hi = mid;
  }
  return ((lo + (left - all[lo]) / (all[hi] - all[lo])) / STEPS) * STILL_FROM;
}
/** A picture drawn smaller about its middle, in place, by `share` (1: as it is; 0: gone); round it the dark it hangs in. */
export function smaller(pixels: Uint32Array, w: number, h: number, share: number, dark: number): void {
  if (share >= 1) return;
  const was = pixels.slice();
  pixels.fill(dark);
  if (share <= 0) return;
  const [x0, y0] = [Math.floor((w / 2) * (1 - share)), Math.floor((h / 2) * (1 - share))];
  for (let y = y0; y < h - y0; y += 1) for (let x = x0; x < w - x0; x += 1) {
    const [a, b] = [Math.floor(w / 2 + (x + 0.5 - w / 2) / share), Math.floor(h / 2 + (y + 0.5 - h / 2) / share)];
    if (a >= 0 && b >= 0 && a < w && b < h) pixels[y * w + x] = was[b * w + a];
  }
}
