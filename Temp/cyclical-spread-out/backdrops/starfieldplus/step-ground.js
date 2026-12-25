"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.terrainPoint = exports.angleOf = exports.calmed = exports.NEAR_GROUND = exports.toPlanet = exports.newBasis = exports.TERRAIN_KEY_NOTCHES = exports.TERRAIN_NOTCH = exports.TERRAIN_PAN = exports.TERRAIN_FLOOR = void 0;
exports.slowing = slowing;
exports.planetTurn = planetTurn;
exports.terrainCanFollow = terrainCanFollow;
exports.nearGround = nearGround;
exports.terrainAway = terrainAway;
exports.sunOver = sunOver;
exports.groundEase = groundEase;
exports.placeFromTerrain = placeFromTerrain;
exports.terrainStep = terrainStep;
const edits_1 = require("./edits");
const turns_1 = require("./turns");
const terrain_1 = require("./terrain");
const universe_1 = require("./universe");
const flights_1 = require("./flights");
const framing_1 = require("./framing");
const near_ways_1 = require("./near-ways");
const state_1 = require("./state");
const storms_1 = require("./storms");
const whereabouts_1 = require("./whereabouts");
/** As low as the camera goes, sunrise to sunrise takes this long (seconds; coordinator-1211: "in about ten minutes ... on every planet"). */
const GROUND_DAY = 600;
/**
 * How long a world's day is with time at its own pace (`day`, seconds), and the power (`slowing`) TERRAIN's ease is raised to over one planet, so that at the bottom its day takes GROUND_DAY: its day at full
 * speed is the sun's round of its sky (its own turning with its year's taken off or added), or the stars' if that is
 * quicker. Never slower than TERRAIN's own ease.
 */
function slowing(face, state, k, p) {
    const planet = state.systems[k].planets[p];
    // TURNS (T6): its own turning, signed, and its own day at the floor: GROUND_DAY for a world of the middle day of its kind,
    // longer for a slower one (to 2.5 times), shorter for a faster (to half).
    const body = (0, turns_1.turnBody)(state.systems, k, p);
    const rate = body === undefined ? state_1.PLANET_SPIN : body.locked === true ? planet.n : Math.abs(body.spin);
    const [x0, ax, , y0, ay, , z0, az] = [...planetTurn(face, state, k, p)];
    const [x1, , , y1, , , z1] = planetTurn(face, state, k, p, 0.5 / Math.max(1e-4, rate));
    const turning = Math.sign(ax * (y0 * z1 - z0 * y1) + ay * (z0 * x1 - x0 * z1) + az * (x0 * y1 - y0 * x1)) * rate;
    const year = Math.sign(ax * (planet.py * planet.qz - planet.pz * planet.qy) + ay * (planet.pz * planet.qx - planet.px * planet.qz) + az * (planet.px * planet.qy - planet.py * planet.qx)) * planet.n;
    const day = (Math.PI * 2) / Math.max(1e-6, Math.abs(turning - year));
    const middle = (Math.PI * 2) / (body?.kind === 'gas' ? GAS_TURN : ROCK_TURN);
    const floor = GROUND_DAY * Math.min(2.5, Math.max(0.5, day / middle));
    return { slowing: Math.min(1, Math.max(0, Math.log(day / floor) / Math.log((0, terrain_1.timeEase)(1 + exports.TERRAIN_FLOOR)))), day };
}
/** TURNS (T6): the middle turning of a gas world and of a rocky one (bodies.ts's ranges), radians a second. */
const GAS_TURN = 0.245;
const ROCK_TURN = 0.09;
/** H4: the lowest the wheel takes the terrain camera, in radii over the ground (TERRAIN's floor until T6's SURFACE). */
exports.TERRAIN_FLOOR = 0.003;
/** H3: a SHIFT drag across the screen's half-height turns the view this many radians. */
const TERRAIN_TURN = 1.6;
/** H3: one arrow press pans this many screen heights of ground. */
exports.TERRAIN_PAN = 0.25;
/** H3: one wheel notch, and one press of the zoom keys (notches). */
exports.TERRAIN_NOTCH = 1;
exports.TERRAIN_KEY_NOTCHES = 2;
const newBasis = () => ({ px: 0, py: 0, pz: 0, rx: 1, ry: 0, rz: 0, dx: 0, dy: 1, dz: 0, fx: 0, fy: 0, fz: 1 });
exports.newBasis = newBasis;
/**
 * The planet's turn now: its frame into the sky's (row-major 3 x 3), from the held facing frame and its spin and lean as
 * terrainDraw puts them (TERRAIN's globeFrame, the very matrix terrainDraw uses: facing (x right, y down, z away) to the planet's frame, whose transpose is used).
 */
