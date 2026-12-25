import { foldGrainAt, KIND, remnantOf, type Remnant } from './fold';
import type { Swarm } from './giants';
import { armAngle, armsOf, RADIUS, type Kind } from './layout';
import { hash } from './rails';
import { lookOf, makeStamp, STAMPS, type Stamp } from './stamps';
import { SURROUND } from './surroundings';
import { fateSteps, makeTide, swingPath, type Fate, type Swing, type Tide, type TideDisc } from './tide';

/**
 * GALAXIES MEET, the making (2026-12-22; `docs/lanes/galaxies-meet/BRIEF.md`): everything slow about one pair of galaxies that
 * collide, worked out once, a slice at a time, for `pair-draw.ts` to draw from. The tide (`tide.ts`) and the fold (`fold.ts`) do the
 * moving; this file deals each galaxy a few thousand grains out of the very stamp the map draws it with, stands the two discs and
 * their pass in space so that the first moment is that stamp, says how much of the bigger disc survives, and makes the stamp of the
 * one galaxy that is left. Pure: no clock, no random, no page.
 *
 * SPACE. The screen's frame is x right, y down, z away from you. A disc's place (u, v) in its oval (the stamp's own axes, 1 at the rim)
 * is u along the long axis and v across it, foreshortened by `flat`: the disc leans away about its long axis, `side` says which way. The
 * pass lies in one plane through the line the two stand on, leaning by a seeded angle. Lengths are in the host's radius (`UNIT` units).
 */

/** One galaxy as the map draws it: `cells` its oval's long half, `flat` short over long, `tilt` its turn on the screen, `size` its own size against its kind's. */
export type Body = { kind: Kind; seed: number; cells: number; flat: number; tilt: number; size: number };
/** What is asked for: the two galaxies, the way from the first to the second on the screen (cells), the form, their gas (0 to 1) and age (0 to 1). */
export type PairAsk = { a: Body; b: Body; dx: number; dy: number; short: boolean; gas: number; age: number };

export const MAKE = {
  /** The most grains a galaxy has (a spiral 200 cells wide shows about this many cells). */
  grains: 4096,
  /** The key moments a whole event has: a grain is worked out at these and moves evenly between them. */
  keys: 1920,
  /** The moment the last of the tails is home (the event ends at 1). */
  home: 1.3,
  /** Star-steps, and grain reads, to a slice. */
  slice: { tide: 1500, grains: 40 },
  /** Tries of a grain's place, and cells of the last stamp, to a slice. */
  deal: 800,
  cells: 400,
  /** How far a grain may be dealt off its even place (radii). */
  stray: 0.07,
  /** The nearest the hearts come at the first pass, in mean radii: least and most, by seed. */
  gap: [1.25, 1.75] as readonly number[],
  /** How far apart they start (and swing back to), in disc widths: least and most. */
  apart: [1.4, 2] as readonly number[],
  /** How many leans of the pass's plane are dealt, the best of them taken. */
  leans: 4,
};
/** The host's radius in the tide's units (a spiral's own). */
export const UNIT = 2200;
const luck = (...parts: number[]): number => hash(...parts) / 4294967296;
const clamp01 = (x: number): number => (x < 0 ? 0 : x > 1 ? 1 : x);
export const ease = (x: number): number => clamp01(x) ** 2 * (3 - 2 * clamp01(x));
type V3 = readonly [number, number, number];
const dot = (p: V3, q: V3): number => p[0] * q[0] + p[1] * q[1] + p[2] * q[2];
const cross = (p: V3, q: V3): V3 => [p[1] * q[2] - p[2] * q[1], p[2] * q[0] - p[0] * q[2], p[0] * q[1] - p[1] * q[0]];

/**
 * HOW MUCH OF THE DISC IS LEFT (0.05 to 0.9): one number for the fold. `ratio` the lighter's mass over the heavier's, `gas` 0 to 1 (gas
 * settles into a disc again), `spin` -1 to 1 (1: the disc turns with the pass, in its plane, and is torn the most), `gap` the closest
 * pass in mean radii (nearer is worse), `age` 0 to 1 (an old disc has little to build again from).
 */
