/**
 * LEAGUEBOT's BUILD PLANNER by the game minute (R1202-01; Luke, 2026-12-02: "make "your usual" account for the level/
 * time / gold when listing items", then "c for leaguebot" and "Each sets the other"). From the player's own games on
 * one champion, minute by minute (the ten TIME reads, `lookUpTimeGames`):
 *   - what YOUR USUAL fills at a game minute: the items held then in at least half the games still going, in the order
 *     they were bought, left out from the end when they cost more than the usual gold earned by that minute;
 *   - the two snaps that tie GAME MINUTE and LEVEL together: the usual level at a minute, and the usual minute a level
 *     is reached. Each is a median over the games, rounded to a whole level or minute. The control moved keeps its
 *     value and the other is set once from it, never the other way back, so the two never chase each other.
 * Fewer than USUAL_MIN_GAMES games is not a usual: every function says so (null, or `few`) rather than guessing.
 * Pure: no fetching, no React.
 */

import { BAG, gamesAt, levelFromXp, median, ownedAt, type ItemBook, type TimeGame } from './timescale';

/** The GAME MINUTE control: 0 to 60, a minute a step, starting at 20 (SPEC-leaguebot-20.md, R1201-38 shares it). */
export const MINUTE_MAX = 60;
export const START_MINUTE = 20;
/** Under this many games there is no "usual". */
export const USUAL_MIN_GAMES = 3;

/** A snapped value and how many games it rests on. */
export type Snap = { value: number; games: number };

/** The level a game's player had at `minute` (from XP by Riot's table), or null when the game had ended. */
function levelInGame(game: TimeGame, minute: number): number | null {
  const frame = game.frames.find((f) => f.minute === minute);
  return frame ? levelFromXp(frame.xp[0]) : null;
}

/** The usual level at `minute`: the median over the games still going, rounded; null under USUAL_MIN_GAMES of them. */
export function usualLevelAt(games: TimeGame[], minute: number): Snap | null {
  const levels = games.map((game) => levelInGame(game, minute)).filter((level): level is number => level !== null);
  if (levels.length < USUAL_MIN_GAMES) return null;
  return { value: Math.round(median(levels)!), games: levels.length };
}

/** The first minute a game's player was at `level` or above, or null when the game never got there. */
function minuteInGame(game: TimeGame, level: number): number | null {
  const frames = [...game.frames].sort((a, b) => a.minute - b.minute);
  return frames.find((f) => levelFromXp(f.xp[0]) >= level)?.minute ?? null;
}

/**
 * The usual minute `level` is reached: the median over the games that reached it, rounded to a whole minute (a level
 * reached at 10 in one game and 11 in another gives 11, never a minute between), capped at MINUTE_MAX; null under
 * USUAL_MIN_GAMES games that reached it.
 */
export function usualMinuteFor(games: TimeGame[], level: number): Snap | null {
  const minutes = games.map((game) => minuteInGame(game, level)).filter((minute): minute is number => minute !== null);
  if (minutes.length < USUAL_MIN_GAMES) return null;
  return { value: Math.min(MINUTE_MAX, Math.round(median(minutes)!)), games: minutes.length };
}

/** What YOUR USUAL fills at a minute. */
export type UsualAt =
  | {
      kind: 'minute';
      /** The minute asked for. */
      asked: number;
      /** The minute it is read at: `asked`, or the latest minute USUAL_MIN_GAMES games lasted to when fewer lasted to it. */
      minute: number;
      /** Games still going at `minute`, out of all of them. */
      going: number;
      total: number;
      /** Held in at least half the games still going, in the order they were bought, within `gold`. */
      items: number[];
      /** Held as often, but left out because they came to more than `gold`. */
      left: number[];
      /** The usual gold earned in all by `minute` (the median), or null when no frame says. */
      gold: number | null;
      /** The usual level at `minute`. */
      level: number | null;
    }
  | { kind: 'few'; games: number };

/** The second each game first bought `id`, or null. */
function firstBuy(game: TimeGame, id: number): number | null {
  return game.buys.find((buy) => buy.itemId === id)?.atSec ?? null;
}

/** YOUR USUAL at `asked` (see UsualAt). */
export function usualAtMinute(games: TimeGame[], asked: number, book: ItemBook): UsualAt {
  if (games.length < USUAL_MIN_GAMES) return { kind: 'few', games: games.length };
  let minute = Math.max(0, Math.min(MINUTE_MAX, asked));
  while (minute > 0 && gamesAt(games, minute).length < USUAL_MIN_GAMES) minute -= 1;
  const going = gamesAt(games, minute);
  if (going.length < USUAL_MIN_GAMES) return { kind: 'few', games: going.length };
  const sec = minute * 60;
  const counts = new Map<number, number>();
  for (const game of going) for (const id of new Set(ownedAt(game.buys, sec, book))) counts.set(id, (counts.get(id) ?? 0) + 1);
  const half = Math.ceil(going.length / 2);
  // In the order they were bought: the median second of the first buy, over the games holding the item then.
  const held = [...counts]
    .filter(([, n]) => n >= half)
    .map(([id]) => {
      const seconds = going.filter((game) => ownedAt(game.buys, sec, book).includes(id)).map((game) => firstBuy(game, id)).filter((s): s is number => s !== null);
      return { id, at: median(seconds) ?? Number.MAX_SAFE_INTEGER };
    })
    .sort((a, b) => a.at - b.at || a.id - b.id)
    .map((h) => h.id)
    .slice(0, BAG);
  const golds = going.map((game) => game.frames.find((f) => f.minute === minute)?.gold[0]).filter((g): g is number => typeof g === 'number');
  const gold = median(golds);
  const items: number[] = [];
  const left: number[] = [];
  let spent = 0;
  for (const id of held) {
    const price = book.get(id)?.gold ?? 0;
    // Left out from the end: once one is over, every later one is too, so the order stays the order bought.
    if (left.length > 0 || (gold !== null && spent + price > gold)) left.push(id);
    else {
      items.push(id);
      spent += price;
    }
  }
  return { kind: 'minute', asked, minute, going: going.length, total: games.length, items, left, gold: gold === null ? null : Math.round(gold), level: usualLevelAt(games, minute)?.value ?? null };
}

