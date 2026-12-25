"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.fly = fly;
const universe_1 = require("./universe");
const loose_1 = require("./loose");
const state_1 = require("./state");
const whereabouts_1 = require("./whereabouts");
/**
 * FLY-BYS: a system is chosen from FLY_NEAREST to FLY_RANGE units ahead, within FLY_CONE (the cosine of the widest angle off
 * the way the flight goes); the flight turns toward a point beside it at FLY_GAIN times the angle still to turn, at most
 * FLY_TURN radians a second (both times the knob), passes FLY_SIDE of its reach out to the side (at least FLY_MISS), eases by
 * up to FLY_EASE as it passes, and cruises FLY_REST seconds before choosing the next.
 */
const FLY_NEAREST = 25;
const FLY_RANGE = 420;
const FLY_CONE = Math.cos(0.7);
const FLY_GAIN = 3;
const FLY_TURN = 1.2;
const FLY_SIDE = 0.6;
const FLY_MISS = 6;
const FLY_EASE = 0.4;
const FLY_REST = 1;
/** Fly-bys look for systems no farther above or below than this: a third of `REPEAT_UP`, so it is always the same repeat. */
const FLY_UP = state_1.REPEAT_UP / 3;
/**
 * RUSH: the camera flies on along its heading at the eased speed. SPEED asks how fast, REVERSE flies backwards, STEER turns
 * toward the pointer, LOOK AROUND turns the heading slowly, and the flight wanders a little on its own so the same systems are
 * not met in the same order.
 */
function fly(state, values, env, dt) {
    const { camera } = state;
    if (!state.rushing) {
        // Picked up from wherever the drift left the camera, at the drift's own speed.
        state.rushing = true;
        // (G1: into the galaxy's ruler before the first step of it, if a system was attended.)
        (0, whereabouts_1.syncRuler)(state);
        state.velocity = ((0, state_1.num)(values, 'drift') / 100) * 30;
        state.flyBy = -1;
        state.flyRest = FLY_REST;
    }
    // FLY-BYS (STARFIELDPLUS-3 step 3): lean toward the next system ahead and pass beside it. STEER with the pointer out wins,
    // and a warp jump carries straight on. At 0 none of this runs: the old rush, dot for dot.
    const lean = (0, state_1.num)(values, 'flybys') / 100;
    const leaning = lean > 0 && !(values.steer === true && env.pointer !== null) && state.hyper <= 0;
    if (leaning)
        flyByStep(state, values, dt, lean);
    // STEER or a warp jump takes over: the system chosen is let go, so the flight never comes back to a far repeat of it.
    else if (state.flyBy >= 0)
        [state.flyLast, state.flyBy, state.flyRest] = [state.flyBy, -1, FLY_REST];
    let wanted = ((0, state_1.num)(values, 'speed') / 100) * state_1.TOP_SPEED * (1 + 4 * (0, state_1.warpOf)(state.hyper)) * (values.reverse === true ? -1 : 1) * (1 + state_1.RUSH_SWELL * state.swell);
    if (leaning)
        wanted *= flySlow;
    // The build-up and the slow-down: about a second and a half to reach what is asked.
    state.velocity += (wanted - state.velocity) * Math.min(1, dt * 1.4);
    let turn = ((0, state_1.num)(values, 'spin') / 100) * 0.3 + Math.sin((state.t + state.heldT) * 0.05) * 0.04;
    let lift = Math.sin((state.t + state.heldT) * 0.037 + 1) * 0.02 - camera.pitch * 0.15;
    if (values.steer === true && env.pointer !== null) {
        turn += ((env.pointer.x - state.w / 2) / (state.w / 2)) * 0.7;
        lift -= ((env.pointer.y - state.h / 2) / (state.h / 2)) * 0.5;
    }
    if (leaning) {
        turn += flyTurn;
        lift += flyLift;
    }
    camera.yaw += turn * dt;
    camera.pitch = Math.max(-1.2, Math.min(1.2, camera.pitch + lift * dt));
    (0, universe_1.aimCamera)(camera);
    camera.x += camera.fx * state.velocity * dt;
    camera.y += camera.fy * state.velocity * dt;
    camera.z += camera.fz * state.velocity * dt;
    // The lens widens as the speed builds: the feel of pulling away.
    camera.focal = Math.max(state.w, state.h) * 0.55 * (1 - 0.3 * Math.min(1, Math.abs(state.velocity) / state_1.TOP_SPEED));
}
/** What `flyByStep` asks of the flight this step: radians a second more turn and lift, and the part of the asked speed. */
let flyTurn = 0;
let flyLift = 0;
let flySlow = 1;
const flyAt = { x: 0, y: 0, z: 0 };
const clampTo = (value, most) => Math.max(-most, Math.min(most, value));
/**
 * FLY-BYS: let go of the system passed (behind now, gone, or too far off to reach), choose the next ahead after a cruise, and
 * turn toward a point beside it, on the side it is already on, easing the turn off near it so it never swings round at the pass.
 */
