/* OMEGA, THE CAMERA ON A VISIT: turning, zooming and following a system, a planet or the heart. (Cut from `sim.ts`, 2026-12-22; which file for what: docs/omega-files.md.) */
import type { EngineEnv } from '../engine';
import type { Values } from '../knobs';
import { AIR, TILT, airDistance, descentOf } from './air';
import { sunk } from './grand';
import { GROUND } from './ground';
import { darkOf } from './hole-far';
import { gasDistance, gasGrows, gasPace, goesIn } from './gas/live';
import { NO_DECK, deckEase, deckOf } from './giants';
import { CAMERA_FROM, cameraFromOrbit, notchOf } from './terrain';
import { aimOf, pitchOf, roadPitch, rollOf, settled } from './portrait';
import { GLIDES, HEARD, MOST_ZOOM, ROAD_EASE, ROLL_PACE, softly, springStep } from './zoomfx';
import { EVEN_WHEEL, glide, glideEnds, glideFlies, glidePace, glideSeen, glideTakes, handedPace } from '../even-wheel';
import { type Camera, NEAR_PLANE, type Vec, aimCamera, placeOnOrbit } from './universe';
import { DAY_ASIDE, keepDay, letEyeGo } from './flights';
import { isBanded } from './edits';
import { SKYLINE, SKY_FROM, ZOOM_SYSTEM, bareSpot, grandly, outerStep, radiusOf, skylineZoom, visitDistance } from './framing';
import { type Pose, type StarState, type Visit, num, orbitTime, skyNow } from './state';
import {
  TERRAIN_FLOOR, angleOf, newBasis, placeFromTerrain, planetTurn, slowing, sunOver, terrainCanFollow, terrainStep, toPlanet,
} from './step-ground';
import { rideOrbit } from './storms';
import { inGulf } from './long-roll';
import { nearly } from './near-ways';
import { pickerHas } from './picker';
import { flyFromWorld, flyToWorld, standOnWay, turnOnWay, wayTurns } from './world-way';
import {
  NEAR_LEAST, NO_MOON, PITCH_MOST_CLOSE, PITCH_MOST_ORBIT, aimAt, aimExactly, ease, face, facingFrame, galaxyCamera, orbitAt, projectNear,
  rulerAt, stretched, tipPitch, turnToward, visitAt, visitTarget,
} from './whereabouts';

