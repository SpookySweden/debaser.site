/**
 * CLIMATE AND WEATHER (STARFIELD DESCENT push 5, R1204-02, SPEC-starfield-descent.md; Luke, 2026-12-04: "Combination of 1 and 3
 * similar to universe simulator 2" (1: the planet's own conditions; 3: a full weather sim now), "Weather needs to be emergent
 * and understandable from the environment"). A planet with air gets a coarse climate grid (`LAT` x `LON` cells of latitude
 * and longitude over its ground): heat, wind, moisture, cloud and storm. Nothing in it is random; only the planet's own
 * conditions drive it (`conditionsOf`, from the groundwork in `bodies.ts`):
 * - its sunlight: its sun's heat and its distance from it (nearer in on a stretched orbit: more light);
 * - its day and night sides: the ground turns under the sun once its own day (TURNS T6: its own turning and lean from
 *   `turns.ts`, as the globe draws it; `DAY_TURN` only for a world past the list), so the sunny side warms and the night side
 *   cools; the season moves the sun north and south as its true axis leans toward and away from its sun over its year;
 * - its air: thicker air holds the day's heat longer (milder nights), carries heat and water farther and makes more cloud;
 *   thin air makes wisps; no air, no weather at all;
 * - its spin: the faster it turns, the harder the winds bend (Coriolis), so fast spinners get many thin bands and slow ones
 *   broad cells from the day side to the night side.
 * Warm air rises and pulls wind in under it; wind carries heat and water; water comes off warm ground and condenses where the
 * air cools (the evening side, the night side, the poles) or is pushed up where winds meet; cloud rains away. Where thick cloud
 * sits on winds meeting hard, that is a storm. So the cloud bands sit where you can see why: over the warm belt, along the
 * line where day turns to night, in the storm tracks a fast spin makes.
 * The weather keeps the sky's clock (as the ground's turn does), in fixed steps (`CLIMATE_DT`): the same universe at the same
 * clock has the same weather, it moves as the clock runs, and with the day and the year never falling in step it does not
 * repeat as a fixed loop. A grid is warmed up `WARM` steps from the conditions rule before it is shown, long enough to forget
 * where it started, so a visit begun at another moment shows the same weather at the same clock (most worlds: OMEGA's way, `stepSharedWeather`, all).
 * It goes at TIME's pace and, BACKWARDS, unwinds (R1205-19): no rule runs the weather back, so the steps already taken are
 * played again in the other order (`Past`), and the same clock gives the same weather whichever way it was come to.
 * Full grids for every planet of the system visited (the planet followed and its neighbours); any other planet drawn close
 * gets the conditions rule alone (`ruleGrid`: the cloud the conditions give, straight, no stepping). It all runs where the sky
 * runs: on its background thread (push 2). Gated by `WEATHER.on` (as AIR.on): off, nothing here happens.
 */
import type { Body } from './bodies';
import { bodiesOf } from './layers';
import { groundAt } from './closeup';
import { planetFrame, turnBody, type Facing } from './turns';
import { CLIMATE_FIRST, cloudsGiven, greatOf, skyShut, type Great } from './terrain/climate-first';
import { beltsOf, BIOME, biomeAt, isSea, isSeaIce, meansOf, meansSteps } from './terrain/biome';
import { isKept } from './terrain/kept';
import { sample, worldSteps } from './terrain/planet';
import { ONE_TIME, yearAt, yearShare } from './world-pace';
import { placeOnOrbit, UNIVERSE_SEED, type Planet, type StarSystem, type Vec } from './universe';

/** The gate: off, no climate is kept and no cloud is drawn (the pinned pictures predate it). */
export const WEATHER = { on: true };

/** The grid: rows of latitude (south pole to north) by columns of longitude round the ground. */
export const LAT = 16;
export const LON = 32;
export const CELLS = LAT * LON;
/** One step of the weather: this many seconds of the sky's clock. */
export const CLIMATE_DT = 0.1;
/** A world with no body of its own (past the list) turns under its sun this fast (radians a second of the clock). */
export const DAY_TURN = 0.08;
/** Steps a new grid runs from the conditions rule before it is shown. */
export const WARM = 1000;
/** Steps all the grids may take in one frame together (a new grid catches up over a few frames). */
export const STEPS_A_FRAME = 24;
/** OMEGA's: its first seconds at a system are drawn with more going on (its weather shows a second or two later). */
export const STEPS_A_FRAME_OMEGA = 8;
/** Air this thick (a share of the radius) or thicker counts as thick as any (as `air.ts` fills its sky). */
const AIR_FULL = 0.017;

export type Conditions = {
  /** How thick its air is, 0 to 1 (`AIR_FULL` and over: 1). 0: no weather. */
  thick: number;
  /** Its sunlight at its orbit's middle distance (about 1 for a middling planet; more nearer in or round a hotter sun). */
  light: number;
  /** How fast it spins (bodies.ts `spin`), for how hard its winds bend. */
  spin: number;
  /** How far its axis leans (bodies.ts `axis`): how far north and south its sun goes over the year. */
  axis: number;
  /** A gas world: wet all over, no ground, its weather carried round in bands by jets. */
  gas: boolean;
  /** Its orbit, for where it is in its year (distance and season). */
  orbit: Planet;
  /** Per cell, how wet its ground is: seas 1, land drier (from the patches the sky draws its ground with); a gas world 1. */
  ground: Float32Array;
  /** How fast its jets carry the weather round (radians a second at the strongest), from its spin: banded on gas worlds. */
  jet: number;
  /** Which world it is (TURNS T6): its sun over its ground comes from its own turning (`turns.ts`), read live. */
  systems: readonly StarSystem[];
  system: number;
  planet: number;
  /** Its ground is its own land's (`ownSeas`), laid as its ball shows it; and so is the season: unset, the grid's north is the ball's south. */
  own?: true;
  /** CLIMATE FIRST's winds: its air rises and sinks by its belts, and feels only so much of a day's swing (`swingOf`). */
  belted?: boolean;
  /** CLIMATE FIRST's winds: how much cloud there is to make (1: a middling world's), and how far the sky is shut for good. */
  gives?: number;
  shut?: number;
  /** ...and its one great storm. */
  great?: Great;
};

export type Climate = {
  /** The step it has reached (the clock over `CLIMATE_DT`, offset per planet so they step on different frames). */
  tick: number;
  heat: Float32Array;
  east: Float32Array;
  north: Float32Array;
  wet: Float32Array;
  cloud: Float32Array;
  storm: Float32Array;
  /** Where the sun is over the ground at `tick` (radians of longitude) and how far north (radians). */
  sunAt: number;
  sunNorth: number;
};

/**
 * Each planet's conditions, made once per universe, with what they were made from (BODY EDITOR, caches: its air, kind and
 * distance out, its sun's heat), so an EDIT on the rails that changes one of those makes them again.
 */
type Kept = { c: Conditions | null; air: number; kind: string; starDistance: number; heat: number };
const conditionsFor = new WeakMap<readonly StarSystem[], Map<number, Kept>>();

/** Below this on the patch map is sea (the sky draws its dark patches under 0.46). */
const SEA = 0.42;

/**
 * A planet's own conditions (null for one with no air, or none such). Made once and kept, and made again when an EDIT on the
 * rails changes its air, its kind, its distance out or its sun's heat (read from the sky's own body list, `layers.ts`'s, the
 * one EDIT writes). Its turning follows live (`turnedNow`).
 */
