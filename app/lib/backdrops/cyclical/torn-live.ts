import { mix, pixel, type EngineEnv } from '../engine';
import { SEEING } from '../seeing/layers';
import { heartShareAt, spreadAt } from './cosmology';
import { STILL_FROM } from './cycle';
import { LAST_SWALLOW, FALL, H, highPlaceAt, highStarts, movesAt, patchRailsOf, W, type Cycle, type HolePlaces } from './rails';
import { TORN_MEAL, tiltOfHole } from './hole-look';
import { BY_HOLE } from './drawing-in';
import { burnAt, leftAt } from './fate';
import { patchSeed } from './galaxies';
import { baseOf, LIFT, zoomOf, type Lifted, type LiftView } from './lift';
import { inMeeting, lensOf } from './pair-map';
import { KIND_IDS, patchIndexOf, placesOf } from './places';
import { discAcross, holeThere } from './rim-look';
import { holeDisc, longOf, panesShown, sizeOf, SMUDGE, smudgeRadius, traitOf, type CyclicalState } from './sim';
import { ONE_HOLE } from './one-hole-switch';
import { MEET_HOLES, planeOf } from './one-hole';
import { bodyOf } from './one-hole-map';
import { crossOf, heartAt, spinOf, TORN, type Torn, type TornAsk, type Way } from './torn';
import { drawStroke, drawTorn, inPlane, seenAt, type Dark, type Lies, type TornInks, type TornView } from './torn-draw';
import { askTorn, tornAsked, tornFree } from './torn-helper';

/**
 * A GALAXY TORN BY A HOLE, on the map (docs/lanes/torn-galaxy/BRIEF.md): which galaxies, when, and what is seen of them from where.
 *
 * WHICH: of all that a hole takes, one at a time (`APART`), the biggest and freshest that stand where the way in begins, a spiral before a giant, dealt from the cycle alone: the same for everybody, at
 * every DETAIL. All others go as they always did. THE DATES STAY: the first stars are at the ring at the galaxy's own date, and all that counts what a hole
 * takes goes by the rails as before. A unit of `torn.ts`'s time is `UNIT` of the cycle (1.8 s of an hour): the stretching
 * begins about where the rails' own fall does (`FALL`).
 *
 * A galaxy's hour, in that time: `ask` its making begins, on the helper; `glide` it leaves its place on the web for the way in; `TORN.from` its own stars take the
 * place of its picture; `TORN.there` the ring; `TORN.to` settled; `end` gone over into the hole's own ring, which has been brighter for it since (`TORN_MEAL`).
 * Not made by `glide`: it goes as it always did. (A page opened after its date has it come up out of nothing in `COMES` steps.)
 */
export const UNIT = 0.0005;
export const HOUR = { ask: -54, glide: -30, over: 26, end: 620 };
/** How long after one the same hole's next may come: never more than two at a hole, the older of them a ring by then. */
export const APART = 340;
const COMES = 90;
/**
 * How many cells the hole's disc is for a galaxy at it to be seen as a body (from, and wholly); from farther off a stroke, till so long after. The most at once.
 * (By the disc and not by the zoom: a great hole is as big at zoom 3 as a small one at 25, and the galaxy is as big as its hole makes it.)
 */
export const NEAR = { from: 5, full: 8, most: 2, stroke: [100, 160] as readonly number[] };
/** How far round its way galaxies stir, in its own sizes, and how far they go at the most (in discs). */
export const STIR = { within: 2, most: 0.09, from: 4 };
/** How flat a galaxy lies as it falls: by the map's own law (`webOvalOf` in `sim.ts`), from middling near, so that its stars begin where the galaxy is seen. (The same for every DETAIL: by its trait alone.) */
const FROM_HERE = 30;
const flatOf = (trait: number): number => ((trait & 3) === 1 ? SMUDGE.flat / longOf(FROM_HERE) : 1);

