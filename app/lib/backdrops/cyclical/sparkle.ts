/**
 * THE SPARKLE: all the great suns of a galaxy that are too many and too short-lived to visit (Luke, 2026-12-22: "It should be dictated by
 * what's going on with the sun same as real life. All this stuff should be emergent and simulated").
 *
 * It is a RATE AT A PLACE and not suns: how many suns are being born now (THE BOOK, `book.ts`), times the gas at that place, times how
 * hard that gas is pushed just now by the light and the blasts next door. So:
 *   BLUE     soft blue-white points come up along the arms, stay a few seconds and go, thickest where suns are being made;
 *   PRICKS   now and then one ends in a small white prick: a great sun blowing up, far away (7.1 for each 1,000 suns born);
 *   CROWDS   a few steady points where a sun was born in thick gas: the great ones born with it, as long as their cloud lasts;
 *   LATE     when the gas is gone the blue is gone, and only a lone prick comes, anywhere in the disc: an ember that took too much from its
 *            partner (1.1 for each 1,000, from all the births before, by one over their age: 40 million years to 40 billion).
 * No outcome is a setting. What is chosen is how it is shown (`SPARKLE`): how long a point stays, how many births one stands for, and
 * that no more than three pricks begin in any second.
 *
 * WHERE: each point is one of the galaxy's own faint suns (`grains.ts`), picked by the rate there. WHICH, AND WHEN: worked out from the
 * galaxy, its cycle and the moment, in slots of time, each slot by its own number. So everyone sees the same points at the same moment, going
 * backwards undoes them, and with time stopped they hold still. PURE: no clock, no random, no DOM.
 */
import type { Points } from '../starfieldplus/draw-sparkle';
import { EDGE, GREAT_CROWD, RULE, STEPS, eatenOf, type Book } from './book';

export const SPARKLE = {
  /** The one switch. OFF for visitors (Luke, 2026-12-23: "features that need work"). */
  on: false as boolean,
  /** Among how many of the galaxy's faint suns the points are picked (any first part of them is an even sample). */
  among: 6000,
  /** The most blue points at once, and how many there are for each sun of the list born a step (a listed sun stands for `standsFor`). */
  most: 120,
  each: 160,
  /** The gas (thousandths) in which a birth is a whole crowd with great suns in it; in less, that much less. */
  crowdGas: 250,
  /** A birth is felt this many steps (the great ones born with it burn on for a while). */
  lasts: 16,
  /** How long a blue point stays, from and to, and how long it takes to come up and to go (ms). */
  stays: [4500, 9000] as const,
  swell: 1600,
  /** A new few begin every so many ms. */
  slot: 250,
  /** At most one prick to a seat of this length, beginning in the first `early` of it: never more than three begin in a second. */
  seat: 700,
  early: 400,
  /** How long a prick is seen, and for how long before it there is a blue point there (ms). */
  prick: 700,
  before: 4200,
  /** One listed sun stands for this many; of each 1,000 born so many blow up at once, and so many late, by one over their age between these (shares of the cycle: 40 million and 40 billion years). */
  standsFor: 300,
  heavy: 7.1 / 1000,
  late: 1.1 / 1000,
  waits: [0.0004, 0.4] as const,
  /** A crowd lights its cloud in gas this thick (thousandths): so many points, from and to, so far from the sun (from and to, the galaxy's units), coming and going over so many steps. */
  thick: GREAT_CROWD,
  crowd: [3, 8] as const,
  reach: [28, 85] as const,
  edge: 5,
  /** No point nearer a sun you can go to than this (the galaxy's units). */
  clear: 22,
  /** Time running faster than this many times its own pace, the points are dealt anew at twice the length for each doubling: never a flicker. */
  calmTo: 1.5,
  /** Motion off: this many steady faint points at the most, so bright. */
  steady: { most: 90, light: 0.42 },
} as const;