export function conditionsOf(systems: readonly StarSystem[], system: number, planet: number): Conditions | null {
  let made = conditionsFor.get(systems);
  if (made === undefined) conditionsFor.set(systems, (made = new Map()));
  const key = system * 16 + planet;
  const sys = systems[system];
  const body: Body | undefined = bodiesOf(systems)[system]?.bodies.find((one) => one.planet === planet && one.moon === -1);
  const kept = made.get(key);
  if (kept !== undefined && (body === undefined || (kept.air === body.air && kept.kind === body.kind && kept.starDistance === body.starDistance && kept.heat === sys?.heat))) return turnedNow(kept.c);
  const orbit = sys?.planets[planet];
  let c: Conditions | null = null;
  if (orbit !== undefined && body !== undefined && body.air > 0) {
    const gas = body.kind === 'gas';
    const thick = Math.min(1, body.air / AIR_FULL);
    // A hotter sun gives more light; light falls off with the square of the distance (a planet 6 out round a middling sun: 1).
    const light = Math.min(3, Math.max(0.08, (0.45 + 1.1 * sys.heat) * (6 / body.starDistance) ** 2));
    const ground = new Float32Array(CELLS);
    for (let j = 0; j < LAT; j += 1) {
      for (let i = 0; i < LON; i += 1) {
        // The ground the sky draws under this cell (its turn lined up with the sun's, as `cloudDisc` lines the weather up).
        ground[j * LON + i] = gas ? 1 : groundAt(key + 1, (i + 0.5) * D_LON + Math.PI / 2, -Math.PI / 2 + ((j + 0.5) * Math.PI) / LAT) < SEA ? 1 : 0.3;
      }
    }
    c = { thick, light, spin: body.spin, axis: body.axis, gas, orbit, ground, jet: body.spin * (gas ? 2.2 : 0.8 * thick), systems, system, planet };
  }
  made.set(key, { c, air: body?.air ?? 0, kind: body?.kind ?? '', starDistance: body?.starDistance ?? 0, heat: sys?.heat ?? 0 });
  return turnedNow(c);
}

/** TURNS T5 (EDIT, live): its turning as now, so its wind belts and bends follow SPIN and AXIS (numbers only: free). */
function turnedNow(c: Conditions | null): Conditions | null {
  const live = c === null ? undefined : turnBody(c.systems, c.system, c.planet);
  if (c !== null && live !== undefined && (live.spin !== c.spin || live.axis !== c.axis)) {
    c.spin = live.spin;
    c.axis = live.axis;
    c.jet = live.spin * (c.gas ? 2.2 : 0.8 * c.thick);
  }
  return c;
}

/*
 * CLIMATE FIRST, THE WORLD'S OWN SEAS (`CLIMATE_FIRST.seas`; OMEGA's weather only, STARFIELDPLUS is frozen). `conditionsOf` asks where it is wet of one map of patches, the same for all
 * worlds: so clouds rose over dry ground. Here the world's own land is asked, its height at the middle of each cell, once, a little a frame; its weather begins when that is known (until
 * then the conditions rule alone shows, as for any world whose weather isn't worked out yet), so it is the same for everybody. An EDIT that makes another land of it goes on with the old seas until the new are known.
 */
type Known = Pick<Conditions, 'ground' | 'belted' | 'gives' | 'shut' | 'great'>;
type Asked = { c: Conditions; steps: Generator<undefined, Known> | null; own: Conditions | null };
const ownFor = new WeakMap<readonly StarSystem[], Map<number, Asked>>();
/** How fine a cell's height is asked for (radians; a cell is some 0.2). */
const SEA_FOOTPRINT = 0.05;
/** Land's wetness beside a sea's 1, as with the patches. */
const LAND_WET = 0.3;
/** Pieces of this work a step of the sky may do (each well under a millisecond). */
const SEAS_A_STEP = 2;

/**
 * Where a world has open water, at each cell of the grid, as the ball lays the grid (its first row at the north). Asked of what the ball itself shows there (`biomeAt`), so there is one sea: what has dried up (THE SEAS THAT SHRINK) or lies under ice gives
 * no more than land. (A world made by its causes gives little where it is cold by itself, `gives`: its frozen sea stays a sea here.)
 */
export function* seaSteps(body: Body, sun: { heat: number }): Generator<undefined, Known> {
  const world = yield* worldSteps(body, sun);
  // (Its year's warmth, which what lies on it goes by: in pieces, not all at the first asking.)
  if (world.hasSea || CLIMATE_FIRST.winds) yield* meansSteps(world);
  const ground = new Float32Array(CELLS);
  let [sea, all] = [0, 0];
  for (let j = 0; j < LAT; j += 1) {
    all += ROW_COS[j] * LON;
    for (let i = 0; i < LON; i += 1) {
      const lon = (i + 0.5) * D_LON;
      const [x, y, z] = [ROW_COS[j] * Math.cos(lon), -ROW_SIN[j], ROW_COS[j] * Math.sin(lon)];
      const h = world.hasSea ? sample(world, x, y, z, SEA_FOOTPRINT, false) : 1;
      const shows = h < 0 ? biomeAt(world, x, y, z, h, 0, 0.5, null, SEA_FOOTPRINT) : BIOME.ROCK;
      ground[j * LON + i] = isSea(shows) && (world.first !== undefined || !isSeaIce(shows)) ? 1 : LAND_WET;
      if (isSea(shows)) sea += ROW_COS[j];
      // (What the ball shows is dearer to ask than its height: a quarter of a row a piece.)
      if ((i & 7) === 7) yield;
    }
  }
  const { first } = world;
  if (first === undefined) {
    if (!CLIMATE_FIRST.winds) return { ground };
    // (A world of today's land: by the warmth it has and the sea it shows, frozen or not, the same law. One that always turns the same side to its sun has a sky of its own, `terrain/eye.ts`.)
    const is = { global: meansOf(world).global, water: sea / all };
    return body.locked === true ? { ground, belted: true } : { ground, belted: true, gives: cloudsGiven(is), shut: skyShut(is, world.thick) };
  }
  const winds = CLIMATE_FIRST.winds ? { belted: true, gives: cloudsGiven(first), shut: skyShut(first, world.thick) } : {};
  const great = CLIMATE_FIRST.storm ? greatOf(first, { light: world.light, spin: world.spin, thick: world.thick, belts: beltsOf(world.spin) }, (row, col) => ground[row * LON + col] === 1) : undefined;
  return { ground, ...winds, ...(great === undefined ? {} : { great }) };
}

