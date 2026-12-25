"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.FOLLOW_SKIM_SIZE = exports.dayPitch = exports.DAY_ASIDE = exports.sunward = void 0;
exports.flightSeconds = flightSeconds;
exports.goTo = goTo;
exports.endFlight = endFlight;
exports.swallowed = swallowed;
exports.keepDay = keepDay;
exports.letEyeGo = letEyeGo;
exports.goToHeart = goToHeart;
exports.leaveVisit = leaveVisit;
exports.nearestTo = nearestTo;
exports.flyBack = flyBack;
const turns_1 = require("./turns");
const terrain_1 = require("./terrain");
const giants_1 = require("./giants");
const universe_1 = require("./universe");
const stretch_1 = require("./stretch");
const loose_1 = require("./loose");
const framing_1 = require("./framing");
const new_stars_1 = require("./new-stars");
const state_1 = require("./state");
const whereabouts_1 = require("./whereabouts");
/** OMEGA: a flight this far (the galaxy's units) takes `FLIGHT_SECONDS`; every doubling of that, `FLIGHT_DOUBLED` more. */
const FLIGHT_NEAR = 250;
const FLIGHT_SECONDS = 4;
const FLIGHT_DOUBLED = 1.5;
const FLIGHT_LONGEST = 9;
/** To another body of the same system, the shortest. */
const FLIGHT_SHORTEST = 2.5;
/** OMEGA: how many seconds a flight that long takes, so that far feels far; `same`: to a body of the system already at. */
function flightSeconds(far, same) {
    if (far > FLIGHT_NEAR)
        return Math.min(FLIGHT_LONGEST, FLIGHT_SECONDS + FLIGHT_DOUBLED * Math.log2(far / FLIGHT_NEAR));
    return same ? FLIGHT_SHORTEST + (FLIGHT_SECONDS - FLIGHT_SHORTEST) * (far / FLIGHT_NEAR) : FLIGHT_SECONDS;
}
function goTo(state, k, values, planet = -1, rolled = false) {
    const rush = (0, state_1.rushMode)(values) || state.rushing;
    const system = state.systems[k];
    (0, whereabouts_1.middleOf)(state, k, rush, whereabouts_1.visitAt);
    const { camera } = state;
    const was = state.visit;
    const same = was !== null && was.system === k;
    // (THE HOLE IS FAR: on the way to it the zoom is told in the hole's own small unit: a hundred million of those is no zoom of a sun's.)
    const keeps = same && was.planet === planet && was.heart?.truly === undefined;
    // G1: the camera goes into this system's ruler now, so the flight starts from where it is in the numbers it ends in.
    if (!same)
        (0, whereabouts_1.syncRuler)(state, whereabouts_1.visitAt, (0, whereabouts_1.starsOf)(state) === 1 ? -1 : k);
    // Coming in from where the camera is: the orbit starts on the near side, a little above.
    const dx = whereabouts_1.visitAt.x - camera.x;
    const dz = whereabouts_1.visitAt.z - camera.z;
    const yaw = same ? was.yaw : Math.atan2(dx, dz);
    const pitch = same ? was.pitch : -0.32;
    const distance = Math.hypot(dx, whereabouts_1.visitAt.y - camera.y, dz);
    state.visit = {
        system: k,
        planet,
        yaw,
        pitch,
        // The wheel's nearness is kept only while it stays on the same body: a new one starts where it fits the view.
        zoom: keeps ? was.zoom : 1,
        shown: keeps ? was.shown : 1,
        swing: keeps ? was.swing : 0,
        // Which repeat: where it is seen, less where it is (POWERS may have pushed it).
        ox: whereabouts_1.visitAt.x - system.x - state.sb.off[k * 3],
        oy: whereabouts_1.visitAt.y - system.y - state.sb.off[k * 3 + 1],
        oz: whereabouts_1.visitAt.z - system.z - state.sb.off[k * 3 + 2],
        arrive: 0,
        // (By how far it is in the galaxy, whichever ruler the camera is in.)
        seconds: same ? 1.3 : 1.6 + Math.min(2.2, distance / state.ruler.g / 260),
        from: (0, whereabouts_1.poseOf)(camera),
    };
    // OMEGA, outside RUSH, not by the wheel: by how far off it is. (Looked at afresh from close by, what is already followed is soon there.)
    if (state.features.omega && !rush && !rolled) {
        state.visit.clicked = true;
        (0, whereabouts_1.visitTarget)(state, state.visit, whereabouts_1.visitAt);
        // (A flight from another system by how far it is in the galaxy; one inside the system by the system's own numbers.)
        const far = Math.hypot(whereabouts_1.visitAt.x - camera.x, whereabouts_1.visitAt.y - camera.y, whereabouts_1.visitAt.z - camera.z) / (same ? 1 : state.ruler.g);
        if (!same || was.planet !== planet || was.heart !== undefined || far > FLIGHT_NEAR)
            state.visit.seconds = flightSeconds(far, same);
    }
    if (state.features.omega && planet >= 0)
        toDaySide(state, state.visit, values);
    // M1: the flight's first frame turns from where the last visit looked (its own facing: the camera as drawn has the road's
    // leftover turn on it, which the road adds again on top). Not from the ground: the terrain camera held the view there, and
    // `looked` is where the orbit last looked (the first frame then turns from the camera as drawn, `visitStep`).
    if (state.features.omega && was !== null && was.looked !== undefined && (was.terrain === undefined || was.terrain === null)) {
        state.visit.looked = [was.looked[0], was.looked[1], was.looked[2]];
        state.visit.behind = true;
    }
    // OMEGA: a planet of what the road follows remembers the cell its sun was kept at, for the way out (`stepOut`).
    if (state.features.omega && planet >= 0 && was !== null && was.system === k && was.off !== undefined) {
        Object.assign(state.visit, { off: was.off, trail: was.trail ?? [], twist: was.twist });
    }
    if (!state.visited.includes(k))
        state.visited.push(k);
    // DISCOVERY: the first time ever (in this browser) is a find, and written down.
    if (state.atlas[k] === 0) {
        state.atlas[k] = 1;
        state.atlasCount += 1;
        state.newFind = k;
        (0, new_stars_1.keepAtlas)(state);
    }
    state.back = 0;
    state.hyper = 0;
}
/** OMEGA: a roll or a drag ends a flight where it is: what it was going to stays what is followed, looked at from there. */
function endFlight(state, values) {
    const { visit, camera } = state;
    if (visit === null || visit.clicked !== true || visit.arrive >= 1)
        return;
    (0, whereabouts_1.visitTarget)(state, visit, whereabouts_1.visitAt);
    const room = Number.isNaN(state.aim.r) ? Math.min(state.w, state.h) / 2 : state.aim.r;
    const off = () => Math.hypot(whereabouts_1.visitAt.x - camera.x, whereabouts_1.visitAt.y - camera.y, whereabouts_1.visitAt.z - camera.z) / Math.max(1e-6, (0, framing_1.visitDistance)(state, visit, values, room, 1));
    if (visit.planet < 0)
        state.halt?.(state, visit, values);
    if (visit.arrive >= 1)
        return;
    (0, whereabouts_1.visitTarget)(state, visit, whereabouts_1.visitAt);
    const [dx, dy, dz] = [whereabouts_1.visitAt.x - camera.x, whereabouts_1.visitAt.y - camera.y, whereabouts_1.visitAt.z - camera.z];
    const zoom = Math.max((0, framing_1.zoomLeast)(state, visit, values), off());
    // (The view only turns the rest of the way to face it.)
    state.visit = { ...visit, yaw: Math.atan2(dx, dz), pitch: (0, whereabouts_1.clampPitch)(Math.atan2(dy, Math.hypot(dx, dz))), zoom, shown: zoom, swing: 0, from: (0, whereabouts_1.poseOf)(camera), arrive: 0, seconds: END_SECONDS, clicked: false };
}
const END_SECONDS = 1.2;
exports.sunward = { x: 0, y: 0, z: 0 };
/** How far round from straight under its sun a planet is first seen from, in radians: the sun behind you and off to one side. */
exports.DAY_ASIDE = 0.62;
/** How fast the view goes round with it after that, in radians a second, to keep to its day side. */
const DAY_TURN = 0.45;
/** The pitch that looks down the way the sun (`out` away, `sunward`) shines on a planet, from a little above it. */
const dayPitch = (out) => (0, whereabouts_1.clampPitch)(Math.max(-0.9, Math.min(0.9, Math.asin(Math.max(-1, Math.min(1, exports.sunward.y / out))) * 0.85 - 0.16)));
exports.dayPitch = dayPitch;
/**
 * OMEGA: a planet is arrived at on its day side. The camera comes to rest between the planet and its sun, the sun behind it
 * and off to the side that is the shorter way round: never further from the planet than the sun is (the small inner ones are
 * seen from nearer than usual), and from further round still where that would be up against the sun.
 */
