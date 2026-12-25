import { compareItems } from '../paging';
import { compareByDate, takeTurns } from '../web-sort';
import { matchesAuthor, MAX_QUERY_WORDS } from '../search';
import { SafeFetchError } from '../safe-fetch';
import type { SourceFacts } from '../source-facts';
import type { WebItem, WebPlatform } from '../types';
import { decodeSearchCursor, encodeSearchCursor, type SearchCursor } from './cursor';
import type { SearchKind } from './types';
import { SearchProblemError, type ProviderPage, type SearchDeps, type SearchProblem, type SearchProvider } from './types';

/**
 * One search across every provider (SPEC-web-search.md). SERVER ONLY.
 *
 * - every provider is asked at once, each with its own time limit, so none holds up the others for longer
 *   than its own wait (the slowest, Openverse, is 20s);
 * - a provider that fails or is too slow becomes one plain line ("OPENVERSE: NO ANSWER") and the rest still show;
 * - the results are one list, newest first; LOAD MORE asks each provider that had more for its own next page.
 *
 * With an order (`deps.order`, SPEC-web-sort.md) each provider is asked for it, and one that cannot give it is not
 * asked at all: its line says "NO POPULARITY ORDER" or "CAN'T SORT BY DATE". Each provider's own order is kept; the
 * list is by date for DATE, and the providers taking turns for BEST MATCH and POPULAR. (The page asks each provider
 * on its own and joins them itself, live-merge.ts, so this mixing is for a request without `provider`.)
 */

/** What became of one provider in this search: null when it answered (even with nothing). */
export type ProviderStatus = { platform: WebPlatform; problem: SearchProblem | null };

export type EverywhereResult = { items: WebItem[]; statuses: ProviderStatus[]; nextCursor: string | null; /** For the items kept, what their sources also said (providers/facts.ts). */ facts?: Record<string, SourceFacts>; icons?: Record<string, string> };

/** Grace on top of a provider's own fetch timeout, for parsing; past it the route stops waiting. */
const GRACE_MS = 1_500;

/** A failure, as the one fixed phrase the page shows. */
export function problemOf(error: unknown): SearchProblem {
  if (error instanceof SearchProblemError) return error.problem;
  if (error instanceof SafeFetchError) {
    if (error.status === undefined) return 'NO ANSWER';
    return error.status === 429 ? 'DAILY LIMIT REACHED' : 'COULD NOT READ';
  }
  return 'COULD NOT READ';
}

function withTimeout<T>(work: Promise<T>, ms: number): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeout = new Promise<never>((_, reject) => {
    timer = setTimeout(() => reject(new SearchProblemError('NO ANSWER')), ms);
  });
  return Promise.race([work, timeout]).finally(() => clearTimeout(timer));
}

/**
 * `cursor` null is a new search (every provider, first page); otherwise only the providers it names. An
 * unreadable cursor is treated as the end of the results, never as a new search.
 *
 * `author` (a `from:` creator's words, search.ts `authorWords`): a provider that can filter by creator
 * (`byAuthor`) is handed it; the others search the name as extra words. Either way only items whose creator
 * matches are kept, so a platform without a creator filter finds fewer, never someone else's.
 */
