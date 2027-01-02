import { mix, pixel } from '../engine';
import { heartShareAt, spreadAt, WIDTH } from './cosmology';
import { BY_HOLE, fallen, MASS, massDate, massSide } from './drawing-in';
import { LIT_FROM } from './hole-look';
import { FALL, fallFrom, H, HOLE, holeInto, LAST_SWALLOW, W, type Cycle, type HolePlaces } from './rails';
import { discAcross } from './rim-look';
import { liftsOf } from './lift';
import { type Held } from './one-hole-deep';
import { fallsWhole, layWhole, WHOLE_FALL } from './whole-fall';
import { hotter, lighter } from './own-fire';
import { opensAt, pullsAt, seenAt, turnOf } from './one-hole-pair';
import { add, begin, done, lay } from './one-hole-fast';
import { brightOf, layList, type Laid, putDot, sumsFor, type Sums, anyLeft, BEAM, behind, BEND, bendAll, bendOne, BENDS, CLIP, discAt, DOTS, gasInto, layDiscs, layDots, onlySeen, meet, MEET_HOLES, ONE_HOLE, planeOf, luck, RING, roomAt, roomIn, SAME, shareAt, weightOf, sinceAll, soft, sheetOf, between, starsOf, type Disc, type Hole, type Lens, type Plane, heatedLater, LATER, type Later } from './one-hole';

/**
 * ONE BLACK HOLE, on the map (the law of one hole: `one-hole.ts`; docs/lanes/one-hole/BRIEF.md): which holes there are at a moment, who has become one with
 * whom, and what each has taken. Read by the live map (`sim.ts`) and by THE DRAWING OUT (`mass-draw.ts`).
 *
 * TWO HOLES. On the rails every hole goes its own way for ever, and some go through each other. Here, once two come within `NEAR` of their half widths,
 * they circle, and are one from then on: a BODY, whose weight is theirs together and which stands at their common middle. When that is, is worked out
 * once for a cycle, straight from the rails (`bodiesOf`), so it is the same for everybody at every moment. From the turn on, by THE DRAWING OUT, the map
 * is drawn together, many more meet, and each copy of the map has its own.
 *
 * Lengths are widths of the map, times shares of the cycle, but where it says cells or seconds. Pure: no clock, no random.
 */

/** How near two holes come before they begin to circle, of both half widths; how close the moments are that are looked at. */
export const NEAR = 1.9;
/** (Drawn out, where they are crowded and great: nearly touching.) */
const NEAR_FLAT = 1.25;
const STEP = 0.001;
/** All of a meeting, in shares of a cycle: circling, flowing together, settling (`MEET_HOLES`, seconds of a cycle of 600). */
const CIRCLES = MEET_HOLES.circle / 600;
export const MEETS = (MEET_HOLES.circle + MEET_HOLES.flow + MEET_HOLES.settle) / 600;

/** One hole, or several that have become one. `sx`, `sy`: what is added to each one's place (the way round the map; which copy of it). Is there from `from` until `to`. */
export type Body = { id: number; holes: number[]; sx: number[]; sy: number[]; lead: number; plane: Plane; from: number; to: number };
/** Two of them becoming one from `at` on; `gx`, `gy`: how `b` stood from `a` then. */
export type Union = { a: Body; b: Body; whole: Body; at: number; gx: number; gy: number };
export type Bodies = { bodies: Body[]; unions: Union[] };

/** A sorted list's things at or before `t`. */
function upTo(list: ArrayLike<number>, t: number): number {
  let [lo, hi] = [0, list.length];
  while (lo < hi) {
    const mid = (lo + hi) >> 1;
    if (list[mid] <= t) lo = mid + 1;
    else hi = mid;
  }
  return lo;
}
const massOf = (cycle: Cycle, k: number, f: number, flat: boolean): number => (f < cycle.holes[k].born ? 0 : cycle.holes[k].mass0 + upTo((flat ? cycle.feeds : cycle.takes)[k], f) * cycle.unit);
const nearBy = (d: number, span: number): number => d - span * Math.round(d / span);

/** Every hole at one moment, worked out once for all who ask: its place (never folded), its weight, how much of its heart is grown. */
const momentOf = () => ({ cycle: null as Cycle | null, f: -1, flat: false, side: 1, x: new Float64Array(0), y: new Float64Array(0), mass: new Float64Array(0), share: new Float64Array(0) });
type Moment = ReturnType<typeof momentOf>;
const NOW = momentOf();
/** Another moment than the picture's, asked of a few holes only: just those are worked out, and the picture's are kept. */
const ASIDE = momentOf();
function holesAside(cycle: Cycle & HolePlaces, f: number, flat: boolean, only: readonly number[]): Moment {
  if (NOW.cycle === cycle && NOW.f === f && NOW.flat === flat) return NOW;
  fillIn(ASIDE, cycle, f, flat, only);
  return ASIDE;
}
const asideDone = (): void => void Object.assign(ASIDE, { cycle: null, f: -1 });
function fillIn(at: Moment, cycle: Cycle & HolePlaces, f: number, flat: boolean, only: readonly number[] | null): void {
  const n = cycle.holes.length;
  if (at.x.length !== n) Object.assign(at, { x: new Float64Array(n), y: new Float64Array(n), mass: new Float64Array(n), share: new Float64Array(n) });
  Object.assign(at, { cycle, f, flat, side: massSide(cycle) });
  for (let q = 0; q < (only?.length ?? n); q += 1) {
    const k = only === null ? q : only[q];
    holeInto(cycle, k, f);
    at.x[k] = HOLE.x;
    at.y[k] = HOLE.y;
    at.mass[k] = massOf(cycle, k, f, flat);
    at.share[k] = heartShareAt(f, cycle.holes[k].born, cycle.holes[k].id, cycle.n);
  }
}
function holesAt(cycle: Cycle & HolePlaces, f: number, flat: boolean): Moment {
  if (!(NOW.cycle === cycle && NOW.f === f && NOW.flat === flat)) fillIn(NOW, cycle, f, flat, null);
  return NOW;
}

const AT = { x: 0, y: 0 };
/** Where hole `k` of a body is at `f`: on the map, never folded; or (`flat`) drawn out: along the fall, and across it from the middle. */
function placeOf(cycle: Cycle & HolePlaces, body: Body, n: number, f: number, flat: boolean, now: Moment = holesAt(cycle, f, flat)): void {
  const k = body.holes[n];
  const [x, y] = [now.x[k], now.y[k]];
  if (!flat) {
    AT.x = x + body.sx[n];
    AT.y = y + body.sy[n];
    return;
  }
  const X = now.side * x + body.sx[n];
  const r = fallen(X, f - WIDTH.turn);
  AT.x = r;
  AT.y = ((y + body.sy[n]) * r) / X;
}
/** A body at `f`: its middle (as `placeOf`), its weight, and how grown its holes are. `aside`: at another moment than the picture's. */
export type BodyAt = { x: number; y: number; mass: number; grown: number };
export function bodyAt(cycle: Cycle & HolePlaces, body: Body, f: number, flat: boolean, grownOf: ((k: number) => number) | null = null, aside = false): BodyAt {
  let [x, y, mass, grown] = [0, 0, 0, 0];
  const now = aside ? holesAside(cycle, f, flat, body.holes) : holesAt(cycle, f, flat);
  for (let n = 0; n < body.holes.length; n += 1) {
    const k = body.holes[n];
    // (One not yet born weighs next to nothing, but it is somewhere.)
    const m = Math.max(1e-6, now.mass[k]);
    placeOf(cycle, body, n, f, flat, now);
    x += AT.x * m;
    y += AT.y * m;
    mass += m;
    grown += m * (grownOf === null ? now.share[k] : grownOf(k));
  }
  // (Nobody has it but this one: it is let go, or it would keep its universe in the next one.)
  if (aside) asideDone();
  return { x: x / mass, y: y / mass, mass, grown: grown / mass };
}
/** How far off a body stood at the turn, along the fall: what the edge's dates go by. */
export function farOf(cycle: Cycle & HolePlaces, body: Body, f: number): number {
  let [X, mass] = [0, 0];
  const now = holesAt(cycle, f, true);
  for (let n = 0; n < body.holes.length; n += 1) {
    const k = body.holes[n];
    const m = Math.max(1e-6, now.mass[k]);
    X += (now.side * now.x[k] + body.sx[n]) * m;
    mass += m;
  }
  return X / mass;
}

/** `great`: a hole's half width once it is a great dark, and how far it has grown to it (`mass-draw.ts`; handed in, for that file reads this one). */
export type Great = { size: (mass: number) => number; grown: (f: number) => number; from: number; slide: (Y: number) => number; rows: number };

function join(a: Body, b: Body, cycle: Cycle & HolePlaces, at: number, flat: boolean, id: number): Union {
  const [pa, pb] = [bodyAt(cycle, a, at, flat), bodyAt(cycle, b, at, flat)];
  const heavy = pa.mass >= pb.mass ? a : b;
  a.to = at;
  b.to = at;
  const whole: Body = { id, holes: [...a.holes, ...b.holes], sx: [...a.sx, ...b.sx], sy: [...a.sy, ...b.sy], lead: heavy.lead, plane: heavy.plane, from: at + MEETS, to: Infinity };
  return { a, b, whole, at, gx: pb.x - pa.x, gy: pb.y - pa.y };
}

/** Everything that meets from `from` to `to`, a step at a time; `loose`: those there are to begin with. */
function* gather(cycle: Cycle & HolePlaces, out: Bodies, from: number, to: number, flat: boolean, great: Great | null): Generator<void, void> {
  const spread = spreadAt(WIDTH.turn - 1e-9);
  const list: { body: Body; x: number; y: number; r: number }[] = [];
  // (Every step is a whole number of them from the start, so the map drawn out begins from the same meetings.)
  const step = flat ? STEP * 1.5 : STEP;
  const steps = Math.round((to - from) / step);
  for (let q = 0; q < steps; q += 1) {
    yield;
    const f = from + q * step;
    list.length = 0;
    for (const body of out.bodies) {
      if (!(f >= body.from && f < body.to)) continue;
      if (flat && fallen(farOf(cycle, body, f), f - WIDTH.turn) <= 0) continue;
      const at = bodyAt(cycle, body, f, flat);
      if (!(holesAt(cycle, f, flat).mass[body.lead] > 0)) continue;
      const was = (discAcross(at.mass) * at.grown) / (flat ? spread : spreadAt(f));
      const r = great !== null && flat ? was + (great.size(at.mass) - was) * great.grown(f) : was;
      list.push({ body, x: flat ? at.x : at.x - Math.floor(at.x), y: at.y, r });
    }
    list.sort((a, b) => a.x - b.x || a.body.id - b.body.id);
    const most = 2 * NEAR * list.reduce((v, l) => Math.max(v, l.r), 0);
    const n = list.length;
    for (let i = 0; i < n; i += 1) for (let j = i + 1; j < i + n; j += 1) {
      const round = j >= n;
      if (round && flat) break;
      const [a, b] = [list[i], list[j % n]];
      if (b.x + (round ? 1 : 0) - a.x > most) break;
      if (a.body === b.body || a.body.to <= f || b.body.to <= f) continue;
      const dx = flat ? b.x - a.x : nearBy(b.x - a.x, W);
      const dy = flat ? b.y - a.y : nearBy(b.y - a.y, H);
      const reach = (flat ? NEAR_FLAT : NEAR) * (a.r + b.r);
      if (dx * dx + dy * dy > reach * reach) continue;
      // (Not when the edge of the dark is at either before they are one.)
      if (flat && WIDTH.turn + Math.min(massDate(farOf(cycle, a.body, f)), massDate(farOf(cycle, b.body, f))) < f + MEETS * 1.5) continue;
      if (!flat) {
        // Its holes are counted from here on by the way round that is short from the other's.
        const [pa, pb] = [bodyAt(cycle, a.body, f, false), bodyAt(cycle, b.body, f, false)];
        const [mx, my] = [W * Math.round((pb.x - pa.x) / W), H * Math.round((pb.y - pa.y) / H)];
        b.body.sx = b.body.sx.map((v) => v - mx);
        b.body.sy = b.body.sy.map((v) => v - my);
      }
      const union = join(a.body, b.body, cycle, f, flat, out.bodies.length + 1);
      out.unions.push(union);
      out.bodies.push(union.whole);
    }
  }
}

