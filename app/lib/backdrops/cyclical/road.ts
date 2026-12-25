import type { Values } from '../knobs';
import { bodyUnder } from '../starfieldplus/hands-picks';
import { darkOf, HOLE_FAR } from '../starfieldplus/hole-far';
import { gone } from '../starfieldplus/loose';
import { farNow } from '../starfieldplus/faraway';
import { gulfRolled } from '../starfieldplus/long-roll';
import { nearly } from '../starfieldplus/near-ways';
import { standingNow, type Stood } from '../starfieldplus/nebula/live';
import { bandNow } from '../starfieldplus/sky-band';
import { SUN_TOLD } from '../starfieldplus/one-light';
import { sunHere } from '../starfieldplus/sun-now';
import { endPitchOf, farEnd, rollCamera, rollOf, settled } from '../starfieldplus/portrait';
import { followedNow, steepOf, wayBack, wayFrom, wayKept } from '../starfieldplus/posts';
import { galaxyCameraOf, heartStep, keptAt, outOf, viewOut, ZOOM_SYSTEM, zoomLeast, zoomMost, type StarState, type Visit } from '../starfieldplus/sim';
import { aimCamera, NEAR_PLANE, newCamera, project, type Camera, type Hole, type Projected, type Vec } from '../starfieldplus/universe';

/**
 * THE ROAD (OMEGA-STRUCTURE's DIVE.md, parts 1 and 2; Luke, 2026-12-11: "you pick a spot and you really feel yourself going to
 * it and becoming surrounded by everything that surrounds it"). Out in a galaxy's pull-back the wheel goes where the pointer
 * is, and what it goes to stays under the pointer:
 *
 * - A roll in picks, in order: a sun drawn within `ROAD.sun` cells of the pointer; near a spot already (`ROAD.near` units), the
 *   sun nearest the pointer, or nearest the spot; else the spot where the pointer's line meets the galaxy's disc. It is held
 *   while the pointer rests (`ROAD.hold`, `ROAD.moved`; the near ways: however long it rests, `stillMeant`).
 * - Picking never moves the camera: what is picked takes the cell it is seen at (`Visit.off`, `Visit.twist`) and the distance it is at. No
 *   flight, so nothing plays by itself, and a roll made while one does stops it where it is.
 * - Going to a star with the galaxy's heart nearer than it, a roll goes as far as one at the heart does (`stepOf`): else the
 *   heart, 800 off, was passed in one picture on the way to a star 2,600 off (SMOOTH ROLLS, 2026-12-22).
 * - One step, in and out (`ROAD.step`); the galaxy's way back to how the web draws it comes back by depth alone (`roadPitch`).
 */
export const ROAD = { step: 1.25, sun: 6, reach: 40, near: 900, hold: 1000, moved: 2, rim: 1.2, heart: 0.08, /** THE HOLE IS FAR: the pointer this near the heart (cells) goes to it; and nearer it than this share of the way to its nearest sun, wherever the pointer is. */ far: 8, within: 0.7, /** THE POSTS: how many times as far as the place gone to, or as near, a sun by the pointer may be. */ beyond: 1.25 };

const seen: Projected = { sx: 0, sy: 0, depth: 0 };
/**
 * `project` for a place in the galaxy's own numbers, however near: there a sun you stand beside is nearer than NEAR_PLANE, where `project` says
 * nothing and leaves the cell of whatever was asked before it (its sun was then sent to the picture's corner on the way out from a world).
 */
function cellOf(camera: Camera, p: Vec, w: number, h: number): Projected {
  const [dx, dy, dz] = [p.x - camera.x, p.y - camera.y, p.z - camera.z];
  seen.depth = dx * camera.fx + dy * camera.fy + dz * camera.fz;
  const scale = camera.focal / Math.max(1e-9, seen.depth);
  seen.sx = w / 2 + (dx * camera.rx + dy * camera.ry + dz * camera.rz) * scale;
  seen.sy = h / 2 - (dx * camera.ux + dy * camera.uy + dz * camera.uz) * scale;
  return seen;
}

/** Whether this galaxy has the road: it can be seen from outside, and the sky is not flying (RUSH). */
const hasRoad = (galaxy: StarState): boolean => galaxy.portrait !== null && !galaxy.rushing;

/** The cell what is followed is kept at, from the bare patch's middle, seen from `away`: each pick's own move of it given back on the way out past where it was picked. */
function offAt(visit: Visit, away: number): { x: number; y: number } {
  let { x, y } = visit.off ?? { x: 0, y: 0 };
  for (const t of visit.trail ?? []) {
    const back = 1 - Math.min(1, t.away / away);
    x -= t.x * back;
    y -= t.y * back;
  }
  return { x, y };
}

/* ---- the camera's turn */

/** Turns the camera's frame by `angle` about the line (x, y, z) (of length 1). */
function turnAbout(camera: Camera, x: number, y: number, z: number, angle: number): void {
  const [c, s] = [Math.cos(angle), Math.sin(angle)];
  const spin = (vx: number, vy: number, vz: number): [number, number, number] => {
    const along = (x * vx + y * vy + z * vz) * (1 - c);
    return [vx * c + (y * vz - z * vy) * s + x * along, vy * c + (z * vx - x * vz) * s + y * along, vz * c + (x * vy - y * vx) * s + z * along];
  };
  [camera.rx, camera.ry, camera.rz] = spin(camera.rx, camera.ry, camera.rz);
  [camera.ux, camera.uy, camera.uz] = spin(camera.ux, camera.uy, camera.uz);
  [camera.fx, camera.fy, camera.fz] = spin(camera.fx, camera.fy, camera.fz);
}

/** Turns the camera's frame the short way, as takes the line `from` to the line `to` (both of length 1). */
function turnFrom(camera: Camera, from: Vec, to: Vec): void {
  const [x, y, z] = [from.y * to.z - from.z * to.y, from.z * to.x - from.x * to.z, from.x * to.y - from.y * to.x];
  const s = Math.hypot(x, y, z);
  if (s > 1e-9) turnAbout(camera, x / s, y / s, z / s, Math.atan2(s, from.x * to.x + from.y * to.y + from.z * to.z));
}

/** The line from the camera through a cell. */
function rayOf(camera: Camera, w: number, h: number, sx: number, sy: number): Vec {
  const a = (sx - w / 2) / camera.focal;
  const b = (h / 2 - sy) / camera.focal;
  const [x, y, z] = [camera.fx + camera.rx * a + camera.ux * b, camera.fy + camera.ry * a + camera.uy * b, camera.fz + camera.rz * a + camera.uz * b];
  const l = Math.hypot(x, y, z);
  return { x: x / l, y: y / l, z: z / l };
}