const PLANET_M = new Float64Array(9);
const PLANET_TURN = new Float64Array(9);
function planetTurn(face, state, k, p, ahead = 0) {
    // TURNS (T1): the world's own axis, fixed among the stars, and how far it has turned (turns.ts), not the hand-over's lean.
    (0, turns_1.planetFrame)(PLANET_M, 0, state.systems, k, p, (0, state_1.worldClock)(state) + ahead, (0, state_1.simTime)(state) + ahead, face, state_1.PLANET_SPIN);
    // The facing frame's axes in the sky: x right, y DOWN, z away.
    const axes = [face.rx, -face.ux, face.fx, face.ry, -face.uy, face.fy, face.rz, -face.uz, face.fz];
    // sky <- facing <- planet: axes * transpose(M).
    for (let r = 0; r < 3; r += 1)
        for (let c = 0; c < 3; c += 1)
            PLANET_TURN[r * 3 + c] = axes[r * 3] * PLANET_M[c * 3] + axes[r * 3 + 1] * PLANET_M[c * 3 + 1] + axes[r * 3 + 2] * PLANET_M[c * 3 + 2];
    return PLANET_TURN;
}
/** A sky vector into the planet's frame (the turn's transpose). */
const toPlanet = (m, x, y, z) => [m[0] * x + m[3] * y + m[6] * z, m[1] * x + m[4] * y + m[7] * z, m[2] * x + m[5] * y + m[8] * z];
exports.toPlanet = toPlanet;
/** H2's gate: this state's `features.terrain`, a planet followed that the terrain draws (rocky, no bands), arrived at. */
function terrainCanFollow(state, visit) {
    if (!state.features.terrain || visit.planet < 0 || visit.arrive < 1)
        return false;
    const planet = state.systems[visit.system].planets[visit.planet];
    return planet !== undefined && !(0, edits_1.isBanded)(planet) && (0, terrain_1.terrainWorld)(state.terrain, state.systems, visit.system, visit.planet) !== null;
}
/**
 * Near the ground, under TERRAIN's camera, AFTERGLOW and the dotted orbits and rings go: the glow smears the ground as the
 * view moves, the ground hides nearly all the dots, and both cost the frame. Whole from the first of these many radii out,
 * none at the second, fading between.
 */
