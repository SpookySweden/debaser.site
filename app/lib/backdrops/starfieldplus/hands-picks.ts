/* OMEGA, CLICKS AND THE WHEEL: what is under the pointer, what a click on it does, what a roll goes toward. (Cut from `sim.ts`, 2026-12-22; which file for what: docs/omega-files.md.) */
import type { EngineEnv } from '../engine';
import type { Values } from '../knobs';
import { cameraGrab } from './terrain';
import { NEAR_FAR } from './stages';
import { aimCamera } from './universe';
import { FAR_PICK, drawnBy, drawnLast, farPick, scratch } from './draw-lists';
import { endFlight, goTo, goToHeart, leaveVisit } from './flights';
import { ZOOM_SYSTEM, heartStep, planetMost, pulledBack, topOf, waysOut, zoomLeast, zoomMost } from './framing';
import { gulfRolled } from './long-roll';
import { nearly } from './near-ways';
import { NAMED, nameUnder } from './picker';
import { pressPower, sunUnder } from './hands';
import { HYPER_SECONDS, type StarState, type Visit, rushMode } from './state';
import { stormUnder } from './storms';
import { readableIn, starsOf, sunIn } from './whereabouts';
import { CLEAR_OF_SUN, meansAnother, setOff, wayBack, wayRolled } from './world-way';

/** A warp jump. */
export function starsPress(state: StarState): void {
  state.hyper = HYPER_SECONDS;
}

/** How far (in dots) a press may wander before it is a drag, not a click. */
export const CLICK = 2;
const STILL: readonly [number, number] = [0, 0];

/** How far the hand moved this step while it holds the bare desk with nothing in it; [0, 0] when it doesn't. */
export function dragStep(state: StarState, env: EngineEnv): readonly [number, number] {
  const pointer = env.pointer;
  if (state.sb.grab !== null || pointer === null || !pointer.down) {
    state.dragX = null;
    state.dragY = null;
    return STILL;
  }
  const dx = state.dragX === null || state.dragY === null ? 0 : pointer.x - state.dragX;
  const dy = state.dragX === null || state.dragY === null ? 0 : pointer.y - state.dragY;
  state.dragX = pointer.x;
  state.dragY = pointer.y;
  if (state.pending !== null) state.pending.moved += Math.hypot(dx, dy);
  return dx === 0 && dy === 0 ? STILL : [dx, dy];
}

/** Out in the open a drag pans: the sky goes with the hand (in DRIFT the gaze turns and tips; in RUSH the heading). */
export function panOpen(state: StarState, values: Values, dx: number, dy: number): void {
  const { camera } = state;
  const turn = Math.atan(dx / camera.focal);
  const tip = Math.atan(dy / camera.focal);
  if (rushMode(values)) {
    camera.yaw -= turn;
    camera.pitch = Math.max(-1.2, Math.min(1.2, camera.pitch + tip));
    aimCamera(camera);
  } else {
    state.gaze -= turn;
    state.tilt = Math.max(-1.1, Math.min(1.1, state.tilt + tip));
  }
}

/**
 * The sun or planet drawn under a spot out in the open, as [system, planet] (planet -1: the sun); null: nothing near.
 * Read-only (exported for CYCLICAL OMEGA's hover label, SPEC-starfield-3 R5): it reads the last picture and writes nothing.
 */
