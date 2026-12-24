/**
 * LEAGUEBOT 20 (SPEC-leaguebot-20.md, push 5, features 17 and 19): the games this visitor has already opened in REVIEW,
 * read back from this browser's own review store (`review-store.ts`, push 1: the last `REVIEWS_KEPT` opened games) and
 * given the time each was played (`MatchSummary.at`, which a review doesn't hold). Nobody is asked: no server, no U.GG.
 * A game that was never opened, or has dropped out of the store, is simply not in the list.
 */

import { keptReview, MOCK_REVIEWS_KEY, reviewKey, REVIEWS_KEY, type KeyValue } from '../review-store';
import type { RiotId } from '../riot-id';
import type { MatchSummary } from '../types';
import type { HabitGame } from './habits';

export function openedGames(storage: KeyValue | null, source: 'mock' | 'supabase', region: string, id: RiotId, matches: readonly MatchSummary[]): HabitGame[] {
  if (!storage) return [];
  const where = source === 'mock' ? MOCK_REVIEWS_KEY : REVIEWS_KEY;
  const out: HabitGame[] = [];
  for (const match of matches) {
    const review = keptReview(storage, where, reviewKey(region, id.name, id.tag, match.id));
    if (review) out.push({ at: match.at, review });
  }
  return out.sort((a, b) => b.at - a.at);
}
