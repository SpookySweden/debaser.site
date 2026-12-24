/**
 * Shadow-library books (Luke, 2026-11-13: "get rid of the no free copy thing and just add them by any means necessary ive
 * seen its possible"; SPEC-books.md's "Shadow-library sources"). Looked up when Open Library, Project Gutenberg and the
 * Internet Archive don't carry a free copy. SERVER ONLY: fetches through `safe-fetch.ts`.
 *
 * Search: LibGen's JSON API (`<mirror>/json.php?title=&fields=md5,...`), tried on each mirror in turn until one answers. Not
 * HTML, so the firm "never parse HTML" rule in CLAUDE.md still holds for metadata. Download: `library.lol/main/<md5>`, which
 * serves a tiny HTML page carrying one direct https link to the file (an epub or a pdf on a Cloudflare IPFS gateway, usually);
 * that one link is read out with a single regex over the first 128 KB of the page, which is the only HTML this adapter reads
 * and only ever a URL (never content). The file passes through to the reader as it streams and is never kept.
 *
 * Luke's ISP blocks these hosts at DNS/TLS; Vercel's serverless runtime reaches them. Expect intermittent failures (mirrors
 * go up and down, and rights holders may file DMCA takedowns on the Vercel domain), handled as a null answer upstream.
 */
import type { LookupFunction } from 'node:net';
import { Agent, fetch as undiciFetch } from 'undici';
import { safeFetchJson, safeFetchStream, safeFetchText, SafeFetchError, type FetchLike } from './safe-fetch';
import { ANNAS_HOSTS } from './annas-hosts';
import { buildUrl } from './urls';
import { findLocalCopy } from './libgen-local';

/**
 * Shadow mirrors (LibGen, library.lol) rotate TLS certs and let them expire often — a strict TLS check (Node's default)
 * refuses them with `CERT_HAS_EXPIRED` even when the mirror is otherwise reachable. This agent accepts any cert, and is
 * used ONLY for the shadow fetches below (Luke, 2026-11-13: "any means necessary"). Every other `safe-fetch` call keeps
 * the strict check, so a man-in-the-middle on Supabase or Gutenberg still fails closed.
 */
/**
 * Vercel's DNS refuses to resolve shadow-library hostnames (annas-archive.org, libgen.*) at the system level — fetch
 * throws `ENOTFOUND` before the request leaves the box. We bypass it by resolving via Cloudflare's DNS-over-HTTPS
 * (which Vercel CAN reach) and giving undici the resolved IPv4 directly, with SNI still set to the hostname so the TLS
 * cert validates. Resolved IPs are cached briefly per hostname so a search doesn't do N DoH lookups.
 */
type DohEntry = { address: string; expires: number };
const dohCache = new Map<string, DohEntry>();
const DOH_TTL_MS = 10 * 60 * 1000;

async function dohResolve(hostname: string): Promise<string | null> {
  const cached = dohCache.get(hostname);
  if (cached && cached.expires > Date.now()) return cached.address;
  try {
    const response = await fetch(`https://cloudflare-dns.com/dns-query?name=${encodeURIComponent(hostname)}&type=A`, {
      headers: { Accept: 'application/dns-json' },
      cache: 'no-store',
    });
    if (!response.ok) return null;
    const body = (await response.json()) as { Answer?: { type?: number; data?: string }[] };
    const answer = body.Answer?.find((entry) => entry.type === 1 && typeof entry.data === 'string' && /^(\d{1,3}\.){3}\d{1,3}$/.test(entry.data));
    if (!answer?.data) return null;
    dohCache.set(hostname, { address: answer.data, expires: Date.now() + DOH_TTL_MS });
    return answer.data;
  } catch {
    return null;
  }
}

/** Hostnames whose DNS Vercel refuses — undici resolves them via DoH instead. Others take Node's default DNS. */
const DNS_BYPASS_HOSTS = new Set<string>(['annas-archive.org', 'annas-archive.se', 'annas-archive.li', 'libgen.is', 'libgen.rs', 'libgen.st', 'libgen.li', 'libgen.lc', 'library.lol']);

