'use client';

import { useEffect, useRef } from 'react';
import { explain } from '../../lib/ui/explain';
import { useMediaView } from '../../lib/web/media-view';
import { FILTER_KEY, FILTER_KEY_ON } from '../WebFilterFold';
import { dismissTvOffer, setTvMode, tvModeNow, useTvMode, useTvOffer } from './tv-mode-store';
import { useTvModeOn } from './use-tv-mode';

const WHAT = 'Lays the shelves out for a television: bigger cards and keys, and everything reached with the arrow keys and OK.';
const WHY = 'For a remote or a keyboard from the sofa. BACK or Esc leaves it, and a mouse still works.';

/**
 * TV MODE's key, in MEDIA's row of keys while the view is SHELVES (Luke, 2026-12-16: "Real TV mode"). Nothing but a press switches it on:
 * a browser that looks like a television is offered it, once, in one line under the row.
 */
export default function WebTvMode() {
  const shelves = useMediaView() === 'shelves';
  const on = useTvMode() && shelves;
  const offer = useTvOffer() && shelves && !on;
  const key = useRef<HTMLButtonElement>(null);
  useTvModeOn(key, on);
  // Another view is picked while it is on: it goes off, rather than coming back by itself with SHELVES.
  const was = useRef(shelves);
  useEffect(() => {
    if (was.current && !shelves && tvModeNow()) setTvMode(false);
    was.current = shelves;
  }, [shelves]);
  if (!shelves) return null;
  return (
    <>
      <button ref={key} type="button" onClick={() => setTvMode(!on)} aria-pressed={on} className={on ? FILTER_KEY_ON : FILTER_KEY} data-tv-mode-key {...explain(on ? 'Leaves TV MODE: the shelves go back to their usual size.' : WHAT, WHY)}>
        {on ? 'TV MODE' : '[ TV MODE ]'}
      </button>
      {offer ? (
        <p className="order-last flex basis-full flex-wrap items-center gap-x-2 text-key text-ink" data-tv-offer>
          ON A TV?
          <button type="button" onClick={() => setTvMode(true)} className={FILTER_KEY} data-tv-offer-yes {...explain(WHAT, WHY)}>
            [ TV MODE ]
          </button>
          <button type="button" onClick={dismissTvOffer} className={FILTER_KEY} aria-label="No thanks: do not offer TV MODE again" data-tv-offer-no {...explain('Puts this line away for good in this browser.', 'The TV MODE key stays in the row above.')}>
            [ NO THANKS ]
          </button>
        </p>
      ) : null}
    </>
  );
}

/** What the remote's keys do, along the foot of the page while TV MODE is on. */
export function WebTvHints() {
  const on = useTvMode();
  const shelves = useMediaView() === 'shelves';
  if (!on || !shelves) return null;
  return (
    <p className="media-tv-hints" data-tv-hints>
      <span>◄ ► ▲ ▼ MOVE</span>
      <span>OK SELECT</span>
      <span data-tv-hint="leaves">BACK LEAVES</span>
      <span data-tv-hint="card">BACK TO THE CARD</span>
      <span>OK ON A CARD OPENS ITS KEYS</span>
    </p>
  );
}
