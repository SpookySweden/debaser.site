'use client';

import { useRouter, useSearchParams } from 'next/navigation';
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore, type FormEvent, type KeyboardEvent as ReactKeyboardEvent } from 'react';
import { FIELD_TIGHT, PLATE, PLATE_MAIN } from '../lib/ui/controls';
import type { WebStreamItem } from '../lib/web/dedupe';
import { pickSeed } from '../lib/web/recommend';
import { readTaste } from '../lib/web/taste-store';
import { useYourYouTube } from '../lib/web/use-your-youtube';
import { plainFilters, useRankedFeed } from '../lib/web/use-ranked-feed';
import { assumptionFor, currentAssumption, serverAssumption, setAssumption, subscribeToAssumption } from '../lib/web/feed-assumption';
import { inSection, sectionCounts, type SectionId } from '../lib/web/feed-sections';
import FeedSections from './FeedSections';
import { readingAware, readSource, requestFor, searchWordsShown, sourceLabel, sourcesFor, unsortedFor, type Filters, type Shown, type Source } from '../lib/web/media-request';
import { useMediaSearch, usePicksOrder } from '../lib/web/use-media-search';
import type { FeedLane } from '../lib/web/feed-rank';
import { YOUTUBE_LINK_ON } from '../lib/web/youtube-link';
import WebYouTubeHome from './WebYouTubeHome';
import WatchLaterShelf from './WatchLaterShelf';
import { loadRelated, type LinkOutcome, type ProviderLine, type Related } from '../lib/web/everywhere-client';
import { MAX_LINK_LENGTH } from '../lib/web/link-shape';
import { arrive, EMPTY_LIVE, moreResultsLabel, type LiveList } from '../lib/web/live-merge';
import FeedbackKey from './FeedbackKey';
import { DensityDrawn, KindShapes } from './media-card/card-parts';
import { GRID_HINT_ID, useGridArrows } from './media-card/use-grid-arrows';
import { densityDrawn, densityFrom, NARROW_PX, type MediaDensity } from '../lib/web/media-density';
import { densityNow, setMediaDensity, themeOpeningDensity, useMediaDensity } from '../lib/web/media-density-store';
import { openQueues } from '../lib/audio/queue-window';
import WebDensityKey from './WebDensityKey';
import FilmSections from './FilmSections';
import MediaParts from './MediaParts';
import { filmPartFrom, isFilmPart, partAddress, partBox, partOfSource, partWords, type FilmPart, type PartId } from '../lib/web/media-parts';
import WebTvMode, { WebTvHints } from './web-tv/WebTvMode';
import SplitKey from './SplitKey';
import { splitYear } from '../lib/web/search-intent';
import {
  authorsOf,
  formatWebSearch,
  hasFilters,
  isReadingSource,
  LANGUAGE_OPTIONS,
  languageLabel,
  matchesFilters,
  parseWebSearch,
  searchAddress,
  sortOf,
  SOURCE_OPTIONS,
  sourceGroups,
  boxFromAddress,
  TYPE_OPTIONS,
  withAuthor,
  withFilter,
  withoutAuthor,
  withoutFilters,
  type FilterKey,
  type SourceValue,
  type TypeValue,
  type WebSearch,
} from '../lib/web/web-filters';
import { PLATFORM_LABELS } from '../lib/web/types';
import { ORDER_KEYS, orderLabel, type SortChoice } from '../lib/web/web-sort';
import { explain, NOTE } from '../lib/ui/explain';

/** What each ORDER key does, for its explanation (EXPLAIN, Luke 2026-11-27). Counts decide the order on the server only. */
const ORDER_WORDS: Record<string, string> = {
  'BEST MATCH': 'Puts the results that match your words best first.',
  POPULAR: "Puts what is most watched or played first, by each platform's own popularity order.",
  'NEWEST FIRST': 'Puts the newest results first.',
  'OLDEST FIRST': 'Puts the oldest results first.',
};
/** What each WHAT KIND key keeps, for its explanation. */
const KIND_WORDS: Record<string, string> = {
  all: 'Shows every kind of result: videos, sound, pictures and reading.',
  video: 'Shows only videos.',
  audio: 'Shows only sound: music, podcasts, audiobooks and recordings.',
  image: 'Shows only pictures.',
  text: 'Shows only reading: books, papers, articles and posts.',
};
import { FILTER_KEY, FILTER_KEY_ON, FilterGroup, FilterRow, FOLD_KEY } from './WebFilterFold';
import { badge, countRows, siteFilesSpot, FILTER_GROUPS, GROUP_FOLD_IDS, narrowSources, shutId, type FilterGroupId } from '../lib/web/media-filter-groups';
import { cardsFor, keptVisible, kindOfCard, ORIGINS, originFrom, originHeld, originOffLine, originShown, originUnfit, withOrigin, wordsOf, type Origin, type OriginAsk } from '../lib/web/media-origin';
import { keptPages, keptPagesOnServer, openKeptPagesOf, subscribeToKeptPages } from '../lib/seeing/pages-store';
import { openHistory } from '../lib/history/history-window';
import { useAuth } from './AuthProvider';
import { addressWithView, DEFAULT_VIEW, layoutView, setMediaView, useMediaView, viewFromParam, viewLabel, viewListClass } from '../lib/web/media-view';
import { forgetMedia, keepMedia, keptFor } from '../lib/web/media-keep';
import { pageAddress } from '../lib/web/media-window';
import WebViewKey from './WebViewKey';
import { hiddenKeys, tasteFromHistory } from '../lib/recommender/engine';
import { useHistoryRows } from '../lib/recommender/use-history';
import type { HistoryRow } from '../lib/recommender/types';
import { useCatalogue } from '../lib/media/catalogue';
import { siteFileMatches } from '../lib/web/site-server';
import WebPickedList from './WebPickedList';
import WebShelves, { ShelvesLoading } from './WebShelves';
import WebMediaRow, { isKinoRow, isMediaRow, KinoRow } from './WebMediaRow';
import WebCatalogueFinds, { CatalogueLine, useCatalogueFinds } from './WebCatalogueFinds';
import DidYouMean from './DidYouMean';
import FilterSuggestions from './FilterSuggestions';
import { AdvancedSearch, ReadAsLine, RecentSearches, SearchChips } from './media-search/SearchPieces';
import { forgetAllSearches, forgetSearch, rememberSearch, useRecentSearches } from '../lib/web/recent-searches';
import { useOnline } from '../lib/web/use-online';
import { chipsOf } from '../lib/web/search-panel';
import { attributeWords, attributesOf, hasAttributes, impossibleWords, MORE_TO_READ, READING_ON } from '../lib/web/attribute-filters';
import WebAttributeKeys from './WebAttributeKeys';
import { AskedAttributes } from './media-card/UnknownMark';
import { comboboxProps, useFilterSuggestions } from '../lib/web/use-filter-suggestions';
import KeptPagesLane from './KeptPagesLane';
import { useBrowsed } from './use-browsed';
import type { BrowsedCard } from '../lib/seeing/browsed';
import { keptAddress, type SeenPage } from '../lib/seeing/pages';
import { askToSee } from '../lib/seeing/ask';
import { browserHref } from '../lib/seeing/address';
import type { SentWords } from '../lib/seeing/send-find';
import type { FeedbackItem } from './FeedbackKey';
import { wordsIn } from './ForYouParts';
import WebSiteFiles from './WebSiteFiles';
import WebLiveRooms from './WebLiveRooms';
import StreamArtShelf from './StreamArtShelf';
import type { MediaMarkKind } from './MediaKindMark';
import LoadingCards from './media-card/LoadingCards';
import MediaThumb from './media-card/MediaThumb';
import SiteLane from './media-card/SiteLane';
import { readWebChip, webAsk, webChips, webFrom, withWeb } from './media-card/site-results';
import { useSites } from './media-card/use-sites';
import { noteSettingChanged, subscribeToAccountSettings } from '../lib/settings/settings-bus';
import { WebRow } from './media-card/MediaCard';
import { CREATOR_ONE_LINE, GRID_SLOTS, ROW_LAYOUT, rowTitleId, thumbBox, TITLE_CLASS, TightDot, type FeedWhy } from './media-card/card-parts';

// The row and its DETAILS window live in ./media-card/ now; the other pages still reach them from here.
export { WebRow };
export { WebDetails } from './media-card/WebDetails';

/**
 * WEB: one stream of media from other platforms, newest first (SPEC-web.md).
 *
 * Not grouped and not filtered by source: the platform's name is on every row instead, next to the
 * link. Every address a row uses - page, thumbnail, player, licence - is checked against that
 * platform's allow-list and path shapes again before it is drawn (`rowAddresses`), and every piece of
 * third-party text is a React text node, so nothing a platform sends can become markup.
 *
 * One search field above the stream (search.ts): results keep the same order, paging and LOAD MORE. A
 * work found on several platforms is one row, with the other copies as ALSO ON links (dedupe.ts).
 *
 * One live search (SPEC-web-search.md; Luke, 2026-10-31: "all needs to turn live results ... much faster"):
 * a search asks the saved stream and every live platform at once, each in its own request (everywhere-client.ts),
 * and each one's rows join the list the moment they arrive (live-merge.ts: once each, newest first, and nothing
 * moves under the reader once they scroll). A slow platform is one plain line. A pasted address shows that one
 * item. Live rows look and work like stream rows.
 *
 * SOURCE and TYPE filters (Luke, 2026-10-31), the forum's way: typed in the box (`in:youtube`, `type:audio`,
 * with a suggestion list) or pressed as keys, which write the same words into the box; the address carries
 * them (`?q=&in=&type=`). They decide which sources are asked at all (web-filters.ts `sourcesToAsk`).
 *
 * SORT (SPEC-web-sort.md): BEST MATCH, POPULAR or DATE, and a flip key that turns DATE oldest first; typed `sort:`,
 * carried as `?sort=`. Each source is asked for that order; one that has none is not asked and says so in one line.
 * By date the rows are held back until no source's next page could beat them (live-merge.ts), and LOAD MORE asks
 * the source holding them back; BEST MATCH and POPULAR take one row from each source in turn. Searches only: the
 * plain stream stays newest first.
 *
 * PARTS (Luke, 2026-12-24; media-parts.ts): a row of keys under the search line. YOUTUBE, NEWS, PAPERS and BOOKS are the
 * WHERE FROM filter under a bigger key; MOVIES and SHOWS stand in the list's place, one heading a source (FilmSections.tsx).
 * A part's press adds to the browser's history, so Back goes to the part before.
 *
 * DEBASER.SITE (Luke, 2026-11-03, when WEB became ARCHIVE, now MEDIA): a search also finds the site's own files, the old
 * archive page's (the media catalogue), listed first under that server's name (site-server.ts, WebSiteFiles.tsx).
 * They come from the catalogue already read in this browser, never from the merge above.
 */



const LINK_WORDS: Record<LinkOutcome, string> = {
  found: 'FROM THE LINK',
  unknown: "MEDIA CAN'T PLAY LINKS FROM THERE.",
  'not-found': 'NOTHING TO PLAY AT THAT LINK.',
  'no-answer': "THAT SITE DIDN'T ANSWER. TRY AGAIN.",
};

const SUGGESTIONS_ID = 'web-search-suggestions';

/** WHERE FROM in plain words: `ALL SOURCES`, `YOUTUBE`. */
function sourceInWords(source: SourceValue): string {
  return source === 'all' ? 'ALL SOURCES' : (SOURCE_OPTIONS.find((option) => option.value === source)?.label ?? 'ALL SOURCES');
}

/** WHAT KIND in plain words: `ALL KINDS`, `VIDEO ONLY`. */
function typeInWords(type: TypeValue): string {
  return type === 'all' ? 'ALL KINDS' : `${TYPE_OPTIONS.find((option) => option.value === type)?.label ?? 'ALL KINDS'} ONLY`;
}

/** The filter panel's one plain line: everything chosen, in order (Luke, 2026-11-13: "much clearer"). */
function filtersInWords(search: WebSearch, art: boolean): string {
  if (art) return 'STREAM ART, THE SAVED ROOM CANVASES';
  const authors = authorsOf(search);
  return [
    sourceInWords(search.source),
    typeInWords(search.type),
    ...(authors.length > 0 ? [`FROM ${authors.join(' OR ').toUpperCase()}`] : []),
    ...(search.vibe ? ['MOOD SEARCH ON'] : []),
    ...(search.lang ? [`IN ${languageLabel(search.lang)}`] : []),
    ...(search.live ? ['ON NOW ONLY'] : []),
    ...attributeWords(search),
    orderLabel(sortOf(search)),
  ].join(', ');
}

/** YOUR YOUTUBE's view: twelve at a time, [ MORE ] for twelve more. */
const MINE_STEP = 12;

/** Which filter sections are open, kept in this browser only (a convenience; shut when nothing is kept). */
const FOLDS_KEY = 'debaser.media.filter-folds.v1';
/** PICKS: the plain search, or the site's own picks (SPEC-discover.md, SPEC-recommender.md). */
const PICKS: readonly { value: 'recommended' | 'discover' | null; label: string; line: string }[] = [
  { value: null, label: 'ALL', line: 'EVERYTHING THE SEARCH FINDS.' },
  { value: 'recommended', label: 'RECOMMENDED', line: "WHAT PEOPLE HERE RECOMMEND, THEN WHAT FITS WHAT YOU OPEN, PLAY AND READ." },
  { value: 'discover', label: 'DISCOVER', line: 'ODDER FINDS THAT FIT YOUR DISCOVER SETTINGS.' },
];

const FOLD_IDS = ['media-filters', 'media-view', 'media-order', 'media-options', 'media-filter-picks', 'media-filter-source', 'media-filter-type', 'media-filter-order', 'media-filter-vibe', 'media-filter-creator', 'media-filter-view', ...GROUP_FOLD_IDS];

/**
 * The quick picks at the top of the FILTERS panel (Luke, 2026-11-14: "more optimised"): the commonest choices in one press
 * each. Each sets WHERE FROM and WHAT KIND together, so it is one search, not two.
 */
const QUICK_PICKS: readonly { label: string; name: string; source: SourceValue; type: TypeValue }[] = [
  { label: 'ALL', name: 'everything', source: 'all', type: 'all' },
  { label: 'VIDEO', name: 'videos from every source', source: 'all', type: 'video' },
  { label: 'MUSIC', name: 'music and other sound from every source', source: 'all', type: 'audio' },
  { label: 'BOOKS', name: 'books', source: 'books', type: 'all' },
  { label: 'IMAGES', name: 'pictures from every source', source: 'all', type: 'image' },
];

