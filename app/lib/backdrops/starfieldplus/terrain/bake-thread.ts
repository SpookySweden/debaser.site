/**
 * TERRAIN BAKE2 (Luke's list D9): the tiles of a world's ground baked by two helper threads, so the ground looks complete
 * within about a second of coming down to it. The picture is the very same one the single-thread bake gives, byte for byte:
 * a tile is a pure function of (world, face, level, i, j, clock, rivers), and a helper runs `bakeTile` itself, the same
 * function, on a copy of the world and of its baked river net.
 *
 * Two halves:
 *   - the helper (`makeBakeHelper`, run by `bake-thread.worker.ts` or a stand-in in a check): `init` brings a world and its
 *     net (structured clone: the world is plain numbers, strings and typed arrays, no function or Map), `job` bakes a tile
 *     (its parent's biome slope comes with it: the one thing a child's bake reads of its parent) and answers with the
 *     tile's arrays, transferred, not copied.
 *   - the page's pool (`createBakePool`): `tiles.ts`'s `bakeSome` asks it (through the `BakeHand` seam) to take the wanted
 *     tiles coarsest first, and puts the answers into the tiles at the start of a frame.
 * No SharedArrayBuffer and no Atomics (the site sends no COOP/COEP headers): messages and transferred buffers only.
 *
 * The `new Worker(new URL('./bake-thread.worker.ts', import.meta.url))` line is NOT here (Node-compiled checks load this
 * file): a component or the worker's boot file registers it with `registerBakeThreads({ bake: () => new Worker(...) })`.
 * No helper (no `Worker`, a failed start, an error or a silent helper): `bakeSome` bakes on its own thread as before.
 */
import type { World } from './planet';
import type { RiverNet } from './rivers';
import { bakeHand, bakeTile, makeTile, type BakeHand, type Tile, type WorldTiles } from './tiles';

/** The helper threads (never more). */
export const BAKE_HELPERS = 2;
/** Tiles out with one helper at once (few, so a coarser tile wanted a frame later is not queued behind a long line). */
const PER_HELPER = 2;
/** A pool nobody has used for this long ends its helpers (the terrain was left: nothing calls `bakeSome` any more). */
const IDLE_MS = 2500;
/** A helper that has had a tile out this long without an answer is given up (its tiles go back to the page). */
const SILENT_MS = 8000;

/* ------------------------------------------------------------------ the messages */

export type ToBake =
  | { type: 'init'; epoch: number; world: World; net: RiverNet }
  | { type: 'job'; id: number; face: number; level: number; i: number; j: number; clock: number; parentSlope: Float32Array };
export type FromBake =
  | { type: 'ready'; epoch: number }
  | { type: 'done'; id: number; height: Float32Array; slope: Float32Array; raw: Float32Array | null; biome: Uint8Array; biomeSlope: Float32Array };

/* ------------------------------------------------------------------ the helper's side */

/** A helper's message handler: what to answer (and which buffers to hand over), or null. */
export function makeBakeHelper(): (msg: ToBake) => { reply: FromBake; transfer: ArrayBuffer[] } | null {
  let world: World | null = null;
  let net: RiverNet | null = null;
  return (msg) => {
    if (msg.type === 'init') {
      world = msg.world;
      net = msg.net;
      return { reply: { type: 'ready', epoch: msg.epoch }, transfer: [] };
    }
    if (world === null) return null;
    // (Only the parent's biome slope is read, with its corner and side: a shell of the right place holds it.)
    const parent = msg.level > 0 ? makeTile(msg.face, msg.level - 1, msg.i >> 1, msg.j >> 1, null, world.eight) : null;
    if (parent !== null) parent.biomeSlope = msg.parentSlope;
    const t = makeTile(msg.face, msg.level, msg.i, msg.j, parent, world.eight);
    bakeTile(world, t, msg.clock, net);
    const raw = t.raw.length > 0 ? t.raw : null;
    const transfer = [t.height.buffer, t.slope.buffer, t.biome.buffer, t.biomeSlope.buffer] as ArrayBuffer[];
    if (raw !== null) transfer.push(raw.buffer as ArrayBuffer);
    return { reply: { type: 'done', id: msg.id, height: t.height, slope: t.slope, raw, biome: t.biome, biomeSlope: t.biomeSlope }, transfer };
  };
}

/* ------------------------------------------------------------------ the page's side */

export type BakePool = BakeHand & {
  /** Helpers running now (0 before the first tile is wanted, and after `end`). */
  live(): number;
  /** Ends every helper at once; what is out with them goes back to the page's thread; a late answer changes nothing. */
  end(): void;
};

type Pending = { t: Tile; clock: number; helper: number; at: number };

