/**
 * THE HAND: the land out of its strokes. That is the truth for everybody: whoever has the same list has the same land, to the last number, whenever each stroke came.
 *
 * A `Run` is a land living through a list. It goes a step at a time by the clock everybody shares: a stroke changes only what comes after it began (rain that had run
 * off before a dam was raised never stands behind it). Where all has come to rest before the next stroke, or twelve minutes went by, the time between is passed over.
 * `Truth` works a list out in slices, and keeps photos of its way, so that a stroke that came late or was taken back costs only what lies after it.
 */
import type { Grounds } from './ground';
import { develop, makeLand, photo, restAll, type Land, type Photo } from './land';
import { step } from './step';
import { STEPS_A_SECOND, before, sameStroke, strokeStep, type Stroke, type StrokeId } from './stroke';

/** The most that is lived through after a stroke: twelve minutes. */
export const LIVED = 12 * 60 * STEPS_A_SECOND;

export type Run = {
  land: Land;
  /** Where it is, in steps of the shared clock; the next of the list; those whose hand is still down; when the last one was lifted. */
  at: number;
  next: number;
  down: Stroke[];
  last: number;
};
export const makeRun = (land: Land): Run => ({ land, at: 0, next: 0, down: [], last: 0 });

/** Nothing there moves any more, or it has been lived through for as long as anything is. */
export const still = (r: Run): boolean => r.down.length === 0 && (r.land.awake.length === 0 || r.at - r.last >= LIVED);

/** Time passed over: the land's own clock goes on with it (chance hangs on that), but never by more than is lived through. */
function passTo(r: Run, at: number): void {
  if (at <= r.at) return;
  if (r.at > 0) r.land.t += Math.min(at - r.at, LIVED);
  r.at = at;
}

/** A stroke begins at step `at`, and all is still: what lies between is passed over. */
export function wakeAt(r: Run, at: number): void {
  if (!still(r) || at <= r.at) return;
  if (r.land.awake.length > 0) restAll(r.land);
  passTo(r, at);
}

/** One step, with the hands that are down in it. */
export function liveStep(r: Run, list: readonly Stroke[]): void {
  while (r.next < list.length && list[r.next].at <= r.at) r.down.push(list[r.next++]);
  if (r.down.length > 0) {
    for (const k of r.down) strokeStep(r.land, k, r.at - k.at);
    r.down = r.down.filter((k) => r.at - k.at + 1 < k.long);
    r.last = r.at;
  }
  step(r.land);
  r.at += 1;
}

/** A run stopped between two strokes: the land, where it was, and which strokes were in it. */
type Halt = { photo: Photo; at: number; next: number; last: number };
/** ...and as it is kept in the browser: with the laws and the ground it is of, and the ids of its strokes. */
export type Kept = Halt & { laws: number; ground: string; ids: number[] };
/** Goes up whenever a law changes: land kept from before is worked out again. */
export const LAWS = 1;

/** Photos of the way at most (up to 16 MB each where the whole pool is awake, mostly a few), and how many steps lie between two at least. */
const HALTS = 4;
const APART = 40 * STEPS_A_SECOND;

export type Truth = {
  run: Run;
  list: Stroke[];
  halts: Halt[];
  /** The list has changed since it was last worked out to the end. */
  due: boolean;
};
export const makeTruth = (grounds: Grounds, salt: number): Truth => ({ run: makeRun(makeLand(grounds, salt)), list: [], halts: [], due: false });

/** A run that knows of something that never was, or was another's land till now: `workOut` begins at the last photo. */
export const STALE = Infinity;
/** Where a working out will begin, or null where the run in hand goes on. */
export const beginsAt = (T: Truth): number | null => (T.run.next === STALE ? (T.halts[T.halts.length - 1]?.at ?? 0) : null);

const halted = (r: Run): Halt => ({ photo: photo(r.land), at: r.at, next: r.next, last: r.last });
function resume(r: Run, h: Halt | null): void {
  develop(r.land, h === null ? null : h.photo);
  Object.assign(r, { at: h?.at ?? 0, next: h?.next ?? 0, last: h?.last ?? 0, down: [] });
}
/** Back to the last photo that knows nothing of place `n` in the list on, or of anything from step `at` on. */
function backTo(T: Truth, n: number, at: number): void {
  T.halts = T.halts.filter((h) => h.next <= n && h.at <= at);
  // (Not at once: a stroke ends every three seconds while he pours.)
  if (T.run.next > n || T.run.at > at) T.run.next = STALE;
  T.due = true;
}

