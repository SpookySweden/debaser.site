/**
 * SALT WORLDS (Luke, 2026-12-12, to "Which new kinds of world should be drawn for you to judge?": "EYE worlds (Recommended),
 * SHATTERED (Recommended),DROWNED worlds,SALT worlds"): a desert world grown old, whose seas have left. Where they were lie
 * white pans; round every pan climbs a flight of low BENCHES, each the shore the sea stood at for an age, with a line of its
 * salt along the back. No open water, no river, no lake.
 *
 * No dice of its own: the world would be `desert` by its own numbers, and its system is old (hue.ts `hueAge`; drowned.ts `OLD`).
 *
 * THE SHAPE is one rule of the height (`saltAt`, called by planet.ts's `sampleRaw`): a waterline is level, so the benches are
 * steps in the height itself, and wander round every hill and up every valley as a shore does. Here and there they are worn
 * back into the slope they were cut in. The slope is the height's own.
 */
import type { BIOME } from './biome';
import { SHAPE } from './drowned';
import { GRAD, hash32, snoise } from './noise';
import type { World } from './planet';

/** How many benches, how tall one is (the least, and how much more by the world's seed). */
export const BENCHES = 6;
const TALL = 0.022;
const TALL_MORE = 0.02;
/** A bench stands this many times as tall as the ground it was cut in rose. */
export const STANDS = 3;
/** What a bench's tread keeps of its ground's own rise, and the share of its ground that is the step up to the next. */
const TREAD = 0.2;
const RISER = 0.3;
const RISER_SEEN = 10;
const RISER_MOST = 0.9;
/** The pans lie this far under the lowest shore at most. */
const PAN_DEEP = 0.02;
/** How much of a younger world's hills are left, and how far up the old basins' sides the seas stood at their last (heights). */
export const SMOOTHED = 0.07;
const LAST_SEA = 0.07;
/** The bare face of a step up shows between these (in the height of its tread). */
const STEP_FROM = 2.5;
const STEP_TO = 15;
/** The uplands are bare rust from this height. */
const UPLAND = 1.35;
/** Where the benches are worn away: waves of the noise, and the least left of them. */
const WORN_F = 9;
const WORN_LEAST = 0.35;
/** How soon over the last bench the land is as it was. */
const OVER = 0.05;

