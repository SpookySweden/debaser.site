'use client';

import { hasAttributes, impossibleWords } from '../../web/attribute-filters';
import { useEffect, useMemo, useState } from 'react';
import type { WebStreamItem } from '../../web/dedupe';
import { pickSeed } from '../../web/recommend';
import { readTaste } from '../../web/taste-store';
import { useYourYouTube } from '../../web/use-your-youtube';
import type { FeedLane, Person } from '../../web/feed-rank';
import { plainFilters, useRankedFeed } from '../../web/use-ranked-feed';
import { isReadingSource, withAuthor, withFilter, type FilterKey } from '../../web/web-filters';
import type { SortChoice } from '../../web/web-sort';
import { hiddenKeys, tasteFromHistory } from '../../recommender/engine';
import { useHistoryRows } from '../../recommender/use-history';
import type { HistoryRow } from '../../recommender/types';
import type { BrowsedCard } from '../../seeing/browsed';
import type { SeenPage } from '../../seeing/pages';
import { requestFor, unsortedFor } from '../../web/media-request';
import { useMediaSearch, usePicksOrder } from '../../web/use-media-search';

/** The phone's address for a search: the desktop's words, under /m (`/m/media?q=trains&in=youtube`). */
export function phoneMediaAddress(desktopAddress: string): string {
  return desktopAddress.replace(/^\/media(?=$|\?)/, '/m/media');
}

/** Why a row of the default feed is here, and the people who are the reason. WebStream.tsx `FeedWhy`. */
export type FeedWhy = { why: string; people: readonly Person[]; block: number };

/** One row to draw: the item, and in the default feed its lane and reason. */
export type MediaRow = { item: WebStreamItem; lane?: FeedLane; why?: FeedWhy };
/** One place in the drawn list: a feed card, or one of BROWSER's laid among them (feed-fold.ts). */
export type MediaEntry = { kind: 'feed'; row: MediaRow } | { kind: 'browsed'; card: BrowsedCard; block: number } | { kind: 'kept'; card: SeenPage; block: number };

/**
 * MEDIA's list for the phone: the search, the live merge and the ranked default feed. The state and rules are the
 * desktop's own: the ranked default feed is the desktop's own hook, `app/lib/web/use-ranked-feed.ts` (R1201-12), the
 * search's rules are the desktop's own module, `app/lib/web/media-request.ts`, and the search's state and live merge the
 * desktop's own hook, `app/lib/web/use-media-search.ts` (R1204-10). What stays here is the phone's: its chip handlers
 * (the desktop's, named beside each), the focus on its own cards, and what it draws. Only the drawing differs, so the
 * phone shows the same rows in the same order.
 *
 * Left out on the phone in step 4a, said in docs/phone.md: M14's page restore (media-keep), the catalogue finds and the
 * site's own files in a search, DID YOU MEAN and the related topics, STREAM ART, RECOMMENDED and DISCOVER lists, view modes.
 */