type Making = Generator<void, Bodies>;
const KEPT = new WeakMap<Cycle, { live?: Bodies; flat?: Bodies; law?: string; making?: { flat: boolean; law: string; steps: Making } }>();
const lawNow = (): string => `${MASS.far} ${MASS.end} ${MASS.share}`;
/** From when on holes can meet: before it each goes alone, and nothing has to be worked out. */
const MEET_FROM = LIT_FROM - 0.05;
const aloneOf = (cycle: Cycle): Bodies => ({ unions: [], bodies: cycle.holes.map((hole, k) => ({ id: k, holes: [k], sx: [0], sy: [0], lead: k, plane: planeOf(hole.id), from: 0, to: Infinity })) });
function* liveSteps(cycle: Cycle & HolePlaces): Making {
  const live = aloneOf(cycle);
  yield* gather(cycle, live, MEET_FROM, LAST_SWALLOW, false, null);
  return live;
}
/** Some of that work ahead of time, `steps` moments of it (`great`: for THE DRAWING OUT); true once there is nothing left to do. Whoever asks before it is done has the rest done at once: the same. */
export function bodiesAhead(cycle: Cycle & HolePlaces, great: Great | null, steps: number): boolean {
  let kept = KEPT.get(cycle);
  if (kept === undefined) KEPT.set(cycle, (kept = {}));
  const flat = great !== null && kept.live !== undefined;
  const law = lawNow();
  if (kept.live !== undefined && (great === null || (kept.flat !== undefined && kept.law === law))) return true;
  if (kept.making === undefined || kept.making.flat !== flat || kept.making.law !== law) kept.making = { flat, law, steps: flat && great !== null ? flatSteps(cycle, great) : liveSteps(cycle) };
  for (let n = 0; n < steps; n += 1) {
    const next = kept.making.steps.next();
    if (next.done !== true) continue;
    Object.assign(kept, flat ? { flat: next.value, law } : { live: next.value }, { making: undefined });
    break;
  }
  return false;
}
/** The holes of a cycle, and who becomes one with whom: until the end by the rails as they are, or (`great`) from the turn on drawn out. Worked out once. */
export function bodiesOf(cycle: Cycle & HolePlaces, great: Great | null = null): Bodies {
  while (!bodiesAhead(cycle, great, Infinity));
  const kept = KEPT.get(cycle);
  return (great === null ? kept?.live : kept?.flat) as Bodies;
}
function* flatSteps(cycle: Cycle & HolePlaces, great: Great): Making {
  // As it is at the turn (by the same steps, so the same meetings), then every copy of it.
  const before = bodiesOf(cycle);
  const flat: Bodies = { bodies: [], unions: [] };
  const side = massSide(cycle);
  const copyOf = (body: Body, base: Body, row: number, m: number, from: number): Body => {
    const [x0, y0] = homeOf(cycle, base);
    const Y = y0 - Math.floor(y0 / H) * H - H / 2 + row * H;
    // (Every hole of a body, and both of a pair, go with the first one's copy.)
    const shift = (side === 1 ? MASS.far - 0.5 - Math.floor(x0) : MASS.far + 0.5 + Math.floor(x0)) + great.slide(Y) + m;
    return { ...body, id: flat.bodies.length, sx: body.sx.map((v) => (side === 1 ? v : -v) + shift), sy: body.sy.map((v) => v - Math.floor(y0 / H) * H - H / 2 + row * H), from, to: Infinity };
  };
  const each = (base: Body, put: (row: number, m: number) => void): void => {
    for (let row = -great.rows; row <= great.rows; row += 1) for (let m = -3; m <= 3; m += 1) {
      const trial = copyOf(base, base, row, m, 0);
      const X = farOf(cycle, trial, WIDTH.turn);
      if (X >= great.from && X <= MASS.end) put(row, m);
    }
  };
  for (const body of before.bodies) if (body.from <= WIDTH.turn && body.to > WIDTH.turn) each(body, (row, m) => flat.bodies.push(copyOf(body, body, row, m, 0)));
  for (const union of before.unions) if (union.at <= WIDTH.turn && union.at + MEETS > WIDTH.turn) each(union.a, (row, m) => {
    const a = copyOf(union.a, union.a, row, m, 0);
    const b = copyOf(union.b, union.a, row, m, 0);
    const whole = copyOf(union.whole, union.a, row, m, union.at + MEETS);
    flat.bodies.push(whole);
    flat.unions.push({ a: { ...a, to: union.at }, b: { ...b, to: union.at }, whole, at: union.at, gx: side * union.gx, gy: union.gy });
  });
  for (let n = 0; n < flat.bodies.length; n += 1) flat.bodies[n].id = n;
  yield* gather(cycle, flat, WIDTH.turn, LAST_SWALLOW, true, great);
  return flat;
}
/** Where a body's first hole is at the turn, unfolded. */
function homeOf(cycle: Cycle & HolePlaces, body: Body): [number, number] {
  placeOf(cycle, body, 0, WIDTH.turn, false);
  return [AT.x, AT.y];
}

/* ---------------------------------------------------------------- what each has taken */

type Meals = { at: Float32Array[]; who: Int32Array[]; beam: Float32Array[]; from: Float32Array };
const MEALS = new WeakMap<Cycle, Meals>();
/** The galaxies each hole takes, by when; how much of each is thrown out again (only where many go in together); and where each fell from (asked for when it is needed). */
export function mealsOf(cycle: Cycle): Meals {
  let meals = MEALS.get(cycle);
  if (meals !== undefined) return meals;
  const { swallow, owner, by, ignite, matter } = cycle;
  const lists: number[][] = cycle.holes.map(() => []);
  for (let i = 0; i < matter.n; i += 1) if (by[i] === BY_HOLE && swallow[i] < Infinity && swallow[i] > ignite[i] + FALL) lists[owner[i]].push(i);
  meals = { at: [], who: [], beam: [], from: new Float32Array(matter.n * 2).fill(NaN) };
  for (const list of lists) {
    const who = Int32Array.from(list).sort((a, b) => swallow[a] - swallow[b] || a - b);
    const at = Float32Array.from(who, (i) => swallow[i]);
    meals.who.push(who);
    meals.at.push(at);
    meals.beam.push(Float32Array.from(at, (t) => 0.2 * soft((upTo(at, t + 0.005) - upTo(at, t - 0.005) - FEAST.from) / (FEAST.full - FEAST.from))));
  }
  MEALS.set(cycle, meals);
  return meals;
}
/** How many galaxies in a hundredth of a cycle make a hole throw some of them out again, and throw the most. */
export const FEAST = { from: 7, full: 20 };

/** So many seconds the web's drawing of a near galaxy takes to give way to its own stars, one by one. */
const TAKES = 0.5;
const cameOver = (since: number, seconds: number): number => Math.min(1, (since * seconds) / TAKES);
/** Near by: the galaxies still giving way, each with how far it has: the web draws them, and `giveWay` takes cell after cell of that away. */
export function givingWay(cycle: Cycle, f: number, minutes: number): { i: number; part: number }[] {
  const out: { i: number; part: number }[] = [];
  const meals = mealsOf(cycle);
  const over = TAKES / (minutes * 60);
  for (let k = 0; k < cycle.holes.length; k += 1) for (let q = upTo(meals.at[k], f + FALL - over); q < meals.at[k].length && meals.at[k][q] <= f + FALL; q += 1) out.push({ i: meals.who[k][q], part: (f + FALL - meals.at[k][q]) / over });
  return out;
}
export function giveWay(pixels: Uint32Array, w: number, h: number, x: number, y: number, reach: number, part: number): void {
  for (let b = Math.max(0, Math.floor(y - reach)); b <= Math.min(h - 1, y + reach); b += 1) for (let a = Math.max(0, Math.floor(x - reach)); a <= Math.min(w - 1, x + reach); a += 1) {
    if (luck(a - Math.floor(x), b - Math.floor(y), 91) < part) pixels[b * w + a] = 0;
  }
}

/** The galaxies falling into a hole at `f`: 1 (drawn here, star by star, and not by the web). */
let falling = new Uint8Array(0);
export function fallingAt(cycle: Cycle, f: number): Uint8Array {
  if (falling.length !== cycle.matter.n) falling = new Uint8Array(cycle.matter.n);
  falling.fill(0);
  const meals = mealsOf(cycle);
  for (let k = 0; k < cycle.holes.length; k += 1) {
    const at = meals.at[k];
    for (let q = upTo(at, f); q < at.length && at[q] <= f + FALL; q += 1) falling[meals.who[k][q]] = 1;
  }
  return falling;
}

/* ---------------------------------------------------------------- the picture */

/**
 * What the map says of itself. `cell`: a place (as `placeOf` gives it) in cells; `s`: cells a width; `disc`: a hole's half width in cells by its weight and
 * how grown it is; `grown`: that of each; `ink`: a galaxy's; `size`: how big it is drawn (cells, half); `one`: it is one with another; `minutes` of a cycle.
 */
export type HolesAsk = {
  w: number; h: number; f: number; minutes: number; ground: number; s: number; flat: Great | null;
  cell: (x: number, y: number) => { x: number; y: number };
  disc: (mass: number, grown: number) => number; grown: ((k: number) => number) | null;
  ink: (i: number) => number; size: (i: number) => number; one: (i: number) => boolean;
  /** The same at another moment of the cycle, a little before or after this one, all of it: also how far the map has spread by then. */
  at?: (f: number) => HolesAsk;
  /** All that says how it is looked at, but for the moment: where the camera is, the picture's size, its colours, the way of seeing. The same view is the very same. */
  look?: readonly unknown[];
  /** Whose picture it is: its cycle, by which what stands of its bend is kept. */
  of?: object;
  /** How the picture goes round, in cells (0: it doesn't). */
  ws: number; hs: number;
  /** Galaxies are near enough to have a shape: one gives way to its own stars little by little (`TAKES`). */
  near?: boolean;
  /** The map is open in depth: how many times as far from the picture's middle a galaxy is seen as it would be at its hole's own depth (and `size` is as it is seen there). */
  deep?: (i: number) => number;
  /** The edge of the dark's hold on a body: where it is drawn and how it is pulled (`mass-draw.ts`). Null: it is not to be drawn. */
  edge?: (body: Body, at: { x: number; y: number }, r: number) => { x: number; y: number; r: number; near: number; bend: number; pull: Hole['pull']; still: boolean; shown: number } | null;
  /** THE SHARED PULSE (`sim.ts` REALM): how much brighter every ring burns in this picture, 0 to 1. Not of `look`: what is kept of the rings is kept unlit, and lit as it is laid, so that all burn on the same frame. */
  glow?: number;
};
/** So many cells a hole is brought in, on a map that is shown once: by its own count it may stand past the map's border. */
export type Fold = { dx: number; dy: number };
const NO_FOLD: Fold = { dx: 0, dy: 0 };
/** A hole with what is round it: whose galaxies (`body`); `into`: what it is becoming one with another as, and how far it is that already (0 to 1): by that many its ring is as full and as hot as that one's will be. */
export type Ring = { hole: Hole; body: Body; fold: Fold; into?: { body: Body; part: number } };
/** One hole on the picture, or two becoming one: its rings (with whose galaxies are in each), its discs, what bends. */
export type Shown = { id: number; mass: number; rings: Ring[]; discs: Disc[]; neck: number; lenses: Lens[]; near: number;
  /** A TINY RING (`TINY`): what to ask for it, at its own moment. */
  then?: HolesAsk;
  /** One that has eaten no galaxy: the gas where it stands falls into it (`droppedAt`). */
  gas?: { hole: Hole; id: number; clock: number; inks: readonly [number, number, number] } };

