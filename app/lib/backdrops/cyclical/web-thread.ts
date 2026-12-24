import { listsOf } from './web-grains';
import { makeMoments, type Moment } from './web-moment';
import type { Asked } from './web-places';
import { installSame } from './web-same';

/** THE WEB IN DEPTH, made on a thread of its own: one question, one answer. The `new Worker(new URL(...))` line is in `web-boot.ts` and registers here, so that the checks, which compile these files for Node, never meet it. */
export type ToWebThread = { id: number; u: number; n: number; spread: number; minute: number; places?: Asked | null };
export type FromWebThread = { type: 'moment'; id: number; moment: Moment } | { type: 'failed'; id: number; message: string };

/** The helper's side. `own`: this thread is the helper's alone, so its sines may be made everybody's (`web-same.ts`). */
export function makeWebHelper(own = false): (asked: ToWebThread) => { reply: FromWebThread; transfer: ArrayBuffer[] } {
  if (own) installSame();
  const momentOf = makeMoments();
  return ({ id, ...asked }) => {
    try {
      const moment = momentOf(asked);
      return { reply: { type: 'moment', id, moment }, transfer: [...moment.grains.flatMap(listsOf), ...(moment.places === null ? [] : [moment.places.at.buffer as ArrayBuffer])] };
    } catch (failure) {
      return { reply: { type: 'failed', id, message: failure instanceof Error ? failure.message : String(failure) }, transfer: [] };
    }
  };
}

let start: (() => Worker) | null = null;
export const registerWebThread = (make: () => Worker): void => void (start = make);

export type WebHelper = { ask: (asked: Omit<ToWebThread, 'id'>) => void; busy: () => boolean; end: () => void };
/** A helper started, or null where there can be none (yet). */
export function startWebHelper(heard: (reply: FromWebThread) => void): WebHelper | null {
  if (start === null) return null;
  let worker: Worker;
  try {
    worker = start();
  } catch {
    return null;
  }
  let id = 0;
  let out = false;
  worker.onmessage = (event: MessageEvent<FromWebThread>) => {
    if (event.data.id !== id) return;
    out = false;
    heard(event.data);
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
      worker.postMessage({ ...asked, id } satisfies ToWebThread);
    },
    busy: () => out,
    end: () => {
      worker.onmessage = null;
      worker.terminate();
    },
  };
}
