"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.slopeOfOut = exports.frozenAt = exports.BIOME_FOOTPRINT = exports.CLIMATE = exports.beltWind = exports.beltsOf = exports.LAPSE = exports.MEAN_LON = exports.MEAN_LAT = exports.isSea = exports.BELTS = exports.BIOME_NAMES = exports.BIOMES = exports.BIOME = void 0;
exports.meansOf = meansOf;
exports.meansSteps = meansSteps;
exports.bakeMeans = bakeMeans;
exports.climateAt = climateAt;
exports.biomeAt = biomeAt;
exports.lightsCanBe = lightsCanBe;
/**
 * TERRAIN T1 (R1206-09, SPEC-starfield-terrain.md, "The biome model"): what grows (or lies) at each point of a world.
 *
 * First each world's CLIMATE MEANS (`bakeMeans`, once per world): on a coarse latitude-longitude grid, the year's mean
 * temperature at sea level and how wet the ground is.
 * - Temperature from its sunlight and the year's mean sunshine by latitude (the axis spreads it toward the poles), the
 *   air's warming and thin air's colder poles; then less with height (the LAPSE RATE: about 6.5 degrees a kilometre).
 * - Wetness from wind carrying water along each row of latitude: winds blow east or west in belts (more belts the faster it
 *   spins, as climate.ts's Coriolis); over the sea the air picks water up (more when warm); over land it rains some away, and
 *   much more where the ground RISES under it, so the far side of a range is dry: its RAIN SHADOW (Red Blob Games'
 *   mapgen4 method, Apache-2.0: the method only, our own code). Rising-air belts (the equator, the polar fronts) wetter,
 *   sinking-air belts (about 30 degrees, the poles) drier.
 * Then per point (`biomeAt`): a Whittaker table (temperature x wetness; the public chart), with sea, shelf and sea ice by
 * depth, coast sand, snow and bare rock by height and slope, and each world kind's own overrides (metal, volcanic, desert,
 * airless). A JITTER (0 to 1, the ground-tied dither's value at that cell) shifts the thresholds a little, so biome edges
 * are dithered, never hard lines.
 *
 * An EYE world (eye.ts) has neither belts nor latitudes: its heat and wetness go by how high its sun stands, for ever.
 *
 * climate.ts stays the weather's brain (clouds and storms over time); these are the year's means the land is shaped by.
 * When hook H5 lands, climate.ts reads its seas from `planet.ts`, so the two agree.
 */
const drowned_1 = require("./drowned");
const by_rain_1 = require("./grown/by-rain");
const life_1 = require("./grown/life");
const reefs_1 = require("./grown/reefs");
const thirst_1 = require("./grown/thirst");
const eye_1 = require("./eye");
const floor_1 = require("./grown/floor");
const seas_1 = require("./grown/seas");
const planet_1 = require("./planet");
const noise_1 = require("./noise");
const salt_1 = require("./salt");
const shattered_1 = require("./shattered");
/** The biomes, as numbers (one byte a sample in the tiles). */
exports.BIOME = {
    DEEP: 0,
    SEA: 1,
    SHELF: 2,
    SEA_ICE: 3,
    SAND: 4,
    GRASS: 5,
    SAVANNA: 6,
    HOT_DESERT: 7,
    COLD_DESERT: 8,
    FOREST: 9,
    BOREAL: 10,
    JUNGLE: 11,
    WETLAND: 12,
    TUNDRA: 13,
    ICE: 14,
    SNOW: 15,
    ROCK: 16,
    BASALT: 17,
    LAVA: 18,
    ASH: 19,
    METAL: 20,
    MIRROR: 21,
    RUST: 22,
    REGOLITH: 23,
    MARE: 24,
    DUNES: 25,
    SALT: 26,
    // What a dried sea left (grown/dry.ts): its mud, its pink rim, its red one, the ridges of its salt.
    MUD: 27,
    BLUSH: 28,
    BLOOM: 29,
    CRUST: 30,
    // (GROWN.dunes, grown/dunes.ts: a desert's bare ground between its dunes; the tints it has from too high to see them; sand on a white pan.)
    BARE: 31,
    THIN_SAND: 32,
    HALF_SAND: 33,
    SALT_SAND: 34,
    // (...and the sand of the dunes itself: DUNES' ink, but loose, so no rock wall is drawn on its steep sides.)
    LOOSE_SAND: 35,
    // THIRST (grown/thirst.ts): grass and bare ground by turns, too fine to tell apart from here: three quarters, half and a quarter green, on cool ground and on hot.
    BELT_3: 36,
    BELT_2: 37,
    BELT_1: 38,
    BELT_HOT_3: 39,
    BELT_HOT_2: 40,
    BELT_HOT_1: 41,
    // (...and seen nearer: a band itself, or the bare ground between two, and how much of the belt is green there. How far they stand apart is the picture's: `BELTS`.)
    BAND_3_GREEN: 42,
    BAND_3_BARE: 43,
    BAND_2_GREEN: 44,
    BAND_2_BARE: 45,
    BAND_1_GREEN: 46,
    BAND_1_BARE: 47,
    BAND_HOT_3_GREEN: 48,
    BAND_HOT_3_BARE: 49,
    BAND_HOT_2_GREEN: 50,
    BAND_HOT_2_BARE: 51,
    BAND_HOT_1_GREEN: 52,
    BAND_HOT_1_BARE: 53,
    // What a sea that shrank left besides (grown/floor.ts): the finer, darker mud of its deeper floor, and its last water where most of it has gone, shallow and deep.
    SILT: 54,
    BRINE: 55,
    BRINE_DEEP: 56,
    // ...and a crack in that mud (RUST is a desert's cliffs).
    CRACK: 57,
    // Coral just under the water (grown/reefs.ts): water still, the palest of it.
    REEF: 58,
};
/** How many kinds of ground there are: counted, never written down. */
exports.BIOMES = Object.keys(exports.BIOME).length;
exports.BIOME_NAMES = Object.keys(exports.BIOME);
/**
 * Those in-between kinds: their green, their bare ground, how much of the belt is green there, and how green the place itself is once it is seen whole. Their inks are mixed of the two's (palette.ts
 * `mixBelts`): all of the belt's one tone from so far that a band is too small to draw, and the nearer one comes the more each place its own.
 */
