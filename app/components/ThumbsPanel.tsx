'use client';

import { useState } from 'react';
import { PLATE } from '../lib/ui/controls';
import { NOTE, explain } from '../lib/ui/explain';
import { setThumb, useThumbs, type Thumb } from '../lib/watch/up-next-thumbs';

/**
 * UP NEXT's thumbs on the account's PRIVACY tab (SPEC-up-next.md "Thumbs"): everything thumbed up or down, newest
 * first, each with TAKE BACK. ERASE MY HISTORY (the HISTORY part above) clears them all. No counts.
 */

/** How many lines the list shows at first, and adds each [ SHOW MORE ]. */
const STEP = 30;

export default function ThumbsPanel() {
  const thumbs = useThumbs();
  const [shown, setShown] = useState(STEP);
  const [fault, setFault] = useState<string | null>(null);

  async function takeBack(thumb: Thumb) {
    setFault(null);
    if (!(await setThumb(thumb, null))) setFault('COULD NOT TAKE IT BACK. TRY AGAIN.');
  }

  return (
    <section aria-labelledby="thumbs-title" className="flex flex-col gap-2" data-thumbs-panel>
      <h3 id="thumbs-title" className="title-line text-accent-ink text-title">
        UP NEXT THUMBS
      </h3>
      <p className="text-key text-ink">WHAT YOU THUMBED UP OR DOWN ON UP NEXT, KEPT UNTIL YOU TAKE IT BACK. ONLY YOU CAN SEE IT. A THUMBED-DOWN THING IS NEVER OFFERED AGAIN.</p>
      {fault !== null ? (
        <p role="alert" className="w-fit bg-bubble-pale px-1 text-label text-ink-bar">
          {fault}
        </p>
      ) : null}
      {thumbs === null ? (
        <p role="status" className="text-key text-ink-quiet">
          READING...
        </p>
      ) : thumbs.length === 0 ? (
        <p className="text-key text-ink-quiet">NO THUMBS.</p>
      ) : (
        <>
          <ul aria-label="Your thumbs, newest first" className="flex flex-col">
            {thumbs.slice(0, shown).map((thumb) => (
              <li key={thumb.ref} className="rule-pixel flex flex-wrap items-center gap-x-2 py-1 text-key text-ink">
                <span className="text-ink-quiet">{`${thumb.up ? 'UP' : 'DOWN'} · ${thumb.format.toUpperCase()} · ${thumb.ratedAt.slice(0, 10)}`}</span>
                <span className="min-w-0 flex-1 wrap-anywhere">{[thumb.title || thumb.ref, thumb.maker].filter(Boolean).join(' · ')}</span>
                <button type="button" onClick={() => void takeBack(thumb)} aria-label={`Take back: ${thumb.title || thumb.ref}`} className={PLATE} {...explain('Takes this thumb back: no opinion again.', 'A thumbed-down thing can then be offered.', NOTE.undo)}>
                  [ TAKE BACK ]
                </button>
              </li>
            ))}
          </ul>
          {thumbs.length > shown ? (
            <button type="button" onClick={() => setShown((now) => now + STEP)} className={`${PLATE} w-fit`} {...explain('Shows 30 more of your thumbs.', 'The list starts with the most recent only.')}>
              [ SHOW MORE ]
            </button>
          ) : null}
        </>
      )}
    </section>
  );
}
