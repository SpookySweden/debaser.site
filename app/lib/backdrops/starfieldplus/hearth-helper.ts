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
/** What a young one's maps wait under, beside the grown one's of the same seed. */
const YOUNG = 2 ** 33;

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
/** Whether spiral `seed`'s gas is on its way. */
export const gasAsked = (seed: number): boolean => out.has(seed);
/** GALAXIES THAT LIVE: whether its young maps are; and asks for them. */
export const youngAsked = (seed: number): boolean => out.has(seed + YOUNG);
export const askYoung = (seed: number, then: (maps: readonly Float32Array[]) => void): void => ask(seed + YOUNG, { seed, young: true }, ({ young }) => young !== undefined && then(young));
/** Asks for spiral `seed`'s maps; `then` hears of it once. (Twice failed, it is not asked again: the smooth ones stay.) */
export const askGas = (seed: number, then: (map: Float32Array) => void): void => ask(seed, { seed }, ({ map }) => map !== null && then(map));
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
        const key = e.data.seed + (e.data.young === undefined ? 0 : YOUNG);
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
