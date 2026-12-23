/**
 * THE PAGE'S SIDE OF THE GROWN LAND: which pieces are wanted as the camera comes down, which helper grows which, what is kept. It draws nothing: `landOf` is what
 * the picture will read (`ask.ts`). Loaded only once `GROWN.rain` is on (`switch.ts`, `boot.ts`).
 *
 * WHEN it grows: a second thread at work slows the page's own by about a third on Luke's laptop, whatever it does (measured 2026-12-23), so land grown in a fall is paid
 * for by the picture. As much as can be is done before it: the whole world's land from the first picture of a world, REGION under the camera while one only looks at it from
 * orbit. In the fall itself one helper grows, a piece at a time with a rest after each, and only what will be seen; all else once the camera has come to rest.
 *
 * How land and tiles share the two helpers: every tile is asked for as before and nothing waits for land; a helper has at most two pieces, and grows in slices of
 * a few milliseconds with the tiles that have come in baked between them (`helper.ts`). So a tile waits one slice at the most where it comes alone, and where many wait in a row land has one slice after every third.
 */
import { bakeHand, facePoint } from '../tiles';
import type { World } from '../planet';
import { ACROSS, WHO, whereIs, whoAt } from './ball';
import type { FromLand, ToLand } from './helper';
import { PIECE_BYTES, isGrown, makeLand, parentsOf, type Land } from './pieces';
import type { landHand, Over } from './switch';

/** Pieces kept in all, by number and by bytes; the farthest from where the camera is coming to go first. And the worlds whose land is kept. */
export const KEPT_MOST = 120;
export const KEPT_BYTES = 40_000_000;
const WORLDS_MOST = 2;
/** Pieces out with one helper: one in the making, one to go on with. */
const OUT_MOST = 2;
/** How far round the coming place each fineness is wanted (radians), and from what height (radii over the ground) down. */
export const ROUND = [0, 0.2, 0.1, 0.03];
export const HIGH = [0, 8, 0.25, 0.05];
const WIDER = 1.5;
/** A camera that loses this share of its height between two looks is falling. The one helper that grows then rests so long after each piece (milliseconds). */
const FALLS = 0.01;
export const REST_MS = 40;
/** The coming place and height are where the camera would be in so long (seconds) if it went on as it does. */
const AHEAD = 1.4;
/** A place is wanted again only so often (milliseconds): the helpers' answers ask on by themselves. */
const LOOK_MS = 60;

type Helper = { post(msg: ToLand): void; /** What it holds: pieces, and the whole world's land. */ has: Set<number>; world: boolean; bound: World | null; out: number };
type Job = { id: number; name: number; helper: Helper; land: Kept };
type Kept = { land: Land; w: World; failed: boolean; /** In a fall; and till when the helper that grows in it rests. */ falling: boolean; rest: number; /** What is wanted now, coarse first and nearest first, then what lies a little wider. */ want: number[]; at: [number, number, number]; asked: number; /** The camera's last places. */ was: { x: number; y: number; z: number; high: number; t: number } | null };

export type LandHand = {
  /** Called for every picture of a world: where the camera is over it. */
  see: NonNullable<(typeof landHand)['see']>;
  /** A world's land as far as it is grown here (undefined: none asked for yet, or a world that keeps today's). */
  landOf(w: World): Land | undefined;
  /** A helper thread as the tiles' pool takes it, its land messages taken out on the way. */
  tap(worker: Worker): Worker;
  /** For the checks and the stopwatches: pieces out, wanted, dropped, grown, their milliseconds, bytes kept. */
  told: { out: number; want: number; dropped: number; grown: number; ms: number; bytes: number; sent: number };
};

const P = new Float64Array(3);
const middleOf = (name: number): Float64Array => {
  const p = whereIs(name);
  facePoint(p.f, p.a0 + p.side / 2, p.b0 + p.side / 2, P);
  return P;
};
const apart = (name: number, at: readonly number[]): number => {
  const m = middleOf(name);
  const [x, y, z] = [m[0] - at[0], m[1] - at[1], m[2] - at[2]];
  return x * x + y * y + z * z;
};

/** The pieces wanted at a place from so high, its parents among them: coarse first, then the nearest. `round`: so much wider all round. */
export function wantedAt(at: readonly [number, number, number], high: number, round = 1): number[] {
  const el = Math.sqrt(at[0] * at[0] + at[2] * at[2]) || 1;
  const e = [at[2] / el, 0, -at[0] / el];
  const n = [at[1] * e[2], at[2] * e[0] - at[0] * e[2], -at[1] * e[0]];
  const found = new Set<number>();
  for (let l = 1; l <= 3; l += 1) {
    if (high > HIGH[l]) break;
    // (Every piece that has a say anywhere in that round, its joints among them: asked at places closer together than two blends are wide.)
    const r = ROUND[l] * round;
    const step = Math.min(r / 2, (0.3 / ACROSS[l]));
    const many = Math.ceil(r / step);
    for (let v = -many; v <= many; v += 1) {
      for (let u = -many; u <= many; u += 1) {
        const [a, b] = [u * step, v * step];
        if (a * a + b * b > r * r) continue;
        const has = whoAt(l, at[0] + a * e[0] + b * n[0], at[1] + a * e[1] + b * n[1], at[2] + a * e[2] + b * n[2]);
        for (let k = 0; k < has; k += 1) found.add(WHO.name[k]);
      }
    }
  }
  for (const name of [...found]) {
    const more = [name];
    while (more.length > 0) {
      for (const p of parentsOf(more.pop() as number)) {
        if (found.has(p)) continue;
        found.add(p);
        more.push(p);
      }
    }
  }
  const far = new Map([...found].map((name) => [name, apart(name, at)]));
  return [...found].sort((a, b) => whereIs(a).l - whereIs(b).l || (far.get(a) as number) - (far.get(b) as number) || a - b);
}

