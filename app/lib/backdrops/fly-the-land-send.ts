import { LAND, type LandKey, type HandSays } from './fly-the-land';

/**
 * FLY THE LAND: the hand sent for, by the drawing thread alone (`backdrop.worker.ts`). In a file of its own because the switch (`fly-the-land.ts`) is read by every planet's drawer, and what is sent for here leads to nearly all of
 * the site: standing together, whoever compiled a galaxy compiled 437 files for 180, and ten checks no longer found their own output (2026-12-25).
 */
let coming = false;
/** The hand is sent for, once. `say`: a line of words for the page's corner. */
export function sendForLand(key: LandKey, say: (words: string) => void, line: (says: HandSays) => void): void {
  if (coming) return;
  coming = true;
  import('./fly-the-land-on').then(
    (its) => {
      LAND.hand = its.makeHand(key, say, line);
    },
    () => say("THE NEW GROUND'S FILES DID NOT COME: TODAY'S GROUND"),
  );
}
