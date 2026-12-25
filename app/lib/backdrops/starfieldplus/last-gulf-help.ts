/**
 * THE LAST GULF, WHO MAKES ITS GAS: a helper thread, once a galaxy, when one comes to within the nearest suns of its hole; the page is handed the great ring first, then the small one
 * with its streams, and lets each come up as it is there. Till then: the suns alone. With no helper to be had, the page's own hand makes it, a little of each picture.
 */
import { gasBySlices, type Gases } from './last-gulf-gas';

export type AskGulf = { readonly id: number; readonly seed: number; readonly root: number };
export type PartOfGulf = Gases & { readonly id: number };

export const gulfThread: { start: (() => Worker) | null } = { start: null };
/** (The checks: made on the spot, in the picture that first asks.) */
export const GULF_NOW = { on: false };

/** The making, a row at a time; `say` is given each part as it is done. */
export function* gulfHand(ask: AskGulf, say: (part: PartOfGulf) => void): Generator<void, void, void> {
  yield* gasBySlices(ask.seed, ask.root, (part) => say({ ...part, id: ask.id }));
}

/** What there is of a galaxy's gas, and since when (seconds) each part. */
export type HeldGas = { readonly id: number; readonly seed: number; readonly root: number; gases: Gases; cold: number; small: number };
let held: HeldGas | null = null;
let ids = 0;
let worker: Worker | null = null;
let own: Generator<void, void, void> | null = null;
let fetching = false;
let clock = 0;
/** How long the page's own hand works on it in one picture (ms). */
const SLICE = 2;

function take(part: PartOfGulf): void {
  if (held === null || part.id !== held.id) return;
  held.gases = { surfaces: [...held.gases.surfaces, ...part.surfaces], knots: [...held.gases.knots, ...part.knots] };
  if (part.surfaces.some((s) => s.of === 'cold')) held.cold = clock;
  if (part.surfaces.some((s) => s.of !== 'cold')) {
    held.small = clock;
    // (That was all of it: the thread goes, and its memory with it.)
    endThread();
    own = null;
  }
}
function endThread(): void {
  if (worker !== null) {
    worker.onmessage = null;
    worker.onerror = null;
    worker.terminate();
  }
  worker = null;
}
/** Lets all of it go (the galaxy was left). */
export function dropGas(): void {
  endThread();
  own = null;
  held = null;
}
/** The gas of the galaxy of `seed`, as much of it as there is; asked for the first time, its making begins. `now`: seconds. */
export function gasOf(seed: number, root: number, now: number): HeldGas {
  clock = now;
  if (held === null || held.seed !== seed || held.root !== root) {
    dropGas();
    held = { id: (ids += 1), seed, root, gases: { surfaces: [], knots: [] }, cold: Infinity, small: Infinity };
    begin(held);
  } else if (worker === null && own === null && held.small === Infinity) begin(held);
  if (own !== null) {
    const until = performance.now() + SLICE;
    while (own !== null && performance.now() < until) if (own.next().done === true) break;
  }
  return held;
}
function begin(ask: HeldGas): void {
  const msg: AskGulf = { id: ask.id, seed: ask.seed, root: ask.root };
  if (GULF_NOW.on) {
    const work = gulfHand(msg, take);
    while (work.next().done !== true);
    return;
  }
  if (gulfThread.start === null) {
    if (typeof Worker === 'undefined') own = gulfHand(msg, take);
    else if (!fetching) {
      fetching = true;
      void import('./last-gulf-boot').catch(() => {
        // (Its file does not come: the page's own hand.)
        if (held !== null && own === null) own = gulfHand({ id: held.id, seed: held.seed, root: held.root }, take);
      });
    }
    return;
  }
  const byHand = (): void => {
    endThread();
    // (What the lost thread had handed over is made again with the rest.)
    if (held?.id !== msg.id) return;
    held.gases = { surfaces: [], knots: [] };
    own = gulfHand(msg, take);
  };
  try {
    worker = gulfThread.start();
    worker.onmessage = (e: MessageEvent<PartOfGulf>) => take(e.data);
    worker.onerror = (e: ErrorEvent) => {
      e.preventDefault?.();
      byHand();
    };
    worker.postMessage(msg);
  } catch {
    byHand();
  }
}
