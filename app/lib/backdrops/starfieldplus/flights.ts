/* OMEGA, GOING SOMEWHERE: flying to a system, a planet or the heart, leaving, and coming back. (Cut from `sim.ts`, 2026-12-22; which file for what: docs/omega-files.md.) */
import type { Values } from '../knobs';
import { equatorOf, turnBody } from './turns';
import { isEyeBody } from './terrain';
import { ringside } from './giants';
import { type StarSystem, type Vec, aimCamera, placeOnOrbit } from './universe';
import { RATIOS } from './stretch';
import { gone } from './loose';
import { worldShare } from './true-bodies';
import { grandly, visitDistance, zoomLeast } from './framing';
import { keepAtlas } from './new-stars';
import { type StarState, type Visit, num, orbitTime, rushMode, sunOn, sunTop } from './state';
import {
  BACK_SECONDS, clampPitch, ease, galaxyCamera, middleOf, poseOf, readableIn, rulerAt, seenAt, sizeOf, starsOf, syncRuler, tipPitch, turnToward, visitAt,
  visitTarget,
} from './whereabouts';

/** OMEGA: a flight this far (the galaxy's units) takes `FLIGHT_SECONDS`; every doubling of that, `FLIGHT_DOUBLED` more. */
const FLIGHT_NEAR = 250;
const FLIGHT_SECONDS = 4;
const FLIGHT_DOUBLED = 1.5;
const FLIGHT_LONGEST = 9;
/** To another body of the same system, the shortest. */
const FLIGHT_SHORTEST = 2.5;

/** OMEGA: how many seconds a flight that long takes, so that far feels far; `same`: to a body of the system already at. */
export function flightSeconds(far: number, same: boolean): number {
  if (far > FLIGHT_NEAR) return Math.min(FLIGHT_LONGEST, FLIGHT_SECONDS + FLIGHT_DOUBLED * Math.log2(far / FLIGHT_NEAR));
  return same ? FLIGHT_SHORTEST + (FLIGHT_SECONDS - FLIGHT_SHORTEST) * (far / FLIGHT_NEAR) : FLIGHT_SECONDS;
}

