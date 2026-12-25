"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.ageDraw = exports.AGE_HOLES = exports.AGE_DWARFS = exports.AGE_COOL = exports.LOOP = void 0;
exports.newStars = newStars;
exports.placeCamera = placeCamera;
exports.ageStars = ageStars;
exports.keepAtlas = keepAtlas;
/* OMEGA, A NEW SKY: makes a state (`newStars`), ages its suns, and loads and keeps which systems have been found. (Cut from `sim.ts`, 2026-12-22; which file for what: docs/omega-files.md.) */
const loose_1 = require("./loose");
const atlas_1 = require("./atlas");
const climate_1 = require("./climate");
const grand_1 = require("./grand");
const terrain_1 = require("./terrain");
const moments_1 = require("./moments");
const zoomfx_1 = require("./zoomfx");
const starsky_1 = require("./starsky");
const skydial_1 = require("./skydial");
const storms_1 = require("./storms");
const universe_1 = require("./universe");
const powers_1 = require("./powers");
const sun_now_1 = require("./sun-now");
Object.defineProperty(exports, "AGE_COOL", { enumerable: true, get: function () { return sun_now_1.AGE_COOL; } });
const state_1 = require("./state");
/** The one universe, made once for the page and shared by every state (it never changes; only the time does). */
let universe = null;
const theUniverse = () => (universe ?? (universe = (0, universe_1.makeUniverse)()));
let holesOut = null;
const theHoles = () => (holesOut ?? (holesOut = (0, universe_1.makeHoles)(theUniverse())));
/** The far stars' ways and tones, and where the dust begins: the same in every sky, so dealt once (NO HITCH: 5 ms of every way in; and `in-view.ts` keeps their lumps by them). Never written to. */
let far = null;
function theFar() {
    if (far !== null)
        return far;
    const random = (0, universe_1.seeded)(77);
    const stars = new Float32Array(state_1.MOST_STARS * 3);
    const starTone = new Float32Array(state_1.MOST_STARS);
    for (let n = 0; n < state_1.MOST_STARS; n += 1) {
        const z = random() * 2 - 1;
        const turn = random() * Math.PI * 2;
        const r = Math.sqrt(1 - z * z);
        stars[n * 3] = r * Math.cos(turn);
        stars[n * 3 + 1] = z;
        stars[n * 3 + 2] = r * Math.sin(turn);
        starTone[n] = random();
    }
    return (far = { stars, starTone, dust: new Float32Array(state_1.MOST_DUST * 3).map(() => (random() - 0.5) * state_1.DUST_BOX) });
}
function newStars(w, h, world = {}) {
    const own = world.systems !== undefined;
    if (own && world.systems.length > universe_1.MOST_SYSTEMS)
        throw new Error(`a galaxy of ${world.systems.length} systems: at most ${universe_1.MOST_SYSTEMS}`);
    const now = world.now ?? 0;
    const { stars, starTone, dust } = theFar();
    const holes = world.holes ?? (own ? (0, universe_1.makeHoles)(world.systems) : theHoles());
    const span = world.span !== undefined && Number.isFinite(world.span) && world.span > 0 ? world.span : 1;
    const state = {
        w,
        h,
        systems: own ? world.systems : theUniverse(),
        holes,
        camera: (0, universe_1.newCamera)(),
        t: now,
        simT: now,
        hear: { wind: 0, storm: 0, flashes: 0, close: 0, slot: -1, slotLit: 0, air: 0, space: { wash: 0, hiss: 0, shimmer: 0 }, spaceAt: null },
        heard: { near: 0, wind: 0, storm: 0, slot: -1, lit: 0, loud: 0, far: 1 },
        span,
        heartLight: 0,
        care: (0, grand_1.newCare)(),
        dots: null,
        heartKnot: 0,
        portrait: world.portrait ?? null,
        outer: { p: 0, from: 0, visit: null, side: -1, sun: { x: 0, y: 0, z: 0 } },
        along: 0.6,
        gaze: 0,
        hyper: 0,
        stars,
        starTone,
        sky: world.portrait?.skyField !== undefined ? (0, starsky_1.makeSky)(7, stars, starsky_1.FARSKY.stars) : null,
        dial: -1,
        gov: (0, skydial_1.newGovernor)(),
        lastX: new Float32Array(universe_1.MOST_SYSTEMS).fill(Number.NaN),
        lastY: new Float32Array(universe_1.MOST_SYSTEMS).fill(Number.NaN),
        systemsInView: 0,
        bodiesInView: 0,
        rushing: false,
        velocity: 0,
        flyBy: -1,
        flySide: { x: 0, y: 0, z: 0 },
        flyLast: -1,
        flyRest: 0,
        dust: dust.slice(),
        dustX: new Float32Array(state_1.MOST_DUST).fill(Number.NaN),
        dustY: new Float32Array(state_1.MOST_DUST).fill(Number.NaN),
        lastCamera: { x: 0, y: 0, z: 0 },
        ruler: { of: -1, g: 1, ox: 0, oy: 0, oz: 0, attend: -1 },
        visit: null,
        visited: [],
        dragX: null,
        dragY: null,
        pending: null,
        tilt: 0,
        back: 0,
        backFrom: { x: 0, y: 0, z: 0, yaw: 0, pitch: 0 },
        pickX: new Float32Array(state_1.MOST_PICKED).fill(Number.NaN),
        pickY: new Float32Array(state_1.MOST_PICKED).fill(Number.NaN),
        pickR: new Float32Array(state_1.MOST_PICKED),
        sunR: 0,
        drawnSize: 1,
        gear: new Float32Array(universe_1.MOST_SYSTEMS).fill(Number.NaN),
        moonGear: new Float32Array(universe_1.MOST_SYSTEMS * 16).fill(Number.NaN),
        aim: { x: Number.NaN, y: 0, r: 0 },
        sb: (0, powers_1.newSandbox)(span),
        clock: 0,
        ease: 0.5,
        // (What keeps its own pace, the twinkle and the like, still begins at nought.)
        heldT: 0 - now,
        heldClock: 0 - now,
        heldAir: 0 - now,
        weather: (0, climate_1.makeWeather)(),
        storms: (0, storms_1.makeStorms)(),
        wheelOut: -1,
        moments: (0, moments_1.newMoments)(),
        atlas: new Uint8Array(universe_1.MOST_SYSTEMS),
        atlasKeeper: world.atlas !== undefined ? world.atlas : own ? null : 'shared',
        age: undefined,
        holesBorn: holes,
        agedDwarf: new Uint8Array(universe_1.MOST_SYSTEMS),
        features: { terrain: world.features?.terrain === true, skySound: world.features?.skySound === true, omega: world.features?.omega ?? world.atlas !== undefined },
        atlasCount: 0,
        newFind: -1,
        atlasWait: 'none',
        breath: 0,
        swell: 0,
        glow: null,
        glowAt: 0,
        glowBase: null,
        glowBaseAt: 0,
        rungs: new Map(),
        eye: (0, zoomfx_1.newEye)(),
        stageShown: new Float32Array(universe_1.MOST_SYSTEMS).fill(Number.NaN),
        stageAt: Number.NaN,
        terrain: (0, terrain_1.makeTerrainState)(),
    };
    // (SOFT LANDING: said once to be any number, as terrain/globe.ts `loosen` does. Begun as a whole 1 it became a fraction as the ground's camera took
    // over, and the engine threw away the quick code of all that reads the sky's state, some thirty functions, in the middle of a fall.)
    state.ease = 1;
    placeCamera(state);
    loadAtlas(state);
    if (world.age !== undefined)
        ageStars(state, world.age);
    // (Its systems may have been another galaxy's, with one off its rails.)
    (0, loose_1.ownSystems)(state);
    return state;
}
/** The loop the camera drifts round: a wandering ring through the cloud, rising and dipping (times the galaxy's `span`). */
exports.LOOP = 240;
/** Where the camera is for how far along its loop it has drifted, looking along the way it goes (turned by SPIN). */
function placeCamera(state) {
    const { camera, along, span } = state;
    const ring = span * (exports.LOOP + 70 * Math.sin(along * 0.6));
    camera.x = ring * Math.cos(along);
    camera.z = ring * Math.sin(along);
    camera.y = span * 18 * Math.sin(along * 1.7);
    // The way it goes, a little ahead.
    const ahead = along + 0.02;
    const ringAhead = span * (exports.LOOP + 70 * Math.sin(ahead * 0.6));
    const tx = ringAhead * Math.cos(ahead) - camera.x;
    const tz = ringAhead * Math.sin(ahead) - camera.z;
    camera.yaw = Math.atan2(tx, tz) + 0.35 + state.gaze;
    camera.pitch = -0.1 + 0.08 * Math.sin(along * 0.9) + state.tilt;
    camera.focal = Math.max(state.w, state.h) * 0.55;
    (0, universe_1.aimCamera)(camera);
}
exports.AGE_DWARFS = 0.15;
exports.AGE_HOLES = 1.5;
/**
 * THE LONG RED GLOW: a galaxy ages while you are in it, and a hole that changes size has its streams worked out again (a quarter of a
 * millisecond each, 30 holes at once a dropped picture). So the heart grows with every step of age and each of the others through this
 * many sizes, at ages of its own: a few at a time, the same for everyone.
 */
