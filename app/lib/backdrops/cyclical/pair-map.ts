import { dye, mix, pixel, type EngineEnv, type Palette } from '../engine';
import { spreadAt } from './cosmology';
import { universeTime } from './cycle';
import { shownScale as scaleAt } from './darkmatter';
import { leftAt } from './fate';
import { galaxySeed, patchSeed } from './galaxies';
import type { Pass } from './glow';
import { GREAT, type Meeting } from './great';
import { baseOf, heightOf, LIFT, lightOf, liftsOf, zoomOf, type Lifted, type LiftView } from './lift';
import { BOLD_UNDER, edged, MAP_MARKS } from './map-marks';
import { wordCells, wordWidth } from './map-words';
import { DWARFS, dwarfsOf } from './dwarfs';
import { dwarfSwarm, GIANT, giantOf, giantSwarm, type Swarm } from './giants';
import { lightAt, litWith, ONE_LIGHT } from './one-light';
import { aheadOf, apartAt, burstAt, drawHome, drawLeft, drawPair, freePair, LOOK, type Own } from './pair-draw';
import { DEAL, ease, hostOf, MAKE, makePair, planPair, UNIT, type Body, type Left, type Pair, type PairAsk, type Plan } from './pair-make';
import { KIND_IDS, patchIndexOf, placesOf } from './places';
import { FALL, H, highPlaceAt, highStarts, patchRailsOf, W, type Cycle, type HolePlaces } from './rails';
import { gliding, speedNow } from './sandbox';
import {
  allMeetings, coreAt, crowdAdd, goingNow, crowdDraw, CYCLICAL_CLOCK, focusDot, galaxyLine, goDotAt, holesShown, keptMeetings, litOf, inkOf, longOf, momentOf, newCrowd, panesShown, shapeAt, sizeOf,
  SMUDGE, smudgeAt, smudgeRadius, spreadOf, STAMP_NOW, stampFor, SWARM_NOW, topInk, traitOf, traitsOf, webInkOf, webOvalOf, type Cam, type Crowd, type CyclicalState,
} from './sim';
import { STAMPS, type Stamp } from './stamps';

/**
 * GALAXIES MEET ON THE MAP (docs/lanes/galaxies-meet-map; HOOK.md of docs/lanes/galaxies-meet is the plan it was built to): the hour's
 * great meetings (`great.ts`), each drawn on the map where it happens, true to size, as two galaxies become one (`pair-make.ts`,
 * `pair-draw.ts`); a quiet mark that draws the eye to it; and the ride, the view staying with the two to the end.
 *
 * On since 2026-12-24 (Luke: "Yes to both"). Off (`MEET.on`), nothing here is asked and the map is the map it was, cell for cell.
 *
 * WHERE THE TWO ARE is a pure function of the moment and the camera (`planPair`: no grains needed), so the hover, a click, the dive and
 * the picture ask one place (`pairPlace`), it is the same for everybody, and it runs back when time does. The heavier, the host, keeps its
 * rail; the lighter leaves its own, and its own depth, for the host's by the first pass. Only the GRAINS take time to make (about a
 * second of work, `MEET.budget` ms a picture): till they are there the two are drawn as every galaxy is, where the pass has them.
 * At MEDIUM and LOW a galaxy with no dot has nothing to draw or click: its meeting is left out, and the others are where HIGH has them.
 */
export const MEET = {
  /** The one switch. */
  on: true,
  /**
   * THE SAME GALAXY (docs/lanes/galaxies-meet-map-2, 2026-12-25). The map draws a giant and a dwarf sun by sun, each a shape of its own, and gives every galaxy the light it has at its
   * distance (`giants.ts`, `one-light.ts`). On: a galaxy in a meeting is that very galaxy, its own suns drawn out by the tide, and what is left is they. Off: grains dealt from a round stamp in its stead.
   */
  own: true,
  /** Only meetings whose two stand this near each other as they begin, in the host's half lengths (at zoom `at`, on a screen `screen` cells big: the same for everybody). */
  within: 20,
  at: 24,
  screen: [480, 270] as readonly [number, number],
  /** Pairs with grains at once; ms a picture for making them, and with motion off, in its one picture; pictures in which the grains take the ovals' place, and the most they are waited for once made. */
  most: 3,
  budget: 2.5,
  stillMost: 1000,
  come: 40,
  wait: 20,
  /** SANDBOX's speeds past this: no grains are made (a meeting is over in seconds). */
  fastest: 100,
};
export const MEET_MARK = {
  /** Marks at once; the ring's least radius, and how far it stands outside the host's oval (cells); cells from one of its dots to the next. */
  most: 2,
  least: 8,
  gap: 4,
  apart: 3.2,
  /** Its breath: how far in and out (cells), how long (seconds). */
  breath: 1.6,
  period: 7,
  /** How far its ink goes to white, and from the ground to its ink. */
  light: 0.25,
  strength: 0.85,
  /** Gone once the host is this long (half, cells): you are there. Pictures it takes to come or go. */
  near: 17,
  come: 30,
};
export const RIDE = {
  /**
   * The ride is a view, not the map: it goes as near as the two need. The camera itself comes to zoom `at` (nearer already: it stays, to `most`) and
   * the rest is a lens (`lensOf`), everything on the screen that much bigger about its middle: gone nearer by the camera, the two would fade as galaxies going by do.
   */
  at: 30,
  most: 40,
  /**
   * ONE distance, so that the eye can rest (Luke, 2026-12-23: "a bit jarring"): chosen before the way in, so that the farthest point of their swing from the first
   * pass on just fits (`fit` of the screen's height, `across` of its width, to each side of the middle; `body` how much of an oval is bright), and never bigger than
   * `big` of the height. The middle is the host's rail, which they go round: it hardly moves. As they fall together the view drifts nearer, once, `nearer` times,
   * between these two moments: half a minute at CYCLE 10.
   */
  fit: 0.45,
  across: 0.46,
  body: 0.72,
  big: 0.3,
  nearer: 1.6,
  drift: [0.52, 1] as readonly [number, number],
  /** Steps (sixtieths of a second) of the flight there; the share of its way the lens goes a step after it, and as a ride ends. */
  steps: 300,
  follow: 0.03,
  back: 0.05,
  /** The wheel's own part: a roll, and between what. */
  roll: 1.12,
  own: [0.4, 2.2] as readonly [number, number],
  /** How long (ms) the way out is said. */
  say: 6000,
  /** How much brighter the far lights behind are, the lens fully on (deepfield.ts: `lit`). */
  sky: 1,
  /** The other galaxies, the lens on: how much of it they have, and how much of their light: nothing beside the two is larger or plainer than they are. */
  others: { lens: 0.12, light: 0.45 },
  words: 'ESC OR DRAG TO LEAVE',
};