export type Fall = {
  readonly patch: number;
  readonly hole: number;
  /** The share of the cycle its first stars are at the ring: its date. */
  readonly date: number;
  readonly trait: number;
  /** Half as long as this many discs; its way in turned so far; the hole's ring's lean. */
  readonly size: number;
  readonly turn: number;
  readonly tilt: number;
  /** How that ring lies to us (ONE BLACK HOLE's: each its own way; unset: as the old ones'). */
  readonly lies?: Lies;
  readonly ask: TornAsk;
  /** What it had left when it went, and how hard it burned: its colours. */
  readonly left: number;
  readonly burn: number;
};
/** What a dwarf, a spiral and a giant are worth being the one that is seen: a spiral has arms to be drawn out. */
const WORTH: readonly number[] = [0.4, 1.6, 1.2];
const nearOn = (d: number, span: number): number => d - span * Math.round(d / span);
const ease = (v: number): number => {
  const u = v < 0 ? 0 : v > 1 ? 1 : v;
  return u * u * (3 - 2 * u);
};
/** The moment of its fall, at share `f` of the cycle: its first suns are at the ring at its date (`there`: when that is in its own time, once it is made). */
export const momentOfFall = (fall: Fall, f: number, torn: Torn | null = null): number => (torn?.there ?? TORN.there) + (f - fall.date) / UNIT;

/**
 * THE NEW HOLES (ONE BLACK HOLE): a galaxy is torn in the plane of the ring that is really there, and it goes round as that does. Only by a hole that is still one alone, and is so for as long after as the galaxy is seen best (`STAYS`): where two become one
 * their rings turn over into another. The hole leaves it out of its own streams (`tornTakes`).
 */
const STAYS = 150;
function lieOf(id: number): { tilt: number; lies: Lies } {
  const { ax, ay, bx, by, bz } = planeOf(id);
  const flat = Math.sqrt(bx * bx + by * by);
  return { tilt: Math.atan2(ay, ax), lies: { flat, up: -Math.sqrt(1 - flat * flat), way: bz < 0 ? -1 : 1 } };
}
/**
 * When each hole is first so near another that they will be one (a share of the cycle; Infinity: never), a little before the map itself finds it (`SLACK`): by where the holes are and by the galaxies' own lives, so the same at every DETAIL. (The map's own meetings go by
 * the dots, which at LOW weigh a hair otherwise: a list that hung on them was another one there.)
 */
const SLACK = 1.3;
const LOOKS = 0.002;
function* aloneUntil(cycle: Cycle & HolePlaces, discAt: (k: number, f: number) => number): Generator<void, Float64Array, void> {
  const n = cycle.holes.length;
  const until = new Float64Array(n).fill(Infinity);
  const [x, y, r] = [new Float64Array(n), new Float64Array(n), new Float64Array(n)];
  for (let q = 0; q * LOOKS < LAST_SWALLOW; q += 1) {
    const f = q * LOOKS;
    const g = movesAt(cycle.n, f);
    const spread = spreadAt(f);
    for (let k = 0; k < n; k += 1) {
      x[k] = cycle.hx[k * 2] + g * cycle.hx[k * 2 + 1];
      y[k] = cycle.hy[k * 2] + g * cycle.hy[k * 2 + 1];
      r[k] = discAt(k, f) / spread;
    }
    for (let a = 0; a < n; a += 1) for (let b = a + 1; b < n; b += 1) {
      if (!(r[a] > 0 && r[b] > 0) || (until[a] < Infinity && until[b] < Infinity)) continue;
      const reach = SLACK * MEET_HOLES.near * (r[a] + r[b]);
      const [dx, dy] = [nearOn(x[b] - x[a], W), nearOn(y[b] - y[a], H)];
      if (dx * dx + dy * dy > reach * reach) continue;
      until[a] = Math.min(until[a], f);
      until[b] = Math.min(until[b], f);
    }
    if (q % 8 === 7) yield;
  }
  return until;
}

