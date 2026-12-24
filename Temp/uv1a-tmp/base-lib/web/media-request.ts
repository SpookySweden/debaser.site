/*
 * MEDIA's search rules, shared by the desktop page (app/components/WebStream.tsx) and the phone's MEDIA screen
 * (app/lib/phone/media/use-media-feed.ts, app/components/phone/media/PhoneMedia.tsx) (R1204-10). What the box asks for,
 * which sources a search asks and in what order, the order a list is in, one page from one source, and LOAD MORE's sizes.
 * They were WebStream.tsx's own, and the phone carried a copy of them in app/lib/phone/media/feed.ts; they are moved here
 * unchanged. The default feed's loading and ranking is app/lib/web/use-ranked-feed.ts (R1201-12).
 * Temp/check-search-shared.cjs fails if either screen defines one of them again.
 */
import { attributesOf } from './attribute-filters';
import type { WebStreamItem } from './dedupe';
import { DEFAULT_PAGE_SIZE, MAX_PAGE_SIZE } from './paging';
import { askBrief } from './use-brief';
import { readingPage } from './brief/reading-search';
import { loadLiveNow, searchEverywhere, type LinkOutcome, type ProviderLine } from './everywhere-client';
import { holdsAddress, looksLikeLink } from './link-shape';
import type { ListOrder } from './live-merge';
import { getWebRepository } from './repository';
import { searchText } from './search';
import { authorsOf, isReadingSource, parseWebSearch, sortOf, sourcesToAsk, type SourceValue, type WebSearch } from './web-filters';
import { PLATFORM_LABELS, type WebPlatform } from './types';
import { canSort, searchOrder, type SortChoice } from './web-sort';

/** The SOURCE, TYPE, `from:`, VIBE and SORT filters a list is shown under (web-filters.ts). */
export type Filters = Pick<WebSearch, 'source' | 'type' | 'authors' | 'vibe' | 'sort' | 'lang' | 'live' | 'dur' | 'since' | 'until' | 'lic'>;

/**
 * What the list shows: the stream (no words; filtered when filters are set), one search (the saved stream and
 * every live source the filters allow, together; its words may be none when it names a creator), or one pasted link.
 */
/**
 * `picked`: a search the page chose because the stream had nothing to show (recommend.ts). The box stays empty.
 * `address`: the box held an address (link-shape.ts `holdsAddress`). `query` is only its words, where an address can't be told from any
 * others, so it is said here and goes wherever the search does: WEB never sends those words out.
 */
export type Shown = { kind: 'stream'; filters: Filters } | { kind: 'search'; query: string; filters: Filters; picked?: boolean; address?: true } | { kind: 'link'; link: string };

/** Who a search is still waiting on: the saved stream, or a live source. */
export type Source = 'stream' | WebPlatform;

export const sourceLabel = (source: Source) => (source === 'stream' ? 'THE STREAM' : PLATFORM_LABELS[source]);

/** What the box asks for: a pasted address, the words of a search, or (no words) the stream, with its filters. */
export function requestFor(box: string): Shown {
  const parsed = parseWebSearch(box);
  if (looksLikeLink(parsed.text)) return { kind: 'link', link: parsed.text };
  const filters: Filters = {
    source: parsed.source,
    type: parsed.type,
    ...(parsed.authors ? { authors: parsed.authors } : {}),
    ...(parsed.vibe ? { vibe: true as const } : {}),
    ...(parsed.sort ? { sort: parsed.sort } : {}),
    ...(parsed.lang ? { lang: parsed.lang } : {}),
    ...(parsed.live ? { live: true as const } : {}),
    ...attributesOf(parsed),
  };
  const query = searchText(parsed.text);
  // A creator alone is a search too: every source is asked for their items.
  if (query === null && authorsOf(filters).length === 0) return { kind: 'stream', filters };
  return { kind: 'search', query: query ?? '', filters, ...(holdsAddress(parsed.text) ? { address: true as const } : {}) };
}

/** A search in the page's words: `"TRAINS"`, `FROM PRELINGER: "TRAINS"`, `FROM A OR B`. */
export function searchWordsShown(query: string, filters: Filters): string {
  const authors = authorsOf(filters);
  const words = query === '' ? '' : `"${query}"`;
  if (authors.length === 0) return words.toUpperCase();
  return `FROM ${authors.join(' OR ')}${words === '' ? '' : `: ${words}`}`.toUpperCase();
}

/**
 * The filters a source's rows are held to. A READING kind's rows came from the brief under that kind, so its news videos
 * (YOUTUBE rows) and lectures (ARCHIVE rows) count as the kind: only WHAT KIND, CREATOR and LANGUAGE apply to them.
 */
export function readingAware<F extends { source: SourceValue }>(source: Source, filters: F): F {
  return isReadingSource(source) ? { ...filters, source: 'all' } : filters;
}

/** The sources a request asks: a link is one live answer; otherwise whatever the filters allow, in the order chosen. */
export function sourcesFor(shown: Shown): Source[] {
  if (shown.kind === 'link') return ['youtube'];
  // READING (WHERE FROM's group, SPEC-media-feed.md): the brief alone, words or none; not under POPULAR (no counts).
  if (isReadingSource(shown.filters.source)) return canSort(shown.filters.source, sortOf(shown.filters)) ? [shown.filters.source] : [];
  const plan = sourcesToAsk(shown.filters);
  const stream: Source[] = plan.stream ? ['stream'] : [];
  // The `[ ● LIVE ]` key with no words: what is on now on Twitch (its own most-watched order); YouTube needs words.
  if (shown.kind === 'stream' && shown.filters.live === true) return plan.live.includes('twitch') ? ['twitch'] : [];
  // Live sources need words to search for; with none, the list is the stream alone.
  if (shown.kind === 'stream') return stream;
  return [...stream, ...plan.live].filter((source) => canSort(source, sortOf(shown.filters)) || swapsOnly(source, shown));
}

