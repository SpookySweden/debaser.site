/* OMEGA, THE CAMERA NEAR THE GROUND: the terrain's camera, its hand-over from the orbit's, and a world's day as you come down. (Cut from `sim.ts`, 2026-12-22; which file for what: docs/omega-files.md.) */
import type { EngineEnv } from '../engine';
import type { Values } from '../knobs';
import { isBanded } from './edits';
import { planetFrame, turnBody } from './turns';
import {
  CAMERA_FROM, type CameraBasis, awayOf, cameraBasis, cameraDrag, cameraLetGo, cameraSettle, cameraStep, cameraTurn, notchOf, terrainWorld, timeEase, worldBasis,
} from './terrain';
import { type Vec, placeOnOrbit } from './universe';
import { DAY_ASIDE, sunward } from './flights';
import { EVEN_WHEEL, glide, glidePace, glideSeen, glideTakes, handedPace } from '../even-wheel';
import { bareSpot, planetMost, radiusOf, visitDistance } from './framing';
import { nearly } from './near-ways';
import { PLANET_SPIN, type StarState, type TerrainView, type Visit, dayTime, orbitTime, skyNow, timeStands } from './state';
import { rideGround } from './storms';
import { ONE_TIME } from './world-pace';
import { ease, sizeOf, visitAt, visitTarget } from './whereabouts';

/** As low as the camera goes, sunrise to sunrise takes this long (seconds; coordinator-1211: "in about ten minutes ... on every planet"). */
const GROUND_DAY = 600; /* REAL D9 */
/**
 * How long a world's day is with time at its own pace (`day`, seconds), and the power (`slowing`) TERRAIN's ease is raised to over one planet, so that at the bottom its day takes GROUND_DAY: its day at full
 * speed is the sun's round of its sky (its own turning with its year's taken off or added), or the stars' if that is
 * quicker. Never slower than TERRAIN's own ease.
 */
export function slowing(face: TerrainView['face'], state: StarState, k: number, p: number): { slowing: number; day: number } {
  // (ONE TIME: nothing is slowed, so nothing asks.)
  if (ONE_TIME.on && state.features.omega) return { slowing: 0, day: Infinity };
  const planet = state.systems[k].planets[p];
  // TURNS (T6): its own turning, signed, and its own day at the floor: GROUND_DAY for a world of the middle day of its kind,
  // longer for a slower one (to 2.5 times), shorter for a faster (to half).
  const body = turnBody(state.systems, k, p);
  const rate = body === undefined ? PLANET_SPIN : body.locked === true ? planet.n : Math.abs(body.spin);
  const [x0, ax, , y0, ay, , z0, az] = [...planetTurn(face, state, k, p)];
  const [x1, , , y1, , , z1] = planetTurn(face, state, k, p, 0.5 / Math.max(1e-4, rate));
  const turning = Math.sign(ax * (y0 * z1 - z0 * y1) + ay * (z0 * x1 - x0 * z1) + az * (x0 * y1 - y0 * x1)) * rate;
  const year = Math.sign(ax * (planet.py * planet.qz - planet.pz * planet.qy) + ay * (planet.pz * planet.qx - planet.px * planet.qz) + az * (planet.px * planet.qy - planet.py * planet.qx)) * planet.n;
  const day = (Math.PI * 2) / Math.max(1e-6, Math.abs(turning - year));
  const middle = (Math.PI * 2) / (body?.kind === 'gas' ? GAS_TURN : ROCK_TURN);
  const floor = GROUND_DAY * Math.min(2.5, Math.max(0.5, day / middle));
  return { slowing: Math.min(1, Math.max(0, Math.log(day / floor) / Math.log(timeEase(1 + TERRAIN_FLOOR)))), day };
}
/** TURNS (T6): the middle turning of a gas world and of a rocky one (bodies.ts's ranges), radians a second. */
const GAS_TURN = 0.245;
const ROCK_TURN = 0.09;