exports.BELTS = [
    [exports.BIOME.BELT_3, exports.BIOME.GRASS, exports.BIOME.COLD_DESERT, 0.75, 0.75],
    [exports.BIOME.BELT_2, exports.BIOME.GRASS, exports.BIOME.COLD_DESERT, 0.5, 0.5],
    [exports.BIOME.BELT_1, exports.BIOME.GRASS, exports.BIOME.COLD_DESERT, 0.25, 0.25],
    [exports.BIOME.BELT_HOT_3, exports.BIOME.SAVANNA, exports.BIOME.HOT_DESERT, 0.75, 0.75],
    [exports.BIOME.BELT_HOT_2, exports.BIOME.SAVANNA, exports.BIOME.HOT_DESERT, 0.5, 0.5],
    [exports.BIOME.BELT_HOT_1, exports.BIOME.SAVANNA, exports.BIOME.HOT_DESERT, 0.25, 0.25],
    [exports.BIOME.BAND_3_GREEN, exports.BIOME.GRASS, exports.BIOME.COLD_DESERT, 0.75, 1],
    [exports.BIOME.BAND_3_BARE, exports.BIOME.GRASS, exports.BIOME.COLD_DESERT, 0.75, 0],
    [exports.BIOME.BAND_2_GREEN, exports.BIOME.GRASS, exports.BIOME.COLD_DESERT, 0.5, 1],
    [exports.BIOME.BAND_2_BARE, exports.BIOME.GRASS, exports.BIOME.COLD_DESERT, 0.5, 0],
    [exports.BIOME.BAND_1_GREEN, exports.BIOME.GRASS, exports.BIOME.COLD_DESERT, 0.25, 1],
    [exports.BIOME.BAND_1_BARE, exports.BIOME.GRASS, exports.BIOME.COLD_DESERT, 0.25, 0],
    [exports.BIOME.BAND_HOT_3_GREEN, exports.BIOME.SAVANNA, exports.BIOME.HOT_DESERT, 0.75, 1],
    [exports.BIOME.BAND_HOT_3_BARE, exports.BIOME.SAVANNA, exports.BIOME.HOT_DESERT, 0.75, 0],
    [exports.BIOME.BAND_HOT_2_GREEN, exports.BIOME.SAVANNA, exports.BIOME.HOT_DESERT, 0.5, 1],
    [exports.BIOME.BAND_HOT_2_BARE, exports.BIOME.SAVANNA, exports.BIOME.HOT_DESERT, 0.5, 0],
    [exports.BIOME.BAND_HOT_1_GREEN, exports.BIOME.SAVANNA, exports.BIOME.HOT_DESERT, 0.25, 1],
    [exports.BIOME.BAND_HOT_1_BARE, exports.BIOME.SAVANNA, exports.BIOME.HOT_DESERT, 0.25, 0],
];
/** Under the sea (any of these). */
const isSea = (b) => b <= exports.BIOME.SEA_ICE || b === exports.BIOME.BRINE || b === exports.BIOME.BRINE_DEEP || b === exports.BIOME.REEF;
exports.isSea = isSea;
/** The grid of climate means: rows of latitude (south to north) by columns round. */
exports.MEAN_LAT = 48;
exports.MEAN_LON = 96;
/**
 * The year's mean temperature at sea level at latitude sine `s`, worked out exactly (not read off the grid: a grid read bends
 * at each row, and the ice edge drew straight segments along the rows near the poles; T2).
 */