type Place = { x: number; y: number };
/** One meeting of a cycle, as the map has it. */
export type Meet = {
  m: Meeting;
  /** The dots of the host and the visitor, and their patches. */
  host: number;
  visitor: number;
  patches: [number, number];
  /** Where each's HIGH dot starts (null at HIGH: its own rail is that). */
  starts: [Place, Place] | null;
  ask: PairAsk;
  plan: Plan;
  /** Half lengths apart as they begin. */
  gap: number;
  pair: Pair | null;
  work: Generator<number, Pair, void> | null;
  left: Left | null;
  /** How far the grains have taken the ovals' place (0 to 1), and how far its mark is there. */
  come: number;
  /** Pictures its first moments have been worked at. */
  wait: number;
  mark: number;
  now: Now;
};
/** A meeting at a moment: its share `f` (0 begins, 1 one galaxy), the two rails, how much of the way from rail to pass is left, the pass's way less the start's (host radii). */
type Now = { of: object | null; at: number; f: number; rails: [Place, Place]; still: number; dx: number; dy: number };
type Meets = { list: Meet[]; of: Map<number, Meet>; flags: Uint8Array; on: Meet[]; at: number; rails: object | null };
/** What a dot is now: nothing, a host, a visitor, a visitor that is one with its host. */
export const [NONE, HOST, VISITOR, MERGED] = [0, 1, 2, 3];

const nearOn = (d: number, span: number): number => d - span * Math.round(d / span);
const fold = (v: number, span: number): number => v - span * Math.floor(v / span);
/** A galaxy's long half in cells at a zoom, as the crowd draws it. */
const halfOf = (trait: number, zoom: number): number => smudgeRadius(zoom, trait) * ((trait & 3) === 1 ? longOf(zoom) : 1);

const MEETS = new WeakMap<object, Meets>();

/** A cycle's meetings as the map shows them, once its great list is there (made ahead, never waited for). */
function meetsOf(state: CyclicalState): Meets | null {
  const { cycle } = state;
  const have = MEETS.get(cycle);
  if (have !== undefined) return have;
  const kept = keptMeetings(cycle);
  if (kept === null) return null;
  const list = [...kept].sort((a, b) => a.start - b.start || a.i - b.i);
  const made: Meets = { list: [], of: new Map(), flags: new Uint8Array(cycle.matter.n), on: [], at: -1, rails: null };
  const wanted = new Set(list.flatMap((m) => [m.i, m.j]));
  // Patch to dot; a patch two dots hold (MEDIUM, LOW) is one galaxy drawn twice: left as it is.
  const dots = new Map<number, number>();
  for (let i = 0; i < cycle.matter.n; i += 1) {
    const patch = patchIndexOf(cycle.matter.qx[i], cycle.matter.qy[i]);
    if (wanted.has(patch)) dots.set(patch, dots.has(patch) ? -1 : i);
  }
  const starts = highStarts(cycle, wanted);
  const { home } = placesOf(cycle);
  for (const m of list) {
    const [a, b] = [dots.get(m.i) ?? -1, dots.get(m.j) ?? -1];
    if (a < 0 || b < 0 || home[m.i] === 1 || home[m.j] === 1 || made.of.has(a) || made.of.has(b)) continue;
    const meet = meetOf(state, m, a, b, [starts.get(m.i) as Place, starts.get(m.j) as Place]);
    if (meet === null) continue;
    made.list.push(meet);
    made.of.set(a, meet).set(b, meet);
  }
  MEETS.set(cycle, made);
  return made;
}

/** One meeting, or null where its two stand too far from each other. What is asked for the pair is the same for everybody: none of it is this screen's. */
function meetOf(state: CyclicalState, m: Meeting, a: number, b: number, starts: [Place, Place]): Meet | null {
  const cycle = state.cycle as Cycle & HolePlaces;
  const traits = traitsOf(cycle);
  const like = (i: number): { kind: Body['kind']; size: number } => ({ kind: KIND_IDS[traits[i] & 3], size: sizeOf(traits[i]) });
  const swap = hostOf(like(a), like(b)) === 1;
  const [host, visitor] = swap ? [b, a] : [a, b];
  const from: [Place, Place] = swap ? [starts[1], starts[0]] : starts;
  const patches: [number, number] = swap ? [m.j, m.i] : [m.i, m.j];
  const { lift } = liftsOf(cycle);
  const t = universeTime(m.start);
  const [h, v] = from.map((p) => highPlaceAt(cycle, p, t));
  const zoom = zoomOf(heightOf(MEET.at, lift[host]), lift[visitor]);
  if (zoom === 0) return null;
  const s = baseOf(MEET.screen[0], MEET.screen[1]) * zoom * spreadAt(m.start);
  const [dx, dy] = [nearOn(v.x - h.x, W) * s, nearOn(v.y - h.y, H) * s];
  const body = (i: number): Body => ({ ...like(i), seed: galaxySeed(state.u, state.n, cycle.matter, i), ...laidOf(traits[i]) });
  const [ba, bb] = [body(host), body(visitor)];
  const gap = Math.hypot(dx, dy) / ba.cells;
  if (gap > MEET.within) return null;
  const lives = patchRailsOf(cycle);
  const left = (patch: number): number => (t < lives.ignite[patch] ? 1 : leftAt((t - lives.ignite[patch]) / lives.tau[patch]));
  const ask: PairAsk = { a: ba, b: bb, dx, dy, short: m.len < GREAT.long * 0.75, gas: 1 - 0.6 * Math.min(1, Math.max(0, m.youngest / GREAT.gas)), age: 1 - (left(m.i) + left(m.j)) / 2 };
  return {
    m, host, visitor, patches, starts: state.detail === 'high' && state.share === 1 ? null : from, ask, plan: planPair(ask), gap, pair: null, work: null, left: null, come: 0, wait: 0, mark: 0,
    now: { of: null, at: -1, f: 0, rails: [{ x: 0, y: 0 }, { x: 0, y: 0 }], still: 1, dx: 0, dy: 0 },
  };
}

/** DOTS AND GLOW: how the pass of a meeting the hour shows lies for each of its two (`discLeft`'s `spin` and `gap`), as `meetOf`'s own plan has it, but told by their patches alone: the same at every DETAIL. */
const PASSES = new WeakMap<Meeting, readonly [Pass, Pass]>();
export function passOf(cycle: Cycle & HolePlaces, m: Meeting, patch: number): Pass | null {
  const { home, kind, cols } = placesOf(cycle);
  if (keptMeetings(cycle)?.has(m) !== true || home[m.i] === 1 || home[m.j] === 1) return null;
  let both = PASSES.get(m);
  if (both === undefined) {
    const starts = highStarts(cycle, [m.i, m.j]);
    const [a, b] = [m.i, m.j].map((i) => highPlaceAt(cycle, starts.get(i) as Place, universeTime(m.start)));
    const body = (i: number): Body => {
      const trait = traitOf(kind[i], i);
      return { kind: KIND_IDS[kind[i]], size: sizeOf(trait), ...laidOf(trait), seed: patchSeed(cycle.u, cycle.n, i % cols, Math.floor(i / cols)) };
    };
    // (How far apart they are, and their gas and age, change nothing of how they lie.)
    const plan = planPair({ a: body(m.i), b: body(m.j), dx: nearOn(b.x - a.x, W), dy: nearOn(b.y - a.y, H), short: m.len < GREAT.long * 0.75, gas: 1, age: 0 });
    const [host, visitor] = plan.lay.map((lay) => ({ spin: lay.turn * plan.sense * lay.up, gap: plan.gap }));
    both = plan.swapped ? [visitor, host] : [host, visitor];
    PASSES.set(m, both);
  }
  return both[patch === m.i ? 0 : 1];
}
/** How a galaxy's oval lies, as `stampFor` and the stamps' own steps have it. */
const laidOf = (trait: number): Pick<Body, 'cells' | 'flat' | 'tilt'> => {
  const spiral = (trait & 3) === 1;
  return { cells: halfOf(trait, MEET.at), flat: spiral ? Math.round((SMUDGE.flat / longOf(MEET.at)) * 20) / 20 : 1, tilt: spiral ? (((trait >> 3) & 31) * Math.PI) / 32 : 0 };
};

