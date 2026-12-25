"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.stepStars = stepStars;
const music_1 = require("./music");
const edits_1 = require("./edits");
const climate_1 = require("./climate");
const giants_1 = require("./giants");
const terrain_1 = require("./terrain");
const portrait_1 = require("./portrait");
const moments_1 = require("./moments");
const universe_1 = require("./universe");
const turns_1 = require("./turns");
const loose_1 = require("./loose");
const powers_1 = require("./powers");
const flights_1 = require("./flights");
const sun_now_1 = require("./sun-now");
const draw_ends_1 = require("./draw-ends");
const whereabouts_1 = require("./whereabouts");
const storms_1 = require("./storms");
const framing_1 = require("./framing");
const hands_1 = require("./hands");
const hands_picks_1 = require("./hands-picks");
const new_stars_1 = require("./new-stars");
const state_1 = require("./state");
const step_fly_1 = require("./step-fly");
const step_ground_1 = require("./step-ground");
const step_visit_1 = require("./step-visit");
const whereabouts_2 = require("./whereabouts");
/**
 * THE DRIVE'S WINDOW (R1206-09 H2-H4). The local mock-data drive (`scripts/drive-starfieldplus.cjs`, TERRAIN ON OMEGA) leaves
 * `globalThis.__debaserDriveSeen` in the sky's thread, an object this module fills each step for a state with
 * `features.terrain` (how far the terrain camera is, the planet, whether it could take the planet): its only window into the
 * thread. Nothing shipped sets it, so on the served site it is absent and nothing changes.
 */
const DRIVE_SEEN = '__debaserDriveSeen';
const dayAt = { x: 0, y: 0, z: 0 };
const dayOrbit = { x: 0, y: 0, z: 0 };
function dayFrom(state, visit) {
    const target = (0, whereabouts_2.visitTarget)(state, visit, dayAt);
    (0, universe_1.placeOnOrbit)(state.systems[visit.system].planets[visit.planet], (0, state_1.simTime)(state), dayOrbit);
    const [cx, cy, cz] = [state.camera.x - target.x, state.camera.y - target.y, state.camera.z - target.z];
    const lc = Math.hypot(cx, cy, cz) || 1;
    const ls = Math.hypot(dayOrbit.x, dayOrbit.y, dayOrbit.z) || 1;
    return -(cx * dayOrbit.x + cy * dayOrbit.y + cz * dayOrbit.z) / (lc * ls);
}
function driveSeen(state) {
    const seen = globalThis[DRIVE_SEEN];
    if (typeof seen !== 'object' || seen === null || !state.features.terrain)
        return;
    const visit = state.visit;
    const c = visit?.terrain?.c ?? null;
    Object.assign(seen, {
        away: (0, step_ground_1.terrainAway)(state),
        planet: visit?.planet ?? -1,
        can: visit !== null && (0, step_ground_1.terrainCanFollow)(state, visit),
        kind: visit !== null && (0, step_ground_1.terrainCanFollow)(state, visit) ? ((0, terrain_1.terrainWorld)(state.terrain, state.systems, visit.system, visit.planet)?.kind ?? null) : null,
        climbed: visit?.climbed === true,
        camera: c === null ? null : { g: [...c.g], t: [...c.t], lh: c.lh, user: c.user, held: c.held !== null },
        // How much the camera is over the planet's day side (1 under the sun, -1 under midnight): the drive comes down by day.
        day: visit === null || visit.planet < 0 ? null : dayFrom(state, visit),
        // Its air (0: none, so nothing for SKY SOUND to hear there).
        air: visit === null || visit.planet < 0 ? 0 : (0, edits_1.skyAir)(state.systems[visit.system].planets[visit.planet]),
        // SKY SOUND's hearing as it is, before the meters round it to whole percent.
        hear: { near: state.heard.near, wind: state.hear.wind, storm: state.hear.storm, flashes: state.hear.flashes },
        steps: (seen.steps ?? 0) + 1,
    });
}
/** The sky eased toward the loudness of what plays (about a second to follow it), and back to rest when nothing does. */
function breathe(state, values) {
    const knob = (0, state_1.num)(values, 'music') / 100;
    const heard = knob > 0 ? music_1.loudness.current() : null;
    const target = heard === null ? 0 : Math.min(1, heard / music_1.FULL_LEVEL);
    state.breath += (target - state.breath) * 0.04;
    if (state.breath < 0.002 && target === 0)
        state.breath = 0;
    state.swell = state.breath * knob;
}
const visitedAt = { x: 0, y: 0, z: 0 };
/** R7: thrown bodies step at most TIME's own top (3x a sixtieth) whatever the sim's rate. */
const SANDBOX_MOST_STEP = 3 / 60;
/** How slow time runs where the camera is now: TERRAIN's ease, raised to the planet's own power (`slowing`); 1 from the orbit out. */
function easeNow(state) {
    const terrain = state.visit?.terrain ?? null;
    // (Over a world with no ground, `giants.ts`: its own slowing, from SKYLINE down.)
    return terrain === null ? (0, giants_1.deckEase)(state.visit?.deck) : (0, step_ground_1.groundEase)(terrain, (0, terrain_1.awayOf)(terrain.c));
}
/**
 * One step: a sixtieth of a second of the universe's own time, stretched by TIME (and run backwards with BACKWARDS: the planets
 * go back round, what was thrown flies back; your own flight still goes forward).
 */