const smooth = (edge0: number, edge1: number, x: number): number => {
  const t = Math.min(1, Math.max(0, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
};
const smoothSlope = (edge0: number, edge1: number, x: number): number => {
  const t = (x - edge0) / (edge1 - edge0);
  return t <= 0 || t >= 1 ? 0 : (6 * t * (1 - t)) / (edge1 - edge0);
};

const SHORES = new WeakMap<World, Float64Array>();
/** The heights of a world's old shores, lowest (0, the pans' edge) to highest. */
export function shoresOf(w: World): Float64Array {
  let out = SHORES.get(w);
  if (out === undefined) {
    out = new Float64Array(BENCHES + 1);
    for (let n = 0; n < BENCHES; n += 1) out[n + 1] = out[n] + TALL + (TALL_MORE * hash32(w.seed, 0x5a17, n)) / 4294967296;
    SHORES.set(w, out);
  }
  return out;
}

const STEP = new Float64Array(2);
/** The benches alone: STEP[0] the height, STEP[1] its slope by the height before it. */
export function benchAt(shores: Float64Array, lin: number, fp = 0): void {
  if (lin <= 0) {
    // The pan: nearly level, its last hollows a little lower.
    const k = 1 - (TREAD * lin) / PAN_DEEP;
    STEP[0] = (TREAD * lin) / k;
    STEP[1] = TREAD / (k * k);
    return;
  }
  const top = shores[BENCHES];
  if (lin >= top) {
    const e = Math.exp(-(lin - top) / OVER);
    STEP[0] = lin + (STANDS - 1) * top - (1 - TREAD) * OVER * (1 - e);
    STEP[1] = 1 - (1 - TREAD) * e;
    return;
  }
  let n = 0;
  while (lin >= shores[n + 1]) n += 1;
  const tall = shores[n + 1] - shores[n];
  // (A step no narrower than the footprint can show: a sample that fell on a sheer one was a black blot from orbit.)
  const from = 1 - Math.min(RISER_MOST, RISER + (RISER_SEEN * fp) / tall);
  const t = (lin - shores[n]) / tall;
  STEP[0] = STANDS * shores[n] + tall * (TREAD * t + (STANDS - TREAD) * smooth(from, 1, t));
  STEP[1] = TREAD + (STANDS - TREAD) * smoothSlope(from, 1, t);
}
export const BENCH = STEP;

/** The height `lin` (0 the pans' edge) of a SALT world at a point of the unit sphere: its pans and benches cut in it. */
export function saltAt(w: World, lin: number, x: number, y: number, z: number, fp: number, slope: boolean): number {
  lin -= LAST_SEA;
  benchAt(shoresOf(w), lin, fp);
  // Worn toward the plain slope that climbs as far, so a worn bench stands at the same old shore. (The pans, and the land over the last bench, never.)
  const n = snoise(w.warpNoise, x * WORN_F - 14.2, y * WORN_F + 3.8, z * WORN_F + 27.5, slope);
  const benched = lin > 0 && lin < shoresOf(w)[BENCHES];
  const rise = benched ? smooth(0, 0.02, lin) : 0;
  const worn = (1 - WORN_LEAST) * smooth(0.1, 0.6, n);
  const k = 1 - worn * rise;
  const off = benched ? STEP[0] - STANDS * lin : 0;
  SHAPE[0] = benched ? STANDS + k * (STEP[1] - STANDS) - worn * smoothSlope(0, 0.02, lin) * off : STEP[1];
  const g = slope ? -(1 - WORN_LEAST) * smoothSlope(0.1, 0.6, n) * rise * off * WORN_F : 0;
  SHAPE[1] = g * GRAD[0];
  SHAPE[2] = g * GRAD[1];
  SHAPE[3] = g * GRAD[2];
  return benched ? STANDS * lin + k * off : STEP[0];
}

/** What the land is made of at height `h` and slope (radii per radian), `j` the dither (-0.5 to 0.5): pan, benches with their lines of salt, and the bare uplands. */
export function saltGround(w: World, x: number, y: number, z: number, h: number, slope: number, j: number): keyof typeof BIOME {
  if (h < 0.002 * j) {
    // (Never one bare white: long dusty stains, and the thin wandering lines its last brine dried along.)
    const stain = snoise(w.hillNoise, x * 7 + 1.1, y * 7 + 6.6, z * 7 - 2.4) + 0.4 * snoise(w.hillNoise, x * 31 - 4.8, y * 31 + 0.7, z * 31 + 8.2) + 0.3 * snoise(w.ridgeNoise, x * 170, y * 170 + 3.1, z * 170);
    if (stain - 0.4 * j > 0.6) return 'HOT_DESERT';
    const brine =
      0.5 * snoise(w.warpNoise, x * 24 + 7.7, y * 24 - 1.9, z * 24 + 4.4) + 0.55 * snoise(w.ridgeNoise, x * 95 - 3.3, y * 95 + 6.1, z * 95) + 0.5 * snoise(w.ridgeNoise, x * 420 + 5.5, y * 420, z * 420 - 7.1) + 0.3 * snoise(w.hillNoise, x * 1900, y * 1900 + 2.2, z * 1900);
    return brine + 0.3 * j > 0.4 ? 'HOT_DESERT' : 'SALT';
  }
  const shores = shoresOf(w);
  const up = h / STANDS;
  if (up < shores[BENCHES]) {
    let n = 0;
    while (up >= shores[n + 1]) n += 1;
    // The line of salt along the back of a tread, at the foot of the step up to the next (the higher the older, and the thinner).
    const t = ((up - shores[n]) / (shores[n + 1] - shores[n])) * (STANDS / TREAD);
    if (t < 1 && t > 0.62 + 0.05 * n + 0.2 * j) return 'SALT';
    if (t > STEP_FROM && t < STEP_TO) return 'COLD_DESERT';
    return n % 2 === 0 ? 'DUNES' : 'HOT_DESERT';
  }
  return slope > 0.5 + 0.2 * j ? 'ROCK' : h > UPLAND + 0.2 * j ? 'RUST' : 'HOT_DESERT';
}