/** The meetings begun by now and what each dot is to them; null: none (or the switch is off). */
export function pairsAt(state: CyclicalState): Meets | null {
  if (!MEET.on) return null;
  const meets = meetsOf(state);
  if (meets === null || meets.list.length === 0) return null;
  const { f } = state.rails;
  if (meets.at !== f || meets.rails !== state.rails) {
    for (const meet of meets.on) meets.flags[meet.host] = meets.flags[meet.visitor] = NONE;
    meets.on = meets.list.filter((meet) => f >= meet.m.start);
    for (const meet of meets.on) {
      settle(state, meet);
      meets.flags[meet.host] = HOST;
      meets.flags[meet.visitor] = meet.now.f >= meet.plan.swing.moments.meet ? MERGED : VISITOR;
    }
    meets.at = f;
    meets.rails = state.rails;
  }
  return meets.on.length === 0 ? null : meets;
}

/** A meeting brought to the moment: its rails and how far the pass has the two from them. */
function settle(state: CyclicalState, meet: Meet): void {
  const { rails, cycle } = state;
  const { now, plan, m } = meet;
  now.f = (rails.f - m.start) / m.len;
  now.still = 1 - ease(now.f / plan.swing.moments.pass1);
  const way = apartAt(plan, now.f);
  const first = apartAt(plan, 0);
  now.dx = way[0] - first[0] * now.still;
  now.dy = way[1] - first[1] * now.still;
  [meet.host, meet.visitor].forEach((dot, q) => {
    const own = { x: rails.matterX[dot], y: rails.matterY[dot] };
    if (meet.starts !== null && rails.matterIn[dot] !== 1) {
      // (MEDIUM, LOW: from this DETAIL's dot to where HIGH has it by the first pass, and back before its hole takes it.)
      const high = highPlaceAt(cycle, meet.starts[q], rails.t);
      const part = (1 - now.still) * ease((cycle.swallow[dot] - rails.t - FALL) / 0.05);
      own.x += nearOn(high.x - own.x, W) * part;
      own.y += nearOn(high.y - own.y, H) * part;
    }
    now.rails[q] = own;
  });
}

/** A dot's depth over the map: a visitor's goes to its host's by the first pass. */
export function pairLift(state: CyclicalState, i: number): number {
  const { lift } = liftsOf(state.cycle);
  const meets = pairsAt(state);
  if (meets === null || !(meets.flags[i] >= VISITOR)) return lift[i];
  const meet = meets.of.get(i) as Meet;
  return lift[i] + (lift[meet.host] - lift[i]) * (1 - meet.now.still);
}

/** Whether a galaxy is in a meeting now, or is what one left. */
export const inMeeting = (state: CyclicalState, i: number): boolean => i >= 0 && !!pairsAt(state)?.flags[i];

/** The host a dot is one with now, or the dot itself. */
export function oneWith(state: CyclicalState, i: number): number {
  const meets = pairsAt(state);
  return meets !== null && meets.flags[i] === MERGED ? (meets.of.get(i) as Meet).host : i;
}

/**
 * The zooms the two rails are seen at, for the place of one of them (`who`). A galaxy the view has all but gone by (past LIFT.fade) would
 * throw the other one about, so it is held there: the host's for the visitor's place, the visitor's own the more it is with the host. `lost`: the host's, once gone by.
 */
function zoomsOf(state: CyclicalState, meet: Meet, height: number, who: 0 | 1, lost: number): [number, number] {
  const host = zoomOf(height, liftsOf(state.cycle).lift[meet.host]);
  const visitor = zoomOf(height, pairLift(state, meet.visitor)) || LIFT.fade;
  return [who === 0 ? host || lost : Math.min(LIFT.fade, host || LIFT.fade), visitor + (Math.min(LIFT.fade, visitor) - visitor) * (1 - meet.now.still)];
}

/** Where a meeting's host or visitor is drawn, in cells: `heartsOf` (pair-draw.ts) for rails seen through this view. */
function seatOf(state: CyclicalState, meet: Meet, who: 0 | 1, view: LiftView, lost = LIFT.fade): Place {
  const { now, plan } = meet;
  const [hz, vz] = zoomsOf(state, meet, view.height, who, lost);
  const s = baseOf(view.w, view.h) * (view.k ?? 1);
  const at = (q: 0 | 1, zoom: number): Place => ({ x: nearOn(now.rails[q].x - view.x, W) * s * zoom, y: nearOn(now.rails[q].y - view.y, H) * s * zoom });
  const h = at(0, hz);
  const cells = halfOf(traitsOf(state.cycle)[meet.host], hz) * lensOf(state);
  const share = who === 0 ? plan.heavy - 1 : plan.heavy;
  let [x, y] = [h.x, h.y];
  if (who === 1 && now.still > 0) {
    // (The visitor's rail the short way round from the host's, so it never flips to the universe's other side.)
    const v = at(1, vz);
    x += (v.x - h.x) * now.still;
    y += (v.y - h.y) * now.still;
  }
  return { x: view.w / 2 + x + share * now.dx * cells, y: view.h / 2 + y + share * now.dy * cells };
}

/** Where dot `i` is drawn if it is in a meeting, else null. `lost`: the zoom to go by once the view has gone by it. */
export function pairPlace(state: CyclicalState, i: number, view: LiftView, lost?: number): Place | null {
  const meets = pairsAt(state);
  if (meets === null || !meets.flags[i]) return null;
  return seatOf(state, meets.of.get(i) as Meet, meets.flags[i] === VISITOR ? 1 : 0, view, meets.flags[i] === HOST ? lost : undefined);
}

/** The camera that draws dot `i` of a meeting at the cell (x, y) at zoom `z`; null: it is in none. */
export function pairCam(state: CyclicalState, i: number, z: number, x: number, y: number, env: EngineEnv): Cam | null {
  const meets = pairsAt(state);
  if (meets === null || !meets.flags[i]) return null;
  const meet = meets.of.get(i) as Meet;
  const { now } = meet;
  const lift = pairLift(state, i);
  const height = heightOf(z, lift);
  const k = spreadOf(state);
  // The place moves in a line with the camera: read it from over the host, and go the rest.
  const who = meets.flags[i] === VISITOR ? 1 : 0;
  const [hz, vz] = zoomsOf(state, meet, height, who, z);
  const s = baseOf(env.w, env.h) * k;
  const per = who === 0 ? hz * s : (hz * (1 - now.still) + vz * now.still) * s;
  const [h] = now.rails;
  const seen = seatOf(state, meet, who, { w: env.w, h: env.h, x: h.x, y: h.y, height, seen: z, k }, z);
  return { x: fold(h.x + (seen.x - x) / per, W), y: fold(h.y + (seen.y - y) / per, H), z, lift };
}

