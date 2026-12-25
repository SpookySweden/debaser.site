import type { EngineEnv } from '../engine';
import { galaxyCameraOf, type StarState } from '../starfieldplus/sim';
import { goingTo } from './click-go';
import { WIDTH } from './cosmology';
import { STILL_FROM } from './cycle';
import { shownScale } from './darkmatter';
import type { OmegaState } from './dive';
import { galaxySeed } from './galaxies';
import { LY_PER_UNIT, RADIUS } from './layout';
import { baseOf, heightOf, LIFT, lightOf, openAt, placeDots as placeOnMap, type Lifted, type LiftView } from './lift';
import { inMeeting, MEET, pairLift } from './pair-map';
import { KIND_IDS } from './places';
import { W, type Cycle, type RailState } from './rails';
import { middleCell, webZoom } from './road';
import { dotAt, longOf, placeZoom, seenZoom, smudgeRadius, spreadOf, traitsOf, UNIVERSE_LY, webOvalOf, ZOOM, type CyclicalState, type Followed, type Root } from './sim';
import { trueShare } from './width-words';

/**
 * FROM THE ROPE TO ONE GALAXY, the wheel's way (docs/lanes/rope-to-galaxy/BRIEF.md). From the map's last zoom to a galaxy's own far end the picture narrowed many times over in ONE roll. Here one zoom (`cam.z`) goes on for as
 * far as it truly is, a roll at a time. (As THE DARK BETWEEN had it, `claude/dark-between`; without its glow, its small galaxies and its dimming: what lies between is `toward-pane.ts`'s.)
 *
 * TWO NUMBERS FOR A GALAXY: the zoom its PLACE is at, and that times its share (`shareAt`): the zoom it is DRAWN at. Up to zoom `WAY.from` they are one, the map as it was. From there the place goes on spreading and the size waits,
 * till the picture is so narrow that the galaxy truly is that wide; then it grows with the picture, into the far end of its own sky, 48 drawn, which stands at the very width it always had. No picture leaps, on either side.
 *
 * HOW WIDE THE MAP IS stands in one place, `MAP`, and how wide a picture is comes from one function, `wideAt`.
 */
export const WAY = {
  /** The zoom sizes wait from: as wide as that a galaxy is a mark of a few cells, which is what it truly is some eight rolls on. */
  from: 8,
  /** What is made for a galaxy ahead of the way to it may begin at this zoom. */
  soon: 16,
  /** The far galaxies painted behind the web come no nearer than at this zoom. */
  behind: 14,
  /** THE GALAXY STANDS WHOLE: its long half this share of half the window's width, its short half no more than this share of half its height. (It stands level by then.) */
  whole: { wide: 0.66, high: 0.86 },
};
/** The map at its widest, in light-years. (Until it is changed at its one place, `sim.ts`, what it was decided to be: 2 billion; whichever is the smaller.) */
export const MAP = { ly: Math.min(2e9, UNIVERSE_LY) };

const clamp01 = (v: number): number => (v < 0 ? 0 : v > 1 ? 1 : v);
/** The window in cells, as last drawn. */
const windowOf = (state: CyclicalState): { w: number; h: number } => (state.countW > 0 && state.countH > 0 ? { w: state.countW, h: state.countH } : { w: 480, h: 270 });
/** Cells to a light-year at zoom 1. (The same at every minute there are galaxies: the spread draws them apart just as the universe widens.) */
const perLy = (w: number, h: number): number => (baseOf(w, h) * W * WIDTH.widest) / MAP.ly;
/** THE ONE FUNCTION: how wide a picture of `w` by `h` cells is at a place's zoom, in light-years. */
export const wideAt = (w: number, h: number, zoom: number): number => w / (perLy(w, h) * zoom);

