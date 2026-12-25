/**
 * THE KEPT WORLDS: taken as they were. No new law of the land, the air, the climate or the past may change one of these by a cell, with its switch on or off. By the body's own name, never by "the eighth of a kind":
 * kinds may change their names. One list for every lane (docs/lanes/climate-first and docs/lanes/world-pasts both read it); a liked world is written in here by hand, one line each.
 */
import { UNIVERSE_SEED } from '../universe';

/** Bodies of the plain universe. */
export const KEPT_WORLDS: ReadonlySet<string> = new Set([
  's16p0', // the prepared world, the land board's
  's8p1', // the canyon
  's10p0', // the world prepared on the page (public/land), the landing of the land's film
  // Named by a check or a picture of the land, each as a number of its kind then; turned into bodies by Temp/climate-first/names.cjs, before names could change.
  's1p1', 's4p1', 's4p3', 's5p0', 's5p2', 's8p0', 's9p0', 's10p1', 's10p2', 's11p0', 's11p1', 's11p2', 's12p0', 's17p0', 's17p1', 's18p0', 's18p1', 's19p2', 's21p1', 's23p1', 's23p2',
  's24p0', 's28p0', 's28p2', 's28p5', 's36p0', 's37p0', 's41p0', 's43p0', 's43p1', 's58p1', 's59p0', 's63p0', 's66p0', 's75p0', 's79p0', 's82p0', 's85p0', 's92p0', 's115p0', 's128p0', 's129p0',
  's130p0', 's132p1', 's138p0', 's153p0', 's159p1', 's191p1', 's192p0', 's192p1', 's198p1', 's199p0', 's203p0', 's207p0', 's224p0', 's238p0', 's238p1', 's240p0', 's248p0', 's252p2', 's259p0',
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
