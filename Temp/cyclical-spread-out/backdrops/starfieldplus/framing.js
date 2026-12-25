"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.pulledBack = exports.radiusOf = exports.LIMB_FROM = exports.SKY_FROM = exports.SKYLINE = exports.viewOut = exports.waysOut = exports.planetMost = exports.MOONS_FRAME = exports.BRACKET_LIGHT = exports.BRACKET = exports.PULL_FAR = exports.ZOOM_SYSTEM = exports.grandly = exports.HEART_NEAREST = void 0;
exports.heartStep = heartStep;
exports.visitDistance = visitDistance;
exports.zoomMoons = zoomMoons;
exports.topOf = topOf;
exports.zoomMost = zoomMost;
exports.outOf = outOf;
exports.outerStep = outerStep;
exports.zoomLeast = zoomLeast;
exports.skylineZoom = skylineZoom;
exports.bareSpot = bareSpot;
const air_1 = require("./air");
const grand_1 = require("./grand");
const live_1 = require("./gas/live");
const hole_far_1 = require("./hole-far");
const portrait_1 = require("./portrait");
const powers_1 = require("./powers");
const near_ways_1 = require("./near-ways");
const state_1 = require("./state");
const whereabouts_1 = require("./whereabouts");
/** TO THE HEART: how much of the view's width its black disc takes on arrival (a spiral's, HOME's: 18%; a giant's: 25%), and at the nearest. */
const heartShare = (r) => Math.min(0.25, Math.max(0.16, 0.18 + (r - 10) * 0.0125));
exports.HEART_NEAREST = 0.44;
/** Whether this state's giant hole is drawn GRAND (OMEGA's; never in RUSH, whose cosmos repeats). */
const grandly = (state) => grand_1.GRAND.on && state.features.omega && !state.rushing;
exports.grandly = grandly;
/**
 * The wheel's notch out at OMEGA's giant hole, as a factor of the distance (a notch in goes the same way back): HEART_WHEEL's
 * share of a notch from ARRIVE_AT in (as it always was), growing smoothly to OMEGA's whole notch at HEART_STEP_TO times as
 * far; null where it is not the heart's. CYCLICAL's road takes it too (`../cyclical/road.ts`), so a roll out goes back the
 * way a roll in came.
 */