/** H4: the lowest the wheel takes the terrain camera, in radii over the ground (TERRAIN's floor until T6's SURFACE). */
export const TERRAIN_FLOOR = 0.003; /* REAL E6 */
/** H3: a SHIFT drag across the screen's half-height turns the view this many radians. */
const TERRAIN_TURN = 1.6;
/** H3: one arrow press pans this many screen heights of ground. */
export const TERRAIN_PAN = 0.25;
/** H3: one wheel notch, and one press of the zoom keys (notches). */
export const TERRAIN_NOTCH = 1;
export const TERRAIN_KEY_NOTCHES = 2;

export const newBasis = (): CameraBasis => ({ px: 0, py: 0, pz: 0, rx: 1, ry: 0, rz: 0, dx: 0, dy: 1, dz: 0, fx: 0, fy: 0, fz: 1 });

/**
 * The planet's turn now: its frame into the sky's (row-major 3 x 3), from the held facing frame and its spin and lean as
 * terrainDraw puts them (TERRAIN's globeFrame, the very matrix terrainDraw uses: facing (x right, y down, z away) to the planet's frame, whose transpose is used).
 */
const PLANET_M = new Float64Array(9);
const PLANET_TURN = new Float64Array(9);
export function planetTurn(face: TerrainView['face'], state: StarState, k: number, p: number, ahead = 0): Float64Array {
  // TURNS (T1): the world's own axis, fixed among the stars, and how far it has turned (turns.ts), not the hand-over's lean.
  planetFrame(PLANET_M, 0, state.systems, k, p, dayTime(state, k, ahead), orbitTime(state, k, ahead), face, PLANET_SPIN);
  // The facing frame's axes in the sky: x right, y DOWN, z away.
  const axes = [face.rx, -face.ux, face.fx, face.ry, -face.uy, face.fy, face.rz, -face.uz, face.fz];
  // sky <- facing <- planet: axes * transpose(M).
  for (let r = 0; r < 3; r += 1) for (let c = 0; c < 3; c += 1) PLANET_TURN[r * 3 + c] = axes[r * 3] * PLANET_M[c * 3] + axes[r * 3 + 1] * PLANET_M[c * 3 + 1] + axes[r * 3 + 2] * PLANET_M[c * 3 + 2];
  return PLANET_TURN;
}
/** A sky vector into the planet's frame (the turn's transpose). */
export const toPlanet = (m: ArrayLike<number>, x: number, y: number, z: number): [number, number, number] => [m[0] * x + m[3] * y + m[6] * z, m[1] * x + m[4] * y + m[7] * z, m[2] * x + m[5] * y + m[8] * z];

/** H2's gate: this state's `features.terrain`, a planet followed that the terrain draws (rocky, no bands), arrived at. */
export function terrainCanFollow(state: StarState, visit: Visit): boolean {
  if (!state.features.terrain || visit.planet < 0 || visit.arrive < 1) return false;
  const planet = state.systems[visit.system].planets[visit.planet];
  return planet !== undefined && !isBanded(planet) && terrainWorld(state.terrain, state.systems, visit.system, visit.planet) !== null;
}

/**
 * Near the ground, under TERRAIN's camera, AFTERGLOW and the dotted orbits and rings go: the glow smears the ground as the
 * view moves, the ground hides nearly all the dots, and both cost the frame. Whole from the first of these many radii out,
 * none at the second, fading between.
 */
export const NEAR_GROUND = { from: 1.15, gone: 1.1 };

/** How much of them is left: 1 anywhere but down by the ground under TERRAIN's camera. */
export function nearGround(state: StarState): number {
  const away = terrainAway(state) ?? state.visit?.deck ?? null;
  return away === null ? 1 : Math.min(1, Math.max(0, (away - NEAR_GROUND.gone) / (NEAR_GROUND.from - NEAR_GROUND.gone)));
}

export function terrainAway(state: StarState): number | null {
  const terrain = state.visit?.terrain;
  return terrain === undefined || terrain === null ? null : awayOf(terrain.c);
}

