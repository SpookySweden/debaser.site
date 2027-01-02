import { pixel, type Engine, type EngineEnv, type Reading } from '../engine';
import type { Values } from '../knobs';
import { BALL, ballAt } from './ball';
import { cycleAt, ease, keepPin, PINNED, type Pin } from './cycle';
import { OPENING, pourOf } from './darkmatter';
import { zoomMost } from '../starfieldplus/framing';
import { galaxyCameraOf } from '../starfieldplus/whereabouts';
import { galaxyValues, TO_MIDDLE, type OmegaState } from './dive';
import { heaviestOf } from './drawing-in';
import { hourBack, smaller, smallerAt, wayBackFrom } from './farther-out';
import { HOLE, holeInto, hash, H, W } from './rails';
import { cycleMs } from './sandbox';
import { CYCLICAL_CLOCK, minutesOf } from './sim';
import { SOUP } from './soup';
import { chartAgain, letGalaxyGo, SURVEY_ACTION, surveying, webInstead } from './survey';
import { THROUGH, THROUGH_AT, THROUGH_BACK, THROUGH_LINE, THROUGH_NEAR, THROUGH_ON } from './through-switch';
import { wholeDoor } from './whole-door';
import { HAND } from './whole-hand';
import { outOf, standsWhole } from './whole-journey';
import type { Road } from './whole-road';

/**
 * THE CROSSING (`through-switch.ts`): out of NO SCALE, where nothing has a size or an hour, by way of a black hole, to the start of the same universe in another line of causes; and home again.
 *
 * - PAST THE SHAPE (only on THE WHOLE's road, `whole-journey.ts`, from its last stop): there is no farther out, only EARLIER (`farther-out.ts`). Each roll out takes the tab's hour back, and THE WHOLE, which draws the hour it is told, draws the universe as it was:
 *   its end backwards, the web, younger and smaller, a point; then it is black. Rolled in again the hour comes forward, and at the hour there is by then one stands where one stood: that one has run on meanwhile.
 * - IN THE BLACK nothing goes on. In the line above one rolls OUT: the black that was all round is left behind, is half the sky, is a ball with the opening's own light bent round it (`ball.ts`), a dot, and has closed. In the line
 *   below one rolls IN, and what comes out is all round: from within there is no ball to be seen, for a hole's edge is the beginning.
 * - THE HOUR begins with the first roll and runs on by itself; rolled out faster than that it goes along (`hourAt`), and nearer the edge again it is earlier: at the edge there is none. By the time the soup begins the ball has closed.
 * - HOME: rolled back into the black and once more the same way (whoever came by the whole goes back to that, the way one came), or by W from anywhere in the line, one is in everybody's line, at everybody's moment, and the map comes up out of the black dot by dot.
 *
 * What it looks out of is the galaxy beside the centre that lights first, as at any turn (`stayStep`, `dive.ts`): once the ball has closed all is OMEGA as it was. CHOSEN, and no law: how far a roll goes, how the hour goes with it.
 */
