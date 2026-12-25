import { boxedOf, type Boxed } from './life-cast';
import { roundCloth, STILL } from './life-cloth';
import { beginLife, restOfLife, type LifeOnce } from './life-once';
import { installSame } from './web-same';

/**
 * THE LIFE OF THE SHAPE, made on a thread of its own: ONE HELPER TO A CYCLE. It makes what is made once, then cloth after cloth as it is asked, the last one (from `STILL` on) with all of the charts; then it is ended, and all its
 * memory goes with it. The `new Worker(new URL(...))` line is in `life-boot.ts` and registers here.
 */
export type ToLife = { id: number; u: number; n: number; spread: number; /** The cloth of this minute; none: only what is made once, ahead of time. */ minute?: number };
export type FromLife = { type: 'cloth'; id: number; u: number; n: number; spread: number; minute: number; boxed: Boxed; /** How long the cloth alone took, without what is made once a cycle. */ ms: number } | { type: 'made'; id: number } | { type: 'failed'; id: number; message: string };
/** How finely the cloth is read. */
export const READ = { some: 2, thin: 50 };
export function makeLifeHelper(own = false): (asked: ToLife) => { reply: FromLife; transfer: ArrayBuffer[] } {
  if (own) installSame();
  let kept: { key: string; its: LifeOnce } | null = null;
  return ({ id, u, n, spread, minute }) => {
    try {
      const key = `${u} ${n} ${spread}`;
      if (kept === null || kept.key !== key) kept = { key, its: beginLife({ u, n, spread }) };
      if (minute === undefined) return { reply: { type: 'made', id }, transfer: [] };
      const { its } = kept;
      if (minute >= STILL) restOfLife(its);
      const t0 = performance.now();
      const boxed = boxedOf(roundCloth(its.r, its.pushes, minute, { read: READ, near: false }), n);
      return { reply: { type: 'cloth', id, u, n, spread, minute, boxed, ms: performance.now() - t0 }, transfer: [boxed.points.buffer, boxed.first.buffer, boxed.mid.buffer] as ArrayBuffer[] };
    } catch (failure) {
      return { reply: { type: 'failed', id, message: failure instanceof Error ? failure.message : String(failure) }, transfer: [] };
    }
  };
}
let start: (() => Worker) | null = null;
export const registerLifeThread = (make: () => Worker): void => void (start = make);
export type LifeHelper = { ask: (asked: Omit<ToLife, 'id'>) => void; busy: () => boolean; end: () => void };
export function startLifeHelper(heard: (reply: FromLife) => void): LifeHelper | null {
  if (start === null) return null;
  let worker: Worker;
  try {
    worker = start();
  } catch {
    return null;
  }
  let [id, out] = [0, false];
  worker.onmessage = ({ data }: MessageEvent<FromLife>) => {
    if (data.id !== id) return;
    out = false;
    heard(data);
  };
  worker.onerror = (event: ErrorEvent) => {
    // (Heard here and not passed on: the sky goes on without it.)
    event.preventDefault?.();
    out = false;
    heard({ type: 'failed', id, message: event.message || 'its file did not load' });
  };
  return {
    ask: (asked) => {
      id += 1;
      out = true;
      worker.postMessage({ ...asked, id } satisfies ToLife);
    },
    busy: () => out,
    end: () => {
      worker.onmessage = null;
      worker.terminate();
    },
  };
}