// Sizes.
/** Every galaxy's own share, by its trait: at its far end, 48 drawn, it is as wide as it truly is. */
const OWN = new Map<number, Float64Array>();
/** A galaxy's long half in cells, drawn at the web's deepest zoom, and in light-years. */
const farCells = (trait: number): number => smudgeRadius(ZOOM.most, trait) * ((trait & 3) === 1 ? longOf(ZOOM.most) : 1);
const longLy = (trait: number): number => RADIUS[KIND_IDS[Math.min(trait & 3, KIND_IDS.length - 1)]] * LY_PER_UNIT;
function ownShares(w: number, h: number): Float64Array {
  const cells = perLy(w, h);
  let own = OWN.get(cells);
  if (own === undefined) {
    own = Float64Array.from({ length: 2048 }, (_, trait) => Math.min(1, (ZOOM.most * longLy(trait) * cells) / farCells(trait)));
    if (OWN.size > 8) OWN.clear();
    OWN.set(cells, own);
  }
  return own;
}
/** The share of its place's zoom a galaxy of this trait is drawn at, in a picture that reads zoom `seen`. */
const shareAt = (own: Float64Array, trait: number, seen: number): number => (seen <= WAY.from ? 1 : Math.max(WAY.from / seen, own[trait & 2047]));
export function shareNow(state: CyclicalState, i: number, seen = seenZoom(state)): number {
  const { w, h } = windowOf(state);
  return shareAt(ownShares(w, h), traitsOf(state.cycle)[i], seen);
}
/** `lift.ts` `zoomOf`, gone by when what is DRAWN has gone by. */
const placeIn = (height: number, lift: number, share: number): number => {
  const off = height - openAt(height) * lift;
  return off * LIFT.gone > share ? 1 / off : 0;
};
export const placeAt = (state: CyclicalState, i: number, height: number, lift: number): number => placeIn(height, lift, shareNow(state, i));
export function refocusAt(z: number, lift: number, to: number, seen: number): number | null {
  const height = heightOf(z, lift);
  if (to === lift || openAt(height) === 0) return z;
  return placeIn(height, to, Math.min(1, WAY.from / seen)) || null;
}
/** `lift.ts` `placeDots`: every galaxy where it is, `zoom` the one it is drawn at. (That file leaves out what has gone by at its place's zoom: it is asked for all, and what has gone by as it is drawn is left out here.) */
export function placeDots(out: Lifted, cycle: Cycle, rails: RailState, view: LiftView, margin: number, least = 0, over?: { readonly dot: Int32Array; readonly n: number }, until?: Float32Array): void {
  const { seen } = view;
  if (seen <= WAY.from) {
    placeOnMap(out, cycle, rails, view, margin, least, over, until);
    return;
  }
  const { gone } = LIFT;
  LIFT.gone = Infinity;
  try {
    placeOnMap(out, cycle, rails, view, margin, least, over, until);
  } finally {
    LIFT.gone = gone;
  }
  const own = ownShares(view.w, view.h);
  const traits = traitsOf(cycle);
  let n = 0;
  for (let k = 0; k < out.n; k += 1) {
    const share = shareAt(own, traits[out.dot[k]], seen);
    const zoom = out.zoom[k] * share;
    if (!(zoom > least) || zoom >= gone) continue;
    out.dot[n] = out.dot[k];
    out.x[n] = out.x[k];
    out.y[n] = out.y[k];
    out.zoom[n] = zoom;
    out.light[n] = lightOf(zoom, seen * share);
    n += 1;
  }
  out.n = n;
}
/** They are a long way behind: nearly standing still by now. */
export const behindBy = (seen: number): number => (seen <= WAY.from ? 1 : 1 / (1 + ((1 - WAY.from / seen) * seen) / WAY.behind));
export function behindLeft(state: CyclicalState, seen: number): number {
  const most = mostNow(state);
  if (seen <= ZOOM.most || most <= ZOOM.most) return 1;
  const t = clamp01(Math.log(seen / ZOOM.most) / Math.log(most / ZOOM.most));
  return 1 - t * t * (3 - 2 * t);
}
export const rulerShare = (state: CyclicalState): number => {
  const { w, h } = windowOf(state);
  return trueShare(state.rails.f) * Math.min(1, w / h / 2) * (MAP.ly / UNIVERSE_LY);
};

