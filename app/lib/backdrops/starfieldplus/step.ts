/* OMEGA, ONE STEP OF THE SKY: the clocks, and which of the pieces moves this frame (`stepStars`). (Cut from `sim.ts`, 2026-12-22; which file for what: docs/omega-files.md.) */
import type { EngineEnv } from '../engine';
import type { Values } from '../knobs';
import { FULL_LEVEL, loudness } from './music';
import { skyAir } from './edits';
import { STEPS_A_FRAME_OMEGA, WEATHER, stepSharedWeather, stepWeather } from './climate';
import { deckEase } from './giants';
import { awayOf, keepWorlds, terrainWorld } from './terrain';
import { rollCamera, rollOf } from './portrait';
import { stepMoments } from './moments';
import { type Vec, placeOnOrbit } from './universe';
import { TURNING } from './turns';
import { canVisit, looseBody, settleLoose } from './loose';
import { DWARF, stepSandbox } from './powers';
import { endFlight, flyBack, goTo, leaveVisit } from './flights';
import { SUNS_LIVE } from './sun-now';
import { worldEnded } from './draw-ends';
import { sunIn } from './whereabouts';
import { stepRecord } from './storm-record';
import { stepStorms } from './storms';
import { outerStep, viewOut } from './framing';
import { holdStep } from './hands';
import { CLICK, clickSky, dragStep, panOpen, rememberPicks } from './hands-picks';
import { LOOP, placeCamera } from './new-stars';
import { ALL_ROUND, DRIFT_SWELL, MOST_STARS, type StarState, type Visit, dayTime, num, orbitTime, rushMode, sunTop, timeStands, warpOf, airClock } from './state';
import { fly } from './step-fly';
import { groundEase, terrainAway, terrainCanFollow } from './step-ground';
import { visitStep } from './step-visit';
import { EVERY_SUN, ONE_TIME } from './world-pace';
import { nearEase } from './world-way';
import { galaxyCamera, setGalaxyCamera, syncRuler, visitTarget } from './whereabouts';

/**
 * THE DRIVE'S WINDOW (R1206-09 H2-H4). The local mock-data drive (`scripts/drive-starfieldplus.cjs`, TERRAIN ON OMEGA) leaves
 * `globalThis.__debaserDriveSeen` in the sky's thread, an object this module fills each step for a state with
 * `features.terrain` (how far the terrain camera is, the planet, whether it could take the planet): its only window into the
 * thread. Nothing shipped sets it, so on the served site it is absent and nothing changes.
 */
const DRIVE_SEEN = '__debaserDriveSeen';
const dayAt: Vec = { x: 0, y: 0, z: 0 };
const dayOrbit: Vec = { x: 0, y: 0, z: 0 };
function dayFrom(state: StarState, visit: Visit): number {
  const target = visitTarget(state, visit, dayAt);
  placeOnOrbit(state.systems[visit.system].planets[visit.planet], orbitTime(state, visit.system), dayOrbit);
  const [cx, cy, cz] = [state.camera.x - target.x, state.camera.y - target.y, state.camera.z - target.z];
  const lc = Math.hypot(cx, cy, cz) || 1;
  const ls = Math.hypot(dayOrbit.x, dayOrbit.y, dayOrbit.z) || 1;
  return -(cx * dayOrbit.x + cy * dayOrbit.y + cz * dayOrbit.z) / (lc * ls);
}
function driveSeen(state: StarState): void {
  const seen = (globalThis as Record<string, unknown>)[DRIVE_SEEN];
  if (typeof seen !== 'object' || seen === null || !state.features.terrain) return;
  const visit = state.visit;
  const c = visit?.terrain?.c ?? null;
  Object.assign(seen, {
    away: terrainAway(state),
    planet: visit?.planet ?? -1,
    can: visit !== null && terrainCanFollow(state, visit),
    kind: visit !== null && terrainCanFollow(state, visit) ? (terrainWorld(state.terrain, state.systems, visit.system, visit.planet)?.kind ?? null) : null,
    climbed: visit?.climbed === true,
    camera: c === null ? null : { g: [...c.g], t: [...c.t], lh: c.lh, user: c.user, held: c.held !== null },
    // How much the camera is over the planet's day side (1 under the sun, -1 under midnight): the drive comes down by day.
    day: visit === null || visit.planet < 0 ? null : dayFrom(state, visit),
    // Its air (0: none, so nothing for SKY SOUND to hear there).
    air: visit === null || visit.planet < 0 ? 0 : skyAir(state.systems[visit.system].planets[visit.planet]),
    // SKY SOUND's hearing as it is, before the meters round it to whole percent.
    hear: { near: state.heard.near, wind: state.hear.wind, storm: state.hear.storm, flashes: state.hear.flashes },
    steps: ((seen as { steps?: number }).steps ?? 0) + 1,
  });
}

