import { makeHairs, type Patch, type Steered } from './web-hairs';
import { listsOf } from './web-points';
import { makeMoments, makeOnce, type Made, type Moment } from './web-moment';
import type { Asked } from './web-places';
import { makeCycle } from './rails';
import { makeRipples } from './web-ripples';
import { installSame } from './web-same';
import { makeUnder, type UnderAsked, type UnderPatch } from './under-hairs';

/** THE WEB IN DEPTH, made on a thread of its own: one question, one answer. The `new Worker(new URL(...))` line is in `web-boot.ts` and registers here, so that the checks, which compile these files for Node, never meet it. */
export type ToWebThread = { id: number; u: number; n: number; spread: number; minute: number; places?: Asked | null; /** The map's galaxies, for the web to be bent to (`out-bend.ts`). */ map?: Float32Array; /** Only what is made once a cycle is wanted. */ once?: boolean; /** That, made. */ made?: Made; /** Strands and hairs are wanted, not a moment (`web-hairs.ts`): the helper that is asked for them does nothing else. */ hairs?: Steered; /** The same for the web that lies under the map (`under-hairs.ts`). */ under?: UnderAsked; /** Of what is made once a cycle only the block's own ripples are wanted. */ block?: boolean };
export type FromWebThread = { type: 'moment'; id: number; moment: Moment } | { type: 'made'; id: number; made: Made } | { type: 'patch'; id: number; patch: Patch } | { type: 'under'; id: number; patch: UnderPatch } | { type: 'block'; id: number; at: Float32Array; amp: number } | { type: 'failed'; id: number; message: string };

/** The helper's side. `own`: this thread is the helper's alone, so its sines may be made everybody's (`web-same.ts`). */
export function makeWebHelper(own = false): (asked: ToWebThread) => { reply: FromWebThread; transfer: ArrayBuffer[] } {
  if (own) installSame();
  const momentOf = makeMoments();
  let patchOf: ReturnType<typeof makeHairs> | null = null;
  let underOf: ReturnType<typeof makeUnder> | null = null;
  return ({ id, once, hairs, under, block, ...asked }) => {
    try {
      if (block === true) {
        const { at, amp } = makeRipples(makeCycle(asked.u, asked.n, { detail: 'low', spread: asked.spread }), { alone: true });
        return { reply: { type: 'block', id, at: at[1], amp }, transfer: [at[1].buffer as ArrayBuffer] };
      }
      if (under !== undefined) {
        underOf ??= makeUnder();
        const patch = underOf(under);
        return { reply: { type: 'under', id, patch }, transfer: listsOf(patch.grains) };
      }
      if (hairs !== undefined) {
        patchOf ??= makeHairs();
        const patch = patchOf(hairs);
        return { reply: { type: 'patch', id, patch }, transfer: [...listsOf(patch.grains), ...Object.values(patch.galaxies).map((list) => list.buffer as ArrayBuffer)] };
      }
      if (once === true) {
        const made = makeOnce(asked);
        return { reply: { type: 'made', id, made }, transfer: made.ripples.at.map((list) => list.buffer as ArrayBuffer) };
      }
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
/**
 * A helper started, or null where there can be none (yet). WHAT IS MADE ONCE A CYCLE (ripples, centre) IS MADE BY ANOTHER, which is then ended: it needs many great lists for a moment, and Safari
 * lets them lie; ended, all it left behind goes with it, in every browser. The one that stays makes the moments.
 */
export function startWebHelper(heard: (reply: FromWebThread) => void, told: (made: Made) => void = () => undefined): WebHelper | null {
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
    out = false;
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
        endMaker();
        if (data.type === 'made') told(data.made);
        send(data.type === 'made' ? { ...its, made: data.made } : its);
      };
      maker.onerror = (event: ErrorEvent) => {
        event.preventDefault?.();
        endMaker();
        send(its);
      };
      maker.postMessage({ ...its, once: true } satisfies ToWebThread);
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

export type UnderHelper = { ask: (asked: UnderAsked) => void; busy: () => boolean; end: () => void };
/** A helper for the web that lies under the map. What is made once a cycle, its ripples, another makes for it, which is then ended. `heard`: null, it failed. */
export function startUnderHelper(heard: (patch: UnderPatch | null) => void): UnderHelper | null {
  if (start === null) return null;
  const made = start;
  let worker: Worker;
  try {
    worker = made();
  } catch {
    return null;
  }
  let [id, out, known] = [0, false, ''];
  let maker: Worker | null = null;
  const endMaker = (): void => {
    maker?.terminate();
    maker = null;
  };
  const done = (patch: UnderPatch | null): void => {
    out = false;
    if (patch === null) known = '';
    heard(patch);
  };
  const failed = (event: ErrorEvent): void => {
    event.preventDefault?.();
    endMaker();
    done(null);
  };
  worker.onmessage = ({ data }: MessageEvent<FromWebThread>) => {
    if (data.id === id) done(data.type === 'under' ? data.patch : null);
  };
  worker.onerror = failed;
  const send = (under: UnderAsked): void => worker.postMessage({ id, u: under.u, n: under.n, spread: 0, minute: under.minute, under } satisfies ToWebThread, [under.map, under.first].flatMap((list) => (list === undefined ? [] : [list.buffer as ArrayBuffer])));
  return {
    ask: (asked) => {
      id += 1;
      out = true;
      const key = `${asked.u} ${asked.n}`;
      if (key === known) return send(asked);
      known = key;
      endMaker();
      try {
        maker = made();
      } catch {
        return done(null);
      }
      maker.onmessage = ({ data }: MessageEvent<FromWebThread>) => {
        endMaker();
        if (data.type !== 'block') return done(null);
        send({ ...asked, first: data.at, amp: data.amp });
      };
      maker.onerror = failed;
      maker.postMessage({ id, u: asked.u, n: asked.n, spread: asked.spread, minute: asked.minute, block: true } satisfies ToWebThread);
    },
    busy: () => out,
    end: () => {
      endMaker();
      worker.onmessage = null;
      worker.terminate();
    },
  };
}