/** Every galaxy of a cycle that is seen torn, by date; worked out a few at a time. */
export function* fallSteps(cycle: Cycle & HolePlaces): Generator<void, Fall[], void> {
  const lives = patchRailsOf(cycle);
  const { home, kind, cols } = placesOf(cycle);
  const could: number[] = [];
  // (What each hole weighs when, by the galaxies' own lives: by the dots it is a little another at every DETAIL.)
  const eaten: number[][] = cycle.holes.map(() => []);
  for (let i = 0; i < lives.n; i += 1) if (lives.owner[i] >= 0 && lives.by[i] === BY_HOLE) eaten[lives.owner[i]].push(lives.swallow[i]);
  for (const list of eaten) list.sort((a, b) => a - b);
  const joins = lives.drawn?.joins;
  const discAt = (k: number, f: number): number => {
    const hole = cycle.holes[k];
    if (f < hole.born) return 0;
    let [lo, hi] = [0, eaten[k].length];
    while (lo < hi) {
      const mid = (lo + hi) >> 1;
      if (eaten[k][mid] <= f) lo = mid + 1;
      else hi = mid;
    }
    return discAcross(hole.mass0 + lo * lives.unit) * heartShareAt(f, hole.born, hole.id, cycle.n);
  };
  const until = ONE_HOLE.on ? yield* aloneUntil(cycle, discAt) : null;
  yield;
  for (let i = 0; i < lives.n; i += 1) {
    const [date, k] = [lives.swallow[i], lives.owner[i]];
    if (lives.by[i] !== BY_HOLE || k < 0 || home[i] === 1) continue;
    // (Lit when it falls, and time to be torn before the dark is there.)
    if (lives.ignite[i] > date + (HOUR.ask - TORN.there) * UNIT || date + 100 * UNIT > Math.min(joins?.[k] ?? Infinity, LAST_SWALLOW)) continue;
    could.push(i);
  }
  yield;
  const starts = highStarts(cycle, could);
  yield;
  const from = heartAt(TORN.from);
  const bearing = Math.atan2(from[1], from[0]);
  const reach = Math.hypot(from[0], from[1]);
  const all: { fall: Omit<Fall, 'ask'>; worth: number }[] = [];
  for (let n = 0; n < could.length; n += 1) {
    if (n % 40 === 39) yield;
    const i = could[n];
    const [date, k] = [lives.swallow[i], lives.owner[i]];
    const hole = cycle.holes[k];
    const t = Math.max(0, date - FALL);
    const disc = discAt(k, date);
    const g = movesAt(cycle.n, t);
    const at = highPlaceAt(cycle, starts.get(i) as { x: number; y: number }, t);
    const dx = nearOn(at.x - (cycle.hx[k * 2] + g * cycle.hx[k * 2 + 1]), W);
    const dy = nearOn(at.y - (cycle.hy[k * 2] + g * cycle.hy[k * 2 + 1]), H);
    if (until !== null && date + STAYS * UNIT > until[k]) continue;
    const lie: { tilt: number; lies?: Lies } = until === null ? { tilt: tiltOfHole(hole.id) } : lieOf(hole.id);
    // Its way in is turned so that it begins on the side of the hole the galaxy stands on.
    const seen = inPlane(dx, dy, 0, { ...lie, turn: 0 });
    const flat = seen[1] * (lie.lies === undefined ? 2.5 ** 2 : 1 / lie.lies.flat ** 2);
    const turn = Math.atan2(flat, seen[0]) - bearing;
    const begins = seenAt(from[0], from[1], from[2], { ...lie, turn });
    const off = Math.hypot((dx * spreadAt(date)) / disc - begins.x, (dy * spreadAt(date)) / disc - begins.y) / reach;
    const trait = traitOf(kind[i], i);
    const size = 0.5 * SMUDGE.size[kind[i]] * Math.sqrt(sizeOf(trait));
    const left = leftAt((date - lives.ignite[i]) / lives.tau[i]);
    all.push({ worth: WORTH[kind[i]] * sizeOf(trait) + 1.2 * left - 2 * off, fall: { patch: i, hole: k, date, trait, size, turn, ...lie, left, burn: burnAt((date - lives.ignite[i]) / lives.tau[i]) } });
  }
  yield;
  all.sort((a, b) => b.worth - a.worth || a.fall.patch - b.fall.patch);
  const out: Fall[] = [];
  for (const { fall } of all) if (!out.some((one) => one.hole === fall.hole && Math.abs(one.date - fall.date) < APART * UNIT)) {
    out.push({ ...fall, ask: askOf(fall.trait, fall.size, patchSeed(cycle.u, cycle.n, fall.patch % cols, Math.floor(fall.patch / cols)), fall) });
    yield;
  }
  return out.sort((a, b) => a.date - b.date);
}
/** How it lies as it comes: as the web draws it, leaning to whichever side it is torn the most on (its spin with its way in). */
function askOf(trait: number, size: number, seed: number, view: Pick<TornView, 'tilt' | 'turn' | 'lies'>): TornAsk {
  const kind = KIND_IDS[trait & 3];
  const lean = (((trait >> 3) & 31) * Math.PI) / 32;
  const [c, s] = [Math.cos(lean), Math.sin(lean)];
  // (Cut off well before a sine's last place, which is not the same in every browser: what is worked out from it is.)
  const even = (way: Way): Way => [Math.round(way[0] * 8192) / 8192, Math.round(way[1] * 8192) / 8192, Math.round(way[2] * 8192) / 8192];
  const flat = flatOf(trait);
  const away = Math.sqrt(1 - flat * flat);
  const along = even(inPlane(c, s, 0, view));
  const [near, far] = [away, -away].map((d): Way => even(inPlane(-s * flat, c * flat, d, view)));
  const spin = spinOf(kind, seed);
  return { seed, kind, size, along, across: crossOf(along, near)[2] * spin >= crossOf(along, far)[2] * spin ? near : far };
}

