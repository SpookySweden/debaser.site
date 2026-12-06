// Owner: GRAVITY (R1206-08, SPEC-starfield-3 push 4, "THE SERVER HELPS"). SERVER ONLY (node:fs, node:os).
/**
 * SERVER bakes CYCLICAL OMEGA's seed fields once and keeps them, so a slow machine downloads them instead of working
 * them out (Luke, D9: "using the servers ram if that somehow helps"). The bytes come from the pure functions in
 * bakers.ts, so they are the very bytes a page would bake for itself.
 *
 * Kept twice:
 * - in memory, 96 MB, the oldest asked-for out first (BROWSER's `createCache`, no expiry: a versioned key never goes
 *   stale; one bake over an eighth of it, 12 MB, lives on disk only);
 * - on disk, 512 MB, the oldest out first, in OMEGA_BAKE_DIR (default: the system's temp folder, `debaser-omega-bake`),
 *   so a restart keeps them. Written to a side file and renamed, so a half-written file is never served.
 *
 * Baked inline, one at a time, at most 8 waiting (a ninth is told to come back: 'busy'). Next.js documents no bundling
 * for a server worker thread (only leaving `new Worker()` unbundled, which needs its own build), so no worker: each
 * bake is small and the queue yields between them.
 *
 * Pre-baking: after a real request, the keys its kind says come next are baked too, one at a time and only while the
 * queue is empty, only for a kind really asked for in the last hour, and never while the house's processor is over
 * 80% busy (skipped, not delayed).
 */
