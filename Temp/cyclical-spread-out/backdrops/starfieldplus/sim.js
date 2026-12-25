"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.SKYLINE = exports.outOf = exports.zoomMost = exports.zoomMoons = exports.MOONS_FRAME = exports.BRACKET = exports.PULL_FAR = exports.ZOOM_SYSTEM = exports.heartStep = exports.HEART_NEAREST = exports.MOONS = exports.inFrameOf = exports.PITCH_MOST_CLOSE = exports.setGalaxyCamera = exports.galaxyCameraOf = exports.syncRuler = exports.attendTo = exports.moonDrawn = exports.handShare = exports.fromDrawn = exports.seenPlace = exports.freePlace = exports.inFrameDrawn = exports.planetPlace = exports.bloomStretch = exports.BLOOM_NEAR = exports.arrivalHalf = exports.takeHeard = exports.terrainAway = exports.NEAR_GROUND = exports.TERRAIN_FLOOR = exports.pressSky = exports.STEADY_ROLLS = exports.STEADY_GAP = exports.bodyUnder = exports.starsPress = exports.stepStars = exports.ageStars = exports.AGE_HOLES = exports.AGE_DWARFS = exports.AGE_COOL = exports.newStars = exports.simTime = exports.warpOf = exports.rushMode = exports.TOP_SPEED = exports.REPEAT = exports.MOST_DUST = exports.HYPER_SECONDS = exports.MOST_STARS = void 0;
exports.starfieldplusEngine = exports.PICTURES = exports.spaceSoundMeters = exports.skySoundMeters = exports.glowOf = exports.packedOf = exports.layPacked = exports.layGlow = exports.GLOW_SINK = exports.GLOW_GAP = exports.afterglowHalf = exports.MOST_DOTS = exports.moonsDrawn = exports.pairDrawn = exports.farStarsDrawn = exports.heartAt = exports.FAR_PICK = exports.NOVAS_IN_GAS = exports.unlitSeen = exports.unlitOff = exports.heartVeils = exports.deadSuns = exports.setOnOrbit = exports.THROW = exports.stillSettling = exports.keptAt = exports.actOn = exports.leaveVisit = exports.goToHeart = exports.goTo = exports.flightSeconds = exports.viewOut = exports.zoomLeast = void 0;
exports.renderStars = renderStars;
exports.renderSteps = renderSteps;
const slices_1 = require("../shared/slices");
const universe_1 = require("./universe");
const powers_1 = require("./powers");
const draw_added_1 = require("./draw-added");
const draw_behind_1 = require("./draw-behind");
const draw_bodies_1 = require("./draw-bodies");
const draw_lists_1 = require("./draw-lists");
const draw_added_2 = require("./draw-added");
const draw_dust_1 = require("./draw-dust");
const draw_gas_1 = require("./draw-gas");
const inside_1 = require("./inside");
const draw_holes_1 = require("./draw-holes");
const draw_last_1 = require("./draw-last");
const draw_sparkle_1 = require("./draw-sparkle");
const draw_open_1 = require("./draw-open");
const draw_systems_1 = require("./draw-systems");
const hands_picks_1 = require("./hands-picks");
const keys_1 = require("./keys");
const new_stars_1 = require("./new-stars");
const state_1 = require("./state");
const step_1 = require("./step");
const whereabouts_1 = require("./whereabouts");
const terrain_1 = require("./terrain");
const layers_1 = require("../seeing/layers");
const hearth_lens_1 = require("./hearth-lens");
const hearth_live_1 = require("./hearth-live");
const weigh_1 = require("../seeing/weigh");
const switch_1 = require("./terrain/grown/switch");
/**
 * STARFIELDPLUS (SPEC-backgrounds.md, "STARFIELDPLUS"): a universe (Luke, 2026-11-29: "instead of things rushing past make it
 * a universe with planets and systems that orbit"), a background of its own beside STARFIELD, which stays as it was. Star systems sit in a thick cloud (`./universe.ts`); each sun's planets go round it on real
 * orbits, moons round the bigger planets; the camera drifts slowly through the cloud on its own, so systems come near, show
 * their dotted orbits and pass. Behind it all the old screensaver's sky: faint far stars that twinkle.
 *
 * Still the site's own pixel style: one dot is a cell of the grid (GRID), suns are discs with a dithered glow, planets are
 * discs lit on the side that faces their sun, orbits and rings are dotted lines, all in the site's dyes. Nothing of any game
 * is copied: the ideas (real orbits, gravity, flying to a system) are Universe Sandbox's, the look is this site's.
 *
 * A press on the empty sky is a warp jump: two seconds of rushing along the way, the suns streaking.
 */
