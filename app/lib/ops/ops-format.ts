/**
 * OPS (SPEC-free-models.md step 7; Luke, 2026-11-30: "Admin page on the site (Recommended)"): what /admin/ops shows,
 * made from the small files SERVER keeps (the free models' ledger and lists, the board of requests). Pure: no file is
 * read here (`read-ops.ts` does that, on the server), so a browser may import the types and the check can try every case.
 */

export type OpsCard = {
  id: string;
  title: string;
  words: string;
  size: string;
  lane: string;
  state: string;
  session: string;
  waiting: string;
  commit: string;
  updated: string;
};

export type OpsModelUse = { provider: string; asked: number; answered: number };
export type OpsDay = { date: string; asked: number; answered: number; seconds: number; saved: number; refused: number; models: OpsModelUse[] };
export type OpsCardDay = { date: string; busy: number; idle: number; game: number; away: number };
export type OpsList = { date: string; lines: string[] };
export type OpsFailure = { name: string; why: string; said: string };
export type OpsNight = { date: string; finished: boolean; stopped: string; commit: string; passed: number; total: number; minutes: number; failed: OpsFailure[]; knownRed: string[]; notJudged: string[] };

export type OpsData = {
  board: OpsCard[];
  days: OpsDay[];
  savedAll: number;
  card: OpsCardDay[];
  queue: { waiting: number; ready: number; failed: number };
  map: { mapped: number; total: number; at: string } | null;
  changelog: OpsList[];
  bughunt: OpsList[];
  lore: OpsList[];
  night: OpsNight | null;
};

/** The board's states in the order the page lists them: what needs him first, finished last. */
export const BOARD_STATES = ['question', 'blocked', 'working', 'review', 'queued', 'scouted', 'inbox', 'live', 'backlog', 'done'];
/** Finished cards pile up: only the newest are listed, the rest counted. */
export const DONE_SHOWN = 8;
export const DAYS_SHOWN = 7;

const text = (value: unknown, most = 400): string => (typeof value === 'string' ? value.slice(0, most) : '');
const count = (value: unknown): number => (typeof value === 'number' && Number.isFinite(value) && value > 0 ? value : 0);
const record = (value: unknown): Record<string, unknown> | null => (typeof value === 'object' && value !== null && !Array.isArray(value) ? (value as Record<string, unknown>) : null);

/** One card file of the board; null when it is not one (no id or no title). */
export function cardFrom(raw: unknown): OpsCard | null {
  const card = record(raw);
  if (card === null) return null;
  const id = text(card.id, 20);
  const title = text(card.title, 200);
  if (id === '' || title === '') return null;
  const state = text(card.state, 20);
  return {
    id,
    title,
    words: text(card.words, 2000),
    size: text(card.size, 4),
    lane: text(card.lane, 30),
    state: BOARD_STATES.includes(state) ? state : 'inbox',
    session: text(card.session, 60),
    waiting: text(card.waiting, 400),
    commit: text(card.commit, 40).slice(0, 8),
    updated: text(card.updated, 40),
  };
}

export type OpsGroup = { state: string; cards: OpsCard[]; more: number };

/** The cards by state, newest change first; empty states are left out. */
export function boardGroups(cards: OpsCard[]): OpsGroup[] {
  return BOARD_STATES.flatMap((state) => {
    const here = cards.filter((card) => card.state === state).sort((a, b) => b.updated.localeCompare(a.updated) || b.id.localeCompare(a.id));
    if (here.length === 0) return [];
    const most = state === 'done' ? DONE_SHOWN : here.length;
    return [{ state, cards: here.slice(0, most), more: Math.max(0, here.length - most) }];
  });
}

/**
 * The ledger (one JSON line per call; never the words sent or answered) by day, newest first. A line the guard refused
 * is counted apart: no model was asked. A question is counted once: its answer, or the line that says no model had one.
 * The lines for each model it tried on the way count towards that model only.
 */
