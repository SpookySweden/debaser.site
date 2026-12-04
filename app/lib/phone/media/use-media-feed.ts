'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { WebStreamItem } from '../../web/dedupe';
import { pickSeed, recommendOrder, subscribedFirst } from '../../web/recommend';
import { readTaste } from '../../web/taste-store';
import { useYourYouTube } from '../../web/use-your-youtube';
import type { FeedLane, Person } from '../../web/feed-rank';
import { plainFilters, useRankedFeed } from '../../web/use-ranked-feed';
import { EverywhereError, loadPeertubeHosts, needsPeertubeHosts, type LinkOutcome, type ProviderLine } from '../../web/everywhere-client';
import { arrive, compareIn, emptyLive, freeze, heldBack, lanesToAsk, release, type LiveList } from '../../web/live-merge';
import type { ExtraHosts } from '../../web/row-addresses';
import { boxFromAddress, isReadingSource, matchesFilters, parseWebSearch, searchAddress, sortOf, withAuthor, withFilter, type FilterKey } from '../../web/web-filters';
import { PLATFORM_LABELS, type WebItem } from '../../web/types';
import type { SortChoice } from '../../web/web-sort';
import { isShort } from '../../web/shorts';
import { hiddenKeys, keyOf, tasteFromHistory } from '../../recommender/engine';
import { useHistoryRows } from '../../recommender/use-history';
import type { HistoryRow } from '../../recommender/types';
import type { BrowsedCard } from '../../seeing/browsed';
import type { SeenPage } from '../../seeing/pages';
import { MAX_PULLS, MORE_ROWS, orderFor, readingAware, readSource, requestFor, sourcesFor, swapsOnly, unsortedFor, type Filters, type Shown, type Source } from '../../web/media-request';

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
 * desktop's own: the ranked default feed is the desktop's own hook, `app/lib/web/use-ranked-feed.ts` (R1201-12), and the
 * search's rules are the desktop's own module, `app/lib/web/media-request.ts` (R1204-10); the search's state and the
 * live merge are still copied from `WebStream.tsx` (lines named beside each part; the coordinator,
 * 2026-12-01: copy now, one hook in app/lib later). Only the drawing differs, so the phone shows the same rows in the same
 * order.
 *
 * Left out on the phone in step 4a, said in docs/phone.md: M14's page restore (media-keep), the catalogue finds and the
 * site's own files in a search, DID YOU MEAN and the related topics, STREAM ART, RECOMMENDED and DISCOVER lists, view modes.
 */