// The wheel.
/** The galaxy last rolled, clicked or keyed to, or come out of, in cycle `n`. */
const TO = new WeakMap<Root, { dot: number; n: number }>();
export function steerAt(state: CyclicalState, dot: number): void {
  if (dot >= 0) TO.set(state.root, { dot, n: state.n });
  else TO.delete(state.root);
}
export function deepestOf(state: CyclicalState, i: number): number {
  const { w, h } = windowOf(state);
  return i < 0 ? ZOOM.most : ZOOM.most / ownShares(w, h)[traitsOf(state.cycle)[i] & 2047];
}
export function steeredTo(state: CyclicalState, env: EngineEnv | null = null): number {
  const { root, rails } = state;
  const to = TO.get(root);
  if (to === undefined || to.n !== state.n || root.camTo.z <= ZOOM.most * 0.98 || rails.matterIn[to.dot] === 1) return -1;
  // (Nor one the view has gone by, or left far behind, on its way to somewhere else. However far past its far end a flick is sent, it is still the one.)
  const { z, lift } = root.camTo;
  if (placeIn(heightOf(z, lift ?? 0), pairLift(state, to.dot), 0) < z * 0.3) return -1;
  if (env === null) return to.dot;
  const at = dotAt(state, to.dot, env);
  return at.x >= 0 && at.y >= 0 && at.x < env.w && at.y < env.h ? to.dot : -1;
}
export function mostNow(state: CyclicalState): number {
  const aimed = state.root.aim?.dot ?? -1;
  const to = aimed >= 0 ? aimed : goingTo(state.root);
  return deepestOf(state, to >= 0 ? to : steeredTo(state));
}
/** (Never on the map itself: there a roll stops at its last zoom, as ever.) */
export function lastRoll(state: CyclicalState): number {
  const most = mostNow(state);
  return (most * 0.999) / (most > ZOOM.most * 1.001 ? ZOOM.step : 1);
}
/** (A galaxy's own slow way along its thread is many cells a step at that zoom.) */
export function heldThere(state: CyclicalState): Followed | null {
  const dot = steeredTo(state);
  return dot < 0 || (MEET.on && inMeeting(state, dot)) ? null : { dot, n: state.n, x: state.rails.matterX[dot], y: state.rails.matterY[dot], k: spreadOf(state) };
}
/** What one goes to gone (its hole's, the edge's, its universe over), or the switch turned off: back over the map. */
export function towardStep(state: CyclicalState, wanted: boolean): void {
  const { root, rails } = state;
  const to = TO.get(root);
  if (Math.max(root.cam.z, root.camTo.z) <= ZOOM.most) return;
  if (!wanted && to === undefined) return;
  if (!wanted || shownScale(rails.f) < 1 || rails.f >= STILL_FROM || (to !== undefined && to.n !== state.n)) {
    // (No picture of the map then, or another universe's.)
    root.cam = { ...root.cam, z: Math.min(root.cam.z, ZOOM.most) };
    root.camTo = { ...root.camTo, z: Math.min(root.camTo.z, ZOOM.most) };
    root.lag = 0;
    TO.delete(root);
  } else if (to !== undefined && rails.matterIn[to.dot] === 1) root.camTo = { ...root.camTo, z: Math.min(root.camTo.z, WAY.from) };
}
/** (Where that is off the screen, the one it is on.) */
export function sentAt(state: CyclicalState, i: number, env: EngineEnv): { x: number; y: number } {
  const to = dotAt(state, i, env, state.root.camTo);
  return to.x >= 0 && to.y >= 0 && to.x < env.w && to.y < env.h ? to : dotAt(state, i, env);
}
export function about(state: CyclicalState, env: EngineEnv): { at: { x: number; y: number }; place: { x: number; y: number } } | null {
  const dot = steeredTo(state, env);
  if (dot < 0 || (MEET.on && inMeeting(state, dot))) return null;
  return { at: sentAt(state, dot, env), place: { x: state.rails.matterX[dot], y: state.rails.matterY[dot] } };
}

// The way, for whoever draws it.
/**
 * Where one is between the map and the galaxy. `wide`: the picture's width in light-years; `at`: 0 at the map's last zoom, 1 with the galaxy whole, evenly in the logarithm of the width; `centre`: the cell its middle is drawn at.
 * `tilt` (radians, clockwise from level, the short way round), `flat` (its short half over its long): as it stands there NOW. Its own sky turns the VIEW level on the way in, from some 700,000 light-years on; `turned`: how far it has by now, so what lies
 * about the galaxy turns with it; `ends`: how it stands once it is whole. `size`: its long half in light-years; `cells`: that as it is drawn now (while it is a mark, more than is true);
 * `whole`: how wide the picture is with it whole.
 */
