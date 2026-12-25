"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.footprintOf = exports.radiiOf = exports.OUT = exports.NEW_KINDS = exports.RELIEF = void 0;
exports.lightOf = lightOf;
exports.kindOf = kindOf;
exports.makeWorld = makeWorld;
exports.worldBasics = worldBasics;
exports.hueWorldOf = hueWorldOf;
exports.worldSteps = worldSteps;
exports.fibonacci = fibonacci;
exports.sample = sample;
exports.sampleBare = sampleBare;
exports.sampleBefore = sampleBefore;
/**
 * TERRAIN T1 (R1206-09, SPEC-starfield-terrain.md, "The terrain model"): ONE seeded function on the sphere for each planet:
 * its height and the slope of that height at any point of the unit sphere, in 3D (no latitude and longitude inside, so no
 * seam and no pole). Every stage reads it, from orbit to the ground, so the world seen from orbit is the world landed on.
 *
 * The layers, from the biggest to the smallest:
 * - CONTINENTS: low-frequency noise, its sample point pushed about by another noise (a domain warp), so coasts wander;
 * - PLATES: a few dozen plates (the nearest of a set of seeded points on the sphere); each is continental (raised) or
 *   oceanic (sunk), blended across its edge; where two plates MEET, a mountain RANGE of ridged noise runs along the edge
 *   (so mountains come in chains), and where they part, a rift;
 * - HILLS AND VALLEYS: derivative-damped noise (Inigo Quilez's method from his "Elevated" and noise-derivatives articles;
 *   our own code): each octave is quieter where the land is already steep, which reads as erosion (Q4, settled
 *   2026-12-06: our own free method, nothing copyleft);
 * - CRATERS on airless and thin-aired worlds: bowls with raised rims, seeded per cell of a 3D lattice, at several sizes.
 * The ridged noise is F. Kenton Musgrave's ridged multifractal (Texturing and Modeling), written anew.
 *
 * LOD at its root: a sample is asked for with its FOOTPRINT (how much of the sphere it stands for, in radians), and only
 * the octaves and crater sizes that footprint can show are computed; the last one fades in over a doubling, so a finer
 * sample never steps. Doubles throughout: the finest octave near the ground is about 2^17 waves round the planet.
 *
 * Plain data and pure functions: a `World` is made once per planet (`makeWorld`) and is the same on every machine for the
 * same seed (only `+ - * /`, `Math.floor`, `Math.sqrt` and integer hashes inside the noise).
 */
const life_1 = require("./grown/life");
const universe_1 = require("../universe");
const finish_1 = require("./finish");
const eye_1 = require("./eye");
const drowned_1 = require("./drowned");
const hue_1 = require("./hue");
const salt_1 = require("./salt");
const dry_1 = require("./grown/dry");
const deltas_1 = require("./grown/deltas");
const seas_1 = require("./grown/seas");
const seas_book_1 = require("./grown/seas-book");
const reefs_1 = require("./grown/reefs");
const shattered_1 = require("./shattered");
const noise_1 = require("./noise");
/** How tall height 1 is, in radii (about 7.6 km on an Earth-sized world): the tallest peaks of a world reach about 1. */
exports.RELIEF = 0.0012;
/* ------------------------------------------------------------------ the world from its body */
/** A planet's sunlight, as climate.ts's `conditionsOf` works it out (a planet 6 out round a middling sun: about 1). */
function lightOf(sunHeat, starDistance) {
    const r = 6 / starDistance;
    return Math.min(3, Math.max(0.08, (0.45 + 1.1 * sunHeat) * r * r));
}
/** The three kinds that come of a world's years, each behind a switch of its own (docs/lanes/dried-sea/): off, such a world is what it was before there were any. */
exports.NEW_KINDS = { salt: false, drowned: false, shattered: false };
/** Air this thick (a share of the radius) counts as thick as any (climate.ts's `AIR_FULL`). */
const AIR_FULL = 0.017;
/**
 * Which kind of world a body makes, from its kind, air and sunlight, whether it keeps one face to its sun, a roll of its own seed, and its age (hue.ts `hueAge`).
 * WHICH WINS where two could be true: what a body is made of, then whether it has air, then EYE (the sun standing still shapes a world more than its years
 * do), then its years. The years come last and change only a kind already dealt: SHATTERED is a young temperate or desert world, DROWNED an old ocean, SALT
 * an old desert, so a world can be only one of the three, and every other is what it was before there were any.
 */
function kindOf(body, light, roll, age = 0.5) {
    if (body.kind === 'gas')
        return 'gas';
    if (body.kind === 'anomaly')
        return 'anomaly';
    if (body.kind === 'metal')
        return 'metal';
    if (body.kind === 'moon' || body.air <= 0)
        return 'airless';
    // (EYE WORLDS, eye.ts: one face always to its sun, and air to hold a sky.)
    if (body.locked === true || eye_1.HELD.has(body))
        return 'eye';
    // (Its years: SHATTERED, shattered.ts; DROWNED and SALT, drowned.ts, salt.ts.)
    if (exports.NEW_KINDS.shattered && (0, shattered_1.isShattered)(age, light, () => kindOf(body, light, roll)))
        return 'shattered';
    if (age > drowned_1.OLD) {
        const was = kindOf(body, light, roll);
        const aged = (0, drowned_1.agedKind)(was);
        return (aged === 'salt' && !exports.NEW_KINDS.salt) || (aged === 'drowned' && !exports.NEW_KINDS.drowned) ? was : aged;
    }
    if (light > 1.9)
        return roll < 0.55 ? 'volcanic' : 'desert';
    if (light > 1.35)
        return roll < 0.6 ? 'desert' : 'temperate';
    if (light < 0.33)
        return 'ice';
    return roll < 0.22 ? 'ocean' : 'temperate';
}
/** Each kind's share of sea (the low end and how much more a roll adds). */
const WATER = {
    temperate: [0.5, 0.22],
    ocean: [0.86, 0.08],
    desert: [0.04, 0.12],
    ice: [0.35, 0.3],
    volcanic: [0.06, 0.1],
    eye: [0.2, 0.14],
    drowned: [0.95, 0.04],
    salt: [0, 0],
    shattered: [0.2, 0.22],
    metal: [0, 0],
    airless: [0, 0],
    gas: [0, 0],
    anomaly: [0, 0],
};
/** A world with no sea still has low plains (basins, maria, mirror flats): this share of its ground. */
const BASINS = 0.3;
/** The plates: at least this many, at most this many more. */
const PLATES_LEAST = 14;
const PLATES_MORE = 12;
/** Spread of the blend across a plate's edge (in the dot-product gap between the nearest two). */
const PLATE_BLEND = 0.09;
/** Points to measure a new world's heights at (for its sea level), and the footprint they are measured with. */
const BAKE_POINTS = 2048;
const BAKE_FOOTPRINT = 0.02;
/**
 * A planet's world, from its body and its sun (bodies.ts). `galaxySeed` keys it to its galaxy (CYCLICAL OMEGA dives into
 * others); `age` 0 young to 1 spent (unset: as STARFIELDPLUS, 0.5). The same arguments give the same world, anywhere.
 */