function toDaySide(state, visit, values) {
    const system = state.systems[visit.system];
    const planet = system.planets[visit.planet];
    if (planet === undefined)
        return;
    (0, universe_1.placeOnOrbit)(planet, (0, state_1.simTime)(state), exports.sunward);
    const yaw = Math.atan2(exports.sunward.x, exports.sunward.z);
    // (How far out it will be by then: one that goes round fast has gone a good way.)
    (0, universe_1.placeOnOrbit)(planet, (0, state_1.simTime)(state) + visit.seconds * (values.backwards === true ? -1 : 1) * (state.simRate ?? (0, state_1.num)(values, 'time')), exports.sunward);
    const out = Math.max(1e-6, Math.hypot(exports.sunward.x, exports.sunward.y, exports.sunward.z));
    const size = (0, whereabouts_1.sizeOf)(state, values);
    // The bare patch and the view's width as they will be followed (flown straight to from roaming, neither is set yet).
    const room = Number.isNaN(state.aim.x) ? Math.min(state.w, state.h) / 2 : state.aim.r;
    const usual = (0, framing_1.visitDistance)(state, visit, values, room, 1) * ((Math.max(state.w, state.h) * 0.55) / state.camera.focal);
    // (RT3: at true sizes a world close in to its sun is come to as near as the knob's size always made it, and its sun is as far off as it is drawn.)
    const [nearer, sunOut] = (0, whereabouts_1.readableIn)(state) ? [0.5 + 0.5 * (0, state_1.num)(values, 'size'), out * stretch_1.RATIOS.SUN] : [1, out];
    const distance = Math.min(usual, Math.max(out * 0.6, planet.radius * size * nearer * 3.2) / nearer);
    visit.first = visit.zoom = visit.shown = distance / usual;
    visit.swing = 0;
    visit.lean = visit.pitch = (0, exports.dayPitch)(out);
    let aside = exports.DAY_ASIDE;
    while (aside < 1.35 && Math.hypot(Math.cos(aside) * sunOut - distance, Math.sin(aside) * sunOut) < system.radius * size * 2.4)
        aside += 0.1;
    const away = (side) => Math.abs(turnBetween(visit.yaw, yaw + side));
    visit.aside = away(aside) <= away(-aside) ? aside : -aside;
    visit.heading = visit.yaw = yaw + visit.aside;
}
/** Whether a planet passes inside its own sun (or within `room` of its radii), both as big as SIZE draws them. */
function swallowed(state, k, n, values, room = 1.1, size = (0, whereabouts_1.sizeOf)(state, values)) {
    const system = state.systems[k];
    const planet = system.planets[n];
    return planet.a * (1 - planet.e) < system.radius * size * room;
}
/** What FOLLOW takes a sun's size to be when it skips the worlds skimming it: the default SIZE's 3 (at true size the sun is drawn 3 times smaller, but the innermost worlds go round faster than the day side can be held, `DAY_TURN`). An EYE world is never skipped so: `keepEye` keeps up with it. */
exports.FOLLOW_SKIM_SIZE = 3;
/** The way round from one heading to another, the short way. */
const turnBetween = (a, b) => Math.atan2(Math.sin(b - a), Math.cos(b - a));
/**
 * The orbit's heading and pitch kept on the day side: at once while flying there (the planet goes on round its sun meanwhile), then
 * no faster than `DAY_TURN`, so the sky does not whirl round an inner planet. LOOK AROUND lets it be meanwhile.
 * Over once it has been turned by hand. Wheeled in, it goes on (and `keepOver` after it, down to the ground).
 */