const WHITE = pixel(255, 255, 255);
/** (A small hole's bend reaches farther for its size too, by half as much as its ring stands farther out.) */
const lensOf = ({ x, y, r }: Lens, bend = 1): Lens => ({ x, y, r: bend * r * (r > 0 ? 0.45 + 0.55 * roomAt(r) : 1) });
/** What was asked last, and what there was: for the check. */
export const LAST = { ask: null as HolesAsk | null, shown: [] as Shown[] };
/** Every hole of the picture now. */
export function shownNow(cycle: Cycle & HolePlaces, now: HolesAsk): Shown[] {
  const { f, flat } = now;
  const ask = now;
  const all = f < MEET_FROM ? aloneOf(cycle) : bodiesOf(cycle, flat);
  const out: Shown[] = [];
  const [zero, unit] = [ask.cell(0, 0), ask.cell(W, H)];
  const foldOf = (x: number, y: number): Fold => (flat !== null || ask.ws > 0 || ask.hs > 0 ? NO_FOLD : { dx: -Math.floor(x / W) * (unit.x - zero.x), dy: -Math.floor(y / H) * (unit.y - zero.y) });
  const [tinies, still] = tiniesNow(cycle, now);
  const one = (body: Body, given: Fold | null = null, ask: HolesAsk = now): { hole: Hole; at: BodyAt; near: number; bend: number; fold: Fold } | null => {
    const { f } = ask;
    const at = bodyAt(cycle, body, f, flat !== null, ask.grown, ask !== now);
    let r = ask.disc(at.mass, at.grown);
    if (!(r > 0) || !(massOf(cycle, body.lead, f, flat !== null) > 0)) return null;
    let place = ask.cell(at.x, at.y);
    const fold = given ?? foldOf(at.x, at.y);
    if (fold !== NO_FOLD) place = { x: place.x + fold.dx, y: place.y + fold.dy };
    let [near, bend] = [0, 1];
    const hole: Hole = { x: 0, y: 0, r, plane: body.plane };
    if (ask.edge !== undefined) {
      const held = ask.edge(body, place, r);
      if (held === null) return null;
      place = held;
      ({ near, bend, r } = held);
      Object.assign(hole, { r, pull: held.pull, still: held.still, shown: held.shown });
    }
    Object.assign(hole, { x: place.x, y: place.y });
    return { hole, at, near, bend, fold };
  };
  for (const body of all.bodies) {
    if (!(f >= body.from && f < body.to)) continue;
    const it = one(body);
    if (it === null) continue;
    const alone = ({ at, hole, fold, bend, near }: NonNullable<typeof it>): Shown => ({ id: body.id, mass: at.mass, rings: [{ hole, body, fold }], discs: [discAt(hole.x, hole.y, hole.r)], neck: 0, lenses: [lensOf(hole, bend)], near });
    if (!isTiny(ask, it.hole) || tinies === null) {
      out.push(alone(it));
      continue;
    }
    // (As it is at its own moments, all of it.)
    const kept = tinyNow(tinies, ask, body, still, (then) => {
      const was = one(body, null, then);
      return was === null ? null : { ...alone(was), then };
    });
    if (kept.is.shown !== null) out.push(kept.is.shown);
  }
  for (const union of all.unions) {
    if (!(f >= union.at && f < union.at + MEETS)) continue;
    // (The two go in together, by where the first one is.)
    const a = one(union.a);
    const b = one(union.b, a?.fold ?? null);
    // (One of a pair just born may not be there to see yet: the other goes on alone.)
    if (a === null || b === null) {
      const [it, body] = a !== null ? [a, union.a] : [b, union.b];
      if (it !== null) out.push({ id: union.whole.id, mass: it.at.mass, rings: [{ hole: it.hole, body, fold: it.fold }], discs: [discAt(it.hole.x, it.hole.y, it.hole.r)], neck: 0, lenses: [lensOf(it.hole, it.bend)], near: it.near });
      continue;
    }
    const mass = a.at.mass + b.at.mass;
    const share = b.at.mass / mass;
    const [g0, g1] = [ask.cell(0, 0), ask.cell(union.gx, union.gy)];
    const met = meet({ a: a.hole, b: b.hole, whole: ask.disc(mass, a.at.grown * (1 - share) + b.at.grown * share), left: (CIRCLES - (f - union.at)) * 600, pace: 1, share }, g1.x - g0.x, g1.y - g0.y);
    out.push({ id: union.whole.id, mass, rings: [{ hole: met.a, body: union.a, fold: a.fold, into: { body: union.whole, part: met.settles } }, { hole: met.b, body: union.b, fold: b.fold, into: { body: union.whole, part: met.settles } }], discs: met.discs, neck: met.neck, lenses: met.lenses.map((l) => lensOf(l, Math.min(a.bend, b.bend))), near: Math.max(a.near, b.near) });
  }
  if (flat === null) pairUp(ask, all, out);
  Object.assign(LAST, { ask, shown: out });
  return out;
}
/** Two that are near each other, each alone yet: what goes round them goes by both (`one-hole-pair.ts`). Each goes by the one that is nearest for its size, and the less by it the nearer a third one is. */
function pairUp({ ws, hs, cell }: HolesAsk, all: Bodies, shown: readonly Shown[]): void {
  const alone = shown.filter((one) => one.rings.length === 1 && one.lenses.length === 1 && one.discs.length === 1);
  const holes = alone.map((one) => one.rings[0].hole);
  const planes = holes.map((hole) => hole.plane);
  const zero = cell(0, 0);
  holes.forEach((hole, n) => {
    const sees = seenAt(hole.r);
    if (sees <= 0) return;
    let [best, apart, next, dx, dy] = [-1, Infinity, Infinity, 0, 0];
    holes.forEach((other, q) => {
      if (q === n) return;
      const [x, y] = [ws > 0 ? nearBy(other.x - hole.x, ws) : other.x - hole.x, hs > 0 ? nearBy(other.y - hole.y, hs) : other.y - hole.y];
      const far = Math.sqrt(x * x + y * y) / (other.r + hole.r);
      if (far < apart) [best, apart, next, dx, dy] = [q, far, apart, x, y];
      else if (far < next) next = far;
    });
    if (best < 0) return;
    const sure = sees * seenAt(holes[best].r) * soft((next / apart - 1) * 2.5);
    const opens = opensAt(apart) * sure;
    if (!(opens > 0)) return;
    const mine = alone[n].mass > alone[best].mass || (alone[n].mass === alone[best].mass && alone[n].id < alone[best].id);
    const flat = sheetOf(mine ? planes[n] : planes[best]);
    // (Counted on from how they stand when they begin to circle, if they ever do.)
    const [a, b] = [alone[n].rings[0].body, alone[best].rings[0].body];
    const union = all.unions.find((u) => (u.a === a && u.b === b) || (u.a === b && u.b === a));
    hole.plane = between(planes[n], flat, opens);
    const way = hole.plane.by < 0 ? -1 : 1;
    let faces = turnOf(dx, dy * way);
    if (union !== undefined) {
      const at = cell(union.gx, union.gy);
      const was = turnOf(at.x - zero.x, (at.y - zero.y) * way) + (union.a === a ? 0 : 0.5);
      faces -= Math.round(faces - was);
    }
    hole.pair = { dx, dy, r: holes[best].r, pulls: pullsAt(apart) * sure, faces, settles: 0 };
  });
}

/**
 * How many of a galaxy's stars go in to be seen (`least`, `most`; where more than `crowd` have gone into one hole not long ago, fewer each, down to `crowded`: together they are as much to see).
 * How many a full ring has room for: `roomIn`; and how many galaxies make it half full (`few`).
 */
const STARS = { least: 6, crowded: 1.6, crowd: 160, most: 1000, few: 16 };
/**
 * How a hole feeds, by one law: what fell in lately (`lately`, of a cycle; each meal comes on and dies away little by little, `on`), against its own weight: at `half` galaxies for each
 * of it half as well as can be, and never quite that: so of a mapful of holes some glow, some are dull and some dark, whenever one looks. A great hole needs far more to glow as a small one does. (Heat goes by the power of three quarters of that.)
 */
