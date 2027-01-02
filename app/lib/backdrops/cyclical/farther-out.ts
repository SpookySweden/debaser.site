import { SPREAD_TO } from './cycle';
import { WIDTH, widthAt } from './cosmology';

/**
 * FARTHER OUT IS EARLIER (`through-journey.ts`): past the whole there is no farther out left, for it closes on itself; what lies beyond it on every side is its beginning. So a roll out from there takes the hour back, and the universe with it:
 * younger, and smaller, to a point.
 *
 * How far back a roll goes: by the universe's width, which halves with each doubling outwards. But about 36:00 it hardly changes its width at all, and by that alone the hour would leap there. So the way is measured by both together, as the length of a
 * road is that goes down and along: `MINUTES` is how much of the hour counts as much as one doubling. It is a law of no physics, and CHOSEN; the widths themselves are the universe's own (`widthAt`).
 *
 * Pure: no clock, nothing drawn but what is handed in.
 */
const MINUTES = 5;
/** Before the web there is only a ball of fog, ever smaller: that part goes by at so much of the way, or a traveller would think that nothing happens. */
const HASTE = 0.5;
const STEPS = 2048;
/** The way from 0:00 to each step of the cycle. */
let ways: Float64Array | null = null;
function waysNow(): Float64Array {
  if (ways !== null) return ways;
  const made = new Float64Array(STEPS + 1);
  const along = 60 / STEPS / MINUTES;
  for (let k = 1; k <= STEPS; k += 1) {
    const down = Math.log2(widthAt(Math.min(1 - 1e-9, k / STEPS)) / widthAt((k - 1) / STEPS));
    made[k] = made[k - 1] + Math.hypot(down, along) * (k / STEPS <= SPREAD_TO ? HASTE : 1);
  }
  ways = made;
  return made;
}
/** How long the way is from the hour `f` (a share of the cycle) back to its beginning. */
export function wayBackFrom(f: number): number {
  const all = waysNow();
  const at = Math.min(1, Math.max(0, f)) * STEPS;
  const k = Math.min(STEPS - 1, Math.floor(at));
  return all[k] + (all[k + 1] - all[k]) * (at - k);
}
/** The hour one is at after going `way` back from `f`; 0 at the beginning and past it. */
export function hourBack(f: number, way: number): number {
  if (way <= 0) return f;
  const left = wayBackFrom(f) - way;
  if (left <= 0) return 0;
  const all = waysNow();
  let [lo, hi] = [0, STEPS];
  while (hi - lo > 1) {
    const mid = Math.floor((lo + hi) / 2);
    if (all[mid] <= left) lo = mid;
    else hi = mid;
  }
  return (lo + (left - all[lo]) / (all[hi] - all[lo])) / STEPS;
}
/**
 * How much smaller than THE WHOLE draws it the universe is to be drawn at the hour `f`. From outside that draws it by the root of its width (`eyeNow` in `whole-journey.ts`), or the young one would be too small a thing to read, and by steps, so that a
 * picture can come to rest. Past that one is on the way to a point: so in its first minutes, before it has a web, the other root comes in by and by; and without the steps.
 */
export function smallerAt(f: number): number {
  const wide = widthAt(f) / WIDTH.widest;
  if (f >= SPREAD_TO) return 1;
  return Math.min(1, Math.sqrt(widthAt(f)) * Math.sqrt(wide / (Math.round(wide * 400) / 400)));
}

/** The picture as it was, kept for the next one. */
let kept = new Uint32Array(0);
/**
 * A picture drawn smaller about its middle, in place, by `share` (1: as it is; 0: gone): each cell is the mean of what falls into it, so that nothing sparkles as it goes. What it hangs in (its corner) goes over to black by `dark`, 0 to 1.
 */
export function smaller(pixels: Uint32Array, w: number, h: number, share: number, dark: number): void {
  if (share >= 1 && dark <= 0) return;
  if (kept.length !== pixels.length) kept = new Uint32Array(pixels.length);
  kept.set(pixels);
  const [ground, by] = [kept[0], Math.min(1, Math.max(0, share))];
  const was = [ground & 255, (ground >>> 8) & 255, (ground >>> 16) & 255];
  const now = was.map((v) => Math.round(v * (1 - Math.min(1, Math.max(0, dark)))));
  pixels.fill((0xff000000 | (now[2] << 16) | (now[1] << 8) | now[0]) >>> 0);
  if (by <= 0) return;
  const reads = Math.max(1, Math.ceil(1 / by - 0.01));
  const many = reads * reads;
  const of = (sum: number, c: number): number => Math.max(0, Math.min(255, Math.round(sum / many) - was[c] + now[c]));
  const [x0, y0] = [Math.max(0, Math.floor((w / 2) * (1 - by))), Math.max(0, Math.floor((h / 2) * (1 - by)))];
  for (let y = y0; y < h - y0; y += 1) for (let x = x0; x < w - x0; x += 1) {
    let [r, g, b] = [0, 0, 0];
    for (let q = 0; q < many; q += 1) {
      const across = Math.floor(w / 2 + (x + ((q % reads) + 0.5) / reads - w / 2) / by);
      const down = Math.floor(h / 2 + (y + (Math.floor(q / reads) + 0.5) / reads - h / 2) / by);
      const v = across >= 0 && down >= 0 && across < w && down < h ? kept[down * w + across] : ground;
      r += v & 255;
      g += (v >>> 8) & 255;
      b += (v >>> 16) & 255;
    }
    pixels[y * w + x] = (0xff000000 | (of(b, 2) << 16) | (of(g, 1) << 8) | of(r, 0)) >>> 0;
  }
}