function heatAt(w, global, spread, s) {
    const s2 = s * s;
    return global + spread * (sunshine(s, w.axis) - 1) - POLE_EXTRA * s2 * s2 * s2;
}
/** Degrees colder per height 1 (height 1 is RELIEF radii, about 7.6 km on an Earth: 6.5 degrees a kilometre). */
exports.LAPSE = 6.5 * (planet_1.RELIEF * 6371);
/** A world's mean temperature at sunlight 1 with middling air, and how the light moves it (degrees per doubling). */
const GLOBAL_AT_1 = 14;
const PER_DOUBLING = 38;
/** Degrees between the equator's and the poles' year-mean sunshine (Earth-like air), more with thin air. */
const POLE_SPREAD = 50;
/** The poles colder still (ice and snow reflect the little light they get): degrees at the pole, falling off fast. */
const POLE_EXTRA = 6;
/** Each kind's mean temperature is held between these (degrees): its name is what it looks like. */
const KIND_HEAT = {
    temperate: [8, 20],
    ocean: [10, 22],
    desert: [22, 40],
    ice: [-40, -14],
    volcanic: [30, 80],
    // (Only once EDIT has set it turning: its eye closes, and it has belts and poles as any world.)
    eye: [10, 22],
    drowned: [20, 28],
    salt: [22, 40],
    shattered: [27, 36],
};
const mean = new WeakMap();
/** A world's climate means, made once and kept. */
function meansOf(w) {
    let m = mean.get(w);
    if (m === undefined) {
        m = bakeMeans(w);
        mean.set(w, m);
    }
    return m;
}
/**
 * T7 SPEED: `meansOf` made in small steps (a few rows of the grid each), for a world made a slice a frame. TURNS T5: a world
 * whose turning was edited is the same ground, so it may be given the heights its first climate was made from (`heights`,
 * a Means' `height`): its climate is then made in well under a slice.
 */