function keepDay(state, visit, values) {
    const planet = state.systems[visit.system].planets[visit.planet];
    if (planet === undefined)
        return;
    if ((0, terrain_1.isEyeBody)((0, turns_1.turnBody)(state.systems, visit.system, visit.planet)))
        return keepEye(state, visit, planet, values);
    // (One EDIT has set turning is any planet again.)
    visit.eye = undefined;
    (0, universe_1.placeOnOrbit)(planet, (0, state_1.simTime)(state), exports.sunward);
    const line = Math.atan2(exports.sunward.x, exports.sunward.z);
    visit.ringside = (0, giants_1.ringside)(state.systems, visit.system, visit.planet, visit.deck, line, exports.sunward, (0, turns_1.equatorOf)(state.systems, visit.system, visit.planet), visit.ringside ?? null);
    const turn = turnBetween(visit.yaw, line + (visit.ringside?.aside ?? visit.aside ?? 0));
    visit.yaw += visit.arrive < 1 ? turn : Math.max(-DAY_TURN / 60, Math.min(DAY_TURN / 60, turn));
    visit.heading = visit.yaw;
    const tip = (visit.ringside?.pitch ?? (0, exports.dayPitch)(Math.max(1e-6, Math.hypot(exports.sunward.x, exports.sunward.y, exports.sunward.z)))) - visit.pitch;
    visit.pitch += visit.arrive < 1 ? tip : Math.max(-DAY_TURN / 60, Math.min(DAY_TURN / 60, tip));
    visit.lean = visit.pitch;
}
/**
 * FOLLOW AN EYE WORLD (Luke, 2026-12-22, of two films: the view goes round with the world, the stars turning behind, the eye staying in sight).
 * Its one face is always to its sun, so the day side kept is the eye kept; it goes round in 7 to 13 seconds, faster than DAY_TURN. The view may turn
 * EYE_OVER times as fast as the world goes round on average: on a stretched orbit it lets the world get ahead where it rushes past its sun and has
 * caught up after (30 seconds on each of 18 EYE worlds: the eye within 60 degrees of the middle of what is seen 97% of the time, out of sight 1% or less;
 * worked out over 236 of them, turning faster than this wins nothing).
 * With TIME so high that a world goes round faster than EYE_MOST the old limit holds, or the sky would whirl. Its speed never jumps: EYE_EASE.
 */