export function discLeft(p: { ratio: number; gas: number; spin: number; gap: number; age: number }): number {
  const blow = Math.pow(clamp01(p.ratio), 0.7);
  const lost = blow * (1.08 - 0.62 * clamp01(p.gas)) * (1 + 0.22 * p.spin) * (1 + 0.45 * (1.5 - p.gap)) * (0.85 + 0.3 * clamp01(p.age));
  return Math.max(0.05, Math.min(0.9, 1 - lost));
}

/** A galaxy's grains: places in its disc (u, v), ranked so that the first few are an even sample of all; the stamp's thickness step (1 to 3) and age shift there; a luck each. */
export type Seeds = { n: number; u: Float32Array; v: Float32Array; tone: Uint8Array; shift: Int8Array; luck: Uint8Array; /** the cells the stamp lights, for an oval of long half 1 */ lit: number; /** Each one's warmth (0 to 1), where the galaxy keeps its own suns (`suns`); of its oval, how much they cover. */ old?: Float32Array; fills?: number };

/** Deal `n` grains out of a stamp: thick where it is thick, evenly spread (a low-discrepancy sequence, not a dice). */
export function seedsOf(stamp: Stamp, n: number): Seeds {
  const work = dealing(stamp, n);
  for (;;) {
    const r = work.next();
    if (r.done === true) return r.value;
  }
}
/** `seedsOf` in slices of `MAKE.deal` tries. */
function* dealing(stamp: Stamp, n: number): Generator<number, Seeds, void> {
  const out: Seeds = { n, u: new Float32Array(n), v: new Float32Array(n), tone: new Uint8Array(n), shift: new Int8Array(n), luck: new Uint8Array(n), lit: 0 };
  const cos = Math.cos(stamp.tilt);
  const sin = Math.sin(stamp.tilt);
  let sum = 0;
  for (let k = 0; k < stamp.dens.length; k += 1) sum += stamp.dens[k] / 255;
  out.lit = sum / (stamp.half * stamp.half);
  // (Three numbers a try, each the multiples of a power of one irrational: any run of them covers the box evenly.)
  const from = luck(stamp.seed, 0x91);
  let i = 0;
  for (let t = 0; i < n && t < n * 400; t += 1) {
    if (t % MAKE.deal === MAKE.deal - 1) yield i;
    // (Each a hair off its even place: seen big, as one going by in front of the view is, the evenness itself was stripes.)
    const u = 2 * ((from + (t + 1) * 0.8191725133961645) % 1) - 1 + MAKE.stray * (luck(stamp.seed, 0x94, t) - 0.5);
    const v = 2 * ((from + (t + 1) * 0.6710436067037893) % 1) - 1 + MAKE.stray * (luck(stamp.seed, 0x95, t) - 0.5);
    const want = (from + (t + 1) * 0.5497004779019703) % 1;
    if (u * u + v * v >= 1) continue;
    const x = u * cos - v * stamp.flat * sin;
    const y = u * sin + v * stamp.flat * cos;
    const at = Math.round(stamp.half + y * stamp.half) * stamp.n + Math.round(stamp.half + x * stamp.half);
    const d = stamp.dens[at];
    if (d === 0 || d / 255 <= want) continue;
    out.u[i] = u;
    out.v[i] = v;
    out.tone[i] = d >= 180 ? 3 : d >= 90 ? 2 : 1;
    out.shift[i] = stamp.shift[at];
    out.luck[i] = hash(stamp.seed, 0x92, i) & 255;
    i += 1;
  }
  out.n = i;
  return out;
}

/** THE SAME GALAXY (GALAXIES MEET 2): the first `n` suns of its own, as the map draws it alone (`giants.ts`), each at its own place with its own tone: the tide takes these, not others dealt in their stead. */
function* sunsOf(swarm: Swarm, seed: number, n: number): Generator<number, Seeds, void> {
  const out: Seeds = { n, u: new Float32Array(n), v: new Float32Array(n), tone: new Uint8Array(n), shift: new Int8Array(n), luck: new Uint8Array(n), lit: 0, old: new Float32Array(n), fills: swarm.fills };
  const at = new Float64Array(4);
  let i = 0;
  for (let k = 0; i < n && k < n * 40; k += 1) {
    if (k % MAKE.deal === MAKE.deal - 1) yield i;
    swarm.place(k, at);
    if (at[2] < 0) continue;
    out.u[i] = at[0];
    out.v[i] = at[1];
    out.tone[i] = toneOut(at[2]);
    (out.old as Float32Array)[i] = at[3];
    out.luck[i] = hash(seed, 0x92, i) & 255;
    i += 1;
  }
  out.n = i;
  return out;
}