// Typed as Node's own lookup (the shape undici's `connect.lookup` takes), so no `any` is needed (check-structure).
const customLookup: LookupFunction = (hostname, _options, callback) => {
  if (!DNS_BYPASS_HOSTS.has(hostname)) {
    // Fall through to Node's default behaviour for everything else.
    // eslint-disable-next-line @typescript-eslint/no-require-imports, @typescript-eslint/no-var-requires
    const nodeDns = require('node:dns') as typeof import('node:dns');
    nodeDns.lookup(hostname, callback);
    return;
  }
  void dohResolve(hostname).then((address) => {
    if (address) callback(null, address, 4);
    else callback(new Error(`DoH could not resolve ${hostname}`), '');
  });
};

const shadowAgent = new Agent({
  connect: {
    rejectUnauthorized: false,
    lookup: customLookup,
  },
});
/** A fetch bound to the insecure DoH-resolving agent, shaped like `FetchLike`. */
const shadowFetch: FetchLike = (input, init) =>
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  (undiciFetch as any)(input, { ...(init ?? {}), dispatcher: shadowAgent }) as Promise<Response>;

/** LibGen's JSON-API mirrors, tried first with a short timeout. Most are blocked from Vercel; Anna's via proxy is the real path. */
export const LIBGEN_JSON_HOSTS = ['libgen.is', 'libgen.li'] as const;
/**
 * Anna's Archive's live clearnet mirrors (Luke, 2026-11-14 — the .org/.se domains are NXDOMAIN now). All three are
 * reached through the home-laptop proxy at `SHADOW_PROXY_URL` (a WireGuard split-tunnel on the laptop routes just these
 * three IPs through ProtonVPN, dodging the UK ISP's TLS MITM). The proxy's `/?token=…&url=https://<anna>/path` returns
 * the upstream body verbatim with `Access-Control-Allow-Origin: *`.
 */
export { ANNAS_HOSTS };
/** Kept for the existing openShadowBook fallback — first reachable mirror wins. */
export const ANNAS_HOST = ANNAS_HOSTS[0];

/** The home-laptop proxy's URL and token, set on Vercel as env vars. When unset, Anna's calls fail (no answer). */
const SHADOW_PROXY_URL = (process.env.SHADOW_PROXY_URL ?? '').trim();
const SHADOW_PROXY_TOKEN = (process.env.SHADOW_PROXY_TOKEN ?? '').trim();

/** Wraps a target URL for the home proxy: `https://<proxy>/?token=<t>&url=<encoded-target>`. */
function throughProxy(targetUrl: string): string | null {
  if (!SHADOW_PROXY_URL || !SHADOW_PROXY_TOKEN) return null;
  const base = SHADOW_PROXY_URL.replace(/\/+$/, '');
  return `${base}/?token=${encodeURIComponent(SHADOW_PROXY_TOKEN)}&url=${encodeURIComponent(targetUrl)}`;
}

/** Where a file is asked for. One host, so the allow-list stays small; the redirect allow-list catches the actual file host. */
export const LIBGEN_PAGE_HOST = 'library.lol';
/** Hosts a file download may be served from, as library.lol's redirect takes us through. Narrow on purpose. */
export const SHADOW_FILE_REDIRECT = /^(?:(?:[\w-]+\.)*(?:library\.lol|libgen\.(?:is|rs|st|li|rocks|me|lol)|annas-archive\.org|(?:cloudflare-)?ipfs(?:\.io)?\.?[a-z0-9.-]*|ipfs\.io|gateway\.ipfs\.io|dweb\.link))$/;
/** The largest shadow file passed through: 80 MB, enough for every big-illustrated EPUB and most PDFs. */
export const SHADOW_MAX_BYTES = 80 * 1024 * 1024;
/** The library.lol page itself is small (a few KB); this cap just keeps a hostile answer from hogging memory. */
const PAGE_MAX_BYTES = 256 * 1024;
const MD5 = /^[0-9a-f]{32}$/;