export async function searchEverywhere(
  words: string,
  cursor: string | null,
  providers: readonly SearchProvider[],
  deps: SearchDeps = {},
  author: readonly string[] | null = null,
  kind?: SearchKind,
): Promise<EverywhereResult> {
  const platforms = providers.map((provider) => provider.platform);
  let pages: Partial<Record<WebPlatform, ProviderPage | null>>;
  if (cursor === null) {
    pages = Object.fromEntries(platforms.map((platform) => [platform, null]));
  } else {
    const decoded = decodeSearchCursor(cursor, platforms);
    if (decoded === null) return { items: [], statuses: [], nextCursor: null };
    pages = decoded;
  }

  const order = deps.order;
  const sorted = order !== undefined && order !== 'relevance';
  const canGive = (provider: SearchProvider) => !sorted || (provider.orders ?? []).includes(order);
  // The `[ ● LIVE ]` key (SPEC-live-streams.md): only the providers that can say what is on now are asked.
  const inCursor = providers.filter((provider) => provider.platform in pages && (deps.live !== true || provider.live === true));
  const asked = inCursor.filter(canGive);
  const name = author === null ? null : author.join(' ');
  const ask = (provider: SearchProvider) => {
    const page = pages[provider.platform] ?? null;
    if (name === null) return provider.search(words, page, deps, undefined, kind);
    if (provider.byAuthor) return provider.search(words, page, deps, name, kind);
    // The name first, then the words, within the usual word cap; the creator check below keeps the result right.
    return provider.search([...(author ?? []), ...words.split(' ').filter(Boolean)].slice(0, MAX_QUERY_WORDS).join(' '), page, deps, undefined, kind);
  };
  const settled = await Promise.allSettled(
    asked.map((provider) =>
      // A quota-limited provider over its day's budget is not asked at all.
      provider.dailyBudget && !provider.spendsOwnBudget && deps.spendBudget && !deps.spendBudget(provider.platform)
        ? Promise.reject(new SearchProblemError('DAILY LIMIT REACHED'))
        : withTimeout(ask(provider), (sorted ? (provider.sortedTimeoutMs ?? provider.timeoutMs) : provider.timeoutMs) + GRACE_MS),
    ),
  );

  const statuses: ProviderStatus[] = inCursor
    .filter((provider) => !canGive(provider))
    .map((provider) => ({ platform: provider.platform, problem: order === 'popular' ? 'NO POPULARITY ORDER' : "CAN'T SORT BY DATE" }));
  const next: SearchCursor = {};
  const seen = new Set<string>();
  const lists: WebItem[][] = [];
  const facts: Record<string, SourceFacts> = {};
  const icons: Record<string, string> = {};
  settled.forEach((outcome, index) => {
    const { platform, alsoAnswersFor = [] } = asked[index];
    if (outcome.status === 'rejected') {
      statuses.push({ platform, problem: problemOf(outcome.reason) });
      return;
    }
    statuses.push({ platform, problem: outcome.value.note ?? null });
    // A provider answers only for itself (and any platform it names in code, `alsoAnswersFor`): an item claiming
    // another platform is dropped. LENGTH, DATE and LICENCE drop nothing here: the page holds rows to them
    // (`matchesFilters`), and live-merge.ts needs every row's date to know where the source has got to.
    const own: WebItem[] = [];
    for (const item of outcome.value.items) {
      if (author !== null && !matchesAuthor(item, [author])) continue;
      if ((item.platform === platform || alsoAnswersFor.includes(item.platform)) && !seen.has(item.id)) {
        seen.add(item.id);
        own.push(item);
        if (outcome.value.facts?.[item.id] !== undefined) facts[item.id] = outcome.value.facts[item.id];
        if (outcome.value.icons?.[item.id] !== undefined) icons[item.id] = outcome.value.icons[item.id];
      }
    }
    lists.push(own);
    if (outcome.value.next !== null) next[platform] = outcome.value.next;
  });

  // No YouTube Shorts (shorts-check.ts): the marked ones, then the ones YouTube confirms, from every list before it is merged.
  if (deps.dropShorts !== undefined) {
    const drop = deps.dropShorts;
    const cleaned = await Promise.all(lists.map((list) => (list.some((item) => item.platform === 'youtube') ? drop(list).catch(() => list) : Promise.resolve(list))));
    lists.splice(0, lists.length, ...cleaned);
  }
  let items: WebItem[];
  if (order === undefined) items = lists.flat().sort(compareItems);
  else if (order === 'newest' || order === 'oldest') items = lists.flat().sort(compareByDate(order === 'newest' ? 'desc' : 'asc'));
  else items = takeTurns(lists);
  return { items, statuses, nextCursor: encodeSearchCursor(next), ...(Object.keys(facts).length > 0 ? { facts } : {}), ...(Object.keys(icons).length > 0 ? { icons } : {}) };
}
