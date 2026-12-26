import { mix, pixel } from '../engine';
import { heartShareAt, spreadAt, WIDTH } from './cosmology';
import { growthAt } from './cycle';
import { BY_HOLE, fallen, MASS, massDate, massSide } from './drawing-in';
import { LIT_FROM } from './hole-look';
import { FALL, fallFrom, H, LAST_SWALLOW, W, type Cycle, type HolePlaces } from './rails';
import { discAcross } from './rim-look';
import { add, begin, done, lay } from './one-hole-fast';
import { cellsAhead, sumsFor, type Sums, anyLeft, BEAM, behind, BEND, bendAll, bendOne, BENDS, CLIP, discAt, DOTS, layDiscs, layDots, onlySeen, meet, MEET_HOLES, ONE_HOLE, planeOf, luck, RING, roomAt, roomIn, SAME, shareAt, weightOf, sinceAll, soft, starsOf, type Disc, type Hole, type Lens, type Plane, heatedLater, LATER, type Later } from './one-hole';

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
function fillIn(at: Moment, cycle: Cycle & HolePlaces, f: number, flat: boolean, only: readonly number[] | null): void {
  const n = cycle.holes.length;
  if (at.x.length !== n) Object.assign(at, { x: new Float64Array(n), y: new Float64Array(n), mass: new Float64Array(n), share: new Float64Array(n) });
  Object.assign(at, { cycle, f, flat, side: massSide(cycle) });
  const g = growthAt(f);
  for (let q = 0; q < (only?.length ?? n); q += 1) {
    const k = only === null ? q : only[q];
    at.x[k] = cycle.hx[k * 2] + g * cycle.hx[k * 2 + 1];
    at.y[k] = cycle.hy[k * 2] + g * cycle.hy[k * 2 + 1];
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
  if (aside) Object.assign(ASIDE, { cycle: null, f: -1 });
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
  disc: (mass: number, grown: number, f?: number) => number; grown: ((k: number, f?: number) => number) | null;
  ink: (i: number, f?: number) => number; size: (i: number) => number; one: (i: number, f?: number) => boolean;
  /** What the inks are made of: the page's colours, and the way of seeing. */
  palette?: unknown; layer?: string;
  /** Whose picture it is: its cycle, by which what stands of its bend is kept. */
  of?: object;
  /** How the picture goes round, in cells (0: it doesn't). */
  ws: number; hs: number;
  /** Galaxies are near enough to have a shape: one gives way to its own stars little by little (`TAKES`). */
  near?: boolean;
  /** The edge of the dark's hold on a body: where it is drawn and how it is pulled (`mass-draw.ts`). Null: it is not to be drawn. */
  edge?: (body: Body, at: { x: number; y: number }, r: number) => { x: number; y: number; r: number; near: number; bend: number; pull: Hole['pull']; still: boolean; shown: number } | null;
};
/** So many cells a hole is brought in, on a map that is shown once: by its own count it may stand past the map's border. */
export type Fold = { dx: number; dy: number };
const NO_FOLD: Fold = { dx: 0, dy: 0 };
/** One hole on the picture, or two becoming one: its rings (with whose galaxies are in each), its discs, what bends. */
export type Shown = { id: number; mass: number; rings: { hole: Hole; body: Body; fold: Fold }[]; discs: Disc[]; neck: number; lenses: Lens[]; near: number;
  /** A TINY RING (`TINY`): what to ask for it, at its own moment. */
  then?: HolesAsk };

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
  const one = (body: Body, given: Fold | null = null, ask: HolesAsk = now): { hole: Hole; at: BodyAt; near: number; bend: number; fold: Fold } | null => {
    const { f } = ask;
    const at = bodyAt(cycle, body, f, flat !== null, ask.grown);
    let r = ask.disc(at.mass, at.grown);
    if (!(r > 0) || !(holesAt(cycle, f, flat !== null).mass[body.lead] > 0)) return null;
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
    if (!isTiny(ask, it.hole)) {
      out.push(alone(it));
      continue;
    }
    // (As it was at its own moment, all of it.)
    const kept = tinyOf(cycle, ask, body);
    if (kept.shown === undefined) {
      const was = one(body, null, kept.then);
      kept.shown = was === null ? null : { ...alone(was), then: kept.then };
    }
    if (kept.shown !== null) out.push(kept.shown);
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
    out.push({ id: union.whole.id, mass, rings: [{ hole: met.a, body: union.a, fold: a.fold }, { hole: met.b, body: union.b, fold: b.fold }], discs: met.discs, neck: met.neck, lenses: met.lenses.map((l) => lensOf(l, Math.min(a.bend, b.bend))), near: Math.max(a.near, b.near) });
  }
  Object.assign(LAST, { ask, shown: out });
  return out;
}

