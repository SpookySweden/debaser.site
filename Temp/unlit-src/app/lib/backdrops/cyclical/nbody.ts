import { G, HOLE, PLANET, SUN } from '../starfieldplus/powers';

/**
 * CYCLICAL OMEGA's live gravity (SPEC-starfield-3.md, "Time" and "Live gravity", push 4; the GRAVITY lane, 2026-12-06):
 * the bodies you place, throw and set loose in SANDBOX, moved by real gravity. Pure numbers: nothing here draws, and no
 * browser is needed, so the checks run the very code the site does.
 *
 * - **Leapfrog** (kick, drift, kick), softened (Plummer): orbits stay closed over thousands of steps where a plain step
 *   (Euler) spirals out. A **fixed** small step `h`: a frame runs as many whole steps as its time holds and carries the
 *   rest to the next, so the same throw flies the same way at any frame rate, and the dotted aim line (`predictPath`,
 *   the same step function) lands where the flight does.
 * - **Substeps capped** per frame (`Limits.most`, and an optional processor budget): past the cap the frame simulates
 *   less than was asked and says so (`Advanced.speed`, what is really simulated), rather than taking bigger steps and
 *   breaking orbits.
 * - **Merges** when two bodies touch: mass and momentum kept, the place at the centre of mass, the size by volume, a black
 *   hole stays a black hole; each merge leaves an event (`takeEvents`) a caller can draw sparks from.
 * - **Snapshots** (`Ring`): one a second for two minutes; a restore is exact (merges undone, ids back), so stepping on from
 *   it repeats the same flight number for number.
 * - **Forces** are a hook (`World.forces`): all pairs on the CPU (`allPairs`, up to about `ALL_PAIRS_MOST`); the octree
 *   (`./octree.ts`, Barnes-Hut) beyond; the graphics card (`./gpu-gravity.ts`) wraps the same shape (`Gravity`).
 *
 * Units are the universe's own (STARFIELDPLUS's `powers.ts`: the same G the rails are made with) and seconds of sim time.
 * Float64 throughout (SPEC: "Float64 on the CPU").
 */

export { HOLE, PLANET, SUN };

/** All pairs on the CPU up to about this many live bodies (SPEC: "all-pairs on the CPU to ~1k bodies"); the octree beyond. */
export const ALL_PAIRS_MOST = 1024;
/** The aim line moves every body (exactly the flight) up to this many; beyond, only the thrown one, through the others' pull as it stands. */
export const PATH_WHOLE_MOST = 64;
/** The most merge events kept until a caller takes them (the oldest go first). */
export const MOST_EVENTS = 256;

/** What a body starts as. Unset: a still body of kind SUN, radius 0.5, tag 0. */
export type BodyInit = {
  kind?: number;
  x: number;
  y: number;
  z: number;
  vx?: number;
  vy?: number;
  vz?: number;
  m: number;
  r?: number;
  /** The caller's own number, carried along and through merges (the survivor's): a tone, a system index. */
  tag?: number;
};

/**
 * How a frame is stepped: the fixed step (seconds of sim time), the most steps a frame, and a processor budget in ms (0:
 * none). The budget makes how many steps a frame runs depend on the machine (always at least one): where a run must
 * repeat exactly (a test, a replay), set it to 0.
 */
export type Limits = { h: number; most: number; budgetMs: number };

/** Two bodies became one: `id` survived (its new mass, place and speed), `eaten` is gone; `speed` is how fast they met. */
export type MergeEvent = {
  id: number;
  eaten: number;
  kind: number;
  eatenKind: number;
  eatenMass: number;
  eatenTag: number;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  speed: number;
  time: number;
};

/** What one frame did: whole steps run, sim time covered, the speed really simulated, and whether the cap cut it short. */
export type Advanced = { substeps: number; simulated: number; speed: number; capped: boolean };

/** Fills `ax`, `ay`, `az` (and nothing else) for the first `n` bodies. */
export type Forces = (w: World) => void;