/** The galaxies of meetings put where they are drawn, in a list of placed ones (`placeDots`); not those in `omit`, nor one that is one with its host. */
export function pairsInto(out: Lifted, state: CyclicalState, view: LiftView, margin: number, least = 0, omit: ReadonlySet<Meet> | null = null): void {
  const meets = pairsAt(state);
  if (meets === null) return;
  let n = 0;
  for (let k = 0; k < out.n; k += 1) {
    if (meets.flags[out.dot[k]] !== NONE) continue;
    if (n !== k) {
      out.dot[n] = out.dot[k];
      out.x[n] = out.x[k];
      out.y[n] = out.y[k];
      out.zoom[n] = out.zoom[k];
      out.light[n] = out.light[k];
    }
    n += 1;
  }
  for (const meet of meets.on) {
    if (omit !== null && omit.has(meet)) continue;
    for (const who of [0, 1] as const) {
      const dot = who === 0 ? meet.host : meet.visitor;
      if (meets.flags[dot] === MERGED || state.rails.matterIn[dot] === 1) continue;
      const zoom = zoomOf(view.height, pairLift(state, dot));
      if (zoom === 0 || zoom < least) continue;
      const at = seatOf(state, meet, who, view);
      if (at.x < -margin || at.x >= view.w + margin || at.y < -margin || at.y >= view.h + margin) continue;
      out.dot[n] = dot;
      out.x[n] = at.x;
      out.y[n] = at.y;
      out.zoom[n] = zoom;
      out.light[n] = lightOf(zoom, view.seen);
      n += 1;
    }
  }
  out.n = n;
}

/** The map's galaxies where they are drawn, for what reads the rails itself (the sky inside a galaxy, `websky.ts`): the rails and the depths, those of meetings moved to match. */
export function railsSeen(state: CyclicalState, view: LiftView): { rails: CyclicalState['rails']; lift: Float32Array } {
  const { lift } = liftsOf(state.cycle);
  const meets = pairsAt(state);
  if (meets === null) return { rails: state.rails, lift };
  const [x, y, gone, depth] = [state.rails.matterX.slice(), state.rails.matterY.slice(), state.rails.matterIn.slice(), lift.slice()];
  const s = baseOf(view.w, view.h) * (view.k ?? 1);
  for (const meet of meets.on) for (const dot of [meet.host, meet.visitor]) {
    if (meets.flags[dot] === MERGED) { gone[dot] = 1; continue; }
    const at = seatOf(state, meet, dot === meet.host ? 0 : 1, view);
    depth[dot] = pairLift(state, dot);
    const zoom = zoomOf(view.height, depth[dot]) || LIFT.fade;
    x[dot] = fold(view.x + (at.x - view.w / 2) / (s * zoom), W);
    y[dot] = fold(view.y + (at.y - view.h / 2) / (s * zoom), H);
  }
  return { rails: { ...state.rails, matterX: x, matterY: y, matterIn: gone }, lift: depth };
}

/** A galaxy's ink while new suns light in its meeting, seen as an oval or a dot (its grains show it one by one). */
export function burstInk(state: CyclicalState, i: number, ink: number): number {
  const meets = pairsAt(state);
  if (meets === null || !meets.flags[i]) return ink;
  const meet = meets.of.get(i) as Meet;
  const push = burstAt({ ...meet.plan, ask: meet.ask }, meet.now.f);
  return push > 0 ? mix(ink, topInk(state), push * LOOK.blue) : ink;
}

// ---------------------------------------------------------------------------------------------------------------------------
// The grains.

/** A meeting drawn in grains this picture (`left`: over, as the one stamp it left), and how much of it: the rest is its ovals. */
export type Job = { meet: Meet; part: number; left: boolean; size: number };
let SCRATCH = new Uint32Array(0);
let LUCK = new Float32Array(0);
const plain = newCrowd();
const two = newCrowd();

/** Which meetings are drawn in grains in this view, and the next slice of making. `skip`: the galaxy you are in. */
export function pairJobs(state: CyclicalState, view: LiftView, skip: number, still: boolean): Job[] {
  const meets = pairsAt(state);
  if (meets === null) return [];
  const { lift } = liftsOf(state.cycle);
  const traits = traitsOf(state.cycle);
  const seen: Job[] = [];
  for (const meet of meets.on) {
    // (One the edge of the dark is coming for goes as every other: `rim-look.ts`.)
    if (state.rails.matterIn[meet.host] === 1 || meet.host === skip || meet.visitor === skip || goingNow(state, meet.host).shown < 1) continue;
    const zoom = zoomOf(view.height, lift[meet.host]);
    if (zoom <= SMUDGE.blend) continue;
    const size = halfOf(traits[meet.host], zoom) * lensOf(state);
    const at = seatOf(state, meet, 0, view);
    const reach = size * 6;
    if (at.x < -reach || at.y < -reach || at.x > view.w + reach || at.y > view.h + reach) continue;
    // (One going by in front fades out; its grains go with it.)
    // (Drawn as itself it does so as every galaxy does: sun by sun, `shapedOf`.)
    const near = sameNow() ? 1 : shapedOf(zoom);
    seen.push({ meet, part: near, left: meet.now.f >= MAKE.home, size });
  }
  // The one ridden first, then the largest; one that has its grains keeps them against one hardly larger.
  const ridden = riding(state);
  const rank = ({ meet, size }: Job): number => (meet === ridden ? Infinity : size * (meet.pair ? 1.2 : 1));
  seen.sort((p, q) => (rank(p) === rank(q) ? 0 : rank(q) - rank(p)));
  const grains = seen.filter((job) => !job.left).slice(0, MEET.most);
  const holds = new Set(grains.map((job) => job.meet));
  const alive = meets.list.filter((meet) => meet.pair !== null || meet.work !== null);
  // (One that is over and still being made goes on: what it left is wanted.)
  const over = new Set(seen.filter((job) => job.left && job.meet.pair === null).map((job) => job.meet));
  for (const meet of alive) if (!holds.has(meet) && !over.has(meet) && (alive.length > MEET.most || holds.size === MEET.most || meet.now.f >= MAKE.home)) letGo(meet);
  work(state, [...grains, ...seen.filter((job) => job.left)].map((job) => job.meet), still);
  const jobs: Job[] = [];
  for (const job of [...grains, ...seen.filter((each) => each.left)]) {
    const { meet } = job;
    const ready = job.left ? meet.left !== null : meet.pair !== null && isAhead(state, view, meet, still);
    meet.come = !ready ? 0 : still ? 1 : Math.min(1, meet.come + 1 / MEET.come);
    const dot = state.standIn?.dot;
    const part = job.part * ease(meet.come) * (dot === meet.host || dot === meet.visitor ? (state.standIn?.left ?? 1) : 1);
    if (part > 0) jobs.push({ ...job, part });
  }
  return jobs;
}

