import { blockAsked } from './cyclical/block-words';
import { CYCLE_MINUTES, keepPin, PINNED } from './cyclical/cycle';
import { facesAsked, SUN_FACE, type SunPlace } from './starfieldplus/sun-face-switch';
import { drawnValues } from './theme';

let opened: SunPlace | null = null;
/**
 * SUNS UP CLOSE on a page (`?faces=1`, or `?faces=young` and its like). Opened at a sun the tab is PINNED (`PINNED`, cycle.ts) to that sun's universe and hour, and runs on from there at the reader's own CYCLE; once asked for it
 * stays, whatever a window does to the address. Not together with an address that pins the tab elsewhere, or with THE BLOCK: those win, and only the faces are on. Gives what the sky's thread is told; null: nothing was asked.
 */
export function facesHere(search: string): { readonly place: SunPlace | null } | null {
  const { minutes } = drawnValues('cyclical');
  const each = typeof minutes === 'number' ? minutes : CYCLE_MINUTES.default;
  if (SUN_FACE.on) {
    if (opened !== null) keepPin(each, Date.now());
    return { place: opened };
  }
  const asked = facesAsked(search);
  if (asked === null) return null;
  SUN_FACE.on = true;
  if (asked.place === null || PINNED.by !== null || blockAsked(search)) return { place: null };
  opened = asked.place;
  PINNED.by = { at: opened.cycle + opened.at, from: Date.now(), minutes: each };
  return { place: opened };
}