function stepStars(state, values, env) {
    driveSeen(state);
    // OMEGA, the same screen in dots of another size (AUTO's last step, or DOT SIZE turned): what is followed keeps its place on it. It is kept
    // in cells, and eased, so the view swung round by 14 degrees and came slowly back.
    const by = env.w / Math.max(1, state.w);
    if (state.features.omega === true && by !== 1 && Math.abs(env.h / Math.max(1, state.h) / by - 1) < 0.02)
        for (const key of ['x', 'y', 'r'])
            state.aim[key] *= by;
    state.w = env.w;
    state.h = env.h;
    // (Motion off: one picture, so the ground it stands on is made for it, not over the frames after.)
    if (state.features.terrain)
        state.terrain.whole = env.still === true;
    const real = (1 / 60) * (0, state_1.num)(values, 'time');
    // Near a planet's ground in OMEGA time runs slow (the orbits, the planets' turning and weather, what was thrown).
    const slow = state.features.omega ? easeNow(state) : 1;
    state.ease = slow;
    const asked = values.backwards === true ? -real : real;
    const back = values.backwards === true;
    // (OMEGA: time run back stops at the start of the cycle, world time nought.)
    const stop = (step, at) => (state.features.omega && back ? Math.max(step, Math.min(0, -at)) : step);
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
    if (rate !== undefined)
        state.heldAir += asked - (state.airRate === undefined ? sandboxStep / slow : ((values.backwards === true ? -1 : 1) * state.airRate) / 60);
    state.clock += 1 / 60;
    if (state.features.omega) {
        // (Paused, the view's own turn comes to rest over a second or so, and goes on as softly.)
        const turns = (0, state_1.timeStands)(state) || state.waits === true ? 0 : 1;
        const off = turns - (state.turns ?? turns);
        state.turns = env.still === true || Math.abs(off) < 0.004 ? turns : turns - off * 0.94;
        // ONE WORLD CLOCK: the days and the weather go the way time goes, at TIME's pace (R1205-19); run back they stop at the cycle's start, the air too.
        state.heldClock += 1 / 60 - stop(sandboxStep, state.clock - 1 / 60 - state.heldClock);
        if (back && (0, state_1.airClock)(state) < 0)
            state.heldAir += (0, state_1.airClock)(state);
        // (One at a time: the build takes an object written to only by `[a, b] =` for one that never changes, and the bundle breaks.)
        turns_1.TURNING.day = (0, state_1.worldClock)(state);
        turns_1.TURNING.orbit = (0, state_1.simTime)(state);
    }
    // The weather keeps the clock: the visited system's planets' climates step on (none kept away from a system).
    if (climate_1.WEATHER.on) {
        const [k, p] = state.visit === null ? [-1, -1] : [state.visit.system, state.visit.planet];
        if (state.features.omega)
            (0, climate_1.stepSharedWeather)(state.weather, state.systems, k, p, (0, state_1.worldClock)(state), climate_1.STEPS_A_FRAME_OMEGA, back);
        else
            (0, climate_1.stepWeather)(state.weather, state.systems, k, p, (0, state_1.worldClock)(state));
    }
    if (state.features.omega)
        (0, storms_1.stepStorms)(state.storms, state.weather, state.visit, (0, state_1.worldClock)(state), state.systems);
    state.hyper = Math.max(0, state.hyper - 1 / 60);
    (0, whereabouts_2.syncRuler)(state);
    state.lastCamera.x = state.camera.x;
    state.lastCamera.y = state.camera.y;
    state.lastCamera.z = state.camera.z;
    breathe(state, values);
    const sb = state.sb;
    (0, loose_1.settleLoose)(state);
    // BODY EDITOR B6: a world off its rails is visited on; one swallowed, its sun is; one that has lit or fallen in is left (the card holds the camera on it).
    // (SUNS LIVE AND DIE: who is at a sun that ends by itself stays there and sees it; one a hand destroyed lets go, as it always did.)
    const byItself = sun_now_1.SUNS_LIVE.on && state.visit !== null && state.agedDwarf[state.visit.system] === 1;
    if (state.visit !== null && !byItself && !(0, loose_1.canVisit)(sb, state.visit.system, state.visit.planet)) {
        if (sb.loose?.has(state.visit.system) === true && (0, loose_1.looseBody)(sb, state.visit.system, state.visit.planet) === undefined)
            (0, flights_1.goTo)(state, state.visit.system, values, -1);
        else
            (0, flights_1.leaveVisit)(state);
    }
    if (state.visit !== null && sb.how[state.visit.system] === powers_1.DWARF && !byItself)
        state.visit.planet = -1;
    // (And a world its sun has swallowed, or that went with it: back to where the sun is, or was.)
    if (sun_now_1.SUNS_LIVE.on && state.visit !== null && state.visit.planet >= 0 && (0, draw_ends_1.worldEnded)(state, state.visit.system, state.visit.planet, (0, whereabouts_1.sunIn)(state)))
        (0, flights_1.goTo)(state, state.visit.system, values, -1);
    const [dx, dy] = (0, hands_picks_1.dragStep)(state, env);
    if (state.pending !== null && (env.pointer === null || !env.pointer.down)) {
        // Let go: where it was pressed (a click) it follows what is under it; a drag has already panned.
        const press = state.pending;
        state.pending = null;
        if (press.moved < hands_picks_1.CLICK)
            (0, hands_picks_1.clickSky)(state, press.x, press.y, values);
    }
    if (state.visit === null && (dx !== 0 || dy !== 0))
        (0, hands_picks_1.panOpen)(state, values, dx, dy);
    if ((dx !== 0 || dy !== 0) && (state.pending?.moved ?? Infinity) > hands_picks_1.CLICK)
        (0, flights_1.endFlight)(state, values);
    if (state.visit !== null)
        (0, step_visit_1.visitStep)(state, values, env, dx, dy);
    else if ((0, state_1.rushMode)(values)) {
        state.back = 0;
        (0, step_fly_1.fly)(state, values, env, real);
    }
    else {
        if (state.rushing) {
            // Back to drifting: the drift's loop takes up from where it was, its streaks not drawn across the jump.
            state.rushing = false;
            state.lastX.fill(Number.NaN);
            state.dustX.fill(Number.NaN);
        }
        // DRIFT: up to 30 units a second along the loop; a warp jump is ten times that at its height.
        const speed = ((0, state_1.num)(values, 'drift') / 100) * 30 * (1 + 12 * (0, state_1.warpOf)(state.hyper)) * (1 + state_1.DRIFT_SWELL * state.swell);
        state.velocity = speed;
        if (env.still === true && state.features.omega)
            state.back = 0;
        state.along += (speed * real) / (new_stars_1.LOOP * state.span);
        state.gaze += ((0, state_1.num)(values, 'spin') / 100) * 0.25 * real;
        (0, new_stars_1.placeCamera)(state);
        (0, framing_1.outerStep)(state, values);
        (0, flights_1.flyBack)(state);
        // (The drift's flight is in the galaxy's numbers: into an attended system's ruler, when the camera works in one.)
        if (state.ruler.of >= 0)
            (0, whereabouts_2.setGalaxyCamera)(state, { x: state.camera.x, y: state.camera.y, z: state.camera.z });
    }
    if (state.portrait !== null)
        (0, portrait_1.rollCamera)(state.camera, (0, portrait_1.rollOf)(state.portrait, (0, framing_1.viewOut)(state)));
    state.turn?.(state);
    (0, hands_1.holdStep)(state, values, env);
    const starCount = Math.min(state_1.MOST_STARS, Math.round((0, state_1.num)(values, 'stars')) * state_1.ALL_ROUND);
    (0, moments_1.stepMoments)(state.moments, (0, state_1.num)(values, 'moments') / 100, state.clock, (0, whereabouts_2.galaxyCamera)(state), state.w, state.h, env.solids, state.stars, starCount);
    const count = Math.min(state.systems.length, Math.round((0, state_1.num)(values, 'systems')));
    // BODY EDITOR B6: what is visited off its rails moves now, after the camera was put by it: the camera goes with it.
    const on = state.visit !== null && sb.loose?.has(state.visit.system) === true ? (0, whereabouts_2.visitTarget)(state, state.visit, visitedAt) : null;
    (0, powers_1.stepSandbox)(sb, state.systems, (0, state_1.sunTop)(state, count), Math.round((0, state_1.num)(values, 'planets')), (0, state_1.simTime)(state), sandboxStep, (0, state_1.num)(values, 'pull'), env.random, rate !== undefined && rate < 1 ? dt : sandboxStep);
    (0, loose_1.settleLoose)(state);
    if (on !== null && state.visit !== null && (0, loose_1.canVisit)(sb, state.visit.system, state.visit.planet)) {
        const { x, y, z } = on;
        (0, whereabouts_2.visitTarget)(state, state.visit, visitedAt);
        state.camera.x += visitedAt.x - x;
        state.camera.y += visitedAt.y - y;
        state.camera.z += visitedAt.z - z;
    }
}
