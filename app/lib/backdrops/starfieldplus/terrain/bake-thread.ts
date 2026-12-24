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
import { listSteps, type List } from './ground-kinds';
import { makeNetHelper } from './ground-net';
import type { World } from './planet';
import { bakeRiversSome, type RiverNet } from './rivers';
import { bakeHand, bakeTile, makeTile, type BakeHand, type NetHand, type Tile, type WorldTiles } from './tiles';

/** The helper threads (never more). */
export const BAKE_HELPERS = 2;
/** Tiles out with one helper at once (few, so a coarser tile wanted a frame later is not queued behind a long line). */
const PER_HELPER = 8;
/** A pool nobody has used for this long ends its helpers (the terrain was left: nothing calls `bakeSome` any more). */
const IDLE_MS = 2500;
/** ...and the one that cuts nets after so long (it may be started on the way to a world, some time before that is drawn). */
const NETS_IDLE_MS = 30000;
/** A helper that has had a tile out this long without an answer is given up (its tiles go back to the page). */
const SILENT_MS = 8000;

/* ------------------------------------------------------------------ the messages */

/** A river net's baked data as it travels: every field but its world and its noise (which the helper already has). */
export type NetData = Omit<RiverNet, 'world' | 'noise'>;
export type ToBake =
  | { type: 'init'; epoch: number; world: World; net: RiverNet }
  | { type: 'rivers'; epoch: number }
  | { type: 'list'; epoch: number; /** Where the lists go, the first broad one and the whole (else the whole one back as the answer). */ to?: MessagePort }
  | { type: 'nets'; world: World }
  | { type: 'net'; say: unknown }
  | { type: 'netin'; epoch: number; net: NetData }
  | { type: 'job'; id: number; face: number; level: number; i: number; j: number; clock: number; parentSlope: Float32Array };
export type FromBake =
  | { type: 'ready'; epoch: number }
  | { type: 'net'; epoch: number; net: NetData }
  | { type: 'list'; list: List }
  | { type: 'laid'; say: unknown }
  | { type: 'failed' }
  | { type: 'done'; id: number; height: Float32Array; slope: Float32Array; raw: Float32Array | null; biome: Uint8Array; biomeSlope: Float32Array };

/* ------------------------------------------------------------------ the helper's side */