function heartStep(state, visit) {
    // (THE HOLE IS FAR: every roll of the way is a roll like any other.)
    if (visit.heart === undefined || visit.heart.truly !== undefined || !(0, exports.grandly)(state))
        return null;
    const k = Math.min(1, Math.max(0, Math.log(Math.max(1, visit.zoom)) / Math.log(grand_1.HEART_STEP_TO)));
    return Math.pow(1.22, grand_1.HEART_WHEEL * (1 - k)) * Math.pow(1.25, k);
}
/** How far out a world's outermost moon goes round: as its rail was laid, for one off its rails (`loose.ts`). */
const outermost = (planet) => {
    const moon = planet.moons[planet.moons.length - 1];
    return moon.loose?.a ?? moon.a;
};
/** How far out the camera sits: the whole system in view for a sun, the planet and its moons for a planet; times the zoom. */
function visitDistance(state, visit, values, room, zoom = visit.zoom) {
    const system = state.systems[visit.system];
    // GRAND (`./grand.ts`): so many of the hole's own radii, farther for a small bare patch of desk.
    if (visit.heart !== undefined && (0, exports.grandly)(state))
        return (0, grand_1.radiiOff)((0, hole_far_1.darkOf)(visit.heart), grand_1.ARRIVE_AT) * Math.max(1, Math.min(state.w, state.h) / 2 / Math.max(8, room)) * zoom;
    if (visit.heart !== undefined)
        return ((visit.heart.r * state.camera.focal) / (heartShare(visit.heart.r) * Math.min(state.w / 2, (room * state.w) / Math.min(state.w, state.h)))) * zoom;
    const size = (0, whereabouts_1.sizeOf)(state, values);
    // How far from its middle what is shown reaches: the whole system, or a planet and its moons.
    let extent;
    // (G2: the system drawn SUN times as wide; a visit that follows a SPOT, the galaxy's middle a dive arrives on, is in the GALAXY's ruler and keeps today's width here: with the last system's reach x 52 in its unit zoomMost fell to its floor and the camera arrived farther out than the galaxy's far end, so the hand-over's depth dropped: STARFIELD, 2026-12-19.)
    if (visit.planet < 0)
        extent = system.reach * (visit.spot !== undefined ? 1 : (0, whereabouts_1.sunIn)(state)) * 1.1 + system.radius * size * 2;
    else {
        const planet = system.planets[visit.planet];
        if ((0, whereabouts_1.readableIn)(state)) {
            // RT3, THE FRAMINGS (rule 8): the sum as it is worked with the true sun off, the SIZE knob's own number and the moons where that draws them; then
            // the camera that many times nearer. So the world is as wide on the screen as it always was on arrival, and nothing is drawn bigger than it is.
            const knob = 0.5 + 0.5 * (0, state_1.num)(values, 'size');
            const rails = values.moons === true && planet.moons.length > 0 ? (outermost(planet) + (0, whereabouts_1.moonsOut)(planet, knob)) * 1.15 : 0;
            return (((Math.max(planet.radius * knob * 3.5, rails) + 0.3) / knob) * state.camera.focal * zoom) / Math.max(8, room);
        }
        const moons = values.moons === true && planet.moons.length > 0 ? (outermost(planet) + (state.features.omega ? (0, whereabouts_1.moonsOut)(planet, size) : 0)) * (0, whereabouts_1.moonScaleOf)(state, planet) * 1.15 : 0;
        extent = Math.max(planet.radius * size * 3.5, moons) + 0.3;
    }
    // Far enough out that it fits the bare patch of desk it is shown in (`room`: that patch's half-width, in dots).
    return ((extent * state.camera.focal) / Math.max(8, room)) * zoom;
}
/**
 * NEVER LOST and the PULL-BACK (R1201-14 step 1; Luke, 2026-12-01: "currently when zooming out too far in starfield you loose
 * track of and despawn the star you were looking at"). A sun's zoom runs to ZOOM_SYSTEM as it always did; rolled out past it
 * the camera keeps backing away from the sun it follows, through the far stages, until it is PULL_FAR off and the whole cloud
 * is a disc of coloured stars round it, marked by a dotted bracket. It never leaves by itself: ESC, WIDE or a click on the
 * empty sky does. In RUSH the cosmos repeats every REPEAT, so it backs away only to PULL_FAR_RUSH, short of half a repeat,
 * where the repeat drawn would stop being the one followed. A planet's zoom still ends at ZOOM_SYSTEM (out a step: its sun).
 */
exports.ZOOM_SYSTEM = 6;
exports.PULL_FAR = 3400;
const PULL_FAR_RUSH = 380;
/** The bracket's corners, in cells from the sun followed, and its light at full strength. */
exports.BRACKET = 4;
exports.BRACKET_LIGHT = 0.55;
/** RT3: the outermost moon's rail, at its true distance, takes this share of the view's half-width in "a world with its moons". */
exports.MOONS_FRAME = 0.8;
/**
 * A WORLD WITH ITS MOONS (rule 8): the zoom at which its outermost moon's rail is MOONS_FRAME of the view. Null with the true sun off, for a sun, and
 * for a world with no moon (or the moons switched off).
 */