function readFolds(): ReadonlySet<string> {
  try {
    const kept: unknown = JSON.parse(window.localStorage.getItem(FOLDS_KEY) ?? '[]');
    return new Set(Array.isArray(kept) ? kept.filter((id): id is string => typeof id === 'string' && FOLD_IDS.includes(id)) : []);
  } catch {
    return new Set();
  }
}

function keepFolds(folds: ReadonlySet<string>): void {
  try {
    window.localStorage.setItem(FOLDS_KEY, JSON.stringify([...folds]));
  } catch {
    // Kept for this visit only.
  }
}

/** A view of the reader's own in the list's place: YOUR YOUTUBE or WATCH LATER (`?home=`), or neither. */
type HomeView = false | 'youtube' | 'later';
const homeFrom = (word: string | null): HomeView => (word === 'youtube' || word === 'later' ? word : false);

/** What MEDIA leaves in media-keep.ts when it goes (M14): enough to draw it again as it was, with nothing asked. */
type KeptMedia = {
  art: boolean;
  home: HomeView;
  picked: 'recommended' | 'discover' | null;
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
  related: Related | null;
  firstRoundDone: boolean;
  tried: ReadonlySet<string>;
  mineShown: number;
  /** ORIGIN, so coming back to plain /media brings it back with the search. */
  origin: Origin;
  /** WEB (site-results.ts), the same way. */
  web: boolean;
  /** MOVIES or SHOWS, and the words searched within it. */
  films: FilmPart | null;
  filmWords: string;
};

/** The box the page scrolls in: the nearest parent that scrolls, else the page itself. */
function scrollBox(from: HTMLElement | null): HTMLElement {
  for (let node = from?.parentElement ?? null; node !== null; node = node.parentElement) {
    const overflow = getComputedStyle(node).overflowY;
    if ((overflow === 'auto' || overflow === 'scroll') && node.scrollHeight > node.clientHeight) return node;
  }
  return (document.scrollingElement as HTMLElement | null) ?? document.documentElement;
}

/** The box with its words replaced (a DID YOU MEAN), every filter kept. */
function withWords(box: string, words: string): string {
  return formatWebSearch({ ...parseWebSearch(box), text: words });
}

/** The SORT keys on RECOMMENDED and DISCOVER, read from the box as everywhere (web-sort.ts). */
function pickSortOf(filters: Parameters<typeof sortOf>[0]): 'best' | 'newest' | 'oldest' | 'popular' {
  const { sort, dir } = sortOf(filters);
  return sort === 'popular' ? 'popular' : sort === 'date' ? (dir === 'asc' ? 'oldest' : 'newest') : 'best';
}

