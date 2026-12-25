/**
 * WEB, the key on MEDIA's search box (Luke, 2026-12-16: "Yes, add WEB"): ordinary web pages for some words. SERVER ONLY.
 *
 * First, when the site is told where it is (`SEARXNG_URL`): SearXNG on SERVER itself (scripts/host/searxng/), which asks
 * DuckDuckGo and Bing (SPEC-search-everything.md, Luke 2026-12-23). Down, slow or empty, the two below answer as before.
 *
 * Two outside searches, both among BROWSER's own engines (app/lib/seeing/search.ts), both with a JSON answer, no key of ours and no
 * account: Marginalia first, Wiby when Marginalia does not answer or finds nothing. They cover the smaller, older web, not everything.
 * DuckDuckGo, BROWSER's first choice, has no such answer: reading its results page would be scraping, which needs Luke's own word.
 *
 * - The words go out from this server alone: no address, account or cookie of the reader, and no contact of the owner either.
 * - Nothing here writes the words down: no log, no cache (never `cachedFetch`, which keeps answers on the disk).
 * - What comes back is untrusted: plain text only, and only addresses `judgeAddress` lets through (http and https, ordinary ports, a
 *   public name that is not ours). No page is fetched: that happens when a reader opens one, in BROWSER.
 */
import type { SiteProblem, SiteResult } from '../../../components/media-card/site-results';
import { judgeAddress } from '../public-address';
import { safeFetchJson, SafeFetchError, type FetchLike } from '../safe-fetch';
import { sanitiseText } from '../sanitise';

/** How many pages one search may show. */
export const SITES_MOST = 20;
/** One source is given this long; two of them are the longest a reader waits. */
export const SITES_TIMEOUT_MS = 6_000;
const ANSWER_BYTES = 512 * 1024;
/** BROWSER opens nothing longer (seeing/address.ts `ADDRESS_MOST`). */
const ADDRESS_MOST = 2_000;
const TITLE_MOST = 160;
const SAYS_MOST = 300;
/** The site's name and nothing else: `userAgent()` may carry the owner's contact, which has no place beside somebody's words. */
const AGENT = 'DebaserSiteWEB/1.0 (+https://debaser.site)';

type Raw = { url: unknown; title: unknown; says: unknown };
type SiteSource = {
  name: string;
  host: string;
  headers?: Readonly<Record<string, string>>;
  address: (words: string) => string;
  /** The rows of its answer, or null when the answer is not one of its own. */
  rows: (answer: unknown) => Raw[] | null;
};

const record = (value: unknown): Record<string, unknown> => (typeof value === 'object' && value !== null ? (value as Record<string, unknown>) : {});

export const SITE_SOURCES: readonly SiteSource[] = [
  {
    // `public` is the word Marginalia prints in its own manual for anybody to use: shared by everyone, so it can be busy.
    name: 'MARGINALIA',
    host: 'api2.marginalia-search.com',
    headers: { 'API-Key': 'public' },
    address: (words) => `https://api2.marginalia-search.com/search?${new URLSearchParams({ query: words, count: String(SITES_MOST) })}`,
    rows: (answer) => {
      const { results } = record(answer);
      return Array.isArray(results) ? results.map(record).map(({ url, title, description }) => ({ url, title, says: description })) : null;
    },
  },
  {
    name: 'WIBY',
    host: 'wiby.me',
    address: (words) => `https://wiby.me/json/?${new URLSearchParams({ q: words })}`,
    // A plain list; its last entry may only say where the next page starts, and has no address.
    rows: (answer) => (Array.isArray(answer) ? answer.map(record).map(({ URL: url, Title, Snippet, Description }) => ({ url, title: Title, says: Snippet || Description })) : null),
  },
];

