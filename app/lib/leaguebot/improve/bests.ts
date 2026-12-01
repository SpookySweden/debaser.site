/**
 * LEAGUEBOT 20 (SPEC-leaguebot-20.md, push 5, feature 20): TODAY, AND PERSONAL BESTS. Today's games in one line each
 * (with the day's LP change when the rank history holds it), and the visitor's own records per champion with the word
 * NEW BEST when their newest game on that champion set one. Their own records only: not a ladder, nobody else is in it.
 *
 * Read from the games already loaded (`MatchSummary`, what STATS reads today). CS AT 10 and GOLD AT 15 need a game's
 * minute-by-minute numbers, which only the games TIME has opened hold (`minuteBests`). Pure: no fetching, no React.
 */

import { clock, type TimeGame } from '../timescale';
import type { LpPoint, MatchSummary } from '../types';

/** A game shorter than this was remade or abandoned: no record is set in it. */
const REAL_GAME_SEC = 300;
/** A champion needs this many games before a newest game can be called a NEW BEST (a first game is a record by default). */
export const BEST_MIN_GAMES = 3;

const real = (games: readonly MatchSummary[]) => games.filter((m) => m.durationSec >= REAL_GAME_SEC).sort((a, b) => b.at - a.at);
const round = (value: number, places: number) => Math.round(value * 10 ** places) / 10 ** places;
const minutes = (game: MatchSummary) => game.durationSec / 60;

// --- TODAY ---

/** The local day `now` is in, as [start, end) in ms. */
export function dayBounds(now: Date): { start: number; end: number } {
  const start = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  return { start, end: new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1).getTime() };
}

export type TodayLine = { gameId: string; win: boolean; championId: number; text: string };

export type Today = {
  games: number;
  wins: number;
  /** Newest first. One line a game: `WON · AHRI · 7/2/9 · 7.4 CS A MINUTE · 31:05`. */
  lines: TodayLine[];
  /** `▲ +32 LP TODAY` / `▼ -18 LP TODAY` / `= NO LP CHANGE TODAY` / a rank change in words; null when the history can't say. */
  lp: string | null;
  headline: string;
};

/**
 * The day's LP change from the rank history: the last point before the day against the last point in it. Null when
 * either is missing. A change of tier or division is said in words, not as a number.
 */
export function lpToday(points: readonly LpPoint[], start: number, end: number): string | null {
  const timed = points.map((p) => ({ ...p, ms: Date.parse(p.at) })).filter((p) => Number.isFinite(p.ms)).sort((a, b) => a.ms - b.ms);
  const before = timed.filter((p) => p.ms < start).pop();
  const during = timed.filter((p) => p.ms >= start && p.ms < end).pop();
  if (!before || !during) return null;
  const rank = (p: LpPoint) => `${p.tier}${p.division === null ? '' : ` ${p.division}`}`;
  if (before.tier !== during.tier || before.division !== during.division) return `RANK CHANGED TODAY: ${rank(before)} TO ${rank(during)}`;
  const diff = during.lp - before.lp;
  return diff === 0 ? '= NO LP CHANGE TODAY' : diff > 0 ? `▲ +${diff} LP TODAY` : `▼ ${diff} LP TODAY`;
}

export function today(input: readonly MatchSummary[], bounds: { start: number; end: number }, nameOf: (championId: number) => string, points: readonly LpPoint[] = []): Today {
  const games = real(input).filter((m) => m.at >= bounds.start && m.at < bounds.end);
  const wins = games.filter((m) => m.win).length;
  const lines = games.map((m) => ({
    gameId: m.id,
    win: m.win,
    championId: m.championId,
    text: `${m.win ? 'WON' : 'LOST'} · ${nameOf(m.championId).toUpperCase()} · ${m.kills}/${m.deaths}/${m.assists} · ${round(m.cs / minutes(m), 1).toFixed(1)} CS A MINUTE · ${clock(m.durationSec)}`,
  }));
  const lp = lpToday(points, bounds.start, bounds.end);
  const headline =
    games.length === 0
      ? 'No ranked game today yet.'
      : `Today: ${games.length} ${games.length === 1 ? 'game' : 'games'}, ${wins} won, ${games.length - wins} lost.`;
  return { games: games.length, wins, lines, lp, headline };
}

// --- PERSONAL BESTS ---

export type BestKind = {
  key: string;
  /** The stat's word (the icon seam takes this). */
  label: string;
  /** `MOST KILLS`, `FEWEST DEATHS`. */
  title: string;
  lower: boolean;
  places: number;
  /** Games shorter than this don't count for it (a 12-minute stomp is not a fewest-deaths record). */
  minSec: number;
  measure: (game: MatchSummary) => number | null;
};

