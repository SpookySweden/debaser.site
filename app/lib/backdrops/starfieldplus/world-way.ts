/**
 * THE NEAR WAYS, 1: ONE ROLL IS ONE ROLL. The way from a sun's whole system to one of its worlds, and back out.
 *
 * By the wheel there is no flight: a world rolled at is followed from just where the camera stands, as far off as it is, one roll nearer. Straight at it; while it is still a point, round to its day side, and it stays there
 * (`turnOnWay`), its own year slowed so far that the view can go round with it (`nearEase`). Rolling out goes back the way one came, and where it was taken up its sun takes over again at the zoom it had then.
 * A world goes round its sun meanwhile. Far off the camera stands still beside the SUN and only looks at the world (`standOnWay`); near it, it goes along with the world. So a quick world does not swing its whole system about.
 * By a click it is a flight, nearer (or farther from where one was) by the same share every moment, round its sun and never by it (`flyToWorld`).
 */
import { radiusOf, topOf, visitDistance } from './framing';
import { DAY_ASIDE, dayPitch, goTo, sunward } from './flights';
import { rolled, worldRoll } from './long-roll';
import { nearly } from './near-ways';
import type { StarState, Visit } from './state';
import { num, orbitTime } from './state';
import type { Values } from '../knobs';
import { isEyeBody } from './terrain';
import { turnBody } from './turns';
import { levelOf } from './system-dust';
import { type Vec, placeOnOrbit } from './universe';
import { NO_MOON, clampPitch, readableIn, stretched, visitTarget } from './whereabouts';

/** One on the way to a world, or back from it. `top`: the zoom at which its sun takes over, and `sun`: the zoom that has then (as it was when the world was taken up). `yaw`, `pitch`: how it was looked at from there. `place`: where on its orbit it stood then. `x`, `y`: where the pointer was. `goes`: how fast the view turns now (radians a step); `day`: the line its day side was looked at along in the last step, `late`: how far the view was off it, over what it may be from so far, and `free`: how much of the way round is still left to it, 1 to 0. */
export type WorldWay = { top: number; sun?: number; yaw: number; pitch: number; place: Vec; x: number; y: number; goes?: number; day?: Line; late?: number; free?: number };

/** A world is taken up by the wheel only once it stands so many cells clear of its sun's edge. */
export const CLEAR_OF_SUN = 12;
/**
 * NIGHT ON THE WAY IN: the view is on a world's day side by the time its disc is 2 cells across its radius (`cells`: a little sooner), or so near that `keepDay` takes over (`whole`, in its arrival distances: `Visit.first`), and stays there. It
 * begins to come round so many times as far off (`from`), while the world is only a point: from there on it may be ever less far off its day side, down to `rest` (radians). (It began at 12 arrival distances: by then the disc was
 * there to be seen, black.)
 */
const DAY = { cells: 1.6, whole: 7, from: 16, rest: 0.4 };
/**
 * ...and half of all worlds go round their sun faster than the view can turn (22 degrees a second and up to 139, against `PACE`'s 26): the day went by under one every three rolls. So time slows as one comes to a world, as it does near its
 * ground (`groundEase`), from the same way off: till it goes round by so much a second (radians), or by its own pace where that is less. `step`: how fast time's pace may change (its logarithm, a step).
 */
const YEAR = { most: 0.2, step: 0.015 };
/** From where the world was taken up to so much of that way off the view comes level with the plane. */
const LEVEL = { by: 0.22 };
/** How fast the view may turn on the way (radians a step): `keepDay`'s own pace, over what the world itself goes round by; `hurry` times that where it is `late` by so much (radians: a quick hand), and by `eases` more a step. */
const PACE = 0.45 / 60;
const TURN = { hurry: 1.1, late: 0.5, eases: PACE / 10, most: 1.2 / 60 };
/** The pointer may wander so far (cells) and still mean the world it took up. */
const WANDERS = 6;

