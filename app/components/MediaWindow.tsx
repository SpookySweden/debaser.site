'use client';

import Link from 'next/link';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { lazy, Suspense, useEffect, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore, type FormEvent, type KeyboardEvent } from 'react';
import { useCatalogue } from '../lib/media/catalogue';
import { useMediaFeed, type FeedWhy } from '../lib/phone/media/use-media-feed';
import { FIELD_TIGHT, PLATE, PLATE_MAIN } from '../lib/ui/controls';
import { explain } from '../lib/ui/explain';
import { setSiteHidden } from '../lib/ui/site-hidden';
import { growAllowed, previewAllowed } from '../lib/web/hover-preview';
import {
  closeMediaWindow,
  filtersKeyWord,
  filtersOn,
  gridColumns,
  leaveForPage,
  leftForPage,
  MEDIA_WINDOW,
  MEDIA_WINDOW_ID,
  MEDIA_WINDOW_PARAM,
  mediaWindowRequested,
  mediaWindowServerState,
  mediaWindowState,
  moveInGrid,
  openMediaWindow,
  subscribeToMediaWindow,
} from '../lib/web/media-window';
import { loadRelated } from '../lib/web/everywhere-client';
import { MAX_LINK_LENGTH } from '../lib/web/link-shape';
import { requestFor, searchWordsShown, type Shown } from '../lib/web/media-request';
import { shortsVersion, subscribeShorts } from '../lib/web/shorts-client';
import { SITE_SERVER_LABEL, siteFileMatches } from '../lib/web/site-server';
import { comboboxProps, useFilterSuggestions } from '../lib/web/use-filter-suggestions';
import { hiddenShortNow } from '../lib/web/use-hidden-short';
import { useReaderSettings } from '../lib/web/use-reader-settings';
import { useVideoPlaying } from '../lib/web/use-video-playing';
import { moreResultsLabel } from '../lib/web/live-merge';
import { authorsOf, formatWebSearch, hasFilters, parseWebSearch, searchAddress, withFilter, withoutFilters, type FilterKey } from '../lib/web/web-filters';
import type { SortChoice } from '../lib/web/web-sort';
import type { MediaInfo } from '../lib/web/media-titles';
import DidYouMean from './DidYouMean';
import DockWindow from './DockWindow';
import FilterSuggestions from './FilterSuggestions';
import type { WebStreamItem } from '../lib/web/dedupe';
import MediaGridCard from './MediaGridCard';
import FilmSections from './FilmSections';
import MediaParts from './MediaParts';
import { isFilmPart, partAddress, partBox, partOfSource, partWords, type FilmPart, type PartId } from '../lib/web/media-parts';
import MediaWindowLive from './MediaWindowLive';
import StreamArtShelf from './StreamArtShelf';
import { attributesOf, hasAttributes, impossibleWords, MORE_TO_READ, READING_ON, SKIP_PAGES } from '../lib/web/attribute-filters';
import WebCatalogueFinds, { useCatalogueFinds } from './WebCatalogueFinds';
import MediaWatching, { type Watched } from './MediaWatching';
import MediaWindowFilters, { MEDIA_WINDOW_FILTERS_ID } from './MediaWindowFilters';
import MediaWindowYours, { MEDIA_WINDOW_YOURS_ID } from './MediaWindowYours';
import WebSiteFiles from './WebSiteFiles';

/** TITLE (stage 5) draws the MEDIA page's KINO and server rows, read only when a title is pressed. */
const MediaWindowTitle = lazy(() => import('./MediaWindowTitle'));

/** The window starts on MEDIA's own feed whatever the page's address says: it is read from nothing. */
const NO_PARAMS = { get: () => null };
/** The window never writes the page's address: its searches are its own. */
const NO_ADDRESS = () => null;
/** How near the foot of the grid (in pixels of scroll) more cards are read by themselves. */
const FOOT_NEAR = 240;
/** The list of filter values under the window's box (the page's is `web-search-suggestions`, so the two never share an id). */
const SUGGESTIONS_ID = 'media-window-suggestions';

/**
 * THE MEDIA window (R1205-10 stage 1, SPEC-media-window.md; Luke, 2026-12-05: "can we create a new medium sized media tab
 * that will replace it, and have all of the features of the media tab that opens in the main page ... take inspiration from
 * other video sharing platofrms ... the thumbnails and titles can be more prominent without taking over visually"). The
 * dock's MEDIA key opens it over whatever page is up, 760 x 620: one search box, and a grid of big 16:9 pictures, 2 to 4
 * across by width, that loads more by itself at its foot. It replaced the small window of R1202-12 (playing now, your
 * playlists, the newest finds).
 *
 * Its list is MEDIA's own: the page's search, live merge and ranked default feed, through the phone's hook (`useMediaFeed`,
 * itself the page's hooks), with the address left alone.
 */