export function makeLandHand(now: () => number = () => performance.now()): LandHand {
  const helpers = new Set<Helper>();
  const lands = new Map<World, Kept>();
  const jobs = new Map<number, Job>();
  let nextId = 0;
  const told = { out: 0, want: 0, dropped: 0, grown: 0, ms: 0, bytes: 0, sent: 0 };

  const letGo = (job: Job, tell: boolean): void => {
    jobs.delete(job.id);
    job.helper.out -= 1;
    told.out = jobs.size;
    if (!tell) return;
    told.dropped += 1;
    job.helper.post({ type: 'land-drop', id: job.id });
  };

  /** The farthest pieces let go, by number and by bytes, but none that is wanted. */
  const limit = (k: Kept): void => {
    const all = [...lands.values()].reduce((n, o) => n + o.land.kept.size, 0);
    told.bytes = all * PIECE_BYTES;
    let over = all - Math.min(KEPT_MOST, Math.floor(KEPT_BYTES / PIECE_BYTES));
    for (const o of lands.values()) {
      if (over <= 0) break;
      const wanted = new Set(o === k ? k.want : []);
      const far = [...o.land.kept.keys()].filter((n) => !wanted.has(n)).map((n) => [n, apart(n, k.at)]).sort((a, b) => b[1] - a[1]).slice(0, over).map(([n]) => n);
      over -= far.length;
      for (const n of far) o.land.kept.delete(n);
      for (const h of helpers) {
        if (h.bound !== o.w || far.length === 0) continue;
        for (const n of far) h.has.delete(n);
        h.post({ type: 'land-forget', names: far });
      }
    }
    told.bytes = [...lands.values()].reduce((n, o) => n + o.land.kept.size, 0) * PIECE_BYTES;
  };

  /** Whatever helpers are free are given the next wanted pieces whose parents are in. */
  const give = (k: Kept): void => {
    if (k.failed) return;
    const out = new Set([...jobs.values()].filter((j) => j.land === k).map((j) => j.name));
    const send = (h: Helper, name: number): void => {
      nextId += 1;
      jobs.set(nextId, { id: nextId, name, helper: h, land: k });
      h.out += 1;
      h.post({ type: 'land-grow', id: nextId, name });
      told.sent += 1;
      told.out = jobs.size;
    };
    const bound = [...helpers].filter((h) => h.bound === k.w);
    // (In a fall the last of them alone, one piece at a time: the first has more of the tiles.)
    const free = (): Helper | undefined => (k.falling ? bound.slice(told.out === 0 && now() >= k.rest ? -1 : bound.length) : bound.filter((h) => h.out < OUT_MOST).sort((a, b) => a.out - b.out))[0];
    if (k.land.world === null) {
      // (By the last of them: the first has the world's rivers to work out at that very time.)
      const h = bound.at(-1);
      if (h !== undefined && !out.has(-1)) send(h, -1);
      return;
    }
    for (const name of k.want) {
      if (k.land.kept.has(name) || out.has(name)) continue;
      const h = free();
      if (h === undefined) break;
      const parents = parentsOf(name);
      if (parents.some((p) => !k.land.kept.has(p))) continue;
      const lacks = parents.filter((p) => !h.has.has(p));
      if (lacks.length > 0 || !h.world) h.post({ type: 'land-have', world: h.world ? null : k.land.world, pieces: lacks.map((p) => k.land.kept.get(p)!) });
      h.world = true;
      for (const p of lacks) h.has.add(p);
      send(h, name);
    }
    told.want = k.want.filter((n) => !k.land.kept.has(n)).length;
  };

  const hear = (h: Helper, msg: FromLand): void => {
    const job = jobs.get(msg.id);
    // (A piece that was done before its drop came to the helper: the helper has it, the page never asked again. It is let go there.)
    if (job === undefined) {
      if (msg.type === 'land-piece' && !h.has.has(msg.piece.name)) h.post({ type: 'land-forget', names: [msg.piece.name] });
      return;
    }
    letGo(job, false);
    const k = job.land;
    if (msg.type === 'land-failed') {
      k.failed = true;
      for (const j of [...jobs.values()]) if (j.land === k) letGo(j, true);
      return;
    }
    told.ms += msg.ms;
    if (msg.type === 'land-world') {
      k.land.world = msg.world;
      h.world = true;
    } else {
      told.grown += 1;
      k.land.kept.set(msg.piece.name, msg.piece);
      h.has.add(msg.piece.name);
      limit(k);
    }
    k.rest = now() + REST_MS;
    give(k);
  };

  const landFor = (w: World): Kept => {
    let k = lands.get(w);
    if (k === undefined) {
      k = { land: makeLand(w), w, failed: false, falling: false, rest: 0, want: [], at: [1, 0, 0], asked: -Infinity, was: null };
      if (lands.size >= WORLDS_MOST) lands.delete(lands.keys().next().value as World);
    } else lands.delete(w);
    // (The one looked at last is the last in the row.)
    lands.set(w, k);
    return k;
  };

  return {
    told,
    landOf: (w) => lands.get(w)?.land,
    see(w, wt, at: Over) {
      if (!isGrown(w)) return;
      const t = now();
      const k = landFor(w);
      // (A clock held or put back, as the checks do, is only a look more.)
      if (t >= k.asked && t - k.asked < LOOK_MS) return;
      const { was } = k;
      k.asked = t;
      k.was = { ...at, t };
      if (k.failed) return;
      // Where it will be if it goes on so: the height by the share of it that it lost since the last look, the place by its way over the ground.
      let high = at.high;
      k.falling = false;
      let [x, y, z] = [at.x, at.y, at.z];
      if (was !== null && t > was.t && t - was.t < 500) {
        const steps = (AHEAD * 1000) / (t - was.t);
        const kept = at.high / Math.max(1e-9, was.high);
        k.falling = kept < 1 - FALLS;
        if (kept < 1) {
          high = at.high * kept ** steps;
          // (Over the ground it goes slower as it comes lower, as it does on the screen: what is left of its way is the last step's, each next one less by the same share.)
          const move = Math.min((kept * (1 - kept ** steps)) / (1 - kept), 0.5 / Math.max(1e-9, Math.sqrt((at.x - was.x) ** 2 + (at.y - was.y) ** 2 + (at.z - was.z) ** 2)));
          [x, y, z] = [at.x + (at.x - was.x) * move, at.y + (at.y - was.y) * move, at.z + (at.z - was.z) * move];
        }
      }
      const l = Math.sqrt(x * x + y * y + z * z);
      k.at = [x / l, y / l, z / l];
      const first = wantedAt(k.at, high);
      const known = new Set(first);
      // (Then a little wider, when all that is in: a camera that turns aside at the last finds its land there.)
      k.want = k.falling ? first : [...first, ...wantedAt(k.at, high, WIDER).filter((n) => !known.has(n))];
      const wanted = new Set(k.want);
      for (const j of [...jobs.values()]) if (j.land !== k || (j.name >= 0 && !wanted.has(j.name))) letGo(j, true);
      const need = k.land.world === null || k.want.some((n) => !k.land.kept.has(n));
      // (The tiles' pool is asked, as a tile would ask it: it starts the helpers, tells them the world, and does not stop them while land is wanted.)
      const pool = bakeHand.start?.(wt) ?? null;
      // (A world met before this was loaded holds the pool of before: its tiles go to these helpers from now on.)
      if (wt.hand !== undefined && wt.hand !== null && pool !== null) wt.hand = pool;
      if (need) pool?.ready(wt);
      give(k);
    },
    tap(worker) {
      const h: Helper = { post: (msg) => worker.postMessage(msg), has: new Set(), world: false, bound: null, out: 0 };
      helpers.add(h);
      let heard: Worker['onmessage'] = null;
      worker.onmessage = (e: MessageEvent<{ type: string }>) => {
        if (e.data.type.startsWith('land-')) hear(h, e.data as FromLand);
        else heard?.call(worker, e);
      };
      const gone = (): void => {
        helpers.delete(h);
        for (const j of [...jobs.values()]) if (j.helper === h) letGo(j, false);
      };
      return {
        get onmessage() {
          return heard;
        },
        set onmessage(f) {
          heard = f;
        },
        get onerror() {
          return worker.onerror;
        },
        set onerror(f) {
          worker.onerror = f;
        },
        get onmessageerror() {
          return worker.onmessageerror;
        },
        set onmessageerror(f) {
          worker.onmessageerror = f;
        },
        postMessage(msg: { type: string; world?: World }, transfer?: Transferable[]) {
          worker.postMessage(msg, transfer as Transferable[]);
          if (msg.type !== 'init') return;
          // A world for this helper (the same one again is a copy to it): what it held is gone, and what it was growing.
          h.bound = msg.world as World;
          h.has.clear();
          h.world = false;
          for (const j of [...jobs.values()]) if (j.helper === h) letGo(j, false);
        },
        terminate() {
          gone();
          worker.terminate();
        },
      } as unknown as Worker;
    },
  };
}