/** A helper's message handler: what to answer (and which buffers to hand over), or null. */
export function makeBakeHelper(post?: (reply: FromBake, transfer: ArrayBuffer[]) => void): (msg: ToBake) => { reply: FromBake; transfer: ArrayBuffer[] } | null {
  let world: World | null = null;
  let net: RiverNet | null = null;
  /** (This helper is the one that cuts nets: it answers whenever it has something.) */
  let nets: ((say: unknown) => void) | null = null;
  return (msg) => {
    if (msg.type === 'nets') {
      if (post !== undefined) nets = makeNetHelper(msg.world, (say, transfer) => post({ type: 'laid', say }, transfer), () => post({ type: 'failed' }, []));
      return null;
    }
    if (msg.type === 'net') {
      nets?.(msg.say);
      return null;
    }
    if (msg.type === 'init') {
      world = msg.world;
      net = msg.net;
      return { reply: { type: 'ready', epoch: msg.epoch }, transfer: [] };
    }
    if (world === null || net === null) return null;
    if (msg.type === 'rivers') {
      bakeRiversSome(net, Infinity);
      // (Copies: the helper keeps its own net to bake the tiles with.)
      const data: Record<string, unknown> = { ...net };
      delete data.world;
      delete data.noise;
      const transfer: ArrayBuffer[] = [];
      for (const [k, v] of Object.entries(data)) {
        if (ArrayBuffer.isView(v)) {
          const copy = (v as Float64Array).slice();
          data[k] = copy;
          transfer.push(copy.buffer as ArrayBuffer);
        }
      }
      return { reply: { type: 'net', epoch: msg.epoch, net: data as NetData }, transfer };
    }
    if (msg.type === 'list') {
      // (Asked for on the way to the world, before its rivers were there: they are the same wherever they are made.)
      if (!net.baked) bakeRiversSome(net, Infinity);
      const steps = listSteps(world, net);
      for (;;) {
        const step = steps.next();
        if (msg.to !== undefined && step.value !== undefined) {
          msg.to.postMessage(step.value);
          if (step.done === true) { msg.to.close(); return { reply: { type: 'ready', epoch: msg.epoch }, transfer: [] }; }
        }
        if (step.done === true) return { reply: { type: 'list', list: step.value }, transfer: [...new Set([...step.value.maps, ...step.value.shown].flat().map((A) => A.buffer as ArrayBuffer))] };
      }
    }
    if (msg.type === 'netin') {
      Object.assign(net, msg.net);
      return null;
    }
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

/**
 * The helper as the worker entry runs it: any error inside answers 'failed' (the pool then ends every helper and the page bakes
 * alone) instead of reaching the thread's uncaught-error report.
 */
export function makeSafeHelper(post?: (reply: FromBake, transfer: ArrayBuffer[]) => void): (msg: ToBake) => { reply: FromBake; transfer: ArrayBuffer[] } | null {
  const handle = makeBakeHelper(post);
  return (msg) => {
    try {
      return handle(msg);
    } catch {
      return { reply: { type: 'failed' }, transfer: [] };
    }
  };
}

/* ------------------------------------------------------------------ the page's side */

export type BakePool = BakeHand & {
  /** Helpers running now (0 before the first tile is wanted, and after `end`). */
  live(): number;
  /** Ends every helper at once; what is out with them goes back to the page's thread; a late answer changes nothing. */
  end(): void;
  /** Ends the helper that makes a list, if one is at it. */
  unlist(): void;
};

type Pending = { t: Tile; clock: number; helper: number; at: number };

export function createBakePool(start: () => Worker, options: { helpers?: number; idleMs?: number; silentMs?: number; now?: () => number } = {}): BakePool {
  const helpers = options.helpers ?? BAKE_HELPERS;
  const idleMs = options.idleMs ?? IDLE_MS;
  const silentMs = options.silentMs ?? SILENT_MS;
  const now = options.now ?? (typeof performance !== 'undefined' ? () => performance.now() : Date.now);
  let workers: Worker[] = [];
  let failed = false;
  let epoch = 0;
  let readyCount = 0;
  /** Which helpers hold the baked river net (all at once when it was baked at the start), whether one was asked to bake it, and its answer. */
  let hasNet: boolean[] = [];
  let riversAt = -1;
  let netIn: Extract<FromBake, { type: 'net' }> | null = null;
  let nextId = 0;
  let bound: { wt: WorldTiles; world: World; net: RiverNet } | null = null;
  const pending = new Map<number, Pending>();
  const outNow = new Set<Tile>();
  let inbox: Extract<FromBake, { type: 'done' }>[] = [];
  /** When each helper last said anything (a silent helper is one that has said nothing for SILENT_MS, not one whose tile is old). */
  let heard: number[] = [];
  let timer: ReturnType<typeof setTimeout> | null = null;
  /** THE NEW GROUND: the helper that makes a world's list, by itself (some seconds: a tile sent to it would wait so long), and who waits for it. */
  let lister: { w: Worker; wt: WorldTiles; then: (list: List | null, left: boolean) => void } | null = null;
  function listed(list: List | null, left = false): void {
    if (lister === null) return;
    const { w, then } = lister;
    lister = null;
    w.onmessage = null;
    w.onerror = (e: ErrorEvent) => e.preventDefault?.();
    w.onmessageerror = null;
    w.terminate();
    then(list, left);
  }

  /** THE NEW GROUND: the helper that cuts nets, for one world; it ends by itself when nobody has said anything to it for NETS_IDLE_MS. (With the lister beside it there are four at most, for the first seconds on a world.) */
  let cutter: { hand: NetHand; w: Worker; list: Worker | null; world: World; heard: unknown[]; timer: ReturnType<typeof setTimeout> | null } | null = null;
  let cutters = 0, uncut = false;
  function endCutter(): void {
    if (cutter === null) return;
    const { w, list, timer: t } = cutter;
    cutter = null;
    if (t !== null) clearTimeout(t);
    for (const x of [w, list]) {
      if (x === null) continue;
      x.onmessage = null;
      x.onerror = (e: ErrorEvent) => e.preventDefault?.();
      x.onmessageerror = null;
      x.terminate();
    }
  }
  const touchCutter = (): void => {
    if (cutter === null) return;
    if (cutter.timer !== null) clearTimeout(cutter.timer);
    cutter.timer = setTimeout(endCutter, NETS_IDLE_MS);
    (cutter.timer as { unref?: () => void }).unref?.();
  };
  /** (No helper for the nets any more: the page cuts them itself, as before.) */
  const noCutter = (): void => { uncut = true; endCutter(); };
  function cutterOf(wt: WorldTiles): NetHand | null {
    if (failed || uncut) return null;
    if (cutter !== null && cutter.world === wt.world) return cutter.hand;
    endCutter();
    try {
      const w = start(), heard: unknown[] = [];
      const c = { w, list: null as Worker | null, world: wt.world, heard, timer: null as ReturnType<typeof setTimeout> | null, hand: null as unknown as NetHand };
      const send = (msg: ToBake, give: Transferable[] = []): void => { if (cutter !== c) return; touchCutter(); try { w.postMessage(msg, give); } catch { noCutter(); } };
      c.hand = {
        id: (cutters += 1),
        say: (say, give) => send({ type: 'net', say }, give),
        heard: () => heard.splice(0),
        list: () => {
          if (cutter !== c) return;
          c.list?.terminate();
          c.list = null;
          try {
            // (From the one that makes it straight to the one that draws by it: four megabytes that need not pass through the page.)
            const l = start(), { port1, port2 } = new MessageChannel();
            c.list = l;
            const done = (): void => { if (c.list === l) { c.list = null; l.onmessage = null; l.terminate(); } };
            l.onmessage = (e: MessageEvent<FromBake>) => { if (e.data.type === 'ready' && e.data.epoch === -1) done(); else if (e.data.type === 'failed') done(); };
            l.onerror = (e: ErrorEvent) => { e.preventDefault?.(); done(); };
            send({ type: 'net', say: { type: 'list', from: port2 } }, [port2]);
            l.postMessage({ type: 'init', epoch: 0, world: wt.world, net: wt.rivers } satisfies ToBake);
            l.postMessage({ type: 'list', epoch: -1, to: port1 } satisfies ToBake, [port1]);
          } catch { /* (No list: each map says its own, as it did.) */ }
        },
      };
      cutter = c;
      w.onmessage = (e: MessageEvent<FromBake>) => { if (cutter !== c) return; if (e.data.type === 'laid') heard.push(e.data.say); else if (e.data.type === 'failed') noCutter(); };
      w.onerror = (e: ErrorEvent) => { e.preventDefault?.(); if (cutter === c) noCutter(); };
      w.onmessageerror = () => { if (cutter === c) noCutter(); };
      send({ type: 'nets', world: wt.world });
      return cutter === null ? null : c.hand;
    } catch {
      noCutter();
      return null;
    }
  }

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
      // (Only cancelled, never acted on: Chromium still delivers an error a helper raised before this stop, e.g. both 404ing at once after a
      // deploy, and with no handler it would climb to the page, which restarts the sky. A late report must not fail the pool either.)
      w.onerror = (e: ErrorEvent) => e.preventDefault?.();
      w.onmessageerror = null;
      w.terminate();
    }
    workers = [];
    pending.clear();
    outNow.clear();
    inbox = [];
    heard = [];
    bound = null;
    readyCount = 0;
    hasNet = [];
    riversAt = -1;
    netIn = null;
    epoch += 1;
  }

  /** A helper failed: every helper ends, for good; the tiles out with them are still wanted and the page bakes them. */
  function fail(): void {
    end();
    failed = true;
  }

  const hear = (w: Worker, data: FromBake): void => {
    const at = workers.indexOf(w);
    if (at < 0) return;
    heard[at] = now();
    if (data.type === 'failed') fail();
    else if (data.type === 'ready') {
      if (data.epoch === epoch) readyCount += 1;
    } else if (data.type === 'net') {
      if (data.epoch === epoch) netIn = data;
    } else if (data.type === 'done') inbox.push(data);
  };

  /** The helpers up (started the first time) and holding this world and its net. */
  function bind(wt: WorldTiles): boolean {
    if (failed) return false;
    if (workers.length === 0) {
      try {
        for (let n = 0; n < helpers; n += 1) {
          const w = start();
          w.onmessage = (e: MessageEvent<FromBake>) => hear(w, e.data);
          // (An error is taken here and not passed on: left alone it climbs to the page's own error report, and the page restarts the sky.)
          w.onerror = (e: ErrorEvent) => {
            e.preventDefault?.();
            fail();
          };
          w.onmessageerror = () => fail();
          workers.push(w);
        }
      } catch {
        fail();
        return false;
      }
      bound = null;
      heard = workers.map(() => now());
    }
    if (bound === null || bound.wt !== wt || bound.world !== wt.world || bound.net !== wt.rivers) {
      epoch += 1;
      readyCount = 0;
      pending.clear();
      outNow.clear();
      inbox = [];
      netIn = null;
      riversAt = -1;
      hasNet = workers.map(() => wt.rivers.baked);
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
      if (!bind(wt) || readyCount !== workers.length) return false;
      // The page baked the rivers while the helpers were starting (they were not ready, so it did them itself): the helpers that
      // lack the net are given it now, or no tile would ever be sent to them.
      if (wt.rivers.baked && bound !== null && bound.net === wt.rivers && hasNet.some((h) => !h)) {
        const data: Record<string, unknown> = { ...wt.rivers };
        delete data.world;
        delete data.noise;
        try {
          workers.forEach((w, n) => {
            if (!hasNet[n]) w.postMessage({ type: 'netin', epoch, net: data as NetData } satisfies ToBake);
          });
        } catch {
          fail();
          return false;
        }
        hasNet = workers.map(() => true);
        netIn = null;
        riversAt = -1;
      }
      return true;
    },
    land(wt) {
      if (netIn !== null && bound !== null && bound.net === wt.rivers) {
        const got = netIn;
        netIn = null;
        try {
          // (The others are sent a copy first: what the page takes in is its own, not shared.)
          for (let n = 1; n < workers.length; n += 1) workers[n].postMessage({ type: 'netin', epoch, net: got.net } satisfies ToBake);
        } catch {
          fail();
          return 0;
        }
        Object.assign(wt.rivers, got.net);
        hasNet = workers.map(() => true);
        touch();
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
        p.t.kinds = null;
        p.t.sheet = null;
        p.t.rise = null;
        p.t.castSun = null;
        p.t.castTries = 0;
        if (p.t.other !== undefined) Object.assign(p.t.other, { castSun: null, castTries: 0 });
        p.t.born = p.clock;
        p.t.given = undefined;
        p.t.asked = false;
        landed.add(p.t);
      }
      if (landed.size > 0) {
        let to = 0;
        for (let n = 0; n < wt.wanted.length; n += 1) if (!landed.has(wt.wanted[n])) wt.wanted[to++] = wt.wanted[n];
        wt.wanted.length = to;
        to = 0;
        for (let n = 0; n < wt.stale.length; n += 1) if (!landed.has(wt.stale[n])) wt.stale[to++] = wt.stale[n];
        wt.stale.length = to;
        touch();
      }
      // Silence is judged after the answers are in, and from the last thing each helper said (a long sleep of the page is not a silence).
      const at = now();
      if (riversAt >= 0 && !wt.rivers.baked && at - Math.max(riversAt, heard[0] ?? 0) > silentMs) {
        fail();
        return landed.size;
      }
      for (const p of pending.values()) {
        if (at - Math.max(p.at, heard[p.helper] ?? 0) > silentMs) {
          fail();
          return landed.size;
        }
      }
      return landed.size;
    },
    room: () => (failed ? 0 : Math.max(0, hasNet.filter(Boolean).length * PER_HELPER - pending.size)),
    rivers() {
      if (failed || riversAt >= 0 || workers.length === 0) return;
      riversAt = now();
      try {
        workers[0].postMessage({ type: 'rivers', epoch } satisfies ToBake);
      } catch {
        fail();
      }
    },
    out: (t) => outNow.has(t),
    list(wt, then) {
      if (failed) return false;
      // (Another world's: that one is told it was left, and asks again if it is ever drawn again.)
      listed(null, true);
      try {
        const w = start();
        lister = { w, wt, then };
        w.onmessage = (e: MessageEvent<FromBake>) => {
          if (lister?.w !== w) return;
          if (e.data.type === 'list') listed(e.data.list);
          else if (e.data.type === 'failed') listed(null);
        };
        w.onerror = (e: ErrorEvent) => {
          e.preventDefault?.();
          if (lister?.w === w) listed(null);
        };
        w.onmessageerror = () => { if (lister?.w === w) listed(null); };
        w.postMessage({ type: 'init', epoch, world: wt.world, net: wt.rivers } satisfies ToBake);
        w.postMessage({ type: 'list', epoch } satisfies ToBake);
      } catch {
        listed(null);
        return false;
      }
      return true;
    },
    send(wt, t, clock) {
      const load = workers.map((_, n) => (hasNet[n] ? 0 : Infinity));
      for (const p of pending.values()) load[p.helper] += 1;
      let helper = 0;
      for (let n = 1; n < load.length; n += 1) if (load[n] < load[helper]) helper = n;
      const id = (nextId += 1);
      const parentSlope = t.parent === null ? new Float32Array(0) : t.parent.biomeSlope.slice();
      pending.set(id, { t, clock, helper, at: now() });
      outNow.add(t);
      try {
        workers[helper].postMessage({ type: 'job', id, face: t.face, level: t.level, i: t.i, j: t.j, clock, parentSlope } satisfies ToBake, [parentSlope.buffer]);
      } catch {
        fail();
      }
      touch();
    },
    nets: cutterOf,
    live: () => workers.length,
    end,
    unlist: () => { listed(null, true); endCutter(); },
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
  g.addEventListener?.('pagehide', () => { pool?.end(); pool?.unlist(); });
}

/** Ends the helpers now (a world let go, the terrain left): they start again by themselves the next time a tile is wanted. */
export function endBakeThreads(): void {
  pool?.end();
  pool?.unlist();
}
