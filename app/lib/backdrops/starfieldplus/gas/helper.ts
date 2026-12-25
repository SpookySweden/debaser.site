/**
 * INTO A GAS WORLD, the page's side of its helper thread: a world's air is grown there (`hand.ts`, some five seconds) and handed over finished; until then, and for good where there is
 * no helper, the page draws the ball as it always did.
 */
import type { Curls } from './curls';
import type { GasAsked, GasMade } from './hand';
import { type Skin, makeSkin } from './skin';
import { putStreets } from './streets';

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
const out = new Map<string, GasAsked>();
const kept = new Map<string, Skin>();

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
/** A finished world put by, the one looked at longest ago let go (the checks put theirs in here too). */
export function keep(key: string, skin: Skin): void {
  kept.set(key, skin);
  while (kept.size > KEEP) kept.delete(kept.keys().next().value as string);
}
/** The world `asked`, if it is here; else it is asked for. */
export function skinOf(asked: GasAsked): Skin | null {
  const has = kept.get(asked.key);
  if (has !== undefined) {
    // (The last looked at is the last to go.)
    kept.delete(asked.key);
    kept.set(asked.key, has);
    return has;
  }
  if (failed >= 2 || out.has(asked.key)) return null;
  if (gasThread.start === null) {
    if (typeof Worker === 'undefined' || fetching) return null;
    fetching = true;
    void import('./boot').catch(() => void (failed = 2));
    return null;
  }
  try {
    if (worker === null) {
      worker = gasThread.start();
      // (A new thread knows no curls: it makes them again and says them again.)
      worker.onmessage = (e: MessageEvent<GasMade>) => {
        const { key, air, whole } = e.data;
        out.delete(key);
        rest();
        curls = e.data.curls ?? curls;
        if (e.data.streets !== undefined) putStreets(e.data.streets);
        if (air === null || whole === null || curls === null) return lost();
        keep(key, makeSkin(air, curls, whole));
      };
      worker.onerror = (e: ErrorEvent) => {
        e.preventDefault?.();
        lost();
      };
    }
    out.set(asked.key, asked);
    worker.postMessage(asked);
    rest();
  } catch {
    lost();
  }
  return null;
}
/** Ends the helper and forgets its worlds (the checks). */
export function endGas(): void {
  stop();
  out.clear();
  kept.clear();
  failed = 0;
}
