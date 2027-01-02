'use client';

/*
 * MEDIA's search: its state and the live merge (R1204-10 step 2), one hook used by the desktop page (WebStream.tsx) and
 * the phone's MEDIA screen (app/lib/phone/media/use-media-feed.ts), as the ranked default feed is (use-ranked-feed.ts) and
 * the search's rules are (media-request.ts). Moved out of WebStream.tsx as it stood; the phone's copy of it is gone.
 *
 * It holds the box, what shows, the rows as each source answers (live-merge.ts: once each, nothing moving under the
 * reader), each source's next page, the sources still asked, their problems, and the asking: `start` (a new search, its
 * address written), `restart` (a box searched), `browseWith` (a word shown without touching the box), the first answer,
 * the hold once the reader touches the list, PeerTube's hosts, LOAD MORE and by date the top-up, and MORE RESULTS.
 * What differs between the screens comes in as options; the chip handlers stay on each screen.
 */

import { useCallback, useEffect, useMemo, useRef, useState, type RefObject } from 'react';
import { emptiedByFilters, SKIP_PAGES } from './attribute-filters';
import type { WebStreamItem } from './dedupe';
import { EverywhereError, loadPeertubeHosts, needsPeertubeHosts, type LinkOutcome, type ProviderLine } from './everywhere-client';
import { arrive, compareIn, emptyLive, freeze, heldBack, lanesToAsk, release, type LiveList } from './live-merge';
import { MAX_PULLS, MORE_ROWS, orderFor, readingAware, readSource, requestFor, sourceLabel, sourcesFor, swapsOnly, type Filters, type Shown, type Source } from './media-request';
import { recommendOrder, subscribedFirst } from './recommend';
import type { ExtraHosts } from './row-addresses';
import { withProblems } from './problem-lines';
import { isShort } from './shorts';
import { PLATFORM_LABELS, type WebItem } from './types';
import { boxFromAddress, isReadingSource, matchesFilters, parseWebSearch, searchAddress, sortOf } from './web-filters';
import { keyOf } from '../recommender/engine';
import type { Taste } from './recommend';

/** The search as a screen may hand it back (M14, media-keep.ts): drawn again as it was, with nothing asked. */
export type KeptSearch = {
  draft: string;
  shown: Shown;
  list: LiveList;
  pulls: number;
  toppedUp: boolean;
  liveIds: ReadonlySet<string>;
  cursors: Partial<Record<Source, string>>;
  problems: ProviderLine[];
  linkOutcome: LinkOutcome | null;
  failed: boolean;
  refusal: string | null;
  tried: ReadonlySet<string>;
};

export type MediaSearchOptions = {
  /** The channels the reader subscribes to (use-your-youtube.ts `standing`), read while a search's rows arrive. */
  subscribed: RefObject<ReadonlySet<string>>;
  /** M14's kept search: the page starts as it was left and asks nothing. */
  initial?: KeptSearch;
  /**
   * Opens as if the address said nothing. A MOVIES or SHOWS address's words are that part's alone (WebStream.tsx), so the
   * list underneath opens empty of them and asks no source about them.
   */
  wordless?: boolean;
  /**
   * A new search has started (`asked` is its number), after its sources are asked: what the screen clears or asks beside
   * it. `isCurrent(asked)` says later whether that search is still the one on screen, so the screen's own late answers
   * (the desktop's DID YOU MEAN) drop with the search's.
   */
  onStart?: (asked: number, next: Shown, isCurrent: (asked: number) => boolean) => void;
  /**
   * The address a search is written to: the desktop's (`/media?q=...`) as it stands, or the phone's under /m; null writes
   * none (the MEDIA window, R1205-10, whose searches are its own).
   */
  address?: (desktopAddress: string) => string | null;
};

