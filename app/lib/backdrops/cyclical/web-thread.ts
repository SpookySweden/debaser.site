import { makeHairs, wideOf, type Patch, type Steered } from './web-hairs';
import { listsOf } from './web-points';
import { makeMoments, makeOnce, type Made, type Moment } from './web-moment';
import type { Asked } from './web-places';
import { installSame } from './web-same';
import { makeStills, type Piece, type StillAsked, type View } from './web-still';

/** THE WEB IN DEPTH, made on a thread of its own: one question, one answer. The `new Worker(new URL(...))` line is in `web-boot.ts` and registers here, so that the checks, which compile these files for Node, never meet it. */
export type ToWebThread = { id: number; u: number; n: number; spread: number; minute: number; places?: Asked | null; /** Only what is made once a cycle is wanted. */ once?: boolean; /** That, made. */ made?: Made; /** Strands and hairs are wanted, not a moment (`web-hairs.ts`): the helper that is asked for them does nothing else. */ hairs?: Steered; /** A picture at rest is wanted, or what it needs is told (`web-still.ts`): by a helper that does nothing else either. */ still?: StillAsked };
export type FromWebThread = { type: 'moment'; id: number; moment: Moment } | { type: 'made'; id: number; made: Made } | { type: 'patch'; id: number; patch: Patch } | { type: 'still'; id: number; lit: Float32Array | null; far: Float32Array | null; ms: number } | { type: 'failed'; id: number; message: string };

const clothLists = ({ q, dots, on }: NonNullable<Patch['cloth']>): ArrayBuffer[] => [...new Set([q.buffer, dots.buffer, on.buffer])] as ArrayBuffer[];
/** The helper's side. `own`: this thread is the helper's alone, so its sines may be made everybody's (`web-same.ts`). */
export function makeWebHelper(own = false): (asked: ToWebThread) => { reply: FromWebThread; transfer: ArrayBuffer[] } {
  if (own) installSame();
  const momentOf = makeMoments();
  let patchOf: ReturnType<typeof makeHairs> | null = null;
  let stillOf: ReturnType<typeof makeStills> | null = null;
  return ({ id, once, hairs, still, ...asked }) => {
    try {
      if (still !== undefined) {
        stillOf ??= makeStills();
        const made = stillOf(still);
        return { reply: { type: 'still', id, lit: made?.lit ?? null, far: made?.far ?? null, ms: made?.ms ?? 0 }, transfer: made === null ? [] : [made.lit.buffer, made.far.buffer] as ArrayBuffer[] };
      }
      if (hairs !== undefined) {
        patchOf ??= makeHairs();
        const patch = patchOf(hairs);
        return { reply: { type: 'patch', id, patch }, transfer: [...listsOf(patch.grains), ...Object.values(patch.galaxies).map((list) => list.buffer as ArrayBuffer), ...(patch.net === undefined ? [] : [patch.net.at.buffer as ArrayBuffer]), ...(patch.cloth === undefined ? [] : clothLists(patch.cloth))] };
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
type Heard = (made: { lit: Float32Array; far: Float32Array } | null) => void;
/** Which patches a picture made of the cloth can be asked of, and of whom. */
type Rests = { ask: (pieces: readonly ClothOf[], view: View, heard: Heard) => boolean };
/** A patch's cloth in a view (`Piece`), before the helper's own names for them. */
export type ClothOf = Omit<Piece, 'id' | 'width'> & { patch: Patch };
const RESTS = new WeakMap<Patch, Rests>();
/** A picture made of patches' cloths, asked for, the finest first; false: its helper is busy, or there is none. */
export const askStill = (pieces: readonly ClothOf[], view: View, heard: Heard): boolean => RESTS.get(pieces[0].patch)?.ask(pieces, view, heard) ?? false;
/** The helper of the pictures at rest: told of every cloth as it comes, and of the net once. Null where there can be none; one that fails is let go, and the points stand. */
function startRests(): (Rests & { hold: (patch: Patch) => void; end: () => void }) | null {
  if (start === null) return null;
  let worker: Worker;
  try {
    worker = start();
  } catch {
    return null;
  }
  let id = 0;
  let waits: { id: number; heard: Heard } | null = null;
  let gone = false;
  const names = new WeakMap<Patch, number>();
  /** The last two of each depth: one that comes, and the one it goes over from. */
  let live: { name: number; depth: number }[] = [];
  const send = (still: StillAsked, lists: ArrayBuffer[] = []): void => worker.postMessage({ id, u: 0, n: 0, spread: 0, minute: 0, still } satisfies ToWebThread, lists);
  worker.onmessage = ({ data }: MessageEvent<FromWebThread>) => {
    if (waits === null || data.id !== waits.id) return;
    const { heard } = waits;
    waits = null;
    heard(data.type === 'still' && data.lit !== null && data.far !== null ? { lit: data.lit, far: data.far } : null);
  };
  worker.onerror = (event: ErrorEvent) => {
    event.preventDefault?.();
    gone = true;
    waits?.heard(null);
    waits = null;
  };
  return {
    hold: (patch) => {
      const { net, cloth } = patch;
      delete patch.net;
      delete patch.cloth;
      if (gone || cloth === undefined) return;
      id += 1;
      names.set(patch, id);
      const mine = [...live.filter((it) => it.depth === patch.depth).slice(-1), { name: id, depth: patch.depth }];
      live = [...live.filter((it) => it.depth !== patch.depth), ...mine];
      send({ ...(net === undefined ? {} : { net }), cloth: { id, its: cloth }, live: live.map(({ name }) => name) }, [...clothLists(cloth), ...(net === undefined ? [] : [net.at.buffer as ArrayBuffer])]);
    },
    ask: (asked, view, heard) => {
      const pieces = asked.flatMap(({ patch, ...its }) => (names.has(patch) ? [{ ...its, id: names.get(patch) as number, width: wideOf(patch.depth) }] : []));
      if (gone || waits !== null || !names.has(asked[0].patch)) return false;
      id += 1;
      waits = { id, heard };
      send({ view, pieces });
      return true;
    },
    end: () => {
      gone = true;
      worker.onmessage = null;
      worker.terminate();
    },
  };
}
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
  const rests = startRests();
  const done = (patch: Patch | null): void => {
    out = false;
    if (patch !== null) {
      rests?.hold(patch);
      if (rests !== null) RESTS.set(patch, rests);
      delete patch.cloth;
    }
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
      worker.postMessage({ id, u: hairs.u, n: hairs.n, spread: 0, minute: hairs.minute, hairs: { ...hairs, net: rests !== null } } satisfies ToWebThread);
    },
    busy: () => out,
    end: () => {
      rests?.end();
      worker.onmessage = null;
      worker.terminate();
    },
  };
}