export const CROSSING = {
  /** The first step out of the black is so far from the edge (half-widths). By `dot` times that much the ball is less than a dot, and the rest goes by itself: by `all` its bend, which reaches much farther than it does, is less than a cell. */
  first: 1e-4, dot: Math.log(4e6), all: Math.log(3e9),
  /** A roll of the wheel (the distance's logarithm); how soon the eye follows, and how fast it goes at most. */
  notch: 0.6, soft: 0.07, most: 0.1,
  /** The hour at the edge's distance `at` (a logarithm) is `by`, a share of the cycle, and how it goes there; later than `till` no roll takes it. */
  hour: { at: 11.16, by: 0.03, power: 4.9, till: 0.036 },
  /** At the edge all the light there is stands at one's back, in one small round: so the eye looks away from the ball at first, and between these distances turns round to it. */
  turns: { from: 7.2, to: 11.2 },
  /** From here on the ball closes by itself, and by there it has. */
  closes: 0.036, closed: 0.048,
  /** Steps the map takes to come up at home; and steps after which, if nobody could be set beside the centre, it is the map as ever. */
  comes: 50, tries: 90,
};
/** PAST THE SHAPE: a roll, in the way's own doublings; how fast the eye follows at most; at 0:00 the universe, a small thing by now, is still `last` of the way, and `small` doublings, from being a point; and for so many steps the black holds whoever rolls on and on, or nobody would notice that there is one. */
export const BACK = { notch: 0.4, most: 0.05, last: 1.5, small: 3, holds: 50 };
/** The hour (a share of the cycle) a roll takes one to, at the distance `q`. */
export const hourAt = (q: number): number => Math.min(CROSSING.hour.till, CROSSING.hour.by * (Math.max(0, q) / CROSSING.hour.at) ** CROSSING.hour.power);
/** How far off the ball has gone by itself by the hour `f`. */
const goneBy = (f: number): number => CROSSING.all * ease((f - CROSSING.closes) / (CROSSING.closed - CROSSING.closes));
/** How far the eye is turned away from the ball at the distance `q`. */
export const lookAt = (q: number): number => Math.PI * (1 - ease((q - CROSSING.turns.from) / (CROSSING.turns.to - CROSSING.turns.from)));
/** How many half-widths from the ball's middle the eye is at `q`. */
export const radiiAt = (q: number): number => 1 + CROSSING.first * Math.exp(q);

type Seen = readonly [number, number, number];
const AHEAD: Seen = [0, 0, 1];
type Way = {
  n: number;
  /** Where on the road: past the shape, going back in time; in the black, on the way out of it, past the crossing; home again. */
  at: 'back' | 'black' | 'out' | 'past' | 'home';
  q: number;
  to: number;
  goes: number;
  f: number;
  last: number;
  /** Whether one has been set beside the centre, and the steps it was tried. */
  inside: boolean;
  tries: number;
  /** Where the ball stands for the eye (to its right, up, ahead); and for how many steps more the reader's own hand turns the view. */
  seen: Seen;
  hand: number;
  comes: number;
  /** By THE WHOLE's road, and the hour there (it runs on by itself); what the tab was pinned to there; and how one last stood before the shape. */
  whole: boolean;
  own: number;
  pin: Pin | null;
  road: Road | null;
  /** Steps the black still holds one. */
  holds: number;
};
const WAYS = new WeakMap<OmegaState, Way>();
/** For the checks. */
export const wayOf = (state: OmegaState): Way | undefined => WAYS.get(state);

/** The universe of this tab at share `f` of cycle `n`, and running on from there. (Never at nought itself: a clock's last figure could make it the end of the universe before.) */
function pinTo(n: number, f: number, values: Values): void {
  PINNED.by = { at: n + Math.max(f, 2e-9), from: CYCLICAL_CLOCK.real(), minutes: minutesOf(values) };
}
const momentNow = (values: Values): { n: number; f: number } => cycleAt(CYCLICAL_CLOCK.now(), minutesOf(values));

const newWay = (n: number, f: number): Way => ({ n, at: 'back', q: 0, to: 0, goes: 0, f, last: CYCLICAL_CLOCK.real(), inside: false, tries: 0, seen: AHEAD, hand: 0, comes: 0, whole: false, own: f, pin: null, road: null, holds: 0 });
function wayNow(state: OmegaState, values: Values): Way | undefined {
  const had = WAYS.get(state);
  if (had !== undefined || THROUGH.line === 0) return had;
  const { n, f } = momentNow(values);
  const way: Way = { ...newWay(n, f), at: THROUGH.black ? 'black' : 'past', f: THROUGH.black ? 0 : f };
  THROUGH.black = false;
  WAYS.set(state, way);
  return way;
}

