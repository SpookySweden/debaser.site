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
import { GROWN } from './grown/life';
import { CEILING } from './grown/bones-switch';
import type { Body, Sun } from '../bodies';
import { UNIVERSE_SEED } from '../universe';
import { R8, RAW, READ, REUSE, finishOver, scaleEight } from './finish';
import { CLIMATE_FIRST, climateOf, nameOf, type First } from './climate-first';
import { isKept } from './kept';
import { DRY, HELD, dryMiddle, eyeMu } from './eye';
import { OLD, SHAPE, agedKind, drownedAt } from './drowned';
import { hueAge } from './hue';
import { SMOOTHED, askPans, isBareUpland, pansOf, saltAt } from './salt';
import { GROWN as DRIED, drySteps } from './grown/dry';
import { GROWN as BUILT, canBuild, fanAt, landed, type Deltas } from './grown/deltas';
import { GROWN as SHRUNK, canShrink, fallAt, movedBy, type Seas } from './grown/seas';
import { bookSteps } from './grown/seas-book';
import { GROWN as BORNE } from './grown/peaks-switch';
import { GROWN as REEFS, LAID, reefSteps, reefsAt, type Reefs } from './grown/reefs';
import { FILLED, RIFT, ROUGH, TALLER, TILT, YOUNG_BEND, calm, canPart, fillSeam, isShattered, overGround, seenEdge, tear, tearSlope, tilt } from './shattered';
import { PAST, PASTS, pastAt, pastOf, standsStill, type Past } from './past';
import { GRAD, NZ, hash32, makeNoise, snoiseCore, stream, type Noise } from './noise';

/** How tall height 1 is, in radii (about 7.6 km on an Earth-sized world): the tallest peaks of a world reach about 1. */
export const RELIEF = 0.0012;

/** What kind of world it is: picks its water, its craters and (biome.ts) its biome table. */
export type WorldKind = 'temperate' | 'ocean' | 'desert' | 'ice' | 'volcanic' | 'metal' | 'airless' | 'gas' | 'anomaly' | 'eye' | 'drowned' | 'salt' | 'shattered';

export type World = {
  /** `${galaxy seed}:${body id}`: the key its tiles are kept under (a dive into another galaxy never shares them). */
  key: string;
  seed: number;
  kind: WorldKind;
  /** The body it was made from (bodies.ts): radius, air, spin, axis. */
  radius: number;
  air: number;
  spin: number;
  axis: number;
  /** Its sunlight (as climate.ts works it out: about 1 for a middling planet) and how thick its air is, 0 to 1. */
  light: number;
  thick: number;
  /** The share of its ground under sea (0: none, and `hasSea` false: its low plains are basins, not seas). */
  water: number;
  hasSea: boolean;
  /** 0 young, 0.5 as STARFIELDPLUS makes it, 1 spent (CYCLICAL OMEGA's age, SPEC-starfield-3 R3). */
  age: number;
  /** Its sun's heat (universe.ts's scale) and whether it is locked to it: what the hue rule reads (hue.ts). */
  sunHeat?: number;
  locked?: boolean;
  /** The noises, each from its own seed. */
  warpNoise: Noise;
  contNoise: Noise;
  ridgeNoise: Noise;
  hillNoise: Noise;
  /** The plates: their middles (x, y, z each), their lift (raised or sunk), how many. */
  plates: Float64Array;
  lift: Float64Array;
  plateCount: number;
  /** The shape's numbers, per world. */
  warpAmp: number;
  contFreq: number;
  contAmp: number;
  rangeAmp: number;
  rangeWidth: number;
  ridgeFreq: number;
  /** The share of plate edges that are meeting (ranges); the rest part (rifts). */
  meeting: number;
  riftDepth: number;
  hillFreq: number;
  hillAmp: number;
  erosion: number;
  craterDensity: number;
  craterScale: number;
  /** The raw height of the sea (or the basins), before hills; then with them; and the scales to height 1 and -1. */
  seaPre: number;
  sea: number;
  landScale: number;
  seaScale: number;
  /** Made with round eight's switch on (finish.ts): its tiles and frames are drawn that way. */
  eight: boolean;
  /** Made with TERRAIN READABLE's switch on (finish.ts READ; read.ts): its kinds' edges are drawn clean, its frames that way. */
  read: boolean;
  /** A SALT world made with the dried sea's switch on (grown/dry.ts): what each of its seas left. */
  dry?: Float64Array;
  /** Made with REEFS AND RINGS' switch on (grown/reefs.ts), and with something of it: its strings of islands, and how warm its seas are. */
  reefs?: Reefs;
  /** Made with WHO LIVES WHERE's switch on (grown/life.ts GROWN): its life settles by its own needs. */
  grown: boolean;
  /** Made with THE SEAS THAT SHRINK's switch on (grown/seas.ts): how far each of its seas has fallen, which `sample` moves every height by. */
  seas?: Seas;
  /** Made with DELTAS' switch on (grown/deltas.ts): what its great rivers have built at their mouths, as far as it is worked out. */
  deltas?: Deltas;
  /** ...and that its old seas wore their floors smooth: no crater under them, or each is a round pool once the sea has gone. */
  worn?: boolean;
  /** Made with GROWN.dunes on: its sand is combed by its own wind (grown/dunes.ts). */
  dunes: boolean;
  /** And with THIRST's (grown/thirst.ts GROWN.thirst): bands and spots of green where rain falls short. */
  thirst: boolean;
  /** Made with WORLD PASTS' switch on (past.ts), and its crust never moved: what it has gone through. */
  past?: Past;
  /** Made with CLIMATE FIRST's switch on (climate-first.ts), and no kept one: its climate by cause. Its `kind` is then only the name read off it. */
  first?: First;
};