exports.NEAR_GROUND = { from: 1.15, gone: 1.1 };
/** How much of them is left: 1 anywhere but down by the ground under TERRAIN's camera. */
function nearGround(state) {
    const away = terrainAway(state) ?? state.visit?.deck ?? null;
    return away === null ? 1 : Math.min(1, Math.max(0, (away - exports.NEAR_GROUND.gone) / (exports.NEAR_GROUND.from - exports.NEAR_GROUND.gone)));
}
function terrainAway(state) {
    const terrain = state.visit?.terrain;
    return terrain === undefined || terrain === null ? null : (0, terrain_1.awayOf)(terrain.c);
}
/** Which way the sun is from the planet the terrain camera is over, in the planet's own frame. */
function sunOver(state, terrain) {
    const planet = state.systems[terrain.system].planets[terrain.planet];
    (0, universe_1.placeOnOrbit)(planet, (0, state_1.simTime)(state), flights_1.sunward);
    const out = -Math.max(1e-6, Math.hypot(flights_1.sunward.x, flights_1.sunward.y, flights_1.sunward.z));
    return (0, exports.toPlanet)(planetTurn(terrain.face, state, terrain.system, terrain.planet), flights_1.sunward.x / out, flights_1.sunward.y / out, flights_1.sunward.z / out);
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
const calmed = (high, day) => (SLIDES * high * (1 + (high / 0.8) ** 2) * day) / (Math.PI * 2);
exports.calmed = calmed;
/** Taken as no shorter than this (seconds; the quickest worlds have 2.6): with a shorter one `calmed` has a say already where the orbit hands over, and time's pace would step there. */
const LEAST_DAY = 4;
/** How slow time runs under the terrain camera, `away` radii from the world's middle; never slower than on its ground. */
function groundEase(terrain, away) {
    const own = Math.pow((0, terrain_1.timeEase)(away), terrain.slowing);
    return (0, near_ways_1.nearly)('way') ? Math.max(Math.pow((0, terrain_1.timeEase)(1 + exports.TERRAIN_FLOOR), terrain.slowing), Math.min(own, (0, exports.calmed)(away - 1, Math.max(LEAST_DAY, terrain.day)))) : own;
}
/**
 * OMEGA, a planet arrived at on its day side (`keepDay`): coming down to it, the terrain camera goes on round with the sun
 * while it is high, less and less as it nears the ground, where time is slow: so you land by day. Where the ground takes
 * over by night (a planet near a big sun, `toDaySide`; one that goes round its sun faster than `keepDay` turns), the way back
 * to day is made on the way down. Let go by a hand on it.
 */
function keepOver(state, visit, terrain, values) {
    if (terrain.sun === null)
        return;
    const c = terrain.c;
    if (c.held !== null || terrain.turning) {
        terrain.sun = null;
        return;
    }
    const was = terrain.sun;
    const sun = (terrain.sun = sunOver(state, terrain));
    const keep = (0, near_ways_1.nearly)('way') ? KEEP_CALM : KEEP_DAY;
    const high = Math.min(1, Math.max(0, (Math.log((0, terrain_1.awayOf)(c) - 1) - Math.log(keep.gone)) / Math.log(keep.from / keep.gone)));
    const held = (0, whereabouts_1.ease)(high);
    const went = (0, exports.angleOf)(was, sun);
    turnFrom(c, was, sun, went * held);
    terrain.late += went * (1 - held);
    if (terrain.late <= 0 || held <= 0)
        return;
    // Never up against the sun: as far round as keeps the camera clear of it.
    const out = Math.hypot(flights_1.sunward.x, flights_1.sunward.y, flights_1.sunward.z);
    const distance = (0, terrain_1.awayOf)(c) * (0, framing_1.radiusOf)(state, visit, values);
    const clear = state.systems[terrain.system].radius * (0, whereabouts_1.sizeOf)(state, values) * 1.6;
    let least = flights_1.DAY_ASIDE;
    while (least < 1.35 && Math.hypot(Math.cos(least) * out - distance, Math.sin(least) * out) < clear)
        least += 0.05;
    const pace = (0, near_ways_1.nearly)('way') ? Math.min(DOWN_TURN, CATCHES * ((0, terrain_1.awayOf)(c) - 1)) : DOWN_TURN;
    const round = Math.min(terrain.late, (pace / 60) * held, Math.max(0, (0, exports.angleOf)(c.g, sun) - least));
    terrain.late -= round;
    turnFrom(c, c.g, sun, round);
}
/** The angle between two ways. */
const angleOf = (a, b) => Math.atan2(Math.hypot(a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]), a[0] * b[0] + a[1] * b[1] + a[2] * b[2]);
exports.angleOf = angleOf;
/** The terrain camera taken round its planet by an angle, the way that goes from one way to another. */
function turnFrom(c, from, to, angle) {
    const [x, y, z] = [from[1] * to[2] - from[2] * to[1], from[2] * to[0] - from[0] * to[2], from[0] * to[1] - from[1] * to[0]];
    const across = Math.hypot(x, y, z);
    if (across < 1e-12 || angle === 0)
        return;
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
const lookAside = (state) => (Number.isNaN(state.aim.x) ? 0 : Math.atan((state.aim.x - state.w / 2) / Math.max(1, state.camera.focal)));
function turnAside(b, angle) {
    if (angle === 0)
        return;
    const [c, s] = [Math.cos(angle), Math.sin(angle)];
    const [rx, ry, rz, fx, fy, fz] = [b.rx, b.ry, b.rz, b.fx, b.fy, b.fz];
    [b.rx, b.ry, b.rz] = [rx * c + fx * s, ry * c + fy * s, rz * c + fz * s];
    [b.fx, b.fy, b.fz] = [fx * c - rx * s, fy * c - ry * s, fz * c - rz * s];
}
/** A point on the screen as TERRAIN's own camera (not turned aside) sees it, in half-heights from the middle. */
function terrainUV(state, x, y) {
    const half = Math.max(1, state.h / 2);
    const f = Math.max(1, state.camera.focal);
    const angle = lookAside(state);
    const [a, b] = [(x - state.w / 2) / f, (y - state.h / 2) / f];
    const z = a * Math.sin(angle) + Math.cos(angle);
    if (angle === 0 || z <= 1e-3)
        return [(a * f) / half, (b * f) / half];
    return [(((a * Math.cos(angle) - Math.sin(angle)) / z) * f) / half, ((b / z) * f) / half];
}
/** H2: the scene camera (stars, the other bodies, the sun) put where the terrain camera is, turned with the planet. */
function placeFromTerrain(state, visit, terrain, target, radius) {
    const { camera } = state;
    (0, terrain_1.cameraBasis)(terrain.c, terrain.basis);
    turnAside(terrain.basis, lookAside(state));
    const sky = (0, terrain_1.worldBasis)(terrain.basis, planetTurn(terrain.face, state, visit.system, visit.planet), terrain.sky);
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
function terrainStep(state, visit, terrain, values, env) {
    const { camera } = state;
    const c = terrain.c;
    if (terrain.system !== visit.system || terrain.planet !== visit.planet || !terrainCanFollow(state, visit)) {
        visit.terrain = null;
        return false;
    }
    camera.focal = Math.max(state.w, state.h) * 0.55;
    // The bare patch glides after the windows as it does for the orbit (the view's look aside goes with it).
    const spotNow = (0, framing_1.bareSpot)(state.w, state.h, env.solids);
    const bare = state.aim;
    const still = env.still === true;
    if (Number.isNaN(bare.x) || still)
        [bare.x, bare.y, bare.r] = [spotNow.x, spotNow.y, spotNow.r];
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
        if (terrain.turning)
            (0, terrain_1.cameraTurn)(c, -((pointer.x - terrain.lastX) / half) * TERRAIN_TURN, ((pointer.y - terrain.lastY) / half) * TERRAIN_TURN);
        else if (c.held !== null)
            (0, terrain_1.cameraDrag)(c, u, v, dt);
        terrain.lastX = pointer.x;
        terrain.lastY = pointer.y;
    }
    else {
        if (c.held !== null)
            (0, terrain_1.cameraLetGo)(c);
        terrain.turning = false;
    }
    // STORMS: the one ridden has the view, so no day's place is kept over the ground.
    if (state.features.omega && state.storms.ride !== null && (0, storms_1.rideGround)(state.storms, (0, state_1.skyNow)(state), c, c.held !== null || terrain.turning))
        terrain.sun = null;
    keepOver(state, visit, terrain, values);
    // (Paused, the slide over the ground waits, and counts its seconds afresh as time runs again; one already begun comes to rest on its springs.)
    if ((0, state_1.timeStands)(state))
        c.idle = 0;
    // (Motion off: where it was going, at once, so one ESC is back in orbit.)
    if (still)
        (0, terrain_1.cameraSettle)(c, fovHalf);
    else
        (0, terrain_1.cameraStep)(c, dt, fovHalf);
    const target = (0, whereabouts_1.visitTarget)(state, visit, whereabouts_1.visitAt);
    const radius = (0, framing_1.radiusOf)(state, visit, values);
    if ((0, terrain_1.awayOf)(c) > terrain_1.CAMERA_FROM - 1e-3) {
        // BACK OUT: the orbit looks at the planet's middle from where the camera is, CAMERA_FROM radii out.
        placeFromTerrain(state, visit, terrain, target, radius);
        const [ox, oy, oz] = [camera.x - target.x, camera.y - target.y, camera.z - target.z];
        const length = Math.hypot(ox, oy, oz) || 1;
        visit.yaw = Math.atan2(-ox, -oz);
        visit.pitch = (0, whereabouts_1.clampPitch)(Math.asin(Math.max(-1, Math.min(1, -oy / length))));
        const room = Number.isNaN(state.aim.r) ? Math.min(state.w, state.h) / 2 : state.aim.r;
        const zoom = (terrain_1.CAMERA_FROM * 1.0005 * radius) / Math.max(1e-9, (0, framing_1.visitDistance)(state, visit, values, room, 1));
        visit.zoom = zoom;
        visit.shown = zoom;
        visit.swing = 0;
        // Back in orbit it goes on being kept to the day side, unless a hand has been on it.
        if (terrain.sun !== null)
            Object.assign(visit, { heading: visit.yaw, lean: visit.pitch });
        visit.terrain = null;
        // (The orbit holds the world upright, the ground let it lie any way round: the picture turned by up to 175 degrees at once.)
        visit.carry = true;
        return false;
    }
    placeFromTerrain(state, visit, terrain, target, radius);
    state.velocity = (Math.hypot(camera.x - state.lastCamera.x, camera.y - state.lastCamera.y, camera.z - state.lastCamera.z) * 60) / state.ruler.g;
    return true;
}
/** H3: the pointer's (u, v) on the terrain camera's screen (half-heights from the middle), the middle without one. */
const terrainPoint = (state, env) => {
    const pointer = env?.pointer ?? null;
    return pointer === null ? [0, 0] : terrainUV(state, pointer.x, pointer.y);
};
exports.terrainPoint = terrainPoint;