function* meansSteps(w, heights) {
    if (!mean.has(w))
        mean.set(w, yield* bakeSteps(w, heights));
}
/** The year's mean sunshine at latitude sine `s`, about 1 on average (the second Legendre term; its size from the axis). */
function sunshine(s, axis) {
    const sa = Math.sin(axis);
    // About 0.48 at Earth's lean; a world with no lean has colder poles, a far-leaning one milder.
    const k = 0.6 - 0.75 * sa * sa;
    return 1 - k * 0.5 * (3 * s * s - 1);
}
/** How many belts of wind a world has from its equator to a pole, and which way the nth from the equator blows (1 east, -1 west). The rain here and the dunes (grown/dunes.ts) both ask. */
const beltsOf = (spin) => Math.max(1, Math.min(6, Math.round(3 * Math.sqrt(Math.max(0.01, spin) / 0.08))));
exports.beltsOf = beltsOf;
const beltWind = (n) => (n % 2 === 0 ? -1 : 1);
exports.beltWind = beltWind;
/** The grid's footprint when its heights are measured (the grid is about 4 degrees a cell). */
const MEANS_FOOTPRINT = 0.05;
function bakeMeans(w) {
    const steps = bakeSteps(w);
    for (;;) {
        const step = steps.next();
        if (step.done === true)
            return step.value;
    }
}
function* bakeSteps(w, heights) {
    const cells = exports.MEAN_LAT * exports.MEAN_LON;
    const heat = new Float32Array(cells);
    const wet = new Float32Array(cells);
    const height = new Float32Array(cells);
    const wind = new Int8Array(exports.MEAN_LAT);
    const air = w.thick;
    const physics = GLOBAL_AT_1 + PER_DOUBLING * Math.log2(w.light) + 10 * (air - 0.5);
    // Each kind keeps to its name (a temperate world is temperate); a spent world (CYCLICAL's age) freezes.
    const [least, most] = KIND_HEAT[w.kind] ?? [-80, 80];
    const eyed = (0, eye_1.isEyed)(w);
    const global = (eyed ? (0, eye_1.twilightOf)(w) : Math.min(most, Math.max(least, physics))) - (w.age > 0.85 ? (w.age - 0.85) * 200 : 0);
    const spread = POLE_SPREAD * (1 + 0.3 * (1 - air));
    // Wind belts per hemisphere: three at a middling spin, more the faster it turns.
    const belts = (0, exports.beltsOf)(w.spin);
    const belt = 90 / belts;
    const sea = new Uint8Array(cells);
    for (let j = 0; j < exports.MEAN_LAT; j += 1) {
        if ((j & 3) === 3)
            yield;
        const lat = -90 + ((j + 0.5) * 180) / exports.MEAN_LAT;
        const s = Math.sin((lat * Math.PI) / 180);
        const c = Math.cos((lat * Math.PI) / 180);
        const t = heatAt(w, global, spread, s);
        // The belt nearest the equator blows west (trade winds), the next east, and so on.
        wind[j] = (0, exports.beltWind)(Math.floor(Math.abs(lat) / belt));
        for (let i = 0; i < exports.MEAN_LON; i += 1) {
            const lon = ((i + 0.5) / exports.MEAN_LON) * Math.PI * 2;
            const k = j * exports.MEAN_LON + i;
            const h = heights !== undefined ? heights[k] : (0, planet_1.sampleBefore)(w, c * Math.cos(lon), s, c * Math.sin(lon), MEANS_FOOTPRINT, false);
            height[k] = h;
            sea[k] = w.hasSea && h < 0 ? 1 : 0;
            heat[k] = eyed ? (0, eye_1.eyeHeat)(global, (0, eye_1.eyeMu)(c * Math.cos(lon))) : t;
            if (eyed)
                wet[k] = sea[k] ? 1 : (0, eye_1.eyeWet)((0, eye_1.eyeMu)(c * Math.cos(lon)));
        }
    }
    if (eyed)
        return { heat, wet, wind, height, global, spread };
    // Water carried by the wind along each row, twice round (the first lap only fills the air).
    const EVAPORATE = 0.22;
    const RAIN = 0.07;
    const LIFT = 2.4;
    const RISE_LEAST = 0.04;
    const dryWorld = w.hasSea ? 1 : 0.15;
    for (let j = 0; j < exports.MEAN_LAT; j += 1) {
        if ((j & 7) === 7)
            yield;
        const lat = -90 + ((j + 0.5) * 180) / exports.MEAN_LAT;
        // Rising air (the equator, the fronts between belts two and three) rains more; sinking air (about 30, the poles) less.
        const rising = 0.5 + 0.5 * Math.cos((Math.abs(lat) * Math.PI) / belt);
        const step = wind[j];
        let m = 0;
        let prev = 0;
        for (let lap = 0; lap < 2; lap += 1) {
            for (let n = 0; n < exports.MEAN_LON; n += 1) {
                const i = step > 0 ? n : exports.MEAN_LON - 1 - n;
                const k = j * exports.MEAN_LON + i;
                const h = height[k];
                const warm = heat[k];
                if (sea[k]) {
                    const holds = Math.min(1.2, Math.max(0.05, 0.2 + (warm + 10) / 40)) * dryWorld;
                    m += (holds - m) * EVAPORATE;
                    if (lap === 1)
                        wet[k] = 1;
                }
                else {
                    // Only a real rise lifts the air (a range, an escarpment), not the bumps of ordinary ground.
                    const up = Math.max(0, h - prev - RISE_LEAST);
                    const fall = Math.min(m, m * RAIN * (0.08 + 1.9 * rising * rising) + m * LIFT * up);
                    m -= fall;
                    // A little comes back off wet ground (forests keep their own rain going).
                    m += fall * 0.25;
                    if (lap === 1)
                        wet[k] = Math.min(1, fall * 9);
                }
                prev = sea[k] ? 0 : h;
            }
        }
    }
    // Soften across the rows a little (wind is not only east and west), seas left at 1.
    const blurred = Float32Array.from(wet);
    for (let pass = 0; pass < 2; pass += 1) {
        yield;
        for (let j = 0; j < exports.MEAN_LAT; j += 1) {
            for (let i = 0; i < exports.MEAN_LON; i += 1) {
                const k = j * exports.MEAN_LON + i;
                if (sea[k])
                    continue;
                const up = j + 1 < exports.MEAN_LAT ? (j + 1) * exports.MEAN_LON + i : k;
                const down = j > 0 ? (j - 1) * exports.MEAN_LON + i : k;
                const east = j * exports.MEAN_LON + ((i + 1) % exports.MEAN_LON);
                const west = j * exports.MEAN_LON + ((i + exports.MEAN_LON - 1) % exports.MEAN_LON);
                // Land neighbours only: the sea's own wetness (1) would soak every coast.
                const own = wet[k];
                const of = (n) => (sea[n] ? own : wet[n]);
                const around = (of(up) + of(down) + of(east) + of(west)) / 4;
                blurred[k] = own * 0.6 + around * 0.4;
            }
        }
        wet.set(blurred);
    }
    return { heat, wet, wind, height, global, spread };
}
/** Bilinear read of a means grid at a point on the unit sphere (y is the spin axis). */
function readMeans(grid, x, y, z) {
    const lat = Math.asin(Math.max(-1, Math.min(1, y)));
    let lon = Math.atan2(z, x);
    if (lon < 0)
        lon += Math.PI * 2;
    const fy = Math.min(exports.MEAN_LAT - 1, Math.max(0, ((lat + Math.PI / 2) / Math.PI) * exports.MEAN_LAT - 0.5));
    const fx = (lon / (Math.PI * 2)) * exports.MEAN_LON - 0.5;
    const j0 = Math.floor(fy);
    const j1 = Math.min(exports.MEAN_LAT - 1, j0 + 1);
    const ty = fy - j0;
    const i0f = Math.floor(fx);
    const tx = fx - i0f;
    const i0 = ((i0f % exports.MEAN_LON) + exports.MEAN_LON) % exports.MEAN_LON;
    const i1 = (i0 + 1) % exports.MEAN_LON;
    const top = grid[j0 * exports.MEAN_LON + i0] * (1 - tx) + grid[j0 * exports.MEAN_LON + i1] * tx;
    const bottom = grid[j1 * exports.MEAN_LON + i0] * (1 - tx) + grid[j1 * exports.MEAN_LON + i1] * tx;
    return top * (1 - ty) + bottom * ty;
}
/** How far aside (radians, for a noise of 1): some half of a cell of that net. */
const RAIN_ASIDE = 0.045;
/** The temperature and wetness at a point and height (the last `climateAt`), read straight after it. */
exports.CLIMATE = new Float64Array(2);
/**
 * The year's mean temperature (degrees) and wetness (0 to 1) at a point on the unit sphere and height `h`, into CLIMATE.
 * A small noise of the world's own breaks up the belts (no climate follows a latitude line exactly).
 */