export type Way = { dot: number; seed: number; kind: (typeof KIND_IDS)[number]; wide: number; at: number; centre: { x: number; y: number }; tilt: number; flat: number; turned: number; ends: { tilt: number; flat: number }; size: number; cells: number; whole: number };
/** How wide the picture is with a galaxy whole. */
const wholeOf = (w: number, h: number, flat: number, long: number): number => (w * long) / Math.min((WAY.whole.wide * w) / 2, (WAY.whole.high * h) / 2 / flat);
/** An oval turned half round is itself. */
const shortWay = (turn: number): number => turn - Math.PI * Math.round(turn / Math.PI);
/** How the disc lies in its own sky, by the camera there: its axis is the galaxy's own `y`. */
function discIn(galaxy: StarState): { tilt: number; flat: number } {
  const { ry, uy, fy } = galaxyCameraOf(galaxy);
  const flat = Math.abs(fy);
  return { tilt: flat > 0.95 ? 0 : shortWay(Math.PI / 2 - Math.atan2(uy, ry)), flat };
}
/** Null: on the map (nearer out than its last zoom), with nothing steered at, or past the galaxy whole, among its stars. The same number in as out: it goes by the picture alone. */
export const wayNow = (state: OmegaState): Way | null => wayFrom(state, ZOOM.most * 0.9999);
/** Still on the map, from zoom `WAY.soon` on, with a galaxy steered at and on the screen: the same, `at` 0, for whoever has to begin early. Null once `wayNow` isn't. */
export function waySoon(state: OmegaState): Way | null {
  const way = state.rung === 'cosmos' && wayNow(state) === null ? wayFrom(state, WAY.soon) : null;
  const { w, h } = windowOf(state.cosmos);
  return way !== null && way.centre.x >= 0 && way.centre.y >= 0 && way.centre.x < w && way.centre.y < h ? way : null;
}
function wayFrom(state: OmegaState, from: number): Way | null {
  const { cosmos, galaxy } = state;
  const { w, h } = windowOf(cosmos);
  const inside = state.rung === 'galaxy';
  const to = TO.get(cosmos.root);
  const dot = state.rung === 'cosmos' ? (to !== undefined && to.n === cosmos.n && cosmos.rails.matterIn[to.dot] !== 1 ? to.dot : -1) : state.dot;
  if (dot < 0 || dot >= cosmos.cycle.matter.n || (inside && (galaxy === null || galaxy.visit === null || galaxy.portrait === null))) return null;
  const deepest = deepestOf(cosmos, dot);
  const zoom = inside && galaxy !== null ? webZoom(galaxy, {}, deepest) : placeZoom(cosmos, dot);
  if (!(zoom >= from)) return null;
  const trait = traitsOf(cosmos.cycle)[dot];
  const oval = webOvalOf(cosmos, dot, ZOOM.most);
  const size = longLy(trait);
  const wide = wideAt(w, h, zoom);
  const first = wideAt(w, h, ZOOM.most);
  const whole = wholeOf(w, h, oval.flat, size);
  const lean = oval.flat > 0.95 ? 0 : shortWay(oval.lean);
  const lies = inside && galaxy !== null ? discIn(galaxy) : { tilt: lean, flat: oval.flat };
  const at = Math.log(first / wide) / Math.log(first / whole);
  if (at > 1.0001) return null;
  const centre = inside && galaxy !== null ? middleCell(galaxy) : dotAt(cosmos, dot, { w, h } as EngineEnv);
  const cells = inside ? (farCells(trait) * zoom) / deepest : webOvalOf(cosmos, dot, zoom * shareNow(cosmos, dot)).half;
  const seed = state.rung === 'cosmos' ? galaxySeed(cosmos.u, cosmos.n, cosmos.cycle.matter, dot) : state.seed;
  return { dot, seed, kind: KIND_IDS[trait & 3], wide, at: clamp01(at), centre, tilt: lies.tilt, flat: lies.flat, turned: shortWay(lies.tilt - lean), ends: { tilt: 0, flat: oval.flat }, size, cells, whole };
}
/** (Only as one came: following its middle. Come out from a star, that is kept, as it was.) */
export function beforeIt(state: OmegaState): boolean {
  const spot = state.rung === 'galaxy' ? state.galaxy?.visit?.spot : undefined;
  if (spot === undefined || spot.x !== 0 || spot.y !== 0 || spot.z !== 0) return false;
  const way = wayNow(state);
  return way !== null && way.at < 0.999;
}
