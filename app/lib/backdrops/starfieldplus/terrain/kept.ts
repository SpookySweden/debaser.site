/**
 * THE KEPT WORLDS: taken as they were. No new law of the land, the air, the climate or the past may change one of these by a cell, with its switch on or off. By the body's own name, never by "the eighth of a kind":
 * kinds may change their names. One list for every lane (docs/lanes/climate-first and docs/lanes/world-pasts both read it); a liked world is written in here by hand, one line each.
 */
import { UNIVERSE_SEED } from '../universe';

/** Bodies of the plain universe. */
export const KEPT_WORLDS: ReadonlySet<string> = new Set([
  's16p0', // the prepared world, the land board's
  's8p1', // the canyon
]);
/** ...and every world of the systems set by hand (bodies.ts `ODD_SYSTEMS`). */
export const KEPT_SYSTEMS: ReadonlySet<string> = new Set(['s0', 's3', 's7', 's14', 's29']);

/** Whether the world made for this key (`World.key`: its galaxy's seed, then its body) stays as it was. */
export function isKept(key: string): boolean {
  const at = key.indexOf(':');
  if (key.slice(0, at) !== `${UNIVERSE_SEED}`) return false;
  const body = key.slice(at + 1);
  return KEPT_WORLDS.has(body) || KEPT_SYSTEMS.has(body.split('p')[0]);
}