/** One galaxy's fall as this sky has it. `late`: it goes as it always did. `come`: how much of it is there; `body`: how much of that as a body, not a stroke. */
type Live = { torn: Torn | null; late: boolean; come: number; body: number; dots: readonly number[] };
type Sky = { cycle: Cycle; work: Generator<void, Fall[], void> | null; falls: readonly Fall[]; live: Map<Fall, Live>; f: number };
const FALLS_OF = new WeakMap<Cycle, readonly Fall[]>();
const SKIES = new WeakMap<CyclicalState, Sky>();
const NONE: readonly Fall[] = [];
/** The falls of the cycle this sky is in (none till they are worked out, or with the switch off). */
export const fallsOf = (state: CyclicalState): readonly Fall[] => (TORN.on ? (SKIES.get(state)?.falls ?? NONE) : NONE);
/**
 * HOW FAR a galaxy is torn by now: 0 whole, 1 all of it in the ring; by the cycle and the moment alone, the same for everybody. 0 as well for the hundreds that go in as they always did, and until the cycle's list of falls is worked out.
 * (For who is inside one of them, and for whatever else should go by the same truth.)
 */
export function tornBy(cycle: Cycle, dot: number, f: number): number {
  const falls = TORN.on ? FALLS_OF.get(cycle) : undefined;
  if (falls === undefined) return 0;
  const patch = patchIndexOf(cycle.matter.qx[dot], cycle.matter.qy[dot]);
  const fall = falls.find((one) => one.patch === patch);
  return fall === undefined ? 0 : ease((momentOfFall(fall, f) - TORN.from) / (HOUR.end - TORN.from));
}
export const liveOf = (state: CyclicalState, fall: Fall): { readonly come: number; readonly body: number; readonly torn: Torn | null } | null => SKIES.get(state)?.live.get(fall) ?? null;

const toward = (from: number, to: number, by: number): number => (from < to ? Math.min(to, from + by) : Math.max(to, from - by));