/** MEDIA's search and live merge for one screen. */
export function useMediaSearch(address: { get(name: string): string | null; getAll?(name: string): string[] }, options: MediaSearchOptions) {
  const { subscribed, initial: back } = options;
  // Read for the first answer only.
  const [params] = useState(() => (options.wordless === true ? { get: () => null } : address));
  // What the screen does beside a new search, and where it writes the address: read when a search starts, as they stand then.
  const extras = useRef({ onStart: options.onStart, address: options.address });
  useEffect(() => {
    extras.current = { onStart: options.onStart, address: options.address };
  });
  /** Bumped by every new search, so a slow answer to an old one is dropped rather than shown. */
  const generation = useRef(0);
  /** Whether `asked` is still the search on screen. */
  const isCurrent = useCallback((asked: number) => asked === generation.current, []);
  /** Cancels the requests of the search on screen when a newer one starts (the `generation` guard stays: a late answer is still dropped). */
  const controller = useRef<AbortController | null>(null);

  /** What is in the field (the one truth for the filters too), and what the list shows. */
  const [draft, setDraft] = useState(() => back?.draft ?? boxFromAddress(params));
  const [shown, setShown] = useState<Shown>(() => back?.shown ?? requestFor(boxFromAddress(params)));
  /** The rows, as they arrive from each source (live-merge.ts: once each, nothing moving under the reader). */
  const [list, setList] = useState<LiveList>(() => back?.list ?? emptyLive(orderFor(requestFor(boxFromAddress(params)))));
  /** By date, LOAD MORE keeps asking the source holding rows back until this many rows show (null: not loading). */
  const [target, setTarget] = useState<number | null>(null);
  /** Pages asked by date for this search (`MAX_PULLS` per LOAD MORE); `null` once the first top-up is spent. */
  const [pulls, setPulls] = useState(() => back?.pulls ?? 0);
  const [toppedUp, setToppedUp] = useState(() => back?.toppedUp ?? false);
  /** The sources a by-date top-up has just asked (the effect below sends the requests). */
  const [pulled, setPulled] = useState<{ sources: Source[] } | null>(null);
  /** Pages read by itself because the filters emptied everything so far (a kept search asks nothing). */
  const [skips, setSkips] = useState(() => (back === undefined ? 0 : SKIP_PAGES));
  /** The pages being asked for are the reader's own LOAD MORE (focus moves to the first new row), not a top-up. */
  const readerAsked = useRef(false);
  /** Results found live rather than read from the stream: opening one asks for it to be saved. */
  const [liveIds, setLiveIds] = useState<ReadonlySet<string>>(() => back?.liveIds ?? new Set());
  /** Each source's next page; a source with none has no more. */
  const [cursors, setCursors] = useState<Partial<Record<Source, string>>>(() => back?.cursors ?? {});
  /** The sources still being asked, in the order they were asked. */
  const [asking, setAsking] = useState<Source[]>(() => (back !== undefined ? [] : sourcesFor(requestFor(boxFromAddress(params)))));
  /** One plain line per live source that failed ("OPENVERSE: NO ANSWER"); a pasted link's outcome. */
  const [problems, setProblems] = useState<ProviderLine[]>(() => back?.problems ?? []);
  const [linkOutcome, setLinkOutcome] = useState<LinkOutcome | null>(() => back?.linkOutcome ?? null);
  /** The stream itself could not be read; or the route's own refusal ("Too many searches..."). */
  const [failed, setFailed] = useState(() => back?.failed ?? false);
  const [refusal, setRefusal] = useState<string | null>(() => back?.refusal ?? null);
  /** PeerTube instances from the public index, read once some row needs them (`rowAddresses`). */
  const [peertubeHosts, setPeertubeHosts] = useState<readonly string[]>([]);
  /** What a screen reader is told when more rows arrive; the visible list is the sighted reader's answer. */
  const [announcement, setAnnouncement] = useState('');
  /** The first row a LOAD MORE or MORE RESULTS added: focus moves there. */
  const [focusId, setFocusId] = useState<string | null>(null);
  /** The words already tried for this filter when the stream had nothing (recommend.ts `pickSeed`). */
  const [tried, setTried] = useState<ReadonlySet<string>>(() => back?.tried ?? new Set());

  /** One source answered: its rows (those the filters allow) join the list, and it is no longer waited on. */
  const settle = useCallback(
    (
      asked: number,
      source: Source,
      what: Shown,
      page: { items: WebStreamItem[]; nextCursor: string | null; problems?: ProviderLine[]; link?: LinkOutcome | null } | null,
      end: boolean,
    ) => {
      if (asked !== generation.current) return;
      setAsking((current) => current.filter((waiting) => waiting !== source));
      if (page === null) {
        // A source that failed holds nothing back any more.
        if (what.kind === 'search') setList((current) => arrive(current, [], end, { lane: source, more: false }));
        return;
      }
      // No YouTube Shorts (shorts.ts; Luke, 2026-11-14), older saved rows included. A pasted link shows what was pasted.
      const items = what.kind === 'link' ? page.items : page.items.filter((item) => !isShort(item) && matchesFilters(item, readingAware(source, what.filters), source === 'stream'));
      if (source !== 'stream') setLiveIds((current) => new Set([...current, ...items.map((item) => item.id)]));
      setList((current) => {
        let next: LiveList;
        if (what.kind !== 'search') next = arrive(current, items, end);
        else {
          // The media servers' titles that come with the first live answer (wildcard-search.ts) are a source of their
          // own, with no more pages, so they never stand in for that platform's place by date.
          // A READING kind's rows are all its own, the news videos (YOUTUBE rows) and lectures (ARCHIVE rows) included.
          const ownLane = (item: WebItem) => source === 'stream' || item.platform === source || isReadingSource(source);
          const ownRows = items.filter(ownLane);
          // Under BEST MATCH, rows by channels the reader subscribes to lead their site's page (recommend.ts).
          const own = sortOf(what.filters).sort === 'best' ? subscribedFirst(ownRows, subscribed.current) : ownRows;
          const servers = items.filter((item) => !ownLane(item));
          const sent = page.items.filter(ownLane);
          next = arrive(current, own, end, { lane: source, more: page.nextCursor !== null, swapOnly: swapsOnly(source, what), page: sent, asked: what.filters });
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
      if (page.problems && page.problems.length > 0) setProblems((current) => withProblems(current, page.problems ?? []));
      if (page.link !== undefined) setLinkOutcome(page.link);
      if (end) setAnnouncement(`${items.length} MORE FROM ${sourceLabel(source)}.`);
    },
    // `subscribed` is a ref the YouTube hook keeps for the whole visit: it never changes, so asking never restarts.
    [subscribed],
  );

  /** Asks one source (a page of it), and settles it whatever happens. */
  const ask = useCallback(
    (asked: number, source: Source, what: Shown, after: string | null, end: boolean) => {
      void readSource(source, what, after, undefined, true, (controller.current ??= new AbortController()).signal)
        .then((page) => settle(asked, source, what, page, end))
        .catch((failure: unknown) => {
          if (asked !== generation.current) return;
          if (source === 'stream' || what.kind === 'link') setFailed(true);
          else setProblems((current) => withProblems(current, [{ platform: source, label: PLATFORM_LABELS[source], problem: 'COULD NOT READ' }]));
          if (failure instanceof EverywhereError) setRefusal(failure.message.toUpperCase());
          settle(asked, source, what, null, end);
        });
    },
    [settle],
  );

  /** Starts over with what a box says, and puts it in the address so the search can be shared. */
  const start = useCallback(
    (next: Shown, box: string | null) => {
      generation.current += 1;
      const asked = generation.current;
      // The old search's requests are cancelled, so a quick second search never waits behind or shows the first one's rows.
      controller.current?.abort();
      controller.current = new AbortController();
      setShown(next);
      setLiveIds(new Set());
      setList(emptyLive(orderFor(next)));
      setTarget(null);
      setPulls(0);
      setToppedUp(false);
      setSkips(0);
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
      extras.current.onStart?.(asked, next, isCurrent);
      if (box !== null) {
        const address = next.kind === 'link' ? searchAddress({ text: next.link, source: 'all', type: 'all' }) : searchAddress(parseWebSearch(box));
        const written = extras.current.address ? extras.current.address(address) : address;
        if (written !== null) window.history.replaceState(window.history.state, '', written);
      }
    },
    [ask, isCurrent],
  );

  /** RETRY on a source that did not answer: its line goes and it is asked again for the search on screen (the others' rows stay). */
  const retry = useCallback(
    (source: Source) => {
      setProblems((current) => current.filter((line) => line.platform !== source));
      setAsking((current) => (current.includes(source) ? current : [...current, source]));
      ask(generation.current, source, shown, null, false);
    },
    [ask, shown],
  );

  /** A box searched: the words tried for an empty stream start again. */
  const restart = useCallback(
    (box: string) => {
      setTried(new Set());
      start(requestFor(box), box);
    },
    [start],
  );

  /** Shows what a word finds, without touching the box or the address: the reader has not searched for anything. */
  const browseWith = useCallback(
    (seed: string, filters: Filters) => {
      setTried((current) => new Set([...current, seed]));
      start({ kind: 'search', query: seed, filters: { ...filters, ...(filters.source === 'kino' ? { vibe: true as const } : {}) }, picked: true }, null);
    },
    [start],
  );

  // The first answer: the address's search, or the stream. The state above already starts as "asking" them. A kept search
  // (M14) asks nothing.
  const kept = back !== undefined;
  useEffect(() => {
    if (kept) return;
    for (const source of sourcesFor(shown)) ask(generation.current, source, shown, null, false);
    // Once, for what the page opened with; later searches go through restart.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ask]);

  // Once the reader scrolls or presses anything in a list that has rows, later arrivals wait behind
  // "N MORE RESULTS" instead of slotting in above what they are looking at.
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

  // A PeerTube row from an instance outside the fixed three draws its link, picture and player only once
  // the index's hosts are here; until then it shows its name and words alone.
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

  /** Asks the next page of each source given (those that have one). */
  const askNext = (sources: Source[]) => {
    const asking = sources.filter((source) => cursors[source] !== undefined);
    setAsking(asking);
    for (const source of asking) ask(generation.current, source, shown, cursors[source] ?? null, true);
  };

  const loadMore = () => {
    readerAsked.current = true;
    // By date: page by page from whichever source holds the rest back, until a page's worth more shows.
    if (list.order.kind === 'date' && shown.kind === 'search') {
      setPulls(0);
      setTarget(list.shown.length + list.held.length + MORE_ROWS);
      return;
    }
    askNext(Object.keys(cursors) as Source[]);
  };

  // By date: once the first answers are in, rows held back by a source with more are fetched (up to a page's worth),
  // and a LOAD MORE goes on asking until its rows show. One source at a time (live-merge.ts `lanesToAsk`). The
  // decisions are made while drawing (as the desktop's `firstRoundDone` is); the effect below only asks.
  const sortedByDate = shown.kind === 'search' && list.order.kind === 'date';
  const settledRound = asking.length === 0;
  const rows = list.shown.length + list.held.length;
  const pullable = (lanesToAsk(list) as Source[]).filter((source) => cursors[source] !== undefined);
  // Once, when the first answers are all in (before the desktop's related sections may start: they wait on `firstRoundDone`).
  if (sortedByDate && settledRound && !toppedUp) {
    setToppedUp(true);
    if (target === null && rows < MORE_ROWS && heldBack(list) > 0) setTarget(MORE_ROWS);
  }
  if (target !== null && settledRound && (!sortedByDate || rows >= target || pulls >= MAX_PULLS || pullable.length === 0)) setTarget(null);
  if (target !== null && settledRound && sortedByDate && rows < target && pulls < MAX_PULLS && pullable.length > 0) {
    // Marked as asking now, so this runs once per settled round; the requests go out from the effect.
    setAsking(pullable);
    setPulls(pulls + 1);
    setPulled({ sources: pullable });
  }
  // LENGTH, DATE, LICENCE emptied every page so far and there is more: read on, `SKIP_PAGES` times at most.
  const emptied = shown.kind !== 'link' && emptiedByFilters(shown.filters, rows, Object.keys(cursors).length);
  if (emptied && settledRound && target === null && (toppedUp || !sortedByDate) && skips < SKIP_PAGES && !failed && refusal === null) {
    const sources = Object.keys(cursors) as Source[];
    setAsking(sources);
    setSkips(skips + 1);
    setPulled({ sources });
  }
  useEffect(() => {
    if (pulled === null) return;
    for (const source of pulled.sources) ask(generation.current, source, shown, cursors[source] ?? null, true);
    // Only when a top-up was decided: `shown` and `cursors` are this render's, unchanged until those pages settle.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pulled]);

  /** MORE RESULTS: what arrived while the reader was looking joins the list, and focus moves to the first of it. */
  const showMore = () => {
    if (list.held.length > 0) setFocusId([...list.held].sort(compareIn(list))[0].id);
    setList(release);
  };

  /**
   * The reader is looking at the list without scrolling or pressing (the MEDIA window, R1205-10: the pointer over its cards),
   * so later arrivals wait behind MORE RESULTS, as they do once the reader scrolls.
   */
  const hold = useCallback(() => setList((current) => (current.shown.length > 0 ? freeze(current) : current)), []);

  const busy = asking.length > 0 || target !== null;

  return {
    draft,
    setDraft,
    shown,
    list,
    pulls,
    toppedUp,
    liveIds,
    cursors,
    asking,
    problems,
    linkOutcome,
    failed,
    refusal,
    announcement,
    focusId,
    setFocusId,
    tried,
    generation,
    isCurrent,
    extraHosts,
    searching,
    sortedByDate,
    busy,
    emptied,
    start,
    restart,
    retry,
    browseWith,
    loadMore,
    showMore,
    hold,
  };
}

/**
 * The plain stream under BEST MATCH, ordered for this reader a page at a time, so LOAD MORE adds below and never moves
 * a row they are looking at. DATE and POPULAR keep their own order.
 */
export function usePicksOrder(shown: Shown, items: WebStreamItem[], taste: Taste, openedAt: number, notForMe: ReadonlySet<string>) {
  const picksOrdered = shown.kind === 'stream' && sortOf(shown.filters).sort === 'best';
  const drawn = useMemo(() => {
    if (!picksOrdered) return items;
    // By the page each row came in, not by counting: filters can leave a page with any number of rows.
    const pages = new Map<string, WebStreamItem[]>();
    for (const item of items) {
      const key = item.pickPage ?? '';
      pages.set(key, [...(pages.get(key) ?? []), item]);
    }
    const words = new Map(items.map((item) => [item.id, item.pickWords ?? []]));
    return [...pages.values()].flatMap((page) => recommendOrder(page, taste, (id) => words.get(id) ?? [], openedAt)).filter((item) => !notForMe.has(keyOf('media', item.id)));
  }, [picksOrdered, items, taste, openedAt, notForMe]);
  return { picksOrdered, drawn };
}