function makeWorld(body, sun, galaxySeed = universe_1.UNIVERSE_SEED, age = 0.5) {
    const steps = worldSteps(body, sun, galaxySeed, age);
    for (;;) {
        const step = steps.next();
        if (step.done === true)
            return step.value;
    }
}
/**
 * A world's first facts without making it (HOME ARRIVAL, card 1b: the guide reads every planet of a system): its seed, light,
 * kind, sea and air, drawn exactly as `worldSteps` draws them first (`check-cyclical-home-arrival` holds them to `makeWorld`).
 */
function worldBasics(body, sun, galaxySeed = universe_1.UNIVERSE_SEED, age = 0.5) {
    let idHash = 0;
    for (let n = 0; n < body.id.length; n += 1)
        idHash = (0, noise_1.hash32)(idHash, body.id.charCodeAt(n), n);
    // (Named apart from worldSteps' `seed`: check-starfield-terrain's planted fault finds that line once, in worldSteps.)
    const basicsSeed = (0, noise_1.hash32)(galaxySeed, idHash, 0x7e44a1);
    const random = (0, noise_1.stream)(basicsSeed);
    const light = lightOf(sun.heat, body.starDistance);
    const kind = kindOf(body, light, random(), (0, hue_1.hueAge)({ key: `${galaxySeed}:${body.id}`, age }));
    const [least, more] = WATER[kind];
    return { seed: basicsSeed, light, kind, water: least + more * random(), thick: Math.min(1, body.air / AIR_FULL) };
}
function hueWorldOf(body, sun, galaxySeed = universe_1.UNIVERSE_SEED, age = 0.5) {
    const { seed, kind, water, thick } = worldBasics(body, sun, galaxySeed, age);
    return { key: `${galaxySeed}:${body.id}`, seed, kind, thick, water, hasSea: water > 0, age, sunHeat: sun.heat, locked: body.locked === true };
}
/** T7 SPEED: `makeWorld` in small steps (under a millisecond each once warm), for a world made a slice a frame. */
function* worldSteps(body, sun, galaxySeed = universe_1.UNIVERSE_SEED, age = 0.5) {
    let idHash = 0;
    for (let n = 0; n < body.id.length; n += 1)
        idHash = (0, noise_1.hash32)(idHash, body.id.charCodeAt(n), n);
    const seed = (0, noise_1.hash32)(galaxySeed, idHash, 0x7e44a1);
    const random = (0, noise_1.stream)(seed);
    const light = lightOf(sun.heat, body.starDistance);
    const kind = kindOf(body, light, random(), (0, hue_1.hueAge)({ key: `${galaxySeed}:${body.id}`, age }));
    const [least, more] = WATER[kind];
    const water = least + more * random();
    const thick = Math.min(1, body.air / AIR_FULL);
    const young = 1 - age;
    const plateCount = PLATES_LEAST + Math.floor(random() * PLATES_MORE);
    const plates = new Float64Array(plateCount * 3);
    const lift = new Float64Array(plateCount);
    // The more sea, the fewer plates are raised continents.
    const raised = kind === 'ocean' || kind === 'drowned' ? 0.18 : Math.min(0.75, Math.max(0.25, 1 - water * 0.95));
    for (let n = 0; n < plateCount; n += 1) {
        // Fibonacci points, jittered: plates of about even size, never two on one spot.
        const z = 1 - (2 * (n + 0.5)) / plateCount + (random() - 0.5) * (1.2 / plateCount);
        const q = Math.sqrt(Math.max(0, 1 - z * z));
        const a = n * 2.399963229728653 + random() * 1.4;
        const [x, y] = [q * Math.cos(a), q * Math.sin(a)];
        // Turned so the plates' own pole is not the planet's.
        plates[n * 3] = x;
        plates[n * 3 + 1] = z * 0.8 + y * 0.6;
        plates[n * 3 + 2] = -z * 0.6 + y * 0.8;
        lift[n] = random() < raised ? 0.16 + random() * 0.14 : -(0.2 + random() * 0.12);
    }
    const airless = kind === 'airless' || kind === 'metal';
    const world = {
        key: `${galaxySeed}:${body.id}`,
        seed,
        kind,
        radius: body.radius,
        air: body.air,
        spin: body.spin,
        axis: body.axis,
        light,
        thick,
        water,
        hasSea: water > 0,
        age,
        sunHeat: sun.heat,
        locked: body.locked === true,
        warpNoise: (0, noise_1.makeNoise)((0, noise_1.hash32)(seed, 1)),
        contNoise: (0, noise_1.makeNoise)((0, noise_1.hash32)(seed, 2)),
        ridgeNoise: (0, noise_1.makeNoise)((0, noise_1.hash32)(seed, 3)),
        hillNoise: (0, noise_1.makeNoise)((0, noise_1.hash32)(seed, 4)),
        plates,
        lift,
        plateCount,
        // Airless worlds swirl less: no weather ever bent their ground, and their craters should lead.
        warpAmp: (0.06 + random() * 0.07) * (airless ? 0.5 : 1),
        contFreq: 1.0 + random() * 0.8,
        contAmp: 0.3 + random() * 0.1,
        rangeAmp: (airless ? 0.35 : 0.75 + random() * 0.45) * (0.8 + 0.4 * young),
        rangeWidth: 0.05 + random() * 0.05,
        ridgeFreq: 4.5 + random() * 2.5,
        meeting: 0.5 + random() * 0.25,
        riftDepth: kind === 'volcanic' ? 0.32 : 0.16,
        hillFreq: 7 + random() * 4,
        hillAmp: (0.16 + random() * 0.08) * (airless ? 0.45 : kind === 'salt' ? salt_1.SMOOTHED : 1),
        erosion: (kind === 'desert' ? 0.12 : 0.25) * (0.6 + 0.8 * age) * (0.4 + 0.6 * thick),
        craterDensity: kind === 'airless' ? 0.85 : kind === 'metal' ? 0.32 : thick < 0.6 ? 0.1 * (1 - thick) : 0,
        craterScale: 3 + random() * 2,
        seaPre: 0,
        sea: 0,
        landScale: 1,
        seaScale: 1,
        eight: finish_1.R8.on,
        read: finish_1.R8.on && finish_1.READ.on,
        grown: life_1.GROWN.on,
        dunes: life_1.GROWN.dunes,
        thirst: life_1.GROWN.on && life_1.GROWN.thirst.on,
    };
    if (kind === 'shattered')
        (0, shattered_1.calm)(world);
    yield;
    yield* bakeLevels(world);
    if (kind === 'shattered')
        world.landScale *= shattered_1.TALLER;
    if (world.eight)
        (0, finish_1.scaleEight)(world);
    if (kind === 'salt' && dry_1.GROWN.dry)
        world.dry = yield* (0, dry_1.drySteps)(world, (0, salt_1.pansOf)(world), salt_1.askPans, fibonacci(9000));
    if (seas_1.GROWN.seas && (0, seas_1.canShrink)(world))
        world.worn = true;
    if (world.worn === true)
        world.seas = yield* (0, seas_book_1.bookSteps)(world, (w, x, y, z, fp) => sampleBefore(w, x, y, z, fp, false));
    if (reefs_1.GROWN.reefs) {
        const reefs = yield* (0, reefs_1.reefSteps)(world, (x, y, z, fp) => {
            const h = groundRaw(world, x, y, z, fp, false);
            // (Its seas have settled before: in one that fell no hot place builds a string, it is as if land lay there.)
            return world.seas !== undefined && h < 0 && (0, seas_1.fallAt)(world.seas, x, y, z, false) ? 0 : h;
        });
        if (reefs !== undefined)
            world.reefs = reefs;
    }
    if (deltas_1.GROWN.deltas && (0, deltas_1.canBuild)(world))
        world.deltas = { fans: [] };
    return world;
}
/** Fibonacci points round the unit sphere (x, y, z each). */
function fibonacci(count) {
    const out = new Float64Array(count * 3);
    for (let n = 0; n < count; n += 1) {
        const y = 1 - (2 * (n + 0.5)) / count;
        const q = Math.sqrt(1 - y * y);
        const a = n * 2.399963229728653;
        out[n * 3] = q * Math.cos(a);
        out[n * 3 + 1] = y;
        out[n * 3 + 2] = q * Math.sin(a);
    }
    return out;
}
const quantile = (values, share) => {
    const sorted = Float64Array.from(values).sort();
    return sorted[Math.min(sorted.length - 1, Math.max(0, Math.floor(share * sorted.length)))];
};
/** Sea level from the world's water: measured twice (without the hills, which use it to know land; then with them). */
function* bakeLevels(w) {
    const points = fibonacci(BAKE_POINTS);
    const raw = new Float64Array(BAKE_POINTS);
    const share = w.hasSea ? w.water : BASINS;
    for (let pass = 0; pass < 2; pass += 1) {
        for (let n = 0; n < BAKE_POINTS; n += 1) {
            raw[n] = rawHeight(w, points[n * 3], points[n * 3 + 1], points[n * 3 + 2], BAKE_FOOTPRINT, false, pass === 0);
            if ((n & 255) === 255)
                yield;
        }
        if (pass === 0)
            w.seaPre = quantile(raw, share);
    }
    w.sea = quantile(raw, share);
    // The highest 1% of the land reaches about 0.9; the deepest 2% of the sea about -0.9.
    w.landScale = 0.9 / Math.max(1e-6, quantile(raw, 0.99) - w.sea);
    w.seaScale = 0.9 / Math.max(1e-6, w.sea - quantile(raw, 0.02));
}
/* ------------------------------------------------------------------ the height */
/**
 * What the last `sample` found, read straight after it (module scratch: one thread, nothing between):
 * 0 height (sea level 0, the tallest peaks about 1, the deepest sea about -1); 1-3 the slope of the height across the ground
 * (x, y, z, along the sphere: height per radian); 4 how near a plate's edge (0 on it, larger inside); 5 that edge's kind
 * (1 meeting: a range; -1 parting: a rift); 6 the plate's own lift (raised continent over 0, sunk under).
 */
