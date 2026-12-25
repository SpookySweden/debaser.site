"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.drawnAt = exports.stillSettling = void 0;
exports.visitStep = visitStep;
exports.keptAt = keptAt;
const air_1 = require("./air");
const grand_1 = require("./grand");
const ground_1 = require("./ground");
const hole_far_1 = require("./hole-far");
const live_1 = require("./gas/live");
const giants_1 = require("./giants");
const terrain_1 = require("./terrain");
const portrait_1 = require("./portrait");
const zoomfx_1 = require("./zoomfx");
const universe_1 = require("./universe");
const flights_1 = require("./flights");
const framing_1 = require("./framing");
const state_1 = require("./state");
const step_ground_1 = require("./step-ground");
const storms_1 = require("./storms");
const long_roll_1 = require("./long-roll");
const near_ways_1 = require("./near-ways");
const world_way_1 = require("./world-way");
const whereabouts_1 = require("./whereabouts");
/** One step of a visit: the flight there, then the orbit round what it looks at, turned by a drag (`dx`, `dy`) or by itself. */
function visitStep(state, values, env, dx, dy) {
    const visit = state.visit;
    const { camera } = state;
    const drawn = visit.carrying === true ? { ...camera } : null;
    // TERRAIN H2: below CAMERA_FROM the terrain camera holds the view, until it climbs back out (then the orbit, this frame).
    if (visit.terrain !== undefined && visit.terrain !== null && (0, step_ground_1.terrainStep)(state, visit, visit.terrain, values, env))
        return;
    // M1: a flight's first frame turns from where the view looked last frame, as every frame after it does (it turned to its
    // body at once: up to 85 degrees in a frame).
    if (state.features.omega && visit.looked === undefined && visit.arrive === 0 && Math.hypot(camera.fx, camera.fy, camera.fz) > 0.5) {
        visit.looked = [camera.fx, camera.fy, camera.fz];
        visit.behind = true;
    }
    if (visit.level !== undefined) {
        // (NEAR WAYS: only while a roll is still playing out, so at rest nothing turns.)
        if (state.dragX !== null || visit.planet >= 0)
            delete visit.level;
        else if (Math.abs(Math.log(visit.zoom / visit.shown)) > 0.01)
            visit.pitch += Math.max(-LEVELS, Math.min(LEVELS, (visit.level - visit.pitch) * 0.02));
    }
    if (state.dragX !== null) {
        // Held (nothing in the hand: that is POWERS, and the drag moves it, not the view): the drag turns the view round it.
        visit.yaw += (dx / Math.max(1, state.w)) * 5;
        // (OMEGA: held and not moved, nothing turns. Come to from over a sun the view may look steeper than a hand may tip it, and a mere press threw it 7 degrees.)
        if (dy !== 0 || !state.features.omega)
            visit.pitch = (0, whereabouts_1.clampPitch)(visit.pitch - (dy / Math.max(1, state.h)) * 3.5);
        (0, flights_1.letEyeGo)(visit);
    }
    else if ((0, world_way_1.wayTurns)(visit))
        (0, world_way_1.turnOnWay)(state, visit, env.still === true);
    else if (visit.aside !== undefined && visit.heading === visit.yaw && visit.lean === visit.pitch)
        (0, flights_1.keepDay)(state, visit, values);
    else if (state.sb.grab === null) {
        // Nobody holding it: it turns slowly round by itself (faster or the other way with LOOK AROUND).
        visit.yaw += ((0.05 + ((0, state_1.num)(values, 'spin') / 100) * 0.3) / 60) * (0, giants_1.deckEase)(visit.deck) * (state.turns ?? 1);
        (0, flights_1.letEyeGo)(visit);
    }
    // STORMS: the one ridden turns the view over it and brings it down; a drag ends the ride.
    if (state.features.omega && state.storms.ride !== null && visit.planet >= 0)
        (0, storms_1.rideOrbit)(state.storms, (0, state_1.skyNow)(state), visit, (0, framing_1.skylineZoom)(state, visit, values), whereabouts_1.PITCH_MOST_ORBIT, dx !== 0 || dy !== 0);
    // The flight there keeps the clock, not TIME: a slow universe does not make a slow trip.
    // (Motion off, OMEGA: there is no trip, each still picture is of the place gone to.)
    const there = env.still === true && state.features.omega;
    visit.arrive = there ? 1 : Math.min(1, visit.arrive + 1 / 60 / visit.seconds);
    if (there)
        state.outer.slip = 0;
    // OMEGA's road, in a galaxy drawn from outside: no view turns by itself, and what is followed may be kept off the middle.
    const road = state.turn !== undefined && state.portrait !== null;
    // BOUNCE: the zoom drawn follows where the wheel set it going, on a spring (at once under reduced motion). In OMEGA (M1,
    // SCALE-STRETCH section 7): one easing of the zoom's logarithm with no overshoot, as the cosmos's own web follows its wheel,
    // and never more than MOST_ZOOM a frame however hard the wheel is flung (the rest follows on).
    if (state.features.omega)
        easeZoom(visit, env.still === true, state.portrait === null || visit.planet >= 0 ? 0 : (0, portrait_1.settled)(state.outer.p));
    else
        (0, zoomfx_1.springStep)(visit, env.still === true);
    const target = (0, whereabouts_1.visitTarget)(state, visit, whereabouts_1.visitAt);
    camera.focal = Math.max(state.w, state.h) * 0.55;
    const spotNow = (0, framing_1.bareSpot)(state.w, state.h, env.solids);
    const bare = state.aim;
    if (Number.isNaN(bare.x) || visit.arrive < 1 || there)
        [bare.x, bare.y, bare.r] = [spotNow.x, spotNow.y, spotNow.r];
    else {
        bare.x += (spotNow.x - bare.x) * 0.06;
        bare.y += (spotNow.y - bare.y) * 0.06;
        bare.r += (spotNow.r - bare.r) * 0.06;
    }
    // R12: from outside the view rises over the disc and turns from the sun followed to the galaxy's middle (0, 0, 0).
    const outside = (0, framing_1.outerStep)(state, values);
    if (state.portrait !== null) {
        Object.assign(state.outer.sun, target);
        const left = road ? 1 : 1 - (0, portrait_1.aimOf)(outside);
        // (G1: the middle where the frame draws it; in a system's ruler, its g times as far from that sun. The gear off: 0, 0, 0.)
        const f = state.ruler.of >= 0 ? (0, whereabouts_1.rulerAt)(state, state.ruler.of) : null;
        const [mx, my, mz] = f === null ? [0, 0, 0] : [f.x * (1 - state.ruler.g), f.y * (1 - state.ruler.g), f.z * (1 - state.ruler.g)];
        [target.x, target.y, target.z] = [mx + (target.x - mx) * left, my + (target.y - my) * left, mz + (target.z - mz) * left];
    }
    // SKYLINE: never nearer a planet's middle than SKYLINE radii (a bare patch of desk growing would otherwise bring it in).
    const radius = visit.planet >= 0 ? (0, framing_1.radiusOf)(state, visit, values) : 0;
    const plain = (0, framing_1.visitDistance)(state, visit, values, bare.r, visit.shown);
    // INTO THE AIR (DESCENT push 4): nearer than SKYLINE the height over the ground follows the zoom, down to AIR_LOW.
    const into = air_1.AIR.on && radius > 0 && (0, live_1.goesIn)(state, visit.system, visit.planet) ? (0, live_1.gasDistance)(plain, radius) : null;
    const distance = into !== null ? into.distance : air_1.AIR.on && radius > 0 ? (0, air_1.airDistance)(plain, radius) : Math.max(plain, framing_1.SKYLINE * radius);
    visit.under = into !== null && visit.arrive >= 1 ? into.height : undefined;
    visit.deck = state.features.omega && ground_1.GROUND.on && radius > 0 && visit.arrive >= 1 && (0, giants_1.deckOf)(state.systems, visit.system, visit.planet) !== giants_1.NO_DECK ? distance / radius : undefined;
    // And the view tips to look across the planet as it goes down: the horizon from a third of the way down toward the middle.
    const across = air_1.AIR.on && radius > 0 ? 1 - air_1.TILT * (0, air_1.descentOf)(distance / radius) : 1;
    // Nearer than SKY_FROM radii the view tips up as it comes: at SKYLINE the planet's edge lies a third of the way down the
    // bare patch (its middle far below the screen, `limb` cells down from that edge: the true size of a ball seen this close).
    const near = radius > 0 ? Math.min(1, Math.max(0, (framing_1.SKY_FROM - distance / radius) / (framing_1.SKY_FROM - framing_1.SKYLINE))) : 0;
    const limb = near > 0 ? camera.focal / Math.sqrt(Math.max(1e-4, (distance / radius) ** 2 - 1)) : 0;
    // THE 7a SWEEP, B3: close up the view tips up past the line to the planet's middle by `tip` (to put that middle `limb` cells
    // under the bare patch, the horizon on the screen). With the orbit dragged round under the planet that asked for more than
    // the pitch's ±1.5: it stopped short, the horizon left the top and the screen was all ground, looking down, the Euler turn
    // swinging near the clamp. So the orbit's pitch is held where the view needs no more than PITCH_MOST_CLOSE.
    if (near > 0) {
        const tip = Math.atan((bare.y - state.h / 2 + near * (limb - (bare.r / 3) * across)) / camera.focal);
        const kept = visit.lean === visit.pitch;
        visit.pitch = Math.min(visit.pitch, Math.max(-whereabouts_1.PITCH_MOST_ORBIT, whereabouts_1.PITCH_MOST_CLOSE - tip));
        if (kept)
            visit.lean = visit.pitch;
    }
    // Where the orbit puts the camera: out from the target, against the way it looks.
    if (road && (0, portrait_1.settled)(outside) <= 0)
        visit.turned = 0;
    const pitch = state.portrait === null ? visit.pitch : road ? settling(visit, (0, portrait_1.roadPitch)(state.portrait, outside, visit.pitch, state.outer.side, whereabouts_1.PITCH_MOST_ORBIT, visit.turned ?? 0), there) : (0, portrait_1.pitchOf)(state.portrait, outside, visit.pitch, state.outer.side, whereabouts_1.PITCH_MOST_ORBIT);
    const cos = Math.cos(pitch);
    const fx = Math.sin(visit.yaw) * cos;
    const fy = Math.sin(pitch);
    const fz = Math.cos(visit.yaw) * cos;
    const k = (0, whereabouts_1.ease)(visit.arrive);
    const from = visit.from;
    camera.x = from.x + (target.x - fx * distance - from.x) * k;
    camera.y = from.y + (target.y - fy * distance - from.y) * k;
    camera.z = from.z + (target.z - fz * distance - from.z) * k;
    // (THE HOLE IS FAR: there, to the last digit: the place it set off from may be a million million times as far off as the hole is come to.)
    if (k >= 1 && visit.heart?.truly !== undefined)
        [camera.x, camera.y, camera.z] = [target.x - fx * distance, target.y - fy * distance, target.z - fz * distance];
    if (k < 1 && state.features.omega) {
        if (visit.heart !== undefined)
            heartFlight(camera, from, target, fx, fy, fz, distance, visit.arrive);
        else if (visit.planet >= 0 && (0, near_ways_1.nearly)('way') && !state.rushing)
            (0, world_way_1.flyToWorld)(state, visit, camera, target, [fx, fy, fz], distance);
        else if (visit.planet >= 0)
            roundSun(state, visit, camera, target, fx, fy, fz, distance);
    }
    if (k >= 1 && visit.way !== undefined)
        (0, world_way_1.standOnWay)(state, visit, camera, target, distance);
    // (One held back on its way comes in by that same way to the last: put there as its time was up, it leapt the rest.)
    const held = WAYS.get(visit);
    const landing = k >= 1 && !there && held !== undefined && (held.slowed || held.onward);
    if (landing)
        roundSun(state, visit, camera, target, fx, fy, fz, distance);
    // Turning to face it early in the flight, then looking at it all the way (on arrival that is the orbit's own heading).
    const lx = target.x - camera.x;
    const ly = target.y - camera.y;
    const lz = target.z - camera.z;
    const lookYaw = Math.atan2(lx, lz);
    const lookPitch = Math.atan2(ly, Math.hypot(lx, lz));
    const facing = (0, whereabouts_1.ease)(Math.min(1, visit.arrive / FACED));
    camera.yaw = (0, whereabouts_1.turnToward)(from.yaw, lookYaw, facing);
    camera.pitch = from.pitch + (lookPitch - from.pitch) * facing;
    (0, universe_1.aimCamera)(camera);
    // Then turned a little so what it looks at sits in the bare patch of desk, not behind a window (two small corrections).
    // (What OMEGA's road keeps where it was pointed at is turned to there by `state.turn`, afterwards.)
    const bareward = road ? 1 - keptAt(visit) : 1;
    let [asideX, asideY] = [(bare.x - state.w / 2) * facing * bareward, (bare.y - state.h / 2 + near * (limb - (bare.r / 3) * across)) * facing * bareward];
    // GRAND: near enough, the hole's top edge is what is looked at (`sunk`).
    if (visit.heart !== undefined && (0, framing_1.grandly)(state))
        asideY += (0, grand_1.sunk)((0, hole_far_1.darkOf)(visit.heart), Math.hypot(lx, ly, lz), camera.focal, state.h) * facing;
    // R12: the roll at the far end turns the screen about its middle, so it is put where the roll takes it to that patch.
    const roll = state.portrait === null ? 0 : (0, portrait_1.rollOf)(state.portrait, outside);
    if (roll !== 0)
        [asideX, asideY] = [asideX * Math.cos(roll) + asideY * Math.sin(roll), asideY * Math.cos(roll) - asideX * Math.sin(roll)];
    const [wantX, wantY] = [state.w / 2 + asideX, state.h / 2 + asideY];
    // (THE HOLE IS FAR: come right to it, it is nearer than anything is ever placed: a place the same way, one off, is looked at instead.)
    const off = visit.heart?.truly === undefined ? 0 : Math.hypot(lx, ly, lz);
    const at = off > 0 ? { x: camera.x + lx / off, y: camera.y + ly / off, z: camera.z + lz / off } : target;
    for (let n = 0; n < 2 && facing > 0; n += 1) {
        (0, whereabouts_1.projectNear)(camera, at.x, at.y, at.z, state.w, state.h, whereabouts_1.aimAt);
        if (whereabouts_1.aimAt.depth <= whereabouts_1.NEAR_LEAST)
            break;
        camera.yaw += Math.atan((whereabouts_1.aimAt.sx - wantX) / camera.focal);
        camera.pitch = Math.max(-1.5, Math.min(1.5, camera.pitch - Math.atan((whereabouts_1.aimAt.sy - wantY) / camera.focal)));
        (0, universe_1.aimCamera)(camera);
    }
    // Close up beside a window (SKYLINE and the air: the planet's middle far below a narrow bare patch at the side) the two fall
    // short, since a turn sideways while looking steeply up moves it less than it says: the horizon missed the screen and the
    // whole sky was the planet's face (DESCENT push 4's drive, 2026-12-04). There (close up only: farther out the two did as
    // they always have) it is turned exactly instead.
    if (facing > 0 && near > 0) {
        (0, whereabouts_1.projectNear)(camera, target.x, target.y, target.z, state.w, state.h, whereabouts_1.aimAt);
        if (whereabouts_1.aimAt.depth > whereabouts_1.NEAR_LEAST && (Math.abs(whereabouts_1.aimAt.sx - wantX) >= 0.5 || Math.abs(whereabouts_1.aimAt.sy - wantY) >= 0.5))
            (0, whereabouts_1.aimExactly)(camera, target, wantX, wantY, state.w, state.h);
    }
    // M1 (SCALE-STRETCH): in OMEGA a flight's view turns no more than MOST_TURN a frame, and once there it eases on till it has
    // caught up. Passing the planet it flew to close by, sideways, it swung 72 degrees in a frame and the corrections made 104.
    // Held still (less motion asked for), it is there at once, as the zoom is.
    if (state.features.omega) {
        const was = visit.looked;
        if (env.still === true)
            visit.behind = false;
        else if (k < 1 || landing || visit.behind === true)
            visit.behind = was !== undefined && mostTurn(camera, was[0], was[1], was[2]);
        visit.looked = [camera.fx, camera.fy, camera.fz];
    }
    // TERRAIN H2, THE HAND-OVER: the first frame nearer than CAMERA_FROM radii, the terrain camera takes the view from here, from
    // just where the orbit put it (this frame drawn through it already).
    if (radius > 0 && distance / radius < terrain_1.CAMERA_FROM && (0, step_ground_1.terrainCanFollow)(state, visit)) {
        // (Rolled back in while the view still turned upright from the last time: from how it is drawn.)
        if (drawn !== null)
            for (const k of ['rx', 'ry', 'rz', 'ux', 'uy', 'uz', 'fx', 'fy', 'fz'])
                camera[k] = drawn[k];
        handOver(state, visit, target, radius, distance);
    }
    // How fast the camera moves, for the dust and the streaks (G1: in the galaxy's numbers, whichever ruler the camera is in).
    state.velocity = (Math.hypot(camera.x - state.lastCamera.x, camera.y - state.lastCamera.y, camera.z - state.lastCamera.z) * 60) / state.ruler.g;
}
/**
 * The pitch on OMEGA's road, as it comes back to the far end's: no faster than a flight's view turns. Picked close to the far end and then dragged, all of that way back was
 * squeezed into the last hundredths of the road: 45 degrees in three pictures, and the web took over in the middle of it (ROLL JUMP, 2026-12-24). A hand's own turn is as it was.
 */