export type World = {
  /** Live bodies (index 0 .. n-1, in the order they were added; a merge or removal closes the gap, keeping the order). */
  n: number;
  cap: number;
  id: Int32Array;
  kind: Uint8Array;
  x: Float64Array;
  y: Float64Array;
  z: Float64Array;
  vx: Float64Array;
  vy: Float64Array;
  vz: Float64Array;
  ax: Float64Array;
  ay: Float64Array;
  az: Float64Array;
  m: Float64Array;
  r: Float64Array;
  tag: Float64Array;
  g: number;
  /** The softening length: no pull grows without bound as two bodies pass through each other. */
  soft: number;
  /** A black hole reaches this many times its radius when it swallows. */
  holeReach: number;
  /** Sim time, seconds. */
  time: number;
  /** Sim time asked for but not yet stepped (less than one step). */
  carry: number;
  nextId: number;
  /** The accelerations stand for the bodies as they are (false after an add, a removal, a merge or an edit). */
  accValid: boolean;
  forces: Forces;
  limits: Limits;
  events: MergeEvent[];
  /** Merges on (true) or bodies pass through each other (false). */
  merging: boolean;
  /** The sweep's order (indices sorted by their left edge), kept between steps. */
  order: Int32Array;
  orderValid: boolean;
};

const F64 = ['x', 'y', 'z', 'vx', 'vy', 'vz', 'ax', 'ay', 'az', 'm', 'r', 'tag'] as const;
type F64Key = (typeof F64)[number];

/**
 * One step a frame at x1 and 60 fps; at most 8 a frame; and no more steps than fit in 5 ms of processor time (the next
 * one is only started if the last one's cost still fits). Measured, 1,000 bodies, all pairs, one step: SERVER (i5-8500)
 * 4.2-4.4 ms, LAPTOP (Ryzen 5 3500U) 4.2 ms (Temp/gravity/bench-nbody.cjs). The pair loop's cost is its square root and
 * division, not memory (packed and one-sided loops measured the same, Temp/gravity/bench-pairs.cjs).
 */
export const DEFAULT_LIMITS: Limits = { h: 1 / 60, most: 8, budgetMs: 5 };

export function newWorld(options: { g?: number; soft?: number; cap?: number; holeReach?: number; limits?: Partial<Limits>; forces?: Forces } = {}): World {
  const cap = Math.max(4, options.cap ?? 64);
  return {
    n: 0,
    cap,
    id: new Int32Array(cap),
    kind: new Uint8Array(cap),
    x: new Float64Array(cap),
    y: new Float64Array(cap),
    z: new Float64Array(cap),
    vx: new Float64Array(cap),
    vy: new Float64Array(cap),
    vz: new Float64Array(cap),
    ax: new Float64Array(cap),
    ay: new Float64Array(cap),
    az: new Float64Array(cap),
    m: new Float64Array(cap),
    r: new Float64Array(cap),
    tag: new Float64Array(cap),
    g: options.g ?? G,
    soft: options.soft ?? 0.05,
    holeReach: options.holeReach ?? 2.2,
    time: 0,
    carry: 0,
    nextId: 1,
    accValid: false,
    forces: options.forces ?? allPairs,
    limits: { ...DEFAULT_LIMITS, ...options.limits },
    events: [],
    merging: true,
    order: new Int32Array(cap),
    orderValid: false,
  };
}

function grow(w: World, need: number): void {
  if (need <= w.cap) return;
  let cap = w.cap;
  while (cap < need) cap *= 2;
  for (const key of F64) {
    const next = new Float64Array(cap);
    next.set(w[key].subarray(0, w.n));
    w[key] = next;
  }
  const id = new Int32Array(cap);
  id.set(w.id.subarray(0, w.n));
  w.id = id;
  const kind = new Uint8Array(cap);
  kind.set(w.kind.subarray(0, w.n));
  w.kind = kind;
  w.order = new Int32Array(cap);
  w.orderValid = false;
  w.cap = cap;
}

/** Adds a body at the end; returns its id (never reused in this world). */
export function addBody(w: World, b: BodyInit): number {
  grow(w, w.n + 1);
  const i = w.n;
  w.id[i] = w.nextId;
  w.nextId += 1;
  w.kind[i] = b.kind ?? SUN;
  w.x[i] = b.x;
  w.y[i] = b.y;
  w.z[i] = b.z;
  w.vx[i] = b.vx ?? 0;
  w.vy[i] = b.vy ?? 0;
  w.vz[i] = b.vz ?? 0;
  w.ax[i] = 0;
  w.ay[i] = 0;
  w.az[i] = 0;
  w.m[i] = b.m;
  w.r[i] = b.r ?? 0.5;
  w.tag[i] = b.tag ?? 0;
  w.n += 1;
  w.accValid = false;
  w.orderValid = false;
  return w.id[i];
}