/** Its grains let go: what stays is the galaxy that is left. */
function letGo(meet: Meet): void {
  if (meet.pair !== null) meet.left = freePair(meet.pair);
  meet.pair = null;
  meet.work = null;
  meet.wait = 0;
  if (meet.now.f < MAKE.home) meet.come = 0;
}

/** The slice of making a picture has: the first of these that wants it. One that is over is made, and let go at once. */
function work(state: CyclicalState, wanted: readonly Meet[], still: boolean): void {
  const { clock } = state.root.sandbox;
  const real = CYCLICAL_CLOCK.now();
  if (speedNow(clock, real) > MEET.fastest || (gliding(clock, real) && !still)) return;
  // (Motion off there is one picture: what can be made in a second is in it, the rest stays ovals.)
  const until = CYCLICAL_CLOCK.perf() + (still ? MEET.stillMost : MEET.budget);
  for (const meet of wanted) {
    const over = meet.now.f >= MAKE.home;
    if (over ? meet.left !== null : meet.pair !== null) continue;
    meet.work ??= makePair(meet.ask, meet.plan, sameNow() ? [ownSuns(state, meet, meet.host), ownSuns(state, meet, meet.visitor)] : null);
    for (;;) {
      const r = meet.work.next();
      if (r.done === true) {
        meet.pair = r.value;
        meet.work = null;
        if (over) letGo(meet);
        break;
      }
      if (CYCLICAL_CLOCK.perf() >= until) return;
    }
    if (CYCLICAL_CLOCK.perf() >= until) return;
  }
}

/** How much of a galaxy is its shape at this zoom (a ride's lens counted: seen big, it is no flat ball), the rest a smudge still (as `crowdDraw` has it). */
const shapedOf = (zoom: number): number => Math.max(0, Math.min(1, (zoom - SMUDGE.blend) / (SMUDGE.shapeFrom - SMUDGE.blend)));
/** Whether the two are drawn as the map draws them alone now. */
const sameNow = (): boolean => MEET.own && GIANT.on && ONE_LIGHT.on && STAMPS.on;
/** A galaxy's own suns as its meeting begins (null: a spiral's are its stamp's). The same for everybody: by the meeting's moment, not by when one came. */
function ownSuns(state: CyclicalState, meet: Meet, dot: number): Swarm | null {
  const cycle = state.cycle as Cycle & HolePlaces;
  const kind = traitsOf(cycle)[dot] & 3;
  if (kind === 1) return null;
  const seed = galaxySeed(state.u, state.n, cycle.matter, dot);
  return kind === 0 ? dwarfSwarm(seed) : giantSwarm(giantOf(cycle, patchIndexOf(cycle.matter.qx[dot], cycle.matter.qy[dot]), meet.m.start, allMeetings(cycle)), seed);
}
/** What the galaxy `stampFor` was just asked for has alone. */
function ownOf(stamp: Stamp): Own {
  const { gain, cells } = STAMP_NOW;
  const suns = { want: SWARM_NOW.want, shines: SWARM_NOW.shines.slice(), older: SWARM_NOW.older };
  return stamp.thick === undefined ? suns : { ...suns, gain, shown: Math.ceil(DEAL * litWith(stamp.thick, stamp.half, gain) * cells * cells) };
}
/** Each one's suns at rest in what is left: the light it brought, all in the host's inks. */
function homeOf(state: CyclicalState, c: Crowd, host: Own, cells: number): [Own, Own] {
  const kind = KIND_IDS[c.trait[1] & 3];
  return [host, { want: lightAt(kind, c.colour[0], c.zoom[1]) * cells * cells, shines: host.shines, older: host.older }];
}

/** The two's long halves in this view. */
function cellsOf(state: CyclicalState, view: LiftView, meet: Meet): [number, number] {
  const traits = traitsOf(state.cycle);
  const [hz, vz] = zoomsOf(state, meet, view.height, 0, LIFT.fade);
  const lens = lensOf(state);
  return [halfOf(traits[meet.host], hz) * lens, halfOf(traits[meet.visitor], vz) * lens];
}
/** Its grains' next moments worked out a few at a time (`aheadOf`): whether they are all there. */
function isAhead(state: CyclicalState, view: LiftView, meet: Meet, still: boolean): boolean {
  if (still || meet.come > 0) return true;
  const cells = cellsOf(state, view, meet);
  const reads = readsFor(cells[0]);
  // (Time run fast, the moments go by quicker than they are worked out: not waited for long.)
  meet.wait += 1;
  practise(state, view, meet);
  return aheadOf(meet.pair as Pair, meet.now.f, cells, reads) < reads || meet.wait > MEET.wait;
}
/**
 * NO HITCH: the first picture of a pair in its grains took 35 ms, a browser never having run it, and the cells' luck being dealt. So while its next
 * moments are worked out it is drawn small, with few grains, where nobody sees it.
 */
const PRACTICE = { w: 96, h: 54, cells: 9, pixels: new Uint32Array(96 * 54) };
function practise(state: CyclicalState, view: LiftView, meet: Meet): void {
  dealLuck(view.w * view.h);
  fill(two, state, view, meet, null, 0, false);
  const { w, h, cells, pixels } = PRACTICE;
  const by = cells / Math.max(1, two.r[0]);
  for (const g of [0, 1]) {
    two.x[g] = w / 2 + g * cells;
    two.y[g] = h / 2;
    two.r[g] *= by;
  }
  drawGrains(state, pixels, w, h, meet, null, 0, 1);
}
function dealLuck(n: number): void {
  if (SCRATCH.length === n) return;
  SCRATCH = new Uint32Array(n);
  LUCK = new Float32Array(n);
  for (let k = 0; k < n; k += 1) LUCK[k] = ((Math.imul(k + 1, 2654435761) ^ Math.imul(k + 7, 1597334677)) >>> 0) / 4294967296;
}
const readsFor = (cells: number): number => Math.min(800, Math.round(60 + 8 * cells));

/** The host (0) and the visitor (1) of a meeting as members of a crowd, each as it is placed, lit and sized now; `shown`: only those there are to see as galaxies. */
function fill(c: Crowd, state: CyclicalState, view: LiftView, meet: Meet, heat: Float32Array | null, floor: number, shown: boolean): void {
  const traits = traitsOf(state.cycle);
  const dwarfs = sameNow() && DWARFS.on ? dwarfsOf(state.cycle) : null;
  c.n = 0;
  c.stood = -1;
  c.left = state.standIn?.left;
  for (const who of [0, 1] as const) {
    const dot = who === 0 ? meet.host : meet.visitor;
    if (shown && who === 1 && meet.now.f >= meet.plan.swing.moments.meet) continue;
    const seen = zoomOf(view.height, pairLift(state, dot));
    if (shown && seen === 0) continue;
    const zoom = seen || LIFT.fade;
    const light = seen === 0 ? 0 : lightOf(zoom, view.seen);
    const at = seatOf(state, meet, who, view);
    if (shown && dot === state.standIn?.dot) c.stood = c.n;
    crowdAdd(c, at.x, at.y, smudgeRadius(zoom, traits[dot]) * lensOf(state), litOf(inkOf(state, dot, heat, 0, dwarfs), light, floor), traits[dot], zoom, dot, light);
  }
}