/** A stroke more, in its own place in the list however late it comes. False: it is there already. */
export function addStroke(T: Truth, k: Stroke): boolean {
  if (T.list.some((o) => sameStroke(o, [k.who, k.n]))) return false;
  let n = T.list.length;
  while (n > 0 && before(k, T.list[n - 1]) < 0) n -= 1;
  T.list.splice(n, 0, k);
  backTo(T, n, k.at);
  return true;
}
/** Strokes that never were. False: none of them was there. */
export function dropStrokes(T: Truth, ids: readonly StrokeId[]): boolean {
  const first = T.list.findIndex((k) => ids.some((id) => sameStroke(k, id)));
  if (first < 0) return false;
  const { at } = T.list[first];
  T.list = T.list.filter((k) => !ids.some((id) => sameStroke(k, id)));
  backTo(T, first, at);
  return true;
}

/** Worked out for `ms`, up to step `to` (or to where all is still). True: it is there. `each`: told after every step. */
export function workOut(T: Truth, to: number, ms: number, now: () => number, each?: (r: Run) => void): boolean {
  const { run: r, list } = T;
  const from = now();
  if (r.next === STALE) resume(r, T.halts[T.halts.length - 1] ?? null);
  for (let n = 0; ; n += 1) {
    if (still(r)) {
      if (r.next >= list.length) break;
      wakeAt(r, list[r.next].at);
    }
    if (r.at >= to && r.next >= list.length && r.down.length === 0) break;
    // (A photo between two strokes, now and then.)
    if (r.down.length === 0 && r.next > 0 && r.at - (T.halts[T.halts.length - 1]?.at ?? 0) >= APART && T.halts[T.halts.length - 1]?.next !== r.next) keepHalt(T);
    liveStep(r, list);
    each?.(r);
    if ((n & 7) === 7 && now() - from >= ms) return false;
  }
  T.due = false;
  return true;
}
/** The land worked out is handed over, and `r` is there for the next time. */
export function handOver(T: Truth, r: Run): Run {
  const done = T.run;
  T.run = r;
  r.next = STALE;
  r.down = [];
  return done;
}
/** The newest are kept, and of the older ones those that lie farthest apart. */
export function keepHalt(T: Truth, run = T.run): void {
  if (T.halts[T.halts.length - 1]?.at === run.at) T.halts.pop();
  T.halts.push(halted(run));
  if (T.halts.length <= HALTS) return;
  let least = Infinity;
  let gone = 0;
  for (let n = 0; n < T.halts.length - 2; n += 1) {
    const gap = T.halts[n + 1].at - (T.halts[n - 1]?.at ?? T.list[0]?.at ?? 0);
    if (gap < least) {
      least = gap;
      gone = n;
    }
  }
  T.halts.splice(gone, 1);
}

/** What is kept of it for coming back: its newest photo. */
export function toKeep(T: Truth, ground: string): Kept | null {
  const h = T.halts[T.halts.length - 1];
  return h === undefined ? null : { ...h, laws: LAWS, ground, ids: T.list.slice(0, h.next).flatMap((k) => [k.who, k.n]) };
}
/** Taken up again, if it is of these very strokes, laws and ground (`due` says whether anything is left to work out from there). */
export function takeUp(T: Truth, kept: Kept | null, ground: string): boolean {
  if (kept === null || kept.laws !== LAWS || kept.ground !== ground || kept.ids.length !== kept.next * 2 || kept.next > T.list.length) return false;
  for (let n = 0; n < kept.next; n += 1) if (!sameStroke(T.list[n], [kept.ids[n * 2], kept.ids[n * 2 + 1]])) return false;
  if (kept.next < T.list.length && T.list[kept.next].at < kept.at) return false;
  const { photo: p, at, next, last } = kept;
  T.halts = [{ photo: p, at, next, last }];
  resume(T.run, T.halts[0]);
  // (Kept while it still moved: what has gone by since is to be lived through yet.)
  T.due = next < T.list.length || !still(T.run);
  return true;
}
