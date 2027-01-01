/*
 * MOVIES and SHOWS, one source at a time (films.ts has the rules). SERVER ONLY: `/api/web/films` calls `readFilms`.
 *
 * Nothing here is new: TMDB is asked as KINO asks it, friends' servers as a search asks them (wildcard-search.ts), the
 * Archive through its own search. YouTube with words is InnerTube (no quota); with none it is a shelf, not a search: the
 * films Wikidata links to a video, best known first (most Wikipedia editions; SPEC-kino-sources.md's source). Either way
 * one `videos.list` a page (1 unit, kept a day) holds what is offered to that spec's rule: whole, public, embeddable,
 * not age-locked, not blocked here. Archive and YouTube titles Wikidata knows as a film wear its TMDB poster.
 * Every call is one page of one source, so a slow or broken one holds nothing else up.
 */
import { IA_FIELDS, toWebItem as archiveItem } from './adapters/internet-archive';
import { archiveSeconds, keptOffShelf, notWhole, wholeOnYouTube, youtubeFilmQuery, YOUTUBE_LENGTHS, type FilmProblem, type FilmSourceId, type FilmsAnswer } from './films';
import { kinoItem } from './kino';
import { WIKIDATA_QUERY_HOST, youtubeStatusUrl, youtubeVerdict, isoSeconds } from './kino-sources';
import { posterUrl, type MediaDetails } from './media-titles';
import { isWildcardServer, MEDIA_SERVERS, type MediaServer } from './media-servers';
import type { FilmPart } from './media-parts';
import { safeFetchJson, type FetchLike } from './safe-fetch';
import { INNERTUBE_TOKEN, innertubeSearch } from './search/providers/youtube-innertube';
import { youtubeItem, youtubeKey, YT_VIDEO_ID } from './search/providers/youtube';
import { detailsWithKeywordsUrl, tmdbJson, popularUrl, toDetails, toHits, totalPages, typedSearchUrl, withTmdbToken, type TmdbHit } from './tmdb';
import type { WebItem } from './types';
import { buildUrl, isSafeIdentifier } from './urls';
import { askServer, hitToItem, wildcardServers } from './wildcard-search';

export type FilmsAsk = { source: FilmSourceId; part: FilmPart; words: string; page: string | null; /** With nothing typed: TMDB's of these ten years. */ decade?: number | null };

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

/* ---------------------------------------------------------------- Wikidata: which video is which film */

/** Wikidata's properties: a film's and a show's TMDB number. */
const TMDB_PROPERTY: Readonly<Record<FilmPart, string>> = { movies: 'P4947', shows: 'P4983' };
/** A shelf holds works known in at least this many Wikipedias (more films than shows are). */
// Films are held to the public domain ones: the other best-known films link trailers and copies for sale, so their shelf
// came out empty (seen 2026-12-24); these are the classics that are there whole.
const KNOWN_IN: Readonly<Record<FilmPart, number>> = { movies: 5, shows: 5 };
// The best-known films' links are often trailers or copies for sale, so a page reads deep enough to fill a shelf.
const SHELF_ROWS = 200;
const SHELF_PAGES = 25;
const WIKIDATA_TIMEOUT_MS = 20_000;

/** The films (or shows) Wikidata links to a YouTube video, best known first. A trailer or clip is a role on the link. */
export function wikidataShelfQuery(part: FilmPart, page: number): string {
  return `SELECT ?tmdb ?value ?links WHERE {
?item wdt:${TMDB_PROPERTY[part]} ?tmdb ; wikibase:sitelinks ?links . FILTER(?links > ${KNOWN_IN[part]})${part === 'movies' ? `
?item wdt:P6216 wd:Q19652 .` : ''}
?item p:P1651 ?st . ?st ps:P1651 ?value ; wikibase:rank ?rank . FILTER(?rank != wikibase:DeprecatedRank)
FILTER NOT EXISTS { ?st pq:P3831 ?role . FILTER(?role != wd:Q11424) }
} ORDER BY DESC(?links) ?tmdb ?value LIMIT ${SHELF_ROWS} OFFSET ${(page - 1) * SHELF_ROWS}`;
}