const leavesAt: Vec = { x: 0, y: 0, z: 0 };
export function goTo(state: StarState, k: number, values: Values, planet = -1, rolled = false): void {
  const rush = rushMode(values) || state.rushing;
  const system = state.systems[k];
  middleOf(state, k, rush, visitAt);
  const { camera } = state;
  const was = state.visit;
  const same = was !== null && was.system === k;
  // (THE HOLE IS FAR: on the way to it the zoom is told in the hole's own small unit: a hundred million of those is no zoom of a sun's.)
  const keeps = same && was.planet === planet && was.heart?.truly === undefined;
  // (THE PICKER: where one stands from the world one leaves, before it has gone on.)
  let leaves: Visit['left'] | null = null;
  if (same && was.planet >= 0 && was.planet !== planet && was.heart === undefined) {
    visitTarget(state, was, leavesAt);
    leaves = { planet: was.planet, x: camera.x - leavesAt.x, y: camera.y - leavesAt.y, z: camera.z - leavesAt.z };
  }
  // G1: the camera goes into this system's ruler now, so the flight starts from where it is in the numbers it ends in.
  if (!same) syncRuler(state, visitAt, starsOf(state) === 1 ? -1 : k);
  // Coming in from where the camera is: the orbit starts on the near side, a little above.
  const dx = visitAt.x - camera.x;
  const dz = visitAt.z - camera.z;
  const yaw = same ? was.yaw : Math.atan2(dx, dz);
  const pitch = same ? was.pitch : -0.32;
  const distance = Math.hypot(dx, visitAt.y - camera.y, dz);
  state.visit = {
    system: k,
    planet,
    yaw,
    pitch,
    // The wheel's nearness is kept only while it stays on the same body: a new one starts where it fits the view.
    zoom: keeps ? was.zoom : 1,
    shown: keeps ? was.shown : 1,
    swing: keeps ? was.swing : 0,
    // Which repeat: where it is seen, less where it is (POWERS may have pushed it).
    ox: visitAt.x - system.x - state.sb.off[k * 3],
    oy: visitAt.y - system.y - state.sb.off[k * 3 + 1],
    oz: visitAt.z - system.z - state.sb.off[k * 3 + 2],
    arrive: 0,
    // (By how far it is in the galaxy, whichever ruler the camera is in.)
    seconds: same ? 1.3 : 1.6 + Math.min(2.2, distance / state.ruler.g / 260),
    from: poseOf(camera),
  };
  // OMEGA, outside RUSH, not by the wheel: by how far off it is. (Looked at afresh from close by, what is already followed is soon there.)
  if (state.features.omega && !rush && !rolled) {
    state.visit.clicked = true;
    visitTarget(state, state.visit, visitAt);
    // (A flight from another system by how far it is in the galaxy; one inside the system by the system's own numbers.)
    const far = Math.hypot(visitAt.x - camera.x, visitAt.y - camera.y, visitAt.z - camera.z) / (same ? 1 : state.ruler.g);
    if (!same || was.planet !== planet || was.heart !== undefined || far > FLIGHT_NEAR) state.visit.seconds = flightSeconds(far, same);
    if (leaves !== null) state.visit.left = leaves;
  }
  if (state.features.omega && planet >= 0) toDaySide(state, state.visit, values);
  // M1: the flight's first frame turns from where the last visit looked (its own facing: the camera as drawn has the road's
  // leftover turn on it, which the road adds again on top). Not from the ground: the terrain camera held the view there, and
  // `looked` is where the orbit last looked (the first frame then turns from the camera as drawn, `visitStep`).
  if (state.features.omega && was !== null && was.looked !== undefined && (was.terrain === undefined || was.terrain === null)) {
    state.visit.looked = [was.looked[0], was.looked[1], was.looked[2]];
    state.visit.behind = true;
  }
  // OMEGA: a planet of what the road follows remembers the cell its sun was kept at, for the way out (`stepOut`).
  if (state.features.omega && planet >= 0 && was !== null && was.system === k && was.off !== undefined) {
    Object.assign(state.visit, { off: was.off, trail: was.trail ?? [], twist: was.twist });
  }
  if (!state.visited.includes(k)) state.visited.push(k);
  // DISCOVERY: the first time ever (in this browser) is a find, and written down.
  if (state.atlas[k] === 0) {
    state.atlas[k] = 1;
    state.atlasCount += 1;
    state.newFind = k;
    keepAtlas(state);
  }
  state.back = 0;
  state.hyper = 0;
}

/** OMEGA: a roll or a drag ends a flight where it is: what it was going to stays what is followed, looked at from there. */
export function endFlight(state: StarState, values: Values): void {
  const { visit, camera } = state;
  if (visit === null || visit.clicked !== true || visit.arrive >= 1) return;
  visitTarget(state, visit, visitAt);
  const room = Number.isNaN(state.aim.r) ? Math.min(state.w, state.h) / 2 : state.aim.r;
  const off = () => Math.hypot(visitAt.x - camera.x, visitAt.y - camera.y, visitAt.z - camera.z) / Math.max(1e-6, visitDistance(state, visit, values, room, 1));
  if (visit.planet < 0) state.halt?.(state, visit, values);
  if (visit.arrive >= 1) return;
  visitTarget(state, visit, visitAt);
  const [dx, dy, dz] = [visitAt.x - camera.x, visitAt.y - camera.y, visitAt.z - camera.z];
  const zoom = Math.max(zoomLeast(state, visit, values), off());
  // (The view only turns the rest of the way to face it.)
  state.visit = { ...visit, yaw: Math.atan2(dx, dz), pitch: clampPitch(Math.atan2(dy, Math.hypot(dx, dz))), zoom, shown: zoom, swing: 0, from: poseOf(camera), arrive: 0, seconds: END_SECONDS, clicked: false, left: undefined };
}
const END_SECONDS = 1.2;