export function createBakePool(start: () => Worker, options: { helpers?: number; idleMs?: number; silentMs?: number; now?: () => number } = {}): BakePool {
  const helpers = options.helpers ?? BAKE_HELPERS;
  const idleMs = options.idleMs ?? IDLE_MS;
  const silentMs = options.silentMs ?? SILENT_MS;
  const now = options.now ?? Date.now;
  let workers: Worker[] = [];
  let failed = false;
  let epoch = 0;
  let readyCount = 0;
  let nextId = 0;
  let bound: { wt: WorldTiles; world: World; net: RiverNet } | null = null;
  const pending = new Map<number, Pending>();
  const outNow = new Set<Tile>();
  let inbox: Extract<FromBake, { type: 'done' }>[] = [];
  let timer: ReturnType<typeof setTimeout> | null = null;

  const touch = (): void => {
    if (timer !== null) clearTimeout(timer);
    timer = setTimeout(end, idleMs);
    (timer as { unref?: () => void }).unref?.();
  };

  function end(): void {
    if (timer !== null) clearTimeout(timer);
    timer = null;
    for (const w of workers) {
      w.onmessage = null;
      w.onerror = null;
      w.terminate();
    }
    workers = [];
    pending.clear();
    outNow.clear();
    inbox = [];
    bound = null;
    readyCount = 0;
    epoch += 1;
  }

  /** A helper failed: every helper ends, for good; the tiles out with them are still wanted and the page bakes them. */
  function fail(): void {
    end();
    failed = true;
  }

  const hear = (w: Worker, data: FromBake): void => {
    if (!workers.includes(w)) return;
    if (data.type === 'ready') {
      if (data.epoch === epoch) readyCount += 1;
    } else inbox.push(data);
  };

  /** The helpers up (started the first time) and holding this world and its net. */
  function bind(wt: WorldTiles): boolean {
    if (failed) return false;
    if (workers.length === 0) {
      try {
        for (let n = 0; n < helpers; n += 1) {
          const w = start();
          w.onmessage = (e: MessageEvent<FromBake>) => hear(w, e.data);
          w.onerror = () => fail();
          workers.push(w);
        }
      } catch {
        fail();
        return false;
      }
      bound = null;
    }
    if (bound === null || bound.wt !== wt || bound.world !== wt.world || bound.net !== wt.rivers) {
      epoch += 1;
      readyCount = 0;
      pending.clear();
      outNow.clear();
      inbox = [];
      bound = { wt, world: wt.world, net: wt.rivers };
      try {
        // (The world and its net in one message: where the net's own world is the world, it is, in the helper too.)
        for (const w of workers) w.postMessage({ type: 'init', epoch, world: wt.world, net: wt.rivers } satisfies ToBake);
      } catch {
        fail();
        return false;
      }
    }
    touch();
    return true;
  }

  return {
    alive: () => !failed,
    ready(wt) {
      return bind(wt) && readyCount === workers.length;
    },
    land(wt) {
      if (pending.size > 0) {
        const at = now();
        for (const p of pending.values()) {
          if (at - p.at > silentMs) {
            fail();
            return 0;
          }
        }
      }
      const got = inbox;
      inbox = [];
      const landed = new Set<Tile>();
      for (const d of got) {
        const p = pending.get(d.id);
        if (p === undefined) continue;
        pending.delete(d.id);
        outNow.delete(p.t);
        p.t.height = d.height;
        p.t.slope = d.slope;
        if (d.raw !== null) p.t.raw = d.raw;
        p.t.biome = d.biome;
        p.t.biomeSlope = d.biomeSlope;
        p.t.born = p.clock;
        p.t.asked = false;
        landed.add(p.t);
      }
      if (landed.size > 0) {
        let to = 0;
        for (let n = 0; n < wt.wanted.length; n += 1) if (!landed.has(wt.wanted[n])) wt.wanted[to++] = wt.wanted[n];
        wt.wanted.length = to;
        touch();
      }
      return landed.size;
    },
    room: () => (failed ? 0 : Math.max(0, helpers * PER_HELPER - pending.size)),
    out: (t) => outNow.has(t),
    send(wt, t, clock) {
      const load = new Array<number>(workers.length).fill(0);
      for (const p of pending.values()) load[p.helper] += 1;
      let helper = 0;
      for (let n = 1; n < load.length; n += 1) if (load[n] < load[helper]) helper = n;
      const id = (nextId += 1);
      const parentSlope = (t.parent as Tile).biomeSlope.slice();
      pending.set(id, { t, clock, helper, at: now() });
      outNow.add(t);
      try {
        workers[helper].postMessage({ type: 'job', id, face: t.face, level: t.level, i: t.i, j: t.j, clock, parentSlope } satisfies ToBake, [parentSlope.buffer]);
      } catch {
        fail();
      }
      touch();
    },
    live: () => workers.length,
    end,
  };
}

/* ------------------------------------------------------------------ the seam */

let pool: BakePool | null = null;

/**
 * Where the helper's `new Worker(new URL('./bake-thread.worker.ts', import.meta.url))` is registered (as `threads.ts` does for
 * the backgrounds): `registerBakeThreads({ bake: () => new Worker(new URL(...)) })`. Without it, or without `Worker`, the page
 * bakes alone. Call it in the thread that runs the terrain (the page, or the background's own worker).
 */
export function registerBakeThreads(list: Record<string, () => Worker>): void {
  const make = list.bake;
  if (make === undefined) {
    bakeHand.start = null;
    return;
  }
  pool = createBakePool(make);
  bakeHand.start = () => (typeof Worker === 'undefined' ? null : pool);
  const g = globalThis as { addEventListener?: (type: string, fn: () => void) => void };
  g.addEventListener?.('pagehide', () => pool?.end());
}

/** Ends the helpers now (a world let go, the terrain left): they start again by themselves the next time a tile is wanted. */
export function endBakeThreads(): void {
  pool?.end();
}