/** Which TMDB number each of these Archive or YouTube ids is. Only ids that could be ids go into the query. */
export function wikidataNumbersQuery(part: FilmPart, property: 'P724' | 'P1651', ids: readonly string[]): string {
  const safe = ids.filter((id) => (property === 'P1651' ? YT_VIDEO_ID.test(id) : isSafeIdentifier(id)));
  return `SELECT ?value ?tmdb WHERE { VALUES ?value { ${safe.map((id) => `"${id}"`).join(' ')} } ?item wdt:${property} ?value ; wdt:${TMDB_PROPERTY[part]} ?tmdb . }`;
}

async function wikidata(query: string, fetchImpl: FetchLike): Promise<{ value: string; tmdbId: number }[]> {
  const body = (await safeFetchJson(buildUrl(WIKIDATA_QUERY_HOST, ['sparql'], [['query', query], ['format', 'json']]), {
    allowedHosts: [WIKIDATA_QUERY_HOST],
    fetchImpl,
    userAgent: 'DebaserSiteKino/1.0 (+https://github.com/SpookySweden/debaser.site)',
    timeoutMs: WIKIDATA_TIMEOUT_MS,
    accept: 'application/sparql-results+json',
  })) as { results?: { bindings?: Record<string, { value?: unknown } | undefined>[] } } | null;
  return (body?.results?.bindings ?? []).flatMap((row) => {
    const value = row.value?.value;
    const tmdbId = Number(row.tmdb?.value);
    return typeof value === 'string' && Number.isInteger(tmdbId) && tmdbId > 0 && tmdbId < 1_000_000_000 ? [{ value, tmdbId }] : [];
  });
}

/** TMDB's details for numbers, each once; one it cannot give is left out. */
async function detailsFor(part: FilmPart, ids: readonly number[], fetchImpl: FetchLike): Promise<Map<number, MediaDetails>> {
  const type = tmdbType(part);
  const read = await Promise.all([...new Set(ids)].map(async (id) => [id, await tmdbJson(detailsWithKeywordsUrl(type, id), fetchImpl).then((body) => toDetails(body, type), () => null)] as const));
  return new Map(read.flatMap(([id, details]) => (details === null ? [] : [[id, details]])));
}

/** A poster for each item Wikidata knows as a film or show, by item id. Never fails a source: without it the wide picture stands. */
async function postersFor(part: FilmPart, property: 'P724' | 'P1651', items: readonly WebItem[], deps: FilmsDeps): Promise<Record<string, string>> {
  const token = (deps.env.TMDB_READ_TOKEN ?? '').trim();
  if (token === '' || items.length === 0) return {};
  try {
    const numbers = await wikidata(wikidataNumbersQuery(part, property, items.map((item) => item.externalId)), deps.fetch);
    const details = await detailsFor(part, numbers.map((row) => row.tmdbId), withTmdbToken(token, deps.fetch));
    const found: Record<string, string> = {};
    for (const item of items) {
      const number = numbers.find((row) => row.value === item.externalId)?.tmdbId;
      const poster = number === undefined ? null : posterUrl(details.get(number)?.posterPath);
      if (poster) found[item.id] = poster;
    }
    return found;
  } catch {
    return {};
  }
}

function pageNumber(page: string | null, last: number): number {
  const at = Number(page ?? 1);
  return Number.isInteger(at) && at >= 1 && at <= last ? at : 1;
}

const tmdbType = (part: FilmPart) => (part === 'movies' ? 'movie' : 'tv');

/** One page of TMDB's films or shows: the words' matches, or with none its own list of what is popular. Throws on a failure. */
async function tmdbHits(part: FilmPart, words: string, page: number, fetchImpl: FetchLike, decade: number | null = null): Promise<{ hits: TmdbHit[]; pages: number }> {
  const type = tmdbType(part);
  const body = await tmdbJson(words === '' ? popularUrl(type, page, decade) : typedSearchUrl(type, words, page), fetchImpl);
  return { hits: toHits(body, type), pages: totalPages(body) };
}