/** Which way the sun is from the planet the terrain camera is over, in the planet's own frame. */
export function sunOver(state: StarState, terrain: TerrainView): [number, number, number] {
  const planet = state.systems[terrain.system].planets[terrain.planet];
  placeOnOrbit(planet, orbitTime(state, terrain.system), sunward);
  const out = -Math.max(1e-6, Math.hypot(sunward.x, sunward.y, sunward.z));
  return toPlanet(planetTurn(terrain.face, state, terrain.system, terrain.planet), sunward.x / out, sunward.y / out, sunward.z / out);
}

/** How fast the terrain camera goes round to the day on the way down, in radians a second. */
const DOWN_TURN = 0.8;
/** The heights (in radii over the ground) the day side is kept above: wholly from the first, not at all under the second. */
const KEEP_DAY = { from: 0.5, gone: 0.04 };
/** NEAR WAYS: kept nearly all the way down, for time is slow by then (`calmed`): let go only where the sun hardly moves any more. */
const KEEP_CALM = { from: 0.1, gone: 0.015 };
/** NEAR WAYS: what one is over slides by so many of one's own heights a second at the most (about a quarter of the view), near the ground. */
const SLIDES = 0.45;
/** NEAR WAYS: ...and by no more than so many while the camera is still on its way round to the day: at DOWN_TURN's whole pace low down, now that the day is kept there too, the ground flew by at eleven. */
const CATCHES = 1.5;
/**
 * NEAR WAYS, NIGHT OVER A WORLD: the most of its own pace that time may have so high over it. By TERRAIN's ease alone it was back at seven tenths of its pace half a radius up, where a day is some ten seconds,
 * while the camera kept to the ground: one was rolled out of day into night from one roll to the next. `high`: over the ground, in radii; faster again the farther off, so it has no say where the orbit takes over.
 */
export const calmed = (high: number, day: number): number => (SLIDES * high * (1 + (high / 0.8) ** 2) * day) / (Math.PI * 2);
/** Taken as no shorter than this (seconds; the quickest worlds have 2.6): with a shorter one `calmed` has a say already where the orbit hands over, and time's pace would step there. */
const LEAST_DAY = 4;
/** How slow time runs under the terrain camera, `away` radii from the world's middle; never slower than on its ground. */
export function groundEase(terrain: TerrainView, away: number): number {
  const own = Math.pow(timeEase(away), terrain.slowing);
  return nearly('way') ? Math.max(Math.pow(timeEase(1 + TERRAIN_FLOOR), terrain.slowing), Math.min(own, calmed(away - 1, Math.max(LEAST_DAY, terrain.day)))) : own;
}

/**
 * OMEGA, a planet arrived at on its day side (`keepDay`): coming down to it, the terrain camera goes on round with the sun
 * while it is high, less and less as it nears the ground, where time is slow: so you land by day. Where the ground takes
 * over by night (a planet near a big sun, `toDaySide`; one that goes round its sun faster than `keepDay` turns), the way back
 * to day is made on the way down. Let go by a hand on it.
 */
function keepOver(state: StarState, visit: Visit, terrain: TerrainView, values: Values): void {
  if (terrain.sun === null) return;
  const c = terrain.c;
  if (c.held !== null || terrain.turning) {
    terrain.sun = null;
    return;
  }
  const was = terrain.sun;
  const sun = (terrain.sun = sunOver(state, terrain));
  // (ONE TIME: time isn't slow down there, so the day is let go of as it was before `calmed`.)
  const keep = nearly('way') && !(ONE_TIME.on && state.features.omega) ? KEEP_CALM : KEEP_DAY;
  const high = Math.min(1, Math.max(0, (Math.log(awayOf(c) - 1) - Math.log(keep.gone)) / Math.log(keep.from / keep.gone)));
  const held = ease(high);
  const went = angleOf(was, sun);
  turnFrom(c, was, sun, went * held);
  terrain.late += went * (1 - held);
  if (terrain.late <= 0 || held <= 0) return;
  // Never up against the sun: as far round as keeps the camera clear of it.
  const out = Math.hypot(sunward.x, sunward.y, sunward.z);
  const distance = awayOf(c) * radiusOf(state, visit, values);
  const clear = state.systems[terrain.system].radius * sizeOf(state, values) * 1.6;
  let least = DAY_ASIDE;
  while (least < 1.35 && Math.hypot(Math.cos(least) * out - distance, Math.sin(least) * out) < clear) least += 0.05;
  const pace = nearly('way') ? Math.min(DOWN_TURN, CATCHES * (awayOf(c) - 1)) : DOWN_TURN;
  const round = Math.min(terrain.late, (pace / 60) * held, Math.max(0, angleOf(c.g, sun) - least));
  terrain.late -= round;
  turnFrom(c, c.g, sun, round);
}