/** How much of its way the last step brought the flight on. */
let came = 0;
/** INTO A GAS WORLD: how much nearer this picture may bring the world one flies to, while the flight waits for its air (`gasGrows`; null: as ever). */
let grows: ReturnType<typeof gasGrows> = null;
/** How many cells the world one flies to is across its radius, from where the last picture was seen. */
function cellsOf(state: StarState, visit: Visit, values: Values): number {
  const { camera } = state, at = visitTarget(state, visit, visitAt);
  return (Math.max(state.w, state.h) * 0.55 * radiusOf(state, visit, values)) / Math.max(1e-9, Math.hypot(at.x - camera.x, at.y - camera.y, at.z - camera.z));
}
/** One step of a visit: the flight there, then the orbit round what it looks at, turned by a drag (`dx`, `dy`) or by itself. */
export function visitStep(state: StarState, values: Values, env: EngineEnv, dx: number, dy: number): void {
  const visit = state.visit as Visit;
  const { camera } = state;
  const drawn = visit.carrying === true ? { ...camera } : null;
  // TERRAIN H2: below CAMERA_FROM the terrain camera holds the view, until it climbs back out (then the orbit, this frame).
  const under = visit.terrain ?? null;
  if (under !== null && terrainStep(state, visit, under, values, env)) return;
  // (ORBIT TO GROUND: the picture in which the orbit takes over again is from the very side the last one was: its own turning begins with the next.)
  const side = under !== null && visit.carry === true && state.dragX === null ? { yaw: visit.yaw, pitch: visit.pitch, heading: visit.heading, lean: visit.lean } : null;
  // M1: a flight's first frame turns from where the view looked last frame, as every frame after it does (it turned to its
  // body at once: up to 85 degrees in a frame).
  if (state.features.omega && visit.looked === undefined && visit.arrive === 0 && Math.hypot(camera.fx, camera.fy, camera.fz) > 0.5) {
    visit.looked = [camera.fx, camera.fy, camera.fz];
    visit.behind = true;
  }
  if (visit.level !== undefined) {
    // (NEAR WAYS: only while a roll is still playing out, so at rest nothing turns.)
    if (state.dragX !== null || visit.planet >= 0) delete visit.level;
    else if (Math.abs(Math.log(visit.zoom / visit.shown)) > 0.01) visit.pitch += Math.max(-LEVELS, Math.min(LEVELS, (visit.level - visit.pitch) * 0.02));
  }
  if (state.dragX !== null) {
    // Held (nothing in the hand: that is POWERS, and the drag moves it, not the view): the drag turns the view round it.
    visit.yaw += (dx / Math.max(1, state.w)) * 5;
    // (OMEGA: held and not moved, nothing turns. Come to from over a sun the view may look steeper than a hand may tip it, and a mere press threw it 7 degrees.)
    if (dy !== 0 || !state.features.omega) visit.pitch = tipPitch(visit.pitch, visit.pitch - (dy / Math.max(1, state.h)) * 3.5);
    letEyeGo(visit);
  } else if (wayTurns(visit)) turnOnWay(state, visit, env.still === true);
  else if (visit.aside !== undefined && visit.heading === visit.yaw && visit.lean === visit.pitch) keepDay(state, visit, values);
  else if (state.sb.grab === null) {
    // Nobody holding it: it turns slowly round by itself (faster or the other way with LOOK AROUND).
    visit.yaw += ((0.05 + (num(values, 'spin') / 100) * 0.3) / 60) * deckEase(visit.deck) * (state.turns ?? 1);
    letEyeGo(visit);
  }
  if (side !== null) Object.assign(visit, side);
  // STORMS: the one ridden turns the view over it and brings it down; a drag ends the ride.
  if (state.features.omega && state.storms.ride !== null && visit.planet >= 0) rideOrbit(state.storms, skyNow(state), visit, skylineZoom(state, visit, values), PITCH_MOST_ORBIT, dx !== 0 || dy !== 0);
  // The flight there keeps the clock, not TIME: a slow universe does not make a slow trip.
  // (Motion off, OMEGA: there is no trip, each still picture is of the place gone to.)
  const there = env.still === true && state.features.omega;
  // (INTO A GAS WORLD: slower while its air is still growing, so that nothing goes over into another in sight.)
  came = gasPace(state, goesIn(state, visit.system, visit.planet) ? cellsOf(state, visit, values) : 0) / 60 / visit.seconds;
  grows = gasGrows(state);
  visit.arrive = there ? 1 : Math.min(1, visit.arrive + came);
  if (there) state.outer.slip = 0;
  // OMEGA's road, in a galaxy drawn from outside: no view turns by itself, and what is followed may be kept off the middle.
  const road = state.turn !== undefined && state.portrait !== null;
  // BOUNCE: the zoom drawn follows where the wheel set it going, on a spring (at once under reduced motion). In OMEGA (M1,
  // SCALE-STRETCH section 7): one easing of the zoom's logarithm with no overshoot, as the cosmos's own web follows its wheel,
  // and never more than MOST_ZOOM a frame however hard the wheel is flung (the rest follows on).
  if (state.features.omega) easeZoom(visit, env.still === true, state.portrait === null || visit.planet >= 0 ? 0 : settled(state.outer.p), EVEN_WHEEL.on ? pastHeart(state, visit) : Infinity);
  else springStep(visit, env.still === true);
  const target = visitTarget(state, visit, visitAt);
  camera.focal = Math.max(state.w, state.h) * 0.55;
  const spotNow = bareSpot(state.w, state.h, env.solids);
  const bare = state.aim;
  if (Number.isNaN(bare.x) || visit.arrive < 1 || there) [bare.x, bare.y, bare.r] = [spotNow.x, spotNow.y, spotNow.r];
  else {
    bare.x += (spotNow.x - bare.x) * 0.06;
    bare.y += (spotNow.y - bare.y) * 0.06;
    bare.r += (spotNow.r - bare.r) * 0.06;
  }
  // R12: from outside the view rises over the disc and turns from the sun followed to the galaxy's middle (0, 0, 0).
  const outside = outerStep(state, values);
  if (state.portrait !== null) {
    Object.assign(state.outer.sun, target);
    const left = road ? 1 : 1 - aimOf(outside);
    // (G1: the middle where the frame draws it; in a system's ruler, its g times as far from that sun. The gear off: 0, 0, 0.)
    const f = state.ruler.of >= 0 ? rulerAt(state, state.ruler.of) : null;
    const [mx, my, mz] = f === null ? [0, 0, 0] : [f.x * (1 - state.ruler.g), f.y * (1 - state.ruler.g), f.z * (1 - state.ruler.g)];
    [target.x, target.y, target.z] = [mx + (target.x - mx) * left, my + (target.y - my) * left, mz + (target.z - mz) * left];
  }
  // SKYLINE: never nearer a planet's middle than SKYLINE radii (a bare patch of desk growing would otherwise bring it in).
  const radius = visit.planet >= 0 ? radiusOf(state, visit, values) : 0;
  const plain = visitDistance(state, visit, values, bare.r, visit.shown);
  // INTO THE AIR (DESCENT push 4): nearer than SKYLINE the height over the ground follows the zoom, down to AIR_LOW.
  const into = AIR.on && radius > 0 && goesIn(state, visit.system, visit.planet) ? gasDistance(plain, radius) : null;
  const distance = into !== null ? into.distance : AIR.on && radius > 0 ? airDistance(plain, radius) : Math.max(plain, SKYLINE * radius);
  visit.under = into !== null && visit.arrive >= 1 ? into.height : undefined;
  visit.deck = state.features.omega && GROUND.on && radius > 0 && visit.arrive >= 1 && deckOf(state.systems, visit.system, visit.planet) !== NO_DECK ? distance / radius : undefined;
  // And the view tips to look across the planet as it goes down: the horizon from a third of the way down toward the middle.
  const across = AIR.on && radius > 0 ? 1 - TILT * descentOf(distance / radius) : 1;
  // Nearer than SKY_FROM radii the view tips up as it comes: at SKYLINE the planet's edge lies a third of the way down the
  // bare patch (its middle far below the screen, `limb` cells down from that edge: the true size of a ball seen this close).
  const near = radius > 0 ? Math.min(1, Math.max(0, (SKY_FROM - distance / radius) / (SKY_FROM - SKYLINE))) : 0;
  const limb = near > 0 ? camera.focal / Math.sqrt(Math.max(1e-4, (distance / radius) ** 2 - 1)) : 0;
  const high = radius > 0 ? highLeft(state, visit, distance / radius, bare.y - state.h / 2) : bare.y - state.h / 2;
  // THE 7a SWEEP, B3: close up the view tips up past the line to the planet's middle by `tip` (to put that middle `limb` cells
  // under the bare patch, the horizon on the screen). With the orbit dragged round under the planet that asked for more than
  // the pitch's ±1.5: it stopped short, the horizon left the top and the screen was all ground, looking down, the Euler turn
  // swinging near the clamp. So the orbit's pitch is held where the view needs no more than PITCH_MOST_CLOSE.
  if (near > 0) {
    const tip = Math.atan((high + near * (limb - (bare.r / 3) * across)) / camera.focal);
    const kept = visit.lean === visit.pitch;
    // (ORBIT TO GROUND: come up over a pole, steeper than any hand tips it, and rolled in again: the ground's camera takes it in the next moment, so it is left as it is.)
    if (!(visit.pitch > PITCH_MOST_ORBIT && terrainCanFollow(state, visit))) visit.pitch = Math.min(visit.pitch, Math.max(-PITCH_MOST_ORBIT, PITCH_MOST_CLOSE - tip));
    if (kept) visit.lean = visit.pitch;
  }
  // Where the orbit puts the camera: out from the target, against the way it looks.
  if (road && settled(outside) <= 0) visit.turned = 0;
  const pitch = state.portrait === null ? visit.pitch : road ? settling(visit, roadPitch(state.portrait, outside, visit.pitch, state.outer.side, PITCH_MOST_ORBIT, visit.turned ?? 0), there) : pitchOf(state.portrait, outside, visit.pitch, state.outer.side, PITCH_MOST_ORBIT);
  const cos = Math.cos(pitch);
  const fx = Math.sin(visit.yaw) * cos;
  const fy = Math.sin(pitch);
  const fz = Math.cos(visit.yaw) * cos;
  const k = ease(visit.arrive);
  const from = visit.from;
  camera.x = from.x + (target.x - fx * distance - from.x) * k;
  camera.y = from.y + (target.y - fy * distance - from.y) * k;
  camera.z = from.z + (target.z - fz * distance - from.z) * k;
  // (THE HOLE IS FAR: there, to the last digit: the place it set off from may be a million million times as far off as the hole is come to.)
  if (k >= 1 && visit.heart?.truly !== undefined) [camera.x, camera.y, camera.z] = [target.x - fx * distance, target.y - fy * distance, target.z - fz * distance];
  if (k < 1 && state.features.omega) {
    if (visit.heart !== undefined) heartFlight(camera, from, target, fx, fy, fz, distance, visit.arrive);
    else if (visit.planet >= 0 && (nearly('way') || pickerHas('glide')) && !state.rushing) flyToWorld(state, visit, camera, target, [fx, fy, fz], distance);
    else if (visit.left !== undefined && visit.planet < 0 && visit.spot === undefined && pickerHas('glide') && !state.rushing) flyFromWorld(state, visit, camera, target, [fx, fy, fz], distance);
    else if (visit.planet >= 0) roundSun(state, visit, camera, target, fx, fy, fz, distance);
  }
  if (k >= 1 && visit.way !== undefined) standOnWay(state, visit, camera, target, distance);
  // (One held back on its way comes in by that same way to the last: put there as its time was up, it leapt the rest.)
  const held = WAYS.get(visit);
  const landing = k >= 1 && !there && held !== undefined && (held.slowed || held.onward);
  if (landing) roundSun(state, visit, camera, target, fx, fy, fz, distance);
  // (EVEN WHEEL: a roll that ends this flight goes on at its pace.)
  if (EVEN_WHEEL.on && state.features.omega && k < 1 && visit.planet < 0) {
    const [was, now] = [state.lastCamera, camera].map((c) => Math.hypot(c.x - target.x, c.y - target.y, c.z - target.z));
    if (was > 0 && now > 0) glideFlies(visit, Math.log(was / now) * 60, MOST_ZOOM * 60);
  }
  // Turning to face it early in the flight, then looking at it all the way (on arrival that is the orbit's own heading).
  const lx = target.x - camera.x;
  const ly = target.y - camera.y;
  const lz = target.z - camera.z;
  const lookYaw = Math.atan2(lx, lz);
  const lookPitch = Math.atan2(ly, Math.hypot(lx, lz));
  const facing = ease(Math.min(1, visit.arrive / FACED));
  camera.yaw = turnToward(from.yaw, lookYaw, facing);
  camera.pitch = from.pitch + (lookPitch - from.pitch) * facing;
  aimCamera(camera);
  // Then turned a little so what it looks at sits in the bare patch of desk, not behind a window (two small corrections).
  // (What OMEGA's road keeps where it was pointed at is turned to there by `state.turn`, afterwards.)
  const bareward = road ? 1 - keptAt(visit) : 1;
  let [asideX, asideY] = [(bare.x - state.w / 2) * facing * bareward, (high + near * (limb - (bare.r / 3) * across)) * facing * bareward];
  // GRAND: near enough, the hole's top edge is what is looked at (`sunk`).
  if (visit.heart !== undefined && grandly(state)) asideY += sunk(darkOf(visit.heart), Math.hypot(lx, ly, lz), camera.focal, state.h) * facing;
  // R12: the roll at the far end turns the screen about its middle, so it is put where the roll takes it to that patch.
  const roll = state.portrait === null ? 0 : rollOf(state.portrait, outside);
  if (roll !== 0) [asideX, asideY] = [asideX * Math.cos(roll) + asideY * Math.sin(roll), asideY * Math.cos(roll) - asideX * Math.sin(roll)];
  const [wantX, wantY] = [state.w / 2 + asideX, state.h / 2 + asideY];
  // (THE HOLE IS FAR: come right to it, it is nearer than anything is ever placed: a place the same way, one off, is looked at instead.)
  const off = visit.heart?.truly === undefined ? 0 : Math.hypot(lx, ly, lz);
  const at = off > 0 ? { x: camera.x + lx / off, y: camera.y + ly / off, z: camera.z + lz / off } : target;
  // (ORBIT TO GROUND: 1.5, but for one come up from the ground right over a pole: straight at the ball there too.)
  const steepest = visit.planet >= 0 && k >= 1 ? Math.max(1.5, Math.abs(visit.pitch)) : 1.5;
  for (let n = 0; n < 2 && facing > 0; n += 1) {
    projectNear(camera, at.x, at.y, at.z, state.w, state.h, aimAt);
    if (aimAt.depth <= NEAR_LEAST) break;
    camera.yaw += Math.atan((aimAt.sx - wantX) / camera.focal);
    camera.pitch = Math.max(-steepest, Math.min(steepest, camera.pitch - Math.atan((aimAt.sy - wantY) / camera.focal)));
    aimCamera(camera);
  }
  // Close up beside a window (SKYLINE and the air: the planet's middle far below a narrow bare patch at the side) the two fall
  // short, since a turn sideways while looking steeply up moves it less than it says: the horizon missed the screen and the
  // whole sky was the planet's face (DESCENT push 4's drive, 2026-12-04). There (close up only: farther out the two did as
  // they always have) it is turned exactly instead.
  if (facing > 0 && near > 0) {
    projectNear(camera, target.x, target.y, target.z, state.w, state.h, aimAt);
    if (aimAt.depth > NEAR_LEAST && (Math.abs(aimAt.sx - wantX) >= 0.5 || Math.abs(aimAt.sy - wantY) >= 0.5)) aimExactly(camera, target, wantX, wantY, state.w, state.h);
  }
  // M1 (SCALE-STRETCH): in OMEGA a flight's view turns no more than MOST_TURN a frame, and once there it eases on till it has
  // caught up. Passing the planet it flew to close by, sideways, it swung 72 degrees in a frame and the corrections made 104.
  // Held still (less motion asked for), it is there at once, as the zoom is.
  if (state.features.omega) {
    const was = visit.looked;
    if (env.still === true) visit.behind = false;
    else if (k < 1 || landing || visit.behind === true) visit.behind = was !== undefined && mostTurn(camera, was[0], was[1], was[2]);
    visit.looked = [camera.fx, camera.fy, camera.fz];
  }
  // TERRAIN H2, THE HAND-OVER: the first frame nearer than CAMERA_FROM radii, the terrain camera takes the view from here, from
  // just where the orbit put it (this frame drawn through it already).
  // (ORBIT TO GROUND: and once the view has come round. Rolled in while it still turned after the world, no faster than a flight's may, all that was left of that turn was made in
  // the one picture in which the ground's camera took over: up to 93 degrees.)
  if (radius > 0 && distance / radius < CAMERA_FROM && terrainCanFollow(state, visit) && !(visit.behind === true && visit.arrive >= 1)) {
    // (Rolled back in while the view still turned upright from the last time: from how it is drawn.)
    if (drawn !== null) for (const k of ['rx', 'ry', 'rz', 'ux', 'uy', 'uz', 'fx', 'fy', 'fz'] as const) camera[k] = drawn[k];
    handOver(state, visit, target, radius, distance, [bare.y - state.h / 2 - high, high + near * (limb - (bare.r / 3) * across)]);
  } else if (radius > 0 && distance / radius < CAMERA_FROM) WAITED.add(visit);
  // How fast the camera moves, for the dust and the streaks (G1: in the galaxy's numbers, whichever ruler the camera is in).
  state.velocity = (Math.hypot(camera.x - state.lastCamera.x, camera.y - state.lastCamera.y, camera.z - state.lastCamera.z) * 60) / state.ruler.g;
}