/** The sources a search leaves out because they have no such order: one plain line each (SPEC-web-sort.md). */
export function unsortedFor(shown: Shown): Source[] {
  if (shown.kind === 'link') return [];
  if (isReadingSource(shown.filters.source)) return canSort(shown.filters.source, sortOf(shown.filters)) ? [] : [shown.filters.source];
  if (shown.kind !== 'search') return [];
  const plan = sourcesToAsk(shown.filters);
  return [...(plan.stream ? (['stream'] as Source[]) : []), ...plan.live].filter((source) => !canSort(source, sortOf(shown.filters)) && !swapsOnly(source, shown));
}

/**
 * Under POPULAR with KINO the saved stream is still read, for the media servers' copies only: a server's row takes
 * its KINO row's place (so it sits where TMDB's rating put it) and never shows on its own.
 */
export function swapsOnly(source: Source, shown: Shown): boolean {
  return source === 'stream' && shown.kind === 'search' && sortOf(shown.filters).sort === 'popular' && shown.filters.source === 'kino';
}

/** The order a list is in: a search's SORT; the plain stream and a link, newest first. */
export function orderFor(shown: Shown): ListOrder {
  // A READING kind takes its SORT with no words too: the brief is in the page, so every order is free.
  const choice: SortChoice = shown.kind === 'search' || (shown.kind === 'stream' && isReadingSource(shown.filters.source)) ? sortOf(shown.filters) : { sort: 'date', dir: 'desc' };
  return choice.sort === 'date' ? { kind: 'date', dir: choice.dir } : { kind: 'turns' };
}

export type SourcePage = { items: WebStreamItem[]; nextCursor: string | null; problems?: ProviderLine[]; link?: LinkOutcome | null };

/**
 * One page from one source for a search, a link or the stream (the main list and each related section ask the same
 * way). `sorted`: in the search's SORT order (the main list); a related section asks for each site's best match.
 */
export function readSource(source: Source, what: Shown, after: string | null, keyword?: number, sorted = false, signal?: AbortSignal): Promise<SourcePage> {
  const repository = getWebRepository();
  const order = sorted && what.kind === 'search' ? searchOrder(sortOf(what.filters)) : undefined;
  if (isReadingSource(source) && what.kind !== 'link') {
    // READING: one kind of the brief the page already holds (use-brief.ts), searched and paged here; nothing new is asked.
    const asked = searchOrder(sortOf(what.filters));
    return askBrief().then((rows) => {
      const page = readingPage(rows, source, {
        query: what.kind === 'search' ? what.query : '',
        from: authorsOf(what.filters),
        anyWord: what.filters.vibe === true,
        order: asked === 'popular' ? 'relevance' : asked,
        cursor: after,
        limit: DEFAULT_PAGE_SIZE,
      });
      // `pickPage`: with no words the list is ordered for the reader a page at a time, so LOAD MORE never moves a row.
      return { items: page.items.map((item) => ({ ...item, alsoOn: [], pickPage: after ?? '' })), nextCursor: page.nextCursor };
    });
  }
  if (source === 'stream') {
    return what.kind === 'search'
      ? repository.searchItems({
          query: what.query,
          from: authorsOf(what.filters),
          cursor: after,
          limit: DEFAULT_PAGE_SIZE,
          ...(what.filters.vibe ? { anyWord: true } : {}),
          ...(order === 'oldest' ? { oldestFirst: true } : {}),
        })
      : // A whole page to choose from, since this list is ordered by what suits the reader, with Claude's words for each row.
        // Words that cannot be read only make the order plainer; they never stop the list.
        repository.listItems({ cursor: after, limit: MAX_PAGE_SIZE }).then(async (page) => {
          const words = await repository.itemWords(page.items.map((item) => item.id)).catch(() => new Map<string, string[]>());
          return { ...page, items: page.items.map((item) => ({ ...item, pickWords: words.get(item.id), pickPage: after ?? '' })) };
        });
  }
  if (what.kind === 'link') return searchEverywhere(what.link, after, undefined, null, 'all', {}, signal);
  // The `[ ● LIVE ]` key with no words: what is on now (`/api/web/live`), one page.
  if (what.kind === 'stream') return after === null ? loadLiveNow().then((items) => ({ items, nextCursor: null })) : Promise.resolve({ items: [], nextCursor: null });
  // A live source is asked about one creator at a time: the first.
  return searchEverywhere(what.kind === 'search' ? what.query : '', after, source, authorsOf(what.filters)[0] ?? null, what.filters.type, {
    vibe: what.filters.vibe === true,
    ...(keyword !== undefined ? { keyword } : {}),
    ...(order !== undefined ? { order } : {}),
    ...(what.filters.lang !== undefined ? { lang: what.filters.lang } : {}),
    ...(what.filters.live === true ? { live: true } : {}),
    ...attributesOf(what.filters),
  }, signal);
}

/** How many rows LOAD MORE adds by date before it stops asking (one page's worth). */
export const MORE_ROWS = 20;

/** How many single-source pages one LOAD MORE may ask by date, so a source with nothing new cannot spin. */
export const MAX_PULLS = 8;