export function useMediaFeed(params: { get(name: string): string | null; getAll?(name: string): string[] }) {
  // WebStream.tsx 574-606: the box, what shows, the rows and each source's state.
  const [draft, setDraft] = useState(() => boxFromAddress(params));
  const [shown, setShown] = useState<Shown>(() => requestFor(boxFromAddress(params)));
  const [list, setList] = useState<LiveList>(() => emptyLive(orderFor(requestFor(boxFromAddress(params)))));
  const [target, setTarget] = useState<number | null>(null);
  const [pulls, setPulls] = useState(0);
  const [toppedUp, setToppedUp] = useState(false);
  const [pulled, setPulled] = useState<{ sources: Source[] } | null>(null);
  const readerAsked = useRef(false);
  const [liveIds, setLiveIds] = useState<ReadonlySet<string>>(() => new Set());
  const generation = useRef(0);
  const [cursors, setCursors] = useState<Partial<Record<Source, string>>>({});
  const [asking, setAsking] = useState<Source[]>(() => sourcesFor(requestFor(boxFromAddress(params))));
  const [problems, setProblems] = useState<ProviderLine[]>([]);
  const [linkOutcome, setLinkOutcome] = useState<LinkOutcome | null>(null);
  const [failed, setFailed] = useState(false);
  const [refusal, setRefusal] = useState<string | null>(null);
  const [peertubeHosts, setPeertubeHosts] = useState<readonly string[]>([]);
  const [announcement, setAnnouncement] = useState('');
  const [focusId, setFocusId] = useState<string | null>(null);
  // WebStream.tsx 614-640: the reader's taste, held still for the visit.
  const [savedTaste] = useState(readTaste);
  const youtube = useYourYouTube();
  const subscribed = youtube.standing;
  const history = useHistoryRows();
  const [historyNow] = useState(() => Date.now());
  const notForMe = useMemo(() => hiddenKeys(history ?? []), [history]);
  const [historyUsed, setHistoryUsed] = useState<readonly HistoryRow[] | null>(null);
  if (historyUsed === null && (history !== null || list.shown.length > 0)) setHistoryUsed(history ?? []);
  const teach = youtube.teach;
  const taste = useMemo(() => teach(tasteFromHistory(historyUsed ?? [], historyNow, savedTaste)), [teach, savedTaste, historyUsed, historyNow]);
  const [openedAt] = useState(() => Date.now());
  const [tried, setTried] = useState<ReadonlySet<string>>(() => new Set());

  // WebStream.tsx 662-714 `settle`.
  const settle = useCallback(
    (asked: number, source: Source, what: Shown, page: { items: WebStreamItem[]; nextCursor: string | null; problems?: ProviderLine[]; link?: LinkOutcome | null } | null, end: boolean) => {
      if (asked !== generation.current) return;
      setAsking((current) => current.filter((waiting) => waiting !== source));
      if (page === null) {
        if (what.kind === 'search') setList((current) => arrive(current, [], end, { lane: source, more: false }));
        return;
      }
      const items = what.kind === 'link' ? page.items : page.items.filter((item) => !isShort(item) && matchesFilters(item, readingAware(source, what.filters), source === 'stream'));
      if (source !== 'stream') setLiveIds((current) => new Set([...current, ...items.map((item) => item.id)]));
      setList((current) => {
        let next: LiveList;
        if (what.kind !== 'search') next = arrive(current, items, end);
        else {
          const ownLane = (item: WebItem) => source === 'stream' || item.platform === source || isReadingSource(source);
          const ownRows = items.filter(ownLane);
          const own = sortOf(what.filters).sort === 'best' ? subscribedFirst(ownRows, subscribed.current) : ownRows;
          const servers = items.filter((item) => !ownLane(item));
          const sent = page.items.filter(ownLane);
          next = arrive(current, own, end, { lane: source, more: page.nextCursor !== null, swapOnly: swapsOnly(source, what), page: sent });
          if (servers.length > 0) next = arrive(next, servers, end, { lane: 'servers', more: false });
        }
        if (end && readerAsked.current && next.shown.length > current.shown.length) {
          readerAsked.current = false;
          setFocusId(next.shown[current.shown.length].id);
        }
        return next;
      });
      setCursors((current) => {
        const next = { ...current };
        if (page.nextCursor === null) delete next[source];
        else next[source] = page.nextCursor;
        return next;
      });
      if (page.problems && page.problems.length > 0) setProblems((current) => [...current, ...(page.problems ?? [])]);
      if (page.link !== undefined) setLinkOutcome(page.link);
      if (end) setAnnouncement(`${items.length} MORE FROM ${source === 'stream' ? 'THE STREAM' : PLATFORM_LABELS[source]}.`);
    },
    [subscribed],
  );

  // WebStream.tsx 717-731 `ask`.
  const ask = useCallback(
    (asked: number, source: Source, what: Shown, after: string | null, end: boolean) => {
      void readSource(source, what, after, undefined, true)
        .then((page) => settle(asked, source, what, page, end))
        .catch((failure: unknown) => {
          if (asked !== generation.current) return;
          if (source === 'stream' || what.kind === 'link') setFailed(true);
          else setProblems((current) => [...current, { platform: source, label: PLATFORM_LABELS[source], problem: 'COULD NOT READ' }]);
          if (failure instanceof EverywhereError) setRefusal(failure.message.toUpperCase());
          settle(asked, source, what, null, end);
        });
    },
    [settle],
  );

  // WebStream.tsx 734-762 `start` (the address is the phone's: /m/media?...).
  const start = useCallback(
    (next: Shown, box: string | null) => {
      generation.current += 1;
      const asked = generation.current;
      setShown(next);
      setLiveIds(new Set());
      setList(emptyLive(orderFor(next)));
      setTarget(null);
      setPulls(0);
      setToppedUp(false);
      readerAsked.current = false;
      setCursors({});
      setProblems([]);
      setLinkOutcome(null);
      setFailed(false);
      setRefusal(null);
      setFocusId(null);
      setAnnouncement('');
      const sources = sourcesFor(next);
      setAsking(sources);
      for (const source of sources) ask(asked, source, next, null, false);
      if (box !== null) {
        const address = next.kind === 'link' ? searchAddress({ text: next.link, source: 'all', type: 'all' }) : searchAddress(parseWebSearch(box));
        window.history.replaceState(window.history.state, '', phoneMediaAddress(address));
      }
    },
    [ask],
  );

  const restart = useCallback(
    (box: string) => {
      setTried(new Set());
      start(requestFor(box), box);
    },
    [start],
  );

  // WebStream.tsx 775-781 `browseWith`.
  const browseWith = useCallback(
    (seed: string, filters: Filters) => {
      setTried((current) => new Set([...current, seed]));
      start({ kind: 'search', query: seed, filters: { ...filters, ...(filters.source === 'kino' ? { vibe: true as const } : {}) }, picked: true }, null);
    },
    [start],
  );

  // WebStream.tsx 786-807: the first answer, the address's search or the stream.
  useEffect(() => {
    for (const source of sourcesFor(shown)) ask(generation.current, source, shown, null, false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ask]);

  // WebStream.tsx 839-848: once the reader touches a list that has rows, later arrivals wait behind "N MORE RESULTS".
  const searching = shown.kind === 'search';
  useEffect(() => {
    if (!searching) return;
    const hold = () => setList((current) => (current.shown.length > 0 ? freeze(current) : current));
    const events = ['wheel', 'touchmove', 'pointerdown', 'keydown'] as const;
    for (const name of events) document.addEventListener(name, hold, { capture: true, passive: true });
    return () => {
      for (const name of events) document.removeEventListener(name, hold, { capture: true });
    };
  }, [searching]);

  // WebStream.tsx 852-864: PeerTube hosts, read once some row needs them.
  const needHosts = peertubeHosts.length === 0 && list.shown.some(needsPeertubeHosts);
  useEffect(() => {
    if (!needHosts) return;
    let live = true;
    void loadPeertubeHosts().then((hosts) => {
      if (live) setPeertubeHosts(hosts);
    });
    return () => {
      live = false;
    };
  }, [needHosts]);
  const extraHosts = useMemo<ExtraHosts>(() => ({ peertube: peertubeHosts }), [peertubeHosts]);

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

  // WebStream.tsx 929-963: LOAD MORE, and by date the top-up.
  const askNext = (sources: Source[]) => {
    const now = sources.filter((source) => cursors[source] !== undefined);
    setAsking(now);
    for (const source of now) ask(generation.current, source, shown, cursors[source] ?? null, true);
  };
  const loadMore = () => {
    readerAsked.current = true;
    if (list.order.kind === 'date' && shown.kind === 'search') {
      setPulls(0);
      setTarget(list.shown.length + list.held.length + MORE_ROWS);
      return;
    }
    askNext(Object.keys(cursors) as Source[]);
  };
  const sortedByDate = shown.kind === 'search' && list.order.kind === 'date';
  const settledRound = asking.length === 0;
  const rows = list.shown.length + list.held.length;
  const pullable = (lanesToAsk(list) as Source[]).filter((source) => cursors[source] !== undefined);
  if (sortedByDate && settledRound && !toppedUp) {
    setToppedUp(true);
    if (target === null && rows < MORE_ROWS && heldBack(list) > 0) setTarget(MORE_ROWS);
  }
  if (target !== null && settledRound && (!sortedByDate || rows >= target || pulls >= MAX_PULLS || pullable.length === 0)) setTarget(null);
  if (target !== null && settledRound && sortedByDate && rows < target && pulls < MAX_PULLS && pullable.length > 0) {
    setAsking(pullable);
    setPulls(pulls + 1);
    setPulled({ sources: pullable });
  }
  useEffect(() => {
    if (pulled === null) return;
    for (const source of pulled.sources) ask(generation.current, source, shown, cursors[source] ?? null, true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pulled]);

  const showMore = () => {
    if (list.held.length > 0) setFocusId([...list.held].sort(compareIn(list))[0].id);
    setList(release);
  };

  const busy = asking.length > 0 || target !== null;
  // WebStream.tsx 1086-1096: the plain stream under BEST MATCH, ordered for the reader a page at a time.
  const picksOrdered = shown.kind === 'stream' && sortOf(shown.filters).sort === 'best';
  const drawn = useMemo(() => {
    if (!picksOrdered) return list.shown;
    const pages = new Map<string, WebStreamItem[]>();
    for (const item of list.shown) {
      const key = item.pickPage ?? '';
      pages.set(key, [...(pages.get(key) ?? []), item]);
    }
    const words = new Map(list.shown.map((item) => [item.id, item.pickWords ?? []]));
    return [...pages.values()].flatMap((page) => recommendOrder(page, taste, (id) => words.get(id) ?? [], openedAt)).filter((item) => !notForMe.has(keyOf('media', item.id)));
  }, [picksOrdered, list.shown, taste, openedAt, notForMe]);

  // The default feed, ranked for this reader 12 at a time, with BROWSER's cards among it: the desktop's own hook (R1201-12).
  const mixOn = picksOrdered && shown.kind === 'stream' && plainFilters(shown.filters);
  const { mixed, feedRows, folded, fromBrowsing, moreFeed } = useRankedFeed({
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
  });
  const empty = list.shown.length === 0 && list.held.length === 0;

  // WebStream.tsx 1229-1246: nothing to show and nothing searched: the page asks for something rather than draw nothing.
  const browsing = shown.kind === 'stream' || (shown.kind === 'search' && shown.picked === true);
  const browsed = shown.kind === 'link' ? null : shown.filters;
  const nextSeed = browsing && browsed !== null && empty && !busy && !failed && !isReadingSource(browsed.source) ? pickSeed({ kino: browsed.source === 'kino', kind: browsed.type }, taste, tried, openedAt) : null;
  useEffect(() => {
    if (nextSeed === null || browsed === null) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect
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
    mixed !== null && feedRows !== null && mixed.length > feedRows.length ? 'feed' : (mixed === null && Object.keys(cursors).length > 0 && !empty) ? 'list' : failed && empty ? 'retry' : null;

  return {
    draft,
    setDraft,
    shown,
    list,
    rows: shownRows,
    entries,
    browsedKeys: fromBrowsing,
    busy,
    asking,
    problems,
    unsorted: unsortedFor(shown),
    failed,
    refusal,
    linkOutcome,
    announcement,
    browsing,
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
    more: () => (moreKey === 'feed' ? moreFeed() : moreKey === 'retry' ? restart(draft) : loadMore()),
    mixed,
  };
}

/** The id of a card's title, which takes focus after LOAD MORE (the desktop's `rowTitleId` shape, under its own prefix). */
export function phoneRowTitleId(itemId: string): string {
  return `phone-row-${itemId.replace(/[^A-Za-z0-9_-]/g, '-')}`;
}