function flyByStep(state, values, dt, lean) {
    const { camera } = state;
    // REVERSE: the flight goes back along the heading, so "ahead" is behind the view.
    const way = state.velocity < 0 ? -1 : 1;
    const count = Math.min(state.systems.length, Math.round((0, state_1.num)(values, 'systems')));
    flyTurn = 0;
    flyLift = 0;
    flySlow = 1;
    let k = state.flyBy;
    if (k >= 0) {
        (0, whereabouts_1.middleOf)(state, k, true, flyAt);
        const [rx, ry, rz] = [flyAt.x - camera.x, flyAt.y - camera.y, flyAt.z - camera.z];
        const d = Math.hypot(rx, ry, rz);
        const ahead = way * (rx * camera.fx + ry * camera.fy + rz * camera.fz);
        // Off too far above or below, the nearest repeat of it could soon be the next one up or down (300 away): let it go.
        const lost = (ahead < d * 0.2 && d > state.systems[k].reach * 3) || Math.abs(ry) > FLY_UP;
        if (!(0, state_1.sunOn)(state, k, count) || (0, loose_1.gone)(state.sb, k) || ahead < 0 || lost) { // SKY
            state.flyLast = k;
            state.flyBy = -1;
            state.flyRest = FLY_REST;
            k = -1;
        }
    }
    if (k < 0) {
        state.flyRest -= Math.abs(dt);
        if (state.flyRest > 0)
            return;
        k = nextFlyBy(state, count, way);
        if (k < 0) {
            // Nothing ahead in range: look again in a moment.
            state.flyRest = 0.25;
            return;
        }
        state.flyBy = k;
        (0, whereabouts_1.middleOf)(state, k, true, flyAt);
        const [rx, ry, rz] = [flyAt.x - camera.x, flyAt.y - camera.y, flyAt.z - camera.z];
        const along = rx * camera.fx + ry * camera.fy + rz * camera.fz;
        const [px, py, pz] = [rx - camera.fx * along, ry - camera.fy * along, rz - camera.fz * along];
        const off = Math.hypot(px, py, pz);
        if (off > 1e-6)
            Object.assign(state.flySide, { x: px / off, y: py / off, z: pz / off });
        else
            Object.assign(state.flySide, { x: camera.rx, y: camera.ry, z: camera.rz });
    }
    // The point to pass: in from the system toward the line the flight was on, so the sun stays on its own side of the view
    // and a turn that falls short passes wider, never through it.
    const system = state.systems[k];
    (0, whereabouts_1.middleOf)(state, k, true, flyAt);
    const miss = Math.max(FLY_MISS, system.reach * FLY_SIDE);
    const ax = flyAt.x - state.flySide.x * miss - camera.x;
    const ay = flyAt.y - state.flySide.y * miss - camera.y;
    const az = flyAt.z - state.flySide.z * miss - camera.z;
    const yawTo = Math.atan2(way * ax, way * az);
    const pitchTo = clampTo(Math.atan2(way * ay, Math.hypot(ax, az)), 1.2);
    const yawOff = Math.atan2(Math.sin(yawTo - camera.yaw), Math.cos(yawTo - camera.yaw));
    const ahead = way * ((flyAt.x - camera.x) * camera.fx + (flyAt.y - camera.y) * camera.fy + (flyAt.z - camera.z) * camera.fz);
    const settle = Math.min(1, Math.max(0, ahead / (miss * 2)));
    const most = FLY_TURN * lean;
    flyTurn = clampTo(yawOff * FLY_GAIN * lean, most) * settle;
    flyLift = clampTo((pitchTo - camera.pitch) * FLY_GAIN * lean, most) * settle;
    // The slingshot: the flight eases as it sweeps past, and builds back after.
    const d = Math.hypot(flyAt.x - camera.x, flyAt.y - camera.y, flyAt.z - camera.z);
    flySlow = 1 - FLY_EASE * lean * Math.max(0, 1 - d / (miss * 4));
}
function nextFlyBy(state, count, way) {
    const { camera } = state;
    let best = -1;
    let bestScore = Infinity;
    for (let k = 0; k < (0, state_1.sunTop)(state, count); k += 1) {
        if (!(0, state_1.sunOn)(state, k, count))
            continue; // SKY
        if (k === state.flyLast || (0, loose_1.gone)(state.sb, k))
            continue;
        (0, whereabouts_1.middleOf)(state, k, true, flyAt);
        const [rx, ry, rz] = [flyAt.x - camera.x, flyAt.y - camera.y, flyAt.z - camera.z];
        const d = Math.hypot(rx, ry, rz);
        if (d < FLY_NEAREST || d > FLY_RANGE || Math.abs(ry) > FLY_UP)
            continue;
        const c = (way * (rx * camera.fx + ry * camera.fy + rz * camera.fz)) / d;
        if (c < FLY_CONE)
            continue;
        const score = (1 - c) * 2000 + d;
        if (score < bestScore)
            [best, bestScore] = [k, score];
    }
    return best;
}