/** The sky eased toward the loudness of what plays (about a second to follow it), and back to rest when nothing does. */
function breathe(state: StarState, values: Values): void {
  const knob = num(values, 'music') / 100;
  const heard = knob > 0 ? loudness.current() : null;
  const target = heard === null ? 0 : Math.min(1, heard / FULL_LEVEL);
  state.breath += (target - state.breath) * 0.04;
  if (state.breath < 0.002 && target === 0) state.breath = 0;
  state.swell = state.breath * knob;
}

const visitedAt: Vec = { x: 0, y: 0, z: 0 };
/** R7: thrown bodies step at most TIME's own top (3x a sixtieth) whatever the sim's rate. */
const SANDBOX_MOST_STEP = 3 / 60;

/** How slow time runs where the camera is now: TERRAIN's ease, raised to the planet's own power (`slowing`); 1 from the orbit out (ONE TIME: and over any ground). */
function easeNow(state: StarState, values: Values): number {
  const terrain = state.visit?.terrain ?? null;
  // (Over a world with no ground, `giants.ts`: its own slowing, from SKYLINE down.)
  if (ONE_TIME.on && terrain !== null) return 1;
  // (NEAR WAYS' `day`: and by any world, so far that the view can go round with it: `world-way.ts`. The slower of the two: where the ground takes over nothing steps.)
  return Math.min(nearEase(state, values), terrain === null ? deckEase(state.visit?.deck) : groundEase(terrain, awayOf(terrain.c)));
}

/**
 * One step: a sixtieth of a second of the universe's own time, stretched by TIME (and run backwards with BACKWARDS: the planets
 * go back round, what was thrown flies back; your own flight still goes forward).
 */
