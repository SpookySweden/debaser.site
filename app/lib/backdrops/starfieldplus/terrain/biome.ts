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
import { CLIMATE_FIRST, climateOf } from './climate-first';
import { ICED, frozenSea } from './sea-ice';
import { drownedGround } from './drowned';
import { GROWN as BY_RAIN } from './grown/by-rain';
import { lives, type Water } from './grown/life';
import { LAID, LIES } from './grown/reefs';
import { bandsAt } from './grown/thirst';
import { EYE, eyeHeat, eyeMu, eyeWet, isEyed, twilightOf } from './eye';
import { leftAt } from './grown/floor';
import { CLIMATE_DOOR } from './grown/seas';
import { OUT, RELIEF, sampleBefore, type World } from './planet';
import { snoise } from './noise';
import { PAST, type Past } from './past';
import { deadKind } from './round/paper-dead';
import { saltGround } from './salt';
import { isBare, seamAt } from './shattered';

/** The biomes, as numbers (one byte a sample in the tiles). */
export const BIOME = {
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
  // What a world without water went through (past.ts, round/paper-dead.ts): its high ground, the pale dust a young hit threw, frost that never melts. (Its dust is REGOLITH, its floods MARE.)
  UPLAND: 59,
  RAY: 60,
  FROST: 61,
  // A sea frozen for long (CLIMATE FIRST, `CLIMATE_FIRST.ice`): its bare old ice, blue; and ice dark with dust. (New snow on it, and new ice, is SEA_ICE.)
  OLD_ICE: 62,
  DUST_ICE: 63,
  // (...and the clear dark ice a long crack froze over with: blue, and it lets the deep show through.)
  DARK_ICE: 64,
} as const;
/** How many kinds of ground there are: counted, never written down. */
export const BIOMES = Object.keys(BIOME).length;
export const BIOME_NAMES = Object.keys(BIOME) as readonly (keyof typeof BIOME)[];
/**
 * Those in-between kinds: their green, their bare ground, how much of the belt is green there, and how green the place itself is once it is seen whole. Their inks are mixed of the two's (palette.ts
 * `mixBelts`): all of the belt's one tone from so far that a band is too small to draw, and the nearer one comes the more each place its own.
 */
export const BELTS: readonly (readonly [kind: number, green: number, bare: number, share: number, own: number])[] = [
  [BIOME.BELT_3, BIOME.GRASS, BIOME.COLD_DESERT, 0.75, 0.75],
  [BIOME.BELT_2, BIOME.GRASS, BIOME.COLD_DESERT, 0.5, 0.5],
  [BIOME.BELT_1, BIOME.GRASS, BIOME.COLD_DESERT, 0.25, 0.25],
  [BIOME.BELT_HOT_3, BIOME.SAVANNA, BIOME.HOT_DESERT, 0.75, 0.75],
  [BIOME.BELT_HOT_2, BIOME.SAVANNA, BIOME.HOT_DESERT, 0.5, 0.5],
  [BIOME.BELT_HOT_1, BIOME.SAVANNA, BIOME.HOT_DESERT, 0.25, 0.25],
  [BIOME.BAND_3_GREEN, BIOME.GRASS, BIOME.COLD_DESERT, 0.75, 1],
  [BIOME.BAND_3_BARE, BIOME.GRASS, BIOME.COLD_DESERT, 0.75, 0],
  [BIOME.BAND_2_GREEN, BIOME.GRASS, BIOME.COLD_DESERT, 0.5, 1],
  [BIOME.BAND_2_BARE, BIOME.GRASS, BIOME.COLD_DESERT, 0.5, 0],
  [BIOME.BAND_1_GREEN, BIOME.GRASS, BIOME.COLD_DESERT, 0.25, 1],
  [BIOME.BAND_1_BARE, BIOME.GRASS, BIOME.COLD_DESERT, 0.25, 0],
  [BIOME.BAND_HOT_3_GREEN, BIOME.SAVANNA, BIOME.HOT_DESERT, 0.75, 1],
  [BIOME.BAND_HOT_3_BARE, BIOME.SAVANNA, BIOME.HOT_DESERT, 0.75, 0],
  [BIOME.BAND_HOT_2_GREEN, BIOME.SAVANNA, BIOME.HOT_DESERT, 0.5, 1],
  [BIOME.BAND_HOT_2_BARE, BIOME.SAVANNA, BIOME.HOT_DESERT, 0.5, 0],
  [BIOME.BAND_HOT_1_GREEN, BIOME.SAVANNA, BIOME.HOT_DESERT, 0.25, 1],
  [BIOME.BAND_HOT_1_BARE, BIOME.SAVANNA, BIOME.HOT_DESERT, 0.25, 0],
];
export type Biome = (typeof BIOME)[keyof typeof BIOME];