export function useMediaFeed(params: { get(name: string): string | null; getAll?(name: string): string[] }, options: { address?: (desktopAddress: string) => string | null; shows?: boolean } = {}) {
  // WebStream.tsx 614-640: the reader's taste, held still for the visit.
  const [savedTaste] = useState(readTaste);
  const youtube = useYourYouTube();
  const subscribed = youtube.standing;
  // The search and its live merge: the desktop's own hook (use-media-search.ts, R1204-10), its addresses under /m.
  const { draft, setDraft, shown, list, liveIds, cursors, asking, problems, linkOutcome, failed, refusal, announcement, focusId, setFocusId, tried, extraHosts, busy, emptied, restart, browseWith, loadMore, showMore, hold } = useMediaSearch(params, {
    subscribed,
    // The phone's own addresses under /m; the MEDIA window (R1205-10) writes none.
    address: options.address ?? phoneMediaAddress,
  });
  const history = useHistoryRows();
  const [historyNow] = useState(() => Date.now());
  const notForMe = useMemo(() => hiddenKeys(history ?? []), [history]);
  const [historyUsed, setHistoryUsed] = useState<readonly HistoryRow[] | null>(null);
  if (historyUsed === null && (history !== null || list.shown.length > 0)) setHistoryUsed(history ?? []);
  const teach = youtube.teach;
  const taste = useMemo(() => teach(tasteFromHistory(historyUsed ?? [], historyNow, savedTaste)), [teach, savedTaste, historyUsed, historyNow]);
  const [openedAt] = useState(() => Date.now());

  const alreadyShowing = (box: string) => JSON.stringify(requestFor(box)) === JSON.stringify(shown);

  /** A chip or a sheet's choice: the word written into the box, and the search runs (WebStream.tsx `pickFilter`). */
  const pickFilter = (key: FilterKey, value: string) => {
    const next = withFilter(draft, key, value);
    setDraft(next);
    if (!alreadyShowing(next)) restart(next);
  };

  /** A box a chip made: written in and searched, unless it is what already shows (WebStream.tsx `applyBox`). */
  const applyBox = (next: string) => {
    setDraft(next);
    if (!alreadyShowing(next)) restart(next);
  };

  /** WebStream.tsx `pickSort`. */
  const pickSort = (choice: SortChoice) => pickFilter('sort', choice.sort === 'date' ? (choice.dir === 'asc' ? 'oldest' : 'newest') : choice.sort);

  /** A creator's name on a card: everything from them (`from:`). WebStream.tsx `searchCreator`. */
  const searchCreator = (name: string) => {
    const next = withAuthor(draft, name);
    setDraft(next);
    restart(next);
  };

  useEffect(() => {
    if (focusId !== null) document.getElementById(phoneRowTitleId(focusId))?.focus({ preventScroll: false });
  }, [focusId]);

  // The plain stream under BEST MATCH, ordered for the reader a page at a time: the desktop's own (use-media-search.ts).
  const { picksOrdered, drawn } = usePicksOrder(shown, list.shown, taste, openedAt, notForMe);

  // The default feed, ranked for this reader 12 at a time, with BROWSER's cards among it: the desktop's own hook (R1201-12).
  const mixOn = picksOrdered && shown.kind === 'stream' && plainFilters(shown.filters) && !hasAttributes(shown.filters);
  const { mixed, feedRows, folded, fromBrowsing, moreFeed, ready } = useRankedFeed({
    on: mixOn,
    hasRows: list.shown.length > 0,
    history,
    historyUsed,
    historyNow,
    taste,
    savedTaste,
    youtube,
    notForMe,
    openedAt,
    focus: setFocusId,
    shows: options.shows,
  });
  const empty = list.shown.length === 0 && list.held.length === 0;

  // WebStream.tsx 1229-1246: nothing to show and nothing searched: the page asks for something rather than draw nothing.
  const browsing = shown.kind === 'stream' || (shown.kind === 'search' && shown.picked === true);
  const browsed = shown.kind === 'link' ? null : shown.filters;
  const nextSeed = browsing && browsed !== null && impossibleWords(browsed) === null && empty && !emptied && !busy && !failed && !isReadingSource(browsed.source) ? pickSeed({ kino: browsed.source === 'kino', kind: browsed.type }, taste, tried, openedAt) : null;
  useEffect(() => {
    if (nextSeed === null || browsed === null) return;
    browseWith(nextSeed, browsed);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [nextSeed]);

  /** What the list draws, in order: the ranked feed's rows, or the list as it stands. WebStream.tsx 1629. */
  const shownRows: MediaRow[] =
    list.shown.length === 0 ? [] : feedRows !== null ? feedRows.map(({ item, lane, why, people, block }) => ({ item, lane, why: { why, people: people ?? [], block } })) : drawn.map((item) => ({ item }));
  /** The same rows with BROWSER's cards laid among them (the default feed only; a search draws its rows alone). */
  const entries: MediaEntry[] =
    list.shown.length === 0 || folded === null
      ? shownRows.map((row) => ({ kind: 'feed', row }))
      : folded.map((entry) =>
          entry.kind === 'feed'
            ? { kind: 'feed', row: { item: entry.row.item, lane: entry.row.lane, why: { why: entry.row.why, people: entry.row.people ?? [], block: entry.row.block } } }
            : entry,
        );
  const moreKey: 'feed' | 'list' | 'retry' | null =
    mixed !== null && feedRows !== null && mixed.length > feedRows.length ? 'feed' : (mixed === null && Object.keys(cursors).length > 0 && (!empty || emptied)) ? 'list' : failed && empty ? 'retry' : null;

  return {
    draft,
    setDraft,
    shown,
    list,
    rows: shownRows,
    entries,
    browsedKeys: fromBrowsing,
    busy,
    emptied,
    asking,
    problems,
    unsorted: unsortedFor(shown),
    failed,
    refusal,
    linkOutcome,
    announcement,
    browsing,
    /** The saved rows are here, but the feed made of them is not yet: nothing is drawn, and the page says so. */
    ranking: mixOn && !ready && !empty,
    nextSeed,
    empty,
    extraHosts,
    liveIds,
    moreKey,
    restart,
    applyBox,
    pickFilter,
    pickSort,
    searchCreator,
    showMore,
    hold,
    more: () => (moreKey === 'feed' ? moreFeed() : moreKey === 'retry' ? restart(draft) : loadMore()),
    mixed,
  };
}

/** The id of a card's title, which takes focus after LOAD MORE (the desktop's `rowTitleId` shape, under its own prefix). */
export function phoneRowTitleId(itemId: string): string {
  return `phone-row-${itemId.replace(/[^A-Za-z0-9_-]/g, '-')}`;
}
