import { makeCycle } from './rails';
import { makeLife, placesAt, type BlockLife, type BlockPlaces } from './block-life';

/**
 * CYCLICAL OMEGA's block (`block.ts`) made on a helper thread: asked for a cycle's block and where its galaxies are at a moment, it
 * answers with the places as arrays handed over. The block itself stays with the helper.
 *
 * The `new Worker(new URL(...))` line is in `block-boot.ts` and registers here (`registerBlockThread`), so the checks that compile
 * these files for Node never meet it.
 */
export type ToBlockThread = { id: number; u: number; n: number; spread: number; f: number; share: number };
export type FromBlockThread =
  | { type: 'places'; id: number; u: number; n: number; f: number; share: number; places: BlockPlaces; spacing: number; madeMs: number; placedMs: number }
  | { type: 'failed'; id: number; message: string };

/** The helper's side: one question, one answer. The last cycle's block is kept. */
export function makeBlockHelper(): (asked: ToBlockThread) => { reply: FromBlockThread; transfer: ArrayBuffer[] } {
  let kept: { key: string; life: BlockLife; madeMs: number } | null = null;
  return ({ id, u, n, spread, f, share }) => {
    try {
      const key = `${u} ${n} ${spread}`;
      if (kept === null || kept.key !== key) {
        kept = null;
        const from = performance.now();
        const life = makeLife(makeCycle(u, n, { detail: 'high', spread }));
        kept = { key, life, madeMs: performance.now() - from };
      }
      const from = performance.now();
      const places = placesAt(kept.life, f, share);
      const { x, y, z, reach, holes } = places;
      return { reply: { type: 'places', id, u, n, f, share, places, spacing: kept.life.spacing, madeMs: kept.madeMs, placedMs: performance.now() - from }, transfer: [x, y, z, reach, holes].map((each) => each.buffer as ArrayBuffer) };
    } catch (failure) {
      return { reply: { type: 'failed', id, message: failure instanceof Error ? failure.message : String(failure) }, transfer: [] };
    }
  };
}

let start: (() => Worker) | null = null;
export function registerBlockThread(make: () => Worker): void {
  start = make;
}
/** Whether there is a way to start one yet (`block-boot.ts` may still be loading). */
export const blockStarter = (): boolean => start !== null;

/** The asking side: one question out at a time. */
export type BlockHelper = { ask: (asked: Omit<ToBlockThread, 'id'>) => void; busy: () => boolean; end: () => void; ended: () => boolean };

/** A helper started; null where there can be none. `heard`: its answers. */
export function startBlockHelper(heard: (reply: FromBlockThread) => void): BlockHelper | null {
  if (start === null) return null;
  let worker: Worker;
  try {
    worker = start();
  } catch {
    return null;
  }
  let id = 0;
  let out = false;
  let over = false;
  worker.onmessage = (event: MessageEvent<FromBlockThread>) => {
    if (event.data.id !== id) return;
    out = false;
    heard(event.data);
  };
  worker.onerror = (event: ErrorEvent) => {
    // (Heard here and not passed on: the sky goes on without its block.)
    event.preventDefault?.();
    out = false;
    heard({ type: 'failed', id, message: event.message || 'its file did not load' });
  };
  return {
    ask: (asked) => {
      id += 1;
      out = true;
      worker.postMessage({ ...asked, id } satisfies ToBlockThread);
    },
    busy: () => out,
    ended: () => over,
    end: () => {
      over = true;
      worker.onmessage = null;
      worker.onerror = (event: ErrorEvent) => event.preventDefault?.();
      worker.terminate();
    },
  };
}
