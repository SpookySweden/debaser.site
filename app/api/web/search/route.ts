import { attributesOf, hasAttributes, matchesAttributes } from '../../../lib/web/attribute-filters';
import { iconHelper } from '../../../lib/web/icons/helper';
import type { SourceFacts } from '../../../lib/web/source-facts';
import { looksLikeLink } from '../../../lib/web/link-shape';
import { filterLanguage } from '../../../lib/web/language';
import { compareItems } from '../../../lib/web/paging';
import { authorWords, searchText } from '../../../lib/web/search';
import { cachedFetch } from '../../../lib/web/search/cached-fetch';
import { liveFetch } from '../../../lib/web/search/live-fetch';
import { SEARCH_PROVIDERS } from '../../../lib/web/search/index';
import { parseLink, resolveLink } from '../../../lib/web/search/link';
import { peertubeHosts } from '../../../lib/web/search/peertube-index';
import { clientAddress, makeDailyBudgets, makeRateLimiter } from '../../../lib/web/search/rate-limit';
import { searchEverywhere } from '../../../lib/web/search/run';
import { SEARCH_KINDS, SEARCH_ORDERS } from '../../../lib/web/search/types';
import { PLATFORM_LABELS, type WebItem } from '../../../lib/web/types';
import { dropShorts } from '../../../lib/web/search/shorts-check';
import { anchorsWildcard, ASKED_ONLY_WHEN_CHOSEN, boxFromAddress, parseWebSearch } from '../../../lib/web/web-filters';
import { noteSeenLater } from '../../../lib/web/seen-items';
import { pictureGuard } from '../../../lib/web/pictures/guard';
import { wildcardSearch } from '../../../lib/web/wildcard-search';

/**
 * WEB search everywhere (SPEC-web-search.md):
 *
 *   GET /api/web/search?q=<words>[&dur=<short|medium|long>][&since=<date>][&until=<date>][&lic=<pd|cc|open>][&from=<a creator>][&provider=<one platform>][&order=<relevance|popular|newest|oldest>][&live=1][&cursor=<from the last answer>]
 *     -> { items, statuses: [{ platform, label, problem }], nextCursor }
 *
 * `order` (SPEC-web-sort.md): each provider's own order for it, or "NO POPULARITY ORDER" / "CAN'T SORT BY DATE"
 * for one that has none. Without it, each platform's best match, the list newest first (as before sorting existed).
 * `live=1` (SPEC-live-streams.md, the `[ ● LIVE ]` key): only what is on now, from the providers that can say (Twitch,
 * YouTube), kept a minute on the server instead of a day. Twitch's keys are read here, like YouTube's, and never answered.
 * A count or rating may decide the order on the server; none is ever part of an answer.
 * `typing=1` (SEARCH, as you type): no YouTube key, and no source that keeps a daily allowance.
 *
 * The page asks each provider on its own (`provider=youtube`, ...), all at once, so each one's results show
 * the moment they arrive instead of waiting for the slowest. Without `provider` every provider is asked.
 *   GET /api/web/search?q=<a pasted address>
 *     -> { items: [the one item] or [], statuses: [], nextCursor: null, link: 'found' | 'unknown' | 'not-found' | 'no-answer' }
 *
 * Asks every provider at once (lib/web/search/run.ts), each through `safe-fetch` with its own time limit, and
 * answers one list, newest first, with one plain problem per provider that failed. Only the words of the
 * search go anywhere (`searchText`: letters and digits, at most 8 words). Platform answers are cached on the
 * server for a day. Limited per address. A pasted address is never fetched: lib/web/search/link.ts reads the
 * platform and id out of it and asks the platform's own API about that id. The YouTube key is read here, on the server, and is never part
 * of an answer: the provider only ever reports "NOT SET UP" or another fixed phrase.
 */

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
/** The slowest provider waits 20s; nothing here outlives that by much. */
export const maxDuration = 30;

/** Longer than any search needs, so a pasted link fits; the words of a search are cut to 100 anyway. */
const MAX_Q_LENGTH = 600;
const LINK_TIMEOUT_MS = 15_000;
// One search is one request per provider (five), so 60 a minute is twelve searches; the platforms' own
// quotas are guarded by the daily budgets below, not by this.
const perAddress = makeRateLimiter(60, 60_000);
const perInstance = makeRateLimiter(600, 60_000);
const dailyBudgets = makeDailyBudgets(SEARCH_PROVIDERS);

