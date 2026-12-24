/*
 * MOVIES and SHOWS, one source at a time (films.ts has the rules). SERVER ONLY: `/api/web/films` calls `readFilms`.
 *
 * Nothing here is new: TMDB is asked as KINO asks it, friends' servers as a search asks them (wildcard-search.ts), the
 * Archive through its own search, and YouTube through InnerTube (no quota) with one `videos.list` a page (1 unit, kept a
 * day) to hold what is offered to SPEC-kino-sources.md's rule: public, embeddable, not age-locked, not blocked here.
 * Every call is one page of one source, so a slow or broken one holds nothing else up.
 */
import { IA_FIELDS, toWebItem as archiveItem } from './adapters/internet-archive';
import { archiveSeconds, notWhole, wholeOnYouTube, youtubeFilmQuery, YOUTUBE_LENGTHS, type FilmProblem, type FilmSourceId, type FilmsAnswer } from './films';
import { kinoItem } from './kino';
import { youtubeStatusUrl, youtubeVerdict } from './kino-sources';
import { isWildcardServer, MEDIA_SERVERS, type MediaServer } from './media-servers';
import type { FilmPart } from './media-parts';
import { safeFetchJson, type FetchLike } from './safe-fetch';
import { INNERTUBE_TOKEN, innertubeSearch } from './search/providers/youtube-innertube';
import { youtubeKey } from './search/providers/youtube';
import { detailsWithKeywordsUrl, tmdbJson, popularUrl, toDetails, toHits, totalPages, typedSearchUrl, withTmdbToken, type TmdbHit } from './tmdb';
import type { WebItem } from './types';
import { buildUrl } from './urls';
import { askServer, hitToItem, wildcardServers } from './wildcard-search';

export type FilmsAsk = { source: FilmSourceId; part: FilmPart; words: string; page: string | null };

export type FilmsDeps = {
  fetch: FetchLike;
  env: Readonly<Record<string, string | undefined>>;
  country: string;
  now?: () => Date;
  servers?: readonly MediaServer[];
  /** How a friend's server is asked (not the day-long cache: its answer changes when it gets a film). */
  askServer?: FetchLike;
};

/** A friend's server is waited on longer than a search waits: nothing else stands behind JELLYFIN's heading. */
const SERVER_TIMEOUT_MS = 9_000;
const ARCHIVE_HOST = 'archive.org';
const ARCHIVE_ROWS = 24;
const ARCHIVE_TIMEOUT_MS = 15_000;
/** The Archive's own collections for each part. */
const ARCHIVE_COLLECTIONS: Readonly<Record<FilmPart, string>> = { movies: 'feature_films', shows: 'classic_tv' };
/** InnerTube's "Type: Video, Duration: over 20 minutes", as YouTube's own search page sends it. */
export const YOUTUBE_LONG = 'EgQQARgC';
/** An InnerTube next page, told apart from nothing at all. */
const INNERTUBE_PAGE = 'it_';

const nothing = (problem: FilmProblem | null = null): FilmsAnswer => ({ items: [], next: null, problem });

function pageNumber(page: string | null, last: number): number {
  const at = Number(page ?? 1);
  return Number.isInteger(at) && at >= 1 && at <= last ? at : 1;
}

const tmdbType = (part: FilmPart) => (part === 'movies' ? 'movie' : 'tv');

/** One page of TMDB's films or shows: the words' matches, or with none its own list of what is popular. Throws on a failure. */
async function tmdbHits(part: FilmPart, words: string, page: number, fetchImpl: FetchLike): Promise<{ hits: TmdbHit[]; pages: number }> {
  const type = tmdbType(part);
  const body = await tmdbJson(words === '' ? popularUrl(type, page) : typedSearchUrl(type, words, page), fetchImpl);
  return { hits: toHits(body, type), pages: totalPages(body) };
}