/** One step: the list gone on with, what is due asked for, and what shows let come and go. Nothing here is drawn, and nothing drawn changes it. */
export function tornStep(state: CyclicalState, env: Pick<EngineEnv, 'w' | 'h'>, view: LiftView): void {
  if (!TORN.on || panesShown(state) !== 1) return;
  const { cycle, rails } = state;
  let sky = SKIES.get(state);
  if (sky === undefined || sky.cycle !== cycle) SKIES.set(state, (sky = { cycle, work: fallSteps(cycle), falls: NONE, live: new Map(), f: rails.f }));
  if (sky.work !== null) {
    const step = sky.work.next();
    if (step.done !== true) return;
    [sky.falls, sky.work, sky.f] = [step.value, null, rails.f];
    FALLS_OF.set(cycle, step.value);
  }
  // (The clock leapt: whatever is there now was there all along.)
  const leapt = rails.f < sky.f || rails.f - sky.f > 4 * UNIT;
  sky.f = rails.f;
  const due: { fall: Fall; live: Live; t: number; r: number; seen: boolean }[] = [];
  for (const fall of sky.falls) {
    const t = momentOfFall(fall, rails.f, sky.live.get(fall)?.torn);
    if (t < HOUR.ask || t > HOUR.end) {
      sky.live.delete(fall);
      continue;
    }
    let live = sky.live.get(fall);
    if (live === undefined) {
      const dots: number[] = [];
      for (let i = 0; i < cycle.matter.n; i += 1) if (patchIndexOf(cycle.matter.qx[i], cycle.matter.qy[i]) === fall.patch) dots.push(i);
      sky.live.set(fall, (live = { torn: null, late: false, come: 0, body: 0, dots }));
    }
    const at = holeCell(state, fall.hole, view);
    due.push({ fall, live, t, r: at.r, seen: at.r > 0 && Math.abs(at.x - env.w / 2) < env.w / 2 + 9 * at.r && Math.abs(at.y - env.h / 2) < env.h / 2 + 9 * at.r });
  }
  // Those in sight first, the biggest hole's first.
  due.sort((a, b) => Number(b.seen) - Number(a.seen) || b.r - a.r || a.fall.patch - b.fall.patch);
  let bodies = 0;
  for (const { fall, live, t, r, seen } of due) {
    if (live.torn === null && tornFree() && !tornAsked(fall.ask.seed)) askTorn(fall.ask, (torn) => void (live.torn = torn));
    const before = rails.f < fall.date;
    if (leapt) live.late = false;
    // Not made as it leaves its place: it goes as it always did, to the end. So does one that meets another then, or that somebody is flying to.
    if (t >= HOUR.glide && before && live.come === 0 && (live.torn === null || live.dots.includes(state.root.aim?.dot ?? -1) || live.dots.some((i) => inMeeting(state, i)))) live.late = true;
    const comes = live.torn !== null && !live.late && (t >= HOUR.glide || leapt);
    // (On its way in from its place there is nothing to come up: it begins where it stands.)
    live.come = leapt || (before && comes) ? Number(comes) : toward(live.come, Number(comes), 1 / COMES);
    const near = seen && bodies < NEAR.most ? ease((r - NEAR.from) / (NEAR.full - NEAR.from)) : 0;
    if (near > 0 && comes) bodies += 1;
    live.body = leapt ? near : toward(live.body, near, 1 / 30);
  }
}

/** Where hole `k`'s middle is on the screen, and its disc (0: it is not there). */
function holeCell(state: CyclicalState, k: number, view: LiftView): { x: number; y: number; r: number } {
  const { rails, cycle } = state;
  const zoom = zoomOf(view.height, LIFT.floor);
  const spread = view.k ?? 1;
  const s = baseOf(view.w, view.h) * zoom * spread;
  const there = rails.holeMass[k] > 0 && holeThere(cycle, rails.f, k) > 0 && zoom > 0;
  // (Two of the new holes that have become one stand where they stand together, as heavy as both.)
  const body = ONE_HOLE.on && there ? bodyOf(cycle, k, rails.f) : null;
  if (body !== null) {
    const r = holeDisc(cycle, rails, k, s / (spread / lensOf(state)), view.h) * (discAcross(body.mass) / discAcross(rails.holeMass[k]));
    return { x: view.w / 2 + nearOn(body.x - view.x, W) * s, y: view.h / 2 + nearOn(body.y - view.y, H) * s, r };
  }
  return { x: view.w / 2 + nearOn(rails.holeX[k] - view.x, W) * s, y: view.h / 2 + nearOn(rails.holeY[k] - view.y, H) * s, r: there ? holeDisc(cycle, rails, k, s / (spread / lensOf(state)), view.h) : 0 };
}