const FEEDS = { on: 0.002, lately: 0.045, half: 7, most: 1.1 };
function feastOf(now: Moment, meals: Meals, body: Body, f: number): number {
  let [sum, mass] = [0, 0];
  for (const k of body.holes) {
    mass += now.mass[k];
    const at = meals.at[k];
    for (let q = upTo(at, f - FEEDS.lately); q < at.length && at[q] <= f; q += 1) sum += soft((f - at[q]) / FEEDS.on) * (1 - soft((f - at[q]) / FEEDS.lately));
  }
  const v = Math.sqrt(sum / Math.max(1e-6, sum + mass * FEEDS.half));
  return Math.min(1, FEEDS.most * v * Math.sqrt(v));
}
/** How many galaxies a body has in its ring. */
function takenBy(meals: Meals, body: Body, f: number): number {
  let taken = 0;
  for (const k of body.holes) taken += upTo(meals.at[k], f) - upTo(meals.at[k], f - (RING.life + RING.longer));
  return taken;
}
/** The galaxy being laid: one of these for all of them, thousands a picture. */
const MEAL = { id: 1, at: 0.5, fall: 0.5, dx: 0.5, dy: 0.5, size: 0.5, flat: 0.45, inks: (): readonly [number, number, number] => inksNow(MEAL.id - 1), stars: 0.5, stay: 0.5, beam: 0.5, comes: 0.5, mx: 0.5, my: 0.5 };
/** (And what all of a ring's have in common, for the quick way.) */
const LIKE = { ...MEAL };
const likeInks = (): readonly [number, number, number] => inksNow(LIKE.id - 1);
/** What each galaxy weighs (`weightOf`), once asked for. */
const WEIGHS = new Float64Array(SAME.ids);
const weighs = (id: number): number => (id >= SAME.ids ? weightOf(id) : WEIGHS[id] > 0 ? WEIGHS[id] : (WEIGHS[id] = weightOf(id)));
/** The dots of one ring into `DOTS`: every galaxy it has taken not long ago, and those falling. `copy`: of this one copy of it on a map that goes round, so many cells off, and what of it is off the picture is not worked out. */
export function ringOf(cycle: Cycle & HolePlaces, ask: HolesAsk, { hole: given, body, fold = NO_FOLD, into }: Omit<Ring, 'fold'> & { fold?: Fold }, copy: { dx: number; dy: number } | null = null): void {
  const { f, flat } = ask;
  const before = DOTS.n;
  const now = holesAside(cycle, f, flat !== null, body.holes);
  const hole = copy === null ? given : { ...given, x: given.x + copy.dx, y: given.y + copy.dy };
  const [ws, hs] = copy === null ? [ask.ws, ask.hs] : [0, 0];
  inksOf(ask);
  const meals = mealsOf(cycle);
  const seconds = ask.minutes * 60;
  // (The last to go: one of the longest lives, and its beam.)
  const [zero, unit] = [ask.cell(0, 0), ask.cell(1, 1)];
  const [ux, uy] = [unit.x - zero.x, unit.y - zero.y];
  const past = RING.life + RING.longer + RING.lag * FALL + 7 / seconds;
  const reach = hole.r * 11;
  // (On the live map one is never passed over: a galaxy that falls to a hole off the picture may be on it, and where the map goes round, a copy of the hole.)
  if (flat !== null && (hole.x < -reach || hole.x > ask.w + reach || hole.y < -reach || hole.y > ask.h + reach)) return;
  const { away, wide, off, dark } = offPicture(hole, ask, ws === 0 && hs === 0);
  // As many dots as a ring of its size has room for once it feeds well, and by what it has taken: little, a few; nothing for long, none.
  // (Counted over the longest a dot goes round: or, once it takes no more, each of the last ones would be given more and more dots.)
  let taken = takenBy(meals, body, f);
  // (Room by the cells it covers on the picture: the flatter it is seen, the fewer; and a thin ring has less than a wide one.)
  let feast = feastOf(now, meals, body, f);
  if (into !== undefined && into.part > 0) {
    taken += (takenBy(meals, into.body, f) - taken) * into.part;
    feast += (feastOf(holesAside(cycle, f, flat !== null, into.body.holes), meals, into.body, f) - feast) * into.part;
  }
  const share = shareAt(hole.r);
  // (As many whether it is hungry or fed: a hungry one is darker, not thinner.)
  const stay = roomIn(hole.r, hole.plane, soft(ask.s / ask.w - 1.1)) / (taken + STARS.few);
  const each = STARS.crowded + (STARS.least - STARS.crowded) * Math.min(1, STARS.crowd / Math.max(1, taken));
  for (let n = 0; n < body.holes.length; n += 1) {
    const k = body.holes[n];
    const [at, who, beam] = [meals.at[k], meals.who[k], meals.beam[k]];
    placeOf(cycle, body, n, f, flat !== null, now);
    const home = ask.cell(AT.x, AT.y);
    const own = { ...hole, feast, off, hx: home.x + fold.dx + (copy?.dx ?? 0) - hole.x, hy: home.y + fold.dy + (copy?.dy ?? 0) - hole.y };
    const fell = fellOf(body, n, at.length);
    // (All of them go in one call, but those still giving way to their own stars.)
    Object.assign(LIKE, MEAL, { inks: likeInks, fall: FALL * seconds, beam: 0, comes: 1, mx: 0, my: 0 });
    const fast = who.length > 0 && begin(own, LIKE, f * seconds, seconds, CLIP.w, CLIP.h);
    // (Its ring and its beams off the picture: only the last ones, still on their way, can be on it.)
    for (let q = upTo(at, dark ? f - FALL * 0.5 : f - past); q < at.length && at[q] <= f + FALL; q += 1) {
      const t = at[q];
      if (off && beam[q] <= 0 && f - t > FALL * 0.5) continue;
      const i = who[q];
      if (t < LIT_FROM || ask.one(i)) continue;
      // (A galaxy that is large against its hole falls with its whole body: more stars of it, which keep their width.)
      if (own.r >= WHOLE_FALL.least[0] && f - t < WHOLE_FALL.life + WHOLE_FALL.longer + RING.lag * 3 * FALL) {
        if (Number.isNaN(fell[q * 2])) {
          const { x, y } = fellThere(cycle, meals, body, n, i, t - FALL, flat);
          fell[q * 2] = x;
          fell[q * 2 + 1] = y;
        }
        const [ax, ay] = [fell[q * 2] * ux, fell[q * 2 + 1] * uy];
        // (Its real size: as it is seen it may hang four times as near as the hole.)
        const [wide, deep] = [ask.size(i), ask.deep === undefined ? 1 : ask.deep(i)];
        const real = wide / deep / own.r;
        const whole = fallsWhole(real, Math.sqrt(ax * ax + ay * ay) / own.r);
        if (whole > 0) {
          if (fast) lay();
          const as = f - t > FALL * 0.5 ? 1 : deep;
          Object.assign(MEAL, { id: i + 1, at: t * seconds, fall: FALL * seconds, dx: ax, dy: ay, size: wide, beam: 0, comes: ask.near === true ? cameOver(f - t + FALL, seconds) : 1, mx: as === 1 ? 0 : (own.x + own.hx + ax - ask.w / 2) * (as - 1), my: as === 1 ? 0 : (own.y + own.hy + ay - ask.h / 2) * (as - 1) });
          layWhole(own, MEAL, f * seconds, whole, seconds, real);
          if (fast) begin(own, LIKE, f * seconds, seconds, CLIP.w, CLIP.h);
        }
      }
      // (Most of them are gone long ago: asked first.)
      const least = sinceAll((f - t) / FALL + 1, FALL * seconds, beam[q]);
      // (Of a ring with room for less than a dot for each, most have none.)
      const own1 = stay * weighs(i + 1);
      if (own1 < 0.9 && least > 1.1 * RING.turn && (own1 - luck(i + 1, 0, 8)) * 8 + 0.5 <= 0) continue;
      if (!fast && least > 1.1 * RING.turn && !anyLeft(i + 1, least, own1, Math.ceil(own1 + 0.1), seconds, share)) continue;
      if (Number.isNaN(fell[q * 2])) {
        const { x, y } = fellThere(cycle, meals, body, n, i, t - FALL, flat);
        fell[q * 2] = x;
        fell[q * 2 + 1] = y;
      }
      const dx = fell[q * 2] * ux;
      const dy = fell[q * 2 + 1] * uy;
      const size = ask.size(i);
      // (It is where it was seen as its fall began: at its own depth. Once it is in the ring that no longer counts, and is not asked for.)
      const as = ask.deep === undefined || f - t > FALL * 0.5 ? 1 : ask.deep(i);
      const [mx, my] = as === 1 ? NOT_MOVED : [(own.x + own.hx + dx - ask.w / 2) * (as - 1), (own.y + own.hy + dy - ask.h / 2) * (as - 1)];
      // (Nor what never comes nearer to the picture than where it began.)
      if (off && (beam[q] <= 0 || dark) && away > (Math.abs(dx) + Math.abs(dy)) * 1.2 + Math.abs(mx) + Math.abs(my) + size + wide) continue;
      const stars = Math.max(own1 + 1, Math.min(STARS.most, each + 3 * Math.max(0, size * size - 1)));
      const comes = ask.near === true ? cameOver(f - t + FALL, seconds) : 1;
      if (fast && comes >= 1 && i + 1 < SAME.ids) {
        add(i + 1, t * seconds, dx, dy, beam[q], stars, own1, size, mx, my);
        continue;
      }
      // (One the quick way can't do: in its turn, by the plain one.)
      if (fast) lay();
      MEAL.id = i + 1;
      MEAL.at = t * seconds;
      MEAL.fall = FALL * seconds;
      MEAL.dx = dx;
      MEAL.dy = dy;
      MEAL.size = size;
      MEAL.stars = stars;
      MEAL.stay = own1;
      MEAL.beam = beam[q];
      MEAL.comes = comes;
      MEAL.mx = mx;
      MEAL.my = my;
      starsOf(own, MEAL, f * seconds, seconds);
      if (fast) begin(own, LIKE, f * seconds, seconds, CLIP.w, CLIP.h);
    }
    if (fast) lay();
  }
  done();
  asideDone();
  // (A hole that comes or goes is less than a cell for a while: its ring, which by then lies on one cell, comes and goes with it.)
  const fades = flat === null ? soft(hole.r / LEAST_RING) : 1;
  if (fades < 1) for (let k = before; k < DOTS.n; k += 1) DOTS.light[k] *= fades;
}
/** How far a hole is off the picture (0: it is on it, or the map goes round), and how wide its ring; `off`: nothing of its ring is on the picture; `dark`: nor of its beams. */
function offPicture(hole: Hole, { w, h }: HolesAsk, once: boolean): { away: number; wide: number; off: boolean; dark: boolean } {
  // (Its disc well off the picture: only what is on its way in, or thrown out, can still be on it.)
  const away = once ? Math.max(-hole.x, hole.x - w, -hole.y, hole.y - h) : 0;
  const wide = hole.r * 3.8 * roomAt(hole.r);
  // (As far as the ring goes across and up, by how it leans and how flat it is seen; its far half is lifted a little.)
  const { ax, ay, bx, by } = hole.plane;
  // (And round the other of a pair.)
  const more = hole.pair == null ? 0 : Math.max(Math.abs(hole.pair.dx), Math.abs(hole.pair.dy)) + 4 * hole.pair.r;
  const [ringX, ringY] = [Math.sqrt(ax * ax + bx * bx), Math.sqrt(ay * ay + by * by)].map((v) => hole.r * roomAt(hole.r) * Math.max(2.4, 3.6 * v) + more);
  const off = away > 0 && (-hole.x > ringX || hole.x - w > ringX || -hole.y > ringY || hole.y - h > ringY);
  // (Its beams go out along its axis alone: is their strip off the picture too, nothing it threw out can be on it.)
  const dark = off && (away > hole.r * 9.5 || ((hole.pull == null || hole.still === true) && !beamsReach(hole, w, h)));
  return { away, wide, off, dark };
}
/** Of all that fall into a body's holes now (or did so just before): how near the one that comes from farthest must have its hole to the picture to be seen, the width of the ring left out. For a copy that is farther off, and `dark`, `ringOf` would lay nothing. */
function fromFarthest(cycle: Cycle & HolePlaces, { f, cell, size }: HolesAsk, body: Body): number {
  const meals = mealsOf(cycle);
  const [zero, unit] = [cell(0, 0), cell(1, 1)];
  const [ux, uy] = [unit.x - zero.x, unit.y - zero.y];
  let most = 0;
  for (let n = 0; n < body.holes.length; n += 1) {
    const [at, who] = [meals.at[body.holes[n]], meals.who[body.holes[n]]];
    const fell = fellOf(body, n, at.length);
    for (let q = upTo(at, f - FALL * 0.5); q < at.length && at[q] <= f + FALL; q += 1) {
      if (Number.isNaN(fell[q * 2])) {
        const { x, y } = fellThere(cycle, meals, body, n, who[q], at[q] - FALL, null);
        fell[q * 2] = x;
        fell[q * 2 + 1] = y;
      }
      most = Math.max(most, (Math.abs(fell[q * 2] * ux) + Math.abs(fell[q * 2 + 1] * uy)) * 1.2 + size(who[q]));
    }
  }
  return most;
}
const NOT_MOVED: readonly [number, number] = [0, 0];
/** From this half width on, in cells, a ring has all its light. */
const LEAST_RING = 0.5;
/** Whether a picture `w` by `h` has a cell in the strip either way along a hole's axis where its beams can be: as far out and as wide as `thrown` ever puts a grain, and a cell more. */
function beamsReach({ x, y, r, plane: p }: Hole, w: number, h: number): boolean {
  const far = BEAM.far + 0.25 * (1 + BEAM.far * 0.12);
  const wide = BEAM.foot + BEAM.wider * far + 0.12 / r;
  const across = r * (Math.abs(p.ay * p.bz - p.az * p.by) * far + (Math.abs(p.ax) + Math.abs(p.bx)) * wide) + 1;
  const up = r * (Math.abs(p.az * p.bx - p.ax * p.bz) * far + (Math.abs(p.ay) + Math.abs(p.by)) * wide) + 1;
  return x + across >= 0 && x - across <= w && y + up >= 0 && y - up <= h;
}
/** A galaxy's three inks (heart, disc, arms) in the picture `ask` is of: worked out once for all the copies of its hole. Good for that picture only, and emptied at its end (`drawBodies`): what asks holds its whole universe. */
const INKS = { of: null as HolesAsk | null, is: new Map<number, [number, number, number]>() };
function inksOf(ask: HolesAsk): void {
  // (Left open, they are asked of nobody here.)
  if (INKS.of === ask || LATER.on) return;
  INKS.of = ask;
  INKS.is.clear();
}
function inksDone(): void {
  INKS.of = null;
  INKS.is.clear();
}
/** The dots that a helper laid into `DOTS` with their inks left open (`LATER`) get them: the galaxy's own in this picture. */
function inkLater(ask: HolesAsk, later: Later): void {
  inksOf(ask);
  for (let n = 0; n < DOTS.n; n += 1) {
    const ink = DOTS.ink[n];
    if (ink >= LATER.done) continue;
    const k = ink - LATER.from;
    const code = k >= 0 ? later.code[k] : ink;
    const own = inksNow(code >>> 2)[code & 3];
    DOTS.ink[n] = k >= 0 ? heatedLater(own, later, k) : own;
  }
}
const OPEN: [number, number, number] = [0, 0, 0];
function inksNow(i: number): [number, number, number] {
  if (LATER.on) {
    OPEN[0] = i * 4;
    OPEN[1] = OPEN[0] + 1;
    OPEN[2] = OPEN[0] + 2;
    return OPEN;
  }
  let inks = INKS.is.get(i);
  if (inks === undefined) {
    const ink = (INKS.of as HolesAsk).ink(i);
    INKS.is.set(i, (inks = [mix(ink, WHITE, 0.45), ink, mix(ink, WHITE, 0.15)]));
  }
  return inks;
}
/** Where each galaxy of the body's `n`th hole stood from it as its fall began, once it was asked for (else not a number). */
const FELL = new WeakMap<Body, Float64Array[]>();
function fellOf(body: Body, n: number, many: number): Float64Array {
  let kept = FELL.get(body);
  if (kept === undefined) FELL.set(body, (kept = []));
  return (kept[n]?.length === many * 2 ? kept[n] : null) ?? (kept[n] = new Float64Array(many * 2).fill(NaN));
}
/** Where galaxy `i` stood from the body's `n`th hole as its fall began, on the map or drawn out. */
function fellThere(cycle: Cycle & HolePlaces, meals: Meals, body: Body, n: number, i: number, t: number, flat: Great | null): { x: number; y: number } {
  if (!(meals.from[i * 2] > -9)) {
    const { x, y } = fallFrom(cycle, i);
    meals.from[i * 2] = x;
    meals.from[i * 2 + 1] = y;
  }
  const [x, y] = [meals.from[i * 2], meals.from[i * 2 + 1]];
  if (flat === null) return { x, y };
  const k = body.holes[n];
  holeInto(cycle, k, t);
  const side = massSide(cycle);
  const X = side * HOLE.x + body.sx[n];
  const Y = HOLE.y + body.sy[n];
  const Xi = X + side * x + flat.slide(Y + y) - flat.slide(Y);
  const [r, ri] = [fallen(X, t - WIDTH.turn), fallen(Xi, t - WIDTH.turn)];
  return { x: ri - r, y: ((Y + y) * ri) / Xi - (Y * r) / X };
}