/** The one galaxy that is left: its halo, the stamp the meeting left, its core. */
function drawOne(state: CyclicalState, pixels: Uint32Array, w: number, h: number, meet: Meet, heat: Float32Array | null, floor: number): void {
  const c = two;
  const { suns } = meet.left as Left;
  if (suns !== undefined) {
    const inks: Uint32Array[] = [];
    const cells: number[] = [];
    const lies: Stamp[] = [];
    let host: Own | null = null;
    for (const g of [0, 1]) {
      lies.push(stampFor(c, g, { state, heat, floor }, true, true) as Stamp);
      host ??= ownOf(lies[0]);
      inks.push(STAMP_NOW.tones.slice());
      cells.push(STAMP_NOW.cells);
    }
    const part = shapedOf(c.zoom[0] * lensOf(state));
    if (part < 1) smudgeAt(pixels, w, h, c.x[0], c.y[0], c.r[0], c.colour[0], part, c.trait[0]);
    shapeAt(pixels, w, h, c.x[0], c.y[0], c.r[0], c.colour[0], c.trait[0], c.zoom[0], longOf(c.zoom[0]), part, false);
    drawHome(pixels, w, h, meet.left as Left, { x: c.x[0], y: c.y[0] }, cells, lies, inks[0], homeOf(state, c, host as Own, cells[1]), part);
    coreAt(pixels, w, h, c.x[0], c.y[0], c.colour[0], c.trait[0], c.zoom[0], cells[0], part);
    return;
  }
  stampFor(c, 0, { state, heat, floor }, true);
  shapeAt(pixels, w, h, c.x[0], c.y[0], c.r[0], c.colour[0], c.trait[0], c.zoom[0], longOf(c.zoom[0]), 1, false);
  drawLeft(pixels, w, h, meet.left as Left, { x: c.x[0], y: c.y[0] }, STAMP_NOW.cells, STAMP_NOW.tones);
  coreAt(pixels, w, h, c.x[0], c.y[0], c.colour[0], c.trait[0], c.zoom[0], STAMP_NOW.cells, 1);
}

/** The two in their grains: the halos, the pair, the cores; one halo and one core, the host's, once the hearts are one. */
function drawGrains(state: CyclicalState, pixels: Uint32Array, w: number, h: number, meet: Meet, heat: Float32Array | null, floor: number, near?: number): void {
  const c = two;
  const pair = meet.pair as Pair;
  const at: Place[] = [];
  const stamps: Stamp[] = [];
  const inks: Uint32Array[] = [];
  const cells: number[] = [];
  const young: number[] = [];
  const same = pair.left.suns !== undefined;
  const own: Own[] = [];
  for (const g of [0, 1]) {
    at.push({ x: c.x[g], y: c.y[g] });
    stamps.push(stampFor(c, g, { state, heat, floor }, true, same) as Stamp);
    if (same) own.push(ownOf(stamps[g]));
    inks.push(STAMP_NOW.tones.slice());
    cells.push(STAMP_NOW.cells);
    young.push(STAMP_NOW.young);
  }
  const hearts = meet.now.f >= meet.plan.swing.moments.meet ? [0] : [0, 1];
  const part = [0, 1].map((g) => (same ? shapedOf(c.zoom[g] * lensOf(state)) : 1)) as [number, number];
  for (const g of hearts) if (part[g] < 1) smudgeAt(pixels, w, h, c.x[g], c.y[g], c.r[g], c.colour[g], part[g], c.trait[g]);
  for (const g of hearts) shapeAt(pixels, w, h, c.x[g], c.y[g], c.r[g], c.colour[g], c.trait[g], c.zoom[g], longOf(c.zoom[g]), part[g], false);
  const both: [number, number] = [cells[0], cells[1]];
  drawPair(pixels, w, h, pair, { f: meet.now.f, at: [at[0], at[1]], cells: both, stamps: [stamps[0], stamps[1]], inks: [inks[0], inks[1]], young: [young[0], young[1]], fresh: topInk(state), floor, strong: true, ...(same ? { own: [own[0], own[1]] as const, home: homeOf(state, c, own[0], cells[1]), part } : {}), near: near ?? Math.min(1, Math.max(0, (lensOf(state) - 1) / 0.5)) * ease((both[0] - 10) / 14) });
  if (near === undefined) aheadOf(pair, meet.now.f, both, readsFor(both[0]));
  for (const g of hearts) coreAt(pixels, w, h, c.x[g], c.y[g], c.colour[g], c.trait[g], c.zoom[g], cells[g], part[g]);
}

/** The meetings of `jobs`, after the crowd: each in its grains, and, while those are coming in, its ovals where they are not yet. */
export function drawPairs(state: CyclicalState, pixels: Uint32Array, view: LiftView, heat: Float32Array | null, floor: number, jobs: readonly Job[]): void {
  const { w, h } = view;
  const draw = (to: Uint32Array, job: Job): void => (job.left ? drawOne : drawGrains)(state, to, w, h, job.meet, heat, floor);
  // (The largest last: the nearest.)
  for (const job of [...jobs].reverse()) {
    fill(two, state, view, job.meet, heat, floor, false);
    if (job.part >= 1) {
      draw(pixels, job);
      continue;
    }
    dealLuck(pixels.length);
    SCRATCH.set(pixels);
    draw(SCRATCH, job);
    fill(plain, state, view, job.meet, heat, floor, true);
    crowdDraw(plain, pixels, w, h, { state, heat, floor });
    for (let n = 0; n < pixels.length; n += 1) if (LUCK[n] < job.part) pixels[n] = SCRATCH[n];
  }
}

// ---------------------------------------------------------------------------------------------------------------------------
// The mark, and the ride.

type Ride = {
  on: Meet | null;
  armed: Meet | null;
  cycle: object | null;
  from: number;
  /** The lens now; the wheel's own part of it; steps into the flight; where it began: how near in all, and the cell the host's rail was on. */
  lens: number;
  own: number;
  step: number;
  start: { near: number; z: number; at: Place };
  marks: { meet: Meet; x: number; y: number; r: number }[];
};
const RIDES = new WeakMap<object, Ride>();
function rideOf(root: object): Ride {
  let ride = RIDES.get(root);
  if (ride === undefined) RIDES.set(root, (ride = { on: null, armed: null, cycle: null, from: 0, lens: 1, own: 1, step: 0, start: { near: 1, z: 1, at: { x: 0, y: 0 } }, marks: [] }));
  return ride;
}
/** How much bigger the ride's lens draws the map now (1: no ride, no lens). `sim.ts` has it in every place (`spreadOf`) and every size. */
export const lensOf = (state: CyclicalState): number => (MEET.on ? (RIDES.get(state.root)?.lens ?? 1) : 1);

/** The light of the far galaxies behind a ride: a sky, where the lens would leave it all but black. */
export const skyBehind = (state: CyclicalState): number => 1 + RIDE.sky * Math.min(1, Math.max(0, lensOf(state) - 1));