/** Where a world's great storm stands at step `tick` of its weather (the planet's own latitude, and its longitude on the ground); it sways, or goes round with its belt. */
export type Eye = { north: number; lon: number; wide: number; way: number };
export function eyeAt(c: Conditions, tick: number): Eye | undefined {
  const g = c.great;
  if (g === undefined) return undefined;
  const t = tick * CLIMATE_DT;
  const lon = g.goes === 0 ? g.lon + 0.1 * Math.sin(t * 0.021) : g.lon + g.goes * t;
  return { north: g.north + 0.04 * Math.sin(t * 0.013), lon: lon - Math.floor(lon / (Math.PI * 2)) * Math.PI * 2, wide: g.wide, way: g.north > 0 === c.spin >= 0 ? 1 : -1 };
}
/** What is left of the other storms on such a world. */
const OTHERS = 0.6;
/** ...laid into its weather: thick cloud and storm round a middle, so all who read the weather find it. */
function layGreat(grid: Climate, c: Conditions): void {
  const eye = eyeAt(c, grid.tick);
  if (eye === undefined || c.great === undefined) return;
  const [s, k] = [Math.sin(eye.north), Math.cos(eye.north)];
  for (let j = 0; j < LAT; j += 1) {
    // (The ball lays the first row at its north: `own`.)
    for (let i = 0; i < LON; i += 1) {
      const near = -ROW_SIN[j] * s + ROW_COS[j] * k * Math.cos((i + 0.5) * D_LON - eye.lon);
      const far = Math.acos(near > 1 ? 1 : near < -1 ? -1 : near) / eye.wide;
      const n = j * LON + i;
      // (It drinks the warm wet air the others would live on.)
      grid.storm[n] *= OTHERS;
      if (far >= 1.25) continue;
      const by = Math.min(1, (1.25 - far) * 1.6);
      grid.cloud[n] = Math.max(grid.cloud[n], 0.85 * by);
      grid.storm[n] = Math.max(grid.storm[n], c.great.power * Math.max(0, 1 - far * far));
    }
  }
}

/** `c` with the world's own seas: null while they aren't known; `c` itself where there are none to ask for (a gas world, a kept one, the switch off). `work.left`: pieces it may still do. */
export function ownSeas(c: Conditions, work: { left: number }): Conditions | null {
  if (!CLIMATE_FIRST.seas || c.gas) return c;
  const sys = bodiesOf(c.systems)[c.system];
  const body = sys?.bodies.find((one) => one.planet === c.planet && one.moon === -1);
  if (body === undefined || (body.kind !== 'rocky' && body.kind !== 'metal') || isKept(`${UNIVERSE_SEED}:${body.id}`)) return c;
  let all = ownFor.get(c.systems);
  if (all === undefined) ownFor.set(c.systems, (all = new Map()));
  const key = c.system * 16 + c.planet;
  let asked = all.get(key);
  if (asked === undefined || asked.c !== c) all.set(key, (asked = { c, steps: seaSteps(body, sys.suns[0]), own: asked?.own ?? null }));
  while (asked.steps !== null && work.left > 0) {
    work.left -= 1;
    const step = asked.steps.next();
    if (step.done === true) [asked.own, asked.steps] = [{ ...c, ...step.value, own: true }, null];
  }
  // (Its turning follows live, as `turnedNow` has it.)
  if (asked.own !== null) [asked.own.spin, asked.own.axis, asked.own.jet] = [c.spin, c.axis, c.jet];
  return asked.own;
}

// Per row: latitude's sine and cosine (the cosine kept off zero near the poles for the east-west steps).
const ROW_SIN = new Float32Array(LAT);
const ROW_COS = new Float32Array(LAT);
for (let j = 0; j < LAT; j += 1) {
  const lat = -Math.PI / 2 + ((j + 0.5) * Math.PI) / LAT;
  ROW_SIN[j] = Math.sin(lat);
  ROW_COS[j] = Math.cos(lat);
}
const D_LON = (Math.PI * 2) / LON;
const D_LAT = Math.PI / LAT;
const COS_LEAST = 0.35;

/** How much water air this warm (the planet's own heat, 1 its noon) can hold before it condenses: warmer holds much more. */
const holdsOf = (heat: number) => 0.3 * Math.exp(2 * (heat - 0.5));
// Read from a table (the step asks three times a cell): heat from -0.5 to 2.5 in 600 steps, held at the ends.
const HOLDS = Float32Array.from({ length: 601 }, (_, n) => holdsOf(-0.5 + n / 200));
const holds = (heat: number): number => {
  const at = (heat + 0.5) * 200;
  if (at <= 0) return HOLDS[0];
  if (at >= 600) return HOLDS[600];
  const n = at | 0;
  return HOLDS[n] + (HOLDS[n + 1] - HOLDS[n]) * (at - n);
};
// The weather's own numbers: how hard warmer air pulls the wind, how the ground slows it, its top speed (radians a second),
// how fast water comes off the ground, how hard winds meeting wring water out, how much winds meeting tower cloud up, and how
// much they make a storm.
const PULL = 0.6;
const DRAG = 0.25;
const FASTEST = 0.6;
const EVAPORATE = 0.25;
const LIFT = 0.6;
const TOWER = 1.5;
const STORMY = 2;
// How hard winds must meet before the cloud they push up is a storm (lift * STORMY past this).
const STORM_FROM = 0.35;
/** Water off the ground stops when the air is this full: only cooling or lifting fills it the rest of the way. */
const DAMP = 0.75;
/** How hard (a share a second) the full weather is pulled back toward the conditions rule. */
const HOLD = 0.8;
/** ...and over a world's own land: how hard, and to how much of a sea's water. */
const LAND_HOLD = 0.3;
const LAND_DAMP = 0.7;
/** ...and over its own seas, as full as this (the land has less, and as much cloud as before stands over the whole). */
const SEA_DAMP = 0.82;

/**
 * CLIMATE FIRST's winds: HOW MUCH OF A DAY'S SWING THE AIR FEELS (0: none, 1: all of it). The rule warmed and cooled it by the hour as if it weighed nothing: so on every world, however fast it turned, noon was clear and
 * cloud stood along the edge of night. Air holds its warmth for days: under a quick day it feels the day's mean, the more so the thicker it is; under a long one the hour's; where the sun stands still, all of it.
 */
const FEELS_THIN = 15;
const FEELS_THICK = 60;
/** How fast the ground turns past its sun (radians a second of the weather's). (ONE TIME: the year goes by another reading than the day; one that keeps a face to its sun has `spin` its year's own.) */
const sunGoes = (c: Conditions): number => (ONE_TIME.on && turnBody(c.systems, c.system, c.planet)?.locked === true ? 0 : c.spin - c.orbit.n * yearShare());
const swingOf = (c: Conditions): number => 1 / (1 + Math.abs(sunGoes(c)) * (FEELS_THIN + FEELS_THICK * c.thick));
/**
 * ...AND BY ITS BELTS. Air rises along the line under the year's sun, sinks and dries on either side of it (the deserts' latitudes), and rises again where the next two belts meet, over the storms of the middle latitudes, more
 * cloudy still than the line itself; how many belts, by the turning (`beltsOf`). All of it wanders after the sun, half as far as the sun does. No belt is a stripe: long waves run round it, on the line toward the west in clusters,
 * in the middle latitudes toward the east, as storms do. Where the day is long the sun's own warmth is stronger than any belt: air rises under it and sinks elsewhere, and on a slow world that is all the weather there is.
 */