/** Copies of a picture's cell all round the map, those within `reach` of it: `put` gets how far to move. */
export function eachWay(x: number, y: number, reach: number, { w, h, ws, hs }: Pick<HolesAsk, 'w' | 'h' | 'ws' | 'hs'>, put: (dx: number, dy: number) => void): void {
  const [x0, x1] = ws > 0 ? [Math.ceil((-reach - x) / ws), Math.floor((w + reach - x) / ws)] : [0, 0];
  const [y0, y1] = hs > 0 ? [Math.ceil((-reach - y) / hs), Math.floor((h + reach - y) / hs)] : [0, 0];
  for (let j = y0; j <= y1; j += 1) for (let i = x0; i <= x1; i += 1) put(i * ws, j * hs);
}

/** Whose catch each galaxy is, and which holes have one together: those that are ever one. `holes`: that number for each hole; `who`: for each galaxy (-1: no hole ever takes it). */
const CATCHES = new WeakMap<Cycle, { holes: Int32Array; who: Int32Array }>();
export function catchesOf(cycle: Cycle & HolePlaces): { holes: Int32Array; who: Int32Array } {
  let kept = CATCHES.get(cycle);
  if (kept !== undefined) return kept;
  const holes = Int32Array.from(cycle.holes, (_, k) => k);
  for (const { a, b } of bodiesOf(cycle).unions) {
    const [to, from] = [holes[a.holes[0]], holes[b.holes[0]]];
    for (let k = 0; k < holes.length; k += 1) if (holes[k] === from) holes[k] = to;
  }
  const who = new Int32Array(cycle.matter.n).fill(-1);
  for (let i = 0; i < who.length; i += 1) if (cycle.by[i] === BY_HOLE && cycle.swallow[i] < Infinity) who[i] = holes[cycle.owner[i]];
  CATCHES.set(cycle, (kept = { holes, who }));
  return kept;
}
/** What bends the galaxies of this picture, each by its own depth (`one-hole-deep.ts`): every hole that is on it or near it, at the web's own height where it was born. `height`, `open`: how high the view is, and how far the map's depth is open. */
export function glassesInto(held: Held, cycle: Cycle & HolePlaces, ask: HolesAsk, shown: readonly Shown[], height: number, open: number, own: number): Held {
  const { holes, who } = catchesOf(cycle);
  const { holes: lifts } = liftsOf(cycle);
  Object.assign(held, { w: ask.w, h: ask.h, cells: ask.s, own, catches: who });
  held.glasses.length = 0;
  for (const one of shown) one.lenses.forEach((l, n) => {
    if (!(l.r >= 1) || one.rings[n] === undefined) return;
    const { body } = one.rings[n];
    eachWay(l.x, l.y, l.r * BENDS, ask, (dx, dy) => {
      const [x, y, reach] = [l.x + dx, l.y + dy, l.r * BENDS];
      if (x < -reach || y < -reach || x > ask.w + reach || y > ask.h + reach) return;
      held.glasses.push({ x, y, r: l.r, off: height - open * lifts[body.lead], catches: holes[body.holes[0]] });
    });
  });
  return held;
}

const BENT = new WeakMap<object, Sums>();
/** What is on the picture already, bent round every hole of it (its threads, its dust), by all of them together. */
export function bendRound(pixels: Uint32Array, ask: HolesAsk, shown: readonly Shown[]): void {
  const lenses = shown.flatMap((one) => one.lenses).filter((l) => l.r >= 1);
  for (const l of lenses) eachWay(l.x, l.y, l.r * BENDS, ask, (dx, dy) => bendOne(ask.w, ask.h, l.x + dx, l.y + dy, l.r * BEND.ring, ask.flat === null));
  let sums = ask.of === undefined ? undefined : BENT.get(ask.of);
  if (sums === undefined && ask.of !== undefined) BENT.set(ask.of, (sums = sumsFor()));
  bendAll(pixels, ask.w, ask.h, sums, ask.near === true);
}

/**
 * Single galaxies behind a hole, each a cell on the picture: bent one by one, so that each is two short arcs and not a smear (`behind`). `near`: whether a hole
 * bends what is at a cell at all (asked for each of thousands: by tiles); `add`: one of them, which is then not to be drawn otherwise; `lay`: all of them.
 */
const TILE = 8;
/** `tiles`: which list of holes each tile has (0: none), those lists; and the galaxies kept, `n` of them (`who`: which one, -1 if it isn't said); `kept`: what is known already of how they are seen, else null. */
export type Behinds = { tiles: Uint16Array; lists: Lens[][]; across: number; n: number; x: Float64Array; y: Float64Array; ink: Uint32Array; who: Int32Array; now: number[]; kept: Kept | null };
const roomFor = (n: number): Pick<Behinds, 'x' | 'y' | 'ink' | 'who'> => ({ x: new Float64Array(n), y: new Float64Array(n), ink: new Uint32Array(n), who: new Int32Array(n) });
/**
 * AT REST hardly anything of it changes from one picture to the next, so the live map keeps it, and everybody has the same at the same moment, also who has just come: a place is taken in eighths of a cell (a hole's half width in 32nds), and how a galaxy
 * is seen goes by those alone. So its arcs are worked out anew only when it, or a hole of its tile, comes into another eighth: each at its own time. On another view all of it is begun anew; while the view goes on changing nothing is kept.
 *
 * For each galaxy: the eighth it was in (`x`, `y`: 0 is the first of the picture), the mark of its tile's holes (0: nothing is known), and its cells and their shares: `many` from `from` on in one long row of them.
 */
type Arcs = { x: Int32Array; y: Int32Array; mark: Int32Array; from: Int32Array; many: Int32Array; cells: Int32Array; shares: Float64Array; used: number };
const arcsFor = (n: number, room: number): Arcs => ({ x: new Int32Array(n), y: new Int32Array(n), mark: new Int32Array(n), from: new Int32Array(n), many: new Int32Array(n), cells: new Int32Array(room), shares: new Float64Array(room), used: 0 });
/** Those of whoever is behind a hole in this picture moved together in a new row, with room for twice as many. */
function arcsTogether(old: Arcs, { who, n }: Behinds): Arcs {
  let room = 4096;
  for (let q = 0; q < n; q += 1) if (old.mark[who[q]] !== 0) room += 2 * old.many[who[q]];
  const out = arcsFor(old.mark.length, room);
  for (let q = 0; q < n; q += 1) {
    const i = who[q];
    if (old.mark[i] === 0) continue;
    const [from, many] = [old.from[i], old.many[i]];
    [out.x[i], out.y[i], out.mark[i], out.from[i], out.many[i]] = [old.x[i], old.y[i], old.mark[i], out.used, many];
    out.cells.set(old.cells.subarray(from, from + many), out.used);
    out.shares.set(old.shares.subarray(from, from + many), out.used);
    out.used += many;
  }
  return out;
}
/** What is kept for one view. `holes`: each tile's mark, another one whenever one of its holes (`lists`) is in another eighth than it was; `marks`: how many there were. `now`: all the holes as they were in the last picture, by their eighths: the same, and no tile is looked at. */
type Kept = { view: readonly number[]; now: number[]; arcs: Arcs | null; holes: Int32Array; lists: Map<number, { mark: number; of: readonly Lens[] }>; marks: number };
const KEPT_BEHIND = new WeakMap<object, Kept>();
/** The middle of the eighth of a cell it is in: so it stays in its cell. */
const eighth = (v: number): number => (Math.floor(v * 8) + 0.5) / 8;
/** (One of these for each picture size, used again from picture to picture.) */
const BEHINDS: Behinds = { tiles: new Uint16Array(0), lists: [[]], across: 0, n: 0, ...roomFor(4096), now: [], kept: null };
export function behindsOf(ask: HolesAsk, shown: readonly Shown[]): Behinds {
  const { w, h } = ask;
  const out = BEHINDS;
  out.across = Math.ceil(w / TILE);
  out.n = 0;
  out.kept = null;
  out.now.length = 0;
  const down = Math.ceil(h / TILE);
  if (out.tiles.length !== out.across * down) out.tiles = new Uint16Array(out.across * down);
  else out.tiles.fill(0);
  let used = 0;
  let last: Lens | null = null;
  for (const one of shown) for (const l of one.lenses) if (l.r > 0.5) eachWay(l.x, l.y, l.r * BENDS, ask, (dx, dy) => {
    const at = { x: l.x + dx, y: l.y + dy, r: l.r };
    const even = ask.flat === null ? { x: eighth(at.x), y: eighth(at.y), r: Math.round(at.r * 32) / 32 } : at;
    const reach = l.r * BENDS;
    for (let y = Math.max(0, Math.floor((at.y - reach) / TILE)); y <= Math.min(down - 1, (at.y + reach) / TILE); y += 1) {
      // (Only the tiles its round reach comes to, not all of its square.)
      const off = Math.max(0, y * TILE - at.y, at.y - (y + 1) * TILE);
      const half = Math.sqrt(Math.max(0, reach * reach - off * off));
      for (let x = Math.max(0, Math.floor((at.x - half) / TILE)); x <= Math.min(out.across - 1, (at.x + half) / TILE); x += 1) {
        const t = y * out.across + x;
        if (out.tiles[t] === 0) {
          used += 1;
          if (out.lists.length <= used) out.lists.push([]);
          out.lists[used].length = 0;
          out.tiles[t] = used;
        }
        out.lists[out.tiles[t]].push(even);
        // (Which tiles, one after another, and how each hole of theirs stands: one number for the tile, and at the first of a hole its three.)
        out.now.push(t);
        if (even !== last) out.now.push(even.x, even.y, even.r);
        last = even;
      }
    }
  });
  if (ask.flat === null && ask.of !== undefined) out.kept = keptFor(out, ask, ask.of);
  return out;
}
/** What is kept for this view, its tiles marked anew; null in the first picture of one: it may be the only one. */
function keptFor(b: Behinds, { w, h, s, ws, hs, cell }: HolesAsk, of: object): Kept | null {
  const { x, y } = cell(0, 0);
  const view = [w, h, s, x, y, ws, hs];
  const kept = KEPT_BEHIND.get(of);
  if (kept === undefined || kept.view.some((v, k) => v !== view[k])) {
    KEPT_BEHIND.set(of, { view, now: [], arcs: null, holes: new Int32Array(0), lists: new Map(), marks: 0 });
    return null;
  }
  // (The same tiles, with the same holes in the same eighths: nothing to mark anew.)
  if (kept.now.length === b.now.length && kept.now.every((v, k) => v === b.now[k])) return kept;
  kept.now = [...b.now];
  if (kept.holes.length !== b.tiles.length) kept.holes = new Int32Array(b.tiles.length);
  for (let t = 0; t < b.tiles.length; t += 1) {
    if (b.tiles[t] === 0) continue;
    const is = b.lists[b.tiles[t]];
    let was = kept.lists.get(t);
    let alike = was !== undefined && was.of.length === is.length;
    for (let k = 0; alike && was !== undefined && k < is.length; k += 1) alike = is[k].x === was.of[k].x && is[k].y === was.of[k].y && is[k].r === was.of[k].r;
    if (was === undefined || !alike) kept.lists.set(t, (was = { mark: (kept.marks += 1), of: is.slice() }));
    kept.holes[t] = was.mark;
  }
  return kept;
}
export const isBehind = (b: Behinds, x: number, y: number): boolean => b.tiles[(y >> 3) * b.across + (x >> 3)] !== 0;
export function addBehind(b: Behinds, x: number, y: number, ink: number, who = -1): void {
  if (b.n === b.x.length) {
    const more = roomFor(b.n * 2);
    more.x.set(b.x);
    more.y.set(b.y);
    more.ink.set(b.ink);
    more.who.set(b.who);
    Object.assign(b, more);
  }
  b.x[b.n] = x;
  b.y[b.n] = y;
  b.ink[b.n] = ink;
  b.who[b.n] = who;
  b.n += 1;
}
/**
 * The galaxies behind a hole, each a cell, put with those to be bent, and marked in `not`: the web is not to draw them. Only where the map's depth has begun to open (zoom 2 to 3) and another pass than the flat map's draws them: that one finds them as it goes
 * (`drawMatter`). `flags`: those in a meeting, or one with another, are drawn with that.
 */