function zoomMoons(state, visit, values) {
    if (!(0, whereabouts_1.readableIn)(state) || visit.planet < 0 || visit.heart !== undefined || values.moons !== true)
        return null;
    const planet = state.systems[visit.system].planets[visit.planet];
    if (planet.moons.length === 0)
        return null;
    const last = planet.moons[planet.moons.length - 1];
    const room = Math.max(8, Number.isNaN(state.aim.r) ? Math.min(state.w, state.h) / 2 : state.aim.r);
    const away = ((outermost(planet) * (1 + (last.loose === undefined ? last.e : 0)) + (0, whereabouts_1.moonsOut)(planet, (0, whereabouts_1.sizeOf)(state, values))) * (0, whereabouts_1.moonScaleOf)(state, planet) * state.camera.focal) / (exports.MOONS_FRAME * room);
    return away / Math.max(1e-6, visitDistance(state, visit, values, room, 1));
}
/** How far out a planet's own visit goes: ZOOM_SYSTEM; at true sizes to its moons' framing, when that is farther (the wheel stops there, and steps out to its sun from there). */
const planetMost = (state, visit, values) => Math.max(exports.ZOOM_SYSTEM, zoomMoons(state, visit, values) ?? 0, near_ways_1.NEAR_WAYS.on && (0, exports.waysOut)(state, visit) ? topOf(state, visit, values) : 0);
exports.planetMost = planetMost;
/** NEAR WAYS: whether a world is rolled out from to its sun by the way one came (`world-way.ts`). */
const waysOut = (state, visit) => (0, near_ways_1.nearly)('way') && (0, whereabouts_1.readableIn)(state) && !state.rushing && visit.planet >= 0 && visit.heart === undefined;
exports.waysOut = waysOut;
/** NEAR WAYS: the zoom at which its sun takes over from a world: where the world was taken up, or else where it is as far off as its whole system is seen from. */
function topOf(state, visit, values) {
    if (visit.way !== undefined)
        return visit.way.top;
    const room = Math.max(8, Number.isNaN(state.aim.r) ? Math.min(state.w, state.h) / 2 : state.aim.r);
    return (state.systems[visit.system].reach * (0, whereabouts_1.sunIn)(state) * 1.1 * state.camera.focal) / room / Math.max(1e-9, visitDistance(state, visit, values, room, 1));
}
/** How far out the wheel may take this visit: `planetMost` for a planet, the PULL-BACK's end for a sun. */
function zoomMost(state, visit, values) {
    if (visit.planet >= 0)
        return (0, exports.planetMost)(state, visit, values);
    const room = Number.isNaN(state.aim.r) ? Math.min(state.w, state.h) / 2 : state.aim.r;
    const unit = visitDistance(state, visit, values, room) / visit.zoom;
    // R12: a galaxy with a portrait ends where it is as big as the cosmos's oval of it.
    const farthest = state.portrait !== null ? (0, portrait_1.farEnd)(state.portrait, state.camera.focal) : exports.PULL_FAR * state.span;
    // G1: those are galaxy distances; a sun's visit is in its system's ruler, where the galaxy is STARS times as far.
    const g = visit.heart === undefined && visit.spot === undefined ? (0, whereabouts_1.starsOf)(state) : 1;
    return Math.max(exports.ZOOM_SYSTEM, ((state.rushing ? PULL_FAR_RUSH : farthest) * g) / Math.max(visit.heart?.truly === undefined ? 1e-6 : 1e-30, unit));
}
/**
 * R12's roll, 0 to 1, at zoom `shown` of a visit whose pull-back ends at `most`: by how far out the camera is in the GALAXY
 * (G1: a sun's visit zooms in its system's ruler, the galaxy STARS times as far, so its zooms are taken back to the galaxy's;
 * the first STARS times out from the system is the gulf, the roll not begun). The gear off: `outwards` as it was.
 */