/** Beside the centre: the same way in as at a turn one has waited for. */
function setBeside(state: OmegaState, way: Way, values: Values, env: EngineEnv): void {
  const { cosmos } = state;
  // (From THE WHOLE one stands at the chart: the web in its place, touched by nobody, unseen in the black.)
  if (way.whole) {
    webInstead(state, values, env, { x: W / 2, y: H / 2, z: 1 });
    letGalaxyGo(state, values, env);
    cosmos.root.roamed = false;
  }
  const { cycle } = cosmos;
  const h = heaviestOf(cycle);
  if (h < 0) return;
  holeInto(cycle, h, SOUP.from);
  state.stay = { n: cosmos.n - 1, hole: -1, x: ((HOLE.x % W) + W) % W, y: ((HOLE.y % H) + H) % H, dot: -1, of: null, at: CYCLICAL_CLOCK.now() };
  way.tries += 1;
}

/**
 * The ball, and with it the way the opening comes from, stands where it is seen: straight ahead as one begins (in the black there was nothing to look at, so that is no turn), and from there only the reader's own hand moves it. The view
 * turns by other things too: inside a galaxy its sun is held in the middle of what the windows leave free, and that is another place once one is opened, moved or hidden.
 */
function holdIt({ galaxy }: OmegaState, way: Way, env: EngineEnv): void {
  if (galaxy === null) return;
  const { fx, fy, fz, rx, ry, rz, ux, uy, uz } = galaxyCameraOf(galaxy);
  const at = TO_MIDDLE.get(galaxy);
  way.hand = env.pointer?.down === true ? TURNS_ON : Math.max(0, way.hand - 1);
  const now: Seen = at === undefined ? AHEAD : [at.x * rx + at.y * ry + at.z * rz, at.x * ux + at.y * uy + at.z * uz, at.x * fx + at.y * fy + at.z * fz];
  if (way.hand > 0) way.seen = now;
  const [a, b, c] = way.seen;
  // (Only if it has truly moved: a last figure would have the whole sky aimed anew in every picture.)
  if (at !== undefined && Math.hypot(now[0] - a, now[1] - b, now[2] - c) < 1e-3) return;
  TO_MIDDLE.set(galaxy, { x: rx * a + ux * b + fx * c, y: ry * a + uy * b + fy * c, z: rz * a + uz * b + fz * c });
}
/**
 * How far out of the galaxy one stands: nothing of it is seen in the opening, so it is only the way out that goes by it. Rolled past its far end one is on the map; and that end comes nearer when the dots grow, or a window is opened. So
 * during the crossing one stands well inside it (`share`), and at its end when the crossing is over: one roll more is the way out, as for everybody who waits for a first light.
 */
function standAt(state: OmegaState, values: Values, share: number): void {
  const { galaxy } = state;
  const visit = galaxy?.visit ?? null;
  if (galaxy === null || visit === null || visit.planet >= 0) return;
  visit.zoom = zoomMost(galaxy, visit, galaxyValues(state, values)) * share;
  visit.shown = visit.zoom;
}
const WELL_INSIDE = 0.1;
/** So many steps a view turned by hand may glide on. */
const TURNS_ON = 120;

/** Everybody's line again, at everybody's moment: the whole map, out of the black. */
function goHome(state: OmegaState, way: Way, values: Values, env: EngineEnv): void {
  BALL.by = null;
  state.stay = null;
  if (!surveying(state)) wholeDoor.action?.(state, SURVEY_ACTION, values, env);
  THROUGH.line = 0;
  PINNED.by = way.pin;
  keepPin(minutesOf(values), CYCLICAL_CLOCK.real());
  // (What is kept by the cycle and was worked out from the other line's galaxies goes with it: the same web, in a new hand.)
  state.cosmos.cycle = { ...state.cosmos.cycle };
  // (From this line's own whole, too, it is the map.)
  if ((outOf(state)?.road ?? null) !== null) wholeDoor.action?.(state, SURVEY_ACTION, values, { ...env, still: true });
  Object.assign(way, { at: 'home', comes: env.still === true ? 1 : 0, to: 0, q: 0 });
}

