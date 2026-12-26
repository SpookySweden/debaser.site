/**
 * THE SEAM between a galaxy's clouds (lane GALAXY ARMS, `arms-clouds.ts`) and its suns (lane GALAXY SUNS, `arms-suns.ts`). Once a picture the clouds are laid first and leave two planes, one number a dot; then the suns are
 * laid, each dimmed by the cloud before it. The two lanes share this file and nothing else.
 *
 * All lengths here are in radii of the galaxy, as the eye sees them: straight from the eye to the thing, not along the way it looks.
 */
import type { Camera } from './universe';

export type Seam = {
  w: number;
  h: number;
  /** How far off the cloud stands that hides here (several one before the other: the middle of them, each counted by what it hides). None: Infinity. */
  veilFar: Float32Array;
  /** How much light still comes through, 0 (none) to 1 (all). None: 1. */
  veil: Float32Array;
  /** By squares of four dots by four: how much comes through at the most, and how far off the farthest of what hides there stands (Infinity where a dot of it lies free). None: null. */
  square: { readonly through: Float32Array; readonly farthest: Float32Array } | null;
  /** Another number whenever what stands in the planes is another picture's: while it is the same, what was worked out from them is still true. */
  made: number;
};
/** This picture's. Never kept from one picture to the next by who reads it: the planes are written over, and are others when the window is another size. */
export const seam: Seam = { w: 0, h: 0, veilFar: new Float32Array(0), veil: new Float32Array(0), square: null, made: 0 };

/** Whether they hide nothing already. */
let clear = -1;
/** The planes for a window, hiding nothing. What the suns get wherever there are no clouds. */
export function clearSeam(w: number, h: number): Seam {
  if (clear === seam.made && seam.w === w && seam.h === h) return seam;
  if (seam.veil.length !== w * h) {
    seam.veilFar = new Float32Array(w * h);
    seam.veil = new Float32Array(w * h);
  }
  seam.square = null;
  seam.w = w;
  seam.h = h;
  seam.veilFar.fill(Infinity);
  seam.veil.fill(1);
  clear = seam.made += 1;
  return seam;
}

/** How deep a cloud's front is, as a share of how far off it stands: a sun within it is dimmed by part, so that none goes out at once as it passes behind. */
export const VEIL_DEEP = 0.06;
/** How much of a sun's light comes through at dot `at` when it stands `away` off: all of it before the cloud, `veil` behind it, evenly between. */
export function through(planes: Seam, at: number, away: number): number {
  const veil = planes.veil[at];
  if (veil >= 1) return 1;
  const far = planes.veilFar[at];
  if (far === Infinity) return 1;
  const t = (away / far - 1) / VEIL_DEEP + 0.5;
  return t <= 0 ? 1 : t >= 1 ? veil : 1 + (veil - 1) * t * t * (3 - 2 * t);
}

/** The galaxy the suns are drawn of. */
export type ArmsLook = {
  readonly seed: number;
  /** HEARTH's maps: `MAPS` numbers a place, `SIDE` places a side, `BOX` radii wide (`hearth.ts`). */
  readonly map: Float32Array;
  /** What the galaxy has left, 1 when young: its gas, and its young suns. */
  readonly gas: number;
  readonly young: number;
  /** The page's own colour behind the sky, and a dye by its name. */
  readonly ground: number;
  dye(name: string): number;
};
/** What `arms-suns.ts` is to have as `sunsIn`: laid over `pixels`, the brighter of the two in every dot, dimmed by `through(seam, ...)`. `unit`: the galaxy's radius in the camera's numbers; `share`: how much of all this is there, 0 to 1. */
export type SunsIn = (pixels: Uint32Array, w: number, h: number, camera: Camera, unit: number, look: ArmsLook, share: number) => void;
/** Who draws them. `hearth-live.ts` puts `arms-suns.ts` here; with nobody (a check) the galaxy's own few grains stand in. `ready`: a piece of what they need made ahead, asked a picture at a time while one is still outside. */
export const SUNS = { in: null as SunsIn | null, ready: null as ((look: ArmsLook) => boolean) | null };
