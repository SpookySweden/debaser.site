/*
 * FREE MODELS: the two small files the filler keeps for the /admin/ops page (SPEC-free-models.md step 7). They live in
 * the state folder on SERVER:
 *   card-days.json   { "2026-11-30": { busy, idle, game, away } }   minutes of each day, as the guard said
 *   map-status.json  { left, total, at }                            code files still to map
 */
import { readFileSync, renameSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const KEPT_DAYS = 60;
/** A look this long after the last one (SERVER asleep, a long job) is not counted as all one thing. */
const MOST_MINUTES = 5;

function save(file, value) {
  try {
    writeFileSync(`${file}.tmp`, JSON.stringify(value));
    renameSync(`${file}.tmp`, file);
  } catch {
    // The page can wait; the filler must not stop for it.
  }
}

/** Which of the four a look at the PC counts as. */
export function cardKind(probe) {
  const state = probe?.guard && probe.guard.age < 20 ? probe.guard.state : null;
  if (probe?.league || probe?.crimson || state === 'paused-for-game') return 'game';
  if (state === 'busy' || state === 'lent') return 'busy';
  if (state === 'idle') return 'idle';
  return 'away';
}

export function addMinutes(dir, kind, minutes, now = new Date()) {
  const file = join(dir, 'card-days.json');
  let days = {};
  try {
    days = JSON.parse(readFileSync(file, 'utf8'));
  } catch {
    // The first day.
  }
  const date = now.toISOString().slice(0, 10);
  const day = { busy: 0, idle: 0, game: 0, away: 0, ...days[date] };
  day[kind] = Math.round((day[kind] + Math.max(0, Math.min(minutes, MOST_MINUTES))) * 100) / 100;
  days[date] = day;
  save(file, Object.fromEntries(Object.entries(days).sort(([a], [b]) => b.localeCompare(a)).slice(0, KEPT_DAYS)));
}

export function saveMapStatus(dir, left, total) {
  save(join(dir, 'map-status.json'), { left, total, at: new Date().toISOString() });
}

/** Looks at the PC every `everyMs` and adds the time since the last look. Returns a stop function. */
export function watchCard({ dir, pc, everyMs = 60_000 }) {
  let last = Date.now();
  let looking = false;
  const timer = setInterval(async () => {
    if (looking) return;
    looking = true;
    try {
      const kind = cardKind(await pc.probe());
      const now = Date.now();
      addMinutes(dir, kind, (now - last) / 60_000);
      last = now;
    } catch {
      // A missed look is made up by the next.
    } finally {
      looking = false;
    }
  }, everyMs);
  return () => clearInterval(timer);
}
