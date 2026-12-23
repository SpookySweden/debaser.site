/**
 * ROUGHNESS, and all that is read of the world's own land: what a coarser land could not show. Near the sea it is the world's own finer coast (so bays and
 * capes stay as they are), elsewhere a little unevenness; both fixed to the place on the ball.
 *
 * The world's own functions use a power, a sine and an arc or two, whose last digit may differ between browsers: so whatever is read of them here is
 * rounded to a step far wider than that (`even`), and a river never hangs on it.
 */
import { smooth } from './grid';
import { CLIMATE, climateAt } from '../biome';
import { snoise } from '../noise';
import { sample, type World } from '../planet';

/** A RANGE keeps the height, the peaks and the ridge lines it has: rain cuts valleys into it and does not take it away (coordinator, 2026-12-23, on the first film). How much of one a place is, by the height the world itself has there, seen coarsely: low country none, from `HIGH_LAND` all. */
const LOW_LAND = 0.16;
const HIGH_LAND = 0.4;
const HIGH_UP = 0.2;
/** All of a range, and high over its water: the world's own land there. */
export const isHigh = (range: number, up: number): boolean => range > 0.9 && up >= HIGH_UP;
export const rangeAt = (own: number): number => smooth(LOW_LAND, HIGH_LAND, own);

/** Rounded to a millionth, or so. */
const even = (v: number): number => Math.floor(v * 1048576 + 0.5) / 1048576;

/** The world's own height at a place, seen with this footprint. */
export const ownHeight = (w: World, x: number, y: number, z: number, fp: number): number => even(sample(w, x, y, z, fp, false));

/** The warmth at the sea's height (degrees) and the rain (0 to 1) at a place, into `SKY`. */
export const SKY = new Float64Array(2);
export function skyAt(w: World, x: number, y: number, z: number): void {
  climateAt(w, x, y, z, 0);
  SKY[0] = even(CLIMATE[0]);
  SKY[1] = even(CLIMATE[1]);
}

/** How near the sea's height a place must stand for the world's own coast to be asked for, at each fineness. */
const COAST = [0, 0.05, 0.07];
/** HOW STRONG THE LAND IS: the one number for it (Luke judges it in the film). It is found by measuring (`Temp/land-by-rain/relief.cjs`): two thirds of the relief of the page it comes from (SECOND-CHAIN.md). Hills, and what the rock rises under the rain, go by it. */
export const STRONG = 0.7;
/** The hills between two rivers: how high they may stand at each fineness, and how soon they begin away from the water (by the root of the height over it: a river's own bed has none, its first bank some). */
const HILLS = [0, 0.22, 0.17];
const SOON = [0, 1.2, 1.2];
/** Land higher than this has its hills whole. */
const LOW = 0.12;
/** How long their waves are (samples), the longest first, and how high each is. */
const WAVES = [31, 14.5, 6.7];
const TALL = [1, 0.7, 0.4];
/** Land is never lower than this where the world has land: no hair of it is lost to a last digit. */
export const DRY = 1e-4;

/**
 * What is to be added at a place whose parent's land stands at `g` there (and whose world, seen coarsely, at `coarse`; `shore`: the parent has both sea and land hard by): `l` the fineness, `s` and `was` its
 * samples' size and its parent's (radians), `up` how high over its water it stands.
 */
export function roughAt(w: World, x: number, y: number, z: number, l: number, s: number, was: number, g: number, coarse: number, shore: boolean, up: number): number {
  const near = Math.min(g < 0 ? -g : g, coarse < 0 ? -coarse : coarse);
  const range = rangeAt(coarse);
  const hills = hillsAt(w, x, y, z, l, s, g, up) * (1 - range);
  if (near >= COAST[l] && !shore) {
    if (range <= 0) return hills;
    const its = ownHeight(w, x, y, z, s);
    // (High over its water a range is the world's own land, whatever the coarser pieces wore off it; low over it, the valley that was cut, with the world's own finer rock.)
    const high = smooth(0.03, HIGH_UP, up);
    // (The dearest thing in a piece, so asked once where once will do.)
    const finer = high >= 1 ? 0 : (its - ownHeight(w, x, y, z, was)) * (1 - high);
    return hills + range * (finer + (its - g) * high);
  }
  const own = ownHeight(w, x, y, z, s);
  const to = g + own - ownHeight(w, x, y, z, was);
  // (The last word on what is sea and what is land is the world's own. Hills only add: they turn no sea to land here, nor land to sea.)
  return (own <= 0 ? Math.min(to, own) : Math.max(to, DRY) + hills) - g;
}

/** The hills at a place: creased, so that the ground between two of them is a valley that runs on and joins others. Low land has low ones, a shore none. */
function hillsAt(w: World, x: number, y: number, z: number, l: number, s: number, g: number, up: number): number {
  const most = STRONG * Math.min(HILLS[l], Math.sqrt(SOON[l] * up)) * smooth(0.004, LOW, g);
  if (most <= 1e-5) return 0;
  let v = 0;
  for (let k = 0; k < 3; k += 1) {
    const f = 1 / (s * WAVES[k]);
    const n = snoise(w.hillNoise, x * f + k * 17.3, y * f, z * f);
    v += TALL[k] * (n < 0 ? -n : n);
  }
  return most * v;
}