export function bodyUnder(state: StarState, x: number, y: number): readonly [number, number] | null {
  if (drawnBy.is !== state) {
    // Another sky was drawn last (never on the page, which has one): its suns only, as they were last drawn.
    const k = sunUnder(state, { systems: state.systems.length }, x, y, 5);
    return k < 0 ? null : [k, -1];
  }
  const s = scratch;
  let best = -1;
  let bestGap = Infinity;
  // (G1: a drawn depth is the frame's, the ruler's g times the galaxy's; the old reach is the galaxy's.)
  const far = NEAR_FAR * state.span * (state.ruler.of >= 0 ? state.ruler.g : starsOf(state));
  for (let n = 0; n < drawnLast.is; n += 1) {
    // Moons, black holes and what POWERS added (no system of its own) are not followed.
    if (s.kind[n] > 1 || s.system[n] < 0) continue;
    // Past the old reach (a big system drawn WHOLE far off, R1201-11): not followed by a click, as before.
    if (s.depth[n] > far) continue;
    const gap = Math.hypot(s.sx[n] - x, s.sy[n] - y);
    // A sun is easy to hit (as before: 5 dots); a planet within its size and two dots more; the nearer of two that overlap.
    const reach = s.kind[n] === 0 ? Math.max(5, s.rad[n] + 1) : Math.max(3.5, s.rad[n] + 2);
    // OMEGA: what is behind a black hole's disc is not there to point at, through it or beside it.
    if (gap < reach && state.features.omega && (behindHole(x, y, s.depth[n]) || behindHole(s.sx[n], s.sy[n], s.depth[n]))) continue;
    if (gap < reach && (gap < bestGap || (gap === bestGap && best >= 0 && s.depth[n] < s.depth[best]))) [best, bestGap] = [n, gap];
  }
  // OMEGA (BODY EDITOR B6): what the pointer is ON covers what is behind it: over a world's face, a sun behind that world was
  // the nearer middle, so its name was read there and its card opened.
  if (state.features.omega && best >= 0) {
    for (let n = 0; n < drawnLast.is; n += 1) {
      if (s.kind[n] !== 1 || s.system[n] < 0 || s.depth[n] >= s.depth[best] || !(Math.hypot(s.sx[n] - x, s.sy[n] - y) < s.rad[n])) continue;
      best = n;
    }
  }
  // (THE PICKER: a name is its world, unless something of its own system is right there: no star that passes behind it takes the hand.)
  if (best < 0 || s.system[best] !== NAMED.k) {
    const name = nameUnder(state, x, y);
    if (name > -2) return [NAMED.k, name];
  }
  if (best < 0) {
    if (state.features.omega && behindHole(x, y, Infinity)) return null;
    // A STAR TO CLICK (R1201-14 step 2): nothing near there, so a far coloured star there is its system's sun.
    const star = farStarUnder(x, y);
    return star < 0 ? null : [star, -1];
  }
  return s.kind[best] === 0 ? [s.system[best], -1] : [s.system[best], (s.which[best] - 1) % 16];
}

/** Whether a drawn thing is a giant hole that is not in front of the camera: it is on no spot of the screen. */
export const notInFront = (n: number): boolean => scratch.kind[n] === 4 && scratch.which[n] < 0;

/** Whether a spot is on the disc of a black hole the last picture drew, one nearer than a depth. */
function behindHole(x: number, y: number, depth: number): boolean {
  const s = scratch;
  for (let n = 0; n < drawnLast.is; n += 1) if (s.kind[n] >= 3 && !notInFront(n) && s.depth[n] < depth && Math.hypot(s.sx[n] - x, s.sy[n] - y) < s.rad[n]) return true;
  return false;
}

/** The system whose far star the last picture drew nearest a spot, within FAR_PICK cells; -1: none. */
function farStarUnder(x: number, y: number): number {
  let best = -1;
  let bestGap = FAR_PICK;
  for (let n = 0; n < farPick.n; n += 1) {
    const gap = Math.hypot(farPick.sx[n] - x, farPick.sy[n] - y);
    if (gap <= bestGap) [best, bestGap] = [farPick.k[n], gap];
  }
  return best;
}

/** Back down to the sun followed from the PULL-BACK, flown to as a click on a sun flies (the zoom as it first fits). */
function comeBack(state: StarState, values: Values): void {
  const visit = state.visit as Visit;
  if (visit.heart !== undefined) return goToHeart(state, visit.system, values);
  goTo(state, visit.system, values, -1);
  Object.assign(state.visit as Visit, { zoom: 1, shown: 1, swing: 0 });
}

/** OMEGA: rolls further apart than this (seconds) are a hand's steady notches, not a flick; this many at a far zoom step out. */
export const STEADY_GAP = 0.08;
export const STEADY_ROLLS = 2;

/**
 * NEAR WAYS: a hand points at where a world IS, and rolls a moment later: by then a quick one had gone 12 to 50 cells on, and no hand could take it up. So where each world of the sun one is at was drawn in the last `ago` seconds is
 * remembered, and a pointer just moved to within `cells` of that means that world. A pointer at rest doesn't: worlds go by under it.
 */