/** Where body `id` is now (-1: gone). */
export function indexOf(w: World, id: number): number {
  for (let i = 0; i < w.n; i += 1) if (w.id[i] === id) return i;
  return -1;
}

/** Closes the gap at index `i`, keeping the others' order. */
function cut(w: World, i: number): void {
  const last = w.n - 1;
  if (i < last) {
    for (const key of F64) w[key].copyWithin(i, i + 1, w.n);
    w.id.copyWithin(i, i + 1, w.n);
    w.kind.copyWithin(i, i + 1, w.n);
  }
  w.n = last;
  w.accValid = false;
  w.orderValid = false;
}

export function removeBody(w: World, id: number): boolean {
  const i = indexOf(w, id);
  if (i < 0) return false;
  cut(w, i);
  return true;
}

/** Changes a body by hand (EDIT, MOVE): mass, radius, place or speed. Returns false when it is gone. */
export function setBody(w: World, id: number, b: Partial<BodyInit>): boolean {
  const i = indexOf(w, id);
  if (i < 0) return false;
  if (b.kind !== undefined) w.kind[i] = b.kind;
  for (const key of ['x', 'y', 'z', 'vx', 'vy', 'vz', 'm', 'r', 'tag'] as const) {
    const v = b[key];
    if (v !== undefined) w[key][i] = v;
  }
  w.accValid = false;
  w.orderValid = false;
  return true;
}

export function clearWorld(w: World): void {
  w.n = 0;
  w.events.length = 0;
  w.carry = 0;
  w.accValid = false;
  w.orderValid = false;
}

/**
 * Every body's pull on every other (softened): exact, n²/2 pairs, each pair worked out once and applied both ways, so the
 * total momentum changes only by rounding.
 */
export function allPairs(w: World): void {
  const n = w.n;
  const { x, y, z, m, ax, ay, az } = w;
  const e2 = w.soft * w.soft;
  ax.fill(0, 0, n);
  ay.fill(0, 0, n);
  az.fill(0, 0, n);
  for (let i = 0; i < n; i += 1) {
    const xi = x[i];
    const yi = y[i];
    const zi = z[i];
    const mi = m[i];
    let axi = 0;
    let ayi = 0;
    let azi = 0;
    for (let j = i + 1; j < n; j += 1) {
      const dx = x[j] - xi;
      const dy = y[j] - yi;
      const dz = z[j] - zi;
      const r2 = dx * dx + dy * dy + dz * dz + e2;
      const inv = 1 / (r2 * Math.sqrt(r2));
      const fi = m[j] * inv;
      const fj = mi * inv;
      axi += dx * fi;
      ayi += dy * fi;
      azi += dz * fi;
      ax[j] -= dx * fj;
      ay[j] -= dy * fj;
      az[j] -= dz * fj;
    }
    ax[i] += axi;
    ay[i] += ayi;
    az[i] += azi;
  }
  const g = w.g;
  for (let i = 0; i < n; i += 1) {
    ax[i] *= g;
    ay[i] *= g;
    az[i] *= g;
  }
}

/** One fixed step of `h` seconds: kick half, drift whole, kick half (leapfrog), then merges. */
export function substep(w: World, h: number): void {
  const n = w.n;
  if (!w.accValid) {
    w.forces(w);
    w.accValid = true;
  }
  const { x, y, z, vx, vy, vz, ax, ay, az } = w;
  const half = h * 0.5;
  for (let i = 0; i < n; i += 1) {
    vx[i] += ax[i] * half; // kick
    vy[i] += ay[i] * half;
    vz[i] += az[i] * half;
    x[i] += vx[i] * h; // drift
    y[i] += vy[i] * h;
    z[i] += vz[i] * h;
  }
  w.forces(w);
  for (let i = 0; i < n; i += 1) {
    vx[i] += ax[i] * half; // kick again
    vy[i] += ay[i] * half;
    vz[i] += az[i] * half;
  }
  w.time += h;
  if (w.merging) collide(w);
}

const now = (): number => (typeof performance !== 'undefined' ? performance.now() : Date.now());