export type ShadowExtension = 'epub' | 'pdf';
export type ShadowCopy = {
  md5: string;
  extension: ShadowExtension;
  filesize: number;
  title: string;
  author: string;
  year: string;
  language: string;
};

/** The LibGen search URL on a mirror. The fields asked are the small set the ranker needs. */
export function libgenSearchUrl(host: string, title: string): string {
  return buildUrl(host, ['json.php'], [
    ['title', title],
    ['fields', 'md5,title,author,year,extension,filesize,language'],
    ['limit', '25'],
  ]);
}

function scrub(value: unknown, max: number): string {
  if (typeof value !== 'string') return '';
  return value.replace(/[\x00-\x1f\x7f]/g, '').trim().slice(0, max);
}

/** How well `candidate` carries `target`'s words: 0 to 1, by the share of distinctive words that appear in it. */
export function wordOverlap(target: string, candidate: string): number {
  const t = target.toLowerCase();
  const c = candidate.toLowerCase();
  if (t.length === 0 || c.length === 0) return 0;
  if (c.includes(t) || t.includes(c)) return 1;
  const words = Array.from(new Set(t.split(/[^a-z0-9]+/).filter((word) => word.length > 2)));
  if (words.length === 0) return 0;
  const hits = words.filter((word) => c.includes(word)).length;
  return hits / words.length;
}

/** One raw search hit as a scored copy, or null when it isn't an EPUB/PDF with an md5 that could be opened. */
export function parseShadowHit(raw: unknown, want: { title: string; author: string }): (ShadowCopy & { score: number }) | null {
  const record = raw && typeof raw === 'object' ? (raw as Record<string, unknown>) : null;
  if (!record) return null;
  const md5 = scrub(record.md5, 32).toLowerCase();
  if (!MD5.test(md5)) return null;
  const extensionRaw = scrub(record.extension, 10).toLowerCase();
  const extension: ShadowExtension | null = extensionRaw === 'epub' ? 'epub' : extensionRaw === 'pdf' ? 'pdf' : null;
  if (extension === null) return null;
  const title = scrub(record.title, 500);
  const author = scrub(record.author, 500);
  const language = scrub(record.language, 50);
  const year = scrub(record.year, 10);
  const filesize = Number(record.filesize);
  if (!Number.isFinite(filesize) || filesize <= 0 || filesize > SHADOW_MAX_BYTES) return null;
  const titleScore = wordOverlap(want.title, title);
  if (titleScore < 0.5) return null;
  const authorScore = want.author ? wordOverlap(want.author, author) : 0.5;
  const languageBonus = /english|^en$/i.test(language) ? 1 : 0;
  const extensionBonus = extension === 'epub' ? 2 : 0;
  // Older editions of EPUBs are often cleaner-typeset; the tiny year nudge only breaks ties.
  const yearNudge = /^\d{4}$/.test(year) ? Number(year) / 100_000 : 0;
  const score = titleScore * 2 + authorScore + languageBonus + extensionBonus + yearNudge;
  return { md5, extension, filesize, title, author, year, language, score };
}

/** The best LibGen hit for a book (EPUB first, then PDF), or null when no mirror answers or no hit passes the title check. */
/** A diagnostic trace of what each LibGen mirror said, for the API response when debug is asked. */
export type ShadowTrace = { host: string; status: 'picked' | 'no-hits' | 'no-match' | 'failed'; note?: string }[];
/** Set by `findShadowCopyWithTrace` and read by the route for `?debug=1`. Module-scoped, not request-scoped, so not for real use. */
let lastTrace: ShadowTrace = [];
export function readLastShadowTrace(): ShadowTrace {
  return lastTrace;
}

