/**
 * LEAGUEBOT 20 (SPEC-leaguebot-20.md, push 5, feature 19): ONE THING FOR THE NEXT GAME. One sentence, picked from the
 * visitor's own goals (feature 18) and habits (feature 17) by a FIXED RULE, never by a model: the same games always
 * give the same sentence. The sentence carries the numbers it rests on. When the numbers are thin it says nothing
 * (`pickThing` returns null).
 *
 * THE RULE, in order:
 * 1. A goal he set himself comes first: one with at least GOAL_GAMES counted games since it was set, not ticked by the
 *    newest of them, and ticked in under half. Of several, the one ticked least often; a tie goes to the one set first.
 * 2. Else the one habit that stands out (`habits().standout`), which needs FEW_GAMES opened games behind it.
 * 3. Else nothing.
 *
 * AFTER THAT GAME. When he presses the key the thing is kept in this browser with the time. `thingVerdict` then reads the
 * first real game played after that time: `# IT HAPPENED` or `- NOT THIS GAME` (the goals' own marks and kind words),
 * with that game's number. A habit needs that game opened in REVIEW to be read: until it is, it says so.
 *
 * No score of ours. Pure but for the small store at the bottom, which touches only the storage handed to it.
 */

import type { ItemBook } from '../timescale';
import { clock } from '../timescale';
import type { MatchSummary } from '../types';
import { goalKind, GOAL_KINDS, type GoalKindId, type GoalProgress } from './goals';
import { bandWords, gameHabits, LATE_WARD_SEC, UNSPENT_GOLD, unspentDeaths, type HabitGame, type HabitsResult } from './habits';

/** A goal is only picked with this many counted games since it was set. */
export const GOAL_GAMES = 3;
/** A game shorter than this was remade or abandoned: it is not "the next game". */
const REAL_GAME_SEC = 300;

export type Thing =
  | { from: 'goal'; kind: GoalKindId; target: number; sentence: string }
  | { from: 'habit'; key: 'unspent'; sentence: string }
  | { from: 'habit'; key: 'deathBand'; band: number; sentence: string }
  | { from: 'habit'; key: 'deathPlace'; place: string; sentence: string }
  | { from: 'habit'; key: 'firstWard'; sec: number; sentence: string };

const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;
const gold = UNSPENT_GOLD.toLocaleString('en-GB');

/** The one thing, or null when neither a goal nor a habit has the numbers. */
export function pickThing(progress: readonly GoalProgress[], habit: HabitsResult | null): Thing | null {
  // 1. His own goals.
  let goal: { p: GoalProgress; share: number; counted: number } | null = null;
  for (const p of progress) {
    const counted = p.games.filter((g) => g.ticked !== null);
    if (counted.length < GOAL_GAMES || counted[0].ticked) continue;
    const share = p.ticked / counted.length;
    if (share >= 0.5) continue;
    if (!goal || share < goal.share || (share === goal.share && p.goal.setAt < goal.p.goal.setAt)) goal = { p, share, counted: counted.length };
  }
  if (goal) {
    const { p, counted } = goal;
    return {
      from: 'goal',
      kind: p.goal.kind,
      target: p.goal.target,
      sentence: `Next game, go for your own goal, ${p.text}: it was ticked in ${p.ticked} of the ${counted} games since you set it.`,
    };
  }
  // 2. The habit that stands out.
  const s = habit && !habit.few ? habit.standout : null;
  if (!habit || !s) return null;
  const over = `over your last ${plural(habit.wholeGames, 'opened game', 'opened games')}`;
  if (s.key === 'unspent') return { from: 'habit', key: 'unspent', sentence: `Next game, go back and spend before a fight when you hold over ${gold} gold: in ${s.count} of your ${s.of} deaths ${over} you were carrying that much, about.` };
  if (s.key === 'deathBand') {
    const when = bandWords(s.band).toLowerCase();
    return { from: 'habit', key: 'deathBand', band: s.band, sentence: `Next game, take extra care ${when.startsWith('after') ? when : `from ${when}`}: ${s.count} of your ${s.of} deaths ${over} came then.` };
  }
  if (s.key === 'deathPlace') return { from: 'habit', key: 'deathPlace', place: s.place, sentence: `Next game, take extra care in ${s.place}: ${s.count} of your ${s.of} deaths ${over} were there.` };
  return { from: 'habit', key: 'firstWard', sec: LATE_WARD_SEC, sentence: `Next game, place your first ward before ${clock(LATE_WARD_SEC)}: it usually goes down at ${clock(s.sec)} ${over}.` };
}

export type KeptThing = { who: string; setAt: number; thing: Thing };

export type Verdict = {
  /** `waiting`: no game since. `unread`: a game was played but isn't opened in REVIEW (or holds no number). */
  state: 'waiting' | 'happened' | 'not' | 'unread';
  /** The game it was read from. */
  gameId: string | null;
  /** `# IT HAPPENED: 4 DEATHS` / `- NOT THIS GAME: 7 DEATHS` / `KEPT FOR YOUR NEXT GAME.` / `OPEN YOUR NEXT GAME IN REVIEW ...`. */
  text: string;
};

const happened = (gameId: string, text: string): Verdict => ({ state: 'happened', gameId, text: `# IT HAPPENED: ${text}` });
const not = (gameId: string, text: string): Verdict => ({ state: 'not', gameId, text: `- NOT THIS GAME: ${text}` });

/**
 * Whether it happened in the first real game played after it was kept. `matches`: the games STATS holds. `opened`: the
 * games opened in REVIEW (a habit is read from the one with the same id).
 */