exports.OUT = new Float64Array(7);
const finished = (0, finish_1.finishOver)(sampleRaw, exports.OUT);
/** How many octaves at most (the finest near the ground is about 2^17 waves round the planet). */
const HILL_OCTAVES = 18;
const RIDGE_OCTAVES = 6;
const CONT_OCTAVES = 5;
const CRATER_LAYERS = 15;
/** Each crater size this much finer than the last. */
const CRATER_STEP = 1.9;
/**
 * Where there is air, wind and weather wear the small craters away: none of a layer finer than this (T7: close in they
 * drew as small white lozenges on a mountain's face). The big ones stay.
 */
const CRATER_WORN = 40;
/** No crater is left on an old sea's floor from this depth down (`World.worn`). */
const WORN_UNDER = 0.06;
/**
 * An octave of frequency `f` seen with footprint `fp`: 1 while it can be shown, fading to 0 over the next doubling.
 * (A noise of frequency f has features about 1/f radians across; one is shown while it spans at least half a footprint.)
 */
const fadeOf = (f, fp) => {
    const k = f * fp;
    return k <= 1 ? 1 : k >= 2 ? 0 : 2 - k;
};
const smooth = (edge0, edge1, x) => {
    const t = Math.min(1, Math.max(0, (x - edge0) / (edge1 - edge0)));
    return t * t * (3 - 2 * t);
};
/** The slope of `smooth` at x. */
const smoothSlope = (edge0, edge1, x) => {
    const t = (x - edge0) / (edge1 - edge0);
    return t <= 0 || t >= 1 ? 0 : (6 * t * (1 - t)) / (edge1 - edge0);
};
/**
 * The world's height at (x, y, z) on the unit sphere, seen with `footprint` radians. Writes `OUT` (see it); returns the
 * height. Without `withSlope` the slope in OUT is left as it was (cheaper: the tiles work it out from their neighbours).
 */