import { mkdir, readFile, readdir, rename, stat, unlink, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { createCache } from '../../seeing/server/cache';
import { BAKERS, restOf, type Baker } from './bakers';

export const BAKE_LIMITS = {
  memoryBytes: 96 * 1024 * 1024,
  diskBytes: 512 * 1024 * 1024,
  waiting: 8,
  /** Pre-bake only below this share of the processor busy. */
  prebakeCpu: 0.8,
  /** Pre-bake only for a kind asked for this recently. */
  recentMs: 60 * 60 * 1000,
  /** Keys waiting to be pre-baked, at most. */
  prebakeQueue: 32,
} as const;

export type BakeAnswer = { status: 'ok'; body: Uint8Array; from: 'memory' | 'disk' | 'baked' } | { status: 'bad' } | { status: 'busy' };

export type BakeStats = { bakes: number; prebakes: number; prebakeSkips: number; memoryHits: number; diskHits: number; diskBytes: number; memoryBytes: number };

export type BakeCacheOptions = {
  dir?: string;
  memoryBytes?: number;
  diskBytes?: number;
  waiting?: number;
  bakers?: Readonly<Record<string, Baker>>;
  /** The share of the processor busy, 0 to 1 (`hostCpu` by default). */
  cpu?: () => number;
  now?: () => number;
};

/**
 * The share of the house's processor busy over the last second or so (all cores), 0 to 1. Sampled every second from
 * the first ask on (a timer that never keeps the server up), so a long quiet spell is never averaged into "now". Until
 * the first second is measured it answers 1: busy, so nothing is pre-baked on a guess.
 */
export const hostCpu = (() => {
  const sample = () => {
    let idle = 0;
    let total = 0;
    for (const core of os.cpus()) {
      const t = core.times;
      idle += t.idle;
      total += t.user + t.nice + t.sys + t.idle + t.irq;
    }
    return { idle, total };
  };
  let busy = 1;
  let timer: ReturnType<typeof setInterval> | null = null;
  return (): number => {
    if (!timer) {
      let last = sample();
      timer = setInterval(() => {
        const now = sample();
        const total = now.total - last.total;
        if (total > 0) busy = Math.min(1, Math.max(0, 1 - (now.idle - last.idle) / total));
        last = now;
      }, 1000);
      timer.unref?.();
    }
    return busy;
  };
})();

// The folder is chosen at run time, outside the project: every file call below says so to Turbopack
// (`turbopackIgnore`), or the build would trace the whole project into the server code (as export-job.ts does).
export const bakeDir = (): string => process.env.OMEGA_BAKE_DIR || path.join(/* turbopackIgnore: true */ os.tmpdir(), 'debaser-omega-bake');

/** The cache's own file names (`<kind>--v<n>-<rest>.bin`) and its half-written side files: nothing else is touched. */
const OURS = /^[a-z0-9]{1,40}--v\d{1,4}-[a-z0-9.]{1,80}\.bin$/;
const OURS_HALF_WRITTEN = /^[a-z0-9]{1,40}--v\d{1,4}-[a-z0-9.]{1,80}\.bin\.\d{1,10}\.\d{1,16}\.tmp$/;

export function createBakeCache(options: BakeCacheOptions = {}) {
  const dir = options.dir ?? bakeDir();
  const diskMost = options.diskBytes ?? BAKE_LIMITS.diskBytes;
  const waitingMost = options.waiting ?? BAKE_LIMITS.waiting;
  const bakers = options.bakers ?? BAKERS;
  const cpu = options.cpu ?? hostCpu;
  const now = options.now ?? Date.now;
  const memory = createCache(options.memoryBytes ?? BAKE_LIMITS.memoryBytes, Number.POSITIVE_INFINITY, now);
  const stats: BakeStats = { bakes: 0, prebakes: 0, prebakeSkips: 0, memoryHits: 0, diskHits: 0, diskBytes: 0, memoryBytes: 0 };

  /** On disk: file name -> bytes, the oldest first. */
  const disk = new Map<string, number>();
  let diskSize = 0;
  let scanned: Promise<void> | null = null;
  // A failed first look (the folder not makeable yet) is tried again on the next ask, not kept as the answer.
  const scan = () =>
    (scanned ??= (async () => {
      await mkdir(/* turbopackIgnore: true */ dir, { recursive: true });
      const found: { name: string; size: number; at: number }[] = [];
      for (const name of await readdir(/* turbopackIgnore: true */ dir)) {
        const file = path.join(/* turbopackIgnore: true */ dir, name);
        // Only the cache's own files: OMEGA_BAKE_DIR may be a folder that holds other things.
        if (OURS_HALF_WRITTEN.test(name)) {
          await unlink(/* turbopackIgnore: true */ file).catch(() => undefined);
          continue;
        }
        if (!OURS.test(name)) continue;
        const info = await stat(/* turbopackIgnore: true */ file).catch(() => null);
        if (info?.isFile()) found.push({ name, size: info.size, at: info.mtimeMs });
      }
      found.sort((a, b) => a.at - b.at || (a.name < b.name ? -1 : 1));
      for (const f of found) {
        disk.set(f.name, f.size);
        diskSize += f.size;
      }
      await trimDisk();
    })().catch((error: unknown) => {
      scanned = null;
      throw error;
    }));

  const trimDisk = async () => {
    for (const [name, size] of disk) {
      if (diskSize <= diskMost) break;
      disk.delete(name);
      diskSize -= size;
      await unlink(path.join(/* turbopackIgnore: true */ dir, name)).catch(() => undefined);
    }
  };

  const keepOnDisk = async (name: string, body: Uint8Array) => {
    if (body.byteLength > diskMost) return;
    let side = '';
    try {
      await scan();
      const file = path.join(/* turbopackIgnore: true */ dir, name);
      side = `${file}.${process.pid}.${now()}.tmp`;
      await writeFile(/* turbopackIgnore: true */ side, body);
      await rename(/* turbopackIgnore: true */ side, file);
      side = '';
      const was = disk.get(name);
      if (was !== undefined) diskSize -= was;
      disk.delete(name);
      disk.set(name, body.byteLength);
      diskSize += body.byteLength;
      await trimDisk();
    } catch {
      // A full or read-only disk: the memory copy still serves. A half-written side file is not left to grow the folder.
      if (side) await unlink(/* turbopackIgnore: true */ side).catch(() => undefined);
    }
  };

  const readDisk = async (name: string): Promise<Uint8Array | null> => {
    await scan().catch(() => undefined);
    if (!disk.has(name)) return null;
    try {
      const body = new Uint8Array(await readFile(path.join(/* turbopackIgnore: true */ dir, name)));
      // Asked for again: to the end of the line.
      const size = disk.get(name) as number;
      disk.delete(name);
      disk.set(name, size);
      return body;
    } catch {
      const size = disk.get(name);
      if (size !== undefined) diskSize -= size;
      disk.delete(name);
      return null;
    }
  };

  // The queue: one bake at a time, yielding between them.
  const queue: (() => void)[] = [];
  let running = false;
  let prebaking = false;
  const idleWaiters: (() => void)[] = [];
  const turn = <T>(work: () => T): Promise<T> =>
    new Promise<T>((done, fail) => {
      queue.push(() => {
        try {
          done(work());
        } catch (error) {
          fail(error);
        }
      });
      void pump();
    });
  const pump = async () => {
    if (running) return;
    running = true;
    while (queue.length > 0) {
      await new Promise<void>((go) => setImmediate(go));
      (queue.shift() as () => void)();
    }
    running = false;
    firePrebake();
  };

  const inFlight = new Map<string, Promise<Uint8Array>>();
  const fileOf = (kind: string, key: string) => `${kind}--${key}.bin`;
  const type = 'application/octet-stream';

  /** Bakes (once, however many ask at the same time), keeps in both places, and hands over the bytes. */
  const bakeOnce = (kind: string, key: string, rest: string): Promise<Uint8Array> => {
    const name = fileOf(kind, key);
    let job = inFlight.get(name);
    if (!job) {
      job = turn(() => bakers[kind].bake(rest))
        .then(async (body) => {
          stats.bakes += 1;
          memory.put(name, { type, body });
          await keepOnDisk(name, body);
          return body;
        })
        .finally(() => inFlight.delete(name));
      inFlight.set(name, job);
    }
    return job;
  };

  // Pre-baking.
  const asked = new Map<string, number>();
  const ahead: { kind: string; rest: string }[] = [];
  const wantAhead = (kind: string, rest: string) => {
    for (const nextRest of bakers[kind].next(rest)) {
      if (ahead.length >= BAKE_LIMITS.prebakeQueue) ahead.shift();
      ahead.push({ kind, rest: nextRest });
    }
    firePrebake();
  };
  const firePrebake = () => {
    if (running || prebaking || queue.length > 0) return settle();
    while (ahead.length > 0) {
      const { kind, rest } = ahead.shift() as { kind: string; rest: string };
      const key = `v${bakers[kind].version}-${rest}`;
      const name = fileOf(kind, key);
      if (now() - (asked.get(kind) ?? Number.NEGATIVE_INFINITY) > BAKE_LIMITS.recentMs) continue;
      if (memory.get(name) || disk.has(name) || inFlight.has(name)) continue;
      if (cpu() > BAKE_LIMITS.prebakeCpu) {
        stats.prebakeSkips += 1;
        continue;
      }
      prebaking = true;
      setImmediate(() => {
        bakeOnce(kind, key, rest)
          .then(() => {
            stats.prebakes += 1;
          })
          .catch(() => undefined)
          .finally(() => {
            prebaking = false;
            firePrebake();
          });
      });
      return;
    }
    settle();
  };
  const settle = () => {
    if (running || prebaking || queue.length > 0 || inFlight.size > 0) return;
    for (const done of idleWaiters.splice(0)) done();
  };

  return {
    /** The bytes for `kind` and `key` (`v<version>-<rest>`): from memory, from disk or baked now. */
    async get(kind: string, key: string): Promise<BakeAnswer> {
      const rest = restOf(kind, key, bakers);
      if (rest === null) return { status: 'bad' };
      asked.set(kind, now());
      const name = fileOf(kind, key);
      const kept = memory.get(name);
      if (kept) {
        stats.memoryHits += 1;
        wantAhead(kind, rest);
        return { status: 'ok', body: kept.body, from: 'memory' };
      }
      const fromDisk = await readDisk(name);
      if (fromDisk) {
        stats.diskHits += 1;
        memory.put(name, { type, body: fromDisk });
        wantAhead(kind, rest);
        return { status: 'ok', body: fromDisk, from: 'disk' };
      }
      if (!inFlight.has(name) && queue.length >= waitingMost) return { status: 'busy' };
      const body = await bakeOnce(kind, key, rest);
      wantAhead(kind, rest);
      return { status: 'ok', body, from: 'baked' };
    },
    /** Resolves once nothing is baking, waiting or being pre-baked (for the checks). */
    idle(): Promise<void> {
      return new Promise<void>((done) => {
        idleWaiters.push(done);
        settle();
      });
    },
    stats(): BakeStats {
      return { ...stats, diskBytes: diskSize, memoryBytes: memory.size() };
    },
    dir,
  };
}

export type BakeCache = ReturnType<typeof createBakeCache>;

const holder = globalThis as typeof globalThis & { debaserOmegaBake?: BakeCache };
/** The one cache of this server process (made on first use, so importing touches no disk). */
export const bakeCache = (): BakeCache => (holder.debaserOmegaBake ??= createBakeCache());
