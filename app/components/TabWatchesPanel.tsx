'use client';

import { useEffect, useState } from 'react';
import { PLATE } from '../lib/ui/controls';
import { NOTE, explain } from '../lib/ui/explain';
import { playedWords, TAB_SITE_NAMES } from '../lib/watch/tab-watch-lines';
import { clearTabWatches, tabWatchSwitch, takeTabWatches, useTabWatches } from '../lib/watch/tab-watches';

/**
 * MEDIA IN ORDINARY TABS on the account's PRIVACY tab (SPEC-up-next.md step 8): whether the DEBASER extension notes them in this
 * browser (switched on only on the extension's own page; switched off there or here), and every line kept, newest first, with
 * CLEAR. ERASE MY HISTORY (above) clears them too. No counts beyond the person's own seconds.
 */

const STEP = 30;

export default function TabWatchesPanel() {
  const watches = useTabWatches();
  const [shown, setShown] = useState(STEP);
  const [fault, setFault] = useState<string | null>(null);
  /** The extension's switch in this browser; null: no extension here (or one too old), undefined: not asked yet. */
  const [here, setHere] = useState<boolean | null | undefined>(undefined);
  const [confirming, setConfirming] = useState(false);

  useEffect(() => {
    let live = true;
    void tabWatchSwitch().then((on) => live && setHere(on));
    // Whatever the extension still holds is taken first, so the list is whole.
    void takeTabWatches();
    return () => {
      live = false;
    };
  }, []);

  async function turnOff() {
    setFault(null);
    const on = await tabWatchSwitch(true);
    setHere(on);
    if (on !== false) setFault('THE EXTENSION DID NOT ANSWER. TURN IT OFF ON ITS OWN SITES PAGE.');
  }

  async function clear() {
    if (!confirming) {
      setConfirming(true);
      return;
    }
    setConfirming(false);
    setFault(null);
    if (!(await clearTabWatches())) setFault('COULD NOT CLEAR IT. TRY AGAIN.');
  }

  return (
    <section aria-labelledby="tab-watches-title" className="flex flex-col gap-2" data-tab-watches-panel>
      <h3 id="tab-watches-title" className="title-line text-accent-ink text-title">
        MEDIA IN ORDINARY TABS
      </h3>
      <p className="text-key text-ink">
        OFF UNTIL YOU TURN IT ON IN THE DEBASER EXTENSION, IN EACH BROWSER. WHILE IT IS ON, A VIDEO OR SOUND PLAYED 30 SECONDS OR MORE ON YOUTUBE, THE INTERNET ARCHIVE, VIMEO, BANDCAMP, TWITCH, SOUNDCLOUD OR PEERTUBE IN ANY TAB IS KEPT HERE 90 DAYS: ITS ADDRESS, TITLE, HOW LONG YOU PLAYED IT AND ITS LENGTH. ONLY YOU CAN SEE IT. IT SHAPES WHAT IS SUGGESTED TO YOU.
      </p>
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-key text-ink" data-tab-watch-here={here === undefined ? 'asking' : here === null ? 'none' : here ? 'on' : 'off'}>
          {here === undefined ? 'IN THIS BROWSER: ASKING...' : here === null ? 'IN THIS BROWSER: NO DEBASER EXTENSION THAT DOES THIS.' : here ? 'IN THIS BROWSER: ON.' : 'IN THIS BROWSER: OFF.'}
        </span>
        {here === true ? (
          <button type="button" onClick={() => void turnOff()} className={PLATE} data-tab-watch-off {...explain('Stops the extension noting what plays in this browser\'s tabs.', 'What is kept stays until you CLEAR it. Turning it on again is a press on the extension\'s own SITES page.')}>
            [ TURN IT OFF IN THIS BROWSER ]
          </button>
        ) : null}
      </div>
      {fault !== null ? (
        <p role="alert" className="w-fit bg-bubble-pale px-1 text-label text-ink-bar">
          {fault}
        </p>
      ) : null}
      {watches === null ? (
        <p role="status" className="text-key text-ink-quiet">
          READING...
        </p>
      ) : watches.length === 0 ? (
        <p className="text-key text-ink-quiet">NOTHING KEPT.</p>
      ) : (
        <>
          <button type="button" onClick={() => void clear()} onBlur={() => setConfirming(false)} className={`${PLATE} w-fit`} data-tab-watches-clear {...explain(confirming ? 'Deletes every line below now.' : 'Asks first, then deletes every line below.', 'Press again to confirm; clicking anywhere else cancels.', NOTE.undo)}>
            {confirming ? '[ YES, CLEAR IT ]' : '[ CLEAR ]'}
          </button>
          <ul aria-label="Media played in your tabs, newest first" className="flex flex-col">
            {watches.slice(0, shown).map((watch) => (
              <li key={watch.address} className="rule-pixel flex flex-wrap items-center gap-x-2 py-1 text-key text-ink">
                <span className="text-ink-quiet">{`${TAB_SITE_NAMES[watch.site]} · ${playedWords(watch)} · ${watch.lastAt.slice(0, 10)}`}</span>
                <span className="min-w-0 flex-1 wrap-anywhere">{watch.title || watch.address}</span>
              </li>
            ))}
          </ul>
          {watches.length > shown ? (
            <button type="button" onClick={() => setShown((now) => now + STEP)} className={`${PLATE} w-fit`} {...explain('Shows 30 more lines.', 'The list starts with the most recent only.')}>
              [ SHOW MORE ]
            </button>
          ) : null}
        </>
      )}
    </section>
  );
}