export default function WebStream() {
  const params = useSearchParams();
  const router = useRouter();
  // `view=` in the address (MEDIA redesign phase 1): a link opens in that view (an unknown value is ignored), and the view in use is
  // written back beside the search, so the address says how the page looks. Plain /media stays plain while the view is the default.
  const chosenView = useMediaView();
  const askedView = useRef(viewFromParam(params.get('view')));
  // DENSITY the same way (`density=`): plain while it is the stop this theme opens at.
  const chosenDensity = useMediaDensity();
  const askedDensity = useRef(densityFrom(params.get('density')));
  useEffect(() => {
    const asked = askedView.current;
    if (asked !== null) {
      askedView.current = null;
      // Always set: while the page wakes `chosenView` is still the server's GRID, not yet what this browser kept.
      setMediaView(asked);
      return;
    }
    const inAddress = new URLSearchParams(window.location.search);
    if (inAddress.get('view') === chosenView || (!inAddress.has('view') && chosenView === DEFAULT_VIEW)) return;
    window.history.replaceState(window.history.state, '', addressWithView(`${window.location.pathname}${window.location.search}`, chosenView));
  }, [chosenView, params]);
  useEffect(() => {
    const asked = askedDensity.current;
    if (asked !== null) {
      askedDensity.current = null;
      setMediaDensity(asked);
      return;
    }
    // While the page wakes this is still the server's STANDARD, not yet the theme's or his own stop: nothing to write.
    if (chosenDensity !== densityNow()) return;
    const inAddress = new URLSearchParams(window.location.search).get('density');
    if (inAddress === chosenDensity || (inAddress === null && chosenDensity === themeOpeningDensity())) return;
    window.history.replaceState(window.history.state, '', addressWithView(`${window.location.pathname}${window.location.search}`, chosenDensity, 'density'));
  }, [chosenDensity, params]);
  // M14 (Luke's list, 2026-11-14: "retains the way it was when you switch around tabs"): coming back to MEDIA at the address
  // it left, or at plain /media, shows what it showed, at once, with nothing asked (media-keep.ts). Read once, in the browser.
  const [restored] = useState(() => (typeof window === 'undefined' ? null : keptFor<KeptMedia>(params.toString())));
  const back = restored?.state;
  /** MOVIES or SHOWS (`?part=`), and the words searched within it: the list's place is theirs while one is on. */
  const [films, setFilms] = useState<FilmPart | null>(() => (back !== undefined ? back.films : filmPartFrom(params.get('part'))));
  const [filmWords, setFilmWords] = useState(() => (back !== undefined ? back.filmWords : filmPartFrom(params.get('part')) === null ? '' : partWords(params.get('q') ?? '')));
  /** STREAM ART (SPEC-stream-art.md): the saved room canvases instead of the stream (`?art=1`). Any search leaves it. */
  const [art, setArt] = useState(() => back?.art ?? params.get('art') === '1');
  /** YOUR YOUTUBE's own view (Luke, 2026-11-14: "the youtube homepage as header options"), `?home=youtube`, and WATCH LATER's, `?home=later` (SPEC-bring-your-history.md step 2). Any search leaves it. */
  const [home, setHome] = useState<HomeView>(() => back?.home ?? homeFrom(params.get('home')));
  const { user, status: authStatus } = useAuth();
  // RECOMMENDED and DISCOVER (SPEC-discover.md): lists in their own right, blank until the pool is large enough.
  const [picked, setPicked] = useState<'recommended' | 'discover' | null>(() => {
    if (back !== undefined) return back.picked;
    const list = params.get('list');
    return list === 'recommended' || list === 'discover' ? list : null;
  });
  /** ORIGIN (Q19, media-origin.ts): ALL, FROM YOUR BROWSING, KEPT IN BROWSER or MEDIA SOURCES; `origin=` in the address. */
  const [origin, setOrigin] = useState<Origin>(() => (params.get('origin') !== null ? originFrom(params.get('origin')) : (back?.origin ?? 'all')));
  /** WEB (media-card/site-results.ts; Luke, 2026-12-16): the search finds web pages too. Off until pressed; `web=1` in the address. */
  const [web, setWebState] = useState(() => (params.get('web') !== null ? webFrom(params.get('web')) : (back?.web ?? false)));
  /** Goes up with each press of SEARCH or WEB, so a web search that failed is asked again. */
  const [webTurn, setWebTurn] = useState(0);
  const setWeb = (on: boolean) => {
    setWebTurn((turn) => turn + 1);
    setWebState(on);
    window.history.replaceState(window.history.state, '', withWeb(`${window.location.pathname}${window.location.search}`, on));
  };
  /** The text in the SOURCE group's own search box. */
  const [sourceText, setSourceText] = useState('');
  /** "Did you mean" and related topics for the search shown (related.ts), once they arrive. */
  const [related, setRelated] = useState<Related | null>(() => back?.related ?? null);
  /** Every source has answered the search's first page once: only then may a related section load. */
  const [firstRoundDone, setFirstRoundDone] = useState(() => back?.firstRoundDone ?? false);
  /** What this reader has opened in this browser, read once so the list holds still while they look at it. */
  const [savedTaste] = useState(readTaste);
  /**
   * YOUR YOUTUBE (use-your-youtube.ts; Luke, 2026-11-14): the shelf in order (channels the reader still watches, a few new
   * ones, now and then a subscription gone quiet), what it teaches this page's own lists, and the LINK keys' work.
   */
  const youtube = useYourYouTube();
  /** How many of its videos the YOUR YOUTUBE shelf shows: twelve, and twelve more each [ MORE ]. */
  const [mineShown, setMineShown] = useState(() => back?.mineShown ?? MINE_STEP);
  /** The names of the channels that stand, for `subscribedFirst` while a search's rows arrive (read from a ref, so asking never restarts). */
  const subscribed = youtube.standing;

  /** Asks for the search's suggestion and related topics; a new search drops a late answer (`isCurrent`, the search hook's). */
  const askRelated = useCallback((asked: number, what: Shown, isCurrent: (asked: number) => boolean) => {
    // Not for an address either: DID YOU MEAN would hand its words back as ordinary ones, which WEB would then send out.
    if (what.kind !== 'search' || what.query === '' || what.picked || what.address) return;
    void loadRelated(what.query, what.filters.source === 'kino').then((answer) => {
      if (isCurrent(asked)) setRelated(answer);
    });
  }, []);

  // The search and its live merge (use-media-search.ts, shared with the phone's MEDIA screen; R1204-10): the box, what shows,
  // the rows as each source answers, LOAD MORE and the by-date top-up. Back on the page as it was left (M14), it starts as it
  // was and asks nothing. Any new search leaves STREAM ART and YOUR YOUTUBE and drops RELATED, which is asked again beside it.
  const { draft, setDraft, shown, list, pulls, toppedUp, liveIds, cursors, asking, problems, linkOutcome, failed, refusal, announcement, focusId, setFocusId, tried, generation, isCurrent, extraHosts, searching, sortedByDate, busy, emptied, restart: restartSearch, retry, browseWith, loadMore, showMore } = useMediaSearch(params, {
    subscribed,
    initial: back,
    // Opened on MOVIES or SHOWS, the address's words are that part's alone.
    wordless: films !== null,
    onStart: (asked, next, current) => {
      setArt(false);
      setHome(false);
      setFilms(null);
      setRelated(null);
      setFirstRoundDone(false);
      askRelated(asked, next, current);
    },
  });
  // The box says the part's words when the page opens on MOVIES or SHOWS.
  useEffect(() => {
    if (restored === null && films !== null && filmWords !== '') setDraft(filmWords);
    // Once, for what the page opened with.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  // The reader's own FOR YOU history too (SPEC-recommender.md step 3): what they opened, played and read anywhere on the site.
  const history = useHistoryRows();
  const [historyNow] = useState(() => Date.now());
  const notForMe = useMemo(() => hiddenKeys(history ?? []), [history]);
  // The history counts if it is read before the first rows arrive; then it is fixed for the visit, so nothing on screen
  // moves when it comes (NOT FOR ME still takes a row out at once).
  const [historyUsed, setHistoryUsed] = useState<readonly HistoryRow[] | null>(null);
  if (historyUsed === null && (history !== null || list.shown.length > 0)) setHistoryUsed(history ?? []);
  // What their YouTube teaches is where each channel stands (a subscription they no longer watch teaches nothing, a channel
  // they like but never subscribed to counts in full), their topics, and an imported history's words. It is taken once a
  // visit, so a press of the feedback key reshapes the YOUR YOUTUBE shelf but never moves this page's rows.
  const teach = youtube.teach;
  const taste = useMemo(() => teach(tasteFromHistory(historyUsed ?? [], historyNow, savedTaste)), [teach, savedTaste, historyUsed, historyNow]);
  const [openedAt] = useState(() => Date.now());
  /** The site's own files the search finds (DEBASER.SITE), from the catalogue the whole site shares. */
  const catalogue = useCatalogue();
  // The tagged catalogue's rows for this search: their own request, so the outside sites are neither waited on nor slowed.
  const finds = useCatalogueFinds(shown.kind === 'search' && (shown.filters.lang ?? 'en') === 'en' ? { query: shown.query, source: shown.filters.source, type: shown.filters.type, authors: authorsOf(shown.filters), attributes: attributesOf(shown.filters) } : null);
  const siteFiles = useMemo(
    // The site's own files say no language, so they count as English (language.ts `inLanguage`): another LANGUAGE hides them.
    () => (shown.kind === 'search' && (shown.filters.lang ?? 'en') === 'en' ? siteFileMatches(catalogue.entries, { query: shown.query, filters: shown.filters }) : []),
    [catalogue.entries, shown],
  );

  // R1206-13: the site's own files come from a read that can answer after the first rows are drawn. Answered first, they stand at the top,
  // as always; answered late, they stand under the list, so no card is pushed down under the reader's eye. Decided once per search.
  const siteKey = shown.kind === 'search' ? searchAddress({ ...shown.filters, text: shown.query }) : '';
  const [siteSpot, setSiteSpot] = useState<{ key: string; top: boolean | null }>({ key: siteKey, top: null });
  // Decided in an effect, not while drawing (no extra pass of the page): the files are undrawn until they arrive, so nothing shows at the top before it is decided.
  useEffect(() => {
    if (siteSpot.key !== siteKey) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setSiteSpot({ key: siteKey, top: siteFilesSpot(null, catalogue.loading, list.shown.length) });
      return;
    }
    const decided = siteFilesSpot(siteSpot.top, catalogue.loading, list.shown.length);
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (decided !== siteSpot.top) setSiteSpot({ key: siteKey, top: decided });
  }, [siteKey, siteSpot, catalogue.loading, list.shown.length]);
  const siteFilesTop = siteSpot.top !== false;

  /** A box searched. Anything that runs a search leaves RECOMMENDED or DISCOVER, or its results would sit behind the list. */
  const restart = useCallback(
    (box: string) => {
      setWebTurn((turn) => turn + 1);
      setPicked(null);
      restartSearch(box);
    },
    [restartSearch],
  );

  // The first answer: the address's search, or the stream, asked by the search hook; RELATED beside it, here. Back on the page
  // as it was left (M14): nothing is asked; plain /media takes back the address it left at, and the page its scroll.
  const root = useRef<HTMLElement>(null);
  // A narrow window steps the density down to CALM by itself; a stop pressed while it is narrow wins (Luke, 2026-12-16, Q14).
  const [narrow, setNarrow] = useState(false);
  const [pressedNarrow, setPressedNarrow] = useState(false);
  useLayoutEffect(() => {
    const box = root.current;
    if (box === null || typeof ResizeObserver === 'undefined') return;
    const measure = () => {
      // Folded away (no width) is not narrow.
      if (box.clientWidth > 0) setNarrow(box.clientWidth < NARROW_PX);
    };
    // Once before anything is painted: a narrow window never shows the fuller stop first.
    measure();
    const watch = new ResizeObserver(measure);
    watch.observe(box);
    return () => watch.disconnect();
  }, []);
  const density = densityDrawn(chosenDensity, narrow, pressedNarrow);
  const stepped = density !== chosenDensity;
  const pickDensity = (stop: MediaDensity) => {
    if (narrow) setPressedNarrow(true);
    setMediaDensity(stop);
  };
  // SHELVES' rows are GRID lists too: each row one Tab stop, the arrows along it and between rows.
  useGridArrows(root, chosenView === 'grid' || chosenView === 'shelves');
  /** Puts M14's scroll place back again (set by the restore below), for an ORIGIN list that was held back while the browsing read answered. */
  const restorePlace = useRef<(() => void) | null>(null);
  useEffect(() => {
    if (restored !== null) {
      if (params.toString() === '' && restored.address !== '') window.history.replaceState(window.history.state, '', `?${restored.address}`);
      const box = scrollBox(root.current);
      let tries = 0;
      // The router may scroll to the top after the page is drawn: set the place again for a few frames until it holds.
      const put = () => {
        box.scrollTop = restored.scroll;
        tries += 1;
        if (tries < 10) window.requestAnimationFrame(put);
      };
      window.requestAnimationFrame(put);
      restorePlace.current = () => {
        // The box that scrolls is found again: while the list was held the page was one short line and had none (the first `box` is the document).
        let again = 0;
        const putAgain = () => {
          scrollBox(root.current).scrollTop = restored.scroll;
          again += 1;
          if (again < 10) window.requestAnimationFrame(putAgain);
        };
        window.requestAnimationFrame(putAgain);
      };
      // RELATED and DID YOU MEAN had not answered when the page went: asked for again (only they; askRelated skips a non-search).
      if (restored.state.related === null) askRelated(generation.current, restored.state.shown, isCurrent);
      return;
    }
    askRelated(generation.current, shown, isCurrent);
    // Once, for what the page opened with; later searches go through restart.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [askRelated, isCurrent]);

  // M14: what the page shows, kept up to date, and left in media-keep.ts when the page goes (unless a source is still being
  // asked: half a list is not "as it was"). The address and the scroll are read while the page is here.
  const latest = useRef<{ state: KeptMedia; asking: number; address: string; scroll: number } | null>(null);
  useEffect(() => {
    // The MEDIA window's `?mediawin=1` is not the page's: kept, plain /media would take it back after OPEN IN OS (R1202-12).
    const address = window.location.pathname === '/media' ? pageAddress(window.location.search) : (latest.current?.address ?? '');
    latest.current = {
      state: { art, home, picked, draft, shown, list, pulls, toppedUp, liveIds, cursors, problems, linkOutcome, failed, refusal, related, firstRoundDone, tried, mineShown, origin, web, films, filmWords },
      asking: asking.length,
      address,
      scroll: latest.current?.scroll ?? 0,
    };
  });
  useEffect(() => {
    // Any scroll on the page, read from whichever box scrolls now: on a fresh search the list is empty when this starts, so
    // the box can only be known once there is something to scroll (scroll events don't bubble, but a capturing listener hears them).
    const note = () => {
      if (latest.current !== null) latest.current.scroll = scrollBox(root.current).scrollTop;
    };
    document.addEventListener('scroll', note, { capture: true, passive: true });
    return () => {
      document.removeEventListener('scroll', note, { capture: true });
      const last = latest.current;
      if (last !== null && last.asking === 0) keepMedia<KeptMedia>({ address: last.address, at: Date.now(), scroll: last.scroll, state: last.state });
      else forgetMedia();
    };
  }, []);

  // The suggestion list under the box while a filter's value is typed (`in:you|`; for `from:`, the creators on the page),
  // shared with the MEDIA window (use-filter-suggestions.ts, FilterSuggestions.tsx; R1205-10 stage 3). Tab or a click fills
  // the value in; Enter fills it in and searches, so one Enter always searches.
  const suggest = useFilterSuggestions({
    draft,
    setDraft,
    creators: () => list.shown.flatMap((item) => (item.creator ? [item.creator] : [])),
    // A search made from a suggestion is a search made: RECENT keeps it, as it keeps one made with SEARCH.
    onSearch: (box: string) => {
      rememberSearch(box);
      restart(box);
    },
    focus: () => document.getElementById('web-search')?.focus(),
  });

  /** A new entry in the browser's history for a part or its words, so Back returns to what was there. */
  const pushAddress = (address: string) => {
    if (address !== `${window.location.pathname}${window.location.search}`) window.history.pushState(window.history.state, '', address);
  };

  /** A box run from the search line or RECENT: within MOVIES or SHOWS while one is on, else everywhere the box says. */
  const runBox = (box: string) => {
    rememberSearch(box);
    if (films === null) {
      restart(box);
      return;
    }
    const words = partWords(box);
    pushAddress(partAddress(films, words));
    setFilmWords(words);
    setDraft(words);
  };

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    suggest.close();
    runBox(draft);
  };

  // SEARCH, phase 2 (SPEC-media-redesign.md): simple by default, an ADVANCED workspace on a key, the filters as chips, RECENT.
  const [advanced, setAdvanced] = useState(false);
  const recent = useRecentSearches();
  const online = useOnline();
  // `/` anywhere on the page (not while typing in a field) puts the keyboard in the box.
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== '/' || event.ctrlKey || event.metaKey || event.altKey) return;
      const target = event.target as HTMLElement | null;
      if (target !== null && (target.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName))) return;
      event.preventDefault();
      document.getElementById('web-search')?.focus();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, []);
  /** Esc in the box (the suggestion list has already had its turn): the workspace shuts, else the words clear. */
  const boxEscape = (event: ReactKeyboardEvent<HTMLInputElement>) => {
    if (event.key !== 'Escape') return;
    event.preventDefault();
    if (advanced) setAdvanced(false);
    else if (draft !== '') setDraft('');
  };

  /** A SOURCE or TYPE key: the filter is written into the box (so the two never disagree) and the search runs. */
  /** A press that changes nothing (the choice already on, the same search already showing) asks no source again. */
  const alreadyShowing = (box: string) => films === null && !art && !home && picked === null && JSON.stringify(requestFor(box)) === JSON.stringify(shown);

  const pickFilter = (key: FilterKey, value: string) => {
    const next = withFilter(draft, key, value);
    setDraft(next);
    // On RECOMMENDED or DISCOVER the list filters itself from the box: nothing is asked.
    if (picked !== null) return;
    if (!alreadyShowing(next)) restart(next);
  };

  /** A creator's name on a row: everything from them, under the same SOURCE and TYPE (`from:` in the box). */
  const searchCreator = (name: string) => {
    const next = withAuthor(draft, name);
    setDraft(next);
    suggest.close();
    restart(next);
    document.getElementById('web-search')?.focus();
  };

  useEffect(() => {
    if (focusId !== null) document.getElementById(rowTitleId(focusId))?.focus();
  }, [focusId]);

  /** A SORT key or the flip key: the order written into the box (`sort:`), and the search runs again. */
  const pickSort = (choice: SortChoice) => {
    const word = choice.sort === 'date' ? (choice.dir === 'asc' ? 'oldest' : 'newest') : choice.sort;
    // On RECOMMENDED or DISCOVER the list reads the box's order itself, so nothing needs asking again.
    if (picked !== null) {
      setDraft(withFilter(draft, 'sort', word));
      return;
    }
    pickFilter('sort', word);
  };

  /** A box the panel made (a creator dropped): written in and searched, as a filter key does. */
  const applyBox = (next: string) => {
    setDraft(next);
    if (picked !== null) return;
    if (!alreadyShowing(next)) restart(next);
  };

  /** A chip pressed: the box without its filter; WEB's own (and CLEAR ALL) turns WEB off too. */
  const applyChip = (next: string) => {
    const { box, off } = readWebChip(next);
    if (off) setWeb(false);
    applyBox(box);
  };

  /** A quick pick: WHERE FROM and WHAT KIND written into the box together, and one search. PRESETS ALL says "everything", so it takes ORIGIN off too. */
  const pickQuick = (pick: (typeof QUICK_PICKS)[number]) => {
    if (pick.label === 'ALL') {
      setOrigin('all');
      setWeb(false);
    }
    applyBox(formatWebSearch({ ...parseWebSearch(draft), source: pick.source, type: pick.type }));
  };

  /** RESET FILTERS: every filter back to its start, the words kept. STREAM ART is a source, so it goes too. */
  const resetFilters = () => {
    const next = withoutFilters(draft);
    setDraft(next);
    // PICKS is a filter too (Luke, 2026-11-14): RESET goes back to ALL. So is ORIGIN.
    if (picked !== null) setPicked(null);
    setFilms(null);
    setOrigin('all');
    setWeb(false);
    // YOUR YOUTUBE and WATCH LATER stand in the list's place, so ALL leaves them too.
    setHome(false);
    if (art || JSON.stringify(requestFor(next)) !== JSON.stringify(shown)) restart(next);
    else window.history.replaceState(window.history.state, '', withOrigin(searchAddress(parseWebSearch(next)), 'all'));
  };

  /** PICKS (Luke, 2026-11-14: "the reccomended and discover need to also be filters"): ALL, RECOMMENDED or DISCOVER. */
  const choosePicks = (next: 'recommended' | 'discover' | null) => {
    if (films !== null) setFilms(null);
    else if (next === picked && !art && !home) return;
    // RECOMMENDED and DISCOVER are lists of their own: ORIGIN does not stand behind them.
    if (next !== null) setOrigin('all');
    setPicked(next);
    setArt(false);
    setHome(false);
    if (next !== null) {
      window.history.replaceState(window.history.state, '', `?list=${next}`);
      return;
    }
    // Back to ALL: the search under the list is asked again only if the box has changed since it was.
    if (JSON.stringify(requestFor(draft)) !== JSON.stringify(shown)) restart(draft);
    else window.history.replaceState(window.history.state, '', searchAddress(parseWebSearch(draft)));
  };

  /** [ KINO ] at the top: films and shows, the KINO source, out of any other view. */
  const openKino = () => {
    const next = withFilter(draft, 'in', 'kino');
    setDraft(next);
    const leaving = art || home || picked !== null || films !== null;
    setFilms(null);
    setOrigin('all');
    setPicked(null);
    if (leaving || JSON.stringify(requestFor(next)) !== JSON.stringify(shown)) restart(next);
  };

  /** An ORIGIN key: it leaves RECOMMENDED / DISCOVER, YOUR YOUTUBE and STREAM ART (lists of their own) so the key never only lights up over a list it does not apply to. */
  const chooseOrigin = (next: Origin) => {
    const leaving = art || home || picked !== null || films !== null;
    setOrigin(next);
    if (!leaving) return;
    setFilms(null);
    setPicked(null);
    setHome(false);
    setArt(false);
    if (art || JSON.stringify(requestFor(draft)) !== JSON.stringify(shown)) restart(draft);
    else window.history.replaceState(window.history.state, '', withOrigin(searchAddress(parseWebSearch(draft)), next));
  };

  /** [ YOUR YOUTUBE ] and [ WATCH LATER ] at the top: the reader's own, each in a view of its own; pressed again, back to the list. */
  const toggleHome = (which: Exclude<HomeView, false>) => {
    const next: HomeView = home === which ? false : which;
    if (next) setOrigin('all');
    setFilms(null);
    setHome(next);
    setArt(false);
    setPicked(null);
    // KINO is a view of its own too, so it never stays on behind YOUR YOUTUBE (Luke, 2026-11-14): going in takes it out of
    // the box; coming back shows the list the box now says, searching only if that differs from what was shown.
    const box = next && boxFilters.source === 'kino' ? withFilter(draft, 'in', 'all') : draft;
    if (box !== draft) setDraft(box);
    if (!next && JSON.stringify(requestFor(box)) !== JSON.stringify(shown)) {
      restart(box);
      return;
    }
    window.history.replaceState(window.history.state, '', next ? `?home=${next}` : searchAddress(parseWebSearch(box)));
  };

  /** Which filter sections are open: shut on the server's draw, then what this browser kept. */
  const [savedFolds, setFolds] = useState<ReadonlySet<string>>(() => new Set());
  const folds = savedFolds;
  useEffect(() => {
    // Read after the first draw so the server's page and the browser's agree; nothing else sets it on mount.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setFolds(readFolds());
    // Signed in, the account's folds arrive in storage on sign-in (SPEC-forum-v3.md, F2A).
    return subscribeToAccountSettings(() => setFolds(readFolds()));
  }, []);
  const toggleFold = (id: string) => {
    const next = new Set(savedFolds);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    keepFolds(next);
    setFolds(next);
    noteSettingChanged('mediaFolds');
  };

  /** A key behind OPTIONS is drawn while OPTIONS is open, or while its own panel is (Luke, 2026-12-23): an open panel keeps the key that folds it. */
  const optionKeyShown = (panel: string) => folds.has('media-options') || folds.has(panel);

  /** The FILTERS groups: open unless their own fold word is kept. */
  const groupShut = (id: FilterGroupId) => folds.has(shutId(id));

  /** A WHERE FROM key: writes `in:` into the box. While STREAM ART shows, it is the one source key on. */
  const sourceKey = (option: { value: SourceValue; label: string }) => (
    <button
      key={option.value}
      type="button"
      onClick={() => pickFilter('in', option.value)}
      aria-pressed={!art && boxFilters.source === option.value}
      aria-label={`Source: ${option.label}`}
      className={!art && boxFilters.source === option.value ? FILTER_KEY_ON : FILTER_KEY}
      {...explain(option.value === 'all' ? 'Searches every source at once.' : `Searches only ${option.label}.`, `WHERE FROM: which platform or site the results come from. Each filter key just writes a word into the search box (you can type it too), and the search runs again.`)}
    >
      {(() => {
        const number = badgesOn ? badge(option.value === 'all' ? undefined : counts.platform[option.value]) : '';
        return !art && boxFilters.source === option.value ? `${option.value === 'all' ? 'ALL SOURCES' : option.label}${number}` : `[ ${option.value === 'all' ? 'ALL SOURCES' : option.label}${number} ]`;
      })()}
    </button>
  );

  const boxFilters = parseWebSearch(draft);
  /** MOVIES or SHOWS: every other view gives way, and the box keeps the words alone. */
  const openFilms = (part: FilmPart, words: string) => {
    setArt(false);
    setHome(false);
    setPicked(null);
    setOrigin('all');
    setFilms(part);
    setFilmWords(words);
    setDraft(words);
  };
  /** Back to the list, saying what `box` says; searched again only if that is not what it already shows. */
  const openList = (box: string) => {
    setFilms(null);
    setArt(false);
    setHome(false);
    setPicked(null);
    setOrigin('all');
    setDraft(box);
    if (JSON.stringify(requestFor(box)) !== JSON.stringify(shown)) restart(box);
  };
  /** The part in use; null when the list on screen is none of them. */
  const partNow: PartId | null = films ?? (art || home || picked !== null ? null : partOfSource(boxFilters.source));
  /** A part's key: that part; pressed again (or ALL), everything, as `[ ALL ]` always did. */
  const choosePart = (part: PartId) => {
    if (part === 'all' || part === partNow) {
      pushAddress(partAddress('all', partBox('all', draft)));
      resetFilters();
      return;
    }
    pushAddress(partAddress(part, draft));
    if (isFilmPart(part)) openFilms(part, partWords(draft));
    else openList(partBox(part, draft));
  };
  /** Back and Forward: the page follows the address it lands on. */
  const followAddress = () => {
    if (window.location.pathname !== '/media') return;
    const now = new URLSearchParams(window.location.search);
    const part = filmPartFrom(now.get('part'));
    const list = now.get('list');
    if (part !== null) openFilms(part, partWords(now.get('q') ?? ''));
    else if (now.get('art') === '1') {
      openList(boxFromAddress(now));
      setArt(true);
    } else if (homeFrom(now.get('home'))) {
      setFilms(null);
      setArt(false);
      setPicked(null);
      setHome(homeFrom(now.get('home')));
    } else if (list === 'recommended' || list === 'discover') {
      setFilms(null);
      setArt(false);
      setHome(false);
      setPicked(list);
    } else {
      openList(boxFromAddress(now));
      setOrigin(originFrom(now.get('origin')));
    }
  };
  const follow = useRef(followAddress);
  useEffect(() => {
    follow.current = followAddress;
  });
  useEffect(() => {
    const onPop = () => follow.current();
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);
  /** VIEW (media-view.ts): how the lists below are laid out, kept in this browser. */
  const view = useMediaView();
  /** The kind whose cards the reader sent back to the uniform grid (null: none). */
  const [uniformFor, setUniformFor] = useState<string | null>(null);
  const boxSort = sortOf(boxFilters);
  const unsorted = unsortedFor(shown);
  // The plain stream under BEST MATCH, ordered for this reader a page at a time (use-media-search.ts `usePicksOrder`).
  const { picksOrdered, drawn } = usePicksOrder(shown, list.shown, taste, openedAt, notForMe);

  // MEDIA's default feed, version 2 (SPEC-media-feed-v2.md; Luke, 2026-11-17: "All A"): with nothing searched and no
  // filter, every saved row, the reader's YouTube, the reading, the DISCOVER catalogue and people's picks, ranked for this
  // reader (feed-profile.ts, feed-rank.ts) and laid out 12 at a time. A source that answers late joins from the next screen
  // not yet drawn, so nothing on screen moves.
  const mixOn = picksOrdered && shown.kind === 'stream' && plainFilters(shown.filters) && !hasAttributes(shown.filters);
  // DISCOVERY (phase 4): what the feed assumes (BALANCED, LIKE WHAT I PLAY, SOMETHING NEW) and which named section of it is shown.
  // The page draws the keys, so it is the one screen that ranks by the choice (the dock's MEDIA window passes nothing: today's feed).
  const assumption = assumptionFor(true, useSyncExternalStore(subscribeToAssumption, currentAssumption, serverAssumption));
  const [section, setSection] = useState<SectionId>('all');
  const { mixed, feedRows, folded, fromBrowsing, moreFeed, ready: feedReady } = useRankedFeed({
    on: mixOn,
    assumption,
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
  // ORIGIN (Q19): the keys exist only for a signed-in reader whose browser-suggestions switch is on. Pressed, FROM YOUR BROWSING and
  // KEPT IN BROWSER show their cards INSIDE the search or filter on purpose, read by title from the reader's own browsing only.
  const signedIn = user !== null;
  const originOn = originShown(signedIn, fromBrowsing.on);
  const originOff = originOffLine(signedIn, fromBrowsing.on);
  const originNow: Origin = originOn ? origin : 'all';
  /** An ORIGIN page waits for the browsing read: nothing is drawn as ALL first and then replaced. */
  const originWaiting = originHeld(origin, authStatus === 'loading', signedIn, fromBrowsing.on);
  // M14 on the way back to an ORIGIN list: the held page was one short line, so the place put back in the first frames was clamped to the top.
  // Once the hold ends and the list is drawn, put it back again (once).
  useEffect(() => {
    if (originWaiting || restorePlace.current === null || restored === null || restored.state.origin === 'all') return;
    restorePlace.current();
    restorePlace.current = null;
  }, [originWaiting, restored]);
  const keptNow = useSyncExternalStore(subscribeToKeptPages, keptPages, keptPagesOnServer);
  const meId = user?.id ?? null;
  useEffect(() => {
    if (originOn && meId !== null) void openKeptPagesOf(meId);
  }, [originOn, meId]);
  useEffect(() => {
    // The address carries it: written after every search that rewrote the address without it (shareable, one place).
    const now = `${window.location.pathname}${window.location.search}`;
    const next = withOrigin(now, origin);
    if (next !== now) window.history.replaceState(window.history.state, '', next);
  }, [origin, draft, shown, picked, art, home]);
  // WEB in the address the same way, after every search that rewrote it.
  useEffect(() => {
    const now = `${window.location.pathname}${window.location.search}`;
    const next = withWeb(now, web);
    if (next !== now) window.history.replaceState(window.history.state, '', next);
  }, [web, draft, shown, picked, art, home, origin]);
  // What the box asks, for the reader's own cards (media-origin.ts `cardsFor`): the words they typed (never a seed the page picked), the kind and the
  // source chosen. A pasted link has its own one result, so ORIGIN does not apply to it. A creator, a language or ON NOW cannot be answered by a card: none.
  const originApplies = shown.kind !== 'link';
  const originAsk = useMemo((): OriginAsk => {
    if (shown.kind === 'link') return { words: [], type: 'all', source: 'all', creators: 0, lang: false, live: false };
    return {
      words: wordsOf(shown.kind === 'search' && shown.picked !== true ? shown.query : ''),
      type: shown.filters.type,
      source: shown.filters.source,
      creators: authorsOf(shown.filters).length,
      lang: shown.filters.lang !== undefined,
      live: shown.filters.live === true,
    };
  }, [shown]);
  const originUnfitWords = originUnfit(originAsk);
  // Every one of the reader's own rows, not only the newest 18 the feed takes: the key says it searches their browsing.
  // Built only when something shows them: an ORIGIN list, or the ORIGIN keys' numbers (FILTERS open). A plain load of MEDIA builds none (a reader with thousands of rows paid for them on every visit).
  const needOriginCards = originOn && (originNow !== 'all' || folds.has('media-filters'));
  const everyBrowsed = fromBrowsing.every;
  const browsingCards = useMemo(() => (needOriginCards ? cardsFor(everyBrowsed() ?? [], originAsk, (card) => kindOfCard(card.kind)) : []), [needOriginCards, everyBrowsed, originAsk]);
  // Kept pages (keptVisible): anyone's page that is not private, and the reader's own KEEP PAGE pages whether private or not. OWN WEB's automatic pages are left out, as in BROWSER's own KEPT.
  const keptCards = useMemo(() => (needOriginCards ? cardsFor(keptVisible(keptNow, meId), originAsk, () => 'text') : []), [needOriginCards, keptNow, originAsk, meId]);
  /** How many of an ORIGIN list are drawn: 48 to begin with, 48 more at each [ MORE ] (thousands of cards at once crashed the page). Starts again with a new list. */
  const ORIGIN_STEP = 48;
  const originListKey = `${originNow}|${JSON.stringify(originAsk)}`;
  const [originMore, setOriginMore] = useState<{ key: string; n: number }>({ key: '', n: ORIGIN_STEP });
  const originDrawn = originMore.key === originListKey ? originMore.n : ORIGIN_STEP;
  /** The count badges: of the page's own read (list.shown). They are drawn only while that list is the one on the screen (see `badgesOn`). */
  const counts = countRows(list.shown);
  /** No source can give what is asked (a kind no chosen source has, or ON NOW with a kind that is not video); said only once no seed word is still being tried. */
  /** Dates that can match nothing: said in those words, and no seed word is tried. */
  const impossible = shown.kind === 'link' ? null : impossibleWords(shown.filters);
  const nothingOnBase = !art && !home && picked === null && shown.kind !== 'link' && impossible === null && sourcesFor(shown).length === 0;
  const empty = list.shown.length === 0 && list.held.length === 0;
  // By date, only once the first top-up has been decided, so the related sections start below a settled list.
  if (!busy && !firstRoundDone && (!sortedByDate || toppedUp)) setFirstRoundDone(true);

  // Not searched yet and nothing to show: the page asks a live source for something rather than draw an empty list
  // (Luke, 2026-11-04). Only an honest last line once every word has been tried.
  const browsing = !art && (shown.kind === 'stream' || (shown.kind === 'search' && shown.picked === true));
  const browsed = shown.kind === 'link' ? null : shown.filters;
  const nextSeed =
    // A READING kind with nothing in it searches nowhere else for a word: it just says so.
    films === null && browsing && browsed !== null && impossible === null && empty && !emptied && !busy && !failed && !isReadingSource(browsed.source)
      ? pickSeed({ kino: browsed.source === 'kino', kind: browsed.type }, taste, tried, openedAt)
      : null;
  useEffect(() => {
    if (nextSeed === null || browsed === null) return;
    // Starting a fetch is what this effect is for: the list's state moves to "asking" as it does, as `restart` does.
    browseWith(nextSeed, browsed);
    // Runs when the next word changes; the filters are read as they stand then.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [nextSeed]);

  const nothingOn = nothingOnBase && nextSeed === null;
  const kinoOn = films === null && !art && !home && picked === null && boxFilters.source === 'kino';
  /** ALL is on when nothing narrows the page; SHOWING says what does, once something does. */
  const allOn = films === null && !home && !kinoOn && !hasFilters(boxFilters) && !art && picked === null && !web && (originNow === 'all' || !originApplies);
  // MOVIES and SHOWS say what they are in their own key and first line.
  const inUse = films === null && ((!home && (hasFilters(boxFilters) || art || picked !== null || (originNow !== 'all' && originApplies) || web)) || boxFilters.sort !== undefined);

  /**
   * YOUR YOUTUBE's view (Luke, 2026-11-14; WebYouTubeHome.tsx): the reader's YouTube, laid out by VIEW (GRID by choice),
   * with its LINK and IMPORT YOUTUBE HISTORY keys. The rows are this page's own, so each plays, queues and takes the
   * feedback key as it does anywhere; how many show stays here, so MEDIA keeps its place (media-keep.ts).
   */
  const youtubeHome = () => (
    <WebYouTubeHome
      youtube={youtube}
      signedIn={user !== null}
      shown={mineShown}
      onMore={() => setMineShown((shownNow) => shownNow + MINE_STEP)}
      renderRow={(item) => renderRow({ ...item, alsoOn: [] } as WebStreamItem)}
      listClass={viewListClass(view)}
      keyClass={FILTER_KEY}
    />
  );

  const emptyWords = (webFound: boolean): string | null => {
    if (impossible !== null) return impossible;
    if (emptied) return busy ? READING_ON : MORE_TO_READ;
    if (nextSeed !== null || (browsing && busy)) return 'READING MEDIA...';
    if (browsing && browsed !== null && hasAttributes(browsed)) return 'NOTHING HERE MATCHES THOSE FILTERS. TAKE ONE OFF, OR TYPE WORDS TO SEARCH.';
    if (browsing) return 'NOTHING TO SHOW HERE YET. TYPE WORDS TO SEARCH.';
    if (shown.kind === 'link') return busy ? 'READING THE LINK...' : LINK_WORDS[linkOutcome ?? 'no-answer'];
    if (busy) return shown.kind === 'stream' ? 'READING MEDIA...' : null;
    if (shown.kind === 'stream') return null;
    return `NOTHING ${siteFiles.length > 0 || finds.rows.length > 0 || webFound ? 'ELSE ' : ''}MATCHES ${searchWordsShown(shown.query, shown.filters)}.`;
  };
  // MEDIA SOURCES: only the sources' own rows, so none of the reader's browsing is folded in, even in their feed.
  const foldedAll = folded !== null && originNow === 'media' ? folded.filter((entry) => entry.kind === 'feed') : folded;
  const sectionNow = foldedAll === null ? null : sectionCounts(foldedAll);
  const foldedShown = foldedAll === null ? null : inSection(foldedAll, section);
  /** FROM YOUR BROWSING or KEPT IN BROWSER pressed: their cards stand in the results, found by the words searched (originWords). */
  const originList = (originNow === 'browsing' || originNow === 'kept') && originApplies && films === null && !home && !art && picked === null;
  /** The badges count the page's own read, so only while that read is the list on the screen: not the ranked feed, a pick, YOUR YOUTUBE, STREAM ART or an ORIGIN list. */
  const badgesOn = folded === null && films === null && !home && !art && picked === null && !originList;
  // WEB's pages: asked beside MEDIA's own search, only while its results are the list on the screen, and never waited for.
  const webOn = web && films === null && !home && !art && picked === null && !originWaiting && !originList;
  const webNow = webAsk(shown);
  const sites = useSites(webOn ? webNow.words : null, webTurn);
  const sitesFound = sites.answer !== null && 'sites' in sites.answer && sites.answer.sites.length > 0;
  const emptyLine = empty && !failed ? (nothingOn ? 'NOTHING IS TURNED ON.' : emptyWords(sitesFound)) : null;
  const originBlock = () => {
    const wordsLine = shown.kind === 'search' && shown.picked !== true ? ` MATCHING ${searchWordsShown(shown.query, shown.filters)}` : '';
    const label = originNow === 'browsing' ? 'FROM YOUR BROWSING' : 'KEPT IN BROWSER';
    const cards = originNow === 'browsing' ? browsingCards : keptCards;
    const drawn = Math.min(originDrawn, cards.length);
    return (
      <div data-origin-list={originNow} className="flex flex-col gap-1">
        <p role="status" className="text-label font-bold text-ink wrap-anywhere" data-origin-line>
          {originUnfitWords.length > 0 ? `NOTHING ${label}: ${originUnfitWords.join(' AND ')} CANNOT BE ANSWERED FROM YOUR BROWSING.` : cards.length === 0 ? `NOTHING ${label}${wordsLine}.` : `${label}${wordsLine}: ${drawn < cards.length ? `${drawn} SHOWN OF ${cards.length}` : `${cards.length} SHOWN`}.`}
        </p>
        {cards.length === 0 ? (
          <div className="flex flex-wrap items-center gap-1 py-1">
            <button type="button" onClick={() => setOrigin('all')} className={FILTER_KEY} data-origin-all {...explain('Goes back to everything MEDIA finds.', 'Takes the ORIGIN choice off; the words stay.')}>
              [ ALL ORIGINS ]
            </button>
          </div>
        ) : (
          <ul className={viewListClass(view)} aria-label={label}>
            {originNow === 'browsing'
              ? browsingCards.slice(0, drawn).map((card) => <FoldedCard key={`browsed:${card.key}`} card={browsedFold(card, 0, fromBrowsing)} />)
              : keptCards.slice(0, drawn).map((page) => <FoldedCard key={`kept:${page.id}`} card={keptFold(page, 0, (href) => router.push(href))} />)}
          </ul>
        )}
        {drawn < cards.length ? (
          <div className="flex flex-wrap items-center gap-1 py-1">
            <button type="button" onClick={() => setOriginMore({ key: originListKey, n: drawn + ORIGIN_STEP })} className={PLATE_MAIN} data-origin-more {...explain('Shows the next cards of this list.', 'The list is drawn 48 at a time so a long history stays quick.')}>
              {`[ MORE: ${Math.min(ORIGIN_STEP, cards.length - drawn)} OF ${cards.length - drawn} LEFT ]`}
            </button>
          </div>
        ) : null}
      </div>
    );
  };
  /** Only the keys that change what is asked: ON NOW off, every kind, every source. Never one that would put the same box back. */
  const nothingOnKey =
    nothingOn && !(empty && !failed && !busy && shown.kind === 'search' && !browsing) ? (
      <div className="flex flex-wrap items-center gap-1 py-1" data-nothing-on-keys>
        {boxFilters.live === true ? (
          <button type="button" onClick={() => pickFilter('is', 'all')} className={FILTER_KEY} data-nothing-on-live {...explain('Stops asking for only what is on now.', 'Takes is:live out of the search box.')}>
            [ ON NOW OFF ]
          </button>
        ) : null}
        {boxFilters.type !== 'all' ? (
          <button type="button" onClick={() => pickFilter('type', 'all')} className={FILTER_KEY} data-nothing-on-kinds {...explain('Asks for every kind again.', 'Takes type: out of the search box.')}>
            [ ALL KINDS ]
          </button>
        ) : null}
        {boxFilters.source !== 'all' ? (
          <button type="button" onClick={() => pickFilter('in', 'all')} className={FILTER_KEY} data-nothing-on-sources {...explain('Searches every source again.', 'Takes in: out of the search box.')}>
            [ ALL SOURCES ]
          </button>
        ) : null}
      </div>
    ) : null;
  const resultIds = new Set(list.shown.map((item) => item.id));

  /** One row, drawn by the component for its kind: a media server's title, a KINO title, or anything else. */
  const renderRow = (item: WebStreamItem, lane?: FeedLane, feed?: FeedWhy) => (
    // A row the filters on screen cannot be answered by says which it does not know (UnknownMark.tsx).
    <AskedAttributes.Provider key={item.id} value={home || shown.kind === 'link' ? {} : attributesOf(picked !== null && !art ? boxFilters : shown.filters)}>
    {isMediaRow(item) ? (
      // A title from a media server (SPEC-media-servers.md): its SERVER buttons, pickers and player.
      <WebMediaRow key={item.id} item={item} titleId={rowTitleId(item.id)} />
    ) : isKinoRow(item) ? (
      <KinoRow key={item.id} item={item} titleId={rowTitleId(item.id)} />
    ) : (
      <WebRow key={item.id} item={item} extraHosts={extraHosts} found={liveIds.has(item.id)} onCreator={searchCreator} feedLane={lane} feedWhy={feed} />
    )}
    </AskedAttributes.Provider>
  );
  /** One entry of the default feed: a ranked row, or one of BROWSER's cards laid among them. */
  const drawEntry = (entry: NonNullable<typeof foldedShown>[number]) =>
    entry.kind === 'feed' ? (
      renderRow(entry.row.item, entry.row.lane, { why: entry.row.why, people: entry.row.people ?? [], block: entry.row.block })
    ) : entry.kind === 'browsed' ? (
      <FoldedCard key={`browsed:${entry.card.key}`} card={browsedFold(entry.card, entry.block, fromBrowsing)} />
    ) : (
      <FoldedCard key={`kept:${entry.card.id}`} card={keptFold(entry.card, entry.block, (href) => router.push(href))} />
    );
  /** SHELVES lays out only the default feed; a search, the picks or YOUR YOUTUBE under it are a GRID (media-view.ts). */
  const shelvesOn = view === 'shelves';
  /** THE FEED ASSUMES keys: only for a reader with something played, or a choice to put back (FeedSections.tsx). */
  const withAssumption = assumption !== 'balanced' || (historyUsed ?? []).length > 0;

  /** DID YOU MEAN pressed: the suggested words in the box, the filters kept, and the search runs. */
  const takeSuggestion = (words: string) => {
    const next = withWords(draft, words);
    setDraft(next);
    restart(next);
  };
  // A year in the words (search-intent.ts): said once, so the reader knows why older titles show.
  const yearWord = shown.kind === 'search' ? splitYear(shown.query).year : null;

  // KIND SHAPES (Luke, 2026-12-16): the mixed GRID is uniform, every card in one frame, for ease of clicking and mouse movement.
  // When ONE kind is searched (a kind chip or `type:`, or WHERE FROM BOOKS) the cards take that kind's shape (a book tall, a recording
  // square), and a key goes back to the uniform grid. EDITORIAL takes the shapes itself (useMediaRow).
  const oneKind = boxFilters.type !== 'all' || boxFilters.source === 'books';
  const kindKey = boxFilters.source === 'books' && boxFilters.type === 'all' ? 'books' : boxFilters.type;
  const shapesOn = oneKind && uniformFor !== kindKey;
  return (
    <KindShapes.Provider value={shapesOn}>
    <DensityDrawn.Provider value={density}>
    <section ref={root} aria-label="Media stream" data-media-density={density} data-media-narrow={narrow ? '' : undefined} data-media-stepped={stepped ? '' : undefined}>
      <p id={GRID_HINT_ID} hidden>
        {shelvesOn ? 'Left and right arrows move along a row, up and down to the next row.' : 'Arrows move between cards.'} Enter goes to this card&apos;s keys, Escape comes back.
      </p>
      <form role="search" aria-label="Search media" onSubmit={submit} className="mb-1 flex flex-wrap items-center gap-2">
        <label htmlFor="web-search" className="text-label font-bold text-ink">
          SEARCH:
        </label>
        <div className="relative min-w-0 flex-1 max-sm:basis-full">
          <input
            id="web-search"
            type="search"
            {...comboboxProps(SUGGESTIONS_ID, suggest.suggestions, suggest.highlight)}
            value={draft}
            onChange={(event) => suggest.typed(event.target.value, event.target.selectionStart ?? event.target.value.length)}
            onSelect={(event) => suggest.setCaret(event.currentTarget.selectionStart ?? 0)}
            onKeyDown={(event) => {
              if (!suggest.onKeyDown(event)) boxEscape(event);
            }}
            onBlur={suggest.close}
            maxLength={MAX_LINK_LENGTH}
            placeholder="Words, a link, in:youtube, type:audio, from:name..."
            enterKeyHint="search"
            className={`${FIELD_TIGHT} w-full`}
          />
          {/* Drawn over the page, not in it, so typing a filter never pushes the rows down. */}
          <FilterSuggestions id={SUGGESTIONS_ID} filterKey={suggest.active?.key} suggestions={suggest.suggestions} highlight={suggest.highlight} onHighlight={suggest.setHighlight} onChoose={(word) => suggest.choose(word)} />
        </div>
        <button type="submit" className={PLATE} {...explain('Searches for what is in the box, with its filter words.', 'Words find titles and creators; filter words like in:archive or type:video narrow it. Enter in the box does the same.')}>
          [ SEARCH ]
        </button>
        <button type="button" onClick={() => setWeb(!web)} aria-pressed={web} aria-label="Web: find web pages too" className={web ? FILTER_KEY_ON : FILTER_KEY} data-web-key {...explain(web ? 'Stops searching the web.' : 'Finds web pages too, beside what MEDIA finds. They open in BROWSER.', 'While it is on, the words you search for also go to an outside web search (Marginalia, or Wiby when it has nothing), sent by this site without your address or account. Off, they never do.')}>
          {web ? 'WEB' : '[ WEB ]'}
        </button>
        <button type="button" onClick={() => setAdvanced((open) => !open)} aria-expanded={advanced} aria-controls="media-advanced-search" className={PLATE} data-advanced-key {...explain(advanced ? 'Shuts the advanced search.' : 'Opens the advanced search: pickers for where from, what kind, creator, language and order.', 'Each picker writes the same words into the box that you could type (in:youtube, type:audio, from:name, lang:fr, sort:newest).')}>
          {advanced ? '[ − ADVANCED ]' : '[ + ADVANCED ]'}
        </button>
        {/* No CLEAR key (Luke, 2026-11-14: "Remove both"): RESET FILTERS clears the filters, and the box empties by hand. */}
      </form>
      {advanced ? (
        <div className="mb-1">
          <AdvancedSearch id="media-advanced-search" box={draft} onBox={applyBox} />
        </div>
      ) : null}

      <MediaParts on={allOn ? 'all' : partNow === 'all' ? null : partNow} onPart={choosePart} />

      {/* The one row (Luke, 2026-12-17: "search plus one row"): what to look at, the CALM / DENSE key, and OPTIONS, behind which FILTERS, VIEW and ORDER wait. */}
      <div className="mb-2 space-y-1">
        <div className="flex flex-wrap items-center gap-2" data-top-row>
          {YOUTUBE_LINK_ON ? (
            <button type="button" onClick={() => toggleHome('youtube')} aria-pressed={home === 'youtube'} aria-label="Your YouTube: new videos from your channels, and your likes" {...explain(home === 'youtube' ? 'Leaves YOUR YOUTUBE, back to the search or feed.' : 'Shows YOUR YOUTUBE: new videos from the channels you follow there, and your likes.', 'Read from your own YouTube once you link it. Only you see it.', NOTE.account)} className={home === 'youtube' ? FILTER_KEY_ON : FILTER_KEY} data-youtube-home-key>
              {home === 'youtube' ? 'YOUR YOUTUBE' : '[ YOUR YOUTUBE ]'}
            </button>
          ) : null}
          <button type="button" onClick={() => toggleHome('later')} aria-pressed={home === 'later'} aria-label="Watch Later: what you saved for later" {...explain(home === 'later' ? 'Leaves WATCH LATER, back to the search or feed.' : 'Shows WATCH LATER: everything you saved for later, from any source, newest first.', 'Save with WATCH LATER behind the three dots on a card. Only you see it.', NOTE.account)} className={home === 'later' ? FILTER_KEY_ON : FILTER_KEY} data-watch-later-key>
            {home === 'later' ? 'WATCH LATER' : '[ WATCH LATER ]'}
          </button>
          <button type="button" onClick={openKino} aria-pressed={kinoOn} aria-label="KINO: films and shows, and where to watch them" className={kinoOn ? FILTER_KEY_ON : FILTER_KEY} data-kino-key {...explain('Shows KINO: films and shows, and every way to watch each one.', 'Each title\'s WATCH key lists friends\' servers that have it, free copies, and free services. Search for a title, or browse what is there.')}>
            {kinoOn ? 'KINO' : '[ KINO ]'}
          </button>
          <button
            type="button"
            onClick={() => pickFilter('is', boxFilters.live === true ? 'all' : 'live')}
            aria-pressed={boxFilters.live === true}
            aria-label="Live: only what is on now"
            className={boxFilters.live === true ? FILTER_KEY_ON : FILTER_KEY}
            {...explain(boxFilters.live === true ? 'Stops showing only live streams.' : 'Shows only what is live right now: this site\'s live rooms first, then Twitch and YouTube.', 'It writes is:live into the search box. A live stream plays in its own platform\'s player in a room.')}
            data-live-key
          >
            {boxFilters.live === true ? '● LIVE' : '[ ● LIVE ]'}
          </button>
          <button type="button" onClick={() => router.push('/read')} className={FILTER_KEY} data-own-book-key {...explain('Goes to READ, to open a PDF or EPUB from your own computer in the site\'s reader.', 'The file stays in your browser: it is never uploaded. The site matches it to its book where it can.')}>
            [ READ YOUR OWN BOOK ]
          </button>
          <WebDensityKey drawn={density} stepped={stepped} onPick={pickDensity} />
          <WebTvMode />
          <button type="button" onClick={() => toggleFold('media-options')} aria-expanded={folds.has('media-options')} aria-controls="media-options-panel" className={`${FOLD_KEY} ${nothingOn && !folds.has('media-options') ? 'outline outline-2 outline-offset-2 outline-ink' : ''}`} data-options-key {...explain(folds.has('media-options') ? 'Folds the options away.' : 'Opens FILTERS, VIEW and ORDER.', 'Everything that narrows, lays out or orders the page, kept out of the way until you want it.')}>
            {`[ ${folds.has('media-options') ? '−' : '+'} OPTIONS ]`}
          </button>
        </div>
        <div id="media-options-panel" hidden={!['media-filters', 'media-view', 'media-order'].some(optionKeyShown)} className="flex flex-wrap items-center gap-2 py-1" data-options-panel>
          <button
            type="button"
            hidden={!optionKeyShown('media-filters')}
            onClick={() => toggleFold('media-filters')}
            aria-expanded={folds.has('media-filters')}
            aria-controls="media-filters-panel"
            className={`${FOLD_KEY} ${nothingOn && !folds.has('media-filters') ? 'outline outline-2 outline-offset-2 outline-ink' : ''}`}
            data-filters-key
            {...explain(folds.has('media-filters') ? 'Folds the filters away.' : 'Folds open every filter: quick picks, picks, where from, what kind, language, mood search and creator.', 'To narrow what MEDIA shows. The line beside it says what is chosen now. Whether it is open is saved to your account.')}
          >
            {`[ ${folds.has('media-filters') ? '−' : '+'} FILTERS ]`}
          </button>
          <button type="button" hidden={!optionKeyShown('media-view')} onClick={() => toggleFold('media-view')} aria-expanded={folds.has('media-view')} aria-controls="media-view-panel" className={FOLD_KEY} data-view-toggle {...explain(folds.has('media-view') ? 'Folds the view choices away.' : 'Folds open the ways to lay out the results.', 'The word after VIEW is the one in use. It changes only how rows look, not what is found. Saved to your account.')}>
            {`[ VIEW: ${viewLabel(view)} ]`}
          </button>
          {folds.has('media-options') && (view === 'grid' || view === 'shelves') && oneKind ? (
            <button type="button" onClick={() => setUniformFor(shapesOn ? kindKey : null)} aria-pressed={!shapesOn} className={FOLD_KEY} data-shapes-key {...explain(shapesOn ? 'Puts every card in the same frame again, so they line up.' : 'Gives each card the shape of what it is: a book tall, a recording square.', 'Only while one kind is searched. The mixed results are always the uniform grid.')}>
              {shapesOn ? '[ UNIFORM GRID ]' : '[ SHAPE BY KIND ]'}
            </button>
          ) : null}
          <button type="button" hidden={!optionKeyShown('media-order')} onClick={() => toggleFold('media-order')} aria-expanded={folds.has('media-order')} aria-controls="media-order-panel" className={FOLD_KEY} data-order-toggle data-order-set={boxFilters.sort === undefined ? undefined : ''} {...explain(folds.has('media-order') ? 'Folds the order choices away.' : 'Folds open the ways to order the results: best match, popular, newest or oldest first.', 'The word after ORDER is the one in use. Changing it writes sort: into the box and searches again.')}>
            {`[ ORDER: ${orderLabel(boxSort)} ]`}
          </button>
        </div>
        <div id="media-view-panel" hidden={!folds.has('media-view')} className="py-1">
          <WebViewKey />
        </div>
        {/* ORDER's choices, one to a line (SPEC-web-sort.md): a press on the order already chosen asks nothing (pickFilter). */}
        <div id="media-order-panel" role="group" aria-label="Order" hidden={!folds.has('media-order')} data-undo-picks="ORDER" className="flex flex-col items-start gap-1 py-1" data-order-panel>
          {ORDER_KEYS.map((key) => {
            const on = boxSort.sort === key.choice.sort && boxSort.dir === key.choice.dir;
            return (
              <button key={key.label} type="button" onClick={() => pickSort(key.choice)} aria-pressed={on} aria-label={`Order: ${key.label}`} className={on ? FILTER_KEY_ON : FILTER_KEY} {...explain(ORDER_WORDS[key.label] ?? `Orders the results: ${key.label.toLowerCase()}.`, 'Writes sort: into the search box and searches again. The filled key is the order in use.')}>
                {on ? key.label : `[ ${key.label} ]`}
              </button>
            );
          })}
        </div>
        <div id="media-filters-panel" data-filter-panel hidden={!folds.has('media-filters')}>
          {/* PRESETS: the commonest choices in one press each (WHERE FROM and WHAT KIND together, or the LIVE key). */}
          <div role="group" aria-label="Presets" className="flex flex-wrap items-center gap-1 py-1" data-quick-picks>
            <span className="text-key text-ink-quiet">PRESETS</span>
            {QUICK_PICKS.map((pick) => {
              const on = !art && boxFilters.source === pick.source && boxFilters.type === pick.type && (pick.label !== 'ALL' || originNow === 'all');
              return (
                <button key={pick.label} type="button" onClick={() => pickQuick(pick)} aria-pressed={on} aria-label={`Preset: ${pick.name}`} className={on ? FILTER_KEY_ON : FILTER_KEY} {...explain(`Shows ${pick.name}, in one press.`, 'Sets WHERE FROM and WHAT KIND together and searches once. The commonest choices, kept at the top.')}>
                  {on ? pick.label : `[ ${pick.label} ]`}
                </button>
              );
            })}
          </div>
          {/* CONTENT: what it is. The numbers are of the rows listed below now, never a total the sources did not say. */}
          <FilterGroup id="content" label={FILTER_GROUPS[0].label} says={FILTER_GROUPS[0].says} shut={groupShut('content')} onToggle={() => toggleFold(shutId('content'))}>
            <FilterRow label="WHAT KIND">
              {TYPE_OPTIONS.map((option) => {
                const on = boxFilters.type === option.value;
                const number = badgesOn ? badge(option.value === 'all' ? list.shown.length : counts.kind[option.value]) : '';
                return (
                  <button
                    key={option.value}
                    type="button"
                    onClick={() => pickFilter('type', option.value)}
                    aria-pressed={boxFilters.type === option.value}
                    aria-label={`Type: ${option.label}`}
                    className={on ? FILTER_KEY_ON : FILTER_KEY}
                    {...explain(KIND_WORDS[option.value] ?? `Shows only ${option.label.toLowerCase()}.`, `WHAT KIND of thing the results are. Each filter key just writes a word into the search box (you can type it too), and the search runs again.`)}
                  >
                    {on ? `${option.value === 'all' ? 'ALL KINDS' : option.label}${number}` : `[ ${option.value === 'all' ? 'ALL KINDS' : option.label}${number} ]`}
                  </button>
                );
              })}
            </FilterRow>
            {/* LANGUAGE (Luke's list, 2026-11-14, M13: "allow search by language among the filters"), typed `lang:fr` too. The
                Archive, BOOKS and PeerTube are asked for it; every other source's rows show only when their language is known
                (language.ts `inLanguage`), which the line under the keys says. */}
            <FilterRow label="LANGUAGE">
              {[{ value: 'all', label: 'ANY' }, ...LANGUAGE_OPTIONS].map((option) => {
                const on = (boxFilters.lang ?? 'all') === option.value;
                return (
                  <button key={option.value} type="button" onClick={() => pickFilter('lang', option.value)} aria-pressed={on} aria-label={`Language: ${option.label}`} {...explain(option.value === 'all' ? 'Shows results in any language.' : `Shows only results in ${option.label}.`, 'The Internet Archive, books and PeerTube are asked by language; other sites show a row only when their language is known. Writes lang: into the box.')} className={on ? FILTER_KEY_ON : FILTER_KEY} data-lang-key={option.value}>
                    {on ? option.label : `[ ${option.label} ]`}
                  </button>
                );
              })}
              {boxFilters.lang !== undefined && !LANGUAGE_OPTIONS.some((option) => option.value === boxFilters.lang) ? (
                <span className={FILTER_KEY_ON}>{languageLabel(boxFilters.lang)}</span>
              ) : null}
              <span className="text-label text-ink-quiet">ARCHIVE, BOOKS AND PEERTUBE ARE ASKED; OTHER SITES SHOW A ROW ONLY WHEN ITS LANGUAGE IS KNOWN</span>
            </FilterRow>
            {/* MOOD SEARCH (VIBE): mood and tag words ("cosy", "80s horror") instead of exact words (search-intent.ts). */}
            <FilterRow label="MOOD SEARCH">
              {(['off', 'on'] as const).map((value) => {
                const on = (value === 'on') === (boxFilters.vibe === true);
                return (
                  <button key={value} type="button" onClick={() => pickFilter('vibe', value)} aria-pressed={on} aria-label={`Mood search: ${value}`} className={on ? FILTER_KEY_ON : FILTER_KEY} {...explain(value === 'on' ? 'Turns MOOD SEARCH on: your words are read as a mood or a tag, not exact words.' : 'Turns MOOD SEARCH off: your words are matched as they are written.', 'On, a search like cosy or 80s horror finds things described that way rather than titled that way. Writes vibe: into the box.')}>
                    {on ? value.toUpperCase() : `[ ${value.toUpperCase()} ]`}
                  </button>
                );
              })}
              <span className="text-label text-ink-quiet">MOODS, TAGS, GENRES AND DECADES, NOT EXACT WORDS</span>
            </FilterRow>
          </FilterGroup>
          {/* SOURCE: where it is from, with a box that narrows the long list. */}
          <FilterGroup id="source" label={FILTER_GROUPS[1].label} says={FILTER_GROUPS[1].says} shut={groupShut('source')} onToggle={() => toggleFold(shutId('source'))} attention={nothingOn}>
            <div className="flex flex-wrap items-center gap-2 py-1">
              <label htmlFor="media-source-find" className="text-key text-ink-quiet">FIND A SOURCE</label>
              <input
                id="media-source-find"
                type="search"
                value={sourceText}
                onChange={(event) => setSourceText(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === 'Escape' && sourceText !== '') {
                    event.preventDefault();
                    event.stopPropagation();
                    setSourceText('');
                  }
                }}
                placeholder="YOUTUBE, BOOKS, SOUND..."
                autoComplete="off"
                className={`${FIELD_TIGHT} w-64 min-w-0 max-w-full`}
                data-source-find
              />
            </div>
            <FilterRow label="WHERE FROM">
              {sourceText === '' ? sourceKey(SOURCE_OPTIONS[0]) : null}
              {narrowSources(sourceGroups(), sourceText).map((group) => (
                <span key={group.heading} className="contents">
                  <span className="text-label text-ink-quiet">{`${group.heading}:`}</span>
                  {group.options.map(sourceKey)}
                </span>
              ))}
              {sourceText === '' || 'stream art'.includes(sourceText.trim().toLowerCase()) ? (
                <>
                  <span className="text-label text-ink-quiet">THIS SITE:</span>
                  <button
                    type="button"
                    onClick={() => {
                      setArt(true);
                      setOrigin('all');
                      setPicked(null);
                      setHome(false);
                      window.history.replaceState(window.history.state, '', '?art=1');
                    }}
                    aria-pressed={art}
                    aria-label="Source: stream art, the saved room canvases"
                    className={art ? FILTER_KEY_ON : FILTER_KEY}
                    {...explain('Shows STREAM ART: the canvases people drew and saved in this site\'s rooms.', 'A source of this site\'s own, instead of the outside platforms.')}
                    data-stream-art-key
                  >
                    [ STREAM ART ]
                  </button>
                </>
              ) : null}
              {sourceText !== '' && narrowSources(sourceGroups(), sourceText).length === 0 && !'stream art'.includes(sourceText.trim().toLowerCase()) ? (
                <span role="status" className="text-label text-ink-quiet" data-source-none>
                  {`NO SOURCE IS CALLED "${sourceText.trim().toUpperCase()}".`}
                </span>
              ) : null}
            </FilterRow>
          </FilterGroup>
          {/* ORDER: the same four keys as under OPTIONS' ORDER key, standing here in the group, so pressing one moves nothing above it. */}
          <FilterGroup id="order" label={FILTER_GROUPS[2].label} says={FILTER_GROUPS[2].says} shut={groupShut('order')} onToggle={() => toggleFold(shutId('order'))}>
            <FilterRow label="ORDERED BY">
              {ORDER_KEYS.map((key) => {
                const on = boxSort.sort === key.choice.sort && boxSort.dir === key.choice.dir;
                return (
                  <button key={key.label} type="button" onClick={() => pickSort(key.choice)} aria-pressed={on} aria-label={`Order: ${key.label}`} className={on ? FILTER_KEY_ON : FILTER_KEY} {...explain(ORDER_WORDS[key.label] ?? `Orders the results: ${key.label.toLowerCase()}.`, 'Writes sort: into the search box and searches again. The filled key is the order in use.')}>
                    {on ? key.label : `[ ${key.label} ]`}
                  </button>
                );
              })}
            </FilterRow>
          </FilterGroup>
          {/* PERSONAL: what is yours. */}
          <FilterGroup id="personal" label={FILTER_GROUPS[3].label} says={FILTER_GROUPS[3].says} shut={groupShut('personal')} onToggle={() => toggleFold(shutId('personal'))}>
            <FilterRow label="PICKS">
              {PICKS.map((choice) => {
                const on = !art && !home && picked === choice.value;
                return (
                  <button key={choice.label} type="button" onClick={() => choosePicks(choice.value)} aria-pressed={on} aria-label={`Picks: ${choice.label}. ${choice.line}`} title={choice.line} {...explain(`Switches the list to ${choice.label}: ${choice.line.toLowerCase()}`, 'PICKS chooses whose choice the list follows. RECOMMENDED and DISCOVER filter themselves from the box, so nothing new is asked for.')} className={on ? FILTER_KEY_ON : FILTER_KEY} data-picks={choice.label}>
                    {on ? choice.label : `[ ${choice.label} ]`}
                  </button>
                );
              })}
            </FilterRow>
            {/* ORIGIN (Q19): only for a signed-in reader with the browser-suggestions switch on; otherwise one dim line. */}
            {originOn && originApplies ? (
              <FilterRow label="ORIGIN">
                {ORIGINS.map((choice) => {
                  const on = originNow === choice.value;
                  const number = choice.value === 'browsing' ? badge(browsingCards.length) : choice.value === 'kept' ? badge(keptCards.length) : choice.value === 'media' && badgesOn ? badge(list.shown.length) : '';
                  return (
                    <button key={choice.value} type="button" onClick={() => chooseOrigin(choice.value)} aria-pressed={on} aria-label={`Origin: ${choice.label}. ${choice.says}`} title={choice.says} className={on ? FILTER_KEY_ON : FILTER_KEY} data-origin={choice.value} {...explain(choice.says, 'ORIGIN says where a card comes from. FROM YOUR BROWSING and KEPT IN BROWSER are the only ways to see them inside a search or a filter; the numbers are what matches the words searched.')}>
                      {on ? `${choice.label}${number}` : `[ ${choice.label}${number} ]`}
                    </button>
                  );
                })}
              </FilterRow>
            ) : originOff !== null && !originOn ? (
              <FilterRow label="ORIGIN">
                <span className="text-label text-ink-quiet" data-origin-off>
                  {originOff}
                </span>
                <button type="button" onClick={openHistory} className={FILTER_KEY} data-origin-switch {...explain('Opens HISTORY, where the browser-suggestions switch is.', 'Turn it on there and ORIGIN appears here.')}>
                  [ OPEN THE HISTORY SWITCH ]
                </button>
              </FilterRow>
            ) : null}
            {/* CREATOR (`from:`): shown once one is chosen, by a creator's name on a row or typed. */}
            {authorsOf(boxFilters).length > 0 ? (
              <FilterRow label="CREATOR">
                {authorsOf(boxFilters).map((name) => (
                  <button key={name} type="button" onClick={() => applyBox(withoutAuthor(draft, name))} aria-label={`Stop showing only ${name}`} className={FILTER_KEY} {...explain(`Stops showing only things by ${name}.`, 'Takes this creator out of the search box. Pressing a creator\'s name on a row is how they get here.')}>
                    {`[ × ${name.toUpperCase()} ]`}
                  </button>
                ))}
              </FilterRow>
            ) : null}
          </FilterGroup>
          {/* ATTRIBUTES: LENGTH, DATE, LICENCE. The numbers are of listed rows that say. */}
          <WebAttributeKeys box={draft} onBox={applyBox} rows={badgesOn ? list.shown : null} />
        </div>
        {/* What narrows or orders the page, in one line, with its way off; nothing when nothing does. It stands BELOW the panels, so it appearing moves nothing the reader just pressed above it. */}
        {inUse ? (
          <div className="flex flex-wrap items-center gap-2 py-1" data-filters-summary>
            <p className="text-key text-ink wrap-anywhere">
            <span className="text-accent-ink">SHOWING: </span>
            {home === 'later' ? 'WATCH LATER' : home ? 'YOUR YOUTUBE' : filtersInWords(boxFilters, art)}
            {originNow !== 'all' && originApplies && !home && !art && picked === null ? ` · ${ORIGINS.find((choice) => choice.value === originNow)?.label ?? ''}` : ''}
            {picked !== null && !home ? ` · ${picked.toUpperCase()}` : ''}
            {webOn ? ' · AND THE WEB' : ''}
          </p>
            {hasFilters(boxFilters) || art || picked !== null || originNow !== 'all' || web ? (
            <button type="button" onClick={resetFilters} className={FILTER_KEY} data-reset-filters {...explain('Puts every filter back to its start, keeping the words you searched for.', 'Where from, what kind, language, mood, creator, picks and STREAM ART all go back to ALL.')}>
              [ RESET FILTERS ]
            </button>
          ) : null}
          </div>
        ) : null}
        {/* READ AS, the removable chips and RECENT stand here, under the panels with the SHOWING line, never above them: they come and go with what is typed or pressed
            (a filter written into the box takes RECENT away and brings a chip), so above the keys they moved everything under them. Behind OPTIONS they sit right under the top row. */}
        <div className="mb-1" data-search-state>
          {/* Under MOVIES and SHOWS the words are searched per source, which the line below the keys says. */}
          {films === null ? <ReadAsLine box={draft} /> : null}
          <SearchChips box={draft} onBox={applyChip} {...(web ? webChips(draft) : {})} />
          {draft.trim() === '' ? <RecentSearches recent={recent} onPick={(box) => { setDraft(box); runBox(box); }} onForget={forgetSearch} onForgetAll={forgetAllSearches} /> : null}
        </div>
      </div>

      {web && !webOn && !originWaiting ? (
        <p className="text-label font-bold text-ink-quiet" data-web-line>
          WEB IS ON, BUT NOT FOR THIS LIST. IT SHOWS BESIDE WHAT A SEARCH FINDS.
        </p>
      ) : null}
      {home === 'later' ? (
        <WatchLaterShelf
          page
          listClass={viewListClass(view)}
          renderCard={(item, _index, hosts) => <WebRow item={item} extraHosts={hosts} found onCreator={searchCreator} />}
        />
      ) : home ? youtubeHome() : films !== null ? (
        <FilmSections
          part={films}
          words={filmWords}
          // A title from TMDB or a friend's server opens its full row; an Archive or YouTube video, its own card.
          renderOpened={(item) => (
            <ul className={item.media === undefined ? viewListClass(view) : ''}>
              {item.media === undefined ? <WebRow key={item.id} item={{ ...item, alsoOn: [] } as WebStreamItem} extraHosts={extraHosts} found onCreator={searchCreator} /> : renderRow({ ...item, alsoOn: [] } as WebStreamItem)}
            </ul>
          )}
        />
      ) : originWaiting ? (
        <p role="status" className="text-label font-bold text-ink" data-origin-waiting>
          READING YOUR BROWSING...
        </p>
      ) : originList ? originBlock() : picked !== null && !art ? <WebPickedList key={boxFilters.lang ?? 'any'} list={picked} sort={pickSortOf(boxFilters)} filters={boxFilters} renderRow={(item) => renderRow({ ...item, alsoOn: [] } as WebStreamItem)} /> : art ? <StreamArtShelf /> : <>
      {/* WEB PAGES, first and in room of their own, so they never move or hold up what MEDIA finds. */}
      {webOn ? <SiteLane words={webNow.words} line={webNow.line} answer={sites.answer} slow={sites.slow} onRetry={sites.retry} view={view} never={notForMe} /> : null}
      {/* DEBASER.SITE first: the site's own files the search finds. Keyed by the search, so ALL n FILES starts shut. */}
      {/* This site's live rooms, first of all (SPEC-live-streams.md: "prioritises user rooms"): under a search, or the LIVE key. */}
      {(shown.kind === 'search' || (shown.kind === 'stream' && (shown.filters.live === true || mixOn))) && shown.filters.source === 'all' && (shown.filters.type === 'all' || shown.filters.type === 'video') && authorsOf(shown.filters).length === 0 ? (
        // Each sibling keyed by the search with its own prefix: the same key twice and React warns (R1205-10 stage 5).
        <WebLiveRooms key={`live:${searchAddress({ ...shown.filters, text: shown.kind === 'search' ? shown.query : '' })}`} query={shown.kind === 'search' ? shown.query : ''} />
      ) : null}
      {shown.kind === 'search' && shown.filters.live !== true && siteFilesTop ? <WebSiteFiles key={searchAddress({ ...shown.filters, text: shown.query })} matches={siteFiles} /> : null}
      {/* FROM YOUR BROWSING and the newest kept pages are cards among the feed now (R1201-19, `folded` above). */}
      {/* Pages people kept in BROWSER that a search finds (SPEC-seeing-machine.md, answer 13). */}
      {shown.kind === 'search' && originNow !== 'media' && shown.filters.live !== true && shown.filters.source === 'all' && (shown.filters.type === 'all' || shown.filters.type === 'text') && authorsOf(shown.filters).length === 0 ? (
        <KeptPagesLane key={shown.query} search={shown.query} />
      ) : null}

      {emptyLine !== null ? (
        <p role="status" className="text-label font-bold text-ink wrap-anywhere">
          {emptyLine}
        </p>
      ) : null}
      {nothingOn && emptyLine !== null ? nothingOnKey : null}
      {/* NO RESULTS: a way out of every kind of nothing (SPEC-media-redesign.md phase 2): take a filter off, widen, or search again. */}
      {empty && !failed && !busy && shown.kind === 'search' && !browsing ? (
        <div data-no-results-keys className="flex flex-wrap items-center gap-1 py-1">
          {chipsOf(draft).map((chip) => (
            <button key={chip.id} type="button" onClick={() => applyBox(chip.removed)} className={FILTER_KEY} {...explain(`Takes ${chip.label} out and searches again.`, 'One filter off, the words and the other filters kept.')}>
              {`[ REMOVE ${chip.label} ]`}
            </button>
          ))}
          {boxFilters.source !== 'all' ? (
            <button type="button" onClick={() => pickFilter('in', 'all')} className={FILTER_KEY} {...explain('Searches every source again, not just the one chosen.', 'Takes in: out of the search box.')}>
              [ ALL SOURCES ]
            </button>
          ) : null}
          {boxFilters.type !== 'all' ? (
            <button type="button" onClick={() => pickFilter('type', 'all')} className={FILTER_KEY} {...explain('Searches every kind again, not just the one chosen.', 'Takes type: out of the search box.')}>
              [ ALL KINDS ]
            </button>
          ) : null}
        </div>
      ) : null}
      {empty && !failed && !busy && shown.kind === 'search' && !browsing && draft.trim() !== '' && recent.length > 0 ? <RecentSearches recent={recent} onPick={(box) => { rememberSearch(box); setDraft(box); restart(box); }} onForget={forgetSearch} onForgetAll={forgetAllSearches} /> : null}
      {!online && (failed || problems.length > 0 || empty) ? (
        <p role="status" data-offline className="text-label font-bold text-ink wrap-anywhere">
          YOU ARE OFFLINE. WHAT IS SHOWN STAYS; PRESS TRY AGAIN WHEN THE NETWORK IS BACK.
        </p>
      ) : null}
      {refusal !== null && /too many|slow|rate|limit/i.test(refusal) ? (
        <p role="status" data-rate-limited className="text-label font-bold text-ink wrap-anywhere">
          SLOWING DOWN: THE SITE ASKED FOR A PAUSE. WAIT A MOMENT, THEN TRY AGAIN.
        </p>
      ) : null}
      {emptyLine === 'READING MEDIA...' ? shelvesOn && mixOn ? <ShelvesLoading /> : <LoadingCards view={view} /> : null}
      {!empty && shown.kind !== 'stream' && !browsing ? (
        <p className="text-label font-bold text-ink-quiet wrap-anywhere">
          {shown.kind === 'link'
            ? LINK_WORDS.found
            : `${authorsOf(shown.filters).length > 0 ? '' : 'RESULTS FOR '}${searchWordsShown(shown.query, shown.filters)}`}
        </p>
      ) : null}
      {shown.kind === 'search' && related?.suggestion ? <DidYouMean suggestion={related.suggestion} onTake={takeSuggestion} /> : null}
      {yearWord !== null ? (
        <p className="text-label text-ink-quiet wrap-anywhere">{`${yearWord} IS ALSO READ AS THE YEAR IT WAS MADE (KINO, INTERNET ARCHIVE).`}</p>
      ) : null}
      {shown.kind === 'search' && authorsOf(shown.filters).length > 1 && sourcesFor(shown).some((source) => source !== 'stream') ? (
        <p className="text-label text-ink-quiet wrap-anywhere">
          {`LIVE SOURCES ARE ASKED ABOUT ONE CREATOR AT A TIME: ${authorsOf(shown.filters)[0].toUpperCase()}.`}
        </p>
      ) : null}
      {finds.asked ? <CatalogueLine finds={finds} /> : null}
      {/* Its own fixed line, so a source finishing never moves the rows below it. */}
      {searching ? (
        <p role="status" className="text-label text-ink-quiet wrap-anywhere">
          {busy ? `ASKING: ${asking.map(sourceLabel).join(', ')}...` : nothingOn ? '' : 'EVERY SOURCE HAS ANSWERED.'}
        </p>
      ) : null}
      {shown.kind === 'stream' && boxFilters.sort !== undefined && boxFilters.text === '' && !isReadingSource(boxFilters.source) ? (
        <p className="text-label text-ink-quiet wrap-anywhere">SORTING WORKS ON A SEARCH. WITHOUT ONE, THE NEWEST COMES FIRST.</p>
      ) : null}
      {problems.length > 0 || unsorted.length > 0 ? (
        <ul aria-label="Sources that did not answer" className="mb-1">
          {unsorted.map((source) => (
            <li key={`unsorted-${source}`} className="text-label font-bold text-ink-quiet">
              {`${source === 'stream' ? 'SAVED' : PLATFORM_LABELS[source]}: NO POPULARITY ORDER`}
            </li>
          ))}
          {problems.map((line, index) => (
            <li key={`${line.platform}-${index}`} className="flex flex-wrap items-center gap-1 text-label font-bold text-ink-quiet">
              {`${line.label}: ${line.problem}`}
              {/* The others' rows stay; only this source is asked again. */}
              {line.problem === 'NO ANSWER' || line.problem === 'COULD NOT READ' ? (
                <button type="button" onClick={() => retry(line.platform)} disabled={busy} className={FILTER_KEY} data-retry-source={line.platform} aria-label={`Retry ${line.label}`} {...explain(`Asks ${line.label} again for this search.`, 'The other sources keep their rows.')}>
                  [ RETRY ]
                </button>
              ) : null}
            </li>
          ))}
        </ul>
      ) : null}
      <p role="status" className="sr-only">
        {announcement}
      </p>

      {list.held.length > 0 ? (
        <div className="my-1">
          <button type="button" onClick={showMore} className={PLATE} {...explain('Shows the results that arrived while you were reading.', 'New rows are held back so the list does not jump under you; this lets them in.')}>
            {`[ ${moreResultsLabel(list, busy)} ]`}
          </button>
        </div>
      ) : null}

      {browsing && list.shown.length > 0 && (mixed === null || mixed.length > 0) && !shelvesOn ? <p className="text-label font-bold text-ink-quiet">PICKED FOR YOU</p> : null}
      {/* SHELVES' rows are the sections, so only what the feed assumes is offered there, not the section keys. */}
      {sectionNow !== null && foldedAll !== null && foldedAll.length > 0 && (!shelvesOn || withAssumption) ? <FeedSections counts={sectionNow} section={section} onSection={setSection} assumption={assumption} onAssumption={(next) => { setSection('all'); setAssumption(next); }} withAssumption={withAssumption} withSections={!shelvesOn} /> : null}
      {!shelvesOn && foldedShown !== null && foldedShown.length === 0 && section !== 'all' ? <p className="text-label font-bold text-ink-quiet" data-feed-section-empty>NOTHING IN THIS SECTION ON SCREEN YET. LOAD MORE, OR PRESS [ ALL ].</p> : null}
      {list.shown.length === 0 ? null : shelvesOn && foldedAll !== null ? (
        // SHELVES (media-view.ts): the same feed, as one big pick and named rows (WebShelves.tsx). Any other list stays a GRID.
        <WebShelves entries={foldedAll} draw={drawEntry} ready={feedReady} signedIn={signedIn} onSeeAll={applyBox} />
      ) : (
        <ul className={viewListClass(view)} aria-label={picksOrdered ? 'Items picked for you' : shown.kind === 'stream' ? 'Items, newest first' : `Results, ${list.order.kind === 'turns' ? 'each site in turn' : list.order.dir === 'asc' ? 'oldest first' : 'newest first'}`}>
          {foldedShown !== null ? foldedShown.map(drawEntry) : drawn.map((item) => renderRow(item))}
        </ul>
      )}

      {shown.kind === 'search' && shown.filters.live !== true && !siteFilesTop ? <WebSiteFiles key={`late:${siteKey}`} matches={siteFiles} /> : null}

      {failed ? (
        <p role="alert" className="mt-2 w-fit bg-bubble-pale px-1 text-label font-bold text-ink-bar">
          {refusal ?? (shown.kind === 'stream' ? 'COULD NOT READ THE STREAM. TRY AGAIN.' : 'COULD NOT SEARCH. TRY AGAIN.')}
        </p>
      ) : null}

      {mixed !== null && feedRows !== null && mixed.length > feedRows.length ? (
        <div className="mt-3">
          <button type="button" onClick={moreFeed} className={PLATE_MAIN} {...explain('Shows the next screen of your feed.', 'The feed is ranked for you from what you open, play, read and recommend; each screen mixes kinds and sources.')}>
            [ LOAD MORE ]
          </button>
        </div>
      ) : null}

      {(mixed === null && Object.keys(cursors).length > 0 && (!empty || emptied)) || (failed && empty) ? (
        <div className="mt-3">
          <button type="button" onClick={failed && empty ? () => restart(draft) : loadMore} disabled={busy} className={PLATE_MAIN} {...explain(failed && empty ? 'Asks the platforms again for this search.' : 'Asks the platforms for more results for this search.', failed && empty ? 'Nothing came back the first time, often because a platform did not answer in time.' : 'Results come a page at a time from each platform; this fetches the next page.')}>
            {busy ? '[ LOADING... ]' : failed && empty ? '[ TRY AGAIN ]' : shown.kind === 'search' && shown.query !== '' && !emptied ? `[ MORE FOR "${shown.query.toUpperCase()}" ]` : '[ LOAD MORE ]'}
          </button>
        </div>
      ) : null}

      {shown.kind === 'search' ? <WebCatalogueFinds key={`finds:${searchAddress({ ...shown.filters, text: shown.query })}`} finds={finds} resultIds={resultIds} renderRow={(item) => renderRow({ ...item, alsoOn: [] } as WebStreamItem)} /> : null}

      {/* Related topics (related.ts), each its own section below the results, loaded once the reader scrolls to it. */}
      {shown.kind === 'search' && related !== null
        ? related.topics.map((topic) => (
            <RelatedSection
              key={`${searchAddress({ ...shown.filters, text: shown.query })}:${topic.label}`}
              topic={topic}
              filters={shown.filters}
              exclude={list.seen}
              renderRow={renderRow}
              ready={firstRoundDone}
            />
          ))
        : null}
      </>}
      <WebTvHints />
    </section>
    </DensityDrawn.Provider>
    </KindShapes.Provider>
  );
}

/**
 * One related topic (related.ts) under the results: "RELATED: DOCTOR WHO" for a search for "dalek". It asks the same
 * sources as the search, for the topic's words (or, for a TMDB keyword, KINO alone), once the reader scrolls it into
 * view or presses its key; its rows join below its heading and never move the results above. A row already listed
 * above is not shown again. MORE asks each source for its next page, here only.
 */
function RelatedSection({
  topic,
  filters,
  exclude,
  renderRow,
  ready,
}: {
  topic: Related['topics'][number];
  filters: Filters;
  exclude: ReadonlySet<string>;
  renderRow: (item: WebStreamItem) => React.ReactNode;
  /** The search's own results have all answered once, so this section starts below them, not among them. */
  ready: boolean;
}) {
  const view = useMediaView();
  // Each site's best match, newest first, as before the SORT row: the order chosen is the search's own.
  const what: Shown = { kind: 'search', query: topic.query, filters: { ...filters, sort: undefined } };
  const sources: Source[] = topic.keyword !== undefined ? ['kino'] : sourcesFor(what);
  const [started, setStarted] = useState(false);
  const [list, setList] = useState<LiveList>(EMPTY_LIVE);
  const [cursors, setCursors] = useState<Partial<Record<Source, string>>>({});
  const [asking, setAsking] = useState<Source[]>([]);
  const mark = useRef<HTMLDivElement>(null);
  const alive = useRef(true);
  /** Asked already: a section loads its first page once. */
  const begun = useRef(false);
  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
    };
  }, []);

  const askAll = useCallback(
    (from: Partial<Record<Source, string>> | null) => {
      const asked = from === null ? sources : (Object.keys(from) as Source[]);
      setAsking(asked);
      for (const source of asked) {
        void readSource(source, what, from?.[source] ?? null, topic.keyword)
          .then((page) => {
            if (!alive.current) return;
            const items = page.items.filter((item) => !exclude.has(item.id) && matchesFilters(item, readingAware(source, filters), source === 'stream'));
            setList((current) => arrive(current, items, true));
            setCursors((current) => {
              const next = { ...current };
              if (page.nextCursor === null) delete next[source];
              else next[source] = page.nextCursor;
              return next;
            });
          })
          .catch(() => undefined)
          .finally(() => {
            if (alive.current) setAsking((current) => current.filter((waiting) => waiting !== source));
          });
      }
    },
    // The topic and filters are fixed for this section's life (its key changes with every search).
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [],
  );

  const start = useCallback(() => {
    if (begun.current) return;
    begun.current = true;
    setStarted(true);
    askAll(null);
  }, [askAll]);

  // Loaded when its heading comes into view, so it costs nothing for a reader who never scrolls this far.
  useEffect(() => {
    const node = mark.current;
    if (node === null || started || !ready || typeof IntersectionObserver === 'undefined') return;
    const watch = new IntersectionObserver((entries) => {
      if (entries.some((entry) => entry.isIntersecting)) start();
    });
    watch.observe(node);
    return () => watch.disconnect();
  }, [started, start, ready]);

  const busy = asking.length > 0;
  return (
    <section aria-label={`Related: ${topic.label}`} className="mt-4">
      <div ref={mark} className="rule-pixel flex flex-wrap items-center gap-2 py-1">
        <h3 className="text-heading font-bold text-ink wrap-anywhere">{topic.keyword !== undefined ? topic.label : `RELATED: ${topic.label}`}</h3>
        {!started ? (
          <button type="button" onClick={start} className={PLATE} {...explain(`Shows what is related to ${topic.label}.`, 'Related rows are only asked for when you want them, to keep the page quick.')}>
            [ SHOW ]
          </button>
        ) : null}
      </div>
      {started && busy && list.shown.length === 0 ? (
        <p role="status" className="text-label text-ink-quiet">
          {`LOOKING FOR ${topic.label}...`}
        </p>
      ) : null}
      {started && !busy && list.shown.length === 0 && Object.keys(cursors).length === 0 ? <p className="text-label text-ink-quiet">NOTHING MORE HERE.</p> : null}
      {list.shown.length > 0 ? <ul aria-label={`Related to ${topic.label}`} className={viewListClass(view)}>{list.shown.map(renderRow)}</ul> : null}
      {started && Object.keys(cursors).length > 0 ? (
        <div className="mt-3">
          <button type="button" onClick={() => askAll(cursors)} disabled={busy} className={PLATE_MAIN} {...explain(`Asks for more related to ${topic.label}.`, 'The next page from each platform for this topic.')}>
            {busy ? '[ LOADING... ]' : `[ MORE: ${topic.label} ]`}
          </button>
        </div>
      ) : null}
    </section>
  );
}