/** The angle between two ways. */
export const angleOf = (a: ArrayLike<number>, b: ArrayLike<number>): number => Math.atan2(Math.hypot(a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]), a[0] * b[0] + a[1] * b[1] + a[2] * b[2]);

/** The terrain camera taken round its planet by an angle, the way that goes from one way to another. */
function turnFrom(c: TerrainView['c'], from: ArrayLike<number>, to: ArrayLike<number>, angle: number): void {
  const [x, y, z] = [from[1] * to[2] - from[2] * to[1], from[2] * to[0] - from[0] * to[2], from[0] * to[1] - from[1] * to[0]];
  const across = Math.hypot(x, y, z);
  if (across < 1e-12 || angle === 0) return;
  const [cos, sin] = [Math.cos(angle), Math.sin(angle)];
  for (const v of [c.g, c.t, c.gAim, c.tAim]) {
    const k = ((x * v[0] + y * v[1] + z * v[2]) / across) * (1 - cos);
    const [a, b, d] = [v[0] * cos + ((y * v[2] - z * v[1]) / across) * sin + (x / across) * k, v[1] * cos + ((z * v[0] - x * v[2]) / across) * sin + (y / across) * k, v[2] * cos + ((x * v[1] - y * v[0]) / across) * sin + (z / across) * k];
    [v[0], v[1], v[2]] = [a, b, d];
  }
}

/**
 * With windows open the orbit looks aside, so the planet sits in the bare patch of desk (`state.aim`); TERRAIN's camera always
 * looks at its own middle. So the frame it is drawn through (and the scene camera with it) is turned aside by the same angle,
 * round its own down: the hand-over keeps the planet where the orbit had it (coordinator-1206, (b)). 0 with no windows.
 */
const lookAside = (state: StarState): number => (Number.isNaN(state.aim.x) ? 0 : Math.atan((state.aim.x - state.w / 2) / Math.max(1, state.camera.focal)));
function turnAside(b: CameraBasis, angle: number): void {
  if (angle === 0) return;
  const [c, s] = [Math.cos(angle), Math.sin(angle)];
  const [rx, ry, rz, fx, fy, fz] = [b.rx, b.ry, b.rz, b.fx, b.fy, b.fz];
  [b.rx, b.ry, b.rz] = [rx * c + fx * s, ry * c + fy * s, rz * c + fz * s];
  [b.fx, b.fy, b.fz] = [fx * c - rx * s, fy * c - ry * s, fz * c - rz * s];
}
/** A point on the screen as TERRAIN's own camera (not turned aside) sees it, in half-heights from the middle. */
function terrainUV(state: StarState, x: number, y: number): [number, number] {
  const half = Math.max(1, state.h / 2);
  const f = Math.max(1, state.camera.focal);
  const angle = lookAside(state);
  const [a, b] = [(x - state.w / 2) / f, (y - state.h / 2) / f];
  const z = a * Math.sin(angle) + Math.cos(angle);
  if (angle === 0 || z <= 1e-3) return [(a * f) / half, (b * f) / half];
  return [(((a * Math.cos(angle) - Math.sin(angle)) / z) * f) / half, ((b / z) * f) / half];
}