const FULLER = 1.27;
const RISES = 0.17;
const RISES_FAR = 0.13;
const SINKS = 0.25;
const WANDERS = 0.5;
const CLUSTERS = 0.16;
const UNDER_SUN = 0.55;
/** How full a world's land lets the air over it be, where its belts make it rise (a sea's 1). */
const LAND_BELTED = 0.92;
const risen = new Float32Array(LAT);
const onLine = new Float32Array(LAT);
const waves = new Float32Array(LON * 2);
const lags = new Int32Array(LAT);
function riseRows(c: Conditions, sunNorth: number, time: number): void {
  const belts = beltsOf(Math.abs(c.spin));
  const way = c.spin < 0 ? -1 : 1;
  const seed = c.system * 16 + c.planet;
  const [near, far] = [2 + (seed % 3), Math.min(7, 2 + belts)];
  for (let i = 0; i < LON; i += 1) {
    const lon = (i + 0.5) * D_LON;
    waves[i] = 0.6 * Math.cos(near * lon + way * time * 0.021 + seed) + 0.4 * Math.cos((near + 3) * lon + way * time * 0.034 + seed * 2.3);
    waves[LON + i] = 0.65 * Math.cos(far * lon - way * time * 0.045 + seed * 1.7) + 0.35 * Math.cos((far - 2) * lon - way * time * 0.027 + seed * 3.1);
  }
  for (let j = 0; j < LAT; j += 1) {
    const lat = Math.asin(ROW_SIN[j]);
    const off = Math.abs(lat - WANDERS * sunNorth * ROW_COS[j]);
    const up = Math.cos(off * 2 * belts);
    risen[j] = up > 0 ? up * (RISES + (off * 2 * belts > Math.PI ? RISES_FAR : 0)) : up * SINKS;
    onLine[j] = off * 2 * belts > Math.PI ? 0 : 1;
    // (A wave leans as all weather does: behind toward the line, ahead toward the pole.)
    lags[j] = Math.round(((way * Math.min(1, off / 0.3) * off * 1.1) / D_LON) % LON) + LON;
  }
}

const where: Vec = { x: 0, y: 0, z: 0 };
/** The universe's own frame as a facing frame (x right, y down, z away): the frame `planetFrame` hands back is then the world's. */
const FACE: Facing = { rx: 1, ry: 0, rz: 0, ux: 0, uy: 1, uz: 0, fx: 0, fy: 0, fz: 1 };
const FRAME = new Float64Array(9);
/**
 * The sun over the ground at clock `time`: its longitude, latitude, the light's strength there (its distance now), and which
 * way it goes round over the ground (1 toward greater longitudes, -1 toward smaller). TURNS T6: read from the world's own
 * turning (`turns.ts`, as the globe draws its ground and its sun), so each world's weather keeps its own day, its own way round,
 * and its season from where its axis truly leans; a world keeping one face to its sun keeps its sun where it is.
 */
function sunOf(c: Conditions, time: number): [number, number, number, number] {
  // The year keeps the same clock: where the planet is on its orbit gives its season and how near its sun it is.
  // (ONE TIME: `time` is the day's reading; the year stands where the worlds on their rails do.)
  const year = yearAt(time);
  placeOnOrbit(c.orbit, year, where);
  const away = Math.hypot(where.x, where.y, where.z) || c.orbit.a;
  planetFrame(FRAME, 0, c.systems, c.system, c.planet, time, year, FACE, DAY_TURN);
  // Toward its sun, in the facing frame (y down), then on the ground's own axes.
  const [sx, sy, sz] = [-where.x / away, where.y / away, -where.z / away];
  const x = FRAME[0] * sx + FRAME[1] * sy + FRAME[2] * sz;
  const y = FRAME[3] * sx + FRAME[4] * sy + FRAME[5] * sz;
  const z = FRAME[6] * sx + FRAME[7] * sy + FRAME[8] * sz;
  const at = Math.atan2(z, x);
  // (The ball lays the grid's first row at its north. Where the ground is the world's own, the sun must stand over the half it is summer in.)
  const north = Math.asin(y < -1 ? -1 : y > 1 ? 1 : y) * (c.own === true ? -1 : 1);
  // The ground turning past its sun carries the sun the other way over it: a world turning faster than it goes round sees it
  // go toward smaller longitudes.
  const body = turnBody(c.systems, c.system, c.planet);
  const way = body === undefined ? -1 : body.locked === true ? 1 : body.spin > c.orbit.n * yearShare() ? -1 : 1;
  return [at < 0 ? at + Math.PI * 2 : at, north, c.light * (c.orbit.a / away) ** 2, way];
}

/**
 * How much the conditions alone cloud a cell: the night side and the dawn (air cooled through the night is nearly full), the
 * warm belt under the sun in the afternoon (wet air rising), the storm belts a spin makes; less round a cold far planet, thin
 * where the air is thin.
 */
function ruleCloud(c: Conditions, j: number, i: number, sunAt: number, sunNorth: number, light: number, way: number): number {
  const lat = -Math.PI / 2 + ((j + 0.5) * Math.PI) / LAT;
  const lon = (i + 0.5) * D_LON;
  // Positive: the ground has had the sun (afternoon, evening); negative: it is coming (night's end, morning). The sun goes
  // round `way` (TURNS T6: on most worlds toward smaller longitudes, the ground turning past it).
  const fromSun = way * Math.atan2(Math.sin(sunAt - lon), Math.cos(sunAt - lon));
  // (CLIMATE FIRST's winds: as much of the hour as the air feels, the rest the day's mean.)
  const hour = c.belted === true ? swingOf(c) : 1;
  const belt = Math.exp(-(((lat - sunNorth) / 0.3) ** 2)) * (Math.max(0, Math.cos(fromSun - 0.6)) * hour + (1 - hour) / Math.PI);
  const night = (Math.max(0, -Math.cos(fromSun + 0.5)) * hour + (1 - hour) / Math.PI) * 0.8;
  const bends = 1 + c.spin * 9;
  const track = Math.max(0, Math.cos(lat * bends * 2)) * Math.min(1, Math.abs(lat) * 2) * 0.35;
  const strength = Math.sqrt(Math.min(1.5, light));
  return Math.min(1, (0.2 + 0.8 * c.thick) * Math.min(1, strength * (belt + night + track)));
}

/** A grid of the conditions rule alone at clock `time` (no stepping): what a planet without a full climate shows. */
export function ruleGrid(c: Conditions, time: number, into?: Climate): Climate {
  const grid = into ?? blank();
  const [sunAt, sunNorth, light, way] = sunOf(c, time);
  grid.sunAt = sunAt;
  grid.sunNorth = sunNorth;
  for (let j = 0; j < LAT; j += 1) {
    for (let i = 0; i < LON; i += 1) {
      const k = j * LON + i;
      const lon = (i + 0.5) * D_LON;
      const lit = ROW_SIN[j] * Math.sin(sunNorth) + ROW_COS[j] * Math.cos(sunNorth) * Math.cos(lon - sunAt);
      const heat = 0.2 * c.thick + Math.max(0, lit) * (1 - 0.3 * c.thick);
      grid.heat[k] = heat;
      grid.east[k] = 0;
      grid.north[k] = 0;
      grid.wet[k] = holds(heat) * 0.8;
      grid.cloud[k] = c.gives === undefined ? ruleCloud(c, j, i, sunAt, sunNorth, light, way) : clouded(ruleCloud(c, j, i, sunAt, sunNorth, light, way), c);
      grid.storm[k] = 0;
    }
  }
  return grid;
}

function blank(): Climate {
  const f = () => new Float32Array(CELLS);
  return { tick: 0, heat: f(), east: f(), north: f(), wet: f(), cloud: f(), storm: f(), sunAt: 0, sunNorth: 0 };
}