const detailsOf = (hit: TmdbHit, fetchImpl: FetchLike) => tmdbJson(detailsWithKeywordsUrl(hit.type, hit.tmdbId), fetchImpl).then((body) => toDetails(body, hit.type) ?? undefined, () => undefined);

async function fromTmdb(ask: FilmsAsk, deps: FilmsDeps): Promise<FilmsAnswer> {
  const token = (deps.env.TMDB_READ_TOKEN ?? '').trim();
  if (token === '') return nothing('NOT SET UP');
  const fetchImpl = withTmdbToken(token, deps.fetch);
  const at = pageNumber(ask.page, 10);
  const { hits, pages } = await tmdbHits(ask.part, ask.words, at, fetchImpl, ask.decade ?? null);
  const fetchedAt = (deps.now?.() ?? new Date()).toISOString();
  const shelf = ask.words === '' ? hits.filter((hit) => !keptOffShelf(hit.title)) : hits;
  const items = await Promise.all(shelf.map(async (hit) => kinoItem(hit, await detailsOf(hit, fetchImpl), fetchedAt)));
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
    // The opening shelf: the Archive's own subjects and collections for adults are not asked for (`keptOffShelf`).
    ...(words === '' ? ['NOT subject:(sex OR erotic OR erotica OR porn OR pornography OR nudity OR nudist OR xxx OR adult OR hentai OR burlesque OR sexploitation)', 'NOT collection:(no-preview)'] : []),
  ].join(' AND ');
  return buildUrl(ARCHIVE_HOST, ['advancedsearch.php'], [
    ['q', query],
    ...[...IA_FIELDS, 'runtime', 'subject'].map((field) => ['fl[]', field] as const),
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
    const { subject, collection } = doc as { subject?: unknown; collection?: unknown };
    const marks = [subject, collection].flat().filter((mark): mark is string => typeof mark === 'string');
    if (ask.words === '' && keptOffShelf(item.title, marks)) continue;
    const seconds = archiveSeconds((doc as { runtime?: unknown }).runtime);
    // A length the Archive gives must be a film's; one it leaves out is its collection's word.
    if (seconds !== null && seconds < YOUTUBE_LENGTHS[ask.part].from) continue;
    items.push(seconds === null ? item : { ...item, durationSeconds: seconds });
  }
  const found = typeof body?.response?.numFound === 'number' ? body.response.numFound : 0;
  return { items, next: found > at * ARCHIVE_ROWS && at < 50 ? String(at + 1) : null, problem: null, posters: await postersFor(ask.part, 'P724', items, deps) };
}

type VideoDoc = { id?: unknown; contentDetails?: { duration?: unknown }; snippet?: { channelTitle?: unknown } };

/** `videos.list` for up to 50 ids (1 unit): what each is, for `youtubeVerdict`. */
async function videoDocs(ids: readonly string[], key: string, fetchImpl: FetchLike): Promise<Map<string, VideoDoc>> {
  if (ids.length === 0) return new Map();
  const body = (await safeFetchJson(youtubeStatusUrl(ids.slice(0, 50), key), { allowedHosts: ['www.googleapis.com'], fetchImpl })) as { items?: unknown } | null;
  const listed = Array.isArray(body?.items) ? (body.items as VideoDoc[]) : [];
  return new Map(listed.flatMap((doc) => (typeof doc.id === 'string' ? [[doc.id, doc]] : [])));
}

/** Plays here, and is not one of YouTube's own films for rent or sale. */
function playsFree(doc: VideoDoc | undefined, runtimeMinutes: number | undefined, country: string): doc is VideoDoc {
  if (doc === undefined || /^YouTube Movies/i.test(String(doc.snippet?.channelTitle ?? ''))) return false;
  return youtubeVerdict(doc, { publicDomain: false, copyrighted: false }, runtimeMinutes, country) !== null;
}

/**
 * YOUTUBE with nothing typed: a shelf, not a search. Wikidata's best-known films with a video, each shown once, by the
 * first of its videos that is the whole thing and plays here, under the film's own name and poster.
 */
