import { safeFetchText, SafeFetchError, type FetchLike } from '../web/safe-fetch';

/**
 * HEAL A PLAYLIST (card R1205-22; Luke, 2026-12-05, to "a GONE mark and a FIND ANOTHER key that reruns the import's best-3
 * match. Build it?": "Build it (Recommended)"). Server-only: is each YouTube video of a saved playlist still there?
 *
 * Asked only when the owner presses CHECK SONGS (never in the background), at most `MAX_ALIVE` ids an ask, through YouTube's
 * own public oEmbed (no key, no sign-in). The ask carries the video's id and nothing else: no cookie, no account, no
 * playlist name (safe-fetch sends `credentials: 'omit'` and the site's own user agent). A redirect is followed only on
 * YouTube's oEmbed host itself, never off it (safe-fetch's allow-list, no `redirectHosts`).
 *
 * The answer: 404 (no such video, removed) or 401 (private, or its owner no longer lets it play outside YouTube, which is
 * how the site plays it) is GONE; a 200 is HERE; anything else (a timeout, a 429, a 5xx, a changed answer) is UNKNOWN and
 * is never marked gone, so a broken oEmbed marks nothing. Nothing is stored.
 */

export const MAX_ALIVE = 50;
export const OEMBED_HOST = 'www.youtube.com';
const VIDEO_ID = /^[A-Za-z0-9_-]{11}$/;
const OEMBED_TIMEOUT_MS = 6_000;

export type Alive = 'here' | 'gone' | 'unknown';

export const isVideoId = (value: unknown): value is string => typeof value === 'string' && VIDEO_ID.test(value);

/** The oEmbed address for one video: its id, and nothing of the person asking. */
export function oembedUrl(id: string): string {
  return `https://${OEMBED_HOST}/oembed?format=json&url=${encodeURIComponent(`https://www.youtube.com/watch?v=${id}`)}`;
}

/** One video, asked once. */
export async function videoAlive(id: string, fetchImpl: FetchLike = fetch): Promise<Alive> {
  if (!isVideoId(id)) return 'unknown';
  try {
    await safeFetchText(oembedUrl(id), { allowedHosts: [OEMBED_HOST], fetchImpl, timeoutMs: OEMBED_TIMEOUT_MS, maxBytes: 64 * 1024, accept: 'application/json' });
    return 'here';
  } catch (failure) {
    return failure instanceof SafeFetchError && (failure.status === 404 || failure.status === 401) ? 'gone' : 'unknown';
  }
}