function sample(w, x, y, z, footprint, withSlope = true) {
    const h = sampleBare(w, x, y, z, footprint, withSlope);
    if (w.deltas === undefined || w.deltas.fans.length === 0 || !(0, deltas_1.fanAt)(w, x, y, z, footprint))
        return h;
    const to = (0, deltas_1.landed)(h, exports.OUT, 1, withSlope);
    if (withSlope && to !== h)
        finish_1.RAW.set(exports.OUT.subarray(1, 4));
    exports.OUT[0] = to;
    return to;
}
/** The same without what its rivers have built at their mouths (grown/deltas.ts): what the rain, the rivers and whatever is worked out once and kept are made from, so that none of it hangs on which deltas are there already. */
function sampleBare(w, x, y, z, footprint, withSlope = true) {
    if (w.reefs !== undefined)
        reefs_1.LAID[1] = 1;
    const h = sampleBefore(w, x, y, z, footprint, withSlope);
    return w.seas === undefined ? h : (0, seas_1.movedBy)(w.seas, x, y, z, h, withSlope, exports.OUT, finish_1.RAW);
}
/** The same before any sea fell (grown/seas.ts): what the climate is made from in every thread (the rain is the old seas'), and what tells how deep a dried floor once lay. */
function sampleBefore(w, x, y, z, footprint, withSlope = true) {
    return w.eight ? finished(w, x, y, z, footprint, withSlope) : sampleRaw(w, x, y, z, footprint, withSlope);
}
/** The noise ground itself, under round eight's finish (finish.ts). */
function sampleRaw(w, x, y, z, footprint, withSlope = true) {
    // (REEFS AND RINGS, grown/reefs.ts: islands and reefs on it, or the ground as it is.)
    if (w.reefs === undefined)
        return groundRaw(w, x, y, z, footprint, withSlope);
    return (0, reefs_1.reefsAt)(w, w.reefs, x, y, z, footprint, withSlope, exports.OUT, groundRaw, askAside);
}
const LAST = new Float64Array(7);
/** The ground's own height, asked in the middle of a reading of another place: what that one has found so far is put back after it. */
function askAside(w, x, y, z, footprint) {
    LAST.set(exports.OUT);
    const mode = finish_1.REUSE[0];
    finish_1.REUSE[0] = 0;
    const h = groundRaw(w, x, y, z, footprint, false);
    finish_1.REUSE[0] = mode;
    exports.OUT.set(LAST);
    return h;
}
function groundRaw(w, x, y, z, footprint, withSlope) {
    if (w.dry !== undefined && !(0, salt_1.isBareUpland)(w, x, y, z, footprint)) {
        // (THE DRIED SEA, grown/dry.ts: here the ground is a SALT world's own shape and nothing under it.)
        exports.OUT[0] = (0, salt_1.saltAt)(w, 0, x, y, z, footprint, true);
        const up = drowned_1.SHAPE[1] * x + drowned_1.SHAPE[2] * y + drowned_1.SHAPE[3] * z;
        exports.OUT[1] = drowned_1.SHAPE[1] - up * x;
        exports.OUT[2] = drowned_1.SHAPE[2] - up * y;
        exports.OUT[3] = drowned_1.SHAPE[3] - up * z;
        return exports.OUT[0];
    }
    const raw = rawHeight(w, x, y, z, footprint, withSlope, false);
    const scale = raw >= w.sea ? w.landScale : w.seaScale;
    let lin = (raw - w.sea) * scale;
    let cx = 0;
    let cy = 0;
    let cz = 0;
    if (w.hasSea && lin > -COAST_GATE && lin < COAST_GATE) {
        // COASTS: bays, inlets and islets, finer and finer (see COAST_WANDER).
        const q = 1 - (lin * lin) / (COAST_GATE * COAST_GATE);
        let sum = 0;
        let amp = COAST_WANDER;
        let f = COAST_FREQ;
        for (let o = 0; o < COAST_OCTAVES; o += 1) {
            const fade = fadeOf(f, footprint);
            if (fade <= 0)
                break;
            sum += amp * fade * nz(w.contNoise, x * f + 7.7, y * f - 4.1, z * f + 2.9, withSlope, 32 + o);
            if (withSlope) {
                const g = amp * fade * f * q * q;
                cx += g * noise_1.GRAD[0];
                cy += g * noise_1.GRAD[1];
                cz += g * noise_1.GRAD[2];
            }
            amp *= o < COAST_BAYS ? COAST_FALL : COAST_FINE;
            f *= 2.1;
        }
        if (withSlope) {
            const k = (-4 * q * lin * scale * sum) / (COAST_GATE * COAST_GATE);
            cx += k * S[0];
            cy += k * S[1];
            cz += k * S[2];
        }
        lin += q * q * sum;
    }
    // EYE WORLDS (eye.ts): the seas under the sun have dried to pans, so the shore draws back from the middle.
    const eye = w.kind === 'eye';
    if (eye)
        lin = (0, eye_1.dryMiddle)(lin, (0, eye_1.eyeMu)(x));
    const drowned = w.kind === 'drowned';
    const shaped = drowned || w.kind === 'salt';
    if (shaped)
        lin = drowned ? (0, drowned_1.drownedAt)(w, lin, x, y, z, footprint, withSlope) : (0, salt_1.saltAt)(w, lin, x, y, z, footprint, withSlope);
    // SHATTERED WORLDS (shattered.ts): the cracks between plates that part stand full of lava, over the sea.
    const torn = w.kind === 'shattered';
    if (torn)
        lin = (0, shattered_1.fillSeam)(lin);
    // Land is bent toward the sea (most land is lowland, peaks stay tall): height = lin^LAND_BEND, and its slope with it.
    const bent = lin >= 0 && w.hasSea;
    const by = torn ? shattered_1.YOUNG_BEND : LAND_BEND;
    const h = bent ? Math.pow(lin, by) : lin;
    const bend = bent && lin > 1e-9 ? by * Math.pow(lin, by - 1) : 1;
    exports.OUT[0] = h;
    if (withSlope) {
        // Along the sphere only: the part of the gradient pointing out of the ground is taken away.
        if (eye) {
            for (let n = 0; n < 3; n += 1)
                S[n] *= eye_1.DRY[0];
            cx = cx * eye_1.DRY[0] - eye_1.DRY[1];
            cy *= eye_1.DRY[0];
            cz *= eye_1.DRY[0];
        }
        if (shaped) {
            for (let n = 0; n < 3; n += 1)
                S[n] *= drowned_1.SHAPE[0];
            cx = cx * drowned_1.SHAPE[0] + drowned_1.SHAPE[1];
            cy = cy * drowned_1.SHAPE[0] + drowned_1.SHAPE[2];
            cz = cz * drowned_1.SHAPE[0] + drowned_1.SHAPE[3];
        }
        if (torn) {
            for (let n = 0; n < 3; n += 1)
                S[n] *= shattered_1.FILLED[0];
            cx = cx * shattered_1.FILLED[0] + shattered_1.FILLED[1] * shattered_1.RIFT[1];
            cy = cy * shattered_1.FILLED[0] + shattered_1.FILLED[1] * shattered_1.RIFT[2];
            cz = cz * shattered_1.FILLED[0] + shattered_1.FILLED[1] * shattered_1.RIFT[3];
        }
        const gx = (S[0] * scale + cx) * bend;
        const gy = (S[1] * scale + cy) * bend;
        const gz = (S[2] * scale + cz) * bend;
        const out = gx * x + gy * y + gz * z;
        exports.OUT[1] = gx - out * x;
        exports.OUT[2] = gy - out * y;
        exports.OUT[3] = gz - out * z;
    }
    return h;
}
/**
 * COASTS (coordinator-1211: sand and water "with straight, square edges and right-angled corners"): the land alone runs so
 * smoothly into the sea that its shore had nothing finer than a few dozen cells in it, and a line that smooth is drawn as
 * straight sides and square corners. So ground this near the sea's height (before LAND_BEND) wanders up and down about it:
 * by COAST_WANDER at COAST_FREQ waves, and by COAST_FALL of that at each 2.1 times finer; past COAST_BAYS of those (the bays
 * and islands seen from orbit) by only COAST_FINE of it, so a beach seen from low down is clean, not confetti.
 */
