/**
 * LIVE's second half on /admin/ops: what is done, what the machines are doing, and the list of wishes for the universe.
 * Pure: no file is read and nothing is asked here, so a browser may import it and the check can try every case.
 */
import type { LiveAnswer, LiveNotes } from './live-format';
import type { OpsList } from './ops-format';

const text = (value: unknown, most = 300): string => (typeof value === 'string' ? value.slice(0, most) : '');
const record = (value: unknown): Record<string, unknown> | null => (typeof value === 'object' && value !== null && !Array.isArray(value) ? (value as Record<string, unknown>) : null);
const list = (value: unknown, most: number): unknown[] => (Array.isArray(value) ? value.slice(0, most) : []);

const DAY_MS = 24 * 60 * 60 * 1000;

/* ---------------------------------------------------------------- done */

export type LiveDone = { text: string; at: string };
export type DoneView = { day: LiveDone[]; week: LiveDone[] };

/** What the coordinator wrote down as done, newest first. (The technical change list is left to the rest of the desk.) */
export function doneFrom(done: LiveDone[], nowMs: number): DoneView {
  const sorted = [...done].sort((a, b) => b.at.localeCompare(a.at));
  const age = (entry: LiveDone) => nowMs - Date.parse(entry.at);
  return {
    day: sorted.filter((entry) => age(entry) < DAY_MS),
    week: sorted.filter((entry) => age(entry) >= DAY_MS && age(entry) < 7 * DAY_MS),
    lists: changelog.filter((day) => day.date >= first),
  };
}

/* ---------------------------------------------------------------- how much went into what is live */

const LIVE_STATES = ['live', 'done'];

/** Of this week's Claude, the part that went into pieces that are now live; null while no piece listed has gone live. */
export function liveShare(answers: LiveAnswer[], since: number, notes: LiveNotes | null): number | null {
  const gone = new Set(notes?.pieces.filter((piece) => LIVE_STATES.includes(piece.state)).flatMap((piece) => piece.chats) ?? []);
  if (gone.size === 0) return null;
  let total = 0;
  let live = 0;
  for (const answer of answers) {
    if (answer.t < since) continue;
    const worth = answer.again + answer.fresh + answer.wrote;
    total += worth;
    if (gone.has(answer.chat)) live += worth;
  }
  return total > 0 ? live / total : null;
}

/* ---------------------------------------------------------------- the machines */

export type MachineWord = 'Working' | 'Free' | 'Gaming' | 'Off' | 'Asleep' | "Can't tell";
export type Machine = { key: string; name: string; word: MachineWord; lines: string[]; busy: number | null; of: number | null };
/** `asOf`: when these were counted (GitHub may be asked only so often, so they can be a few minutes old). */
export type Github = { running: number | null; of: number; hours: number[] | null; asOf: string | null };
export type Machines = { github: Github; machines: Machine[]; freeAnswers: { answered: number; asked: number } | null };

/** GitHub runs at once on this account (Luke took GitHub Pro on 2026-12-24). */
export const GITHUB_AT_ONCE = 40;

/** Running jobs, and runs started in each of the last 24 hours (oldest first). `runs` and `jobs` are GitHub's own answers. */
export function githubFrom(runs: unknown, jobs: unknown[], nowMs: number): Github {
  const all = record(runs)?.workflow_runs;
  if (!Array.isArray(all)) return { running: null, of: GITHUB_AT_ONCE, hours: null, asOf: null };
  const hours = new Array<number>(24).fill(0);
  for (const run of all) {
    const at = Date.parse(text(record(run)?.created_at, 40));
    const ago = Math.floor((nowMs - at) / 3_600_000);
    if (ago >= 0 && ago < 24) hours[23 - ago] += 1;
  }
  const running = jobs.reduce<number>((sum, answer) => sum + list(record(answer)?.jobs, 100).filter((job) => record(job)?.status === 'in_progress').length, 0);
  return { running, of: GITHUB_AT_ONCE, hours, asOf: new Date(nowMs).toISOString() };
}

export const NO_GITHUB: Github = { running: null, of: GITHUB_AT_ONCE, hours: null, asOf: null };

/* ---------------------------------------------------------------- the wishes */

export type Wish = { code: string; wish: string; when: string; area: string; state: string; missing: string; next: string };
export type Wishes = { asOf: string; wishes: Wish[] };

/** The file's states in the order the bar lists them, by their plain names. */
export const WISH_STATES: { state: string; name: string }[] = [
  { state: 'live', name: 'Live' },
  { state: 'partly', name: 'Half done' },
  { state: 'being built', name: 'Being built' },
  { state: 'branch', name: 'Built, waiting to go live' },
  { state: 'off', name: 'Built but switched off' },
  { state: 'designed', name: 'Designed, not started' },
  { state: 'nobody', name: 'Nobody has it' },
  { state: 'waits for him', name: 'Waits for you' },
  { state: 'not wanted', name: 'Not wanted' },
];
export const OTHER_STATE = { state: '?', name: 'Not sorted yet' };
/** Inside an area: the forgotten first, then what waits on him, then what is unfinished, then what is done. */
const FIRST = ['nobody', 'waits for him', '?', 'designed', 'off', 'branch', 'partly', 'being built', 'live', 'not wanted'];

export const stateName = (state: string): string => WISH_STATES.find((one) => one.state === state)?.name ?? OTHER_STATE.name;
const known = (state: string): string => (WISH_STATES.some((one) => one.state === state) ? state : OTHER_STATE.state);

/** `live/wishes.json`, version 1. His own words and the evidence are left where they are. Null for a half written file. */
export function wishesFrom(raw: unknown): Wishes | null {
  const file = record(raw);
  if (file === null || file.version !== 1 || !Array.isArray(file.wishes)) return null;
  return {
    asOf: text(file.asOf, 40),
    wishes: list(file.wishes, 2000).flatMap((entry, at): Wish[] => {
      const wish = record(entry);
      const said = text(wish?.wish, 300);
      if (wish === null || said === '') return [];
      return [{ code: text(wish.code, 20) || `w${at}`, wish: said, when: text(wish.when, 20), area: text(wish.area, 60) || 'other', state: known(text(wish.state, 20)), missing: text(wish.missing, 300), next: text(wish.next, 300) }];
    }),
  };
}

export type WishCount = { state: string; name: string; count: number };
export type WishArea = { area: string; counts: WishCount[]; wishes: Wish[] };

export function countStates(wishes: Wish[]): WishCount[] {
  return [...WISH_STATES, OTHER_STATE].map(({ state, name }) => ({ state, name, count: wishes.filter((wish) => wish.state === state).length })).filter((one) => one.count > 0);
}

/** By area, biggest first; inside one, the forgotten first and the longest lain of those first. */
export function wishAreas(wishes: Wish[]): WishArea[] {
  const areas = new Map<string, Wish[]>();
  for (const wish of wishes) areas.set(wish.area, [...(areas.get(wish.area) ?? []), wish]);
  return [...areas]
    .map(([area, inside]) => ({
      area,
      counts: countStates(inside),
      wishes: [...inside].sort((a, b) => FIRST.indexOf(a.state) - FIRST.indexOf(b.state) || a.when.localeCompare(b.when) || a.code.localeCompare(b.code)),
    }))
    .sort((a, b) => b.wishes.length - a.wishes.length || a.area.localeCompare(b.area));
}

/** Whole days since the wish was made; null when no day was written down. */
export function daysLain(when: string, nowMs: number): number | null {
  const at = Date.parse(when);
  return Number.isFinite(at) ? Math.max(0, Math.floor((nowMs - at) / DAY_MS)) : null;
}