export function gatherBehind(b: Behinds, { matterX, matterY, matterIn }: { matterX: Float32Array; matterY: Float32Array; matterIn: Uint8Array }, view: { s: number; ox: number; oy: number; free: boolean; ws: number; hs: number }, w: number, h: number, not: Uint8Array, flags: Uint8Array | null, ink: (i: number) => number): void {
  const { s, ox, oy, free, ws, hs } = view;
  for (let i = 0; i < matterX.length; i += 1) {
    let x = matterX[i] * s - ox;
    let y = matterY[i] * s - oy;
    if (free && (x < 0 || x >= ws)) x -= Math.floor(x / ws) * ws;
    if (free && (y < 0 || y >= hs)) y -= Math.floor(y / hs) * hs;
    if (!(x >= 0 && x < w && y >= 0 && y < h) || b.tiles[(y >> 3) * b.across + (x >> 3)] === 0 || not[i] === 1 || matterIn[i] === 1 || (flags !== null && flags[i] !== 0)) continue;
    not[i] = 1;
    addBehind(b, x, y, ink(i), i);
  }
}
/** One ink laid over another by so much, in 256ths: as `mix`, all three colours at once. (Thousands of cells a picture.) */
function blended(from: number, to: number, share: number): number {
  const k = Math.round(share * 256);
  const rest = 256 - k;
  return (0xff000000 | (((from & 0xff00ff) * rest + (to & 0xff00ff) * k) >>> 8 & 0xff00ff) | (((from & 0xff00) * rest + (to & 0xff00) * k) >>> 8 & 0xff00)) >>> 0;
}
export function layBehinds(pixels: Uint32Array, ask: HolesAsk, b: Behinds): void {
  const { w, h, ground } = ask;
  let ink = 0;
  const put = (px: number, py: number, share: number): void => {
    if (px < 0 || py < 0 || px >= w || py >= h || !(share > 0.08)) return;
    const i = Math.floor(py) * w + Math.floor(px);
    pixels[i] = share >= 1 ? ink : blended(pixels[i] === 0 ? ground : pixels[i], ink, share);
  };
  const holesOf = (n: number): Lens[] => b.lists[b.tiles[(b.y[n] >> 3) * b.across + (b.x[n] >> 3)]];
  if (b.kept !== null) layKept(pixels, w, h, ground, b, b.kept, holesOf);
  else for (let n = 0; n < b.n; n += 1) {
    ink = b.ink[n];
    if (b.who[n] < 0) behind(b.x[n], b.y[n], holesOf(n), 1, put);
    else behind(eighth(b.x[n]), eighth(b.y[n]), holesOf(n), 1, put);
  }
  b.kept = null;
}
/** The same of what is kept, and whatever isn't known yet worked out and kept. */
function layKept(pixels: Uint32Array, w: number, h: number, ground: number, b: Behinds, kept: Kept, holesOf: (n: number) => Lens[]): void {
  let most = 0;
  for (let n = 0; n < b.n; n += 1) most = Math.max(most, b.who[n] + 1);
  let arcs = kept.arcs !== null && kept.arcs.mark.length >= most ? kept.arcs : (kept.arcs = arcsFor(2 * most, 4096));
  const note = (px: number, py: number, share: number): void => {
    if (px < 0 || py < 0 || px >= w || py >= h || !(share > 0.08)) return;
    if (arcs.used === arcs.cells.length) kept.arcs = arcs = { ...arcs, cells: grown(arcs.cells, new Int32Array(2 * arcs.used)), shares: grown(arcs.shares, new Float64Array(2 * arcs.used)) };
    arcs.cells[arcs.used] = Math.floor(py) * w + Math.floor(px);
    arcs.shares[arcs.used] = share;
    arcs.used += 1;
  };
  for (let n = 0; n < b.n; n += 1) {
    const q = b.who[n];
    const [bx, by] = [b.x[n], b.y[n]];
    const [x, y] = [Math.floor(bx * 8), Math.floor(by * 8)];
    const mark = kept.holes[(by >> 3) * b.across + (bx >> 3)];
    if (arcs.mark[q] !== mark || arcs.x[q] !== x || arcs.y[q] !== y) {
      // (The row is full: those that are of use yet are moved together.)
      if (arcs.used + 256 > arcs.cells.length) kept.arcs = arcs = arcsTogether(arcs, b);
      const from = arcs.used;
      behind((x + 0.5) / 8, (y + 0.5) / 8, holesOf(n), 1, note);
      [arcs.x[q], arcs.y[q], arcs.mark[q], arcs.from[q], arcs.many[q]] = [x, y, mark, from, arcs.used - from];
    }
    const { cells, shares } = arcs;
    const ink = b.ink[n];
    for (let k = arcs.from[q], end = k + arcs.many[q]; k < end; k += 1) {
      const i = cells[k];
      const share = shares[k];
      pixels[i] = share >= 1 ? ink : blended(pixels[i] === 0 ? ground : pixels[i], ink, share);
    }
  }
}
const grown = <T extends Int32Array | Float64Array>(from: T, to: T): T => {
  to.set(from);
  return to;
};

/**
 * THE SHARED PULSE on a ring (Luke, "Yes, always": every black hole brightens on the same frame, now and then): its own dots burn hotter, each climbing its own fire (`own-fire.ts`); nothing is added.
 * All of the ring alike, as far out as it goes, and none of what is still on its way to it: over `edge` of its reach it is less and less. `much`: how much in this picture. `on`: for the check.
 */
export const PULSED = { on: true, edge: 0.25, much: 0 };
/** How much of it is a dot's at (`x`, `y`), 0 to 1, by the nearest of the hole's discs (two becoming one are two): by where the dot is, not its cell, so that it is the same however the ring is laid. */
function ofRing(discs: readonly Disc[], x: number, y: number): number {
  let all = 0;
  for (const d of discs) {
    const out = d.r * roomAt(d.r) * (RING.ring + RING.uneven);
    const away = Math.sqrt((x - d.x) * (x - d.x) + (y - d.y) * (y - d.y));
    all = Math.max(all, 1 - soft((away - out) / (out * PULSED.edge)));
  }
  return all;
}
/** An ink as it lies on the picture, its dimness in it. (Never darker.) */
function pulsed(ink: number, much: number, ground: number): number {
  if (!(much > 0)) return ink;
  const to = hotter(ink, much, ground);
  return brightOf(to) > brightOf(ink) ? to : ink;
}
/** The dots in `DOTS`, about to be laid round `discs` on this `ground`: each dimmed first, as it would lie there, and then lit, for what it is dimmed by is lifted too. */
function pulseDots(discs: readonly Disc[], ground: number): void {
  if (!(PULSED.much > 0)) return;
  for (let n = 0; n < DOTS.n; n += 1) {
    const much = PULSED.much * ofRing(discs, DOTS.x[n], DOTS.y[n]);
    if (!(much > 0)) continue;
    DOTS.ink[n] = pulsed(DOTS.light[n] >= 1 ? DOTS.ink[n] : mix(ground, DOTS.ink[n], DOTS.light[n]), much, ground);
    DOTS.light[n] = 1;
  }
}
/** A tiny ring's list, whose inks are kept for the next pictures: those from `a` to `c` that are there at `now` (`layList`), lit, in a list of their own. */
let lit = { ink: new Uint32Array(0), luma: new Int32Array(0) };
function pulsedList(dots: TinyLaid['dots'], a: number, c: number, now: number, ground: number): Laid {
  if (!(PULSED.much > 0)) return dots;
  if (lit.ink.length < dots.ink.length) lit = { ink: new Uint32Array(dots.ink.length * 2), luma: new Int32Array(dots.ink.length * 2) };
  for (let k = a; k < c; k += 1) {
    if (dots.comes[k] > now || dots.leaves[k] <= now) continue;
    lit.ink[k] = pulsed(dots.ink[k], PULSED.much * dots.near[k], ground);
    lit.luma[k] = brightOf(lit.ink[k]);
  }
  return { ...dots, ink: lit.ink, luma: lit.luma };
}

/** How wide the pulse's light is on its way out (to either side, in half widths of the hole, and never under so many cells), and how much it brightens what it falls on. */
const OUTWARD = { wide: 0.5, least: 1.5, much: 0.75 };
/**
 * THE PULSE GOES OUT (the coordinator, 2027-01-02): its light runs outward from every hole (`run`, 0 to 1, as far as `reach` half widths; `strength`: what is left of it, `momentum.ts`), and brightens the galaxies and the threads that stand
 * there as it passes them, each in its own ink. Nothing is drawn: where nothing stands nothing is seen. It is read off the picture itself, some hundred cells a hole.
 */
export function pulseOutward(pixels: Uint32Array, ask: HolesAsk, shown: readonly Shown[], reach: number, run: number, strength: number): void {
  if (!PULSED.on || !(strength > 0)) return;
  const { w, h } = ask;
  for (const { discs } of shown) for (const d of discs) {
    const at = d.r * (1 + reach * run);
    const wide = Math.max(OUTWARD.least, d.r * OUTWARD.wide);
    const [lo, hi] = [Math.max(0, at - wide), at + wide];
    eachWay(d.x, d.y, hi, ask, (mx, my) => {
      const [cx, cy] = [d.x + mx, d.y + my];
      for (let y = Math.max(0, Math.floor(cy - hi)), last = Math.min(h - 1, Math.ceil(cy + hi)); y <= last; y += 1) {
        const dy = y + 0.5 - cy;
        const outer = hi * hi - dy * dy;
        if (outer <= 0) continue;
        const inner = lo * lo - dy * dy;
        const xo = Math.sqrt(outer);
        const xi = inner > 0 ? Math.sqrt(inner) : 0;
        // (Its two arcs on this row; where it has no hole in the middle, one.)
        for (let side = 0; side < (inner > 0 ? 2 : 1); side += 1) {
          const from = Math.max(0, Math.floor(side === 0 ? cx - xo : cx + xi));
          const to = Math.min(w - 1, Math.ceil(side === 0 && inner > 0 ? cx - xi : cx + xo));
          for (let x = from; x <= to; x += 1) {
            const was = pixels[y * w + x];
            if (brightOf(was) === 0) continue;
            const dx = x + 0.5 - cx;
            const near = 1 - Math.abs(Math.sqrt(dx * dx + dy * dy) - at) / wide;
            if (near > 0) pixels[y * w + x] = lighter(was, OUTWARD.much * strength * near);
          }
        }
      }
    });
  }
}

/** So many times as large as the picture the map is, from where each copy of a hole is worked out by itself. */
export const NEAR_BY = 1.5;
/** The holes and all that is theirs: of each what is behind it, its disc, what is before it; the smallest first. `ready`: lays a body's ring as it was made ahead (`mass-rings-helper.ts`), where it was. */
export function drawBodies(pixels: Uint32Array, cycle: Cycle & HolePlaces, ask: HolesAsk, shown: readonly Shown[], ready: ((id: number) => Later | null) | null = null): void {
  if (!ONE_HOLE.on) return;
  const { w, h } = ask;
  PULSED.much = PULSED.on ? (ask.glow ?? 0) : 0;
  const rolling = (TINIES.get(cycle)?.before ?? null) !== null;
  for (const one of [...shown].sort((a, b) => a.mass - b.mass)) {
    // Near by, where the map is far larger than the picture: each copy of it by itself, for next to nothing of it is on the picture. (A galaxy may come from half a map away: those falling are asked for as far.)
    // (But a tiny ring while the view moves: worked out once in its step for all its copies, it is carried along.)
    if (!(rolling && one.then !== undefined) && ask.ws > w * NEAR_BY && ask.hs > h * NEAR_BY && one.rings.every(({ hole }) => hole.pull == null)) {
      const { x, y, r } = one.discs[0];
      const farthest = one.rings.map(({ body }) => fromFarthest(cycle, one.then ?? ask, body));
      eachWay(x, y, r * 11 + 0.55 * ask.ws, ask, (dx, dy) => {
        DOTS.n = 0;
        Object.assign(CLIP, { w, h });
        // (Nearly all of the map's copies are so far off that nothing of them is on the picture.)
        one.rings.forEach((ring, n) => {
          const { away, wide, dark } = offPicture({ ...ring.hole, x: ring.hole.x + dx, y: ring.hole.y + dy }, ask, true);
          if (!(dark && away > farthest[n] + wide)) ringOf(cycle, one.then ?? ask, ring, { dx, dy });
        });
        gasOf(one, dx, dy);
        CLIP.w = 0;
        const discs = one.discs.map((d) => ({ ...d, x: d.x + dx, y: d.y + dy }));
        pulseDots(discs, ask.ground);
        layDots(pixels, w, h, ask.ground, false);
        layDiscs(pixels, w, h, discs, one.neck);
        layDots(pixels, w, h, ask.ground, true);
      });
      continue;
    }
    const tiny = tinyInto(cycle, one);
    if (tiny !== null) {
      if (tiny.laid !== null) layTiny(pixels, one.then ?? ask, tiny, tiny.laid);
      else layAll(pixels, one.then ?? ask, one);
      continue;
    }
    DOTS.n = 0;
    Object.assign(CLIP, ask.ws === 0 && ask.hs === 0 ? { w, h } : { w: 0, h: 0 });
    const later = ready === null ? null : ready(one.id);
    if (later !== null) inkLater(ask, later);
    else for (const ring of one.rings) ringOf(cycle, one.then ?? ask, ring);
    gasOf(one);
    CLIP.w = 0;
    layAll(pixels, ask, one);
  }
  PULSED.much = 0;
  inksDone();
}
/**
 * A TINY RING (under `TINY.under` cells of half width: nearly all of them on the resting map) turns by a sixth of a cell from one picture to the next. So it is worked out only every `TINY.step` seconds, and every second time under `TINY.small` cells, if it changes by less than `calm` meanwhile;
 * and from one step to the next its cells go over one after another, each at a moment of its own (`goesOver`): never all of it at once, and nothing in between.
 * Everybody sees the same at the same moment: the steps go by the universe's own time, never by how many pictures a page has drawn; each is the ring, all of it and its disc, as it is at that moment (`HolesAsk.at`), also for who comes in the middle of one;
 * and it is kept on the very same view alone. In the first picture of a view there is only this step, not the next. The rings begin their steps one after another, `turns` of them to a step, so that they are not all due in one picture.
 * WHILE THE VIEW MOVES (`rolls`) every picture is another view, and nothing would be kept. So from its second picture on a ring is carried along by its hole (`carried`) till its step is over: its dots as they lay round the hole, wider or narrower by as much as the map is,
 * its place and its disc as they are in this picture. When each was worked out goes by when a page began to roll, so that is a single page's own, by a cell here and there. Nothing of it is left once the view stands: then both steps are worked out for that very view.
 */