/* ------------------------------------------------------------------ the world from its body */

/** A planet's sunlight, as climate.ts's `conditionsOf` works it out (a planet 6 out round a middling sun: about 1). */
export function lightOf(sunHeat: number, starDistance: number): number {
  const r = 6 / starDistance;
  return Math.min(3, Math.max(0.08, (0.45 + 1.1 * sunHeat) * r * r));
}

/** The three kinds that come of a world's years, each behind a switch of its own (docs/lanes/dried-sea/): off, such a world is what it was before there were any. */
export const NEW_KINDS: Record<'salt' | 'drowned' | 'shattered', boolean> = { salt: false, drowned: false, shattered: false };

/** Air this thick (a share of the radius) counts as thick as any (climate.ts's `AIR_FULL`). */
const AIR_FULL = 0.017;

/**
 * Which kind of world a body makes, from its kind, air and sunlight, whether it keeps one face to its sun, a roll of its own seed, and its age (hue.ts `hueAge`).
 * WHICH WINS where two could be true: what a body is made of, then whether it has air, then EYE (the sun standing still shapes a world more than its years
 * do), then its years. The years come last and change only a kind already dealt: SHATTERED is a young temperate or desert world, DROWNED an old ocean, SALT
 * an old desert, so a world can be only one of the three, and every other is what it was before there were any.
 */
export function kindOf(body: Pick<Body, 'kind' | 'air' | 'locked'>, light: number, roll: number, age = 0.5, named?: WorldKind): WorldKind {
  if (body.kind === 'gas') return 'gas';
  if (body.kind === 'anomaly') return 'anomaly';
  if (body.kind === 'metal') return 'metal';
  if (body.kind === 'moon' || body.air <= 0) return 'airless';
  // (EYE WORLDS, eye.ts: one face always to its sun, and air to hold a sky.)
  if (body.locked === true || HELD.has(body)) return 'eye';
  // (Its years: SHATTERED, shattered.ts; DROWNED and SALT, drowned.ts, salt.ts.)
  if (NEW_KINDS.shattered && isShattered(age, light, () => kindOf(body, light, roll, 0.5, named))) return 'shattered';
  if (age > OLD) {
    const was = kindOf(body, light, roll, 0.5, named);
    const aged = agedKind(was);
    return (aged === 'salt' && !NEW_KINDS.salt) || (aged === 'drowned' && !NEW_KINDS.drowned) ? was : aged;
  }
  // (CLIMATE FIRST: its name, read off its climate.)
  if (named !== undefined) return named;
  if (light > 1.9) return roll < 0.55 ? 'volcanic' : 'desert';
  if (light > 1.35) return roll < 0.6 ? 'desert' : 'temperate';
  if (light < 0.33) return 'ice';
  return roll < 0.22 ? 'ocean' : 'temperate';
}