export default function MediaWindow() {
  const state = useSyncExternalStore(subscribeToMediaWindow, mediaWindowState, mediaWindowServerState);
  const search = useSearchParams();
  const pathname = usePathname();
  const router = useRouter();
  const asked = search.toString();

  useEffect(() => {
    if (mediaWindowRequested(asked)) openMediaWindow();
  }, [asked]);

  // However it was shut, `?mediawin=1` is spent with it (the FORUM window's way); the page's own address stays.
  const wasOpen = useRef(false);
  useEffect(() => {
    if (state.open) {
      wasOpen.current = true;
      return;
    }
    if (!wasOpen.current) return;
    wasOpen.current = false;
    // The window shut to move the page (OPEN IN OS, OPEN ON THE MEDIA PAGE): a replace now would land after that move and undo it.
    if (leftForPage()) return;
    if (!mediaWindowRequested(asked)) return;
    const rest = new URLSearchParams(asked);
    rest.delete(MEDIA_WINDOW_PARAM);
    const left = rest.toString();
    router.replace(left.length === 0 ? pathname : `${pathname}?${left}`);
  }, [state.open, asked, pathname, router]);

  if (!state.open) return null;

  return (
    <DockWindow
      title="MEDIA"
      id={MEDIA_WINDOW_ID}
      onClose={closeMediaWindow}
      defaultSize={MEDIA_WINDOW.size}
      minSize={MEDIA_WINDOW.min}
      maximisable
      aboveBottomBar
      status="MEDIA's search and feed as big pictures. Rest on one to see it move; press it to play"
    >
      <MediaWindowBody />
    </DockWindow>
  );
}

