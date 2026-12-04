import type { WebStreamItem } from '../../web/dedupe';
import { DEFAULT_PAGE_SIZE, MAX_PAGE_SIZE } from '../../web/paging';
import { askBrief } from '../../web/use-brief';
import { readingPage } from '../../web/brief/reading-search';
import { loadLiveNow, searchEverywhere, type LinkOutcome, type ProviderLine } from '../../web/everywhere-client';
import { looksLikeLink } from '../../web/link-shape';
import type { ListOrder } from '../../web/live-merge';
import { getWebRepository } from '../../web/repository';
import { searchText } from '../../web/search';
import { authorsOf, isReadingSource, parseWebSearch, sortOf, sourcesToAsk, type SourceValue, type WebSearch } from '../../web/web-filters';
import type { WebPlatform } from '../../web/types';
import { canSort, searchOrder, type SortChoice } from '../../web/web-sort';

/**
 * MEDIA's search and feed rules, for the phone's MEDIA screen (SPEC-android-app.md, step 4). A COPY of the glue the
 * desktop keeps inline in `app/components/WebStream.tsx` (the coordinator, 2026-12-01: "copy now, with a same-order proof,
 * lift later as its own card"). Every function names the desktop lines it mirrors; `docs/phone.md` lists them, and the
 * drive `scripts/drive-phone-media.cjs` proves the two lists come out in the same order on the same data. The default
 * feed's loading and ranking, with its helpers (`plainFilters`, `MixLanes`, `filedWithMaker`, `sharedInPool`, the feed's
 * constants), is no longer copied: both screens use `app/lib/web/use-ranked-feed.ts` (R1201-12). What is left here is the
 * search's.
 *
 * Everything the glue calls (the repository, the ranker, the profile, the live merge, the filters) is imported, never
 * copied.
 */

/** The SOURCE, TYPE, `from:`, VIBE and SORT filters a list is shown under. WebStream.tsx `Filters`. */
export type Filters = Pick<WebSearch, 'source' | 'type' | 'authors' | 'vibe' | 'sort' | 'lang' | 'live'>;

/** What the list shows. WebStream.tsx `Shown`. */
export type Shown = { kind: 'stream'; filters: Filters } | { kind: 'search'; query: string; filters: Filters; picked?: boolean } | { kind: 'link'; link: string };

/** Who a search is still waiting on: the saved stream, or a live source. WebStream.tsx `Source`. */
export type Source = 'stream' | WebPlatform;

export type SourcePage = { items: WebStreamItem[]; nextCursor: string | null; problems?: ProviderLine[]; link?: LinkOutcome | null };

/** WebStream.tsx `MORE_ROWS`, `MAX_PULLS`. */
export const MORE_ROWS = 20;
export const MAX_PULLS = 8;

/** What the box asks for. WebStream.tsx `requestFor`. */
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
  };
  const query = searchText(parsed.text);
  if (query === null && authorsOf(filters).length === 0) return { kind: 'stream', filters };
  return { kind: 'search', query: query ?? '', filters };
}

/** A search in the page's words: `"TRAINS"`, `FROM PRELINGER: "TRAINS"`. WebStream.tsx `searchWordsShown`. */
export function searchWordsShown(query: string, filters: Filters): string {
  const authors = authorsOf(filters);
  const words = query === '' ? '' : `"${query}"`;
  if (authors.length === 0) return words.toUpperCase();
  return `FROM ${authors.join(' OR ')}${words === '' ? '' : `: ${words}`}`.toUpperCase();
}

/** The filters a source's rows are held to. WebStream.tsx `readingAware`. */
export function readingAware<F extends { source: SourceValue }>(source: Source, filters: F): F {
  return isReadingSource(source) ? { ...filters, source: 'all' } : filters;
}

/** WebStream.tsx `swapsOnly`. */
export function swapsOnly(source: Source, shown: Shown): boolean {
  return source === 'stream' && shown.kind === 'search' && sortOf(shown.filters).sort === 'popular' && shown.filters.source === 'kino';
}

/** The sources a request asks. WebStream.tsx `sourcesFor`. */
export function sourcesFor(shown: Shown): Source[] {
  if (shown.kind === 'link') return ['youtube'];
  if (isReadingSource(shown.filters.source)) return canSort(shown.filters.source, sortOf(shown.filters)) ? [shown.filters.source] : [];
  const plan = sourcesToAsk(shown.filters);
  const stream: Source[] = plan.stream ? ['stream'] : [];
  if (shown.kind === 'stream' && shown.filters.live === true) return plan.live.includes('twitch') ? ['twitch'] : [];
  if (shown.kind === 'stream') return stream;
  return [...stream, ...plan.live].filter((source) => canSort(source, sortOf(shown.filters)) || swapsOnly(source, shown));
}

/** The sources a search leaves out because they have no such order. WebStream.tsx `unsortedFor`. */
export function unsortedFor(shown: Shown): Source[] {
  if (shown.kind === 'link') return [];
  if (isReadingSource(shown.filters.source)) return canSort(shown.filters.source, sortOf(shown.filters)) ? [] : [shown.filters.source];
  if (shown.kind !== 'search') return [];
  const plan = sourcesToAsk(shown.filters);
  return [...(plan.stream ? (['stream'] as Source[]) : []), ...plan.live].filter((source) => !canSort(source, sortOf(shown.filters)) && !swapsOnly(source, shown));
}

/** The order a list is in. WebStream.tsx `orderFor`. */
export function orderFor(shown: Shown): ListOrder {
  const choice: SortChoice = shown.kind === 'search' || (shown.kind === 'stream' && isReadingSource(shown.filters.source)) ? sortOf(shown.filters) : { sort: 'date', dir: 'desc' };
  return choice.sort === 'date' ? { kind: 'date', dir: choice.dir } : { kind: 'turns' };
}

/** One page from one source. WebStream.tsx `readSource` (the main list's way: `sorted` always on, no keyword). */
export function readSource(source: Source, what: Shown, after: string | null): Promise<SourcePage> {
  const repository = getWebRepository();
  const order = what.kind === 'search' ? searchOrder(sortOf(what.filters)) : undefined;
  if (isReadingSource(source) && what.kind !== 'link') {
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
      : repository.listItems({ cursor: after, limit: MAX_PAGE_SIZE }).then(async (page) => {
          const words = await repository.itemWords(page.items.map((item) => item.id)).catch(() => new Map<string, string[]>());
          return { ...page, items: page.items.map((item) => ({ ...item, pickWords: words.get(item.id), pickPage: after ?? '' })) };
        });
  }
  if (what.kind === 'link') return searchEverywhere(what.link, after);
  if (what.kind === 'stream') return after === null ? loadLiveNow().then((items) => ({ items, nextCursor: null })) : Promise.resolve({ items: [], nextCursor: null });
  return searchEverywhere(what.kind === 'search' ? what.query : '', after, source, authorsOf(what.filters)[0] ?? null, what.filters.type, {
    vibe: what.filters.vibe === true,
    ...(order !== undefined ? { order } : {}),
    ...(what.filters.lang !== undefined ? { lang: what.filters.lang } : {}),
    ...(what.filters.live === true ? { live: true } : {}),
  });
}