// Scratch for a step (one grid at a time).
const nextHeat = new Float32Array(CELLS);
const nextWet = new Float32Array(CELLS);
const meet = new Float32Array(CELLS);
const rawMeet = new Float32Array(CELLS);
const colCos = new Float32Array(LON);
const rowJet = new Float32Array(LAT);
const rowMean = new Float32Array(LAT);

/** What was carried to a cell: the heat and the water at a latitude row and longitude column given as fractions (wrapping round, held at the poles). */
const carried = { heat: 0, wet: 0 };
function sampleBoth(heat: Float32Array, wet: Float32Array, row: number, col: number): void {
  const r = row < 0 ? 0 : row > LAT - 1 ? LAT - 1 : row;
  const r0 = r | 0;
  const r1 = r0 + 1 < LAT ? r0 + 1 : r0;
  const fr = r - r0;
  const whole = Math.floor(col);
  const fc = col - whole;
  // A step moves at most a few cells, so one wrap either way is enough.
  let c0 = whole;
  while (c0 < 0) c0 += LON;
  while (c0 >= LON) c0 -= LON;
  const c1 = c0 + 1 === LON ? 0 : c0 + 1;
  const [a, b, c, d] = [r0 * LON + c0, r0 * LON + c1, r1 * LON + c0, r1 * LON + c1];
  carried.heat = (heat[a] * (1 - fc) + heat[b] * fc) * (1 - fr) + (heat[c] * (1 - fc) + heat[d] * fc) * fr;
  carried.wet = (wet[a] * (1 - fc) + wet[b] * fc) * (1 - fr) + (wet[c] * (1 - fc) + wet[d] * fc) * fr;
}

/** One step of the weather on a grid, under conditions `c`, taking it to `grid.tick + 1`. */
export function stepClimate(grid: Climate, c: Conditions, offset: number): void {
  grid.tick += 1;
  const time = grid.tick * CLIMATE_DT - offset;
  const [sunAt, sunNorth, light] = sunOf(c, time);
  grid.sunAt = sunAt;
  grid.sunNorth = sunNorth;
  const { heat, east, north, wet, cloud, storm } = grid;
  const thick = c.thick;
  // Thicker air: slower to warm and cool, carries heat farther, holds more water.
  const settle = 1 / (3 + 20 * thick);
  const spread = 0.004 + 0.02 * thick;
  const bend = c.spin * 6;
  // Livelier round a nearer or hotter sun.
  const pull = PULL * (0.5 + 0.5 * Math.min(1.5, light));
  const sunS = Math.sin(sunNorth);
  const sunC = Math.cos(sunNorth);
  const dt = CLIMATE_DT;
  // Per column, how far round from under the sun; per row, the jet carrying the weather round (alternating east and west in
  // bands, more bands the faster the spin).
  for (let i = 0; i < LON; i += 1) colCos[i] = Math.cos((i + 0.5) * D_LON - sunAt);
  const bands = 1 + c.spin * 9;
  for (let j = 0; j < LAT; j += 1) rowJet[j] = c.jet * Math.cos(Math.asin(ROW_SIN[j]) * bands * 2);
  // Per row, the sun's light averaged round the day: the water in the air follows the day's average warmth, not the hour's.
  for (let j = 0; j < LAT; j += 1) {
    let sum = 0;
    for (let i = 0; i < LON; i += 1) sum += Math.max(0, ROW_SIN[j] * sunS + ROW_COS[j] * sunC * colCos[i]);
    rowMean[j] = sum / LON;
  }
  const belted = c.belted === true;
  const hour = belted ? swingOf(c) : 1;
  if (belted) riseRows(c, sunNorth, time);
  // Winds: pulled toward warmer air, bent by the spin, slowed by the ground.
  for (let j = 0; j < LAT; j += 1) {
    const cos = Math.max(COS_LEAST, ROW_COS[j]);
    const turn = bend * ROW_SIN[j] * dt;
    const ct = Math.cos(turn);
    const st = Math.sin(turn);
    for (let i = 0; i < LON; i += 1) {
      const k = j * LON + i;
      const e = heat[j * LON + (i + 1 === LON ? 0 : i + 1)] - heat[j * LON + (i === 0 ? LON - 1 : i - 1)];
      const n = (j + 1 < LAT ? heat[k + LON] : heat[k]) - (j > 0 ? heat[k - LON] : heat[k]);
      const u0 = east[k] + dt * ((pull * e) / (2 * D_LON * cos) - DRAG * east[k]);
      const v0 = north[k] + dt * ((pull * n) / (2 * D_LAT) - DRAG * north[k]);
      let u = u0 * ct + v0 * st;
      let v = v0 * ct - u0 * st;
      const speed = Math.sqrt(u * u + v * v);
      if (speed > FASTEST) {
        u *= FASTEST / speed;
        v *= FASTEST / speed;
      }
      east[k] = u;
      north[k] = v;
    }
  }
  // Where winds meet (air pushed up) or part.
  for (let j = 0; j < LAT; j += 1) {
    const cos = Math.max(COS_LEAST, ROW_COS[j]);
    for (let i = 0; i < LON; i += 1) {
      const k = j * LON + i;
      const du = east[j * LON + (i + 1 === LON ? 0 : i + 1)] - east[j * LON + (i === 0 ? LON - 1 : i - 1)];
      const dv = (j + 1 < LAT ? north[k + LON] : 0) - (j > 0 ? north[k - LON] : 0);
      rawMeet[k] = -(du / (2 * D_LON * cos) + dv / (2 * D_LAT));
    }
  }
  // Smoothed over the cells round it: air is pushed up over a stretch, not one cell at a time.
  for (let j = 0; j < LAT; j += 1) {
    for (let i = 0; i < LON; i += 1) {
      const k = j * LON + i;
      const round = rawMeet[j * LON + (i + 1 === LON ? 0 : i + 1)] + rawMeet[j * LON + (i === 0 ? LON - 1 : i - 1)] + (j + 1 < LAT ? rawMeet[k + LON] : rawMeet[k]) + (j > 0 ? rawMeet[k - LON] : rawMeet[k]);
      meet[k] = 0.5 * rawMeet[k] + 0.125 * round;
    }
  }
  // A planet nearer its sun (or round a hotter one) has more water in its air and livelier weather; a cold far one, less.
  const strength = Math.sqrt(Math.min(1.5, light));
  const thin = 0.2 + 0.8 * thick;
  // Heat and water carried on the wind (each cell takes what was upwind of it), then warmed, wetted and wrung out.
  for (let j = 0; j < LAT; j += 1) {
    const cos = Math.max(COS_LEAST, ROW_COS[j]);
    for (let i = 0; i < LON; i += 1) {
      const k = j * LON + i;
      const row = j - (north[k] * dt) / D_LAT;
      const col = i - ((east[k] + rowJet[j]) * dt) / (D_LON * cos);
      sampleBoth(heat, wet, row, col);
      let h = carried.heat;
      let q = carried.wet;
      const now = Math.max(0, ROW_SIN[j] * sunS + ROW_COS[j] * sunC * colCos[i]);
      const lit = belted ? rowMean[j] + (now - rowMean[j]) * hour : now;
      // Warmed by the sun through the cloud, cooled toward the cold of space (dry land faster than sea); heat spreads to the
      // cells round it. (Heat is the planet's own: 1 is as warm as its noon gets.)
      const wetness = c.ground[k];
      const quick = wetness < 1 ? settle * 1.6 : settle;
      const round = heat[j * LON + (i + 1 === LON ? 0 : i + 1)] + heat[j * LON + (i === 0 ? LON - 1 : i - 1)] + (j + 1 < LAT ? heat[k + LON] : heat[k]) + (j > 0 ? heat[k - LON] : heat[k]) - 4 * heat[k];
      h += dt * (quick * 4 * (lit * (1 - 0.35 * cloud[k]) - h) + spread * round * 10);
      // Water comes off the ground, more where the sun is on it (gas worlds: wet all over), up to what the air holds.
      const most = holds(h);
      q += dt * EVAPORATE * wetness * strength * (0.3 + lit) * Math.max(0, DAMP - q / most);
      // Wrung out as rain: what is over what the air holds (air cooling), and what winds meeting push up.
      const lift = Math.max(0, meet[k]);
      const rain = Math.max(0, q - most) * 0.5 + dt * LIFT * lift * q;
      q -= rain;
      // Condensing warms the air a little (storms feed themselves).
      h += rain * 0.05;
      // Held to what the conditions alone give (Luke's "Combination of 1 and 3"): the full weather wanders, but is pulled back
      // toward the rule's heat and water, so it never drifts from the planet's conditions and forgets where it started.
      const ruled = 0.2 * thick + lit * (1 - 0.3 * thick);
      h += dt * HOLD * (ruled - h);
      // Water is held to what the day's average warmth there holds (halfway to the hour's): the air cools by night faster than
      // it dries, so it fills toward dawn and cloud forms; the afternoon's warmth leaves it room, so it clears but for towers.
      const usual = 0.2 * thick + rowMean[j] * (1 - 0.3 * thick);
      // (CLIMATE FIRST: held so whatever lay below, dry ground was as cloudy as the sea. Over its own land the air is let be for longer, so it keeps what the wind brings in from the sea, and is held to less.)
      // (Under a long day it is the sun that lifts the air, not the belts.)
      const up = belted ? FULLER + (risen[j] + CLUSTERS * waves[(1 - onLine[j]) * LON + ((i - lags[j] + 2 * LON) % LON)]) * (1 - hour) + UNDER_SUN * hour * (now - 0.45) : 1;
      if (c.own === true && wetness < 1) q += dt * LAND_HOLD * (holds(0.5 * (ruled + usual)) * DAMP * (belted ? LAND_BELTED : LAND_DAMP) * up - q);
      else q += dt * HOLD * (holds(0.5 * (ruled + usual)) * (c.own === true ? SEA_DAMP : DAMP) * up - q);
      // Cloud is where the air is nearly full of water (cooling air: the night side, the dawn, the poles), and towers where
      // winds meeting push wet air up; thin air makes thin cloud. A storm: strong lifting in nearly full air.
      const full = q / holds(h);
      const cover = Math.min(1, Math.max(0, (full - 0.85) / 0.25));
      // Towers need warm air under them: the afternoon tropics boil up, the cold high latitudes hardly at all.
      const tower = Math.min(1, lift * TOWER) * Math.min(1, full / 0.8) * Math.min(1, h * 1.5);
      nextHeat[k] = Math.max(0, h);
      nextWet[k] = Math.max(0, q);
      cloud[k] = Math.min(1, cover * cover * (3 - 2 * cover) * thin + tower);
      if (c.gives !== undefined) cloud[k] = clouded(cloud[k], c);
      storm[k] = Math.min(1, Math.max(0, lift * STORMY - STORM_FROM) * Math.min(1, Math.max(0, (full - 0.45) / 0.3))) * thin * Math.min(1, h * 1.5);
    }
  }
  heat.set(nextHeat);
  wet.set(nextWet);
  if (c.great !== undefined) layGreat(grid, c);
}
/**
 * However much water there is, where air rises it sinks beside: a sky fills up softly and keeps its gaps (`most`), and only one that is shut for good is all cloud. (Cut off at all of it, whole seas lay under one sheet with nothing in it.)
 */