const EYE_OVER = 1.5;
/** The fastest a world may go round (radians a second, on average) and still be kept up with. */
const EYE_MOST = 1;
/** How fast the view's turning may itself change (radians a second, a second), and how hard it closes a gap (of the gap, a second). */
const EYE_EASE = 2;
const EYE_CLOSE = 3;
/** `rate` toward `want`, no more than `most`, by no more than EYE_EASE allows a frame. */
const eased = (rate, want, most) => rate + Math.max(-EYE_EASE / 60, Math.min(EYE_EASE / 60, Math.max(-most, Math.min(most, want)) - rate));
/** `keepDay` for an EYE world, on the flight there too (so arriving is no change of speed). */
function keepEye(state, visit, planet, values) {
    // (How much of the orbits' time goes by a second, signed: `stepStars`.)
    const flow = (values.backwards === true ? -1 : 1) * (state.simRate ?? (0, state_1.num)(values, 'time')) * state.ease;
    const heading = (time) => {
        (0, universe_1.placeOnOrbit)(planet, time, exports.sunward);
        return [Math.atan2(exports.sunward.x, exports.sunward.z), (0, exports.dayPitch)(Math.max(1e-6, Math.hypot(exports.sunward.x, exports.sunward.y, exports.sunward.z)))];
    };
    const [line, tip] = heading((0, state_1.simTime)(state));
    const [lineNext, tipNext] = heading((0, state_1.simTime)(state) + flow / 60);
    const [goes, tips] = [turnBetween(line, lineNext) * 60, (tipNext - tip) * 60];
    const round = Math.abs(planet.n * flow);
    // (Too fast to be kept up with: arrived at on its day side all the same, as every planet is.)
    if (visit.arrive < 1 && round > EYE_MOST) {
        visit.heading = visit.yaw = line + (visit.aside ?? 0);
        visit.lean = visit.pitch = tip;
        visit.eye = undefined;
        return;
    }
    const most = round <= EYE_MOST ? Math.max(DAY_TURN, round * EYE_OVER) : DAY_TURN;
    // (Begun at the world's own speed: a view that sets off with it, or comes back up from its ground, turns with it already.)
    const was = visit.eye ?? { turn: Math.max(-most, Math.min(most, goes)), tip: Math.max(-most, Math.min(most, tips)) };
    visit.eye = {
        turn: eased(was.turn, goes + turnBetween(visit.yaw, line + (visit.aside ?? 0)) * EYE_CLOSE, most),
        tip: eased(was.tip, tips + (tip - visit.pitch) * EYE_CLOSE, most),
    };
    visit.heading = visit.yaw += visit.eye.turn / 60;
    visit.lean = visit.pitch = (0, whereabouts_1.clampPitch)(visit.pitch + visit.eye.tip / 60);
}
/** The view of an EYE world taken in hand: the turning it was kept up with runs down, it does not stop dead. A press that turns nothing lets it go on after. */
function letEyeGo(visit) {
    if (visit.eye === undefined)
        return;
    const kept = visit.heading === visit.yaw && visit.lean === visit.pitch;
    visit.eye = { turn: eased(visit.eye.turn, 0, 0), tip: eased(visit.eye.tip, 0, 0) };
    visit.yaw += visit.eye.turn / 60;
    visit.pitch = (0, whereabouts_1.clampPitch)(visit.pitch + visit.eye.tip / 60);
    if (kept)
        [visit.heading, visit.lean] = [visit.yaw, visit.pitch];
}
/**
 * OMEGA, TO THE HEART: flown to the galaxy's giant hole, looked at as a sun is (`k`: a system beside it, whose readings the
 * visit gives). Nothing in a galaxy with none.
 */
