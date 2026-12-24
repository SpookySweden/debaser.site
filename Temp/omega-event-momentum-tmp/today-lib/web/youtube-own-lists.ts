import type { WebItem } from './types';

/**
 * YOUR YOUTUBE's two lists only youtube.com itself has (SPEC-up-next.md step 9; Luke, 2026-11-28: "Also Watch Later"): Watch Later
 * and watch history. Google's API gives no app either, so on a press the DEBASER extension reads them from youtube.com in the
 * person's own signed-in browser and hands them to this page. They are kept in this browser for a week, under the account, and
 * never sent to the site's server. Pure here (the check reads it); `youtube-own-lists-read.ts` asks the extension.
 *
 * What the extension hands over is a stranger's: only a YouTube video id of the right shape, and plain words cut to size, are taken.
 */

export type OwnLists = { watchLater: WebItem[]; watched: WebItem[]; at: number };

/** Why nothing came, in the words the key shows. */
export type OwnListsWhy = 'no-extension' | 'leave' | 'signed-out' | 'unread' | 'failed';

export const OWN_LISTS_KEEP_MS = 7 * 86_400_000;
/** At most this many of each list are taken. */
const OWN_LISTS_MOST = 200;
const VIDEO_ID = /^[A-Za-z0-9_-]{11}$/;

const field = (value: unknown, name: string): unknown => (typeof value === 'object' && value !== null ? (value as Record<string, unknown>)[name] : undefined);
const words = (value: unknown, most: number): string => (typeof value === 'string' ? value.replace(/\s+/g, ' ').trim().slice(0, most) : '');

/** One video as a row of YOUR YOUTUBE: its page, its picture and player on YouTube's own hosts, built from the id alone. */
export function ownListRow(id: string, title: string, channel: string, seconds: number | null): WebItem {
  const page = `https://www.youtube.com/watch?v=${id}`;
  return {
    id: `youtube:${id}`,
    platform: 'youtube',
    externalId: id,
    kind: 'video',
    url: page,
    canonicalUrl: page,
    title,
    ...(channel === '' ? {} : { creator: channel }),
    thumbnailUrl: `https://i.ytimg.com/vi/${id}/hqdefault.jpg`,
    embedUrl: `https://www.youtube-nocookie.com/embed/${id}`,
    ...(seconds === null ? {} : { durationSeconds: seconds }),
    // When it was put out isn't on those pages: unknown, so a newest-first sort puts these last.
    publishedAt: '',
    fetchedAt: '',
  };
}

/** One list as the extension handed it: whole rows only, each video once, at most 200. */
export function ownListFrom(value: unknown): WebItem[] {
  if (!Array.isArray(value)) return [];
  const rows: WebItem[] = [];
  const seen = new Set<string>();
  for (const each of value) {
    if (rows.length >= OWN_LISTS_MOST) break;
    const id = field(each, 'id');
    if (typeof id !== 'string' || !VIDEO_ID.test(id) || seen.has(id)) continue;
    const title = words(field(each, 'title'), 200);
    if (title === '') continue;
    const seconds = field(each, 'seconds');
    seen.add(id);
    rows.push(ownListRow(id, title, words(field(each, 'channel'), 100), typeof seconds === 'number' && Number.isFinite(seconds) && seconds > 0 && seconds < 360_000 ? Math.round(seconds) : null));
  }
  return rows;
}

/**
 * The extension's answer: both lists, or why there are none. Anything not of the known shape is `failed`; a list missing, or one
 * whose every row fails the checks, is `unread` (never taken as an empty list, so the copy kept before stays). `account`: the
 * YouTube account's name as youtube.com showed it, when the extension could see it.
 */
export function ownListsAnswer(answer: unknown, now: number): { ok: true; lists: OwnLists; account: string } | { ok: false; why: OwnListsWhy } {
  if (answer === null || answer === undefined) return { ok: false, why: 'no-extension' };
  if (field(answer, 'see') !== 'youtube-lists') return { ok: false, why: 'failed' };
  if (field(answer, 'ok') !== true) {
    const why = field(answer, 'why');
    return { ok: false, why: why === 'leave' || why === 'signed-out' || why === 'unread' ? why : 'failed' };
  }
  const given = [field(answer, 'watchLater'), field(answer, 'history')];
  if (!given.every(Array.isArray)) return { ok: false, why: 'unread' };
  const [watchLater, watched] = given.map(ownListFrom);
  if ((watchLater.length === 0 && (given[0] as unknown[]).length > 0) || (watched.length === 0 && (given[1] as unknown[]).length > 0)) return { ok: false, why: 'unread' };
  return { ok: true, lists: { watchLater, watched, at: now }, account: words(field(answer, 'account'), 100) };
}

/** A kept copy, read back: this account's and within its week, or null. `user` null: the mock site, whoever's it is. */
export function keptOwnLists(saved: unknown, user: string | null, now: number): OwnLists | null {
  const at = field(saved, 'at');
  if (typeof at !== 'number' || now - at > OWN_LISTS_KEEP_MS || at > now + 60_000) return null;
  if (user !== null && field(saved, 'user') !== user) return null;
  return { watchLater: ownListFrom(field(saved, 'watchLater')), watched: ownListFrom(field(saved, 'watched')), at };
}

/** What the key says when nothing came. */
export const OWN_LISTS_WHY_WORDS: Record<OwnListsWhy, string> = {
  'no-extension': 'THIS NEEDS THE DEBASER EXTENSION (A VERSION THAT READS YOUTUBE) IN THIS BROWSER.',
  leave: "THE EXTENSION MAY NOT READ YOUTUBE.COM YET: IT HAS OPENED ITS OWN PAGE. PRESS [ LET IT READ YOUTUBE.COM ] THERE (YOUR BROWSER ASKS TOO), THEN PRESS THIS KEY AGAIN.",
  'signed-out': "YOUTUBE.COM SAYS NOBODY IS SIGNED IN IN THIS BROWSER. SIGN IN ON YOUTUBE.COM IN A TAB, THEN PRESS THIS KEY AGAIN.",
  unread: "YOUTUBE.COM'S PAGE COULD NOT BE READ: YOUTUBE MAY HAVE CHANGED IT. NOTHING WAS GUESSED; THE COPY KEPT BEFORE, IF ANY, STAYS.",
  failed: 'THE EXTENSION DID NOT ANSWER IN TIME. TRY AGAIN.',
};