export const TINY = { on: true, under: 3.2, step: 0.1, small: 2, calm: 0.25, turns: 6, rolls: true };
/** Which steps ring `id` goes from and to at `t` seconds into the universe, in steps' lengths: `long`, one of two. (Every second beginning of the short ones is one of the long.) */
export function stepsIn(t: number, id: number, long: boolean): [number, number] {
  const part = (id % (2 * TINY.turns)) / TINY.turns;
  const many = long ? 2 : 1;
  const from = Math.floor((t / TINY.step - part) / many) * many + part;
  return [from, from + many];
}
type Dots = { n: number; x: Float64Array; y: Float64Array; z: Float32Array; light: Float32Array; ink: Uint32Array; who: Int32Array };
/** One step of a tiny ring: when it is, how the hole stands then (null: it isn't there), and its ring once it is worked out. */
type Step = { at: number; shown: Shown | null; dots?: Dots; from?: From; whole?: Dots; carried?: true };
/** `whole`: its dots where they truly are, the one that is seen in each half cell, not in each cell: those widened would leave whole rows and columns empty. `carried`: with its hole, from another view (`carried`). What a step's dots were worked out for: where the hole's middle was, its half width, how wide the map. `part`: not all of its ring was on the picture, so some of it may not have been asked for. */
type From = { x: number; y: number; r: number; s: number; part: boolean };
/** `is`, `next`: this step and the next (null: not asked for yet); `goes`: how far from one to the other the universe is, 0 to 1; `leaves`, `comes`: when each dot of this one goes and each of the next one comes. `laid`: all of it in the picture's cells (null: not known yet). `long`: from when to when it is known how long its steps are, and that. */
type Tiny = { is: Step; next: Step | null; goes: number; leaves: Float32Array; comes: Float32Array; laid: TinyLaid | null; long: { from: number; is: boolean } };
/** Both steps' dots at every copy of the hole that shows: of each copy those behind its disc from `a` to `b`, those before it on to `c`; the discs between. */
/** (`near`: how much each is of the ring, for THE SHARED PULSE.) */
type TinyLaid = { dots: Laid & { near: Float32Array }; copies: { a: number; b: number; c: number; discs: Disc[] }[] };
/** `worked`: how many tiny rings were worked out in the last picture (for the check). */
/** `moved`: the last picture's view was another than the one's before it, a little earlier; `before`: what that one had of them, where this one's is another again (else null). */
type Tinies = { worked: number; look: readonly unknown[]; all: Map<number, Tiny>; f: number; moved: boolean; before: Map<number, Tiny> | null };
/** What of `HolesAsk.look` is the camera's (its zoom, its place, its height). */
const CAMERA = { from: 2, to: 5 };
const TINIES = new WeakMap<Cycle, Tinies>();
export const tiniesWorked = (cycle: Cycle): number => TINIES.get(cycle)?.worked ?? 0;
/** What is laid of tiny ring `id` now (for the check). */
export function tinyDots(cycle: Cycle, id: number): Dots | undefined {
  const kept = TINIES.get(cycle)?.all.get(id);
  if (kept?.is.dots === undefined) return undefined;
  bothInto(kept);
  return dotsNow();
}
const isTiny = (ask: HolesAsk, hole: Hole): boolean => TINY.on && ask.flat === null && ask.near !== true && hole.r < TINY.under && hole.pull == null;
/** What is kept of the tiny rings, once a picture: on another view than the last picture's, nothing. And whether it is the same. */
function tiniesNow(cycle: Cycle, { look, at, flat, f }: HolesAsk): [Tinies | null, boolean] {
  if (look === undefined || at === undefined || flat !== null) return [null, false];
  const kept = TINIES.get(cycle);
  const still = kept !== undefined && kept.look.length === look.length && kept.look.every((v, k) => v === look[k]);
  // (Twice in one moment: two views of one universe, and none that moves.)
  const moves = kept !== undefined && !still && f > kept.f;
  const rolls = TINY.rolls && moves && kept.moved && kept.look.length === look.length && kept.look.every((v, k) => (k >= CAMERA.from && k <= CAMERA.to) || v === look[k]);
  // (It stands again: what was carried along is another view's.)
  const tinies: Tinies = kept !== undefined && still && kept.before === null ? kept : { worked: 0, look, all: new Map<number, Tiny>(), f, moved: moves, before: rolls ? kept.all : null };
  Object.assign(tinies, { worked: 0, f, moved: moves });
  TINIES.set(cycle, tinies);
  return [tinies, still];
}
/** A tiny ring's steps for this moment. `stands`: how the hole stands at another. */
function tinyNow(tinies: Tinies, ask: HolesAsk, body: Body, still: boolean, stands: (then: HolesAsk) => Shown | null): Tiny {
  const seconds = ask.minutes * 60;
  const t = ask.f * seconds;
  // (Not before it was there: two have just become it.)
  const stepAt = (at: number): Step => ({ at, shown: stands((ask.at as (f: number) => HolesAsk)(Math.max(body.from, (at * TINY.step) / seconds))) });
  let kept = tinies.all.get(body.id) ?? carried(tinies, ask, body, t, stepAt);
  // How long its steps are goes by how large it is as a long one begins: so it never goes back, whenever it grows over the limit.
  const [from] = stepsIn(t, body.id, true);
  let [first, second]: (Step | null)[] = [null, null];
  if (kept?.long.from !== from) {
    first = kept?.next?.at === from ? kept.next : kept?.is.at === from ? kept.is : stepAt(from);
    // (Nor long ones for a hole that is going out, or comes, or grows by much: its disc and its bend go by the same steps.)
    second = stepAt(from + 2);
    const [r, later] = [first.shown?.discs[0].r ?? 0, second.shown?.discs[0].r ?? 0];
    const long = { from, is: r < TINY.small && Math.abs(later - r) < TINY.calm };
    if (kept !== undefined) kept.long = long;
    else tinies.all.set(body.id, (kept = { is: first, next: null, goes: 0, leaves: NONE, comes: NONE, laid: null, long }));
  }
  const [is, next] = stepsIn(t, body.id, kept.long.is);
  if (kept.is.at !== is) Object.assign(kept, { is: kept.next?.at === is ? kept.next : first?.at === is ? first : stepAt(is), next: null, laid: null });
  kept.goes = Math.min(1, Math.max(0, (t / TINY.step - is) / (next - is)));
  if (kept.next === null && still) kept.next = second?.at === next ? second : stepAt(next);
  return kept;
}
/** While the view moves: the ring of the last picture with its hole as it is in this one, for as long as its step lasts. Undefined: it is to be worked out. */
function carried(tinies: Tinies, ask: HolesAsk, body: Body, t: number, stepAt: (at: number) => Step): Tiny | undefined {
  const was = tinies.before?.get(body.id);
  if (was?.is.from === undefined || was.is.whole === undefined || was.is.from.part || stepsIn(t, body.id, true)[0] !== was.long.from || stepsIn(t, body.id, was.long.is)[0] !== was.is.at) return undefined;
  const { dots, from, whole } = was.is;
  const is = stepAt(was.is.at);
  const wider = is.shown === null ? 0 : (is.shown.then as HolesAsk).s / from.s;
  // (Never by much: a leap is another view.)
  if (!(wider > 0.75 && wider < 1.3)) return undefined;
  const kept: Tiny = { is: { ...is, dots, from, whole, carried: true }, next: null, goes: 0, leaves: NONE, comes: NONE, laid: null, long: was.long };
  tinies.all.set(body.id, kept);
  return kept;
}
/** So many times as far from its hole's middle a dot of a carried ring lies: the ring by the ring (a small hole's stands farther out, `roomAt`), what is on its way to it from far off by the map, and evenly over between. */
function widens({ shown }: Step, from: From): (away: number) => number {
  const [{ r }] = (shown as Shown).discs;
  const edge = from.r * roomAt(from.r) * 3.8;
  const ring = (r * roomAt(r)) / (from.r * roomAt(from.r));
  const map = ((shown as Shown).then as HolesAsk).s / from.s;
  return (away) => ring + (map - ring) * Math.min(1, Math.max(0, (away - edge) / (2 * edge)));
}
const NONE = new Float32Array(0);
const dotsNow = (): Dots => { const { n } = DOTS; return { n, x: DOTS.x.slice(0, n), y: DOTS.y.slice(0, n), z: DOTS.z.slice(0, n), light: DOTS.light.slice(0, n), ink: DOTS.ink.slice(0, n), who: DOTS.who.slice(0, n) }; };
const dotsAgain = ({ n, x, y, z, light, ink, who }: Dots): void => {
  for (const [to, from] of [[DOTS.x, x], [DOTS.y, y], [DOTS.z, z], [DOTS.light, light], [DOTS.ink, ink], [DOTS.who, who]] as const) to.set(from);
  DOTS.n = n;
};
/** A step's ring, a dot for each cell one sees of it. */
function worked(cycle: Cycle & HolePlaces, tinies: Tinies, step: Step): Dots {
  if (step.dots !== undefined) return step.dots;
  DOTS.n = 0;
  if (step.shown !== null && step.shown.then !== undefined) {
    const { then } = step.shown;
    Object.assign(CLIP, then.ws === 0 && then.hs === 0 ? { w: then.w, h: then.h } : { w: 0, h: 0 });
    for (const ring of step.shown.rings) ringOf(cycle, then, ring);
    CLIP.w = 0;
    const all = TINY.rolls && tinies.moved ? dotsNow() : null;
    // (In the first picture of a view to the cell as if it stood; once it rolls, the finer ones alone.)
    if (all === null || tinies.before === null) onlySeen(then.ground);
    tinies.worked += 1;
    const [{ x, y, r }] = step.shown.discs;
    const wide = r * roomAt(r) * 3.8;
    step.from = { x, y, r, s: then.s, part: !(x > wide && y > wide && x < then.w - wide && y < then.h - wide) && !(then.ws > 0 && then.hs > 0) };
    if (all !== null) {
      if (tinies.before === null) step.dots = dotsNow();
      dotsAgain(all);
      onlySeen(then.ground, true);
      step.whole = dotsNow();
      return (step.dots ??= step.whole);
    }
  }
  return (step.dots = dotsNow());
}
/** Tiny ring `one`, ready to be laid: by its list, or, in the first picture of a view, from `DOTS`; null: it isn't one. */
function tinyInto(cycle: Cycle & HolePlaces, one: Shown): Tiny | null {
  const tinies = one.then === undefined ? undefined : TINIES.get(cycle);
  const kept = tinies?.all.get(one.id);
  if (tinies === undefined || kept === undefined || kept.is.shown !== one) return null;
  const is = worked(cycle, tinies, kept.is);
  if (kept.next !== null && kept.laid === null) {
    const next = worked(cycle, tinies, kept.next);
    goesOver(kept, is, next, one);
    kept.laid = laidOf(one.then as HolesAsk, one, is, next, kept);
  }
  if (kept.laid === null) bothInto(kept);
  return kept;
}
/** Where both steps' dots lie on the picture, at each copy of the hole (as `layAll`). */
function laidOf(ask: HolesAsk, one: Shown, is: Dots, next: Dots, { leaves, comes }: Tiny): TinyLaid {
  const { w, h } = ask;
  const { x, y, r } = one.discs[0];
  let reach = r * 9;
  for (const dots of [is, next]) for (let n = 0; n < dots.n; n += 1) reach = Math.max(reach, Math.abs(dots.x[n] - x) + 1, Math.abs(dots.y[n] - y) + 1);
  reach = Math.min(reach, 2 * (w + h) + ask.ws + ask.hs);
  const copies: TinyLaid['copies'] = [];
  const spots: number[] = [];
  eachWay(x, y, reach, ask, (dx, dy) => void spots.push(dx, dy));
  const most = (spots.length / 2) * (is.n + next.n);
  const dots: TinyLaid['dots'] = { near: new Float32Array(most), cell: new Int32Array(most), ink: new Uint32Array(most), luma: new Int32Array(most), comes: new Float32Array(most), leaves: new Float32Array(most) };
  let k = 0;
  const side = (from: Dots, front: boolean, dx: number, dy: number, when: Float32Array, first: boolean): void => {
    for (let n = 0; n < from.n; n += 1) {
      if (from.z[n] >= 0 !== front || (!first && when[n] > 1)) continue;
      const [cx, cy] = [Math.floor(from.x[n] + dx), Math.floor(from.y[n] + dy)];
      if (cx < 0 || cy < 0 || cx >= w || cy >= h) continue;
      const ink = from.light[n] >= 1 ? from.ink[n] : mix(ask.ground, from.ink[n], from.light[n]);
      dots.cell[k] = cy * w + cx;
      dots.ink[k] = ink;
      dots.luma[k] = brightOf(ink);
      dots.comes[k] = first ? -1 : when[n];
      dots.leaves[k] = first ? when[n] : 2;
      dots.near[k] = ofRing(one.discs, from.x[n], from.y[n]);
      k += 1;
    }
  };
  for (let n = 0; n < spots.length; n += 2) {
    const [dx, dy] = [spots[n], spots[n + 1]];
    const a = k;
    side(is, false, dx, dy, leaves, true);
    side(next, false, dx, dy, comes, false);
    const b = k;
    side(is, true, dx, dy, leaves, true);
    side(next, true, dx, dy, comes, false);
    copies.push({ a, b, c: k, discs: one.discs.map((d) => ({ ...d, x: d.x + dx, y: d.y + dy })) });
  }
  return { dots, copies };
}
function layTiny(pixels: Uint32Array, { w, h, ground }: HolesAsk, { goes }: Tiny, { dots, copies }: TinyLaid): void {
  for (const { a, b, c, discs } of copies) {
    const list = pulsedList(dots, a, c, goes, ground);
    layList(pixels, list, a, b, goes);
    layDiscs(pixels, w, h, discs);
    layList(pixels, list, b, c, goes);
  }
}
/**
 * When each cell of a ring goes over from one step to the next: those that are another in the next one, evenly from the one step to the other. So in every picture some do, and never many. Whose turn is when goes by where a cell lies from the hole's middle and
 * by the hole: one after another round the ring each is the golden share of the whole time later than the last one. So neighbours never go together, and of any piece of the ring as few go in one picture as of all of it. A cell that is the same in both stays.
 */