/** The rows a reader may be shown: plain words, addresses that may be opened, each once. */
export function cleanSites(rows: readonly Raw[]): SiteResult[] {
  const seen = new Set<string>();
  const sites: SiteResult[] = [];
  for (const { url, title, says } of rows) {
    if (sites.length >= SITES_MOST) break;
    if (typeof url !== 'string') continue;
    const verdict = judgeAddress(url.trim());
    if (!verdict.ok || verdict.url.href.length > ADDRESS_MOST || seen.has(verdict.url.href)) continue;
    seen.add(verdict.url.href);
    const site = verdict.host.replace(/^www\./, '');
    sites.push({ address: verdict.url.href, site, title: sanitiseText(title, TITLE_MOST) || site, says: sanitiseText(says, SAYS_MOST) });
  }
  return sites;
}

export type SitesFound = { source: string; sites: SiteResult[] } | { problem: SiteProblem };

/** SearXNG is only ever on this machine: any other address is ignored, so this never reaches into the house or out of it. */
const LOCAL_ADDRESS = /^http:\/\/127\.0\.0\.1:\d{2,5}$/;
export const SEARXNG_TIMEOUT_MS = 4_000;

/** SearXNG's rows, or null when it isn't there or isn't answering. Words go by POST, so they are in no address. */
async function localRows(base: string, words: string, deps: { fetch: FetchLike; signal?: AbortSignal; timeoutMs?: number }): Promise<Raw[] | null> {
  const timeout = AbortSignal.timeout(deps.timeoutMs ?? SEARXNG_TIMEOUT_MS);
  const response = await deps.fetch(`${base}/search`, { method: 'POST', redirect: 'manual', credentials: 'omit', headers: { 'Content-Type': 'application/x-www-form-urlencoded', Accept: 'application/json' }, body: new URLSearchParams({ q: words, format: 'json' }).toString(), signal: deps.signal ? AbortSignal.any([timeout, deps.signal]) : timeout });
  if (!response.ok) return null;
  const body = await response.arrayBuffer();
  if (body.byteLength > ANSWER_BYTES) return null;
  const { results } = record(JSON.parse(new TextDecoder().decode(body)));
  return Array.isArray(results) ? results.map(record).map(({ url, title, content }) => ({ url, title, says: content })) : null;
}

function problemOf(failure: unknown): SiteProblem {
  if (failure instanceof SafeFetchError) {
    if (failure.status === 429 || failure.status === 503) return 'busy';
    if (failure.message === 'timed out') return 'slow';
  }
  return 'failed';
}

/**
 * The pages for some words (already `searchText`): the first source that finds any. When none does, the first source's own outcome is
 * the answer, so "nothing found" is only ever said when the first one was really asked and found nothing.
 */
export async function findSites(words: string, deps: { fetch: FetchLike; signal?: AbortSignal; timeoutMs?: number; searxng?: string }): Promise<SitesFound> {
  if (deps.searxng !== undefined && LOCAL_ADDRESS.test(deps.searxng)) {
    const sites = cleanSites((await localRows(deps.searxng, words, deps).catch(() => null)) ?? []);
    if (sites.length > 0) return { source: 'SEARXNG', sites };
  }
  let first: SitesFound | null = null;
  for (const source of SITE_SOURCES) {
    if (deps.signal?.aborted === true) break;
    let found: SitesFound;
    try {
      const rows = source.rows(
        await safeFetchJson(source.address(words), {
          allowedHosts: [source.host],
          fetchImpl: deps.fetch,
          timeoutMs: deps.timeoutMs ?? SITES_TIMEOUT_MS,
          maxBytes: ANSWER_BYTES,
          userAgent: AGENT,
          ...(source.headers ? { headers: source.headers } : {}),
          ...(deps.signal ? { signal: deps.signal } : {}),
        }),
      );
      found = rows === null ? { problem: 'failed' } : { source: source.name, sites: cleanSites(rows) };
    } catch (failure) {
      found = { problem: problemOf(failure) };
    }
    if ('sites' in found && found.sites.length > 0) return found;
    first ??= found;
  }
  return first ?? { problem: 'failed' };
}
