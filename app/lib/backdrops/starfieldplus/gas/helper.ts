/**
 * INTO A GAS WORLD, the page's side of its helper thread: a world's air is grown there (`hand.ts`, some five seconds) and handed over finished; until then, and for good where there is
 * no helper, the page draws the ball as it always did. It is ordered when one SETS OFF for the world (`orderGas`), so the flight there hides nearly all of it; and never are two at work.
 */
import type { Curls } from './curls';
import type { GasAsked, GasHeld, GasMade } from './hand';
import { copiesOf } from './rings';
import { type Skin, makeSkin } from './skin';
import { putStreets } from './streets';
import { PRACTICE_KEY } from './way';

/** Where the thread is started from (`boot.ts` fills it in; a check puts its own there). */
export const gasThread: { start: (() => Worker) | null } = { start: null };
/** How many worlds are kept (some 14 MB each once one has been down into it). */
const KEEP = 4;
const IDLE_MS = 60_000;
let worker: Worker | null = null;
let fetching = false;
let failed = 0;
let idle: ReturnType<typeof setTimeout> | null = null;
let curls: Curls | null = null;
/** The one air at work, and whether it was ordered by one who goes there (else by a gas world that merely stands in the picture). */
let out: { readonly key: string; readonly ordered: boolean } | null = null;
const kept = new Map<string, Skin>();

function stop(): void {
  asksPractice = false; holds = false;
  if (worker !== null) {
    worker.onmessage = null;
    worker.onerror = (e: ErrorEvent) => e.preventDefault?.();
    worker.terminate();
  }
  worker = null;
  if (idle !== null) clearTimeout(idle);
  idle = null;
}
function rest(): void {
  if (idle !== null) clearTimeout(idle);
  idle = setTimeout(() => (out === null ? stop() : rest()), IDLE_MS);
  (idle as { unref?: () => void }).unref?.();
}
function lost(): void {
  failed += 1;
  stop();
  out = null;
}
/** A finished world put by, the one looked at longest ago let go (the checks put theirs in here too). */
export function keep(key: string, skin: Skin): void {
  kept.set(key, skin);
  while (kept.size > KEEP) kept.delete(kept.keys().next().value as string);
}
/** The small world of no name the drawing is practised on (`ahead.ts`): it comes first of all, a second after the thread was started. */
let practice: Skin | null = null, asksPractice = false, wants = true;
export const practiceSkin = (): Skin | null => practice;
export const practised = (): void => { practice = null; wants = false; };
/** One sets off for a sun that has a gas world: only the small world is asked for, and no air. */
export function orderPractice(): void {
  if (!wants || practice !== null || asksPractice || out !== null) return;
  ask({ key: PRACTICE_KEY, seed: 0, turn: 0 }, false);
}
/** A world's air, if it is here. */
export function hereOf(key: string): Skin | null {
  const has = kept.get(key);
  if (has === undefined) return null;
  // (The last looked at is the last to go.)
  kept.delete(key);
  kept.set(key, has);
  return has;
}
/** The world `asked`, if it is here; else it is asked for, unless another is at work: whoever goes to a world has had it ordered already. */
export function skinOf(asked: GasAsked): Skin | null {
  const has = hereOf(asked.key);
  if (has === null && out === null) ask(asked, false);
  return has;
}
/** One sets off for this world: its air is grown now, and whatever else was at work is let go. */
export function orderGas(asked: GasAsked): void {
  if (hereOf(asked.key) !== null) return;
  if (out === null || out.key !== asked.key || !out.ordered) ask(asked, true);
}
/** Whether one can be grown here at all. */
export const canGrow = (): boolean => failed < 2 && (gasThread.start !== null || typeof Worker !== 'undefined');
/** Whether an air is at work. */
export const growing = (): boolean => out !== null;
/** The air at work rests, or goes on. (What it is told of an air orders it on as well.) */
let holds = false;
export function holdGas(hold: boolean): void {
  if (hold === holds || worker === null || (hold && out === null)) return;
  holds = hold;
  worker.postMessage({ hold } satisfies GasHeld);
}
/** One goes elsewhere: the air that was ordered is let go, if it isn't here yet. */
export function letGo(): void {
  if (out === null || !out.ordered) return;
  out = null; asksPractice = false; holds = false;
  worker?.postMessage(null);
}
function ask(asked: GasAsked, ordered: boolean): void {
  if (failed >= 2) return;
  if (gasThread.start === null) {
    if (typeof Worker === 'undefined' || fetching) return;
    fetching = true;
    void import('./boot').catch(() => void (failed = 2));
    return;
  }
  // (Already at work for one who merely saw it: it goes on.)
  if (out !== null && out.key === asked.key) return void (out = { key: asked.key, ordered });
  try {
    if (worker === null) {
      worker = gasThread.start();
      // (A new thread knows no curls: it makes them again and says them again.)
      worker.onmessage = (e: MessageEvent<GasMade>) => {
        const { key, air, whole } = e.data;
        curls = e.data.curls ?? curls;
        if (e.data.streets !== undefined) putStreets(e.data.streets);
        if (air === null || whole === null || curls === null) return lost();
        rest();
        const skin = makeSkin(air, curls, whole);
        // (Practised already, by a thread before this one: nothing is kept of it.)
        if (key === PRACTICE_KEY) { if (wants) practice = skin; asksPractice = false; return; }
        // (One let go as it was done is a world like any other.)
        if (out !== null && out.key === key) out = null;
        if (e.data.copies !== undefined) copiesOf.set(skin, e.data.copies);
        keep(key, skin);
      };
      worker.onerror = (e: ErrorEvent) => {
        e.preventDefault?.();
        lost();
      };
    }
    if (asked.key === PRACTICE_KEY) asksPractice = true; else out = { key: asked.key, ordered };
    holds = false;
    worker.postMessage({ key: asked.key, seed: asked.seed, turn: asked.turn, goes: ordered } satisfies GasAsked);
    rest();
  } catch {
    lost();
  }
}
/** Ends the helper and forgets its worlds (the checks). */
export function endGas(): void {
  stop();
  out = null;
  practice = null; wants = true;
  kept.clear();
  failed = 0;
}