/** The faint suns it picks among (`Grains`), read only. */
export type Faint = { readonly n: number; readonly x: ArrayLike<number>; readonly y: ArrayLike<number>; readonly z: ArrayLike<number> };
export type SparkleInput = {
  /** The galaxy's seed and its cycle's number: another cycle, other points. */
  readonly seed: number;
  readonly cycle: number;
  readonly book: Book;
  readonly suns: ReadonlyArray<{ readonly x: number; readonly y: number; readonly z: number }>;
  readonly faint: Faint;
  /** How much gas there is at a place, and how much it is on an arm, 0 to 1 (`field.ts`). */
  readonly at: (x: number, y: number, z: number) => { readonly gas: number; readonly arm: number };
};
/** A pushed place: from which step, how hard then, and which of the picked suns feel it, by a running sum of how much. */
type Push = { readonly at: number; readonly how: number; readonly near: Near };
type Near = { readonly who: Int32Array; readonly sum: Float64Array; readonly all: number };
type Crowd = { readonly born: number; readonly dies: number; readonly x: number; readonly y: number; readonly z: number };
/** One point of a slot: where, from when, for how long (ms), how bright. A prick has its moment in `from`. */
type Lit = { readonly x: number; readonly y: number; readonly z: number; readonly from: number; readonly stays: number; readonly light: number; readonly blue: boolean };
export type Sparkle = {
  readonly seed: number;
  /** By step: suns born then (as felt a while after), those of them in gas, and the late pricks (a step's). */
  readonly born: Float64Array;
  readonly blue: Float64Array;
  readonly late: Float64Array;
  /** The picked suns, with a running sum of the gas at each, and of how old the place is. */
  readonly x: Float32Array;
  readonly y: Float32Array;
  readonly z: Float32Array;
  readonly gas: Float64Array;
  readonly old: Float64Array;
  readonly pushes: readonly Push[];
  readonly crowds: readonly Crowd[];
  readonly slots: Map<number, readonly Lit[]>;
  readonly seats: Map<number, Lit | null>;
  slotsOf: number;
};

const clamp = (t: number): number => (t <= 0 ? 0 : t >= 1 ? 1 : t);
const smooth = (t: number): number => clamp(t) * clamp(t) * (3 - 2 * clamp(t));
const whole = (v: number): number => (Number.isFinite(v) ? Math.max(0, Math.round(v + EDGE)) : 0);

/** A number 0 to 1 from whole ones: the same everywhere. */
function luck(seed: number, a: number, b: number, salt: number): number {
  let h = Math.imul((seed ^ Math.imul(a, 0x9e3779b1)) >>> 0, 0x5bd1e995) ^ Math.imul(b + 1, 0x85ebca6b) ^ Math.imul(salt + 1, 0x27d4eb2f);
  h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d);
  h = Math.imul(h ^ (h >>> 12), 0x297a2d39);
  h = Math.imul(h ^ (h >>> 15), 0x9e3779b1);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

/** Whose share of a running sum `u` (0 to 1) of it falls in. */
function pick(sum: Float64Array, u: number): number {
  const want = u * sum[sum.length - 1];
  let lo = 0;
  let hi = sum.length - 1;
  while (lo < hi) {
    const mid = (lo + hi) >> 1;
    if (sum[mid] > want) hi = mid;
    else lo = mid + 1;
  }
  return lo;
}

/** A galaxy's sparkle, all at once. */
export function sparkleOf(input: SparkleInput): Sparkle {
  const run = sparkling(input);
  let step = run.next();
  while (!step.done) step = run.next();
  return step.value;
}