export function stepStars(state: StarState, values: Values, env: EngineEnv): void {
  driveSeen(state);
  // OMEGA, the same screen in dots of another size (AUTO's last step, or DOT SIZE turned): what is followed keeps its place on it. It is kept
  // in cells, and eased, so the view swung round by 14 degrees and came slowly back.
  const by = env.w / Math.max(1, state.w);
  if (state.features.omega === true && by !== 1 && Math.abs(env.h / Math.max(1, state.h) / by - 1) < 0.02) for (const key of ['x', 'y', 'r'] as const) state.aim[key] *= by;
  state.w = env.w;
  state.h = env.h;
  // (Motion off: one picture, so the ground it stands on is made for it, not over the frames after.)
  if (state.features.terrain) {
    state.terrain.whole = env.still === true;
    // (WORLDS LET GO: the ground of worlds long left, one a picture, once one has arrived and stays in orbit.)
    const v = state.visit;
    keepWorlds(state.terrain, state.systems, v, v === null || (v.arrive >= 1 && !v.terrain && Math.abs(v.zoom / v.shown - 1) < 0.01), state.clock);
  }
  const real = (1 / 60) * num(values, 'time');
  // Near a planet's ground in OMEGA time runs slow (the orbits, the planets' turning and weather, what was thrown).
  const slow = state.features.omega ? easeNow(state, values) : 1;
  state.ease = slow;
  const asked = values.backwards === true ? -real : real;
  const back = values.backwards === true;
  // (OMEGA: time run back stops at the start of the cycle, world time nought.)
  const stop = (step: number, at: number): number => (state.features.omega && back ? Math.max(step, Math.min(0, -at)) : step);
  const dt = state.simRate === undefined ? stop(asked * slow, state.t) : asked * slow;
  state.t += dt;
  state.heldT += asked - dt;
  // R7: with a sim rate of its own the sim's time goes at that rate (BACKWARDS still turns it round); thrown bodies take at
  // most TIME's own top step (3x), so a rate of a million moves the orbits, solved exactly, without blowing them apart.
  const rate = state.simRate;
  const simStep = rate === undefined ? dt : stop((back ? -1 : 1) * (Math.max(0, rate) / 60) * slow, state.simT);
  // Unset, it keeps up with `t` (unread), so a rate set later goes on from where the orbits are, not from 0.
  state.simT = rate === undefined ? state.t : state.simT + simStep;
  const sandboxStep = rate === undefined ? dt : Math.max(-SANDBOX_MOST_STEP, Math.min(SANDBOX_MOST_STEP, simStep));
  // (The air keeps the sim's rate too, the ground's slowing left out: paused, a flash stands as it is.)
  if (rate !== undefined) state.heldAir += asked - (state.airRate === undefined ? sandboxStep / slow : ((values.backwards === true ? -1 : 1) * state.airRate) / 60);
  state.clock += 1 / 60;
  if (state.features.omega) {
    // (Paused, the view's own turn comes to rest over a second or so, and goes on as softly.)
    const turns = timeStands(state) || state.waits === true ? 0 : 1;
    const off = turns - (state.turns ?? turns);
    state.turns = env.still === true || Math.abs(off) < 0.004 ? turns : turns - off * 0.94;
    // ONE WORLD CLOCK: the days and the weather go the way time goes, at TIME's pace (R1205-19); run back they stop at the cycle's start, the air too.
    state.heldClock += 1 / 60 - stop(sandboxStep, state.clock - 1 / 60 - state.heldClock);
    if (back && airClock(state) < 0) state.heldAir += airClock(state);
    // (One at a time: the build takes an object written to only by `[a, b] =` for one that never changes, and the bundle breaks.)
    TURNING.day = dayTime(state, state.visit?.system ?? EVERY_SUN);
    TURNING.orbit = orbitTime(state, state.visit?.system ?? EVERY_SUN);
  }
  // The weather keeps the clock: the visited system's planets' climates step on (none kept away from a system).
  if (WEATHER.on) {
    const [k, p] = state.visit === null ? [-1, -1] : [state.visit.system, state.visit.planet];
    if (state.features.omega) stepSharedWeather(state.weather, state.systems, k, p, dayTime(state, k), STEPS_A_FRAME_OMEGA, back);
    else stepWeather(state.weather, state.systems, k, p, dayTime(state, k));
  }
  // (ONE TIME: each storm as the weather alone makes it, the same for everybody.)
  if (state.features.omega) (ONE_TIME.on ? stepRecord : stepStorms)(state.storms, state.weather, state.visit, dayTime(state, state.visit?.system ?? EVERY_SUN), state.systems);
  state.hyper = Math.max(0, state.hyper - 1 / 60);
  syncRuler(state);
  state.lastCamera.x = state.camera.x;
  state.lastCamera.y = state.camera.y;
  state.lastCamera.z = state.camera.z;
  breathe(state, values);
  const sb = state.sb;
  settleLoose(state);
  // BODY EDITOR B6: a world off its rails is visited on; one swallowed, its sun is; one that has lit or fallen in is left (the card holds the camera on it).
  // (SUNS LIVE AND DIE: who is at a sun that ends by itself stays there and sees it; one a hand destroyed lets go, as it always did.)
  const byItself = SUNS_LIVE.on && state.visit !== null && state.agedDwarf[state.visit.system] === 1;
  if (state.visit !== null && !byItself && !canVisit(sb, state.visit.system, state.visit.planet)) {
    if (sb.loose?.has(state.visit.system) === true && looseBody(sb, state.visit.system, state.visit.planet) === undefined) goTo(state, state.visit.system, values, -1);
    else leaveVisit(state);
  }
  if (state.visit !== null && sb.how[state.visit.system] === DWARF && !byItself) state.visit.planet = -1;
  // (And a world its sun has swallowed, or that went with it: back to where the sun is, or was.)
  if (SUNS_LIVE.on && state.visit !== null && state.visit.planet >= 0 && worldEnded(state, state.visit.system, state.visit.planet, sunIn(state))) goTo(state, state.visit.system, values, -1);
  const [dx, dy] = dragStep(state, env);
  if (state.pending !== null && (env.pointer === null || !env.pointer.down)) {
    // Let go: where it was pressed (a click) it follows what is under it; a drag has already panned.
    const press = state.pending;
    state.pending = null;
    if (press.moved < CLICK) clickSky(state, press.x, press.y, values);
  }
  if (state.visit === null && (dx !== 0 || dy !== 0)) panOpen(state, values, dx, dy);
  if ((dx !== 0 || dy !== 0) && (state.pending?.moved ?? Infinity) > CLICK) endFlight(state, values);
  // (NEAR WAYS: where the worlds were a moment ago, for a hand that points at one and rolls.)
  rememberPicks(state);
  if (state.visit !== null) visitStep(state, values, env, dx, dy);
  else if (rushMode(values)) {
    state.back = 0;
    fly(state, values, env, real);
  } else {
    if (state.rushing) {
      // Back to drifting: the drift's loop takes up from where it was, its streaks not drawn across the jump.
      state.rushing = false;
      state.lastX.fill(Number.NaN);
      state.dustX.fill(Number.NaN);
    }
    // DRIFT: up to 30 units a second along the loop; a warp jump is ten times that at its height.
    const speed = (num(values, 'drift') / 100) * 30 * (1 + 12 * warpOf(state.hyper)) * (1 + DRIFT_SWELL * state.swell);
    state.velocity = speed;
    if (env.still === true && state.features.omega) state.back = 0;
    state.along += (speed * real) / (LOOP * state.span);
    state.gaze += (num(values, 'spin') / 100) * 0.25 * real;
    placeCamera(state);
    outerStep(state, values);
    flyBack(state);
    // (The drift's flight is in the galaxy's numbers: into an attended system's ruler, when the camera works in one.)
    if (state.ruler.of >= 0) setGalaxyCamera(state, { x: state.camera.x, y: state.camera.y, z: state.camera.z });
  }
  if (state.portrait !== null) rollCamera(state.camera, rollOf(state.portrait, viewOut(state)));
  state.turn?.(state);
  holdStep(state, values, env);
  const starCount = Math.min(MOST_STARS, Math.round(num(values, 'stars')) * ALL_ROUND);
  stepMoments(state.moments, num(values, 'moments') / 100, state.clock, galaxyCamera(state), state.w, state.h, env.solids, state.stars, starCount);
  const count = Math.min(state.systems.length, Math.round(num(values, 'systems')));
  // BODY EDITOR B6: what is visited off its rails moves now, after the camera was put by it: the camera goes with it.
  const on = state.visit !== null && sb.loose?.has(state.visit.system) === true ? visitTarget(state, state.visit, visitedAt) : null;
  stepSandbox(sb, state.systems, sunTop(state, count), Math.round(num(values, 'planets')), orbitTime(state, EVERY_SUN), sandboxStep, num(values, 'pull'), env.random, rate !== undefined && rate < 1 ? dt : sandboxStep);
  settleLoose(state);
  if (on !== null && state.visit !== null && canVisit(sb, state.visit.system, state.visit.planet)) {
    const { x, y, z } = on;
    visitTarget(state, state.visit, visitedAt);
    state.camera.x += visitedAt.x - x;
    state.camera.y += visitedAt.y - y;
    state.camera.z += visitedAt.z - z;
  }
}