/**
 * How many of a galaxy's stars go in to be seen (`least`, `most`; where more than `crowd` have gone into one hole not long ago, fewer each, down to `crowded`: together they are as much to see).
 * How many a full ring has room for: `roomIn`; and how many galaxies make it half full (`few`).
 */
const STARS = { least: 6, crowded: 1.6, crowd: 160, most: 1000, few: 16 };
/**
 * How a hole feeds, by one law: what fell in lately (`lately`, of a cycle; each meal comes on and dies away little by little, `on`), against its own weight, `full` galaxies for each
 * of it as hot as it gets. A great hole needs far more to glow as a small one does. (Heat goes by the power of three quarters of that.)
 */
const FEEDS = { on: 0.002, lately: 0.045, full: 8 };
function feastOf(cycle: Cycle & HolePlaces, meals: Meals, body: Body, f: number, flat: boolean): number {
  const now = holesAt(cycle, f, flat);
  let [sum, mass] = [0, 0];
  for (const k of body.holes) {
    mass += now.mass[k];
    const at = meals.at[k];
    for (let q = upTo(at, f - FEEDS.lately); q < at.length && at[q] <= f; q += 1) sum += soft((f - at[q]) / FEEDS.on) * (1 - soft((f - at[q]) / FEEDS.lately));
  }
  const v = Math.sqrt(Math.min(1, sum / Math.max(1e-6, mass * FEEDS.full)));
  return v * Math.sqrt(v);
}
/** The galaxy being laid: one of these for all of them, thousands a picture. */
const MEAL = { id: 1, at: 0.5, fall: 0.5, dx: 0.5, dy: 0.5, size: 0.5, flat: 0.45, inks: (): readonly [number, number, number] => inksNow(MEAL.id - 1), stars: 0.5, stay: 0.5, beam: 0.5, comes: 0.5 };
/** (And what all of a ring's have in common, for the quick way.) */
const LIKE = { ...MEAL };
const likeInks = (): readonly [number, number, number] => inksNow(LIKE.id - 1);
/** What each galaxy weighs (`weightOf`), once asked for. */
const WEIGHS = new Float64Array(SAME.ids);
const weighs = (id: number): number => (id >= SAME.ids ? weightOf(id) : WEIGHS[id] > 0 ? WEIGHS[id] : (WEIGHS[id] = weightOf(id)));
/** The dots of one ring into `DOTS`: every galaxy it has taken not long ago, and those falling. `copy`: of this one copy of it on a map that goes round, so many cells off, and what of it is off the picture is not worked out. */
export function ringOf(cycle: Cycle & HolePlaces, ask: HolesAsk, { hole: given, body, fold = NO_FOLD }: { hole: Hole; body: Body; fold?: Fold }, copy: { dx: number; dy: number } | null = null): void {
  const { f, flat } = ask;
  const before = DOTS.n;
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
  let taken = 0;
  for (const k of body.holes) taken += upTo(meals.at[k], f) - upTo(meals.at[k], f - (RING.life + RING.longer));
  // (Room by the cells it covers on the picture: the flatter it is seen, the fewer; and a thin ring has less than a wide one.)
  const feast = feastOf(cycle, meals, body, f, flat !== null);
  const share = shareAt(hole.r);
  // (As many whether it is hungry or fed: a hungry one is darker, not thinner.)
  const stay = roomIn(hole.r, hole.plane, soft(ask.s / ask.w - 1.1)) / (taken + STARS.few);
  const each = STARS.crowded + (STARS.least - STARS.crowded) * Math.min(1, STARS.crowd / Math.max(1, taken));
  for (let n = 0; n < body.holes.length; n += 1) {
    const k = body.holes[n];
    const [at, who, beam] = [meals.at[k], meals.who[k], meals.beam[k]];
    placeOf(cycle, body, n, f, flat !== null);
    const home = ask.cell(AT.x, AT.y);
    const own = { ...hole, feast, off, hx: home.x + fold.dx + (copy?.dx ?? 0) - hole.x, hy: home.y + fold.dy + (copy?.dy ?? 0) - hole.y };
    const fell = fellOf(body, n, at.length);
    // (All of them go in one call, but those still giving way to their own stars.)
    Object.assign(LIKE, MEAL, { inks: likeInks, fall: FALL * seconds, beam: 0, comes: 1 });
    const fast = who.length > 0 && begin(own, LIKE, f * seconds, seconds, CLIP.w, CLIP.h);
    // (Its ring and its beams off the picture: only the last ones, still on their way, can be on it.)
    for (let q = upTo(at, dark ? f - FALL * 0.5 : f - past); q < at.length && at[q] <= f + FALL; q += 1) {
      const t = at[q];
      if (off && beam[q] <= 0 && f - t > FALL * 0.5) continue;
      const i = who[q];
      if (t < LIT_FROM || ask.one(i)) continue;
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
      // (Nor what never comes nearer to the picture than where it began.)
      if (off && (beam[q] <= 0 || dark) && away > (Math.abs(dx) + Math.abs(dy)) * 1.2 + size + wide) continue;
      const stars = Math.max(own1 + 1, Math.min(STARS.most, each + 3 * Math.max(0, size * size - 1)));
      const comes = ask.near === true ? cameOver(f - t + FALL, seconds) : 1;
      if (fast && comes >= 1 && i + 1 < SAME.ids) {
        add(i + 1, t * seconds, dx, dy, beam[q], stars, own1, size);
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
      starsOf(own, MEAL, f * seconds, seconds);
      if (fast) begin(own, LIKE, f * seconds, seconds, CLIP.w, CLIP.h);
    }
    if (fast) lay();
  }
  done();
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
  const [ringX, ringY] = [Math.sqrt(ax * ax + bx * bx), Math.sqrt(ay * ay + by * by)].map((v) => hole.r * roomAt(hole.r) * Math.max(2.4, 3.6 * v));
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
  const g = growthAt(t);
  const side = massSide(cycle);
  const X = side * (cycle.hx[k * 2] + g * cycle.hx[k * 2 + 1]) + body.sx[n];
  const Y = cycle.hy[k * 2] + g * cycle.hy[k * 2 + 1] + body.sy[n];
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

const BENT = new WeakMap<object, Sums>();
/** What is on the picture already, bent round every hole of it (its threads, its dust), by all of them together. */
export function bendRound(pixels: Uint32Array, ask: HolesAsk, shown: readonly Shown[]): void {
  const lenses = shown.flatMap((one) => one.lenses).filter((l) => l.r >= 1);
  for (const l of lenses) eachWay(l.x, l.y, l.r * BENDS, ask, (dx, dy) => bendOne(ask.w, ask.h, l.x + dx, l.y + dy, l.r * BEND.ring, ask.flat === null));
  cellsAhead();
  let sums = ask.of === undefined ? undefined : BENT.get(ask.of);
  if (sums === undefined && ask.of !== undefined) BENT.set(ask.of, (sums = sumsFor()));
  bendAll(pixels, ask.w, ask.h, sums);
}

/**
 * Single galaxies behind a hole, each a cell on the picture: bent one by one, so that each is two short arcs and not a smear (`behind`). `near`: whether a hole
 * bends what is at a cell at all (asked for each of thousands: by tiles); `add`: one of them, which is then not to be drawn otherwise; `lay`: all of them.
 */
const TILE = 8;
/** `tiles`: which list of holes each tile has (0: none), those lists; and the galaxies kept, `n` of them (`who`: which of the list of `gatherBehind`, -1: of none); `arcs`: what is known already of how those are seen, else null. */
export type Behinds = { tiles: Uint16Array; lists: Lens[][]; across: number; n: number; x: Float64Array; y: Float64Array; ink: Uint32Array; who: Int32Array; arcs: Near | null };
const roomFor = (n: number): Pick<Behinds, 'x' | 'y' | 'ink' | 'who'> => ({ x: new Float64Array(n), y: new Float64Array(n), ink: new Uint32Array(n), who: new Int32Array(n) });
/**
 * AT REST hardly anything of it changes from one picture to the next, so it is kept (the live map alone), and everybody has the same at the same moment, also who has just come:
 * - A place is taken in eighths of a cell (a hole's half width in 32nds), and how a galaxy is seen goes by those alone. So its arcs are worked out anew only when it, or a hole of its tile, comes into another eighth: each at its own time.
 * - Which galaxies may stand behind a hole (`near`: those within `ASIDE_OF.tiles` tiles of one) is looked up among all of them only now and then, some three times a second at rest; in between only these are asked, by the very same test. It is looked up
 *   again before the quickest could have come from farther (`ASIDE_OF.pace`, widths of the map in a hundredth of a cycle; the quickest there was, in four universes: 0.32), and at once where a hole has come into a tile that had none.
 * On another view all of it is begun anew; while the view goes on changing nothing is kept.
 */
/** For each of the list: the eighth it was in (`x`, `y`: 0 is the first of the picture), the mark of its tile's holes (0: nothing is known), and its cells and their shares: `many` from `from` on in one long row of them. */
type Arcs = { x: Int32Array; y: Int32Array; mark: Int32Array; from: Int32Array; many: Int32Array; cells: Int32Array; shares: Float64Array; used: number };
const arcsFor = (n: number, room: number): Arcs => ({ x: new Int32Array(n), y: new Int32Array(n), mark: new Int32Array(n), from: new Int32Array(n), many: new Int32Array(n), cells: new Int32Array(room), shares: new Float64Array(room), used: 0 });
/** The same arcs for another list, `now` (both go up): those of whoever is in both, moved together in a row with room for twice as many. */
function arcsOver(old: Arcs, was: Int32Array, now: Int32Array): Arcs {
  let room = 4096;
  for (let q = 0; q < was.length; q += 1) if (old.mark[q] !== 0) room += 2 * old.many[q];
  const out = arcsFor(now.length, room);
  for (let q = 0, p = 0; q < now.length; q += 1) {
    while (p < was.length && was[p] < now[q]) p += 1;
    if (p >= was.length) break;
    if (was[p] !== now[q] || old.mark[p] === 0) continue;
    [out.x[q], out.y[q], out.mark[q], out.from[q], out.many[q]] = [old.x[p], old.y[p], old.mark[p], out.used, old.many[p]];
    for (let k = 0; k < old.many[p]; k += 1) {
      out.cells[out.used + k] = old.cells[old.from[p] + k];
      out.shares[out.used + k] = old.shares[old.from[p] + k];
    }
    out.used += old.many[p];
  }
  return out;
}
type Near = { view: readonly unknown[]; f: number; with: Uint8Array; who: Int32Array; arcs: Arcs; holes: Int32Array; lists: Map<number, { mark: number; of: readonly Lens[] }>; marks: number };
const NEAR_HOLES = new WeakMap<Cycle, Near>();
const ASIDE_OF = { tiles: 2, pace: 0.48 };
/** The middle of the eighth of a cell it is in: so it stays in its cell. */
const eighth = (v: number): number => (Math.floor(v * 8) + 0.5) / 8;
/** (One of these for each picture size, used again from picture to picture.) */
const BEHINDS: Behinds = { tiles: new Uint16Array(0), lists: [[]], across: 0, n: 0, ...roomFor(4096), arcs: null };
export function behindsOf(ask: HolesAsk, shown: readonly Shown[]): Behinds {
  const { w, h } = ask;
  const out = BEHINDS;
  out.across = Math.ceil(w / TILE);
  out.n = 0;
  out.arcs = null;
  const down = Math.ceil(h / TILE);
  if (out.tiles.length !== out.across * down) out.tiles = new Uint16Array(out.across * down);
  else out.tiles.fill(0);
  let used = 0;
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
      }
    }
  });
  return out;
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
type OnMap = { s: number; ox: number; oy: number; free: boolean; ws: number; hs: number };
type Places = { matterX: Float32Array; matterY: Float32Array; matterIn: Uint8Array };
/** The galaxies within `ASIDE_OF.tiles` tiles of one with a hole: also those that are not on the picture yet, by as much. */
function nearHoles(b: Behinds, { matterX, matterY, matterIn }: Places, { s, ox, oy, free, ws, hs }: OnMap, w: number, h: number): Int32Array {
  const [across, down] = [b.across, b.tiles.length / b.across];
  // (With as many tiles more all round the picture.)
  const { tiles: more } = ASIDE_OF;
  const wide = across + 2 * more;
  const near = new Uint8Array(wide * (down + 2 * more));
  for (let y = 0, t = 0; y < down; y += 1) for (let x = 0; x < across; x += 1, t += 1) if (b.tiles[t] !== 0) for (let j = 0; j <= 2 * more; j += 1) near.fill(1, (y + j) * wide + x, (y + j) * wide + x + 2 * more + 1);
  const edge = more * TILE;
  const out: number[] = [];
  for (let i = 0; i < matterX.length; i += 1) {
    // (Once it is taken it never comes out again.)
    if (matterIn[i] === 1) continue;
    let x = matterX[i] * s - ox;
    let y = matterY[i] * s - oy;
    if (free && (x < 0 || x >= ws)) x -= Math.floor(x / ws) * ws;
    if (free && (y < 0 || y >= hs)) y -= Math.floor(y / hs) * hs;
    if (asideOf(x, y, near, wide, w, h, edge) || (free && (asideOf(x - ws, y, near, wide, w, h, edge) || asideOf(x, y - hs, near, wide, w, h, edge) || asideOf(x - ws, y - hs, near, wide, w, h, edge)))) out.push(i);
  }
  return Int32Array.from(out);
}
const asideOf = (x: number, y: number, near: Uint8Array, wide: number, w: number, h: number, edge: number): boolean => x >= -edge && x < w + edge && y >= -edge && y < h + edge && near[((y + edge) >> 3) * wide + ((x + edge) >> 3)] !== 0;
/** What is kept for this view at `f` of the cycle, looked up anew where it has to be. */
function nearNow(cycle: Cycle, f: number, b: Behinds, rails: Places, map: OnMap, w: number, h: number): Near {
  const view = [w, h, map.s, map.ox, map.oy, map.free, map.ws, map.hs];
  let kept = NEAR_HOLES.get(cycle);
  const same = kept !== undefined && kept.view.every((v, k) => v === view[k]);
  if (kept !== undefined && same && f >= kept.f && (f - kept.f) * 100 * ASIDE_OF.pace * map.s < ASIDE_OF.tiles * TILE && holds(b, kept.with)) return kept;
  const who = nearHoles(b, rails, map, w, h);
  const tiles = Uint8Array.from(b.tiles, (v) => (v === 0 ? 0 : 1));
  if (kept === undefined || !same) kept = { view, f, with: tiles, who, arcs: arcsFor(who.length, 4096), holes: new Int32Array(b.tiles.length), lists: new Map(), marks: 0 };
  else Object.assign(kept, { f, with: tiles, arcs: arcsOver(kept.arcs, kept.who, who), who });
  NEAR_HOLES.set(cycle, kept);
  return kept;
}
function holds(b: Behinds, had: Uint8Array): boolean {
  for (let t = 0; t < had.length; t += 1) if (b.tiles[t] !== 0 && had[t] === 0) return false;
  return true;
}
/** Each tile's holes get a number, another one whenever one of them is in another eighth than it was. */
function markHoles(b: Behinds, near: Near): void {
  for (let t = 0; t < b.tiles.length; t += 1) {
    if (b.tiles[t] === 0) continue;
    const is = b.lists[b.tiles[t]];
    let was = near.lists.get(t);
    let alike = was !== undefined && was.of.length === is.length;
    for (let k = 0; alike && was !== undefined && k < is.length; k += 1) alike = is[k].x === was.of[k].x && is[k].y === was.of[k].y && is[k].r === was.of[k].r;
    if (was === undefined || !alike) near.lists.set(t, (was = { mark: (near.marks += 1), of: is.slice() }));
    near.holes[t] = was.mark;
  }
}
/** The galaxies of the resting map, each a cell, that stand behind a hole at `f` of the cycle: put with those to be bent, and marked in `not`: the web is not to draw them. `flags`: those in a meeting, or one with another, are drawn with that. */
export function gatherBehind(b: Behinds, cycle: Cycle, f: number, rails: Places, view: OnMap, w: number, h: number, not: Uint8Array, flags: Uint8Array | null, ink: (i: number) => number): void {
  const { matterX, matterY, matterIn } = rails;
  const { s, ox, oy, free, ws, hs } = view;
  const was = NEAR_HOLES.get(cycle);
  const near = nearNow(cycle, f, b, rails, view, w, h);
  // (Not in the first picture of a view: it may be the only one.)
  if (near === was) {
    markHoles(b, near);
    b.arcs = near;
  }
  for (let q = 0; q < near.who.length; q += 1) {
    const i = near.who[q];
    let x = matterX[i] * s - ox;
    let y = matterY[i] * s - oy;
    if (free && (x < 0 || x >= ws)) x -= Math.floor(x / ws) * ws;
    if (free && (y < 0 || y >= hs)) y -= Math.floor(y / hs) * hs;
    if (!(x >= 0 && x < w && y >= 0 && y < h) || b.tiles[(y >> 3) * b.across + (x >> 3)] === 0 || not[i] === 1 || matterIn[i] === 1 || (flags !== null && flags[i] !== 0)) continue;
    not[i] = 1;
    addBehind(b, x, y, ink(i), q);
  }
}
export function layBehinds(pixels: Uint32Array, ask: HolesAsk, b: Behinds): void {
  const { w, h, ground } = ask;
  const near = b.arcs;
  let ink = 0;
  const put = (px: number, py: number, share: number): void => {
    if (px < 0 || py < 0 || px >= w || py >= h || !(share > 0.08)) return;
    const i = Math.floor(py) * w + Math.floor(px);
    pixels[i] = share >= 1 ? ink : mix(pixels[i] === 0 ? ground : pixels[i], ink, share);
  };
  const holesOf = (n: number): Lens[] => b.lists[b.tiles[(b.y[n] >> 3) * b.across + (b.x[n] >> 3)]];
  if (near !== null) layKept(pixels, w, h, ground, b, near, holesOf);
  else for (let n = 0; n < b.n; n += 1) {
    ink = b.ink[n];
    if (b.who[n] < 0) behind(b.x[n], b.y[n], holesOf(n), 1, put);
    else behind(eighth(b.x[n]), eighth(b.y[n]), holesOf(n), 1, put);
  }
  b.arcs = null;
}
/** The same of what is kept, and whatever isn't known yet worked out and kept. */
function layKept(pixels: Uint32Array, w: number, h: number, ground: number, b: Behinds, near: Near, holesOf: (n: number) => Lens[]): void {
  let { arcs } = near;
  const note = (px: number, py: number, share: number): void => {
    if (px < 0 || py < 0 || px >= w || py >= h || !(share > 0.08)) return;
    if (arcs.used === arcs.cells.length) near.arcs = arcs = { ...arcs, cells: grown(arcs.cells, new Int32Array(2 * arcs.used)), shares: grown(arcs.shares, new Float64Array(2 * arcs.used)) };
    arcs.cells[arcs.used] = Math.floor(py) * w + Math.floor(px);
    arcs.shares[arcs.used] = share;
    arcs.used += 1;
  };
  for (let n = 0; n < b.n; n += 1) {
    const q = b.who[n];
    const [bx, by] = [b.x[n], b.y[n]];
    const [x, y] = [Math.floor(bx * 8), Math.floor(by * 8)];
    const mark = near.holes[(by >> 3) * b.across + (bx >> 3)];
    if (arcs.mark[q] !== mark || arcs.x[q] !== x || arcs.y[q] !== y) {
      // (The row is full: those that are of use yet are moved together.)
      if (arcs.used + 256 > arcs.cells.length) near.arcs = arcs = arcsOver(arcs, near.who, near.who);
      const from = arcs.used;
      behind((x + 0.5) / 8, (y + 0.5) / 8, holesOf(n), 1, note);
      [arcs.x[q], arcs.y[q], arcs.mark[q], arcs.from[q], arcs.many[q]] = [x, y, mark, from, arcs.used - from];
    }
    const { cells, shares } = arcs;
    const ink = b.ink[n];
    for (let k = arcs.from[q], end = k + arcs.many[q]; k < end; k += 1) {
      const i = cells[k];
      const share = shares[k];
      pixels[i] = share >= 1 ? ink : mix(pixels[i] === 0 ? ground : pixels[i], ink, share);
    }
  }
}
const grown = <T extends Int32Array | Float64Array>(from: T, to: T): T => {
  to.set(from);
  return to;
};