/** The turn the road gave each galaxy's camera last (a line and an angle), let go gently when the road ends (a flight begins). */
const TURNS = new WeakMap<StarState, { x: number; y: number; z: number; angle: number }>();
/** Motion off: let go at once, for no picture comes between. */
export const letTurnGo = (galaxy: StarState): void => {
  TURNS.delete(galaxy);
  CARRIED.delete(galaxy);
};
const bare = newCamera();
/**
 * G1: the camera in the galaxy's own numbers (`galaxyCameraOf`), for every measure against a galaxy place (a sun, a spot, the
 * ground). Its turn is the camera's own, so turns are made on the camera; the gear off, the camera as it is.
 */
const GALAXY_CAM = newCamera();
const galaxyCam = (galaxy: StarState): Camera => galaxyCameraOf(galaxy, GALAXY_CAM);
/** G1: how much nearer sun `k` is in the galaxy's numbers than in the camera's: G for the sun whose ruler it is in, else 1 (a near test keeps its meaning). */
const nearBy = (galaxy: StarState, k: number): number => (k >= 0 && k === galaxy.ruler.of ? galaxy.ruler.g : 1);

/**
 * THE VIEW CARRIES ON (LOOSE ENDS, 2026-12-23): where something else takes the camera over (`Visit.carry`), it looks where it looked, and turns to
 * where it is to look from there: slowly off, up to CARRY.pace, slowly in. Kept as a turn in the camera's own axes, so a picture that is only
 * to be set upright stays on what it looks at. The rolls go on meanwhile: only the turn takes its time.
 */
const CARRY = { pace: (2 * Math.PI) / 180, least: 40 };
type Frame = Pick<Camera, 'rx' | 'ry' | 'rz' | 'ux' | 'uy' | 'uz' | 'fx' | 'fy' | 'fz'>;
const frameOf = ({ rx, ry, rz, ux, uy, uz, fx, fy, fz }: Camera): Frame => ({ rx, ry, rz, ux, uy, uz, fx, fy, fz });
type Turn = [r: number, u: number, f: number];
/** What is left to turn (about its own line, by its length): `d` at first, going at `v` a step then, gone at step `of`. */
type Left = { d: Turn; v: Turn; n: number; of: number };
const leftAt = ({ d, v, of }: Left, n: number): Turn => {
  const k = Math.min(1, n / of);
  const [a, b] = [1 - k * k * (3 - 2 * k), of * k * (1 - k) * (1 - k)];
  return [d[0] * a + v[0] * b, d[1] * a + v[1] * b, d[2] * a + v[2] * b];
};
/** Each galaxy's view as it was last drawn, what is left to turn, and whether a visit was on. */
const CARRIED = new WeakMap<StarState, { last: Frame; left: Left | null; on: boolean }>();

/** The turn that takes the camera's frame to `to`, in the camera's own axes. */
function turnTo(camera: Camera, to: Frame): { r: number; u: number; f: number; angle: number } {
  const m = (['r', 'u', 'f'] as const).map((a) => (['r', 'u', 'f'] as const).map((b) => camera[`${a}x`] * to[`${b}x`] + camera[`${a}y`] * to[`${b}y`] + camera[`${a}z`] * to[`${b}z`]));
  // (As a quaternion, from its biggest part: right for half a turn too.)
  const q = [1 + m[0][0] + m[1][1] + m[2][2], 1 + m[0][0] - m[1][1] - m[2][2], 1 - m[0][0] + m[1][1] - m[2][2], 1 - m[0][0] - m[1][1] + m[2][2]];
  const [a, b, c] = [m[2][1] - m[1][2], m[0][2] - m[2][0], m[1][0] - m[0][1]];
  const [d, e, g] = [m[0][1] + m[1][0], m[0][2] + m[2][0], m[1][2] + m[2][1]];
  let [w, r, u, f] = [[q[0], a, b, c], [a, q[1], d, e], [b, d, q[2], g], [c, e, g, q[3]]][q.indexOf(Math.max(...q))];
  if (w < 0) [w, r, u, f] = [-w, -r, -u, -f];
  const l = Math.hypot(r, u, f);
  return l < 1e-12 ? { r: 0, u: 0, f: 1, angle: 0 } : { r: r / l, u: u / l, f: f / l, angle: 2 * Math.atan2(l, w) };
}

/** `StarState.turn`: the road's own turn, and what is left of the turn from where the view looked before it changed hands. */
export function turnCamera(galaxy: StarState): void {
  const { camera, visit } = galaxy;
  putOnCell(galaxy);
  const kept = CARRIED.get(galaxy) ?? { last: frameOf(camera), left: null, on: visit !== null };
  // (Left in the middle of a turn, for the open sky: from how it was drawn too.)
  if (visit?.carry === true || (visit === null && kept.on && kept.left !== null)) {
    const { last, left: was } = kept;
    const turn = turnTo(camera, last);
    // (Still turning from the time before: it goes on at the pace it had, told in the new view's axes.)
    let v: Turn = [0, 0, 0];
    if (was !== null) {
      const [now, before] = [leftAt(was, was.n), leftAt(was, was.n - 1)];
      const [r, u, f] = [now[0] - before[0], now[1] - before[1], now[2] - before[2]];
      const [x, y, z] = [last.rx * r + last.ux * u + last.fx * f, last.ry * r + last.uy * u + last.fy * f, last.rz * r + last.uz * u + last.fz * f];
      v = [camera.rx * x + camera.ry * y + camera.rz * z, camera.ux * x + camera.uy * y + camera.uz * z, camera.fx * x + camera.fy * y + camera.fz * z];
    }
    if (visit !== null) delete visit.carry;
    kept.left = turn.angle < 1e-4 && was === null ? null : { d: [turn.r * turn.angle, turn.u * turn.angle, turn.f * turn.angle], v, n: 0, of: Math.max(CARRY.least, (1.5 * turn.angle) / CARRY.pace) };
  } else if ((visit?.terrain ?? null) !== null) kept.left = null;
  const { left } = kept;
  if (left !== null) {
    left.n += 1;
    const [r, u, f] = leftAt(left, left.n);
    const angle = Math.hypot(r, u, f);
    if (left.n >= left.of) kept.left = null;
    else if (angle > 1e-9) turnAbout(camera, (camera.rx * r + camera.ux * u + camera.fx * f) / angle, (camera.ry * r + camera.uy * u + camera.fy * f) / angle, (camera.rz * r + camera.uz * u + camera.fz * f) / angle, angle);
  }
  kept.on = visit !== null;
  if (visit !== null) visit.carrying = kept.left !== null;
  kept.last = frameOf(camera);
  CARRIED.set(galaxy, kept);
}