function settling(visit, want, still) {
    const was = SETTLES.get(visit);
    const own = was === undefined || still || visit.arrive < 1 || visit.pitch !== was.own || visit.turned !== was.turned;
    const squeezed = (visit.turned ?? 0) > 0 && !own && Math.abs(want - was.at) > MOST_TURN;
    const at = squeezed ? was.at + Math.sign(want - was.at) * MOST_TURN : want;
    SETTLES.set(visit, { at, own: visit.pitch, turned: visit.turned, late: squeezed });
    return at;
}
const SETTLES = new WeakMap();
/** Whether it was held back so in the last picture: the web waits for it (`dive.ts`). */
const stillSettling = (visit) => SETTLES.get(visit)?.late === true;
exports.stillSettling = stillSettling;
/** NEAR WAYS: how fast the view comes level in the gulf, at the most (radians a step). */
const LEVELS = 0.006;
/** M1: the most a flight's view turns in a frame (the scale check holds every frame to 10 degrees). */
const MOST_TURN = (2.4 * Math.PI) / 180;
/** Turns the camera back toward the way it looked last frame so it has turned at most MOST_TURN; true when it was held. */
function mostTurn(camera, lastFx, lastFy, lastFz) {
    const angle = Math.acos(Math.max(-1, Math.min(1, camera.fx * lastFx + camera.fy * lastFy + camera.fz * lastFz)));
    if (!(angle > MOST_TURN))
        return false;
    // (Turned right round: held where it looked, till the next frame says which way.)
    if (Math.sin(angle) < 1e-6) {
        camera.yaw = Math.atan2(lastFx, lastFz);
        camera.pitch = Math.asin(Math.max(-1, Math.min(1, lastFy)));
        (0, universe_1.aimCamera)(camera);
        return true;
    }
    // Along the great circle from the last facing toward this one, MOST_TURN of the way.
    const [a, b] = [Math.sin(angle - MOST_TURN) / Math.sin(angle), Math.sin(MOST_TURN) / Math.sin(angle)];
    const [x, y, z] = [lastFx * a + camera.fx * b, lastFy * a + camera.fy * b, lastFz * a + camera.fz * b];
    camera.yaw = Math.atan2(x, z);
    camera.pitch = Math.asin(Math.max(-1, Math.min(1, y / Math.hypot(x, y, z))));
    (0, universe_1.aimCamera)(camera);
    return true;
}
/** OMEGA: the zoom drawn follows the wheel as the cosmos's web does (0.3 of the way a thirtieth of a second, on its logarithm). */
const ROAD_EASE = 1 - Math.sqrt(0.7);
/** M1: the most the zoom drawn moves in a frame (C's 1.2x: what is followed grows or shrinks no faster on the screen). */
const MOST_ZOOM = Math.log(1.2);
/** ...and in one of the near ways' long rolls. */
const CALM = 0.04;
/** `out`: how far the view has settled to the galaxy's far end, 0 to 1: the pace goes to the web's with it (`ROLL_PACE`). */
function easeZoom(visit, still, out) {
    visit.swing = 0;
    if (still || !(visit.shown > 0)) {
        visit.shown = visit.zoom;
        return;
    }
    const goal = Math.log(visit.zoom);
    const now = Math.log(visit.shown);
    const was = now - goal;
    const next = Math.abs(was) > 1e-4 ? goal + was * (1 - ROAD_EASE) : goal;
    // (NEAR WAYS: a roll that carries farther sets off no faster than a short one: by its first pictures alone a sun close by was flung out of the view.)
    const long = (0, near_ways_1.nearly)('long') && visit.heart === undefined && visit.spot === undefined && (visit.planet >= 0 ? visit.way !== undefined && visit.shown > 5 * (visit.first ?? 1) : (0, long_roll_1.inGulf)(visit.shown));
    const top = long ? CALM : MOST_ZOOM;
    const most = top + (zoomfx_1.ROLL_PACE - top) * out;
    visit.shown = Math.exp(now + Math.max(-most, Math.min(most, next - now)));
}
/**
 * OMEGA's road: how much of `Visit.off` is kept: all of it out in the pull-back, none once the system fits the bare patch, and none at a planet: it is
 * the planet you look at till you step out to its sun, which takes its cell then (LOOSE ENDS, 2026-12-23: the sun was brought to the cell by the
 * planet's far zoom, so the view swung round to it, by up to 129 degrees in a frame, whenever a flight landed far off or the sun stood behind you).
 */