export function thingVerdict(kept: KeptThing, matches: readonly MatchSummary[], opened: readonly HabitGame[], book: ItemBook | null): Verdict {
  const next = matches.filter((m) => m.durationSec >= REAL_GAME_SEC && m.at > kept.setAt).sort((a, b) => a.at - b.at)[0];
  if (!next) return { state: 'waiting', gameId: null, text: 'KEPT FOR YOUR NEXT GAME.' };
  const { thing } = kept;
  if (thing.from === 'goal') {
    const kind = goalKind(thing.kind);
    const value = kind.measure(next);
    if (value === null) return { state: 'unread', gameId: next.id, text: 'YOUR NEXT GAME HOLDS NO NUMBER FOR THIS.' };
    const said = `${kind.label.toUpperCase()} ${value.toFixed(kind.places)}`;
    return kind.met(value, thing.target) ? happened(next.id, said) : not(next.id, said);
  }
  const game = opened.find((g) => g.review.id === next.id);
  const read = game ? gameHabits(game, book) : null;
  if (!read || !read.whole) return { state: 'unread', gameId: next.id, text: 'OPEN YOUR NEXT GAME IN REVIEW TO SEE WHETHER IT HAPPENED.' };
  if (thing.key === 'unspent') {
    if (read.deaths.some((d) => d.pocket === null)) return { state: 'unread', gameId: next.id, text: 'ITEM PRICES HAVE NOT LOADED, SO THE GOLD YOU CARRIED CAN\'T BE READ YET.' };
    const n = unspentDeaths(read);
    return n === 0 ? happened(next.id, `NO DEATH WITH OVER ${gold} GOLD UNSPENT`) : not(next.id, `${plural(n, 'DEATH', 'DEATHS')} WITH OVER ${gold} GOLD UNSPENT`);
  }
  if (thing.key === 'deathBand') {
    const n = read.deaths.filter((d) => d.band === thing.band).length;
    const when = bandWords(thing.band);
    const span = when.startsWith('AFTER') ? when : `FROM ${when}`;
    return n === 0 ? happened(next.id, `NO DEATH ${span}`) : not(next.id, `${plural(n, 'DEATH', 'DEATHS')} ${span}`);
  }
  if (thing.key === 'deathPlace') {
    const n = read.deaths.filter((d) => d.place === thing.place).length;
    return n === 0 ? happened(next.id, `NO DEATH IN ${thing.place.toUpperCase()}`) : not(next.id, `${plural(n, 'DEATH', 'DEATHS')} IN ${thing.place.toUpperCase()}`);
  }
  if (read.firstWardSec === null) return not(next.id, 'NO WARD PLACED');
  return read.firstWardSec <= thing.sec ? happened(next.id, `FIRST WARD AT ${clock(read.firstWardSec)}`) : not(next.id, `FIRST WARD AT ${clock(read.firstWardSec)}`);
}

// --- kept in this browser ---

const REAL_KEY = 'debaser.leaguebot.onething.v1';
const MOCK_KEY = 'debaser.leaguebot.onething.mock.v1';

export const thingKey = (source: 'mock' | 'supabase') => (source === 'mock' ? MOCK_KEY : REAL_KEY);

const text = (value: unknown, max: number): value is string => typeof value === 'string' && value !== '' && value.length <= max;
const count = (value: unknown, max: number): value is number => typeof value === 'number' && Number.isFinite(value) && value >= 0 && value <= max;

/** One kept thing read back: anything that isn't one is nothing. */
export function parseKept(value: unknown): KeptThing | null {
  if (typeof value !== 'object' || value === null) return null;
  const { who, setAt, thing } = value as Record<string, unknown>;
  if (!text(who, 80) || typeof setAt !== 'number' || !Number.isFinite(setAt) || setAt < 0 || typeof thing !== 'object' || thing === null) return null;
  const t = thing as Record<string, unknown>;
  if (!text(t.sentence, 400)) return null;
  const sentence = t.sentence;
  if (t.from === 'goal') {
    const kind = GOAL_KINDS.find((k) => k.id === t.kind);
    return kind && count(t.target, kind.max) ? { who, setAt, thing: { from: 'goal', kind: kind.id, target: t.target, sentence } } : null;
  }
  if (t.from !== 'habit') return null;
  if (t.key === 'unspent') return { who, setAt, thing: { from: 'habit', key: 'unspent', sentence } };
  if (t.key === 'deathBand') return count(t.band, 20) ? { who, setAt, thing: { from: 'habit', key: 'deathBand', band: t.band, sentence } } : null;
  if (t.key === 'deathPlace') return text(t.place, 60) ? { who, setAt, thing: { from: 'habit', key: 'deathPlace', place: t.place, sentence } } : null;
  if (t.key === 'firstWard') return count(t.sec, 3600) ? { who, setAt, thing: { from: 'habit', key: 'firstWard', sec: t.sec, sentence } } : null;
  return null;
}

export type StorageLike = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;

export type ThingStore = {
  /** The thing kept for this player, or null (another player's kept thing is not his). */
  get(who: string): KeptThing | null;
  keep(who: string, thing: Thing, now?: number): boolean;
  clear(): void;
};

export function createThingStore(storage: StorageLike, key: string): ThingStore {
  return {
    get(who) {
      try {
        const raw = storage.getItem(key);
        const kept = raw === null ? null : parseKept(JSON.parse(raw));
        return kept && kept.who === who ? kept : null;
      } catch {
        return null;
      }
    },
    keep(who, thing, now = Date.now()) {
      try {
        storage.setItem(key, JSON.stringify({ who, setAt: now, thing }));
        return true;
      } catch {
        return false;
      }
    },
    clear() {
      try {
        storage.removeItem(key);
      } catch {
        // A storage that refuses: there was nothing kept to clear.
      }
    },
  };
}