/** H2: the scene camera (stars, the other bodies, the sun) put where the terrain camera is, turned with the planet. */
export function placeFromTerrain(state: StarState, visit: Visit, terrain: TerrainView, target: Vec, radius: number): void {
  const { camera } = state;
  cameraBasis(terrain.c, terrain.basis);
  turnAside(terrain.basis, lookAside(state));
  const sky = worldBasis(terrain.basis, planetTurn(terrain.face, state, visit.system, visit.planet), terrain.sky);
  camera.x = target.x + sky.px * radius;
  camera.y = target.y + sky.py * radius;
  camera.z = target.z + sky.pz * radius;
  Object.assign(camera, { rx: sky.rx, ry: sky.ry, rz: sky.rz, ux: -sky.dx, uy: -sky.dy, uz: -sky.dz, fx: sky.fx, fy: sky.fy, fz: sky.fz });
  // Its yaw and pitch only for what reads them (a flight back after WIDE starts from them); the roll is in the vectors.
  camera.yaw = Math.atan2(sky.fx, sky.fz);
  camera.pitch = Math.asin(Math.max(-1, Math.min(1, sky.fy)));
}

/**
 * H2 and H3: one step of the terrain camera, the pointer's input first (a press grabs the ground, SHIFT held turns the view;
 * let go, it glides). False once it has climbed back out past CAMERA_FROM: the orbit has its distance and direction back and
 * takes this frame.
 */
export function terrainStep(state: StarState, visit: Visit, terrain: TerrainView, values: Values, env: EngineEnv): boolean {
  const { camera } = state;
  const c = terrain.c;
  if (terrain.system !== visit.system || terrain.planet !== visit.planet || !terrainCanFollow(state, visit)) {
    visit.terrain = null;
    return false;
  }
  camera.focal = Math.max(state.w, state.h) * 0.55;
  // The bare patch glides after the windows as it does for the orbit (the view's look aside goes with it).
  const spotNow = bareSpot(state.w, state.h, env.solids);
  const bare = state.aim;
  const still = env.still === true;
  if (Number.isNaN(bare.x) || still) [bare.x, bare.y, bare.r] = [spotNow.x, spotNow.y, spotNow.r];
  else {
    bare.x += (spotNow.x - bare.x) * 0.06;
    bare.y += (spotNow.y - bare.y) * 0.06;
    bare.r += (spotNow.r - bare.r) * 0.06;
  }
  const fovHalf = Math.atan(state.h / 2 / camera.focal);
  const dt = 1 / 60;
  const pointer = env.pointer;
  const half = Math.max(1, state.h / 2);
  if (pointer !== null && pointer.down && state.sb.grab === null) {
    const [u, v] = terrainUV(state, pointer.x, pointer.y);
    if (terrain.turning) cameraTurn(c, -((pointer.x - terrain.lastX) / half) * TERRAIN_TURN, ((pointer.y - terrain.lastY) / half) * TERRAIN_TURN);
    else if (c.held !== null) cameraDrag(c, u, v, dt);
    terrain.lastX = pointer.x;
    terrain.lastY = pointer.y;
  } else {
    if (c.held !== null) cameraLetGo(c);
    terrain.turning = false;
  }
  // STORMS: the one ridden has the view, so no day's place is kept over the ground.
  if (state.features.omega && state.storms.ride !== null && rideGround(state.storms, skyNow(state), c, c.held !== null || terrain.turning)) terrain.sun = null;
  keepOver(state, visit, terrain, values);
  // (Paused, the slide over the ground waits, and counts its seconds afresh as time runs again; one already begun comes to rest on its springs.)
  if (timeStands(state)) c.idle = 0;
  // (Motion off: where it was going, at once, so one ESC is back in orbit.)
  if (still) cameraSettle(c, fovHalf);
  else cameraStep(c, dt, fovHalf, undefined, EVEN_WHEEL.on && state.features.omega ? lowered(terrain) : null);
  const target = visitTarget(state, visit, visitAt);
  const radius = radiusOf(state, visit, values);
  if (awayOf(c) > CAMERA_FROM - 1e-3) {
    // BACK OUT: the orbit looks at the planet's middle from where the camera is, CAMERA_FROM radii out.
    // (ORBIT TO GROUND: from the side it was drawn from last. The view that carries on looks where it looked in that picture: gone on round the world by a step meanwhile, up to
    // a degree with the ground's own turning, the ball was thrown up to 5 cells aside.)
    const { px: ox, py: oy, pz: oz } = terrain.sky;
    placeFromTerrain(state, visit, terrain, target, radius);
    const length = Math.hypot(ox, oy, oz) || 1;
    visit.yaw = Math.atan2(-ox, -oz);
    // (...and as steep as it stood there, over a pole too: held to what a hand may tip, the place leapt by up to 13 degrees, the ball by 44 cells.)
    visit.pitch = Math.asin(Math.max(-1, Math.min(1, -oy / length)));
    const room = Number.isNaN(state.aim.r) ? Math.min(state.w, state.h) / 2 : state.aim.r;
    const zoom = (CAMERA_FROM * 1.0005 * radius) / Math.max(1e-9, visitDistance(state, visit, values, room, 1));
    visit.zoom = zoom;
    visit.shown = zoom;
    visit.swing = 0;
    // (EVEN WHEEL: the rolls the ground had no way left for are the orbit's, and the eye goes on as fast as it came.)
    if (EVEN_WHEEL.on && (terrain.over ?? 0) > 0) {
      const away = awayOf(c);
      visit.zoom = Math.max(zoom, Math.min(planetMost(state, visit, values), zoom * 1.25 ** (terrain.over ?? 0)));
      const one = Math.log(1.25);
      glideTakes(visit, 'near', -Math.log(zoom), handedPace(glidePace(c) / notchOf(c), (glidePace(c) * (away - 1)) / away / one) * one, one);
    }
    // Back in orbit it goes on being kept to the day side, unless a hand has been on it.
    if (terrain.sun !== null) Object.assign(visit, { heading: visit.yaw, lean: visit.pitch });
    visit.terrain = null;
    // (The orbit holds the world upright, the ground let it lie any way round: the picture turned by up to 175 degrees at once.)
    visit.carry = true;
    return false;
  }
  placeFromTerrain(state, visit, terrain, target, radius);
  state.velocity = (Math.hypot(camera.x - state.lastCamera.x, camera.y - state.lastCamera.y, camera.z - state.lastCamera.z) * 60) / state.ruler.g;
  return true;
}