/** Each kind's share of sea (the low end and how much more a roll adds). */
const WATER: Record<WorldKind, readonly [number, number]> = {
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
/** What the first facts of a world are read from. */
type BasicBody = Pick<Body, 'id' | 'kind' | 'radius' | 'air' | 'spin' | 'axis' | 'starDistance' | 'locked'>;
/** A world's first facts: its kind, its sea and (CLIMATE FIRST) its climate by cause. The two throws are the seed's first: the old kinds' and the water's; by cause only the second counts. */
function factsOf(body: BasicBody, sun: Pick<Sun, 'heat'>, galaxySeed: number, age: number, light: number, random: () => number): { kind: WorldKind; water: number; first?: First } {
  const key = `${galaxySeed}:${body.id}`;
  const years = hueAge({ key, age });
  const roll = random();
  const given = random();
  if (CLIMATE_FIRST.on && body.kind === 'rocky' && body.air > 0 && body.locked !== true && !HELD.has(body) && !isKept(key)) {
    const first = climateOf({ light, sunHeat: sun.heat, radius: body.radius, far: body.starDistance, thick: Math.min(1, body.air / AIR_FULL), spin: body.spin, axis: body.axis, age: years, given });
    const name = nameOf(first);
    // (The kinds of a world's years have causes of their own.)
    if (kindOf(body, light, roll, years, name) === name) return { kind: name, water: first.water, first };
  }
  const kind = kindOf(body, light, roll, years);
  const [least, more] = WATER[kind];
  return { kind, water: least + more * given };
}

/** A world with no sea still has low plains (basins, maria, mirror flats): this share of its ground. */
const BASINS = 0.3;

/** The plates: at least this many, at most this many more. */
const PLATES_LEAST = 14;
const PLATES_MORE = 12;
/** Spread of the blend across a plate's edge (in the dot-product gap between the nearest two). */
const PLATE_BLEND = 0.09;

/** WORLD PASTS: a ground nothing folded lies this much lower than one with ranges, and its hills are so much of those; what stands tall on it is what happened to it. */
const STILL = 0.5;
const STILL_HILLS = 0.45;

/** Points to measure a new world's heights at (for its sea level), and the footprint they are measured with. */
const BAKE_POINTS = 2048;
const BAKE_FOOTPRINT = 0.02;

/**
 * A planet's world, from its body and its sun (bodies.ts). `galaxySeed` keys it to its galaxy (CYCLICAL OMEGA dives into
 * others); `age` 0 young to 1 spent (unset: as STARFIELDPLUS, 0.5). The same arguments give the same world, anywhere.
 */
export function makeWorld(
  body: Pick<Body, 'id' | 'kind' | 'radius' | 'air' | 'spin' | 'axis' | 'starDistance' | 'locked' | 'tide'>,
  sun: Pick<Sun, 'heat'>,
  galaxySeed = UNIVERSE_SEED,
  age = 0.5,
): World {
  const steps = worldSteps(body, sun, galaxySeed, age);
  for (;;) {
    const step = steps.next();
    if (step.done === true) return step.value;
  }
}

/**
 * A world's first facts without making it (HOME ARRIVAL, card 1b: the guide reads every planet of a system): its seed, light,
 * kind, sea and air, drawn exactly as `worldSteps` draws them first (`check-cyclical-home-arrival` holds them to `makeWorld`).
 */
export function worldBasics(
  body: BasicBody,
  sun: Pick<Sun, 'heat'>,
  galaxySeed = UNIVERSE_SEED,
  age = 0.5,
): Pick<World, 'seed' | 'light' | 'kind' | 'water' | 'thick'> {
  let idHash = 0;
  for (let n = 0; n < body.id.length; n += 1) idHash = hash32(idHash, body.id.charCodeAt(n), n);
  // (Named apart from worldSteps' `seed`: check-starfield-terrain's planted fault finds that line once, in worldSteps.)
  const basicsSeed = hash32(galaxySeed, idHash, 0x7e44a1);
  const random = stream(basicsSeed);
  const light = lightOf(sun.heat, body.starDistance);
  const { kind, water } = factsOf(body, sun, galaxySeed, age, light, random);
  return { seed: basicsSeed, light, kind, water, thick: Math.min(1, body.air / AIR_FULL) };
}

/** ...and with them its climate by cause (CLIMATE FIRST; unset with the switch off, on a kept world and on one with no climate). */
export function firstFacts(body: BasicBody, sun: Pick<Sun, 'heat'>, galaxySeed = UNIVERSE_SEED, age = 0.5): { kind: WorldKind; water: number; first?: First } {
  let idHash = 0;
  for (let n = 0; n < body.id.length; n += 1) idHash = hash32(idHash, body.id.charCodeAt(n), n);
  return factsOf(body, sun, galaxySeed, age, lightOf(sun.heat, body.starDistance), stream(hash32(galaxySeed, idHash, 0x7e44a1)));
}

/** What the hue rule (hue.ts) and its palette read of a world, without making it (TRUE COLOUR: the colour it is from afar). */
export type HueWorld = Pick<World, 'key' | 'seed' | 'kind' | 'thick' | 'water' | 'hasSea' | 'age' | 'sunHeat' | 'locked' | 'first'>;
export function hueWorldOf(
  body: BasicBody,
  sun: Pick<Sun, 'heat'>,
  galaxySeed = UNIVERSE_SEED,
  age = 0.5,
): HueWorld {
  const { seed, kind, water, thick } = worldBasics(body, sun, galaxySeed, age);
  const { first } = firstFacts(body, sun, galaxySeed, age);
  return { key: `${galaxySeed}:${body.id}`, seed, kind, thick, water, hasSea: water > 0, age, sunHeat: sun.heat, locked: body.locked === true, ...(first === undefined ? {} : { first }) };
}

/** T7 SPEED: `makeWorld` in small steps (under a millisecond each once warm), for a world made a slice a frame. */
export function* worldSteps(
  body: Pick<Body, 'id' | 'kind' | 'radius' | 'air' | 'spin' | 'axis' | 'starDistance' | 'locked' | 'tide'>,
  sun: Pick<Sun, 'heat'>,
  galaxySeed = UNIVERSE_SEED,
  age = 0.5,
): Generator<undefined, World> {
  let idHash = 0;
  for (let n = 0; n < body.id.length; n += 1) idHash = hash32(idHash, body.id.charCodeAt(n), n);
  const seed = hash32(galaxySeed, idHash, 0x7e44a1);
  const random = stream(seed);
  const light = lightOf(sun.heat, body.starDistance);
  const { kind, water, first } = factsOf(body, sun, galaxySeed, age, light, random);
  const thick = Math.min(1, body.air / AIR_FULL);
  const young = 1 - age;

  const plateCount = PLATES_LEAST + Math.floor(random() * PLATES_MORE);
  const plates = new Float64Array(plateCount * 3);
  const lift = new Float64Array(plateCount);
  // The more sea, the fewer plates are raised continents.
  const raised = first !== undefined ? Math.min(0.75, Math.max(0.18, 1 - water * 0.95)) : kind === 'ocean' || kind === 'drowned' ? 0.18 : Math.min(0.75, Math.max(0.25, 1 - water * 0.95));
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
  const world: World = {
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
    warpNoise: makeNoise(hash32(seed, 1)),
    contNoise: makeNoise(hash32(seed, 2)),
    ridgeNoise: makeNoise(hash32(seed, 3)),
    hillNoise: makeNoise(hash32(seed, 4)),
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
    riftDepth: first !== undefined ? 0.16 + 0.16 * first.fire : kind === 'volcanic' ? 0.32 : 0.16,
    hillFreq: 7 + random() * 4,
    hillAmp: (0.16 + random() * 0.08) * (airless ? 0.45 : kind === 'salt' ? SMOOTHED : 1),
    // (By cause: rain cuts the land, and the dry share of it has little.)
    erosion: (first !== undefined ? 0.25 - 0.13 * first.dry : kind === 'desert' ? 0.12 : 0.25) * (0.6 + 0.8 * age) * (0.4 + 0.6 * thick),
    craterDensity: kind === 'airless' ? 0.85 : kind === 'metal' ? 0.32 : thick < 0.6 ? 0.1 * (1 - thick) : 0,
    craterScale: 3 + random() * 2,
    seaPre: 0,
    sea: 0,
    landScale: 1,
    seaScale: 1,
    eight: R8.on,
    read: R8.on && READ.on,
    grown: GROWN.on,
    dunes: GROWN.dunes,
    thirst: GROWN.on && GROWN.thirst.on,
  };
  if (first !== undefined) world.first = first;
  if (kind === 'shattered') calm(world);
  // (WORLD PASTS: its hits come of its past, each in its turn, and none are dealt here. SHATTERED, DROWNED and SALT worlds have causes and lands of their own; an EYE world's water still runs.)
  const dead = water === 0 && thick <= 0.15;
  const wet = water > 0 && PASTS.wet && standsStill(water, light) && world.locked !== true && kind !== 'shattered' && kind !== 'drowned';
  // (Air and not a drop: the same past, worn. But where fire comes up all the time the ground is new.)
  const dry = water === 0 && !dead && PASTS.dry && world.locked !== true && kind !== 'shattered' && kind !== 'salt' && kind !== 'volcanic' && (world.first?.fire ?? 0) < 0.05;
  const kept = !PASTS.on || !(dead || wet || dry) || isKept(world.key);
  if (!kept) {
    world.craterDensity = 0;
    if (dead) {
      // (Its crust never moved: no ranges where plates meet, no rifts where they part; only thick and thin.)
      world.rangeAmp = 0;
      world.riftDepth = 0;
      world.hillAmp *= STILL_HILLS;
    }
  }
  yield;
  yield* bakeLevels(world);
  if (kind === 'shattered') world.landScale *= TALLER;
  if (world.eight) scaleEight(world);
  if (!kept && dead) {
    world.landScale *= STILL;
    world.seaScale *= STILL;
  }
  // (Before its seas shrink or reefs grow: those are worked out on the ground as it has become.)
  if (!kept) world.past = pastOf({ seed, radius: body.radius, light, thick, age: hueAge(world), axis: body.axis, locked: body.locked === true, tide: body.tide ?? 0, water, iron: body.kind === 'metal', spin: body.spin }, (x, y, z, fp) => sampleRaw(world, x, y, z, fp, false));
  if (kind === 'salt' && DRIED.dry) world.dry = yield* drySteps(world, pansOf(world), askPans, fibonacci(9000));
  if (SHRUNK.seas && canShrink(world)) world.worn = true;
  if (world.worn === true) world.seas = yield* bookSteps(world, (w, x, y, z, fp) => sampleBefore(w, x, y, z, fp, false));
  if (REEFS.reefs) {
    const reefs = yield* reefSteps(world, (x, y, z, fp) => {
      const h = groundRaw(world, x, y, z, fp, false);
      // (Its seas have settled before: in one that fell no hot place builds a string, it is as if land lay there.)
      return world.seas !== undefined && h < 0 && fallAt(world.seas, x, y, z, false) ? 0 : h;
    });
    if (reefs !== undefined) world.reefs = reefs;
  }
  if (BUILT.deltas && canBuild(world)) world.deltas = { fans: [] };
  return world;
}

/** Fibonacci points round the unit sphere (x, y, z each). */
export function fibonacci(count: number): Float64Array {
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

const quantile = (values: Float64Array, share: number): number => {
  const sorted = Float64Array.from(values).sort();
  return sorted[Math.min(sorted.length - 1, Math.max(0, Math.floor(share * sorted.length)))];
};

/** Sea level from the world's water: measured twice (without the hills, which use it to know land; then with them). */
function* bakeLevels(w: World): Generator<undefined, void> {
  const points = fibonacci(BAKE_POINTS);
  const raw = new Float64Array(BAKE_POINTS);
  const share = w.hasSea ? w.water : BASINS;
  for (let pass = 0; pass < 2; pass += 1) {
    for (let n = 0; n < BAKE_POINTS; n += 1) {
      raw[n] = rawHeight(w, points[n * 3], points[n * 3 + 1], points[n * 3 + 2], BAKE_FOOTPRINT, false, pass === 0);
      if ((n & 255) === 255) yield;
    }
    if (pass === 0) w.seaPre = quantile(raw, share);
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
export const OUT = new Float64Array(7);
const finished = finishOver(sampleRaw, OUT);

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
const fadeOf = (f: number, fp: number): number => {
  const k = f * fp;
  return k <= 1 ? 1 : k >= 2 ? 0 : 2 - k;
};

const smooth = (edge0: number, edge1: number, x: number): number => {
  const t = Math.min(1, Math.max(0, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
};
/** The slope of `smooth` at x. */
const smoothSlope = (edge0: number, edge1: number, x: number): number => {
  const t = (x - edge0) / (edge1 - edge0);
  return t <= 0 || t >= 1 ? 0 : (6 * t * (1 - t)) / (edge1 - edge0);
};

/**
 * The world's height at (x, y, z) on the unit sphere, seen with `footprint` radians. Writes `OUT` (see it); returns the
 * height. Without `withSlope` the slope in OUT is left as it was (cheaper: the tiles work it out from their neighbours).
 */
export function sample(w: World, x: number, y: number, z: number, footprint: number, withSlope = true): number {
  const h = sampleBare(w, x, y, z, footprint, withSlope);
  if (w.deltas === undefined || w.deltas.fans.length === 0 || !fanAt(w, x, y, z, footprint)) return h;
  const to = landed(h, OUT, 1, withSlope);
  if (withSlope && to !== h) RAW.set(OUT.subarray(1, 4));
  OUT[0] = to;
  return to;
}

/** The same without what its rivers have built at their mouths (grown/deltas.ts): what the rain, the rivers and whatever is worked out once and kept are made from, so that none of it hangs on which deltas are there already. */
export function sampleBare(w: World, x: number, y: number, z: number, footprint: number, withSlope = true): number {
  if (w.reefs !== undefined) LAID[1] = 1;
  const h = sampleBefore(w, x, y, z, footprint, withSlope);
  return w.seas === undefined ? h : movedBy(w.seas, x, y, z, h, withSlope, OUT, RAW);
}

/** The same before any sea fell (grown/seas.ts): what the climate is made from in every thread (the rain is the old seas'), and what tells how deep a dried floor once lay. */
export function sampleBefore(w: World, x: number, y: number, z: number, footprint: number, withSlope = true): number {
  const h = w.eight ? finished(w, x, y, z, footprint, withSlope) : sampleRaw(w, x, y, z, footprint, withSlope);
  if (w.past === undefined) return h;
  // (WORLD PASTS, past.ts: all that happened to it, in its order.)
  OUT[0] = pastAt(w.past, x, y, z, footprint, h, withSlope);
  if (withSlope) for (let n = 1; n < 4; n += 1) {
    OUT[n] = OUT[n] * PAST[0] + PAST[n];
    RAW[n - 1] = RAW[n - 1] * PAST[0] + PAST[n];
  }
  return OUT[0];
}

/** The noise ground itself, under round eight's finish (finish.ts). */
function sampleRaw(w: World, x: number, y: number, z: number, footprint: number, withSlope = true): number {
  // (REEFS AND RINGS, grown/reefs.ts: islands and reefs on it, or the ground as it is.)
  if (w.reefs === undefined) return groundRaw(w, x, y, z, footprint, withSlope);
  return reefsAt(w, w.reefs, x, y, z, footprint, withSlope, OUT, groundRaw, askAside);
}

const LAST = new Float64Array(7);
/** The ground's own height, asked in the middle of a reading of another place: what that one has found so far is put back after it. */
function askAside(w: World, x: number, y: number, z: number, footprint: number): number {
  LAST.set(OUT);
  const mode = REUSE[0];
  REUSE[0] = 0;
  const h = groundRaw(w, x, y, z, footprint, false);
  REUSE[0] = mode;
  OUT.set(LAST);
  return h;
}

/** Whether the broad height is being asked just now (`massifAt`): that one is the land's as it was. */
const BROADLY = new Uint8Array(1);
/** NO LAND HIGHER THAN ROCK CAN BEAR (`CEILING`): how much of its height the massif at a place keeps, 0 to 1. Asked of the place alone. (What a reading of the ground has found so far is overwritten.) */
export function massifAt(w: World, x: number, y: number, z: number): number {
  if (!CEILING.on || BROADLY[0] === 1) return 1;
  BROADLY[0] = 1;
  const h = askAside(w, x, y, z, CEILING.broad);
  BROADLY[0] = 0;
  const over = h - CEILING.from;
  return over <= 0 ? 1 : (CEILING.from + over / (1 + over / (CEILING.most - CEILING.from))) / h;
}

function groundRaw(w: World, x: number, y: number, z: number, footprint: number, withSlope: boolean): number {
  const small = massifAt(w, x, y, z);
  if (w.dry !== undefined && !isBareUpland(w, x, y, z, footprint)) {
    // (THE DRIED SEA, grown/dry.ts: here the ground is a SALT world's own shape and nothing under it.)
    OUT[0] = saltAt(w, 0, x, y, z, footprint, true);
    const up = SHAPE[1] * x + SHAPE[2] * y + SHAPE[3] * z;
    OUT[1] = SHAPE[1] - up * x;
    OUT[2] = SHAPE[2] - up * y;
    OUT[3] = SHAPE[3] - up * z;
    return OUT[0];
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
      if (fade <= 0) break;
      sum += amp * fade * nz(w.contNoise, x * f + 7.7, y * f - 4.1, z * f + 2.9, withSlope, 32 + o);
      if (withSlope) {
        const g = amp * fade * f * q * q;
        cx += g * GRAD[0];
        cy += g * GRAD[1];
        cz += g * GRAD[2];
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
  if (eye) lin = dryMiddle(lin, eyeMu(x));
  const drowned = w.kind === 'drowned';
  const shaped = drowned || w.kind === 'salt';
  if (shaped) lin = drowned ? drownedAt(w, lin, x, y, z, footprint, withSlope) : saltAt(w, lin, x, y, z, footprint, withSlope);
  // SHATTERED WORLDS (shattered.ts): the cracks between plates that part stand full of lava, over the sea.
  const torn = w.kind === 'shattered';
  if (torn) lin = fillSeam(lin);
  // Land is bent toward the sea (most land is lowland, peaks stay tall): height = lin^LAND_BEND, and its slope with it.
  const bent = lin >= 0 && w.hasSea;
  const by = torn ? YOUNG_BEND : LAND_BEND;
  let h = bent ? Math.pow(lin, by) : lin;
  let bend = bent && lin > 1e-9 ? by * Math.pow(lin, by - 1) : 1;
  // WHAT ROCK CAN BEAR (`BEARS`): over some 5.5 km a range spreads under its own weight. (Young, torn worlds keep their own law.)
  if (BORNE.borne && bent && !torn && h > BEARS_FROM) {
    const over = 1 + (h - BEARS_FROM) / (BEARS - BEARS_FROM);
    h = BEARS_FROM + (h - BEARS_FROM) / over;
    bend /= over * over;
  }
  if (small < 1) {
    h *= small;
    bend *= small;
  }
  OUT[0] = h;
  if (withSlope) {
    // Along the sphere only: the part of the gradient pointing out of the ground is taken away.
    if (eye) {
      for (let n = 0; n < 3; n += 1) S[n] *= DRY[0];
      cx = cx * DRY[0] - DRY[1];
      cy *= DRY[0];
      cz *= DRY[0];
    }
    if (shaped) {
      for (let n = 0; n < 3; n += 1) S[n] *= SHAPE[0];
      cx = cx * SHAPE[0] + SHAPE[1];
      cy = cy * SHAPE[0] + SHAPE[2];
      cz = cz * SHAPE[0] + SHAPE[3];
    }
    if (torn) {
      for (let n = 0; n < 3; n += 1) S[n] *= FILLED[0];
      cx = cx * FILLED[0] + FILLED[1] * RIFT[1];
      cy = cy * FILLED[0] + FILLED[1] * RIFT[2];
      cz = cz * FILLED[0] + FILLED[1] * RIFT[3];
    }
    const gx = (S[0] * scale + cx) * bend;
    const gy = (S[1] * scale + cy) * bend;
    const gz = (S[2] * scale + cz) * bend;
    const out = gx * x + gy * y + gz * z;
    OUT[1] = gx - out * x;
    OUT[2] = gy - out * y;
    OUT[3] = gz - out * z;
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
 * WHAT ROCK CAN BEAR (THE DAY OF THE BONES, `grown/peaks-switch.ts`). `landScale` is measured on the whole ball, sea and all, so on a world with little land its peaks began above the mark and LAND_BEND threw
 * them up to 28 km. From `BEARS_FROM` on height is drawn in toward `BEARS`, which it never reaches (heights of 6,100 m: 5.5 and 9.2 km). No height overtakes another, and land lower than that isn't touched.
 */
const BEARS_FROM = 0.9;
const BEARS = 1.5;

/**
 * Round eight, speed T5: a second read at the SAME point with a coarser footprint (finish.ts's calm slope) uses the very
 * same noise values, only each octave's fade differs, so the first read keeps its octaves' values and the second takes
 * them back instead of running the noise again. REUSE[0]: 0 off, 1 keep, 2 take back; REUSE[1]: which read's values.
 * (Same numbers: a value taken back is the one that was computed.)
 */
const KEPT = new Float64Array(42 * 4);
const KEPT_AT = new Int32Array(42);
function nz(noise: Noise, x: number, y: number, z: number, slope: boolean, slot: number): number {
  const mode = REUSE[0];
  NZ[0] = x;
  NZ[1] = y;
  NZ[2] = z;
  if (mode === 0) {
    snoiseCore(noise, slope);
    return NZ[3];
  }
  const k = slot * 4;
  if (mode === 2) {
    if (KEPT_AT[slot] === REUSE[1]) {
      GRAD[0] = KEPT[k + 1];
      GRAD[1] = KEPT[k + 2];
      GRAD[2] = KEPT[k + 3];
      return KEPT[k];
    }
    snoiseCore(noise, slope);
    return NZ[3];
  }
  snoiseCore(noise, slope);
  const n = NZ[3];
  KEPT[k] = n;
  KEPT[k + 1] = GRAD[0];
  KEPT[k + 2] = GRAD[1];
  KEPT[k + 3] = GRAD[2];
  KEPT_AT[slot] = slope ? REUSE[1] : 0;
  return n;
}

/** Whether plates i and j meet (a range) and do not part (a rift). (A plain function: a closure made in every height read was most of what a bake allocated.) */
function meetingOf(w: World, i: number, j: number): boolean {
  if (w.kind === 'shattered' && !canPart(w, i, j)) return true;
  return hash32(i < j ? i : j, i < j ? j : i, w.seed) / 4294967296 < w.meeting;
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
function rawHeight(w: World, x: number, y: number, z: number, fp: number, slope: boolean, noHills: boolean): number {
  let gx = 0;
  let gy = 0;
  let gz = 0;
  // The warp: where the continents and ranges are sampled.
  const wf = WARP_FREQ;
  const wx = nz(w.warpNoise, x * wf, y * wf, z * wf, slope, 0);
  if (slope) J.set(GRAD, 0);
  const wy = nz(w.warpNoise, x * wf + 31.4, y * wf + 17.2, z * wf - 9.1, slope, 1);
  if (slope) J.set(GRAD, 3);
  const wz = nz(w.warpNoise, x * wf - 22.6, y * wf + 8.3, z * wf + 41.7, slope, 2);
  if (slope) J.set(GRAD, 6);
  const qx = x + w.warpAmp * wx;
  const qy = y + w.warpAmp * wy;
  const qz = z + w.warpAmp * wz;

  // CONTINENTS: plain octaves of noise.
  let height = 0;
  let amp = w.contAmp;
  let f = w.contFreq;
  for (let o = 0; o < CONT_OCTAVES; o += 1) {
    const fade = fadeOf(f, fp);
    if (fade <= 0) break;
    const n = nz(w.contNoise, qx * f, qy * f, qz * f, slope, 3 + o);
    height += amp * fade * n;
    if (slope) {
      gx += amp * fade * f * GRAD[0];
      gy += amp * fade * f * GRAD[1];
      gz += amp * fade * f * GRAD[2];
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
    for (let n = 0; n < w.plateCount; n += 1) DOT[n] = ux * plates[n * 3] + uy * plates[n * 3 + 1] + uz * plates[n * 3 + 2];
    tear(w, DOT, qx, qy, qz, fp, reach, slope);
  }
  for (let n = 0; n < w.plateCount; n += 1) {
    const d = torn ? DOT[n] : ux * plates[n * 3] + uy * plates[n * 3 + 1] + uz * plates[n * 3 + 2];
    DOT[n] = d;
    if (d > d1) {
      d2 = d1;
      b = a;
      d1 = d;
      a = n;
    } else if (d > d2) {
      d2 = d;
      b = n;
    }
  }
  const edge = d1 - d2;
  let near = 0;
  for (let n = 0; n < w.plateCount; n += 1) {
    const e = d1 - DOT[n];
    if (e >= reach) continue;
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
      if (torn) tearSlope(w, a, n, DE, near * 3);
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
    tilt(w, a, ux, uy, uz, ql, near, NEAR, EDGE, DE, slope);
    height += TILT[0];
    if (slope) {
      gx += TILT[1];
      gy += TILT[2];
      gz += TILT[3];
    }
  }
  OUT[4] = torn ? seenEdge(w, a, b, slope ? overGround(edge, b, near, NEAR, DE) : edge, fp) : edge;
  OUT[5] = meetingOf(w, a, b) ? 1 : -1;
  OUT[6] = w.lift[a];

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
    if (ni <= 0) continue;
    for (let j = i + 1; j < near; j += 1) {
      const nj = 1 - smooth(0, w.rangeWidth, EDGE[j]);
      if (nj <= 0) continue;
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
      } else {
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
      RIFT.set(S, 1);
    }
    RIFT[0] = rift;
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
      if (fade <= 0) break;
      const n = nz(w.ridgeNoise, qx * fr, qy * fr, qz * fr, slope, 8 + o);
      const v = 1 - Math.abs(n);
      const ridge = v * v * weight;
      height += k * ampR * fade * ridge;
      ridges += ampR * fade * ridge;
      if (slope) {
        const dv = k * ampR * fade * weight * 2 * v * (n > 0 ? -1 : 1) * fr;
        gx += dv * GRAD[0];
        gy += dv * GRAD[1];
        gz += dv * GRAD[2];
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
    if (slope) throughWarp(w, gx, gy, gz, 0, 0, 0);
    return height;
  }

  // HILLS AND VALLEYS: derivative-damped octaves, stronger on high land than on the sea floor. Sampled at the point itself,
  // not the warped one (T2, the coordinator's look note 1): fine noise pushed about by the warp drew concentric swirls inside
  // the continents, like marble. The warp shapes the coasts and ranges only.
  const landAt = 0.5 + 2.5 * (height - w.seaPre);
  const land = Math.min(1, Math.max(0, landAt));
  // (SHATTERED WORLDS: the ground more broken the nearer a plate's edge.)
  const rough = torn ? ROUGH[0] : 1;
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
    if (fade <= 0) break;
    const n = nz(w.hillNoise, x * f + 5.2, y * f - 1.3, z * f + 8.8, true, 14 + o);
    dx += GRAD[0];
    dy += GRAD[1];
    dz += GRAD[2];
    const damp = 1 / (1 + w.erosion * (dx * dx + dy * dy + dz * dz));
    sum += amp * fade * damp * n;
    if (slope) {
      const g = kh * amp * fade * damp * f;
      hx += g * GRAD[0];
      hy += g * GRAD[1];
      hz += g * GRAD[2];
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
    gx += dr * ROUGH[1];
    gy += dr * ROUGH[2];
    gz += dr * ROUGH[3];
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
      for (let n = 0; n < 3; n += 1) C[n] *= whole;
    } else height += deep;
  }
  if (slope) throughWarp(w, gx * more, gy * more, gz * more, hx * more + (cratered ? C[0] : 0), hy * more + (cratered ? C[1] : 0), hz * more + (cratered ? C[2] : 0));
  return height;
}

/** The warp noises' gradients from the last `rawHeight` (rows: the x, y and z warps). */
const J = new Float64Array(9);
const WARP_FREQ = 1.6;

/**
 * The slope at the point from the slope at the warped point (q = p + amp w(p): dq/dp = I + amp wf dw/dp, so
 * dh/dp = (dq/dp)^T dh/dq), plus what was found at the point itself; into S.
 */
function throughWarp(w: World, gx: number, gy: number, gz: number, px: number, py: number, pz: number): void {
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
function craters(w: World, x: number, y: number, z: number, fp: number, slope: boolean): number {
  let total = 0;
  C[0] = 0;
  C[1] = 0;
  C[2] = 0;
  let s = w.craterScale;
  for (let layer = 0; layer < CRATER_LAYERS; layer += 1, s *= CRATER_STEP) {
    // The biggest crater of this size is 0.33 / s radians across its radius; shown while that spans a footprint or more.
    const fade = fadeOf(3 * s, fp * 1.4);
    if (fade <= 0 || (w.thick > 0 && s > CRATER_WORN)) break;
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
      const h0 = hash32(cx, cy, hash32(cz, layer, w.seed));
      if (h0 / 4294967296 > w.craterDensity) continue;
      const h1 = hash32(h0, 1);
      const h2 = hash32(h0, 2);
      const h3 = hash32(h0, 3);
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
      if (q >= 1.5) continue;
      // Depth in heights: deeper for bigger craters, softer on older worlds.
      const R = r / s;
      const depth = Math.min(0.85, 0.9 * Math.sqrt(R / 0.05)) * (1.15 - 0.5 * w.age) * fade * (0.6 + 0.4 * ((h3 & 255) / 255));
      const rim = depth * 0.35;
      let hq: number;
      let dq: number;
      if (q < 1) {
        hq = (rim + depth) * q * q - depth;
        dq = 2 * (rim + depth) * q;
      } else {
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
export const radiiOf = (h: number): number => h * RELIEF;

/** The footprint of one sample, in radians, for `cells` samples across `span` radians of the sphere. */
export const footprintOf = (span: number, cells: number): number => span / Math.max(1, cells);