export const sunward: Vec = { x: 0, y: 0, z: 0 };
/** How far round from straight under its sun a planet is first seen from, in radians: the sun behind you and off to one side. */
export const DAY_ASIDE = 0.62;
/** How fast the view goes round with it after that, in radians a second, to keep to its day side. */
const DAY_TURN = 0.45;

/** The pitch that looks down the way the sun (`out` away, `sunward`) shines on a planet, from a little above it. */
export const dayPitch = (out: number): number => clampPitch(Math.max(-0.9, Math.min(0.9, Math.asin(Math.max(-1, Math.min(1, sunward.y / out))) * 0.85 - 0.16)));

/**
 * OMEGA: a planet is arrived at on its day side. The camera comes to rest between the planet and its sun, the sun behind it
 * and off to the side that is the shorter way round: never further from the planet than the sun is (the small inner ones are
 * seen from nearer than usual), and from further round still where that would be up against the sun.
 */
function toDaySide(state: StarState, visit: Visit, values: Values): void {
  const system = state.systems[visit.system];
  const planet = system.planets[visit.planet];
  if (planet === undefined) return;
  placeOnOrbit(planet, orbitTime(state, visit.system), sunward);
  const yaw = Math.atan2(sunward.x, sunward.z);
  // (How far out it will be by then: one that goes round fast has gone a good way.)
  placeOnOrbit(planet, orbitTime(state, visit.system, visit.seconds * (values.backwards === true ? -1 : 1) * (state.simRate ?? num(values, 'time'))), sunward);
  const out = Math.max(1e-6, Math.hypot(sunward.x, sunward.y, sunward.z));
  const size = sizeOf(state, values);
  // The bare patch and the view's width as they will be followed (flown straight to from roaming, neither is set yet).
  const room = Number.isNaN(state.aim.x) ? Math.min(state.w, state.h) / 2 : state.aim.r;
  const usual = visitDistance(state, visit, values, room, 1) * ((Math.max(state.w, state.h) * 0.55) / state.camera.focal);
  // (RT3: at true sizes a world close in to its sun is come to as near as the knob's size always made it, and its sun is as far off as it is drawn.)
  const [nearer, sunOut] = readableIn(state) ? [0.5 + 0.5 * num(values, 'size'), out * RATIOS.SUN] : [1, out];
  const share = worldShare(state);
  const distance = share * Math.min(usual / share, Math.max(out * 0.6, planet.radius * size * nearer * 3.2) / nearer);
  visit.first = visit.zoom = visit.shown = distance / usual;
  visit.swing = 0;
  visit.lean = visit.pitch = dayPitch(out);
  let aside = DAY_ASIDE;
  while (aside < 1.35 && Math.hypot(Math.cos(aside) * sunOut - distance, Math.sin(aside) * sunOut) < system.radius * size * 2.4) aside += 0.1;
  const away = (side: number): number => Math.abs(turnBetween(visit.yaw, yaw + side));
  visit.aside = away(aside) <= away(-aside) ? aside : -aside;
  visit.heading = visit.yaw = yaw + visit.aside;
}

/** Whether a planet passes inside its own sun (or within `room` of its radii), both as big as SIZE draws them. */
export function swallowed(state: StarState, k: number, n: number, values: Values, room = 1.1, size = sizeOf(state, values)): boolean {
  const system = state.systems[k];
  const planet = system.planets[n];
  return planet.a * (1 - planet.e) < system.radius * size * room;
}
/** What FOLLOW takes a sun's size to be when it skips the worlds skimming it: the default SIZE's 3 (at true size the sun is drawn 3 times smaller, but the innermost worlds go round faster than the day side can be held, `DAY_TURN`). An EYE world is never skipped so: `keepEye` keeps up with it. */
export const FOLLOW_SKIM_SIZE = 3;