/** What is followed on the road put where it was pointed at, by the camera's own frame (a yaw and a pitch cannot near straight down). */
function putOnCell(galaxy: StarState): void {
  const { camera, w, h, visit, aim } = galaxy;
  const kept = visit !== null && galaxy.portrait !== null && !galaxy.rushing ? keptAt(visit) : 0;
  const turn = TURNS.get(galaxy);
  if (visit === null || visit.off === undefined || !(kept > 0)) {
    if (turn === undefined) return;
    turn.angle *= 0.9;
    if (Math.abs(turn.angle) < 1e-3) TURNS.delete(galaxy);
    else turnAbout(camera, turn.x, turn.y, turn.z, turn.angle);
    return;
  }
  Object.assign(bare, camera);
  rollCamera(camera, (visit.twist ?? 0) * kept);
  const to = followed(galaxy, visit);
  const at = galaxyCam(galaxy);
  const [dx, dy, dz] = [to.x - at.x, to.y - at.y, to.z - at.z];
  const away = Math.hypot(dx, dy, dz);
  if (!(away > 0)) return;
  const off = offAt(visit, away);
  // From where it is drawn now (through the camera as turned so far) to its spot as `kept` grows: put there at once, the first
  // frame `kept` was above 0 turned the view by as much as the pointer was off it (90 degrees, rolling out from a planet; Luke,
  // 2026-12-12: "i need the scale to be entirely retained"). Behind the camera or level with it (under NEAR_PLANE, as project has it), it has no spot now: as before.
  let [wantX, wantY] = [aim.x + off.x * kept, aim.y + off.y * kept];
  const ahead = dx * camera.fx + dy * camera.fy + dz * camera.fz;
  if (ahead * nearBy(galaxy, galaxy.ruler.of) > NEAR_PLANE) {
    const nowX = w / 2 + ((dx * camera.rx + dy * camera.ry + dz * camera.rz) / ahead) * camera.focal;
    const nowY = h / 2 - ((dx * camera.ux + dy * camera.uy + dz * camera.uz) / ahead) * camera.focal;
    [wantX, wantY] = [nowX + (wantX - nowX) * kept, nowY + (wantY - nowY) * kept];
  }
  turnFrom(camera, rayOf(camera, w, h, wantX, wantY), { x: dx / away, y: dy / away, z: dz / away });
  // The one turn the two make: kept for when the road ends.
  const trace = (['r', 'u', 'f'] as const).reduce((sum, k) => sum + camera[`${k}x`] * bare[`${k}x`] + camera[`${k}y`] * bare[`${k}y`] + camera[`${k}z`] * bare[`${k}z`], 0);
  const angle = Math.acos(Math.max(-1, Math.min(1, (trace - 1) / 2)));
  const axis = { x: 0, y: 0, z: 0 };
  for (const k of ['r', 'u', 'f'] as const) {
    axis.x += bare[`${k}y`] * camera[`${k}z`] - bare[`${k}z`] * camera[`${k}y`];
    axis.y += bare[`${k}z`] * camera[`${k}x`] - bare[`${k}x`] * camera[`${k}z`];
    axis.z += bare[`${k}x`] * camera[`${k}y`] - bare[`${k}y`] * camera[`${k}x`];
  }
  const l = Math.hypot(axis.x, axis.y, axis.z);
  if (l < 1e-9) TURNS.delete(galaxy);
  else TURNS.set(galaxy, { x: axis.x / l, y: axis.y / l, z: axis.z / l, angle });
}

/** THE POSTS, before the galaxy's step: rolled out past where the road took up something else on the way down, what was followed before is taken up again. */
export function roadBack(galaxy: StarState, values: Values): void {
  const { visit } = galaxy;
  if (visit?.low?.was === undefined || visit.planet >= 0 || !hasRoad(galaxy)) return;
  if (wayBack(galaxy, visit, awayFrom(galaxy, followed(galaxy, visit))) !== null) galaxy.outer.slip = galaxy.outer.p - outOf(galaxy, visit, visit.shown, zoomMost(galaxy, visit, values));
}

/* ---- what is followed */

/** The visit the road is on: a sun or a spot's, out in the pull-back. */
export function onRoad(galaxy: StarState): Visit | null {
  const visit = galaxy.visit;
  if (visit === null || visit.planet >= 0 || !hasRoad(galaxy)) return null;
  // (NEAR WAYS: on the way to an empty place it is never at its end: beside a wide system's sun it was before that place was near enough to become a sun, and the wheel stood still there for good.)
  return Math.max(visit.zoom, visit.shown) > ZOOM_SYSTEM || (nearly('way') && visit.spot !== undefined && visit.heart === undefined) ? visit : null;
}

/** A sun's place now (where POWERS pushed it). */
function sunAt(galaxy: StarState, k: number): Vec {
  const system = galaxy.systems[k];
  const { off } = galaxy.sb;
  return { x: system.x + off[k * 3], y: system.y + off[k * 3 + 1], z: system.z + off[k * 3 + 2] };
}

/** How many of the galaxy's suns are out. */
const shownOf = (galaxy: StarState, values: Values): number => Math.min(galaxy.systems.length, Math.round(typeof values.systems === 'number' ? values.systems : galaxy.systems.length));

/** NEAR WAYS: a sun with no light of its own to be seen (not lit yet, gone, or hid whole in the dust it is born in) is none a roll could mean: one rolled on to the very end of the way with nothing in the middle of the picture. */
const UNSEEN = 0.05;
function unseen(galaxy: StarState, k: number): boolean {
  if (!nearly('way')) return false;
  const sun = sunHere(galaxy, k);
  return sun !== null && sun.light * (1 - sun.dust) < UNSEEN;
}
/** The sun drawn nearest a cell, within `reach` cells; -1: none. */
function sunUnder(galaxy: StarState, values: Values, x: number, y: number, reach: number): number {
  const { w, h } = galaxy;
  const camera = galaxyCam(galaxy);
  let best = -1;
  let bestGap = reach;
  const count = shownOf(galaxy, values);
  for (let k = 0; k < count; k += 1) {
    if (gone(galaxy.sb, k) || unseen(galaxy, k)) continue;
    const at = sunAt(galaxy, k);
    cellOf(camera, at, w, h);
    if (seen.depth * nearBy(galaxy, k) < 1) continue;
    const gap = Math.hypot(seen.sx - x, seen.sy - y);
    if (gap <= bestGap) [best, bestGap] = [k, gap];
  }
  return best;
}