/**
 * One frame: `frameSeconds` of the page's time at `speed` (x1, x10 ... ) asks for frameSeconds x speed of sim time. Whole
 * steps of `limits.h` are run and the rest carried; past `limits.most` steps (or the processor budget) the frame stops,
 * drops what it could not run, and reports the speed it really simulated.
 */
export function advance(w: World, frameSeconds: number, speed: number, limits: Limits = w.limits): Advanced {
  const want = frameSeconds * speed;
  if (!(want > 0) || !(limits.h > 0)) return { substeps: 0, simulated: 0, speed: 0, capped: false };
  const total = w.carry + want;
  const asked = Math.floor(total / limits.h);
  let steps = Math.min(asked, limits.most);
  let capped = asked > limits.most;
  const began = limits.budgetMs > 0 ? now() : 0;
  let done = 0;
  while (done < steps) {
    substep(w, limits.h);
    done += 1;
    // The budget: the next step starts only if one more of what the steps so far cost still fits.
    if (limits.budgetMs > 0 && done < steps) {
      const spent = now() - began;
      if (spent + spent / done > limits.budgetMs) {
        steps = done;
        capped = true;
      }
    }
  }
  if (capped) {
    w.carry = 0;
    const simulated = done * limits.h;
    return { substeps: done, simulated, speed: frameSeconds > 0 ? simulated / frameSeconds : 0, capped: true };
  }
  w.carry = Math.max(0, total - done * limits.h);
  return { substeps: done, simulated: want, speed, capped: false };
}

/** How far a body reaches when touching another. */
const reachOf = (w: World, i: number): number => (w.kind[i] === HOLE ? w.r[i] * w.holeReach : w.r[i]);

let lo = new Float64Array(64);
let gone = new Uint8Array(64);
const pairs: number[] = [];

/**
 * Touching bodies merge. Found by sweep and prune along x (the order kept from the last step, so re-sorting is nearly
 * free), then each pair checked in 3D.
 */
function collide(w: World): void {
  const n = w.n;
  if (n < 2) return;
  if (lo.length < n) {
    lo = new Float64Array(w.cap);
    gone = new Uint8Array(w.cap);
  }
  const { order, x, y, z } = w;
  for (let i = 0; i < n; i += 1) lo[i] = x[i] - reachOf(w, i);
  if (!w.orderValid) {
    for (let i = 0; i < n; i += 1) order[i] = i;
    order.subarray(0, n).sort((a, b) => lo[a] - lo[b] || a - b);
    w.orderValid = true;
  } else {
    // Insertion sort: bodies move little between steps.
    for (let i = 1; i < n; i += 1) {
      const k = order[i];
      const key = lo[k];
      let j = i - 1;
      while (j >= 0 && (lo[order[j]] > key || (lo[order[j]] === key && order[j] > k))) {
        order[j + 1] = order[j];
        j -= 1;
      }
      order[j + 1] = k;
    }
  }
  pairs.length = 0;
  for (let s = 0; s < n; s += 1) {
    const a = order[s];
    const ra = reachOf(w, a);
    const hi = x[a] + ra;
    for (let t = s + 1; t < n; t += 1) {
      const b = order[t];
      if (lo[b] > hi) break;
      const rb = reachOf(w, b);
      const dx = x[b] - x[a];
      const dy = y[b] - y[a];
      const dz = z[b] - z[a];
      const reach = ra + rb;
      if (dx * dx + dy * dy + dz * dz < reach * reach) pairs.push(a < b ? a : b, a < b ? b : a);
    }
  }
  if (pairs.length === 0) return;
  gone.fill(0, 0, n);
  for (let p = 0; p < pairs.length; p += 2) {
    const a = pairs[p];
    const b = pairs[p + 1];
    if (gone[a] || gone[b]) continue;
    // The heavier survives (a tie: the older).
    const [keep, eat] = w.m[a] > w.m[b] || (w.m[a] === w.m[b] && w.id[a] < w.id[b]) ? [a, b] : [b, a];
    merge(w, keep, eat);
    gone[eat] = 1;
  }
  for (let i = n - 1; i >= 0; i -= 1) if (gone[i]) cut(w, i);
}

