'use client';

import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import type { WebStreamItem } from './dedupe';
import type { Taste } from './recommend';
import type { YourYouTube } from './use-your-youtube';
import { useBrief } from './use-brief';
import { useFeedLanes } from './use-feed-lanes';
import { useLiveLane } from './use-live-lane';
import { readingOpens, type Lane, type ReadingRow } from './feed-mix';
import { buildProfile, strongestSpelled, type Profile } from './feed-profile';
import { BLOCK_SIZE, rankFeed, rolesFor, sameKeyOf, type Assumption, type Person, type SharedRow } from './feed-rank';
import { useCuratedHidden } from './curated-hidden';
import { useFeedSignals, useStreamPool, type FeedPeopleSignals, type FiledThing } from './use-feed-signals';
import { noteFirstBlock, readResting } from './passed-over';
import { keepFirstPictures } from './first-pictures';
import { hiddenShortNow } from './use-hidden-short';
import { shortsVersion, subscribeShorts } from './shorts-client';
import { BROWSED_IN_ALL, feedKeys, foldFeed, linkKey, notInFeed, type FoldLane } from './feed-fold';
import { authorsOf } from './web-filters';
import type { Filters } from './media-request';
import { keyOf } from '../recommender/engine';
import type { HistoryRow } from '../recommender/types';
import type { BrowsedCard } from '../seeing/browsed';
import { keptAddress, type SeenPage } from '../seeing/pages';
import { keptPages, keptPagesOnServer, openKeptPagesOf, subscribeToKeptPages } from '../seeing/pages-store';
import { useAuth } from '../../components/AuthProvider';
import { useBrowsed } from '../../components/use-browsed';

/**
 * MEDIA's default feed, version 2 (SPEC-media-feed-v2.md; Luke, 2026-11-17: "All A"), in one place for the desktop page
 * (app/components/WebStream.tsx) and the phone's MEDIA screen (app/lib/phone/media/use-media-feed.ts) (R1201-12). With
 * nothing searched and no filter, every saved row, the reader's YouTube, the reading, the DISCOVER catalogue, people's picks
 * and the lives, ranked for this reader (feed-profile.ts, feed-rank.ts) and laid out 12 at a time, with BROWSER's cards
 * laid among them (feed-fold.ts). A source that answers late joins from the next screen not yet drawn, so nothing on
 * screen moves. Only the drawing differs between the two screens, so both show the same rows in the same order.
 */

/** The filters a list is shown under: one type for the search and the feed (media-request.ts, R1204-10). */
export type { Filters };

/** No filter at all: the only view MEDIA's default feed mixes (SPEC-media-feed.md). */
export function plainFilters(filters: Filters): boolean {
  return filters.source === 'all' && filters.type === 'all' && authorsOf(filters).length === 0 && filters.vibe !== true && filters.sort === undefined && filters.lang === undefined && filters.live !== true;
}

/** The default feed's sources other than the saved stream, each taken once a visit (feed-rank.ts). */
export type MixLanes = {
  reading?: Lane<ReadingRow<WebStreamItem>>;
  youtube?: Lane<WebStreamItem>;
  discover?: Lane<WebStreamItem>;
  /** People's picks read with the history: sent to the reader, queued in their rooms, public picks in the saved stream. */
  peopleNow?: Lane<SharedRow<WebStreamItem>>;
  /** People's public picks found later in the DISCOVER catalogue. */
  peopleFound?: Lane<SharedRow<WebStreamItem>>;
  /** Lives that fit the reader (use-live-lane.ts, SPEC-live-streams.md): the LIVE place of each screen. */
  live?: Lane<WebStreamItem>;
};

/** How many screens of 12 the default feed shows at first, and how many more each LOAD MORE adds. */
export const FEED_FIRST_BLOCKS = 4;
export const FEED_MORE_BLOCKS = 4;
/**
 * How long the first screen waits for the lives (SPEC-live-streams.md) before it draws without them. Luke, 2026-12-05
 * (R1130-64 B), to "how long should the first screen wait for live streams from outside sites?": "1 second (Recommended)".
 * A visit with the lives kept (use-live-lane.ts) has them at once and never waits.
 */
export const LIVE_WAIT_MS = 1000;