/** One galaxy of a pair, ready: its disc in the pass's frame, the turn of its own angle, and which of its sides is the far one. */
export type Side = { body: Body; seeds: Seeds; disc: TideDisc; radius: number; phase: number; side: 1 | -1; grains: { n: number; x: Float32Array; y: Float32Array; z: Float32Array } };
/** One galaxy that is left: its stamp, how much longer its oval is than the host's was, and the older ink it is read in. */
export type Left = { stamp: Stamp; grown: number; /** GALAXIES MEET 2: the suns themselves, host's and visitor's, where they came to rest. */ suns?: readonly [Rest, Rest] };
/** A side's suns at rest: each one's place in its own frame (`REST` to its disc's radius; its tone (0: a tail's, which has no such place) and its warmth. */
export type Rest = { n: number; at: Int16Array; tone: Uint8Array; old: Uint8Array; fills: number; side: Pick<Side, 'side' | 'phase'> };
export const REST = 4096;
/** What the pair keeps of itself at a key moment: each grain's place (own frame, in its disc's radius) and light. */
export type Slot = { key: number; done: [number, number]; at: [Float32Array, Float32Array] };
export type Pair = {
  ask: PairAsk;
  /** Whether the host (the heavier) is the ask's `b`. */
  swapped: boolean;
  sides: [Side, Side];
  /** The pass's axes on the screen: x, y, z of the tide's world. */
  axes: [V3, V3, V3];
  swing: Swing;
  tide: Tide;
  fate: Fate;
  rem: Remnant;
  left: Left;
  kept: number;
  /** The heavier's share of the two masses. */
  heavy: number;
  slots: Slot[];
  bytes: number;
};

/** A disc's axes on the screen: along its long axis, up out of it, across it. */
export function axesOf(flat: number, tilt: number, side: number): [V3, V3, V3] {
  const c = Math.cos(tilt);
  const s = Math.sin(tilt);
  const x: V3 = [c, s, 0];
  const z: V3 = [-s * flat, c * flat, side * Math.sqrt(Math.max(0, 1 - flat * flat))];
  return [x, cross(z, x), z];
}

/** Which way a galaxy as it is stamped turns (`makeStamp`'s `sense`), in its own oval: a spiral trails its arms; a round one has no one way, and answers a pass as a disc turning against it does (no thin tails). */
function turnOf(b: Body): 1 | -1 | 0 {
  if (b.kind !== 'spiral') return 0;
  const arms = armsOf(b.kind, b.seed);
  return armAngle(arms, 0, 0.8 * RADIUS.spiral, 1) - armAngle(arms, 0, 0.4 * RADIUS.spiral, 1) >= 0 ? -1 : 1;
}

const mass = (b: Pick<Body, 'kind' | 'size'>): number => SURROUND.weights[b.kind] * b.size * b.size;
/** Which of two is the host, the heavier: 0 or 1 (the first on a tie). */
export const hostOf = (a: Pick<Body, 'kind' | 'size'>, b: Pick<Body, 'kind' | 'size'>): 0 | 1 => (mass(b) > mass(a) ? 1 : 0);