/** The zoom a galaxy of this trait is drawn `half` cells long at. */
function zoomFor(trait: number, half: number): number {
  let [lo, hi] = [0.5, 60];
  for (let n = 0; n < 24; n += 1) {
    const z = Math.sqrt(lo * hi);
    if (smudgeRadius(z, trait) * ((trait & 3) === 1 ? longOf(z) : 1) < half) lo = z;
    else hi = z;
  }
  return Math.sqrt(lo * hi);
}

type Seat = { x: number; y: number; zoom: number; light: number };
/** One on its way in, kept back: the sky is bent round the holes after the galaxies are drawn, and its own stars, which take its place, are drawn after that. `way`: where it is then, `bend` as below. */
export type Held = Seat & { dot: number; hole: number; way: (bend: ((away: number, r: number) => number) | null) => Seat };
/** Where a galaxy from its seat on the web is on its way in, how near and how bright. `bend`: where the hole's bending shows what lies so far from it (it leaves its place from where it is seen). */
function wayIn(fall: Fall, live: Live, t: number, hole: { x: number; y: number; r: number }, from: Seat, bend: ((away: number, r: number) => number) | null): Seat {
  const by = ease((t - HOUR.glide) / (TORN.from - HOUR.glide)) * live.come;
  const at = heartAt(Math.min(t, HOUR.over));
  const seen = seenAt(at[0], at[1], at[2], fall);
  let [dx, dy] = [from.x - hole.x, from.y - hole.y];
  const away = Math.hypot(dx, dy);
  if (bend !== null && away > 0.5) [dx, dy] = [(dx * bend(away, hole.r)) / away, (dy * bend(away, hole.r)) / away];
  return {
    x: hole.x + dx + (seen.x * hole.r - dx) * by,
    y: hole.y + dy + (seen.y * hole.r - dy) * by,
    zoom: from.zoom * Math.pow(zoomFor(fall.trait, fall.size * hole.r) / from.zoom, by),
    light: (from.light + (Math.max(from.light, 1.25) - from.light) * by) * (1 - ease((t - TORN.from) / (HOUR.over - TORN.from)) * live.come),
  };
}
/** The galaxies put where they are drawn, in a list of placed ones (`placeDots`): one on its way in, no longer one that is torn, and those that stir as it goes by. `hold`: those on their way in are put there instead, for the picture to draw them last. */
export function tornInto(out: Lifted, state: CyclicalState, view: LiftView, hold: Held[] | null = null): void {
  const falls = fallsOf(state);
  if (falls.length === 0) return;
  const f = state.rails.f;
  const sky = SKIES.get(state);
  if (sky === undefined) return;
  const moved = new Map<number, { fall: Fall; live: Live; t: number; hole: { x: number; y: number; r: number } }>();
  for (const [fall, live] of sky.live) {
    if (live.come === 0) continue;
    const t = momentOfFall(fall, f, live.torn);
    if (t > HOUR.glide) for (const i of live.dots) moved.set(i, { fall, live, t, hole: holeCell(state, fall.hole, view) });
  }
  const pulls = pullsOf(state, view);
  let n = 0;
  for (let k = 0; k < out.n; k += 1) {
    const dot = out.dot[k];
    let [x, y, zoom, light] = [out.x[k], out.y[k], out.zoom[k], out.light[k]];
    const own = moved.get(dot);
    if (own !== undefined && own.hole.r > 0) {
      const { fall, live, t, hole } = own;
      if (hold !== null) {
        hold.push({ dot, hole: fall.hole, x, y, zoom, light, way: (bend) => wayIn(fall, live, t, hole, { x, y, zoom, light }, bend) });
        continue;
      }
      ({ x, y, zoom, light } = wayIn(fall, live, t, hole, { x, y, zoom, light }, null));
      if (light <= 0.02) continue;
    } else if (pulls.length > 0) {
      const by = stirred(pulls, x, y);
      x += by.x;
      y += by.y;
    }
    [out.dot[n], out.x[n], out.y[n], out.zoom[n], out.light[n]] = [dot, x, y, zoom, light];
    n += 1;
  }
  out.n = n;
}
/** The galaxies that are torn here, from where they leave their place until nothing of them is left: a new hole leaves them out of its own streams, and the web goes on drawing them till their own stars do. */
export function tornTakes(state: CyclicalState): ReadonlySet<number> | null {
  let out: Set<number> | null = null;
  if (TORN.on) for (const live of SKIES.get(state)?.live.values() ?? []) if (live.come > 0 && !live.late) for (const i of live.dots) (out ??= new Set()).add(i);
  return out;
}
/** On the flat map: the galaxies whose place a stroke of their own stars has taken. */
export function tornAway(state: CyclicalState): ReadonlySet<number> | null {
  let out: Set<number> | null = null;
  if (TORN.on) for (const [fall, live] of SKIES.get(state)?.live ?? []) if (live.come > 0.5 && momentOfFall(fall, state.rails.f, live.torn) >= TORN.from) for (const i of live.dots) (out ??= new Set()).add(i);
  return out;
}
/** Where dot `i` is drawn, if a fall has moved it (null: where the web has it, `x`, `y`). */
export function tornPlace(state: CyclicalState, i: number, view: LiftView, x: number, y: number): { x: number; y: number } | null {
  if (fallsOf(state).length === 0) return null;
  const one: Lifted = { n: 1, dot: Int32Array.of(i), x: Float32Array.of(x), y: Float32Array.of(y), zoom: Float32Array.of(1), light: Float32Array.of(1) };
  tornInto(one, state, view);
  return one.n === 1 && (one.x[0] !== Math.fround(x) || one.y[0] !== Math.fround(y)) ? { x: one.x[0], y: one.y[0] } : null;
}