export const FILLS = { from: 0.4, most: 0.74 };
const filled = (v: number): number => (v <= FILLS.from ? v : FILLS.from + (FILLS.most - FILLS.from) * (1 - Math.exp(-(v - FILLS.from) / (FILLS.most - FILLS.from))));
/** What the weather would make of a middling world's water, as this world has it. */
const clouded = (cover: number, c: Conditions): number => {
  const shut = c.shut ?? 0;
  return shut + (1 - shut) * filled(cover * (c.gives ?? 1));
};

/**
 * A grid for conditions `c`, to be shown at step `tick`: started from the rule at least `WARM` steps before, at a whole
 * multiple of `WARM` (so every visit begun within the same stretch starts from the very same grid, and the weather of one
 * begun earlier has long forgotten its start). Not yet stepped: `stepWeather` catches it up.
 */
export function startClimate(c: Conditions, tick: number, offset: number): Climate {
  const from = (Math.floor(tick / WARM) - 1) * WARM;
  const grid = ruleGrid(c, from * CLIMATE_DT - offset);
  grid.tick = from;
  return grid;
}

/** Each planet's steps fall on a frame of their own: planet `p` steps this far into each `CLIMATE_DT`. */
export const offsetOf = (planet: number) => ((planet % 6) / 6) * CLIMATE_DT;
/** The step a planet's grid should have reached at clock `time`. */
export const tickAt = (time: number, offset: number) => Math.floor((time + offset) / CLIMATE_DT + 1e-9);

/**
 * A planet's weather gone by, kept so it can unwind (BACKWARDS): its whole state every `BLOCK` steps (`keys`, by block), and
 * the block being gone back through, each of its steps worked out again from its key and kept (`reel`), with the block before
 * it made ready meanwhile (`next`). Before the oldest key, a run from further back (`run`, up to `runTo`) fills more in,
 * started as a visit begun then would start. `began`: the step its weather was last started at; `back`: going back now.
 */
type Reel = { block: number; made: number; steps: Climate[] };
type Past = { back: boolean; began: number; keys: Map<number, Climate>; reel: Reel; next: Reel; run: Climate | null; runTo: number };
/** Steps between two kept states (a whole share of `WARM`, so every run passes through the same ones). */
export const BLOCK = 50;
/** A grid this many steps from its start has forgotten it (to a thousandth of cover): what it is from then on is kept. */
const SETTLED = 600;
/** The most states kept behind the clock: 140 seconds of it at TIME 1. */
const KEPT = 28;
/** Going back, the steps a planet may take in a frame beyond what it needs now (the block before, the run from further back). */
const AHEAD = 4;

/**
 * The grids kept: by system and planet (`system * 16 + planet`), for the system visited only, and each one's weather gone by. OMEGA's come from
 * `runs` (below); `held`: nothing is stepped (the warm-up's sky, which only wants the code run once).
 */
export type Weather = { system: number; grids: Map<number, Climate>; past: Map<number, Past>; runs?: Map<number, Run[]>; held?: boolean };

export const makeWeather = (): Weather => ({ system: -1, grids: new Map(), past: new Map() });