/** NEAR WAYS: where a roll goes in the gulf before a sun, alone there; null: it is a roll like any other. */
const longRoll = (visit: Visit, inward: boolean): number | null => (nearly('long') && visit.spot === undefined && visit.heart === undefined ? gulfRolled(visit.zoom, inward) : null);
/** NEAR WAYS: the share of its rays within which a pointer is on the sun ahead; and so near another's cell, and so far from its own, it is that other one that is meant. */
const HELD = { rays: 0.45, other: 2, off: 5 };
/**
 * NEAR WAYS: a hand rolling at the one light ahead keeps to it: its rays are many cells long, and a faint sun some cells off the pointer carried it off. Another is meant only when it is pointed right at, clear of that sun's own cell.
 */
function keepsSun(galaxy: StarState, visit: Visit, values: Values, x: number, y: number): boolean {
  if (!nearly('light') || visit.spot !== undefined || visit.heart !== undefined || bandNow.goal !== visit.system || bandNow.lit < 0.3 || gone(galaxy.sb, visit.system)) return false;
  cellOf(galaxyCam(galaxy), sunAt(galaxy, visit.system), galaxy.w, galaxy.h);
  const gap = Math.hypot(seen.sx - x, seen.sy - y);
  if (!(seen.depth > 0) || gap > Math.max(ROAD.sun, SUN_TOLD.rays * HELD.rays)) return false;
  const other = gap > HELD.off ? sunUnder(galaxy, values, x, y, HELD.other) : -1;
  return other < 0 || other === visit.system;
}
/** NEAR WAYS: how far over the plane's edge one looks at the end of the gulf (radians). */
const LEVEL = 0.05;
/** ...told to the visit, and in a galaxy with the lower path the slant it is given back on the way out. */
function levelOff(galaxy: StarState, visit: Visit): void {
  visit.level = Math.sign(visit.pitch || -1) * LEVEL;
  if (visit.steep !== undefined) return;
  const steep = steepOf(galaxy, visit.pitch, visit.level, awayFrom(galaxy, sunAt(galaxy, visit.system)) / (galaxy.portrait?.radius ?? 1));
  if (steep !== null) visit.steep = steep;
}

/** The sun nearest a place; -1: none is left. (NEAR WAYS: the nearest with light that can be gone to from here, in the view or little outside it; where there is none such, the nearest of all, or one stood still for good.) */
function sunNearest(galaxy: StarState, values: Values, to: Vec): number {
  let best = -1, bestD = Infinity, first = -1, firstD = Infinity;
  const count = shownOf(galaxy, values), picks = nearly('way'), camera = galaxyCam(galaxy);
  for (let k = 0; k < count; k += 1) {
    if (gone(galaxy.sb, k)) continue;
    const at = sunAt(galaxy, k);
    const d = Math.hypot(at.x - to.x, at.y - to.y, at.z - to.z);
    if (d < firstD) [first, firstD] = [k, d];
    if (!picks || d >= bestD || unseen(galaxy, k)) continue;
    cellOf(camera, at, galaxy.w, galaxy.h);
    if (seen.depth * nearBy(galaxy, k) >= 1 && Math.abs(seen.sx - galaxy.w / 2) <= galaxy.w * 1.5 && Math.abs(seen.sy - galaxy.h / 2) <= galaxy.h * 1.5) [best, bestD] = [k, d];
  }
  return best >= 0 ? best : first;
}

/** Where the line through a cell meets the galaxy's disc; its middle, when that is past its rim, behind, or nowhere. */
function spotUnder(galaxy: StarState, x: number, y: number): Vec {
  const { w, h } = galaxy;
  const camera = galaxyCam(galaxy);
  const a = (x - w / 2) / camera.focal;
  const b = (h / 2 - y) / camera.focal;
  const dx = camera.fx + camera.rx * a + camera.ux * b;
  const dy = camera.fy + camera.ry * a + camera.uy * b;
  const dz = camera.fz + camera.rz * a + camera.uz * b;
  const t = Math.abs(dy) < 1e-6 ? -1 : -camera.y / dy;
  const spot = { x: camera.x + dx * t, y: 0, z: camera.z + dz * t };
  const rim = (galaxy.portrait?.radius ?? 0) * ROAD.rim;
  return t > 0 && Math.hypot(spot.x, spot.z) <= rim ? spot : { x: 0, y: 0, z: 0 };
}

/** How far the camera is from what is followed. */
const awayFrom = (galaxy: StarState, to: Vec): number => {
  const at = galaxyCam(galaxy);
  return Math.hypot(to.x - at.x, to.y - at.y, to.z - at.z);
};

/** What a visit follows, when that is a sun or a spot. */
const followed = (galaxy: StarState, visit: Visit): Vec => visit.spot ?? (visit.heart !== undefined ? { x: visit.heart.x, y: visit.heart.y, z: visit.heart.z } : sunAt(galaxy, visit.system));

/**
 * How many times nearer (`way` 1) or farther (-1) one roll goes: `ROAD.step`, but where the galaxy's middle is nearer than what
 * is followed, as many units as a roll at the middle goes (no less than one `ROAD.heart` of the galaxy's radius off it). A roll out
 * undoes the roll in that would have come here. Measured
 * where the rolls so far are going, not where the picture has got to: the same however fast you roll.
 */
function stepOf(galaxy: StarState, visit: Visit, way: 1 | -1): number {
  const { portrait } = galaxy;
  if (portrait === null || visit.heart !== undefined || !(visit.shown > 0)) return ROAD.step;
  const to = followed(galaxy, visit);
  const at = galaxyCam(galaxy);
  const k = visit.zoom / visit.shown;
  let [x, y, z] = [(at.x - to.x) * k, (at.y - to.y) * k, (at.z - to.z) * k];
  const away = Math.hypot(x, y, z);
  // (THE POSTS: on the way down the camera is on no one line: measured on the road's own, the same whichever way one goes, or a roll out were not the roll in.)
  if (visit.low !== undefined) [x, y, z] = [-Math.sin(visit.yaw) * Math.cos(visit.pitch) * away, -Math.sin(visit.pitch) * away, -Math.cos(visit.yaw) * Math.cos(visit.pitch) * away];
  if (!(away > 0)) return ROAD.step;
  /** How far one roll in goes from `e` off what is followed, on the line the camera is on. */
  const unitsAt = (e: number): number => {
    const share = e / away;
    const middle = Math.max(portrait.radius * ROAD.heart, Math.hypot(to.x + x * share, to.y + y * share, to.z + z * share));
    return (1 - 1 / ROAD.step) * Math.min(e, middle);
  };
  if (way > 0) return away / (away - unitsAt(away));
  // Out: to where a roll in would come back here from, so the two are each other's mirror (each round is five times nearer).
  let from = away;
  for (let n = 0; n < 12; n += 1) from = away + unitsAt(from);
  return from / away;
}