/** `eat` joins `keep`: mass added, momentum kept, at the centre of mass, the size by volume; a hole stays a hole. */
function merge(w: World, keep: number, eat: number): void {
  const mk = w.m[keep];
  const me = w.m[eat];
  const m = mk + me;
  const share = m > 0 ? me / m : 0.5;
  const speed = Math.hypot(w.vx[eat] - w.vx[keep], w.vy[eat] - w.vy[keep], w.vz[eat] - w.vz[keep]);
  w.x[keep] += (w.x[eat] - w.x[keep]) * share;
  w.y[keep] += (w.y[eat] - w.y[keep]) * share;
  w.z[keep] += (w.z[eat] - w.z[keep]) * share;
  w.vx[keep] = m > 0 ? (w.vx[keep] * mk + w.vx[eat] * me) / m : w.vx[keep];
  w.vy[keep] = m > 0 ? (w.vy[keep] * mk + w.vy[eat] * me) / m : w.vy[keep];
  w.vz[keep] = m > 0 ? (w.vz[keep] * mk + w.vz[eat] * me) / m : w.vz[keep];
  w.m[keep] = m;
  const eatenKind = w.kind[eat];
  if (eatenKind === HOLE) w.kind[keep] = HOLE;
  w.r[keep] = w.kind[keep] === HOLE ? Math.max(w.r[keep], w.r[eat]) * Math.cbrt(m / Math.max(1e-12, Math.max(mk, me))) : Math.cbrt(w.r[keep] ** 3 + w.r[eat] ** 3);
  if (w.events.length >= MOST_EVENTS) w.events.shift();
  w.events.push({
    id: w.id[keep],
    eaten: w.id[eat],
    kind: w.kind[keep],
    eatenKind,
    eatenMass: me,
    eatenTag: w.tag[eat],
    x: w.x[keep],
    y: w.y[keep],
    z: w.z[keep],
    vx: w.vx[keep],
    vy: w.vy[keep],
    vz: w.vz[keep],
    speed,
    time: w.time,
  });
}

/** The merges since the last call (and forgets them). */
export function takeEvents(w: World): MergeEvent[] {
  const out = w.events;
  w.events = [];
  return out;
}

// ---------------------------------------------------------------------------------------------------------------------
// Snapshots and rewind

export type Snapshot = {
  /** When it was taken, on the caller's clock (seconds). */
  at: number;
  time: number;
  carry: number;
  n: number;
  nextId: number;
  accValid: boolean;
  id: Int32Array;
  kind: Uint8Array;
  f: Record<F64Key, Float64Array>;
};

/** A copy of the world's bodies and clock, for an exact restore. */
export function snapshot(w: World, at = 0): Snapshot {
  const f = {} as Record<F64Key, Float64Array>;
  for (const key of F64) f[key] = w[key].slice(0, w.n);
  return { at, time: w.time, carry: w.carry, n: w.n, nextId: w.nextId, accValid: w.accValid, id: w.id.slice(0, w.n), kind: w.kind.slice(0, w.n), f };
}

/** Puts the world back exactly as the snapshot was (merged bodies back, ids back); merge events since are dropped. */
export function restore(w: World, s: Snapshot): void {
  grow(w, s.n);
  for (const key of F64) w[key].set(s.f[key]);
  w.id.set(s.id);
  w.kind.set(s.kind);
  w.n = s.n;
  w.time = s.time;
  w.carry = s.carry;
  w.nextId = s.nextId;
  w.accValid = s.accValid;
  w.orderValid = false;
  w.events = [];
}

/** The rewind ring: one snapshot every `every` seconds of the caller's clock, the last `most` kept (SPEC: one a second, two minutes). */
export type Ring = { every: number; most: number; shots: Snapshot[]; last: number };

export function newRing(every = 1, most = 120): Ring {
  return { every, most, shots: [], last: -Infinity };
}

/** Takes a snapshot if `every` seconds have passed on the caller's clock since the last; true when it took one. */
export function ringTick(ring: Ring, w: World, clock: number): boolean {
  if (clock - ring.last < ring.every) return false;
  ring.last = clock;
  ring.shots.push(snapshot(w, clock));
  if (ring.shots.length > ring.most) ring.shots.shift();
  return true;
}

/**
 * Rewinds to the snapshot `back` places before the newest (0: the newest) and forgets the newer ones, so the world goes
 * on from there. False when the ring holds none that far back (the world is left as it was).
 */
