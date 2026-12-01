/**
 * LEAGUEBOT 20 (SPEC-leaguebot-20.md, push 5, feature 18): GOALS. Up to three goals the visitor sets for themselves
 * ("5 deaths or fewer", "7 CS a minute"). Every game played after a goal was set ticks it or doesn't; the run of ticks
 * is said in words and as a text bar. Read from the games already loaded (`MatchSummary`, what STATS reads today), so
 * only what those games hold can be a goal: a control ward before 10 needs the whole-game data of push 1 and is not
 * offered yet. Kind words: a game that didn't tick a goal is NOT THIS GAME, never a failure. Pure: no fetching, no React.
 *
 * The goals themselves are kept in this browser only (`createGoalStore`, the `riot-id-store.ts` pattern, one door for
 * everything read back).
 */

import type { MatchSummary } from '../types';

export const GOALS_MAX = 3;
/** How many games the text bar shows, oldest on the left. */
export const BAR_GAMES = 10;
/** A game shorter than this was remade or abandoned: it neither ticks nor misses. */
const REAL_GAME_SEC = 300;

export type GoalKindId = 'deathsMax' | 'csMin' | 'visionMin' | 'kpMin' | 'kdaMin';

export type GoalKind = {
  id: GoalKindId;
  /** The stat's word (the icon seam takes this). */
  label: string;
  /** The picker's line: `DIE N TIMES OR FEWER`. */
  pick: string;
  min: number;
  max: number;
  step: number;
  start: number;
  places: number;
  /** The goal as a sentence. */
  say: (target: number) => string;
  /** The game's number for this goal; null when the game doesn't hold it. */
  measure: (game: MatchSummary) => number | null;
  met: (value: number, target: number) => boolean;
};

const minutes = (game: MatchSummary) => game.durationSec / 60;
const round = (value: number, places: number) => Math.round(value * 10 ** places) / 10 ** places;

export const GOAL_KINDS: GoalKind[] = [
  { id: 'deathsMax', label: 'Deaths', pick: 'DIE THIS MANY TIMES OR FEWER', min: 0, max: 12, step: 1, start: 5, places: 0, say: (t) => `${t} ${t === 1 ? 'death' : 'deaths'} or fewer`, measure: (g) => g.deaths, met: (v, t) => v <= t },
  { id: 'csMin', label: 'CS a minute', pick: 'TAKE THIS MUCH CS A MINUTE OR MORE', min: 3, max: 10, step: 0.5, start: 6.5, places: 1, say: (t) => `${t} CS a minute or more`, measure: (g) => round(g.cs / minutes(g), 1), met: (v, t) => v >= t },
  { id: 'visionMin', label: 'Vision a minute', pick: 'THIS MUCH VISION SCORE A MINUTE OR MORE', min: 0.2, max: 4, step: 0.1, start: 1, places: 1, say: (t) => `${t} vision score a minute or more`, measure: (g) => (g.vision === null ? null : round(g.vision / minutes(g), 2)), met: (v, t) => v >= t },
  { id: 'kpMin', label: 'Kill participation', pick: 'BE IN THIS SHARE OF YOUR TEAM\'S KILLS OR MORE (PER CENT)', min: 20, max: 90, step: 5, start: 50, places: 0, say: (t) => `in ${t}% of your team's kills or more`, measure: (g) => g.killParticipation, met: (v, t) => v >= t },
  { id: 'kdaMin', label: 'KDA', pick: 'A KDA OF THIS OR MORE', min: 1, max: 8, step: 0.5, start: 3, places: 1, say: (t) => `a KDA of ${t} or more`, measure: (g) => round((g.kills + g.assists) / Math.max(1, g.deaths), 2), met: (v, t) => v >= t },
];

export const goalKind = (id: GoalKindId) => GOAL_KINDS.find((kind) => kind.id === id)!;

export type Goal = { id: string; kind: GoalKindId; target: number; /** When it was set, ms since 1970: only later games count. */ setAt: number };

