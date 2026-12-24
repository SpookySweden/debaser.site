/**
 * HEARTH's helper thread: a spiral's gas runs there (`../cyclical/hearth-gas.ts`, two seconds' work), and the page is handed its finished maps. Asked for as soon as a galaxy is made
 * ahead; the one asked last is worked at first. With no helper, or one that fails, nothing comes: the smooth maps stay, which are the same galaxy.
 * The line that starts the thread is in `hearth-boot.ts`, which Node never loads.
 */
import { gasSteps } from '../cyclical/hearth-gas';

export type GasAsked = { readonly seed: number };
export type GasMade = { readonly seed: number; readonly map: Float32Array | null };

/** Where the thread is started from (`hearth-boot.ts` fills it in; a check puts its own there). */
export const hearthThread: { start: (() => Worker) | null } = { start: null };

/** The helper's own hand: `take` a seed, `goOn` a piece; what is done is said. */
export function gasHand(say: (made: GasMade) => void): { take(asked: GasAsked): void; goOn(): boolean } {
  const line: { seed: number; work: Generator<void, Float32Array, void> }[] = [];
  return {
    take({ seed }) {
      const begun = line.findIndex((job) => job.seed === seed);
      line.push(begun >= 0 ? line.splice(begun, 1)[0] : { seed, work: gasSteps(seed) });
    },
    goOn() {
      const job = line[line.length - 1];
      if (job === undefined) return false;
      const step = job.work.next();
      if (step.done === true) {
        line.splice(line.indexOf(job), 1);
        say({ seed: job.seed, map: step.value });
      }
      return line.length > 0;
    },
  };
}

/** Asked for this long after the last answer, it is ended (its memory goes back); it starts again by itself. */
const IDLE_MS = 60_000;
/** The most that wait at once: a pointer run over the map asks for many, and the first of them is long forgotten. */
const MOST = 6;
let worker: Worker | null = null;
let fetching = false;
let failed = 0;
let idle: ReturnType<typeof setTimeout> | null = null;
const out = new Map<number, (map: Float32Array) => void>();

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
/** Asks for spiral `seed`'s maps; `then` hears of it once. (Twice failed, it is not asked again: the smooth ones stay.) */
export function askGas(seed: number, then: (map: Float32Array) => void): void {
  if (failed >= 2 || out.has(seed)) return;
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
        const heard = out.get(e.data.seed);
        out.delete(e.data.seed);
        rest();
        if (e.data.map === null) return lost();
        heard?.(e.data.map);
      };
      worker.onerror = (e: ErrorEvent) => {
        e.preventDefault?.();
        lost();
      };
    }
    if (out.size >= MOST) out.delete(out.keys().next().value as number);
    out.set(seed, then);
    worker.postMessage({ seed } satisfies GasAsked);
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