/** Everything about a pair that is quick to know: which is the host, their masses, the plane and the path of the pass. Where the two stand is read from this alone, long before their grains are made. */
export type Plan = {
  swapped: boolean;
  bodies: [Body, Body];
  seed: number;
  radii: [number, number];
  ratio: number;
  /** The heavier's share of the two masses. */
  heavy: number;
  lay: { side: 1 | -1; own: [V3, V3, V3]; turn: 1 | -1 | 0; up: number }[];
  axes: [V3, V3, V3];
  sense: 1 | -1;
  gap: number;
  swing: Swing;
};
export function planPair(ask: PairAsk): Plan {
  const swapped = hostOf(ask.a, ask.b) === 1;
  const bodies: [Body, Body] = swapped ? [ask.b, ask.a] : [ask.a, ask.b];
  const long = Math.hypot(ask.dx, ask.dy) || 1;
  const way = swapped ? -1 / long : 1 / long;
  const seed = hash(0x6d65, bodies[0].seed, bodies[1].seed);
  const radii: [number, number] = [UNIT, (UNIT * bodies[1].cells) / bodies[0].cells];
  const mean = (radii[0] + radii[1]) / 2;
  const ratio = mass(bodies[1]) / mass(bodies[0]);

  // The pass's plane: it holds the line the two stand on (the path starts along minus x) and leans to you by a seeded angle. Of the few
  // angles dealt, the one the discs lie nearest is taken: a great collision is one that throws tails. Which side of each disc is the far
  // one is not to be seen on the map, so that is dealt too, and the way they pass is the one the heavier turns with, more or less.
  const ax: V3 = [-ask.dx * way, -ask.dy * way, 0];
  const laid = bodies.map((b, d) => {
    const side: 1 | -1 = luck(seed, 3, d) < 0.5 ? 1 : -1;
    return { side, own: axesOf(b.flat, b.tilt, side), turn: turnOf(b) };
  });
  let best = -1;
  let along = 0;
  let axes: [V3, V3, V3] = [ax, ax, ax];
  for (let q = 0; q < MAKE.leans; q += 1) {
    const lean = (0.3 + 0.75 * luck(seed, 1, q)) * (luck(seed, 2, q) < 0.5 ? 1 : -1);
    const z: V3 = [-ax[1] * Math.cos(lean), ax[0] * Math.cos(lean), Math.sin(lean)];
    const y = cross(z, ax);
    const sum = laid[0].turn * dot(laid[0].own[1], y) + ratio * laid[1].turn * dot(laid[1].own[1], y);
    if (Math.abs(sum) <= best) continue;
    best = Math.abs(sum);
    along = sum;
    axes = [ax, y, z];
  }
  const lay = laid.map((l) => ({ ...l, up: dot(l.own[1], axes[1]) }));
  const sense: 1 | -1 = along >= 0 ? 1 : -1;
  const gap = MAKE.gap[0] + (MAKE.gap[1] - MAKE.gap[0]) * luck(seed, 4);
  const apart = Math.max(MAKE.apart[0], Math.min(MAKE.apart[1], ((long / bodies[0].cells) * UNIT) / (2 * mean)));
  const swing = swingPath({ a: { mass: 1, radius: radii[0] }, b: { mass: ratio, radius: radii[1] }, sense, form: ask.short ? 'short' : 'long', gap, apart });

  return { swapped, bodies, seed, radii, ratio, heavy: 1 / (1 + ratio), lay, axes, sense, gap, swing };
}

