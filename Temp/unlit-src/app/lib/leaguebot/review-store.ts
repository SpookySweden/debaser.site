/**
 * Opened REVIEWs, kept in this browser (SPEC-leaguebot-20.md, push 1). A finished game never changes, so the second
 * opening of the same game asks nobody: not LEAGUEBOT's server, not U.GG. The last `REVIEWS_KEPT` opened games are kept
 * in this browser's own storage and nowhere else; the oldest goes when a new one comes in. A review names the ten
 * players on its scoreboards: that is what the visitor who opened it was shown, and it stays with that visitor.
 *
 * The server keeps a game it has read for a day too (`cache.ts`, in memory, gone at each rebuild); this is what makes
 * the second opening free whatever the server remembers.
 *
 * `MatchReview`'s shape is part of what is kept: a change to it that an old copy would break takes a new `.vN` key.
 */

import type { MatchReview } from './review-types';

export const REVIEWS_KEPT = 6;
export const REVIEWS_KEY = 'debaser.leaguebot.reviews.v1';
export const MOCK_REVIEWS_KEY = 'debaser.leaguebot.mock.reviews.v1';

/** The little of a browser's storage this needs, so a check can hand in its own. */
export type KeyValue = Pick<Storage, 'getItem' | 'setItem'>;

type Kept = { key: string; review: MatchReview };

/** One game as one player was shown it. */
export const reviewKey = (region: string, name: string, tag: string, matchId: string) => `${region}:${matchId}:${name.trim().toLowerCase()}#${tag.trim().toLowerCase()}`;

const looksLikeReview = (value: unknown): value is MatchReview => {
  if (typeof value !== 'object' || value === null) return false;
  const v = value as Record<string, unknown>;
  return typeof v.id === 'string' && Array.isArray(v.players) && Array.isArray(v.frames) && typeof v.me === 'object' && v.me !== null;
};

function read(storage: KeyValue, where: string): Kept[] {
  try {
    const raw = storage.getItem(where);
    const list: unknown = raw === null ? [] : JSON.parse(raw);
    if (!Array.isArray(list)) return [];
    return list.filter((entry): entry is Kept => typeof entry === 'object' && entry !== null && typeof (entry as Kept).key === 'string' && looksLikeReview((entry as Kept).review));
  } catch {
    return [];
  }
}

/** The kept copy of a game, or null. */
export function keptReview(storage: KeyValue, where: string, key: string): MatchReview | null {
  return read(storage, where).find((entry) => entry.key === key)?.review ?? null;
}

/** Keeps a game, newest last, dropping the oldest past `REVIEWS_KEPT`. A full or blocked storage keeps fewer, or none. */
export function keepReview(storage: KeyValue, where: string, key: string, review: MatchReview): void {
  let list = [...read(storage, where).filter((entry) => entry.key !== key), { key, review }].slice(-REVIEWS_KEPT);
  while (list.length > 0) {
    try {
      storage.setItem(where, JSON.stringify(list));
      return;
    } catch {
      // No room: let the oldest go and try again with fewer.
      list = list.slice(1);
    }
  }
}

/**
 * A game through the store: the kept copy when there is one (nobody is asked), else `ask`, whose answer is kept when
 * `worthKeeping` says so (REVIEW keeps only an answer that carries the whole game, so a thin one is asked for again).
 */
export async function reviewThrough(
  storage: KeyValue | null,
  where: string,
  key: string,
  ask: () => Promise<MatchReview>,
  worthKeeping: (review: MatchReview) => boolean = () => true,
): Promise<MatchReview> {
  const kept = storage ? keptReview(storage, where, key) : null;
  if (kept) return kept;
  const review = await ask();
  if (storage && worthKeeping(review)) keepReview(storage, where, key, review);
  return review;
}

/** This browser's storage, or null where there is none (the server, a browser that refuses it). */
export function browserStorage(): KeyValue | null {
  try {
    return typeof window === 'undefined' ? null : window.localStorage;
  } catch {
    return null;
  }
}