/** The same, a little at a time (`next()` as long as there is time). */
export function* sparkling({ seed, cycle, book, suns, faint, at }: SparkleInput): Generator<void, Sparkle, void> {
  // ---- when: how many are born at each step, as they are felt; and the late ones from all of those before ----
  const births = new Float64Array(STEPS + 1);
  const inGas = new Float64Array(STEPS + 1);
  for (let k = 0; k < book.born.length; k += 1) {
    if (book.born[k] < 0 || book.born[k] > STEPS) continue;
    births[book.born[k]] += 1;
    inGas[book.born[k]] += Math.min(1, book.gas[k] / SPARKLE.crowdGas);
  }
  const born = new Float64Array(STEPS + 1);
  const blue = new Float64Array(STEPS + 1);
  const late = new Float64Array(STEPS + 1);
  const left = 1 - 1 / SPARKLE.lasts;
  const [soonest, latest] = SPARKLE.waits;
  const span = Math.log(latest / soonest);
  for (let s = 0; s < Math.min(STEPS, book.until); s += 1) {
    born[s] = (s > 0 ? born[s - 1] * left : 0) + births[s] / SPARKLE.lasts;
    blue[s] = (s > 0 ? blue[s - 1] * left : 0) + inGas[s] / SPARKLE.lasts;
    for (let b = Math.max(0, s - Math.ceil(latest * STEPS)); b <= s; b += 1) {
      if (births[b] === 0) continue;
      const from = Math.max(soonest * STEPS, s - b);
      const to = Math.min(latest * STEPS, s - b + 1);
      if (to > from) late[s] += (births[b] * SPARKLE.standsFor * SPARKLE.late * Math.log(to / from)) / span;
    }
    if (s % 64 === 63) yield;
  }

  const clearOf = (px: number, py: number, pz: number): boolean => {
    for (const s of suns) if ((s.x - px) ** 2 + (s.y - py) ** 2 + (s.z - pz) ** 2 < SPARKLE.clear ** 2) return false;
    return true;
  };
  // ---- where: the galaxy's faint suns, each by the gas round it, and by how old its place is ----
  const n = Math.min(faint.n, SPARKLE.among);
  const x = new Float32Array(n);
  const y = new Float32Array(n);
  const z = new Float32Array(n);
  const gas = new Float64Array(n);
  const old = new Float64Array(n);
  const own = new Float64Array(n);
  for (let i = 0; i < n; i += 1) {
    [x[i], y[i], z[i]] = [faint.x[i], faint.y[i], faint.z[i]];
    const clear = clearOf(x[i], y[i], z[i]);
    const here = at(x[i], y[i], z[i]);
    own[i] = clear ? whole(here.gas * 1000) : 0;
    gas[i] = own[i] + (i > 0 ? gas[i - 1] : 0);
    old[i] = (clear ? whole((1 - 0.85 * here.arm) * 1000) : 0) + (i > 0 ? old[i - 1] : 0);
    if (i % 256 === 255) yield;
  }

  // ---- how hard it is pushed: each FRONT and BLAST of the book, on the gas within its reach ----
  const near = new Map<number, Near>();
  const pushes: Push[] = [];
  const reach2 = RULE.reach * RULE.reach;
  for (const line of book.lines) {
    if (line.what !== 'FRONT' && line.what !== 'BLAST') continue;
    let round = near.get(line.place);
    if (round === undefined) {
      const sun = suns[line.place];
      const who: number[] = [];
      const sum: number[] = [];
      let all = 0;
      for (let i = 0; i < n; i += 1) {
        if (own[i] === 0) continue;
        const d2 = (x[i] - sun.x) ** 2 + (y[i] - sun.y) ** 2 + (z[i] - sun.z) ** 2;
        if (d2 >= reach2) continue;
        const felt = whole((own[i] * (reach2 - d2)) / reach2);
        if (felt === 0) continue;
        all += felt;
        who.push(i);
        sum.push(all);
      }
      round = { who: Int32Array.from(who), sum: Float64Array.from(sum), all };
      near.set(line.place, round);
      yield;
    }
    if (round.all > 0) pushes.push({ at: line.at, how: (line.what === 'BLAST' ? RULE.blast : (RULE.light * book.gas[line.place]) / 1000) / 1000, near: round });
  }

  // ---- the crowds that light a cloud: a few steady points round the birthplace, not on the sun itself ----
  const crowds: Crowd[] = [];
  for (let k = 0; k < book.born.length; k += 1) {
    if (book.born[k] < 0 || book.gas[k] < SPARKLE.thick) continue;
    const [few, many] = SPARKLE.crowd;
    const count = Math.min(many, few + Math.floor(((many - few + 1) * (book.gas[k] - SPARKLE.thick)) / (1000 - SPARKLE.thick)));
    const dies = Math.min(book.until, book.born[k] + eatenOf(book.gas[k], 1));
    for (let j = 0; j < count; j += 1) {
      const turn = (j + 0.7 * luck(seed, k, j, 1)) * 2.4;
      const out = SPARKLE.reach[0] + (SPARKLE.reach[1] - SPARKLE.reach[0]) * Math.sqrt(luck(seed, k, j, 2));
      const c = { born: book.born[k], dies, x: suns[k].x + out * Math.cos(turn), y: suns[k].y + 0.4 * out * (2 * luck(seed, k, j, 3) - 1), z: suns[k].z + out * Math.sin(turn) };
      if (clearOf(c.x, c.y, c.z)) crowds.push(c);
    }
  }
  return { seed: (seed ^ Math.imul(cycle + 1, 0x51ed270b)) >>> 0, born, blue, late, x, y, z, gas, old, pushes, crowds, slots: new Map(), seats: new Map(), slotsOf: 0 };
}