/** Under the sea (any of these). */
export const isSea = (b: number): boolean => b <= BIOME.SEA_ICE || b === BIOME.BRINE || b === BIOME.BRINE_DEEP || b === BIOME.REEF || b === BIOME.OLD_ICE || b === BIOME.DUST_ICE || b === BIOME.DARK_ICE;
/** A frozen sea (any of these). */
export const isSeaIce = (b: number): boolean => b === BIOME.SEA_ICE || b === BIOME.OLD_ICE || b === BIOME.DUST_ICE || b === BIOME.DARK_ICE;

/** The grid of climate means: rows of latitude (south to north) by columns round. */
export const MEAN_LAT = 48;
export const MEAN_LON = 96;

export type Means = {
  /** Mean temperature at sea level, degrees, per cell. */
  heat: Float32Array;
  /** How wet, 0 (bone dry) to about 1 (rainforest), per cell; seas 1. */
  wet: Float32Array;
  /** Per row: which way the wind blows (1 east, -1 west). */
  wind: Int8Array;
  /** The heights the grid was made from (per cell), for checks and the print. */
  height: Float32Array;
  /** The world's mean temperature (degrees). */
  global: number;
  /** Degrees between the equator's and the poles' sunshine (`heatAt` works a latitude's heat out from these). */
  spread: number;
};

/**
 * The year's mean temperature at sea level at latitude sine `s`, worked out exactly (not read off the grid: a grid read bends
 * at each row, and the ice edge drew straight segments along the rows near the poles; T2).
 */
function heatAt(w: World, global: number, spread: number, s: number): number {
  const s2 = s * s;
  return global + spread * (sunshine(s, w.axis) - 1) - POLE_EXTRA * s2 * s2 * s2;
}

