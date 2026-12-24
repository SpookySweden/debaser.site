import { memberHeaders } from '../downloads/download-press';
import { youtubeId } from '../watch/links';
import { readSeriesAnswer } from '../watch/series';
import { webReaderHeaders } from '../web/web-session';
import { dropKept, keptAccountOf, readKept, writeKept } from '../kept/kept';
import { PASTE_INSTEAD, importRead, songFromVideoTitle, type ImportRead, type PageLink } from './import-parse';
import { IMPORT_DRAFT_VERSION, readDraft, type ImportDraft, type PageReadInfo } from './import-draft';
import type { ScoredMatch, SourceSong } from './match';

/**
 * The IMPORT window's calls (browser side): the match route, a YouTube playlist read through the series route, and the
 * draft kept in this browser through KEPT (another account on the same computer reads nothing of it; a sign-out forgets).
 */

const DRAFT_NAME = 'playlist-import';

export async function loadDraft(userId: string): Promise<ImportDraft | null> {
  const kept = await readKept<unknown>(keptAccountOf(userId), DRAFT_NAME, IMPORT_DRAFT_VERSION);
  return kept ? readDraft(kept.data, userId) : null;
}

export function keepDraft(draft: ImportDraft): Promise<boolean> {
  return writeKept(keptAccountOf(draft.ownerId), DRAFT_NAME, IMPORT_DRAFT_VERSION, draft);
}

export function dropDraft(userId: string): Promise<void> {
  return dropKept(keptAccountOf(userId), DRAFT_NAME);
}

export type BatchAnswer =
  | { results: ({ matches: ScoredMatch[] } | { failed: true })[] }
  | { refused: 'signed-out' | 'busy' | 'broken'; words: string };

/**
 * How long one ask may take before the window gives up on it. The server's own worst case is about 20 s (a batch of 6, 3
 * at a time, each source held to its deadline, the longest 10 s: `match-sources.ts`), so this is only reached when the
 * site itself never answers; the sections then say so and offer MATCH AGAIN instead of LOOKING… for ever.
 */
const ASK_TIMEOUT_MS = 30_000;
const SLOW_WORDS = 'THE SITE TOOK TOO LONG TO ANSWER. TRY AGAIN IN A MOMENT.';
const GONE_WORDS = 'THE SITE DID NOT ANSWER. CHECK THE CONNECTION.';
const wordsFor = (failure: unknown) => (failure instanceof Error && failure.name === 'TimeoutError' ? SLOW_WORDS : GONE_WORDS);

async function post(body: unknown, userId: string): Promise<Response> {
  return fetch('/api/playlists/match', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...(await memberHeaders(userId)) },
    body: JSON.stringify(body),
    cache: 'no-store',
    signal: AbortSignal.timeout(ASK_TIMEOUT_MS),
  });
}

async function refusal(response: Response): Promise<BatchAnswer> {
  const words = ((await response.json().catch(() => null)) as { error?: string } | null)?.error ?? 'THE MATCHES COULD NOT BE ASKED FOR.';
  return { refused: response.status === 401 ? 'signed-out' : response.status === 429 ? 'busy' : 'broken', words };
}

/** One batch of songs' matches, in order. */
export async function askMatches(songs: SourceSong[], userId: string): Promise<BatchAnswer> {
  try {
    const response = await post({ songs }, userId);
    if (!response.ok) return refusal(response);
    const body = (await response.json()) as { results?: unknown };
    if (!Array.isArray(body.results) || body.results.length !== songs.length) return { refused: 'broken', words: 'THE MATCHES CAME BACK IN A SHAPE THIS DOES NOT KNOW.' };
    return { results: body.results as ({ matches: ScoredMatch[] } | { failed: true })[] };
  } catch (failure) {
    return { refused: 'broken', words: wordsFor(failure) };
  }
}

/** A search by hand in one section. */
export async function askByHand(words: string, song: SourceSong, userId: string): Promise<{ matches: ScoredMatch[] } | { words: string }> {
  try {
    const response = await post({ search: words, song }, userId);
    const body = (await response.json().catch(() => null)) as { matches?: ScoredMatch[]; error?: string } | null;
    if (!response.ok || !Array.isArray(body?.matches)) return { words: body?.error ?? 'THAT SEARCH DID NOT GO THROUGH.' };
    return { matches: body.matches };
  } catch (failure) {
    return { words: wordsFor(failure) };
  }
}

/** What CHECK SONGS found: the videos gone, and how many could not be checked (never counted as gone). */
export type AliveAnswer = { gone: string[]; unknown: number; checked: number } | { words: string };

/** At most this many videos an ask (the server's `MAX_ALIVE`). */
const ALIVE_BATCH = 50;

/**
 * CHECK SONGS (R1205-22): which of a playlist's YouTube videos are gone, asked 50 at a time, only on the owner's press.
 * Only the ids are sent. An ask that is refused part way leaves the rest UNKNOWN; refused before any answer, its words.
 */