/** A target as it is kept: inside the kind's range, on its step. */
export function clampTarget(kind: GoalKind, target: number): number {
  const stepped = Math.round(target / kind.step) * kind.step;
  return round(Math.min(kind.max, Math.max(kind.min, stepped)), 2);
}

export const goalText = (goal: Goal) => goalKind(goal.kind).say(goal.target);

export type GoalGame = { gameId: string; at: number; value: number | null; /** null: the game has no number for this goal. */ ticked: boolean | null };

export type GoalProgress = {
  goal: Goal;
  text: string;
  /** The games since it was set, newest first. */
  games: GoalGame[];
  ticked: number;
  missed: number;
  /** Ticks in a row, counting back from the newest game that has a number. */
  run: number;
  /** `[##-#-     ]`: the last BAR_GAMES games, oldest left: # ticked, - not this game, ? no number, a space for a game not played yet. */
  bar: string;
  /** The bar said in words, for a screen reader and for anyone who'd rather read. */
  barWords: string;
  /** One line, kind. */
  words: string;
  /** How the BAR_GAMES games BEFORE it was set would have done (so a goal can be set where it is reachable). */
  before: { ticked: number; of: number };
};

const real = (games: readonly MatchSummary[]) => games.filter((m) => m.durationSec >= REAL_GAME_SEC).sort((a, b) => b.at - a.at);

function judge(kind: GoalKind, target: number, game: MatchSummary): GoalGame {
  const value = kind.measure(game);
  return { gameId: game.id, at: game.at, value, ticked: value === null ? null : kind.met(value, target) };
}

export function goalProgress(goal: Goal, input: readonly MatchSummary[]): GoalProgress {
  const kind = goalKind(goal.kind);
  const all = real(input);
  const games = all.filter((m) => m.at >= goal.setAt).map((m) => judge(kind, goal.target, m));
  const earlier = all.filter((m) => m.at < goal.setAt).slice(0, BAR_GAMES).map((m) => judge(kind, goal.target, m)).filter((g) => g.ticked !== null);
  const counted = games.filter((g) => g.ticked !== null);
  const ticked = counted.filter((g) => g.ticked).length;
  const missed = counted.length - ticked;
  let run = 0;
  for (const g of counted) {
    if (!g.ticked) break;
    run += 1;
  }
  const shown = games.slice(0, BAR_GAMES).reverse();
  const bar = `[${shown.map((g) => (g.ticked === null ? '?' : g.ticked ? '#' : '-')).join('')}${' '.repeat(BAR_GAMES - shown.length)}]`;
  const barWords = shown.length === 0 ? 'no games yet' : shown.map((g) => (g.ticked === null ? 'no number' : g.ticked ? 'ticked' : 'not this game')).join(', ');
  const before = { ticked: earlier.filter((g) => g.ticked).length, of: earlier.length };
  const text = kind.say(goal.target);
  let words: string;
  if (counted.length === 0) {
    words = before.of > 0 ? `NO GAME SINCE YOU SET THIS. IN THE ${before.of} ${before.of === 1 ? 'GAME' : 'GAMES'} BEFORE, IT WOULD HAVE BEEN TICKED ${before.ticked} ${before.ticked === 1 ? 'TIME' : 'TIMES'}.` : 'NO GAME SINCE YOU SET THIS.';
  } else {
    const last = counted[0].ticked ? 'TICKED LAST GAME' : 'NOT THIS GAME';
    const streak = run >= 2 ? ` · ${run} IN A ROW` : '';
    words = `${last}${streak} · ${ticked} OF ${counted.length} SINCE YOU SET IT`;
  }
  return { goal, text, games, ticked, missed, run, bar, barWords, words, before };
}

