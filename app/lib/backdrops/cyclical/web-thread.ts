import { makeHairs, type Patch, type Steered } from './web-hairs';
import { listsOf } from './web-points';
import { firstOf, makeHalf, makeMoments, makeOnce, type Half, type Made, type Moment } from './web-moment';
import type { Asked } from './web-places';
import { installSame } from './web-same';

/** THE WEB IN DEPTH, made on a thread of its own: one question, one answer. The `new Worker(new URL(...))` line is in `web-boot.ts` and registers here, so that the checks, which compile these files for Node, never meet it. */
export type ToWebThread = { id: number; u: number; n: number; spread: number; minute: number; places?: Asked | null; /** The map's galaxies, for the web to be bent to (`out-bend.ts`). */ map?: Float32Array; /** Only what is made once a cycle is wanted. */ once?: boolean; /** And of that only the first half: what the first cloth is made of. */ first?: boolean; /** That, made. */ made?: Made; /** Strands and hairs are wanted, not a moment (`web-hairs.ts`): the helper that is asked for them does nothing else. */ hairs?: Steered };
export type FromWebThread = { type: 'moment'; id: number; moment: Moment } | { type: 'made'; id: number; made: Made } | { type: 'patch'; id: number; patch: Patch } | { type: 'failed'; id: number; message: string };

const carried = ({ grains, places, falling, falls }: Moment): ArrayBuffer[] => [...grains.flatMap(listsOf), ...[...(falling ?? []), ...(places === null ? [] : [places.at]), ...(falls === undefined ? [] : [falls])].map((list) => list.buffer as ArrayBuffer)];
/** The helper's side. `own`: this thread is the helper's alone, so its sines may be made everybody's (`web-same.ts`). */
export function makeWebHelper(own = false): (asked: ToWebThread) => { reply: FromWebThread; transfer: ArrayBuffer[] } {
  if (own) installSame();
  const momentOf = makeMoments();
  let patchOf: ReturnType<typeof makeHairs> | null = null;
  let half: { key: string; its: Half } | null = null;
  return ({ id, once, first, hairs, ...asked }) => {
    try {
      if (hairs !== undefined) {
        patchOf ??= makeHairs();
        const patch = patchOf(hairs);
        return { reply: { type: 'patch', id, patch }, transfer: [...listsOf(patch.grains), ...Object.values(patch.galaxies).map((list) => list.buffer as ArrayBuffer)] };
      }
      if (once === true) {
        const key = `${asked.u} ${asked.n} ${asked.spread}`;
        const its = half?.key === key ? half.its : makeHalf(asked);
        if (first === true) {
          // (Copied, not handed over: the other half is made of it too.)
          half = { key, its };
          return { reply: { type: 'made', id, made: firstOf(its) }, transfer: [] };
        }
        half = null;
        const made = makeOnce(asked, its);
        return { reply: { type: 'made', id, made }, transfer: made.ripples.at.map((list) => list.buffer as ArrayBuffer) };
      }
      const moment = momentOf(asked);
      return { reply: { type: 'moment', id, moment }, transfer: carried(moment) };
    } catch (failure) {
      return { reply: { type: 'failed', id, message: failure instanceof Error ? failure.message : String(failure) }, transfer: [] };
    }
  };
}

let start: (() => Worker) | null = null;
export const registerWebThread = (make: () => Worker): void => void (start = make);

export type WebHelper = { ask: (asked: Omit<ToWebThread, 'id'>) => void; busy: () => boolean; end: () => void };
/**
 * A helper started, or null where there can be none (yet). WHAT IS MADE ONCE A CYCLE (ripples, centre) IS MADE BY ANOTHER, which is then ended: it needs many great lists for a moment, and Safari
 * lets them lie; ended, all it left behind goes with it, in every browser. The one that stays makes the moments.
 */
export function startWebHelper(heard: (reply: FromWebThread) => void, told: (made: Made) => void = () => undefined, /** A first cloth is wanted as well, as soon as there can be one: heard while the helper is still busy (`Moment.first`). It makes that while the other one goes on with the rest. */ first = false): WebHelper | null {
  if (start === null) return null;
  let worker: Worker;
  try {
    worker = start();
  } catch {
    return null;
  }
  let id = 0;
  let out = false;
  let known = '';
  let maker: Worker | null = null;
  const endMaker = (): void => {
    if (maker === null) return;
    maker.onmessage = null;
    maker.onerror = null;
    maker.terminate();
    maker = null;
  };
  const send = (asked: ToWebThread): void => worker.postMessage(asked, asked.made === undefined ? [] : asked.made.ripples.at.map((list) => list.buffer as ArrayBuffer));
  worker.onmessage = (event: MessageEvent<FromWebThread>) => {
    if (event.data.id !== id) return;
    // (After a first cloth the fine one is still to come.)
    out = event.data.type === 'moment' && event.data.moment.first === true;
    if (event.data.type === 'failed') known = '';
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
      const its: ToWebThread = { ...asked, id };
      const key = `${asked.u} ${asked.n} ${asked.spread}`;
      if (key === known || start === null) return send(its);
      known = key;
      endMaker();
      try {
        maker = start();
      } catch {
        // (No second one to be had: the one there is makes it itself.)
        return send(its);
      }
      maker.onmessage = (event: MessageEvent<FromWebThread>) => {
        const { data } = event;
        if (data.type === 'made' && data.made.first === true) {
          maker?.postMessage({ ...its, once: true } satisfies ToWebThread);
          send({ ...its, made: data.made });
          return;
        }
        endMaker();
        if (data.type === 'made') told(data.made);
        send(data.type === 'made' ? { ...its, made: data.made } : its);
      };
      maker.onerror = (event: ErrorEvent) => {
        event.preventDefault?.();
        endMaker();
        send(its);
      };
      maker.postMessage({ ...its, once: true, ...(first ? { first } : {}) } satisfies ToWebThread);
    },
    busy: () => out,
    end: () => {
      endMaker();
      worker.onmessage = null;
      worker.terminate();
    },
  };
}

export type HairsHelper = { ask: (asked: Steered) => void; busy: () => boolean; end: () => void };
/** A helper for strands and hairs alone, so that the web's own moments never wait for it; null where there can be none. One that fails is let go: the web stands without them. */
export function startHairsHelper(heard: (patch: Patch | null) => void): HairsHelper | null {
  if (start === null) return null;
  let worker: Worker;
  try {
    worker = start();
  } catch {
    return null;
  }
  let out = false;
  let id = 0;
  const done = (patch: Patch | null): void => {
    out = false;
    heard(patch);
  };
  worker.onmessage = ({ data }: MessageEvent<FromWebThread>) => {
    if (data.id === id) done(data.type === 'patch' ? data.patch : null);
  };
  worker.onerror = (event: ErrorEvent) => {
    event.preventDefault?.();
    done(null);
  };
  return {
    ask: (hairs) => {
      id += 1;
      out = true;
      worker.postMessage({ id, u: hairs.u, n: hairs.n, spread: 0, minute: hairs.minute, hairs } satisfies ToWebThread);
    },
    busy: () => out,
    end: () => {
      worker.onmessage = null;
      worker.terminate();
    },
  };
}