const PASSED = { ago: 0.45, cells: 5 };
type Passed = { of: number; was: { at: number; x: Float32Array; y: Float32Array }[]; roll: { x: number; y: number } | null };
const PASSING = new WeakMap<StarState, Passed>();
/** Once a step: where they were drawn last. */
export function rememberPicks(state: StarState): void {
  const { visit } = state;
  if (!nearly('way') || visit === null || visit.planet >= 0 || visit.heart !== undefined || pulledBack(visit) > 0) return void PASSING.delete(state);
  let kept = PASSING.get(state);
  if (kept === undefined || kept.of !== visit.system) PASSING.set(state, (kept = { of: visit.system, was: [], roll: null }));
  while (kept.was.length > 0 && state.clock - kept.was[0].at > PASSED.ago) kept.was.shift();
  kept.was.push({ at: state.clock, x: Float32Array.from(state.pickX), y: Float32Array.from(state.pickY) });
}
/** The world that was under a pointer just moved there, the last one first, clear of its sun; -2: none. */
function passedUnder(state: StarState, visit: Visit, x: number, y: number): number {
  const kept = PASSING.get(state), from = kept?.roll ?? visit.pick;
  if (kept === undefined) return -2;
  kept.roll = { x, y };
  if (from === undefined || Math.hypot(x - from.x, y - from.y) <= CLICK) return -2;
  const sunX = state.lastX[visit.system], sunY = state.lastY[visit.system];
  for (let n = kept.was.length - 1; n >= 0; n -= 1) for (let p = 0; p < kept.was[n].x.length; p += 1) {
    const px = kept.was[n].x[p], py = kept.was[n].y[p];
    if (Math.hypot(px - x, py - y) < PASSED.cells && (Number.isNaN(sunX) || Math.hypot(px - sunX, py - sunY) >= CLEAR_OF_SUN + state.sunR)) return p;
  }
  return -2;
}

/**
 * The wheel (R1130-41: "zooming on planets"): toward what the pointer is over. In a visit, rolled in over another of its
 * planets (or its sun) it follows that one, anywhere else it comes nearer; rolled out it goes farther, and when it is as far
 * as it goes, out a step: from a planet to its sun, from the sun back to the open sky. Out in the open, rolled in over a sun
 * or a planet it flies to it and follows it; elsewhere it does nothing (the wheel never jumps you somewhere you didn't point).
 * In OMEGA (`features.omega`) the wheel stays with the planet followed (`keepsTo`).
 */
export function wheelAt(state: StarState, inward: boolean, values: Values, pointer: EngineEnv['pointer']): void {
  endFlight(state, values);
  const visit = state.visit;
  const [inBy, outBy] = state.features.omega ? [0.8, 1.25] : [0.82, 1.22];
  if (visit === null) {
    if (!inward || pointer === null) return;
    const hit = bodyUnder(state, pointer.x, pointer.y);
    if (hit !== null) goTo(state, hit[0], values, hit[1], true);
    return;
  }
  if (inward) {
    const under = pointer === null ? -2 : pickedInVisit(state, visit, pointer.x, pointer.y);
    const kept = pointer !== null && state.features.omega && keepsTo(state, visit, under, pointer.x, pointer.y) ? -2 : under;
    // (NEAR WAYS: a world is meant only once it stands clear of its sun: far out it lies under a pointer kept on the SUN, and the whole system was skipped for it.)
    const ways = nearly('way') && readableIn(state) && !state.rushing && visit.heart === undefined;
    const picked = ways && pointer !== null && kept >= 0 && kept !== visit.planet && !(visit.planet < 0 ? clearOfSun(state, visit, kept) : meansAnother(visit, pointer.x, pointer.y)) ? -2 : kept;
    const meant = picked === -2 && ways && pointer !== null && visit.planet < 0 ? passedUnder(state, visit, pointer.x, pointer.y) : picked;
    // Out in the PULL-BACK, rolled in over another star it flies there (A STAR TO CLICK). Nearer in, the wheel only comes
    // nearer: the pointer wandering over a faint star while zooming on a sun never jumps you somewhere else.
    const other = meant === -2 && pointer !== null && pulledBack(visit) > 0 ? bodyUnder(state, pointer.x, pointer.y) : null;
    if (ways && pointer !== null && meant >= 0 && meant !== visit.planet) {
      setOff(state, meant, values, pointer.x, pointer.y);
      // (And come back out from it with the pointer where it was, it still means this sun: `stepOut`, and `stillMeant` of the road.)
      if (state.visit !== null) state.visit.pick = { x: pointer.x, y: pointer.y, at: state.clock * 1000 };
    } else if (picked > -2 && picked !== visit.planet) goTo(state, visit.system, values, picked, true);
    else if (other !== null && other[0] !== visit.system) goTo(state, other[0], values, other[1], true);
    else if (waysOut(state, visit)) visit.zoom = Math.max(zoomLeast(state, visit, values), wayRolled(visit, visit.zoom, true));
    else visit.zoom = (ways && nearly('long') ? gulfRolled(visit.zoom, true) : null) ?? Math.max(zoomLeast(state, visit, values), visit.zoom / (heartStep(state, visit) ?? 1 / inBy));
    return;
  }
  // A flick (a trackpad or a free-spinning wheel sends many rolls at once) stops at the far zoom: a step out, planet to sun or
  // a sun on into the PULL-BACK, needs a fresh roll after a pause, so one hard flick never throws you out of what you follow.
  // Once in the PULL-BACK it backs away roll by roll to its end and stays there (NEVER LOST: it no longer leaves by itself).
  const gap = state.clock - state.wheelOut;
  state.wheelOut = state.clock;
  // NEAR WAYS: out from a world as one came in to it, roll for roll, and on to its sun where that was left: no stop between them, so no pause is asked for.
  if (waysOut(state, visit)) {
    const next = wayRolled(visit, visit.zoom, false);
    if (next < topOf(state, visit, values) * 0.9999) {
      visit.zoom = next;
      if (next > ZOOM_SYSTEM * (visit.first ?? 1)) wayBack(state, visit, values);
      return;
    }
    stepOut(state, visit, values);
    const sun = state.visit;
    if (sun !== null && sun.arrive >= 1) sun.zoom = Math.min(zoomMost(state, sun, values), visit.way?.sun ?? sun.shown * outBy);
    return;
  }
  // OMEGA: a steady roll (a notch at a time, as a hand turns a mouse's wheel) steps out too, one notch's beat at the stop: rolled out
  // steadily from a planet it never left (Luke, 2026-12-11: zooming out is "really buggy"; CYCLICAL's steady drive). A flick's
  // burst comes faster than STEADY_GAP and still stops there.
  const stop = visit.planet >= 0 ? planetMost(state, visit, values) : ZOOM_SYSTEM;
  const atStop = visit.zoom >= stop && (visit.planet >= 0 || visit.zoom === ZOOM_SYSTEM);
  state.wheelSteady = state.features.omega && atStop && gap > STEADY_GAP ? (state.wheelSteady ?? 0) + 1 : 0;
  const fresh = gap > 0.4 || state.wheelSteady >= STEADY_ROLLS;
  if (visit.zoom < stop) visit.zoom = Math.min(stop, visit.zoom * (heartStep(state, visit) ?? outBy));
  else if (visit.planet >= 0) {
    if (fresh) stepOut(state, visit, values);
  } else if (visit.zoom > ZOOM_SYSTEM || fresh) visit.zoom = Math.min(zoomMost(state, visit, values), visit.zoom * outBy);
}

