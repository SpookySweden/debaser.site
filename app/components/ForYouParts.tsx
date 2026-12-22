'use client';

import { useState, type CSSProperties, type ReactNode } from 'react';
import type { LanePick } from '../lib/recommender/engine';
import FeedbackKey, { NOTHING_HELD, type FeedbackItem } from './FeedbackKey';
import { STATION_KEY } from './TagStationParts';
import { WebRow } from './media-card/MediaCard';
import type { CardHost } from './media-card/card-parts';
import { explain } from '../lib/ui/explain';
import { DEFAULT_DENSITY } from '../lib/web/media-density';
import { viewListClass } from '../lib/web/media-view';
import type { WebStreamItem } from '../lib/web/dedupe';
import type { ExtraHosts } from '../lib/web/row-addresses';

/** FOR YOU's lanes (SPEC-recommender.md): four picks first, four more each [ MORE ], at most this many. */
export const FIRST = 4;
export const MOST = 18;

/** MEDIA's card names its title by `text-sm`: here it follows the page's TEXT SIZE, as Tag Station's cards below do (TagStationParts.tsx). */
const CARD_TEXT = { '--text-sm': 'var(--text-key)' } as CSSProperties;

/**
 * One lane, its picks drawn by the caller: rows, or MEDIA's own cards (`cards`), as many across as fit. A lane with nothing honest to
 * offer draws nothing at all.
 */
export function Lane<T>({ id, title, picks, loading, render, cards = false, className = '' }: { id: string; title: string; picks: LanePick<T>[]; loading: boolean; render: (pick: LanePick<T>) => ReactNode; cards?: boolean; className?: string }) {
  const [shown, setShown] = useState(FIRST);
  if (!loading && picks.length === 0) return null;
  return (
    <section aria-labelledby={id} className={`flex min-w-0 flex-col gap-1 ${className}`} data-for-you-lane={id}>
      <h3 id={id} className="title-line text-ink text-title">
        {title}
      </h3>
      {loading && picks.length === 0 ? (
        <p role="status" className="text-label text-ink-quiet">
          READING...
        </p>
      ) : cards ? (
        <div data-media-density={DEFAULT_DENSITY} style={CARD_TEXT}>
          <ul className={viewListClass('grid')}>{picks.slice(0, shown).map(render)}</ul>
        </div>
      ) : (
        <ul className="flex flex-col">{picks.slice(0, shown).map(render)}</ul>
      )}
      {picks.length > shown && shown < MOST ? (
        <button type="button" onClick={() => setShown((now) => now + FIRST)} className={`${STATION_KEY} w-fit`} {...explain('Shows more picks in this lane.', 'Each lane starts short to keep the page quick.')}>
          [ MORE ]
        </button>
      ) : null}
    </section>
  );
}

/**
 * The why-line and the one feedback key, under every pick (Luke, 2026-11-14: "a single expandable clear button"). The
 * key's list holds NOT FOR ME, SHOW LESS FROM THIS CHANNEL, MORE LIKE THIS and WHY THIS (FeedbackKey.tsx). `onHide` is the
 * lane's own NOT FOR ME, which also hides the pick for this visit when the history is paused.
 */
export function PickFoot({ why, onHide, item }: { why: string; onHide: () => void; item: FeedbackItem }) {
  return (
    <div className="flex flex-wrap items-center gap-x-2">
      <p className="min-w-0 break-words px-1 text-label text-ink-quiet" data-why>
        {why}
      </p>
      <FeedbackKey item={item} why={why} onNotForMe={onHide} />
    </div>
  );
}

/** What a place gives a pick's card: what it is, its keys, why it is here, and the feedback key's item. */
type PickCardProps = Pick<CardHost, 'main' | 'said' | 'own' | 'data'> & {
  item: WebStreamItem;
  extraHosts: ExtraHosts;
  second?: CardHost['second'];
  why: string;
  about: FeedbackItem;
  onHide: () => void;
  /** The lane's id: the same thing can stand in two lanes and on the map below. */
  lane: string;
};

/**
 * A pick as MEDIA's own card (Luke, 2026-12-16: "i like the uniformity as a rule where possible for media presentation for ease of
 * clicking and mouse movement"): the why-line under its words, and the one feedback key behind the dots with everything it has in a
 * row's foot. Its keys are 44 px here, as every key on this page is.
 */
export function PickCard({ item, extraHosts, second = null, why, about, onHide, lane, ...host }: PickCardProps) {
  // The key is off the page while the dots are shut: what was pressed on it is kept here, so it can still be taken back.
  const held = useState(NOTHING_HELD);
  return (
    <WebRow
      // Without a YouTube video's bare id the card asks nobody whether it is a Short: these are the reader's own picks, and a row asked nothing.
      item={item.platform === 'youtube' ? { ...item, externalId: '' } : item}
      extraHosts={extraHosts}
      found={false}
      view="grid"
      host={{
        ...host,
        second,
        look: STATION_KEY,
        note: why,
        noteIsWhy: true,
        noAge: true,
        place: lane,
        // Never dragged to the bars, as a pick's row never was.
        bar: null,
        menu: <FeedbackKey item={about} why={why} onNotForMe={onHide} inCard held={held} className="[&_button]:min-h-tap [&_button]:min-w-tap" />,
      }}
    />
  );
}

/** Words to match taste against, out of a title or a line of writing: lower case, four letters or more, once each. */
export function wordsIn(...texts: (string | null | undefined)[]): string[] {
  const words = texts
    .join(' ')
    .toLowerCase()
    .split(/[^\p{L}\p{N}]+/u)
    .filter((word) => word.length > 3);
  return [...new Set(words)].slice(0, 12);
}