/** What a person filed (a letter, a recommendation), with the maker and title the saved stream knows for it. */
export function filedWithMaker(things: readonly FiledThing[], byId: ReadonlyMap<string, WebStreamItem>): { ref: string; title: string; maker?: string }[] {
  return things.map((thing) => {
    const known = byId.get(thing.ref);
    return { ref: thing.ref, title: thing.title || known?.title || '', ...(known?.creator ? { maker: known.creator } : {}) };
  });
}

/**
 * People's picks found in the saved stream itself (so they can show on the first screen): sent to this reader, queued in
 * a room they joined by someone else, or recommended publicly by someone else. The reader is never their own reason.
 */
export function sharedInPool(pool: readonly WebStreamItem[], signals: FeedPeopleSignals, me: string | null): SharedRow<WebStreamItem>[] {
  const byId = new Map(pool.map((item) => [item.id, item]));
  const rows: SharedRow<WebStreamItem>[] = [];
  const add = (ref: string, people: readonly Person[], how: SharedRow<WebStreamItem>['how']) => {
    const item = byId.get(ref);
    if (item !== undefined && people.length > 0 && !rows.some((row) => row.item.id === ref)) rows.push({ item, people, how });
  };
  for (const thing of signals.sent) add(thing.ref, thing.people.filter((person) => person.id !== me), 'sent');
  const gather = (into: Map<string, Person[]>, ref: string, person: Person) => {
    if (person.id === me) return;
    const people = into.get(ref) ?? [];
    if (!people.some((one) => one.id === person.id)) people.push(person);
    into.set(ref, people);
  };
  const queued = new Map<string, Person[]>();
  for (const thing of signals.queued) if (thing.by !== null) gather(queued, thing.ref, { id: thing.by, name: '' });
  for (const [ref, people] of queued) add(ref, people, 'queued');
  const picked = new Map<string, Person[]>();
  for (const pick of signals.picks) gather(picked, pick.itemId, { id: pick.person, name: pick.displayName });
  for (const [ref, people] of picked) add(ref, people, 'recommended');
  return rows;
}

/** Whether Luke took a row out of the feed (curation/marks.ts), each row worked out once: the ranker asks about the same row many times. */
function takenOutBy(hidden: ReadonlySet<string> | null): (item: WebStreamItem) => boolean {
  if (hidden === null || hidden.size === 0) return () => false;
  const known = new Map<string, boolean>();
  return (item) => {
    const before = known.get(item.id);
    if (before !== undefined) return before;
    const out = hidden.has(sameKeyOf(item));
    known.set(item.id, out);
    return out;
  };
}

export type RankedFeedInput = {
  /** The plain stream under BEST MATCH with no filter: the only view the feed is ranked for. */
  on: boolean;
  /** Whether the page's own stream read has answered: a whole-stream read that failed is tried again then (its TRY AGAIN). */
  hasRows: boolean;
  /** The reader's history as it stands (null while it is read), and as the page first used it. */
  history: readonly HistoryRow[] | null;
  historyUsed: readonly HistoryRow[] | null;
  historyNow: number;
  /** The taste the page orders by, and the one this browser kept. */
  taste: Taste;
  savedTaste: Taste;
  /** The page's own YOUR YOUTUBE (useYourYouTube), passed in so it is read once. */
  youtube: YourYouTube;
  /** NOT FOR ME, as keys (recommender/engine.ts hiddenKeys). */
  notForMe: ReadonlySet<string>;
  openedAt: number;
  /** Gives focus to a row by its id: the first new row after LOAD MORE. */
  focus(id: string): void;
  /** The feed's assumption (feed-rank.ts `rolesFor`); balanced when not given. */
  assumption?: Assumption;
  /** False where the feed is only looked over (CURATE): its first screen then doesn't count as shown, so nothing is rested for it. */
  shows?: boolean;
};