function outOf(state, visit, shown, most) {
    // (Section 24: the gulf is STARS rolls of the zoom, not STARS x SUN: the unit already carries the true sun width (`visitDistance`), so the
    // roll starts as far out in the galaxy as it does with the true width off.)
    // (THE HOLE IS FAR: a visit to it zooms in its own small unit: taken back to the one it had.)
    const g = visit.heart !== undefined ? (0, hole_far_1.heartGear)(visit.heart) : visit.spot === undefined ? (0, whereabouts_1.starsOf)(state) / (0, whereabouts_1.sunIn)(state) : 1;
    return (0, portrait_1.outwards)(shown / g, exports.ZOOM_SYSTEM, most / g);
}
/** The zoom at which the hole gone to is as far off as it is now, on the flight there. */
function zoomFrom(state, visit, values) {
    const [camera, heart] = [(0, whereabouts_1.galaxyCamera)(state), visit.heart ?? { x: 0, y: 0, z: 0 }];
    const room = Number.isNaN(state.aim.r) ? Math.min(state.w, state.h) / 2 : state.aim.r;
    return Math.hypot(camera.x - heart.x, camera.y - heart.y, camera.z - heart.z) / Math.max(1e-30, visitDistance(state, visit, values, room, 1));
}
/** R12: how far out the view is now: by the zoom drawn, and eased across from the last visit's through a flight (or back to the drift's loop). */
function outerStep(state, values) {
    const { outer, visit, portrait } = state;
    if (portrait === null)
        return 0;
    if (outer.visit !== visit)
        [outer.visit, outer.from] = [visit, outer.p];
    // (Left before its end, such a flight's view comes the rest of the way at a gentle pace.)
    let lag = state.rushing ? 0 : Math.max(0, (outer.lag ?? 0) - LAG_STEP);
    if (state.rushing)
        outer.p = 0;
    else if (visit === null)
        outer.p = outer.from * (0, whereabouts_1.ease)(Math.max(0, state.back / whereabouts_1.BACK_SECONDS));
    else {
        const p = visit.planet >= 0 ? 0 : outOf(state, visit, visit.shown, zoomMost(state, visit, values));
        outer.p = outer.from + (p - outer.from) * (0, whereabouts_1.ease)(visit.arrive);
        // (THE HOLE IS FAR: the flight to it comes ten thousand million times nearer, most of the galaxy in its first second. By the time gone alone one was still outside it
        // while standing in its heart, whose light, as wide as from outside, lay over the whole screen for four seconds: so what is drawn is no farther out than the wheel has
        // it from there. The view itself, its roll and where it looks, goes over in the flight's own time as it did: `lag`.)
        if (visit.heart?.truly !== undefined && visit.arrive < 1) {
            const view = outer.p;
            outer.p = Math.max(Math.min(p, view), Math.min(view, outOf(state, visit, zoomFrom(state, visit, values), zoomMost(state, visit, values))));
            lag = view - outer.p;
        }
        // (OMEGA's road: another sun followed is a little differently far out; made up over a few steps, so nothing jumps.)
        if (outer.slip !== undefined && outer.slip !== 0) {
            outer.p = Math.min(1, Math.max(0, outer.p + outer.slip));
            outer.slip = Math.abs(outer.slip) < 1e-3 ? 0 : outer.slip * 0.9;
        }
    }
    outer.lag = lag;
    if ((0, exports.viewOut)(state) <= portrait_1.RISE_FROM)
        outer.side = visit !== null && visit.pitch > 0 ? 1 : -1;
    return (0, exports.viewOut)(state);
}
/** How far out the view is by its roll and where it looks: as far as what is drawn (`outer.p`), but on the flight to a far hole, which it follows in its own time. */
const viewOut = ({ outer }) => outer.p + (outer.lag ?? 0);
exports.viewOut = viewOut;
/** The most of it made up in a picture once that flight is left. */
const LAG_STEP = 0.006;
/**
 * SKYLINE (R1201-40 push 3; Luke, 2026-12-01: "make it so planets have atmospheres and you can zoom up real close", and
 * 2026-12-02, to "how close can you zoom on a planet?": "Skyline (Recommended)"). On a planet the wheel goes on past the old
 * nearest zoom (0.2) until the camera is SKYLINE planet radii from its middle: the planet then reaches past the screen's edges
 * and the view tips up as it comes, so its curved edge, the air glowing on it, lies across the top third with space above.
 * The tipping starts at SKY_FROM radii. A sun's nearest zoom stays 0.2.
 */