/** How much of the lens galaxy `i` is drawn by: a pair all of it, the others hardly any. */
export function lensFor(state: CyclicalState, i: number): number {
  const lens = lensOf(state);
  return lens === 1 || inMeeting(state, i) ? lens : 1 + (lens - 1) * RIDE.others.lens;
}
/** What is left of another galaxy's light beside a ride. */
export function besideRide(state: CyclicalState, i: number, zoom = Infinity): number {
  const lens = lensOf(state);
  // (A dwarf, and one so far off that it has no shape yet, go out altogether: they would stand there as flat balls.)
  const least = (traitsOf(state.cycle)[i] & 3) === 0 || zoom < SMUDGE.shapeFrom ? 0 : RIDE.others.light;
  return lens <= 1 || inMeeting(state, i) ? 1 : 1 - (1 - least) * Math.min(1, (lens - 1) / 0.5);
}

/** The meeting the view is riding, or null. */
export const riding = (state: CyclicalState): Meet | null => RIDES.get(state.root)?.on ?? null;
/** The marks of the last picture (the checks and the films read them). */
export const marksShown = (state: CyclicalState): readonly { meet: Meet; x: number; y: number; r: number }[] => RIDES.get(state.root)?.marks ?? [];

/** The ride over: the view stays over the place, its lens drawn back (`rideStep`). True: there was one. */
export function rideEnd(root: object): boolean {
  const ride = RIDES.get(root);
  if (ride === undefined) return false;
  const was = ride.on !== null;
  ride.on = null;
  ride.armed = null;
  return was;
}

/** The view of the web as its camera has it. */
const viewNow = (state: CyclicalState, env: EngineEnv, cam: Cam = state.root.cam): LiftView => ({ w: env.w, h: env.h, x: cam.x, y: cam.y, height: heightOf(cam.z, cam.lift ?? 0), seen: cam.z, k: spreadOf(state) });

/** The meeting whose mark a cell is in (not where another galaxy, named by the hover, is under it), or null. */
export function markUnder(state: CyclicalState, x: number, y: number, env: EngineEnv): Meet | null {
  if (!MEET.on || panesShown(state) !== 1) return null;
  const ride = RIDES.get(state.root);
  const mark = ride?.marks.find((each) => each.meet !== ride.on && Math.hypot(x - each.x, y - each.y) <= each.r + 2);
  if (mark === undefined) return null;
  if (state.root.cam.z < SMUDGE.blend) return mark.meet; // (specks: the mark is what is meant)
  const dot = goDotAt(state, x, y, env);
  return dot < 0 || dot === mark.meet.host || dot === mark.meet.visitor ? mark.meet : null;
}
/** The hover's words for a mark: its host's, as over the galaxy itself (`MEETING A SPIRAL SINCE MINUTE 21 · A GREAT COLLISION`). */
export function markWords(state: CyclicalState, x: number, y: number, env: EngineEnv): string | null {
  const meet = markUnder(state, x, y, env);
  return meet === null ? null : galaxyLine(state, meet.host);
}

/** A press on a mark: a quick click rides it (`rideTake`). */
export function rideArm(state: CyclicalState, meet: Meet | null): void {
  if (!MEET.on) return;
  rideOf(state.root).armed = meet;
}
/** The press let go as a click: true, a mark's, and the ride is on. */
export function rideTake(state: CyclicalState, clicked: boolean, env: EngineEnv): boolean {
  const ride = RIDES.get(state.root);
  if (ride === undefined) return false;
  const meet = ride.armed;
  ride.armed = null;
  if (!clicked) return false;
  ride.on = meet;
  if (meet === null) return false;
  ride.cycle = state.cycle;
  ride.from = CYCLICAL_CLOCK.now();
  // (The zoom read from the host's own height first: read from another's, it would stop short of it or go by.)
  focusDot(state, meet.host);
  const { cam } = state.root;
  const [h] = meet.now.rails;
  const s = baseOf(env.w, env.h) * cam.z * spreadOf(state);
  ride.step = 0;
  ride.own = 1;
  ride.start = { near: cam.z * ride.lens, z: Math.min(RIDE.most, Math.max(RIDE.at, cam.z)), at: { x: env.w / 2 + nearOn(h.x - cam.x, W) * s, y: env.h / 2 + nearOn(h.y - cam.y, H) * s } };
  return true;
}
/** The wheel (or + and -) on a ride: nearer or farther about the two. False: there is no ride. */
export function rideRoll(state: CyclicalState, inward: boolean): boolean {
  const ride = RIDES.get(state.root);
  if (ride === undefined || ride.on === null) return false;
  ride.own = Math.min(RIDE.own[1], Math.max(RIDE.own[0], ride.own * (inward ? RIDE.roll : 1 / RIDE.roll)));
  return true;
}

/** How long (cells) the host's half may be for the whole swing to fit, from just before the first pass to the end: the same at every moment. */
function reachOf(state: CyclicalState, meet: Meet, zoom: number, env: EngineEnv): number {
  const { plan } = meet;
  const traits = traitsOf(state.cycle);
  const wide = halfOf(traits[meet.visitor], zoom) / halfOf(traits[meet.host], zoom);
  const body = (i: number, size: number): Place => {
    const { flat, lean } = webOvalOf(state, i, zoom);
    return { x: size * Math.hypot(Math.cos(lean), flat * Math.sin(lean)), y: size * Math.hypot(Math.sin(lean), flat * Math.cos(lean)) };
  };
  const bodies = [body(meet.host, RIDE.body), body(meet.visitor, RIDE.body * wide)];
  let [ex, ey] = [0.1, 0.1];
  for (let k = 0; k <= 48; k += 1) {
    const [x, y] = apartAt(plan, plan.swing.moments.pass1 * 0.9 + (k / 48) * (plan.swing.moments.meet - plan.swing.moments.pass1 * 0.9));
    for (const who of [0, 1]) {
      const share = who === 0 ? 1 - plan.heavy : plan.heavy;
      ex = Math.max(ex, Math.abs(x) * share + bodies[who].x);
      ey = Math.max(ey, Math.abs(y) * share + bodies[who].y);
    }
  }
  return Math.min((env.h * RIDE.fit) / ey, (env.w * RIDE.across) / ex);
}