/** Make a pair: a generator, so no slice is long. It yields the pieces of work done so far. (`plan`: the pair's, if it is known already.) */
// (`suns`, GALAXIES MEET 2: each is the galaxy the map draws alone, sun by sun: the host's and the visitor's own swarm; null: a spiral, whose grains its stamp deals.)
export function* makePair(ask: PairAsk, plan: Plan = planPair(ask), suns: readonly [Swarm | null, Swarm | null] | null = null): Generator<number, Pair, void> {
  const { swapped, bodies, seed, radii, ratio, lay, axes, sense, gap, swing } = plan;
  yield 0;
  const stamps: Stamp[] = [];
  for (const b of bodies) {
    stamps.push(makeStamp(lookOf(b.kind), b.kind, b.seed, STAMPS.half, b.flat, b.tilt));
    yield 0;
  }
  const dealt: Seeds[] = [];
  for (const [d, stamp] of stamps.entries()) {
    const swarm = suns?.[d] ?? null;
    dealt.push(yield* (swarm === null ? dealing(stamp, MAKE.grains) : sunsOf(swarm, stamp.seed, MAKE.grains)));
    yield 0;
  }
  const sides = bodies.map((body, d): Side => {
    const { own, side, turn, up } = lay[d];
    // The disc's up in the pass's frame gives its tilt and bearing (tide.ts: Ry(bearing) . Rx(tilt)); what is left is a turn of its own angle.
    const w = (p: V3): V3 => [dot(p, axes[0]), dot(p, axes[1]), dot(p, axes[2])];
    const upW = w(own[1]);
    const lng = w(own[0]);
    const tilt = Math.acos(Math.max(-1, Math.min(1, upW[1])));
    const bearing = Math.atan2(upW[0], upW[2]);
    const cb = Math.cos(bearing);
    const sb = Math.sin(bearing);
    const z1 = lng[0] * sb + lng[2] * cb;
    const phase = Math.atan2(-lng[1] * Math.sin(tilt) + z1 * Math.cos(tilt), lng[0] * cb - lng[2] * sb);
    const seeds = dealt[d];
    const radius = radii[d];
    const grains = { n: seeds.n, x: new Float32Array(seeds.n), y: new Float32Array(seeds.n), z: new Float32Array(seeds.n) };
    for (let i = 0; i < seeds.n; i += 1) {
      grains.x[i] = radius * (seeds.u[i] * Math.cos(phase) - seeds.v[i] * Math.sin(phase));
      grains.z[i] = radius * (seeds.u[i] * Math.sin(phase) + seeds.v[i] * Math.cos(phase));
    }
    const against: 1 | -1 = up * sense > 0 ? -1 : 1;
    return { body, seeds, radius, phase, side, grains, disc: { mass: d === 0 ? 1 : ratio, radius, turn: turn === 0 ? against : turn, tilt, bearing, seed: body.seed >>> 0 } };
  }) as [Side, Side];
  yield 1;

  let done = 1;
  function* through<T>(work: Generator<number, T, void>): Generator<number, T, void> {
    for (;;) {
      const r = work.next();
      if (r.done === true) return r.value;
      yield (done += 1);
    }
  }
  const m = swing.moments;
  const discs: [TideDisc, TideDisc] = [sides[0].disc, sides[1].disc];
  const tide = yield* through(makeTide(discs[0], discs[1], swing.path, swing.length, MAKE.slice.tide, [], m.fold, swing.mean));
  const fate = yield* through(fateSteps(tide, { pass1: m.pass1, pass2: m.pass2, apo: m.apo }));
  // (A round host has no disc to lose: it stays as it is.)
  const kept = bodies[0].kind !== 'spiral' ? 0.9 : discLeft({ ratio, gas: ask.gas, spin: discs[0].turn * sense * lay[0].up, gap, age: ask.age });
  const rem = yield* through(remnantOf(tide, { discs, fate, swing, seed, kept, grains: [sides[0].grains, sides[1].grains], fEnd: MAKE.home }, MAKE.slice.grains));
  const pair: Pair = { ask, swapped, sides, axes, swing, tide, fate, rem, left: { stamp: stamps[0], grown: 1 }, kept, heavy: plan.heavy, slots: [], bytes: 0 };
  pair.left = yield* through(leftOf(pair));
  if (suns !== null) pair.left.suns = [yield* through(restOf(pair, 0)), yield* through(restOf(pair, 1))];
  const each = (s: Side): number => s.seeds.n * (4 * 2 + 3 + 12);
  const slot = 3 * 16 * (sides[0].seeds.n + sides[1].seeds.n);
  pair.bytes = tide.bytes + rem.bytes + each(sides[0]) + each(sides[1]) + slot + leftBytes(pair.left);
  return pair;
}

const G = [0, 0, 0, 1];
/** Grain `i` of side `d` at moment `f`: its place in its disc's own frame, in its disc's radius, and its light, into `out` at `at`. */
export function grainInto(pair: Pair, f: number, d: 0 | 1, i: number, out: Float32Array | Float64Array, at: number): void {
  const s = pair.sides[d];
  foldGrainAt(pair.tide, pair.rem, f, d, i, G);
  out[at] = (s.grains.x[i] + G[0]) / s.radius;
  out[at + 1] = (s.grains.y[i] + G[1]) / s.radius;
  out[at + 2] = (s.grains.z[i] + G[2]) / s.radius;
  out[at + 3] = G[3];
}

/** The nine numbers that carry a side's own frame to the screen, for an oval of this flatness and tilt now. */
export function toScreen(s: Pick<Side, 'side' | 'phase'>, flat: number, tilt: number): number[] {
  const [x, y, z] = axesOf(flat, tilt, s.side);
  const c = Math.cos(s.phase);
  const n = Math.sin(s.phase);
  // (Own angle less the phase is the oval's own angle.)
  return [0, 1, 2].flatMap((q) => [x[q] * c - z[q] * n, y[q], x[q] * n + z[q] * c]);
}

/** Whether a grain is a tail's: it is still on its way home when the event ends. */
export const isTail = (pair: Pair, d: 0 | 1, i: number): boolean => (pair.rem.gk[d] as Uint8Array)[i] === KIND.stream;