/** The eye's own way after the rolls: soon, and never faster than `most`. */
function follows(way: Way, most: number, still: boolean): void {
  if (still) {
    way.q = way.to;
    return;
  }
  const { soft } = CROSSING;
  way.goes = Math.max(-most, Math.min(most, way.goes + soft * soft * (way.to - way.q) - 2 * soft * way.goes));
  way.q = Math.max(0, way.q + way.goes);
  if (Math.abs(way.to - way.q) < 1e-3 && Math.abs(way.goes) < 1e-3) Object.assign(way, { q: way.to, goes: 0 });
}
/** The hour there is meanwhile where one left from; in the universe after, this one's last. (A tab pinned there to a moment of its own keeps that, at the CYCLE there is now.) */
function ownHour(way: Way, values: Values): number {
  const mine = PINNED.by;
  PINNED.by = way.pin;
  keepPin(minutesOf(values), CYCLICAL_CLOCK.real());
  const { n, f } = momentNow(values);
  way.pin = PINNED.by;
  PINNED.by = mine;
  return n === way.n ? f : Math.max(way.own, 1 - 1e-6);
}
const allBack = (way: Way): number => wayBackFrom(way.own) + BACK.last;
/** At THE WHOLE's last stop again, at the hour there is. */
function stopAgain(state: OmegaState, way: Way): void {
  PINNED.by = way.pin;
  WAYS.delete(state);
}
/** PAST THE SHAPE: the rolls go back in time, and forward again. */
function backStep(state: OmegaState, way: Way, values: Values, env: EngineEnv): void {
  way.own = ownHour(way, values);
  const all = allBack(way);
  // (A little farther than it has to, as the crossing's end: it arrives at full speed.)
  way.to = way.to >= all ? all + 1 : way.to;
  follows(way, BACK.most, env.still === true);
  if (way.q <= 0 && way.to <= 0) {
    stopAgain(state, way);
    return wholeDoor.step(state, values, env);
  }
  if (way.q >= all) {
    // The point is gone: the black, and the line of causes the crossing leads into.
    way.road = outOf(state)?.road ?? null;
    THROUGH.line = 1;
    state.cosmos.cycle = { ...state.cosmos.cycle };
    Object.assign(way, { at: 'black', q: 0, to: 0, goes: 0, f: 0, last: CYCLICAL_CLOCK.real(), inside: false, tries: 0, holds: BACK.holds });
    return step(state, values, env);
  }
  pinTo(way.n, hourBack(way.own, way.q), values);
  wholeDoor.step(state, values, env);
  // (Sent home from there by its own rules, as where its matter never came.)
  const out = outOf(state);
  if (out === undefined || out.road === null || out.home !== null) stopAgain(state, way);
}
/** Out of the black by the way one came: THE WHOLE stands again as one left it, unseen, for it is still less than a point. */
function upAgain(state: OmegaState, way: Way, values: Values, env: EngineEnv): void {
  BALL.by = null;
  state.stay = null;
  THROUGH.line = 0;
  state.cosmos.cycle = { ...state.cosmos.cycle };
  pinTo(way.n, 0, values);
  chartAgain(state, values, env, { x: W / 2, y: H / 2 });
  letGalaxyGo(state, values, env);
  const at = { ...env, still: true, pointer: null };
  for (let k = 0; k < 24 && !standsWhole(state, at); k += 1) wholeDoor.action?.(state, 'wheel-out', values, at);
  const out = outOf(state);
  if (out === undefined || !standsWhole(state, at)) return goHome(state, way, values, env);
  if (out.road !== null && way.road !== null) out.road = { ...out.road, turn: way.road.turn, tip: way.road.tip };
  way.own = ownHour(way, values);
  const all = allBack(way);
  Object.assign(way, { at: 'back', q: all - 1e-6, to: all - BACK.notch, goes: 0 });
}