/** So many times as large as the picture the map is, from where each copy of a hole is worked out by itself. */
export const NEAR_BY = 1.5;
/** The holes and all that is theirs: of each what is behind it, its disc, what is before it; the smallest first. `ready`: lays a body's ring as it was made ahead (`mass-rings-helper.ts`), where it was. */
export function drawBodies(pixels: Uint32Array, cycle: Cycle & HolePlaces, ask: HolesAsk, shown: readonly Shown[], ready: ((id: number) => Later | null) | null = null): void {
  if (!ONE_HOLE.on) return;
  const { w, h } = ask;
  const tinies = TINIES.get(cycle);
  if (tinies !== undefined) tinies.worked = 0;
  for (const one of [...shown].sort((a, b) => a.mass - b.mass)) {
    // Near by, where the map is far larger than the picture: each copy of it by itself, for next to nothing of it is on the picture. (A galaxy may come from half a map away: those falling are asked for as far.)
    if (ask.ws > w * NEAR_BY && ask.hs > h * NEAR_BY && one.rings.every(({ hole }) => hole.pull == null)) {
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
        CLIP.w = 0;
        layDots(pixels, w, h, ask.ground, false);
        layDiscs(pixels, w, h, one.discs.map((d) => ({ ...d, x: d.x + dx, y: d.y + dy })), one.neck);
        layDots(pixels, w, h, ask.ground, true);
      });
      continue;
    }
    if (laidAgain(cycle, one)) {
      layAll(pixels, ask, one);
      continue;
    }
    DOTS.n = 0;
    Object.assign(CLIP, ask.ws === 0 && ask.hs === 0 ? { w, h } : { w: 0, h: 0 });
    const later = ready === null ? null : ready(one.id);
    if (later !== null) inkLater(ask, later);
    else for (const ring of one.rings) ringOf(cycle, one.then ?? ask, ring);
    CLIP.w = 0;
    keepTiny(cycle, one);
    layAll(pixels, ask, one);
  }
  inksDone();
}
/**
 * A TINY RING (under `TINY.under` cells of half width: nearly all of them on the resting map) turns by a sixth of a cell from one picture to the next. So it is worked out anew only every `TINY.step` seconds, and laid as it was in between, a dot for each cell
 * one sees of it. Everybody sees the same at the same moment: the steps go by the universe's own time, never by how many pictures a page has drawn; a ring is always drawn, all of it and its disc, as it is at the beginning of its step (`momentIn`), also by
 * who comes to it in the middle of one; and it is laid again only on the very same view. Each ring's steps begin a third of one after the last one's, so that they are not all due in one picture.
 */