/**
 * Out from a planet to its sun. OMEGA, on the road: no flight, the sun followed from just where it is drawn (`StarState.halt`),
 * the road's cell the planet kept going on with it, so what was picked stays under the pointer (DIVE.md's rule 2: "the picked
 * thing stays under the pointer at every scale"). Flown to by a click, it kept none: its sun is what is looked at then, turned to gently (`Visit.carry`).
 */
function stepOut(state: StarState, visit: Visit, values: Values): void {
  goTo(state, visit.system, values, -1, true);
  const sun = state.visit;
  if (!state.features.omega || state.halt === undefined || sun === null) return;
  if (nearly('way') && visit.pick !== undefined) sun.pick = visit.pick;
  state.halt(state, sun, values, visit);
}

/**
 * OMEGA: whether a roll in keeps to the planet followed, though another body of its system (`under`) is nearest the pointer.
 * Close in, the planet's middle is off the screen and its sun, huge behind it, is all there is to point at: rolling down to
 * a planet threw you to its sun, every time (2026-12-11, `scripts/drive-omega-journey.cjs`). So it never goes to the sun
 * (a click on it does, or rolling out); nor to another planet on the way here, once rolled in at all, or over this one's disc.
 */
function keepsTo(state: StarState, visit: Visit, under: number, x: number, y: number): boolean {
  if (visit.heart !== undefined) return true;
  if (visit.planet < 0) return false;
  // (SECTION 24: while the planet's system is still opening (its gear under the full width) the camera aims at where the planet WILL be and it is drawn nearer its sun, so another world can sit under the pointer: the roll stays with the planet followed.)
  const full = sunIn(state);
  const gear = state.gear[visit.system];
  if (full !== 1 && gear > 0 && gear < full - 1e-6) return true;
  if (under < 0 || visit.arrive < 1 || visit.zoom < (visit.first ?? 1) * 0.99) return true;
  const gap = Math.hypot(state.pickX[visit.planet] - x, state.pickY[visit.planet] - y);
  return gap < state.pickR[visit.planet] + 2;
}

/** NEAR WAYS: whether a world is drawn clear of its sun's edge, or the sun is not in the picture at all. */
function clearOfSun(state: StarState, visit: Visit, planet: number): boolean {
  const x = state.lastX[visit.system];
  return Number.isNaN(x) || Math.hypot(state.pickX[planet] - x, state.pickY[planet] - state.lastY[visit.system]) >= CLEAR_OF_SUN + state.sunR;
}