/** EVEN WHEEL: the height the wheel's one glide has come to, as its logarithm; null: the wheel didn't send it. (Rolled out past where the orbit takes over, it goes for as far as the rolls would have it: `over`.) */
function lowered(terrain: TerrainView): number | null {
  const { c } = terrain, aim = c.lhAim + (terrain.over ?? 0) * notchOf(c);
  const to = glide(c, 'ground', -c.lh, -aim);
  if (to === null) glideSeen(c, 'ground', -c.lh, -c.lh - c.lhVel / 60, -aim);
  return to === null ? null : -to;
}
/** ...and a roll the ground's camera can go no farther out by, kept for the orbit (and one in takes one of those back first: true, it is spent). */
export function rolledOver(terrain: TerrainView, notches: number): boolean {
  const { c } = terrain, over = terrain.over ?? 0;
  if (notches > 0) {
    terrain.over = Math.max(0, over - notches);
    return over >= notches;
  }
  terrain.over = over + Math.max(0, (c.lhAim - notches * notchOf(c) - Math.log(CAMERA_FROM - 1)) / notchOf(c));
  return false;
}

/** H3: the pointer's (u, v) on the terrain camera's screen (half-heights from the middle), the middle without one. */
export const terrainPoint = (state: StarState, env?: EngineEnv): [number, number] => {
  const pointer = env?.pointer ?? null;
  return pointer === null ? [0, 0] : terrainUV(state, pointer.x, pointer.y);
};