/** The window's inside. `width`: what to draw before the body is first measured (a server render, `check-media-window-render`). */
export function MediaWindowBody({ width: before = 0 }: { width?: number }) {
  const feed = useMediaFeed(NO_PARAMS, { address: NO_ADDRESS });
  const settings = useReaderSettings();
  const canGrow = growAllowed(settings);
  // No preview while a video plays anywhere: in your room, floating, or on a room's own stage (stage 6; coordinator-1206's GO, (1)).
  const videoPlaying = useVideoPlaying();
  const canPreview = previewAllowed(settings) && !videoPlaying;

  const root = useRef<HTMLDivElement>(null);
  const scroller = useRef<HTMLDivElement>(null);
  const foot = useRef<HTMLDivElement>(null);
  const field = useRef<HTMLInputElement>(null);
  const grid = useRef<HTMLUListElement>(null);
  /** The card the keyboard was last on, for ESC out of the search box. */
  const lastCard = useRef<string | null>(null);
  const [width, setWidth] = useState(before);
  useLayoutEffect(() => {
    const element = root.current;
    if (element === null) return;
    const observer = new ResizeObserver(() => setWidth(element.clientWidth));
    observer.observe(element);
    return () => observer.disconnect();
  }, []);
  const columns = gridColumns(width);
  // The words the box last searched, for OPEN IN OS ('' = the feed).
  const [ran, setRan] = useState('');

  // A Short YouTube has confirmed draws nothing (use-hidden-short.ts); left out here, so every card's place in the grid
  // (its column, the edge it grows from, the arrows) counts only the cards drawn. Re-read as YouTube answers.
  useSyncExternalStore(subscribeShorts, shortsVersion, () => 0);
  const rows = feed.rows.filter(({ item }) => !hiddenShortNow(item));
  // Emptied by LENGTH, DATE or LICENCE: the search has read on by itself already, so only the key asks further.
  const canLoad = (feed.moreKey === 'feed' || feed.moreKey === 'list') && !feed.emptied;
  const { more, busy, shown: searched } = feed;
  /** Under those filters, pages the foot has asked for in a row that added no card: it stops at `SKIP_PAGES`. */
  const dry = useRef<{ of: unknown; cards: number; times: number }>({ of: null, cards: 0, times: 0 });
  const filtered = searched.kind !== 'link' && hasAttributes(searched.filters);

  // More cards load by themselves when the foot of the grid comes near; LOAD MORE stays for a browser that never says so.
  useEffect(() => {
    const target = foot.current;
    const area = scroller.current;
    if (target === null || area === null || !canLoad || busy) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (!entries.some((entry) => entry.isIntersecting)) return;
        if (filtered) {
          const same = dry.current.of === searched && dry.current.cards === rows.length;
          if (same && dry.current.times >= SKIP_PAGES) return;
          dry.current = { of: searched, cards: rows.length, times: same ? dry.current.times + 1 : 1 };
        }
        more();
      },
      { root: area, rootMargin: `0px 0px ${FOOT_NEAR}px 0px` },
    );
    observer.observe(target);
    return () => observer.disconnect();
  }, [canLoad, busy, more, rows.length, filtered, searched]);

  // WATCHING (stage 2): what a press put on in your room. The grid stays drawn underneath, hidden, so BACK finds it as it was.
  const [watched, setWatched] = useState<Watched | null>(null);
  /** Where the grid was when WATCHING, TITLE or STREAM ART opened: its scroll and the card pressed (none: STREAM ART, whose BACK goes to FILTERS), for BACK. */
  const leftGrid = useRef<{ scroll: number; card: string | null } | null>(null);
  /** Set by BACK, spent once the grid is drawn again. */
  const returning = useRef(false);
  const watch = (item: WebStreamItem, why?: FeedWhy) => {
    // A card pressed on WATCHING itself (RELATED) leaves the way back to the grid as it was.
    if (watched === null && titled === null) leftGrid.current = { scroll: scroller.current?.scrollTop ?? 0, card: item.id };
    setTitled(null);
    setWatched({ item, why });
  };
  const backToGrid = () => {
    returning.current = true;
    setWatched(null);
    setTitled(null);
    setArt(false);
  };
  // TITLE (stage 5): a KINO title or a server's title, its page row whole in WATCHING's place; the grid waits underneath.
  const [titled, setTitled] = useState<(WebStreamItem & { media: MediaInfo }) | null>(null);
  const openTitle = (item: WebStreamItem) => {
    if (item.media === undefined) return;
    leftGrid.current = { scroll: scroller.current?.scrollTop ?? 0, card: item.id };
    setTitled({ ...item, media: item.media });
  };
  // STREAM ART (stage 5): the drawings people kept from their rooms, in the grid's place, from FILTERS' ALSO row.
  const [art, setArt] = useState(false);
  const openArt = () => {
    if (!art) leftGrid.current = { scroll: scroller.current?.scrollTop ?? 0, card: null };
    setFiltersOpen(false);
    setYoursOpen(false);
    setWatched(null);
    setTitled(null);
    setArt(true);
  };

  // MOVIES or SHOWS (media-parts.ts): each source under its own heading, in the grid's place, and the words searched within it.
  const [films, setFilms] = useState<FilmPart | null>(null);
  const [filmWords, setFilmWords] = useState('');
  /** A new search from anywhere in the window (the box, a filter key, a suggestion, DID YOU MEAN): a new grid, from its top, even from WATCHING. */
  const fresh = (box: string) => {
    setRan(box.trim());
    setFilms(null);
    setWatched(null);
    setTitled(null);
    setArt(false);
    setYoursOpen(false);
    leftGrid.current = null;
    scroller.current?.scrollTo(0, 0);
  };
  const runSearch = (box: string) => {
    const typed = box.trim();
    fresh(typed);
    feed.restart(typed);
  };
  /** SEARCH within MOVIES or SHOWS while one is on. */
  const onSearch = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (films === null) runSearch(feed.draft);
    else showFilms(films, partWords(feed.draft));
  };
  /** A box a key made (a filter, DID YOU MEAN): written in and searched, unless it is what already shows (the page's `applyBox`). */
  const searchBox = (next: string) => {
    // A key already on (the same search showing) runs nothing, so it leaves the grid, its scroll and WATCHING as they are.
    if (JSON.stringify(requestFor(next)) !== JSON.stringify(feed.shown)) fresh(next);
    feed.applyBox(next);
  };

  /** MOVIES or SHOWS, from the top, the box keeping the words alone. */
  const showFilms = (part: FilmPart, words: string) => {
    setFilms(part);
    setFilmWords(words);
    feed.setDraft(words);
    setWatched(null);
    setTitled(null);
    setArt(false);
    setYoursOpen(false);
    leftGrid.current = null;
    scroller.current?.scrollTo(0, 0);
  };

  // FILTERS (stage 3): one key beside SEARCH that says how many are on, folding open the page's filter rows under the box.
  const [filtersOpen, setFiltersOpen] = useState(false);
  const filtersKey = useRef<HTMLButtonElement>(null);
  // YOURS (stage 4): one key beside FILTERS; the two take turns, one fold at a time.
  const [yoursOpen, setYoursOpen] = useState(false);
  const yoursKey = useRef<HTMLButtonElement>(null);
  const shutYours = () => {
    setYoursOpen(false);
    yoursKey.current?.focus({ preventScroll: true });
  };
  const boxSearch = parseWebSearch(feed.draft);
  const onPick = (key: FilterKey, value: string) => searchBox(withFilter(feed.draft, key, value));
  const onSort = (choice: SortChoice) => onPick('sort', choice.sort === 'date' ? (choice.dir === 'asc' ? 'oldest' : 'newest') : choice.sort);

  // Filter values offered as they are typed (`in:you` offers YOUTUBE; `from:` the creators on screen): the page's own list.
  const suggest = useFilterSuggestions({
    draft: feed.draft,
    setDraft: feed.setDraft,
    creators: () => rows.flatMap(({ item }) => (item.creator ? [item.creator] : [])),
    onSearch: runSearch,
    focus: () => field.current?.focus(),
  });

  // DID YOU MEAN: the platforms' better spelling for the search shown (`/api/web/related`); a late answer for an older search is dropped.
  const shown = feed.shown;
  const relatedAsk = shown.kind === 'search' && shown.query !== '' && !shown.picked ? `${shown.filters.source === 'kino' ? 'kino' : 'all'}:${shown.query}` : null;
  const [related, setRelated] = useState<{ ask: string; suggestion: string | null } | null>(null);
  useEffect(() => {
    if (relatedAsk === null) return;
    let current = true;
    const at = relatedAsk.indexOf(':');
    void loadRelated(relatedAsk.slice(at + 1), relatedAsk.slice(0, at) === 'kino').then((answer) => {
      if (current) setRelated({ ask: relatedAsk, suggestion: answer.suggestion });
    });
    return () => {
      current = false;
    };
  }, [relatedAsk]);
  const suggestion = related !== null && related.ask === relatedAsk ? related.suggestion : null;

  // DEBASER.SITE first: the site's own files a search finds, from the catalogue the whole site shares (the page's way).
  const catalogue = useCatalogue();
  const siteFiles = useMemo(() => siteFilesFor(shown, catalogue.entries), [shown, catalogue.entries]);
  // ...unless they come after this search's cards are up (the catalogue answered late): then they wait in the heading's row as
  // DID YOU MEAN does, moving no card, and show first when pressed (stage 6; coordinator-1206's GO, (5)). A new search empties the
  // cards as it starts, so files in hand by then are placed first, as before.
  const siteKey = shown.kind === 'search' ? searchAddress({ ...shown.filters, text: shown.query }) : '';
  const [sitePlaced, setSitePlaced] = useState<{ key: string; first: boolean } | null>(null);
  if (siteFiles.length > 0 && sitePlaced?.key !== siteKey) setSitePlaced({ key: siteKey, first: rows.length === 0 });
  const [siteOpened, setSiteOpened] = useState<string | null>(null);
  // The tagged catalogue's finds, after the results, as the page lists them (WebStream.tsx): a search in English.
  const finds = useCatalogueFinds(shown.kind === 'search' && (shown.filters.lang ?? 'en') === 'en' ? { query: shown.query, source: shown.filters.source, type: shown.filters.type, authors: authorsOf(shown.filters), attributes: attributesOf(shown.filters) } : null);
  const resultIds = useMemo(() => new Set(rows.map(({ item }) => item.id)), [rows]);
  // This site's live rooms first, where the page draws its own (WebStream.tsx): under a search or LIVE ONLY, every source, video or any kind, no from:.
  const liveRooms = (shown.kind === 'search' || (shown.kind === 'stream' && shown.filters.live === true)) && shown.filters.source === 'all' && (shown.filters.type === 'all' || shown.filters.type === 'video') && authorsOf(shown.filters).length === 0;

  /** `keepScroll`: BACK, which has put the scroll back itself; otherwise the card is brought into view as it is focused. */
  const focusCard = (id: string | null, keepScroll = false) => {
    // MOVIES and SHOWS: their posters and cards are not the grid's.
    const where = films === null ? grid.current : scroller.current;
    const keys = [...(where?.querySelectorAll<HTMLElement>('[data-media-card-title-key], [data-film-tile] button') ?? [])];
    const wanted = id === null ? undefined : keys.find((key) => key.closest('[data-media-card]')?.getAttribute('data-media-card') === id || key.closest('[data-film-tile]')?.getAttribute('data-film-tile') === id);
    (wanted ?? keys[0])?.focus({ preventScroll: keepScroll });
  };

  // BACK: the grid at the scroll it had, the keyboard on the card that was pressed (from STREAM ART, on FILTERS).
  useLayoutEffect(() => {
    if (watched !== null || titled !== null || art || !returning.current) return;
    returning.current = false;
    const left = leftGrid.current;
    leftGrid.current = null;
    if (left === null) return;
    scroller.current?.scrollTo(0, left.scroll);
    if (left.card === null) filtersKey.current?.focus({ preventScroll: true });
    else focusCard(left.card, true);
  }, [watched, titled, art]);

  /** `/` anywhere in the window but a field: to the search box (YouTube's key). */
  const onWindowKey = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key !== '/' || event.altKey || event.ctrlKey || event.metaKey) return;
    const target = event.target;
    if (target instanceof HTMLInputElement || target instanceof HTMLTextAreaElement || (target instanceof HTMLElement && target.isContentEditable)) return;
    event.preventDefault();
    field.current?.focus();
    field.current?.select();
  };

  /** ESC in the search box: back to the cards (the window stays; the box says it keeps ESC, `data-keeps-escape`). */
  const onFieldKey = (event: KeyboardEvent<HTMLInputElement>) => {
    // While the list of filter values shows, its keys are its own (ESC shuts the list first; a second ESC goes to the cards).
    if (suggest.onKeyDown(event)) return;
    if (event.key !== 'Escape') return;
    event.preventDefault();
    focusCard(lastCard.current);
  };

  /** The arrows between cards: left and right one, up and down a row. */
  const onGridKey = (event: KeyboardEvent<HTMLUListElement>) => {
    if (!(event.target instanceof HTMLElement) || event.target.closest('[data-media-card-title-key]') === null) return;
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight' && event.key !== 'ArrowUp' && event.key !== 'ArrowDown') return;
    const keys = [...(grid.current?.querySelectorAll<HTMLElement>('[data-media-card-title-key]') ?? [])];
    const at = keys.indexOf(event.target.closest('[data-media-card-title-key]') as HTMLElement);
    const next = moveInGrid(at, event.key, columns, keys.length);
    if (next === at || next < 0) return;
    event.preventDefault();
    keys[next]?.focus();
  };

  // OPEN IN OS: the page with this part, or this search.
  const osHref = films !== null ? partAddress(films, filmWords) : ran.length > 0 ? searchAddress(parseWebSearch(ran)) : '/media';
  /** ALL: nothing narrows the window. */
  const allOn = films === null && !art && !hasFilters(boxSearch);
  const sourcePart = films === null && !art ? partOfSource(boxSearch.source) : null;
  const partNow: PartId | null = films ?? (allOn ? 'all' : sourcePart === 'all' ? null : sourcePart);
  /** A part's key: that part; pressed again (or ALL), everything. */
  const choosePart = (part: PartId) => {
    setWatched(null);
    setTitled(null);
    setArt(false);
    setYoursOpen(false);
    if (isFilmPart(part) && part !== partNow) {
      showFilms(part, partWords(feed.draft));
      return;
    }
    const next = part === 'all' || part === partNow ? withoutFilters(feed.draft) : partBox(part, feed.draft);
    setFilms(null);
    searchBox(next);
  };
  const searching = feed.shown.kind !== 'stream' && !feed.browsing;
  /** The site's files show first: in hand before the cards, pressed from the heading's row, or with no heading to wait in. */
  const siteShown = !searching || (sitePlaced?.key === siteKey ? sitePlaced.first : rows.length === 0) || siteOpened === siteKey;
  // The heading says what was searched as the page does: the words and the filters in plain words (`searchWordsShown`).
  const heading = shown.kind === 'link' ? 'FROM THE LINK' : shown.kind === 'search' ? `${authorsOf(shown.filters).length > 0 ? '' : 'RESULTS FOR '}${searchWordsShown(shown.query, shown.filters)}` : '';
  const line = feed.empty
    ? feed.failed
      ? (feed.refusal ?? (feed.shown.kind === 'stream' ? 'COULD NOT READ THE STREAM.' : 'COULD NOT SEARCH.'))
      : feed.shown.kind !== 'link' && impossibleWords(feed.shown.filters) !== null
        ? impossibleWords(feed.shown.filters)
      : feed.emptied
        ? feed.busy
          ? READING_ON
          : MORE_TO_READ
      : feed.busy || feed.nextSeed !== null
        ? feed.shown.kind === 'stream' || feed.browsing
          ? 'READING THE STREAM...'
          : 'SEARCHING...'
        : feed.shown.kind === 'link'
          ? 'NOTHING TO PLAY AT THAT LINK.'
          : siteFiles.length > 0
            ? 'NOTHING ELSE FOUND. TRY OTHER WORDS.'
            : 'NOTHING FOUND. TRY OTHER WORDS.'
    : null;

  return (
    <div ref={root} className="flex h-full min-h-0 flex-col gap-2" onKeyDown={onWindowKey} data-media-window>
      <div className="flex flex-wrap items-center gap-1">
        <form onSubmit={onSearch} className="flex min-w-64 flex-1 gap-1" role="search" data-media-window-search data-keeps-escape>
          <div className="relative min-w-0 flex-1">
            <input
              ref={field}
              type="search"
              {...comboboxProps(SUGGESTIONS_ID, suggest.suggestions, suggest.highlight)}
              value={feed.draft}
              onChange={(event) => suggest.typed(event.target.value, event.target.selectionStart ?? event.target.value.length)}
              onSelect={(event) => suggest.setCaret(event.currentTarget.selectionStart ?? 0)}
              onKeyDown={onFieldKey}
              onBlur={suggest.close}
              maxLength={MAX_LINK_LENGTH}
              placeholder="SEARCH MEDIA, OR PASTE A LINK"
              aria-label="Search MEDIA, or paste a link, in this window"
              enterKeyHint="search"
              className={`${FIELD_TIGHT} w-full`}
            />
            <FilterSuggestions id={SUGGESTIONS_ID} filterKey={suggest.active?.key} suggestions={suggest.suggestions} highlight={suggest.highlight} onHighlight={suggest.setHighlight} onChoose={(word) => suggest.choose(word)} />
          </div>
          <button type="submit" className={PLATE_MAIN} {...explain('Searches every MEDIA source, here in the window.', 'Key: / to the box from anywhere in the window, ESC back to the cards. Filter words like in:youtube or type:video narrow it.')}>
            SEARCH
          </button>
        </form>
        <Link
          href={osHref}
          onClick={(event) => {
            // A press that opens a new tab (Ctrl, Cmd, Shift, the middle button) leaves this page and the window as they are.
            if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) return;
            setSiteHidden(false);
            leaveForPage();
            closeMediaWindow();
          }}
          className={PLATE}
          data-media-window-open-in-os
          {...explain('Opens the MEDIA page in the site window, with this search, and shuts this window.', 'For the whole page: filters, rooms, lists, playlists.')}
        >
          OPEN IN OS
        </Link>
        <button
          ref={filtersKey}
          type="button"
          onClick={() => {
            setYoursOpen(false);
            setFiltersOpen((was) => !was);
          }}
          aria-expanded={filtersOpen}
          aria-controls={MEDIA_WINDOW_FILTERS_ID}
          className={filtersOpen ? PLATE_MAIN : PLATE}
          data-media-window-filters-key
          {...explain('Opens the filters: where from, what kind, the order, the language, live only.', 'Each key writes its filter word into the box and searches. The number says how many are on.')}
        >
          {filtersKeyWord(filtersOn(boxSearch))}
        </button>
        <button
          ref={yoursKey}
          type="button"
          onClick={() => {
            setFiltersOpen(false);
            setYoursOpen((was) => !was);
          }}
          aria-expanded={yoursOpen}
          aria-controls={MEDIA_WINDOW_YOURS_ID}
          className={yoursOpen ? PLATE_MAIN : PLATE}
          data-media-window-yours-key
          {...explain('Yours: your queue, Watch Later, playlists, kept pages, history and your YouTube, each one press away.', 'The feed waits underneath as it was. Key: Esc shuts it.')}
        >
          YOURS
        </button>
      </div>
      {/* FILTERS and YOURS take the window's spare height, and have their own choices: the parts stand down while one is open. */}
      {filtersOpen || yoursOpen ? null : <MediaParts on={partNow} onPart={choosePart} compact />}
      <MediaWindowFilters search={boxSearch} open={filtersOpen} onPick={onPick} onSort={onSort} art={art} onArt={openArt} />

      {yoursOpen ? (
        <MediaWindowYours
          columns={columns}
          extraHosts={feed.extraHosts}
          canGrow={canGrow}
          canPreview={canPreview}
          onWatch={(item) => {
            setYoursOpen(false);
            watch(item);
          }}
          onShut={shutYours}
        />
      ) : null}
      {watched !== null && !yoursOpen ? <MediaWatching key={watched.item.id} watched={watched} columns={columns} extraHosts={feed.extraHosts} canGrow={canGrow} onBack={backToGrid} onWatch={watch} /> : null}
      {titled !== null && watched === null && !yoursOpen ? (
        <Suspense fallback={null}>
          <MediaWindowTitle key={titled.id} item={titled} onBack={backToGrid} />
        </Suspense>
      ) : null}
      {art && watched === null && titled === null && !yoursOpen ? <MediaWindowArt onBack={backToGrid} /> : null}
      <div
        ref={scroller}
        hidden={watched !== null || titled !== null || art || yoursOpen}
        // The pointer over the cards is the reader looking: from then on, late answers wait behind MORE RESULTS and nothing
        // shown moves (the SPEC's stage 1), as the MEDIA page does once you scroll or press.
        onPointerMove={() => {
          if (searching && !feed.list.frozen) feed.hold();
        }}
        className="dock-gap-foot min-h-32 flex-1 overflow-y-auto overflow-x-hidden px-1 pb-4"
        data-media-window-scroll
      >
        {films === null ? null : (
          <FilmSections
            part={films}
            words={filmWords}
            cardListClass={`grid gap-x-3 gap-y-4 ${columns === 4 ? 'grid-cols-4' : columns === 3 ? 'grid-cols-3' : 'grid-cols-2'}`}
            tileGridClass={`grid gap-3 ${columns === 4 ? 'grid-cols-6' : columns === 3 ? 'grid-cols-4' : 'grid-cols-3'}`}
            renderCard={(item, index) => (
              <MediaGridCard key={item.id} item={{ ...item, alsoOn: [] } as WebStreamItem} index={index} columns={columns} extraHosts={feed.extraHosts} found canGrow={canGrow} canPreview={canPreview} onWatch={watch} onTitle={openTitle} />
            )}
            onTitle={(item) => openTitle({ ...item, alsoOn: [] } as WebStreamItem)}
          />
        )}
        {/* The feed and the search stay as they were under MOVIES and SHOWS. */}
        <div hidden={films !== null} data-media-window-list>
        {/* What was searched, even when nothing was found (the line under it says so). */}
        {searching ? (
          <div className="flex items-center justify-between gap-2 pb-1">
            <p className="min-w-0 flex-1 truncate text-label text-ink" data-media-window-heading>
              {heading}
            </p>
            {/* DEBASER.SITE come late, in the same kept row: pressed, its files show first. */}
            {siteFiles.length > 0 && !siteShown ? (
              <button
                type="button"
                onClick={() => setSiteOpened(siteKey)}
                className={`${PLATE} shrink-0`}
                data-media-window-site-late
                {...explain(`Shows the site's own files this search found, first.`, 'They came after the cards, so they wait here rather than move what you are looking at.')}
              >
                {`[ ${SITE_SERVER_LABEL} :: ${siteFiles.length} ]`}
              </button>
            ) : null}
            {/* DID YOU MEAN in the heading's row, whose height MORE RESULTS already keeps: arriving late, it moves no card. */}
            {shown.kind === 'search' && suggestion !== null ? (
              <div className="shrink-0">
                <DidYouMean suggestion={suggestion} onTake={(words) => searchBox(formatWebSearch({ ...parseWebSearch(feed.draft), text: words }))} />
              </div>
            ) : null}
            {/* Its box is kept while nothing waits, so the grid never moves down when it shows. */}
            <button
              type="button"
              onClick={feed.showMore}
              disabled={feed.list.held.length === 0}
              aria-hidden={feed.list.held.length === 0 ? true : undefined}
              tabIndex={feed.list.held.length === 0 ? -1 : undefined}
              className={`${PLATE} shrink-0 ${feed.list.held.length === 0 ? 'invisible' : ''}`}
              data-media-window-held
              {...explain('Shows the results that came while you were looking.', 'New ones wait here so the grid never moves under the pointer.')}
            >
              {moreResultsLabel(feed.list, feed.busy) || 'MORE RESULTS'}
            </button>
          </div>
        ) : null}
        {liveRooms ? <MediaWindowLive key={`live:${searchAddress({ ...shown.filters, text: shown.kind === 'search' ? shown.query : '' })}`} query={shown.kind === 'search' ? shown.query : ''} columns={columns} /> : null}
        {shown.kind === 'search' && siteShown ? <WebSiteFiles key={searchAddress({ ...shown.filters, text: shown.query })} matches={siteFiles} /> : null}
        {line !== null ? (
          <p role="status" className="px-1 py-2 text-label text-ink" data-media-window-line>
            {line}
          </p>
        ) : null}
        <p role="status" className="sr-only">
          {feed.announcement}
        </p>
        <ul
          ref={grid}
          onKeyDown={onGridKey}
          onFocus={(event) => {
            const card = event.target.closest('[data-media-card]')?.getAttribute('data-media-card');
            if (card) lastCard.current = card;
          }}
          aria-label={searching ? 'Results' : 'Picked for you'}
          className={`grid gap-x-3 gap-y-4 ${columns === 4 ? 'grid-cols-4' : columns === 3 ? 'grid-cols-3' : 'grid-cols-2'}`}
          data-media-grid
          data-media-grid-columns={columns}
        >
          {rows.map(({ item, why }, index) => (
            <MediaGridCard key={item.id} item={item} index={index} columns={columns} extraHosts={feed.extraHosts} found={feed.liveIds.has(item.id)} why={why} canGrow={canGrow} canPreview={canPreview} onWatch={watch} onTitle={openTitle} />
          ))}
        </ul>
        <div ref={foot} aria-hidden="true" className="h-px" data-media-window-foot />
        {feed.failed && !feed.empty ? (
          <p role="alert" className="px-1 pt-2 text-label text-ink">
            {feed.refusal ?? 'THE NEXT CARDS COULD NOT BE READ.'}
          </p>
        ) : null}
        {feed.moreKey !== null ? (
          <div className="flex justify-center pt-3">
            <button
              type="button"
              onClick={feed.more}
              disabled={feed.busy && feed.moreKey === 'list'}
              className={PLATE}
              data-media-window-more={feed.moreKey}
              {...explain(feed.moreKey === 'retry' ? 'Asks the sources again.' : 'Shows the next cards below these.', 'They also come by themselves as you near the foot.')}
            >
              {feed.busy && feed.moreKey === 'list' ? 'LOADING...' : feed.moreKey === 'retry' ? 'TRY AGAIN' : 'LOAD MORE'}
            </button>
          </div>
        ) : null}
        {shown.kind === 'search' ? (
          <WebCatalogueFinds
            key={`finds:${searchAddress({ ...shown.filters, text: shown.query })}`}
            finds={finds}
            resultIds={resultIds}
            listClass={`grid gap-x-3 gap-y-4 ${columns === 4 ? 'grid-cols-4' : columns === 3 ? 'grid-cols-3' : 'grid-cols-2'}`}
            renderRow={(item) => (
              <MediaGridCard key={item.id} item={{ ...item, alsoOn: [] } as WebStreamItem} index={Math.max(0, finds.rows.findIndex((row) => row.id === item.id))} columns={columns} extraHosts={feed.extraHosts} found canGrow={canGrow} canPreview={canPreview} onWatch={watch} onTitle={openTitle} />
            )}
          />
        ) : null}
        </div>
      </div>
    </div>
  );
}