/**
 * The pitch on OMEGA's road, as it comes back to the far end's: no faster than a flight's view turns. Picked close to the far end and then dragged, all of that way back was
 * squeezed into the last hundredths of the road: 45 degrees in three pictures, and the web took over in the middle of it (ROLL JUMP, 2026-12-24). A hand's own turn is as it was.
 */
function settling(visit: Visit, want: number, still: boolean): number {
  const was = SETTLES.get(visit);
  const own = was === undefined || still || visit.arrive < 1 || visit.pitch !== was.own || visit.turned !== was.turned;
  const squeezed = (visit.turned ?? 0) > 0 && !own && Math.abs(want - was.at) > MOST_TURN;
  const at = squeezed ? was.at + Math.sign(want - was.at) * MOST_TURN : want;
  SETTLES.set(visit, { at, own: visit.pitch, turned: visit.turned, late: squeezed });
  return at;
}
const SETTLES = new WeakMap<Visit, { at: number; own: number; turned: number | undefined; late: boolean }>();
/** Whether it was held back so in the last picture: the web waits for it (`dive.ts`). */
export const stillSettling = (visit: Visit): boolean => SETTLES.get(visit)?.late === true;

/** NEAR WAYS: how fast the view comes level in the gulf, at the most (radians a step). */
const LEVELS = 0.006;
/** M1: the most a flight's view turns in a frame (the scale check holds every frame to 10 degrees). */
const MOST_TURN = (2.4 * Math.PI) / 180;
/** Turns the camera back toward the way it looked last frame so it has turned at most MOST_TURN; true when it was held. */
function mostTurn(camera: Camera, lastFx: number, lastFy: number, lastFz: number): boolean {
  const angle = Math.acos(Math.max(-1, Math.min(1, camera.fx * lastFx + camera.fy * lastFy + camera.fz * lastFz)));
  if (!(angle > MOST_TURN)) return false;
  // (Turned right round: held where it looked, till the next frame says which way.)
  if (Math.sin(angle) < 1e-6) {
    camera.yaw = Math.atan2(lastFx, lastFz);
    camera.pitch = Math.asin(Math.max(-1, Math.min(1, lastFy)));
    aimCamera(camera);
    return true;
  }
  // Along the great circle from the last facing toward this one, MOST_TURN of the way.
  const [a, b] = [Math.sin(angle - MOST_TURN) / Math.sin(angle), Math.sin(MOST_TURN) / Math.sin(angle)];
  const [x, y, z] = [lastFx * a + camera.fx * b, lastFy * a + camera.fy * b, lastFz * a + camera.fz * b];
  camera.yaw = Math.atan2(x, z);
  camera.pitch = Math.asin(Math.max(-1, Math.min(1, y / Math.hypot(x, y, z))));
  aimCamera(camera);
  return true;
}