export async function askAlive(ids: readonly string[], userId: string): Promise<AliveAnswer> {
  const gone: string[] = [];
  let checked = 0;
  for (let at = 0; at < ids.length; at += ALIVE_BATCH) {
    const batch = ids.slice(at, at + ALIVE_BATCH);
    let states: unknown[] | null = null;
    let words = 'THE SONGS COULD NOT BE CHECKED JUST NOW.';
    try {
      const response = await post({ alive: batch }, userId);
      const body = (await response.json().catch(() => null)) as { alive?: unknown; error?: string } | null;
      if (response.ok && Array.isArray(body?.alive) && body.alive.length === batch.length) states = body.alive;
      else if (typeof body?.error === 'string') words = body.error;
    } catch (failure) {
      words = wordsFor(failure);
    }
    if (states === null) return checked === 0 ? { words } : { gone, unknown: ids.length - checked, checked };
    states.forEach((state, i) => {
      if (state === 'gone') gone.push(batch[i]);
    });
    // Checked means answered HERE or GONE; everything else is UNKNOWN (ids.length - checked).
    checked += states.filter((state) => state === 'gone' || state === 'here').length;
  }
  return { gone, unknown: ids.length - checked, checked };
}

export type PageAnswer = { read: ImportRead; info: PageReadInfo } | { words: string };

/** The platforms' pages can be slow (Apple's is about 700 KB); SERVER gives up on one after 12 s. */
const PAGE_TIMEOUT_MS = 25_000;

/**
 * A Spotify or Apple Music playlist or album, read by SERVER from the platform's public page (`/api/playlists/read`).
 * Only the link's checked parts are sent. A refusal's words always end with the way that always works (paste the songs).
 */
export async function readPagePlaylist(link: PageLink, userId: string): Promise<PageAnswer> {
  const address = link.platform === 'spotify' ? `spotify:${link.what}:${link.id}` : `https://music.apple.com/${link.storefront}/${link.what}/${link.id}`;
  try {
    const response = await fetch('/api/playlists/read', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...(await memberHeaders(userId)) },
      body: JSON.stringify({ link: address }),
      cache: 'no-store',
      signal: AbortSignal.timeout(PAGE_TIMEOUT_MS),
    });
    const body = (await response.json().catch(() => null)) as (Partial<ImportRead> & Partial<PageReadInfo> & { error?: string }) | null;
    if (!response.ok || body === null || !Array.isArray(body.songs)) return { words: body?.error ?? `THAT LIST COULD NOT BE READ. ${PASTE_INSTEAD}` };
    const songs = body.songs.flatMap((one: SourceSong) => (one && typeof one === 'object' && typeof one.title === 'string' && one.title.trim() && Array.isArray(one.artists) ? [one] : []));
    if (songs.length === 0) return { words: `THAT LIST HAS NO SONGS THIS CAN READ. ${PASTE_INSTEAD}` };
    return {
      read: importRead(typeof body.name === 'string' ? body.name : '', songs, typeof body.dropped === 'number' ? body.dropped : 0),
      info: { platform: link.platform, ...(body.partial === true ? { partial: true } : {}), ...(typeof body.total === 'number' ? { total: body.total } : {}), ...(body.thin === true ? { thin: true } : {}) },
    };
  } catch (failure) {
    return { words: `${wordsFor(failure)} ${PASTE_INSTEAD}` };
  }
}

export type PlaylistVideos ={ name: string; videos: { song: SourceSong; id: string; title: string; seconds: number | null }[]; partial: boolean };

/** A YouTube or YouTube Music playlist's videos, through the series route MEDIA's stream rooms use. */
export async function readYouTubePlaylist(list: string): Promise<PlaylistVideos | { words: string }> {
  const target = { source: 'youtube' as const, list };
  try {
    const response = await fetch(`/api/web/series?list=${encodeURIComponent(list)}`, { headers: await webReaderHeaders(), signal: AbortSignal.timeout(40_000) });
    if (!response.ok) return { words: 'THAT PLAYLIST COULD NOT BE READ. IS IT PUBLIC (OR UNLISTED)?' };
    const read = readSeriesAnswer(target, await response.json());
    if (read === null || read.episodes.length === 0) return { words: 'THAT PLAYLIST HAS NOTHING THIS CAN READ.' };
    const videos = read.episodes.flatMap((episode) => {
      const id = youtubeId(new URL(episode.url));
      return id === null ? [] : [{ song: songFromVideoTitle(episode.title, episode.seconds), id, title: episode.title, seconds: episode.seconds }];
    });
    return { name: read.title, videos, partial: read.partial };
  } catch {
    return { words: 'THAT PLAYLIST COULD NOT BE READ JUST NOW. TRY AGAIN.' };
  }
}
