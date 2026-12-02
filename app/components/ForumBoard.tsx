'use client';

import { BannedNotice } from './ModerationStanding';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { commentDomId, findBoardPost, readBoardAddress, threadDomId, type BoardAddress } from '../lib/forum/anchors';
import { isActivityThread, onMainBoard, selectBoardThreads, type SortMode, type SourceFilter, type TagMatchMode } from '../lib/forum/board-query';
import {
  BOARD_STORAGE_KEY,
  DEFAULT_PLACE,
  parseStoredPlace,
  readBoardPlace,
  writeBoardPlace,
  type BoardView,
} from '../lib/forum/board-address';
import { emptyBoardLine, type EmptyClear } from '../lib/forum/board-empty';
import { countNewPosts, newLabel } from '../lib/forum/board-new';
import { accountOf } from '../lib/forum/read-state';
import { useNow } from '../lib/ui/use-now';
import { isStreamThread } from '../lib/watch/rules';
import {
  BOARD_SORTS,
  DEFAULT_SORT,
  DEFAULT_TOP_FRAME,
  SORT_STORAGE_KEY,
  TOP_FRAMES,
  frameLabel,
  parseStoredSort,
  readSortParams,
  sortLabel,
  writeSortParams,
  type SortChoice,
  type TopFrame,
} from '../lib/forum/board-sort';
import { DEFAULT_RESULT_SORT, formatSearch, searchBoard, sortHits, type ParsedSearch, type ResultSort, type SearchHit } from '../lib/forum/board-search';
import { paginate } from '../lib/forum/paging';
import { sortThreadsPinnedFirst } from '../lib/forum/pins';
import { makeUserTag } from '../lib/forum/tag-vocabulary';
import TagWindow from './TagWindow';
import type { ForumThread } from '../lib/forum/types';
import ForumThreadCard from './ForumThreadCard';
import PrivateRecordRow from './PrivateRecordRow';
import ForumPinPanel from './ForumPinPanel';
import NewsTicker from './NewsTicker';
import NewPostForm from './NewPostForm';
import ForumGalleryView from './ForumGalleryView';
import ForumSearchBox from './ForumSearchBox';
import ForumSearchResults from './ForumSearchResults';
import { useComms } from './CommsProvider';
import { useForum } from './ForumProvider';
import { TagMark, tagMarkColour } from './TagBadge';
import { PLATE,PLATE_MAIN, PLATE_PRESSED } from '../lib/ui/controls';
import { noteSettingChanged, subscribeToAccountSettings } from '../lib/settings/settings-bus';
import { NOTE, explain, explainFrom, type Explanation } from '../lib/ui/explain';

/**
 * How the board is read: one row of four tabs, exactly one lit (SPEC-forum-v2.md, Luke's 1A; ACTIVITY added R1130-62).
 *
 * `feed` is the board as it has always been: one row per post, collapsed, opened one at a time.
 * `gallery` is the same list read as a wall of pictures - Explorer's large-icons view - filtered to
 * the posts that carry a picture (`imageOnly` in app/lib/forum/board-query.ts) and drawn open, so
 * nothing on a tile has to be pressed before it can be read.
 * `streams` is the records of past streams (`STREAM :: <host> :: <day>`), which wait off the main board until somebody
 * replies to one (Luke's 4A). Tags and the source are set aside there, not cleared: records carry none (12A).
 * `activity` is the rows the site files by itself: who made something today (`[ MADE ]`) and the COMMENTS ON threads a
 * comment on a lore page, a song or a profile opens. FEED is only posts people wrote (Luke, 2026-11-30: "A new ACTIVITY
 * tab"). The filters are set aside there as on STREAMS. GALLERY still shows their pictures (the coordinator, R1130-62).
 */
const VIEWS: { value: BoardView; label: string; title?: string }[] = [
  { value: 'feed', label: '[ FEED ]' },
  { value: 'gallery', label: '[ GALLERY ]' },
  { value: 'streams', label: '[ STREAMS ]', title: 'The records of past streams. One with a reply is on the feed too.' },
  { value: 'activity', label: '[ ACTIVITY ]', title: 'What the site files by itself: who made something today, and the comments on pages, songs and profiles.' },
];

const SOURCE_FILTERS: { value: SourceFilter; label: string }[] = [
  { value: 'all', label: 'ALL SOURCES' },
  { value: 'board', label: 'BOARD THREADS' },
  { value: 'asset', label: 'ASSET THREADS' },
  { value: 'text-box', label: 'TEXT BOX THREADS' },
  // Comments left on a profile, a picture, or the track beside it: the board reads them as threads
  // of their own (app/lib/forum/profile-threads.ts), so they can be filtered like everything else.
  { value: 'profile', label: 'PROFILE COMMENTS' },
  // Posts filed under a track on the shelf (app/lib/audio/forum-tracks.ts, `trackAnchor`).
  { value: 'track', label: 'TRACK THREADS' },
  // Posts filed under an item on the MEDIA page, which was WEB, then ARCHIVE (app/lib/web/bridges.ts, `webAnchor`).
  { value: 'web', label: 'MEDIA THREADS' },
  // Posts filed under a document's [ COMMENT ] key (SPEC-live-docs.md, `docAnchor` in app/lib/docs/forum.ts).
  { value: 'doc', label: 'DOC THREADS' },
  // The records of streams are the STREAMS tab now, not a source (SPEC-forum-v2.md, 1A).
];

/** What each tab says while [ EXPLAIN ] is on. */
const VIEW_WORDS: Record<BoardView, Explanation> = {
  feed: {
    what: 'Shows the board as a list of posts, one row each, opened one at a time.',
    why: "The number on it, when there is one, counts posts from the last week you haven't opened, or that have a reply since you did.",
  },
  gallery: {
    what: 'Shows only the posts that carry a picture, as a wall of tiles drawn open.',
    why: "For looking through the board's pictures without opening each post.",
  },
  streams: {
    what: 'Shows the records of past streams, which stay off the feed until somebody replies to one.',
    why: "Tags and the source filter are set aside here, not cleared: they apply again on FEED or GALLERY.",
  },
  activity: {
    what: 'Shows what the site files by itself: who made something today, and the comments left on lore pages, songs and profiles.',
    why: 'FEED keeps only the posts people wrote. Tags and the source filter are set aside here, not cleared.',
  },
};

/** What each of an empty board's keys says while [ EXPLAIN ] is on. */
const EMPTY_CLEAR_WORDS: Record<EmptyClear, string> = {
  tags: 'Takes every picked tag off the filter, so the posts come back.',
  source: 'Sets the source filter back to all sources.',
  music: 'Switches the music filter off, and its music tags with it.',
  feed: "Goes back to the FEED tab, the board's ordinary list of posts.",
  activity: 'Opens the ACTIVITY tab: what people made today and the comments on pages, songs and profiles.',
};

/** The keys an empty board offers (`./lib/forum/board-empty.ts`). */
const EMPTY_CLEAR_LABELS: Record<EmptyClear, string> = {
  tags: '[ CLEAR TAGS ]',
  source: '[ ALL SOURCES ]',
  music: '[ MUSIC OFF ]',
  feed: '[ FEED ]',
  activity: '[ ACTIVITY ]',
};

/** Posts-per-page choices, offered at the board's foot beside the page arrows. */
const PAGE_SIZES = [5, 10, 20, 50];

/** The gallery's own choices: four tiles a row, so whole rows (SPEC-forum-v2.md, Luke's 6A). */
const GALLERY_PAGE_SIZES = [8, 12, 24, 48];

/** Past this many pages the foot draws a key per page as well: up to it, `[ < ]` and `[ > ]` walk it. */
const NUMBERED_PAGES_AFTER = 5;

