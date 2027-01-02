import { blockAsked } from './cyclical/block-words';
import { CYCLE_MINUTES, cycleAt, keepPin, PINNED, universeMs } from './cyclical/cycle';
import { THROUGH, throughAsked } from './cyclical/through-switch';
import { drawnValues } from './theme';

/**
 * ANOTHER LINE OF CAUSES on a page (`?through=1`, `?through=-1`; `cyclical/through.ts` is the law). The tab is PINNED (`PINNED`, cycle.ts) to the start of the universe there is now, and runs on from there at the reader's own CYCLE. Once
 * asked for it stays, whatever a window does to the address; and it goes on into the universe after, in the same line. Not together with THE BLOCK, or with an address that pins the tab elsewhere (THE TRUE MAP, THE WHOLE, THE ONE CENTRE): those win.
 */
export function throughHere(search: string): boolean {
  const { minutes } = drawnValues('cyclical');
  const each = typeof minutes === 'number' ? minutes : CYCLE_MINUTES.default;
  if (THROUGH.line !== 0) {
    keepPin(each, Date.now());
    return true;
  }
  const line = throughAsked(search);
  if (line === 0 || PINNED.by !== null || blockAsked(search)) return false;
  THROUGH.line = line;
  PINNED.by = { at: cycleAt(universeMs(Date.now()), each).n, from: Date.now(), minutes: each };
  return true;
}
