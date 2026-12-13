import type { StarState } from '../starfieldplus/sim';
import { heartMass, type Heart } from './live-step';

/**
 * OMEGA-STRUCTURE part 9, hooked up: each galaxy's hearts (the supermassive hole at its middle, which `layout.ts` marks
 * `giant` among the galaxy's holes), as the live gravity reads them (`live-step.ts`, afresh every call). One list a galaxy,
 * the same one kept: filled from the galaxy's holes before each step, since an old galaxy's holes grow (STARFIELD's R3).
 * A dwarf has none. BLACK HOLES at 0 changes nothing here: the heart is drawn whatever it says (heart.ts), so it pulls.
 */
const HEARTS_OF = new WeakMap<object, Heart[]>();

/** The galaxy's list (empty until `keepHearts`). */
export function heartsOf(galaxy: object): Heart[] {
  let hearts = HEARTS_OF.get(galaxy);
  if (hearts === undefined) HEARTS_OF.set(galaxy, (hearts = []));
  return hearts;
}

/** The galaxy's list brought to its holes as they are now. */
/** `heart` (0 to 1, the phase layer's KEY_HEART; 1 when there is none) scales the pull: none before the heart is born. */
export function keepHearts(galaxy: StarState, heart = 1): void {
  const grown = Number.isFinite(heart) ? Math.min(1, Math.max(0, heart)) : 1;
  const hearts = heartsOf(galaxy);
  let n = 0;
  for (const hole of galaxy.holes) {
    if (hole.giant !== true) continue;
    const was = hearts[n];
    const m = heartMass(hole.r) * grown;
    if (was === undefined || was.x !== hole.x || was.y !== hole.y || was.z !== hole.z || was.r !== hole.r || was.m !== m) hearts[n] = { x: hole.x, y: hole.y, z: hole.z, m, r: hole.r };
    n += 1;
  }
  if (hearts.length !== n) hearts.length = n;
}