exports.SKYLINE = 1.1;
exports.SKY_FROM = 2.4;
const ZOOM_NEAREST = 0.2;
/** From this many radii in, the planet followed is drawn at its true size close up (blended over one radius). */
exports.LIMB_FROM = 4;
/** A planet's radius as drawn (its SIZE knob counted). */
const radiusOf = (state, visit, values) => state.systems[visit.system].planets[visit.planet].radius * (0, whereabouts_1.sizeOf)(state, values);
exports.radiusOf = radiusOf;
/** How near the wheel may take this visit: 0.2 for a sun, and for a planet as near as SKYLINE (nearer than 0.2). */
function zoomLeast(state, visit, values) {
    if (visit.heart !== undefined) {
        // TO THE HEART: in to where its disc is as big as it gets (`HEART_NEAREST` of the height, in radius), and no nearer.
        const unit = visitDistance(state, visit, values, Number.isNaN(state.aim.r) ? Math.min(state.w, state.h) / 2 : state.aim.r) / visit.zoom;
        if ((0, exports.grandly)(state))
            return Math.min(1, (0, grand_1.radiiOff)((0, hole_far_1.darkOf)(visit.heart), grand_1.NEAREST_AT) / Math.max(visit.heart.truly === undefined ? 1e-6 : 1e-30, unit));
        return Math.min(1, (visit.heart.r * state.camera.focal) / (state.h * exports.HEART_NEAREST) / Math.max(1e-6, unit));
    }
    if (visit.planet < 0) {
        // SECTION 24: at the true width a sun is come up to by its own radii (its disc 62 cells across its radius as at width 1), not by a share of a unit grown about 52 times.
        if ((0, whereabouts_1.sunIn)(state) === 1 || visit.spot !== undefined)
            return ZOOM_NEAREST;
        const unit = visitDistance(state, visit, values, Number.isNaN(state.aim.r) ? Math.min(state.w, state.h) / 2 : state.aim.r) / visit.zoom;
        const sunR = (0, powers_1.sunRadiusOf)(state.sb, state.systems[visit.system], visit.system) * (0, whereabouts_1.sizeOf)(state, values);
        return Math.min(ZOOM_NEAREST, (sunR * state.camera.focal) / (62 * Math.max(1e-6, unit)));
    }
    // INTO THE AIR (DESCENT push 4): on down past SKYLINE to AIR_LOW (`air.ts`: the height over the ground follows the zoom).
    // (INTO A GAS WORLD: and into a great world's clouds, till no light is left.)
    if (air_1.AIR.on)
        return skylineZoom(state, visit, values) * ((0, live_1.goesIn)(state, visit.system, visit.planet) ? live_1.SHARE_LEAST : air_1.AIR_SHARE_LEAST);
    return Math.min(ZOOM_NEAREST, skylineZoom(state, visit, values));
}
/** The zoom that puts the camera SKYLINE radii from the planet visited's middle. */
function skylineZoom(state, visit, values) {
    const room = Number.isNaN(state.aim.r) ? Math.min(state.w, state.h) / 2 : state.aim.r;
    const unit = visitDistance(state, visit, values, room) / visit.zoom;
    return (exports.SKYLINE * (0, exports.radiusOf)(state, visit, values)) / Math.max(1e-6, unit);
}
/** How far into the PULL-BACK a visit is, 0 (at ZOOM_SYSTEM or nearer) to 1 (three times as far out and on). */
const pulledBack = (visit, drawn = false) => {
    if (visit === null || visit.planet >= 0)
        return 0;
    const zoom = (drawn ? visit.shown : visit.zoom) / (visit.heart === undefined ? 1 : (0, hole_far_1.heartGear)(visit.heart));
    return zoom <= exports.ZOOM_SYSTEM ? 0 : Math.min(1, Math.log(zoom / exports.ZOOM_SYSTEM) / Math.log(3));
};
exports.pulledBack = pulledBack;
/**
 * Where on the screen a visit is shown: the middle of the biggest bare square of desk, clear of the site window, the windows
 * open on the desk and the bars (the whole screen when the site window is put away), and that square's half-width. Worked out
 * again only when the windows move.
 */
const GRAIN = 4;
let spotFor = null;
let spotW = 0;
let spotH = 0;
const spot = { x: 0, y: 0, r: 0 };
let spotGrid = new Uint16Array(0);
function bareSpot(w, h, solids) {
    if (solids === spotFor && w === spotW && h === spotH)
        return spot;
    [spotFor, spotW, spotH] = [solids, w, h];
    const gw = Math.ceil(w / GRAIN);
    const gh = Math.ceil(h / GRAIN);
    if (spotGrid.length < gw * gh)
        spotGrid = new Uint16Array(gw * gh);
    const grid = spotGrid;
    let [best, bx, by] = [0, 0, 0];
    const centred = (gx, gy, size) => Math.abs((gx + 1 - size / 2) * GRAIN - w / 2) + Math.abs((gy + 1 - size / 2) * GRAIN - h / 2);
    for (let gy = 0; gy < gh; gy += 1) {
        for (let gx = 0; gx < gw; gx += 1) {
            const x0 = gx * GRAIN;
            const y0 = gy * GRAIN;
            const covered = solids.some((box) => x0 < box.x1 && x0 + GRAIN > box.x0 && y0 < box.y1 && y0 + GRAIN > box.y0);
            const n = gy * gw + gx;
            // The biggest bare square with this grain at its bottom right corner.
            grid[n] = covered ? 0 : gx === 0 || gy === 0 ? 1 : 1 + Math.min(grid[n - 1], grid[n - gw], grid[n - gw - 1]);
            // Of the biggest, the one nearest the middle of the screen.
            if (grid[n] > best || (grid[n] === best && centred(gx, gy, best) < centred(bx, by, best)))
                [best, bx, by] = [grid[n], gx, gy];
        }
    }
    const side = best * GRAIN;
    if (side < Math.min(w, h) * 0.12) {
        // Hardly any desk showing: the middle of the screen, as if there were no windows.
        [spot.x, spot.y, spot.r] = [w / 2, h / 2, Math.min(w, h) / 2];
    }
    else
        [spot.x, spot.y, spot.r] = [(bx + 1) * GRAIN - side / 2, (by + 1) * GRAIN - side / 2, side / 2];
    return spot;
}