const COAST_GATE = 0.15;
const COAST_WANDER = 0.035;
const COAST_FREQ = 85;
const COAST_FALL = 0.7;
const COAST_BAYS = 2;
const COAST_FINE = 0.35;
const COAST_OCTAVES = 10;
/** Land heights are bent by this power (over 1: wide lowlands by the sea, tall peaks kept); worlds with a sea only. */
const LAND_BEND = 1.7;
/**
 * Round eight, speed T5: a second read at the SAME point with a coarser footprint (finish.ts's calm slope) uses the very
 * same noise values, only each octave's fade differs, so the first read keeps its octaves' values and the second takes
 * them back instead of running the noise again. REUSE[0]: 0 off, 1 keep, 2 take back; REUSE[1]: which read's values.
 * (Same numbers: a value taken back is the one that was computed.)
 */
const KEPT = new Float64Array(42 * 4);
const KEPT_AT = new Int32Array(42);
function nz(noise, x, y, z, slope, slot) {
    const mode = finish_1.REUSE[0];
    noise_1.NZ[0] = x;
    noise_1.NZ[1] = y;
    noise_1.NZ[2] = z;
    if (mode === 0) {
        (0, noise_1.snoiseCore)(noise, slope);
        return noise_1.NZ[3];
    }
    const k = slot * 4;
    if (mode === 2) {
        if (KEPT_AT[slot] === finish_1.REUSE[1]) {
            noise_1.GRAD[0] = KEPT[k + 1];
            noise_1.GRAD[1] = KEPT[k + 2];
            noise_1.GRAD[2] = KEPT[k + 3];
            return KEPT[k];
        }
        (0, noise_1.snoiseCore)(noise, slope);
        return noise_1.NZ[3];
    }
    (0, noise_1.snoiseCore)(noise, slope);
    const n = noise_1.NZ[3];
    KEPT[k] = n;
    KEPT[k + 1] = noise_1.GRAD[0];
    KEPT[k + 2] = noise_1.GRAD[1];
    KEPT[k + 3] = noise_1.GRAD[2];
    KEPT_AT[slot] = slope ? finish_1.REUSE[1] : 0;
    return n;
}
/** Whether plates i and j meet (a range) and do not part (a rift). (A plain function: a closure made in every height read was most of what a bake allocated.) */
function meetingOf(w, i, j) {
    if (w.kind === 'shattered' && !(0, shattered_1.canPart)(w, i, j))
        return true;
    return (0, noise_1.hash32)(i < j ? i : j, i < j ? j : i, w.seed) / 4294967296 < w.meeting;
}
/** The gradient `rawHeight` builds (raw units per unit of space). */
const S = new Float64Array(3);
/** Scratch for the plates near a point: each plate's closeness, the near ones, their edge distances and its slope. */
const DOT = new Float64Array(PLATES_LEAST + PLATES_MORE);
const NEAR = new Int32Array(PLATES_LEAST + PLATES_MORE);
const EDGE = new Float64Array(PLATES_LEAST + PLATES_MORE);
const DE = new Float64Array((PLATES_LEAST + PLATES_MORE) * 3);
/**
 * The height before the sea level and scales: the layers summed. `noHills` measures without hills and craters (the first
 * pass of `bakeLevels`). Slope parts are summed into `S` when `slope` is asked for: each layer's own derivative and its
 * blends (a plate's edge, a range's fade, the hills' land mask) at the warped point, then carried back through the warp
 * (the chain rule); only the hills' erosion damping is held still (Quilez's method does the same).
 */