function goToHeart(state, k, values) {
    const heart = state.holes.find((hole) => hole.giant === true);
    if (heart === undefined || state.systems[k] === undefined)
        return;
    goTo(state, k, values);
    // (G1: the heart is the galaxy's: its flight is in the galaxy's numbers, so the camera leaves the system's ruler first.)
    (0, whereabouts_1.syncRuler)(state, undefined, -1);
    const visit = state.visit;
    const { camera } = state;
    (0, whereabouts_1.seenAt)(state, heart.x, heart.y, heart.z, whereabouts_1.visitAt);
    const [dx, dy, dz] = [whereabouts_1.visitAt.x - camera.x, whereabouts_1.visitAt.y - camera.y, whereabouts_1.visitAt.z - camera.z];
    visit.heart = heart;
    // GRAND: from already nearer than it is come to, on in, not back out.
    const unit = (0, framing_1.visitDistance)(state, visit, values, Number.isNaN(state.aim.x) ? Math.min(state.w, state.h) / 2 : state.aim.r, 1);
    const zoom = (0, framing_1.grandly)(state) ? Math.min(1, Math.max((0, framing_1.zoomLeast)(state, visit, values) * 1.5, (Math.hypot(dx, dy, dz) * 0.8) / unit)) : 1;
    Object.assign(visit, { yaw: Math.atan2(dx, dz), pitch: Math.max(-0.5, Math.min(-0.16, Math.atan2(dy, Math.hypot(dx, dz)))), zoom, shown: zoom, swing: 0, seconds: (0, framing_1.grandly)(state) ? heart.truly === undefined ? GRAND_SECONDS : Math.min(FAR_MOST, Math.max(GRAND_SECONDS, Math.log(Math.hypot(dx, dy, dz) / (unit * zoom)) / Math.log(1.25) / FAR_ROLLS)) : HEART_SECONDS });
}
/** How long the flight to the heart takes. */
const HEART_SECONDS = 3;
const GRAND_SECONDS = 6;
/** THE HOLE IS FAR: the key goes the wheel's own way, so many of its rolls a second, in no more than so many seconds. */
const FAR_ROLLS = 9;
const FAR_MOST = 10;
/** Back to the wide view: the drift's loop (flown back to) or, in RUSH, on along the way the camera faces. */
function leaveVisit(state) {
    if (state.visit === null)
        return;
    state.visit = null;
    (0, whereabouts_1.syncRuler)(state);
    // (In the galaxy's numbers: the drift's flight back is; a system attended keeps its ruler past the visit.)
    state.backFrom = (0, whereabouts_1.poseOf)((0, whereabouts_1.galaxyCamera)(state));
    state.back = whereabouts_1.BACK_SECONDS;
    state.velocity = 0;
    state.lastX.fill(Number.NaN);
    state.dustX.fill(Number.NaN);
}
/** The systems in sight now (SYSTEMS), each with how far it is from a place. */
function nearestTo(state, values, x, y, z, skip, test = () => true) {
    const count = Math.min(state.systems.length, Math.round((0, state_1.num)(values, 'systems')));
    const rush = (0, state_1.rushMode)(values) || state.rushing;
    // (G1: the place and the camera are in the camera's numbers; the suns are measured in the galaxy's.)
    const camera = (0, whereabouts_1.galaxyCamera)(state);
    if (state.ruler.of >= 0) {
        const f = (0, whereabouts_1.rulerAt)(state, state.ruler.of);
        const g = state.ruler.g;
        [x, y, z] = [f.x + (x - f.x) / g, f.y + (y - f.y) / g, f.z + (z - f.z) / g];
    }
    let best = -1;
    let bestScore = Infinity;
    for (let k = 0; k < (0, state_1.sunTop)(state, count); k += 1) {
        if (!(0, state_1.sunOn)(state, k, count))
            continue; // SKY
        if (skip.includes(k) || (0, loose_1.gone)(state.sb, k) || !test(k))
            continue;
        (0, whereabouts_1.middleOf)(state, k, rush, whereabouts_1.visitAt);
        const dx = whereabouts_1.visitAt.x - x;
        const dy = whereabouts_1.visitAt.y - y;
        const dz = whereabouts_1.visitAt.z - z;
        const d = Math.hypot(dx, dy, dz);
        // Ahead counts for more than behind: the nearest one you can see, rather than one just over your shoulder.
        const ahead = (whereabouts_1.visitAt.x - camera.x) * camera.fx + (whereabouts_1.visitAt.y - camera.y) * camera.fy + (whereabouts_1.visitAt.z - camera.z) * camera.fz;
        const score = d * (ahead > 0 ? 1 : 2.5);
        if (score < bestScore)
            [best, bestScore] = [k, score];
    }
    return best;
}
/** After WIDE in DRIFT: the drift's loop is where the camera is going, flown to from where the visit left it. */
function flyBack(state) {
    if (state.back <= 0)
        return;
    state.back = Math.max(0, state.back - 1 / 60);
    const k = (0, whereabouts_1.ease)(1 - state.back / whereabouts_1.BACK_SECONDS);
    const { camera } = state;
    const from = state.backFrom;
    camera.x = from.x + (camera.x - from.x) * k;
    camera.y = from.y + (camera.y - from.y) * k;
    camera.z = from.z + (camera.z - from.z) * k;
    camera.yaw = (0, whereabouts_1.turnToward)(from.yaw, camera.yaw, k);
    camera.pitch = from.pitch + (camera.pitch - from.pitch) * k;
    (0, universe_1.aimCamera)(camera);
}