/**
 * STREAM ART in the grid's place (stage 5; coordinator-1206's GO, (b)): the room drawings shelf the ROOM page shows, whole.
 * BACK or Esc returns to the grid where it was; the next Esc does what it did before (the window's own).
 */
function MediaWindowArt({ onBack }: { onBack: () => void }) {
  const back = useRef<HTMLButtonElement>(null);
  // The keyboard on BACK, so Esc is heard here and never reaches the window (WATCHING's way).
  useEffect(() => {
    back.current?.focus({ preventScroll: true });
  }, []);
  const onKey = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key !== 'Escape' || event.defaultPrevented) return;
    event.preventDefault();
    onBack();
  };
  return (
    <div className="flex min-h-0 flex-1 flex-col" onKeyDown={onKey} data-media-window-art data-keeps-escape>
      <div className="dock-gap-foot min-h-0 flex-1 overflow-y-auto overflow-x-hidden px-1 pb-4">
        <div className="flex flex-wrap items-center gap-2 border border-ink-plate bg-paper px-1 py-1">
          <button ref={back} type="button" onClick={onBack} className={PLATE} data-media-window-art-back {...explain('Back to the grid, where you were.', 'Key: Esc.')}>
            ← BACK
          </button>
          <p className="min-w-0 flex-1 truncate text-label font-strong text-ink">STREAM ART</p>
        </div>
        <div className="pt-1">
          <StreamArtShelf />
        </div>
      </div>
    </div>
  );
}

/** The site's own files a search finds, as the page lists them: a search in English, not LIVE ONLY (WebStream.tsx `siteFiles`). */
function siteFilesFor(shown: Shown, entries: Parameters<typeof siteFileMatches>[0]) {
  if (shown.kind !== 'search' || (shown.filters.lang ?? 'en') !== 'en' || shown.filters.live === true) return [];
  return siteFileMatches(entries, { query: shown.query, filters: shown.filters });
}