/** The most the zoom drawn moves in a frame in one of the near ways' long rolls (else `MOST_ZOOM`). */
const CALM = 0.04;
/** Under this height over a gas world's clouds (radii) a roll sets off softly. */
const SOFT_UNDER = 0.04;
/**
 * EVEN WHEEL: flung on past a galaxy's middle to something beyond it, its many rolls lie ahead yet, short ones beside the middle and long ones after (`stepOf` in `cyclical/road.ts`): one pace over all of them would go by the middle in a picture.
 * So no step brings the middle nearer by more than HEART_STEP: how many times nearer the middle is than what is followed.
 */
const HEART_STEP = 0.09;
function pastHeart(state: StarState, visit: Visit): number {
  if (state.portrait === null || visit.planet >= 0 || visit.heart !== undefined) return Infinity;
  const at = galaxyCamera(state), to = visitTarget(state, visit, visitAt), c = state.camera;
  return Math.hypot(at.x, at.y, at.z) / Math.max(1e-9, Math.hypot(to.x - c.x, to.y - c.y, to.z - c.z) / state.ruler.g);
}
/** `out`: how far the view has settled to the galaxy's far end, 0 to 1: the pace goes to the web's with it (`ROLL_PACE`). */
function easeZoom(visit: Visit, still: boolean, out: number, slow = Infinity): void {
  const last = visit.swing / 60;
  visit.swing = 0;
  if (still || !(visit.shown > 0)) {
    visit.shown = visit.zoom;
    visit.heard = undefined;
    return;
  }
  // (INTO A GAS WORLD, near its clouds: the view goes after what the wheel said `HEARD` steps ago, so where it will be is known by the time a picture of it is made.)
  if (visit.under !== undefined && visit.under < SOFT_UNDER) (visit.heard ??= new Array<number>(HEARD).fill(visit.zoom)).push(visit.zoom);
  else visit.heard = undefined;
  const goal = Math.log(visit.heard?.shift() ?? visit.zoom);
  const now = Math.log(visit.shown);
  const was = now - goal;
  const next = Math.abs(was) > 1e-4 ? goal + was * (1 - ROAD_EASE) : goal;
  // (NEAR WAYS: a roll that carries farther sets off no faster than a short one: by its first pictures alone a sun close by was flung out of the view.)
  const long = nearly('long') && visit.heart === undefined && visit.spot === undefined && (visit.planet >= 0 ? visit.way !== undefined && visit.shown > 5 * (visit.first ?? 1) : inGulf(visit.shown));
  const top = long ? CALM : MOST_ZOOM;
  const most = top + (ROLL_PACE - top) * out;
  // (EVEN WHEEL: by the one law, where the wheel sent it; it sets off softly by itself.)
  const soft = visit.under !== undefined && visit.under < SOFT_UNDER;
  const by = EVEN_WHEEL.on ? glide(visit, 'near', -now, -goal, Math.min(most, HEART_STEP * slow, soft ? GLIDES : Infinity) * 60) : null;
  let step = by === null ? Math.max(-most, Math.min(most, next - now)) : -by - now;
  // (INTO A GAS WORLD, near its clouds.)
  if (visit.under !== undefined) {
    if (soft && by === null) step = softly(step, last);
    visit.swing = step * 60;
  }
  visit.shown = by !== -goal ? Math.exp(now + step) : visit.heard === undefined ? visit.zoom : Math.exp(goal);
  if (EVEN_WHEEL.on && by === null) glideSeen(visit, 'near', -now, -Math.log(visit.shown), -goal);
}