function step(state: OmegaState, values: Values, env: EngineEnv): void {
  const way = wayNow(state, values);
  if (way?.at === 'back') return backStep(state, way, values, env);
  if (way === undefined || way.at === 'past' || way.at === 'home') {
    if (way?.at === 'home' && way.comes < 1) way.comes = Math.min(1, way.comes + 1 / CROSSING.comes);
    return wholeDoor.step(state, values, env);
  }
  const real = CYCLICAL_CLOCK.real();
  const went = Math.min(100, Math.max(0, real - way.last)) / cycleMs(minutesOf(values));
  way.last = real;
  way.holds = Math.max(0, way.holds - 1);
  if (way.at === 'out') {
    way.f += went;
    const was = way.q;
    way.to = Math.max(way.to, goneBy(way.f));
    // (A little farther than it has to, so that it arrives at full speed: an eased end would take longer than all the rest.)
    if (way.to >= CROSSING.dot) way.to = CROSSING.all + 2;
    follows(way, CROSSING.most, env.still === true);
    way.q = Math.max(way.q, goneBy(way.f));
    if (way.q > was) way.f = Math.max(way.f, hourAt(way.q));
    else if (way.q < was && hourAt(was) > 0) way.f *= hourAt(way.q) / hourAt(was);
    if (way.q <= 0 && way.to <= 0) Object.assign(way, { at: 'black', q: 0, goes: 0, f: 0 });
  }
  pinTo(way.n, way.f, values);
  if (!way.inside) {
    if (way.tries >= CROSSING.tries) {
      way.at = 'past';
      return wholeDoor.step(state, values, env);
    }
    setBeside(state, way, values, env);
  }
  if (way.inside) standAt(state, values, WELL_INSIDE);
  wholeDoor.step(state, values, way.at === 'black' ? { ...env, pointer: null, trail: undefined } : env);
  way.inside ||= state.rung === 'galaxy';
  if (way.at === 'out' && way.inside) holdIt(state, way, env);
  // (The line below has no ball: the first roll is the whole of it.)
  if (way.at === 'out' && (way.q >= CROSSING.all || THROUGH.line < 0)) {
    way.at = 'past';
    standAt(state, values, 1);
  }
}

const BLACK = pixel(0, 0, 0);
/** Whether cell `i` has come up by the share `comes`: each by its own luck. */
const isUp = (i: number, comes: number): boolean => hash(i, 0x7d) / 4294967296 < comes * comes;

function render(...[state, values, pixels, palette, env]: Parameters<Engine<OmegaState>['render']>): void {
  const way = wayNow(state, values);
  if (way === undefined || way.at === 'past' || (way.at === 'home' && way.comes >= 1)) return wholeDoor.render(state, values, pixels, palette, env);
  if (way.at === 'back') {
    wholeDoor.render(state, values, pixels, palette, env);
    // (Where the graphics card draws there is nothing in this picture, and the universe has a web: nothing is made smaller yet.)
    if (HAND.mine) return;
    const past = Math.max(0, way.q - wayBackFrom(way.own));
    return smaller(pixels, env.w, env.h, smallerAt(state.cosmos.rails.f) * 2 ** ((-BACK.small * past) / BACK.last), ease(past / BACK.last));
  }
  if (way.at === 'black' || !way.inside) {
    pixels.fill(BLACK);
    // (The opening's colours are worked out meanwhile, a little each picture.)
    pourOf(state.cosmos.cycle, OPENING.late);
    return;
  }
  if (way.at === 'home') {
    wholeDoor.render(state, values, pixels, palette, env);
    for (let i = 0; i < pixels.length; i += 1) if (!isUp(i, way.comes)) pixels[i] = BLACK;
    return;
  }
  Object.assign(BALL, { by: ballAt(radiiAt(way.q)), look: lookAt(way.q) });
  try {
    wholeDoor.render(state, values, pixels, palette, env);
  } finally {
    BALL.by = null;
  }
}