/** Each step of a ride: one slow flight to the two, then the view over them, as near as shows both. It ends as the last of the tails is home, or before its hole begins to pull the new galaxy in. */
export function rideStep(state: CyclicalState, env: EngineEnv): void {
  const ride = RIDES.get(state.root);
  if (ride === undefined) return;
  const { root } = state;
  const meet = ride.on;
  const meets = meet === null ? null : pairsAt(state);
  if (meet === null || meets === null || ride.cycle !== state.cycle || !meets.flags[meet.host] || meet.now.f >= MAKE.home || state.cycle.swallow[meet.host] - state.rails.t < FALL * 1.5 || goingNow(state, meet.host).shown < 1 || state.rails.matterIn[meet.host] === 1 || panesShown(state) !== 1) {
    ride.on = null;
    ride.lens = env.still === true || Math.abs(ride.lens - 1) < 0.004 ? 1 : Math.exp(Math.log(ride.lens) * (1 - RIDE.back));
    return;
  }
  // (Nothing else is aimed at, and the zoom is read from the host's own height all the way.)
  root.aim = null;
  root.glide = null;
  focusDot(state, meet.host);
  const traits = traitsOf(state.cycle);
  const [h] = meet.now.rails;
  const goal = ride.start.z;
  const half = halfOf(traits[meet.host], goal);
  const [from, to] = RIDE.drift;
  const long = Math.min(env.h * RIDE.big, reachOf(state, meet, goal, env)) * Math.pow(RIDE.nearer, ease((meet.now.f - from) / (to - from)));
  const lens = (long / half) * ride.own;
  ride.step = env.still === true ? RIDE.steps : ride.step + 1;
  const u = env.still === true ? 1 : ease(ride.step / RIDE.steps);
  let z = goal;
  if (u < 1) {
    const near = Math.exp(Math.log(ride.start.near) + (Math.log(goal * lens) - Math.log(ride.start.near)) * u);
    z = Math.min(goal, near);
    ride.lens = near / z;
  } else {
    // (A flight that ended short of `goal` goes on from as near as it was, the lens making up the rest: never a jump.)
    const now = (ride.lens * root.cam.z) / goal;
    ride.lens = env.still === true ? lens : now * Math.pow(lens / now, RIDE.follow);
  }
  // (On the way, the host's rail goes evenly from the cell it was on to the middle.)
  // (The middle of a cell, never its edge: there a hair's rounding would set the whole galaxy a cell aside and back.)
  const middle = { x: Math.floor(env.w / 2) + 0.5, y: Math.floor(env.h / 2) + 0.5 };
  const at = { x: ride.start.at.x + (middle.x - ride.start.at.x) * u, y: ride.start.at.y + (middle.y - ride.start.at.y) * u };
  const s = baseOf(env.w, env.h) * z * spreadOf(state);
  const cam = { x: fold(h.x - (at.x - env.w / 2) / s, W), y: fold(h.y - (at.y - env.h / 2) / s, H), z, lift: root.cam.lift };
  root.cam = cam;
  root.camTo = { ...cam };
  root.roamed = true;
}

/** The marks over the web as drawn, and, as a ride begins, how to leave it. */
export function drawMeetMarks(state: CyclicalState, pixels: Uint32Array, palette: Palette, env: EngineEnv): void {
  if (!MEET.on) return;
  const ride = rideOf(state.root);
  ride.marks = [];
  if (!MAP_MARKS.on || panesShown(state) !== 1 || scaleAt(state.rails.f) < 1) return;
  const meets = pairsAt(state);
  if (meets === null) return;
  const { w, h } = env;
  const view = viewNow(state, env);
  const { lift } = liftsOf(state.cycle);
  const traits = traitsOf(state.cycle);
  const ground = state.ground === 0 ? pixel(0, 0, 0) : state.ground;
  const real = CYCLICAL_CLOCK.now();
  const holes = holesShown(state, env);
  const seen: { meet: Meet; x: number; y: number; r: number; off: number }[] = [];
  for (const meet of meets.on) {
    const zoom = zoomOf(view.height, lift[meet.host]);
    // (Riding one, the others' marks are away: you have what you came for.)
    if (meet.now.f >= 1 || ride.on !== null || zoom === 0 || state.rails.matterIn[meet.host] === 1) continue;
    const half = halfOf(traits[meet.host], zoom) * lensOf(state);
    const { x, y } = seatOf(state, meet, 0, view);
    // (Round the host; round both while the visitor is close by, so it never cuts through one.)
    const v = seatOf(state, meet, 1, view);
    const off = Math.hypot(v.x - x, v.y - y);
    const alone = Math.max(MEET_MARK.least, half * SMUDGE.halo + MEET_MARK.gap);
    const both = off + halfOf(traits[meet.visitor], zoom) * lensOf(state) * SMUDGE.halo + MEET_MARK.gap;
    const r = alone + Math.max(0, both - alone) * (1 - ease((off / half - 1.8) / 1.2));
    if (half > MEET_MARK.near || x < 0 || y < 0 || x >= w || y >= h) continue;
    // (Never round a black hole, whose own ring it would be taken for.)
    if (holes.some((hole) => Math.hypot(hole.x - x, hole.y - y) < r + hole.r + 2)) continue;
    // The nearest the middle first, the larger counting as nearer; one that is marked keeps its mark against one hardly nearer.
    seen.push({ meet, x, y, r, off: (Math.hypot(x - w / 2, y - h / 2) - 4 * half) * (meet.mark > 0 ? 0.8 : 1) });
  }
  seen.sort((p, q) => p.off - q.off || p.meet.host - q.meet.host);
  const chosen = new Set(seen.slice(0, MEET_MARK.most).map((each) => each.meet));
  // (One on its way out leaves first: never more than two.)
  let shown = 0;
  for (const meet of meets.list) {
    if (!chosen.has(meet)) meet.mark = env.still === true ? 0 : Math.max(0, meet.mark - 1 / MEET_MARK.come);
    if (!chosen.has(meet) && meet.mark > 0 && seen.some((each) => each.meet === meet)) shown += 1;
  }
  const speed = speedNow(state.root.sandbox.clock, real);
  const beat = env.still === true ? 0 : Math.sin((momentOf(state) / Math.max(1, speed) / 1000 / MEET_MARK.period) * Math.PI * 2);
  for (const each of seen) {
    const { meet, x, y } = each;
    if (chosen.has(meet) && (meet.mark > 0 || shown < MEET_MARK.most)) {
      meet.mark = env.still === true ? 1 : Math.min(1, meet.mark + 1 / MEET_MARK.come);
      shown += 1;
    }
    if (meet.mark <= 0) continue;
    const r = each.r + beat * MEET_MARK.breath;
    const ink = mix(ground, mix(webInkOf(state, meet.host), dye(palette, 'white'), MEET_MARK.light), MEET_MARK.strength * ease(meet.mark));
    const dots = Math.max(12, Math.round((Math.PI * 2 * each.r) / (MEET_MARK.apart * (state.root.cam.z < BOLD_UNDER ? 1.5 : 1))));
    const cells = new Set<number>();
    // (Far out its dots are 2 cells across, as HOME's are, to read in the web's own grain.)
    const size = state.root.cam.z < BOLD_UNDER ? 2 : 1;
    for (let d = 0; d < dots; d += 1) {
      const a = (d / dots) * Math.PI * 2;
      const cx = Math.floor(x + Math.cos(a) * r);
      const cy = Math.floor(y + Math.sin(a) * r);
      for (let q = 0; q < size * size; q += 1) {
        const [px, py] = [cx + (q % size), cy + Math.floor(q / size)];
        if (px >= 0 && px < w && py >= 0 && py < h) cells.add(py * w + px);
      }
    }
    edged(pixels, w, h, cells, ink, ground);
    if (chosen.has(meet)) ride.marks.push({ meet, x, y, r: each.r });
  }
  if (ride.on !== null && real - ride.from < RIDE.say && real >= ride.from) {
    const words = wordCells(RIDE.words, w / 2 - wordWidth(RIDE.words) / 2, h * 0.93, w, h);
    edged(pixels, w, h, words, mix(ground, dye(palette, 'moon-ink'), 0.9), ground);
  }
}
