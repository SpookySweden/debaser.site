/**
 * LEAGUEBOT 20, YOU HAVE MET BEFORE (SPEC-leaguebot-20.md, push 4, feature 14). Two reads of the games LEAGUEBOT already
 * loads for the player looked up, set against the players of one game (the live one, or one being reviewed):
 *
 * - `recordAgainst`: his record against each enemy champion (games, wins, losses). Under FEW_GAMES the row says FEW
 *   GAMES and never a percentage.
 * - `metPlayers`: a quiet line for each player of the game who was in one of his recent games, with him or against him,
 *   and how it went.
 *
 * WHO IS THE SAME PLAYER. A player is matched by the stable player id (`id`: Riot's puuid, or the source's own account
 * id) when BOTH sides carry one, and then the id alone decides: a changed name is still the same player, and a different
 * id under the same name is not. Today's shapes (`MatchPlayer`, `LivePlayer`) carry no such id, so until the routes add
 * one the match falls back to the whole Riot ID, name AND tag together (`sameRiotId`): never the display name alone, and
 * never a hidden (empty) name. Every line says which of the two matched it (`by`).
 *
 * Pure: no fetching, no React, nothing kept.
 */

import { FEW_GAMES } from '../compare';
import { sameRiotId } from '../riot-id';
import type { MatchPlayer, MatchSummary } from '../types';

export { FEW_GAMES } from '../compare';

/** A game shorter than this was remade or abandoned: it has no real result, so it is left out, as STATS does. */
const REAL_GAME_SEC = 300;

/** The stable player id, when the data carries one. */
type WithId = { id?: string | null };

/** A player as this feature needs them: `LivePlayer` and `MatchPlayer` both fit as they are. */
export type MetPlayer = WithId & { name: string; tag: string; championId: number; team: 100 | 200 };

/** The player whose history this is. */
export type MetSelf = WithId & { name: string; tag: string };

/** A game of his history. `MatchSummary` fits as it is; a route that adds `id` to its players fits too. */
export type MetGame = Pick<MatchSummary, 'id' | 'at' | 'durationSec' | 'win' | 'team' | 'championId'> & { players: readonly (MatchPlayer & WithId)[] };

const hasId = (p: WithId): p is { id: string } => typeof p.id === 'string' && p.id.trim() !== '';

/** `id` when both carry a stable id and it is the same; `riot-id` when either has none and name AND tag are the same; else null. */
export function samePlayer(a: WithId & { name: string; tag: string }, b: WithId & { name: string; tag: string }): 'id' | 'riot-id' | null {
  if (hasId(a) && hasId(b)) return a.id === b.id ? 'id' : null;
  if (a.name.trim() === '' || a.tag.trim() === '' || b.name.trim() === '' || b.tag.trim() === '') return null;
  return sameRiotId(a, b) ? 'riot-id' : null;
}

const real = <G extends MetGame>(games: readonly G[]) => games.filter((g) => g.durationSec >= REAL_GAME_SEC);
const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;
const winsLosses = (wins: number, losses: number) => `${plural(wins, 'WIN', 'WINS')}, ${plural(losses, 'LOSS', 'LOSSES')}`;

export type ChampionRecord = {
  championId: number;
  games: number;
  wins: number;
  losses: number;
  /** Under FEW_GAMES (and above none): counts only, no percentage. */
  few: boolean;
  /** Whole per cent of those games won; null when few or none. */
  winPct: number | null;
  /** `NOT MET` / `FEW GAMES · 1 WIN, 1 LOSS` / `▲ 7 WINS, 3 LOSSES · 70% WON` / `▼ ... ` / `= 5 WINS, 5 LOSSES · 50% WON`. */
  word: string;
};

export type RecordResult = {
  /** Real games read. */
  games: number;
  rows: ChampionRecord[];
  /** One plain sentence first. */
  headline: string;
};

function recordOf(championId: number, games: readonly MetGame[]): ChampionRecord {
  const met = games.filter((g) => g.players.some((p) => p.team !== g.team && p.championId === championId));
  const wins = met.filter((g) => g.win).length;
  const losses = met.length - wins;
  const base = { championId, games: met.length, wins, losses };
  if (met.length === 0) return { ...base, few: false, winPct: null, word: 'NOT MET' };
  if (met.length < FEW_GAMES) return { ...base, few: true, winPct: null, word: `FEW GAMES · ${winsLosses(wins, losses)}` };
  const winPct = Math.round((wins / met.length) * 100);
  const sign = wins > losses ? '▲' : wins < losses ? '▼' : '=';
  return { ...base, few: false, winPct, word: `${sign} ${winsLosses(wins, losses)} · ${winPct}% WON` };
}

/**
 * His record against each of these enemy champions, in the order given (a champion named twice is listed once). The
 * record is every real game of his with that champion on the other team, whatever lane it was in.
 */
