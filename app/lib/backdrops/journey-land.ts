import { galaxyValues, type OmegaState } from './cyclical/dive';
import type { Values } from './knobs';
import { radiusOf, visitDistance } from './starfieldplus/framing';
import { terrainCanFollow } from './starfieldplus/step-ground';

/**
 * THE JOURNEY (`./journey-key.ts`) and THE LAND, on the sky's own thread: the land is one prepared world, and its hand puts the page over it the moment it is there. So with the journey's key it is sent for once one
 * is on the way to a world one can stand on, mostly while that is no more than a point; and one comes to the prepared world as far off as one was from one's own: it is one world from there to the bank.
 */
function radiiOff(state: OmegaState | null, values: Values): number | null {
  const galaxy = state?.galaxy ?? null, visit = galaxy?.visit ?? null;
  if (state === null || galaxy === null || visit === null || visit.planet < 0) return null;
  const gv = galaxyValues(state, values), radius = radiusOf(galaxy, visit, gv), room = Number.isNaN(galaxy.aim.r) ? Math.min(galaxy.w, galaxy.h) / 2 : galaxy.aim.r;
  return radius > 0 ? visitDistance(galaxy, visit, gv, room, visit.shown) / radius : null;
}
/** Whether it is time to send for the land. */
export function dueForLand(state: unknown): boolean {
  const galaxy = (state as OmegaState | null)?.galaxy ?? null, visit = galaxy?.visit ?? null;
  return galaxy !== null && visit !== null && visit.planet >= 0 && visit.arrive >= 1 && terrainCanFollow(galaxy, visit);
}
/** The land has put another world before one: as far off as one was from the last. */
export function asFarAs(was: unknown, now: unknown, values: Values): void {
  const visit = (now as OmegaState).galaxy?.visit ?? null, from = radiiOff(was as OmegaState, values), to = radiiOff(now as OmegaState, values);
  if (visit === null || from === null || to === null || !(to > 0)) return;
  visit.zoom *= from / to;
  visit.shown = visit.zoom;
  // (The land has drawn its first pictures ahead, close by, and the ground's camera took over there: it holds no longer, or one stood before the ball at one roll.)
  visit.terrain = null;
}