/** THE NEIGHBOURS STIR: the heart's way past each place, as it is on the screen, and how far on it is. They are drawn a little toward it as it goes by, and stay so. */
type Pull = { x: number; y: number; r: number; size: number; way: Float32Array; t: number };
const PASSES = 14;
function pullsOf(state: CyclicalState, view: LiftView): Pull[] {
  const out: Pull[] = [];
  for (const fall of fallsOf(state)) {
    const t = momentOfFall(fall, state.rails.f);
    if (t < 0) break;
    const at = holeCell(state, fall.hole, view);
    const far = 10 * at.r;
    if (at.r < STIR.from || at.x < -far || at.y < -far || at.x > view.w + far || at.y > view.h + far) continue;
    const way = new Float32Array(PASSES * 2);
    for (let k = 0; k < PASSES; k += 1) {
      const p = heartAt(k * 4);
      const seen = seenAt(p[0], p[1], p[2], fall);
      way.set([at.x + seen.x * at.r, at.y + seen.y * at.r], k * 2);
    }
    out.push({ ...at, size: fall.size, way, t });
  }
  return out;
}
function stirred(pulls: readonly Pull[], x: number, y: number): { x: number; y: number } {
  const by = { x: 0, y: 0 };
  for (const { x: hx, y: hy, r, size, way, t } of pulls) {
    if (Math.abs(x - hx) > 11 * r || Math.abs(y - hy) > 11 * r) continue;
    let [best, near] = [0, Infinity];
    for (let k = 0; k < PASSES; k += 1) {
      const d = Math.hypot(way[k * 2] - x, way[k * 2 + 1] - y);
      if (d < near) [best, near] = [k, d];
    }
    const within = STIR.within * 2 * size * r;
    if (near >= within) continue;
    const much = Math.min(near, STIR.most * r * (1 - near / within) * 2) * ease((t - best * 4 + 6) / 24);
    by.x += ((way[best * 2] - x) / Math.max(near, 1e-3)) * much;
    by.y += ((way[best * 2 + 1] - y) / Math.max(near, 1e-3)) * much;
  }
  return by;
}

