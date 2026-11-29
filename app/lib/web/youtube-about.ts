import { safeFetchJson, type FetchLike } from './safe-fetch';
import { clientAddress } from './search/rate-limit';

/**
 * What YouTube calls a video: its category and its channel, for UP NEXT's same-format rule (SPEC-up-next.md "Which
 * format": YouTube's Music category is music). SERVER ONLY: it holds the key's use.
 *
 * It spends the site's YouTube allowance (`videos.list`: 1 unit a call of up to 50 ids, 10,000 a day free, shared with
 * search and YOUR YOUTUBE), so: only well-formed ids, at most `ABOUT_MOST_IDS` a question; every answer kept a day and
 * only ids not kept are asked; and at most `ABOUT_DAY_CALLS` calls a day for everybody together, `ABOUT_ADDRESS_CALLS`
 * of them for one visitor. Over a limit, or on any failure, the video is simply left out of the answer. Neither the key
 * nor anything YouTube says about an error leaves this file. Counts and ratings are never read.
 */

export const ABOUT_MOST_IDS = 50;
export const ABOUT_DAY_CALLS = 500;
export const ABOUT_ADDRESS_CALLS = 60;
export const ABOUT_KEEP_MS = 24 * 60 * 60 * 1000;
const MOST_KEPT = 5_000;
const API_HOST = 'www.googleapis.com';
const VIDEO_ID = /^[A-Za-z0-9_-]{11}$/;

export type AboutVideo = { category: string; channel: string };

/** The ids a question names, or null when it names none, too many, or anything that is not a video id. */
export function aboutIds(raw: string | null): string[] | null {
  // The length first, so a huge question is not even split.
  if (raw === null || raw.length === 0 || raw.length > 2_000) return null;
  const ids = raw.split(',');
  if (ids.length > ABOUT_MOST_IDS || !ids.every((id) => VIDEO_ID.test(id))) return null;
  return [...new Set(ids)];
}

/**
 * Which visitor is asking. The site is reached through Cloudflare, which writes `cf-connecting-ip` itself; the other
 * address headers can be the caller's own words there, so they are only used where Cloudflare's is missing.
 */
export function aboutAddress(headers: Headers): string {
  const behind = headers.get('cf-connecting-ip');
  return clientAddress(behind ? new Headers({ 'x-real-ip': behind }) : headers);
}

function readVideos(body: unknown): Map<string, AboutVideo> {
  const found = new Map<string, AboutVideo>();
  const items = (body as { items?: unknown } | null)?.items;
  for (const item of Array.isArray(items) ? items : []) {
    const { id, snippet } = (item ?? {}) as { id?: unknown; snippet?: { categoryId?: unknown; channelTitle?: unknown } };
    if (typeof id !== 'string' || !VIDEO_ID.test(id)) continue;
    const category = typeof snippet?.categoryId === 'string' && /^[0-9]{1,4}$/.test(snippet.categoryId) ? snippet.categoryId : '';
    const channel = typeof snippet?.channelTitle === 'string' ? snippet.channelTitle.replace(/[\u0000-\u001f\u007f]/g, ' ').trim().slice(0, 100) : '';
    found.set(id, { category, channel });
  }
  return found;
}

export type AboutDeps = { key: string | undefined; fetchImpl?: FetchLike; now?: () => number };

/** One reader per server: its day's count and its kept answers live in it. */
export function makeAboutReader() {
  const kept = new Map<string, { at: number; video: AboutVideo | null }>();
  let day = { start: 0, calls: 0, byAddress: new Map<string, number>() };

  return async function read(ids: readonly string[], address: string, deps: AboutDeps): Promise<Record<string, AboutVideo>> {
    const now = (deps.now ?? Date.now)();
    const answer: Record<string, AboutVideo> = {};
    const wanted: string[] = [];
    for (const id of ids.slice(0, ABOUT_MOST_IDS)) {
      const known = kept.get(id);
      if (known === undefined || now - known.at >= ABOUT_KEEP_MS) wanted.push(id);
      else if (known.video) answer[id] = known.video;
    }

    const key = (deps.key ?? '').trim();
    if (now - day.start >= ABOUT_KEEP_MS) day = { start: now, calls: 0, byAddress: new Map() };
    const spent = day.byAddress.get(address) ?? 0;
    if (wanted.length === 0 || key.length === 0 || day.calls >= ABOUT_DAY_CALLS || spent >= ABOUT_ADDRESS_CALLS) return answer;
    // Counted before asking: two questions at once can't spend past the limit.
    day.calls += 1;
    day.byAddress.set(address, spent + 1);

    try {
      const params = new URLSearchParams({ part: 'snippet', id: wanted.join(','), fields: 'items(id,snippet(categoryId,channelTitle))', key });
      const body = await safeFetchJson(`https://${API_HOST}/youtube/v3/videos?${params}`, { allowedHosts: [API_HOST], ...(deps.fetchImpl ? { fetchImpl: deps.fetchImpl } : {}) });
      const found = readVideos(body);
      for (const id of wanted) {
        const video = found.get(id) ?? null;
        kept.delete(id);
        // A video YouTube does not name (gone, private) is kept as that, so it is not asked about again today.
        kept.set(id, { at: now, video });
        if (video) answer[id] = video;
      }
      while (kept.size > MOST_KEPT) kept.delete(kept.keys().next().value as string);
    } catch {
      // Nothing of the failure is passed on or logged: its address holds the key.
    }
    return answer;
  };
}