/** The way round from one heading to another, the short way. */
const turnBetween = (a: number, b: number): number => Math.atan2(Math.sin(b - a), Math.cos(b - a));

/**
 * The orbit's heading and pitch kept on the day side: at once while flying there (the planet goes on round its sun meanwhile), then
 * no faster than `DAY_TURN`, so the sky does not whirl round an inner planet. LOOK AROUND lets it be meanwhile.
 * Over once it has been turned by hand. Wheeled in, it goes on (and `keepOver` after it, down to the ground).
 */
export function keepDay(state: StarState, visit: Visit, values: Values): void {
  const planet = state.systems[visit.system].planets[visit.planet];
  if (planet === undefined) return;
  if (isEyeBody(turnBody(state.systems, visit.system, visit.planet))) return keepEye(state, visit, planet, values);
  // (One EDIT has set turning is any planet again.)
  visit.eye = undefined;
  placeOnOrbit(planet, orbitTime(state, visit.system), sunward);
  const line = Math.atan2(sunward.x, sunward.z);
  visit.ringside = ringside(state.systems, visit.system, visit.planet, visit.deck, line, sunward, equatorOf(state.systems, visit.system, visit.planet), visit.ringside ?? null);
  const turn = turnBetween(visit.yaw, line + (visit.ringside?.aside ?? visit.aside ?? 0));
  visit.yaw += visit.arrive < 1 ? turn : Math.max(-DAY_TURN / 60, Math.min(DAY_TURN / 60, turn));
  visit.heading = visit.yaw;
  const tip = (visit.ringside?.pitch ?? dayPitch(Math.max(1e-6, Math.hypot(sunward.x, sunward.y, sunward.z)))) - visit.pitch;
  visit.pitch += visit.arrive < 1 ? tip : Math.max(-DAY_TURN / 60, Math.min(DAY_TURN / 60, tip));
  visit.lean = visit.pitch;
}

/**
 * FOLLOW AN EYE WORLD (Luke, 2026-12-22, of two films: the view goes round with the world, the stars turning behind, the eye staying in sight).
 * Its one face is always to its sun, so the day side kept is the eye kept; it goes round in 7 to 13 seconds, faster than DAY_TURN. The view may turn
 * EYE_OVER times as fast as the world goes round on average: on a stretched orbit it lets the world get ahead where it rushes past its sun and has
 * caught up after (30 seconds on each of 18 EYE worlds: the eye within 60 degrees of the middle of what is seen 97% of the time, out of sight 1% or less;
 * worked out over 236 of them, turning faster than this wins nothing).
 * With TIME so high that a world goes round faster than EYE_MOST the old limit holds, or the sky would whirl. Its speed never jumps: EYE_EASE.
 */
const EYE_OVER = 1.5;
/** The fastest a world may go round (radians a second, on average) and still be kept up with. */
const EYE_MOST = 1;
/** How fast the view's turning may itself change (radians a second, a second), and how hard it closes a gap (of the gap, a second). */
const EYE_EASE = 2;
const EYE_CLOSE = 3;
/** `rate` toward `want`, no more than `most`, by no more than EYE_EASE allows a frame. */
const eased = (rate: number, want: number, most: number): number => rate + Math.max(-EYE_EASE / 60, Math.min(EYE_EASE / 60, Math.max(-most, Math.min(most, want)) - rate));

