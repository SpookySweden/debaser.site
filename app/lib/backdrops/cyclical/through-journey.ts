import { pixel, type Engine, type EngineEnv } from '../engine';
import type { Values } from '../knobs';
import { BALL, ballAt } from './ball';
import { cycleAt, ease, PINNED } from './cycle';
import { OPENING, pourOf } from './darkmatter';
import { zoomMost } from '../starfieldplus/framing';
import { galaxyCameraOf } from '../starfieldplus/whereabouts';
import { galaxyValues, TO_MIDDLE, type OmegaState } from './dive';
import { heaviestOf } from './drawing-in';
import { HOLE, holeInto, hash, H, W } from './rails';
import { cycleMs } from './sandbox';
import { CYCLICAL_CLOCK, minutesOf } from './sim';
import { SOUP } from './soup';
import { SURVEY_ACTION, surveying } from './survey';
import { THROUGH, THROUGH_AT, THROUGH_LINE, THROUGH_NEAR } from './through-switch';
import { wholeDoor } from './whole-door';

/**
 * THE CROSSING (`through-switch.ts`): out of NO SCALE, where nothing has a size or an hour, by way of a black hole, to the start of the same universe in another line of causes; and home again.
 *
 * - IN THE BLACK nothing goes on. In the line above one rolls OUT: the black that was all round is left behind, is half the sky, is a ball with the opening's own light bent round it (`ball.ts`), a dot, and has closed. In the line
 *   below one rolls IN, and what comes out is all round: from within there is no ball to be seen, for a hole's edge is the beginning.
 * - THE HOUR begins with the first roll and runs on by itself; rolled out faster than that it goes along (`hourAt`), and nearer the edge again it is earlier: at the edge there is none. By the time the soup begins the ball has closed.
 * - HOME: rolled back into the black and once more the same way, or by W from anywhere in the line, one is in everybody's line, at everybody's moment, and the map comes up out of the black dot by dot.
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
  /** Where in the crossing: in the black, on the way, past it; home again. */
  at: 'black' | 'out' | 'past' | 'home';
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
};
const WAYS = new WeakMap<OmegaState, Way>();
/** For the checks. */
export const wayOf = (state: OmegaState): Way | undefined => WAYS.get(state);

/** The universe of this tab at share `f` of cycle `n`, and running on from there. (Never at nought itself: a clock's last figure could make it the end of the universe before.) */
function pinTo(n: number, f: number, values: Values): void {
  PINNED.by = { at: n + Math.max(f, 2e-9), from: CYCLICAL_CLOCK.real(), minutes: minutesOf(values) };
}
const momentNow = (values: Values): { n: number; f: number } => cycleAt(CYCLICAL_CLOCK.now(), minutesOf(values));

function wayNow(state: OmegaState, values: Values): Way | undefined {
  const had = WAYS.get(state);
  if (had !== undefined || THROUGH.line === 0) return had;
  const { n, f } = momentNow(values);
  const way: Way = { n, at: THROUGH.black ? 'black' : 'past', q: 0, to: 0, goes: 0, f: THROUGH.black ? 0 : f, last: CYCLICAL_CLOCK.real(), inside: false, tries: 0, seen: AHEAD, hand: 0, comes: 0 };
  THROUGH.black = false;
  WAYS.set(state, way);
  return way;
}

/** Beside the centre: the same way in as at a turn one has waited for. */
function setBeside(state: OmegaState, way: Way): void {
  const { cosmos } = state;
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
  PINNED.by = null;
  // (What is kept by the cycle and was worked out from the other line's galaxies goes with it: the same web, in a new hand.)
  state.cosmos.cycle = { ...state.cosmos.cycle };
  Object.assign(way, { at: 'home', comes: env.still === true ? 1 : 0, to: 0, q: 0 });
}

function step(state: OmegaState, values: Values, env: EngineEnv): void {
  const way = wayNow(state, values);
  if (way === undefined || way.at === 'past' || way.at === 'home') {
    if (way?.at === 'home' && way.comes < 1) way.comes = Math.min(1, way.comes + 1 / CROSSING.comes);
    return wholeDoor.step(state, values, env);
  }
  const real = CYCLICAL_CLOCK.real();
  const went = Math.min(100, Math.max(0, real - way.last)) / cycleMs(minutesOf(values));
  way.last = real;
  if (way.at === 'out') {
    way.f += went;
    const was = way.q;
    way.to = Math.max(way.to, goneBy(way.f));
    // (A little farther than it has to, so that it arrives at full speed: an eased end would take longer than all the rest.)
    if (way.to >= CROSSING.dot) way.to = CROSSING.all + 2;
    if (env.still === true) way.q = way.to;
    else {
      const { soft, most } = CROSSING;
      way.goes = Math.max(-most, Math.min(most, way.goes + soft * soft * (way.to - way.q) - 2 * soft * way.goes));
      way.q = Math.max(0, way.q + way.goes);
      if (Math.abs(way.to - way.q) < 1e-3 && Math.abs(way.goes) < 1e-3) Object.assign(way, { q: way.to, goes: 0 });
    }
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
    setBeside(state, way);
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
  if (way === undefined || way.at === 'home') return wholeDoor.action?.(state, name, values, env);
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
    if (below ? out : into) return goHome(state, way, values, env);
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
    const had = wholeDoor.meters?.(state, values, env) ?? [];
    const way = WAYS.get(state);
    if (way === undefined) return had;
    const { n, f } = momentNow(values);
    const near = way.at === 'black' ? 0 : way.at === 'out' ? Math.min(99, 1 + (98 * way.q) / CROSSING.dot) : 100;
    return [...had, { id: THROUGH_LINE, label: 'LINE', value: THROUGH.line, most: 1, quiet: true }, { id: THROUGH_AT, label: 'AT', value: n + f, most: Math.max(1, n + 1), quiet: true }, { id: THROUGH_NEAR, label: 'OUT', value: near, most: 100, quiet: true }];
  },
  marks: (state, values, env) => {
    const marks = wholeDoor.marks?.(state, values, env);
    return isBare(state) ? { mode: 'smart', now: 0, rate: 1, marks: [] } : marks;
  },
};