/**
 * OMEGA's road: how much of `Visit.off` is kept: all of it out in the pull-back, none once the system fits the bare patch, and none at a planet: it is
 * the planet you look at till you step out to its sun, which takes its cell then (LOOSE ENDS, 2026-12-23: the sun was brought to the cell by the
 * planet's far zoom, so the view swung round to it, by up to 129 degrees in a frame, whenever a flight landed far off or the sun stood behind you).
 */
export function keptAt(visit: Visit): number {
  if (visit.off === undefined || visit.arrive < 1 || visit.planet >= 0) return 0;
  const kept = ease(Math.min(1, Math.max(0, Math.log2(visit.shown) / 2)));
  // (Stepped out from its planet, nearer than that: it goes to its cell at once, not to the middle and then there, and lets go of it coming back in.)
  return visit.held === undefined ? kept : Math.max(kept, ease(Math.min(1, Math.max(0, 1 + Math.log2(visit.shown / visit.held) / 2))));
}

/**
 * TO THE HEART's flight: off at once, and nearer by the same share every moment (so a hole a thousand times as far off as
 * it ends swells all the way, not in the last half second), easing in at the end; round it from the side it set off on.
 */
function heartFlight(camera: Camera, from: Pose, target: Vec, fx: number, fy: number, fz: number, distance: number, arrive: number): void {
  const t = 1 - (1 - arrive) * (1 - arrive);
  const [ax, ay, az] = [from.x - target.x, from.y - target.y, from.z - target.z];
  const start = Math.max(1e-3, Math.hypot(ax, ay, az));
  const [x, y, z] = [(ax / start) * (1 - t) - fx * t, (ay / start) * (1 - t) - fy * t, (az / start) * (1 - t) - fz * t];
  const length = Math.hypot(x, y, z);
  const far = Math.exp(Math.log(start) * (1 - t) + Math.log(distance) * t);
  if (length < 1e-3) return;
  camera.x = target.x + (x / length) * far;
  camera.y = target.y + (y / length) * far;
  camera.z = target.z + (z / length) * far;
}

/**
 * A flight to a planet goes round its sun, never through it or up against it: as TO THE HEART's does round the hole, nearer
 * its sun by the same share every moment (from where it set off to where it ends), turning round it at a steady rate from
 * the side it set off on to the side it ends on. (It was the straight line, pushed out onto a ball round the sun where it
 * came too near: where the line ran close to the sun's middle the push threw the camera across the ball, 11 units and 34
 * degrees in a frame, the sun 34 to 367 cells. Luke, 2026-12-12: "i need the scale to be entirely retained".)
 */