const detailsOf = (hit: TmdbHit, fetchImpl: FetchLike) => tmdbJson(detailsWithKeywordsUrl(hit.type, hit.tmdbId), fetchImpl).then((body) => toDetails(body, hit.type) ?? undefined, () => undefined);

async function fromTmdb(ask: FilmsAsk, deps: FilmsDeps): Promise<FilmsAnswer> {
  const token = (deps.env.TMDB_READ_TOKEN ?? '').trim();
  if (token === '') return nothing('NOT SET UP');
  const fetchImpl = withTmdbToken(token, deps.fetch);
  const at = pageNumber(ask.page, 10);
  const { hits, pages } = await tmdbHits(ask.part, ask.words, at, fetchImpl);
  const fetchedAt = (deps.now?.() ?? new Date()).toISOString();
  const items = await Promise.all(hits.map(async (hit) => kinoItem(hit, await detailsOf(hit, fetchImpl), fetchedAt)));
  return { items, next: at < pages ? String(at + 1) : null, problem: null };
}

/**
 * Friends' servers. The ones with no list file (`listPath: '*'`) can only be asked about a title, so with words each of
 * TMDB's matches is asked about; with none they are named as search-only. The titles of list-file servers are saved rows,
 * read by the page itself (use-films.ts).
 */
async function fromServers(ask: FilmsAsk, deps: FilmsDeps): Promise<FilmsAnswer> {
  const servers = wildcardServers(deps.servers ?? MEDIA_SERVERS);
  if (servers.length === 0) return nothing();
  if (ask.words === '') return { ...nothing(), searchOnly: (deps.servers ?? MEDIA_SERVERS).filter(isWildcardServer).map((server) => server.label) };
  const token = (deps.env.TMDB_READ_TOKEN ?? '').trim();
  if (token === '') return nothing('NOT SET UP');
  const fetchImpl = withTmdbToken(token, deps.fetch);
  // TMDB's twenty best matches, as a search asks about: further pages are other titles altogether.
  const { hits } = await tmdbHits(ask.part, ask.words, 1, fetchImpl);
  const now = deps.now?.() ?? new Date();
  const silent = new Set<string>();
  const rows = await Promise.all(
    hits.map(async (hit) => {
      const answers = await Promise.all(servers.map(async (server) => ({ server, answer: await askServer(server, hit, deps.askServer, now.getTime(), SERVER_TIMEOUT_MS) })));
      for (const { server, answer } of answers) if (answer === 'silent') silent.add(server.label);
      const held = answers.filter(({ answer }) => answer === 'holds').map(({ server }) => server);
      return held.length === 0 ? null : hitToItem(hit, held, now.toISOString(), await detailsOf(hit, fetchImpl));
    }),
  );
  return { items: rows.filter((row) => row !== null), next: null, problem: null, ...(silent.size > 0 ? { silent: [...silent] } : {}) };
}

/** The Archive's search for one page. `words` are letters and digits only (`searchText`), so none of it is query syntax. */
export function archiveFilmsUrl(part: FilmPart, words: string, page: number): string {
  const query = [
    ...(words === '' ? [] : [`title:(${words.split(' ').join(' AND ')})`]),
    `collection:(${ARCHIVE_COLLECTIONS[part]})`,
    'mediatype:(movies)',
    'NOT access-restricted-item:true',
  ].join(' AND ');
  return buildUrl(ARCHIVE_HOST, ['advancedsearch.php'], [
    ['q', query],
    ...[...IA_FIELDS, 'runtime'].map((field) => ['fl[]', field] as const),
    // With no words, what most people there have saved (all-time downloads lead with its exploitation films): the count
    // decides the order and is never read.
    ...(words === '' ? [['sort[]', 'num_favorites desc'] as const] : []),
    ['rows', String(ARCHIVE_ROWS)],
    ['page', String(page)],
    ['output', 'json'],
  ]);
}

