'use client';

import Link from 'next/link';
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { PLATE } from '../lib/ui/controls';
import { explain } from '../lib/ui/explain';
import { planShelves, type Shelf, type ShelfInput } from '../lib/web/media-shelves';
import { MediaViewIn } from '../lib/web/media-view';
import LoadingCards from './media-card/LoadingCards';
import { MediaFrame } from './media-card/MediaThumb';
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
  ready,
  signedIn,
  onSeeAll,
}: {
  /** The feed's entries in the ranker's order (use-ranked-feed.ts `folded`). */
  entries: readonly E[];
  /** Draws one entry as the page draws it in the list (a card, or one of BROWSER's). */
  draw: (entry: E) => ReactNode;
  /** The feed has been ranked: until then the rows keep their room rather than say there is nothing. */
  ready: boolean;
  signedIn: boolean;
  /** SEE ALL: runs the search a row stands for. */
  onSeeAll: (box: string) => void;
}) {
  const plan = useMemo(() => planShelves(entries, signedIn), [entries, signedIn]);
  const [pickAt, setPickAt] = useState(0);
  const at = plan.picks.length === 0 ? 0 : pickAt % plan.picks.length;
  const pick = plan.picks[at] ?? null;

  if (!ready) {
    return (
      <div data-shelves data-shelves-loading className="min-w-0">
        <p role="status" className="text-label font-bold text-ink-quiet">
          READING MEDIA...
        </p>
        <ShelvesLoading />
      </div>
    );
  }

  return (
    <div data-shelves className="flex min-w-0 flex-col gap-4">
      {!signedIn ? (
        <p className="flex flex-wrap items-center gap-2 text-label font-bold text-ink" data-shelves-sign-in>
          <Link href="/account" className={PLATE} {...explain('Goes to the ACCOUNT page to log in or make an account.', 'Logged in, the first row is picked from what you play, open and read here.')}>
            [ LOG IN ]
          </Link>
          FOR PICKED FOR YOU
        </p>
      ) : null}
      {pick === null && plan.shelves.length === 0 ? <p className="text-label font-bold text-ink-quiet">NOTHING TO SHOW HERE YET. TYPE WORDS TO SEARCH.</p> : null}
      {pick !== null ? (
        // The big pick (DESIGN.md 5b): it never changes by itself; NEXT PICK is the reader's.
        <section aria-label="Top pick" className="media-billboard min-w-0" data-shelf-billboard>
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <h2 className="text-heading font-bold text-accent-ink" data-billboard-kicker>
              {plan.picks.length > 1 ? `TOP PICK ${at + 1} OF ${plan.picks.length}` : 'TOP PICK'}
            </h2>
            {plan.picks.length > 1 ? (
              <button type="button" onClick={() => setPickAt(at + 1)} className={PLATE} data-next-pick {...explain('Shows the next of the top picks here.', 'Only this big card changes; the rows below keep what they hold.')}>
                [ NEXT PICK ▸ ]
              </button>
            ) : null}
            <p className="ml-auto text-label text-ink-quiet pointer-coarse:hidden" data-shelf-hints>
              IN A ROW: ◄ ► ▲ ▼ MOVE · ENTER KEYS · ESC BACK
            </p>
          </div>
          <MediaViewIn.Provider value="large">
            <ul className="min-w-0">{draw(pick)}</ul>
          </MediaViewIn.Provider>
        </section>
      ) : null}
      {plan.shelves.map((shelf) => (
        <ShelfRow key={shelf.id} shelf={shelf} draw={draw} onSeeAll={onSeeAll} />
      ))}
    </div>
  );
}

/** The room SHELVES keeps while the feed is read: the big pick's frame and one row of the page's own loading cards. */
export function ShelvesLoading() {
  return (
    <div aria-hidden="true" className="media-shelves-loading flex min-w-0 flex-col gap-4">
      <div className="media-billboard min-w-0">
        <span className="relative block aspect-video overflow-hidden border border-ink-plate bg-paper" data-card-thumb>
          <MediaFrame kind="other" size="card" state="loading" />
        </span>
      </div>
      <MediaViewIn.Provider value="grid">
        <LoadingCards view="grid" />
      </MediaViewIn.Provider>
    </div>
  );
}

/** Whether a strip has more to the left or right of what it shows. */
type Reach = { back: boolean; on: boolean };

/** One named row: its title, why it is here, SEE ALL where a search can show it whole, and the cards in a strip of their own. */
function ShelfRow<E extends ShelfInput>({ shelf, draw, onSeeAll }: { shelf: Shelf<E>; draw: (entry: E) => ReactNode; onSeeAll: (box: string) => void }) {
  const strip = useRef<HTMLUListElement>(null);
  const titleId = `media-shelf-${shelf.id}`;
  const [reach, setReach] = useState<Reach>({ back: false, on: false });
  const count = shelf.entries.length;
  useEffect(() => {
    const box = strip.current;
    if (box === null) return;
    const measure = () => {
      const back = box.scrollLeft > 1;
      const on = box.scrollLeft + box.clientWidth < box.scrollWidth - 1;
      setReach((before) => (before.back === back && before.on === on ? before : { back, on }));
    };
    measure();
    box.addEventListener('scroll', measure, { passive: true });
    const size = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(measure);
    size?.observe(box);
    return () => {
      box.removeEventListener('scroll', measure);
      size?.disconnect();
    };
  }, [count]);
  /** The pointer's way along (the keyboard has the arrows): most of a strip's width, at once (no glide, docs/design.md). */
  const slide = (way: 1 | -1) => {
    const box = strip.current;
    box?.scrollBy({ left: way * box.clientWidth * 0.9, behavior: 'instant' });
  };
  // Kept in their room when there is nowhere to go, so a row's title line never moves.
  const arrows = `flex items-center gap-1 pointer-coarse:hidden ${reach.back || reach.on ? '' : 'invisible'}`;
  return (
    <section aria-labelledby={titleId} className="min-w-0" data-shelf={shelf.id}>
      <div className="rule-pixel flex flex-wrap items-center gap-x-3 gap-y-1 py-1">
        <h2 id={titleId} className="text-heading font-bold text-ink wrap-anywhere">
          {shelf.title}
        </h2>
        <p className="min-w-0 text-label text-ink-quiet wrap-anywhere" data-shelf-why>
          {shelf.why}
        </p>
        <span className="ml-auto flex items-center gap-1">
          {shelf.seeAll !== undefined ? (
            <button type="button" onClick={() => onSeeAll(shelf.seeAll ?? '')} className={FILTER_KEY} data-shelf-see-all={shelf.seeAll} aria-label={`See all: ${shelf.title}`} {...explain(`Searches MEDIA for all of ${shelf.title.toLowerCase()}.`, 'The search box gets the words for it; clear them to come back here.')}>
              [ SEE ALL ]
            </button>
          ) : null}
          {/* Out of the Tab order: the arrows already move along a row by keyboard. Not drawn where there is no pointer to aim. */}
          <span className={arrows}>
            <button type="button" tabIndex={-1} disabled={!reach.back} onClick={() => slide(-1)} aria-label={`Scroll ${shelf.title} back`} className={PLATE} data-shelf-back {...explain('Moves this row back.', 'The left arrow key does the same from a card.')}>
              [ ◄ ]
            </button>
            <button type="button" tabIndex={-1} disabled={!reach.on} onClick={() => slide(1)} aria-label={`Scroll ${shelf.title} on`} className={PLATE} data-shelf-on {...explain('Moves this row along.', 'The right arrow key does the same from a card.')}>
              [ ► ]
            </button>
          </span>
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