/**
 * Follows sun `k`, or the spot given (with `k` the sun nearest it), from just where the camera is: it stays at the cell it is
 * drawn at and as far off as it is. False when it is behind the camera, or out of the picture by more than its own width; but stepped out to
 * from its planet (`from`), wherever it is: it takes the cell the planet remembers for it, or with none the middle, turned to gently (`Visit.carry`).
 */
function follow(galaxy: StarState, visit: Visit, k: number, spot: Vec | undefined, values: Values, from?: Visit, heart?: Hole): boolean {
  const { camera, w, h, portrait } = galaxy;
  if (portrait === null || k < 0) return false;
  const to = heart ?? spot ?? sunAt(galaxy, k);
  const at = galaxyCam(galaxy);
  cellOf(at, to, w, h);
  if (from === undefined && (seen.depth * nearBy(galaxy, spot === undefined && heart === undefined ? k : -1) < (heart === undefined ? 1 : 1e-30) || Math.abs(seen.sx - w / 2) > w * 1.5 || Math.abs(seen.sy - h / 2) > h * 1.5)) return false;
  const { sx, sy } = seen;
  const [lx, ly, lz] = [to.x - at.x, to.y - at.y, to.z - at.z];
  const away = Math.hypot(lx, ly, lz);
  // (What is still to be rolled is so many units, whatever is followed: a star farther off than the last is not rushed at.)
  const left = visit.zoom / visit.shown;
  const asked = left < 1 ? 1 - (1 - left) * Math.min(1, awayFrom(galaxy, followed(galaxy, visit)) / away) : left;
  // What the picks before have moved the cell by as it is seen now; and this one's.
  const off = { x: sx - galaxy.aim.x, y: sy - galaxy.aim.y };
  let trail: NonNullable<Visit['trail']> = [];
  if (visit.off !== undefined && visit.arrive >= 1) {
    const wasAway = Math.max(1e-30, awayFrom(galaxy, followed(galaxy, visit)));
    const was = offAt(visit, wasAway);
    trail = (visit.trail ?? []).map((t) => {
      const left = Math.min(1, t.away / wasAway);
      return { x: t.x * left, y: t.y * left, away: (Math.max(t.away, wasAway) * away) / wasAway };
    });
    trail.push({ x: off.x - was.x, y: off.y - was.y, away });
    trail = trail.filter((t) => Math.hypot(t.x, t.y) > 0.1).slice(-24);
  }
  const before = followedNow(visit);
  const wasZoom = { shown: visit.shown, zoom: visit.zoom };
  visit.system = k;
  visit.planet = -1;
  if (spot === undefined) delete visit.spot;
  else visit.spot = spot;
  if (heart === undefined) delete visit.heart;
  else visit.heart = heart;
  [visit.ox, visit.oy, visit.oz] = [0, 0, 0];
  const was = { pitch: visit.pitch, low: visit.low };
  visit.yaw = Math.atan2(lx, lz);
  visit.pitch = Math.atan2(ly, Math.hypot(lx, lz));
  // How far round the view of it is turned, against one with no turn.
  Object.assign(bare, camera);
  turnFrom(bare, { x: bare.fx, y: bare.fy, z: bare.fz }, { x: lx / away, y: ly / away, z: lz / away });
  const flat = { ...bare, yaw: visit.yaw, pitch: visit.pitch };
  aimCamera(flat);
  const round = Math.atan2(bare.rx * flat.ux + bare.ry * flat.uy + bare.rz * flat.uz, bare.rx * flat.rx + bare.ry * flat.ry + bare.rz * flat.rz) - rollOf(portrait, viewOut(galaxy));
  visit.twist = Math.atan2(Math.sin(round), Math.cos(round));
  visit.arrive = 1;
  visit.swing = 0;
  // The zoom that has it this far off: the far end's is `farEnd` off.
  const far = zoomMost(galaxy, visit, values);
  visit.shown = (far * away) / farEnd(portrait, camera.focal);
  visit.zoom = visit.shown * asked;
  visit.turned = settled(viewOut(galaxy));
  // (THE POSTS: on the way down through the disc its own slant is what it was, and the way out is the way in.)
  wayKept(galaxy, visit, was, visit.pitch, away, to);
  if (before.low !== undefined) wayFrom(galaxy, visit, before, wasZoom, away);
  visit.off = off;
  visit.trail = trail;
  delete visit.held;
  delete visit.steep;
  if (from !== undefined) {
    if (from.off === undefined) for (const it of ['off', 'trail', 'twist'] as const) delete visit[it];
    else Object.assign(visit, { off: from.off, trail: from.trail ?? [], held: visit.shown });
    visit.behind = false;
    visit.carry = true;
  }
  galaxy.outer.slip = galaxy.outer.p - outOf(galaxy, visit, visit.shown, far);
  if (!galaxy.visited.includes(k) && spot === undefined && heart === undefined) galaxy.visited.push(k);
  return true;
}

/** Stopped before the view had come round to what it flew to: that is brought to the middle, gently (`Visit.carry`). */
const TO_COME = {} as Visit;
const COMING = new WeakSet<Visit>();
/** Whether what is followed is still being brought so: the web waits for it (`dive.ts`), or it would take over with the galaxy out of sight. */
export const comingRound = (visit: Visit): boolean => COMING.has(visit) && (visit.carry === true || visit.carrying === true);
/** Whether a place is drawn in the picture, or behind you (`follow` takes nothing up from there). */
function inPicture(galaxy: StarState, k: number, p: Vec): boolean {
  const { w, h } = galaxy;
  cellOf(galaxyCam(galaxy), p, w, h);
  return seen.depth * nearBy(galaxy, k) < 1 || (seen.sx >= 0 && seen.sx <= w && seen.sy >= 0 && seen.sy <= h);
}
/**
 * A flight still playing, stopped where it is (what it was flying to stays what is followed). (Kept where it was drawn it could be a whole picture off the
 * side, and all went round a star nobody saw, the galaxy itself out of sight as the web took over: roads 27 and 36 of check-omega-rolls.)
 */
