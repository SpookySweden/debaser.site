import { sizeAt } from './life-dark';
import { ease } from './web-ripples';

/**
 * THE LIFE OF THE SHAPE, what is seen of it from outside, by the minute.
 *
 * HOW FAR ROUND ONE SEES. Seen round the centre, the far side of the whole lies spread out all round it like a skin of glass, and that reads as an edge where there is none. So until the dark has taken the middle only the near part
 * is seen, thinning unevenly to nothing, as the shape of today ends (`fallingAt` in web-paint.ts). As the dark takes the middle that end moves outward, and by `far` there is no end but the whole's own. It never moves back.
 *
 * HOW LARGE. The picture goes by the ROOT of the site's true width: it is seen to shrink, and the eye follows half the way, so that the last shell can still be read (a choice for the eye). What is seen of it always fills that size.
 */
export const SEEN = { /** Radians round from the centre: all of it to here, none from there. */ full: 0.785, out: 1.222, uneven: 0.08, /** Minutes: the end begins to move, and is past the last place. */ from: 40, far: 47, /** Of half the picture's height, at its widest. */ fills: 0.92, /** THE EYE OPENS as less is left: so much more light by the last minute, from `opens` to `open`. */ light: 2.2, opens: 46.5, open: 50 };
export const lightAt = (minute: number): number => 1 + (SEEN.light - 1) * ease((minute - SEEN.opens) / (SEEN.open - SEEN.opens));
export type Seen = { full: number; out: number; /** How far round the drawing reaches: this fills the size. */ round: number; /** Half its width in the picture, a share of half the height. */ size: number };
export function seenAt(minute: number): Seen {
  // (Slowly at first: the dark is small till 45:00, and the far side must not be seen before there is black to see it round.)
  const u = Math.max(0, Math.min(1, (minute - SEEN.from) / (SEEN.far - SEEN.from)));
  const t = ease(u * u);
  // (Past the last place by so much that its unevenness reaches nothing.)
  const full = SEEN.full + (Math.PI * 1.25 - SEEN.full) * t;
  const out = SEEN.out + (Math.PI * 1.4 - SEEN.out) * t;
  return { full, out, round: Math.min(Math.PI, SEEN.out + (Math.PI - SEEN.out) * t), size: SEEN.fills * Math.sqrt(sizeAt(minute)) };
}
/** How uneven that end is, by direction: a few slow waves, a cycle's own (`wave`: `waveOf` in web-paint.ts). A share of how far round. */
export function unevenAt(a: number, b: number, c: number, u: number): number {
  const wave = 0.5 * Math.sin(2.3 * a + 1.7 * b + u) + 0.35 * Math.sin(3.1 * b - 2.2 * c + 2 * u) + 0.3 * Math.sin(2.7 * c + 1.9 * a + 3.3 * u) + 0.22 * Math.sin(4.9 * a - 3.8 * c + 5 * u) + 0.18 * Math.sin(5.3 * b + 4.1 * a + 7 * u);
  return 1 / (1 + SEEN.uneven * wave);
}
/** How much is seen of a place `x` round, its direction's `unevenAt` in it already. */
export const partSeen = (x: number, { full, out }: Seen): number => 1 - ease((x - full) / (out - full));
