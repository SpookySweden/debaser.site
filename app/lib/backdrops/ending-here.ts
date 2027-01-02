import { CYCLE_MINUTES, cycleAt, keepPin, PINNED, universeMs } from './cyclical/cycle';
import { ENDING_OPENS, endingAsked, MASS } from './cyclical/ending-switch';
import { ONE_HOLE } from './cyclical/one-hole-switch';
import { drawnValues } from './theme';

/**
 * THE ENDING on a page (`?ending=1`; the law: `MASS`, `cyclical/drawing-in.ts`; the new black holes come with it, for it was drawn and chosen with them). The ending is 15 minutes of every hour, so the tab is PINNED (`PINNED`, cycle.ts): it opens in the universe there is now, just before
 * the turn, and runs on from there at the reader's own CYCLE. Once asked for it stays, whatever a window does to the address. Its tab keeps the older map, without a table (`trueMapHere`, true-map-files.ts).
 */
export function endingHere(search: string): boolean {
  const { minutes } = drawnValues('cyclical');
  const each = typeof minutes === 'number' ? minutes : CYCLE_MINUTES.default;
  if (MASS.on) {
    keepPin(each, Date.now());
    return true;
  }
  if (!endingAsked(search)) return false;
  MASS.on = true;
  ONE_HOLE.on = true;
  PINNED.by = { at: cycleAt(universeMs(Date.now()), each).n + ENDING_OPENS, from: Date.now(), minutes: each };
  return true;
}
