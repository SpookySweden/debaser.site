import { H, makeCycle, W, type Cycle, type HolePlaces } from './rails';
import { inOrder, orderOf, packed, type Order } from './block-bins';
import { dustAt, makeDust, type BlockDust, type DustPlaces } from './block-dust';
import { D, makeFields } from './block-fields';
import { arraysOf, EDGE, HALF_CUT, HOLE_STRIDE, makeLife, placesAt, type BlockLife, type BlockPlaces, type Moves } from './block-life';
import { sliceAt, type Slice, type Turn } from './block-slice';

/**
 * CYCLICAL OMEGA's block (`block.ts`) made on a helper thread: asked for a cycle's block and where its galaxies are at a moment, it
 * answers with the places as arrays handed over, or, asked for one cut (`turn`), with all that lies on it. The block itself stays with the helper.
 *
 * The `new Worker(new URL(...))` line is in `block-boot.ts` and registers here (`registerBlockThread`), so the checks that compile
 * these files for Node never meet it.
 */
export type ToBlockThread = { id: number; u: number; n: number; spread: number; f: number; share: number; /** Until when: how far each thing goes till then is told as well. */ to?: number; turn?: Turn };
/** The dust of the threads, for the room round a cut: where each grain is, in order (`block-bins.ts`), and its tint, 0 to 255. */
export type RoomDust = { x: Float32Array; y: Float32Array; z: Float32Array; tint: Uint8Array; order: Order; moves?: Moves; pack?: Float32Array };
/** How far from a cut a galaxy of so much reach is still at full light; and a grain of dust, and how far it shows. */
export const fullOf = (reach: number): number => reach * (1 - EDGE);
export const GRAIN = { full: HALF_CUT * 0.7, reach: HALF_CUT };
export type FromBlockThread =
  | { type: 'places'; id: number; u: number; n: number; f: number; to: number; share: number; places: BlockPlaces; /** The galaxies' order, which `places` is in. */ order: Order; dust: RoomDust; spacing: number; madeMs: number; placedMs: number }
  | { type: 'slice'; id: number; u: number; n: number; f: number; share: number; slice: Slice; madeMs: number; placedMs: number }
  | { type: 'failed'; id: number; message: string };

/** The helper's side: one question, one answer. The last cycle's block is kept. */
export function makeBlockHelper(): (asked: ToBlockThread) => { reply: FromBlockThread; transfer: ArrayBuffer[] } {
  let kept: { key: string; cycle: Cycle & HolePlaces; life: BlockLife; dust: BlockDust; madeMs: number; /** The end of the last answer: where the next one begins. */ last: Moment | null } | null = null;
  return ({ id, u, n, spread, f, share, turn, to = f }) => {
    try {
      const key = `${u} ${n} ${spread}`;
      if (kept === null || kept.key !== key) {
        kept = null;
        const from = performance.now();
        const cycle = makeCycle(u, n, { detail: 'high', spread });
        const fields = makeFields(cycle);
        const life = makeLife(cycle, fields);
        kept = { key, cycle, life, dust: makeDust(cycle, fields, life), madeMs: performance.now() - from, last: null };
      }
      const from = performance.now();
      const { cycle, life, dust, madeMs } = kept;
      if (turn !== undefined) {
        const slice = sliceAt(cycle, life, dust, f, turn, share, to);
        const transfer = [slice.galaxies, slice.dust, slice.holes].flatMap(arraysOf);
        return { reply: { type: 'slice', id, u, n, f, share, slice, madeMs, placedMs: performance.now() - from }, transfer };
      }
      const momentAt = (at: number): Moment => ({ f: at, share, places: placesAt(life, at, share), dust: dustAt(cycle, life, dust, at) });
      const { last } = kept;
      const now = last !== null && last.f === f && last.share === share ? last : momentAt(f);
      const then = to === f ? now : momentAt(to);
      kept.last = then;
      const { places, order } = ordered(now.places, then.places);
      const room = roomDust(now.dust, then.dust, share);
      return { reply: { type: 'places', id, u, n, f, to, share, places, order, dust: room, spacing: life.spacing, madeMs, placedMs: performance.now() - from }, transfer: [places, places.moves ?? {}, order, room, room.moves ?? {}, room.order].flatMap(arraysOf) };
    } catch (failure) {
      return { reply: { type: 'failed', id, message: failure instanceof Error ? failure.message : String(failure) }, transfer: [] };
    }
  };
}

