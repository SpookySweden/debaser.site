import { innertubeSearch } from '../web/search/providers/youtube-innertube';
import type { FetchLike } from '../web/safe-fetch';
import { MAX_MATCHES, rankCandidates, searchWordsFor, type MatchCandidate, type ScoredMatch, type SourceSong } from './match';

/**
 * Where a song's versions are looked for (SPEC-downloads-playlists.md part 3; server-only). IMPORT 1 asks YouTube, through
 * the keyless InnerTube search MEDIA already uses (`youtube-innertube.ts`: no Shorts, live streams left out); IMPORT 2
 * adds YouTube Music, the Internet Archive, Luke's server and the site's own songs. Answers are kept in this server's
 * memory for half an hour, so the same song asked again (a re-opened draft, MATCH AGAIN) asks YouTube once.
 */

export type SearchSource = (words: string) => Promise<MatchCandidate[]>;

/** YouTube's search, read as candidates. Throws when YouTube does not answer in the known shape. */
export function youtubeSource(fetchImpl: FetchLike = fetch): SearchSource {
  return async (words) => {
    const page = await innertubeSearch(words, null, fetchImpl, new Date().toISOString());
    return page.items
      .filter((item) => item.platform === 'youtube' && item.live !== true)
      .map((item) => ({ id: item.externalId, title: item.title, channel: item.creator ?? '', ...(item.durationSeconds !== undefined ? { durationSeconds: item.durationSeconds } : {}) }));
  };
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

/** A song's versions, best first. */
export async function findMatches(song: SourceSong, source: SearchSource, cache: AnswerCache): Promise<ScoredMatch[]> {
  return rankCandidates(song, await cache.read(searchWordsFor(song), source));
}

/**
 * A search by hand in a song's section: what passes the matcher first, then the rest of what YouTube found, marked
 * YOUR SEARCH (the person chose the words, so nothing they asked for is hidden); at most `MAX_MATCHES`.
 */
export async function searchByHand(words: string, song: SourceSong, source: SearchSource, cache: AnswerCache): Promise<ScoredMatch[]> {
  const candidates = await cache.read(words, source);
  const ranked = rankCandidates(song, candidates);
  const shown = new Set(ranked.map((m) => m.id));
  const rest: ScoredMatch[] = candidates
    .filter((c) => !shown.has(c.id))
    .map((c) => ({ ...c, score: 0, official: / - topic$/i.test(c.channel), reasons: ['YOUR SEARCH'] }));
  return [...ranked, ...rest].slice(0, MAX_MATCHES);
}