// What the rest of the site reads from here, wherever it now lives.
var state_2 = require("./state");
Object.defineProperty(exports, "MOST_STARS", { enumerable: true, get: function () { return state_2.MOST_STARS; } });
Object.defineProperty(exports, "HYPER_SECONDS", { enumerable: true, get: function () { return state_2.HYPER_SECONDS; } });
Object.defineProperty(exports, "MOST_DUST", { enumerable: true, get: function () { return state_2.MOST_DUST; } });
Object.defineProperty(exports, "REPEAT", { enumerable: true, get: function () { return state_2.REPEAT; } });
Object.defineProperty(exports, "TOP_SPEED", { enumerable: true, get: function () { return state_2.TOP_SPEED; } });
Object.defineProperty(exports, "rushMode", { enumerable: true, get: function () { return state_2.rushMode; } });
Object.defineProperty(exports, "warpOf", { enumerable: true, get: function () { return state_2.warpOf; } });
Object.defineProperty(exports, "simTime", { enumerable: true, get: function () { return state_2.simTime; } });
var new_stars_2 = require("./new-stars");
Object.defineProperty(exports, "newStars", { enumerable: true, get: function () { return new_stars_2.newStars; } });
Object.defineProperty(exports, "AGE_COOL", { enumerable: true, get: function () { return new_stars_2.AGE_COOL; } });
Object.defineProperty(exports, "AGE_DWARFS", { enumerable: true, get: function () { return new_stars_2.AGE_DWARFS; } });
Object.defineProperty(exports, "AGE_HOLES", { enumerable: true, get: function () { return new_stars_2.AGE_HOLES; } });
Object.defineProperty(exports, "ageStars", { enumerable: true, get: function () { return new_stars_2.ageStars; } });
var step_2 = require("./step");
Object.defineProperty(exports, "stepStars", { enumerable: true, get: function () { return step_2.stepStars; } });
var hands_picks_2 = require("./hands-picks");
Object.defineProperty(exports, "starsPress", { enumerable: true, get: function () { return hands_picks_2.starsPress; } });
Object.defineProperty(exports, "bodyUnder", { enumerable: true, get: function () { return hands_picks_2.bodyUnder; } });
Object.defineProperty(exports, "STEADY_GAP", { enumerable: true, get: function () { return hands_picks_2.STEADY_GAP; } });
Object.defineProperty(exports, "STEADY_ROLLS", { enumerable: true, get: function () { return hands_picks_2.STEADY_ROLLS; } });
Object.defineProperty(exports, "pressSky", { enumerable: true, get: function () { return hands_picks_2.pressSky; } });
var step_ground_1 = require("./step-ground");
Object.defineProperty(exports, "TERRAIN_FLOOR", { enumerable: true, get: function () { return step_ground_1.TERRAIN_FLOOR; } });
Object.defineProperty(exports, "NEAR_GROUND", { enumerable: true, get: function () { return step_ground_1.NEAR_GROUND; } });
Object.defineProperty(exports, "terrainAway", { enumerable: true, get: function () { return step_ground_1.terrainAway; } });
var hear_1 = require("./hear");
Object.defineProperty(exports, "takeHeard", { enumerable: true, get: function () { return hear_1.takeHeard; } });
var whereabouts_2 = require("./whereabouts");
Object.defineProperty(exports, "arrivalHalf", { enumerable: true, get: function () { return whereabouts_2.arrivalHalf; } });
Object.defineProperty(exports, "BLOOM_NEAR", { enumerable: true, get: function () { return whereabouts_2.BLOOM_NEAR; } });
Object.defineProperty(exports, "bloomStretch", { enumerable: true, get: function () { return whereabouts_2.bloomStretch; } });
Object.defineProperty(exports, "planetPlace", { enumerable: true, get: function () { return whereabouts_2.planetPlace; } });
Object.defineProperty(exports, "inFrameDrawn", { enumerable: true, get: function () { return whereabouts_2.inFrameDrawn; } });
Object.defineProperty(exports, "freePlace", { enumerable: true, get: function () { return whereabouts_2.freePlace; } });
Object.defineProperty(exports, "seenPlace", { enumerable: true, get: function () { return whereabouts_2.seenPlace; } });
Object.defineProperty(exports, "fromDrawn", { enumerable: true, get: function () { return whereabouts_2.fromDrawn; } });
Object.defineProperty(exports, "handShare", { enumerable: true, get: function () { return whereabouts_2.handShare; } });
Object.defineProperty(exports, "moonDrawn", { enumerable: true, get: function () { return whereabouts_2.moonDrawn; } });
Object.defineProperty(exports, "attendTo", { enumerable: true, get: function () { return whereabouts_2.attendTo; } });
Object.defineProperty(exports, "syncRuler", { enumerable: true, get: function () { return whereabouts_2.syncRuler; } });
Object.defineProperty(exports, "galaxyCameraOf", { enumerable: true, get: function () { return whereabouts_2.galaxyCameraOf; } });
Object.defineProperty(exports, "setGalaxyCamera", { enumerable: true, get: function () { return whereabouts_2.setGalaxyCamera; } });
Object.defineProperty(exports, "PITCH_MOST_CLOSE", { enumerable: true, get: function () { return whereabouts_2.PITCH_MOST_CLOSE; } });
Object.defineProperty(exports, "inFrameOf", { enumerable: true, get: function () { return whereabouts_2.inFrameOf; } });
Object.defineProperty(exports, "MOONS", { enumerable: true, get: function () { return whereabouts_2.MOONS; } });
var framing_1 = require("./framing");
Object.defineProperty(exports, "HEART_NEAREST", { enumerable: true, get: function () { return framing_1.HEART_NEAREST; } });
Object.defineProperty(exports, "heartStep", { enumerable: true, get: function () { return framing_1.heartStep; } });
Object.defineProperty(exports, "ZOOM_SYSTEM", { enumerable: true, get: function () { return framing_1.ZOOM_SYSTEM; } });
Object.defineProperty(exports, "PULL_FAR", { enumerable: true, get: function () { return framing_1.PULL_FAR; } });
Object.defineProperty(exports, "BRACKET", { enumerable: true, get: function () { return framing_1.BRACKET; } });
Object.defineProperty(exports, "MOONS_FRAME", { enumerable: true, get: function () { return framing_1.MOONS_FRAME; } });
Object.defineProperty(exports, "zoomMoons", { enumerable: true, get: function () { return framing_1.zoomMoons; } });
Object.defineProperty(exports, "zoomMost", { enumerable: true, get: function () { return framing_1.zoomMost; } });
Object.defineProperty(exports, "outOf", { enumerable: true, get: function () { return framing_1.outOf; } });
Object.defineProperty(exports, "SKYLINE", { enumerable: true, get: function () { return framing_1.SKYLINE; } });
Object.defineProperty(exports, "zoomLeast", { enumerable: true, get: function () { return framing_1.zoomLeast; } });
Object.defineProperty(exports, "viewOut", { enumerable: true, get: function () { return framing_1.viewOut; } });
var flights_1 = require("./flights");
Object.defineProperty(exports, "flightSeconds", { enumerable: true, get: function () { return flights_1.flightSeconds; } });
Object.defineProperty(exports, "goTo", { enumerable: true, get: function () { return flights_1.goTo; } });
Object.defineProperty(exports, "goToHeart", { enumerable: true, get: function () { return flights_1.goToHeart; } });
Object.defineProperty(exports, "leaveVisit", { enumerable: true, get: function () { return flights_1.leaveVisit; } });
var keys_2 = require("./keys");
Object.defineProperty(exports, "actOn", { enumerable: true, get: function () { return keys_2.actOn; } });
var step_visit_1 = require("./step-visit");
Object.defineProperty(exports, "keptAt", { enumerable: true, get: function () { return step_visit_1.keptAt; } });
Object.defineProperty(exports, "stillSettling", { enumerable: true, get: function () { return step_visit_1.stillSettling; } });
var hands_1 = require("./hands");
Object.defineProperty(exports, "THROW", { enumerable: true, get: function () { return hands_1.THROW; } });
Object.defineProperty(exports, "setOnOrbit", { enumerable: true, get: function () { return hands_1.setOnOrbit; } });
var draw_gas_2 = require("./draw-gas");
Object.defineProperty(exports, "deadSuns", { enumerable: true, get: function () { return draw_gas_2.deadSuns; } });
Object.defineProperty(exports, "heartVeils", { enumerable: true, get: function () { return draw_gas_2.heartVeils; } });
Object.defineProperty(exports, "unlitOff", { enumerable: true, get: function () { return draw_gas_2.unlitOff; } });
Object.defineProperty(exports, "unlitSeen", { enumerable: true, get: function () { return draw_gas_2.unlitSeen; } });
Object.defineProperty(exports, "NOVAS_IN_GAS", { enumerable: true, get: function () { return draw_gas_2.NOVAS_IN_GAS; } });
var draw_lists_2 = require("./draw-lists");
Object.defineProperty(exports, "FAR_PICK", { enumerable: true, get: function () { return draw_lists_2.FAR_PICK; } });
Object.defineProperty(exports, "heartAt", { enumerable: true, get: function () { return draw_lists_2.heartAt; } });
Object.defineProperty(exports, "farStarsDrawn", { enumerable: true, get: function () { return draw_lists_2.farStarsDrawn; } });
Object.defineProperty(exports, "pairDrawn", { enumerable: true, get: function () { return draw_lists_2.pairDrawn; } });
Object.defineProperty(exports, "moonsDrawn", { enumerable: true, get: function () { return draw_lists_2.moonsDrawn; } });
Object.defineProperty(exports, "MOST_DOTS", { enumerable: true, get: function () { return draw_lists_2.MOST_DOTS; } });
var draw_glow_1 = require("./draw-glow");
Object.defineProperty(exports, "afterglowHalf", { enumerable: true, get: function () { return draw_glow_1.afterglowHalf; } });
Object.defineProperty(exports, "GLOW_GAP", { enumerable: true, get: function () { return draw_glow_1.GLOW_GAP; } });
Object.defineProperty(exports, "GLOW_SINK", { enumerable: true, get: function () { return draw_glow_1.GLOW_SINK; } });
Object.defineProperty(exports, "layGlow", { enumerable: true, get: function () { return draw_glow_1.layGlow; } });
Object.defineProperty(exports, "layPacked", { enumerable: true, get: function () { return draw_glow_1.layPacked; } });
Object.defineProperty(exports, "packedOf", { enumerable: true, get: function () { return draw_glow_1.packedOf; } });
Object.defineProperty(exports, "glowOf", { enumerable: true, get: function () { return draw_glow_1.glowOf; } });
var draw_dust_2 = require("./draw-dust");
Object.defineProperty(exports, "skySoundMeters", { enumerable: true, get: function () { return draw_dust_2.skySoundMeters; } });
Object.defineProperty(exports, "spaceSoundMeters", { enumerable: true, get: function () { return draw_dust_2.spaceSoundMeters; } });
/** The universe as colours: far stars, then dotted orbits, then suns, planets and moons from the farthest to the nearest. */
function renderStars(state, values, pixels, palette, env) {
    // G1: the galaxy's layers are drawn with `state.camera` set to the galaxy camera; whatever happens, it is the camera again after.
    const own = state.camera;
    exports.PICTURES.n += 1;
    try {
        (0, slices_1.allOf)(drawStars(state, values, pixels, palette, env));
    }
    finally {
        state.camera = own;
        whereabouts_1.IN_FRAME.on = false;
    }
}
/** How many pictures have been drawn: one drawn in pieces (`renderSteps`) is let go if another came between. */
exports.PICTURES = { n: 0 };
/**
 * NO HITCH: the same picture a stage at a time, for one nobody sees (`dive.ts` `warming`): the stages leave what they made where the next finds it, so it is
 * given up as soon as any other sky is drawn between two of them.
 */