export function usageFrom(ledger: string): { days: OpsDay[]; savedAll: number } {
  const byDay = new Map<string, OpsDay>();
  let savedAll = 0;
  for (const line of ledger.split('\n')) {
    if (line.trim() === '') continue;
    let entry: Record<string, unknown> | null;
    try {
      entry = record(JSON.parse(line));
    } catch {
      continue;
    }
    if (entry === null) continue;
    const date = text(entry.at, 10);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) continue;
    const day = byDay.get(date) ?? { date, asked: 0, answered: 0, seconds: 0, saved: 0, refused: 0, models: [] };
    byDay.set(date, day);
    if (entry.why === 'refused by the guard') {
      day.refused += 1;
      continue;
    }
    const ok = entry.ok === true;
    const saved = count(entry.savedClaudeTokens);
    const provider = text(entry.provider, 30);
    // A tagging round asks the one model itself, with no line after it.
    if (ok || provider === '' || entry.kind === 'tagging') day.asked += 1;
    day.answered += ok ? 1 : 0;
    day.seconds += count(entry.seconds);
    day.saved += saved;
    savedAll += saved;
    if (provider === '') continue;
    let use = day.models.find((model) => model.provider === provider);
    if (use === undefined) day.models.push((use = { provider, asked: 0, answered: 0 }));
    use.asked += 1;
    use.answered += ok ? 1 : 0;
  }
  const days = [...byDay.values()]
    .sort((a, b) => b.date.localeCompare(a.date))
    .slice(0, DAYS_SHOWN)
    .map((day) => ({ ...day, seconds: Math.round(day.seconds), models: day.models.sort((a, b) => b.asked - a.asked) }));
  return { days, savedAll };
}

/** `card-days.json`, as the filler keeps it: minutes of each day the card was busy, idle, gaming or out of reach. */
export function cardDaysFrom(raw: unknown): OpsCardDay[] {
  const days = record(raw);
  if (days === null) return [];
  return Object.entries(days)
    .filter(([date, minutes]) => /^\d{4}-\d{2}-\d{2}$/.test(date) && record(minutes) !== null)
    .map(([date, minutes]) => {
      const m = record(minutes) as Record<string, unknown>;
      return { date, busy: count(m.busy), idle: count(m.idle), game: count(m.game), away: count(m.away) };
    })
    .sort((a, b) => b.date.localeCompare(a.date))
    .slice(0, DAYS_SHOWN);
}

export function mapFrom(raw: unknown): OpsData['map'] {
  const map = record(raw);
  if (map === null || typeof map.total !== 'number' || typeof map.left !== 'number') return null;
  return { mapped: Math.max(0, map.total - map.left), total: count(map.total), at: text(map.at, 40) };
}

/** One day's file of a list (`changelog|bughunt|lore/YYYY-MM-DD.json`: `{ "lines": [...] }`). */
export function listFrom(date: string, raw: unknown): OpsList | null {
  const lines = record(raw)?.lines;
  if (!Array.isArray(lines)) return null;
  const kept = lines.map((line) => text(line, 600).trim()).filter(Boolean).slice(0, 60);
  return kept.length === 0 ? null : { date, lines: kept };
}

/** The night shift's result (`sessions/night/YYYY-MM-DD.json`, written by `free-models/night.mjs`). */
export function nightFrom(date: string, raw: unknown): OpsNight | null {
  const night = record(raw);
  if (night === null || typeof night.finished !== 'boolean') return null;
  const failed = (Array.isArray(night.failed) ? night.failed : []).flatMap((entry) => {
    const failure = record(entry);
    const name = text(failure?.name, 80);
    return name === '' ? [] : [{ name, why: text(failure?.why, 400), said: text(failure?.said, 500) }];
  });
  const knownRed = (Array.isArray(night.knownRed) ? night.knownRed : []).map((name) => text(name, 80)).filter(Boolean);
  // Checks that ran but could not judge (a stale build, R1201-08): named apart, never passed or failed.
  const notJudged = (Array.isArray(night.notJudged) ? night.notJudged : []).map((entry) => text(record(entry)?.name, 80)).filter(Boolean);
  return { date, finished: night.finished, stopped: text(night.stopped, 80), commit: text(night.commit, 40).slice(0, 8), passed: count(night.passed), total: count(night.total), minutes: count(night.minutes), failed: failed.slice(0, 60), knownRed: knownRed.slice(0, 20), notJudged: notJudged.slice(0, 20) };
}

/** 125 minutes reads "2 h 05", 45 reads "45 min". */
export function spanWords(minutes: number): string {
  const whole = Math.round(minutes);
  if (whole < 60) return `${whole} min`;
  return `${Math.floor(whole / 60)} h ${String(whole % 60).padStart(2, '0')}`;
}

/** 90383 reads "90k", 1250000 "1.3M", 700 "700". */
export function shortCount(value: number): string {
  if (value >= 1_000_000) return `${(value / 1_000_000).toFixed(1)}M`;
  if (value >= 1000) return `${Math.round(value / 1000)}k`;
  return String(Math.round(value));
}

/** "2026-11-30T14:39:02Z" reads "30 Nov 14:39" (UTC, as every time on this page). */
export function whenWords(iso: string): string {
  const at = /^(\d{4})-(\d{2})-(\d{2})(?:T(\d{2}:\d{2}))?/.exec(iso);
  if (at === null) return '';
  const month = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'][Number(at[2]) - 1] ?? at[2];
  return `${Number(at[3])} ${month}${at[4] === undefined ? '' : ` ${at[4]}`}`;
}