/** How many of a side's grains an oval `cells` long shows: as many as cells its stamp lights, and a few for those that fall on one another. */
export const shownOf = (s: Side, cells: number): number => Math.min(s.seeds.n, Math.max(1, Math.round(DEAL * s.seeds.lit * cells * cells)));
export const DEAL = 1.3;

/**
 * THE GALAXY THAT IS LEFT, as a stamp: the fold's own last moment (every grain but the tails') counted into a small map, its oval taken from how
 * the grains lie, each cell half its own count and half its ring's (a few thousand grains are too few to be smooth). Thickness is the
 * chance that a cell holds a grain, so the stamp lights as many cells as the grains did.
 */
function* leftOf(pair: Pair): Generator<number, Left, void> {
  const px: number[] = [];
  const py: number[] = [];
  const pw: number[] = [];
  const p = new Float64Array(4);
  let [xx, xy, yy] = [0, 0, 0];
  for (const d of [0, 1] as const) {
    const s = pair.sides[d];
    const m = toScreen(s, s.body.flat, s.body.tilt);
    const scale = s.radius / UNIT;
    // (A grain stands for so many cells of an oval of long half 1.)
    const weight = (DEAL * s.seeds.lit * scale * scale) / s.seeds.n;
    for (let i = 0; i < s.seeds.n; i += 1) {
      if (i % MAKE.slice.grains === MAKE.slice.grains - 1) yield i;
      if (isTail(pair, d, i)) continue;
      grainInto(pair, 1, d, i, p, 0);
      const x = (m[0] * p[0] + m[1] * p[1] + m[2] * p[2]) * scale;
      const y = (m[3] * p[0] + m[4] * p[1] + m[5] * p[2]) * scale;
      px.push(x);
      py.push(y);
      pw.push(weight);
      xx += weight * x * x;
      xy += weight * x * y;
      yy += weight * y * y;
    }
  }
  const tilt = 0.5 * Math.atan2(2 * xy, xx - yy);
  const mid = (xx + yy) / 2;
  const off = Math.hypot((xx - yy) / 2, xy);
  const flat = Math.max(0.5, Math.min(1, Math.sqrt(Math.max(0, mid - off) / (mid + off))));
  const [c, n] = [Math.cos(tilt), Math.sin(tilt)];
  const out = (x: number, y: number): number => Math.hypot(x * c + y * n, (y * c - x * n) / flat);
  const far = Float64Array.from(px, (x, i) => out(x, py[i]));
  yield far.length;
  far.sort();
  const grown = far[Math.floor(far.length * 0.985)];
  yield far.length;
  const half = STAMPS.half;
  const side = half * 2 + 1;
  const counts = new Float64Array(side * side);
  for (let i = 0; i < px.length; i += 1) {
    if (i % 2000 === 1999) yield i;
    // Spread over the four cells round it.
    const gx = half + (px[i] / grown) * half;
    const gy = half + (py[i] / grown) * half;
    const [x0, y0] = [Math.floor(gx), Math.floor(gy)];
    if (x0 < 0 || y0 < 0 || x0 >= side - 1 || y0 >= side - 1) continue;
    const [fx, fy] = [gx - x0, gy - y0];
    counts[y0 * side + x0] += pw[i] * (1 - fx) * (1 - fy);
    counts[y0 * side + x0 + 1] += pw[i] * fx * (1 - fy);
    counts[(y0 + 1) * side + x0] += pw[i] * (1 - fx) * fy;
    counts[(y0 + 1) * side + x0 + 1] += pw[i] * fx * fy;
  }
  const rings = new Float64Array(half + 2);
  const cells = new Float64Array(half + 2);
  const ringAt = (i: number, j: number): number => out(i - half, j - half);
  for (let j = 0; j < side; j += 1) for (let i = 0; i < side; i += 1) {
    const r = Math.round(ringAt(i, j));
    if (r <= half) { rings[r] += counts[j * side + i]; cells[r] += 1; }
  }
  const host = pair.sides[0].body;
  const dens = new Uint8Array(side * side);
  const shift = new Int8Array(side * side);
  // (Counts are for ovals of long half 1; a map cell is this much of one.)
  const area = (grown / half) ** 2;
  yield side;
  for (let j = 0, met = 0; j < side; j += 1) for (let i = 0; i < side; i += 1) {
    if ((met += 1) % MAKE.cells === 0) yield met;
    const r = ringAt(i, j);
    if (r >= half) continue;
    const at = j * side + i;
    const lo = Math.floor(r);
    const ring = (q: number): number => rings[q] / Math.max(1, cells[q]);
    const even = ring(lo) + (ring(lo + 1) - ring(lo)) * (r - lo);
    const thick = (0.35 * counts[at] + 0.65 * even) / area;
    // (`loose`: the dither would lay a square lattice where it is thin.)
    dens[at] = Math.round(255 * clamp01(1 - Math.exp(-thick)) * ease((1 - r / half) / 0.45));
    shift[at] = dens[at] === 0 ? 0 : r < 0.16 * half ? 2 : r < 0.55 * half ? 1 : 0;
  }
  return { grown, stamp: { look: 'elliptical', seed: hash(host.seed, pair.sides[1].body.seed), n: side, half, flat, tilt, arms: 0, bar: false, sense: 0, dens, shift, loose: true } };
}