export function ringRestore(ring: Ring, w: World, back = 0): boolean {
  const k = ring.shots.length - 1 - back;
  if (k < 0) return false;
  restore(w, ring.shots[k]);
  ring.shots.length = k + 1;
  ring.last = ring.shots[k].at;
  return true;
}

// ---------------------------------------------------------------------------------------------------------------------
// The aim line

let scratch: World | null = null;

function copyInto(dst: World, src: World): void {
  grow(dst, src.n + 1);
  for (const key of F64) dst[key].set(src[key].subarray(0, src.n));
  dst.id.set(src.id.subarray(0, src.n));
  dst.kind.set(src.kind.subarray(0, src.n));
  dst.n = src.n;
  dst.g = src.g;
  dst.soft = src.soft;
  dst.holeReach = src.holeReach;
  dst.time = src.time;
  dst.carry = src.carry;
  dst.nextId = src.nextId;
  dst.accValid = src.accValid;
  dst.forces = src.forces;
  dst.merging = src.merging;
  dst.orderValid = false;
  dst.events = [];
}

export type Path = {
  /** Points written (xyz each), the start first. */
  points: number;
  /** The id the thrown body merged into, or -1 if it flew the whole time (its id is `thrownId`). */
  hit: number;
  thrownId: number;
};

/**
 * Where `body` would go if thrown now: the start, then a point every `every` steps for `seconds` of sim time, written to
 * `out` as x, y, z (as many as fit). With at most `PATH_WHOLE_MOST` bodies (or `whole`) every body moves and merges
 * exactly as the flight will (the same `substep`, the same step `h`); beyond, only the thrown body moves, through the
 * others' pull as it stands. The world itself is not touched.
 */
export function predictPath(w: World, body: BodyInit, seconds: number, out: Float32Array | Float64Array, options: { every?: number; h?: number; whole?: boolean } = {}): Path {
  const h = options.h ?? w.limits.h;
  const every = Math.max(1, Math.floor(options.every ?? 1));
  const whole = options.whole ?? w.n <= PATH_WHOLE_MOST;
  const steps = Math.max(0, Math.floor(seconds / h + 1e-9));
  const room = Math.floor(out.length / 3);
  let points = 0;
  const put = (px: number, py: number, pz: number): void => {
    if (points >= room) return;
    out[points * 3] = px;
    out[points * 3 + 1] = py;
    out[points * 3 + 2] = pz;
    points += 1;
  };
  if (whole) {
    if (scratch === null) scratch = newWorld({ cap: w.cap + 1 });
    const s = scratch;
    copyInto(s, w);
    const thrownId = addBody(s, body);
    let i = s.n - 1;
    put(s.x[i], s.y[i], s.z[i]);
    for (let k = 1; k <= steps; k += 1) {
      substep(s, h);
      if (i >= s.n || s.id[i] !== thrownId) i = indexOf(s, thrownId);
      if (i < 0) {
        const hit = s.events.find((e) => e.eaten === thrownId);
        return { points, hit: hit ? hit.id : -1, thrownId };
      }
      if (k % every === 0) put(s.x[i], s.y[i], s.z[i]);
    }
    return { points, hit: -1, thrownId };
  }
  // Only the thrown body moves, through the others' pull as it stands (n per step, not n²).
  let px = body.x;
  let py = body.y;
  let pz = body.z;
  let qx = body.vx ?? 0;
  let qy = body.vy ?? 0;
  let qz = body.vz ?? 0;
  const reach = (body.kind === HOLE ? w.holeReach : 1) * (body.r ?? 0.5);
  const e2 = w.soft * w.soft;
  const acc = [0, 0, 0];
  const pull = (): number => {
    let gx = 0;
    let gy = 0;
    let gz = 0;
    let hit = -1;
    for (let j = 0; j < w.n; j += 1) {
      const dx = w.x[j] - px;
      const dy = w.y[j] - py;
      const dz = w.z[j] - pz;
      const d2 = dx * dx + dy * dy + dz * dz;
      const touch = reach + reachOf(w, j);
      if (d2 < touch * touch && hit < 0) hit = w.id[j];
      const r2 = d2 + e2;
      const f = w.m[j] / (r2 * Math.sqrt(r2));
      gx += dx * f;
      gy += dy * f;
      gz += dz * f;
    }
    acc[0] = gx * w.g;
    acc[1] = gy * w.g;
    acc[2] = gz * w.g;
    return hit;
  };
  put(px, py, pz);
  pull();
  const half = h * 0.5;
  for (let k = 1; k <= steps; k += 1) {
    qx += acc[0] * half;
    qy += acc[1] * half;
    qz += acc[2] * half;
    px += qx * h;
    py += qy * h;
    pz += qz * h;
    const hit = pull();
    qx += acc[0] * half;
    qy += acc[1] * half;
    qz += acc[2] * half;
    if (hit >= 0) {
      put(px, py, pz);
      return { points, hit, thrownId: -1 };
    }
    if (k % every === 0) put(px, py, pz);
  }
  return { points, hit: -1, thrownId: -1 };
}