export function stopFlight(galaxy: StarState, visit: Visit, values: Values, from?: Visit): void {
  if (visit.arrive >= 1 || !hasRoad(galaxy) || visit.planet >= 0) return;
  if (visit.heart?.truly !== undefined) {
    visit.zoom = visit.shown;
    follow(galaxy, visit, visit.system, undefined, values, undefined, visit.heart);
    return;
  }
  const spot = visit.heart === undefined ? visit.spot : followed(galaxy, visit);
  // (Its own zoom, where it was flying to, is let go with it.)
  visit.zoom = visit.shown;
  const comes = from === undefined && !inPicture(galaxy, spot === undefined ? visit.system : -1, spot ?? sunAt(galaxy, visit.system));
  if (follow(galaxy, visit, visit.system, spot, values, comes ? TO_COME : from) && comes) COMING.add(visit);
}

/**
 * THE HOLE IS FAR: the galaxy's heart, when that is what a roll in at the pointer means: it is under it (and no sun nearer it), or one is in the last gulf already,
 * where there is nothing else to go to. (Not straight in from the web: there the pointer is on the galaxy, so on its middle, whatever one came for, and it lands on a sun, as it did.) Followed from just where the camera is, as a sun is, so it stays under the pointer all the way in.
 */
function chooseHeart(galaxy: StarState, visit: Visit, values: Values, x: number, y: number): boolean {
  const heart = galaxy.holes.find((hole) => hole.giant === true);
  const { spot } = visit;
  if (spot !== undefined && spot.x === 0 && spot.y === 0 && spot.z === 0) return false;
  if (heart?.truly === undefined || (typeof values.heart === 'number' && values.heart <= 0)) return false;
  const camera = galaxyCam(galaxy);
  if (visit.heart !== undefined && awayFrom(galaxy, heart) < ROAD.within * heart.truly.gulf) return true;
  cellOf(camera, heart, galaxy.w, galaxy.h);
  const gap = Math.hypot(seen.sx - x, seen.sy - y);
  if (!(seen.depth > 0) || gap > ROAD.far) return false;
  // (A sun there is what is meant only when it stands before the heart: one straight across, beyond it, is on the same cell.)
  const sun = sunUnder(galaxy, values, x, y, Math.min(gap, ROAD.sun));
  if (sun >= 0 && awayFrom(galaxy, sunAt(galaxy, sun)) < awayFrom(galaxy, heart)) return false;
  return visit.heart !== undefined || follow(galaxy, visit, visit.system, undefined, values, undefined, heart);
}

/** The same from beside a sun, with its whole system in view: the pointer brought to the heart (not left there by the roll that came to this sun), and on nothing of the system's. */
function heartFromSun(galaxy: StarState, values: Values, at: { x: number; y: number }): boolean {
  const { visit } = galaxy;
  if (!HOLE_FAR.on || visit === null || visit.planet >= 0 || visit.heart !== undefined || visit.spot !== undefined || visit.arrive < 1 || !hasRoad(galaxy) || Math.min(visit.zoom, visit.shown) < 0.5) return false;
  if (visit.pick !== undefined && Math.hypot(at.x - visit.pick.x, at.y - visit.pick.y) <= ROAD.moved) return false;
  if (bodyUnder(galaxy, at.x, at.y)?.[0] === visit.system) return false;
  return chooseHeart(galaxy, visit, values, at.x, at.y);
}

/**
 * A CLOUD CAN BE MEANT TOO (`on`: off till the owner says yes). With no sun and not the heart under the pointer, the nearest cloud whose round is under it is what a roll in goes to: the point on the pointer's line as far off as its middle, so what you point at stays under the pointer all the way. (Else a cloud was nothing the road knew:
 * nearer than `ROAD.near` to the disc behind it, 5 of its sizes off, the wheel took a sun, and the cloud slid out of the picture.) `round`: so much of its size is its round; `small`: a cloud no wider than the first (cells from its middle to its edge) is followed by its middle, for there one cell is as wide as all of it, one of the second by
 * the point itself; `lands`: so near its middle (its sizes) a star-birth cloud gives you one of its suns; a dark one lets you `through`: from the first on what is followed draws away behind it, by the second all of `past`, so you go on straight and out on its other side.
 */