/** Everything at one moment: the galaxies, and the grains. */
type Moment = { f: number; share: number; places: BlockPlaces; dust: DustPlaces };
const nearer = (d: number, span: number): number => d - span * Math.round(d / span);
/** How far each of `now` goes till `then`, both in the order of their numbers; one that is there no more stands. */
function movesOf(now: Moves, then: Moves, who: Int32Array, whoThen: Int32Array, count: number, countThen: number): Moves {
  const out: Moves = { x: new Float32Array(count), y: new Float32Array(count), z: new Float32Array(count) };
  for (let i = 0, j = 0; i < count; i += 1) {
    while (j < countThen && whoThen[j] < who[i]) j += 1;
    if (j >= countThen || whoThen[j] !== who[i]) continue;
    out.x[i] = nearer(then.x[j] - now.x[i], W);
    out.y[i] = nearer(then.y[j] - now.y[i], H);
    out.z[i] = nearer(then.z[j] - now.z[i], D);
  }
  return out;
}

/** The galaxies put in order, each with its luck by its box in the block, and how far it goes. */
function ordered(places: BlockPlaces, then: BlockPlaces): { places: BlockPlaces; order: Order } {
  const { count, holes, moves: _, holeMoves: __, pack: ___, full: ____, ...lists } = places;
  const { which, order } = orderOf(count, places.x, places.y, places.z, (i) => Math.imul(places.cell[i], 0x9e3779b1) >>> 24);
  const out = Object.fromEntries(Object.entries(lists).map(([name, list]) => [name, inOrder(list, which)])) as typeof lists;
  const go = movesOf(places, then, places.who, then.who, count, then.count);
  // (One that falls into a hole on the other side of the first cut is dark while it goes through it, `placesAt`: it stands till the next answer has it beyond.)
  for (let i = 0; i < count; i += 1) if (Math.abs(places.z[i]) < D / 4 && places.z[i] * (places.z[i] + go.z[i]) <= 0) go.x[i] = go.y[i] = go.z[i] = 0;
  // (A hole born or gone meanwhile: then they stand till the next answer.)
  const holeMoves = new Float32Array(holes.length);
  if (then.holes.length === holes.length) for (let k = 0; k < holes.length; k += HOLE_STRIDE) [W, H, D].forEach((span, j) => (holeMoves[k + j] = nearer(then.holes[k + j] - holes[k + j], span)));
  // (`holes` is copied: what the next answer begins with stays here.)
  const moves: Moves = { x: inOrder(go.x, which), y: inOrder(go.y, which), z: inOrder(go.z, which) };
  const full = Float32Array.from(out.reach, fullOf);
  const pack = packed(count, out.x, out.y, out.z, moves, (i) => full[i], (i) => out.reach[i], order.luck);
  return { places: { count, holes: holes.slice(), holeMoves, moves, pack, full, ...out }, order };
}

/** At most so many grains of the threads are handed over for the room. */
export const ROOM_DUST = 140_000;
function roomDust(all: DustPlaces, then: DustPlaces, share: number): RoomDust {
  const on: number[] = [];
  for (let i = 0; i < all.count; i += 1) if (all.thread[i] === 1) on.push(i);
  // (The same ones each time, by each one's own number.)
  const keep = Math.min(share, ROOM_DUST / Math.max(1, on.length));
  const some = on.filter((i) => Math.imul(all.id[i] ^ 0x5bd1e995, 0x9e3779b1) >>> 0 < keep * 4294967296);
  const at = (from: Float32Array): Float32Array => Float32Array.from(some, (i) => from[i]);
  const [x, y, z] = [at(all.x), at(all.y), at(all.z)];
  const { which, order } = orderOf(some.length, x, y, z, (i) => Math.imul(all.id[some[i]], 0x9e3779b1) >>> 24);
  const tint = Uint8Array.from(which, (i) => Math.imul(all.id[some[i]] ^ 0x2f8a5c31, 0x85ebca6b) >>> 24);
  const go = movesOf({ x, y, z }, then, at32(some, all.id), then.id, some.length, then.count);
  const [xs, ys, zs] = [x, y, z].map((list) => inOrder(list, which));
  const moves: Moves = { x: inOrder(go.x, which), y: inOrder(go.y, which), z: inOrder(go.z, which) };
  const pack = packed(some.length, xs, ys, zs, moves, () => GRAIN.full, () => GRAIN.reach, order.luck);
  return { x: xs, y: ys, z: zs, tint, order, moves, pack };
}

const at32 = (which: number[], from: Int32Array): Int32Array => Int32Array.from(which, (i) => from[i]);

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
