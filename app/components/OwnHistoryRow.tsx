'use client';

import { useState } from 'react';
import { deleteOwnHistory, stopOwnHistory, useOwnHistory, type OwnState } from '../lib/history/visits/own-history';
import { PLATE } from '../lib/ui/controls';
import { NOTE, explain } from '../lib/ui/explain';

/**
 * YOUR BROWSER'S OWN HISTORY, as HISTORY's BRING IN part and the account's PRIVACY tab show it (SPEC-bring-your-history.md, step 3): what
 * the DEBASER extension in this browser is doing, one key to stop it, one (two presses) to delete what it brought. It is switched on only on
 * the extension's own page, so here it says where.
 */

/** The state in words. */
export function ownHistoryWords({ state, name, last, reading }: OwnState): string {
  if (reading !== null) return `READING: ${reading} ${reading === 1 ? 'LINE' : 'LINES'} SO FAR.`;
  if (state === 'asking') return 'ASKING THE EXTENSION...';
  if (state === 'none') return 'NO DEBASER EXTENSION THAT DOES THIS IN THIS BROWSER.';
  if (state === 'off') return 'OFF. TURN IT ON IN THE DEBASER EXTENSION: ITS SITES PAGE, [ BRING MY HISTORY ].';
  if (state === 'leave') return 'STOPPED: YOUR BROWSER NO LONGER LETS THE EXTENSION READ IT.';
  if (state === 'other') return 'ON IN THIS BROWSER, FOR ANOTHER ACCOUNT. NOTHING COMES TO THIS ONE.';
  if (state === 'paused') return 'ON, BUT YOUR HISTORY IS PAUSED: NOTHING IS TAKEN.';
  if (state === 'failed') return 'ON, BUT IT COULD NOT BE READ JUST NOW. IT TRIES AGAIN BY ITSELF.';
  return `ON, AS ${name}. ${last === null ? 'NOTHING READ YET.' : `LAST READ ${new Date(last).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}.`}`;
}

export default function OwnHistoryRow() {
  const own = useOwnHistory();
  const [confirming, setConfirming] = useState(false);
  const [said, setSaid] = useState<string | null>(null);
  const running = own.state === 'on' || own.state === 'paused' || own.state === 'failed' || own.state === 'leave';

  async function stop() {
    setSaid(null);
    setSaid((await stopOwnHistory()) ? 'STOPPED.' : 'THE EXTENSION DID NOT ANSWER. STOP IT ON ITS OWN SITES PAGE.');
  }
  async function remove() {
    if (!confirming) return setConfirming(true);
    setConfirming(false);
    setSaid(null);
    setSaid((await deleteOwnHistory()) ? 'STOPPED, AND WHAT THIS BROWSER BROUGHT IS DELETED.' : 'COULD NOT DELETE IT. TRY AGAIN.');
  }

  return (
    <section aria-labelledby="own-history-title" className="flex flex-col gap-2" data-own-history={own.state}>
      <h3 id="own-history-title" className="title-line text-accent-ink text-title">
        YOUR BROWSER&apos;S OWN HISTORY
      </h3>
      <p className="text-key text-ink">
        OFF UNTIL YOU TURN IT ON IN THE DEBASER EXTENSION, IN EACH BROWSER. WHILE IT IS ON, EVERY PAGE THAT BROWSER REMEMBERS VISITING, YOUTUBE INCLUDED, COMES INTO YOUR HISTORY HERE: ITS ADDRESS, ITS TITLE AND WHEN. THE LAST 90 DAYS FIRST, THEN EACH NEW ONE. NEVER SIGN-IN, BANK OR PAYMENT PAGES, PRIVATE WINDOWS OR THE WORDS OF A PAGE. ONLY YOU CAN SEE IT.
      </p>
      <p role="status" className="text-key text-ink" data-own-history-said>
        {`IN THIS BROWSER: ${ownHistoryWords(own)}`}
      </p>
      {running ? (
        <div className="flex flex-wrap items-center gap-2">
          <button type="button" onClick={() => void stop()} className={PLATE} data-own-history-stop {...explain("Stops the extension reading this browser's history.", "What came already stays in your HISTORY. Turning it on again is a press on the extension's own SITES page.")}>
            [ STOP READING IT ]
          </button>
          <button
            type="button"
            onClick={() => void remove()}
            onBlur={() => setConfirming(false)}
            className={PLATE}
            data-own-history-delete
            {...explain(confirming ? 'Stops it and deletes every line this browser brought.' : 'Asks first, then stops it and deletes every line this browser brought.', "What came any other way stays, and your browser's own history is not touched.", NOTE.undo)}
          >
            {confirming ? '[ YES, STOP AND DELETE ]' : '[ DELETE WHAT IT BROUGHT ]'}
          </button>
        </div>
      ) : null}
      {said !== null ? (
        <p role="status" className="text-key text-ink">
          {said}
        </p>
      ) : null}
    </section>
  );
}