/** The default feed for this reader: null when it is not the view shown; the ranked rows, the screens shown, and BROWSER's laid among them. */
export function useRankedFeed({ on: mixOn, hasRows, history, historyUsed, historyNow, taste, savedTaste, youtube, notForMe, openedAt, focus, assumption = 'balanced', shows = true }: RankedFeedInput) {
  const { user, status: authStatus } = useAuth();
  const briefRows = useBrief(mixOn);
  const pool = useStreamPool(mixOn, hasRows ? 1 : 0);
  const signedOut = authStatus !== 'loading' && authStatus !== 'signed-in';
  const roomIds = useMemo(() => (history === null ? null : [...new Set(history.filter((row) => row.kind === 'room').map((row) => row.ref))]), [history]);
  const peopleSignals = useFeedSignals(mixOn, user?.id ?? null, signedOut, roomIds);
  // The LIVE places (SPEC-live-streams.md): lives that fit this reader's history, linked YouTube and taste.
  const youtubeMakers = useMemo(() => [...new Set(youtube.items.flatMap((item) => (item.creator ? [item.creator] : [])))], [youtube.items]);
  const liveLane = useLiveLane(mixOn, historyUsed === null ? null : taste, historyUsed, youtubeMakers, openedAt);
  /**
   * The first screen waits for the whole saved stream, the reader's history, whether they are signed in and their shared
   * signals (each of those reads has its own short limit): no timer gives up on the history any more (SPEC-media-feed-v2.md,
   * fix 1). What it was drawn with is then held for the visit, so a late answer never reshuffles rows already on screen.
   */
  const [mixGate, setMixGate] = useState(false);
  // What Luke took out of the feed (curation/marks.ts): read with a short limit of its own, then held for the visit.
  const curated = useCuratedHidden(mixOn);
  const [mixCurated, setMixCurated] = useState<ReadonlySet<string> | null>(null);
  // The lives (SPEC-live-streams.md) are waited for too, so the LIVE places are on the first screens, but only up to
  // LIVE_WAIT_MS: lives come from outside sites. The history is never given up on.
  const [liveWaited, setLiveWaited] = useState(false);
  useEffect(() => {
    if (!mixOn || liveWaited) return;
    const timer = window.setTimeout(() => setLiveWaited(true), LIVE_WAIT_MS);
    return () => window.clearTimeout(timer);
  }, [mixOn, liveWaited]);
  if (mixOn && !mixGate && pool !== null && history !== null && authStatus !== 'loading' && peopleSignals !== null && curated !== null && (liveLane !== null || liveWaited)) setMixGate(true);
  const [mixProfile, setMixProfile] = useState<Profile | null>(null);
  const [mixHistory, setMixHistory] = useState<readonly HistoryRow[] | null>(null);
  const [mixVisitor, setMixVisitor] = useState<boolean | null>(null);
  // What the profile was made with: read again (LEARN FROM BROUGHT-IN HISTORY, PAUSE, a site rule), it is made again.
  const [mixLearned, setMixLearned] = useState<FeedPeopleSignals['learned']>(undefined);
  if (mixGate && pool !== null && peopleSignals !== null && (mixProfile === null || peopleSignals.learned !== mixLearned)) {
    setMixLearned(peopleSignals.learned);
    const byId = new Map(pool.map((item) => [item.id, item]));
    setMixProfile(
      buildProfile({
        history: history ?? [],
        browser: savedTaste,
        youtube: youtube.signals,
        presetWords: peopleSignals.presetWords,
        learned: peopleSignals.learned,
        letters: filedWithMaker(peopleSignals.letters, byId),
        recommended: filedWithMaker(peopleSignals.recommended, byId),
        queued: peopleSignals.queued,
        closeness: peopleSignals.closeness,
        now: historyNow,
      }),
    );
    setMixHistory(history ?? []);
    setMixCurated(curated);
    setMixVisitor(authStatus !== 'signed-in');
  }
  // DISCOVER's catalogue is asked for the reader's strongest words as spelled (or their preset), once the profile is made.
  const askTaste = useMemo(
    () => (mixProfile === null ? null : { tags: Object.fromEntries(strongestSpelled(mixProfile, 12).map((word, index) => [word, 12 - index])), creators: {}, platforms: {} }),
    [mixProfile],
  );
  const feedLanes = useFeedLanes(mixOn, askTaste, openedAt);
  const [mixLanes, setMixLanes] = useState<MixLanes>({});
  const [resting] = useState(() => readResting(Date.now()));
  const kindOpens = useMemo(() => readingOpens(mixHistory ?? [], historyNow), [mixHistory, historyNow]);
  const visitor = mixVisitor ?? true;
  const shortsSeen = useSyncExternalStore(subscribeShorts, shortsVersion, () => 0);
  const [feedBlocks, setFeedBlocks] = useState(FEED_FIRST_BLOCKS);
  const mixed = useMemo(() => {
    if (!mixOn) return null;
    if (!mixGate || mixProfile === null || pool === null) return [];
    const takenOut = takenOutBy(mixCurated);
    return rankFeed<WebStreamItem>({
      pool,
      youtube: mixLanes.youtube ?? null,
      reading: mixLanes.reading ?? null,
      discover: mixLanes.discover ?? null,
      people: [mixLanes.peopleNow, mixLanes.peopleFound].filter((lane): lane is Lane<SharedRow<WebStreamItem>> => lane !== undefined),
      live: mixLanes.live ?? null,
      visitor,
      readingOpens: kindOpens,
      profile: mixProfile,
      // A Short YouTube has confirmed is dropped here, so its place is filled rather than left a hole (WebRow hides it).
      // A live is never rested for being passed over: a channel watched here is what the LIVE places look for.
      dropped: (item) => notForMe.has(keyOf('media', item.id)) || (item.live !== true && resting.has(item.id)) || takenOut(item) || hiddenShortNow(item),
      now: openedAt,
      // One screen more than shown, so LOAD MORE knows there is more.
      maxBlocks: feedBlocks + 1,
      roles: rolesFor(assumption),
    });
    // shortsSeen: ranked again when YouTube answers about a Short, so the dropped rule above reads the answer.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mixOn, mixGate, mixProfile, pool, mixLanes, visitor, kindOpens, notForMe, resting, openedAt, feedBlocks, shortsSeen, assumption, mixCurated]);
  const feedRows = useMemo(() => (mixed === null ? null : mixed.filter((row) => row.block < feedBlocks)), [mixed, feedBlocks]);
  /** How many screens are on screen now: a source that answers from here on joins below them. */
  const [drawnBlocks, setDrawnBlocks] = useState(0);
  const lastDrawnBlock = feedRows === null || feedRows.length === 0 ? -1 : feedRows[feedRows.length - 1].block;
  useEffect(() => {
    // Counted after the rows are on screen, so a source arriving in the same moment still joins the first screen. It never
    // goes down (NOT FOR ME can empty the last screen): a screen once seen never takes a late source's rows.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setDrawnBlocks((drawn) => Math.max(drawn, lastDrawnBlock + 1));
  }, [lastDrawnBlock]);
  // A source that has just answered: taken once, from the screen after the last one drawn (0 before the first is drawn).
  if (mixOn) {
    const from = drawnBlocks;
    const arrivals: MixLanes = {};
    if (mixLanes.reading === undefined && briefRows !== null) arrivals.reading = { rows: briefRows.map(({ kind, item }) => ({ kind, item: { ...item, alsoOn: [] } })), fromBlock: from };
    if (mixLanes.youtube === undefined && mixVisitor === false && youtube.items.length > 0) arrivals.youtube = { rows: youtube.items.map((item) => ({ ...item, alsoOn: [] })), fromBlock: from };
    if (mixLanes.discover === undefined && feedLanes.discover !== null) arrivals.discover = { rows: feedLanes.discover.map((item) => ({ ...item, alsoOn: [] })), fromBlock: from };
    if (mixLanes.peopleNow === undefined && pool !== null && peopleSignals !== null && mixVisitor !== null) {
      arrivals.peopleNow = { rows: sharedInPool(pool, peopleSignals, user?.id ?? null), fromBlock: from };
    }
    if (mixLanes.peopleFound === undefined && feedLanes.people !== null) {
      arrivals.peopleFound = { rows: feedLanes.people.filter((row) => !row.people.some((person) => person.id === user?.id)).map((row) => ({ item: { ...row.item, alsoOn: [] }, people: row.people, how: 'recommended' as const })), fromBlock: from };
    }
    if (mixLanes.live === undefined && liveLane !== null) arrivals.live = { rows: liveLane.map((item) => ({ ...item, alsoOn: [] })), fromBlock: from };
    if (Object.keys(arrivals).length > 0) setMixLanes({ ...mixLanes, ...arrivals });
  }
  // BROWSER among the feed (R1201-19, feed-fold.ts): what you watched, heard and kept there (FROM YOUR BROWSING, yours alone),
  // and the pages people kept there (KEPT IN BROWSER), laid among the feed's own cards rather than as rows above it. Each joins,
  // as the sources above do, from the screen after the last one drawn, so nothing on screen moves when it answers.
  const fromBrowsing = useBrowsed();
  const keptAll = useSyncExternalStore(subscribeToKeptPages, keptPages, keptPagesOnServer);
  const me = user?.id ?? null;
  useEffect(() => {
    if (mixOn && authStatus !== 'loading') void openKeptPagesOf(me);
  }, [mixOn, authStatus, me]);
  const [foldFrom, setFoldFrom] = useState<{ browsed?: number; kept?: number }>({});
  if (mixOn) {
    const browsedReady = foldFrom.browsed === undefined && authStatus !== 'loading' && fromBrowsing.cards !== null;
    const keptReady = foldFrom.kept === undefined && keptAll.some((page) => !page.private);
    if (browsedReady || keptReady) setFoldFrom({ ...foldFrom, ...(browsedReady ? { browsed: drawnBlocks } : {}), ...(keptReady ? { kept: drawnBlocks } : {}) });
  }
  const folded = useMemo(() => {
    if (feedRows === null) return null;
    const keys = feedKeys((mixed ?? []).map(({ item }) => item));
    const browsedCards = foldFrom.browsed === undefined || fromBrowsing.cards === null ? [] : notInFeed(fromBrowsing.cards, keys, (card) => [card.ref, card.open]);
    // A page that is already one of your own browsed cards is not shown twice: only the ones the fold can show count (a kept
    // page of yours further down your browsing than its first BROWSED_IN_ALL still comes in as KEPT IN BROWSER).
    const shownKeys = new Set([...keys, ...browsedCards.slice(0, BROWSED_IN_ALL).map((card) => linkKey(card.open))]);
    const keptCards = foldFrom.kept === undefined ? [] : notInFeed(keptAll.filter((page) => !page.private), shownKeys, (page) => [page.address, keptAddress(page.id)]);
    const browsedLane: FoldLane<BrowsedCard> | null = foldFrom.browsed === undefined ? null : { cards: browsedCards, fromBlock: foldFrom.browsed };
    const keptLane: FoldLane<SeenPage> | null = foldFrom.kept === undefined ? null : { cards: keptCards, fromBlock: foldFrom.kept };
    return foldFeed(feedRows, browsedLane, keptLane);
  }, [feedRows, mixed, foldFrom, fromBrowsing.cards, keptAll]);
  // Today's first block, noted once a visit in this browser: three days of being passed over rests a row for a week.
  const notedFirstBlock = useRef(false);
  useEffect(() => {
    if (!shows || feedRows === null || notedFirstBlock.current || feedRows.length < BLOCK_SIZE) return;
    notedFirstBlock.current = true;
    noteFirstBlock(feedRows.slice(0, BLOCK_SIZE).map(({ item }) => item.id), Date.now());
    // ...and its pictures, which the warm-up fetches before the next MEDIA (R1130-64 C, first-pictures.ts).
    void keepFirstPictures(feedRows.slice(0, BLOCK_SIZE).map(({ item }) => item));
  }, [feedRows, shows]);
  /** LOAD MORE in the default feed: the next screens, already ranked; the first new row takes focus. */
  const moreFeed = () => {
    const next = mixed?.find((row) => row.block >= feedBlocks);
    // The screen already ranked beyond what showed counts as drawn at once, so a source arriving in this same moment
    // joins below it rather than on it; the count rises further once the new screens are on screen.
    if (next !== undefined) setDrawnBlocks((drawn) => Math.max(drawn, next.block + 1));
    setFeedBlocks((blocks) => blocks + FEED_MORE_BLOCKS);
    if (next !== undefined) focus(next.item.id);
  };
  /** `ready`: everything the first screen waits for has answered, so an empty list is an answer and not a wait. */
  return { mixed, feedRows, folded, fromBrowsing, moreFeed, ready: mixGate };
}
