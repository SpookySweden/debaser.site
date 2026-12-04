import { innertubeSearch } from '../web/search/providers/youtube-innertube';
import type { FetchLike } from '../web/safe-fetch';
import { MAX_MATCHES, rankCandidates, searchWordsFor, type MatchCandidate, type MatchSource, type ScoredMatch, type SourceSong } from './match';
import { archiveSearch, archiveWords } from './source-archive';
import { ytMusicSearch } from './source-youtube-music';

/**
 * Where a song's versions are looked for (SPEC-downloads-playlists.md part 3; server-only). IMPORT 1 asked YouTube,
 * through the keyless InnerTube search MEDIA already uses (`youtube-innertube.ts`: no Shorts, live streams left out).
 * IMPORT 2 asks YouTube Music first (`source-youtube-music.ts`: a release's tracks with artists and album, spotDL's own
 * first choice), YouTube, and the Internet Archive (`source-archive.ts`), all at once; the site's own songs are matched
 * in the browser, which already has them (`source-debaser.ts`). Luke's Jellyfin server is not asked (Luke, 2026-12-04:
 * "Later, not now").
 *
 * Each source has its own deadline, so a slow one never holds a song: the song goes on with what the others found, and a
 * song fails only when nothing usable came back while a source failed. Answers are kept in this server's memory for half an hour, per source, so
 * the same song asked again (a re-opened draft, MATCH AGAIN) asks each place once; a search cut off by its deadline
 * goes on and is kept, so MATCH AGAIN finds it.
 */

export type SearchSource = (words: string) => Promise<MatchCandidate[]>;

/** One place to look. */
export type SongSource = {
  name: MatchSource;
  /** How long one song waits for this source before going on without it. */
  deadlineMs: number;
  /** Whether a search by hand (the person's own words) asks it too. */
  byHand: boolean;
  /** The words a song is looked for by here: also the memory's key. */
  words: (song: SourceSong) => string;
  search: SearchSource;
};

/** YouTube's search, read as candidates. Throws when YouTube does not answer in the known shape. */
export function youtubeSource(fetchImpl: FetchLike = fetch): SearchSource {
  return async (words) => {
    const page = await innertubeSearch(words, null, fetchImpl, new Date().toISOString());
    return page.items
      .filter((item) => item.platform === 'youtube' && item.live !== true)
      .map((item) => ({ id: item.externalId, title: item.title, channel: item.creator ?? '', ...(item.durationSeconds !== undefined ? { durationSeconds: item.durationSeconds } : {}), source: 'youtube' as const }));
  };
}

/**
 * The places asked, YouTube Music first: a video both have keeps YouTube Music's row (its artists and album). A batch
 * of 6 runs 3 songs at a time (`match-route.ts`), so its worst case is two of the longest deadlines: 20 s, inside the
 * window's 30 s (`import-client.ts`).
 */
export function defaultSources(fetchImpl: FetchLike = fetch): SongSource[] {
  return [
    { name: 'youtube-music', deadlineMs: 8_000, byHand: true, words: searchWordsFor, search: (words) => ytMusicSearch(words, fetchImpl) },
    { name: 'youtube', deadlineMs: 8_000, byHand: true, words: searchWordsFor, search: youtubeSource(fetchImpl) },
    { name: 'archive', deadlineMs: 10_000, byHand: false, words: archiveWords, search: (words) => archiveSearch(words, { fetch: fetchImpl }) },
  ];
}

/** A bare search (the checks' fake YouTube) as the one source asked. */
export function onlySource(search: SearchSource, name: MatchSource = 'youtube'): SongSource[] {
  return [{ name, deadlineMs: 8_000, byHand: true, words: searchWordsFor, search }];
}

const KEEP_MS = 30 * 60_000;
const MAX_KEPT = 2000;

/**
 * The half-hour memory of answers, oldest first (a Map keeps insertion order). A search still running is shared too, so
 * the same song twice in one batch asks once; a failed search is forgotten at once, so MATCH AGAIN asks again.
 */