const OUTWARD: ReadonlySet<string> = new Set(['wheel-out', 'zoom-out']);
const INWARD: ReadonlySet<string> = new Set(['wheel-in', 'zoom-in']);
const TURNING: ReadonlySet<string> = new Set(['left', 'right', 'up', 'down']);
function action(state: OmegaState, name: string, values: Values, env: EngineEnv): void {
  const way = wayNow(state, values);
  if (way === undefined || way.at === 'home') {
    if (!OUTWARD.has(name) || THROUGH.line !== 0 || !standsWhole(state, env)) return wholeDoor.action?.(state, name, values, env);
    const { n, f } = momentNow(values);
    WAYS.set(state, { ...newWay(n, f), to: BACK.notch, whole: true, pin: PINNED.by });
    if (env.still === true) step(state, values, env);
    return;
  }
  if (way.at === 'back') {
    if (OUTWARD.has(name) || INWARD.has(name)) {
      way.to = Math.max(0, way.to + (OUTWARD.has(name) ? BACK.notch : -BACK.notch));
      if (env.still === true) step(state, values, env);
      return;
    }
    // (W and ESC are its own ways home: from the hour there is.)
    if (name === SURVEY_ACTION || name === 'wide') stopAgain(state, way);
    return wholeDoor.action?.(state, name, values, env);
  }
  if (name === SURVEY_ACTION) return goHome(state, way, values, env);
  if (way.at === 'past') return wholeDoor.action?.(state, name, values, env);
  const [out, into] = [OUTWARD.has(name), INWARD.has(name)];
  if (!out && !into) {
    // (In the black there is nothing to look at, and nothing to do but roll.)
    if (way.at === 'black') return;
    if (TURNING.has(name)) way.hand = TURNS_ON;
    wholeDoor.action?.(state, name, values, env);
    return;
  }
  const below = THROUGH.line < 0;
  if (way.at === 'black') {
    if (!below && into && way.whole) return upAgain(state, way, values, env);
    if (below ? out : into) return goHome(state, way, values, env);
    if (way.holds > 0 && env.still !== true) return;
    Object.assign(way, { at: 'out', to: CROSSING.notch, seen: AHEAD, hand: 0 });
    holdIt(state, way, { ...env, pointer: null });
  } else way.to = Math.max(0, way.to + (out ? CROSSING.notch : -CROSSING.notch));
  if (env.still === true) step(state, values, env);
}

const isBare = (state: OmegaState): boolean => {
  const at = WAYS.get(state)?.at;
  return at === 'black' || at === 'out';
};
/** OMEGA with the crossing. */
export const throughEngine: Engine<OmegaState> = {
  ...wholeDoor,
  step,
  render,
  action,
  press: (state, x, y, values, env, move) => {
    if (!isBare(state)) wholeDoor.press?.(state, x, y, values, env, move);
  },
  probe: (state, x, y, values, env) => (isBare(state) ? null : (wholeDoor.probe?.(state, x, y, values, env) ?? null)),
  meters: (state, values, env) => {
    const had: Reading[] = [...(wholeDoor.meters?.(state, values, env) ?? [])];
    const way = WAYS.get(state);
    // (Where THE WHOLE has no farther out: that a roll more goes on.)
    if (way === undefined || way.at === 'home') {
      if (THROUGH.line === 0 && standsWhole(state, env)) had.push({ id: THROUGH_ON, label: 'ON', value: 1, most: 1, quiet: true });
      if (way === undefined) return had;
    }
    const { n, f } = momentNow(values);
    const moment: Reading = { id: THROUGH_AT, label: 'AT', value: n + f, most: Math.max(1, n + 1), quiet: true };
    if (way.at === 'back') return [...had, moment, { id: THROUGH_BACK, label: 'BACK', value: Math.min(100, 1 + (99 * way.q) / allBack(way)), most: 100, quiet: true }];
    const near = way.at === 'black' ? 0 : way.at === 'out' ? Math.min(99, 1 + (98 * way.q) / CROSSING.dot) : 100;
    return [...had, { id: THROUGH_LINE, label: 'LINE', value: THROUGH.line, most: 1, quiet: true }, moment, { id: THROUGH_NEAR, label: 'OUT', value: near, most: 100, quiet: true }];
  },
  marks: (state, values, env) => {
    const marks = wholeDoor.marks?.(state, values, env);
    return isBare(state) ? { mode: 'smart', now: 0, rate: 1, marks: [] } : marks;
  },
};