async function youtubeShelf(ask: FilmsAsk, key: string, deps: FilmsDeps): Promise<FilmsAnswer> {
  const token = (deps.env.TMDB_READ_TOKEN ?? '').trim();
  if (token === '') return nothing('NOT SET UP');
  const at = pageNumber(ask.page, SHELF_PAGES);
  const rows = await wikidata(wikidataShelfQuery(ask.part, at), deps.fetch);
  const next = rows.length === SHELF_ROWS && at < SHELF_PAGES ? String(at + 1) : null;
  const usable = rows.filter((row) => YT_VIDEO_ID.test(row.value));
  const ids = [...new Set(usable.map((row) => row.value))];
  const docs = new Map((await Promise.all(Array.from({ length: Math.ceil(ids.length / 50) }, (_, n) => videoDocs(ids.slice(n * 50, n * 50 + 50), key, deps.fetch)))).flatMap((some) => [...some]));
  // TMDB is asked only about films with a video that plays here and is long enough to be one.
  const worth = usable.filter((row) => {
    const doc = docs.get(row.value);
    return playsFree(doc, undefined, deps.country) && (isoSeconds(doc.contentDetails?.duration) ?? 0) >= YOUTUBE_LENGTHS[ask.part].from;
  });
  const details = await detailsFor(ask.part, worth.map((row) => row.tmdbId), withTmdbToken(token, deps.fetch));
  const fetchedAt = (deps.now?.() ?? new Date()).toISOString();
  const items: WebItem[] = [];
  const posters: Record<string, string> = {};
  const shown = new Set<number>();
  for (const { value, tmdbId } of worth) {
    const film = details.get(tmdbId);
    const doc = docs.get(value);
    if (film === undefined || shown.has(tmdbId) || keptOffShelf(film.title) || !playsFree(doc, film.runtimeMinutes, deps.country)) continue;
    const seconds = isoSeconds(doc.contentDetails?.duration) ?? undefined;
    if (!wholeOnYouTube(ask.part, { title: film.title, durationSeconds: seconds }, '')) continue;
    shown.add(tmdbId);
    const released = film.date ? new Date(`${film.date.length === 4 ? `${film.date}-01-01` : film.date}T00:00:00.000Z`).toISOString() : fetchedAt;
    const item: WebItem = { ...youtubeItem(value, { title: film.title, creator: typeof doc.snippet?.channelTitle === 'string' ? doc.snippet.channelTitle : undefined, description: film.overview }, released, fetchedAt), durationSeconds: seconds };
    items.push(item);
    const poster = posterUrl(film.posterPath);
    if (poster) posters[item.id] = poster;
  }
  return { items, next, problem: null, posters };
}

async function fromYouTube(ask: FilmsAsk, deps: FilmsDeps): Promise<FilmsAnswer> {
  // Without the key nothing can be checked, and an unchecked upload is never offered (SPEC-kino-sources.md).
  const key = youtubeKey(deps);
  if (key === null) return nothing('NOT SET UP');
  if (ask.words === '') return youtubeShelf(ask, key, deps);
  const continuation = ask.page !== null && ask.page.startsWith(INNERTUBE_PAGE) ? ask.page.slice(INNERTUBE_PAGE.length) : null;
  if (ask.page !== null && (continuation === null || !INNERTUBE_TOKEN.test(continuation))) return nothing();
  const fetchedAt = (deps.now?.() ?? new Date()).toISOString();
  const found = await innertubeSearch(youtubeFilmQuery(ask.part, ask.words), continuation, deps.fetch, fetchedAt, YOUTUBE_LONG);
  const whole = found.items.filter((item) => wholeOnYouTube(ask.part, item, ask.words)).slice(0, 50);
  const next = found.next === null ? null : `${INNERTUBE_PAGE}${found.next}`;
  const docs = await videoDocs(whole.map((item) => item.externalId), key, deps.fetch);
  const items = whole.filter((item) => playsFree(docs.get(item.externalId), undefined, deps.country));
  return { items, next, problem: null, posters: await postersFor(ask.part, 'P1651', items, deps) };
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