const hostOf = (address: string): string => {
  try {
    return new URL(address).hostname;
  } catch {
    return '';
  }
};

function json(body: Record<string, unknown>, status: number, cacheable = false): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      'Content-Type': 'application/json',
      // Never kept by Vercel's edge (each answer is asked for afresh and limited per address). The reader's own browser
      // may keep a complete one for a few minutes;
      // the platforms' answers are still cached on the server for a day (cached-fetch.ts).
      'Cache-Control': cacheable ? 'private, max-age=300' : 'no-store',
    },
  });
}

export async function GET(request: Request): Promise<Response> {
  // Open to signed-out visitors too, like all of MEDIA since 2026-11-09 (web-session.ts).
  const address = clientAddress(request.headers);
  if (!perAddress.allow(address) || !perInstance.allow('all')) {
    return json({ error: 'Too many searches. Wait a minute and try again.' }, 429);
  }

  const params = new URL(request.url).searchParams;
  const q = params.get('q') ?? '';
  const cursor = params.get('cursor');
  const only = params.get('provider');
  // Without `provider`, every source an ALL search asks: KINO only ever when named (web-filters.ts `sourcesToAsk`).
  const named = only === null ? SEARCH_PROVIDERS.filter((provider) => !ASKED_ONLY_WHEN_CHOSEN.includes(provider.platform)) : SEARCH_PROVIDERS.filter((provider) => provider.platform === only);
  // `typing=1`, sent by SEARCH while the words are still being typed: they may be half a word, so nobody's allowance for the
  // day is spent on them. YouTube is asked without its key (InnerTube only), and a source with a daily limit of its own
  // (Openverse) waits for Enter.
  const typing = params.get('typing') === '1';
  const providers = typing ? named.filter((provider) => !provider.dailyBudget || provider.spendsOwnBudget) : named;
  if (providers.length === 0) return json({ error: 'There is no such source.' }, 400);
  if (q.length > MAX_Q_LENGTH || (cursor !== null && cursor.length > 1500)) {
    return json({ error: 'That search is too long.' }, 400);
  }
  // `vibe=on`: mood and tag words (search-intent.ts). `keyword=<number>`: KINO only, a TMDB keyword from /api/web/related.
  const vibe = params.get('vibe') === 'on';
  // `details=1`, sent by SEARCH alone: what the sources also said (views, size, the maker's icon), beside the items. Without
  // it the answer is as it always was (MEDIA shows no counts).
  const details = params.get('details') === '1';
  const keywordParam = params.get('keyword');
  const keyword = keywordParam !== null && /^[1-9][0-9]{0,8}$/.test(keywordParam) ? Number(keywordParam) : undefined;
  const order = SEARCH_ORDERS.find((value) => value === params.get('order'));
  // `lang=<code>` (M13, the LANGUAGE filter): a language the providers that can ask their platform by language pass on.
  const lang = filterLanguage(params.get('lang') ?? undefined) ?? undefined;
  const live = params.get('live') === '1';
  // `dur=` `since=` `until=` `lic=` (LENGTH, DATE, LICENCE), read as the page's address is; junk is dropped.
  const attributes = attributesOf(parseWebSearch(boxFromAddress({ get: (name) => (['dur', 'since', 'until', 'lic'].includes(name) ? params.get(name) : null) })));
  const deps = {
    fetch: cachedFetch,
    liveFetch,
    env: {
      YOUTUBE_API_KEY: typing ? undefined : process.env.YOUTUBE_API_KEY,
      TMDB_READ_TOKEN: process.env.TMDB_READ_TOKEN,
      TWITCH_CLIENT_ID: process.env.TWITCH_CLIENT_ID,
      TWITCH_CLIENT_SECRET: process.env.TWITCH_CLIENT_SECRET,
    },
    ...(live ? { live } : {}),
    ...(hasAttributes(attributes) ? { attributes } : {}),
    // No YouTube Shorts in an answer (shorts-check.ts): asked of YouTube's own /shorts/ page, plain fetch (never the cache).
    dropShorts: (items: WebItem[]) => dropShorts(items),
    ...(vibe ? { vibe } : {}),
    ...(lang !== undefined ? { lang } : {}),
    ...(keyword !== undefined && only === 'kino' ? { keyword } : {}),
    ...(order !== undefined ? { order } : {}),
  };

  if (looksLikeLink(q)) {
    const hosts = await peertubeHosts(cachedFetch);
    const link = parseLink(q, hosts);
    if (link === null) return json({ items: [], statuses: [], nextCursor: null, link: 'unknown' }, 200, true);
    let timer: ReturnType<typeof setTimeout> | undefined;
    try {
      const item = await Promise.race([
        resolveLink(link, { ...deps, peertubeHosts: hosts }),
        new Promise<never>((_, reject) => {
          timer = setTimeout(() => reject(new Error('slow')), LINK_TIMEOUT_MS);
        }),
      ]);
      if (item !== null) {
        noteSeenLater(request, [item]);
        pictureGuard().sent([item.id]);
      }
      return item === null
        ? json({ items: [], statuses: [], nextCursor: null, link: 'not-found' }, 200)
        : json({ items: [item], statuses: [], nextCursor: null, link: 'found' }, 200, true);
    } catch {
      // A failure says only that the platform did not answer; nothing of the error is passed on.
      return json({ items: [], statuses: [], nextCursor: null, link: 'no-answer' }, 200);
    } finally {
      clearTimeout(timer);
    }
  }

  // `from=<a creator>`: only that creator's items (search.ts `authorWords`; one creator per search everywhere).
  const author = authorWords(params.get('from'));
  const words = searchText(q);
  if (words === null && author === null && deps.keyword === undefined) return json({ error: 'Type a word to search for.' }, 400);

  // `type=<video|audio|image|text>`: a provider that can ask its platform for one kind does; anything else is no filter.
  const type = params.get('type');
  const kind = SEARCH_KINDS.find((value) => value === type);
  // Media servers with no list file (`listPath: '*'`): TMDB's films and shows for the words, one row each with a
  // button per such server (wildcard-search.ts). Only on a first page of plain words, video or any kind, and only
  // with the first provider's answer: the page asks each provider on its own, so this goes out once per search.
  // Not under POPULAR: those titles have no popularity to be ordered by (SPEC-web-sort.md).
  const withWildcard = !live && words !== null && cursor === null && author === null && (kind === undefined || kind === 'video') && order !== 'popular' && anchorsWildcard(only, providers.includes(SEARCH_PROVIDERS[0]));
  const everywhere = searchEverywhere(words ?? '', cursor, providers, { ...deps, spendBudget: dailyBudgets(address) }, author, kind);
  const [result, wildcard] = await Promise.all([
    everywhere,
    withWildcard ? wildcardSearch(words, { fetch: cachedFetch, token: process.env.TMDB_READ_TOKEN }) : Promise.resolve([]),
  ]);
  const statuses = result.statuses.map((status) => ({ ...status, label: PLATFORM_LABELS[status.platform] }));
  // A live answer is never kept by the browser either: what is on changes by the minute.
  const complete = !live && !result.items.some((item) => item.live === true) && statuses.every((status) => status.problem === null);
  // In an order, the provider's own order is kept and the media servers' titles follow it (the page places them).
  // A word search filtered to one provider (Luke, 2026-11-13: BOOKS for "dune frank herbert") also keeps the provider's
  // order, so a relevance-ranked match stays at the top instead of being re-sorted by date.
  const keepProviderOrder = order !== undefined || (words !== null && only !== null && only.length > 0);
  const titles = wildcard.filter((item) => matchesAttributes(item, attributes));
  const items = keepProviderOrder ? [...result.items, ...titles] : [...result.items, ...titles].sort(compareItems);
  // Names only, once the answer has gone: what appeared gets Claude's words in the next batch (SPEC-tag-station.md).
  noteSeenLater(request, items);
  // The ids sent out here are the ones the picture helper may look for (pictures/guard.ts).
  pictureGuard().sent(items.map((item) => item.id));
  if (!details) return json({ items, statuses, nextCursor: result.nextCursor }, 200, complete);
  const facts: Record<string, SourceFacts> = { ...result.facts };
  const pictured = items.flatMap((item) => (result.icons?.[item.id] ? [{ id: item.id, address: result.icons[item.id], itemHost: hostOf(item.url) }] : []));
  for (const [id, ref] of Object.entries(await iconHelper().channelRefs(pictured))) facts[id] = { ...facts[id], makerIcon: ref };
  return json({ items, statuses, nextCursor: result.nextCursor, facts }, 200, complete);
}