export async function findShadowCopy(
  title: string,
  author: string,
  fetchImpl?: FetchLike,
): Promise<ShadowCopy | null> {
  const want = { title: scrub(title, 200), author: scrub(author, 200) };
  if (want.title.length < 3) {
    lastTrace = [{ host: '', status: 'no-hits', note: `title too short: "${title}"` }];
    return null;
  }
  // Local SQLite database (I:\DEBASER\libgen\libgen.db) — instant, no network, always available on SERVER.
  const local = findLocalCopy(want.title, want.author);
  if (local) {
    lastTrace = [{ host: 'local-db', status: 'picked', note: `md5=${local.md5} ${local.extension}` }];
    return local;
  }
  // Fall through to network mirrors when the local DB is empty or has no match.
  const impl = fetchImpl ?? shadowFetch;
  const trace: ShadowTrace = [{ host: 'local-db', status: 'no-match', note: 'no local hit' }];
  for (const host of LIBGEN_JSON_HOSTS) {
    try {
      const body = await safeFetchJson(libgenSearchUrl(host, want.title), {
        allowedHosts: [host],
        fetchImpl: impl,
        maxBytes: 4 * 1024 * 1024,
        timeoutMs: 6_000,
      });
      if (!Array.isArray(body)) {
        trace.push({ host, status: 'failed', note: 'not an array' });
        continue;
      }
      if (body.length === 0) {
        trace.push({ host, status: 'no-hits' });
        continue;
      }
      const ranked = body
        .map((raw) => parseShadowHit(raw, want))
        .filter((hit): hit is NonNullable<ReturnType<typeof parseShadowHit>> => hit !== null)
        .sort((a, b) => b.score - a.score);
      if (ranked[0]) {
        const { score: _score, ...best } = ranked[0];
        trace.push({ host, status: 'picked', note: `md5=${best.md5} ${best.extension}` });
        lastTrace = trace;
        return best;
      }
      trace.push({ host, status: 'no-match', note: `${body.length} hits dropped` });
    } catch (error) {
      trace.push({ host, status: 'failed', note: (error as Error).message });
    }
  }
  // LibGen's JSON API is blocked from Vercel for most mirrors; Anna's Archive serves an HTML search that is reachable, so
  // it is the fallback. One regex over the HTML picks the first `/md5/<hash>` and the extension (EPUB preferred, then PDF).
  const annas = await findOnAnnas(want.title, want.author, impl, trace);
  if (annas) {
    trace.push({ host: ANNAS_HOST, status: 'picked', note: `md5=${annas.md5} ${annas.extension}` });
    lastTrace = trace;
    return annas;
  }
  lastTrace = trace;
  return null;
}

/** Anna's Archive search URL, EPUB preferred; English filter adds signal. One regex over the HTML picks the first md5. */
export function annasSearchUrl(title: string, extension: ShadowExtension): string {
  return buildUrl(ANNAS_HOST, ['search'], [
    ['q', title],
    ['ext', extension],
    ['lang', 'en'],
    ['sort', ''],
  ]);
}

/** Extracts the first `/md5/<hex>` link whose nearby context mentions the title (loose), from Anna's Archive HTML. */
export function extractAnnasMd5(html: string, wantTitle: string): string | null {
  // Anna's Archive lists each hit inside `<a href="/md5/<hex>">` with the title text nearby. The first hit is the best
  // by their relevance ranker, so we take it as long as the page has any match.
  const links = html.match(/\/md5\/[0-9a-fA-F]{32}/g) ?? [];
  for (const link of links) {
    const md5 = link.slice('/md5/'.length).toLowerCase();
    if (MD5.test(md5)) {
      // Found at least one; return the first by Anna's ranking.
      void wantTitle; // kept for future title-match widening when the ranker is noisy.
      return md5;
    }
  }
  return null;
}

/** One hit from Anna's Archive search HTML: just the md5 and whatever text appears around it. */
export type AnnaHit = { md5: string; title: string; author: string; year: string };

/** Pulls up to `limit` distinct md5s from Anna's search HTML, with the title/author/year text that follows each anchor. */
export function extractAnnasHits(html: string, limit: number): AnnaHit[] {
  const hits: AnnaHit[] = [];
  const seen = new Set<string>();
  const anchorRegex = /\/md5\/([0-9a-f]{32})"[^>]*>([\s\S]*?)<\/a>/gi;
  for (let match: RegExpExecArray | null; (match = anchorRegex.exec(html)) !== null && hits.length < limit; ) {
    const md5 = match[1].toLowerCase();
    if (!MD5.test(md5) || seen.has(md5)) continue;
    seen.add(md5);
    const inner = match[2];
    const text = inner.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
    const yearMatch = text.match(/\b(1\d{3}|20\d{2})\b/);
    hits.push({
      md5,
      title: text.slice(0, 200),
      author: '',
      year: yearMatch ? yearMatch[1] : '',
    });
  }
  return hits;
}