/** The two panels that hang from the controls row: the tag wall, and sort / source / search / paging. */
type BoardMenu = 'tags' | 'controls';

/**
 * A panel hanging from the controls row: out of the flow, under the row and as wide as it, so opening
 * one lays itself over the posts instead of pushing them down (CLAUDE.md, "Reveals take their space in
 * both states"). Framed like the Start menu, because it floats over the board rather than sitting in it.
 */
const MENU_PANEL = 'absolute top-full right-0 left-0 z-menu mt-1 frame bg-paper p-2';

/** What a post or reply opened from a search result wears for a moment: the press flash and a ring. */
const JUMP_FLASH = ['animate-flash', 'outline-2', 'outline-dotted', 'outline-bubble', 'outline-offset-2'];

/**
 * Puts the sort in the address (`?sort=top&t=week`) without a navigation, so a copied link opens with
 * it. Every other param (`?arcade=1` ...) and the hash stay as they are, and Next's own history state
 * is handed back untouched.
 */
function writeSortToAddress(choice: SortChoice) {
  const url = new URL(window.location.href);
  writeSortParams(url.searchParams, choice);
  window.history.replaceState(window.history.state, '', url);
}

/**
 * The board itself: one row of controls, the collapsible thread list, the paging readout under it,
 * and the composer. All state lives in ForumProvider, so a comment filed from the home page or the
 * concepts archive lands here without a reload.
 */