export const CLOUD_ROAD = { on: false as boolean, round: 0.9, small: [8, 40], lands: 0.4, through: [0.5, 0.1], past: 1.9, /** ...and so far behind its middle you are out, and go on to what lies ahead. */ out: 1.25 };
/** Of which cloud a spot is, and which way you were going to it. */
const SPOTS = new WeakMap<Vec, { cloud: Stood; way: Vec; /** The point in it that was pointed at. */ point: Vec }>();
/** The nearest cloud whose round is under the pointer, and the point in it that is meant. */
function cloudUnder(galaxy: StarState, x: number, y: number): Vec | null {
  if (!CLOUD_ROAD.on) return null;
  const { w, h } = galaxy;
  const camera = galaxyCam(galaxy);
  const way = rayOf(camera, w, h, x, y);
  let spot: Vec | null = null;
  let best = Infinity;
  for (const cloud of standingNow(galaxy)) {
    const [lx, ly, lz] = [cloud.x - camera.x, cloud.y - camera.y, cloud.z - camera.z];
    const off = Math.hypot(lx, ly, lz);
    const along = lx * way.x + ly * way.y + lz * way.z;
    if (off >= best || along <= 0 || off < cloud.size * CLOUD_ROAD.lands || Math.sqrt(Math.max(0, off * off - along * along)) > cloud.size * CLOUD_ROAD.round) continue;
    best = off;
    const t = Math.max(0, Math.min(1, ((camera.focal * cloud.size) / off - CLOUD_ROAD.small[0]) / (CLOUD_ROAD.small[1] - CLOUD_ROAD.small[0])));
    const [dx, dy, dz] = [lx + (way.x * off - lx) * t, ly + (way.y * off - ly) * t, lz + (way.z * off - lz) * t];
    const long = Math.hypot(dx, dy, dz);
    spot = { x: camera.x + dx, y: camera.y + dy, z: camera.z + dz };
    SPOTS.set(spot, { cloud, point: spot, way: { x: dx / long, y: dy / long, z: dz / long } });
  }
  return spot;
}
/** (On its way into a cloud, and the pointer has not moved: that cloud is what is meant, however long he rests between two rolls.) */
const goingToCloud = (visit: Visit): boolean => CLOUD_ROAD.on && visit.spot !== undefined && SPOTS.has(visit.spot);
/** Follows a point in a cloud: it keeps its cell however near you come (`keptAt`), for there is no system there to be brought to the middle. */
function followInto(galaxy: StarState, visit: Visit, values: Values, spot: Vec): boolean {
  if (!follow(galaxy, visit, sunNearest(galaxy, values, spot), spot, values)) return false;
  visit.held = 1e-6;
  return true;
}
/** Out of a dark cloud on its other side: to the next cloud under the pointer, a sun by it, the disc ahead, or whatever sun is nearest the pointer, however far off that is. */
function onward(galaxy: StarState, visit: Visit, values: Values, at: { x: number; y: number } | Projected): void {
  const [x, y] = 'sx' in at ? [at.sx, at.sy] : [at.x, at.y];
  const cloud = cloudUnder(galaxy, x, y);
  if (cloud !== null && followInto(galaxy, visit, values, cloud)) return;
  const by = sunUnder(galaxy, values, x, y, ROAD.reach);
  if (by >= 0 && follow(galaxy, visit, by, undefined, values)) return;
  const spot = spotUnder(galaxy, x, y);
  if (awayFrom(galaxy, spot) >= ROAD.near && follow(galaxy, visit, sunNearest(galaxy, values, spot), spot, values)) return;
  const sun = sunUnder(galaxy, values, x, y, Infinity);
  if (sun >= 0) follow(galaxy, visit, sun, undefined, values);
}
/** Followed into a cloud: on through a dark one. True: that is seen to, and no sun is landed on yet. */
function intoCloud(galaxy: StarState, visit: Visit, values: Values, at: { x: number; y: number } | null): boolean {
  const it = visit.spot === undefined ? undefined : SPOTS.get(visit.spot);
  if (it === undefined || !CLOUD_ROAD.on) return false;
  const { cloud, way, point } = it;
  const camera = galaxyCam(galaxy);
  // (How far it is still to its middle, along the way; less than nothing once that is passed.)
  const left = ((cloud.x - camera.x) * way.x + (cloud.y - camera.y) * way.y + (cloud.z - camera.z) * way.z) / cloud.size;
  if (cloud.making.kind !== 'dark') return left > CLOUD_ROAD.lands;
  const [from, to] = CLOUD_ROAD.through;
  if (left < -CLOUD_ROAD.out) {
    onward(galaxy, visit, values, at ?? cellOf(camera, visit.spot as Vec, galaxy.w, galaxy.h));
    return true;
  }
  const t = Math.max(0, Math.min(1, (from - left) / (from - to)));
  if (t <= 0) return true;
  // (Once in its middle always as far ahead: every roll takes you on as far as the last.)
  const far = Math.max(CLOUD_ROAD.past * (t < 1 ? 0 : 1), left + CLOUD_ROAD.past * t * t * (3 - 2 * t)) * cloud.size;
  // (On the line through the point that was pointed at, till that is next to you; then on the one it is followed on: so nothing on the screen moves.)
  const old = left > 0.15 ? point : (visit.spot as Vec);
  const [dx, dy, dz] = [old.x - camera.x, old.y - camera.y, old.z - camera.z];
  const long = Math.hypot(dx, dy, dz);
  if (far <= long || far <= awayFrom(galaxy, visit.spot as Vec)) return true;
  const spot = { x: camera.x + (dx * far) / long, y: camera.y + (dy * far) / long, z: camera.z + (dz * far) / long };
  SPOTS.set(spot, it);
  followInto(galaxy, visit, values, spot);
  return true;
}

/** What a roll in at the pointer goes to, chosen: nothing moves. */
function choose(galaxy: StarState, visit: Visit, values: Values, x: number, y: number): void {
  if (chooseHeart(galaxy, visit, values, x, y)) return;
  if (keepsSun(galaxy, visit, values, x, y)) return;
  const sun = sunUnder(galaxy, values, x, y, ROAD.sun);
  if (sun >= 0) {
    if (sun !== visit.system || visit.spot !== undefined) follow(galaxy, visit, sun, undefined, values);
    return;
  }
  const cloud = cloudUnder(galaxy, x, y);
  if (cloud !== null) {
    followInto(galaxy, visit, values, cloud);
    return;
  }
  const spot = spotUnder(galaxy, x, y);
  if (awayFrom(galaxy, spot) < ROAD.near && land(galaxy, visit, values, spot, { x, y })) return;
  follow(galaxy, visit, sunNearest(galaxy, values, spot), spot, values);
}

/** In a star-birth cloud what is followed becomes one of ITS suns: of those before you the one nearest the pointer, or the spot. */
function landInCloud(galaxy: StarState, visit: Visit, values: Values, spot: Vec, { cloud }: { cloud: Stood }, at: { x: number; y: number } | null): boolean {
  const camera = galaxyCam(galaxy);
  let [best, least] = [-1, Infinity];
  const count = shownOf(galaxy, values);
  for (let k = 0; k < count; k += 1) {
    if (gone(galaxy.sb, k)) continue;
    const sun = sunAt(galaxy, k);
    if (Math.hypot(sun.x - cloud.x, sun.y - cloud.y, sun.z - cloud.z) > cloud.size) continue;
    cellOf(camera, sun, galaxy.w, galaxy.h);
    if (seen.depth * nearBy(galaxy, k) < 1) continue;
    const gap = at === null ? Math.hypot(sun.x - spot.x, sun.y - spot.y, sun.z - spot.z) : Math.hypot(seen.sx - at.x, seen.sy - at.y);
    if (gap < least) [best, least] = [k, gap];
  }
  return best < 0 ? land(galaxy, visit, values, spot, at) : follow(galaxy, visit, best, undefined, values);
}
/**
 * NEAR WAYS: whether a pointer that has not moved since the last choice still means what it meant then, however long ago: a hand that stopped for a second to look had it all chosen anew, and as the sun followed need not stand under the
 * pointer (`land` reaches 40 cells) it was carried off to the galaxy's middle. Not where that is gone, or has no light left: something else is meant then.
 */
const stillMeant = (galaxy: StarState, visit: Visit): boolean => nearly('way') && (visit.spot !== undefined || visit.heart !== undefined || !(gone(galaxy.sb, visit.system) || unseen(galaxy, visit.system)));