function* renderSteps(state, values, pixels, palette, env) {
    const own = state.camera;
    const { n } = exports.PICTURES;
    try {
        for (const _ of drawStars(state, values, pixels, palette, env)) {
            const inside = whereabouts_1.IN_FRAME.on;
            const seen = state.camera;
            whereabouts_1.IN_FRAME.on = false;
            state.camera = own;
            yield _;
            if (exports.PICTURES.n !== n)
                return;
            whereabouts_1.IN_FRAME.on = inside;
            state.camera = seen;
        }
    }
    finally {
        state.camera = own;
        whereabouts_1.IN_FRAME.on = false;
    }
}
/** One picture, stage by stage: each reads what those before it made, and hands on what it makes (docs/omega-files.md). */
function* drawStars(state, values, pixels, palette, env) {
    // HEARTH's five ways (`hearth-lens.ts`): seen whole, no light is worked out under them, as in WEIGHT.
    const seenIn = (0, hearth_lens_1.lensNow)(state, values);
    const { layer } = layers_1.SEEING;
    if (seenIn !== null && seenIn.by >= 1)
        layers_1.SEEING.layer = 'weight';
    try {
        yield* drawStages(state, values, pixels, palette, env, seenIn);
    }
    finally {
        if (seenIn !== null)
            layers_1.SEEING.layer = layer;
    }
}
function* drawStages(state, values, pixels, palette, env, seenIn) {
    // (SOFT LANDING: the ground's drawing practised out of sight, on the way to a world: `terrain/globe.ts`.)
    const { visit } = state;
    if (visit !== null && state.features.terrain)
        (0, terrain_1.practise)(state.terrain, palette, state.w, state.h, visit.arrive >= 1 && (!!visit.terrain || visit.zoom < visit.shown * 0.995));
    const open = (0, draw_open_1.openFrame)(state, values, pixels, palette, env);
    yield;
    const behind = { ...open, ...(yield* (0, draw_behind_1.drawBehind)(open)) };
    yield;
    const holed = { ...behind, ...(0, draw_holes_1.listHoles)(behind) };
    const ready = { ...holed, ...(0, draw_open_1.openSystems)(holed) };
    const gassed = { ...ready, ...(yield* (0, draw_gas_1.drawGas)(ready)) };
    yield;
    (0, inside_1.farSkyDrawn)(state, pixels);
    // (Light, and marked as such: none of it in WEIGHT.)
    if (layers_1.SEEING.layer !== 'weight')
        (0, draw_sparkle_1.drawSparkle)(gassed);
    const listed = { ...gassed, ...(0, draw_systems_1.drawSystems)(gassed) };
    const all = { ...listed, ...(0, draw_added_1.addBodies)(listed) };
    yield;
    // FOUR WAYS OF SEEING: WEIGHT has no light in it: a chart of what weighs, from the places just listed.
    if (layers_1.SEEING.layer === 'weight') {
        // (As the bodies are drawn: the picture's own camera, not the galaxy's, for whatever asks the state for it.)
        state.camera = all.realCamera;
        if (seenIn === null || seenIn.by < 1)
            (0, weigh_1.weighGalaxy)(all);
        // (WEIGHT is as it was; but it too goes over evenly to and from the other ways: `../seeing/passage.ts`.)
        if (seenIn === null)
            hearth_live_1.hearthSeen.by = (0, hearth_lens_1.wholeFrom)(state, values);
        if (seenIn !== null)
            (0, hearth_lens_1.lensOver)(all, seenIn.lens, seenIn.by);
        // (Marks, not light: the bracket round the sun you follow, and the rings of a hand that pulls.)
        const { w, h } = state;
        (0, draw_last_1.drawBracket)(all, (x, y, ink) => { if (x >= 0 && x < w && y >= 0 && y < h)
            pixels[y * w + x] = ink; });
        if (all.sb.touched)
            (0, draw_added_2.drawWell)(state, pixels, all.white);
        for (let n = 0; n < all.drawn; n += 1)
            if (draw_lists_1.scratch.kind[n] === 1 && draw_lists_1.scratch.system[n] === all.visiting && draw_lists_1.scratch.which[n] === all.visiting * 16 + all.followedPlanet + 1)
                (0, draw_bodies_1.hearAir)(all, n);
        return;
    }
    const drawn = { ...all, ...(0, draw_bodies_1.drawBodies)(all) };
    yield;
    (0, draw_last_1.drawLast)(drawn);
    if (seenIn !== null)
        (0, hearth_lens_1.lensOver)(all, seenIn.lens, seenIn.by);
}
exports.starfieldplusEngine = {
    id: 'starfieldplus',
    cell: (values) => (0, state_1.num)(values, 'cell'),
    rate: () => 60,
    init: (env) => (0, new_stars_1.newStars)(env.w, env.h),
    step: step_1.stepStars,
    render: renderStars,
    press: hands_picks_1.pressSky,
    action: keys_1.actOn,
    meters: (state, values) => [
        // SKY SOUND (R1205-18): only for a state with `features.skySound` (CYCLICAL OMEGA's; STARFIELDPLUS is frozen and has no
        // knob) and while its knob is up, what the page's sound plays from (`app/components/backdrops/SkySound.tsx`).
        ...(state.features.skySound && Number(values.skysound) > 0 ? (0, draw_dust_1.skySoundMeters)(state) : []),
        // SPACE SOUND: the three voices, only while its own knob is up (OMEGA's).
        ...(state.features.skySound && state.features.omega === true && Number(values.spacesound) > 0 ? (0, draw_dust_1.spaceSoundMeters)(state) : []),
        { id: 'systems', label: 'SYSTEMS IN VIEW', value: state.systemsInView, most: universe_1.MOST_SYSTEMS },
        { id: 'bodies', label: 'PLANETS IN VIEW', value: state.bodiesInView, most: 400 },
        {
            id: 'visit',
            label: state.visit === null ? `FREE FLIGHT, ATLAS ${state.atlasCount}` : `AT ${state.systems[state.visit.system].name}${state.newFind === state.visit.system ? ' (NEW)' : ''}${state.visit.planet >= 0 ? `, PLANET ${state.visit.planet + 1}` : ''}`,
            value: state.visit === null ? state.atlasCount : state.systems[state.visit.system].planets.length,
            most: state.visit === null ? universe_1.MOST_SYSTEMS : 8,
        },
        { id: 'added', label: 'ADDED', value: state.sb.free.length, most: (0, powers_1.freeCap)(state.sb) },
    ],
    files: switch_1.landFiles,
    stillSteps: 30,
};