export const TINY = { on: true, under: 3.2, step: 0.1, turns: 3 };
/** When ring `id`'s step began, `t` seconds into the universe. */
export function momentIn(t: number, id: number): number {
  const part = (id % TINY.turns) / TINY.turns;
  return (Math.floor(t / TINY.step - part) + part) * TINY.step;
}
type Dots = { n: number; x: Float64Array; y: Float64Array; z: Float32Array; light: Float32Array; ink: Uint32Array; who: Int32Array };
/** `then`: what is asked for it, at its moment. `shown`: how it stands then (null: it isn't there); `dots`: its ring. Neither until they are asked for. */
type Tiny = { then: HolesAsk; look: readonly unknown[]; shown?: Shown | null; dots?: Dots };
/** `worked`: how many tiny rings were worked out in the last picture (for the check). */
const TINIES = new WeakMap<Cycle, { worked: number; all: Map<number, Tiny> }>();
export const tiniesWorked = (cycle: Cycle): number => TINIES.get(cycle)?.worked ?? 0;
/** What is laid of tiny ring `id` now (for the check). */
export const tinyDots = (cycle: Cycle, id: number): Dots | undefined => TINIES.get(cycle)?.all.get(id)?.dots;
const isTiny = (ask: HolesAsk, hole: Hole): boolean => TINY.on && ask.flat === null && ask.near !== true && hole.r < TINY.under && hole.pull == null;
/** All that says where on the picture a thing lies and in what colours: the same view is the very same. */
const lookOf = (ask: HolesAsk): readonly unknown[] => {
  const { x, y } = ask.cell(0, 0);
  return [ask.w, ask.h, ask.s, x, y, ask.ws, ask.hs, ask.minutes, ask.ground, ask.palette, ask.layer];
};
/** What is kept of a tiny ring for its moment and this view; begun anew where there is nothing. */
function tinyOf(cycle: Cycle, ask: HolesAsk, body: Body): Tiny {
  let tinies = TINIES.get(cycle);
  if (tinies === undefined) TINIES.set(cycle, (tinies = { worked: 0, all: new Map() }));
  const seconds = ask.minutes * 60;
  // (Not before it was there: two have just become it.)
  const f = Math.max(body.from, momentIn(ask.f * seconds, body.id) / seconds);
  const look = lookOf(ask);
  let kept = tinies.all.get(body.id);
  if (kept === undefined || kept.then.f !== f || kept.look.some((v, k) => v !== look[k])) {
    const { ink, one, disc, grown } = ask;
    const then: HolesAsk = { ...ask, f, ink: (i) => ink(i, f), one: (i) => one(i, f), disc: (mass, much) => disc(mass, much, f), grown: grown === null ? null : (k) => grown(k, f) };
    tinies.all.set(body.id, (kept = { then, look }));
  }
  return kept;
}
/** Its dots into `DOTS`, as they were worked out for this moment and view; false: they were not. */
function laidAgain(cycle: Cycle, one: Shown): boolean {
  const kept = one.then === undefined ? undefined : TINIES.get(cycle)?.all.get(one.id);
  if (kept?.dots === undefined || kept.then !== one.then) return false;
  DOTS.n = kept.dots.n;
  for (const list of ['x', 'y', 'z', 'light', 'ink', 'who'] as const) DOTS[list].set(kept.dots[list]);
  return true;
}
function keepTiny(cycle: Cycle, one: Shown): void {
  const tinies = one.then === undefined ? undefined : TINIES.get(cycle);
  if (tinies === undefined || one.then === undefined) return;
  tinies.worked += 1;
  onlySeen(one.then.ground);
  const kept = tinies.all.get(one.id);
  const { n } = DOTS;
  if (kept !== undefined && kept.then === one.then) kept.dots = { n, x: DOTS.x.slice(0, n), y: DOTS.y.slice(0, n), z: DOTS.z.slice(0, n), light: DOTS.light.slice(0, n), ink: DOTS.ink.slice(0, n), who: DOTS.who.slice(0, n) };
}
/** What is in `DOTS`, the hole's disc between: at every copy that shows. */
function layAll(pixels: Uint32Array, ask: HolesAsk, one: Shown): void {
  const { w, h } = ask;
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

/** Which body hole `k` is of now, and where that stands: for what is pointed at. */
export function bodyOf(cycle: Cycle & HolePlaces, k: number, f: number): { x: number; y: number; mass: number; first: boolean } | null {
  const { bodies, unions } = f < MEET_FROM ? aloneOf(cycle) : bodiesOf(cycle);
  for (const body of bodies) if (f >= body.from && f < body.to && body.holes.includes(k)) return { ...bodyAt(cycle, body, f, false), first: body.lead === k };
  for (const union of unions) if (f >= union.at && f < union.at + MEETS) for (const body of [union.a, union.b]) if (body.holes.includes(k)) return { ...bodyAt(cycle, body, f, false), first: body.lead === k };
  return null;
}