export const drawnAt: Vec = { x: 0, y: 0, z: 0 };
const flownPast: Vec = { x: 0, y: 0, z: 0 };
function roundSun(state: StarState, visit: Visit, camera: Camera, target: Vec, fx: number, fy: number, fz: number, distance: number): void {
  const system = state.systems[visit.system];
  const off = state.sb.off;
  const [sx, sy, sz] = [system.x + off[visit.system * 3] + visit.ox, system.y + off[visit.system * 3 + 1] + visit.oy, system.z + off[visit.system * 3 + 2] + visit.oz];
  const { from } = visit;
  const [ax, ay, az] = [from.x - sx, from.y - sy, from.z - sz];
  const [ex, ey, ez] = [target.x - fx * distance - sx, target.y - fy * distance - sy, target.z - fz * distance - sz];
  const start = Math.hypot(ax, ay, az);
  const end = Math.hypot(ex, ey, ez);
  const kept = WAYS.get(visit);
  if (kept !== undefined && kept.round) return goRound(visit, kept, camera, target, fx, fy, fz, distance);
  if (start < 1e-3 || end < 1e-3) return;
  const [ux, uy, uz] = [ax / start, ay / start, az / start];
  const cos = Math.max(-1, Math.min(1, (ux * ex + uy * ey + uz * ez) / end));
  // The way round: toward where it ends, square to where it set off (any square way when the two are opposite).
  let [px, py, pz] = [ex / end - ux * cos, ey / end - uy * cos, ez / end - uz * cos];
  let side = Math.hypot(px, py, pz);
  if (side < 1e-6) {
    [px, py, pz] = Math.abs(uy) < 0.9 ? [-uz, 0, ux] : [0, uz, -uy];
    side = Math.hypot(px, py, pz);
  }
  const angle = Math.acos(cos);
  const before = kept !== undefined && (kept.slowed || kept.onward) ? kept.arrive : Math.max(0, visit.arrive - came);
  const goal: Vec = { x: ex / end, y: ey / end, z: ez / end };
  let onward = kept !== undefined && kept.onward ? { ...kept.place } : null;
  const at = (a: number, out: Vec): Vec => {
    const k = ease(a);
    const far = Math.exp(Math.log(start) * (1 - k) + Math.log(end) * k);
    if (onward !== null) {
      const done = ease(before);
      roundTo(onward, goal, done >= 1 ? 1 : (k - done) / (1 - done), out);
      [out.x, out.y, out.z] = [sx + out.x * far, sy + out.y * far, sz + out.z * far];
      return out;
    }
    const [c, s] = [Math.cos(angle * k) * far, (Math.sin(angle * k) * far) / side];
    [out.x, out.y, out.z] = [sx + ux * c + px * s, sy + uy * c + py * s, sz + uz * c + pz * s];
    return out;
  };
  // And no frame of it brings the sun or a planet of the system nearer by more than CLOSING: where one would, the flight is
  // held back (to the most it may go) that frame. (The hop past a planet: 4.27 to 3.38 away in a frame.)
  // (Nearer as it is drawn: by its depth along the view (the way the camera looked last frame), for one off to the side grows
  // as its depth closes, passed by; one behind or level with the camera, by how far it is.)
  const time = orbitTime(state, visit.system);
  const [lx, ly, lz] = [camera.fx, camera.fy, camera.fz];
  const nearer = (p: Vec, q: Vec, bx: number, by: number, bz: number): boolean => {
    const [was, now] = [(bx - p.x) * lx + (by - p.y) * ly + (bz - p.z) * lz, (bx - q.x) * lx + (by - q.y) * ly + (bz - q.z) * lz];
    if (was > NEAR_PLANE && now * CLOSING < was) return true;
    return Math.hypot(q.x - bx, q.y - by, q.z - bz) * CLOSING < Math.hypot(p.x - bx, p.y - by, p.z - bz);
  };
  const near = (p: Vec, q: Vec): boolean => {
    if (nearer(p, q, sx, sy, sz)) return false;
    for (const planet of system.planets) {
      placeOnOrbit(planet, time, orbitAt);
      const b = stretched(state, system, planet, sx, sy, sz, orbitAt, NO_MOON, flownPast);
      if (nearer(p, q, b.x, b.y, b.z)) return false;
    }
    return true;
  };
  /** Whether the line to the world would turn, from the last picture's, by more than the view can (`mostTurn`), seen from `q`. */
  const swung = (q: Vec): boolean => {
    if (kept === undefined || before <= FACED) return false;
    const [x, y, z] = [target.x - q.x, target.y - q.y, target.z - q.z];
    return x * kept.look.x + y * kept.look.y + z * kept.look.z < Math.cos(MOST_TURN * 0.95) * Math.hypot(x, y, z);
  };
  // (Set off from right across the sun from where it ends, the way round flips over as the world goes on, by up to 19 degrees in a picture. Then, and from
  // there to its end, it goes on round from where it is: the same way, were the world to stand still.)
  if (kept !== undefined && onward === null && swung(at(before, flownWas))) onward = { ...kept.place };
  // (Carried on with the world as far as it has come to it.)
  if (kept !== undefined && onward !== null) roundWith(onward, kept.goal, goal, ease(before));
  const was = at(before, flownWas);
  // What earlier frames were held back is made up now where it may be (so a flight keeps its time when it can).
  // (But for what a gas world's air is waited for: that was no delay, and at one go it would all be made up in sight.)
  if (grows === null) visit.arrive = Math.min(1, visit.arrive + (owed.get(visit) ?? 0));
  owed.delete(visit);
  if (!near(was, at(visit.arrive, flownNow))) {
    let [lo, hi] = [before, visit.arrive];
    for (let n = 0; n < 14; n += 1) {
      const mid = (lo + hi) / 2;
      if (near(was, at(mid, flownNow))) lo = mid;
      else hi = mid;
    }
    // (A quarter of the frame's way at the least: a flight never stops short of where it goes.)
    const wanted = visit.arrive;
    visit.arrive = Math.max(lo, before + (visit.arrive - before) * 0.25);
    owed.set(visit, wanted - visit.arrive);
  }
  // Nor goes by the world it flies to faster than the view can turn to keep it in the middle (`mostTurn`): it comes in past it, round to its day side, and
  // the last few pictures of a long flight held so much of that way that the world was up to 110 degrees off as it arrived (ROLL JUMP, 2026-12-24).
  let slowed = kept !== undefined && kept.slowed;
  let late = kept?.late ?? 0;
  if (swung(at(visit.arrive, flownNow))) {
    slowed = true;
    late += 1;
    let [lo, hi] = [before, visit.arrive];
    for (let n = 0; n < 14; n += 1) {
      const mid = (lo + hi) / 2;
      if (swung(at(mid, flownNow))) hi = mid;
      else lo = mid;
    }
    // (Straight through its middle no way is slow enough: on by a little all the same, and by more and more: by LATEST all of it.)
    const held = Math.max(lo, before + (visit.arrive - before) * Math.min(1, 2 ** ((6 * late) / LATEST) / 64));
    owed.set(visit, (owed.get(visit) ?? 0) + visit.arrive - held);
    visit.arrive = held;
  }
  at(visit.arrive, camera);
  // (One held so comes no nearer than it ends: from there it goes round the world to its day side, as fast as the view can turn, and is there once it is round.)
  if (kept !== undefined && slowed && Math.hypot(camera.x - target.x, camera.y - target.y, camera.z - target.z) <= distance) return goRound(visit, { ...kept, late }, camera, target, fx, fy, fz, distance);
  const line = (x: number, y: number, z: number): Vec => {
    const l = Math.max(1e-9, Math.hypot(x, y, z));
    return { x: x / l, y: y / l, z: z / l };
  };
  if (visit.arrive >= 1) WAYS.delete(visit);
  else WAYS.set(visit, { arrive: visit.arrive, onward: onward !== null, slowed, round: false, late, away: Math.hypot(target.x - camera.x, target.y - camera.y, target.z - camera.z), place: line(camera.x - sx, camera.y - sy, camera.z - sz), goal, look: line(target.x - camera.x, target.y - camera.y, target.z - camera.z) });
}
/** The last of such a flight: round the world, as near as it ends, to the side it ends on (looking along `fx`, `fy`, `fz`). */
function goRound(visit: Visit, kept: Way, camera: Camera, target: Vec, fx: number, fy: number, fz: number, distance: number): void {
  const to: Vec = { x: fx, y: fy, z: fz };
  const cos = kept.look.x * fx + kept.look.y * fy + kept.look.z * fz;
  const left = Math.acos(Math.max(-1, Math.min(1, cos)));
  const most = MOST_TURN * 0.95;
  const away = Math.max(distance, kept.away / (grows === null ? CLOSING : Math.min(CLOSING, Math.exp(grows.most))));
  const look = roundTo(kept.look, to, left <= most ? 1 : most / left, { x: 0, y: 0, z: 0 });
  [camera.x, camera.y, camera.z] = [target.x - look.x * away, target.y - look.y * away, target.z - look.z * away];
  const late = kept.late + Number(grows === null || !grows.waits);
  visit.arrive = left <= most && away === distance ? 1 : Math.min(visit.arrive, 1 - 1e-6);
  if (visit.arrive < 1 && late >= LATEST) {
    // (A world whose year is short, time run fast, turns its day side away quicker than the view can follow: he is there, on the side he has come to, and
    // `keepDay` brings him on from it at its own pace. It never got there: 50 seconds and more.)
    const day = visit.heading === visit.yaw && visit.lean === visit.pitch;
    Object.assign(visit, { arrive: 1, yaw: Math.atan2(look.x, look.z), pitch: Math.asin(Math.max(-1, Math.min(1, look.y))) });
    if (day) Object.assign(visit, { heading: visit.yaw, lean: visit.pitch });
  }
  if (visit.arrive >= 1) WAYS.delete(visit);
  else WAYS.set(visit, { ...kept, arrive: visit.arrive, slowed: true, round: true, late, away, look });
}
/** The most pictures a flight is held back in all (two seconds). */
const LATEST = 120;
/** Each flight to a planet as the last picture had it: how far along; the camera's side of the sun and the side it ends on, the line to the planet and how far off it is; whether it goes on from where it is, whether it was held back so the view keeps up, whether it is round the world by now, and for how many pictures it has been held. */
type Way = { arrive: number; onward: boolean; slowed: boolean; round: boolean; late: number; away: number; place: Vec; goal: Vec; look: Vec };
const WAYS = new WeakMap<Visit, Way>();
/** `part` of the way round from the line `from` to the line `to`, the short way (lengths 1), into `out`. */
function roundTo(from: Vec, to: Vec, part: number, out: Vec): Vec {
  const cos = Math.max(-1, Math.min(1, from.x * to.x + from.y * to.y + from.z * to.z));
  let [x, y, z] = [to.x - from.x * cos, to.y - from.y * cos, to.z - from.z * cos];
  let side = Math.hypot(x, y, z);
  if (side < 1e-9) {
    if (cos > 0) return Object.assign(out, to);
    [x, y, z] = Math.abs(from.y) < 0.9 ? [-from.z, 0, from.x] : [0, from.z, -from.y];
    side = Math.hypot(x, y, z);
  }
  const angle = Math.atan2(side, cos) * part;
  const [c, s] = [Math.cos(angle), Math.sin(angle) / side];
  [out.x, out.y, out.z] = [from.x * c + x * s, from.y * c + y * s, from.z * c + z * s];
  return out;
}
/** The line `it` turned by `part` of the turn that takes `from` to `to`. */
function roundWith(it: Vec, from: Vec, to: Vec, part: number): void {
  const [x, y, z] = [from.y * to.z - from.z * to.y, from.z * to.x - from.x * to.z, from.x * to.y - from.y * to.x];
  const side = Math.hypot(x, y, z);
  if (side < 1e-12) return;
  const angle = Math.atan2(side, from.x * to.x + from.y * to.y + from.z * to.z) * part;
  const [c, s] = [Math.cos(angle), Math.sin(angle) / side];
  const along = ((x * it.x + y * it.y + z * it.z) / (side * side)) * (1 - c);
  [it.x, it.y, it.z] = [it.x * c + (y * it.z - z * it.y) * s + x * along, it.y * c + (z * it.x - x * it.z) * s + y * along, it.z * c + (x * it.y - y * it.x) * s + z * along];
}
/** From this share of a flight on it looks at where it goes (`visitStep`). */
const FACED = 0.3;
/** A flight's most closing on any body in a frame: the coordinator's 1.25 on the screen, less a margin for the view's own turn as it goes. */
const CLOSING = 1.2;
const flownWas: Vec = { x: 0, y: 0, z: 0 };
/** How much of its way each flight to a planet was held back by CLOSING, to make up later (a new flight is a new visit). */
const owed = new WeakMap<Visit, number>();
const flownNow: Vec = { x: 0, y: 0, z: 0 };