/** One grid's whole state put into another. */
function copyClimate(from: Climate, into: Climate): Climate {
  for (const field of ['heat', 'east', 'north', 'wet', 'cloud', 'storm'] as const) into[field].set(from[field]);
  into.tick = from.tick;
  into.sunAt = from.sunAt;
  into.sunNorth = from.sunNorth;
  return into;
}

const makeReel = (): Reel => ({ block: NaN, made: 0, steps: [] });
const makePast = (began: number): Past => ({ back: false, began, keys: new Map(), reel: makeReel(), next: makeReel(), run: null, runTo: 0 });

/** Keeps a grid's state when it stands on a block's first step and has forgotten its start (`began`). */
function keepKey(past: Past, grid: Climate, began: number): void {
  if (grid.tick % BLOCK !== 0 || grid.tick - began < SETTLED) return;
  const block = grid.tick / BLOCK;
  if (!past.keys.has(block)) past.keys.set(block, copyClimate(grid, blank()));
}

/** Works `reel` out from its block's key, up to step `to` of it, in at most `most` steps. Returns the steps taken. */
function fillReel(reel: Reel, key: Climate, block: number, to: number, c: Conditions, offset: number, most: number): number {
  if (reel.block !== block) {
    reel.block = block;
    reel.made = 1;
    copyClimate(key, (reel.steps[0] ??= blank()));
  }
  let taken = 0;
  while (reel.made <= to && taken < most) {
    const step = copyClimate(reel.steps[reel.made - 1], (reel.steps[reel.made] ??= blank()));
    stepClimate(step, c, offset);
    reel.made += 1;
    taken += 1;
  }
  return taken;
}

/** The run that fills in the weather before the oldest key, on by at most `most` steps. Returns the steps taken. */
function runOn(past: Past, c: Conditions, offset: number, upTo: number, most: number): number {
  if (past.run === null) {
    past.run = startClimate(c, upTo * BLOCK, offset);
    past.began = past.run.tick;
    past.runTo = upTo * BLOCK;
  }
  const run = past.run;
  let taken = 0;
  while (run.tick < past.runTo && taken < most) {
    stepClimate(run, c, offset);
    keepKey(past, run, past.began);
    taken += 1;
  }
  if (run.tick >= past.runTo) past.run = null;
  return taken;
}

/**
 * BACKWARDS: `grid` taken back to step `due`, which it has been through before (or would have). At most `most` steps; until
 * there are enough of them the grid holds where it is. Returns the steps taken.
 */
function unwind(past: Past, grid: Climate, c: Conditions, offset: number, due: number, most: number): number {
  const block = Math.floor(due / BLOCK);
  for (const key of past.keys.keys()) if (key > block + 1) past.keys.delete(key);
  if (past.reel.block !== block && past.next.block === block) [past.reel, past.next] = [past.next, past.reel];
  let left = most;
  // What is due now, first: as many steps as it takes.
  if (!past.keys.has(block)) left -= runOn(past, c, offset, block, left);
  const key = past.keys.get(block);
  if (key !== undefined) {
    const at = due - block * BLOCK;
    left -= fillReel(past.reel, key, block, at, c, offset, left);
    if (past.reel.made > at) copyClimate(past.reel.steps[at], grid);
  }
  // Then, a few a frame, the block before it and the weather from before the oldest key.
  let ahead = Math.min(AHEAD, left);
  const before = past.keys.get(block - 1);
  if (before !== undefined) ahead -= fillReel(past.next, before, block - 1, BLOCK - 1, c, offset, ahead);
  let oldest = block;
  while (past.keys.has(oldest - 1)) oldest -= 1;
  if (ahead > 0 && (past.run !== null || block - oldest < WARM / BLOCK)) ahead -= runOn(past, c, offset, oldest - 1, ahead);
  return most - left + (Math.min(AHEAD, left) - ahead);
}

/**
 * Keeps the system visited's grids up to the clock, forward or back: every planet of it with air gets a grid (the planet
 * followed first), warmed up from the rule, all stepping together at most `most` steps a frame. Leaving the system drops them.
 */
export function stepWeather(weather: Weather, systems: readonly StarSystem[], system: number, followed: number, time: number, most = STEPS_A_FRAME): void {
  if (system !== weather.system) {
    weather.grids.clear();
    weather.past.clear();
    weather.system = system;
  }
  if (system < 0) return;
  const planets = systems[system]?.planets.length ?? 0;
  let budget = most;
  const order: number[] = [];
  if (followed >= 0 && followed < planets) order.push(followed);
  for (let p = 0; p < planets; p += 1) if (p !== followed) order.push(p);
  for (const p of order) {
    const c = conditionsOf(systems, system, p);
    const key = system * 16 + p;
    // (BODY EDITOR, caches: a world an EDIT left with no air has no weather; its grid goes.)
    if (c === null) {
      weather.grids.delete(key);
      weather.past.delete(key);
      continue;
    }
    const offset = offsetOf(p);
    const due = tickAt(time, offset);
    let grid = weather.grids.get(key);
    let past = weather.past.get(key);
    // New, or so far behind (or ahead) that catching up would take longer than starting again.
    if (grid === undefined || past === undefined || Math.abs(due - grid.tick) > 2 * WARM) {
      if (grid === undefined || Math.abs(due - grid.tick) > 2 * WARM) weather.grids.set(key, (grid = startClimate(c, due, offset)));
      weather.past.set(key, (past = makePast(grid.tick)));
    }
    if (grid.tick > due) past.back = true;
    // (Going on again after going back: what was made ready for going further back is let go.)
    else if (grid.tick < due && past.back) Object.assign(past, { back: false, run: null, reel: makeReel(), next: makeReel() });
    // (Between two steps back too: it makes the next ones ready.)
    if (past.back) {
      budget -= unwind(past, grid, c, offset, due, budget);
      continue;
    }
    while (grid.tick < due && budget > 0) {
      stepClimate(grid, c, offset);
      budget -= 1;
      if (grid.tick % BLOCK !== 0) continue;
      keepKey(past, grid, past.began);
      past.keys.delete(grid.tick / BLOCK - KEPT);
    }
  }
}

/** Shown yet: a grid that has caught up with the clock (until then the planet shows the rule). */
export const ready = (grid: Climate | undefined, time: number, planet: number): grid is Climate => {
  if (grid === undefined) return false;
  const ahead = grid.tick - tickAt(time, offsetOf(planet));
  return ahead >= -1 && ahead <= STALE;
};

/*
 * ONE WORLD CLOCK (OMEGA; docs/lanes/one-world-clock): the same clouds for everybody at the same world time, forwards and back.
 * Some worlds' weather never forgets where it started (measured: 1 world in 10 still differs after 600 steps, a few after 3,000), so
 * a grid begun when you came could never agree with one begun before. World time is cut into stretches of RUN.serves steps and each
 * has ONE run of the weather, begun from the conditions rule at a fixed mark RUN.warm steps before it; in a stretch's last RUN.mix
 * steps the next one's run comes in over it. So the clouds at a step are a plain function of the step, and no turn from one run to
 * the next is a jump. A run keeps a copy of itself every RUN.mark steps; time run back works out the few steps after the mark
 * before, a block at a time, and never the whole warm-up again.
 */
export const RUN = { serves: 1000, warm: 500, mix: 100, mark: 20, before: 300 };
/** A grid ahead of the clock by no more than this is still shown (time running back, its earlier clouds being worked out). */
const STALE = 200;