/** A card from BROWSER among the feed (R1201-19): what it shows and what its keys do, the same shape for both kinds. */
type FoldCard = {
  lane: 'browsed' | 'kept';
  /** BROWSER's own word for it (video, music, page), for drives. */
  kind: string;
  /** Words, not colour alone: where it comes from, on its facts line. */
  mark: 'FROM YOUR BROWSING' | 'KEPT IN BROWSER';
  title: string;
  site: string;
  kindWord: string;
  picture: string | null;
  markKind: MediaMarkKind;
  why: string;
  block: number;
  open: () => void;
  openTip: string;
  room: { place: 'play' | 'queue'; said: SentWords | 'sending' | undefined; send: () => void } | null;
  feedback: { item: FeedbackItem; hide: () => void } | null;
};

/** FROM YOUR BROWSING's card: opens inside the site, the room key as BROWSER's MEDIA tray, NOT FOR ME as FOR YOU's (use-browsed.ts). */
function browsedFold(card: BrowsedCard, block: number, keys: ReturnType<typeof useBrowsed>): FoldCard {
  return {
    lane: 'browsed',
    kind: card.kind,
    mark: 'FROM YOUR BROWSING',
    title: card.title,
    site: card.site,
    kindWord: card.kind === 'page' ? 'PAGE' : card.kind === 'music' ? 'SONG' : 'VIDEO',
    picture: card.picture,
    markKind: card.kind === 'music' ? 'audio' : card.kind === 'page' ? 'text' : 'video',
    why: card.why,
    block,
    open: () => keys.open(card),
    openTip: card.copy ? 'Opens your kept copy of this page in BROWSER.' : 'Opens this in BROWSER, inside the site.',
    room: card.item === null ? null : { place: keys.place, said: keys.said[card.key], send: () => keys.send(card) },
    // A site is not a channel: no maker, so no SHOW LESS FROM THIS CHANNEL (it would quieten all of YouTube).
    feedback: { item: { kind: 'media', ref: card.ref, title: card.title, maker: '', words: wordsIn(card.title) }, hide: () => keys.hide(card) },
  };
}