/** In a visit, which of its bodies is drawn under a spot: a planet's number, -1 the sun, -2 neither. */
function pickedInVisit(state: StarState, visit: Visit, x: number, y: number): number {
  let best = -2;
  let bestGap = Infinity;
  const sunX = state.lastX[visit.system];
  if (!Number.isNaN(sunX)) {
    const gap = Math.hypot(sunX - x, state.lastY[visit.system] - y);
    if (gap < Math.max(4, state.sunR) && gap < bestGap) [best, bestGap] = [-1, gap];
  }
  for (let p = 0; p < state.pickX.length; p += 1) {
    if (Number.isNaN(state.pickX[p])) continue;
    const gap = Math.hypot(state.pickX[p] - x, state.pickY[p] - y);
    if (gap < Math.max(3.5, state.pickR[p] + 2) && gap < bestGap) [best, bestGap] = [p, gap];
  }
  return best === -2 && NAMED.k === visit.system ? nameUnder(state, x, y) : best;
}

/**
 * A press on the bare background (R1130-41; Luke, 2026-11-30: "by default you can accidentallly click and move a planet when
 * trying to pan around, make panning around and zooming on planets and following them the default mode"). A plain press
 * moves nothing: it waits to be told from a drag. Dragged, the view pans; let go where it was pressed, it is a click
 * (`clickSky`). A body is moved only on purpose: with SHIFT held (`move`), or with PRESS set to MOVE; PRESS's other POWERS
 * (SUN, PLANET, BLACK HOLE, WELL, NOVA) still act at once when chosen, and SHIFT does what MOVE does whatever PRESS is.
 */
export function pressSky(state: StarState, x: number, y: number, values: Values, env?: EngineEnv, move = false): void {
  const chosen = typeof values.press === 'string' ? values.press : 'look';
  const terrain = state.visit?.terrain;
  if (terrain !== undefined && terrain !== null) {
    // TERRAIN H3: on the terrain camera a press grabs the ground under it (nothing held off the planet), or with SHIFT turns
    // the view; never a click that leaves. PRESS's own POWERS still act when chosen.
    if (!move && chosen !== 'look' && pressPower(state, x, y, values, chosen, env?.random ?? Math.random)) return;
    terrain.turning = move;
    terrain.lastX = x;
    terrain.lastY = y;
    const half = Math.max(1, state.h / 2);
    if (!move) cameraGrab(terrain.c, (x - state.w / 2) / half, (y - state.h / 2) / half);
    return;
  }
  const power = move ? 'move' : chosen;
  if (power !== 'look' && pressPower(state, x, y, values, power, env?.random ?? Math.random)) return;
  // The drag is measured from here: the first step already counts how far the hand has gone since the press.
  state.pending = { x, y, moved: 0 };
  state.dragX = x;
  state.dragY = y;
}

/**
 * A click on the bare background (let go where it was pressed). In a visit: a planet clicked is followed, the sun clicked
 * is looked at again, another star (near or far) is flown to; anywhere else nothing (out in the PULL-BACK: the open sky).
 * Out in the open: a sun, planet or far star clicked is flown to and followed; the empty sky is a warp jump.
 */
export function clickSky(state: StarState, x: number, y: number, values: Values): void {
  const visit = state.visit;
  if (visit !== null) {
    const best = pickedInVisit(state, visit, x, y);
    // STORMS: a click in one's ring on the planet followed rides it.
    if (state.features.omega && best >= 0 && best === visit.planet && stormUnder(state.storms, x, y)) return;
    if (best > -2 && (best !== visit.planet || visit.heart !== undefined)) goTo(state, visit.system, values, best);
    else if (best === -2) {
      // A STAR TO CLICK (R1201-14 step 2): another star clicked, near or far, is flown to and followed; the star followed,
      // clicked out in the PULL-BACK, is flown back down to. Out in the PULL-BACK a click on nothing goes back to the open sky
      // (the coordinator's default for R1201-14, Q4 A); nearer in, nothing, as before.
      const hit = bodyUnder(state, x, y);
      const out = pulledBack(visit) > 0;
      if (hit !== null && hit[0] !== visit.system) goTo(state, hit[0], values, hit[1]);
      else if (hit !== null && out) comeBack(state, values);
      else if (hit === null && out) leaveVisit(state);
    }
    return;
  }
  const hit = bodyUnder(state, x, y);
  if (hit !== null) goTo(state, hit[0], values, hit[1]);
  else starsPress(state);
}