/** Degrees colder per height 1 (height 1 is RELIEF radii, about 7.6 km on an Earth: 6.5 degrees a kilometre). */
export const LAPSE = 6.5 * (RELIEF * 6371); /* REAL E8 */
/** A world's mean temperature at sunlight 1 with middling air, and how the light moves it (degrees per doubling). */
const GLOBAL_AT_1 = 14;
const PER_DOUBLING = 38;
/** Degrees between the equator's and the poles' year-mean sunshine (Earth-like air), more with thin air. */
const POLE_SPREAD = 50;
/** The poles colder still (ice and snow reflect the little light they get): degrees at the pole, falling off fast. */
const POLE_EXTRA = 6;
/** Each kind's mean temperature is held between these (degrees): its name is what it looks like. */
const KIND_HEAT: Partial<Record<World['kind'], readonly [number, number]>> = {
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

const mean = new WeakMap<World, Means>();

/** A world's climate means, made once and kept. */
export function meansOf(w: World): Means {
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
export function* meansSteps(w: World, heights?: Float32Array): Generator<undefined, void> {
  if (!mean.has(w)) mean.set(w, yield* bakeSteps(w, heights));
}

/** The year's mean sunshine at latitude sine `s`, about 1 on average (the second Legendre term; its size from the axis). */
function sunshine(s: number, axis: number): number {
  const sa = Math.sin(axis);
  // About 0.48 at Earth's lean; a world with no lean has colder poles, a far-leaning one milder.
  const k = 0.6 - 0.75 * sa * sa;
  return 1 - k * 0.5 * (3 * s * s - 1);
}

/** How many belts of wind a world has from its equator to a pole, and which way the nth from the equator blows (1 east, -1 west). The rain here and the dunes (grown/dunes.ts) both ask. */
export const beltsOf = (spin: number): number => Math.max(1, Math.min(6, Math.round(3 * Math.sqrt(Math.max(0.01, spin) / 0.08))));
export const beltWind = (n: number): number => (n % 2 === 0 ? -1 : 1);

/** The grid's footprint when its heights are measured (the grid is about 4 degrees a cell). */
const MEANS_FOOTPRINT = 0.05;

export function bakeMeans(w: World): Means {
  const steps = bakeSteps(w);
  for (;;) {
    const step = steps.next();
    if (step.done === true) return step.value;
  }
}

function* bakeSteps(w: World, heights?: Float32Array): Generator<undefined, Means> {
  const cells = MEAN_LAT * MEAN_LON;
  const heat = new Float32Array(cells);
  const wet = new Float32Array(cells);
  const height = new Float32Array(cells);
  const wind = new Int8Array(MEAN_LAT);
  const air = w.thick;
  const physics = GLOBAL_AT_1 + PER_DOUBLING * Math.log2(w.light) + 10 * (air - 0.5);
  // Each kind keeps to its name (a temperate world is temperate); a spent world (CYCLICAL's age) freezes.
  const [least, most] = KIND_HEAT[w.kind] ?? [-80, 80];
  const eyed = isEyed(w);
  // (CLIMATE FIRST: by its causes, held by nothing. Its turning and lean are asked as they are now, for EDIT may have changed them.)
  const first = w.first === undefined ? undefined : climateOf({ ...w.first.causes, spin: w.spin, axis: w.axis });
  const global = (first !== undefined ? first.global : eyed ? twilightOf(w) : Math.min(most, Math.max(least, physics))) - (w.age > 0.85 ? (w.age - 0.85) * 200 : 0);
  const spread = first !== undefined ? first.spread : POLE_SPREAD * (1 + 0.3 * (1 - air));
  // Wind belts per hemisphere: three at a middling spin, more the faster it turns.
  const belts = beltsOf(w.spin);
  const belt = 90 / belts;
  const sea = new Uint8Array(cells);

  for (let j = 0; j < MEAN_LAT; j += 1) {
    if ((j & 3) === 3) yield;
    const lat = -90 + ((j + 0.5) * 180) / MEAN_LAT;
    const s = Math.sin((lat * Math.PI) / 180);
    const c = Math.cos((lat * Math.PI) / 180);
    const t = heatAt(w, global, spread, s);
    // The belt nearest the equator blows west (trade winds), the next east, and so on.
    wind[j] = beltWind(Math.floor(Math.abs(lat) / belt));
    for (let i = 0; i < MEAN_LON; i += 1) {
      const lon = ((i + 0.5) / MEAN_LON) * Math.PI * 2;
      const k = j * MEAN_LON + i;
      const h = heights !== undefined ? heights[k] : sampleBefore(w, c * Math.cos(lon), s, c * Math.sin(lon), MEANS_FOOTPRINT, false);
      height[k] = h;
      sea[k] = w.hasSea && h < 0 ? 1 : 0;
      heat[k] = eyed ? eyeHeat(global, eyeMu(c * Math.cos(lon))) : t;
      if (eyed) wet[k] = sea[k] ? 1 : eyeWet(eyeMu(c * Math.cos(lon)));
    }
  }
  if (eyed) return { heat, wet, wind, height, global, spread };

  // Water carried by the wind along each row, twice round (the first lap only fills the air).
  const EVAPORATE = 0.22;
  const RAIN = 0.07;
  const LIFT = 2.4;
  const RISE_LEAST = 0.04;
  const dryWorld = w.hasSea ? 1 : 0.15;
  for (let j = 0; j < MEAN_LAT; j += 1) {
    if ((j & 7) === 7) yield;
    const lat = -90 + ((j + 0.5) * 180) / MEAN_LAT;
    // Rising air (the equator, the fronts between belts two and three) rains more; sinking air (about 30, the poles) less.
    const rising = 0.5 + 0.5 * Math.cos((Math.abs(lat) * Math.PI) / belt);
    const step = wind[j];
    let m = 0;
    let prev = 0;
    for (let lap = 0; lap < 2; lap += 1) {
      for (let n = 0; n < MEAN_LON; n += 1) {
        const i = step > 0 ? n : MEAN_LON - 1 - n;
        const k = j * MEAN_LON + i;
        const h = height[k];
        const warm = heat[k];
        if (sea[k]) {
          const holds = Math.min(1.2, Math.max(0.05, 0.2 + (warm + 10) / 40)) * dryWorld;
          m += (holds - m) * EVAPORATE;
          if (lap === 1) wet[k] = 1;
        } else {
          // Only a real rise lifts the air (a range, an escarpment), not the bumps of ordinary ground.
          const up = Math.max(0, h - prev - RISE_LEAST);
          const fall = Math.min(m, m * RAIN * (0.08 + 1.9 * rising * rising) + m * LIFT * up);
          m -= fall;
          // A little comes back off wet ground (forests keep their own rain going).
          m += fall * 0.25;
          if (lap === 1) wet[k] = Math.min(1, fall * 9);
        }
        prev = sea[k] ? 0 : h;
      }
    }
  }

  // Soften across the rows a little (wind is not only east and west), seas left at 1.
  const blurred = Float32Array.from(wet);
  for (let pass = 0; pass < 2; pass += 1) {
    yield;
    for (let j = 0; j < MEAN_LAT; j += 1) {
      for (let i = 0; i < MEAN_LON; i += 1) {
        const k = j * MEAN_LON + i;
        if (sea[k]) continue;
        const up = j + 1 < MEAN_LAT ? (j + 1) * MEAN_LON + i : k;
        const down = j > 0 ? (j - 1) * MEAN_LON + i : k;
        const east = j * MEAN_LON + ((i + 1) % MEAN_LON);
        const west = j * MEAN_LON + ((i + MEAN_LON - 1) % MEAN_LON);
        // Land neighbours only: the sea's own wetness (1) would soak every coast.
        const own = wet[k];
        const of = (n: number) => (sea[n] ? own : wet[n]);
        const around = (of(up) + of(down) + of(east) + of(west)) / 4;
        blurred[k] = own * 0.6 + around * 0.4;
      }
    }
    wet.set(blurred);
  }
  return { heat, wet, wind, height, global, spread };
}

/** Bilinear read of a means grid at a point on the unit sphere (y is the spin axis). */
function readMeans(grid: Float32Array, x: number, y: number, z: number): number {
  const lat = Math.asin(Math.max(-1, Math.min(1, y)));
  let lon = Math.atan2(z, x);
  if (lon < 0) lon += Math.PI * 2;
  const fy = Math.min(MEAN_LAT - 1, Math.max(0, ((lat + Math.PI / 2) / Math.PI) * MEAN_LAT - 0.5));
  const fx = (lon / (Math.PI * 2)) * MEAN_LON - 0.5;
  const j0 = Math.floor(fy);
  const j1 = Math.min(MEAN_LAT - 1, j0 + 1);
  const ty = fy - j0;
  const i0f = Math.floor(fx);
  const tx = fx - i0f;
  const i0 = ((i0f % MEAN_LON) + MEAN_LON) % MEAN_LON;
  const i1 = (i0 + 1) % MEAN_LON;
  const top = grid[j0 * MEAN_LON + i0] * (1 - tx) + grid[j0 * MEAN_LON + i1] * tx;
  const bottom = grid[j1 * MEAN_LON + i0] * (1 - tx) + grid[j1 * MEAN_LON + i1] * tx;
  return top * (1 - ty) + bottom * ty;
}

/** How far aside (radians, for a noise of 1): some half of a cell of that net. */
const RAIN_ASIDE = 0.045;

/** The temperature and wetness at a point and height (the last `climateAt`), read straight after it. */
export const CLIMATE = new Float64Array(2);

/**
 * The year's mean temperature (degrees) and wetness (0 to 1) at a point on the unit sphere and height `h`, into CLIMATE.
 * A small noise of the world's own breaks up the belts (no climate follows a latitude line exactly).
 */
export function climateAt(w: World, x: number, y: number, z: number, h: number): void {
  const m = meansOf(w);
  const n = snoise(w.warpNoise, x * 6 + 11.1, y * 6 - 4.4, z * 6 + 2.7);
  // A slower, bigger swing too, so the ice edge and the belts wander rather than follow a latitude line.
  const slow = snoise(w.contNoise, x * 2.2 - 7.7, y * 2.2 + 3.1, z * 2.2 + 5.5);
  const mid = snoise(w.hillNoise, x * 4.5 + 1.9, y * 4.5 - 6.2, z * 4.5 + 3.3);
  // And a fine one, so the ice's edge is ragged, not a smooth line (the coordinator's look note 3, T2).
  const fine = snoise(w.ridgeNoise, x * 15 - 3.3, y * 15 + 9.9, z * 15 - 1.4);
  const eyed = isEyed(w);
  let t = (eyed ? eyeHeat(m.global, eyeMu(x)) : heatAt(w, m.global, m.spread, y)) + 3 * n + 7 * slow + 4 * mid + 2.5 * fine;
  // The sea holds the year's heat: its cold is milder (so the ice edge sits farther out, and wanders).
  if (w.hasSea && h < 0) t = t * 0.75 + m.global * 0.25;
  CLIMATE[0] = t - LAPSE * Math.max(0, h);
  // (An EYE world's wetness is worked out here, not read off the grid: its rings are rings, and its land wet and dry in patches.)
  // (LANDS TOGETHER 2: the rain is known on a net four degrees wide, and read straight between its cells, so a border by the rain ran dead straight along them for a way. On land that rain has made, where
  // who lives there is asked, it is read a little aside, by the noise that is there already.)
  let [rx, ry, rz] = [x, y, z];
  if (w.grown && BY_RAIN.rain && !eyed) {
    rx += RAIN_ASIDE * (n + 0.6 * fine);
    ry += RAIN_ASIDE * (mid - 0.6 * fine);
    rz += RAIN_ASIDE * (slow + 0.6 * fine);
    const long = Math.sqrt(rx * rx + ry * ry + rz * rz);
    rx /= long;
    ry /= long;
    rz /= long;
  }
  CLIMATE[1] = Math.min(1, Math.max(0, eyed ? eyeWet(eyeMu(x)) * (1 + 0.45 * mid) + 0.05 * n : readMeans(m.wet, rx, ry, rz) + 0.08 * n));
}

// (THE SEAS THAT SHRINK, grown/seas.ts: their book asks for it here.)
CLIMATE_DOOR.steps = meansSteps;
CLIMATE_DOOR.at = (w, x, y, z) => {
  climateAt(w, x, y, z, 0);
  return [CLIMATE[0], CLIMATE[1]];
};

/**
 * The footprint a biome's slope is measured at (radians, about 25 km on an Earth), whatever the footprint drawn: slope grows
 * with every octave added, so a slope read at the drawn footprint would turn forest to rock as the camera came down. The
 * same point is the same biome from orbit to the ground.
 */
export const BIOME_FOOTPRINT = 0.004;

/** How the jitter (0 to 1) moves the thresholds: degrees and wetness either way. */
const JITTER_HEAT = 2.5;
const JITTER_WET = 0.05;

/** The sea's ice breaks up over these degrees either way: floes and leads of the world's own, not the jitter's dots (close to, each a # on the water). */
const FLOES = 3;
const floesAt = (w: World, x: number, y: number, z: number): number =>
  0.8 * snoise(w.hillNoise, x * 60 + 4.2, y * 60 - 8.8, z * 60 + 1.7) + 0.4 * snoise(w.ridgeNoise, x * 230 - 6.1, y * 230 + 2.9, z * 230 + 7.4);
/** ...and (CLIMATE FIRST, ice) as bays and tongues from far off, the floes only from where one can tell them apart: finer than a look can carry they strewed the cap's edge with single cells. */
const edgeAt = (w: World, x: number, y: number, z: number, fp: number): number => {
  const seen = (f: number): number => Math.max(0, Math.min(1, 1.4 - 2.4 * f * fp));
  const [near, nearer] = [seen(60), seen(230)];
  let v = 0.7 * snoise(w.hillNoise, x * 11 - 3.4, y * 11 + 6.7, z * 11 + 2.3);
  if (near > 0) v += 0.6 * near * snoise(w.hillNoise, x * 60 + 4.2, y * 60 - 8.8, z * 60 + 1.7);
  if (nearer > 0) v += 0.4 * nearer * snoise(w.ridgeNoise, x * 230 - 6.1, y * 230 + 2.9, z * 230 + 7.4);
  return v;
};

/**
 * The biome at a point of the unit sphere, its height `h` (from `sample`) and slope (radii per radian along the ground, the
 * size of `sample`'s slope times RELIEF), with `jitter` 0 to 1 (the ground-tied dither there; 0.5 for none). Reads the plate
 * edge `sample` left in OUT for volcanic worlds' lava, so call it straight after `sample` for that point. `water`: grown/water.ts `waterAt` there. `fp`: how fine it is looked at (what a shrunken sea left has lines that come in as one comes nearer).
 */
export function biomeAt(w: World, x: number, y: number, z: number, h: number, slope: number, jitter = 0.5, water: Water | null = null, fp = BIOME_FOOTPRINT): Biome {
  // (WORLD PASTS: by what happened there, never by a name.)
  if (w.past !== undefined && w.past.dead) return (w.past.iron ? IRON_GROUND : DEAD_GROUND)[pastKind(w, w.past, x, y, z, h, slope, fp)];
  // SALT WORLDS: three grounds, by the shape alone (before the climate, whose first reading samples other places).
  if (w.kind === 'salt') return BIOME[saltGround(w)];
  // (REEFS AND RINGS, grown/reefs.ts: what lies here, for the same reason.)
  const laid = w.reefs === undefined ? 0 : LAID[0];
  climateAt(w, x, y, z, h);
  const j = jitter - 0.5;
  const t = CLIMATE[0] + JITTER_HEAT * 2 * j;
  const wet = CLIMATE[1] + JITTER_WET * 2 * j;
  const steep = slope > 0.55 + 0.2 * j;

  if (w.kind === 'airless') {
    if (h < 0.02 * j) return BIOME.MARE;
    return steep ? BIOME.ROCK : BIOME.REGOLITH;
  }
  if (w.kind === 'metal') {
    if (h < -0.15 + 0.05 * j) return BIOME.MIRROR;
    if (steep || h > 0.55 + 0.1 * j) return BIOME.RUST;
    return h < 0.05 ? BIOME.MIRROR : BIOME.METAL;
  }

  // SHATTERED WORLDS (shattered.ts): lava in the seams between plates that part, its cooling crust and burnt rock beside it; black rock on the plates, paler where they are raised: a young world, dark, with a glow, and no snow.
  if (w.kind === 'shattered') {
    const seam = seamAt(w, x, y, z, OUT[4], OUT[5] < 0, jitter);
    if (seam === 3 || (seam > 0 && h >= 0)) return seam === 3 ? BIOME.LAVA : seam === 2 ? BIOME.RUST : BIOME.BASALT;
    if (h >= 0) return isBare(w, x, y, z, h, OUT[6], jitter) ? BIOME.ROCK : BIOME.BASALT;
  }

  // THE SEAS THAT SHRINK (grown/floor.ts): what one left on its floor, and brine.
  if (w.seas !== undefined) {
    const left = leftAt(w, x, y, z, h, fp, CLIMATE[0]);
    if (left !== null) return BIOME[left];
  }

  if (w.hasSea && h < 0) {
    const warm = CLIMATE[0] + (w.first !== undefined ? 10 : 15);
    if (warm < -FLOES || (warm < FLOES && (w.first !== undefined && CLIMATE_FIRST.ice ? warm < FLOES * edgeAt(w, x, y, z, fp) : warm < FLOES * floesAt(w, x, y, z)))) {
      if (w.first === undefined || !CLIMATE_FIRST.ice) return BIOME.SEA_ICE;
      const lies = frozenSea(w, meansOf(w), x, y, z, CLIMATE[0], CLIMATE[1], fp);
      return lies === ICED.old ? BIOME.OLD_ICE : lies === ICED.dust ? BIOME.DUST_ICE : lies === ICED.open ? BIOME.DEEP : lies === ICED.dark ? BIOME.DARK_ICE : BIOME.SEA_ICE;
    }
    if (laid === LIES.rim || laid === LIES.coast) return BIOME.REEF;
    if (h > -0.07 + 0.03 * j) return BIOME.SHELF;
    return h > -0.45 ? BIOME.SEA : BIOME.DEEP;
  }

  // (CLIMATE FIRST: open fire by how warm it is inside, along the plates' edges, wider the warmer, whatever the name; under old snow only its lava shows.)
  if (w.first !== undefined) {
    if (w.first.fire > 0) {
      const { fire } = w.first;
      if (OUT[5] < 0 && OUT[4] < (0.018 + 0.006 * j) * Math.min(1, 2 * fire)) return BIOME.LAVA;
      if (t > -8 && OUT[4] < burntTo(fire) * (1 + 0.5 * snoise(w.hillNoise, x * 9 - 2.6, y * 9 + 5.1, z * 9 + 0.8))) return steep ? BIOME.ROCK : wet + 0.3 * j > 0.3 ? BIOME.ASH : BIOME.BASALT;
    }
  } else if (w.kind === 'volcanic') {
    // Lava runs along the rifts and pools in the lowest basins; ash on the plains round it; basalt elsewhere.
    if (OUT[5] < 0 && OUT[4] < 0.018 + 0.006 * j) return BIOME.LAVA;
    if (h < 0.03 + 0.03 * j && !w.hasSea) return BIOME.LAVA;
    if (steep) return BIOME.ROCK;
    return wet + 0.3 * j > 0.3 ? BIOME.ASH : BIOME.BASALT;
  }

  // EYE WORLDS: the scorched middle. Dark burnt rock right under the sun, white pans where its seas were, sand round it.
  if (t > EYE.sand && isEyed(w)) {
    if (steep) return BIOME.ROCK;
    const burnt = t > EYE.burnt + 5 * j;
    if (h < (burnt ? EYE.burntPan : EYE.pan) * (1 + 0.12 * j)) return BIOME.SALT;
    if (burnt) return BIOME.BASALT;
    return h < 0.3 + 0.1 * j ? BIOME.DUNES : BIOME.HOT_DESERT;
  }

  // DROWNED WORLDS: their land is all their own (no snow on a stack).
  if (w.kind === 'drowned') return BIOME[drownedGround(w, x, y, z, h, slope, t + LAPSE * h, j)];

  // A string's islands (grown/reefs.ts): banks of sand on a rim; bare rock on top of a young peak.
  if (laid === LIES.rim) return BIOME.SAND;
  if (laid === LIES.hill && h > PEAK + 0.05 * j + PEAK_RAGGED * snoise(w.ridgeNoise, x * 95 + 2.2, y * 95 - 7.4, z * 95 + 5.8)) return t < -3 ? BIOME.SNOW : BIOME.ROCK;
  // Snow and bare rock by height, temperature and slope.
  // (CLIMATE FIRST, ice: white where wet wind climbs in the cold; behind such a range the ground is bare; what lies long without new snow is old ice.)
  if (w.first !== undefined && CLIMATE_FIRST.ice && t < -3) {
    if (steep) return BIOME.ROCK;
    if (wet > 0.3 && h > 0.1) return BIOME.SNOW;
    if (t < -12 + 4 * j) return wet < 0.1 ? BIOME.COLD_DESERT : wet > 0.3 ? BIOME.SNOW : BIOME.ICE;
    if (h > 0.25) return wet < 0.1 ? BIOME.ROCK : BIOME.SNOW;
  }
  if (t < -12 + 4 * j) return wet > 0.05 ? (steep ? BIOME.ROCK : (w.first === undefined && w.kind === 'ice') || h < 0.5 ? BIOME.ICE : BIOME.SNOW) : BIOME.COLD_DESERT;
  if (h > 0.25 && t < -3) return steep ? BIOME.ROCK : BIOME.SNOW;
  if (steep && h > 0.12) return BIOME.ROCK;
  // A thin strip of coast sand where it is not frozen.
  if (w.hasSea && h < 0.003 + 0.002 * j && t > 2) return (w.first !== undefined ? wet < 0.2 : w.kind === 'desert') ? BIOME.DUNES : BIOME.SAND;

  // (CLIMATE FIRST: sand and white pans where it is dry and warm, on any world: behind a range, or all over.)
  if (w.first !== undefined) {
    if (wet < 0.2 && t > 8) {
      if (w.seas === undefined && wet < 0.15 && (w.hasSea ? h < 0.03 + 0.03 * j : h < -0.3 + 0.05 * j)) return riverside(w, x, y, z, slope, water) ?? BIOME.SALT;
      if (wet < 0.12 || h < 0.2 + 0.1 * j) return riverside(w, x, y, z, slope, water) ?? BIOME.DUNES;
    }
  } else if (w.kind === 'desert') {
    // (Where the seas shrink, a pan is the floor of one that dried, and nothing else is.)
    if (w.seas === undefined && h < 0.06 + 0.04 * j && wet < 0.25) return riverside(w, x, y, z, slope, water) ?? BIOME.SALT;
    if (wet < 0.35) return riverside(w, x, y, z, slope, water) ?? (t > 8 ? BIOME.DUNES : BIOME.COLD_DESERT);
  }

  // WHO LIVES WHERE (grown/life.ts): each kind of life where it lives best (the climate as it is, no dither: its edges are ragged by themselves).
  if (w.grown) return BIOME[lives(w, x, y, z, CLIMATE[0], CLIMATE[1], slope, water, w.thirst ? bandsAt : null)];
  // The Whittaker table.
  if (t < 0) return wet < 0.12 ? BIOME.COLD_DESERT : BIOME.TUNDRA;
  if (t < 8) {
    if (wet < 0.14) return BIOME.COLD_DESERT;
    if (wet < 0.28) return BIOME.GRASS;
    return BIOME.BOREAL;
  }
  if (t < 20) {
    if (wet < 0.14) return BIOME.COLD_DESERT;
    if (wet < 0.32) return BIOME.GRASS;
    if (wet > 0.8 && h < 0.06 && slope < 0.08) return BIOME.WETLAND;
    return BIOME.FOREST;
  }
  if (wet < 0.16) return BIOME.HOT_DESERT;
  if (wet < 0.42) return BIOME.SAVANNA;
  if (wet > 0.85 && h < 0.05 && slope < 0.08) return BIOME.WETLAND;
  return BIOME.JUNGLE;
}

/** round/paper-dead.ts's six kinds, as the tiles keep them. */
const DEAD_GROUND: readonly Biome[] = [BIOME.REGOLITH, BIOME.UPLAND, BIOME.MARE, BIOME.RAY, BIOME.FROST, BIOME.ROCK];
/** ...and on a world of metal: what ran molten stands like a mirror, and so does what a young hit laid bare; its high ground and its walls rust. */
const IRON_GROUND: readonly Biome[] = [BIOME.METAL, BIOME.RUST, BIOME.MIRROR, BIOME.MIRROR, BIOME.FROST, BIOME.RUST];
/** What lies at a place of a world with a past. (Whether lava does is the height's own word, `PAST`: asked again if another place was read since.) */
function pastKind(w: World, past: Past, x: number, y: number, z: number, h: number, slope: number, fp: number): number {
  if (PAST[5] !== x || PAST[6] !== y || PAST[7] !== z) sampleBefore(w, x, y, z, fp, false);
  const lava = PAST[4] > 0;
  return deadKind(past, x, y, z, h, w.eight ? slope / 3 : slope, lava, snoise(past.lobes, x * 60, y * 60, z * 60));
}

/** WHO LIVES WHERE on a sand world: its sand and its pans are bare whatever the rain, but where a river waters them (and has washed the salt out of its banks); there who lives there is asked as anywhere. Undefined: nobody, it stays as it is. */
function riverside(w: World, x: number, y: number, z: number, slope: number, water: Water | null): Biome | undefined {
  if (!w.grown || water === null || (water.stream <= 0 && water.lake <= 0)) return undefined;
  const who = BIOME[lives(w, x, y, z, CLIMATE[0], CLIMATE[1], slope, water)];
  return who === BIOME.HOT_DESERT || who === BIOME.COLD_DESERT || who === BIOME.TUNDRA ? undefined : who;
}
/** How far from its plates' edges open fire's ground reaches (as `OUT[4]` counts it), so that it is about `fire` of the land. */
const burntTo = (fire: number): number => 0.3 * fire * (0.35 + 0.65 * fire);
/** A string's young peak is bare from this height up, give or take. */
const PEAK = 0.4;
const PEAK_RAGGED = 0.06;

const FROZEN: ReadonlySet<number> = new Set([BIOME.ICE, BIOME.SNOW, BIOME.TUNDRA, BIOME.SEA_ICE]);
/** Whether water on this kind of ground at a place of height `h` is ice. (WHO LIVES WHERE: moss lives where it thaws too, so on its ground the warmth is asked.) */
export const frozenAt = (w: World, b: number, x: number, y: number, z: number, h: number): boolean => {
  if (!FROZEN.has(b) || !w.grown || b !== BIOME.TUNDRA) return FROZEN.has(b);
  climateAt(w, x, y, z, h);
  return CLIMATE[0] < 0;
};

/** (And a belt at least half green.) */
const TOWN_BELTS: ReadonlySet<number> = new Set(BELTS.filter(([, , , share]) => share >= 0.5).map(([kind]) => kind));
/** Where life's lights may be (MAN-MADE): coasts, rivers and plains; never ice, high rock, open desert or sea. */
export function lightsCanBe(b: number): boolean {
  return b === BIOME.SAND || b === BIOME.GRASS || b === BIOME.SAVANNA || b === BIOME.FOREST || b === BIOME.WETLAND || b === BIOME.JUNGLE || b === BIOME.BOREAL || TOWN_BELTS.has(b);
}

/** Slope in radii per radian from `sample`'s OUT (its slope parts are heights per radian). */
export const slopeOfOut = (): number => Math.sqrt(OUT[1] * OUT[1] + OUT[2] * OUT[2] + OUT[3] * OUT[3]) * RELIEF;