/** A page someone kept in BROWSER (SPEC-seeing-machine.md, answer 13): its kept copy, or the page, opens in BROWSER. */
function keptFold(page: SeenPage, block: number, go: (href: string) => void): FoldCard {
  return {
    lane: 'kept',
    kind: 'page',
    mark: 'KEPT IN BROWSER',
    title: page.title,
    site: page.site,
    kindWord: 'PAGE',
    picture: page.picture,
    markKind: 'text',
    why: `KEPT BY ${page.ownerLabel.toUpperCase()}`,
    block,
    open: () => {
      askToSee(page.hasCopy ? keptAddress(page.id) : page.address);
      go(browserHref(null));
    },
    openTip: page.hasCopy ? 'Opens the kept copy of this page in BROWSER.' : 'Opens this page in BROWSER.',
    room: null,
    feedback: null,
  };
}

/** One card from BROWSER, drawn on the feed's own lines (GRID_SLOTS) in every view, with keys like its neighbours'. */
function FoldedCard({ card }: { card: FoldCard }) {
  const shown = useMediaView();
  const view = layoutView(shown);
  const full = view !== 'compact';
  const slot = GRID_SLOTS[view === 'grid' ? 'grid' : 'other'];
  const said = card.room?.said;
  return (
    <li
      className={`rule-pixel ${full ? 'py-2' : 'py-1'} ${view === 'grid' ? 'media-card min-w-0' : ''}`}
      data-view={shown}
      data-feed-lane={card.lane}
      data-feed-block={card.block}
      data-feed-why={card.why}
      data-browsed-card={card.lane === 'browsed' ? card.kind : undefined}
      data-kept-card={card.lane === 'kept' ? '' : undefined}
    >
      <div className={ROW_LAYOUT[view]}>
        <span className={`relative block ${thumbBox(view, 'video')} shrink-0 overflow-hidden border border-ink-plate bg-paper ${slot.thumb}`}>
          <MediaThumb src={card.picture} kind={card.markKind} size={view === 'compact' ? 'tiny' : view === 'list' ? 'row' : 'card'} />
        </span>
        <div className={view === 'grid' ? 'contents' : full ? 'min-w-0 flex-1' : 'flex min-w-0 flex-1 items-center gap-2'}>
          <p className={`${TITLE_CLASS[view]} font-strong text-ink wrap-anywhere ${full ? '' : 'min-w-0 flex-1'} ${slot.title}`}>{card.title}</p>
          {/* Why it is here, where a feed card's maker stands (SPEC-browser-hooked-in.md stage 4: each card says why); the site in its tip. */}
          {full ? (
            <p className={`text-label text-ink-quiet wrap-anywhere ${view === 'grid' ? CREATOR_ONE_LINE : ''} ${slot.creator}`} title={`${card.why} · ${card.site}`} data-why>
              {card.why}
            </p>
          ) : null}
          <div className={full && view !== 'grid' ? 'mt-1 flex flex-wrap items-center gap-x-3 gap-y-1' : 'contents'}>
            {full ? (
              <p className={`flex flex-wrap items-center text-label text-ink-quiet ${view === 'grid' ? 'w-full whitespace-nowrap' : 'gap-x-1.5'} ${slot.facts}`} data-row-facts>
                <span>{card.kindWord}</span>
                {view === 'grid' ? <TightDot /> : <span aria-hidden="true">·</span>}
                <span className="font-bold text-ink" data-fold-mark>
                  {card.mark}
                </span>
              </p>
            ) : null}
            {/* GRID (Luke, 2026-12-16: one row of keys in every card, so every card in a row is as tall as its neighbours): OPEN,
                the queue key and the picks key are ONE key, `[ OPEN│+ QUEUE│⋯ ]`, on one line; its list opens over this card. */}
            {view === 'grid' ? (
              <div className={`flex flex-nowrap items-center gap-1 ${slot.keys}`} data-row-keys>
                <SplitKey
                  label={`Open or queue "${card.title}"`}
                  tight
                  first={{ words: 'OPEN', label: `Open "${card.title}" in BROWSER`, press: card.open, explain: { what: card.openTip, note: 'Where you saw it before: nothing opens in a new tab.' } }}
                  second={
                    card.room === null
                      ? null
                      : {
                          words: card.room.place === 'play' ? '▶ PLAY' : '+ QUEUE',
                          label: `${card.room.place === 'play' ? 'Play in your room' : 'Add to your queue'}: ${card.title}`,
                          disabled: said === 'sending',
                          data: 'browsed-room',
                          draw: (className, text) => (
                            <button type="button" onClick={card.room?.send} disabled={said === 'sending'} aria-label={`${card.room?.place === 'play' ? 'Play in your room' : 'Add to your queue'}: ${card.title}`} className={className} data-browsed-room={card.room?.place} {...explain(card.room?.place === 'play' ? 'Plays this in your room.' : 'Adds this to your room\'s queue.', 'Your room is the stream room you are in; the video plays there for everyone in it.')}>
                              {text}
                            </button>
                          ),
                        }
                  }
                  end={card.feedback !== null ? <FeedbackKey item={card.feedback.item} why={card.why} onNotForMe={card.feedback.hide} inCard inKey /> : undefined}
                />
              </div>
            ) : (
            <div className={`flex flex-wrap items-center gap-1 ${view === 'list' || view === 'large' ? 'ml-auto' : ''} ${slot.keys}`} data-row-keys>
                <button type="button" onClick={card.open} aria-label={`Open "${card.title}" in BROWSER`} className={PLATE} {...explain(card.openTip, 'Where you saw it before: nothing opens in a new tab.')}>
                  [ OPEN ]
                </button>
                {card.room !== null ? (
                  <button
                    type="button"
                    onClick={card.room.send}
                    disabled={said === 'sending'}
                    aria-label={`${card.room.place === 'play' ? 'Play in your room' : 'Add to your queue'}: ${card.title}`}
                    className={PLATE}
                    data-browsed-room={card.room.place}
                    {...explain(card.room.place === 'play' ? 'Plays this in your room now.' : 'Adds this to your queue.', "The same as BROWSER's MEDIA key: it goes where that last sent things.", NOTE.others)}
                  >
                    {card.room.place === 'play' ? '[ ▶ PLAY ]' : '[ + QUEUE ]'}
                  </button>
                ) : null}
                {card.feedback !== null ? <FeedbackKey item={card.feedback.item} why={card.why} onNotForMe={card.feedback.hide} inCard /> : null}
              </div>
            )}
          </div>
          {said !== undefined && said !== 'sending' ? (
            <p role="status" className={`${said.fault ? 'w-fit bg-bubble-pale px-1 text-label text-ink-bar' : 'px-1 text-label text-ink'} ${slot.more}`} data-browsed-said={card.room?.place}>
              {said.words}
            </p>
          ) : null}
        </div>
      </div>
    </li>
  );
}


