/* OMEGA, WHAT IS HEARD: the readings SKY SOUND and SPACE SOUND are made from. (Cut from `sim.ts`, 2026-12-22; which file for what: docs/omega-files.md.) */
import type { Values } from '../knobs';
import { type PlaceLevels, easeLevels, placeLevelsOf } from '../cyclical/placesound';
import type { StarState } from './state';

/** How far the terrain camera is from the planet's middle (radii), for CYCLICAL's time ease; null while it holds no view. */
/**
 * SKY SOUND (R1205-18; a state's `features.skySound` only, CYCLICAL OMEGA's): what this frame's sky was heard as, into
 * `state.hear`: the wind and storm where you are, as much as you are in the air; each slot's flashes counted once, also
 * those first lit on a later frame of the slot.
 */
export function takeHeard(state: StarState): void {
  const { hear, heard } = state;
  hear.wind = heard.near * heard.wind;
  hear.storm = heard.near * heard.storm;
  hear.air = heard.near;
  if (heard.slot !== hear.slot) [hear.slot, hear.slotLit] = [heard.slot, 0];
  if (heard.lit > hear.slotLit) {
    hear.flashes += heard.lit - hear.slotLit;
    hear.slotLit = heard.lit;
    hear.close = 1 - heard.far;
  }
}

/** What the gas field says where there is no galaxy to read (between galaxies: empty space). */
const NO_GAS_READ = { stars: 0, gas: 0 };
const NO_GAS = { at: () => NO_GAS_READ };
const SPACE_NOW: PlaceLevels = { wash: 0, hiss: 0, shimmer: 0 };

/**
 * SPACE SOUND (Luke, 2026-12-13: "Separate knob, off (Recommended)"; OMEGA's `features.skySound` only): where the camera is, as
 * the three voices of `../cyclical/placesound.ts` (a wash in gas, a hiss in the gaps, a shimmer where old stars crowd), eased
 * so a jump of the camera glides. Down in a planet's air (last picture's `hear.air`) the sky hears it instead: space is
 * silent there. With the knob at 0 nothing is read and every level is 0, so nothing sounds.
 */
export function hearSpace(state: StarState, values: Values): void {
  const { hear } = state;
  if (!(state.features.skySound && state.features.omega === true && Number(values.spacesound) > 0)) {
    [hear.space.wash, hear.space.hiss, hear.space.shimmer, hear.spaceAt] = [0, 0, 0, null];
    return;
  }
  const clock = state.t + state.heldT;
  const dt = hear.spaceAt === null ? 0 : clock - hear.spaceAt;
  hear.spaceAt = clock;
  const open = 1 - Math.min(1, Math.max(0, hear.air));
  placeLevelsOf(state.portrait?.field ?? NO_GAS, state.camera, SPACE_NOW);
  SPACE_NOW.wash *= open;
  SPACE_NOW.hiss *= open;
  SPACE_NOW.shimmer *= open;
  easeLevels(hear.space, SPACE_NOW, dt, hear.space);
}