/** The sentence above the goals: how the newest game did against all of them. */
export function goalsHeadline(progress: readonly GoalProgress[]): string {
  if (progress.length === 0) return `No goals yet. Set up to ${GOALS_MAX}: each game you play after that ticks them, or doesn't.`;
  const judged = progress.filter((p) => p.games.some((g) => g.ticked !== null));
  if (judged.length === 0) return `${progress.length} ${progress.length === 1 ? 'goal' : 'goals'} set. Your next game is the first to count.`;
  const newest = Math.max(...judged.map((p) => p.games.find((g) => g.ticked !== null)!.at));
  const onNewest = judged.map((p) => p.games.find((g) => g.at === newest && g.ticked !== null)).filter((g): g is GoalGame => g !== undefined);
  const ticks = onNewest.filter((g) => g.ticked).length;
  return ticks === onNewest.length
    ? `Last game ticked ${ticks === 1 ? 'your goal' : `all ${ticks} of your goals`}.`
    : onNewest.length === 1 ? "Last game didn't tick your goal." : `Last game ticked ${ticks} of your ${onNewest.length} goals.`;
}

// --- kept in this browser ---

const REAL_KEY = 'debaser.leaguebot.goals.v1';
const MOCK_KEY = 'debaser.leaguebot.goals.mock.v1';

/** Where the goals are kept. With `who` (the window's `region:Name#TAG`) they are that player's own: one player's goals are never shown for another looked up in the same browser. */
export const goalsKey = (source: 'mock' | 'supabase', who?: string) => `${source === 'mock' ? MOCK_KEY : REAL_KEY}${who ? `:${who.trim().toLowerCase()}` : ''}`;

export function parseGoal(value: unknown): Goal | null {
  if (typeof value !== 'object' || value === null) return null;
  const { id, kind, target, setAt } = value as Record<string, unknown>;
  const known = GOAL_KINDS.find((k) => k.id === kind);
  if (!known || typeof id !== 'string' || id === '' || id.length > 40) return null;
  if (typeof target !== 'number' || !Number.isFinite(target) || typeof setAt !== 'number' || !Number.isFinite(setAt) || setAt < 0) return null;
  return { id, kind: known.id, target: clampTarget(known, target), setAt };
}

/** The stored list: anything that isn't a list is nothing; a bad entry is dropped; one goal a kind; at most GOALS_MAX. */
export function parseGoals(value: unknown): Goal[] {
  if (!Array.isArray(value)) return [];
  const out: Goal[] = [];
  for (const entry of value) {
    const goal = parseGoal(entry);
    if (goal && !out.some((kept) => kept.kind === goal.kind || kept.id === goal.id)) out.push(goal);
  }
  return out.slice(0, GOALS_MAX);
}

export type StorageLike = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;

/** This browser's own storage, or null where there is none or the browser refuses it: reading `localStorage` can itself throw (a private window, storage blocked), and that must not take the tab down. */
export function browserKeep(): StorageLike | null {
  try {
    return typeof window === 'undefined' ? null : (window.localStorage ?? null);
  } catch {
    return null;
  }
}

export type GoalStore = {
  list(): Goal[];
  /** Sets a goal of this kind (replacing the one of that kind, which starts counting afresh). `full` when three others are set. */
  set(kind: GoalKindId, target: number, now?: number): 'set' | 'full' | 'refused';
  remove(id: string): boolean;
};

export function createGoalStore(storage: StorageLike, key: string): GoalStore {
  const read = (): Goal[] => {
    try {
      const raw = storage.getItem(key);
      return raw === null ? [] : parseGoals(JSON.parse(raw));
    } catch {
      return [];
    }
  };
  const write = (goals: Goal[]): boolean => {
    try {
      storage.setItem(key, JSON.stringify(goals));
      return true;
    } catch {
      return false;
    }
  };
  return {
    list: read,
    set(kind, target, now = Date.now()) {
      const known = GOAL_KINDS.find((k) => k.id === kind);
      if (!known || !Number.isFinite(target)) return 'refused';
      const rest = read().filter((goal) => goal.kind !== kind);
      if (rest.length >= GOALS_MAX) return 'full';
      return write([...rest, { id: `${kind}-${now}`, kind, target: clampTarget(known, target), setAt: now }]) ? 'set' : 'refused';
    },
    remove(id) {
      const all = read();
      const rest = all.filter((goal) => goal.id !== id);
      return rest.length === all.length ? false : write(rest);
    },
  };
}
