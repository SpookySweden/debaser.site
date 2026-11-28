'use client';

import { explain } from '../../lib/ui/explain';
import { PLATE, PLATE_MAIN } from '../../lib/ui/controls';

type Props = {
  site: string;
  /** What the extension said when this tab was sent: `going`, or why not (`not-allowed`: no leave for the site; `silent`: no answer). */
  said: 'going' | 'not-allowed' | 'silent' | 'failed' | null;
  onReal: () => void;
  onInside: () => void;
  /** FROM THE HOUSE for this page, where the house can show it; null where it can't (shut to this account, a sign-in page). */
  onHouse: (() => void) | null;
};

const SAID: Record<Exclude<Props['said'], null>, (site: string) => string> = {
  going: (site) => `GOING TO ${site} AS THE SITE ITSELF, IN THIS TAB…`,
  'not-allowed': (site) => `THE DEBASER EXTENSION HAS NO LEAVE FOR ${site} YET, SO IT CAN'T PUT BROWSER'S BAR ON IT. ADD THE SITE IN THE EXTENSION, OR SEE IT INSIDE DEBASER.`,
  silent: () => 'THE DEBASER EXTENSION DID NOT ANSWER. SEE IT INSIDE DEBASER, OR PRESS AGAIN.',
  failed: () => 'THE DEBASER EXTENSION COULD NOT SEND THIS TAB THERE. SEE IT INSIDE DEBASER, OR PRESS AGAIN.',
};

/**
 * REAL PAGE (extension 0.9.0; SPEC-seeing-machine decisions 72-75, 81): this tab goes to the page as the site itself, signed in, with BROWSER's
 * bar along its top. A page pressed for goes at once; one that was only open when BROWSER loaded (or came back) waits here for a press, so
 * nothing leaves by itself.
 */
export default function SeeingRealPanel({ site, said, onReal, onInside, onHouse }: Props) {
  return (
    <div className="seeing-acquiring flex min-w-0 flex-1 items-center justify-center p-4" data-seeing-way-real={said ?? 'waiting'}>
      <div className="frame max-w-prose min-w-0 bg-paper p-3 text-label text-ink">
        <p className="mt-1" data-seeing-way-real-line>
          {said === null ? `${site} OPENS HERE AS THE SITE ITSELF, SIGNED IN AS YOU, WITH BROWSER'S BAR ALONG ITS TOP. DEBASER'S PLAYER, ROOM AND PRESENCE STOP WHILE YOU ARE THERE; [ ◄ BROWSER ] ON THE BAR BRINGS YOU BACK.` : SAID[said](site)}
        </p>
        <p className="mt-2 flex flex-wrap gap-1">
          <button type="button" onClick={onReal} title="This tab goes to the page itself, signed in, with BROWSER's bar along its top" className={PLATE_MAIN} data-seeing-way-real-open {...explain(`Takes this tab to ${site} as the site itself, signed in as you, exactly as in your browser.`, "BROWSER's bar sits along its top: [ ◄ BROWSER ] brings you back here with your tabs as you left them, and the pages you went to in HISTORY (addresses and titles only).", 'THIS TAB LEAVES DEBASER.SITE UNTIL YOU COME BACK.')}>
            [ OPEN THE REAL PAGE ]
          </button>
          <button type="button" onClick={onInside} title="From your own browser, inside this tab, where BROWSER's tools reach it" className={PLATE} data-seeing-way-real-inside {...explain('Shows this page here, inside BROWSER, from your own browser: signed in as you.', 'Some sites refuse to be shown inside another page; those say so, with a key to the real page.')}>
            [ INSIDE DEBASER ]
          </button>
          {onHouse === null ? null : (
            <button type="button" onClick={onHouse} title="Looked at from the house: never signed in, rebuilt through the lenses" className={PLATE} data-seeing-way-real-house {...explain('Shows this page here as the server sees it: from the house, never signed in, rebuilt through the lenses.', 'A site that stops the house too says so.', 'THE SITE NAME AND THE TIME ARE WRITTEN DOWN.')}>
              [ FROM THE HOUSE ]
            </button>
          )}
        </p>
      </div>
    </div>
  );
}