/** One of the picked suns, by the gas round it and how hard that is pushed at `step`; -1: there is no gas. */
export function placeAt(s: Sparkle, step: number, u: number, v: number): number {
  const still = s.gas.length > 0 ? s.gas[s.gas.length - 1] : 0;
  if (still <= 0) return -1;
  let all = still;
  const fade = 1 - 1 / RULE.fade;
  for (const p of s.pushes) if (p.at <= step) all += p.how * p.near.all * fade ** (step - p.at);
  let want = u * all - still;
  if (want < 0) return pick(s.gas, v);
  for (const p of s.pushes) {
    if (p.at > step) continue;
    want -= p.how * p.near.all * fade ** (step - p.at);
    if (want < 0) return p.near.who[pick(p.near.sum, v)];
  }
  return pick(s.gas, v);
}

/** How many blue points there are at a step (0 to `most`): as the births go, never past the most. */
export const blueAt = (s: Sparkle, step: number): number => SPARKLE.most * (1 - Math.exp((-SPARKLE.each * (s.blue[Math.max(0, Math.min(STEPS, step))] ?? 0)) / SPARKLE.most));

/** Points begun in a slot at once, at the most. */
const MEAN = (SPARKLE.stays[0] + SPARKLE.stays[1]) / 2;
const PER_SLOT = Math.ceil((SPARKLE.most * SPARKLE.slot) / MEAN);

/** A slot's points. `long`: how many times as long as at time's own pace everything is (`calmTo`). */
function slotOf(s: Sparkle, long: number, deal: number, slot: number, stepMs: number): readonly Lit[] {
  const out: Lit[] = [];
  const from = slot * SPARKLE.slot * long;
  const step = Math.floor(from / stepMs);
  const chance = (blueAt(s, step) * SPARKLE.slot) / (MEAN * PER_SLOT);
  for (let j = 0; j < PER_SLOT; j += 1) {
    const mine = slot * PER_SLOT + j;
    if (luck(s.seed, mine, deal, 11) >= chance) continue;
    const i = placeAt(s, step, luck(s.seed, mine, deal, 12), luck(s.seed, mine, deal, 13));
    if (i < 0) continue;
    const stays = SPARKLE.stays[0] + (SPARKLE.stays[1] - SPARKLE.stays[0]) * luck(s.seed, mine, deal, 14);
    out.push({ x: s.x[i], y: s.y[i], z: s.z[i], from: from + SPARKLE.slot * long * luck(s.seed, mine, deal, 15), stays: stays * long, light: 0.72 + 0.28 * luck(s.seed, mine, deal, 16), blue: true });
  }
  return out;
}