/** What a galaxy that is left takes to keep. */
export const leftBytes = ({ stamp, suns }: Left): number => stamp.dens.byteLength * 2 + (suns === undefined ? 0 : (suns[0].n + suns[1].n) * 8);

/**
 * Side `d`'s suns as the fold leaves them. A giant that ate something is that giant still, its tones by how far out they lie as every giant's on the map; of two discs
 * comes a galaxy that was not there before: bright as thick as it lies (`leftOf`'s map), its wide pale heart with it.
 */
function* restOf(pair: Pair, d: 0 | 1): Generator<number, Rest, void> {
  const s = pair.sides[d];
  const { n } = s.seeds;
  const { stamp, grown } = pair.left;
  const scale = s.radius / UNIT / grown;
  const m = toScreen(s, s.body.flat, s.body.tilt);
  const newly = pair.sides[0].body.kind === 'spiral';
  const lies = (p: Float64Array): number => {
    const x = Math.round(stamp.half * (1 + (m[0] * p[0] + m[1] * p[1] + m[2] * p[2]) * scale));
    const y = Math.round(stamp.half * (1 + (m[3] * p[0] + m[4] * p[1] + m[5] * p[2]) * scale));
    const thick = x < 0 || y < 0 || x >= stamp.n || y >= stamp.n ? 0 : stamp.dens[y * stamp.n + x];
    return thick >= 180 ? 3 : thick >= 90 ? 2 : 1;
  };
  const rest: Rest = { n, at: new Int16Array(n * 3), tone: new Uint8Array(n), old: new Uint8Array(n), fills: newly ? stamp.flat * grown : fillsOf(s), side: { side: s.side, phase: s.phase } };
  const p = new Float64Array(4);
  for (let i = 0; i < n; i += 1) {
    if (i % MAKE.slice.grains === MAKE.slice.grains - 1) yield i;
    grainInto(pair, 1, d, i, p, 0);
    for (let q = 0; q < 3; q += 1) rest.at[i * 3 + q] = Math.max(-32767, Math.min(32767, Math.round(p[q] * REST)));
    // (Each by a line of its own, a hair nearer in or farther out: ridden, one line for all is the hard edge of a ball.)
    rest.tone[i] = isTail(pair, d, i) ? 0 : newly ? lies(p) : toneOut(((Math.hypot(p[0], p[1], p[2]) * s.radius) / UNIT) * (0.5 + luck(s.body.seed, 0x97, i)));
    rest.old[i] = Math.floor(255.99 * (s.seeds.old?.[i] ?? luck(s.body.seed, 0x96, i)));
  }
  return rest;
}
/** How much of the round about it a side's suns cover: its swarm's, or its oval's. */
export const fillsOf = (s: Pick<Side, 'seeds' | 'body'>): number => s.seeds.fills ?? s.body.flat;
/** A sun's tone by how far out it is, as the map's own swarms have it (`swarmAt`). */
export const toneOut = (out: number): number => (out < 0.05 ? 3 : out < 0.12 ? 2 : 1);

/** Make a pair to its end (a film, a check). */
export function runPair(ask: PairAsk, suns: readonly [Swarm | null, Swarm | null] | null = null): Pair {
  const work = makePair(ask, planPair(ask), suns);
  for (;;) {
    const r = work.next();
    if (r.done === true) return r.value;
  }
}