function rawHeight(w, x, y, z, fp, slope, noHills) {
    let gx = 0;
    let gy = 0;
    let gz = 0;
    // The warp: where the continents and ranges are sampled.
    const wf = WARP_FREQ;
    const wx = nz(w.warpNoise, x * wf, y * wf, z * wf, slope, 0);
    if (slope)
        J.set(noise_1.GRAD, 0);
    const wy = nz(w.warpNoise, x * wf + 31.4, y * wf + 17.2, z * wf - 9.1, slope, 1);
    if (slope)
        J.set(noise_1.GRAD, 3);
    const wz = nz(w.warpNoise, x * wf - 22.6, y * wf + 8.3, z * wf + 41.7, slope, 2);
    if (slope)
        J.set(noise_1.GRAD, 6);
    const qx = x + w.warpAmp * wx;
    const qy = y + w.warpAmp * wy;
    const qz = z + w.warpAmp * wz;
    // CONTINENTS: plain octaves of noise.
    let height = 0;
    let amp = w.contAmp;
    let f = w.contFreq;
    for (let o = 0; o < CONT_OCTAVES; o += 1) {
        const fade = fadeOf(f, fp);
        if (fade <= 0)
            break;
        const n = nz(w.contNoise, qx * f, qy * f, qz * f, slope, 3 + o);
        height += amp * fade * n;
        if (slope) {
            gx += amp * fade * f * noise_1.GRAD[0];
            gy += amp * fade * f * noise_1.GRAD[1];
            gz += amp * fade * f * noise_1.GRAD[2];
        }
        amp *= 0.5;
        f *= 2.03;
    }
    // PLATES: every plate whose middle is nearly as near as the nearest one blends in, each by how near; ranges and rifts
    // come from every such pair. Blending by all of them (never "the second nearest") keeps the ground whole where three
    // plates meet: the second nearest changes there, and anything that hangs on it alone would step.
    const ql = Math.sqrt(qx * qx + qy * qy + qz * qz);
    const ux = qx / ql;
    const uy = qy / ql;
    const uz = qz / ql;
    let d1 = -2;
    let d2 = -2;
    let a = 0;
    let b = 0;
    const { plates } = w;
    const reach = PLATE_BLEND > w.rangeWidth ? PLATE_BLEND : w.rangeWidth;
    const torn = w.kind === 'shattered';
    if (torn) {
        for (let n = 0; n < w.plateCount; n += 1)
            DOT[n] = ux * plates[n * 3] + uy * plates[n * 3 + 1] + uz * plates[n * 3 + 2];
        (0, shattered_1.tear)(w, DOT, qx, qy, qz, fp, reach, slope);
    }
    for (let n = 0; n < w.plateCount; n += 1) {
        const d = torn ? DOT[n] : ux * plates[n * 3] + uy * plates[n * 3 + 1] + uz * plates[n * 3 + 2];
        DOT[n] = d;
        if (d > d1) {
            d2 = d1;
            b = a;
            d1 = d;
            a = n;
        }
        else if (d > d2) {
            d2 = d;
            b = n;
        }
    }
    const edge = d1 - d2;
    let near = 0;
    for (let n = 0; n < w.plateCount; n += 1) {
        const e = d1 - DOT[n];
        if (e >= reach)
            continue;
        NEAR[near] = n;
        EDGE[near] = e;
        if (slope) {
            // How this plate's edge distance (d1 - d_n = u . (Pa - Pn)) changes with the warped point.
            const cx = plates[a * 3] - plates[n * 3];
            const cy = plates[a * 3 + 1] - plates[n * 3 + 1];
            const cz = plates[a * 3 + 2] - plates[n * 3 + 2];
            const uc = ux * cx + uy * cy + uz * cz;
            DE[near * 3] = (cx - uc * ux) / ql;
            DE[near * 3 + 1] = (cy - uc * uy) / ql;
            DE[near * 3 + 2] = (cz - uc * uz) / ql;
            if (torn)
                (0, shattered_1.tearSlope)(w, a, n, DE, near * 3);
        }
        near += 1;
    }
    // Lift: each near plate's, weighted by how near it is (the nearest weighs 1; one on the edge, as much).
    let weights = 0;
    let lifted = 0;
    for (let i = 0; i < near; i += 1) {
        const wt = 1 - smooth(0, PLATE_BLEND, EDGE[i]);
        weights += wt;
        lifted += wt * w.lift[NEAR[i]];
    }
    const lift = lifted / weights;
    height += lift;
    if (slope) {
        for (let i = 0; i < near; i += 1) {
            const dl = (-(w.lift[NEAR[i]] - lift) * smoothSlope(0, PLATE_BLEND, EDGE[i])) / weights;
            gx += dl * DE[i * 3];
            gy += dl * DE[i * 3 + 1];
            gz += dl * DE[i * 3 + 2];
        }
    }
    if (torn) {
        (0, shattered_1.tilt)(w, a, ux, uy, uz, ql, near, NEAR, EDGE, DE, slope);
        height += shattered_1.TILT[0];
        if (slope) {
            gx += shattered_1.TILT[1];
            gy += shattered_1.TILT[2];
            gz += shattered_1.TILT[3];
        }
    }
    exports.OUT[4] = torn ? (0, shattered_1.seenEdge)(w, a, b, slope ? (0, shattered_1.overGround)(edge, b, near, NEAR, DE) : edge, fp) : edge;
    exports.OUT[5] = meetingOf(w, a, b) ? 1 : -1;
    exports.OUT[6] = w.lift[a];
    // How much range and how much rift: 1 - the product of (1 - each pair's share), so pairs add up but never past 1.
    let keepR = 1;
    let keepF = 1;
    let rx = 0;
    let ry = 0;
    let rz = 0;
    let fx = 0;
    let fy = 0;
    let fz = 0;
    for (let i = 0; i < near; i += 1) {
        const ni = 1 - smooth(0, w.rangeWidth, EDGE[i]);
        if (ni <= 0)
            continue;
        for (let j = i + 1; j < near; j += 1) {
            const nj = 1 - smooth(0, w.rangeWidth, EDGE[j]);
            if (nj <= 0)
                continue;
            const pi = NEAR[i];
            const pj = NEAR[j];
            const pair = ni * nj;
            // The pair's share's slope (per unit of share), only when asked.
            let px = 0;
            let py = 0;
            let pz = 0;
            if (slope) {
                const si = -smoothSlope(0, w.rangeWidth, EDGE[i]) * nj;
                const sj = -smoothSlope(0, w.rangeWidth, EDGE[j]) * ni;
                px = si * DE[i * 3] + sj * DE[j * 3];
                py = si * DE[i * 3 + 1] + sj * DE[j * 3 + 1];
                pz = si * DE[i * 3 + 2] + sj * DE[j * 3 + 2];
            }
            if (meetingOf(w, pi, pj)) {
                // Two raised plates meeting make the tallest ranges; a raised and a sunk one, coastal ranges; two sunk, island arcs.
                const both = w.lift[pi] > 0 && w.lift[pj] > 0 ? 1 : w.lift[pi] > 0 || w.lift[pj] > 0 ? 0.45 : 0.3;
                const share = pair * both;
                if (slope) {
                    rx = rx * (1 - share) - keepR * both * px;
                    ry = ry * (1 - share) - keepR * both * py;
                    rz = rz * (1 - share) - keepR * both * pz;
                }
                keepR *= 1 - share;
            }
            else {
                const share = pair * pair;
                if (slope) {
                    fx = fx * (1 - share) - keepF * 2 * pair * px;
                    fy = fy * (1 - share) - keepF * 2 * pair * py;
                    fz = fz * (1 - share) - keepF * 2 * pair * pz;
                }
                keepF *= 1 - share;
            }
        }
    }
    const range = 1 - keepR;
    const rift = 1 - keepF;
    if (torn) {
        if (slope) {
            throughWarp(w, -fx, -fy, -fz, 0, 0, 0);
            shattered_1.RIFT.set(S, 1);
        }
        shattered_1.RIFT[0] = rift;
    }
    // RANGES along meeting edges (ridged multifractal); RIFTS along parting ones.
    if (range > 0) {
        const k = w.rangeAmp * range;
        let ridges = 0;
        let weight = 1;
        let ampR = 1;
        let fr = w.ridgeFreq;
        for (let o = 0; o < RIDGE_OCTAVES; o += 1) {
            const fade = fadeOf(fr, fp);
            if (fade <= 0)
                break;
            const n = nz(w.ridgeNoise, qx * fr, qy * fr, qz * fr, slope, 8 + o);
            const v = 1 - Math.abs(n);
            const ridge = v * v * weight;
            height += k * ampR * fade * ridge;
            ridges += ampR * fade * ridge;
            if (slope) {
                const dv = k * ampR * fade * weight * 2 * v * (n > 0 ? -1 : 1) * fr;
                gx += dv * noise_1.GRAD[0];
                gy += dv * noise_1.GRAD[1];
                gz += dv * noise_1.GRAD[2];
            }
            weight = Math.min(1, Math.max(0, ridge * 2));
            ampR *= 0.5;
            fr *= 2.1;
        }
        if (slope) {
            // range = 1 - keepR, so its slope is minus keepR's.
            const dr = -w.rangeAmp * ridges;
            gx += dr * rx;
            gy += dr * ry;
            gz += dr * rz;
        }
    }
    if (rift > 0) {
        height -= w.riftDepth * rift;
        if (slope) {
            gx += w.riftDepth * fx;
            gy += w.riftDepth * fy;
            gz += w.riftDepth * fz;
        }
    }
    if (noHills) {
        if (slope)
            throughWarp(w, gx, gy, gz, 0, 0, 0);
        return height;
    }
    // HILLS AND VALLEYS: derivative-damped octaves, stronger on high land than on the sea floor. Sampled at the point itself,
    // not the warped one (T2, the coordinator's look note 1): fine noise pushed about by the warp drew concentric swirls inside
    // the continents, like marble. The warp shapes the coasts and ranges only.
    const landAt = 0.5 + 2.5 * (height - w.seaPre);
    const land = Math.min(1, Math.max(0, landAt));
    // (SHATTERED WORLDS: the ground more broken the nearer a plate's edge.)
    const rough = torn ? shattered_1.ROUGH[0] : 1;
    const kh = w.hillAmp * (0.25 + 0.75 * land) * rough;
    // The land mask's own slope (it follows the height so far), applied once the hills' sum is known.
    const mx = gx;
    const my = gy;
    const mz = gz;
    // The hills' own slope, at the point itself (not carried through the warp).
    let hx = 0;
    let hy = 0;
    let hz = 0;
    let sum = 0;
    let dx = 0;
    let dy = 0;
    let dz = 0;
    amp = 1;
    f = w.hillFreq;
    for (let o = 0; o < HILL_OCTAVES; o += 1) {
        const fade = fadeOf(f, fp);
        if (fade <= 0)
            break;
        const n = nz(w.hillNoise, x * f + 5.2, y * f - 1.3, z * f + 8.8, true, 14 + o);
        dx += noise_1.GRAD[0];
        dy += noise_1.GRAD[1];
        dz += noise_1.GRAD[2];
        const damp = 1 / (1 + w.erosion * (dx * dx + dy * dy + dz * dz));
        sum += amp * fade * damp * n;
        if (slope) {
            const g = kh * amp * fade * damp * f;
            hx += g * noise_1.GRAD[0];
            hy += g * noise_1.GRAD[1];
            hz += g * noise_1.GRAD[2];
        }
        amp *= 0.5;
        f *= 2.0;
    }
    height += kh * sum;
    if (slope && landAt > 0 && landAt < 1) {
        const dm = w.hillAmp * 0.75 * 2.5 * sum * rough;
        gx += dm * mx;
        gy += dm * my;
        gz += dm * mz;
    }
    if (torn && slope) {
        const dr = w.hillAmp * (0.25 + 0.75 * land) * sum;
        gx += dr * shattered_1.ROUGH[1];
        gy += dr * shattered_1.ROUGH[2];
        gz += dr * shattered_1.ROUGH[3];
    }
    // CRATERS (at the point itself, not the warped one).
    const cratered = w.craterDensity > 0;
    let more = 1;
    if (cratered) {
        const deep = craters(w, x, y, z, fp, slope);
        if (w.worn === true && height < w.sea) {
            const under = (height - w.sea) * w.seaScale;
            const whole = smooth(-WORN_UNDER, 0, under);
            more += deep * smoothSlope(-WORN_UNDER, 0, under) * w.seaScale;
            height += deep * whole;
            for (let n = 0; n < 3; n += 1)
                C[n] *= whole;
        }
        else
            height += deep;
    }
    if (slope)
        throughWarp(w, gx * more, gy * more, gz * more, hx * more + (cratered ? C[0] : 0), hy * more + (cratered ? C[1] : 0), hz * more + (cratered ? C[2] : 0));
    return height;
}
/** The warp noises' gradients from the last `rawHeight` (rows: the x, y and z warps). */
const J = new Float64Array(9);
const WARP_FREQ = 1.6;
/**
 * The slope at the point from the slope at the warped point (q = p + amp w(p): dq/dp = I + amp wf dw/dp, so
 * dh/dp = (dq/dp)^T dh/dq), plus what was found at the point itself; into S.
 */
