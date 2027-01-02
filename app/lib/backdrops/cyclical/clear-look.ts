/**
 * ONE SUN TO READ (`?clear=1`): among thousands the sun one goes to was a dot like the others, its worlds' paths were lost among them, and the suns behind shone through its glow.
 * Three causes an eye knows, and no painted ring:
 *   THE EYE LOOKS AT WHAT IT GOES TO: that sun is seen better, and the crowd close round it less, the more the nearer one is. Turned away from it, the crowd is as ever.
 *   WHAT IS NEAR STANDS BEFORE WHAT IS FAR: over as much of the picture as its worlds' paths take, the crowd behind is softened.
 *   THE EYE GETS USED TO THE LIGHT of the sun one is at, and the sky round it is quieter (by `faraway.ts` `farNow.along`, as the galaxy's body already is).
 * PURE: no clock, no memory; rolled out again every picture comes back.
 */
import type { Camera, StarState } from '../starfieldplus/state';
import { sunHere, type SunNow } from '../starfieldplus/sun-now';
import { gearOfSystem, sunIn } from '../starfieldplus/whereabouts';
import { LY_PER_UNIT } from './layout';

export const CLEARLY = {
  /** From so many light-years off the eye begins to look, and looks wholly from so near. */
  from: 1500,
  whole: 150,
  /** How much of the crowd's light goes close round it, and over how much of the picture's width that is half gone. */
  softens: 0.75,
  round: 0.075,
  /** What is left of the crowd all round, alone with a sun. */
  quiet: 0.5,
  /** As bright as this at least (absolute magnitude; Vega's is 0.6) is the sun one looks at to the eye. */
  seen: 0,
  /** Its light in the dust between: so many dots wide at 300 light-years on a picture 600 wide, and wider by the root of how much nearer. */
  dust: 12,
};

/** What the eye looks at: where in the picture, how wide round it the crowd is softened and how much, how much of the crowd is left everywhere; and how much one looks (0 to 1), from how far off (light-years). */
export type Look = { readonly x: number; readonly y: number; readonly wide: number; readonly softens: number; readonly quiet: number; readonly much: number; readonly ly: number; readonly along: number; readonly sun: SunNow | null };

const smooth = (t: number): number => { const v = Math.max(0, Math.min(1, t)); return v * v * (3 - 2 * v); };
/** How much one looks at the sun one goes to (none: 0), from so many light-years off. */
export const eyeOn = (arrive: number, ly: number): number => smooth(arrive) * smooth(Math.log(CLEARLY.from / Math.max(1e-6, ly)) / Math.log(CLEARLY.from / CLEARLY.whole));

/** How wide its light in the dust shows (dots). None once one is inside what it lights: then its own glow is round one. */
export const dustLight = (much: number, ly: number, along: number, w: number): number => much * (1 - smooth(along * 2)) * ((CLEARLY.dust * w) / 600) * Math.min(6, Math.sqrt(300 / Math.max(1, ly)));

/** `camera`: in the galaxy's own numbers; `real`: as the picture is drawn; `along`: how much one is alone with a sun. */
export function lookNow(state: StarState, camera: Camera, real: Camera, w: number, h: number, along: number): Look | null {
  const visit = state.visit;
  if (visit === null || visit.heart !== undefined) return null;
  const k = visit.system, system = state.systems[k];
  if (system === undefined) return null;
  const { off } = state.sb, [x, y, z] = [system.x + off[k * 3], system.y + off[k * 3 + 1], system.z + off[k * 3 + 2]];
  const [dx, dy, dz] = [x - camera.x, y - camera.y, z - camera.z], ly = Math.hypot(dx, dy, dz) * LY_PER_UNIT, much = eyeOn(visit.arrive, ly), quiet = 1 - (1 - CLEARLY.quiet) * along;
  const depth = dx * camera.fx + dy * camera.fy + dz * camera.fz;
  if (much <= 0 || depth <= 0) return { x: 0, y: 0, wide: 1, softens: 0, quiet, much: 0, ly, along, sun: null };
  const paths = (system.reach * gearOfSystem(state, k, sunIn(state)) * camera.focal) / Math.max(1e-9, Math.hypot(x - real.x, y - real.y, z - real.z));
  return {
    x: w / 2 + ((dx * camera.rx + dy * camera.ry + dz * camera.rz) * camera.focal) / depth, y: h / 2 - ((dx * camera.ux + dy * camera.uy + dz * camera.uz) * camera.focal) / depth,
    wide: Math.max(CLEARLY.round * w, Math.min(w, 1.15 * paths)), softens: CLEARLY.softens * much, quiet, much, ly, along, sun: sunHere(state, k),
  };
}
