import { MOMENTS, momentOf, UNIT, type Points } from './whole-points';

/**
 * THE WHOLE (`whole-words.ts`), the dark that is born inside it. One dark for the map and for this view: the same centre, a knot of the map's sheet, and the same size, told as how much of everything is in it. How large a ball that is here is worked out from the
 * body's own matter. It has no light, no line and no rim: it is a body that hides what lies behind it, and one sees its edge only by what the threads before it do. What stands near is drawn in, turns gold, then red, and goes out.
 */
/** `x`, `y`: where on the map's sheet, in map widths from the map's middle. `inside`: how much of everything is in it, 0 to 1. */
export type Dark = { x: number; y: number; inside: number };
/** What the painter is told: where, how large, and how wide the band before its edge is in which things are seen to go (map widths). */
export type Ball = { x: number; y: number; r: number; band: number };

/** The band: as the map's own ending has it, in proportion to how far the dark reaches; `falls`: how far before the edge places give way to it, and how much of their distance they lose right at it; `glows`: what falls in is pressed together and heated, and has so many times its light more, before it goes out. */
export const EATS = { band: 0.022, more: 0.36, most: 0.115, falls: 0.1, pull: 0.55, glows: 7 };
/** So many points tell where the matter is (their list's beginning is a fair picture of it all), in so many steps of distance. */
const ASKED = 16_384;
const STEPS = 400;
const FAR = 2.2;
const sums = new Float64Array(STEPS);

/** The ball that holds just that share of the body's matter at this moment. */
export function ballOf({ off, at, share, count, grow }: Points, grown: number, { x, y, inside }: Dark): Ball | null {
  if (!(inside > 0)) return null;
  const [cx, cy] = [x - off[0], y - off[1]];
  const moment = Math.max(-1, momentOf(grow, grown));
  const k = Math.max(0, Math.min(MOMENTS - 2, Math.floor(moment)));
  const f = Math.max(0, Math.min(1, moment - k));
  const [a, b] = [k * count * 3, (k + 1) * count * 3];
  sums.fill(0);
  let all = 0;
  for (let i = 0, o = 0; i < Math.min(count, ASKED); i += 1, o += 3) {
    const is = (q: number): number => (at[a + o + q] + (at[b + o + q] - at[a + o + q]) * f) / UNIT;
    sums[Math.min(STEPS - 1, Math.floor((Math.hypot(is(0) - cx, is(1) - cy, is(2)) / FAR) * STEPS))] += share[i];
    all += share[i];
  }
  const wants = Math.min(1, inside) * all;
  let [sum, n] = [0, 0];
  while (n < STEPS - 1 && sum + sums[n] < wants) sum += sums[n++];
  const r = ((n + (sums[n] > 0 ? (wants - sum) / sums[n] : 0)) / STEPS) * FAR;
  return { x, y, r, band: Math.min(EATS.most, EATS.band + EATS.more * r) };
}

const clamp = (v: number): number => (v < 0 ? 0 : v > 1 ? 1 : v);
const soft = (from: number, to: number, v: number): number => {
  const t = clamp((v - from) / (to - from));
  return t * t * (3 - 2 * t);
};
/**
 * GOING IN IS A CHANGE OF STATE, NOT A LINE. Over a band `PHASE.wide` of the dark's own reach, from outside in: as it was; gold, where much is pressed together; drawn long towards the dark; red; its light gone, a dull brown; its form gone, only dust; one pale
 * speck here and there; nothing. `near`: 0 at the band's outer side, 1 at the dark itself. (Its inks: `inksAt`.)
 */
export const PHASE = { wide: 0.18, /** ...and of what is left between the dark and the last place no more than this, so that to the very end something in there is as it was. */ leaves: 0.45, /** So far, of the band, a thing is drawn long at most. */ long: 0.3 };
/** How much of its light a thing has there. Pressed together it has `EATS.glows` times its light more, and much of it where much lies: so threads flare, and what is thin does not. */
export const lightIn = (near: number): number => (1 + EATS.glows * soft(0.02, 0.24, near) * (1 - soft(0.34, 0.58, near))) * (1 - 0.95 * soft(0.56, 0.76, near)) * (1 - 0.7 * soft(0.82, 0.97, near));
/** How much it is drawn long. */
export const longIn = (near: number): number => PHASE.long * soft(0.22, 0.45, near) * (1 - soft(0.72, 0.86, near));
/** How wide the band is where the dark reaches `r`; `last`: how far off the last place is from its middle (the box closes on itself: half of it each way). */
export const bandAt = (r: number, last = Math.sqrt(3)): number => Math.max(0.01, Math.min(PHASE.wide * r, PHASE.leaves * (last - r)));