// ---------------------------------------------------------------------------------------------------------------------
// Measures (the checks, the inspector)

export function totalMass(w: World): number {
  let m = 0;
  for (let i = 0; i < w.n; i += 1) m += w.m[i];
  return m;
}

export function momentum(w: World): [number, number, number] {
  let px = 0;
  let py = 0;
  let pz = 0;
  for (let i = 0; i < w.n; i += 1) {
    px += w.m[i] * w.vx[i];
    py += w.m[i] * w.vy[i];
    pz += w.m[i] * w.vz[i];
  }
  return [px, py, pz];
}

/** Kinetic plus (softened) potential energy, the potential matching the pull `allPairs` uses. */
export function energy(w: World): number {
  const e2 = w.soft * w.soft;
  let k = 0;
  let u = 0;
  for (let i = 0; i < w.n; i += 1) {
    k += 0.5 * w.m[i] * (w.vx[i] ** 2 + w.vy[i] ** 2 + w.vz[i] ** 2);
    for (let j = i + 1; j < w.n; j += 1) {
      const dx = w.x[j] - w.x[i];
      const dy = w.y[j] - w.y[i];
      const dz = w.z[j] - w.z[i];
      u -= (w.g * w.m[i] * w.m[j]) / Math.sqrt(dx * dx + dy * dy + dz * dz + e2);
    }
  }
  return k + u;
}

/** Every body's place as float32 x, y, z, less `origin` (a local frame, for drawing or the card); returns how many. */
export function positionsOut(w: World, out: Float32Array, origin: readonly [number, number, number] = [0, 0, 0]): number {
  const count = Math.min(w.n, Math.floor(out.length / 3));
  for (let i = 0; i < count; i += 1) {
    out[i * 3] = w.x[i] - origin[0];
    out[i * 3 + 1] = w.y[i] - origin[1];
    out[i * 3 + 2] = w.z[i] - origin[2];
  }
  return count;
}

// ---------------------------------------------------------------------------------------------------------------------
// The one shape every path wears (CPU all pairs, the octree, the graphics card), so SANDBOX can swap them

export interface Gravity {
  /** 'pairs' (CPU all pairs), 'octree' (CPU Barnes-Hut) or 'card' (the graphics card). */
  readonly path: 'pairs' | 'octree' | 'card';
  /** The bodies as the CPU knows them (on the card path, as of the last readback). */
  readonly world: World;
  add(b: BodyInit): number;
  remove(id: number): boolean;
  set(id: number, b: Partial<BodyInit>): boolean;
  advance(frameSeconds: number, speed: number): Advanced;
  snapshot(at?: number): Snapshot;
  restore(s: Snapshot): void;
  positions(out: Float32Array, origin?: readonly [number, number, number]): number;
  takeEvents(): MergeEvent[];
  dispose(): void;
}

/** The CPU path over a world (all pairs unless `world.forces` was set to another). */
export function cpuGravity(world: World = newWorld(), path: 'pairs' | 'octree' = 'pairs'): Gravity {
  return {
    path,
    world,
    add: (b) => addBody(world, b),
    remove: (id) => removeBody(world, id),
    set: (id, b) => setBody(world, id, b),
    advance: (frameSeconds, speed) => advance(world, frameSeconds, speed),
    snapshot: (at) => snapshot(world, at),
    restore: (s) => restore(world, s),
    positions: (out, origin) => positionsOut(world, out, origin),
    takeEvents: () => takeEvents(world),
    dispose: () => clearWorld(world),
  };
}