/** A seat's prick, or none. An ordinary one is where the gas is and has a blue point before it; a late one is anywhere, out of nothing. */
function seatOf(s: Sparkle, long: number, deal: number, seat: number, stepMs: number): Lit | null {
  const from = seat * SPARKLE.seat * long;
  const step = Math.floor(from / stepMs);
  if (step >= STEPS) return null;
  const gassed = s.gas.length > 0 && s.gas[s.gas.length - 1] > 0;
  const young = gassed ? s.born[step] * SPARKLE.standsFor * SPARKLE.heavy : 0;
  const all = young + s.late[step];
  if (all <= 0 || luck(s.seed, seat, deal, 21) >= 1 - Math.exp((-all * SPARKLE.seat * long) / stepMs)) return null;
  const blue = luck(s.seed, seat, deal, 22) * all < young;
  const i = blue ? placeAt(s, step, luck(s.seed, seat, deal, 23), luck(s.seed, seat, deal, 24)) : pick(s.old, luck(s.seed, seat, deal, 24));
  if (i < 0) return null;
  return { x: s.x[i], y: s.y[i], z: s.z[i], from: from + SPARKLE.early * long * luck(s.seed, seat, deal, 25), stays: SPARKLE.prick * long, light: 1, blue };
}

/** Kept while they are near the moment asked for: worked out once each, and the same whenever they are asked. */
const KEEP = 400;
function keep<T>(map: Map<number, T>, key: number, made: T): T {
  if (map.size >= KEEP) map.clear();
  map.set(key, made);
  return made;
}

/** Room for all there can be at once. */
export const SPARKLE_ROOM = 2 * PER_SLOT * (Math.ceil(SPARKLE.stays[1] / SPARKLE.slot) + 2) + 256;
export const newPoints = (): Points => ({ n: 0, x: new Float32Array(SPARKLE_ROOM), y: new Float32Array(SPARKLE_ROOM), z: new Float32Array(SPARKLE_ROOM), light: new Float32Array(SPARKLE_ROOM), white: new Float32Array(SPARKLE_ROOM) });
function put(out: Points, x: number, y: number, z: number, light: number, white: number): void {
  if (light <= 0.02 || out.n >= SPARKLE_ROOM) return;
  const i = out.n;
  out.x[i] = x;
  out.y[i] = y;
  out.z[i] = z;
  out.light[i] = light;
  out.white[i] = white;
  out.n = i + 1;
}

/** How bright a prick is, `t` (0 to 1) of the way through: up at once, and down softly. */
export const prickAt = (t: number): number => (t < 0 || t >= 1 ? 0 : smooth(t / 0.14) * (1 - smooth((t - 0.3) / 0.7)));

/** Where between two doublings of the pace (`calmTo`) one deal of pricks has gone and the next begins (`first`: from time's own pace). */
const TURN = { first: 0.24, later: 0.1 } as const;
/** One deal's pricks, each with the blue point it ends (there before it, and going under it), `share` of their light. */
function pricksOf(s: Sparkle, ms: number, stepMs: number, deal: number, share: number, out: Points): void {
  if (share <= 0) return;
  const long = 2 ** deal;
  const first = Math.max(0, Math.floor((ms - (SPARKLE.prick + SPARKLE.early) * long) / (SPARKLE.seat * long)));
  const last = Math.floor((ms + SPARKLE.before * long) / (SPARKLE.seat * long));
  for (let seat = first; seat <= last; seat += 1) {
    const key = seat * 64 + deal;
    const known = s.seats.get(key);
    const p = known === undefined ? keep(s.seats, key, seatOf(s, long, deal, seat, stepMs)) : known;
    if (p === null) continue;
    const on = ms - p.from;
    if (p.blue) put(out, p.x, p.y, p.z, share * (on < 0 ? smooth(1 + on / (SPARKLE.before * long)) : 1 - smooth(on / p.stays)), 0);
    if (on >= 0) put(out, p.x, p.y, p.z, share * prickAt(on / p.stays), 1);
  }
}

