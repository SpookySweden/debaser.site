/**
 * THE PAPER OF A WORLD WITHOUT WATER, ON THE CARD (docs/lanes/world-pasts/BRIEF.md, 3). The ball's and the map's look (paper.ts `paperF`) stays word for word as it is: it picks a sample's leading ink out of a table of
 * twenty and lights it in three. Here a dead world gets a table of its own, its inks (paper-dead.ts) in as many of the land's places, and its squares the numbers to go with it. `look.ts` puts the table in, whoever makes
 * the squares the numbers.
 */
import { DEAD, deadInks, inLight, type DeadKind } from './paper-dead';
import { NUMBER, PAPER, SOFT } from './paper';

/** Which place of the table each of the six has: ground that is bare in one family, so that whatever has most of a cell leads it; a gorge and frost are families of their own. */
const PLACE: Readonly<Record<DeadKind, number>> = { [DEAD.DUST]: NUMBER.SOIL, [DEAD.HIGH]: NUMBER.CRUST, [DEAD.RAY]: NUMBER.SAND, [DEAD.ROCK]: NUMBER.ROCK, [DEAD.FLOOD]: NUMBER.STRAW, [DEAD.FROST]: NUMBER.SNOW, [DEAD.GORGE]: NUMBER.NEEDLE, [DEAD.SEA]: NUMBER.SEA, [DEAD.LIFE]: NUMBER.GRASS };

/** The whole table for a world whose own colour is this, as `paperInks` gives one: shade, plain, sunlit, twenty inks each, 0 to 1; then the same three as the map has them, softer. `thick`: its air. */
export function deadTable(r: number, g: number, b: number, thick = 0): number[] {
  const P = PAPER.length;
  const out = new Array<number>(P * 18).fill(0);
  const inks = deadInks(r, g, b);
  for (const [kind, place] of Object.entries(PLACE)) {
    const k = Number(kind) * 3;
    const plain: [number, number, number] = [inks[k], inks[k + 1], inks[k + 2]];
    for (let light = 0; light < 3; light += 1) {
      const c = Number(kind) === DEAD.SEA ? plain : inLight(plain, light, thick); // (Water has no slope, so no lights.)
      for (let n = 0; n < 3; n += 1) {
        out[(light * P + place) * 3 + n] = Math.min(255, c[n]) / 255;
        // (Toward the plain ink only, never toward cream: that would turn a blue world's hue.)
        out[((3 + light) * P + place) * 3 + n] = Math.min(255, (c[n] + (plain[n] - c[n]) * SOFT.back) * SOFT.times) / 255;
      }
    }
  }
  return out;
}

/** A square's inks (`Square.paper`): a number a sample, for afar times sixteen and for near. The sixteen inks in half a byte, as paper.ts has them. */
export function deadPaper(kinds: ArrayLike<number>): Uint8Array {
  const out = new Uint8Array(kinds.length);
  for (let k = 0; k < out.length; k += 1) {
    const place = PLACE[kinds[k] as DeadKind];
    const half = place < 4 ? place : place < 16 ? place - 2 : place - 4;
    out[k] = half * 17;
  }
  return out;
}
/** The card counts land from the sea up and lays what is under it level: a world without one is lifted so far (heights), its deepest floor and all. */
export const LIFTED = 3;