export const BEST_KINDS: BestKind[] = [
  { key: 'kills', label: 'Kills', title: 'MOST KILLS', lower: false, places: 0, minSec: 0, measure: (g) => g.kills },
  { key: 'deaths', label: 'Deaths', title: 'FEWEST DEATHS', lower: true, places: 0, minSec: 20 * 60, measure: (g) => g.deaths },
  { key: 'assists', label: 'Assists', title: 'MOST ASSISTS', lower: false, places: 0, minSec: 0, measure: (g) => g.assists },
  { key: 'cs', label: 'CS a minute', title: 'MOST CS A MINUTE', lower: false, places: 1, minSec: 15 * 60, measure: (g) => round(g.cs / minutes(g), 1) },
  { key: 'gold', label: 'Gold a minute', title: 'MOST GOLD A MINUTE', lower: false, places: 0, minSec: 15 * 60, measure: (g) => Math.round(g.gold / minutes(g)) },
  { key: 'damage', label: 'Damage a minute', title: 'MOST DAMAGE A MINUTE', lower: false, places: 0, minSec: 15 * 60, measure: (g) => Math.round(g.damage / minutes(g)) },
  { key: 'vision', label: 'Vision a minute', title: 'MOST VISION A MINUTE', lower: false, places: 2, minSec: 15 * 60, measure: (g) => (g.vision === null ? null : round(g.vision / minutes(g), 2)) },
];

export type Best = {
  key: string;
  label: string;
  title: string;
  value: number;
  text: string;
  gameId: string;
  at: number;
  /** The newest game on this champion holds it outright (no earlier game equals it), with BEST_MIN_GAMES games behind it. */
  isNew: boolean;
  /** `IN 14 GAMES`. */
  sample: string;
};

export type ChampionBests = { championId: number; games: number; bests: Best[]; newBests: number };

/** One champion's records over their games on it. The earliest game to reach a value holds it; a later tie does not. */
export function bestsFor(championId: number, input: readonly MatchSummary[]): ChampionBests {
  const games = real(input).filter((m) => m.championId === championId);
  const newest = games[0];
  const bests: Best[] = [];
  for (const kind of BEST_KINDS) {
    let holder: { game: MatchSummary; value: number } | null = null;
    let counted = 0;
    // Oldest first, so the earliest game to reach a value keeps it.
    for (const game of [...games].reverse()) {
      if (game.durationSec < kind.minSec) continue;
      const value = kind.measure(game);
      if (value === null) continue;
      counted += 1;
      if (holder === null || (kind.lower ? value < holder.value : value > holder.value)) holder = { game, value };
    }
    if (holder === null) continue;
    bests.push({
      key: kind.key,
      label: kind.label,
      title: kind.title,
      value: holder.value,
      text: holder.value.toFixed(kind.places),
      gameId: holder.game.id,
      at: holder.game.at,
      isNew: counted >= BEST_MIN_GAMES && newest !== undefined && holder.game.id === newest.id,
      sample: `IN ${counted} ${counted === 1 ? 'GAME' : 'GAMES'}`,
    });
  }
  return { championId, games: games.length, bests, newBests: bests.filter((b) => b.isNew).length };
}

/** Every champion played, most games first. */
export function allBests(input: readonly MatchSummary[]): ChampionBests[] {
  const ids = [...new Set(real(input).map((m) => m.championId))];
  return ids.map((id) => bestsFor(id, input)).sort((a, b) => b.games - a.games || a.championId - b.championId);
}

/** The sentence above the records. */
export function bestsHeadline(all: readonly ChampionBests[], nameOf: (championId: number) => string, input: readonly MatchSummary[]): string {
  const newest = real(input)[0];
  if (!newest) return 'No games read yet: your records appear once your games are loaded.';
  const mine = all.find((c) => c.championId === newest.championId);
  const fresh = mine?.bests.filter((b) => b.isNew) ?? [];
  const name = nameOf(newest.championId);
  if (fresh.length === 0) return `No new best in your last game on ${name}. Your records on ${all.length} ${all.length === 1 ? 'champion' : 'champions'} are below.`;
  return `New best on ${name} in your last game: ${fresh.map((b) => `${b.title} (${b.text})`).join(', ')}.`;
}

// --- the minute records, from the games TIME has opened ---

export type MinuteBest = { key: 'csAt10' | 'goldAt15'; label: string; title: string; value: number; gameId: string; sample: string };

const at = (game: TimeGame, minute: number, pick: 'cs' | 'gold') => game.frames.find((f) => f.minute === minute)?.[pick][0] ?? null;

/** MOST CS AT 10 and MOST GOLD AT 15 over the opened games of one champion (the games that reached that minute). */
export function minuteBests(games: readonly TimeGame[]): MinuteBest[] {
  const out: MinuteBest[] = [];
  const kinds = [
    { key: 'csAt10' as const, label: 'CS', title: 'MOST CS AT 10 MINUTES', minute: 10, pick: 'cs' as const },
    { key: 'goldAt15' as const, label: 'Gold', title: 'MOST GOLD AT 15 MINUTES', minute: 15, pick: 'gold' as const },
  ];
  for (const kind of kinds) {
    let holder: { id: string; value: number } | null = null;
    let counted = 0;
    for (const game of games) {
      const value = at(game, kind.minute, kind.pick);
      if (value === null) continue;
      counted += 1;
      if (holder === null || value > holder.value) holder = { id: game.id, value };
    }
    if (holder) out.push({ key: kind.key, label: kind.label, title: kind.title, value: holder.value, gameId: holder.id, sample: `IN ${counted} OPENED ${counted === 1 ? 'GAME' : 'GAMES'}` });
  }
  return out;
}
