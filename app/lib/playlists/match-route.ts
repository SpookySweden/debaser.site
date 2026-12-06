import { downloadMember, type MemberVerifier } from '../web/download-member';
import { clientAddress, makeRateLimiter } from '../web/search/rate-limit';
import type { FetchLike } from '../web/safe-fetch';
import { isVideoId, MAX_ALIVE, videoAlive } from './alive';
import type { SourceSong } from './match';
import { defaultSources, findMatches, makeAnswerCache, onlySource, searchByHand, type AnswerCache, type SearchSource, type SongSource } from './match-sources';

/**
 * `POST /api/playlists/match` (SPEC-downloads-playlists.md part 3: "signed-in only, songs in batches, a rate limit,
 * answers kept a short while in memory, nothing stored"):
 *   { songs: [SourceSong, ...] }          -> { results: [{ matches: [...] } | { failed: true }, ...] } in the same order
 *   { search: "words", song: SourceSong } -> { matches: [...] }   (a search by hand in one song's section)
 *   { alive: ["videoId", ...] }           -> { alive: ['here' | 'gone' | 'unknown', ...] } in the same order (CHECK SONGS,
 *                                            R1205-22, `alive.ts`: at most 50 ids, nothing else sent on)
 * Signed out (or a guest) is refused. Nothing about the account or the songs is written anywhere.
 */

export const MAX_BATCH = 6;
/** Songs searched at once inside a batch: gentle on YouTube, which answers SERVER's home connection. */
const AT_ONCE = 3;

export const SIGN_IN_TO_IMPORT = 'SIGN IN TO IMPORT A PLAYLIST.';
export const TOO_MANY = 'TOO MANY ASKED: WAIT A MOMENT.';
export const BAD_ASK = 'THAT IS NOT A LIST OF SONGS.';

// 30 batches a minute per account (180 songs, a 500-song list in about three minutes); 90 for the whole server.
const perAccount = makeRateLimiter(30, 60_000);
const perServer = makeRateLimiter(90, 60_000);

type Shared = { cache?: AnswerCache };
const shared = ((globalThis as { __debaserPlaylistMatch?: Shared }).__debaserPlaylistMatch ??= {});

export type MatchDeps = {
  verifier?: MemberVerifier;
  env?: Record<string, string | undefined>;
  /** The checks' fake YouTube, as the one source asked. */
  source?: SearchSource;
  sources?: SongSource[];
  cache?: AnswerCache;
  limits?: { account: ReturnType<typeof makeRateLimiter>; server: ReturnType<typeof makeRateLimiter> };
  /** The checks' fake YouTube oEmbed (CHECK SONGS). */
  aliveFetch?: FetchLike;
};

/** Videos asked about at once inside one CHECK SONGS ask. */
const ALIVE_AT_ONCE = 5;

function answer(body: Record<string, unknown>, status: number): Response {
  return new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' } });
}

const text = (value: unknown, max: number): string => (typeof value === 'string' ? value.replace(/[\u0000-\u001f\u007f]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, max) : '');

/** A song as the browser sent it, checked; null when it has no title. */
export function songFromBody(value: unknown): SourceSong | null {
  if (!value || typeof value !== 'object') return null;
  const raw = value as Record<string, unknown>;
  const title = text(raw.title, 200);
  if (!title) return null;
  const artists = Array.isArray(raw.artists) ? raw.artists.map((a) => text(a, 200)).filter(Boolean).slice(0, 8) : [];
  const song: SourceSong = { title, artists };
  const album = text(raw.album, 200);
  if (album) song.album = album;
  if (typeof raw.durationSeconds === 'number' && Number.isFinite(raw.durationSeconds) && raw.durationSeconds > 0 && raw.durationSeconds < 6 * 3600) song.durationSeconds = Math.round(raw.durationSeconds);
  if (typeof raw.explicit === 'boolean') song.explicit = raw.explicit;
  return song;
}

/** Runs `work` over `items`, `limit` at a time, keeping the order. */
async function inTurns<T, R>(items: T[], limit: number, work: (item: T) => Promise<R>): Promise<R[]> {
  const out = new Array<R>(items.length);
  let next = 0;
  const lane = async () => {
    while (next < items.length) {
      const index = next;
      next += 1;
      out[index] = await work(items[index]);
    }
  };
  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, lane));
  return out;
}

export async function matchSongs(request: Request, deps: MatchDeps = {}): Promise<Response> {
  const userId = await downloadMember(request.headers, { verifier: deps.verifier, env: deps.env });
  if (userId === null) return answer({ error: SIGN_IN_TO_IMPORT }, 401);
  const limits = deps.limits ?? { account: perAccount, server: perServer };
  if (!limits.account.allow(`${userId}|${clientAddress(request.headers)}`) || !limits.server.allow('all')) return answer({ error: TOO_MANY }, 429);

  const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
  const sources = deps.sources ?? (deps.source ? onlySource(deps.source) : defaultSources());
  const cache = deps.cache ?? (shared.cache ??= makeAnswerCache());

  // CHECK SONGS (R1205-22): which of these YouTube videos are still there. Ids only; at most MAX_ALIVE.
  // (`in` throws on a bare number or word, so only an object is asked.)
  if (typeof body === 'object' && body !== null && 'alive' in body) {
    const ids = body.alive;
    if (!Array.isArray(ids) || ids.length === 0 || ids.length > MAX_ALIVE || !ids.every(isVideoId)) return answer({ error: BAD_ASK }, 400);
    const alive = await inTurns(ids, ALIVE_AT_ONCE, (id) => videoAlive(id, deps.aliveFetch));
    return answer({ alive }, 200);
  }

  if (typeof body?.search === 'string') {
    const words = text(body.search, 200);
    const song = songFromBody(body.song);
    if (!words || song === null) return answer({ error: BAD_ASK }, 400);
    try {
      return answer({ matches: await searchByHand(words, song, sources, cache) }, 200);
    } catch {
      return answer({ error: 'NOTHING ANSWERED THAT SEARCH. TRY AGAIN.' }, 502);
    }
  }

  if (!Array.isArray(body?.songs) || body.songs.length === 0 || body.songs.length > MAX_BATCH) return answer({ error: BAD_ASK }, 400);
  const songs = body.songs.map(songFromBody);
  if (songs.some((song) => song === null)) return answer({ error: BAD_ASK }, 400);

  const results = await inTurns(songs as SourceSong[], AT_ONCE, async (song) => {
    try {
      return { matches: await findMatches(song, sources, cache) };
    } catch {
      return { failed: true as const };
    }
  });
  return answer({ results }, 200);
}