/** Its colours: its own as it went, its young stars a little fresher, its heart older and whiter. */
function inksOf(state: CyclicalState, fall: Fall, floor: number, light: number): TornInks {
  const lut = state.matterLut;
  const bright = Math.round(Math.min(1, Math.sqrt(fall.burn)) * 7);
  const at = (older: number): number => lut[Math.min(31, Math.max(0, Math.round(fall.left * 31) - older)) * 8 + Math.max(4, bright)];
  const plain = SEEING.layer === 'natural';
  const white = plain ? pixel(255, 246, 228) : at(-6);
  const [young, middle, old] = [mix(at(-6), white, 0.15), at(1), mix(at(2), white, 0.4)];
  const ink = (age: number): number => (age < 0.35 ? young : age < 0.8 ? mix(young, middle, Math.min(1, (age - 0.35) * 4)) : old);
  return { ink, white, dust: mix(floor, at(-8), 0.3), floor, light };
}

/** Drawn over the holes: what is behind one goes round it, and never on its disc. Returns how many bodies and strokes were. */
export function drawFalls(state: CyclicalState, px: Uint32Array, view: LiftView, floor: number, darks: readonly Dark[] = []): { bodies: number; strokes: number } {
  const out = { bodies: 0, strokes: 0 };
  const sky = SKIES.get(state);
  if (!TORN.on || sky === undefined) return out;
  const f = state.rails.f;
  const latest = new Map<number, Fall>();
  for (const [fall, live] of sky.live) if (live.torn !== null && live.come > 0 && momentOfFall(fall, f, live.torn) >= TORN.from && fall.date > (latest.get(fall.hole)?.date ?? -1)) latest.set(fall.hole, fall);
  for (const [fall, live] of sky.live) {
    const t = momentOfFall(fall, f, live.torn);
    if (live.torn === null || live.come === 0 || t < TORN.from) continue;
    const { x, y, r } = holeCell(state, fall.hole, view);
    // (What is thrown out the farthest is some twenty discs off; hardly any of it is past twelve.)
    if (!(r > 0) || x < -12 * r || y < -12 * r || x > view.w + 12 * r || y > view.h + 12 * r) continue;
    const there = holeThere(state.cycle, f, fall.hole) * live.come * Math.min(1, (t - TORN.from) / 9);
    const at: TornView = { w: view.w, h: view.h, cx: x, cy: y, r, tilt: fall.tilt, turn: fall.turn, lies: fall.lies, others: darks.filter((one) => one.r > 0 && Math.hypot(one.x - x, one.y - y) > 0.6 * r) };
    const light = there * live.body * (1 - ease((t - TORN.to) / (HOUR.end - TORN.to))) * (1 - ease((f - LAST_SWALLOW) / (STILL_FROM - LAST_SWALLOW)));
    if (light > 0) {
      // (As bright as its picture was at first: it lights up as it is squeezed along its way.)
      drawTorn(px, live.torn, t, at, { ...inksOf(state, fall, floor, light), gain: 0.3 + 0.7 * ease((t - TORN.from) / 14) });
      out.bodies += 1;
    }
    const stroke = there * (1 - live.body) * (1 - ease((t - NEAR.stroke[0]) / (NEAR.stroke[1] - NEAR.stroke[0])));
    if (stroke > 0 && latest.get(fall.hole) === fall) {
      drawStroke(px, live.torn, t, at, inksOf(state, fall, floor, stroke));
      out.strokes += 1;
    }
  }
  return out;
}

/** THE RING AFTER IT: how much more there is on hole `k`'s ring for the galaxies torn there, and what they had left. */
TORN_MEAL.of = (cycle, k, f) => {
  if (!TORN.on) return null;
  let out: { much: number; left: number } | null = null;
  for (const fall of FALLS_OF.get(cycle) ?? NONE) {
    if (fall.hole !== k) continue;
    const t = momentOfFall(fall, f);
    const much = ease((t - TORN.there) / 110) * (1 - ease((t - TORN.to) / (HOUR.end - TORN.to + 100)));
    if (much > (out?.much ?? 0)) out = { much, left: fall.left };
  }
  return out;
};