const smooth = (a: number, b: number, x: number): number => {
  const t = Math.max(0, Math.min(1, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
const roomOf = (state: StarState): number => (Number.isNaN(state.aim.r) ? Math.min(state.w, state.h) / 2 : state.aim.r);
const to: Vec = { x: 0, y: 0, z: 0 };

/** A world rolled at: followed from here, one roll nearer. */
export function setOff(state: StarState, planet: number, values: Values, x: number, y: number): void {
  const { camera } = state;
  const was = state.visit as Visit;
  const [sun, left] = [was.planet < 0 ? was.zoom : undefined, was.planet < 0 ? Math.min(1, was.zoom / was.shown) : 1];
  goTo(state, was.system, values, planet, true);
  const visit = state.visit as Visit;
  const place: Vec = { x: 0, y: 0, z: 0 };
  placeOnOrbit(state.systems[visit.system].planets[planet], orbitTime(state, visit.system), place);
  const way: WorldWay = { top: 1, sun, yaw: 0, pitch: 0, place, x, y };
  visit.way = way;
  visitTarget(state, visit, to);
  const [dx, dy, dz] = [to.x - camera.x, to.y - camera.y, to.z - camera.z];
  const away = Math.max(1e-9, Math.hypot(dx, dy, dz));
  const zoom = away / Math.max(1e-9, visitDistance(state, visit, values, roomOf(state), 1));
  // (What was still to be rolled on the way to its sun goes on.)
  way.top = zoom * left;
  way.yaw = Math.atan2(dx, dz);
  way.pitch = clampPitch(Math.asin(Math.max(-1, Math.min(1, dy / away))));
  Object.assign(visit, { arrive: 1, zoom: wayRolled(visit, way.top, true), shown: zoom, yaw: way.yaw, heading: way.yaw, pitch: way.pitch, lean: way.pitch, looked: [camera.fx, camera.fy, camera.fz] });
  // (It is turned to gently, off slowly and in slowly, by the road's own hand; where there is no road, by the flights'.)
  visit.behind = state.turn === undefined;
  if (state.turn !== undefined) visit.carry = true;
}

/** A roll of the wheel on the way to a world, or back: where its zoom goes. */
export const wayRolled = (visit: Visit, zoom: number, inward: boolean): number => {
  const first = visit.first ?? 1;
  return nearly('long') ? rolled(zoom / first, inward, worldRoll) * first : inward ? zoom * 0.8 : zoom * 1.25;
};

/** Whether a roll in at another world means that one: the pointer has gone to it since this one was taken up. */
export const meansAnother = (visit: Visit, x: number, y: number): boolean => visit.way === undefined || Math.hypot(x - visit.way.x, y - visit.way.y) > WANDERS;

/** Rolled out past its own nearness, a world flown to by a click gets a way back too: from the side it is looked at from. */
export function wayBack(state: StarState, visit: Visit, values: Values): void {
  if (visit.way !== undefined) return;
  const place: Vec = { x: 0, y: 0, z: 0 };
  placeOnOrbit(state.systems[visit.system].planets[visit.planet], orbitTime(state, visit.system), place);
  visit.way = { top: topOf(state, visit, values), yaw: visit.yaw, pitch: visit.pitch, place, x: -99, y: -99 };
}

/** A line of sight (length 1) by its yaw and pitch. */
const line = (yaw: number, pitch: number): [number, number, number] => [Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch)];
type Line = [number, number, number];
/** `part` of the way round from one line to another, the short way. */
function round(a: Line, b: Line, part: number): Line {
  const cos = Math.max(-1, Math.min(1, a[0] * b[0] + a[1] * b[1] + a[2] * b[2]));
  let [x, y, z] = [b[0] - a[0] * cos, b[1] - a[1] * cos, b[2] - a[2] * cos];
  let side = Math.hypot(x, y, z);
  if (side < 1e-9) {
    if (cos > 0) return b;
    [x, y, z] = Math.abs(a[1]) < 0.9 ? [-a[2], 0, a[0]] : [0, a[2], -a[1]];
    side = Math.hypot(x, y, z);
  }
  const angle = Math.atan2(side, cos) * part;
  const [c, s] = [Math.cos(angle), Math.sin(angle) / side];
  return [a[0] * c + x * s, a[1] * c + y * s, a[2] * c + z * s];
}
const between = (a: Line, b: Line): number => Math.acos(Math.max(-1, Math.min(1, a[0] * b[0] + a[1] * b[1] + a[2] * b[2])));

/** `a`, or where it is farther than `most` from `b`, the place that far from `b` toward it. */
const within = (a: Line, b: Line, most: number): Line => {
  const off = between(a, b);
  return off <= most ? a : round(b, a, most / off);
};

/** How far off a world is, in its arrival distances. */
const arrivals = (visit: Visit): number => visit.shown / (visit.first ?? 1);
/** Whether the way has the view: farther off than its day side is kept from, and no hand has turned it. */
export const wayTurns = (visit: Visit): boolean => visit.way !== undefined && visit.heading === visit.yaw && visit.lean === visit.pitch && arrivals(visit) > DAY.whole;
/** How far off (in its arrival distances) a world is to be seen by day: where its disc is DAY.cells, or a little before `keepDay` has it. */
const seenFrom = (state: StarState, visit: Visit, values: Values): number => Math.max(DAY.whole * 1.3, (radiusOf(state, visit, values) * state.camera.focal) / DAY.cells / Math.max(1e-12, visitDistance(state, visit, values, roomOf(state), visit.first ?? 1)));
/** The view on the way without the third form's day (`NEAR_WAYS.day` off): toward how a world is looked at from so far off. `still`: there at once. */
function turnPlain(state: StarState, visit: Visit, still: boolean): void {
  const way = visit.way as WorldWay;
  let want: Line = line(way.yaw, way.pitch);
  // (Level with the plane its system's dust lies in as one comes into it: its band stands behind the world then, not over one's head.)
  if (nearly('dust')) want = round(want, levelOf(state.systems[visit.system], visit.planet, want), 1 - smooth(Math.log(LEVEL.by), 0, Math.log(visit.shown / way.top)));
  const day = 1 - smooth(Math.log(DAY.whole), Math.log(DAY.from), Math.log(arrivals(visit)));
  if (day > 0) {
    placeOnOrbit(state.systems[visit.system].planets[visit.planet], orbitTime(state, visit.system), sunward);
    const out = Math.max(1e-6, Math.hypot(sunward.x, sunward.y, sunward.z));
    want = round(want, line(Math.atan2(sunward.x, sunward.z) + (visit.aside ?? DAY_ASIDE), dayPitch(out)), day);
  }
  const now = line(visit.yaw, visit.pitch);
  const turn = between(now, want);
  if (turn < 1e-7) return;
  const [x, y, z] = still || turn <= PACE ? want : round(now, want, PACE / turn);
  const yaw = Math.atan2(x, z);
  visit.heading = visit.yaw += Math.atan2(Math.sin(yaw - visit.yaw), Math.cos(yaw - visit.yaw));
  visit.lean = visit.pitch = clampPitch(Math.asin(Math.max(-1, Math.min(1, y))));
}
/** One step of the view on the way: toward how a world is looked at from so far off. `still`: there at once. */
export function turnOnWay(state: StarState, visit: Visit, values: Values, still: boolean): void {
  if (!nearly('day')) return turnPlain(state, visit, still);
  const way = visit.way as WorldWay;
  const now = line(visit.yaw, visit.pitch), first = line(way.yaw, way.pitch);
  // (Back the way one came only as one rolls out: on the way in nothing turns it but the day, and the plane.)
  let want: Line = still || visit.zoom > visit.shown * 1.0005 ? first : now;
  // (Level with the plane its system's dust lies in as one comes into it: its band stands behind the world then, not over one's head.)
  if (nearly('dust')) {
    const flat = (it: Line): Line => levelOf(state.systems[visit.system], visit.planet, it);
    want = within(want, flat(want), between(first, flat(first)) * smooth(Math.log(LEVEL.by), 0, Math.log(visit.shown / way.top)));
  }
  const side = visit.aside, day = dayLine(state, visit, now);
  if (visit.aside !== side) way.day = undefined;
  const off = arrivals(visit), near = seenFrom(state, visit, values), far = Math.max(near * 2, Math.min(way.top / (visit.first ?? 1), near * DAY.from));
  way.free = Math.max(0, Math.min(1, Math.log(off / near) / Math.log(far / near)));
  const may = off >= far ? Math.PI : off >= near ? DAY.rest + (Math.PI - DAY.rest) * way.free : DAY.rest * Math.max(0, Math.log(off / DAY.whole) / Math.log(near / DAY.whole));
  want = within(want, day, may);
  way.late = Math.max(0, between(now, day) - may);
  // As fast as it goes round itself, and the view's own pace over that; set off softly.
  const went = way.day === undefined || off >= far ? 0 : between(way.day, day), turn = between(now, want);
  way.day = day;
  const most = Math.min(TURN.most, went + PACE * (1 + TURN.hurry * Math.min(1, way.late / TURN.late)));
  way.goes = Math.min(most, (way.goes ?? 0) + TURN.eases + went * 0.1, went + turn * 0.12);
  if (turn < 1e-7) return;
  lookAlong(visit, still || turn <= way.goes ? want : round(now, want, way.goes / turn));
}
/** The view of a visit turned to a line, by no hand. */
function lookAlong(visit: Visit, [x, y, z]: Line): void {
  const yaw = Math.atan2(x, z);
  visit.heading = visit.yaw += Math.atan2(Math.sin(yaw - visit.yaw), Math.cos(yaw - visit.yaw));
  visit.lean = visit.pitch = clampPitch(Math.asin(Math.max(-1, Math.min(1, y))));
}
/** The line a world's day side is looked at along: to the side of its sun's own (`Visit.aside`) that is the nearer way round from `now`, chosen afresh where that is far the nearer. */
function dayLine(state: StarState, visit: Visit, now: Line): Line {
  placeOnOrbit(state.systems[visit.system].planets[visit.planet], orbitTime(state, visit.system), sunward);
  const sun = Math.atan2(sunward.x, sunward.z), pitch = dayPitch(Math.max(1e-6, Math.hypot(sunward.x, sunward.y, sunward.z))), aside = visit.aside ?? DAY_ASIDE;
  const [day, other] = [line(sun + aside, pitch), line(sun - aside, pitch)];
  if (between(now, other) + 0.2 >= between(now, day)) return day;
  visit.aside = -aside;
  return other;
}
/**
 * NEAR WAYS: `keepDay`, by the straight way round. Come up from the ground one is on any side of the world, and by a yaw and a pitch turned each for itself, to the side of the sun one had come in on, one went over its night to get to its day.
 */
export function stayByDay(state: StarState, visit: Visit): void {
  const now = line(visit.yaw, visit.pitch), day = dayLine(state, visit, now), turn = between(now, day);
  if (turn > 1e-7) lookAlong(visit, turn <= PACE ? day : round(now, day, PACE / turn));
}
/** Whether that has it: come to, no EYE world (`keepEye` goes with it as closely as it can) and no ringed one (its rings stand open ahead, `ringside`). */
export const byDay = (state: StarState, visit: Visit): boolean => nearly('day') && visit.arrive >= 1 && !state.rushing && readableIn(state) && visit.ringside == null && state.systems[visit.system].planets[visit.planet]?.ring !== true && !isEyeBody(turnBody(state.systems, visit.system, visit.planet));
/** How much of a roll's own speed is left where the view is late to a world's day side: a quick hand's rolls play out a little after it, or it saw the night come up. */
export const waysHold = (visit: Visit): number => (visit.zoom < visit.shown && wayTurns(visit) ? 1 / (1 + (visit.way?.late ?? 0) / HOLD) : 1);
const HOLD = 0.35;

/** Each sky's own pace of time by a world, as it was in the last step. */
const EASES = new WeakMap<StarState, number>();
/** How slow time runs for the world one is at, or coming to (`YEAR`): 1 far off. Never a step in it: it goes there, and back once it is left, over a second or two. */
export function nearEase(state: StarState, values: Values): number {
  if (!nearly('day')) return 1;
  const { visit } = state;
  let want = 0;
  const planet = visit === null || visit.planet < 0 || visit.arrive < 1 || state.rushing || !readableIn(state) ? undefined : state.systems[visit.system].planets[visit.planet];
  if (visit !== null && planet !== undefined) {
    placeOnOrbit(planet, orbitTime(state, visit.system), sunward);
    // (As fast as it goes where it is now: a stretched orbit's world rushes by its sun.)
    const goes = Math.abs(planet.n * (state.simRate ?? num(values, 'time'))) * (planet.a / Math.max(1e-6, Math.hypot(sunward.x, sunward.y, sunward.z))) ** 2 * Math.sqrt(Math.max(0, 1 - planet.e * planet.e));
    const near = seenFrom(state, visit, values);
    want = Math.min(0, Math.log(YEAR.most / Math.max(1e-9, goes))) * (1 - smooth(Math.log(near), Math.log(near * DAY.from), Math.log(arrivals(visit))));
  }
  const is = Math.log(EASES.get(state) ?? 1), next = Math.exp(is + Math.max(-YEAR.step, Math.min(YEAR.step, want - is)));
  EASES.set(state, next);
  return next;
}

const was: Vec = { x: 0, y: 0, z: 0 };
const sunAt: Vec = { x: 0, y: 0, z: 0 };
/** Its sun's place, in the numbers the camera is in. */
function sunOf(state: StarState, visit: Visit): Vec {
  const system = state.systems[visit.system], off = state.sb.off;
  [sunAt.x, sunAt.y, sunAt.z] = [system.x + off[visit.system * 3] + visit.ox, system.y + off[visit.system * 3 + 1] + visit.oy, system.z + off[visit.system * 3 + 2] + visit.oz];
  return sunAt;
}
/** The most it is so held back by the sun, a share of how far off the world is. (At 0.8 a world on the far side of its sun from where it was taken up swung the view by five degrees in a step.) */
const LAGS = 0.5;
/**
 * Where the camera stands on the way: `distance` from the world, always, and on the side of it that keeps it still beside the sun while the world is far off (farther than it is from its sun), and that goes along with it once it is near.
 */
export function standOnWay(state: StarState, visit: Visit, camera: Vec, target: Vec, distance: number): void {
  const way = visit.way as WorldWay;
  const system = state.systems[visit.system], planet = system.planets[visit.planet];
  const sun = sunOf(state, visit);
  const out = Math.max(1e-9, Math.hypot(target.x - sun.x, target.y - sun.y, target.z - sun.z));
  // (And with it, too, by so much as the view has come round to its day side: that is a side of the world's, not of its sun's.)
  const far = Math.min(smooth(0.35, 1.8, distance / out), way.free ?? 1);
  if (far <= 0) {
    placeOnOrbit(planet, orbitTime(state, visit.system), way.place);
    return;
  }
  stretched(state, system, planet, sun.x, sun.y, sun.z, way.place, NO_MOON, was);
  let [x, y, z] = [(was.x - target.x) * far, (was.y - target.y) * far, (was.z - target.z) * far];
  const most = LAGS * distance, gone = Math.hypot(x, y, z);
  if (gone > most) [x, y, z] = [(x / gone) * most, (y / gone) * most, (z / gone) * most];
  [x, y, z] = [camera.x + x - target.x, camera.y + y - target.y, camera.z + z - target.z];
  const by = distance / Math.max(1e-9, Math.hypot(x, y, z));
  [camera.x, camera.y, camera.z] = [target.x + x * by, target.y + y * by, target.z + z * by];
}

/* ------------------------------------------------------------------ by a click */

/** How fast a flight comes nearer at the most, in natural logarithms a second (a world grows by less than a third in a tenth of a second then), and which share of it is setting off, and coming to rest. */
const FLIGHT = { rate: 2.1, ramp: 0.16 };
/** How near its sun a flight may come: this share of the way from it to the world, or so many of its radii where that is more, but never past `most` of that way. */
const SUN = { share: 0.25, radii: 8, most: 0.6 };
type Leg = { start: number; near: number; end: number; side: Line | null };
const LEGS = new WeakMap<Visit, Leg>();

const stood: Vec = { x: 0, y: 0, z: 0 };
/** Where a flight set off from, as it is now: along with the world it leaves (its place left in `was`), or the place itself. */
function setOffFrom(state: StarState, visit: Visit): Vec {
  const { left } = visit;
  if (left === undefined) return visit.from;
  const sun = sunOf(state, visit), system = state.systems[visit.system], planet = system.planets[left.planet];
  placeOnOrbit(planet, orbitTime(state, visit.system), was);
  stretched(state, system, planet, sun.x, sun.y, sun.z, was, NO_MOON, was);
  [stood.x, stood.y, stood.z] = [was.x + left.x, was.y + left.y, was.z + left.z];
  return stood;
}

/** Where a flight sets off and ends: by the logarithm of how far on it is over how far it has to go (`near` under 0: it sets off right beside something, and leaves that as gently as it comes to the world). */
function legOf(state: StarState, visit: Visit, from: Vec, target: Vec, distance: number): Leg {
  const start = Math.max(distance * 0.2, 1e-9, Math.hypot(from.x - target.x, from.y - target.y, from.z - target.z));
  let near = start;
  const sun = sunOf(state, visit);
  near = Math.min(near, Math.hypot(from.x - sun.x, from.y - sun.y, from.z - sun.z));
  const system = state.systems[visit.system];
  system.planets.forEach((planet, p) => {
    if (p === visit.planet || planet.gone === true || planet.lost === true) return;
    placeOnOrbit(planet, orbitTime(state, visit.system), was);
    stretched(state, system, planet, sun.x, sun.y, sun.z, was, NO_MOON, was);
    near = Math.min(near, Math.hypot(from.x - was.x, from.y - was.y, from.z - was.z));
  });
  const first = Math.log(near / start);
  return { start, near: first, end: Math.max(first + 0.5, Math.log(start / distance)), side: null };
}
/** How much of a flight is behind one, evenly but for its two ends. */
function gone(arrive: number): number {
  const r = FLIGHT.ramp, top = 1 / (1 - r);
  return arrive < r ? (top * arrive * arrive) / (2 * r) : arrive > 1 - r ? 1 - (top * (1 - arrive) * (1 - arrive)) / (2 * r) : top * (arrive - r / 2);
}
/** The camera on a flight to a world, ending `distance` from it and looking along `f`. */
export function flyToWorld(state: StarState, visit: Visit, camera: Vec, target: Vec, f: Line, distance: number): void {
  const from = setOffFrom(state, visit);
  let leg = LEGS.get(visit);
  if (leg === undefined) {
    LEGS.set(visit, (leg = legOf(state, visit, from, target, distance)));
    // (As long as it takes to go no faster than that.)
    visit.seconds = Math.max(visit.seconds, (leg.end - leg.near) / (1 - FLIGHT.ramp) / FLIGHT.rate);
  }
  const sun = sunOf(state, visit);
  const out: Line = [target.x - sun.x, target.y - sun.y, target.z - sun.z];
  const wide = Math.max(1e-9, Math.hypot(...out));
  const away = Math.max(1e-9, Math.hypot(from.x - target.x, from.y - target.y, from.z - target.z));
  const a: Line = [(from.x - target.x) / away, (from.y - target.y) / away, (from.z - target.z) / away];
  const first = 1 / (1 + Math.exp(leg.near)), last = 1 / (1 + Math.exp(leg.end)) / first;
  /** Where it is, from its sun, `t` of the way. */
  const at = (t: number): Line => {
    const y = 1 / (1 + Math.exp(leg.near + (leg.end - leg.near) * t)) / first;
    // (To the last digit where it sets off and where it ends.)
    const by = Math.exp(Math.log(away) * (1 - t) + Math.log(distance) * t + Math.log(y) - Math.log(last) * t);
    const [x, y2, z] = round(a, [-f[0], -f[1], -f[2]], smooth(0, 1, t));
    return [out[0] + x * by, out[1] + y2 * by, out[2] + z * by];
  };
  const t = gone(visit.arrive);
  let p = at(t);
  p = clearSun(state, visit, leg, at, t, p, wide);
  [camera.x, camera.y, camera.z] = [sun.x + p[0], sun.y + p[1], sun.z + p[2]];
}

/**
 * Back out from a world to its whole system: farther from that world by the same share every moment, round its sun and never by it, and at the end just where the system is looked at from, `distance` from the sun along `f`.
 */
export function flyFromWorld(state: StarState, visit: Visit, camera: Vec, target: Vec, f: Line, distance: number): void {
  setOffFrom(state, visit);
  const sun = sunOf(state, visit), { left } = visit, off: Line = left === undefined ? [1, 0, 0] : [left.x, left.y, left.z], away = Math.max(1e-9, Math.hypot(...off));
  let leg = LEGS.get(visit);
  if (leg === undefined) {
    LEGS.set(visit, (leg = { start: 0, near: 0, end: 0, side: null }));
    const ends = Math.hypot(target.x - f[0] * distance - was.x, target.y - f[1] * distance - was.y, target.z - f[2] * distance - was.z);
    visit.seconds = Math.max(visit.seconds, Math.log(Math.max(1, ends / away)) / (1 - FLIGHT.ramp) / FLIGHT.rate);
  }
  const out: Line = [was.x - sun.x, was.y - sun.y, was.z - sun.z];
  const to: Line = [target.x - f[0] * distance - was.x, target.y - f[1] * distance - was.y, target.z - f[2] * distance - was.z];
  const long = Math.max(1e-9, Math.hypot(...to));
  const a: Line = [off[0] / away, off[1] / away, off[2] / away], b: Line = [to[0] / long, to[1] / long, to[2] / long];
  const at = (t: number): Line => {
    const by = Math.exp(Math.log(away) * (1 - t) + Math.log(long) * t), [x, y, z] = round(a, b, smooth(0, 1, t));
    return [out[0] + x * by, out[1] + y * by, out[2] + z * by];
  };
  const t = gone(visit.arrive), p = clearSun(state, visit, leg, at, t, at(t), Math.max(1e-9, Math.hypot(...out)));
  [camera.x, camera.y, camera.z] = [sun.x + p[0], sun.y + p[1], sun.z + p[2]];
}

/** Never by its sun: `p`, `t` of the way along `at`, pushed off it to the side it passes on, by less and less as it is farther off. `wide`: how far out the world is. */
function clearSun(state: StarState, visit: Visit, leg: Leg, at: (t: number) => Line, t: number, p: Line, wide: number): Line {
  const radius = state.systems[visit.system].radius * state.drawnSize;
  const ends = Math.min(Math.hypot(...at(0)), Math.hypot(...at(1)));
  const keep = Math.min(SUN.most * ends, Math.max(SUN.share * wide, SUN.radii * radius));
  const reach = Math.min(ends * 0.98, keep * 3);
  if (leg.side === null) {
    let [least, best] = [Infinity, p];
    for (let n = 0; n <= 200; n += 1) {
      const q = at(n / 200), l = Math.hypot(...q);
      if (l < least) [least, best] = [l, q];
    }
    // (Right through its middle: over it.)
    const ahead = at(Math.min(1, t + 0.01)), way: Line = [ahead[0] - p[0], ahead[1] - p[1], ahead[2] - p[2]], l = Math.max(1e-12, Math.hypot(...way));
    const up: Line = Math.abs(way[1] / l) < 0.9 ? [0, 1, 0] : [1, 0, 0];
    leg.side = least > wide * 1e-3 ? [best[0] / least, best[1] / least, best[2] / least] : up;
  }
  const off = Math.hypot(...p);
  if (off < reach) {
    const push = keep * (1 - smooth(0, reach, off));
    return [p[0] + leg.side[0] * push, p[1] + leg.side[1] * push, p[2] + leg.side[2] * push];
  }
  return p;
}