/** One run: which stretch it serves, how far it has got, its marks, and the blocks worked out again from them (the last two asked for). */
export type Run = { n: number; head: Climate; c: Conditions; spin: number; axis: number; marks: Map<number, Climate>; blocks: { at: number; steps: Climate[] }[] };

const copyOf = (g: Climate): Climate => ({ tick: g.tick, heat: g.heat.slice(), east: g.east.slice(), north: g.north.slice(), wet: g.wet.slice(), cloud: g.cloud.slice(), storm: g.storm.slice(), sunAt: g.sunAt, sunNorth: g.sunNorth });

export function newRun(c: Conditions, n: number, offset: number): Run {
  const from = n * RUN.serves - RUN.warm;
  const head = ruleGrid(c, from * CLIMATE_DT - offset);
  head.tick = from;
  return { n, head, c, spin: c.spin, axis: c.axis, marks: new Map([[from, copyOf(head)]]), blocks: [] };
}

/** The run's grid at step `tick`, if it is there to be had. */
function gridAt(run: Run, tick: number): Climate | undefined {
  if (run.head.tick === tick) return run.head;
  const at = Math.floor(tick / RUN.mark) * RUN.mark;
  return run.marks.get(tick) ?? run.blocks.find((block) => block.at === at)?.steps[tick - at];
}

/** One step of work toward having step `tick`; false: it is there already. */
function workToward(run: Run, tick: number, offset: number): boolean {
  if (gridAt(run, tick) !== undefined) return false;
  const { head, c } = run;
  if (tick > head.tick) {
    stepClimate(head, c, offset);
    if (head.tick % RUN.mark === 0) run.marks.set(head.tick, copyOf(head));
    return true;
  }
  const at = Math.floor(tick / RUN.mark) * RUN.mark;
  let block = run.blocks.find((each) => each.at === at);
  if (block === undefined) {
    // (An EDIT took its past: `runOf` begins it again when time is there.)
    const mark = run.marks.get(at);
    if (mark === undefined) return false;
    block = { at, steps: [mark] };
    run.blocks.push(block);
    if (run.blocks.length > 2) run.blocks.shift();
  }
  const next = copyOf(block.steps[block.steps.length - 1]);
  stepClimate(next, c, offset);
  block.steps.push(next);
  return true;
}

/** Run `n` of a planet, made if need be. One whose world an EDIT has changed goes on from where it is, under the new conditions, its past gone. */
function runOf(runs: Run[], c: Conditions, n: number, tick: number, offset: number): Run {
  let run = runs.find((each) => each.n === n);
  if (run !== undefined && (run.c !== c || run.spin !== c.spin || run.axis !== c.axis)) {
    Object.assign(run, { c, spin: c.spin, axis: c.axis, blocks: [] });
    run.marks.clear();
  }
  // (Asked for a step from before what it still knows: from its mark again.)
  if (run !== undefined && tick < run.head.tick && gridAt(run, tick) === undefined && !run.marks.has(Math.floor(tick / RUN.mark) * RUN.mark)) {
    runs.splice(runs.indexOf(run), 1);
    run = undefined;
  }
  if (run === undefined) runs.push((run = newRun(c, n, offset)));
  return run;
}

/** Two runs' grids at one step, `u` of the way from `a` to `b`. */
function mixed(a: Climate, b: Climate, u: number, into: Climate): Climate {
  for (const key of ['heat', 'east', 'north', 'wet', 'cloud', 'storm'] as const) {
    const [x, y, to] = [a[key], b[key], into[key]];
    for (let k = 0; k < CELLS; k += 1) to[k] = x[k] + (y[k] - x[k]) * u;
  }
  [into.tick, into.sunAt, into.sunNorth] = [a.tick, a.sunAt, a.sunNorth];
  return into;
}

/** OMEGA's `stepWeather`: at most `most` steps in all, the planet followed first; `back`: world time runs back, so the stretch before is got ready. */
export function stepSharedWeather(weather: Weather, systems: readonly StarSystem[], system: number, followed: number, time: number, most: number, back: boolean): void {
  if (weather.held === true) return;
  const all = (weather.runs ??= new Map());
  if (system !== weather.system) {
    weather.grids.clear();
    all.clear();
    weather.system = system;
  }
  if (system < 0) return;
  const planets = systems[system]?.planets.length ?? 0;
  let budget = most;
  const work = (run: Run, tick: number, offset: number): boolean => {
    while (budget > 0 && workToward(run, tick, offset)) budget -= 1;
    return gridAt(run, tick) !== undefined;
  };
  const later: [Run, number, number][] = [];
  const order = Array.from({ length: planets }, (_, p) => p).sort((a, b) => Number(b === followed) - Number(a === followed));
  const seas = { left: SEAS_A_STEP };
  for (const p of order) {
    const key = system * 16 + p;
    const plain = conditionsOf(systems, system, p);
    // (CLIMATE FIRST: with its own seas; none known yet: no weather yet.)
    const c = plain === null ? null : ownSeas(plain, seas);
    if (c === null) {
      weather.grids.delete(key);
      all.delete(key);
      continue;
    }
    const offset = offsetOf(p);
    const due = tickAt(time, offset);
    const n = Math.floor(due / RUN.serves);
    let runs = all.get(key);
    if (runs === undefined) all.set(key, (runs = []));
    // (Kept: this stretch's run, the next's once it is on its way, and the one before's while time may yet go back into it.)
    for (let i = runs.length - 1; i >= 0; i -= 1) if (runs[i].n > n + 1 || runs[i].n < n - 1 || (runs[i].n === n - 1 && !back && due - n * RUN.serves > RUN.before)) runs.splice(i, 1);
    const run = runOf(runs, c, n, due, offset);
    const u = (due - (n + 1) * RUN.serves + RUN.mix) / RUN.mix;
    let there = work(run, due, offset);
    if (u > 0) {
      const next = runOf(runs, c, n + 1, due, offset);
      there = work(next, due, offset) && there;
      if (there) {
        const kept = weather.grids.get(key);
        weather.grids.set(key, mixed(gridAt(run, due) as Climate, gridAt(next, due) as Climate, u * u * (3 - 2 * u), kept !== undefined && MIXED.has(kept) ? kept : mixing()));
      } // (Not there yet: clouds already shown go on as they are, one run's alone; come in the middle of a mix, there are none until both are.)
    } else {
      if (there) weather.grids.set(key, gridAt(run, due) as Climate);
      if (!back && due > (n + 1) * RUN.serves - RUN.warm) later.push([runOf(runs, c, n + 1, due, offset), due, offset]);
    }
    if (back) {
      // The block below this one, and once the stretch's start is near, the whole of the run before it.
      const below = Math.floor(due / RUN.mark) * RUN.mark - 1;
      if (below >= n * RUN.serves) later.push([run, below, offset]);
      if (due - n * RUN.serves < RUN.before) {
        const before = runOf(runs, c, n - 1, Math.min(below, n * RUN.serves - 1), offset);
        later.push([before, n * RUN.serves - 1, offset]);
      }
    }
  }
  for (const [run, tick, offset] of later) work(run, tick, offset);
}
/** The grids that are two runs mixed (written over from step to step; a run's own grid never is). */
const MIXED = new WeakSet<Climate>();
function mixing(): Climate {
  const grid = blank();
  MIXED.add(grid);
  return grid;
}