async function fromArchive(ask: FilmsAsk, deps: FilmsDeps): Promise<FilmsAnswer> {
  const at = pageNumber(ask.page, 50);
  const body = (await safeFetchJson(archiveFilmsUrl(ask.part, ask.words, at), { allowedHosts: [ARCHIVE_HOST], fetchImpl: deps.fetch, timeoutMs: ARCHIVE_TIMEOUT_MS })) as { response?: { docs?: unknown; numFound?: unknown } } | null;
  const docs = body?.response?.docs;
  if (!Array.isArray(docs)) return nothing('COULD NOT READ');
  const fetchedAt = (deps.now?.() ?? new Date()).toISOString();
  const items: WebItem[] = [];
  for (const doc of docs) {
    const item = archiveItem(doc, fetchedAt);
    if (item === null || items.some((seen) => seen.id === item.id) || notWhole(ask.part, item.title)) continue;
    const seconds = archiveSeconds((doc as { runtime?: unknown }).runtime);
    // A length the Archive gives must be a film's; one it leaves out is its collection's word.
    if (seconds !== null && seconds < YOUTUBE_LENGTHS[ask.part].from) continue;
    items.push(seconds === null ? item : { ...item, durationSeconds: seconds });
  }
  const found = typeof body?.response?.numFound === 'number' ? body.response.numFound : 0;
  return { items, next: found > at * ARCHIVE_ROWS && at < 50 ? String(at + 1) : null, problem: null };
}

async function fromYouTube(ask: FilmsAsk, deps: FilmsDeps): Promise<FilmsAnswer> {
  // Without the key nothing can be checked, and an unchecked upload is never offered (SPEC-kino-sources.md).
  const key = youtubeKey(deps);
  if (key === null) return nothing('NOT SET UP');
  const continuation = ask.page !== null && ask.page.startsWith(INNERTUBE_PAGE) ? ask.page.slice(INNERTUBE_PAGE.length) : null;
  if (ask.page !== null && (continuation === null || !INNERTUBE_TOKEN.test(continuation))) return nothing();
  const fetchedAt = (deps.now?.() ?? new Date()).toISOString();
  const found = await innertubeSearch(youtubeFilmQuery(ask.part, ask.words), continuation, deps.fetch, fetchedAt, YOUTUBE_LONG);
  const whole = found.items.filter((item) => wholeOnYouTube(ask.part, item, ask.words)).slice(0, 50);
  const next = found.next === null ? null : `${INNERTUBE_PAGE}${found.next}`;
  if (whole.length === 0) return { items: [], next, problem: null };
  const body = (await safeFetchJson(youtubeStatusUrl(whole.map((item) => item.externalId), key), { allowedHosts: ['www.googleapis.com'], fetchImpl: deps.fetch })) as { items?: unknown } | null;
  const listed = Array.isArray(body?.items) ? (body.items as { id?: unknown }[]) : [];
  const plays = new Set(listed.filter((doc) => youtubeVerdict(doc, { publicDomain: false, copyrighted: false }, undefined, deps.country) !== null).map((doc) => doc.id));
  return { items: whole.filter((item) => plays.has(item.externalId)), next, problem: null };
}

const READERS: Readonly<Record<FilmSourceId, (ask: FilmsAsk, deps: FilmsDeps) => Promise<FilmsAnswer>>> = {
  tmdb: fromTmdb,
  jellyfin: fromServers,
  archive: fromArchive,
  youtube: fromYouTube,
};

/** One page of one source. Never throws: a failure is the source's one line, with nothing of the error in it. */
export async function readFilms(ask: FilmsAsk, deps: FilmsDeps): Promise<FilmsAnswer> {
  try {
    return await READERS[ask.source](ask, deps);
  } catch (error) {
    const status = (error as { status?: unknown } | null)?.status;
    // YouTube answers 403 when the day's quota is spent and 400 for a key it does not accept.
    if (ask.source === 'youtube' && status === 403) return nothing('DAILY LIMIT REACHED');
    if (ask.source === 'youtube' && status === 400) return nothing('KEY REFUSED');
    return nothing('NO ANSWER');
  }
}