export function makeAnswerCache(keepMs = KEEP_MS, maxKept = MAX_KEPT) {
  const kept = new Map<string, { at: number; candidates: Promise<MatchCandidate[]> }>();
  return {
    read(words: string, source: SearchSource, now = Date.now()): Promise<MatchCandidate[]> {
      const key = words.toLowerCase();
      const hit = kept.get(key);
      if (hit && now - hit.at < keepMs) return hit.candidates;
      const candidates = source(words);
      kept.delete(key);
      kept.set(key, { at: now, candidates });
      candidates.catch(() => {
        if (kept.get(key)?.candidates === candidates) kept.delete(key);
      });
      while (kept.size > maxKept) kept.delete(kept.keys().next().value as string);
      return candidates;
    },
  };
}

export type AnswerCache = ReturnType<typeof makeAnswerCache>;

/** `work`, or a rejection once `ms` have passed; the work itself goes on (and stays in the memory if it ends well). */
function withDeadline<T>(work: Promise<T>, ms: number): Promise<T> {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error('deadline')), ms);
    work.then(
      (value) => {
        clearTimeout(timer);
        resolve(value);
      },
      (failure) => {
        clearTimeout(timer);
        reject(failure);
      },
    );
  });
}

/** One source's candidates for these words, through the memory, held to its deadline, each marked with where it came from. */
async function askSource(source: SongSource, words: string, cache: AnswerCache): Promise<MatchCandidate[]> {
  if (!words) return [];
  const found = await withDeadline(
    cache.read(`${source.name}|${words}`, () => source.search(words)),
    source.deadlineMs,
  );
  return found.map((candidate) => (candidate.source ? candidate : { ...candidate, source: source.name }));
}

/** Every source asked at once; what answered, in the sources' order, and whether any source failed. */
async function askAll(sources: SongSource[], wordsFor: (source: SongSource) => string, cache: AnswerCache): Promise<{ found: MatchCandidate[]; anyFailed: boolean }> {
  const settled = await Promise.allSettled(sources.map((source) => askSource(source, wordsFor(source), cache)));
  return { found: settled.flatMap((one) => (one.status === 'fulfilled' ? one.value : [])), anyFailed: settled.length === 0 || settled.some((one) => one.status === 'rejected') };
}

/**
 * Nothing usable while a source failed is a failure (MATCH AGAIN), not NOTHING FOUND: the Archive nearly always answers,
 * so "failed only when every source failed" would hide a YouTube outage behind its empty answer (the review of
 * 4dc61662..30436356, point 1). NOTHING FOUND is only for every source answering without the song.
 */
function rankedOrFailed(song: SourceSong, asked: { found: MatchCandidate[]; anyFailed: boolean }): ScoredMatch[] {
  const ranked = rankCandidates(song, asked.found);
  if (ranked.length === 0 && asked.anyFailed) throw new Error('no source answered');
  return ranked;
}

/** A song's versions from every source, best first. */
export async function findMatches(song: SourceSong, sources: SongSource[], cache: AnswerCache): Promise<ScoredMatch[]> {
  return rankedOrFailed(song, await askAll(sources, (source) => source.words(song), cache));
}

/**
 * A search by hand in a song's section: what passes the matcher first, then the rest of what was found, marked YOUR
 * SEARCH (the person chose the words, so nothing they asked for is hidden); at most `MAX_MATCHES`.
 */
export async function searchByHand(words: string, song: SourceSong, sources: SongSource[], cache: AnswerCache): Promise<ScoredMatch[]> {
  const asked = await askAll(sources.filter((source) => source.byHand), () => words, cache);
  const candidates = asked.found;
  if (candidates.length === 0 && asked.anyFailed) throw new Error('no source answered');
  const ranked = rankCandidates(song, candidates);
  const shown = new Set(ranked.map((m) => m.id));
  const rest: ScoredMatch[] = [];
  for (const c of candidates) {
    if (shown.has(c.id)) continue;
    shown.add(c.id);
    rest.push({ ...c, score: 0, official: c.source === 'youtube-music' || / - topic$/i.test(c.channel), reasons: ['YOUR SEARCH'] });
  }
  return [...ranked, ...rest].slice(0, MAX_MATCHES);
}