const thousands = (value: number) => Math.round(value).toLocaleString('en-GB');
const at = (minute: number) => `${minute}:00`;

/** The sentence beside YOUR USUAL's result (R1202-01 plan, the coordinator's OK). */
export function usualSentence(u: UsualAt, champion: string): string {
  if (u.kind === 'few') {
    return `Only ${u.games} of your games on ${champion} could be read minute by minute, so this is what you finish most, at any minute.`;
  }
  const late = u.minute !== u.asked ? `Fewer than ${USUAL_MIN_GAMES} of your games lasted to ${at(u.asked)}, so this is what you held at ${at(u.minute)}. ` : '';
  const what = u.items.length === 0 ? 'you usually held no items yet' : `you usually held these ${u.items.length} ${u.items.length === 1 ? 'item' : 'items'}`;
  const gold = u.gold === null ? '' : `, on about ${thousands(u.gold)} gold`;
  const level = u.level === null ? '' : `; your usual level then was ${u.level}`;
  const left = u.left.length > 0 ? ` ${u.left.length} left out: more than your usual gold by then.` : '';
  return `${late}At ${at(u.minute)} on ${champion} ${what} (${u.going} of ${u.total} games still going)${gold}${level}.${left}`;
}

/** The line under GAME MINUTE before the two are tied: no games read yet, or too few. */
export function unlinkedLine(games: TimeGame[] | null, champion: string): string {
  if (games === null) return `GAME MINUTE and LEVEL follow each other once your games on ${champion} are read: press YOUR USUAL.`;
  return `Only ${games.length} of your games on ${champion} could be read minute by minute, so GAME MINUTE and LEVEL stay apart.`;
}

/** What the planner holds of the two controls. */
type Dial = { level: number; minute?: number };

/**
 * LEVEL moved to `level` (Luke: "Each sets the other"). `level` is kept exactly; GAME MINUTE is set ONCE to the usual
 * minute for it, or held where it is when the games don't say. No games (`null`) or too few: only LEVEL moves.
 */
export function moveLevel<B extends Dial>(build: B, level: number, games: TimeGame[] | null, champion: string): { build: B; line: string } {
  const minute = build.minute ?? START_MINUTE;
  if (games === null || games.length < USUAL_MIN_GAMES) return { build: { ...build, level }, line: unlinkedLine(games, champion) };
  const snap = usualMinuteFor(games, level);
  return { build: { ...build, level, minute: snap ? snap.value : minute }, line: minuteSnapLine(snap, level, minute, champion) };
}

/** GAME MINUTE moved to `minute`: kept exactly; LEVEL is set ONCE to the usual level then, or held (see moveLevel). */
export function moveMinute<B extends Dial>(build: B, minute: number, games: TimeGame[] | null, champion: string): { build: B; line: string } {
  if (games === null || games.length < USUAL_MIN_GAMES) return { build: { ...build, minute }, line: unlinkedLine(games, champion) };
  const snap = usualLevelAt(games, minute);
  return { build: { ...build, minute, level: snap ? snap.value : build.level }, line: levelSnapLine(snap, minute, build.level, champion) };
}

/** The line under GAME MINUTE after LEVEL moved (`snap` from usualMinuteFor; null holds the minute where it is). */
export function minuteSnapLine(snap: Snap | null, level: number, minute: number, champion: string): string {
  if (snap === null) return `Fewer than ${USUAL_MIN_GAMES} of your games on ${champion} reached level ${level}, so GAME MINUTE stays at ${at(minute)}.`;
  return `GAME MINUTE ${at(snap.value)}: when you usually reach level ${level} on ${champion} (${snap.games} games).`;
}

/** The line under GAME MINUTE after GAME MINUTE moved (`snap` from usualLevelAt; null holds the level where it is). */
export function levelSnapLine(snap: Snap | null, minute: number, level: number, champion: string): string {
  if (snap === null) return `Fewer than ${USUAL_MIN_GAMES} of your games on ${champion} lasted to ${at(minute)}, so LEVEL stays at ${level}.`;
  return `LEVEL ${snap.value}: your usual level at ${at(minute)} on ${champion} (${snap.games} games).`;
}
