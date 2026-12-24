import { makeCycle, type Cycle, type HolePlaces } from './rails';
import { inOrder, orderOf, type Order } from './block-bins';
import { dustAt, makeDust, type BlockDust } from './block-dust';
import { makeFields } from './block-fields';
import { arraysOf, makeLife, placesAt, type BlockLife, type BlockPlaces } from './block-life';
import { sliceAt, type Slice, type Turn } from './block-slice';

/**
 * CYCLICAL OMEGA's block (`block.ts`) made on a helper thread: asked for a cycle's block and where its galaxies are at a moment, it
 * answers with the places as arrays handed over, or, asked for one cut (`turn`), with all that lies on it. The block itself stays with the helper.
 *
 * The `new Worker(new URL(...))` line is in `block-boot.ts` and registers here (`registerBlockThread`), so the checks that compile
 * these files for Node never meet it.
 */
export type ToBlockThread = { id: number; u: number; n: number; spread: number; f: number; share: number; turn?: Turn };
/** The dust of the threads, for the room round a cut: where each grain is, in order (`block-bins.ts`), and its tint, 0 to 255. */
export type RoomDust = { x: Float32Array; y: Float32Array; z: Float32Array; tint: Uint8Array; order: Order };
export type FromBlockThread =
  | { type: 'places'; id: number; u: number; n: number; f: number; share: number; places: BlockPlaces; /** The galaxies' order, which `places` is in. */ order: Order; dust: RoomDust; spacing: number; madeMs: number; placedMs: number }
  | { type: 'slice'; id: number; u: number; n: number; f: number; share: number; slice: Slice; madeMs: number; placedMs: number }
  | { type: 'failed'; id: number; message: string };

/** The helper's side: one question, one answer. The last cycle's block is kept. */
export function makeBlockHelper(): (asked: ToBlockThread) => { reply: FromBlockThread; transfer: ArrayBuffer[] } {
  let kept: { key: string; cycle: Cycle & HolePlaces; life: BlockLife; dust: BlockDust; madeMs: number } | null = null;
  return ({ id, u, n, spread, f, share, turn }) => {
    try {
      const key = `${u} ${n} ${spread}`;
      if (kept === null || kept.key !== key) {
        kept = null;
        const from = performance.now();
        const cycle = makeCycle(u, n, { detail: 'high', spread });
        const fields = makeFields(cycle);
        const life = makeLife(cycle, fields);
        kept = { key, cycle, life, dust: makeDust(cycle, fields, life), madeMs: performance.now() - from };
      }
      const from = performance.now();
      const { cycle, life, dust, madeMs } = kept;
      if (turn !== undefined) {
        const slice = sliceAt(cycle, life, dust, f, turn, share);
        const transfer = [slice.galaxies, slice.dust, slice.holes].flatMap(arraysOf);
        return { reply: { type: 'slice', id, u, n, f, share, slice, madeMs, placedMs: performance.now() - from }, transfer };
      }
      const { places, order } = ordered(placesAt(life, f, share));
      const room = roomDust(cycle, life, dust, f, share);
      return { reply: { type: 'places', id, u, n, f, share, places, order, dust: room, spacing: life.spacing, madeMs, placedMs: performance.now() - from }, transfer: [places, order, room, room.order].flatMap(arraysOf) };
    } catch (failure) {
      return { reply: { type: 'failed', id, message: failure instanceof Error ? failure.message : String(failure) }, transfer: [] };
    }
  };
}

/** The galaxies put in order, each with its luck by its box in the block. */
function ordered(places: BlockPlaces): { places: BlockPlaces; order: Order } {
  const { count, holes, ...lists } = places;
  const { which, order } = orderOf(count, places.y, places.z, (i) => Math.imul(places.cell[i], 0x9e3779b1) >>> 24);
  const out = Object.fromEntries(Object.entries(lists).map(([name, list]) => [name, inOrder(list, which)])) as typeof lists;
  return { places: { count, holes, ...out }, order };
}

/** At most so many grains of the threads are handed over for the room. */
export const ROOM_DUST = 140_000;
function roomDust(cycle: Cycle & HolePlaces, life: BlockLife, dust: BlockDust, f: number, share: number): RoomDust {
  const all = dustAt(cycle, life, dust, f);
  const on: number[] = [];
  for (let i = 0; i < all.count; i += 1) if (all.thread[i] === 1) on.push(i);
  // (The same ones each time, by each one's own number.)
  const keep = Math.min(share, ROOM_DUST / Math.max(1, on.length));
  const some = on.filter((i) => Math.imul(all.id[i] ^ 0x5bd1e995, 0x9e3779b1) >>> 0 < keep * 4294967296);
  const at = (from: Float32Array): Float32Array => Float32Array.from(some, (i) => from[i]);
  const [x, y, z] = [at(all.x), at(all.y), at(all.z)];
  const { which, order } = orderOf(some.length, y, z, (i) => Math.imul(all.id[some[i]], 0x9e3779b1) >>> 24);
  const tint = Uint8Array.from(which, (i) => Math.imul(all.id[some[i]] ^ 0x2f8a5c31, 0x85ebca6b) >>> 24);
  return { x: inOrder(x, which), y: inOrder(y, which), z: inOrder(z, which), tint, order };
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