function keptAt(visit) {
    if (visit.off === undefined || visit.arrive < 1 || visit.planet >= 0)
        return 0;
    const kept = (0, whereabouts_1.ease)(Math.min(1, Math.max(0, Math.log2(visit.shown) / 2)));
    // (Stepped out from its planet, nearer than that: it goes to its cell at once, not to the middle and then there, and lets go of it coming back in.)
    return visit.held === undefined ? kept : Math.max(kept, (0, whereabouts_1.ease)(Math.min(1, Math.max(0, 1 + Math.log2(visit.shown / visit.held) / 2))));
}
/**
 * TO THE HEART's flight: off at once, and nearer by the same share every moment (so a hole a thousand times as far off as
 * it ends swells all the way, not in the last half second), easing in at the end; round it from the side it set off on.
 */
function heartFlight(camera, from, target, fx, fy, fz, distance, arrive) {
    const t = 1 - (1 - arrive) * (1 - arrive);
    const [ax, ay, az] = [from.x - target.x, from.y - target.y, from.z - target.z];
    const start = Math.max(1e-3, Math.hypot(ax, ay, az));
    const [x, y, z] = [(ax / start) * (1 - t) - fx * t, (ay / start) * (1 - t) - fy * t, (az / start) * (1 - t) - fz * t];
    const length = Math.hypot(x, y, z);
    const far = Math.exp(Math.log(start) * (1 - t) + Math.log(distance) * t);
    if (length < 1e-3)
        return;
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
exports.drawnAt = { x: 0, y: 0, z: 0 };
const flownPast = { x: 0, y: 0, z: 0 };
function roundSun(state, visit, camera, target, fx, fy, fz, distance) {
    const system = state.systems[visit.system];
    const off = state.sb.off;
    const [sx, sy, sz] = [system.x + off[visit.system * 3] + visit.ox, system.y + off[visit.system * 3 + 1] + visit.oy, system.z + off[visit.system * 3 + 2] + visit.oz];
    const { from } = visit;
    const [ax, ay, az] = [from.x - sx, from.y - sy, from.z - sz];
    const [ex, ey, ez] = [target.x - fx * distance - sx, target.y - fy * distance - sy, target.z - fz * distance - sz];
    const start = Math.hypot(ax, ay, az);
    const end = Math.hypot(ex, ey, ez);
    const kept = WAYS.get(visit);
    if (kept !== undefined && kept.round)
        return goRound(visit, kept, camera, target, fx, fy, fz, distance);
    if (start < 1e-3 || end < 1e-3)
        return;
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
    const before = kept !== undefined && (kept.slowed || kept.onward) ? kept.arrive : Math.max(0, visit.arrive - 1 / 60 / visit.seconds);
    const goal = { x: ex / end, y: ey / end, z: ez / end };
    let onward = kept !== undefined && kept.onward ? { ...kept.place } : null;
    const at = (a, out) => {
        const k = (0, whereabouts_1.ease)(a);
        const far = Math.exp(Math.log(start) * (1 - k) + Math.log(end) * k);
        if (onward !== null) {
            const done = (0, whereabouts_1.ease)(before);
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
    const time = (0, state_1.simTime)(state);
    const [lx, ly, lz] = [camera.fx, camera.fy, camera.fz];
    const nearer = (p, q, bx, by, bz) => {
        const [was, now] = [(bx - p.x) * lx + (by - p.y) * ly + (bz - p.z) * lz, (bx - q.x) * lx + (by - q.y) * ly + (bz - q.z) * lz];
        if (was > universe_1.NEAR_PLANE && now * CLOSING < was)
            return true;
        return Math.hypot(q.x - bx, q.y - by, q.z - bz) * CLOSING < Math.hypot(p.x - bx, p.y - by, p.z - bz);
    };
    const near = (p, q) => {
        if (nearer(p, q, sx, sy, sz))
            return false;
        for (const planet of system.planets) {
            (0, universe_1.placeOnOrbit)(planet, time, whereabouts_1.orbitAt);
            const b = (0, whereabouts_1.stretched)(state, system, planet, sx, sy, sz, whereabouts_1.orbitAt, whereabouts_1.NO_MOON, flownPast);
            if (nearer(p, q, b.x, b.y, b.z))
                return false;
        }
        return true;
    };
    /** Whether the line to the world would turn, from the last picture's, by more than the view can (`mostTurn`), seen from `q`. */
    const swung = (q) => {
        if (kept === undefined || before <= FACED)
            return false;
        const [x, y, z] = [target.x - q.x, target.y - q.y, target.z - q.z];
        return x * kept.look.x + y * kept.look.y + z * kept.look.z < Math.cos(MOST_TURN * 0.95) * Math.hypot(x, y, z);
    };
    // (Set off from right across the sun from where it ends, the way round flips over as the world goes on, by up to 19 degrees in a picture. Then, and from
    // there to its end, it goes on round from where it is: the same way, were the world to stand still.)
    if (kept !== undefined && onward === null && swung(at(before, flownWas)))
        onward = { ...kept.place };
    // (Carried on with the world as far as it has come to it.)
    if (kept !== undefined && onward !== null)
        roundWith(onward, kept.goal, goal, (0, whereabouts_1.ease)(before));
    const was = at(before, flownWas);
    // What earlier frames were held back is made up now where it may be (so a flight keeps its time when it can).
    visit.arrive = Math.min(1, visit.arrive + (owed.get(visit) ?? 0));
    owed.delete(visit);
    if (!near(was, at(visit.arrive, flownNow))) {
        let [lo, hi] = [before, visit.arrive];
        for (let n = 0; n < 14; n += 1) {
            const mid = (lo + hi) / 2;
            if (near(was, at(mid, flownNow)))
                lo = mid;
            else
                hi = mid;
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
            if (swung(at(mid, flownNow)))
                hi = mid;
            else
                lo = mid;
        }
        // (Straight through its middle no way is slow enough: on by a little all the same, and by more and more: by LATEST all of it.)
        const held = Math.max(lo, before + (visit.arrive - before) * Math.min(1, 2 ** ((6 * late) / LATEST) / 64));
        owed.set(visit, (owed.get(visit) ?? 0) + visit.arrive - held);
        visit.arrive = held;
    }
    at(visit.arrive, camera);
    // (One held so comes no nearer than it ends: from there it goes round the world to its day side, as fast as the view can turn, and is there once it is round.)
    if (kept !== undefined && slowed && Math.hypot(camera.x - target.x, camera.y - target.y, camera.z - target.z) <= distance)
        return goRound(visit, { ...kept, late }, camera, target, fx, fy, fz, distance);
    const line = (x, y, z) => {
        const l = Math.max(1e-9, Math.hypot(x, y, z));
        return { x: x / l, y: y / l, z: z / l };
    };
    if (visit.arrive >= 1)
        WAYS.delete(visit);
    else
        WAYS.set(visit, { arrive: visit.arrive, onward: onward !== null, slowed, round: false, late, away: Math.hypot(target.x - camera.x, target.y - camera.y, target.z - camera.z), place: line(camera.x - sx, camera.y - sy, camera.z - sz), goal, look: line(target.x - camera.x, target.y - camera.y, target.z - camera.z) });
}
/** The last of such a flight: round the world, as near as it ends, to the side it ends on (looking along `fx`, `fy`, `fz`). */
function goRound(visit, kept, camera, target, fx, fy, fz, distance) {
    const to = { x: fx, y: fy, z: fz };
    const cos = kept.look.x * fx + kept.look.y * fy + kept.look.z * fz;
    const left = Math.acos(Math.max(-1, Math.min(1, cos)));
    const most = MOST_TURN * 0.95;
    const away = Math.max(distance, kept.away / CLOSING);
    const look = roundTo(kept.look, to, left <= most ? 1 : most / left, { x: 0, y: 0, z: 0 });
    [camera.x, camera.y, camera.z] = [target.x - look.x * away, target.y - look.y * away, target.z - look.z * away];
    const late = kept.late + 1;
    visit.arrive = left <= most && away === distance ? 1 : Math.min(visit.arrive, 1 - 1e-6);
    if (visit.arrive < 1 && late >= LATEST) {
        // (A world whose year is short, time run fast, turns its day side away quicker than the view can follow: he is there, on the side he has come to, and
        // `keepDay` brings him on from it at its own pace. It never got there: 50 seconds and more.)
        const day = visit.heading === visit.yaw && visit.lean === visit.pitch;
        Object.assign(visit, { arrive: 1, yaw: Math.atan2(look.x, look.z), pitch: Math.asin(Math.max(-1, Math.min(1, look.y))) });
        if (day)
            Object.assign(visit, { heading: visit.yaw, lean: visit.pitch });
    }
    if (visit.arrive >= 1)
        WAYS.delete(visit);
    else
        WAYS.set(visit, { ...kept, arrive: visit.arrive, slowed: true, round: true, late, away, look });
}
/** The most pictures a flight is held back in all (two seconds). */
const LATEST = 120;
const WAYS = new WeakMap();
/** `part` of the way round from the line `from` to the line `to`, the short way (lengths 1), into `out`. */
function roundTo(from, to, part, out) {
    const cos = Math.max(-1, Math.min(1, from.x * to.x + from.y * to.y + from.z * to.z));
    let [x, y, z] = [to.x - from.x * cos, to.y - from.y * cos, to.z - from.z * cos];
    let side = Math.hypot(x, y, z);
    if (side < 1e-9) {
        if (cos > 0)
            return Object.assign(out, to);
        [x, y, z] = Math.abs(from.y) < 0.9 ? [-from.z, 0, from.x] : [0, from.z, -from.y];
        side = Math.hypot(x, y, z);
    }
    const angle = Math.atan2(side, cos) * part;
    const [c, s] = [Math.cos(angle), Math.sin(angle) / side];
    [out.x, out.y, out.z] = [from.x * c + x * s, from.y * c + y * s, from.z * c + z * s];
    return out;
}
/** The line `it` turned by `part` of the turn that takes `from` to `to`. */
function roundWith(it, from, to, part) {
    const [x, y, z] = [from.y * to.z - from.z * to.y, from.z * to.x - from.x * to.z, from.x * to.y - from.y * to.x];
    const side = Math.hypot(x, y, z);
    if (side < 1e-12)
        return;
    const angle = Math.atan2(side, from.x * to.x + from.y * to.y + from.z * to.z) * part;
    const [c, s] = [Math.cos(angle), Math.sin(angle) / side];
    const along = ((x * it.x + y * it.y + z * it.z) / (side * side)) * (1 - c);
    [it.x, it.y, it.z] = [it.x * c + (y * it.z - z * it.y) * s + x * along, it.y * c + (z * it.x - x * it.z) * s + y * along, it.z * c + (x * it.y - y * it.x) * s + z * along];
}
/** From this share of a flight on it looks at where it goes (`visitStep`). */
const FACED = 0.3;
/** A flight's most closing on any body in a frame: the coordinator's 1.25 on the screen, less a margin for the view's own turn as it goes. */
const CLOSING = 1.2;
const flownWas = { x: 0, y: 0, z: 0 };
/** How much of its way each flight to a planet was held back by CLOSING, to make up later (a new flight is a new visit). */
const owed = new WeakMap();
const flownNow = { x: 0, y: 0, z: 0 };
/** H2: the terrain camera made from the orbit camera as it is now, and this frame's pose put through it. */
function handOver(state, visit, target, radius, distance) {
    const { camera } = state;
    (0, whereabouts_1.facingFrame)(camera, target.x, target.y, target.z);
    const held = { ...whereabouts_1.face };
    const m = (0, step_ground_1.planetTurn)(held, state, visit.system, visit.planet);
    const out = [camera.x - target.x, camera.y - target.y, camera.z - target.z];
    const length = Math.hypot(out[0], out[1], out[2]) || 1;
    const dir = (0, step_ground_1.toPlanet)(m, out[0] / length, out[1] / length, out[2] / length);
    const up = (0, step_ground_1.toPlanet)(m, camera.ux, camera.uy, camera.uz);
    const c = (0, terrain_1.cameraFromOrbit)(dir, up, distance / radius, step_ground_1.TERRAIN_FLOOR);
    c.fovHalf = Math.atan(state.h / 2 / Math.max(1, camera.focal));
    visit.eye = undefined;
    visit.terrain = { c, system: visit.system, planet: visit.planet, face: held, basis: (0, step_ground_1.newBasis)(), sky: (0, step_ground_1.newBasis)(), turning: false, lastX: 0, lastY: 0, sun: null, late: 0, ...(0, step_ground_1.slowing)(held, state, visit.system, visit.planet) };
    if (visit.aside !== undefined) {
        visit.terrain.sun = (0, step_ground_1.sunOver)(state, visit.terrain);
        visit.terrain.late = Math.max(0, (0, step_ground_1.angleOf)(c.g, visit.terrain.sun) - flights_1.DAY_ASIDE);
    }
    // The orbit looks a little above the middle as it nears SKYLINE (its tip): that much more of the user's own tilt, so the
    // first frame looks just where the orbit's last did (TERRAIN's camera starts looking at the middle).
    const [f0x, f0y, f0z] = [camera.fx, camera.fy, camera.fz];
    (0, step_ground_1.placeFromTerrain)(state, visit, visit.terrain, target, radius);
    const tip = Math.atan2(f0x * camera.ux + f0y * camera.uy + f0z * camera.uz, f0x * camera.fx + f0y * camera.fy + f0z * camera.fz);
    c.user += tip;
    c.userAim = c.user;
    (0, step_ground_1.placeFromTerrain)(state, visit, visit.terrain, target, radius);
}