/** `keepDay` for an EYE world, on the flight there too (so arriving is no change of speed). */
function keepEye(state: StarState, visit: Visit, planet: StarSystem['planets'][number], values: Values): void {
  // (How much of the orbits' time goes by a second, signed: `stepStars`.)
  const flow = (values.backwards === true ? -1 : 1) * (state.simRate ?? num(values, 'time')) * state.ease;
  const heading = (time: number): [number, number] => {
    placeOnOrbit(planet, time, sunward);
    return [Math.atan2(sunward.x, sunward.z), dayPitch(Math.max(1e-6, Math.hypot(sunward.x, sunward.y, sunward.z)))];
  };
  const [line, tip] = heading(orbitTime(state, visit.system));
  const [lineNext, tipNext] = heading(orbitTime(state, visit.system, flow / 60));
  const [goes, tips] = [turnBetween(line, lineNext) * 60, (tipNext - tip) * 60];
  const round = Math.abs(planet.n * (orbitTime(state, visit.system, flow) - orbitTime(state, visit.system)));
  // (Too fast to be kept up with: arrived at on its day side all the same, as every planet is.)
  if (visit.arrive < 1 && round > EYE_MOST) {
    visit.heading = visit.yaw = line + (visit.aside ?? 0);
    visit.lean = visit.pitch = tip;
    visit.eye = undefined;
    return;
  }
  const most = round <= EYE_MOST ? Math.max(DAY_TURN, round * EYE_OVER) : DAY_TURN;
  // (Begun at the world's own speed: a view that sets off with it, or comes back up from its ground, turns with it already.)
  const was = visit.eye ?? { turn: Math.max(-most, Math.min(most, goes)), tip: Math.max(-most, Math.min(most, tips)) };
  visit.eye = {
    turn: eased(was.turn, goes + turnBetween(visit.yaw, line + (visit.aside ?? 0)) * EYE_CLOSE, most),
    tip: eased(was.tip, tips + (tip - visit.pitch) * EYE_CLOSE, most),
  };
  visit.heading = visit.yaw += visit.eye.turn / 60;
  // (ORBIT TO GROUND: come up over a pole, it comes back from there at its own pace, not at a leap; so below.)
  visit.lean = visit.pitch = tipPitch(visit.pitch, visit.pitch + visit.eye.tip / 60);
}

/** The view of an EYE world taken in hand: the turning it was kept up with runs down, it does not stop dead. A press that turns nothing lets it go on after. */
export function letEyeGo(visit: Visit): void {
  if (visit.eye === undefined) return;
  const kept = visit.heading === visit.yaw && visit.lean === visit.pitch;
  visit.eye = { turn: eased(visit.eye.turn, 0, 0), tip: eased(visit.eye.tip, 0, 0) };
  visit.yaw += visit.eye.turn / 60;
  visit.pitch = tipPitch(visit.pitch, visit.pitch + visit.eye.tip / 60);
  if (kept) [visit.heading, visit.lean] = [visit.yaw, visit.pitch];
}

/**
 * OMEGA, TO THE HEART: flown to the galaxy's giant hole, looked at as a sun is (`k`: a system beside it, whose readings the
 * visit gives). Nothing in a galaxy with none.
 */
export function goToHeart(state: StarState, k: number, values: Values): void {
  const heart = state.holes.find((hole) => hole.giant === true);
  if (heart === undefined || state.systems[k] === undefined) return;
  goTo(state, k, values);
  // (G1: the heart is the galaxy's: its flight is in the galaxy's numbers, so the camera leaves the system's ruler first.)
  syncRuler(state, undefined, -1);
  const visit = state.visit as Visit;
  const { camera } = state;
  seenAt(state, heart.x, heart.y, heart.z, visitAt);
  const [dx, dy, dz] = [visitAt.x - camera.x, visitAt.y - camera.y, visitAt.z - camera.z];
  visit.heart = heart;
  // GRAND: from already nearer than it is come to, on in, not back out.
  const unit = visitDistance(state, visit, values, Number.isNaN(state.aim.x) ? Math.min(state.w, state.h) / 2 : state.aim.r, 1);
  const zoom = grandly(state) ? Math.min(1, Math.max(zoomLeast(state, visit, values) * 1.5, (Math.hypot(dx, dy, dz) * 0.8) / unit)) : 1;
  Object.assign(visit, { yaw: Math.atan2(dx, dz), pitch: Math.max(-0.5, Math.min(-0.16, Math.atan2(dy, Math.hypot(dx, dz)))), zoom, shown: zoom, swing: 0, seconds: grandly(state) ? heart.truly === undefined ? GRAND_SECONDS : Math.min(FAR_MOST, Math.max(GRAND_SECONDS, Math.log(Math.hypot(dx, dy, dz) / (unit * zoom)) / Math.log(1.25) / FAR_ROLLS)) : HEART_SECONDS });
}
/** How long the flight to the heart takes. */
const HEART_SECONDS = 3;
const GRAND_SECONDS = 6;
/** THE HOLE IS FAR: the key goes the wheel's own way, so many of its rolls a second, in no more than so many seconds. */
const FAR_ROLLS = 9;
const FAR_MOST = 10;