function climateAt(w, x, y, z, h) {
    const m = meansOf(w);
    const n = (0, noise_1.snoise)(w.warpNoise, x * 6 + 11.1, y * 6 - 4.4, z * 6 + 2.7);
    // A slower, bigger swing too, so the ice edge and the belts wander rather than follow a latitude line.
    const slow = (0, noise_1.snoise)(w.contNoise, x * 2.2 - 7.7, y * 2.2 + 3.1, z * 2.2 + 5.5);
    const mid = (0, noise_1.snoise)(w.hillNoise, x * 4.5 + 1.9, y * 4.5 - 6.2, z * 4.5 + 3.3);
    // And a fine one, so the ice's edge is ragged, not a smooth line (the coordinator's look note 3, T2).
    const fine = (0, noise_1.snoise)(w.ridgeNoise, x * 15 - 3.3, y * 15 + 9.9, z * 15 - 1.4);
    const eyed = (0, eye_1.isEyed)(w);
    let t = (eyed ? (0, eye_1.eyeHeat)(m.global, (0, eye_1.eyeMu)(x)) : heatAt(w, m.global, m.spread, y)) + 3 * n + 7 * slow + 4 * mid + 2.5 * fine;
    // The sea holds the year's heat: its cold is milder (so the ice edge sits farther out, and wanders).
    if (w.hasSea && h < 0)
        t = t * 0.75 + m.global * 0.25;
    exports.CLIMATE[0] = t - exports.LAPSE * Math.max(0, h);
    // (An EYE world's wetness is worked out here, not read off the grid: its rings are rings, and its land wet and dry in patches.)
    // (LANDS TOGETHER 2: the rain is known on a net four degrees wide, and read straight between its cells, so a border by the rain ran dead straight along them for a way. On land that rain has made, where
    // who lives there is asked, it is read a little aside, by the noise that is there already.)
    let [rx, ry, rz] = [x, y, z];
    if (w.grown && by_rain_1.GROWN.rain && !eyed) {
        rx += RAIN_ASIDE * (n + 0.6 * fine);
        ry += RAIN_ASIDE * (mid - 0.6 * fine);
        rz += RAIN_ASIDE * (slow + 0.6 * fine);
        const long = Math.sqrt(rx * rx + ry * ry + rz * rz);
        rx /= long;
        ry /= long;
        rz /= long;
    }
    exports.CLIMATE[1] = Math.min(1, Math.max(0, eyed ? (0, eye_1.eyeWet)((0, eye_1.eyeMu)(x)) * (1 + 0.45 * mid) + 0.05 * n : readMeans(m.wet, rx, ry, rz) + 0.08 * n));
}
// (THE SEAS THAT SHRINK, grown/seas.ts: their book asks for it here.)
seas_1.CLIMATE_DOOR.steps = meansSteps;
seas_1.CLIMATE_DOOR.at = (w, x, y, z) => {
    climateAt(w, x, y, z, 0);
    return [exports.CLIMATE[0], exports.CLIMATE[1]];
};
/**
 * The footprint a biome's slope is measured at (radians, about 25 km on an Earth), whatever the footprint drawn: slope grows
 * with every octave added, so a slope read at the drawn footprint would turn forest to rock as the camera came down. The
 * same point is the same biome from orbit to the ground.
 */
