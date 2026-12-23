/**
 * ROUGHNESS, and all that is read of the world's own land: what a coarser land could not show. Near the sea it is the world's own finer coast (so bays and
 * capes stay as they are), elsewhere a little unevenness; both fixed to the place on the ball.
 *
 * The world's own functions use a power, a sine and an arc or two, whose last digit may differ between browsers: so whatever is read of them here is
 * rounded to a step far wider than that (`even`), and a river never hangs on it.
 */
import { CLIMATE, climateAt } from '../biome';
import { snoise } from '../noise';
import { sample, type World } from '../planet';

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
const COAST = [0, 0.05, 0.07, 0.09];
/** How high the unevenness is, at each fineness. */
const ROUGH = [0, 0.0016, 0.003, 0.006];
/** How long its waves are (samples). */
const WAVE = 7;
/** Land is never lower than this where the world has land: no hair of it is lost to a last digit. */
export const DRY = 1e-4;

/**
 * What is to be added at a place whose parent's land stands at `g` there (and whose world, seen coarsely, at `coarse`; `shore`: the parent has both sea and land hard by): `l` the fineness, `s` and `was` its
 * samples' size and its parent's (radians), `dx` as rain has it.
 */
export function roughAt(w: World, x: number, y: number, z: number, l: number, s: number, was: number, dx: number, g: number, coarse: number, shore: boolean): number {
  const near = Math.min(g < 0 ? -g : g, coarse < 0 ? -coarse : coarse);
  if (near >= COAST[l] && !shore) return ROUGH[l] * Math.sqrt(dx) * snoise(w.hillNoise, x / (s * WAVE), y / (s * WAVE), z / (s * WAVE));
  const own = ownHeight(w, x, y, z, s);
  const to = g + own - ownHeight(w, x, y, z, was);
  // (The last word on what is sea and what is land is the world's own.)
  return (own <= 0 ? Math.min(to, own) : Math.max(to, DRY)) - g;
}