/** Back to the wide view: the drift's loop (flown back to) or, in RUSH, on along the way the camera faces. */
export function leaveVisit(state: StarState): void {
  if (state.visit === null) return;
  state.visit = null;
  syncRuler(state);
  // (In the galaxy's numbers: the drift's flight back is; a system attended keeps its ruler past the visit.)
  state.backFrom = poseOf(galaxyCamera(state));
  state.back = BACK_SECONDS;
  state.velocity = 0;
  state.lastX.fill(Number.NaN);
  state.dustX.fill(Number.NaN);
}

/** The systems in sight now (SYSTEMS), each with how far it is from a place. */
export function nearestTo(state: StarState, values: Values, x: number, y: number, z: number, skip: readonly number[], test: (k: number) => boolean = () => true): number {
  const count = Math.min(state.systems.length, Math.round(num(values, 'systems')));
  const rush = rushMode(values) || state.rushing;
  // (G1: the place and the camera are in the camera's numbers; the suns are measured in the galaxy's.)
  const camera = galaxyCamera(state);
  if (state.ruler.of >= 0) {
    const f = rulerAt(state, state.ruler.of);
    const g = state.ruler.g;
    [x, y, z] = [f.x + (x - f.x) / g, f.y + (y - f.y) / g, f.z + (z - f.z) / g];
  }
  let best = -1;
  let bestScore = Infinity;
  for (let k = 0; k < sunTop(state, count); k += 1) {
    if (!sunOn(state, k, count)) continue; // SKY
    if (skip.includes(k) || gone(state.sb, k) || !test(k)) continue;
    middleOf(state, k, rush, visitAt);
    const dx = visitAt.x - x;
    const dy = visitAt.y - y;
    const dz = visitAt.z - z;
    const d = Math.hypot(dx, dy, dz);
    // Ahead counts for more than behind: the nearest one you can see, rather than one just over your shoulder.
    const ahead = (visitAt.x - camera.x) * camera.fx + (visitAt.y - camera.y) * camera.fy + (visitAt.z - camera.z) * camera.fz;
    const score = d * (ahead > 0 ? 1 : 2.5);
    if (score < bestScore) [best, bestScore] = [k, score];
  }
  return best;
}

/** After WIDE in DRIFT: the drift's loop is where the camera is going, flown to from where the visit left it. */
export function flyBack(state: StarState): void {
  if (state.back <= 0) return;
  state.back = Math.max(0, state.back - 1 / 60);
  const k = ease(1 - state.back / BACK_SECONDS);
  const { camera } = state;
  const from = state.backFrom;
  camera.x = from.x + (camera.x - from.x) * k;
  camera.y = from.y + (camera.y - from.y) * k;
  camera.z = from.z + (camera.z - from.z) * k;
  camera.yaw = turnToward(from.yaw, camera.yaw, k);
  camera.pitch = from.pitch + (camera.pitch - from.pitch) * k;
  aimCamera(camera);
}