exports.BIOME_FOOTPRINT = 0.004;
/** How the jitter (0 to 1) moves the thresholds: degrees and wetness either way. */
const JITTER_HEAT = 2.5;
const JITTER_WET = 0.05;
/** The sea's ice breaks up over these degrees either way: floes and leads of the world's own, not the jitter's dots (close to, each a # on the water). */
const FLOES = 3;
const floesAt = (w, x, y, z) => 0.8 * (0, noise_1.snoise)(w.hillNoise, x * 60 + 4.2, y * 60 - 8.8, z * 60 + 1.7) + 0.4 * (0, noise_1.snoise)(w.ridgeNoise, x * 230 - 6.1, y * 230 + 2.9, z * 230 + 7.4);
/**
 * The biome at a point of the unit sphere, its height `h` (from `sample`) and slope (radii per radian along the ground, the
 * size of `sample`'s slope times RELIEF), with `jitter` 0 to 1 (the ground-tied dither there; 0.5 for none). Reads the plate
 * edge `sample` left in OUT for volcanic worlds' lava, so call it straight after `sample` for that point. `water`: grown/water.ts `waterAt` there. `fp`: how fine it is looked at (what a shrunken sea left has lines that come in as one comes nearer).
 */
function biomeAt(w, x, y, z, h, slope, jitter = 0.5, water = null, fp = exports.BIOME_FOOTPRINT) {
    // SALT WORLDS: three grounds, by the shape alone (before the climate, whose first reading samples other places).
    if (w.kind === 'salt')
        return exports.BIOME[(0, salt_1.saltGround)(w)];
    // (REEFS AND RINGS, grown/reefs.ts: what lies here, for the same reason.)
    const laid = w.reefs === undefined ? 0 : reefs_1.LAID[0];
    climateAt(w, x, y, z, h);
    const j = jitter - 0.5;
    const t = exports.CLIMATE[0] + JITTER_HEAT * 2 * j;
    const wet = exports.CLIMATE[1] + JITTER_WET * 2 * j;
    const steep = slope > 0.55 + 0.2 * j;
    if (w.kind === 'airless') {
        if (h < 0.02 * j)
            return exports.BIOME.MARE;
        return steep ? exports.BIOME.ROCK : exports.BIOME.REGOLITH;
    }
    if (w.kind === 'metal') {
        if (h < -0.15 + 0.05 * j)
            return exports.BIOME.MIRROR;
        if (steep || h > 0.55 + 0.1 * j)
            return exports.BIOME.RUST;
        return h < 0.05 ? exports.BIOME.MIRROR : exports.BIOME.METAL;
    }
    // SHATTERED WORLDS (shattered.ts): lava in the seams between plates that part, its cooling crust and burnt rock beside it; black rock on the plates, paler where they are raised: a young world, dark, with a glow, and no snow.
    if (w.kind === 'shattered') {
        const seam = (0, shattered_1.seamAt)(w, x, y, z, planet_1.OUT[4], planet_1.OUT[5] < 0, jitter);
        if (seam === 3 || (seam > 0 && h >= 0))
            return seam === 3 ? exports.BIOME.LAVA : seam === 2 ? exports.BIOME.RUST : exports.BIOME.BASALT;
        if (h >= 0)
            return (0, shattered_1.isBare)(w, x, y, z, h, planet_1.OUT[6], jitter) ? exports.BIOME.ROCK : exports.BIOME.BASALT;
    }
    // THE SEAS THAT SHRINK (grown/floor.ts): what one left on its floor, and brine.
    if (w.seas !== undefined) {
        const left = (0, floor_1.leftAt)(w, x, y, z, h, fp, exports.CLIMATE[0]);
        if (left !== null)
            return exports.BIOME[left];
    }
    if (w.hasSea && h < 0) {
        const warm = exports.CLIMATE[0] + 15;
        if (warm < -FLOES || (warm < FLOES && warm < FLOES * floesAt(w, x, y, z)))
            return exports.BIOME.SEA_ICE;
        if (laid === reefs_1.LIES.rim || laid === reefs_1.LIES.coast)
            return exports.BIOME.REEF;
        if (h > -0.07 + 0.03 * j)
            return exports.BIOME.SHELF;
        return h > -0.45 ? exports.BIOME.SEA : exports.BIOME.DEEP;
    }
    if (w.kind === 'volcanic') {
        // Lava runs along the rifts and pools in the lowest basins; ash on the plains round it; basalt elsewhere.
        if (planet_1.OUT[5] < 0 && planet_1.OUT[4] < 0.018 + 0.006 * j)
            return exports.BIOME.LAVA;
        if (h < 0.03 + 0.03 * j && !w.hasSea)
            return exports.BIOME.LAVA;
        if (steep)
            return exports.BIOME.ROCK;
        return wet + 0.3 * j > 0.3 ? exports.BIOME.ASH : exports.BIOME.BASALT;
    }
    // EYE WORLDS: the scorched middle. Dark burnt rock right under the sun, white pans where its seas were, sand round it.
    if (t > eye_1.EYE.sand && (0, eye_1.isEyed)(w)) {
        if (steep)
            return exports.BIOME.ROCK;
        const burnt = t > eye_1.EYE.burnt + 5 * j;
        if (h < (burnt ? eye_1.EYE.burntPan : eye_1.EYE.pan) * (1 + 0.12 * j))
            return exports.BIOME.SALT;
        if (burnt)
            return exports.BIOME.BASALT;
        return h < 0.3 + 0.1 * j ? exports.BIOME.DUNES : exports.BIOME.HOT_DESERT;
    }
    // DROWNED WORLDS: their land is all their own (no snow on a stack).
    if (w.kind === 'drowned')
        return exports.BIOME[(0, drowned_1.drownedGround)(w, x, y, z, h, slope, t + exports.LAPSE * h, j)];
    // A string's islands (grown/reefs.ts): banks of sand on a rim; bare rock on top of a young peak.
    if (laid === reefs_1.LIES.rim)
        return exports.BIOME.SAND;
    if (laid === reefs_1.LIES.hill && h > PEAK + 0.05 * j + PEAK_RAGGED * (0, noise_1.snoise)(w.ridgeNoise, x * 95 + 2.2, y * 95 - 7.4, z * 95 + 5.8))
        return t < -3 ? exports.BIOME.SNOW : exports.BIOME.ROCK;
    // Snow and bare rock by height, temperature and slope.
    if (t < -12 + 4 * j)
        return wet > 0.05 ? (steep ? exports.BIOME.ROCK : w.kind === 'ice' || h < 0.5 ? exports.BIOME.ICE : exports.BIOME.SNOW) : exports.BIOME.COLD_DESERT;
    if (h > 0.25 && t < -3)
        return steep ? exports.BIOME.ROCK : exports.BIOME.SNOW;
    if (steep && h > 0.12)
        return exports.BIOME.ROCK;
    // A thin strip of coast sand where it is not frozen.
    if (w.hasSea && h < 0.003 + 0.002 * j && t > 2)
        return w.kind === 'desert' ? exports.BIOME.DUNES : exports.BIOME.SAND;
    if (w.kind === 'desert') {
        // (Where the seas shrink, a pan is the floor of one that dried, and nothing else is.)
        if (w.seas === undefined && h < 0.06 + 0.04 * j && wet < 0.25)
            return riverside(w, x, y, z, slope, water) ?? exports.BIOME.SALT;
        if (wet < 0.35)
            return riverside(w, x, y, z, slope, water) ?? (t > 8 ? exports.BIOME.DUNES : exports.BIOME.COLD_DESERT);
    }
    // WHO LIVES WHERE (grown/life.ts): each kind of life where it lives best (the climate as it is, no dither: its edges are ragged by themselves).
    if (w.grown)
        return exports.BIOME[(0, life_1.lives)(w, x, y, z, exports.CLIMATE[0], exports.CLIMATE[1], slope, water, w.thirst ? thirst_1.bandsAt : null)];
    // The Whittaker table.
    if (t < 0)
        return wet < 0.12 ? exports.BIOME.COLD_DESERT : exports.BIOME.TUNDRA;
    if (t < 8) {
        if (wet < 0.14)
            return exports.BIOME.COLD_DESERT;
        if (wet < 0.28)
            return exports.BIOME.GRASS;
        return exports.BIOME.BOREAL;
    }
    if (t < 20) {
        if (wet < 0.14)
            return exports.BIOME.COLD_DESERT;
        if (wet < 0.32)
            return exports.BIOME.GRASS;
        if (wet > 0.8 && h < 0.06 && slope < 0.08)
            return exports.BIOME.WETLAND;
        return exports.BIOME.FOREST;
    }
    if (wet < 0.16)
        return exports.BIOME.HOT_DESERT;
    if (wet < 0.42)
        return exports.BIOME.SAVANNA;
    if (wet > 0.85 && h < 0.05 && slope < 0.08)
        return exports.BIOME.WETLAND;
    return exports.BIOME.JUNGLE;
}
/** WHO LIVES WHERE on a sand world: its sand and its pans are bare whatever the rain, but where a river waters them (and has washed the salt out of its banks); there who lives there is asked as anywhere. Undefined: nobody, it stays as it is. */
function riverside(w, x, y, z, slope, water) {
    if (!w.grown || water === null || (water.stream <= 0 && water.lake <= 0))
        return undefined;
    const who = exports.BIOME[(0, life_1.lives)(w, x, y, z, exports.CLIMATE[0], exports.CLIMATE[1], slope, water)];
    return who === exports.BIOME.HOT_DESERT || who === exports.BIOME.COLD_DESERT || who === exports.BIOME.TUNDRA ? undefined : who;
}
/** A string's young peak is bare from this height up, give or take. */
const PEAK = 0.4;
const PEAK_RAGGED = 0.06;
const FROZEN = new Set([exports.BIOME.ICE, exports.BIOME.SNOW, exports.BIOME.TUNDRA, exports.BIOME.SEA_ICE]);
/** Whether water on this kind of ground at a place of height `h` is ice. (WHO LIVES WHERE: moss lives where it thaws too, so on its ground the warmth is asked.) */
const frozenAt = (w, b, x, y, z, h) => {
    if (!FROZEN.has(b) || !w.grown || b !== exports.BIOME.TUNDRA)
        return FROZEN.has(b);
    climateAt(w, x, y, z, h);
    return exports.CLIMATE[0] < 0;
};
exports.frozenAt = frozenAt;
/** (And a belt at least half green.) */
const TOWN_BELTS = new Set(exports.BELTS.filter(([, , , share]) => share >= 0.5).map(([kind]) => kind));
/** Where life's lights may be (MAN-MADE): coasts, rivers and plains; never ice, high rock, open desert or sea. */
function lightsCanBe(b) {
    return b === exports.BIOME.SAND || b === exports.BIOME.GRASS || b === exports.BIOME.SAVANNA || b === exports.BIOME.FOREST || b === exports.BIOME.WETLAND || b === exports.BIOME.JUNGLE || b === exports.BIOME.BOREAL || TOWN_BELTS.has(b);
}
/** Slope in radii per radian from `sample`'s OUT (its slope parts are heights per radian). */
const slopeOfOut = () => Math.sqrt(planet_1.OUT[1] * planet_1.OUT[1] + planet_1.OUT[2] * planet_1.OUT[2] + planet_1.OUT[3] * planet_1.OUT[3]) * planet_1.RELIEF;
exports.slopeOfOut = slopeOfOut;
