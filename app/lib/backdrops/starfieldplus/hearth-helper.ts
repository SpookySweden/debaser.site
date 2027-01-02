/**
 * HEARTH's helper thread: a spiral's gas runs there (`hearth-hand.ts`, two seconds' work), and the page is handed its finished maps. Asked for as soon as a galaxy is made
 * ahead; the one asked last is worked at first. With no helper, or one that fails, nothing comes: the smooth maps stay, which are the same galaxy.
 * The line that starts the thread is in `hearth-boot.ts`, which Node never loads.
 */
import type { GasAsked, GasMade } from './hearth-hand';

/** Where the thread is started from (`hearth-boot.ts` fills it in; a check puts its own there). */
export const hearthThread: { start: (() => Worker) | null } = { start: null };

/** Asked for this long after the last answer, it is ended (its memory goes back); it starts again by itself. */
const IDLE_MS = 60_000;
/** The most that wait at once: a pointer run over the map asks for many, and the first of them is long forgotten. */
const MOST = 6;
let worker: Worker | null = null;
let fetching = false;
let failed = 0;
let idle: ReturnType<typeof setTimeout> | null = null;
const out = new Map<number, (made: GasMade) => void>();
/** What a young one's maps wait under, one for each of its young ages, beside the grown one's of the same seed. */
const YOUNG = 2 ** 33;
const keyOf = (seed: number, young: number | undefined, quick = false): number => seed + (young === undefined ? 0 : YOUNG * (young + 1 + (quick ? 8 : 0)));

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
/** Whether the helper has nothing to do. */
export const gasIdle = (): boolean => out.size === 0;
/** Whether spiral `seed`'s gas is on its way. */
export const gasAsked = (seed: number): boolean => out.has(seed);
/** GALAXIES THAT LIVE: whether its maps at one of its young ages are; and asks for them. */
export const youngAsked = (seed: number, young: number, quick: boolean): boolean => out.has(keyOf(seed, young, quick));
export const askYoung = (seed: number, young: number, quick: boolean, then: (map: Float32Array, lie: Float32Array) => void): void => ask(keyOf(seed, young, quick), quick ? { seed, young, quick } : { seed, young }, ({ map, lie }) => map !== null && lie !== undefined && then(map, lie));
/** Asks for spiral `seed`'s maps; `then` hears of it once. (Twice failed, it is not asked again: the smooth ones stay.) */
export const askGas = (seed: number, then: (map: Float32Array) => void, fine: 'small' | 'whole' | null = null): void => ask(seed, fine === null ? { seed } : { seed, fine }, ({ map }) => map !== null && then(map));
/** GALAXIES THAT LIVE: what was asked of the helper last, which is what it works at; and a young age asked for before, and wanted now, put there again: else it lay under all that had been pointed at since. */
let last = -1;
export function hurryYoung(seed: number, young: number, quick: boolean): void {
  const key = keyOf(seed, young, quick);
  if (worker === null || last === key || !out.has(key)) return;
  last = key;
  worker.postMessage(quick ? { seed, young, quick } : { seed, young });
}
function ask(key: number, what: GasAsked, then: (made: GasMade) => void): void {
  if (failed >= 2 || out.has(key)) return;
  if (hearthThread.start === null) {
    if (typeof Worker === 'undefined' || fetching) return;
    fetching = true;
    void import('./hearth-boot').catch(() => void (failed = 2));
    return;
  }
  try {
    if (worker === null) {
      worker = hearthThread.start();
      worker.onmessage = (e: MessageEvent<GasMade>) => {
        const key = keyOf(e.data.seed, e.data.young, e.data.quick === true);
        const heard = out.get(key);
        out.delete(key);
        rest();
        if (e.data.map === null) return lost();
        heard?.(e.data);
      };
      worker.onerror = (e: ErrorEvent) => {
        e.preventDefault?.();
        lost();
      };
    }
    if (out.size >= MOST) out.delete(out.keys().next().value as number);
    out.set(key, then);
    last = key;
    worker.postMessage(what);
    rest();
  } catch {
    lost();
  }
}
/** Ends the helper (the checks). */
export function endHearth(): void {
  stop();
  out.clear();
  failed = 0;
}
