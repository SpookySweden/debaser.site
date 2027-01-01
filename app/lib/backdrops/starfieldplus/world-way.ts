/**
 * THE NEAR WAYS, 1: ONE ROLL IS ONE ROLL. The way from a sun's whole system to one of its worlds, and back out.
 *
 * By the wheel there is no flight: a world rolled at is followed from just where the camera stands, as far off as it is, one roll nearer. Straight at it; near it, round to its day side. Which way one looks at it from
 * is told by how far off one is (`turnOnWay`), so rolling out goes back the way one came, and where it was taken up its sun takes over again at the zoom it had then.
 * A world goes round its sun meanwhile. Far off the camera stands still beside the SUN and only looks at the world (`standOnWay`); near it, it goes along with the world. So a quick world does not swing its whole system about.
 * By a click it is a flight, nearer (or farther from where one was) by the same share every moment, round its sun and never by it (`flyToWorld`).
 */
import { topOf, visitDistance } from './framing';
import { DAY_ASIDE, dayPitch, goTo, sunward } from './flights';
import { rolled, worldRoll } from './long-roll';
import { nearly } from './near-ways';
import type { StarState, Visit } from './state';
import { orbitTime } from './state';
import type { Values } from '../knobs';
import { levelOf } from './system-dust';
import { type Vec, placeOnOrbit } from './universe';
import { NO_MOON, clampPitch, stretched, visitTarget } from './whereabouts';

/** One on the way to a world, or back from it. `top`: the zoom at which its sun takes over, and `sun`: the zoom that has then (as it was when the world was taken up). `yaw`, `pitch`: how it was looked at from there. `place`: where on its orbit it stood then. `x`, `y`: where the pointer was. */
export type WorldWay = { top: number; sun?: number; yaw: number; pitch: number; place: Vec; x: number; y: number };

/** A world is taken up by the wheel only once it stands so many cells clear of its sun's edge. */
export const CLEAR_OF_SUN = 12;
/** So many of its arrival distances off (`Visit.first`) the view begins to come round to its day side, and by so many it is what keeps it (`keepDay`). */
const DAY = { from: 12, whole: 7 };
/** From where the world was taken up to so much of that way off the view comes level with the plane. */
const LEVEL = { by: 0.22 };
/** How fast the view may turn on the way (radians a step): `keepDay`'s own pace. */
const PACE = 0.45 / 60;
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

/** How far off a world is, in its arrival distances. */
const arrivals = (visit: Visit): number => visit.shown / (visit.first ?? 1);
/** Whether the way has the view: farther off than its day side is kept from, and no hand has turned it. */
export const wayTurns = (visit: Visit): boolean => visit.way !== undefined && visit.heading === visit.yaw && visit.lean === visit.pitch && arrivals(visit) > DAY.whole;
/** One step of the view on the way: toward how a world is looked at from so far off. `still`: there at once. */
export function turnOnWay(state: StarState, visit: Visit, still: boolean): void {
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

const was: Vec = { x: 0, y: 0, z: 0 };
const sunAt: Vec = { x: 0, y: 0, z: 0 };
/** Its sun's place, in the numbers the camera is in. */
function sunOf(state: StarState, visit: Visit): Vec {
  const system = state.systems[visit.system], off = state.sb.off;
  [sunAt.x, sunAt.y, sunAt.z] = [system.x + off[visit.system * 3] + visit.ox, system.y + off[visit.system * 3 + 1] + visit.oy, system.z + off[visit.system * 3 + 2] + visit.oz];
  return sunAt;
}
/**
 * Where the camera stands on the way: `distance` from the world, always, and on the side of it that keeps it still beside the sun while the world is far off (farther than it is from its sun), and that goes along with it once it is near.
 */
export function standOnWay(state: StarState, visit: Visit, camera: Vec, target: Vec, distance: number): void {
  const way = visit.way as WorldWay;
  const system = state.systems[visit.system], planet = system.planets[visit.planet];
  const sun = sunOf(state, visit);
  const out = Math.max(1e-9, Math.hypot(target.x - sun.x, target.y - sun.y, target.z - sun.z));
  const far = smooth(0.35, 1.8, distance / out);
  if (far <= 0) {
    placeOnOrbit(planet, orbitTime(state, visit.system), way.place);
    return;
  }
  stretched(state, system, planet, sun.x, sun.y, sun.z, way.place, NO_MOON, was);
  let [x, y, z] = [(was.x - target.x) * far, (was.y - target.y) * far, (was.z - target.z) * far];
  const most = 0.8 * distance, gone = Math.hypot(x, y, z);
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