function goesOver(kept: Tiny, is: Dots, next: Dots, { id, discs: [{ x, y }] }: Shown): void {
  const [mx, my] = [Math.floor(x), Math.floor(y)];
  const { at, name: names, dot, turn, before } = OVER;
  const last = at.length - 1;
  const round = (OVER.round += 1);
  const leaves = (kept.leaves = new Float32Array(is.n).fill(2));
  const comes = (kept.comes = new Float32Array(next.n).fill(2));
  if (is.n + next.n > OVER.most) return;
  for (let n = 0; n < is.n; n += 1) {
    const name = ((Math.floor(is.x[n]) + 8192) * 16384 + Math.floor(is.y[n]) + 8192) * 2 + (is.z[n] >= 0 ? 1 : 0);
    let k = Math.imul(name | 0, 0x9e3779b1) >>> 20;
    while (at[k] === round && names[k] !== name) k = (k + 1) & last;
    at[k] = round;
    names[k] = name;
    dot[k] = n;
    // (Nothing takes its place, as far as is known.)
    leaves[n] = -1;
  }
  // (Each that is another: how far round the ring it is, and which it is: of the next one, or, after those, one of this that nothing takes the place of.)
  let many = 0;
  const lucky = (dots: Dots, n: number, which: number): void => {
    const [a, b] = [Math.floor(dots.x[n]) - mx, Math.floor(dots.y[n]) - my];
    const slant = Math.max(1, Math.abs(a) + Math.abs(b));
    turn[many] = Math.floor((b >= 0 ? 1 - a / slant : 3 + a / slant) * 0x400000) * 0x100000 + which;
    many += 1;
  };
  for (let n = 0; n < next.n; n += 1) {
    const name = ((Math.floor(next.x[n]) + 8192) * 16384 + Math.floor(next.y[n]) + 8192) * 2 + (next.z[n] >= 0 ? 1 : 0);
    let k = Math.imul(name | 0, 0x9e3779b1) >>> 20;
    while (at[k] === round && names[k] !== name) k = (k + 1) & last;
    before[n] = -1;
    if (at[k] === round) {
      const was = dot[k];
      leaves[was] = 2;
      if (is.ink[was] === next.ink[n] && is.light[was] === next.light[n]) continue;
      before[n] = was;
    }
    lucky(next, n, n);
  }
  for (let n = 0; n < is.n; n += 1) if (leaves[n] < 0) lucky(is, n, next.n + n);
  turn.subarray(0, many).sort();
  // (Round the ring: one that only goes and one that only comes, as near to it as can be, have a turn together, half of it apart: so any piece of the ring keeps its light. A cell that is another ink in the next step has one by itself.)
  const { pair, slot } = OVER;
  let [go, come] = [0, 0];
  for (let k = 0; k < many; k += 1) {
    const which = turn[k] % 0x100000;
    if (which >= next.n) go += 1;
    else if (before[which] < 0) come += 1;
  }
  const pairs = Math.max(go, come);
  let slots = 0;
  let [gone, came, shared] = [0, 0, 0];
  for (let k = 0; k < many; k += 1) {
    const which = turn[k] % 0x100000;
    if (which < next.n && before[which] >= 0) {
      pair[k] = pairs + shared;
      shared += 1;
    } else if (which >= next.n) {
      pair[k] = Math.floor(((gone + 0.5) * pairs) / go);
      gone += 1;
    } else {
      pair[k] = Math.floor(((came + 0.5) * pairs) / come);
      came += 1;
    }
  }
  slots = pairs + shared;
  // (One turn after another, each the golden share of the whole later than the last.)
  const order = turn.subarray(many, many + slots);
  const begins = luck(id, 103);
  for (let k = 0; k < slots; k += 1) {
    const at = begins + k * 0.6180339887498949;
    order[k] = Math.floor((at - Math.floor(at)) * 0x1000000) * 0x100000 + k;
  }
  order.sort();
  for (let k = 0; k < slots; k += 1) slot[order[k] % 0x100000] = k;
  for (let k = 0; k < many; k += 1) {
    const which = turn[k] % 0x100000;
    const mine = slot[pair[k]];
    const goes = which >= next.n;
    const when = (mine + (!goes && before[which] >= 0 ? 0.5 : goes === (mine % 2 === 0) ? 0.25 : 0.75)) / slots;
    if (goes) leaves[which - next.n] = when;
    else {
      comes[which] = when;
      if (before[which] >= 0) leaves[before[which]] = when;
    }
  }
}
/** What `goesOver` works on: a table of cells by a number made of where they are (which round it was last written in, the cell, its dot), and the cells that go over, in their order. A tiny ring has a hundred or two. */
const OVER = { round: 0, most: 3000, at: new Int32Array(4096), name: new Float64Array(4096), dot: new Int32Array(4096), turn: new Float64Array(8192), before: new Int32Array(4096), pair: new Int32Array(4096), slot: new Int32Array(4096) };
/** What there is of a tiny ring now into `DOTS`: of this step what hasn't gone yet, of the next what has come. */
function bothInto({ is, next, goes, leaves, comes }: Tiny): void {
  DOTS.n = 0;
  const put = (from: Dots, n: number): void => putDot(from.x[n], from.y[n], from.z[n], from.ink[n], from.light[n], from.who[n]);
  if (is.carried === true && is.whole !== undefined && is.from !== undefined && is.shown !== null) {
    const { whole: dots, from, shown: { discs: [{ x, y }] } } = is;
    const by = widens(is, from);
    for (let n = 0; n < dots.n; n += 1) {
      const [dx, dy] = [dots.x[n] - from.x, dots.y[n] - from.y];
      const wider = by(Math.sqrt(dx * dx + dy * dy));
      putDot(x + dx * wider, y + dy * wider, dots.z[n], dots.ink[n], dots.light[n], dots.who[n]);
    }
    return;
  }
  if (is.dots !== undefined) for (let n = 0; n < is.dots.n; n += 1) if (next?.dots === undefined || leaves[n] > goes) put(is.dots, n);
  if (next?.dots !== undefined) for (let n = 0; n < next.dots.n; n += 1) if (comes[n] <= goes) put(next.dots, n);
}
/** What is in `DOTS`, the hole's disc between: at every copy that shows. */
type Sheet = Pick<HolesAsk, 'w' | 'h' | 'ws' | 'hs' | 'ground'>;
function layAll(pixels: Uint32Array, ask: Sheet, one: Shown): void {
  const { w, h } = ask;
  pulseDots(one.discs, ask.ground);
  const { x, y, r } = one.discs[0];
  // (As far as anything of it reaches: its beams, and what is falling to it.)
  let reach = r * 9;
  for (let n = 0; n < DOTS.n; n += 1) reach = Math.max(reach, Math.abs(DOTS.x[n] - x) + 1, Math.abs(DOTS.y[n] - y) + 1);
  // (Never more copies than the picture can show, whatever a dot may say of itself.)
  reach = Math.min(reach, 2 * (w + h) + ask.ws + ask.hs);
  eachWay(x, y, reach, ask, (dx, dy) => {
    layDots(pixels, w, h, ask.ground, false, 1, dx, dy);
    layDiscs(pixels, w, h, dx === 0 && dy === 0 ? one.discs : one.discs.map((d) => ({ ...d, x: d.x + dx, y: d.y + dy })), one.neck);
    layDots(pixels, w, h, ask.ground, true, 1, dx, dy);
  });
}

/** A hole somebody dropped there `age` seconds ago (`at`: when, by the real clock), `left` of it there yet (0 to 1): from then on the gas round it falls in, and no galaxy. `ink`: the gas's. */
export function droppedAt(x: number, y: number, r: number, mass: number, at: number, age: number, left: number, ink: number): Shown {
  const hole: Hole = { x, y, r, plane: planeOf(at), shown: left };
  return { id: -1, mass, rings: [], discs: [discAt(x, y, r)], neck: 0, lenses: [hole], near: 0, gas: { hole, id: at % 20011, clock: age, inks: [WHITE, ink, ink] } };
}
function gasOf({ gas }: Shown, dx = 0, dy = 0): void {
  if (gas !== undefined) gasInto({ ...gas.hole, x: gas.hole.x + dx, y: gas.hole.y + dy }, gas.id, gas.clock, gas.inks, 0);
}
/** One of those by itself (in the ending, where the map's own holes are drawn elsewhere). */
export function drawDropped(pixels: Uint32Array, ask: Sheet, one: Shown): void {
  DOTS.n = 0;
  gasOf(one);
  layAll(pixels, ask, one);
}

/** Which body hole `k` is of now, and where that stands: for what is pointed at. */
export function bodyOf(cycle: Cycle & HolePlaces, k: number, f: number): { x: number; y: number; mass: number; first: boolean } | null {
  const { bodies, unions } = f < MEET_FROM ? aloneOf(cycle) : bodiesOf(cycle);
  for (const body of bodies) if (f >= body.from && f < body.to && body.holes.includes(k)) return { ...bodyAt(cycle, body, f, false), first: body.lead === k };
  for (const union of unions) if (f >= union.at && f < union.at + MEETS) for (const body of [union.a, union.b]) if (body.holes.includes(k)) return { ...bodyAt(cycle, body, f, false), first: body.lead === k };
  return null;
}