/** Near the spot, what is followed becomes a sun: the one nearest the pointer, or nearest the spot. */
function land(galaxy: StarState, visit: Visit, values: Values, spot: Vec, at: { x: number; y: number } | null): boolean {
  let near = at === null ? -1 : sunUnder(galaxy, values, at.x, at.y, ROAD.reach);
  // (THE POSTS: down in the disc nearly every sun is seen near the horizon, those beyond the heart too: only one about as near as the place gone to is what is meant.)
  if (near >= 0 && visit.low !== undefined && Math.abs(Math.log(awayFrom(galaxy, sunAt(galaxy, near)) / awayFrom(galaxy, spot))) > Math.log(ROAD.beyond)) near = -1;
  const sun = near >= 0 ? near : sunNearest(galaxy, values, spot);
  // (The one still coming to the middle goes on coming.)
  if (sun === visit.system && visit.spot === undefined && visit.off === undefined && comingRound(visit)) return true;
  return follow(galaxy, visit, sun, undefined, values);
}

/**
 * A roll in, out in the pull-back (`at` the pointer; null, the + key, which goes on to what is followed). False when the road
 * is not on: STARFIELDPLUS's own wheel then.
 */
export function roadIn(galaxy: StarState, values: Values, at: { x: number; y: number } | null, now: number): boolean {
  let visit = galaxy.visit;
  if (visit === null || Number.isNaN(galaxy.aim.x)) return false;
  stopFlight(galaxy, visit, values);
  if (at !== null && heartFromSun(galaxy, values, at)) visit.pick = { x: at.x, y: at.y, at: now };
  // (Into a cloud the road goes on however near its middle is: there is no system there to arrive at.)
  visit = onRoad(galaxy) ?? (hasRoad(galaxy) && goingToCloud(visit) && visit.planet < 0 ? visit : null);
  if (visit === null) return false;
  const held = visit.pick;
  if (at !== null && held !== undefined && Math.hypot(at.x - held.x, at.y - held.y) <= ROAD.moved && (now - held.at <= ROAD.hold || goingToCloud(visit) || visit.low !== undefined || stillMeant(galaxy, visit))) held.at = now; // (THE POSTS: on the way down a hand that rests goes on to what it pointed at, however slowly it rolls.)
  else if (at !== null) {
    choose(galaxy, visit, values, at.x, at.y);
    visit.pick = { x: at.x, y: at.y, at: now };
  }
  if (visit.spot !== undefined && awayFrom(galaxy, visit.spot) < ROAD.near && !intoCloud(galaxy, visit, values, at)) {
    const it = CLOUD_ROAD.on ? SPOTS.get(visit.spot) : undefined;
    if (it !== undefined && it.cloud.making.kind !== 'dark') landInCloud(galaxy, visit, values, visit.spot, it, at);
    else land(galaxy, visit, values, visit.spot, at);
  }
  visit.zoom = longRoll(visit, true) ?? Math.max(zoomLeast(galaxy, visit, values), visit.zoom / (heartStep(galaxy, visit) ?? stepOf(galaxy, visit, 1)));
  // (NEAR WAYS: in the gulf the view comes level with the galaxy's plane, a little with each roll: its band stands behind the sun one goes to, not out of sight over one's head.)
  if (nearly('band') && (farNow.along > 0.05 || bandNow.seam > 0.01) && visit.spot === undefined && visit.heart === undefined && visit.low === undefined) levelOff(galaxy, visit);
  // (THE POSTS: not while the lower path has the view (`visit.low`): one rule at a time turns it, and the way back out knows the slant it had.)
  // (...and one on its way to a cloud or through one is not turned by what a roll before it began: what is pointed at stays under the pointer.)
  else if (goingToCloud(visit)) delete visit.level;
  return true;
}

/** A roll out from a sun or a spot: as far as it is asked, past the far end too (the web then: `dive.ts`). False: not the road's. `flying`: a flight goes on. */
export function roadOut(galaxy: StarState, values: Values, flying = false): boolean {
  const visit = galaxy.visit;
  if (visit === null || visit.planet >= 0 || galaxy.rushing || Number.isNaN(galaxy.aim.x)) return false;
  if (!flying) stopFlight(galaxy, visit, values);
  // (At the giant hole, the heart's own notch: `heartStep`.)
  visit.zoom = longRoll(visit, false) ?? Math.min(visit.zoom * (heartStep(galaxy, visit) ?? stepOf(galaxy, visit, -1)), zoomMost(galaxy, visit, values) * Math.pow(ROAD.step, 24));
  return true;
}

/** The galaxy's middle followed, seen as the web draws it: how a dive arrives. */
export function fromWeb(galaxy: StarState): void {
  const { visit, portrait } = galaxy;
  if (visit === null || portrait === null) return;
  visit.spot = { x: 0, y: 0, z: 0 };
  visit.pitch = endPitchOf(portrait, galaxy.outer.side, 1.35);
  visit.turned = 0;
}

/** The galaxy's middle followed from just where the camera is (nothing on the screen moves). False: there is no road to follow it on. */
export function toMiddle(galaxy: StarState, values: Values): boolean {
  const visit = galaxy.visit;
  if (visit === null || visit.planet >= 0 || visit.arrive < 1 || !hasRoad(galaxy) || !follow(galaxy, visit, visit.system, { x: 0, y: 0, z: 0 }, values)) return false;
  visit.trail = [];
  return true;
}

/** How deep in the web's own zoom the galaxy's picture is, the web's deepest `zoom`: past it inside, less past the far end. */
export function webZoom(galaxy: StarState, values: Values, zoom: number): number {
  const { visit, portrait } = galaxy;
  const camera = galaxyCam(galaxy);
  if (portrait !== null) return (zoom * farEnd(portrait, camera.focal)) / Math.max(1, Math.hypot(camera.x, camera.y, camera.z));
  return visit === null ? zoom : (zoom * zoomMost(galaxy, visit, values)) / visit.shown;
}

/** The cell the galaxy's middle is drawn at (the bare patch's middle, when that is behind the camera). */
export function middleCell(galaxy: StarState): { x: number; y: number } {
  project(galaxyCam(galaxy), 0, 0, 0, galaxy.w, galaxy.h, seen);
  if (galaxy.portrait === null || seen.depth < 1) return { x: galaxy.aim.x, y: galaxy.aim.y };
  return { x: seen.sx, y: seen.sy };
}
