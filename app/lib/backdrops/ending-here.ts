import { CYCLE_MINUTES, cycleAt, keepPin, PINNED, universeMs } from './cyclical/cycle';
import { ENDING_OPENS, endingAsked, ONE_CENTRE } from './cyclical/ending-switch';
import { drawnValues } from './theme';

/**
 * THE ONE CENTRE on a page (`?ending=1`; `cyclical/ending.ts` is the law). The ending is 15 minutes of every hour, so the tab is PINNED (`PINNED`, cycle.ts): it opens in the universe there is now, just before
 * the turn, and runs on from there at the reader's own CYCLE. Once asked for it stays, whatever a window does to the address. With THE TRUE MAP it is its universe.
 */
export function endingHere(search: string): boolean {
  const { minutes } = drawnValues('cyclical');
  const each = typeof minutes === 'number' ? minutes : CYCLE_MINUTES.default;
  if (ONE_CENTRE.on) {
    keepPin(each, Date.now());
    return true;
  }
  if (!endingAsked(search)) return false;
  ONE_CENTRE.on = true;
  PINNED.by = { at: cycleAt(universeMs(Date.now()), each).n + ENDING_OPENS, from: Date.now(), minutes: each };
  return true;
}
