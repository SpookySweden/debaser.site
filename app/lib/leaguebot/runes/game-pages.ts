/**
 * The rune pages a player really took, read from their own games (R1201-38 part B, TIME; Luke, 2026-12-01: "to be able
 * to consider runes in the timeline, own runes ... find a way to get real rune selection data"). U.GG's record of a
 * game holds the looked-up player's whole page: `runes` (keystone, the first path's three, the second path's two),
 * `primaryStyle`, `subStyle` and, since part B asks for it, `statShards`. The other nine players carry only a keystone
 * (and a second path), so only the player's own pages are made here. Pure: no storage, no fetch.
 */

import type { MatchReview } from '../review-types';
import type { RunePage } from './rune-page';

/** A page that was really taken, with how many of the games it was taken in (most first). */
export type GamePage = { page: RunePage; games: number; wins: number; shardsKnown: boolean };

type GameRunes = Pick<MatchReview, 'runes' | 'primaryStyle' | 'subStyle' | 'shards' | 'win'>;

const KEYSTONE_AND_MINORS = 4;
const RUNES_ON_A_PAGE = 6;

/** A game's own page, or null when its record does not hold a whole one (an answer with fewer than six runes). */
export function pageOfGame(game: GameRunes): Omit<RunePage, 'id' | 'name'> | null {
  const runes = game.runes.filter((id) => id > 0);
  if (runes.length < RUNES_ON_A_PAGE || game.primaryStyle === null || game.subStyle === null) return null;
  return {
    primary: game.primaryStyle,
    keystone: runes[0],
    minors: runes.slice(1, KEYSTONE_AND_MINORS),
    secondary: game.subStyle,
    second: runes.slice(KEYSTONE_AND_MINORS, RUNES_ON_A_PAGE),
    shards: (game.shards ?? []).filter((id) => id > 0).slice(0, 3),
  };
}

/** The same page twice is one page: the id says every rune and shard on it, so it is the same on every visit. */
export const gamePageId = (page: Omit<RunePage, 'id' | 'name'>) =>
  `game:${page.primary}.${page.keystone}.${page.minors.join('-')}.${page.secondary}.${page.second.join('-')}.${page.shards.join('-')}`;

/**
 * Every page taken in these games, the most taken first (ties: the more recent first, as the games come newest first).
 * Named by the keystone in Riot's words, with a number when two pages share one ("ELECTROCUTE 2").
 */
export function gamePages(games: readonly GameRunes[], names: ReadonlyMap<number, { name: string }>): GamePage[] {
  const found = new Map<string, { page: Omit<RunePage, 'id' | 'name'>; games: number; wins: number; first: number }>();
  games.forEach((game, at) => {
    const page = pageOfGame(game);
    if (!page) return;
    const id = gamePageId(page);
    const seen = found.get(id);
    if (seen) {
      seen.games += 1;
      if (game.win) seen.wins += 1;
    } else found.set(id, { page, games: 1, wins: game.win ? 1 : 0, first: at });
  });
  // A game whose record has no shards (U.GG kept none for it) is the same page as one with the same runes that has them:
  // it joins that one (the most taken, if several), so one page is never shown twice with its games split.
  const runesOnly = (page: Omit<RunePage, 'id' | 'name'>) => gamePageId({ ...page, shards: [] });
  for (const [id, entry] of [...found.entries()]) {
    if (entry.page.shards.length > 0) continue;
    const home = [...found.values()]
      .filter((other) => other.page.shards.length > 0 && runesOnly(other.page) === id)
      .sort((a, b) => b.games - a.games || a.first - b.first)[0];
    if (!home) continue;
    home.games += entry.games;
    home.wins += entry.wins;
    home.first = Math.min(home.first, entry.first);
    found.delete(id);
  }
  const sorted = [...found.entries()].sort((a, b) => b[1].games - a[1].games || a[1].first - b[1].first);
  const perKeystone = new Map<number, number>();
  return sorted.map(([id, entry]) => {
    const keystone = names.get(entry.page.keystone)?.name ?? `RUNE ${entry.page.keystone}`;
    const nth = (perKeystone.get(entry.page.keystone) ?? 0) + 1;
    perKeystone.set(entry.page.keystone, nth);
    return {
      page: { id, name: nth > 1 ? `${keystone} ${nth}` : keystone, ...entry.page },
      games: entry.games,
      wins: entry.wins,
      shardsKnown: entry.page.shards.length === 3,
    };
  });
}