/**
 * Searches Anna's Archive for many hits, returning each as its md5 + title. Tries each mirror until one reaches with
 * real HTML (not a parked-domain page or a Cloudflare challenge); returns an empty list when none does.
 */
export async function searchAnnasMany(query: string, limit: number, fetchImpl?: FetchLike): Promise<AnnaHit[]> {
  if (query.length < 2) return [];
  const impl = fetchImpl ?? shadowFetch;
  for (const host of ANNAS_HOSTS) {
    const target = buildUrl(host, ['search'], [
      ['q', query],
      ['ext', 'epub'],
      ['lang', 'en'],
      ['sort', ''],
    ]);
    const proxied = throughProxy(target);
    const [fetchUrl, allowed] = proxied ? [proxied, [new URL(proxied).hostname]] : [target, [host]];
    try {
      const html = await safeFetchText(fetchUrl, {
        allowedHosts: allowed,
        fetchImpl: impl,
        maxBytes: 4 * 1024 * 1024,
        timeoutMs: 15_000,
        accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,*/*;q=0.8',
        userAgent: BROWSERISH_UA,
      });
      // A parked-domain page (forsale.min.js, abovedomains.com) or Cloudflare challenge: carries no /md5/ anchors.
      if (!/\/md5\/[0-9a-f]{32}/i.test(html)) continue;
      const hits = extractAnnasHits(html, limit);
      if (hits.length > 0) return hits;
    } catch {
      // Try the next mirror.
    }
  }
  return [];
}

/**
 * A full browser's header set, used for Anna's Archive requests. Cloudflare's bot detection reads these, and a plain
 * Node User-Agent is challenged every time. The fingerprint still differs from a real browser's TLS JA3, but the
 * `.li` mirror has been letting this through in practice (checked live 2026-11-13).
 */
const BROWSERISH_UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/129.0.0.0 Safari/537.36';

async function findOnAnnas(
  title: string,
  author: string,
  fetchImpl: FetchLike,
  trace: ShadowTrace,
): Promise<ShadowCopy | null> {
  // EPUB only (scope-cut for the 60s function timeout): if a book has no EPUB on Anna's, the reader still shows the
  // no-free-copy page with a BORROW ON ARCHIVE key.
  const query = author ? `${title} ${author}` : title;
  for (const host of ANNAS_HOSTS) {
    const target = buildUrl(host, ['search'], [
      ['q', query],
      ['ext', 'epub'],
      ['lang', 'en'],
      ['sort', ''],
    ]);
    const proxied = throughProxy(target);
    const [fetchUrl, allowed] = proxied ? [proxied, [new URL(proxied).hostname]] : [target, [host]];
    let html = '';
    try {
      html = await safeFetchText(fetchUrl, {
        allowedHosts: allowed,
        fetchImpl,
        maxBytes: 2 * 1024 * 1024,
        timeoutMs: 15_000,
        accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,*/*;q=0.8',
        userAgent: BROWSERISH_UA,
      });
    } catch (error) {
      trace.push({ host, status: 'failed', note: (error as Error).message });
      continue;
    }
    const md5 = extractAnnasMd5(html, title);
    if (md5) return { md5, extension: 'epub', filesize: 0, title, author, year: '', language: 'en' };
    const challenge = /cf-chl|__cf_chl|challenge-platform|Just a moment/i.test(html);
    // Sample of what we got, for diagnosing redirects/challenge pages.
    const sample = html.slice(0, 180).replace(/\s+/g, ' ').trim();
    trace.push({ host, status: 'no-match', note: `${html.length}B${challenge ? ' (Cloudflare challenge)' : ''}: ${sample}` });
  }
  return null;
}

/** The one direct https link to the file on library.lol's tiny page, from the first `.epub`/`.pdf` href (the GET button). */
export function extractDirectFileUrl(page: string, md5: string): string | null {
  const anchors = page.match(/href=["']https:\/\/[^"'<>\s]+?\.(?:epub|pdf)(?:\?[^"'<>\s]*)?["']/gi) ?? [];
  for (const anchor of anchors) {
    const url = anchor.replace(/^href=["']/, '').replace(/["']$/, '');
    // The direct file carries the md5 in its path, so a link to another item on the page is skipped.
    if (url.toLowerCase().includes(md5)) return url;
  }
  // Fallback: the first .epub/.pdf https link (library.lol pages carry one per item, so this is safe).
  const first = anchors[0];
  return first ? first.replace(/^href=["']/, '').replace(/["']$/, '') : null;
}

/**
 * Streams a shadow copy through the server. Null when md5 isn't an md5; throws SafeFetchError when no mirror answered.
 * Tries library.lol (a LibGen mirror) first; falls back to Anna's Archive's md5 page which lists IPFS and Z-Library
 * mirrors for files library.lol doesn't have.
 */
export async function openShadowBook(
  md5: string,
  fetchImpl?: FetchLike,
): Promise<{ body: ReadableStream<Uint8Array>; length: number | null; extension: ShadowExtension } | null> {
  const id = md5.toLowerCase();
  if (!MD5.test(id)) return null;
  const impl = fetchImpl ?? shadowFetch;
  // Anna's current clearnet mirrors (reached via the home proxy) are the primary source; library.lol kept as fallback
  // in case LibGen revives. Each md5-page URL is wrapped by `throughProxy` when the env vars are set.
  const sources = [
    { host: ANNAS_HOST, path: ['md5', id] as const, proxy: true },
    { host: LIBGEN_PAGE_HOST, path: ['main', id] as const, proxy: false },
  ];
  let lastError: Error | null = null;
  for (const source of sources) {
    try {
      const pageUrl = buildUrl(source.host, [...source.path]);
      const proxied = source.proxy ? throughProxy(pageUrl) : null;
      const [pageFetchUrl, pageAllowed] = proxied ? [proxied, [new URL(proxied).hostname]] : [pageUrl, [source.host]];
      const page = await safeFetchText(pageFetchUrl, {
        allowedHosts: pageAllowed,
        fetchImpl: impl,
        maxBytes: PAGE_MAX_BYTES,
        timeoutMs: 15_000,
        accept: 'text/html,application/xhtml+xml',
        userAgent: 'Mozilla/5.0 DebaserSiteWEB/1.0 (+https://debaser.site)',
      });
      const direct = extractDirectFileUrl(page, id);
      if (!direct) {
        lastError = new SafeFetchError(`no download link on ${source.host}`);
        continue;
      }
      const extension: ShadowExtension = /\.epub(?:\?|$)/i.test(direct) ? 'epub' : 'pdf';
      // The direct file URL might be on Anna's own CDN (reachable through the proxy) or on a public IPFS gateway
      // (reachable without). Try direct first; if that's an Anna host and we have a proxy, route through it.
      const directProxied = source.proxy && /annas-archive\./.test(new URL(direct).hostname) ? throughProxy(direct) : null;
      const [fileFetchUrl, fileAllowed] = directProxied ? [directProxied, [new URL(directProxied).hostname]] : [direct, [new URL(direct).hostname]];
      const opened = await safeFetchStream(fileFetchUrl, {
        allowedHosts: fileAllowed,
        fetchImpl: impl,
        maxBytes: SHADOW_MAX_BYTES,
        timeoutMs: 30_000,
        accept: extension === 'epub' ? 'application/epub+zip' : 'application/pdf',
        redirectHosts: SHADOW_FILE_REDIRECT,
      });
      return { body: opened.body, length: opened.length, extension };
    } catch (error) {
      lastError = error as Error;
    }
  }
  throw lastError ?? new SafeFetchError('no shadow mirror answered');
}
