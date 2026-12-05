/**
 * The reading behind LIVE's HOW THEY PLAY THE FIRST 15 (SPEC-leaguebot-20.md, feature 15; `../first-fifteen.ts` for the
 * summary and the rules). One enemy's last few games on their champion from U.GG, each opened whole (the kills carry their
 * places), one request at a time with a gap. Server-side only; nothing is stored, the summary is kept in memory a while.
 */

import type { FetchLike } from '../../web/safe-fetch';
import { FIRST_FIFTEEN_GAMES, firstFifteen, type FirstFifteen } from '../first-fifteen';
import type { Region } from '../regions';
import type { MatchReview } from '../review-types';
import type { RiotId } from '../riot-id';
import { uggReview } from './review';
import { SPACING_MS } from './top-players';
import { uggChampionMatches } from './ugg';

/** Fresh enemies the whole site may read in an hour (one constant; each costs about five requests to U.GG). */
export const FIRST_FIFTEEN_PLAYERS_PER_HOUR = 30;
export const WHY_FIRST_FIFTEEN_CEILING = `LEAGUEBOT reads the first 15 minutes of ${FIRST_FIFTEEN_PLAYERS_PER_HOUR} enemies an hour across the whole site, and that's used up. Try again later.`;

/** Their recent games on the champion, then each game whole. A game U.GG can't open is skipped; no game at all is an answer of 0. */
export async function readFirstFifteen(id: RiotId, region: Region, championId: number, fetchImpl?: FetchLike, wait = (ms: number) => new Promise((r) => setTimeout(r, ms))): Promise<FirstFifteen> {
  const matches = (await uggChampionMatches(id, region, championId, FIRST_FIFTEEN_GAMES, fetchImpl)).slice(0, FIRST_FIFTEEN_GAMES);
  const reviews: MatchReview[] = [];
  for (const match of matches) {
    await wait(SPACING_MS);
    try {
      const review = await uggReview(id, region, match.id, match.version, fetchImpl, true);
      if (review && review.frames.length > 0) reviews.push(review);
    } catch {
      // one game missing: the rest still count
    }
  }
  if (matches.length > 0 && reviews.length === 0) throw new Error('no game opened');
  return firstFifteen(reviews);
}