/**
 * ORBIT TO GROUND: how far over the screen's middle (`off`, the bare patch's, in cells, up is less than 0) the ball still stands `away` radii off. The ground's
 * camera never looks under the ball's middle (`tiltOf`), so where it takes over, that height must be gone: it was dropped in one picture, 15 cells of 270. It goes by
 * how large the ball is in the picture and by nothing else: whoever stops half way stands still there, and the way out is the same backwards. It begins with a
 * ball GROWS times `off` smaller than at the hand-over, so its middle never moves by more than two thirds of what its rim grows. (Under the middle the ground's camera
 * holds it as the orbit had it: nothing to glide. Nor on a world that camera doesn't take.)
 */
function highLeft(state: StarState, visit: Visit, away: number, off: number): number {
  if (!(off < 0) || !state.features.terrain || visit.planet < 0 || isBanded(state.systems[visit.system].planets[visit.planet]) || deckOf(state.systems, visit.system, visit.planet) !== NO_DECK) return off;
  const rim = (at: number): number => state.camera.focal / Math.sqrt(Math.max(1e-4, at * at - 1));
  const last = rim(CAMERA_FROM);
  const left = Math.min(1, Math.max(0, (last - rim(away)) / Math.min(last, GROWS * -off)));
  return off * left * left * (3 - 2 * left);
}
const GROWS = 2.25;
/** Those nearer than CAMERA_FROM whose ground isn't made yet, or whose view still comes round: the orbit still has them. */
const WAITED = new WeakSet<Visit>();

