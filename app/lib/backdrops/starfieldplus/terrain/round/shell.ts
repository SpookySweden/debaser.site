/**
 * ROUND GROUND: how much air one looks through, from any height: a thin shell round the ball, thinning evenly upward. From far outside it is a bright line on the rim; coming down the line grows to a band, thickest at the horizon; the black
 * overhead goes last. Nothing is switched: one law from space to the ground, where it says just what the sky there is.
 */
import { RADIUS } from './squares';

/** Metres in which the air thins to a third (e), and how much of its light the air straight overhead has. */
const THIN = 8500, OVERHEAD = 0.42;
/** e^(z z) erfc(z) for z from 0 up (Numerical Recipes' fraction, good to a ten-millionth). */
const rest = (z: number): number => { const t = 1 / (1 + z / 2); return t * Math.exp(-1.26551223 + t * (1.00002368 + t * (0.37409196 + t * (0.09678418 + t * (-0.18628806 + t * (0.27886807 + t * (-1.13520398 + t * (1.48851587 + t * (-0.82215223 + t * 0.17087277))))))))); };
/** The air along a way from `up` metres over the sea, `rise` its angle over the level there: 1 is what stands straight over the ground. (A way that meets the ball is told as if it just touched it.) */
export function airAlong(up: number, rise: number): number {
  const r = RADIUS + Math.max(0, up), low = r * Math.cos(rise), slope = Math.sin(rise), here = Math.sqrt((Math.PI * r) / (2 * THIN)) * Math.exp(-Math.max(0, up) / THIN) * rest(Math.abs(slope) * Math.sqrt(r / (2 * THIN)));
  return slope >= 0 ? here : Math.max(0, 2 * Math.sqrt((Math.PI * low) / (2 * THIN)) * Math.exp(-Math.max(0, low - RADIUS) / THIN) - here);
}
const TABLE = Float64Array.from({ length: 257 }, (_, k) => airAlong(0, Math.asin((k / 256) ** 2)));
/** The same amount of air as seen from the ground: toward which height there (the sine of its angle, 0 the horizon to 1 straight up) one looks through as much; and, where it is less than straight overhead, how much of that sky is left. */
export function skyFor(up: number, rise: number): { z: number; left: number } {
  const air = airAlong(up, rise); if (air <= TABLE[256]) return { z: 1, left: (1 - Math.exp(-OVERHEAD * air)) / (1 - Math.exp(-OVERHEAD * TABLE[256])) };
  if (air >= TABLE[0]) return { z: 0, left: 1 };
  let a = 0, b = 256; while (b - a > 1) { const m = (a + b) >> 1; if (TABLE[m] > air) a = m; else b = m; } const t = (TABLE[a] - air) / (TABLE[a] - TABLE[b]); return { z: ((a + t) / 256) ** 2, left: 1 };
}
