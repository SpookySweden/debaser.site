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
const TALL = 0.07;
const TALL_MORE = 0.05;
/** What a bench's tread keeps of its ground's own rise, and the share of its ground that is the step up to the next. */
const TREAD = 0.22;
const RISER = 0.16;
/** The pans lie this far under the lowest shore at most. */
const PAN_DEEP = 0.02;
/** How much of a younger world's hills are left, and how far up the old basins' sides the seas stood at their last (heights). */
export const SMOOTHED = 0.35;
const LAST_SEA = 0;
/** Where the benches are worn away: waves of the noise, and the least left of them. */
const WORN_F = 9;
const WORN_LEAST = 0.3;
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
export function benchAt(shores: Float64Array, lin: number): void {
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
    STEP[0] = lin - (1 - TREAD) * OVER * (1 - e);
    STEP[1] = 1 - (1 - TREAD) * e;
    return;
  }
  let n = 0;
  while (lin >= shores[n + 1]) n += 1;
  const tall = shores[n + 1] - shores[n];
  const t = (lin - shores[n]) / tall;
  STEP[0] = shores[n] + tall * (TREAD * t + (1 - TREAD) * smooth(1 - RISER, 1, t));
  STEP[1] = TREAD + (1 - TREAD) * smoothSlope(1 - RISER, 1, t);
}
export const BENCH = STEP;

/** The height `lin` (0 the pans' edge) of a SALT world at a point of the unit sphere: its pans and benches cut in it. */
export function saltAt(w: World, lin: number, x: number, y: number, z: number, slope: boolean): number {
  lin -= LAST_SEA;
  benchAt(shoresOf(w), lin);
  // (The pans are never worn away: only the land over them.)
  const n = snoise(w.warpNoise, x * WORN_F - 14.2, y * WORN_F + 3.8, z * WORN_F + 27.5, slope);
  const rise = smooth(0, 0.05, lin);
  const worn = (1 - WORN_LEAST) * smooth(0.1, 0.6, n);
  const k = 1 - worn * rise;
  const off = STEP[0] - lin;
  SHAPE[0] = 1 + k * (STEP[1] - 1) - worn * smoothSlope(0, 0.05, lin) * off;
  const g = slope ? -(1 - WORN_LEAST) * smoothSlope(0.1, 0.6, n) * rise * off * WORN_F : 0;
  SHAPE[1] = g * GRAD[0];
  SHAPE[2] = g * GRAD[1];
  SHAPE[3] = g * GRAD[2];
  return lin + k * off;
}

/** What the land is made of at height `h` and slope (radii per radian), `j` the dither (-0.5 to 0.5): pan, benches with their lines of salt, and the bare uplands. */
export function saltGround(w: World, x: number, y: number, z: number, h: number, slope: number, j: number): keyof typeof BIOME {
  if (h < 0.002 * j) {
    // (Never one bare white: stained and dusty in long patches, the deeper the whiter.)
    const stain = snoise(w.hillNoise, x * 7 + 1.1, y * 7 + 6.6, z * 7 - 2.4) + 0.5 * snoise(w.hillNoise, x * 31 - 4.8, y * 31 + 0.7, z * 31 + 8.2) + 0.3 * snoise(w.ridgeNoise, x * 170, y * 170 + 3.1, z * 170);
    return stain - 0.4 * j > 0.62 ? 'COLD_DESERT' : 'SALT';
  }
  const shores = shoresOf(w);
  if (h < shores[BENCHES]) {
    let n = 0;
    while (h >= shores[n + 1]) n += 1;
    const t = (h - shores[n]) / (shores[n + 1] - shores[n]);
    const back = TREAD * (1 - RISER);
    // The step up, then the line of salt at its foot (the higher the older, and the thinner).
    if (t > back + 0.1) return 'COLD_DESERT';
    if (t > back * (0.7 + 0.04 * n + 0.2 * j)) return 'SALT';
    return n % 2 === 0 ? 'DUNES' : 'HOT_DESERT';
  }
  return slope > 0.5 + 0.2 * j ? 'ROCK' : 'RUST';
}
