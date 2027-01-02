import { blockAsked } from './cyclical/block-words';
import { CYCLE_MINUTES, keepPin, PINNED } from './cyclical/cycle';
import { facesAsked, SUN_FACE, SUN_PLACES } from './starfieldplus/sun-face-switch';
import { drawnValues } from './theme';

/**
 * SUNS UP CLOSE on a page (`?faces=1`, or `?faces=young` and its like). Opened at a sun the tab is PINNED (`PINNED`, cycle.ts) to that sun's universe and hour, and runs on from there at the reader's own CYCLE; once asked for it
 * stays, whatever a window does to the address. Not together with an address that pins the tab elsewhere, or with THE BLOCK: those win, and only the faces are on.
 */
export function facesHere(search: string): void {
  const { minutes } = drawnValues('cyclical');
  const each = typeof minutes === 'number' ? minutes : CYCLE_MINUTES.default;
  if (SUN_FACE.on) {
    if (SUN_FACE.opens !== null) keepPin(each, Date.now());
    return;
  }
  const asked = facesAsked(search);
  if (asked === null) return;
  SUN_FACE.on = true;
  if (asked === '1' || PINNED.by !== null || blockAsked(search)) return;
  SUN_FACE.opens = asked;
  PINNED.by = { at: SUN_PLACES[asked].cycle + SUN_PLACES[asked].at, from: Date.now(), minutes: each };
}
