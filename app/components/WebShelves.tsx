'use client';

import Link from 'next/link';
import { useMemo, useRef, useState, type ReactNode } from 'react';
import { PLATE, PLATE_LINK } from '../lib/ui/controls';
import { explain } from '../lib/ui/explain';
import { planShelves, type Shelf, type ShelfInput } from '../lib/web/media-shelves';
import { MediaViewIn } from '../lib/web/media-view';
import { FILTER_KEY } from './WebFilterFold';

/**
 * MEDIA's SHELVES view (MEDIA redesign piece 5, DESIGN.md 5b): the ranked feed the page already holds, as one big pick on top and
 * named rows under it that scroll sideways inside themselves (the page never does). The cards are the page's own: the big pick is
 * a LARGE card and the rows' cards are GRID cards (`MediaViewIn`), so every key works as everywhere. Keyboard: each row is one Tab
 * stop; the arrows move along it and between rows, Enter goes into a card's keys and Esc comes back (use-grid-arrows.ts).
 */
export default function WebShelves<E extends ShelfInput>({
  entries,
  draw,
  signedIn,
  onSeeAll,
}: {
  /** The feed's entries in the ranker's order (use-ranked-feed.ts `folded`). */
  entries: readonly E[];
  /** Draws one entry as the page draws it in the list (a card, or one of BROWSER's). */
  draw: (entry: E) => ReactNode;
  signedIn: boolean;
  /** SEE ALL: runs the search a row stands for. */
  onSeeAll: (box: string) => void;
}) {
  const plan = useMemo(() => planShelves(entries, signedIn), [entries, signedIn]);
  const [pickAt, setPickAt] = useState(0);
  const pick = plan.picks.length === 0 ? null : plan.picks[pickAt % plan.picks.length];
  const pickWhy = pick !== null && pick.kind === 'feed' ? pick.row.why : '';

  return (
    <div data-shelves className="flex min-w-0 flex-col gap-4">
      {!signedIn ? (
        <p className="flex flex-wrap items-center gap-2 text-label font-bold text-ink" data-shelves-sign-in>
          SIGN IN FOR PICKED FOR YOU
          <Link href="/account" className={PLATE_LINK} {...explain('Goes to the account page to sign in.', 'Signed in, the first row is picked from what you play, open and read here.')}>
            [ SIGN IN ]
          </Link>
        </p>
      ) : null}
      {pick !== null ? (
        // The big pick (DESIGN.md 5b): it never changes by itself; NEXT PICK is the reader's.
        <section aria-label="Top pick" className="media-billboard min-w-0" data-shelf-billboard>
          <p className="text-label font-bold text-accent-ink wrap-anywhere" data-billboard-kicker>
            {`TOP PICK ${(pickAt % plan.picks.length) + 1} OF ${plan.picks.length}${pickWhy !== '' ? ` · ${pickWhy}` : ''}`}
          </p>
          <MediaViewIn.Provider value="large">
            <ul className="min-w-0">{draw(pick)}</ul>
          </MediaViewIn.Provider>
          <div className="flex flex-wrap items-center gap-2">
            {plan.picks.length > 1 ? (
              <button type="button" onClick={() => setPickAt((at) => (at + 1) % plan.picks.length)} className={PLATE} data-next-pick {...explain('Shows the next of the top picks here.', 'Only this big card changes; the rows below stay where they are.')}>
                [ NEXT PICK ▸ ]
              </button>
            ) : null}
            <p className="text-label text-ink-quiet wrap-anywhere" data-shelf-hints>
              KEYS: TAB TO A ROW · ◄ ► ALONG IT · ▲ ▼ TO THE NEXT ROW · ENTER FOR A CARD&apos;S KEYS · ESC BACK
            </p>
          </div>
        </section>
      ) : null}
      {plan.shelves.map((shelf) => (
        <ShelfRow key={shelf.id} shelf={shelf} draw={draw} onSeeAll={onSeeAll} />
      ))}
    </div>
  );
}

/** One named row: its title, why it is here, SEE ALL where a search can show it whole, and the cards in a strip of their own. */
function ShelfRow<E extends ShelfInput>({ shelf, draw, onSeeAll }: { shelf: Shelf<E>; draw: (entry: E) => ReactNode; onSeeAll: (box: string) => void }) {
  const strip = useRef<HTMLUListElement>(null);
  const titleId = `media-shelf-${shelf.id}`;
  /** The pointer's way along (the keyboard has the arrows): most of a strip's width, no glide when motion is turned down. */
  const slide = (way: 1 | -1) => {
    const box = strip.current;
    if (box === null) return;
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    box.scrollBy({ left: way * box.clientWidth * 0.9, behavior: still ? 'auto' : 'smooth' });
  };
  return (
    <section aria-labelledby={titleId} className="media-shelf-block min-w-0" data-shelf={shelf.id}>
      <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
        <h2 id={titleId} className="text-heading font-bold text-ink wrap-anywhere">
          {shelf.title}
        </h2>
        <p className="min-w-0 text-label text-ink-quiet wrap-anywhere" data-shelf-why>
          {shelf.why}
        </p>
        <span className="ml-auto flex items-center gap-1">
          {shelf.seeAll !== undefined ? (
            <button type="button" onClick={() => onSeeAll(shelf.seeAll ?? '')} className={FILTER_KEY} data-shelf-see-all={shelf.seeAll} {...explain(`Searches MEDIA for all of ${shelf.title.toLowerCase()}.`, 'The search box gets the words for it; clear them to come back here.')}>
              [ SEE ALL ]
            </button>
          ) : null}
          {/* Out of the Tab order: the arrows already move along a row by keyboard. Not drawn where there is no pointer to aim. */}
          <button type="button" tabIndex={-1} onClick={() => slide(-1)} aria-label={`Scroll ${shelf.title} back`} className={`${PLATE} pointer-coarse:hidden`} data-shelf-back>
            [ ◄ ]
          </button>
          <button type="button" tabIndex={-1} onClick={() => slide(1)} aria-label={`Scroll ${shelf.title} on`} className={`${PLATE} pointer-coarse:hidden`} data-shelf-on>
            [ ► ]
          </button>
        </span>
      </div>
      <MediaViewIn.Provider value="grid">
        <ul ref={strip} aria-labelledby={titleId} className="media-grid media-shelf" data-shelf-row={shelf.id}>
          {shelf.entries.map(draw)}
        </ul>
      </MediaViewIn.Provider>
    </section>
  );
}