const HOLE_SIZES = 25;
const holeAge = (a, k, giant) => (giant || a <= 0 || a >= 1 ? a : Math.max(0, (Math.floor(a * HOLE_SIZES + (0, exports.ageDraw)(k)) - (0, exports.ageDraw)(k)) / HOLE_SIZES));
/** A sun's own fixed draw for ageing, 0..1: the same every time for the same system, so an older age only adds dwarfs. */
const ageDraw = (k) => {
    let x = Math.imul(k + 1, 0x9e3779b1) ^ 0x5bd1e995;
    x = Math.imul(x ^ (x >>> 15), 0x85ebca6b);
    x ^= x >>> 13;
    return (x >>> 0) / 4294967296;
};
exports.ageDraw = ageDraw;
/**
 * Sets this state's age (R3; clamped to 0..1; undefined: as STARFIELDPLUS has always been). A share of its living suns
 * become DWARF (the same ones each time; a younger age gives back only those its age made), and its holes are copies of
 * the born ones, larger. The suns' colour reads `state.age` when drawn. CLEAR (POWERS) keeps the age.
 */
function ageStars(state, age) {
    const a = age === undefined || !Number.isFinite(age) ? undefined : Math.min(1, Math.max(0, age));
    state.age = a;
    const share = (a ?? 0) * exports.AGE_DWARFS;
    const how = state.sb.how;
    const count = (0, sun_now_1.livedBy)(state) !== null ? 0 : Math.min(state.systems.length, universe_1.MOST_SYSTEMS);
    for (let k = 0; k < count; k += 1) {
        const dwarf = (0, exports.ageDraw)(k) < share;
        if (dwarf && how[k] === powers_1.WHOLE) {
            how[k] = powers_1.DWARF;
            state.agedDwarf[k] = 1;
        }
        else if (!dwarf && state.agedDwarf[k] === 1) {
            if (how[k] === powers_1.DWARF)
                how[k] = powers_1.WHOLE;
            state.agedDwarf[k] = 0;
        }
    }
    const was = state.holes;
    state.holes = (a ?? 0) === 0 ? state.holesBorn : state.holesBorn.map((hole, k) => {
        const r = hole.r * (1 + exports.AGE_HOLES * holeAge(a, k, hole.giant === true));
        return was[k]?.r === r ? was[k] : { ...hole, r, born: hole.r };
    });
}
/** Where this state's atlas is kept now (R1): THE universe's shared store, its own, or none. */
const keeperOf = (state) => (state.atlasKeeper === 'shared' ? atlas_1.atlasStore.current : state.atlasKeeper);
/** The atlas as it was kept: those systems are marked (when it arrives, which may be a moment after the start). */
function loadAtlas(state) {
    const store = keeperOf(state);
    if (store === null)
        return;
    state.atlasWait = 'waiting';
    store.load((list) => {
        const wait = state.atlasWait;
        state.atlasWait = 'none';
        if (wait === 'forgot') {
            keepAtlas(state, true);
            return;
        }
        for (const k of list) {
            if (Number.isInteger(k) && k >= 0 && k < universe_1.MOST_SYSTEMS && state.atlas[k] === 0) {
                state.atlas[k] = 1;
                state.atlasCount += 1;
            }
        }
        if (wait === 'save')
            keepAtlas(state);
    });
}
/** Writes the atlas to where it is kept: onto what is there, or `over` it (FORGET ATLAS). */
function keepAtlas(state, over = false) {
    const store = keeperOf(state);
    if (store === null)
        return;
    if (state.atlasWait !== 'none') {
        if (state.atlasWait === 'waiting')
            state.atlasWait = 'save';
        return;
    }
    const list = [];
    for (let k = 0; k < universe_1.MOST_SYSTEMS; k += 1)
        if (state.atlas[k] === 1)
            list.push(k);
    store.save(list, over);
}