function throughWarp(w, gx, gy, gz, px, py, pz) {
    const k = w.warpAmp * WARP_FREQ;
    S[0] = gx + k * (gx * J[0] + gy * J[3] + gz * J[6]) + px;
    S[1] = gy + k * (gx * J[1] + gy * J[4] + gz * J[7]) + py;
    S[2] = gz + k * (gx * J[2] + gy * J[5] + gz * J[8]) + pz;
}
/** The craters' own gradient, from the last `craters` call. */
const C = new Float64Array(3);
/**
 * Craters: each cell of a 3D lattice (at several sizes, each 1.9 times finer) may hold one, a bowl with a raised rim, its
 * bowl no wider than a third of its cell and its rim no wider than half, so a point only has to look at the 8 cells nearest
 * it (those hold every middle within half a cell). Seeded by the cell, so the same
 * crater is there at every footprint that can show it.
 */
function craters(w, x, y, z, fp, slope) {
    let total = 0;
    C[0] = 0;
    C[1] = 0;
    C[2] = 0;
    let s = w.craterScale;
    for (let layer = 0; layer < CRATER_LAYERS; layer += 1, s *= CRATER_STEP) {
        // The biggest crater of this size is 0.33 / s radians across its radius; shown while that spans a footprint or more.
        const fade = fadeOf(3 * s, fp * 1.4);
        if (fade <= 0 || (w.thick > 0 && s > CRATER_WORN))
            break;
        const px = x * s;
        const py = y * s;
        const pz = z * s;
        const ix = Math.floor(px);
        const iy = Math.floor(py);
        const iz = Math.floor(pz);
        const ox = px - ix < 0.5 ? -1 : 0;
        const oy = py - iy < 0.5 ? -1 : 0;
        const oz = pz - iz < 0.5 ? -1 : 0;
        for (let c = 0; c < 8; c += 1) {
            const cx = ix + ox + (c & 1);
            const cy = iy + oy + ((c >> 1) & 1);
            const cz = iz + oz + ((c >> 2) & 1);
            const h0 = (0, noise_1.hash32)(cx, cy, (0, noise_1.hash32)(cz, layer, w.seed));
            if (h0 / 4294967296 > w.craterDensity)
                continue;
            const h1 = (0, noise_1.hash32)(h0, 1);
            const h2 = (0, noise_1.hash32)(h0, 2);
            const h3 = (0, noise_1.hash32)(h0, 3);
            const mx = cx + (h1 & 0xffff) / 65536;
            const my = cy + (h1 >>> 16) / 65536;
            const mz = cz + (h2 & 0xffff) / 65536;
            const u = (h2 >>> 16) / 65536;
            const r = 0.06 + 0.27 * u * u;
            const ex = px - mx;
            const ey = py - my;
            const ez = pz - mz;
            const d = Math.sqrt(ex * ex + ey * ey + ez * ez);
            const q = d / r;
            if (q >= 1.5)
                continue;
            // Depth in heights: deeper for bigger craters, softer on older worlds.
            const R = r / s;
            const depth = Math.min(0.85, 0.9 * Math.sqrt(R / 0.05)) * (1.15 - 0.5 * w.age) * fade * (0.6 + 0.4 * ((h3 & 255) / 255));
            const rim = depth * 0.35;
            let hq;
            let dq;
            if (q < 1) {
                hq = (rim + depth) * q * q - depth;
                dq = 2 * (rim + depth) * q;
            }
            else {
                const tq = (q - 1) / 0.5;
                hq = rim * (1 - tq * tq * (3 - 2 * tq));
                dq = rim * (-6 * tq + 6 * tq * tq) / 0.5;
            }
            total += hq;
            if (slope && d > 1e-12) {
                const g = (dq / r) * (s / d);
                C[0] += g * ex;
                C[1] += g * ey;
                C[2] += g * ez;
            }
        }
    }
    return total;
}
/** Height in radii above the sea (or the basins), for a height from `sample`. */
const radiiOf = (h) => h * exports.RELIEF;
exports.radiiOf = radiiOf;
/** The footprint of one sample, in radians, for `cells` samples across `span` radians of the sphere. */
const footprintOf = (span, cells) => span / Math.max(1, cells);
exports.footprintOf = footprintOf;