export default function ForumBoard() {
  const forum = useForum();
  const clearLocalPosts = forum.clearLocalPosts;
  // Read out here rather than reached for as `forum.markThreadRead` in each deps list: it is stable
  // per account, and the four ways a post can open (a click, a tile, a `#thread-` link, filing one)
  // then share one dependency instead of depending on the whole context value.
  const markThreadRead = forum.markThreadRead;

  /**
   * The sort, and TOP's time frame (SPEC-forum-search.md). HOT until the effect below reads the
   * address or this browser's memory: the address wins, so a shared link opens the way it was sent.
   */
  const [sortMode, setSortMode] = useState<SortMode>(DEFAULT_SORT);
  const [topFrame, setTopFrame] = useState<TopFrame>(DEFAULT_TOP_FRAME);
  const [sourceFilter, setSourceFilter] = useState<SourceFilter>('all');
  /**
   * Which tab the board is on. With the tags and their match mode it is in the address and this browser's memory, and
   * a reader's own change is a step Back can take (Luke's 2A: a reload or Back used to throw it all away). The effects
   * that read and write them follow the sort's.
   */
  const [view, setView] = useState<BoardView>('feed');
  /** Set once the address or this browser's memory has been read: until then nothing is written over them. */
  const placeRead = useRef(false);
  /** Whether the address the reader arrived at named a place or a sort: a link wins over the account's memory of them. */
  const addressNamedPlace = useRef(false);
  const addressNamedSort = useRef(false);
  /** How the next write of the place goes into history: a reader's own press is a step, anything else replaces. */
  const historyMode = useRef<'push' | 'replace'>('replace');
  /** The search that was run in the box (./ForumSearchBox.tsx), or null when none is showing. */
  const [search, setSearch] = useState<ParsedSearch | null>(null);
  const [searchBoxKey, setSearchBoxKey] = useState(0);
  /** The directory's names, for from: and mentions: (the board's own names are added to them). */
  const { accounts } = useComms();
  const directoryNames = useMemo(() => accounts.map((account) => account.displayName), [accounts]);
  const directoryIds = useMemo(() => accounts.map((account) => account.id), [accounts]);
  const [tagFilters, setTagFilters] = useState<string[]>([]);
  const [tagMatchMode, setTagMatchMode] = useState<TagMatchMode>('any');
  /** The board's music half: the switch, the sounds, and whether the whole index is open. */
  const [musicOnly, setMusicOnly] = useState(false);
  const [musicTagKeys, setMusicTagKeys] = useState<string[]>([]);
  // HIDE MADE is gone (R1130-62): MADE rows live under ACTIVITY. A saved `hideMade` (settings-bus.ts) is still carried, and ignored.
  const [tagWindowOpen, setTagWindowOpen] = useState(false);
  /** Which of the row's two panels is open, if either: the board opens with both folded away. */
  const [menu, setMenu] = useState<BoardMenu | null>(null);
  /** The keys that open the panels: ESC hands focus back to whichever one opened the panel it closes. */
  const tagsKeyRef = useRef<HTMLButtonElement>(null);
  const controlsKeyRef = useRef<HTMLButtonElement>(null);
  /** The controls row: a press outside it closes its panel. */
  const controlsRef = useRef<HTMLDivElement | null>(null);
  const [composerOpen, setComposerOpen] = useState(false);
  const [perPage, setPerPage] = useState<number>(PAGE_SIZES[0]);
  /** The gallery keeps its own page size, 12 to begin with: the feed's is sized to its rows. */
  const [galleryPerPage, setGalleryPerPage] = useState<number>(12);
  const pageSize = view === 'gallery' ? galleryPerPage : perPage;
  const pageSizes = view === 'gallery' ? GALLERY_PAGE_SIZES : PAGE_SIZES;
  const [page, setPage] = useState(1);
  const [openThreadIds, setOpenThreadIds] = useState<string[]>([]);

  /**
   * The search's result rows (./ForumSearchResults.tsx), in the panel's order. Pins play no part:
   * the board beside the panel is left as it was, and a row opens its thread there.
   */
  const [resultSort, setResultSort] = useState<ResultSort>(DEFAULT_RESULT_SORT);
  const searchHits = useMemo(
    () => (search === null ? [] : sortHits(searchBoard(forum.threads, search, { pins: forum.pins }), resultSort)),
    [forum.threads, forum.pins, search, resultSort],
  );
  /** On a phone the panel covers the board; pressing a row folds it away to show the thread. */
  const [resultsFolded, setResultsFolded] = useState(false);
  /** A result row that was pressed, waiting for the board to draw its thread before scrolling to it. */
  const [pendingJump, setPendingJump] = useState<{ threadId: string; commentId?: string } | null>(null);
  /**
   * A post or a reply named in the address (`#thread-`, `#comment-`: a row on a profile, the wire, a shared link),
   * waiting for the board to hold it. The board's posts arrive after the page does, so the address is kept until then.
   */
  const [addressJump, setAddressJump] = useState<Exclude<BoardAddress, { kind: 'tag' }> | null>(null);

  /**
   * On STREAMS the tags, the source and the music filters are set aside, not cleared (Luke's 12A): records carry none,
   * so they would only empty the list. They apply again on FEED or GALLERY. ACTIVITY sets them aside the same way.
   */
  const setAside = view === 'streams' || view === 'activity';
  /** The tab's name, for the set-aside notes. */
  const setAsideName = view === 'activity' ? 'ACTIVITY' : 'STREAMS';
  const visibleThreads = useMemo(
    () =>
      // A pinned post leads whatever the filters say: the point of a pin is that it is seen, and
      // a pin that vanished the moment somebody searched would not be one. It is lifted inside
      // the filtered list rather than added to it, so a search that excludes it still excludes it.
      sortThreadsPinnedFirst(
        selectBoardThreads(forum.threads, {
          query: '',
          sourceFilter: view === 'streams' ? 'stream' : view === 'activity' ? 'activity' : sourceFilter,
          tagKeys: setAside ? [] : tagFilters,
          tagMatchMode,
          sortMode,
          topFrame,
          musicOnly: setAside ? false : musicOnly,
          musicTagKeys: setAside ? [] : musicTagKeys,
          // The gallery is a *reading* of the board, not a second board: the same filter, sort and
          // paging, narrowed to the posts that carry a picture of their own.
          imageOnly: view === 'gallery',
          // FEED is only posts people wrote; GALLERY keeps every picture it showed before (R1130-62).
          postsOnly: view === 'feed',
        }),
        forum.pins,
      ),
    [forum.threads, forum.pins, sourceFilter, tagFilters, tagMatchMode, sortMode, topFrame, musicOnly, musicTagKeys, view, setAside],
  );

  /** How many rows ACTIVITY holds: an empty FEED names the tab with this (R1130-62). */
  const activityCount = useMemo(
    () => selectBoardThreads(forum.threads, { query: '', sourceFilter: 'activity', tagKeys: [], tagMatchMode: 'any', sortMode: 'new' }).length,
    [forum.threads],
  );

  /** What the FEED tab says is new since this reader last looked (Luke's 9B): marks are this browser's, so none on the server. */
  const now = useNow(60000);
  const newOnFeed = newLabel(countNewPosts(forum.threads, forum.seenByThread, accountOf(forum.author), now));

  /** What an empty board says, and what it offers to clear (Luke's 11A). */
  const emptyBoard = emptyBoardLine({
    view,
    tagLabels: tagFilters.map((key) => forum.tagVocabulary.find((option) => option.key === key)?.label ?? key.toUpperCase()),
    match: tagMatchMode,
    sourceLabel: sourceFilter === 'all' ? null : (SOURCE_FILTERS.find((option) => option.value === sourceFilter)?.label ?? null),
    musicOnly,
    musicTagCount: musicTagKeys.length,
    activityCount,
  });

  /** How many filters narrow the board, said on the FILTER key: each tag, the source, the music switch and its sounds. */
  const filtersOn = tagFilters.length + (sourceFilter === 'all' ? 0 : 1) + (musicOnly ? 1 : 0) + musicTagKeys.length;

  /** BY TAG with no tags picked reads as HOT (board-query does the same), so the key names what is shown. */
  const shownSort: SortMode = sortMode === 'tags' && tagFilters.length === 0 ? DEFAULT_SORT : sortMode;
  const sortKeyLabel = shownSort === 'top' ? `TOP ${frameLabel(topFrame)}` : sortLabel(shownSort);

  // The sort a visitor arrives with: the address's, else the one this browser remembers (which is
  // then written into the address, so the link in the bar is the board on screen), else HOT. Read
  // in a frame, like the hash below, so nothing is set synchronously inside the effect body.
  useEffect(() => {
    const frame = window.requestAnimationFrame(() => {
      let choice = readSortParams(new URLSearchParams(window.location.search));
      addressNamedSort.current = choice !== null;

      if (choice === null) {
        try {
          choice = parseStoredSort(window.localStorage.getItem(SORT_STORAGE_KEY));
        } catch {
          choice = null;
        }
        if (choice !== null) writeSortToAddress(choice);
      }

      if (choice === null) return;
      setSortMode(choice.sort);
      setTopFrame(choice.frame);
    });

    return () => window.cancelAnimationFrame(frame);
  }, []);

  // The place a visitor arrives at: the address's, else the one this browser remembers (then written into the address,
  // so the link in the bar is the board on screen), else the plain feed. Declared before the deep-link effect below, so
  // a `#tag-` link adds its tag to the remembered ones rather than being overwritten by them.
  useEffect(() => {
    const frame = window.requestAnimationFrame(() => {
      let place = readBoardPlace(new URLSearchParams(window.location.search));
      addressNamedPlace.current = place !== null;
      try {
        // An address that names a place is remembered as it stands, even the plain feed (which changes no state, so the
        // write below would not run); one that names none is filled from memory.
        if (place !== null) {
          const text = JSON.stringify(place);
          // Remembered by the account too when it is a change (SPEC-forum-v3.md, F2A), as this browser remembers it.
          const changed = window.localStorage.getItem(BOARD_STORAGE_KEY) !== text;
          window.localStorage.setItem(BOARD_STORAGE_KEY, text);
          if (changed) noteSettingChanged('forumPlace');
        } else place = parseStoredPlace(window.localStorage.getItem(BOARD_STORAGE_KEY));
      } catch {
        // No storage: the address alone.
      }
      placeRead.current = true;
      if (place === null) return;
      setView(place.view);
      setTagFilters(place.tags);
      setTagMatchMode(place.match);
    });

    return () => window.cancelAnimationFrame(frame);
  }, []);

  // The place, written wherever it changes: this browser's memory, and the address (a reader's own press as a step Back
  // can take, the board's own moves - a jump to a post, filing one, a `#tag-` link - in place). A move that leaves the
  // address as it is (Back itself) writes nothing.
  useEffect(() => {
    if (!placeRead.current) return;
    const place = { view, tags: tagFilters, match: tagMatchMode };
    try {
      const text = JSON.stringify(place);
      // Only a real change goes to the account (SPEC-forum-v3.md, F2A): rewriting what is already kept is not a choice.
      const changed = window.localStorage.getItem(BOARD_STORAGE_KEY) !== text;
      window.localStorage.setItem(BOARD_STORAGE_KEY, text);
      if (changed) noteSettingChanged('forumPlace');
    } catch {
      // A browser that refuses storage still has the address.
    }
    const mode = historyMode.current;
    historyMode.current = 'replace';
    const url = new URL(window.location.href);
    writeBoardPlace(url.searchParams, place);
    if (url.search === window.location.search) return;
    if (mode === 'push') {
      // The post or tag a link named has been served: a step back should not serve it again.
      if (/^#(thread|comment|tag)-/.test(url.hash)) url.hash = '';
      window.history.pushState(window.history.state, '', url);
    } else {
      window.history.replaceState(window.history.state, '', url);
    }
  }, [view, tagFilters, tagMatchMode]);

  // Back and Forward: the board becomes the place (and the sort) the address now names.
  useEffect(() => {
    const onPop = () => {
      const params = new URLSearchParams(window.location.search);
      const place = readBoardPlace(params) ?? DEFAULT_PLACE;
      setView(place.view);
      setTagFilters(place.tags);
      setTagMatchMode(place.match);
      setPage(1);
      const choice = readSortParams(params);
      if (choice !== null) {
        setSortMode(choice.sort);
        setTopFrame(choice.frame);
      }
    };
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  /** A sort picked in the menu: shown, remembered in this browser, and written into the address. */
  const chooseSort = useCallback((choice: SortChoice) => {
    setSortMode(choice.sort);
    setTopFrame(choice.frame);
    setPage(1);

    try {
      window.localStorage.setItem(SORT_STORAGE_KEY, JSON.stringify(choice));
    } catch {
      // A browser that refuses storage still sorts; it just forgets on the next visit.
    }
    noteSettingChanged('forumSort');
    writeSortToAddress(choice);
  }, []);

  // Signed in, the account's place and sort are written into storage on sign-in (SPEC-forum-v3.md, F2A): the board takes
  // them then, unless the address it was opened at named its own (a link someone followed wins).
  useEffect(
    () =>
      subscribeToAccountSettings(() => {
        try {
          if (!addressNamedPlace.current) {
            const place = parseStoredPlace(window.localStorage.getItem(BOARD_STORAGE_KEY)) ?? DEFAULT_PLACE;
            setView(place.view);
            setTagFilters(place.tags);
            setTagMatchMode(place.match);
          }
          if (!addressNamedSort.current) {
            const choice = parseStoredSort(window.localStorage.getItem(SORT_STORAGE_KEY));
            if (choice !== null) {
              setSortMode(choice.sort);
              setTopFrame(choice.frame);
              writeSortToAddress(choice);
            }
          }
        } catch {
          // No storage: the board stays as it is.
        }
      }),
    [],
  );

  // Paging: the page is clamped, so filtering a page away can never show a blank board.
  const slice = paginate(visibleThreads, pageSize, page);
  const currentPage = slice.page;
  const totalPages = slice.totalPages;
  const pageStart = slice.start;
  const pageThreads = slice.items;
  const pageNumbers = Array.from({ length: totalPages }, (_unused, index) => index + 1);

  // A reader's own pick of a tag or of how tags combine is a step Back can take (Luke's 2A).
  const toggleTagFilter = useCallback((key: string) => {
    historyMode.current = 'push';
    setTagFilters((current) =>
      current.includes(key) ? current.filter((item) => item !== key) : [...current, key],
    );
    setPage(1);
  }, []);

  const clearTagFilters = useCallback(() => {
    setTagFilters((current) => {
      if (current.length > 0) historyMode.current = 'push';
      return [];
    });
    setPage(1);
  }, []);

  const chooseMatchMode = useCallback((next: TagMatchMode) => {
    historyMode.current = 'push';
    setTagMatchMode(next);
    setPage(1);
  }, []);

  const toggleMusicTag = useCallback((key: string) => {
    setMusicTagKeys((current) => (current.includes(key) ? current.filter((item) => item !== key) : [...current, key]));
    setPage(1);
  }, []);

  /** The music switch off is the music tags off: one question, one answer. */
  const handleMusicOnly = useCallback((value: boolean) => {
    setMusicOnly(value);
    if (!value) setMusicTagKeys([]);
    setPage(1);
  }, []);

  const goToPage = useCallback((next: number) => {
    setPage(Math.max(1, next));

    if (typeof window === 'undefined') return;
    window.requestAnimationFrame(() => {
      document.getElementById('forum-thread-list')?.scrollIntoView({ block: 'start' });
    });
  }, []);

  /** Set once the reader picks a page size, or once the board has sized itself to the screen. */
  const perPageSettled = useRef(false);

  const handlePerPageChange = useCallback(
    (next: number) => {
      if (view === 'gallery') setGalleryPerPage(next);
      else {
        perPageSettled.current = true;
        setPerPage(next);
      }
      setPage(1);
    },
    [view],
  );

  /**
   * The first page fills the screen: once the feed has drawn its first posts, count how many more of
   * that height fit between the list's top and the bottom of whatever scrolls it, and hold that many.
   * Never fewer than the smallest choice; the reader's own pick always wins.
   */
  useEffect(() => {
    // FEED and STREAMS are the same rows; the gallery keeps its own size.
    if (perPageSettled.current || view === 'gallery' || pageThreads.length === 0) return;
    const list = document.getElementById('forum-thread-list');
    if (!list || list.children.length === 0) return;
    perPageSettled.current = true;
    // A link to one post or reply has already picked its page at the old size: leave the size alone.
    const named = readBoardAddress(window.location.hash);
    if (pendingJump !== null || (named !== null && named.kind !== 'tag')) return;
    const heights = Array.from(list.children, (card) => (card as HTMLElement).offsetHeight).sort((a, b) => a - b);
    const cardHeight = heights[Math.floor(heights.length / 2)];
    if (cardHeight <= 0) return;
    let bottom = window.innerHeight;
    for (let node = list.parentElement; node; node = node.parentElement) {
      const overflow = window.getComputedStyle(node).overflowY;
      if (overflow === 'auto' || overflow === 'scroll') {
        bottom = Math.min(bottom, node.getBoundingClientRect().bottom);
        break;
      }
    }
    // Room for the page foot under the list.
    const foot = list.nextElementSibling instanceof HTMLElement ? list.nextElementSibling.offsetHeight + 16 : 48;
    const fits = Math.floor((bottom - list.getBoundingClientRect().top - foot) / cardHeight);
    if (fits <= PAGE_SIZES[0]) return;
    // Set from a timer, so nothing is set synchronously inside the effect body (a frame would wait
    // for as long as the tab sits in the background).
    let done = false;
    const timer = window.setTimeout(() => {
      done = true;
      setPerPage(fits);
    }, 0);
    return () => {
      window.clearTimeout(timer);
      // Cut short before it landed (the posts were still arriving): measure again next time.
      if (!done) perPageSettled.current = false;
    };
  }, [view, pageThreads.length, pendingJump]);

  /** A panel's own key opens it, and a second press on that key closes it again. */
  const toggleMenu = useCallback((next: BoardMenu) => {
    setMenu((current) => (current === next ? null : next));
  }, []);

  /** The whole tag index is a window of its own: the panel folds away as it opens. */
  const openTagIndex = useCallback(() => {
    setMenu(null);
    setTagWindowOpen(true);
  }, []);

  // A panel also closes the way the Start menu does (./StartMenu.tsx): on ESC, or on a press anywhere
  // outside the row it hangs from. Each panel is written straight after its key, so the Tab key reaches
  // it next (it is drawn absolutely, under the whole row, so where it sits in the markup moves nothing). `pointerdown` rather than `mousedown`, so a tap on a phone counts.
  useEffect(() => {
    if (menu === null) return;

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      setMenu(null);
      // Back to the key that opened it, so a keyboard reader is where they were rather than at the top.
      (menu === 'tags' ? tagsKeyRef : controlsKeyRef).current?.focus();
    };
    const onPointerDown = (event: PointerEvent) => {
      if (controlsRef.current !== null && !controlsRef.current.contains(event.target as Node)) setMenu(null);
    };

    document.addEventListener('keydown', onKeyDown);
    document.addEventListener('pointerdown', onPointerDown);

    return () => {
      document.removeEventListener('keydown', onKeyDown);
      document.removeEventListener('pointerdown', onPointerDown);
    };
  }, [menu]);

  const handleToggle = useCallback(
    (threadId: string, open: boolean) => {
      // Opening a post is reading it: the row goes quiet from here on, and any reply filed after this
      // instant stays white on it (`app/lib/forum/read-state.ts`). Closing marks nothing.
      if (open) markThreadRead(threadId);

      setOpenThreadIds((current) => {
        if (open) return current.includes(threadId) ? current : [...current, threadId];
        return current.filter((id) => id !== threadId);
      });
    },
    [markThreadRead],
  );

  /**
   * One post, or one reply in it, opened on the board: scrolled to and flashed. The thread has to be on
   * the board to be opened there, so whatever hides it gives way: the gallery, the tag / source / music
   * filters, and TOP's frame (HOT for now, shown in the address but not remembered, as after filing a
   * post). The scroll waits for the effect below. A search result and the address both come through here.
   */
  const jumpToPost = useCallback(
    (thread: ForumThread, commentId?: string) => {
      // The tab that holds it: a stream record nobody has replied to lives under STREAMS, not on the feed; an answered
      // one is in both, so a reader already on STREAMS stays there. A MADE row or an item's COMMENTS ON thread is under
      // ACTIVITY (R1130-62), so an old address, a newswire line or a gallery tile naming one opens it there.
      const target: BoardView = !onMainBoard(thread) || (view === 'streams' && isStreamThread(thread))
        ? 'streams'
        : isActivityThread(thread)
          ? 'activity'
          : 'feed';
      const setsAside = target === 'streams' || target === 'activity';
      setView(target);

      const shown = selectBoardThreads([thread], {
        query: '',
        sourceFilter: target === 'streams' ? 'stream' : target === 'activity' ? 'activity' : sourceFilter,
        postsOnly: target === 'feed',
        tagKeys: setsAside ? [] : tagFilters,
        tagMatchMode,
        sortMode,
        topFrame,
        musicOnly: setsAside ? false : musicOnly,
        musicTagKeys: setsAside ? [] : musicTagKeys,
      });
      if (shown.length === 0 && !setsAside) {
        setSourceFilter('all');
        setTagFilters([]);
        setMusicOnly(false);
        setMusicTagKeys([]);
      }
      if (shown.length === 0 && sortMode === 'top') {
        setSortMode('hot');
        writeSortToAddress({ sort: 'hot', frame: topFrame });
      }

      setPendingJump({ threadId: thread.id, ...(commentId === undefined ? {} : { commentId }) });
    },
    [view, sourceFilter, tagFilters, tagMatchMode, sortMode, topFrame, musicOnly, musicTagKeys],
  );

  /**
   * A tile's `[ OPEN ]`: the board goes back to the feed with that post open, by the same jump a search result
   * makes, so it lands on the feed page that holds the post. It used to keep the gallery's page number, and the
   * feed's page of that number mostly held other posts: nothing opened in view (FORUMUX, 2026-11-17).
   */
  const openFromGallery = useCallback(
    (threadId: string) => {
      const thread = forum.threads.find((candidate) => candidate.id === threadId);
      if (thread !== undefined) jumpToPost(thread);
    },
    [forum.threads, jumpToPost],
  );

  /** A result row pressed: on a phone the panel folds away to show the thread it opens. */
  const openResult = useCallback(
    (hit: SearchHit) => {
      setResultsFolded(true);
      jumpToPost(hit.thread, hit.comment?.id);
    },
    [jumpToPost],
  );

  // The address's post or reply, once the board holds it: the same jump a search result makes, so it lands
  // on whatever page the post is on, open, in view and marked (Luke, 2026-11-14: a row on a profile "needs to
  // bring you more directly to the corresponding thread"). Until then it waits: the posts arrive after the
  // page, and a profile's comments (threads of their own here) by a second read. While the board is still being
  // read it waits for as long as that takes: the database can be slow (seen live, 2026-11-14: over 45 seconds),
  // and a jump dropped on a timer then lands the reader on page one with nothing marked. Once the board has
  // answered, an address naming nothing it holds is let go after a few seconds (the second read's time), so it
  // cannot fire by itself much later.
  useEffect(() => {
    if (addressJump === null) return;
    const found = findBoardPost(forum.threads, addressJump);

    if (found === null) {
      if (!forum.ready) return;
      const timer = window.setTimeout(() => setAddressJump(null), 8000);
      return () => window.clearTimeout(timer);
    }

    const frame = window.requestAnimationFrame(() => {
      setAddressJump(null);
      jumpToPost(found.thread, found.commentId);
    });
    return () => window.cancelAnimationFrame(frame);
  }, [addressJump, forum.threads, forum.ready, jumpToPost]);

  // The jump itself, once the board has drawn the thread: its page, open, then (two frames on, as the
  // tag filter's [ OPEN REPLY ] waits) scrolled to and flashed. Started in a frame so nothing is set
  // synchronously inside the effect body.
  useEffect(() => {
    if (pendingJump === null) return;
    const index = visibleThreads.findIndex((thread) => thread.id === pendingJump.threadId);
    if (index === -1) {
      // Not on the board even after the filters gave way (gone since the search ran): the jump is
      // dropped, rather than waiting to fire by itself when some later change brings the thread back.
      const timer = window.setTimeout(() => setPendingJump(null), 500);
      return () => window.clearTimeout(timer);
    }

    const frame = window.requestAnimationFrame(() => {
      const { threadId, commentId } = pendingJump;
      setPendingJump(null);
      setPage(Math.floor(index / pageSize) + 1);
      markThreadRead(threadId);
      setOpenThreadIds((current) => (current.includes(threadId) ? current : [...current, threadId]));

      // Waits, a frame at a time (up to about a second), until the post or reply is really drawn: a
      // reply inside a post that has not opened yet has no box, and scrolling to it does nothing.
      let tries = 0;
      const reveal = () => {
        const target = document.getElementById(commentId === undefined ? threadDomId(threadId) : commentDomId(commentId));
        if (target === null || target.getClientRects().length === 0) {
          tries += 1;
          if (tries < 60) window.requestAnimationFrame(reveal);
          return;
        }
        target.scrollIntoView({ block: 'center' });
        target.classList.add(...JUMP_FLASH);
        // Opening the post marks it read, and React redraws its class then, wiping the flash after a few
        // milliseconds (seen live: 18ms, so the jump looked like it went nowhere). Put back for the full time.
        const keep = new MutationObserver(() => {
          if (!target.classList.contains(JUMP_FLASH[0])) target.classList.add(...JUMP_FLASH);
        });
        keep.observe(target, { attributes: true, attributeFilter: ['class'] });
        // The opened post can still be taking its full height when the scroll runs (seen on a phone: the
        // list 603px tall with the reply drawn 1188px down, so there was nowhere to scroll to and the reply
        // ended up below the screen). While the flash lasts, a change in the list's size centres it again;
        // the reader's own scrolling changes no size, so it is never fought.
        const list = document.getElementById('forum-thread-list');
        const settle = new ResizeObserver(() => target.scrollIntoView({ block: 'center' }));
        if (list !== null) settle.observe(list);
        window.setTimeout(() => {
          settle.disconnect();
          keep.disconnect();
          target.classList.remove(...JUMP_FLASH);
        }, 1200);
      };
      window.requestAnimationFrame(reveal);
    });

    return () => window.cancelAnimationFrame(frame);
  }, [pendingJump, visibleThreads, pageSize, markThreadRead]);

  /** The panel's [ × ] (or the phone's [ ◂ BACK ]): the search ends and the box empties with it. */
  const closeSearch = useCallback(() => {
    setSearch(null);
    setSearchBoxKey((current) => current + 1);
  }, []);

  // A press on the tab already lit changes nothing, so it must not leave a step waiting for the board's next own move.
  const handleView = useCallback((next: BoardView) => {
    setView((current) => {
      if (current !== next) historyMode.current = 'push';
      return next;
    });
    setPage(1);
  }, []);

  /** An empty board's key: drops the one thing it names. */
  const clearForEmpty = useCallback(
    (clear: EmptyClear) => {
      if (clear === 'tags') clearTagFilters();
      else if (clear === 'source') {
        setSourceFilter('all');
        setPage(1);
      } else if (clear === 'music') handleMusicOnly(false);
      else handleView(clear === 'activity' ? 'activity' : 'feed');
    },
    [clearTagFilters, handleMusicOnly, handleView],
  );

  const handleCreated = useCallback(
    (thread: ForumThread) => {
      setComposerOpen(false);
      setPage(1);
      // The reader has just written it, so it is read by definition.
      markThreadRead(thread.id);
      setOpenThreadIds((current) => (current.includes(thread.id) ? current : [...current, thread.id]));
      // NEW, so the post just written is in view - shown and in the address, but not remembered: the
      // reader's own choice is still there on the next visit.
      setSortMode('new');
      if (typeof window !== 'undefined') writeSortToAddress({ sort: 'new', frame: topFrame });
      // Whatever would hide it gives way: a post with no picture is not in the gallery, and one with no track is not
      // under the music filter (FORUMUX, 2026-11-17: a post filed from GALLERY vanished).
      setView('feed');
      setSourceFilter('all');
      setTagFilters([]);
      setMusicOnly(false);
      setMusicTagKeys([]);
      setSearch(null);
      // The box keeps its own pills and words: a new key empties it along with the search.
      setSearchBoxKey((current) => current + 1);

      if (typeof window === 'undefined') return;
      window.requestAnimationFrame(() => {
        document.getElementById(threadDomId(thread.id))?.scrollIntoView({ block: 'center' });
      });
    },
    [markThreadRead, topFrame],
  );

  const handleReset = useCallback(() => {
    void clearLocalPosts();
    setOpenThreadIds([]);
    setPage(1);
  }, [clearLocalPosts]);

  // Deep links: `#thread-<id>` opens a post and `#comment-<id>` a reply (both handed to the jump above,
  // which waits for the board to hold them), `#tag-<key>` filters the board by a tag badge. Runs through
  // requestAnimationFrame so the board never calls setState synchronously inside the effect body.
  useEffect(() => {
    if (typeof window === 'undefined') return;

    // The same address read twice in a moment (a press, then the `hashchange` it caused) is one request.
    let lastHash = '';
    let lastAt = 0;

    const apply = (hash: string) => {
      const address = readBoardAddress(hash);
      if (address === null) return;
      const now = window.performance.now();
      if (hash === lastHash && now - lastAt < 500) return;
      lastHash = hash;
      lastAt = now;

      if (address.kind === 'tag') {
        setTagFilters((current) => (current.includes(address.key) ? current : [...current, address.key]));
        setPage(1);
        return;
      }

      // A new object each time, so pressing the same link twice jumps twice.
      setAddressJump({ ...address });
    };
    const applyHash = () => apply(window.location.hash);

    // A link to the board pressed while the board is already up (a NEWSWIRE row, a notification) moves the
    // address through the router, which fires no `hashchange`: so the press itself is heard, and the link's own
    // address is read rather than the page's, which may not have moved yet.
    const onClick = (event: MouseEvent) => {
      const target = event.target;
      if (!(target instanceof Element)) return;
      const link = target.closest<HTMLAnchorElement>('a[href*="#thread-"], a[href*="#comment-"], a[href*="#tag-"]');
      if (link === null) return;
      const url = new URL(link.href, window.location.href);
      if (url.origin !== window.location.origin || url.pathname !== window.location.pathname) return;
      window.requestAnimationFrame(() => apply(url.hash));
    };

    const frame = window.requestAnimationFrame(applyHash);
    window.addEventListener('hashchange', applyHash);
    document.addEventListener('click', onClick);

    return () => {
      window.cancelAnimationFrame(frame);
      window.removeEventListener('hashchange', applyHash);
      document.removeEventListener('click', onClick);
    };
  }, []);

  return (
    <div className="space-y-3" data-tour="board">
      {/* The wire: the board as one line that crawls past. It is the shape this page can
          afford - a strip across the window - and it reads the same rows the profile
          threads read, so a post or a reply looks like a comment looks. A pinned post leads
          it, which is how the announcement is seen without anybody opening it - and with
          nothing pinned it is not drawn at all (./NewsTicker.tsx). */}
      <NewsTicker />

      {/* The moderators' panel: what is pinned, by whom, and for how much longer. Drawn for
          the house account alone - everybody else sees the pins themselves. */}
      <ForumPinPanel />

      {/* The board's one row of controls: how it is read, what it is narrowed to, and the one main key.
          Everything else the board used to say above its first post - its own title, the counts, who
          is posting, how to pick tags - went, or moved into the two panels and the tips
          (SPEC-efficiency.md), so that on a phone the first post is on the first screen. The row wraps
          at phone width; `ml-auto` keeps `+ NEW POST` at the right end of whichever line it lands on. */}
      <div ref={controlsRef} className="relative flex flex-wrap items-center gap-2 text-label text-ink">
        {/* How the board is read: four tabs, and the one you are standing on is pressed in (`PLATE_PRESSED`), which is
            the same way every other switch on the site says "on". Exactly one is lit (Luke's 1A). Marked for the top
            bar's undo arrows, as MEDIA's VIEW is (app/lib/ui/undo-trail.ts): a tab only changes what is shown. Four tabs
            are wider than a phone: a whole key goes to the next line, its words never broken (R1130-62). */}
        <span role="group" aria-label="Board view" className="flex flex-wrap items-center gap-1" data-undo-picks="VIEW">
          {VIEWS.map((option) => (
            <button
              key={option.value}
              type="button"
              onClick={() => handleView(option.value)}
              aria-pressed={view === option.value}
              title={option.title}
              {...explainFrom(VIEW_WORDS[option.value])}
              className={`${view === option.value ? PLATE_PRESSED : PLATE} whitespace-nowrap`}
              // A steady name up to the full stop: the undo arrows know a key by it (app/lib/ui/undo-trail.ts `pickName`),
              // so the count changing as posts are read is not taken for a change of tab.
              aria-label={`${option.value.toUpperCase()}${option.value === 'feed' && newOnFeed !== '' ? `. ${newOnFeed}` : ''}`}
              {...(option.value === 'feed' && newOnFeed !== '' ? { 'data-new': newOnFeed } : {})}
            >
              {option.value === 'feed' && newOnFeed !== '' ? `[ FEED · ${newOnFeed} ]` : option.label}
            </button>
          ))}
        </span>

        <button
          type="button"
          ref={tagsKeyRef}
          onClick={() => toggleMenu('tags')}
          aria-expanded={menu === 'tags'}
          aria-controls="board-tags-panel"
          title="Tags, and where posts come from"
          className={PLATE}
          {...explain(
            'Opens the panel of tags and where posts come from, to narrow the board to what you pick.',
            'The number on it counts the filters switched on now. A second press folds the panel away.',
          )}
        >
          {`[ FILTER${filtersOn > 0 ? ` · ${filtersOn}` : ''} ${menu === 'tags' ? '▴' : '▾'} ]`}
        </button>

        {/* What the board is narrowed to (Luke's 10A: the source used to hide under SORT). Tag inclusion: one ranked
            list, most used first, with the whole index - and the board's music - one key away (./TagWindow.tsx). The
            ranking is the only order offered: what a board's tags are *for* is telling you what is on it, and that is a
            count. Under it, where posts come from. */}
        {menu === 'tags' ? (
          <div id="board-tags-panel" className={MENU_PANEL} data-escape-first>
            {setAside ? <p className="mb-2 text-label font-bold text-ink">TAGS AND SOURCES DON&apos;T APPLY TO {setAsideName}.</p> : null}
            {/* The wall scrolls inside the panel, so a hundred chips never make the panel taller
                than the screen it opened on. */}
            <div className="flex max-h-72 flex-wrap gap-x-3 gap-y-0.75 overflow-y-auto" data-undo-picks="TAGS">
              {forum.tagVocabulary.map((option) => {
                const tag = makeUserTag(option.label, option.colour);
                const active = tagFilters.includes(option.key);

                return (
                  <button
                    key={option.key}
                    type="button"
                    onClick={() => toggleTagFilter(option.key)}
                    aria-pressed={active}
                    {...explain(
                      active
                        ? 'Takes this tag off the filter: the board is no longer narrowed by it.'
                        : 'Adds this tag to the filter, so the board shows only posts carrying it.',
                      'The number beside a tag is how many posts carry it. With several picked, MATCH says whether a post needs any of them or all.',
                    )}
                    className={`inline-flex cursor-pointer items-center gap-0.75 px-1 font-bold max-sm:min-h-tap max-sm:px-2 max-sm:text-sm ${
                      active ? 'bg-ena text-ink-bar' : 'text-ink hover:underline'
                    }`}
                  >
                    <TagMark colour={tagMarkColour(tag)} compact />
                    {option.key}
                    {option.count > 0 ? (
                      <span className={active ? 'text-ink' : 'text-ink'}>({option.count})</span>
                    ) : null}
                  </button>
                );
              })}
            </div>

            <div className="mt-2 flex flex-wrap items-center gap-2 font-bold">
              <button
                type="button"
                onClick={openTagIndex}
                className={PLATE}
                {...explain(
                  'Opens the whole tag index in a window of its own, and folds this panel away.',
                  "Every tag on the board and the board's music filter, setting the same filter as this panel.",
                )}
              >
                [ TAG INDEX... ]
              </button>

              {/* How picked tags combine, and the way to drop them all: only worth saying once
                  something is picked. */}
              {tagFilters.length === 0 ? null : (
                <>
                  <span>MATCH:</span>
                  <label className="flex items-center gap-1">
                    <input
                      type="radio"
                      name="tag-match"
                      value="any"
                      checked={tagMatchMode === 'any'}
                      onChange={() => chooseMatchMode('any')}
                    />
                    ANY
                  </label>
                  <label className="flex items-center gap-1">
                    <input
                      type="radio"
                      name="tag-match"
                      value="all"
                      checked={tagMatchMode === 'all'}
                      onChange={() => chooseMatchMode('all')}
                    />
                    ALL
                  </label>

                  <button
                    type="button"
                    onClick={clearTagFilters}
                    className={PLATE}
                    {...explain('Takes every picked tag off the filter at once.', 'The source and the other filters stay as they are.')}
                  >
                    [ CLEAR TAGS ]
                  </button>
                </>
              )}
            </div>

            <div className="mt-3 max-w-md">
              <label htmlFor="forum-source-filter" className="block text-label font-bold text-ink">
                FILTER SOURCE:
              </label>
              <select
                id="forum-source-filter"
                value={sourceFilter}
                disabled={setAside}
                onChange={(event) => {
                  setSourceFilter(event.target.value as SourceFilter);
                  setPage(1);
                }}
                className="mt-1 w-full frame bg-paper p-2 font-mono text-prose text-ink outline-none focus:bg-sun-pale focus:outline-2 focus:outline-offset-1 focus:outline-dotted focus:outline-focus-ring"
              >
                {SOURCE_FILTERS.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </div>
            {/* HIDE MADE was here (SPEC-forum-v3.md, M3A); MADE rows are the ACTIVITY tab's now (R1130-62). */}
          </div>
        ) : null}

        <button
          type="button"
          ref={controlsKeyRef}
          onClick={() => toggleMenu('controls')}
          aria-expanded={menu === 'controls'}
          aria-controls="board-controls-panel"
          className={PLATE}
          {...explain(
            'Opens the sort: the order the posts are in, and for TOP, over what time frame.',
            'A second press folds it away. Filing a new post switches the sort to NEW, so the post is in view.',
          )}
        >
          {`[ SORT: ${sortKeyLabel} ${menu === 'controls' ? '▴' : '▾'} ]`}
        </button>

        {/* The sort and its time frame, nothing else (Luke's 10A): folded away by default, because the posts themselves
            are the practical information on this page. */}
        {menu === 'controls' ? (
          <div id="board-controls-panel" className={`${MENU_PANEL} grid gap-3 sm:grid-cols-2`} data-escape-first>
            <div className="flex flex-wrap gap-x-6 gap-y-3">
              {/* The sorts (./board-sort.ts). BY TAG only while tags are picked: it ranks by them. */}
              <fieldset>
                <legend className="px-1 text-label font-bold text-ink">SORT THREADS</legend>
                {BOARD_SORTS.filter((option) => option.value !== 'tags' || tagFilters.length > 0).map((option) => (
                  <label key={option.value} className="mt-1 flex items-center gap-2 text-label font-bold text-ink max-sm:min-h-tap">
                    <input
                      type="radio"
                      name="forum-sort"
                      value={option.value}
                      checked={shownSort === option.value}
                      onChange={() => chooseSort({ sort: option.value, frame: topFrame })}
                    />
                    {option.label}
                  </label>
                ))}
              </fieldset>

              {/* TOP's time frame, Reddit's list; no other sort has one. */}
              {shownSort === 'top' ? (
                <fieldset>
                  <legend className="px-1 text-label font-bold text-ink">TIME FRAME</legend>
                  {TOP_FRAMES.map((option) => (
                    <label key={option.value} className="mt-1 flex items-center gap-2 text-label font-bold text-ink max-sm:min-h-tap">
                      <input
                        type="radio"
                        name="forum-top-frame"
                        value={option.value}
                        checked={topFrame === option.value}
                        onChange={() => chooseSort({ sort: 'top', frame: option.value })}
                      />
                      {option.label}
                    </label>
                  ))}
                </fieldset>
              ) : null}
            </div>

            {/* The mock store's housekeeping: never drawn on the live board. */}
            {forum.source === 'mock' ? (
              <div>
                <button
                  type="button"
                  onClick={handleReset}
                  className={PLATE}
                  {...explain(
                    "Deletes the posts kept in this browser's test board, and closes every open post.",
                    'Drawn only on the test board that runs without the database, never on the live site.',
                    NOTE.undo,
                  )}
                >
                  [ PURGE LOCAL POSTS ]
                </button>
              </div>
            ) : null}
          </div>
        ) : null}

        {/* The search box (./ForumSearchBox.tsx), on the row itself as Discord's is: on a phone it takes a
            line of its own. Its list hangs under it, over the posts. */}
        <ForumSearchBox
          key={searchBoxKey}
          threads={forum.threads}
          directory={directoryNames}
          directoryIds={directoryIds}
          tagVocabulary={forum.tagVocabulary}
          running={search !== null}
          onRun={(next) => {
            setSearch(next);
            setResultsFolded(false);
          }}
          onClear={() => setSearch(null)}
          onFocus={() => setMenu(null)}
        />

        {/* Said only while it is true: a board that has synced says nothing about it. */}
        {/* While the board is the one kept from last time (R1130-65): UPDATING, the coordinator's default 2026-12-01, Luke can reverse. */}
        {forum.ready ? null : forum.fromKept ? <span data-kept-board>UPDATING...</span> : <span>SYNCING...</span>}
        {forum.loadError ? <span className="w-fit bg-bubble-pale px-1 text-label text-ink-bar">{forum.loadError}</span> : null}

        <button
          type="button"
          onClick={() => {
            setMenu(null);
            setComposerOpen(true);
          }}
          aria-haspopup="dialog"
          aria-expanded={composerOpen}
          className={`${PLATE_MAIN} ml-auto`}
          data-main-key
          {...explain(
            'Opens the form for writing a new post: a title, the words, tags, a picture or a track.',
            'Once it is filed, the board goes to the feed sorted by NEW with its filters cleared, so your post is in view.',
          )}
        >
          + NEW POST
        </button>
      </div>

      {/* What the board is narrowed to, after the row: each picked tag as a key that drops it, and the
          music filters the tag index can set. Drawn only while something is picked. */}
      {tagFilters.length === 0 && !musicOnly && musicTagKeys.length === 0 ? null : (
        <div className={`flex flex-wrap items-center gap-2 text-label font-bold ${setAside ? 'text-ink-quiet' : 'text-ink'}`} data-tag-chips={setAside ? 'set-aside' : 'on'}>
          {tagFilters.map((key) => {
            const label =
              forum.tagVocabulary.find((option) => option.key === key)?.label ?? key.toUpperCase();

            return (
              <button
                key={key}
                type="button"
                onClick={() => toggleTagFilter(key)}
                className={setAside ? `${PLATE} [--key-ink:var(--color-ink-quiet)]` : PLATE}
                {...explain(
                  'Takes this tag off the filter, widening the board again.',
                  'On STREAMS and ACTIVITY the picked tags are greyed: kept, and set aside until FEED or GALLERY.',
                )}
              >
                [ {label} × ]
              </button>
            );
          })}

          {/* On STREAMS and ACTIVITY they are kept, greyed, and apply again on FEED or GALLERY (Luke's 12A). */}
          {setAside ? <span>TAGS DON&apos;T APPLY TO {setAsideName}</span> : null}

          {musicOnly ? (
            <span className="border border-ink-plate bg-ena px-1 text-label font-bold text-ink-bar">MUSIC ONLY</span>
          ) : null}
          {musicTagKeys.length === 0 ? null : (
            <span className="border border-ink-plate bg-bubble-pale px-1 text-label font-bold text-ink-bar">
              {musicTagKeys.length} MUSIC TAG(S)
            </span>
          )}
        </div>
      )}

      {/* The board, and beside it the search's results while a search is showing (./ForumSearchResults.tsx):
          a column when the board has room; otherwise the results cover the board, and pressing a row folds them
          away to show the thread, with [ ◂ RESULTS ] to come back. "Room" is the board's own width, not the
          screen's (the sidebar takes a share): 58.5rem keeps the board at least ~600px beside the 20rem panel,
          what ForumThreadCard's wide (sm:) row needs before its title and extract collide. */}
      <div className="@container">
      <div className={search === null ? '' : '@min-[58.5rem]:grid @min-[58.5rem]:grid-cols-[minmax(0,1fr)_20rem] @min-[58.5rem]:items-start @min-[58.5rem]:gap-4'}>
        <div className={`min-w-0 space-y-3 ${search !== null && !resultsFolded ? '@max-[58.5rem]:hidden' : ''}`}>
          {search !== null && resultsFolded ? (
            // Held at the top of the window while the thread is read, so the next result is one press away.
            <div className="sticky top-0 z-10 bg-paper @min-[58.5rem]:hidden">
              <button
                type="button"
                onClick={() => setResultsFolded(false)}
                className={PLATE}
                {...explain(
                  'Brings the search results back over the board.',
                  'On a narrow window the results fold away while you read a post opened from them.',
                )}
              >
                {`[ ◂ RESULTS (${searchHits.length}) ]`}
              </button>
            </div>
          ) : null}

          {visibleThreads.length === 0 ? (
            <div
              id="forum-thread-list"
              className="text-ink"
            >
              <p className="p-3 text-key font-bold text-ink">
                {!forum.ready ? 'READING THE BOARD...' : forum.threads.length === 0 ? 'THE BOARD IS EMPTY.' : emptyBoard.line}
              </p>
              {/* The keys that clear what emptied it (Luke's 11A). */}
              {forum.ready && forum.threads.length > 0 && emptyBoard.clears.length > 0 ? (
                <p className="flex flex-wrap gap-2 px-3 pb-3 text-label font-bold" data-empty-clears>
                  {emptyBoard.clears.map((clear) => (
                    <button
                      key={clear}
                      type="button"
                      onClick={() => clearForEmpty(clear)}
                      className={PLATE}
                      {...explain(EMPTY_CLEAR_WORDS[clear], 'Offered because it is what is hiding every post right now.')}
                    >
                      {EMPTY_CLEAR_LABELS[clear]}
                    </button>
                  ))}
                </p>
              ) : null}
            </div>
          ) : view === 'gallery' ? (
            /* The wall of pictures. The tiles are the same posts the feed draws, already open - and
               drawn in the same reading state, from the same marks. */
            <ForumGalleryView
              threads={pageThreads}
              onOpen={openFromGallery}
              tagFilter={tagFilters}
              seenByThread={forum.seenByThread}
            />
          ) : (
            <div
              id="forum-thread-list"
              className="text-ink"
            >
              {pageThreads.map((thread) =>
                thread.privateRecord === undefined ? (
                  <ForumThreadCard
                    key={thread.id}
                    thread={thread}
                    isOpen={openThreadIds.includes(thread.id)}
                    tagFilter={tagFilters}
                    onToggle={handleToggle}
                  />
                ) : (
                  <PrivateRecordRow key={thread.id} thread={thread} isOpen={openThreadIds.includes(thread.id)} onToggle={handleToggle} />
                ),
              )}
            </div>
          )}

          {/* The foot: one readout, `[ < ] 1-5 OF 7 [ > ]` - which posts these are, of how many match,
              and the way to either side - with how many posts a page holds just before it. A key per page
              joins it only past five pages, where the arrows stop being a short walk. */}
          {visibleThreads.length === 0 ? null : (
            <nav aria-label="Board pages" className="flex flex-wrap items-center gap-2 text-label font-bold text-ink">
              <label htmlFor="forum-per-page">PER PAGE:</label>
              <select
                id="forum-per-page"
                value={pageSize}
                onChange={(event) => handlePerPageChange(Number(event.target.value))}
                className="cursor-pointer bg-transparent font-bold text-ink outline-none focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-dotted focus-visible:outline-focus-ring max-sm:min-h-tap"
              >
                {(pageSizes.includes(pageSize) ? pageSizes : [...pageSizes, pageSize].sort((a, b) => a - b)).map((size) => (
                  // The select is transparent, and Chrome on Windows paints a transparent popup white under the
                  // ink: each choice carries the paper itself so the list reads in every theme.
                  <option key={size} value={size} className="bg-paper">
                    {size}
                  </option>
                ))}
              </select>

              <button
                type="button"
                onClick={() => goToPage(currentPage - 1)}
                disabled={currentPage === 1}
                aria-label="Previous page"
                className={PLATE}
                {...explain('Goes to the previous page of posts.', 'The board scrolls back to the top of the list. Greyed on the first page.')}
              >
                [ &lt; ]
              </button>

              <span>{`${pageStart + 1}-${pageStart + pageThreads.length} OF ${visibleThreads.length}`}</span>

              <button
                type="button"
                onClick={() => goToPage(currentPage + 1)}
                disabled={currentPage === totalPages}
                aria-label="Next page"
                className={PLATE}
                {...explain('Goes to the next page of posts.', 'The board scrolls back to the top of the list. Greyed on the last page.')}
              >
                [ &gt; ]
              </button>

              {totalPages > NUMBERED_PAGES_AFTER
                ? pageNumbers.map((number) => (
                    <button
                      key={number}
                      type="button"
                      onClick={() => goToPage(number)}
                      aria-current={number === currentPage ? 'page' : undefined}
                      className={number === currentPage ? PLATE_PRESSED : PLATE}
                      {...explain('Goes straight to this page of posts.', 'A key per page shows once there are more than five pages; the pressed one is the page you are on.')}
                    >
                      {`[ ${number} ]`}
                    </button>
                  ))
                : null}
            </nav>
          )}
        </div>

        {search === null ? null : (
          // Held in view while the board scrolls to a result, so the next row is still there to press.
          <div className={`@min-[58.5rem]:sticky @min-[58.5rem]:top-0 @min-[58.5rem]:max-h-[80vh] @min-[58.5rem]:overflow-y-auto ${resultsFolded ? '@max-[58.5rem]:hidden' : ''}`}>
            <ForumSearchResults
              key={formatSearch(search)}
              hits={searchHits}
              terms={search.terms}
              sort={resultSort}
              onSort={setResultSort}
              onOpen={openResult}
              onClose={closeSearch}
            />
          </div>
        )}
      </div>
      </div>

      {/* Composer only appears when asked for */}
      {composerOpen ? (
        <>
          {/* A banned account is told why, and may appeal (SPEC-moderation.md, 10A). */}
          <BannedNotice />
          <NewPostForm onClose={() => setComposerOpen(false)} onCreated={handleCreated} />
        </>
      ) : null}

      {/* The whole tag index, and the board's music, in a window of its own (`[ TAG INDEX... ]` in the
          tag panel). It sets the same filter the panel does - one state, two places to reach it from. */}
      {tagWindowOpen ? (
        <TagWindow
          onClose={() => setTagWindowOpen(false)}
          tagKeys={tagFilters}
          onToggleTag={toggleTagFilter}
          onClearTags={clearTagFilters}
          matchMode={tagMatchMode}
          onMatchMode={chooseMatchMode}
          musicOnly={musicOnly}
          onMusicOnly={handleMusicOnly}
          musicTagKeys={musicTagKeys}
          onToggleMusicTag={toggleMusicTag}
          showing={visibleThreads.length}
          total={forum.threads.length}
        />
      ) : null}
    </div>
  );
}

