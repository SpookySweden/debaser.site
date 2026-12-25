/**
 * A GALAXY TORN BY A HOLE, the page's side of its helper thread (as HEARTH's, `../starfieldplus/hearth-helper.ts`): a galaxy is worked out there
 * (`torn-hand.ts`, about a third of a second), and handed over whole. With no helper, or one that fails twice, nothing comes: galaxies go as they always did.
 */
import type { Torn, TornAsk } from './torn';
import type { TornMade } from './torn-hand';

/** Where the thread is started from (`torn-boot.ts` fills it in; a check puts its own there). `here`: made on the spot, by this (films and checks). */
export const tornThread: { start: (() => Worker) | null; here: ((ask: TornAsk) => Torn) | null } = { start: null, here: null };
/** Asked for this long after the last answer, it is ended (its memory goes back); it starts again by itself. */
const IDLE_MS = 60_000;
let worker: Worker | null = null;
let fetching = false;
let failed = 0;
let idle: ReturnType<typeof setTimeout> | null = null;
const out = new Map<number, (torn: Torn) => void>();

function stop(): void {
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
  idle = setTimeout(() => (out.size === 0 ? stop() : rest()), IDLE_MS);
  (idle as { unref?: () => void }).unref?.();
}
function lost(): void {
  failed += 1;
  stop();
  out.clear();
}
/** Whether it may be asked now: at most two wait at once, so that what matters most is always near the front. */
export const tornFree = (): boolean => failed < 2 && out.size < 2;
export const tornAsked = (seed: number): boolean => out.has(seed);
/** Asks for one galaxy; `then` hears of it once. */
export function askTorn(ask: TornAsk, then: (torn: Torn) => void): void {
  if (failed >= 2 || out.has(ask.seed)) return;
  if (tornThread.here !== null) return then(tornThread.here(ask));
  if (tornThread.start === null) {
    if (typeof Worker === 'undefined' || fetching) return;
    fetching = true;
    void import('./torn-boot').catch(() => void (failed = 2));
    return;
  }
  try {
    if (worker === null) {
      worker = tornThread.start();
      worker.onmessage = (e: MessageEvent<TornMade>) => {
        const heard = out.get(e.data.seed);
        out.delete(e.data.seed);
        rest();
        if (e.data.torn === null) return lost();
        heard?.(e.data.torn);
      };
      worker.onerror = (e: ErrorEvent) => {
        e.preventDefault?.();
        lost();
      };
    }
    out.set(ask.seed, then);
    worker.postMessage(ask);
    rest();
  } catch {
    lost();
  }
}
/** Ends the helper (the checks). */
export function endTorn(): void {
  stop();
  out.clear();
  failed = 0;
}