export function recordAgainst(history: readonly MetGame[], enemyChampionIds: readonly number[], nameOf: (championId: number) => string): RecordResult {
  const games = real(history);
  const rows = [...new Set(enemyChampionIds)].map((id) => recordOf(id, games));
  const met = rows.filter((row) => row.games > 0);
  const gamesRead = plural(games.length, 'game', 'games');
  if (rows.length === 0) return { games: games.length, rows, headline: 'No enemy champions to look up yet.' };
  if (games.length === 0) return { games: 0, rows, headline: 'No games read yet, so there is no record against these champions.' };
  if (met.length === 0) return { games: games.length, rows, headline: `You have not played against any of these champions in your last ${gamesRead}.` };
  // The one met most; a tie goes to the order given.
  const most = met.reduce((best, row) => (row.games > best.games ? row : best));
  const tail = most.few ? `${plural(most.games, 'game', 'games')}, too few for a percentage` : `${winsLosses(most.wins, most.losses).toLowerCase()} in ${most.games} games`;
  return {
    games: games.length,
    rows,
    headline: `You have played against ${met.length} of these ${plural(rows.length, 'champion', 'champions')} in your last ${gamesRead}. Most often ${nameOf(most.championId)}: ${tail}.`,
  };
}

export type Tally = { games: number; wins: number; losses: number };

export type MetLine = {
  player: MetPlayer;
  /** How they were matched: the stable id, or name and tag together. */
  by: 'id' | 'riot-id';
  /** Games they were on his team, and how HE did in them. */
  withHim: Tally;
  /** Games they were on the other team, and how HE did in them. */
  againstHim: Tally;
  /** The newest of those games. */
  last: { gameId: string; at: number; withHim: boolean; win: boolean; theirChampionId: number };
  /** `Name#TAG (Zed): WITH YOU 2 GAMES (YOU WON 1, LOST 1) · AGAINST YOU 1 GAME (YOU WON 1, LOST 0) · LAST TIME 3 DAYS AGO: AGAINST YOU ON ZED, YOU WON` */
  text: string;
};

export type MetResult = {
  /** Real games read. */
  games: number;
  lines: MetLine[];
  /** One plain sentence first. */
  headline: string;
};

/** `TODAY` / `YESTERDAY` / `3 DAYS AGO`, by whole days between the two clocks; empty when no clock is given. */
export function daysAgo(now: number | null | undefined, at: number): string {
  if (typeof now !== 'number' || !Number.isFinite(now)) return '';
  const days = Math.max(0, Math.floor((now - at) / (24 * 60 * 60 * 1000)));
  return days === 0 ? 'TODAY' : days === 1 ? 'YESTERDAY' : `${days} DAYS AGO`;
}

/**
 * The players of this game who were in one of his recent games. `me` is left out of the list; `exceptGameId` leaves one
 * game out of the history (the game being reviewed is in his history: it is not "before"). Most games together first.
 */
export function metPlayers(
  history: readonly MetGame[],
  me: MetSelf,
  players: readonly MetPlayer[],
  nameOf: (championId: number) => string,
  options: { exceptGameId?: string | null; now?: number | null } = {},
): MetResult {
  const games = real(history).filter((g) => g.id !== options.exceptGameId).sort((a, b) => b.at - a.at);
  const lines: MetLine[] = [];
  for (const player of players) {
    if (samePlayer(player, me) !== null) continue;
    const withHim: Tally = { games: 0, wins: 0, losses: 0 };
    const againstHim: Tally = { games: 0, wins: 0, losses: 0 };
    let by: 'id' | 'riot-id' | null = null;
    let last: MetLine['last'] | null = null;
    for (const game of games) {
      let found: (MatchPlayer & WithId) | null = null;
      for (const past of game.players) {
        const how = samePlayer(player, past);
        if (how === null) continue;
        found = past;
        by = by === 'id' ? 'id' : how;
        break;
      }
      if (!found) continue;
      const together = found.team === game.team;
      const tally = together ? withHim : againstHim;
      tally.games += 1;
      if (game.win) tally.wins += 1;
      else tally.losses += 1;
      // Newest first, so the first one found is the last time they met.
      if (!last) last = { gameId: game.id, at: game.at, withHim: together, win: game.win, theirChampionId: found.championId };
    }
    if (!last || !by) continue;
    const parts: string[] = [];
    if (withHim.games > 0) parts.push(`WITH YOU ${plural(withHim.games, 'GAME', 'GAMES')} (YOU WON ${withHim.wins}, LOST ${withHim.losses})`);
    if (againstHim.games > 0) parts.push(`AGAINST YOU ${plural(againstHim.games, 'GAME', 'GAMES')} (YOU WON ${againstHim.wins}, LOST ${againstHim.losses})`);
    const when = daysAgo(options.now, last.at);
    parts.push(`LAST TIME${when ? ` ${when}` : ''}: ${last.withHim ? 'WITH YOU' : 'AGAINST YOU'} ON ${nameOf(last.theirChampionId).toUpperCase()}, ${last.win ? 'YOU WON' : 'YOU LOST'}`);
    lines.push({ player, by, withHim, againstHim, last, text: `${player.name}#${player.tag} (${nameOf(player.championId)}): ${parts.join(' · ')}` });
  }
  lines.sort((a, b) => b.withHim.games + b.againstHim.games - (a.withHim.games + a.againstHim.games) || b.last.at - a.last.at);
  const gamesRead = plural(games.length, 'game', 'games');
  const headline =
    games.length === 0
      ? 'No earlier games read yet, so nobody here can be placed.'
      : lines.length === 0
        ? `Nobody in this game was in your last ${gamesRead}.`
        : `${plural(lines.length, 'player', 'players')} in this game ${lines.length === 1 ? 'was' : 'were'} in your last ${gamesRead}.`;
  return { games: games.length, lines, headline };
}