/**
 * The points there are when the cycle (`minutes` long) is `f` (0 to 1) of the way through, into `out`. `pace`: how many times as fast as its own
 * pace time runs (1: everyone's); `still`: motion off.
 */
export function sparkleAt(s: Sparkle, f: number, minutes: number, pace: number, still: boolean, out: Points): Points {
  out.n = 0;
  if (!(f >= 0) || f >= 1 || !(minutes > 0)) return out;
  const ms = f * minutes * 60_000;
  const stepMs = (minutes * 60_000) / STEPS;
  const step = f * STEPS;
  // The crowds: steady, coming and going with their clouds (never quicker on the screen than any other point).
  const edge = Math.max(SPARKLE.edge, (SPARKLE.swell * Math.max(1, Math.abs(pace) || 0)) / stepMs);
  for (const c of s.crowds) if (step > c.born && step < c.dies) put(out, c.x, c.y, c.z, 0.9 * smooth((step - c.born) / edge) * smooth((c.dies - step) / edge), 0);
  if (still) {
    // Motion off: a steady faint blue along the arms, no more of it than there is, and no pricks.
    const { most, light } = SPARKLE.steady;
    const many = (blueAt(s, Math.floor(step)) / SPARKLE.most) * most;
    for (let j = 0; j < many && s.gas.length > 0 && s.gas[s.gas.length - 1] > 0; j += 1) {
      const i = pick(s.gas, luck(s.seed, j, 0, 31));
      put(out, s.x[i], s.y[i], s.z[i], light * Math.min(1, many - j), 0);
    }
    return out;
  }
  const over = Math.log2(Math.max(1, Math.abs(pace) / SPARKLE.calmTo)) || 0;
  const deal = Math.min(40, Math.floor(over));
  const part = Math.min(1, over - deal);
  if (s.slotsOf !== stepMs) {
    // (Another length of cycle is another universe: nothing kept from this one.)
    s.slots.clear();
    s.seats.clear();
    s.slotsOf = stepMs;
  }
  for (let d = deal; d <= (part > 0 ? deal + 1 : deal); d += 1) {
    const share = d === deal ? 1 - part : part;
    const long = 2 ** d;
    const last = Math.floor(ms / (SPARKLE.slot * long));
    const swell = SPARKLE.swell * long;
    for (let slot = Math.max(0, last - Math.ceil(SPARKLE.stays[1] / SPARKLE.slot) - 1); slot <= last; slot += 1) {
      const key = slot * 64 + d;
      const all = s.slots.get(key) ?? keep(s.slots, key, slotOf(s, long, d, slot, stepMs));
      for (const p of all) {
        const on = ms - p.from;
        if (on > 0 && on < p.stays) put(out, p.x, p.y, p.z, share * p.light * smooth(on / swell) * smooth((p.stays - on) / swell), 0);
      }
    }
  }
  // The pricks: from one deal at a time, the longer, so that they never come faster on the screen; as the pace goes by a doubling the one deal's
  // go out before the next one's come in.
  const turn = deal === 0 ? TURN.first : TURN.later;
  if (part <= turn) pricksOf(s, ms, stepMs, deal, deal === 0 ? 1 - part / turn : smooth((turn - part) / 0.4), out);
  else pricksOf(s, ms, stepMs, deal + 1, Math.min(smooth((part - turn) / 0.36), smooth((1 + TURN.later - part) / 0.4)), out);
  return out;
}