/** H2: the terrain camera made from the orbit camera as it is now, and this frame's pose put through it. `glided`: the cells the ball was let down on the way in (`highLeft`); `stands`: how far under the screen's middle the orbit has it now. */
function handOver(state: StarState, visit: Visit, target: Vec, radius: number, distance: number, [glided, stands]: readonly [number, number]): void {
  const { camera } = state;
  facingFrame(camera, target.x, target.y, target.z);
  const held = { ...face };
  const m = planetTurn(held, state, visit.system, visit.planet);
  const out = [camera.x - target.x, camera.y - target.y, camera.z - target.z];
  const length = Math.hypot(out[0], out[1], out[2]) || 1;
  const dir = toPlanet(m, out[0] / length, out[1] / length, out[2] / length);
  const up = toPlanet(m, camera.ux, camera.uy, camera.uz);
  const c = cameraFromOrbit(dir, up, distance / radius, TERRAIN_FLOOR);
  c.fovHalf = Math.atan(state.h / 2 / Math.max(1, camera.focal));
  // (EVEN WHEEL: what was still to be rolled is so many rolls lower, and the eye goes on as fast as it came. Only what the wheel sent there: a storm's ride comes down by itself, as ever.)
  if (EVEN_WHEEL.on && state.features.omega && glideEnds(visit) !== null && visit.shown > visit.zoom * 1.0001) {
    glideTakes(c, 'ground', -c.lh, handedPace(glidePace(visit) / Math.log(1.25), (glidePace(visit) * distance) / (distance - radius) / notchOf(c)) * notchOf(c), notchOf(c));
    c.lhAim = Math.max(Math.log(c.floor), c.lh - (Math.log(visit.shown / visit.zoom) / Math.log(1.25)) * notchOf(c));
  }
  visit.eye = undefined;
  visit.terrain = { c, system: visit.system, planet: visit.planet, face: held, basis: newBasis(), sky: newBasis(), turning: false, lastX: 0, lastY: 0, sun: null, late: 0, ...slowing(held, state, visit.system, visit.planet) };
  if (visit.aside !== undefined) {
    visit.terrain.sun = sunOver(state, visit.terrain);
    visit.terrain.late = Math.max(0, angleOf(c.g, visit.terrain.sun) - DAY_ASIDE);
  }
  // The orbit looks a little above the middle as it nears SKYLINE (its tip): that much more of the user's own tilt, so the
  // first frame looks just where the orbit's last did (TERRAIN's camera starts looking at the middle).
  const [f0x, f0y, f0z] = [camera.fx, camera.fy, camera.fz];
  placeFromTerrain(state, visit, visit.terrain, target, radius);
  const tip = Math.atan2(f0x * camera.ux + f0y * camera.uy + f0z * camera.uz, f0x * camera.fx + f0y * camera.fy + f0z * camera.fz);
  // (ORBIT TO GROUND: and what the orbit let go of on the way in, it keeps as its tilt all the same: low down the land lies in the picture where it always did. High
  // up that tilt is under the ball's middle and does nothing. One whose ground came late is nearer than that already: there it is come to gently.)
  c.userAim = c.user + tip + Math.atan((stands + glided) / camera.focal) - Math.atan(stands / camera.focal);
  c.user = WAITED.delete(visit) ? c.user + tip : c.userAim;
  placeFromTerrain(state, visit, visit.terrain, target, radius);
}
