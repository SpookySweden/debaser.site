import { exp } from './steady';
// The sums of simulation tiers (src/sim/Tiers.ts), with no game imports, so `npm test` can check them
// (tools/check-tiers.ts): which tier a settlement is in, and the closed form of a long catch-up.

export const CHUNK_PX = 512;

export interface Point {
  x: number;
  y: number;
}

// How many chunks apart two spots are (the bigger of across and up-and-down).
export function chunksApart(a: Point, b: Point): number {
  return Math.max(Math.abs(Math.floor(a.x / CHUNK_PX) - Math.floor(b.x / CHUNK_PX)), Math.abs(Math.floor(a.y / CHUNK_PX) - Math.floor(b.y / CHUNK_PX)));
}

// Is `at` within a watched point's square of `square` x `square` chunks?
export function inSquare(at: Point, points: readonly Point[], square: number): boolean {
  const reach = Math.floor(square / 2);
  return points.some((p) => chunksApart(at, p) <= reach);
}

// A settlement's tier: 0 watched now or within demoteAfterMs; 1 near a watched point, or watched lately; 2 otherwise.
export function tierFor(o: { watchedNow: boolean; near: boolean; sinceWatched: number | null; demoteAfterMs: number; nearbyForMs: number }): 0 | 1 | 2 {
  if (o.watchedNow) return 0;
  if (o.sinceWatched !== null && o.sinceWatched <= o.demoteAfterMs) return 0;
  if (o.near) return 1;
  return o.sinceWatched !== null && o.sinceWatched <= o.nearbyForMs ? 1 : 2;
}

// Logistic growth towards `room`: it can't overshoot, however long the time.
export function logistic(people: number, room: number, ratePerDay: number, days: number): number {
  if (people <= 0) return 0;
  const k = Math.max(0, room);
  if (k <= 0) return 0;
  return k / (1 + ((k - people) / people) * exp(-ratePerDay * days));
}

export interface ClosedFormRules {
  growthPerDay: number;
  deathPerDay: number;
  deathMost: number;
  birthPerYear: number;
}

// A long stretch worked out at once: where the logistic curve would take the people, with the clamps: at most
// deathPerDay a day and deathMost in all of them die, and at most birthPerYear of them a year are born. Whole people.
export function closedForm(people: number, room: number, days: number, r: ClosedFormRules, yearDays = 365): { target: number; deaths: number; births: number } {
  const target = logistic(people, room, r.growthPerDay, days);
  const change = target - people;
  const deaths = change < 0 ? Math.floor(Math.min(-change, people * Math.min(r.deathMost, r.deathPerDay * days))) : 0;
  const births = change > 0 ? Math.floor(Math.min(change, (people * r.birthPerYear * days) / yearDays)) : 0;
  return { target, deaths, births };
}
