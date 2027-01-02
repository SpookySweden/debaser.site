/**
 * TERRAIN T2 (R1206-09, SPEC-starfield-terrain.md, "T2 THE GLOBE"): a world drawn as itself, ORBIT and ATMOSPHERE.
 *
 * Every STRIDE cells (each way) a ray from the camera onto the sphere, in true perspective (so close up the ground near the
 * limb is foreshortened as it is, not spread out: B1), turned into the planet's own frame (its axis tilt and its spin), and
 * read from the finest tile baked there (`tiles.ts`): its height, its slope and its biome. The cells between are blended
 * from their four samples, each cell's own dither choosing its tone, biome and cloud edge (the budget: one ray a cell cost
 * 7 to 110 ms a frame on SERVER). Then:
 * - LIGHT across the relief: the ground's normal from its slope (the relief made taller the farther out, so ranges read
 *   from orbit), its sun's light on it in five tones of its biome (`palette.ts`), dithered between them;
 * - SEAS that glint where the sun's reflection falls (short flat dashes of light, as the ripples turn), flat, coloured by depth;
 * - the AIR (`atmosphere.ts`): a rim against space on the sunny side, haze thickening toward the limb, a warm band where
 *   day turns to night, all from its own air table; airless worlds have a crisp edge;
 * - NIGHT: the dark side dim in its biomes' darkest tones, lava glowing, and with MAN-MADE on the lights of life along
 *   the coasts and plains (lights only, never a shape);
 * - CLOUDS from the planet's own climate grid (climate.ts, while it has one) through the same projection, ragged by a
 *   detail map of the world's own, casting their shadows toward the sun.
 * A tile arriving dissolves in from its middle over DISSOLVE (the ripple of every LOD change), so nothing pops.
 *
 * `terrainDraw` is the one call (hook H1 in sim.ts draws it in place of bandedDisc + nightTexture + groundView + cloudDisc
 * for the followed rocky world close up); everything it keeps lives in a `TerrainState` the StarState holds.
 */
import { mix, pixel, type Palette } from '../../engine';
import type { Body, Sun, SystemBodies } from '../bodies';
import { bodiesOf } from '../layers';
import type { StarSystem } from '../universe';
import { AIR_BINS, AIR_LOW, airBin, makeAir, type Air } from './atmosphere';
import { BY_SUN } from './by-sun-switch';
import { heatBySun, litBySun, whiteBySun } from './by-sun';
import { type Eclipse, shade } from './eclipse';
import { BELTS, BIOME, BIOMES, beltsOf, isSea, isSeaIce, lightsCanBe, meansOf, meansSteps } from './biome';
import { cameraBasis, makeCamera, type CameraBasis } from './camera';
import { BAYER4, groundBayer, screenBayer } from './dither';
import { heightAt } from './heights';
import { GROWN_FIRE } from './grown/fire';
import { firePast } from './grown/fire-thread';
import { hash32, makeNoise, snoise, type Noise } from './noise';
import { makeRayGrid, raycastGrid, type RayGrid } from './raycast';
import { GLOWS, LAND_COLOURS, SOFT_AT, TONES, huedPaletteOf, mixBelts, paletteOf, softNear } from './palette';
import { hueOf, shareAt } from './hue';
import { eyeSky, isEyed } from './eye';
import { STANDS } from './shattered';
import { RELIEF, makeWorld, worldSteps, type World } from './planet';
import { R8 } from './finish';
import { isIced } from './grown/frost';
import { GREENS, PATTERN_OF, SHADOW, SHADOW_FROM, SHADOW_WHOLE, fourInks, kindsOn, kindsSteps } from './read';
import { AURORA_H, AURORA_INK, COVER, SKYCOVER, airDepth, auroraAt, auroraInks, auroraUp, coverFrame, depthStrength, extOf, hiddenMask, showsThrough } from './skycover';
import { restStep, twoLit, type Rest } from './rest';
import { HIGH_AIR, HIGH_FROM, type HighAir, highAirOf, highAt, waysSteps } from './overhead';
import { ozoneOf } from './ozone';
import { aliveOf, inkStep, rockInks, type Alive } from './alive';
import { growLand } from './alive-land';
import { EVENING, SECOND_SKY, HERE as GLOWS_HERE, MOST_SUNS, SUNLIGHT, WARMTHS, sunlightAt, airFrame, evenings, alight, burning, fireRow, coreAcross, coreAt, coreBetween, coresNear, coresOver, glowAt, glowsRow, glows, lit as litSky, litNear, litRows, litSome, nearRows, litEven, over as overInk, through, warmFrame, inWarmth, warmth, type AirSun, type NetRow, type PlainSky } from './sunair';
import { CLOUD_DAY, CLOUD_DEEP, CLOUD_ONE, DOTS_UP, LEVEL_BY, ONE_DOTS, ONE_LIGHT, REACH_BY, SLOPES, STEP_BY, STEP_FINE, STILL, airInk, airLeast, airTables, cloudFrame, cloudStep, dotsFrame, oneInks, oneShare } from './one-light';
import { DUSK_FROM, type NightLight, darkFrame, darkOf, EVEN_FROM, MIDDLE, evenBy, lowBy, toneBy, toneNear, duskLand, duskSea, SIDELESS, STARLIGHT, leads, lightsThere, shadowBy, thrownBy, upBy } from './nightlight';
import { LEAN, SEA_KEEPS, SKY_HIGHS, SKY_ROUND, WAVE_LONG, WAVE_OF, leanAt, ownHue, seaInk, wavesBy } from './seaglass';
import { LIGHTS, LIT, SIDES, TWO_INK, beforeTwo, bothHigh, bothInk, bothLit, bothStrong, eyeOf, levelTone, glowWay, inTwo, levelLit, mainShare, mainSun, secondHigh, secondLit, shadedSide, skyInTwo, twoFrame, type OtherSun, type SecondSun, levelTwo, slopeTwo } from './two';
import { turnBody } from '../turns';
import { LAND } from '../../fly-the-land';
import { airOfWorld, isBurning, isDry, isMisty } from './by-cause';
import { CLIMATE_FIRST, cloudsGiven } from './climate-first';
import { isKept } from './kept';
import { GROWN as BEDS } from './grown/bedded';
import { GROWN, growFor, landAwaited } from './grown/switch';
import { strongAt } from './grown/thirst';
import { DISSOLVE, FA, MOST_LEVEL, TILE, bakeAgain, bakeSome, bakeUnseen, faceOf, facePoint, finest, landTurns, makeWorldTiles, practiceTiles, readTile, sendMore, tilesSteps, type Tile, type WorldTiles } from './tiles';

const STEPS = TILE - 1;

type Inks = { pal: Uint32Array; nightPal: Uint32Array; starPal: Uint32Array };
/** What one world keeps between frames. */
type Seen = {
  tiles: WorldTiles;
  /** Its palette and air, and what they were made from (remade when the theme or its colours change). */
  pal: Uint32Array;
  /** TERRAIN READABLE (read.ts): drawn that way. */
  read: boolean;
  /** SOFT SNOW (palette.ts): the tones at SOFT_AT from orbit, from near the ground, and how much of the near ones `pal` has now. */
  soft: { far: Uint32Array; near: Uint32Array; at: number };
  nightPal: Uint32Array;
  /** T7 LOOK: the ground by starlight, STARS tones a biome (the first the plain night ground). */
  starPal: Uint32Array;
  /** THIRST: the three again with its bands as strong as each of BAND_STEPS steps has them, those that were asked for (`bandInks`); of which `pal`, at which softness of its snow. */
  bands?: { of: Uint32Array; soft: number; at: (Inks | undefined)[] };
  air: Air;
  made: string;
  /** Its clouds' detail map (DETAIL_W x DETAIL_H round the sphere, 0 to 1). */
  detail: Float32Array;
  /** TERRAIN READABLE: its weather between the climate's last step and the one before (`flowOf`). */
  flow?: Flow;
  /** How many rows of it are made. */
  detailed: number;
};

export type TerrainState = {
  /** How far what grows on a planet has come up by now (`alive.ts`); unset: all of it. */
  alive?: Alive;
  seen: Map<string, Seen>;
  /** The universe's bodies (bodies.ts), made the first time a world is asked for. */
  bodies: SystemBodies[] | null;
  worlds: Map<string, World | null>;
  frame: number;
  /** T5: bake a world's rivers in one go on arrival (the checks and the print script); off, they come in slices. */
  riversAtOnce?: boolean;
  /** T7 SPEED: the view at rest, its samples taken a share a frame (rest.ts). */
  rest?: Rest;
  /**
   * T7 SPEED: make a world met for the first time a slice a frame (`terrainWorld` says null till it is made). Unset: in a
   * browser, where a sky is being watched; the checks and the print script get theirs at once.
   */
  sliced?: boolean;
  /** Motion off: every picture stands alone, so a world is made, and its tiles and rivers baked, before it is shown (`terrainDraw`). */
  whole?: boolean;
  /** ...the one being made, and those made whose tiles no frame has drawn yet. */
  /** SOFT LANDING: the clouds' detail map of a world made a slice a frame, made with it (all of it in the first picture was 25 ms). */
  madeDetail?: Map<string, Float32Array>;
  making?: { key: string; steps: Generator<undefined, World | null>; at: number; /** Made, and waiting for its grown land (`landAwaited`) since then. */ waits?: { world: World; since: number } };
  made?: Map<string, WorldTiles>;
  /** T5: draw no rivers or lakes (the checks that hold the sea and land to planet.ts's). */
  riversOff?: boolean;
  /**
   * TURNS T5 (EDIT, live): a turning seen changed and when (resting till RETURN_REST), the climate being made again for one,
   * each world as the universe made it (for RESET), and the clock (milliseconds) the rest is measured by (the checks' own).
   */
  turning?: Map<string, { spin: number; axis: number; at: number }>;
  retune?: { key: string; steps: Generator<undefined, void> };
  firstWorlds?: Map<string, World>;
  timeNow?: () => number;
  /**
   * BODY EDITOR (caches): what each world was made from (its body's kind, air, size and distance out, its sun's heat), and a
   * look seen changed and when (resting till RETURN_REST, as a turning does), so an EDIT on the rails makes its ground again.
   */
  madeFrom?: Map<string, MadeFrom>;
  relook?: Map<string, MadeFrom & { at: number }>;
  /** WORLDS LET GO (`let-go.ts`): the planets followed, the last one last; the worlds whose ground went; those of them that were edited, as they were; and the world whose colour is being learnt (`own-ink.ts`). */
  followed?: Set<string>;
  gone?: Set<string>;
  aside?: Map<string, World>;
  learns?: string;
};

/** What a world's ground is made from that EDIT can change on the rails (its turning aside: TURNS T5's `turned`). */
type MadeFrom = { kind: Body['kind']; air: number; radius: number; starDistance: number; heat: number };
const madeFromOf = (body: Body, sun: Pick<Sun, 'heat'> | undefined): MadeFrom => ({ kind: body.kind, air: body.air, radius: body.radius, starDistance: body.starDistance, heat: sun?.heat ?? 0 });
const sameMade = (a: MadeFrom, b: MadeFrom): boolean => a.kind === b.kind && a.air === b.air && a.radius === b.radius && a.starDistance === b.starDistance && a.heat === b.heat;

export function makeTerrainState(): TerrainState {
  return { seen: new Map(), bodies: null, worlds: new Map(), frame: 0 };
}

/**
 * The world for a system's planet (or one of its moons), made once and kept: null for the bodies the terrain does not draw
 * (gas giants and anomalies keep DESCENT's look until T8).
 */
export function terrainWorld(ts: TerrainState, systems: readonly StarSystem[], system: number, planet: number, moon = -1): World | null {
  const key = `${system}:${planet}:${moon}`;
  const known = ts.worlds.get(key);
  if (known !== undefined) {
    if (moon !== -1) return known;
    if (relooked(ts, key, known, systems, system, planet)) return terrainWorld(ts, systems, system, planet, moon);
    return known === null ? null : turned(ts, key, known, systems, system, planet);
  }
  if ((ts.sliced ?? IN_BROWSER) && ts.whole !== true && ts.riversAtOnce !== true && ts.riversOff !== true) return madeSome(ts, key, systems, system, planet, moon);
  // (The sky's own body list, the one EDIT writes on the rails: `layers.ts`, `edits.ts`.)
  if (ts.bodies === null) ts.bodies = bodiesOf(systems);
  const sys = ts.bodies[system];
  const body = sys?.bodies.find((b) => b.planet === planet && b.moon === moon);
  const kept = asideOf(ts, key, body, sys?.suns[0]);
  if (kept !== undefined) {
    for (const _ of backSteps(ts, key, kept));
    ts.worlds.set(key, kept);
    return kept;
  }
  if (body !== undefined) (ts.madeFrom ??= new Map()).set(key, madeFromOf(body, sys.suns[0]));
  const world = body === undefined || body.kind === 'gas' || body.kind === 'anomaly' ? null : makeWorld(body, sys.suns[0]);
  ts.worlds.set(key, world);
  return world;
}

/**
 * BODY EDITOR (caches): whether planet `planet`'s world was let go because an EDIT on the rails changed what its ground is
 * made from (a world's TYPE, AIR, SIZE, its DISTANCE out, its sun's SURFACE): once that has rested RETURN_REST, the world, its
 * tiles and its kept first world are dropped, and the caller makes it again from the body as it is now (a slice a frame in a
 * browser; a gas giant made rock gets ground, a rock made gas loses it). Unchanged (a turning alone, or a RESET back to as
 * made), nothing is let go and TURNS T5's `turned` carries on as before.
 */
function relooked(ts: TerrainState, key: string, w: World | null, systems: readonly StarSystem[], system: number, planet: number): boolean {
  const was = ts.madeFrom?.get(key);
  const sys = (ts.bodies ?? bodiesOf(systems))[system];
  const body = sys?.bodies.find((b) => b.planet === planet && b.moon === -1);
  if (was === undefined || body === undefined) return false;
  const now = madeFromOf(body, sys.suns[0]);
  const waiting = ts.relook?.get(key);
  if (sameMade(now, was)) {
    if (waiting !== undefined) ts.relook?.delete(key);
    return false;
  }
  const at = (ts.timeNow ?? now0)();
  if (waiting === undefined || !sameMade(now, waiting)) {
    (ts.relook ??= new Map()).set(key, { ...now, at });
    return false;
  }
  if (at - waiting.at < RETURN_REST) return false;
  ts.relook?.delete(key);
  ts.worlds.delete(key);
  ts.madeFrom?.delete(key);
  ts.firstWorlds?.delete(key);
  ts.turning?.delete(key);
  if (ts.retune?.key === key) ts.retune = undefined;
  if (w !== null) {
    ts.seen.delete(w.key);
    ts.made?.delete(w.key);
  }
  return true;
}

/** TURNS T5 (EDIT, live): how long a world's turning must rest after its last change before its climate is made again (ms). */
export const RETURN_REST = 500;

/**
 * TURNS T5: the world as its turning now is. EDIT's SPIN and AXIS write the live body (turns.ts `setTurning`); the picture
 * leans and turns with it at once (T1's frame), and once it has rested RETURN_REST its climate and biomes are made again
 * (`retuned`, in the baker's slices: terrainDraw's `turnSome`), so the ice caps and wind belts move to suit. Until then,
 * and while that runs, the world it had.
 */
function turned(ts: TerrainState, key: string, w: World, systems: readonly StarSystem[], system: number, planet: number): World {
  const body = turnBody(systems, system, planet);
  if (body === undefined) return w;
  const waiting = ts.turning?.get(key);
  // (EYE WORLDS: set turning at the very rate of its year, its eye is still no longer held to its sun.)
  if (body.spin === w.spin && body.axis === w.axis && (w.kind !== 'eye' || (body.locked === true) === isEyed(w))) {
    // (A drag that came back where it started.)
    if (waiting !== undefined) ts.turning?.delete(key);
    return w;
  }
  const at = (ts.timeNow ?? now0)();
  if (waiting === undefined || waiting.spin !== body.spin || waiting.axis !== body.axis) {
    (ts.turning ??= new Map()).set(key, { spin: body.spin, axis: body.axis, at });
    return w;
  }
  if (at - waiting.at < RETURN_REST || ts.retune !== undefined) return w;
  ts.turning?.delete(key);
  ts.retune = { key, steps: retuned(ts, key, w, body.spin, body.axis, body.locked === true) };
  return w;
}

/**
 * ...its climate means made for the new turning, a few rows a slice (biome.ts), then the world swapped in and every tile
 * baked so far baked again in bakeSome's slices (keeping when it was born: the ice and green move, the ground stays).
 * Back to the turning it was made with (RESET), it is that very world again, its means kept: back to the bit.
 */
function* retuned(ts: TerrainState, key: string, w: World, spin: number, axis: number, locked: boolean): Generator<undefined, void> {
  const made = (ts.firstWorlds ??= new Map()).get(key) ?? w;
  ts.firstWorlds.set(key, made);
  // (EYE WORLDS: one set turning by hand has no eye: belts and poles, on the same land, till RESET.)
  const first = made.kind === 'eye' && locked !== isEyed(made) ? { ...made, locked } : made;
  const next = first.spin === spin && first.axis === axis ? first : { ...first, spin, axis };
  // (The same ground: its first climate's heights, so no slice measures them again.)
  yield* meansSteps(next, next === made ? undefined : meansOf(made).height);
  // (And its kinds of ground, which its climate has moved.)
  yield* kindsSteps(next);
  ts.worlds.set(key, next);
  for (const wt of [ts.seen.get(next.key)?.tiles, ts.made?.get(next.key)]) {
    if (wt === undefined) continue;
    wt.world = next;
    bakeAgain(wt);
  }
}

/** TURNS T5: a frame's share of the re-made climate, at most `ms` (the baker's slice). Returns the milliseconds spent. */
function turnSome(ts: TerrainState, ms: number, now: () => number): number {
  if (ts.retune === undefined) return 0;
  const from = now();
  do {
    if (ts.retune.steps.next().done === true) {
      ts.retune = undefined;
      break;
    }
  } while (now() - from < ms);
  return now() - from;
}

/** T7 SPEED: a frame's share of making a new world (milliseconds), and how soon it may be asked for another. */
const MAKE_MS = 4;
const MAKE_GAP = 10;
const IN_BROWSER = 'WorkerGlobalScope' in globalThis || 'document' in globalThis;

/**
 * T7 SPEED: the world for `key` made a slice a frame, null until it is whole. All of it in the frame it was first drawn
 * was one frame of 90 to 120 ms on the gaming PC: meanwhile (a fifth of a second) the planet keeps the look it had.
 */
function madeSome(ts: TerrainState, key: string, systems: readonly StarSystem[], system: number, planet: number, moon: number): World | null {
  const from = now0();
  if (ts.making?.key !== key) ts.making = { key, steps: newWorld(ts, systems, system, planet, moon), at: -Infinity };
  // (Asked more than once a frame: one share of it each frame.)
  if (from - ts.making.at < MAKE_GAP) return null;
  const { waits } = ts.making;
  if (waits !== undefined) {
    ts.making.at = from;
    const tiles = ts.made?.get(waits.world.key);
    if (tiles !== undefined && (landAwaited(waits.world, tiles, waits.since, from) || (GROWN.rain && bakeUnseen(tiles)))) return null;
    ts.worlds.set(key, waits.world);
    ts.making = undefined;
    return waits.world;
  }
  do {
    const step = ts.making.steps.next();
    if (step.done === true) {
      // (LAND GROWN BY RAIN: whatever is drawn of a world is of one land.)
      if (GROWN.rain && step.value !== null) {
        ts.making.waits = { world: step.value, since: from };
        ts.making.at = now0();
        return null;
      }
      ts.worlds.set(key, step.value);
      ts.making = undefined;
      return step.value;
    }
  } while (now0() - from < MAKE_MS);
  ts.making.at = now0();
  return null;
}

function* newWorld(ts: TerrainState, systems: readonly StarSystem[], system: number, planet: number, moon: number): Generator<undefined, World | null> {
  if (ts.bodies === null) {
    ts.bodies = bodiesOf(systems);
    yield;
  }
  const sys = ts.bodies[system];
  const body = sys?.bodies.find((b) => b.planet === planet && b.moon === moon);
  const kept = asideOf(ts, `${system}:${planet}:${moon}`, body, sys?.suns[0]);
  if (kept !== undefined) return yield* backSteps(ts, `${system}:${planet}:${moon}`, kept);
  if (body !== undefined) (ts.madeFrom ??= new Map()).set(`${system}:${planet}:${moon}`, madeFromOf(body, sys.suns[0]));
  if (body === undefined || body.kind === 'gas' || body.kind === 'anomaly') return null;
  return yield* dressSteps(ts, yield* worldSteps(body, sys.suns[0]));
}
/** WORLDS LET GO: an edited world that was put aside when its ground went (`let-go.ts`); none if its body has been made another since. */
function asideOf(ts: TerrainState, key: string, body: Body | undefined, sun: Pick<Sun, 'heat'> | undefined): World | undefined {
  const kept = ts.aside?.get(key);
  const was = ts.madeFrom?.get(key);
  if (kept !== undefined && was !== undefined && body !== undefined && sameMade(madeFromOf(body, sun), was)) return kept;
  if (kept !== undefined) {
    ts.aside?.delete(key);
    ts.firstWorlds?.delete(key);
    ts.turning?.delete(key);
  }
  return undefined;
}
/** ...its ground made again as it came to be: its rivers and its clouds those of the world before the edit, its tiles baked for it as it is now (`retuned`). */
function* backSteps(ts: TerrainState, key: string, kept: World): Generator<undefined, World> {
  yield* dressSteps(ts, ts.firstWorlds?.get(key) ?? kept);
  const wt = ts.made?.get(kept.key);
  if (wt !== undefined) {
    wt.world = kept;
    bakeAgain(wt);
  }
  return kept;
}
/** A world as it was worked out, and all that its first picture needs: its inks' ground, its ground's first tiles, its clouds. */
export function* dressSteps(ts: TerrainState, world: World): Generator<undefined, World> {
  yield* meansSteps(world);
  // (What its ground is, for its inks and for how much of it lives (`ozone.ts`); and the sun's ways through the air over it (`overhead.ts`): both before anybody stands under its evening.)
  yield* kindsSteps(world);
  yield;
  if (world.thick > 0) yield* waysSteps();
  yield;
  const tiles = yield* tilesSteps(world);
  (ts.made ??= new Map()).set(world.key, tiles);
  yield;
  const clouds = new Float32Array(DETAIL_ROOM);
  for (let j = 0; j < DETAIL_H; j += DETAIL_SLICE) {
    detailRows(world, clouds, j, j + DETAIL_SLICE);
    yield;
  }
  (ts.madeDetail ??= new Map()).set(world.key, clouds);
  return world;
}

export type Weather = { cloud: Float32Array; storm: Float32Array; rows: number; cols: number; sunAt: number; /** CLIMATE FIRST: its one great storm (`../climate.ts` `eyeAt`): its latitude and its longitude on the grid, its width, the way it winds. */ eye?: { north: number; lon: number; wide: number; way: number } };

/**
 * TERRAIN READABLE: the climate moves in steps (climate.ts CLIMATE_DT: ten a second, fewer near the ground where time is slow), and over their even drift the
 * clouds gave a small jolt at each. Between two steps they go evenly from the one to the next, one step behind it. By the air's
 * own clock (`GlobeView.airClock`), whichever way it runs, and standing when it stands: `air` is that at the frame before, `last` how far it has gone in all, back or forth;
 * `long`: how long the step before took, which is how long this one is given.
 */
type Flow = { from: Weather; to: Weather; at: number; last: number; air: number; long: number; shown: Weather; /** The step `shown` is wholly at. */ whole?: Weather };
const FLOW = 0.1;
const FLOW_MOST = 2;
const sameWeather = (a: Weather, b: Weather): boolean => {
  if (a.sunAt !== b.sunAt) return false;
  for (let n = 0; n < a.cloud.length; n += 1) if (a.cloud[n] !== b.cloud[n] || a.storm[n] !== b.storm[n]) return false;
  return true;
};
const copyOf = (g: Weather): Weather => ({ ...g, cloud: g.cloud.slice(), storm: g.storm.slice() });
function flowOf(seen: { flow?: Flow }, g: Weather, air: number): Weather {
  const f = seen.flow;
  const gone = f === undefined ? 0 : Math.abs(air - f.air);
  // (Standing, the air's clock still trembles by some 1e-13: it is one sum less another, and both go on.)
  const stands = gone < 1e-9;
  // (First seen, or not looked at for a while: as it is. And while the clock stands: weather changed then, by an edit, would never come in.)
  if (f === undefined || gone > 1 || (stands && !sameWeather(f.to, g)) || f.to.cloud.length !== g.cloud.length) {
    const first = copyOf(g);
    seen.flow = { from: first, to: first, at: 0, last: 0, air, long: FLOW, shown: copyOf(g) };
    return first;
  }
  const clock = f.last + gone;
  f.air = air;
  if (!sameWeather(f.to, g)) {
    f.from = copyOf(f.shown);
    f.to = copyOf(g);
    // (Under way from the frame before, so weather that is new every frame moves every frame.)
    f.long = Math.max(1e-6, Math.min(FLOW_MOST, Math.max(clock - f.last, f.last - f.at)));
    f.at = f.last;
  }
  f.last = clock;
  f.shown.eye = g.eye;
  const t = Math.min(1, (clock - f.at) / f.long);
  const { from, to, shown } = f;
  if (t === 1 && f.whole === to) return shown;
  f.whole = t === 1 ? to : undefined;
  for (let n = 0; n < shown.cloud.length; n += 1) {
    shown.cloud[n] = from.cloud[n] + (to.cloud[n] - from.cloud[n]) * t;
    shown.storm[n] = from.storm[n] + (to.storm[n] - from.storm[n]) * t;
  }
  // (Its sun's place is an angle: the short way round.)
  const round = Math.PI * 2;
  const by = to.sunAt - from.sunAt;
  shown.sunAt = from.sunAt + (by - Math.round(by / round) * round) * t;
  return shown;
}

export type GlobeView = {
  /** The disc on the screen (cells), as bandedDisc takes it. */
  cx: number;
  cy: number;
  r: number;
  /** The camera's distance from the planet's middle, in radii (Infinity: far, drawn flat-on). */
  away: number;
  /** Toward its sun, in the frame facing the planet (x right, y down, z away from the camera), as bandedDisc takes it. */
  lx: number;
  ly: number;
  lz: number;
  /** Its turn about its axis (radians) and how far the axis leans across the screen. */
  spin: number;
  tilt: number;
  /** TURNS (turns.ts): the facing frame to the planet's own, made from its true axis and turning; in place of `spin` and `tilt`. */
  frame?: ArrayLike<number>;
  /** Its own colour (as the sky draws it) and its sun's. */
  colour: number;
  sun: number;
  /** How hot that sun is as it is now, 0 red to 1 blue (by-sun.ts `heatShown`; null: its colour is not its heat's, a chosen set's or a layer's); not given: as the world was made under. */
  sunHeat?: number | null;
  /** Its air's shell, a share of its radius (closeup.ts airOf; 0 none). */
  airHeight: number;
  /** How far its galaxy's age has come, 0 to 1 (none: grown up): how long there has been life on it, as far as anybody knows (`ozone.ts`). */
  lived?: number;
  palette: Palette;
  /** Its ground's inks already made (`seeing/looking.ts` `groundInks`: HEAT, by how warm each kind stands), by day; its night gives `NIGHT_WARM` of them. None: mixed from the dyes. */
  inks?: Uint32Array;
  clock: number;
  /** The clock its clouds drift by, its sea glitters by and its polar lights wave by (`../state.ts` airClock: OMEGA's stands when its time does); not given: `clock`. */
  airClock?: number;
  manmade: boolean;
  weather: Weather | null;
  /**
   * ROUND EIGHT's step-down for a slow machine (the sky's governor, skydial.ts `GROUND_GOVERN`; read only where `R8.step` is on and the world is
   * round eight's): 0 the cell-by-cell ground from 0.045 radii up (as judged), 1 only from today's 0.0095 (saves about 2.5 ms a frame at
   * 1.01 on the gaming PC), 2 no cell-by-cell ground (saves about 3 ms at 1.01, 1.004 and the valley). Draw only: the tiles are unchanged.
   */
  crispStep?: number;
  /** T4b: false draws no valley fog (a switch for a settings sheet; the checks compare frames with and without). */
  fog?: boolean;
  /**
   * T3d: drawn through a camera instead of as a disc seen from straight out: the camera's basis in the planet's frame
   * (camera.ts cameraBasis: where it is, right, down, ahead) and half the screen's height as an angle. With a camera,
   * (cx, cy) is the screen's middle and r half its height in cells; `away` is not read (the camera says where it is).
   */
  camera?: CameraBasis;
  fovHalf?: number;
  /** GRAND part 6: its own sun's disc on the screen (cells), already drawn: it shows through the air by day. */
  sunDisc?: { x: number; y: number; r: number };
  /** A TRUE ECLIPSE (eclipse.ts): its suns and what stands before them, where any shadow falls on this world now; none: no shadow does. */
  eclipse?: Eclipse;
  /** SECOND SUNS: its other sun (`two.ts`): its light, and where it and any other stand in the picture, already drawn. None: a world of one sun. */
  second?: SecondSun;
  /** SECOND SUNS 4: what lights its night: its moons and whatever else is bright there, each where it is, up or not (`nightlight.ts`). */
  nightLights?: readonly NightLight[];
  /** GRAND part 6: what its night ground is lit by close in (none given: the night sky's blue). The same for a world always. */
  nightLight?: number;
  /** And where that hangs: the way to it, in the frame `lx` is in. The night's slopes facing it catch its colour. */
  nightFrom?: { x: number; y: number; z: number };
  /** The tile baking's share of this frame (milliseconds; default BAKE_MS) and the clock it is measured with. */
  bakeMs?: number;
  now?: () => number;
};

/** T7 LOOK: the night ground's tones close in. */
const STARS = 3;
/** How much of the day's glow the night ground gives where it is seen by its own warmth (`inks`). */
const NIGHT_WARM = 0.6;
/**
 * GRAND part 6: the same lit by a galaxy's heart: how much of the ground's own colour each tone is, how much of the heart's,
 * and how strongly a slope toward it takes the bright one and a slope away the dark.
 */
const HEART_OWN = [0.17, 0.36, 0.6];
const HEART_LENT = [0.03, 0.24, 0.55];
const HEART_RELIEF = 24;

/** ...which grow in through the camera from this far out (radii from the middle) to this. */
const STAR_FROM = 1.16;
const STAR_FULL = 1.08;

/** A frame's baking at most (SPEC "Budget": slices of at most 1.5 ms). */
export const BAKE_MS = 1.5;
/** The relief made this much taller from orbit (so ranges read), down to none at the ground. */
const RELIEF_FAR = 14;
const RELIEF_NEAR = 5; /* REAL E2 */
// ROUND EIGHT (finish.ts, behind its switch): from far out the relief twice as tall (its ground has lower ridges).
const RELIEF_FAR_EIGHT = 28;
/** How much more the relief's slopes turn the light than the sphere's curve does. */
export const RELIEF_SHADE = 1.8;
/** The clouds' detail map. */
const DETAIL_W = 512;
const DETAIL_H = 256;
/** ...and one number after it: 1 where its clouds lie by the winds (CLIMATE FIRST), so whoever reads the map (`cloudOver`, the one door) reads it by its law. */
const DETAIL_ROOM = DETAIL_W * DETAIL_H + 1;

/** `near`: the camera is inside round eight's wide cell-by-cell band (what a step-down of the ground would save is being spent): the sky's governor counts the ground's frames only then. */
export type DrawStats = { cells: number; baked: number; tiles: number; wanted: number; deepest: number; near: boolean };

const now0 = (): number => (typeof performance !== 'undefined' ? performance.now() : Date.now());

export function detailOf(w: World): Float32Array {
  const out = new Float32Array(DETAIL_ROOM);
  detailRows(w, out, 0, DETAIL_H);
  return out;
}
/** T7 SPEED: ...its rows from `from` to `to`: on a big screen a share a frame (a world's first frame was a long one). */
const DETAIL_SHARES = 16;
/** ...and rows of it at a time while its world is made. */
const DETAIL_SLICE = 8;
function detailRows(w: World, out: Float32Array, from: number, to: number): void {
  const n = makeNoise(hash32(w.seed, 77));
  if (CLIMATE_FIRST.winds && w.thick > 0 && !isEyed(w) && !isKept(w.key)) return windRows(w, n, out, from, to);
  for (let j = from; j < to; j += 1) {
    const lat = (0.5 - (j + 0.5) / DETAIL_H) * Math.PI;
    const c = Math.cos(lat);
    const s = Math.sin(lat);
    for (let i = 0; i < DETAIL_W; i += 1) {
      const lon = ((i + 0.5) / DETAIL_W) * Math.PI * 2;
      const x = c * Math.cos(lon);
      const z = c * Math.sin(lon);
      let v = 0;
      let amp = 0.5;
      let f = 5;
      for (let o = 0; o < 4; o += 1) {
        v += amp * snoise(n, x * f, s * f, z * f);
        amp *= 0.5;
        f *= 2.1;
      }
      out[j * DETAIL_W + i] = Math.min(1, Math.max(0, 0.5 + v));
    }
  }
}

/**
 * CLIMATE FIRST, THE WINDS: the same noise, asked where that air was some hours before. Air goes round with the wind of its latitude, west and east by turns (`biome.ts` `beltsOf`, `beltWind`), fastest in the
 * middle of a belt, so what was a patch is drawn out: to streaks and commas where the wind changes from one latitude to the next, least where it doesn't. A little thicker where the air rises (the equator,
 * between the second and third belt), thinner where it sinks. And the patches are as large as the turning makes them (Rhines 1975: many belts, small weather; few belts, great weather).
 */
const WIND_FAR = 0.25;
/**
 * THE LEAN, by the world's turning (Coriolis). Air on its way to the equator falls behind the ground there, air on its way to a pole runs ahead of it: so north of the equator every streak lies from the south-west to the north-east,
 * south of it from the north-west to the south-east, and on a world that turns the other way both the other way round. The more so the faster it turns and the farther from the equator (nothing is turned aside on it); a slow
 * world's weather is hardly drawn out at all. `LEANS`: how far east a streak runs for each step north, at the most.
 */
const LEANS = 2.2;
const LEAN_ROWS = 128;
const LEANT = new Float64Array(LEAN_ROWS + 2);
function leanRows(belts: number, spin: number): void {
  const turning = Math.min(1, Math.sqrt(Math.abs(spin) / 0.12)) * (spin < 0 ? -1 : 1);
  let sum = 0;
  for (let n = 0; n <= LEAN_ROWS + 1; n += 1) {
    LEANT[n] = sum;
    const lat = ((n + 0.5) / LEAN_ROWS) * 0.5 * Math.PI;
    // (Hardest in the middle of a belt, where its wind is; and none round the pole itself, where all ways are south.)
    const wind = (0.55 + 0.45 * Math.abs(Math.sin(lat * 2 * belts))) * (belts > 1 ? Math.min(1, Math.max(0, ((lat * 2 * belts) / Math.PI - 0.1) * 4)) : 1);
    const pole = Math.min(1, Math.max(0, (1.45 - lat) / 0.35));
    sum -= (LEANS * turning * Math.min(1, lat / 0.22) * wind * pole * (0.5 * Math.PI)) / LEAN_ROWS / Math.max(0.3, Math.cos(lat));
  }
}
/** Where belts part the air comes down and dries: a clear lane, so much under the rest. */
const PARTED = 0.08;
const PATCHES_A_BELT = 1.5;
const RISING = 0.1;
/** How much each finer patch has of the one before. */
const SMALLER = 0.5;
const SWINGS = 1.2;
const SWING = 0.28;
const WAVE_ASKED = 16;
const waveAt = (n: Noise, c: number, s: number, at: number): [number, number] => {
  const [ax, az] = [c * Math.cos(at), c * Math.sin(at)];
  return [snoise(n, ax * SWINGS + 7.3, s * SWINGS - 2.9, az * SWINGS + 4.1), snoise(n, ax * 1.3 - 5.7, s * 1.3 + 8.8, az * 1.3 + 1.6)];
};
/**
 * FOUR MAKERS OF CLOUD, each in its place, by its cause (one shear for each latitude alone drew every cloud of half a ball the same way):
 * 1. ON THE LINE, where air rises: HEAPS, round, of many sizes, in clusters. Nothing turns the air aside there, so nothing is drawn out.
 * 2. WHERE IT SINKS: next to nothing; thin small flecks in rows (only where the weather still finds water: over sea).
 * 3. IN THE MIDDLE LATITUDES: LOWS, three to seven round each half. Each is a whirl that winds the noise about itself; from it one long thin tail trails toward the line, behind the way it goes, and behind that lies a bay of
 *    clear dry air. No two alike in size, slant or length.
 * 4. The one great storm: `cloudOver`.
 */
const HEAPED = [0.16, 0.46] as const;
const HEAPS = [0.8, 0.45] as const;
const FLECKS = 0.55;
const CARRIED = 2;
const LOW_WINDS = 4.4;
const LOW_HEAD = 0.75;
const TAIL = 1.7;
const BAY = 0.7;
/** (`wet`: how much water it finds to make its cloud of, 0 to 1. It carries that along: its tail is cloud also where the belts are dry.) */
type Low = { wet: number; lat: number; lon: number; wide: number; way: number; slant: number; bend: number; long: number; thin: number; reach: number };
/** A world's lows, as its clouds' map has them: none on one whose winds have but one belt (a slow world), nor on the line. */
export function lowsOf(w: Pick<World, 'seed' | 'spin' | 'first' | 'water'>): Low[] {
  const belts = beltsOf(Math.abs(w.spin));
  if (belts < 2) return [];
  const many = Math.min(7, Math.max(3, 1 + belts));
  const at = Math.min(0.98, Math.PI / belts);
  const lows: Low[] = [];
  const wet = Math.min(1, w.first === undefined ? w.water : 0.9 * cloudsGiven(w.first));
  if (wet < 0.12) return lows;
  for (const half of [1, -1]) {
    for (let k = 0; k < many; k += 1) {
      const u = (n: number): number => hash32(w.seed, half + 7, k * 10 + n) / 4294967296;
      const wide = 0.15 + 0.2 * u(0) * u(1) + 0.07 * u(2);
      const long = 0.28 + 0.4 * u(3);
      const slant = 0.35 + 1.5 * u(4);
      const bend = -0.6 + 2.4 * u(5);
      lows.push({ wet: wet * (0.75 + 0.25 * u(9)), lat: half * (at + 0.02 - 0.24 * u(6)), lon: ((k + 0.72 * (u(7) - 0.5)) / many + (half > 0 ? 0.13 : 0.41)) * Math.PI * 2, wide, way: half * (w.spin < 0 ? -1 : 1), slant, bend, long, thin: 0.024 + 0.022 * u(8), reach: Math.max(wide, long * slant + Math.abs(bend) * long * long + 0.3) });
    }
  }
  return lows;
}
/** What the lows make of a place (`up`, `lon`: its own): how far the noise is asked beside it, and how much more cloud there is. */
const LOW = new Float64Array(3);
function lowAt(lows: readonly Low[], many: number, spin: number, lat: number, c: number, lon: number): void {
  LOW[0] = lat;
  LOW[1] = lon;
  LOW[2] = 0;
  for (let k = 0; k < many; k += 1) {
    const l = NEAR_LOWS[k];
    let across = lon - l.lon;
    across = (across - Math.round(across / (Math.PI * 2)) * Math.PI * 2) * c;
    if (across > l.reach || across < -l.reach) continue;
    const up = lat - l.lat;
    const far = Math.sqrt(up * up + across * across) / l.wide;
    if (far < 1) {
      const by = 1 - far;
      const wound = l.way * LOW_WINDS * by * by;
      const [cs, sn] = [Math.cos(wound), Math.sin(wound)];
      LOW[0] = l.lat + up * cs - across * sn;
      LOW[1] = lon + (up * sn + across * cs - across) / Math.max(0.3, c);
      // (One arm and a half: thick on the pole's side, thin where the dry air is drawn in.)
      LOW[2] += l.wet * LOW_HEAD * Math.min(1, by * 3) * (0.35 + Math.cos(Math.atan2(up, across) + l.way * 2.6 * Math.log(far + 0.02) - l.way * 0.9));
    }
    // Its tail, from its middle toward the line, behind the way it goes.
    const down = l.lat > 0 ? -up : up;
    if (down < 0.25 * l.wide || down > l.long) continue;
    const along = down / l.long;
    const aside = (spin < 0 ? -1 : 1) * across + down * (l.slant + l.bend * down);
    const ends = Math.min(1, (down - 0.25 * l.wide) * 14) * (1 - along) * (1 - along * along * 0.4);
    const t = aside / (l.thin * (1.5 - along));
    if (t > -9 && t < 3) LOW[2] += l.wet * TAIL * ends * Math.exp(-t * t);
    if (aside < 0 && aside > -0.26) LOW[2] -= BAY * Math.sqrt(ends) * Math.min(1, -t * 0.4) * (1 + aside / 0.26);
  }
}
const NEAR_LOWS: Low[] = [];
/** A cosine out of a table (right to a millionth): a map asks some half a million of them. */
const COSINES = 4096;
const COSINE = Float64Array.from({ length: COSINES + 1 }, (_, n) => Math.cos((n / COSINES) * Math.PI * 2));
const cosine = (a: number): number => {
  const t = (a / (Math.PI * 2)) * COSINES;
  const k = Math.floor(t);
  const n = k & (COSINES - 1);
  return COSINE[n] + (COSINE[n + 1] - COSINE[n]) * (t - k);
};
function windRows(w: World, n: Noise, out: Float32Array, from: number, to: number): void {
  const belts = beltsOf(Math.abs(w.spin));
  const first = PATCHES_A_BELT * belts;
  const octaves = first < 4 ? 5 : 4;
  leanRows(belts, w.spin);
  const lows = lowsOf(w);
  for (let j = from; j < to; j += 1) {
    const lat = (0.5 - (j + 0.5) / DETAIL_H) * Math.PI;
    NEAR_LOWS.length = 0;
    for (const l of lows) if (l.lat * lat > 0 && Math.abs(lat) < Math.abs(l.lat) + l.wide && Math.abs(lat) > Math.abs(l.lat) - Math.max(l.wide, l.long)) NEAR_LOWS.push(l);
    const c = Math.cos(lat);
    const s = Math.sin(lat);
    const slow = Math.sqrt(c);
    // (Toward the poles the map's cells lie closer and closer on the ground: there every second is asked, or every fourth, and the others stand evenly between. No coarser than on the line.)
    const every = c < 0.25 ? 4 : c < 0.5 ? 2 : 1;
    let [swing, gust, swings, gusts] = [0, 0, 0, 0];
    for (let i = 0; i < DETAIL_W; i += 1) {
      const at = ((i + 0.5) / DETAIL_W) * Math.PI * 2;
      // (No wind follows its latitude like a rail: it swings north and south as it goes round, by its own long waves, and is stronger here than there.)
      // (Waves so long that they are asked for once in sixteen places, and go evenly between.)
      if ((i & (WAVE_ASKED - 1)) === 0) {
        if (i === 0) [swing, gust] = waveAt(n, c, s, at);
        const [nextSwing, nextGust] = waveAt(n, c, s, at + (WAVE_ASKED / DETAIL_W) * Math.PI * 2);
        swings = (nextSwing - swing) / WAVE_ASKED;
        gusts = (nextGust - gust) / WAVE_ASKED;
      } else {
        swing += swings;
        gust += gusts;
      }
      if ((i & (every - 1)) !== 0) continue;
      const belt = (Math.abs(lat) * 2 * belts) / Math.PI + SWING * swing;
      // (West in the first belt, east in the second: nought where one ends; and slower the nearer the pole, as the way round grows short.)
      const up = cosine(belt * Math.PI);
      const parts = belts > 1 && up < -0.5 ? (-0.5 - up) * 2 : 0;
      let v = RISING * (up * (belts > 1 ? 1 : 0.5) - 0.1) - PARTED * parts * parts * (0.8 + 0.4 * gust);
      // (How much of the line's own there is here: all of it, none, or some of both.)
      const line = belts < 2 ? 0 : belt <= HEAPED[0] ? 1 : belt >= HEAPED[1] ? 0 : (HEAPED[1] - belt) / (HEAPED[1] - HEAPED[0]);
      if (line > 0) {
        // Heaps: their clusters, then round ones of three sizes, each the top of its noise.
        const [x, z] = [c * cosine(at), c * cosine(at - 0.5 * Math.PI)];
        let heap = 0.5 * snoise(n, x * 3.1 + 4.4, s * 4.2, z * 3.1) + 0.2 * swing;
        const [a, b] = [snoise(n, x * 6.2, s * 6.2 + 3.3, z * 6.2), snoise(n, x * 13 - 6.1, s * 13, z * 13)];
        heap += HEAPS[0] * a + HEAPS[1] * (b > 0 ? b * b : 0) - 0.02;
        v += line * heap;
      }
      if (line < 1) {
        lowAt(NEAR_LOWS, NEAR_LOWS.length, w.spin, lat, c, at);
        const [asked, lonAsked, more] = [LOW[0], LOW[1], LOW[2]];
        const row = Math.min(LEAN_ROWS, Math.max(0, ((Math.abs(asked) + 0.1 * swing * slow) * 2 * LEAN_ROWS) / Math.PI));
        const lean = LEANT[row | 0] + (LEANT[(row | 0) + 1] - LEANT[row | 0]) * (row - (row | 0));
        const lon = lonAsked + lean + (WIND_FAR / Math.sqrt(belts)) * cosine((belt - 0.5) * Math.PI) * slow * (0.8 + 0.35 * gust);
        const [ca, sa] = asked === lat ? [c, s] : [Math.cos(asked), Math.sin(asked)];
        const [x, z] = [ca * cosine(lon), ca * cosine(lon - 0.5 * Math.PI)];
        let drawn = more;
        let finest = 0;
        let amp = 0.5;
        let f = first;
        for (let o = 0; o < octaves; o += 1) {
          finest = snoise(n, x * f, sa * f, z * f);
          drawn += amp * finest;
          amp *= SMALLER;
          f *= 2.1;
        }
        // (Flecks: the tops of the finest noise, small and thin, side by side along the wind.)
        if (parts > 0 && finest > 0.25) drawn += FLECKS * parts * (finest - 0.25);
        v += (1 - line) * drawn;
      }
      // (Over one: the cloud a low brings with it; `cloudOver` lets it stand where the belts have none.)
      out[j * DETAIL_W + i] = Math.min(CARRIED, Math.max(0, 0.5 + v));
    }
    for (let i = 0; every > 1 && i < DETAIL_W; i += every) {
      const [a, b] = [out[j * DETAIL_W + i], out[j * DETAIL_W + ((i + every) & (DETAIL_W - 1))]];
      for (let k = 1; k < every; k += 1) out[j * DETAIL_W + i + k] = a + ((b - a) * k) / every;
    }
  }
  out[DETAIL_W * DETAIL_H] = 1;
}

/** WORLDS BY THEIR SUN (by-sun.ts): the heat of the sun that colours this world now; none with the switch off, or where colours are not light. */
const heatHere = (w: World, v: GlobeView): number | undefined => (!BY_SUN.on || v.inks !== undefined || v.sunHeat === null ? undefined : heatBySun(v.sunHeat ?? w.sunHeat));

function seenOf(ts: TerrainState, w: World, v: GlobeView): Seen {
  let seen = ts.seen.get(w.key);
  const heat = heatHere(w, v);
  // (Rock by cause, with that switch on, is a bare world's true colour: no plain rock in its place.)
  const coming = heat === undefined ? inkStep(aliveOf(ts.alive, w.key)) : undefined;
  const made = `${v.colour}:${v.sun}:${v.airHeight}:${v.palette.white ?? 0}:${v.palette['royal-blue'] ?? 0}:${v.palette['deep-green'] ?? 0}:${v.nightLight ?? 0}:${v.inks === undefined ? 0 : 1}:${w.age}:${w.thick}:${w.water}:${w.sunHeat}:${w.locked}:${w.spin}:${w.axis}:${heat ?? ''}${coming === undefined ? '' : `:${coming}`}`;
  if (seen !== undefined && seen.made === made) return seen;
  // Two halves (hue.ts): biome b natural, b + BIOMES the world's own colour.
  // (Seen through HEAT, `v.inks` is the whole ground's colours, near and far.)
  const inks = { world: v.colour, sun: v.sun };
  const read = w.read;
  const inkedOf = (near: boolean): Uint32Array => v.inks ?? (read ? fourInks(w, huedPaletteOf(w, v.palette, inks, near, heat ?? null), hueOf(w), kindsOn(w), v.palette, v.palette.white ?? pixel(255, 255, 255)) : huedPaletteOf(w, v.palette, inks, near, heat ?? null));
  const grownOf = (near: boolean): Uint32Array => (v.inks === undefined ? rockInks(inkedOf(near), coming, () => paletteOf(w, v.palette, inks, LAND_COLOURS.mode, near, null)) : inkedOf(near));
  const pal = grownOf(false);
  const palNear = grownOf(true);
  const soft = { far: Uint32Array.from(SOFT_AT, (k) => pal[k]), near: Uint32Array.from(SOFT_AT, (k) => palNear[k]), at: 0 };
  const black = pixel(0, 0, 0);
  const nightPal = new Uint32Array(BIOMES * 2);
  for (let b = 0; b < BIOMES * 2; b += 1) nightPal[b] = GLOWS.has(b % BIOMES) ? pal[b * TONES + 2] : mix(black, pal[b * TONES], v.inks === undefined ? 0.24 : NIGHT_WARM);
  // (Starlight: three tones a biome, from the night ground up: its own colours, dim, leaning to the night sky's blue, or to the
  // light of what else hangs there, `v.nightLight`: a galaxy's heart.)
  const starPal = new Uint32Array(BIOMES * 2 * STARS);
  const starBlue = v.nightLight ?? mix(black, v.palette['royal-blue'] ?? black, 0.7);
  for (let b = 0; b < BIOMES * 2; b += 1) {
    for (let n = 0; n < STARS; n += 1) starPal[b * STARS + n] = GLOWS.has(b % BIOMES)
        ? nightPal[b]
        : v.inks !== undefined
          ? mix(black, pal[b * TONES + n], NIGHT_WARM)
          : v.nightLight !== undefined
            ? mix(mix(black, pal[b * TONES + n], HEART_OWN[n]), starBlue, HEART_LENT[n])
            : n === 0
              ? nightPal[b]
              : mix(mix(black, pal[b * TONES + n], 0.32 + 0.21 * n), starBlue, 0.26);
  }
  if (PALE.ice && w.eight && !read && v.inks === undefined) {
    for (const p of [pal, palNear]) stepIce(p);
    for (let n = 0; n < SOFT_AT.length; n += 1) {
      soft.far[n] = pal[SOFT_AT[n]];
      soft.near[n] = palNear[SOFT_AT[n]];
    }
  }
  const air = makeAir(v.palette, v.colour, v.sun, v.airHeight > 0 ? w.thick : 0, v.airHeight, w.first === undefined ? w.kind : airOfWorld(w), heat);
  if (seen === undefined) {
    const ready = ts.made?.get(w.key);
    ts.made?.delete(w.key);
    const clouds = ts.madeDetail?.get(w.key);
    ts.madeDetail?.delete(w.key);
    seen = { tiles: ready ?? makeWorldTiles(w, ts.riversAtOnce === true, ts.riversOff === true), pal, read, soft, nightPal, starPal, air, made, detail: clouds ?? new Float32Array(DETAIL_ROOM).fill(0.5, 0, DETAIL_W * DETAIL_H), detailed: clouds === undefined ? 0 : DETAIL_H };
    ts.seen.set(w.key, seen);
  } else {
    seen.pal = pal;
    seen.read = read;
    seen.soft = soft;
    seen.nightPal = nightPal;
    seen.starPal = starPal;
    seen.air = air;
    seen.made = made;
  }
  return seen;
}

/** THIRST (grown/thirst.ts `strongAt`): a world's inks with its bands `n` of BAND_STEPS strong. Between two steps a band's ink changes by less than can be seen, so where one ends no line is drawn. */
const BAND_STEPS = 24;
function bandInks(seen: Seen, n: number): Inks {
  let its = seen.bands;
  if (its === undefined || its.of !== seen.pal || its.soft !== seen.soft.at) seen.bands = its = { of: seen.pal, soft: seen.soft.at, at: [] };
  let inks = its.at[n];
  if (inks !== undefined) return inks;
  if (n >= BAND_STEPS) return (its.at[n] = { pal: seen.pal, nightPal: seen.nightPal, starPal: seen.starPal });
  inks = { pal: seen.pal.slice(), nightPal: seen.nightPal.slice(), starPal: seen.starPal.slice() };
  const { nightPal, starPal } = inks;
  for (const half of [0, BIOMES]) {
    mixBelts(inks.pal, half * TONES, n / BAND_STEPS);
    for (const [kind, green, bare, share, own] of BELTS) {
      const part = share + ((own - share) * n) / BAND_STEPS;
      nightPal[half + kind] = mix(nightPal[half + bare], nightPal[half + green], part);
      for (let k = 0; k < STARS; k += 1) starPal[(half + kind) * STARS + k] = mix(starPal[(half + bare) * STARS + k], starPal[(half + green) * STARS + k], part);
    }
  }
  return (its.at[n] = inks);
}

/** SOFT SNOW: the snow's tones for a camera `high` radii over the ground, written into the world's palette. */
function softenSnow(seen: Seen, high: number): void {
  const { pal, soft } = seen;
  const at = softNear(high);
  if (at === soft.at) return;
  soft.at = at;
  for (let n = 0; n < SOFT_AT.length; n += 1) pal[SOFT_AT[n]] = at <= 0 ? soft.far[n] : at >= 1 ? soft.near[n] : mix(soft.far[n], soft.near[n], at);
}

/** The facing frame -> the planet's frame (row-major 3 x 3), for this frame. */
const M = new Float64Array(9);
function frameOf(spin: number, tilt: number): void {
  globeFrame(spin, tilt, M);
}
/**
 * The facing frame (x right, y down, z away from the camera) -> the planet's frame, row-major 3 x 3, written to `out` and
 * returned: exactly the matrix terrainDraw turns a view's `spin` and `tilt` into (its transpose takes the planet's frame
 * back to the facing one). Exported so OMEGA's scene camera (worldBasis's planet turn) uses the same one (STARFIELD, H2).
 */
export function globeFrame(spin: number, tilt: number, out: Float64Array | number[] = new Float64Array(9)): Float64Array | number[] {
  // F: facing (x right, y down, z away) to (x right, y up, z toward the camera); then the axis leaned by `tilt` across the
  // screen; then turned by `spin` about the axis (y).
  const ct = Math.cos(tilt);
  const st = Math.sin(tilt);
  const cs = Math.cos(spin);
  const ss = Math.sin(spin);
  // Rz(-tilt) * F
  const a = [ct, -st, 0, st, ct, 0, 0, 0, 1];
  const rzf = [a[0], -a[1], -a[2], a[3], -a[4], -a[5], a[6], -a[7], -a[8]];
  // Ry(spin) * that
  const ry = [cs, 0, ss, 0, 1, 0, -ss, 0, cs];
  for (let r = 0; r < 3; r += 1) for (let c = 0; c < 3; c += 1) out[r * 3 + c] = ry[r * 3] * rzf[c] + ry[r * 3 + 1] * rzf[3 + c] + ry[r * 3 + 2] * rzf[6 + c];
  return out;
}

/**
 * T4 SKY (SPEC "SKY: 1.1 to about 1.01: you are inside the air"): through a camera lower than SKY_FROM above the ground
 * (radii) the sky fills what the ground leaves, fading in smoothly to all of it at SKY_FULL: coloured by the air table at
 * the sun's height over the camera, lighter and hazier toward the horizon, warm toward a low sun. SKY_OVER: from this
 * strength the sky is drawn over what is already there (the stars, by day); fainter, it fills empty cells only.
 */
export const SKY_FROM = 0.1;
export const SKY_FULL = 0.01;
const SKY_OVER = 0.3;
/**
 * GRAND part 6 (a planet and its ground under the galaxy). SKY_UNDER: the sky's strength up to which all of what is behind
 * it shows; from there to SKY_OVER the air takes it a cell at a time by the dither, so at dusk the galaxy fades out star by
 * star. HAZE_FROM, HAZE_MOST: through a camera inside the air the ground runs off into the colour of the sky at the horizon
 * over it: none of it up to this share of the way to the horizon, this much of it there. EDGE: from outside, the cells of
 * lit air along the edge of a world that has any, by day and (the first alone, faint) by night; a ball of fewer cells than
 * EDGE_LEAST across its radius has none.
 */
const SKY_UNDER = 0.2;
export const HAZE_FROM = 0.3;
// Round eight: the air's own haze thinner inside it, the far haze starting further out.
const HAZE_FROM_EIGHT = 0.45;
const HAZE_EIGHT = 0.4;
export const HAZE_MOST = 0.7;
const EDGE = 3;
const EDGE_LEAST = 12;
/** The ground's haze down each column of samples this frame (the horizon's colour there). */
let HAZE_INK = new Uint32Array(256);
/** How far the horizon's colour has the air's place for want of sun, at each of the air's heights of sun this frame. */
const HAZE_DARK = new Float64Array(AIR_BINS);
/** The colours of the sky by its sun this frame: what each was, its step and what it is. */
const SUN_FROM = new Uint32Array(256);
const SUN_KEY = new Uint8Array(256);
const SUN_INK = new Uint32Array(256);
/** The sky's steps of strength, dithered between (a gradient in a few flat shades, the screen's own Bayer). */
const SKY_STEPS = 5;
/** ...and with the sun low, when the sky overhead is all of one blue: five of them had their edges in it as wide arcs. */
const SKY_FINE = 15;
/**
 * T7 SPEED: the sky's colours this frame, mixed once each as they are met: by how near the horizon (SKY_LOWS steps), how
 * warm (SKY_WARMS steps) and which of the SKY_STEPS of strength.
 */
const SKY_LOWS = 64;
const SKY_WARMS = 24;
const SKY_INK = new Uint32Array((SKY_LOWS + 1) * (SKY_WARMS + 1) * SKY_FINE);

/**
 * T4b VALLEY FOG (SPEC T4): mist lying in the low ground of a wet world (Earth-like, ocean, ice; never dust, ash or no
 * air) while the sun is low, gone by the middle of the day, lit as the haze is (so unseen in the dark). How low: the ground's height below the same place
 * read FOG_UP tile levels coarser (its surroundings), full at FOG_DEEP (planet.ts's height units, ~150 m). Close in only:
 * from a footprint of 2 FOG_FP (radians) to all of it at FOG_FP, so from orbit nothing changes. It thickens the haze
 * share of the cell, so the fog takes the air's own colour at that sun height (tinted at dawn and dusk, pale by day) and
 * every drawing path carries it as it carries the haze. FOG_MOST: the most of the ground it hides.
 */
export const FOG_FP = 0.0012;
export const FOG_UP = 3;
export const FOG_DEEP = 0.02;
export const FOG_MOST = 0.7;
/** The sun's height (sine) from which there is no fog, and below which it is all there. */
export const FOG_NOON = 0.5;
export const FOG_DAWN = 0.08;
/** The fog's light from the air's (atmosphere.ts's light, 0 in the dark): full from 1 / FOG_LIT of it. */
export const FOG_LIT = 2.5;

/**
 * The fog's share of a cell (0 to FOG_MOST): ground `deep` below its surroundings (height units), seen with footprint `fp`,
 * the sun's height `mu` (sine) and the air's light there (atmosphere.ts's `light`). Smooth in each: no step anywhere.
 */
export function fogOf(deep: number, fp: number, mu: number, light: number): number {
  if (deep <= 0 || fp >= 2 * FOG_FP || mu >= FOG_NOON) return 0;
  const dd = deep >= FOG_DEEP ? 1 : deep / FOG_DEEP;
  const near = fp <= FOG_FP ? 1 : 2 - fp / FOG_FP;
  const low = mu <= FOG_DAWN ? 1 : (FOG_NOON - mu) / (FOG_NOON - FOG_DAWN);
  // Lit as the haze is: unseen in the dark, where no haze glows.
  const lit = FOG_LIT * light;
  return dd * dd * (3 - 2 * dd) * near * low * (lit < 1 ? lit : 1) * FOG_MOST;
}

/** T3d: the camera in the facing frame (where it is, right, down, ahead: 3 each), and a ray's scratch (direction, then hit). */
const CE = new Float64Array(12);
const RAY = new Float64Array(8);
/** A planet-frame vector into the facing frame (M's transpose), written to out[o..o+2]. */
function toFacing(x: number, y: number, z: number, out: Float64Array, o: number): void {
  out[o] = M[0] * x + M[3] * y + M[6] * z;
  out[o + 1] = M[1] * x + M[4] * y + M[7] * z;
  out[o + 2] = M[2] * x + M[5] * y + M[8] * z;
}
/**
 * The camera's ray through screen point (u, v) (each over the screen's half-height), in the facing frame: RAY[0..2] its
 * direction, RAY[3..5] the ground it meets (or the nearest point of the sphere to it, brought onto the sphere, when it
 * misses), RAY[6] how far along it that is, RAY[7] the ray's least height above the ground (0 when it meets it; past the
 * sphere's side the gap at its nearest, from the camera on when the ray points away). True when it meets the ground.
 */
function camRay(u: number, v: number, k: number): boolean {
  let dx = CE[9] + (u * CE[3] + v * CE[6]) * k;
  let dy = CE[10] + (u * CE[4] + v * CE[7]) * k;
  let dz = CE[11] + (u * CE[5] + v * CE[8]) * k;
  const n = 1 / Math.sqrt(dx * dx + dy * dy + dz * dz);
  dx *= n;
  dy *= n;
  dz *= n;
  RAY[0] = dx;
  RAY[1] = dy;
  RAY[2] = dz;
  const b = CE[0] * dx + CE[1] * dy + CE[2] * dz;
  const c = CE[0] * CE[0] + CE[1] * CE[1] + CE[2] * CE[2] - 1;
  const disc = b * b - c;
  if (disc >= 0 && -b - Math.sqrt(disc) > 0) {
    const t = -b - Math.sqrt(disc);
    RAY[3] = CE[0] + t * dx;
    RAY[4] = CE[1] + t * dy;
    RAY[5] = CE[2] + t * dz;
    RAY[6] = t;
    RAY[7] = 0;
    return true;
  }
  const t = b < 0 ? -b : 0;
  const mx = CE[0] + t * dx;
  const my = CE[1] + t * dy;
  const mz = CE[2] + t * dz;
  const ml = Math.sqrt(mx * mx + my * my + mz * mz);
  RAY[3] = mx / ml;
  RAY[4] = my / ml;
  RAY[5] = mz / ml;
  RAY[6] = t;
  RAY[7] = ml - 1;
  return false;
}

/**
 * Cells between the globe's samples, each way, at most: the cells between are blended from the four round them (SPEC
 * "Budget"). A small disc is sampled finer (every cell, or every other), since it has few cells to pay for.
 */
export const STRIDE = 3;
/** Disc sizes (cells) up to which a sample a cell, then one every other cell, still fit the budget. */
const EVERY_CELL = 6000;
const EVERY_OTHER = 24000;
/** T7 SPEED: on a screen of so many cells, the samples so far apart while the view moves fast (rest.ts). */
const BIG_SCREEN = 120000;
const STRIDE_FAST = 4;
/** TERRAIN READABLE: a tile level is read until its samples stand this many cells apart (its own detail in by half as many again). */
const READ_APART = 2.2;
// The tiles' constants as plain module constants (an import is read as a property each time in the cell loops).
const TL = TILE;
const ML = MOST_LEVEL;
const DS = DISSOLVE;
/** Cloud cover past which every cell is cloud whatever its dither (a cell is cloud when cover * 4.5 passes its dither, under 1). */
const SOLID = 1 / 4.5 + 1e-3;
/**
 * THE LINE INTO NIGHT (T3, coordinator-1206: "a narrow warm band that follows the sphere's curve and fades into night, with
 * the dither, not a column"). By the sun's height (mu, the cosine from overhead): night dithered in from NIGHT_FROM to all
 * of it at NIGHT_TO; the warm band within DUSK_HALF of the line; clouds lit above CLOUD_LIT, dusk-lit to the line, dark by
 * CLOUD_DARK; the land's own light fading over DAY_FROM to DAY_TO. On the sphere these are circles about the sun's point,
 * so the band bends with the globe. (T2 had them about 3.5 times wider: a column across the disc in ORBIT LOW.)
 */
export const NIGHT_FROM = 0.02;
export const NIGHT_TO = -0.045;
const NIGHT_SPAN = NIGHT_FROM - NIGHT_TO;
const DUSK_HALF = 0.02;
const CLOUD_LIT = 0.04;
/** Above this a storm cloud is drawn by its daylight (as `general` has it). */
const STORM_LIT = 0.05;
const CLOUD_DARK = -0.04;
export const DAY_FROM = 0.06;
export const DAY_TO = -0.02;
/** Above this every cell is in full day: no night dither, no warm band. */
const DAY_LEAST = Math.max(NIGHT_FROM, DUSK_HALF);
/** TERRAIN READABLE: the light along that line goes in steps this fine (some 260 from day to night: under one of 255 each). */
const DUSK_STEPS = 4000;

// Per-sample scratch, grown as needed (module level holds only scratch: one galaxy state per thread, SPEC-3).
let cap = 0;
let sMu = new Float32Array(0);
let sTv = new Float32Array(0);
/** THIRST: how strong its bands are at a sample (of BAND_STEPS). */
let sBand = new Uint8Array(0);
let sCloud = new Float32Array(0);
let sStorm = new Float32Array(0);
let sGlint = new Float32Array(0);
let sPart = new Float32Array(0);
let sHx = new Float32Array(0);
let sHy = new Float32Array(0);
let sQx = new Float32Array(0);
let sQy = new Float32Array(0);
let sQz = new Float32Array(0);
let sH = new Float32Array(0);
let sBiome = new Uint8Array(0);
/** T3d: 1 where a camera's sample ray meets the ground (0: a sample kept at the sphere's side). */
let sHit = new Uint8Array(0);
/** T3d: through a camera, each sample's step toward the sun for its cloud shadow, on the screen, in samples (across, down). */
let sSx = new Float32Array(0);
let sSy = new Float32Array(0);
/** The cloud deck overhead along each sample's ray (as sCloud); NO_DECK where the ray meets ground. */
let sDeck = new Float32Array(0);
/** SURFACE SKY: the aurora's strength at each sample this frame. */
let AUR = new Float32Array(0);
/**
 * T3d: the longest cloud-shadow step read through a camera, in samples. Close in, the disc's step (0.035 radii along the
 * ground) spans much of the screen and would copy far clouds as straight-edged blocks; past this it is left out (T7's
 * clouds bring shadows of their own).
 */
const CAM_SHADOW_MOST = 8;
/**
 * T5 RAYCAST (SPEC T5: "hills hide what is behind them"): through a camera lower than RAYCAST_FROM above the sphere the
 * ground stands up. raycast.ts meets each sample column's rays with the ground's real heights (heights.ts, from the tiles,
 * morphing between levels), near to far with a y-buffer; the heights grow in from nothing at RAYCAST_FROM to all of them
 * at RAYCAST_FULL (a smoothstep), so coming down nothing pops. They are drawn as tall as the light draws the relief close
 * in (RELIEF_NEAR), so silhouettes and shading agree; the camera rides that far above the ground under it (read a
 * footprint its own height wide, so it glides over hills instead of bobbing).
 */
export const RAYCAST_FROM = 0.03;
export const RAYCAST_FULL = 0.02;
/** The tallest ground a ray may meet past the sphere's horizon, in planet.ts height units. */
const RAYCAST_MOST = 1.3;
/**
 * The march's step in sample footprints (raycast.ts `step`; the heights read as smooth). 2 for the frame's budget: at 1 the
 * march took ~12 ms of a 19 ms frame at 1.01 radii (SERVER, 1366); the silhouettes soften a little, nothing flickers.
 */
const RAYCAST_STEP = 2;
/**
 * T7 SPEED: the march's columns, in samples apart. The heights a column reads are already smooth over RAYCAST_STEP samples
 * (the footprint it asks at), so a column on every sample read almost the same ground twice: with one every RAYCAST_STEP
 * the ground between two columns is their middle, and the march costs half.
 */
const RAYCAST_COLS = 2;
/** T7 SPEED: the march's steps, in the footprints it reads (raycast.ts `walk`). */
const RAYCAST_WALK = 2;
const RG = makeRayGrid();
let rayUs = new Float64Array(0);
let rayVs = new Float64Array(0);
/** Per march column: the first sample row (from the top) whose ray meets the ground (rows + 1: none). */
let rayTop = new Int32Array(0);
/** Per sample column, the ground's skyline in cell rows from the drawn area's top (raycast.ts `top`; Infinity: none). */
let raySky = new Float64Array(0);
/** Two columns' distances this many times apart are two different hills: the ground between them is not their middle. */
const RAY_JUMP = 1.25;
/** The last frame's raycast, for the check (COASTMATCH): its camera (lifted, facing frame), k, whether it ran. */
const RAY_CAM = new Float64Array(12);
const RAY_LAST = { on: false, k: 0, cols: 0, rows: 0 };
/** T5 RAYCAST, for the check: the last frame's grid with its camera, k and samples; null when it did not run. */
export function rayLast(): { grid: RayGrid; cam: Float64Array; k: number; us: Float64Array; vs: Float64Array } | null {
  if (!RAY_LAST.on) return null;
  return { grid: RG, cam: RAY_CAM, k: RAY_LAST.k, us: rayUs.subarray(0, RAY_LAST.cols), vs: rayVs.subarray(0, RAY_LAST.rows) };
}
/**
 * T7 SPEED: through a camera nearer the ground than this (radii above the sphere), the clouds are worked out at every other
 * sample each way and the rest are the middle of those beside them: there the samples stand far closer together than the
 * cloud map's own points (a quarter of a degree and more), so nothing is lost. A sample with one of those beside it off the
 * ground (at a skyline) is worked out itself.
 */
const CLOUD_COARSE = 0.12;
/**
 * T7 CLOUDS: the cloud deck's height over the sea (radii); under it, it is drawn overhead (from below), all of it by
 * DECK_FADE lower. Its finer shapes, as the world's detail map read that many times finer, and how strong each is.
 */
const DECK = 0.022; /* REAL E4 */
const DECK_FADE = 0.005;
const DECK_FINE = 7;
const DECK_FINER = 31;
/** How much stronger the finer shapes are far off (from 0.03 radii to all of it at 0.1). */
const DECK_WORN = 0.45;
const NO_DECK = -9;
/** ...and where a sample takes it from the ones beside it (every other one across and down asks for itself). */
const DECK_BETWEEN = -8;
/** The deck's colours: so many of thickness (its lit edge to its dark middle) by so many of haze toward the horizon. */
const DECK_TONES = 4;
const DECK_HAZES = 4;
const DECK_PER = 9;
/** Under this not even the dither's greatest step shows any cloud. */
const DECK_LEAST = (1 - 15.5 / 16) / DECK_PER;
/** From this far into the deck every cell is cloud (its dither's least step on). */
const DECK_SOLID = 1.001 / DECK_PER;
const DECK_INK = new Uint32Array(DECK_TONES * DECK_HAZES);
/** A sample's biome slot when it lies too far off the disc to be wanted. */
const OFF = 255;

// CRISP: how steep each sample is (above 0.45 rock; -9 not land), where it reads the grain's map (before its scale), what lies there if it is not rock.
let sSteep = new Float32Array(0);
let sGu = new Float32Array(0);
let sGv = new Float32Array(0);
let sUnder = new Uint8Array(0);
// TERRAIN READABLE: where each sample lies on its face, the tile it was read from, how much of the world's own hue it has (hue.ts), and how much
// cloud stands between it and its sun (as sCloud has the cloud over it).
let sA = new Float32Array(0);
let sB = new Float32Array(0);
let sHued = new Float32Array(0);
let sShade = new Float32Array(0);
/** SECOND SUNS: how much of a sample's light is the second sun's, on its slope and on level ground there, and how bright it is (`two.ts` LIT). */
/**
 * SECOND SUNS 6: each sun's glow (no core) at each sample of the sky: a net of every row and every NET_WIDEth of its places (the
 * haze's streaks are thin and lie flat), the rest read between; near a sun every one is worked out (`sunair.ts` glowsRow). NaN: not wanted yet.
 * It stands as long as the view and the suns do; GLOW_NET says which grid it was made on.
 */
let GLOW = new Float32Array(0);
const GLOW_NET = new Float64Array(7);
/** Which places of each of its rows are known, from the one to the other (`netRow`). */
/** OVERHEAD: the high air of the world last drawn from under it, and what it has at the height of the sun in hand. */
let HIGH: HighAir | null = null;
const HIGH_NOW = new Float64Array(4);
let NET_LO = new Int32Array(0);
let NET_HI = new Int32Array(0);
/** Which suns' cores reach into each block of the row in hand (`coresIn`); and in which of the net's steps along both its rows the glows go straight. */
let CORES = new Uint8Array(0);
const STRAIGHT = new Uint8Array(4096);
/** The glows on the cells' own rows of the row of blocks in hand: at each sample's column, a number a sun; and which of its blocks are all sky (1; 2: and all cloud before it; 3: not drawn yet, `litRows`; 4: as SKY_KEPT has it). */
let GLOW_ROWS = new Float64Array(0);
/**
 * A view at rest: its sky with its glows on it, cell by cell, where nothing shows through it; and for each block what it was made of (its two colours, where the one turns into the other, and which net:
 * each made has a number, NET_NO). The same again, and the block is copied.
 */
let SKY_KEPT = new Uint32Array(0);
let KEPT_NET = new Int32Array(0);
let KEPT_INKS = new Int32Array(0);
let KEPT_FROM = new Float64Array(0);
let NET_NO = 0;
/** The haze in each block's clouds, along the row in hand (`fireRow`). */
let CLOUD_FAR = new Float64Array(0);
/** ...and over one row of a block the ground's line crosses: at its first cell and at the next block's. */
const GLOW_EDGE = new Float64Array(MOST_SUNS * 2);
const SKY_ROW: PlainSky = { is: new Uint8Array(0), one: new Int32Array(0), two: new Int32Array(0), from: new Float64Array(0) };
/** The net's step along a row, in samples; and how far from a sun's core (in samples) every one is worked out. */
const NET_WIDE = 4;
const NET_FINE = 2;
/** SECOND SUNS 5: what the sea shows at each sample (`seaglass.ts` SEA_KEEPS numbers each), which samples have theirs this frame, and the sky they mirror by height and way round. */
let SEA = new Float32Array(0);
let SEA_HAS = new Uint8Array(0);
const SKY_SEEN = new Float32Array(SKY_HIGHS * SKY_ROUND * 3);
const SKY_INKS = new Float64Array(3);
/** The block and the row of the sea in hand: its numbers at the row's first cell, a cell's step of them, and the waves' map there (`seaBlock`, `seaRow`). */
const SEA_ROW = new Float64Array(SEA_KEEPS);
const SEA_STEP = new Float64Array(SEA_KEEPS);
const SEA_MAP = new Float64Array(8);
const WAVE_ROW = new Float64Array(6);
/** (...and the last of them wholly in SEA_OUT.) */
const SEA_IN = new Int32Array(4);
const SEA_OUT = new Uint32Array(16);
/** SECOND SUNS 5, SPEED: the last cell gone evenly from one tone to the next: its colour, its kind's row of tones, its tone and the tone it was in; then the way it went, by how much, and what came of it. Most cells are as the one before. */
const EVEN_WAS = new Float64Array(7);
/** ...and the last colour asked about whether it is a sun's path on the sea, and the answer. */
const PATH_WAS = new Float64Array(2);
const LAND_OF = new Uint32Array(256);
/** Steps from one tone of the ground to the next as its sun goes down. */
const EVEN_STEPS = 6;
const WARM_AT = new Float64Array(MOST_SUNS);
/** SECOND SUNS 4: how much of each low sun's light falls on the ground at a sample: MOST_SUNS numbers each. */
let sWarm = new Float32Array(0);
/** ...and how much of the night's strongest light, clouds' shadows and all, and how far the ground there leans to where the sun went down. */
let sMoon = new Float32Array(0);
let sHair = new Float32Array(0);
/** Level ground's tone there: the one it is drawn in (its middle), and where between tones it truly is. */
let sBase = new Float32Array(0);
let sEven = new Float32Array(0);
let sSide = new Float32Array(0);
let sLevel = new Float32Array(0);
let sLight = new Float32Array(0);
/** ONE LIGHT, speed: what the rows read of it, by names of this file's own (an import is asked for at every use). */
const FINE = STEP_FINE;
const STEPS_AT = STEP_BY;
const LEVEL_AT = LEVEL_BY;
const REACH_AT = REACH_BY;
const DOTS_AT = ONE_DOTS;
const UP_AT = DOTS_UP;
const CLOUDS_AT = CLOUD_DAY;
const STILL_AT = STILL;
/** ...and which of its rows each kind of ground has this picture: flat (0), dotted (16), or none at all, not even along the light's edges (`STILL`: the frozen sea where it is torn, PALE.ice). */
const ROW_OF = new Uint8Array(256);
const { reach: LEAN_MOST, leans: LEANS_BY, bright: LEAN_BRIGHT, from: BRIGHT_FROM, per: BRIGHT_PER } = SLOPES;
/** ONE LIGHT: which stretch of the day each sample is in (one-light.ts `REACH_BY`). */
let sReach = new Uint8Array(0);
let sTile: (Tile | null)[] = [];
function grow(n: number): void {
  if (n <= cap) return;
  cap = Math.ceil(n * 1.25);
  sMu = new Float32Array(cap);
  sTv = new Float32Array(cap);
  sBand = new Uint8Array(cap);
  sCloud = new Float32Array(cap);
  sStorm = new Float32Array(cap);
  sGlint = new Float32Array(cap);
  sPart = new Float32Array(cap);
  sHx = new Float32Array(cap);
  sHy = new Float32Array(cap);
  sQx = new Float32Array(cap);
  sQy = new Float32Array(cap);
  sQz = new Float32Array(cap);
  sH = new Float32Array(cap);
  sBiome = new Uint8Array(cap);
  sHit = new Uint8Array(cap);
  sSx = new Float32Array(cap);
  sSy = new Float32Array(cap);
  sDeck = new Float32Array(cap);
  sSteep = new Float32Array(cap);
  sGu = new Float32Array(cap);
  sGv = new Float32Array(cap);
  sUnder = new Uint8Array(cap);
  sA = new Float32Array(cap);
  sB = new Float32Array(cap);
  sHued = new Float32Array(cap);
  sShade = new Float32Array(cap);
  sWarm = new Float32Array(cap * MOST_SUNS);
  sMoon = new Float32Array(cap);
  sHair = new Float32Array(cap);
  sBase = new Float32Array(cap);
  sEven = new Float32Array(cap);
  sSide = new Float32Array(cap);
  sLevel = new Float32Array(cap);
  sLight = new Float32Array(cap);
  sReach = new Uint8Array(cap);
  sTile = new Array<Tile | null>(cap).fill(null);
}
/**
 * T7 SPEED: the samples are kept in two sets: the one drawn, and the one being taken while the view is at rest (rest.ts).
 * The names above are whichever is in hand. `whose`: the state whose samples the drawn set holds.
 */
const bankOut = () => ({ cap, sMu, sTv, sCloud, sStorm, sGlint, sPart, sHx, sHy, sQx, sQy, sQz, sH, sBiome, sHit, sSx, sSy, sDeck, sSteep, sGu, sGv, sUnder, sA, sB, sHued, sShade, sWarm, sMoon, sHair, sBase, sEven, sSide, sLevel, sLight, sReach, sTile, rayTop, raySky });
/**
 * T7 SPEED: a frame's numbers, said once to be any number (or any weather, or none): first seen whole (0 on a frame far out,
 * a fraction coming in), each one that turned into a fraction threw the rows' compiled code away, several times on the way
 * down, and the frames after ran it uncompiled.
 */
const LOOSE = new Set<string>();
const ANY_NUMBER = new Set('cx cy r camK focal skyIn upX upY upZ dip Lx Ly Lz heartX heartY heartZ heartOn skyS skyLit twilight lim2 kp D kRelief closeIn crisp starIn Px Py Pz deckIn sunLon drift clock thick hazeK perSN reach2 duskK twi1 twi2 mainK honest moonSide moonX moonY moonZ one'.split(' '));
function loosen(name: string, numbers: object): void {
  if (LOOSE.has(name)) return;
  LOOSE.add(name);
  const n = numbers as Record<string, unknown>;
  for (const key of Object.keys(n)) {
    const was = n[key];
    if (ANY_NUMBER.has(key)) n[key] = 0.5;
    else if (key === 'weather' || key === 'deck') n[key] = was === null ? {} : null;
    n[key] = was;
  }
}
/** (The third: the small pictures' of `warmUp`, so that the drawn set is as it was after one.) */
const BANKS: (ReturnType<typeof bankOut> | null)[] = [null, null, null];
let inHand = 0;
let whose: TerrainState | null = null;
function takeBank(n: number): void {
  if (n === inHand) return;
  BANKS[inHand] = bankOut();
  const b = BANKS[n];
  inHand = n;
  if (b === null) {
    cap = 0;
    rayTop = new Int32Array(0);
    raySky = new Float64Array(0);
    return;
  }
  ({ cap, sMu, sTv, sCloud, sStorm, sGlint, sPart, sHx, sHy, sQx, sQy, sQz, sH, sBiome, sHit, sSx, sSy, sDeck, sSteep, sGu, sGv, sUnder, sA, sB, sHued, sShade, sWarm, sMoon, sHair, sBase, sEven, sSide, sLevel, sLight, sReach, sTile, rayTop, raySky } = b);
}

/**
 * T7 LOOK: the ground close in (under the raycast, fading in with it). What a tile says is laid from above, so on a face
 * near upright it draws as long smears, and a broad face says nothing at all. So: STEEP ground is bare rock whatever lies on
 * top of it, in bands that follow the height (with ledges where the snow or grass holds); every other face has a soft grain
 * lying on it; a face turned from the sun keeps its form; and by night the slopes open to the sky catch the stars.
 *
 * The grain is one small wrapping map, read at two scales an octave apart and blended between them as the camera comes down
 * (never a step): ROCK_CELLS is the cells a map point spans.
 */
const GRAIN_W = 64;
const ROCK_CELLS = 1.3;
/** How steep (the cosine of the slope) is wholly rock, and from where it begins. */
const ROCK_FROM = 0.74;
const ROCK_SPAN = 0.34;
const grainMap: Float32Array = (() => {
  // Bumps of two sizes, then lit from above (along the map's v): the tops of the ledges catch the light, their undersides
  // and the cracks do not.
  const bumps = new Float32Array(GRAIN_W * GRAIN_W);
  for (let y = 0; y < GRAIN_W; y += 1) {
    for (let x = 0; x < GRAIN_W; x += 1) {
      for (let o = 0; o < 2; o += 1) {
        const side = 10 << o;
        const u = (x / GRAIN_W) * side;
        const w = (y / GRAIN_W) * side;
        const i = u | 0;
        const j = w | 0;
        const su = u - i;
        const sw = w - j;
        const fu = su * su * (3 - 2 * su);
        const fw = sw * sw * (3 - 2 * sw);
        const at = (c: number, d: number) => hash32(c % side, d % side, 911 + o) / 2147483648 - 1;
        const n = (at(i, j) * (1 - fu) + at(i + 1, j) * fu) * (1 - fw) + (at(i, j + 1) * (1 - fu) + at(i + 1, j + 1) * fu) * fw;
        bumps[y * GRAIN_W + x] += o === 0 ? n : (0.4 - Math.abs(n)) * 0.7;
      }
    }
  }
  const out = new Float32Array(GRAIN_W * GRAIN_W);
  let sum = 0;
  for (let y = 0; y < GRAIN_W; y += 1) {
    for (let x = 0; x < GRAIN_W; x += 1) {
      const here = bumps[y * GRAIN_W + x];
      const above = bumps[((y + 2) % GRAIN_W) * GRAIN_W + ((x + 1) % GRAIN_W)];
      const v = (here - above) * 1.2 + here * 0.5;
      out[y * GRAIN_W + x] = v;
      sum += v * v;
    }
  }
  const scale = 0.5 / Math.sqrt(sum / out.length);
  for (let n = 0; n < out.length; n += 1) out[n] = Math.max(-1, Math.min(1, out[n] * scale));
  return out;
})();
/** The grain (-1 to 1) at (u, v) map points. */
function grainAt(u: number, v: number): number {
  const fu0 = Math.floor(u);
  const fv0 = Math.floor(v);
  const fu = u - fu0;
  const fv = v - fv0;
  const x0 = fu0 & 63;
  const x1 = (x0 + 1) & 63;
  const y0 = (fv0 & 63) << 6;
  const y1 = (y0 + 64) & 4095;
  const a = grainMap[y0 + x0];
  const b = grainMap[y1 + x0];
  const top = a + (grainMap[y0 + x1] - a) * fu;
  return top + (b + (grainMap[y1 + x1] - b) * fu - top) * fv;
}
/**
 * CRISP: the last of the way down, rock and snow are drawn a cell at a time instead of shaded smoothly between the samples:
 * stepped tones with no dither, a hard ragged edge where the snow gives way to rock, and loose stones as single cells, thick
 * under the faces they fell from. The grain is read at its nearest point, off the ground, so it stays put as the camera moves.
 */
const CRISP_FROM = 0.0095;
const CRISP_FULL = 0.0075;
// Round eight: the cell-by-cell ground from much higher up, over all the land.
const CRISP_FROM_EIGHT = 0.045;
const CRISP_FULL_EIGHT = 0.034;
/** Added to a place on the grain's map (a multiple of its side) so it is above nought at any scale read there. */
const GRAIN_LIFT = 2 ** 29;
/** A stone's rank at each point of the grain's map (0 the first to show, 255 the last). */
const stoneMap: Uint8Array = (() => {
  const out = new Uint8Array(GRAIN_W * GRAIN_W);
  for (let y = 0; y < GRAIN_W; y += 1) for (let x = 0; x < GRAIN_W; x += 1) out[y * GRAIN_W + x] = hash32(x, y, 4177) >>> 24;
  return out;
})();
/** The grounds drawn so (1): bare rock, snow and ice, and any face steeper than CRISP_STEEP. Never (2) the frost and bare ground an
 * ice world's plains are speckled with, which in hard cells were a checkered cloth. */
const CRISP_OF = new Uint8Array(256);
for (const b of [BIOME.ROCK, BIOME.SNOW, BIOME.ICE]) CRISP_OF[b] = 1;
CRISP_OF[BIOME.COLD_DESERT] = 2;
// (The hued half, hue.ts: biome + BIOMES, drawn alike.)
for (let b = 0; b < BIOMES; b += 1) CRISP_OF[b + BIOMES] = CRISP_OF[b];
/** Round eight: all the land drawn so (the cold desert still not). */
const CRISP_OF_EIGHT = Uint8Array.from(CRISP_OF);
for (let b = 0; b < BIOMES; b += 1) if (CRISP_OF[b] === 0 && !isSea(b)) CRISP_OF_EIGHT[b] = CRISP_OF_EIGHT[b + BIOMES] = 1;
/** Round eight: the greens keep their cell dither (their mottle); the other ground is drawn in flat tones. */
const VEG_OF = new Uint8Array(256);
for (const b of [BIOME.GRASS, BIOME.SAVANNA, BIOME.FOREST, BIOME.BOREAL, BIOME.JUNGLE]) VEG_OF[b] = VEG_OF[b + BIOMES] = 1;
/** Round eight: rock, snow and ice (their soft grain stronger far off). */
const ROCKY_OF = new Uint8Array(256);
for (const b of [BIOME.ROCK, BIOME.SNOW, BIOME.ICE]) ROCKY_OF[b] = ROCKY_OF[b + BIOMES] = 1;
/** Snow and ice of every kind (they stay light under a high sun, check-terrain-snow.cjs). */
/** ICE (`grown/ice.ts`): how steep ice is, as it is drawn, up to where it has no shade, and from where all of it. */
const ICE_EVEN = 0.05;
const ICE_FALLS = 0.125;
/** The sun's height (sine) from which level ice is lit as by day (whole at twice that). */
const ICE_DUSK = 0.09;
const COLD_OF = new Uint8Array(256);
for (const b of [BIOME.SNOW, BIOME.ICE, BIOME.SEA_ICE, BIOME.OLD_ICE, BIOME.DUST_ICE, BIOME.DARK_ICE]) COLD_OF[b] = COLD_OF[b + BIOMES] = 1;
/** Round eight: snow and ice, where its few dark stones lie. */
const LOOSE_OF = new Uint8Array(256);
for (const b of [BIOME.SNOW, BIOME.ICE]) LOOSE_OF[b] = LOOSE_OF[b + BIOMES] = 1;
/** Loose sand (GROWN.dunes, grown/dunes.ts): however steep, no wall and no step of rock is drawn on it. */
const LOOSE_SAND = new Uint8Array(256);
for (const b of [BIOME.THIN_SAND, BIOME.HALF_SAND, BIOME.SALT_SAND, BIOME.LOOSE_SAND]) LOOSE_SAND[b] = LOOSE_SAND[b + BIOMES] = 1;
/** ...and with the bare ground between: no grain, and no dither where one of them meets another, or a dune's clean edge is a row of specks. */
const COMBED = new Uint8Array(256);
for (const b of [BIOME.BARE, BIOME.THIN_SAND, BIOME.HALF_SAND, BIOME.SALT_SAND, BIOME.LOOSE_SAND]) COMBED[b] = COMBED[b + BIOMES] = 1;
/** The same two, by a biome's first colour in the palette (crispBlock holds that, not the biome: no division per cell). */
const ROCKY_ROW = new Uint8Array(TONES * 2 * BIOMES);
const LOOSE_ROW = new Uint8Array(TONES * 2 * BIOMES);
for (let b = 0; b < 2 * BIOMES; b += 1) {
  ROCKY_ROW[b * TONES] = ROCKY_OF[b];
  LOOSE_ROW[b * TONES] = LOOSE_OF[b];
}
/** Round eight's strata on a face: tilted, wavering bands of their own tone; none below steep 1.2. */
function cliffStrata(u: number, v: number, steep: number): number {
  if (!(steep > 1.2)) return 0;
  const sv = v * 0.5 + u * 0.35;
  const sw = sv + 0.45 * Math.sin(sv * 0.37 + 1.3);
  return ((((Math.floor(sw) * 0.618034) % 1) + 1) % 1) * Math.min(1, (steep - 1.2) * 3);
}
/** TERRAIN READABLE: the same between two of its scales, `part` of the way from one to the one twice as fine (they doubled in one step on the way down). */
export function strataBetween(u: number, v: number, steep: number, part: number): number {
  return steep > 1.2 ? cliffStrata(u, v, steep) * (1 - part) + cliffStrata(u * 2, v * 2, steep) * part : 0;
}
const CRISP_STEEP = 0.2;
/** A steep face's rock, by the world's kind (rust-red cliffs on a desert or a metal world). */
const cliffOf = (w: World): number => (isDry(w) || w.kind === 'salt' || w.kind === 'metal' ? BIOME.RUST : isBurning(w) || w.kind === 'shattered' ? BIOME.BASALT : BIOME.ROCK);

/**
 * PALE WORLDS, clean from orbit; both off until the owner has said yes. `ice`: THE FROZEN SEA in flat tones (it was dithered as water is; but water's tones lie close together and ice's far apart, so its dots shouted). `storm`: a storm's cloud dark or light by how strong
 * the storm is there, a cell one or the other; it was two inks dotted into one another.
 */
export const PALE = { ice: false as boolean, storm: false as boolean };
/** From here on a storm's cloud is dark, with PALE.storm. (Most storms never get so strong: their cloud is then as light as any.) */
const STORM_DARK = 0.42;
/**
 * The frozen sea's tones: dark, shade, ONE STEP BETWEEN, light (its lit tone lay so near the light one that only the ring between them showed). Their borders are torn: the light is asked for a little beside the place,
 * by patches fixed to the ground, never by the screen's cells; the finer ones come in as the ground comes near. Null: as it was.
 */
let ICE_TEAR: IceTear | null = null;
/** How far beside the place (in the sea's own tones, times the patch's size), how much of that the next finer patch has, the coarsest patch (waves round a radian) and how many times finer the next. */
const ICE_TORN = 0.72;
const ICE_FALL = 1.6;
const ICE_FROM = 5;
const ICE_FINER = 2.1;
/**
 * SPEED. The two coarsest patches stand still on the ground, so each is worked out once at the crossings of a net (ICE_NET steps along each of a cube's six faces) when somebody first looks there, and read between them from
 * then on. The finer ones are asked for only where they can still bring the place over a border between two tones. (Three and four looks into the noise for every sample cost 1.6 to 1.9 ms from afar.)
 * CLOSE BY those are up to ten, and where the sun stands so that a whole plain lies near a border every sample asked for all of them (1.7 to 2.6 ms). So each tile of the ground keeps their sum, as far as it can hold them, at the
 * crossings of a net of its own (ICE_CELLS a side), worked out where somebody first asks; what is finer still is asked for as before, and moves so little that hardly a sample needs it.
 */
const ICE_NET = 64;
type IceTear = { noise: Noise; net: Float32Array };
const iceNets = new WeakMap<Noise, IceTear>();
const iceTearOf = (noise: Noise): IceTear => {
  let t = iceNets.get(noise);
  if (t === undefined) iceNets.set(noise, (t = { noise, net: new Float32Array(6 * (ICE_NET + 1) * (ICE_NET + 1) * 2).fill(NaN) }));
  return t;
};
const ICE_AT = new Float64Array(3);
const iceCrossing = (t: IceTear, o: number, face: number, i: number, j: number): void => {
  facePoint(face, -1 + (2 * i) / ICE_NET, -1 + (2 * j) / ICE_NET, ICE_AT);
  const f = ICE_FROM * ICE_FINER;
  t.net[o] = snoise(t.noise, ICE_AT[0] * ICE_FROM, ICE_AT[1] * ICE_FROM, ICE_AT[2] * ICE_FROM);
  t.net[o + 1] = snoise(t.noise, ICE_AT[0] * f, ICE_AT[1] * f, ICE_AT[2] * f);
};
/** How much of a patch of `f` waves is shown where a cell covers `fp` radians: all while it is over six cells wide, none under three. */
const icePart = (f: number, fp: number): number => {
  const k = f * fp * 6.25;
  return k <= 1 ? 1 : k >= 2 ? 0 : 2 - k;
};
/** A tile's own net: its cells a side. A patch is held where it is over three of them wide: a cell is two to four of the picture's, so it is one that is shown whole (`icePart`), and what is finer has all but gone. */
const ICE_CELLS = TILE - 1;
const ICE_ROW = ICE_CELLS + 1;
const ICE_HELD = 3.1;
/** For each level: how many patches after the two coarsest its tiles hold; and the wave and the share of the first they don't. */
const ICE_MANY = new Uint8Array(32);
const ICE_NEXT = new Float64Array(32);
const ICE_LEFT = new Float64Array(32);
for (let l = 0; l < 32; l += 1) {
  let f = ICE_FROM * ICE_FINER * ICE_FINER;
  let amp = ICE_TORN / ICE_FROM / ICE_FALL / ICE_FALL;
  for (; f * (2 / 2 ** l / ICE_CELLS) * ICE_HELD <= 1; f *= ICE_FINER, amp /= ICE_FALL) ICE_MANY[l] += 1;
  ICE_NEXT[l] = f;
  ICE_LEFT[l] = amp;
}
const iceHeld = (t: IceTear, tile: Tile, net: Float32Array, i: number, j: number): number => {
  const o = j * ICE_ROW + i;
  const had = net[o];
  if (had === had) return had;
  facePoint(tile.face, tile.a0 + (tile.side * i) / ICE_CELLS, tile.b0 + (tile.side * j) / ICE_CELLS, ICE_AT);
  let sum = 0;
  let f = ICE_FROM * ICE_FINER * ICE_FINER;
  let amp = ICE_TORN / ICE_FROM / ICE_FALL / ICE_FALL;
  for (let n = 0; n < ICE_MANY[tile.level]; n += 1, f *= ICE_FINER, amp /= ICE_FALL) sum += amp * snoise(t.noise, ICE_AT[0] * f, ICE_AT[1] * f, ICE_AT[2] * f);
  return (net[o] = sum);
};
/** ...at a place on the tile, evenly between the crossings round it. */
const iceKept = (t: IceTear, tile: Tile, a: number, b: number): number => {
  const net = tile.tear ?? (tile.tear = new Float32Array(ICE_ROW * ICE_ROW).fill(NaN));
  const u = ((a - tile.a0) / tile.side) * ICE_CELLS;
  const v = ((b - tile.b0) / tile.side) * ICE_CELLS;
  const i = u <= 0 ? 0 : u >= ICE_CELLS ? ICE_CELLS - 1 : u | 0;
  const j = v <= 0 ? 0 : v >= ICE_CELLS ? ICE_CELLS - 1 : v | 0;
  const fu = u - i;
  const fv = v - j;
  return (iceHeld(t, tile, net, i, j) * (1 - fu) + iceHeld(t, tile, net, i + 1, j) * fu) * (1 - fv) + (iceHeld(t, tile, net, i, j + 1) * (1 - fu) + iceHeld(t, tile, net, i + 1, j + 1) * fu) * fv;
};
/** The sea's tone `tv` at a place (its point, where that is on its cube's face, and the tile it is read from), asked for a little beside it. */
const iceTorn = (tv: number, t: IceTear, face: number, a: number, b: number, x: number, y: number, z: number, fp: number, tile: Tile): number => {
  const one = (ICE_TORN / ICE_FROM) * icePart(ICE_FROM, fp);
  // (So light or so dark that no patch reaches a border.)
  if (one <= 0 || tv > 2.3 + (ICE_TORN / ICE_FROM) * 2.7 || tv < 1 - (ICE_TORN / ICE_FROM) * 2.7) return tv;
  const two = (ICE_TORN / ICE_FROM / ICE_FALL) * icePart(ICE_FROM * ICE_FINER, fp);
  const { net } = t;
  const u = (a + 1) * (ICE_NET / 2);
  const v = (b + 1) * (ICE_NET / 2);
  const i = u <= 0 ? 0 : u >= ICE_NET ? ICE_NET - 1 : u | 0;
  const j = v <= 0 ? 0 : v >= ICE_NET ? ICE_NET - 1 : v | 0;
  const o00 = ((face * (ICE_NET + 1) + j) * (ICE_NET + 1) + i) * 2;
  const o01 = o00 + (ICE_NET + 1) * 2;
  if (net[o00] !== net[o00]) iceCrossing(t, o00, face, i, j);
  if (net[o00 + 2] !== net[o00 + 2]) iceCrossing(t, o00 + 2, face, i + 1, j);
  if (net[o01] !== net[o01]) iceCrossing(t, o01, face, i, j + 1);
  if (net[o01 + 2] !== net[o01 + 2]) iceCrossing(t, o01 + 2, face, i + 1, j + 1);
  const w11 = (u - i) * (v - j);
  const w10 = u - i - w11;
  const w01 = v - j - w11;
  const w00 = 1 - w10 - w01 - w11;
  let at = tv + one * (net[o00] * w00 + net[o00 + 2] * w10 + net[o01] * w01 + net[o01 + 2] * w11) + two * (net[o00 + 1] * w00 + net[o00 + 3] * w10 + net[o01 + 1] * w01 + net[o01 + 3] * w11);
  let amp = ICE_TORN / ICE_FROM / ICE_FALL / ICE_FALL;
  let f = ICE_FROM * ICE_FINER * ICE_FINER;
  if (ICE_MANY[tile.level] > 0) {
    const off = at < 1.35 ? at - 1 : at < 2 ? at - 1.7 : at - 2.3;
    if (off > amp * 2.7 || off < -amp * 2.7) return at;
    at += iceKept(t, tile, a, b);
    f = ICE_NEXT[tile.level];
    amp = ICE_LEFT[tile.level];
  }
  for (; f * fp < 0.32; f *= ICE_FINER) {
    // (What this patch and all finer ones can still move it by, and how far the nearest border is.)
    const part = icePart(f, fp);
    const left = f * ICE_FINER * fp < 0.32 ? amp * 2.7 : amp * part;
    const off = at < 1.35 ? at - 1 : at < 2 ? at - 1.7 : at - 2.3;
    if (off > left || off < -left) break;
    at += amp * part * snoise(t.noise, x * f, y * f, z * f);
    amp /= ICE_FALL;
  }
  return at;
};
/** Its tone from the sea's: shade up to 1.7, the step between up to 2.3, from there on light. */
const iceTone = (tv: number): number => (tv < 1 ? tv : tv < 1.7 ? 1 + (tv - 1) / 0.7 : tv < 2.3 ? 2 + (tv - 1.7) / 0.6 : 3 + tv - 2.3);
/** ...and its inks for that. */
const stepIce = (pal: Uint32Array): void => {
  for (const k of [BIOME.SEA_ICE, BIOME.OLD_ICE, BIOME.DUST_ICE, BIOME.DARK_ICE].flatMap((b) => [b * TONES, (b + BIOMES) * TONES])) {
    pal[k + 3] = pal[k + 2];
    pal[k + 2] = mix(pal[k + 1], pal[k + 2], 0.5);
  }
};

/** A plain block's tones, hazed (scratch). */
const TONE_INK = new Uint32Array(TONES);
/** The dither's ends (dither.ts BAYER4's least and most). */
const BAYER_LOW = 0.5 / 16;
const BAYER_HIGH = 15.5 / 16;
/** MAN-MADE's lights: a town's worth of ground (1 / LIGHT_GRID radians), and the share of it that is a town (and a bright one). */
const LIGHT_GRID = 900;
const TOWN = 0.07;
const TOWN_BRIGHT = 0.025;
/** Close in: the share of a town's smaller ground lit anew at each halving (in its middle; none at its edge), and the most halvings. */
const LIGHT_NEW = 0.28;
const LIGHT_HALVINGS = 8;
/**
 * Whether the ground at the unit point (x, y, z), seen with footprint `fp`, is a light: 0 none, 1 dim, 2 bright. From far a
 * town is one square of lights, as it always was; closer in, its ground is halved again and again (never under about a cell
 * and a half), a lit square keeping its light in one quarter of itself and new ones coming on in the dark between, so a town
 * opens into streets of small lights, thick in its middle, each holding its place as the camera comes down.
 */
export function townLight(x: number, y: number, z: number, fp: number): number {
  const gx = x * LIGHT_GRID;
  const gy = y * LIGHT_GRID;
  const gz = z * LIGHT_GRID;
  const bx = Math.floor(gx);
  const by = Math.floor(gy);
  const bz = Math.floor(gz);
  const here = hash32(bx | 0, by | 0, bz | 0) / 4294967296;
  if (here >= TOWN) return 0;
  let lit = here < TOWN_BRIGHT ? 2 : 1;
  const halvings = Math.min(LIGHT_HALVINGS, Math.floor(Math.log2(1 / (LIGHT_GRID * 1.5 * fp))));
  if (!(halvings > 0)) return lit;
  faceOf(x, y, z);
  const face = FA[0] * 64;
  const n = LIGHT_GRID * (1 << halvings);
  const u = Math.floor((FA[1] + 1) * n);
  const v = Math.floor((FA[2] + 1) * n);
  const dx = gx - bx - 0.5;
  const dy = gy - by - 0.5;
  const dz = gz - bz - 0.5;
  const share = LIGHT_NEW * (1.1 - 2.2 * (dx * dx + dy * dy + dz * dz));
  for (let k = 1; k <= halvings; k += 1) {
    const cu = u >> (halvings - k);
    const cv = v >> (halvings - k);
    if (lit > 0 && (hash32(cu >> 1, cv >> 1, face + 32 + k) & 3) !== ((cu & 1) | ((cv & 1) << 1))) lit = 0;
    if (lit === 0) {
      const own = hash32(cu, cv, face + k) / 4294967296;
      if (own < share) lit = own < share * 0.35 ? 2 : 1;
    }
  }
  return lit;
}

/** Per biome: a sea, may have lights, glows (tables, so the cell loop asks no Set). */
const SEA_OF = new Uint8Array(256);
const LIGHTS_OF = new Uint8Array(256);
const GLOW_OF = new Uint8Array(256);
for (let b = 0; b < BIOMES; b += 1) {
  SEA_OF[b] = isSea(b) ? 1 : 0;
  LIGHTS_OF[b] = lightsCanBe(b) ? 1 : 0;
  GLOW_OF[b] = GLOWS.has(b) ? 1 : 0;
  // The hued half (hue.ts) alike.
  SEA_OF[b + BIOMES] = SEA_OF[b];
  LIGHTS_OF[b + BIOMES] = LIGHTS_OF[b];
  GLOW_OF[b + BIOMES] = GLOW_OF[b];
}

/**
 * THE SUN ON THE SEA: light on water, never a disc. A sample keeps how much of the sea there glints (GLINT_MOST where the
 * sun's reflection falls, thinning out with the slope a wave would need to catch it); a cell of it is lit where its own
 * ripple, or one of the two on its left, is turned the sun's way just now, so the light is short flat dashes. The ripples
 * are the sea's own (a hash of where they are, about a cell and a half wide from wherever they are seen) and turn slowly.
 */
const GLINT_MOST = 0.72;
const GLINT_THIN = 185;
const GLINT_LEAST = 0.025;
/**
 * The next block of a row, from `bi` on, with more than `least` at any of its four corners (GW - 1: none any more). `row`: the first sample of its upper corners. (A sun's glitter lies in a narrow piece of sea, and was looked for in all
 * nine thousand blocks of every picture, four questions each.)
 */
function nextOver(of: Float32Array, row: number, wide: number, bi: number, least: number): number {
  const low = row + wide;
  for (let g = bi; g < wide; g += 1) if (of[row + g] > least || of[low + g] > least) return g > bi ? g - 1 : g;
  return wide - 1;
}
const GLINT_NONE = 1 + (Math.log((GLINT_LEAST * 0.5) / GLINT_MOST) - 0.01) / GLINT_THIN;
/** Of the lit, the brightest (this share of the share: many in the middle, next to none at the edge), and how many more are a sheen. */
const GLINT_BRIGHT = 0.8;
const GLINT_SHEEN = 2;
const RIPPLE_WIDE = 1.1;
/** How fast a ripple turns (turns a second). */
const RIPPLE_SLOW = 0.025;

/** The last two ripples of the block before, on each of its rows (scratch: more than a block's rows, SN). */
const RAN = new Int32Array(16);
const RAN_2 = new Int32Array(16);

/**
 * How far the ripple at a place (in ripples, RIPPLE_FROM added so none is below nought) is from turned the sun's way: 0 to
 * 65535, evenly. `time` in 65536ths of a turn (whole numbers throughout: this is asked of every cell of the glint).
 */
const RIPPLE_FROM = 8388608;
const RIPPLE_SHARE = 3 / 65536;
function rippleAt(x: number, y: number, z: number, time: number): number {
  const at = hash32(x | 0, y | 0, z | 0);
  const way = ((at >>> 16) + (Math.imul(time, 180 + (at & 127)) >>> 8)) & 65535;
  return way < 32768 ? way * 2 : 131071 - way * 2;
}

/** A colour's light, 0 to 255. */
const lumaOf = (c: number): number => 0.3 * (c & 255) + 0.59 * ((c >>> 8) & 255) + 0.11 * ((c >>> 16) & 255);
/** A colour drawn in tone `a`, `part` of the way (0 to 1) to tone `b`, as light or dark against it as it was. */
function evened(c: number, a: number, b: number, part: number): number {
  const lift = (at: number): number => {
    const [v, was] = [(c >>> at) & 255, (a >>> at) & 255];
    return Math.min(255, Math.max(0, Math.round(v + (((b >>> at) & 255) - was) * part * Math.min(1.5, (v + 1) / (was + 1)))));
  };
  return pixel(lift(0), lift(8), lift(16));
}
/** Two pixels blended, `t` (0 to 1) of the way to the second: integer arithmetic, for the cell loop. */
function blend(from: number, to: number, t: number): number {
  const k = t <= 0 ? 0 : t >= 1 ? 256 : (t * 256) | 0;
  const ik = 256 - k;
  const rb = ((((from & 0xff00ff) * ik + (to & 0xff00ff) * k) >>> 8) & 0xff00ff) >>> 0;
  const g = ((((from & 0xff00) * ik + (to & 0xff00) * k) >>> 8) & 0xff00) >>> 0;
  return (0xff000000 | rb | g) >>> 0;
}

/**
 * How far the world being drawn keeps its ground's own hue under the haze, 0 to 1 (set each draw: hue.ts's worlds, and only
 * from inside their air. From orbit the edge's haze still leans to the planet's own colour, so it keeps one colour there).
 */
let keepHue = 0;
/**
 * The haze over a cell of ground (clouds take the haze as it is), `part` of the way to the haze's colour `sky`. On a world the hue rule colours
 * (coordinator-1211, 12-13: "keep the far ground's own hue, and haze it by lightness and distance only") only the haze's
 * lightness reaches it: darker by scaling, lighter toward white, so red highlands stay red all the way out.
 */
function veil(from: number, sky: number, part: number): number {
  if (keepHue <= 0) return blend(from, sky, part);
  const r = from & 255;
  const g = (from >>> 8) & 255;
  const b = (from >>> 16) & 255;
  const own = r * 77 + g * 150 + b * 29;
  const its = (sky & 255) * 77 + ((sky >>> 8) & 255) * 150 + ((sky >>> 16) & 255) * 29;
  const by = (its - own) * (part >= 1 ? 1 : part);
  const kept = by <= 0 ? blend(0xff000000, from, own > 0 ? (own + by) / own : 1) : blend(from, 0xffffffff, by / (65280 - own));
  return keepHue >= 1 ? kept : blend(blend(from, sky, part), kept, keepHue);
}

// ------------------------------------------------------------------------------------------ TERRAIN READABLE (read.ts)
/** No dither at all, in BAYER4's place: every cell of the ground picks as its neighbour does. */
const FLAT: readonly number[] = BAYER4.map(() => 0.5);
/** The kind of ground among a tile's four samples (`k` the first, each with its share): the one with most of it, so an edge runs smoothly between them and stays where it is. */
function kindIn(t: Tile, k: number, w00: number, w10: number, w01: number, w11: number): number {
  const B = t.biome;
  const a = B[k];
  const b = B[k + 1];
  const c = B[k + TL];
  const d = B[k + TL + 1];
  if (a === b && a === c && a === d) return a;
  let best = a;
  let most = w00 + (b === a ? w10 : 0) + (c === a ? w01 : 0) + (d === a ? w11 : 0);
  if (b !== a) {
    const n = w10 + (c === b ? w01 : 0) + (d === b ? w11 : 0);
    if (n > most) {
      most = n;
      best = b;
    }
  }
  if (c !== a && c !== b) {
    const n = w01 + (d === c ? w11 : 0);
    if (n > most) {
      most = n;
      best = c;
    }
  }
  return d !== a && d !== b && d !== c && w11 > most ? d : best;
}
/** ...at a cell between four of the picture's samples (`s00` the first; fu, fv across them), read off the ground itself: the cells of an edge never wait for the samples to move. */
function kindAt(s00: number, GW: number, fu: number, fv: number, cliff: number): number {
  const s10 = s00 + 1;
  const s01 = s00 + GW;
  const s11 = s01 + 1;
  const near = fu > 0.5 ? (fv > 0.5 ? s11 : s10) : fv > 0.5 ? s01 : s00;
  let t = sTile[s00];
  const q = sTile[s10];
  const p = sTile[s01];
  const o = sTile[s11];
  if (t === null || q === null || p === null || o === null || t.face !== q.face || t.face !== p.face || t.face !== o.face) return sBiome[near];
  const w00 = (1 - fu) * (1 - fv);
  const w10 = fu * (1 - fv);
  const w01 = (1 - fu) * fv;
  const w11 = fu * fv;
  if (cliff >= 0 && sSteep[s00] * w00 + sSteep[s10] * w10 + sSteep[s01] * w01 + sSteep[s11] * w11 > 0.45) return cliff;
  const a = sA[s00] * w00 + sA[s10] * w10 + sA[s01] * w01 + sA[s11] * w11;
  const b = sB[s00] * w00 + sB[s10] * w10 + sB[s01] * w01 + sB[s11] * w11;
  if (!holds(t, a, b)) {
    if (holds(q, a, b)) t = q;
    else if (holds(p, a, b)) t = p;
    else if (holds(o, a, b)) t = o;
    else return sBiome[near];
  }
  const u = ((a - t.a0) / t.side) * STEPS;
  const v = ((b - t.b0) / t.side) * STEPS;
  const i = u >= STEPS ? STEPS - 1 : u | 0;
  const j = v >= STEPS ? STEPS - 1 : v | 0;
  const x = u - i;
  const y = v - j;
  const kind = kindIn(t, j * TL + i, (1 - x) * (1 - y), x * (1 - y), (1 - x) * y, x * y);
  return SEA_OF[kind] === 0 && sHued[s00] * w00 + sHued[s10] * w10 + sHued[s01] * w01 + sHued[s11] * w11 > 0.5 ? kind + BIOMES : kind;
}
/** `kindAt` for every cell of a block at once, into KINDS (eight a row): its cells are walked across the tile (or tiles) they lie in, and the four samples of it round a cell read again only when the next cell has others. */
const KINDS = new Uint8Array(64);
/** Per kind of land, the same in its world's own hue; water as it is. */
const TINTED = Uint8Array.from({ length: 256 }, (_, b) => (b < BIOMES && !isSea(b) ? b + BIOMES : b));
/**
 * A tile's kinds of ground between its samples (`kindIn` at each place), worked out once and kept with it, KINDS_FINE a step each way: it lies on the ground, so it is as
 * steady as asking anew for every cell of every picture, which was the dearest thing in a picture from high up. Read where a place of it is at most a cell long (coarser, an edge came in steps and flickered more), or from high up (`CL.near` false) a cell and a half, where that made no difference.
 */
const KINDS_FINE = 4;
const FINE_LEAST = 0.25;
const FINE_LEAST_HIGH = 0.16;
function fineOf(t: Tile): Uint8Array {
  const n = STEPS * KINDS_FINE;
  const out = new Uint8Array(n * n);
  const B = t.biome;
  for (let j = 0; j < STEPS; j += 1) {
    for (let i = 0; i < STEPS; i += 1) {
      const k = j * TL + i;
      const one = B[k];
      const same = one === B[k + 1] && one === B[k + TL] && one === B[k + TL + 1];
      for (let y = 0; y < KINDS_FINE; y += 1) {
        const g = (y + 0.5) / KINDS_FINE;
        const at = (j * KINDS_FINE + y) * n + i * KINDS_FINE;
        for (let x = 0; x < KINDS_FINE; x += 1) {
          const f = (x + 0.5) / KINDS_FINE;
          out[at + x] = same ? one : kindIn(t, k, (1 - f) * (1 - g), f * (1 - g), (1 - f) * g, f * g);
        }
      }
    }
  }
  t.kinds = out;
  return out;
}
function kindsOf(s00: number, GW: number, SN: number, steepest: number): void {
  const s10 = s00 + 1;
  const s01 = s00 + GW;
  const s11 = s01 + 1;
  // (An import, and a sample list, is looked up anew at every use: once each, here.)
  const N = STEPS;
  const W = TL;
  const SEA = SEA_OF;
  const OUT = KINDS;
  const tinted = TINTED;
  const LAND = BIOMES;
  const first = sTile[s00];
  const q = sTile[s10];
  const p = sTile[s01];
  const o = sTile[s11];
  const per = 1 / SN;
  if (first === null || q === null || p === null || o === null || first.face !== q.face || first.face !== p.face || first.face !== o.face) {
    for (let y = 0; y < SN; y += 1) for (let x = 0; x < SN; x += 1) OUT[(y << 3) | x] = sBiome[x * per > 0.5 ? (y * per > 0.5 ? s11 : s10) : y * per > 0.5 ? s01 : s00];
    return;
  }
  let t: Tile = first;
  let B = t.biome;
  let a0 = t.a0;
  let b0 = t.b0;
  let scale = N / t.side;
  const a00 = sA[s00], a10 = sA[s10], a01 = sA[s01], a11 = sA[s11];
  const b00 = sB[s00], b10 = sB[s10], b01 = sB[s01], b11 = sB[s11];
  const h00 = sHued[s00], h10 = sHued[s10], h01 = sHued[s01], h11 = sHued[s11];
  // (Its cells lie between its samples: all of them in the first one's tile where that holds the four.)
  const many = (first !== q && !holds(first, a10, b10)) || (first !== p && !holds(first, a01, b01)) || (first !== o && !holds(first, a11, b11));
  const e00 = sSteep[s00], e10 = sSteep[s10], e01 = sSteep[s01], e11 = sSteep[s11];
  // (All of it in the world's own hue, or none, or an edge of that too in it.)
  // (Rock on a steep face: nothing between the four is steeper than the steepest of them.)
  const cliff = steepest >= 0 && (e00 > 0.45 || e10 > 0.45 || e01 > 0.45 || e11 > 0.45) ? steepest : -1;
  const own = h00 > 0.5 && h10 > 0.5 && h01 > 0.5 && h11 > 0.5;
  const hued = !own && (h00 > 0.5 || h10 > 0.5 || h01 > 0.5 || h11 > 0.5);
  const ax = (a10 - a00) * per;
  const bx = (b10 - b00) * per;
  const ay = (a01 - a00) * per;
  const by = (b01 - b00) * per;
  const least = ((CL.near ? FINE_LEAST : FINE_LEAST_HIGH) * first.side) / N;
  if (cliff < 0 && ax * ax + bx * bx > least * least && ay * ay + by * by > least * least) {
    const n = N * KINDS_FINE;
    let F = first.kinds ?? fineOf(first);
    let per4 = n / first.side;
    for (let y = 0; y < SN; y += 1) {
      const fv = y * per;
      let a = a00 + (a01 - a00) * fv;
      const da = (a10 + (a11 - a10) * fv - a) * per;
      let b = b00 + (b01 - b00) * fv;
      const db = (b10 + (b11 - b10) * fv - b) * per;
      for (let x = 0; x < SN; x += 1, a += da, b += db) {
        if (many) {
          const its = holds(first, a, b) ? first : holds(q, a, b) ? q : holds(p, a, b) ? p : holds(o, a, b) ? o : null;
          if (its === null) {
            OUT[(y << 3) | x] = sBiome[x * per > 0.5 ? (fv > 0.5 ? s11 : s10) : fv > 0.5 ? s01 : s00];
            continue;
          }
          if (its !== t) {
            t = its;
            F = t.kinds ?? fineOf(t);
            a0 = t.a0;
            b0 = t.b0;
            per4 = n / t.side;
          }
        }
        const u = (a - a0) * per4;
        const v = (b - b0) * per4;
        const kind = F[(v >= n ? n - 1 : v | 0) * n + (u >= n ? n - 1 : u | 0)];
        OUT[(y << 3) | x] = own ? tinted[kind] : hued && SEA[kind] === 0 && (h00 * (1 - x * per) + h10 * x * per) * (1 - fv) + (h01 * (1 - x * per) + h11 * x * per) * fv > 0.5 ? kind + LAND : kind;
      }
    }
    return;
  }
  // (The four samples in hand: where the first lies, their kinds; `sort` 1 all of a kind, 2 of two, 3 more.)
  let at = -1;
  let ka = 0;
  let kz = 0;
  let sort = 1;
  let m10 = 0;
  let m01 = 0;
  let m11 = 0;
  for (let y = 0; y < SN; y += 1) {
    const fv = y * per;
    let a = a00 + (a01 - a00) * fv;
    const da = (a10 + (a11 - a10) * fv - a) * per;
    let b = b00 + (b01 - b00) * fv;
    const db = (b10 + (b11 - b10) * fv - b) * per;
    for (let x = 0; x < SN; x += 1, a += da, b += db) {
      const out = (y << 3) | x;
      if (cliff >= 0 && (e00 * (1 - x * per) + e10 * x * per) * (1 - fv) + (e01 * (1 - x * per) + e11 * x * per) * fv > 0.45) {
        OUT[out] = cliff;
        continue;
      }
      if (many) {
        const its = holds(first, a, b) ? first : holds(q, a, b) ? q : holds(p, a, b) ? p : holds(o, a, b) ? o : null;
        if (its === null) {
          OUT[out] = sBiome[x * per > 0.5 ? (fv > 0.5 ? s11 : s10) : fv > 0.5 ? s01 : s00];
          continue;
        }
        if (its !== t) {
          t = its;
          B = t.biome;
          a0 = t.a0;
          b0 = t.b0;
          scale = N / t.side;
          at = -1;
        }
      }
      const u = (a - a0) * scale;
      const v = (b - b0) * scale;
      const i = u >= N ? N - 1 : u | 0;
      const j = v >= N ? N - 1 : v | 0;
      const k = j * W + i;
      if (k !== at) {
        at = k;
        ka = kz = B[k];
        const kb = B[k + 1];
        const kc = B[k + W];
        const kd = B[k + W + 1];
        m10 = kb === ka ? 1 : 0;
        m01 = kc === ka ? 1 : 0;
        m11 = kd === ka ? 1 : 0;
        if (m10 + m01 + m11 === 3) sort = 1;
        else {
          kz = m10 === 0 ? kb : m01 === 0 ? kc : kd;
          sort = (m01 === 1 || kc === kz) && (m11 === 1 || kd === kz) ? 2 : 3;
        }
      }
      let kind = ka;
      if (sort !== 1) {
        const f = u - i;
        const g = v - j;
        if (sort === 2) {
          // (Two kinds: the one with half of it.)
          if ((1 - f + m10 * f) * (1 - g) + (m01 * (1 - f) + m11 * f) * g < 0.5) kind = kz;
        } else kind = kindIn(t, k, (1 - f) * (1 - g), f * (1 - g), (1 - f) * g, f * g);
      }
      if (own) kind = tinted[kind];
      else if (hued && SEA[kind] === 0) {
        const fu = x * per;
        if ((h00 * (1 - fu) + h10 * fu) * (1 - fv) + (h01 * (1 - fu) + h11 * fu) * fv > 0.5) kind += LAND;
      }
      OUT[out] = kind;
    }
  }
}
const holds = (t: Tile, a: number, b: number): boolean => a >= t.a0 && a <= t.a0 + t.side && b >= t.b0 && b <= t.b0 + t.side;
/** CANYONS IN BEDS: how upright (the cosine of its slope) a wall begins to be one, and over how much it is wholly one; its tone facing neither to the sun nor away, how strongly it is told by the sun, and how far to either side. */
const WALL_FROM = 0.96;
const WALL_SPAN = 0.08;
const WALL_LEVEL = 2.6;
const WALL_TELLS = 9;
const WALL_RANGE = 1.8;
/** Whether the beds in the rock made a wall at a sample or the three beside it (`Tile.biomeSlope`). */
const wallHere = (t: Tile, k: number): boolean => t.biomeSlope[k] < 0 || t.biomeSlope[k + 1] < 0 || t.biomeSlope[k + TL] < 0 || t.biomeSlope[k + TL + 1] < 0;
/** The slope and the noise ground's (3 each, into PS) that a tile's parent has where the tile has (i0 + fu, j0 + fv). */
const PS = new Float64Array(6);
function parentSlopes(t: Tile, i0: number, j0: number, fu: number, fv: number): void {
  const p = t.parent as Tile;
  const u = ((t.i & 1) * STEPS + i0 + fu) / 2;
  const v = ((t.j & 1) * STEPS + j0 + fv) / 2;
  const i = u >= STEPS ? STEPS - 1 : u | 0;
  const j = v >= STEPS ? STEPS - 1 : v | 0;
  const x = u - i;
  const y = v - j;
  const w00 = (1 - x) * (1 - y);
  const w10 = x * (1 - y);
  const w01 = (1 - x) * y;
  const w11 = x * y;
  const k = (j * TL + i) * 3;
  const S = p.slope;
  const R = p.raw;
  const d = k + TL * 3;
  PS[0] = S[k + 0] * w00 + S[k + 3] * w10 + S[d + 0] * w01 + S[d + 3] * w11;
  PS[3] = R[k + 0] * w00 + R[k + 3] * w10 + R[d + 0] * w01 + R[d + 3] * w11;
  PS[1] = S[k + 1] * w00 + S[k + 4] * w10 + S[d + 1] * w01 + S[d + 4] * w11;
  PS[4] = R[k + 1] * w00 + R[k + 4] * w10 + R[d + 1] * w01 + R[d + 4] * w11;
  PS[2] = S[k + 2] * w00 + S[k + 5] * w10 + S[d + 2] * w01 + S[d + 5] * w11;
  PS[5] = R[k + 2] * w00 + R[k + 5] * w10 + R[d + 2] * w01 + R[d + 5] * w11;
}
/**
 * THE LIE OF THE COUNTRY round a sample, into BS: the slope that tiles BROAD deep have there, or three over this one from so far out that it is no deeper itself; `own` as the sample's: the way from
 * its parent's to its own. (On the ground, not so many cells wide in the picture: that slid over the land with every step, and the light with it.)
 */
const BROAD = 5;
const broadOf = (level: number): number => Math.max(0, Math.min(BROAD, level - 3));
const BS = new Float64Array(3);
function broadSlopes(t: Tile, i0: number, j0: number, fu: number, fv: number, own: number, eight: boolean): void {
  BS[0] = BS[1] = BS[2] = 0;
  for (let more = 0; more < 2; more += 1) {
    const share = more === 0 ? own : 1 - own;
    if (share <= 0) continue;
    let p = t;
    let ups = 0;
    const to = broadOf(t.level - more);
    while (p.level > to && p.parent !== null) {
      p = p.parent;
      ups += 1;
    }
    const wide = 1 << ups;
    const u = ((t.i & (wide - 1)) * STEPS + i0 + fu) / wide;
    const v = ((t.j & (wide - 1)) * STEPS + j0 + fv) / wide;
    const i = u >= STEPS ? STEPS - 1 : u | 0;
    const j = v >= STEPS ? STEPS - 1 : v | 0;
    const x = u - i;
    const y = v - j;
    const k = (j * TL + i) * 3;
    const d = k + TL * 3;
    for (let n = 0; n < 3; n += 1) {
      const S = p.slope;
      let is = S[k + n] * (1 - x) * (1 - y) + S[k + 3 + n] * x * (1 - y) + S[d + n] * (1 - x) * y + S[d + 3 + n] * x * y;
      if (eight) {
        const R = p.raw;
        is += (R[k + n] * (1 - x) * (1 - y) + R[k + 3 + n] * x * (1 - y) + R[d + n] * (1 - x) * y + R[d + 3 + n] * x * y - is) * 0.85;
      }
      BS[n] += is * share;
    }
  }
}
/** A kind of land in its world's own colour (hue.ts). */
const biomeUnder = (b: number): number => (b < BIOMES ? b + BIOMES : b);
/** The close ground's grain at a place on its map, `rise` of the way from one scale (`g0`) to the next: its bumps and two octaves broader (crispBlock). */
function grainOf(u: number, v: number, g0: number, rise: number): number {
  const at = (k: number): number => grainAt(u * k + GRAIN_LIFT * 0.5, v * k + GRAIN_LIFT * 0.5) * 0.6 + grainAt(u * k * 0.25 + GRAIN_LIFT * 0.125, v * k * 0.25 + GRAIN_LIFT * 0.125) * 0.5;
  return rise <= 0 ? at(g0 * 0.5) : rise >= 1 ? at(g0) : at(g0 * 0.5) * (1 - rise) + at(g0) * rise;
}
/** Whether there is any cloud at all (more than `cloudAt` makes none of). */
/** SECOND SUNS: `sunward` for the brighter of two (`p`), going as that one sets, whatever the other does; `k` of it. */
function shadeTwo(g: Weather, detail: Float32Array, qx: number, qy: number, qz: number, p: readonly [number, number, number], k: number, sunLon: number, drift: number): number {
  const mu = qx * p[0] + qy * p[1] + qz * p[2];
  const high = mu <= 0 ? 0 : mu >= 0.1 ? 1 : mu / 0.1;
  return high * k <= 0 ? -1 : sunward(g, detail, qx, qy, qz, p[0], p[1], p[2], mu, sunLon, drift) * high * k;
}
/** ...and the second sun's reflection on the sea at (hx, hy, hz), seen along (dx, dy, dz): the first's own (GLINT_MOST). */
function glintTwo(hx: number, hy: number, hz: number, dx: number, dy: number, dz: number): number {
  const mu = secondHigh(hx, hy, hz);
  if (mu <= 0) return 0;
  // (Half the way between the eye and the sun, less the eye's own way: |L - d|^2 = 2 - 2 L.d.)
  const half = mu - (hx * dx + hy * dy + hz * dz);
  const far = Math.max(1e-9, 2 - 2 * secondHigh(dx, dy, dz));
  // (Most of a sea has none: told without the root, squared.)
  if (half <= 0 || half * half <= GLINT_NONE * GLINT_NONE * far) return 0;
  const thin = half / Math.sqrt(far);
  const gl = GLINT_MOST * Math.exp((thin - 1) * GLINT_THIN) * secondLit();
  return gl < GLINT_LEAST * 0.5 ? 0 : gl;
}
function anyCloud(g: Weather): boolean {
  for (let n = 0; n < g.cloud.length; n += 1) if (g.cloud[n] > 0.02) return true;
  return false;
}
/** SECOND SUNS: each other sun's disc as it was drawn before the sky went over it, and its glow (the first one's sizes, by its light). */
type Disc = { x: number; y: number; r: number; out: number; glow: number; pale: number; hue: number; shown: number; cells: Map<number, number> };
function discsOf(list: SecondSun['discs'], pixels: Uint32Array, width: number, height: number, white: number, glowOf: (d: OtherSun) => number): Disc[] | null {
  if (list === undefined || list.length === 0) return null;
  return list.map((d) => {
    const r = Math.max(0.5, d.r);
    const cells = new Map<number, number>();
    // (Only what is that sun: a ringed one's dark gap is the sky's, and so is a cell of it that something nearer covers.)
    const least = 0.28 * Math.max(d.ink & 255, (d.ink >>> 8) & 255, (d.ink >>> 16) & 255);
    for (let y = Math.max(0, Math.floor(d.y - r)); y <= Math.min(height - 1, Math.floor(d.y + r)); y += 1) for (let x = Math.max(0, Math.floor(d.x - r)); x <= Math.min(width - 1, Math.floor(d.x + r)); x += 1) {
      const c = pixels[y * width + x];
      const own = r < 1 ? x === Math.floor(d.x) && y === Math.floor(d.y) : (x + 0.5 - d.x) ** 2 + (y + 0.5 - d.y) ** 2 < r * r;
      if (own && Math.max(c & 255, (c >>> 8) & 255, (c >>> 16) & 255) > least) cells.set(y * width + x, c);
    }
    return { x: d.x, y: d.y, r, out: r + (24 + Math.min(r, 60)) * (0.35 + 0.65 * eyeOf(d.lit)), glow: glowOf(d), pale: mix(d.ink, white, 0.6), hue: mix(d.ink, white, 0.25), shown: d.shows, cells };
  });
}
/** How far along the ground a cloud's shadow falls from it (radii, by a sun on the horizon). */
const SHADOW_STEP = 0.035;
/** The sun's height (sine) from which level ground gets no lighter. */
export const LEVEL_SUN = 0.5;
/** How much more strongly a slope is told from level ground by each step of the sun over that: land, and snow (whose level tone goes on rising with the sun: it stays light). */
export const TELL = 2;
export const TELL_SNOW = 1.2;
/** The sun's height (sine) under which a cloud's shadow fades out. */
const SHADOW_LOW = 0.24;
/** ...and under which none is worked out at all (lower than the line into night, whose cells take theirs from samples up to two apart). */
const SHADOW_NONE = -0.07;
/** The cloud (cloudAt's cover, without its finest rags: a shadow is soft) between the ground point q and its sun (P, the sun's height there `mu`). */
function sunward(g: Weather, detail: Float32Array, qx: number, qy: number, qz: number, px: number, py: number, pz: number, mu: number, sunLon: number, drift: number, far = 1): number {
  // (Well into the night none falls: none is looked for.)
  if (mu < SHADOW_NONE) return -1;
  const step = SHADOW_STEP * far;
  const x = qx + (px - mu * qx) * step;
  const y = qy + (py - mu * qy) * step;
  const z = qz + (pz - mu * qz) * step;
  const n = 1 / Math.sqrt(x * x + y * y + z * z);
  return cloudNear(g, detail, x * n, y * n, z * n, sunLon, drift, false);
}
/**
 * The angle of (x, y) as Math.atan2 has it, to a hundred-thousandth: a sixtieth of a point of the clouds' map. (TERRAIN READABLE asks for some thousands of places' latitude and
 * longitude a picture, and the exact ones were a good part of its clouds' cost.)
 */
function angleOf(y: number, x: number): number {
  const p = x < 0 ? -x : x;
  const q = y < 0 ? -y : y;
  const low = q < p;
  const a = low ? q / p : p / (q + 1e-300);
  const s = a * a;
  const t = a * (0.999866 + s * (-0.3302995 + s * (0.180141 + s * (-0.085133 + s * 0.0208351))));
  const up = low ? t : Math.PI / 2 - t;
  const out = x < 0 ? Math.PI - up : up;
  return y < 0 ? -out : out;
}
/** `cloudAt`, its place found by `angleOf`. */
const cloudNear = (g: Weather, detail: Float32Array, x: number, y: number, z: number, sunLon: number, drift: number, whole: boolean): number =>
  cloudOver(g, detail, angleOf(y, Math.sqrt(x * x + z * z)), angleOf(z, x), sunLon, drift, whole);
/** The grain at the last block's right-hand corners, and where that was (crispBlock): the next one's left-hand ones. */
const KEPT = new Float64Array(8);
/** The clumps lying on a kind of ground (read.ts PATTERN_OF), worked out for one block: where its cells read the grain's map, and over what mark a clump stands. */
const CL = { u: 0, v: 0, ux: 0, uy: 0, vx: 0, vy: 0, rise: 0, near: false };
/** How many cells a point of the clumps' map spans, at least (its own bumps are about six points across). */
const CLUMP_CELLS = 0.85;
/** Whether a block's four samples lie on one of the cube's faces. */
function joins(s00: number, GW: number): boolean {
  const face = sTile[s00]?.face;
  return face === sTile[s00 + 1]?.face && face === sTile[s00 + GW]?.face && face === sTile[s00 + GW + 1]?.face;
}
/** False where there are none to lay: the block lies over an edge between two of the cube's faces, whose maps do not join. */
function clumpsOf(s00: number, GW: number, SN: number): boolean {
  if (!joins(s00, GW)) return false;
  const a = sA[s00];
  const b = sB[s00];
  CL.ux = (sA[s00 + 1] - a) / SN;
  CL.uy = (sA[s00 + GW] - a) / SN;
  CL.vx = (sB[s00 + 1] - b) / SN;
  CL.vy = (sB[s00 + GW] - b) / SN;
  // (By the way it changes fastest: toward the horizon the clumps run together rather than shimmer.)
  const most = Math.sqrt(Math.max(CL.ux * CL.ux + CL.vx * CL.vx, CL.uy * CL.uy + CL.vy * CL.vy));
  const want = Math.min(4e6, Math.max(1, 1 / (CLUMP_CELLS * most + 1e-9)));
  const g = 1 << (31 - Math.clz32(want));
  // (One scale of the map over most of each octave, the next coming in over a third of it.)
  CL.rise = Math.min(1, Math.max(0, (want / g - 1.35) * 3));
  CL.u = (a + 2) * g;
  CL.v = (b + 2) * g;
  CL.ux *= g;
  CL.uy *= g;
  CL.vx *= g;
  CL.vy *= g;
  clumpBlock(SN);
  return true;
}
/** The clumps' map: the grain's, four places to each of its points and worked out between them once for all, so a cell reads one number of it (of 127). It lies on the ground as the grain does.
 * For from high up only: its places have corners, so a clump's edge is longer by a fifth and flickers by as much more, which close in can be measured (CLUMP_NEAR). */
const CLUMP_NEAR = 0.11;
const CLUMP_MAP = (() => {
  const out = new Int8Array(256 * 256);
  for (let v = 0; v < 256; v += 1) for (let u = 0; u < 256; u += 1) out[(v << 8) | u] = Math.round(Math.max(-1, Math.min(1, grainAt((u + 0.5) / 4, (v + 0.5) / 4))) * 127);
  return out;
})();
/** The grain under each cell of that block (-1 to 1; eight a row), worked out all at once: for every cell `clumpsOf` says there may be a clump. */
const CLUMPS = new Float32Array(64);
function clumpBlock(SN: number): void {
  const out = CLUMPS;
  const { ux, uy, vx, vy, rise, near } = CL;
  // (Which of the two scales are wanted, the coarse first.)
  const one = rise < 1 ? 1 : 0;
  const two = rise > 0 ? 1 : 0;
  if (!near) {
    const map = CLUMP_MAP;
    const k = 1 / 127;
    for (let y = 0; y < SN; y += 1) {
      let u = (CL.u + uy * y) * 4;
      let v = (CL.v + vy * y) * 4;
      for (let x = 0; x < SN; x += 1, u += ux * 4, v += vx * 4) {
        out[(y << 3) | x] = (one === 0 ? 0 : map[((v & 255) << 8) | (u & 255)] * k * (1 - rise)) + (two === 0 ? 0 : map[(((v * 2) & 255) << 8) | ((u * 2) & 255)] * k * rise);
      }
    }
    return;
  }
  const map = grainMap;
  for (let pass = one === 1 ? 0 : 1; pass <= two; pass += 1) {
    const scale = 1 + pass;
    const share = pass === 0 ? 1 - rise : rise;
    for (let y = 0; y < SN; y += 1) {
      let u = (CL.u + uy * y) * scale;
      let v = (CL.v + vy * y) * scale;
      for (let x = 0; x < SN; x += 1, u += ux * scale, v += vx * scale) {
        // (`grainAt`, on places above nought.)
        const i = u | 0;
        const j = v | 0;
        const fu = u - i;
        const x0 = i & 63;
        const x1 = (i + 1) & 63;
        const y0 = (j & 63) << 6;
        const y1 = (y0 + 64) & 4095;
        const top = map[y0 | x0] + (map[y0 | x1] - map[y0 | x0]) * fu;
        const low = map[y1 | x0] + (map[y1 | x1] - map[y1 | x0]) * fu;
        const at = (y << 3) | x;
        out[at] = (pass === 1 && one === 1 ? out[at] : 0) + (top + (low - top) * (v - j)) * share;
      }
    }
  }
}
/** A kind's mark: the share of the map's points over it is PATTERN_OF's. */
const CLUMP_OVER = (() => {
  const sorted = Float32Array.from(grainMap).sort();
  return Float32Array.from(PATTERN_OF, (share) => (share === 0 ? 9 : sorted[Math.floor((1 - share / 255) * (sorted.length - 1))] * 0.8));
})();

/** ...as this frame has it: what grows shows from any height, what only lies on bare ground comes in close to (else a desert from orbit is all specks). */
const MARKS = new Float32Array(256).fill(9);
function marksAt(near: number, clean: boolean, icy: boolean): void {
  for (let b = 0; b < BIOMES * 2; b += 1) MARKS[b] = CLUMP_OVER[b] + (GREENS.has(b % BIOMES) ? 0 : (1 - near) * 2);
  // (`clean`: a SHATTERED world's dark slabs, lit and shaded with nothing lying on them; the clumps there were laid anew where the close look begins.)
  if (clean) MARKS[BIOME.BASALT] = MARKS[BIOME.BASALT + BIOMES] = 9;
  // (`icy`, ICE: nothing lies on snow or ice: near the ground a clump there was a grey blot with a hard edge.)
  if (icy) for (const b of [BIOME.SNOW, BIOME.ICE]) MARKS[b] = MARKS[b + BIOMES] = 9;
}
/**
 * Per kind of ground, the first kind drawn as it is, by day (the same inks, the same clumps) and in the dark (no more than NIGHT_NEAR of 255 apart, which nobody can see):
 * between two of those there is no edge to work out. Deep sea and sea, ice and snow from afar, most of the land by night.
 */
const BANDED: ReadonlySet<number> = new Set(BELTS.map(([kind]) => kind));
const LIKE = new Uint8Array(256);
const LIKE_DARK = new Uint8Array(256);
const NIGHT_NEAR = 6;
const nearInk = (a: number, b: number): boolean => Math.abs((a & 255) - (b & 255)) <= NIGHT_NEAR && Math.abs(((a >>> 8) & 255) - ((b >>> 8) & 255)) <= NIGHT_NEAR && Math.abs(((a >>> 16) & 255) - ((b >>> 16) & 255)) <= NIGHT_NEAR;
function likesOf(pal: Uint32Array, nightPal: Uint32Array, starPal: Uint32Array, starlit: boolean, lights: boolean, thirst: boolean): void {
  for (let b = 0; b < BIOMES * 2; b += 1) {
    LIKE[b] = LIKE_DARK[b] = b;
    // (A band's ink here is its ink at its strongest.)
    if (thirst && BANDED.has(b % BIOMES)) continue;
    for (let a = 0; a < b && LIKE[b] === b; a += 1) {
      if (LIKE[a] !== a || (thirst && BANDED.has(a % BIOMES)) || SEA_OF[a] !== SEA_OF[b] || GLOW_OF[a] !== GLOW_OF[b] || (MARKS[a] !== MARKS[b] && (MARKS[a] < 1 || MARKS[b] < 1))) continue;
      let same = true;
      for (let n = 0; same && n < TONES; n += 1) same = pal[a * TONES + n] === pal[b * TONES + n];
      if (same) LIKE[b] = a;
    }
    for (let a = 0; a < b && LIKE_DARK[b] === b; a += 1) {
      if (LIKE_DARK[a] !== a || (thirst && BANDED.has(a % BIOMES)) || (starlit && SEA_OF[a] !== SEA_OF[b]) || (lights && LIGHTS_OF[a] !== LIGHTS_OF[b]) || !nearInk(nightPal[a], nightPal[b])) continue;
      let same = true;
      for (let n = 0; starlit && same && n < STARS; n += 1) same = nearInk(starPal[a * STARS + n], starPal[b * STARS + n]);
      if (same) LIKE_DARK[b] = a;
    }
  }
}
/** The most times a picture that stands alone is drawn to have its ground whole (a finer tile is asked for only once its parent is there: 14 levels at the most). */
const WHOLE_MOST = 24;

/** Draw a world over its disc (and its air's rim round it, on empty cells). Returns what it did. */
export function terrainDraw(ts: TerrainState, w: World, pixels: Uint32Array, width: number, height: number, now: GlobeView): DrawStats {
  if (ts.whole !== true) {
    const did = drawOnce(ts, w, pixels, width, height, now);
    LAND.hand?.over?.(w, pixels, width, height); // (LAND FOR EVERYBODY: the new ball, by the patch)
    return did;
  }
  const behind = pixels.slice();
  for (let n = 1; ; n += 1) {
    // (Not a frame of a view at rest or of a fast move, `restStep`: sampled whole and fine.)
    ts.rest = undefined;
    const stats = drawOnce(ts, w, pixels, width, height, { ...now, bakeMs: Infinity });
    const seen = ts.seen.get(w.key) as Seen;
    const { wanted, stale, rivers } = seen.tiles;
    if (n >= WHOLE_MOST || (wanted.length === 0 && stale.length === 0 && !landTurns(seen.tiles) && (rivers.baked || ts.riversOff === true) && seen.detailed >= DETAIL_H)) return stats;
    pixels.set(behind);
  }
}

/**
 * HOLD THE DRAWER. `drawOnce` makes its own functions anew for every picture, and the engine keeps the fast form of a function only as long as somebody holds one of them. Between two pictures
 * nobody did: whenever a great clearing of memory fell there, the next picture was drawn by the slow forms, ten times slower (40 to 80 ms among ones of 12, once or twice on every way down).
 * So the last picture's are held until the next one's are there. They hold that picture's world with them: whoever lets that world go drops them (`let-go.ts`).
 */
let held: { ts: TerrainState; key: string; drawer: readonly unknown[] } | null = null;
/** The drawer let go, if it holds this sky's world `key` (not given: any world of that sky). */
export function dropDrawer(ts: TerrainState, key?: string): void {
  if (held !== null && held.ts === ts && (key === undefined || held.key === key)) held = null;
}

function drawOnce(ts: TerrainState, w: World, pixels: Uint32Array, width: number, height: number, now: GlobeView): DrawStats {
  ts.frame += 1;
  const hidden = warming ? undefined : now.eclipse;
  const sunBehind = hidden === undefined || now.camera === undefined ? null : pixels.slice();
  const frame = ts.frame;
  // (A WORLD FROM AFAR: with that key, whoever draws a world near says how it looks from afar.)
  if (LAND.hand !== null && !warming && LAND.hand.afar(w, now, pixels, width, height)) return { cells: 0, baked: 0, tiles: 0, wanted: 0, deepest: 0, near: false };
  // (FLY THE LAND: null but with its key: how far the camera is lifted where the card draws the ground, and here only the sky is.)
  const lift = LAND.hand === null || warming ? null : LAND.hand.takes(w, now, width, height);
  const seen = seenOf(ts, w, now);
  const wt = seen.tiles;
  const { air, detail, read } = seen;
  // (THIRST: changed from block to block, `bandsFor`.)
  let { pal, nightPal, starPal } = seen;
  const { thirst } = w;
  const eight = w.eight;
  const crispOf = eight ? CRISP_OF_EIGHT : CRISP_OF;
  // THE HUE RULE (hue.ts): a graded world's land takes its hued half by a ground-tied dither along the world's field.
  const hue = hueOf(w);
  const graded = hue.look === 'graded';
  if (seen.detailed < DETAIL_H) {
    const to = warming || width * height > BIG_SCREEN ? Math.min(DETAIL_H, seen.detailed + DETAIL_H / DETAIL_SHARES) : DETAIL_H;
    detailRows(w, detail, seen.detailed, to);
    seen.detailed = to;
  }
  // (TURNS T5: a re-made climate takes its slice of the baking first.)
  const turning = warming ? 0 : turnSome(ts, now.bakeMs ?? BAKE_MS, now.now ?? now0);
  // (Whole at once: by this thread, no helper's answer coming later, and none of it dissolving in.)
  if (ts.whole === true) wt.hand = null;
  const baked = warming || lift !== null ? 0 : bakeSome(wt, ts.whole === true ? -Infinity : now.clock, Math.max(0, (now.bakeMs ?? BAKE_MS) - turning), now.now ?? now0, frame);
  // LIFE SEEN FROM AFAR: this ground as far grown as life has come over it; a view held at rest is taken anew for it.
  if (!warming && growLand(wt, aliveOf(ts.alive, w.key))) ts.rest = undefined;
  // FIRE AND TIME: the land's past, worked out in a helper for where the view stands (nothing of it is drawn yet).
  if (GROWN_FIRE.on && w.grown && !warming && ts.whole !== true && now.camera !== undefined) firePast.now?.look(w, wt.rivers, now.camera.px, now.camera.py, now.camera.pz, now.airClock ?? now.clock, (now.now ?? now0)() / 1000);
  // T7 SPEED: at rest, this frame is the view the set of samples in the making is of, and takes a share of them.
  const flowing = read && now.weather !== null && ts.whole !== true ? { ...now, weather: flowOf(seen, now.weather, now.airClock ?? now.clock) } : now;
  const rest = restStep(ts, seen, flowing, width, height, whose === ts);
  const asked = rest === null ? flowing : rest.view;
  // (EYE WORLDS: the clouds stand over the living ring; clear over the scorched middle, thin over the ice.)
  const v = asked.weather !== null && isEyed(w) ? { ...asked, weather: eyeSky(asked.weather) } : asked;
  whose = ts;
  const manmade = v.manmade;
  const black = pixel(0, 0, 0);
  // (WORLDS BY THEIR SUN: cloud, haze and glint are white in that sun's light.)
  const white = whiteBySun(v.palette.white ?? pixel(255, 255, 255), heatHere(w, v));
  let glint = mix(white, v.sun, 0.3);
  let glintSoft = mix(glint, pal[BIOME.SEA * TONES + 3], 0.45);
  let glintFaint = mix(glint, pal[BIOME.SEA * TONES + 3], 0.8);
  const rippleTime = ((now.airClock ?? now.clock) * RIPPLE_SLOW * 65536) | 0;
  const lightOn = mix(v.palette.flavine ?? white, white, 0.35);
  const lightDim = mix(lightOn, black, 0.45);
  // (WORLDS BY THEIR SUN: a cloud is white in its sun's own light; the haze low in the sky, `white`, is that light scattered.)
  const sunWhite = litBySun(v.palette.white ?? pixel(255, 255, 255), heatHere(w, v));
  const cloudLit = mix(v.colour, sunWhite, 0.8);
  const cloudShade = mix(v.colour, sunWhite, 0.5);
  const cloudDusk = mix(mix(air.dusk, white, 0.35), black, 0.25);
  let cloudNight = mix(black, mix(air.night, white, 0.3), 0.2);
  const stormCol = mix(black, mix(v.colour, white, 0.45), 0.7);

  const dusk = air.dusk;

  const { cx, cy, r } = v;
  if (v.frame !== undefined) M.set(v.frame);
  else frameOf(v.spin, v.tilt);
  // T3d, THROUGH A CAMERA: its basis brought from the planet's frame into the facing frame (by M's transpose), so every ray
  // below is the disc's own arithmetic from wherever the camera is. The land turns with the planet for free: the basis is
  // tied to the ground, M to the planet's turn.
  const cam = v.camera;
  const viaCam = cam !== undefined;
  if (GROWN.rain && !warming && lift === null) growFor(w, wt, cam, M, v.away, ts.whole === true);
  softenSnow(seen, (cam === undefined ? v.away : Math.hypot(cam.px, cam.py, cam.pz)) - 1);
  if (cam !== undefined) {
    toFacing(cam.px, cam.py, cam.pz, CE, 0);
    toFacing(cam.rx, cam.ry, cam.rz, CE, 3);
    toFacing(cam.dx, cam.dy, cam.dz, CE, 6);
    toFacing(cam.fx, cam.fy, cam.fz, CE, 9);
  }
  // T5 RAYCAST: how much of the ground's height stands up (0 above RAYCAST_FROM), and the camera lifted over the ground.
  let rayLift = 0;
  // T7 LOOK: how much of the ground's close look is in (0 from RAYCAST_FROM up, 1 at RAYCAST_FULL).
  let closeIn = 0;
  // ...and of the starlight on the night ground (from higher up: the sky's own heights).
  let starIn = 0;
  // ...and of CRISP's.
  let crisp = 0;
  let nearBand = false;
  // A stepped-down ground keeps the INKS of the full one: the close ground's cells (CRISP) take the biome's own colours, never the hue rule's
  // hued half, so where CRISP is left out inside its wide band the samples do the same (else the snow goes lime and the shore green).
  let plainInk = false;
  if (cam !== undefined) {
    const d0 = Math.hypot(CE[0], CE[1], CE[2]);
    const h0 = d0 - 1;
    const rt = (RAYCAST_FROM - h0) / (RAYCAST_FROM - RAYCAST_FULL);
    const rs = rt <= 0 ? 0 : rt >= 1 ? 1 : rt * rt * (3 - 2 * rt);
    rayLift = lift === null ? rs * RELIEF * RELIEF_NEAR * (w.kind === 'shattered' ? STANDS : 1) : 0;
    if (lift !== null) for (let n = 0; n < 3; n += 1) CE[n] *= (d0 + lift) / d0;
    closeIn = rs;
    nearBand = eight && h0 < CRISP_FROM_EIGHT;
    const step = eight && R8.step ? v.crispStep ?? 0 : 0;
    const wide = eight && step === 0;
    const from = wide ? CRISP_FROM_EIGHT : CRISP_FROM;
    const ct = step >= 2 ? 0 : (from - h0) / (from - (wide ? CRISP_FULL_EIGHT : CRISP_FULL));
    crisp = ct <= 0 ? 0 : ct >= 1 ? 1 : ct;
    // (TERRAIN READABLE: the close ground keeps the hue rule's colours, stepped down or not. They went out all at once as the close look came in.)
    // (The close look comes in from 0.045 radii but what it reads was only filled in from RAYCAST_FROM, 0.03: all of it came at once there. A breath of it from
    // where it begins. Only on the kinds new with this: every older one has that jump still, for whoever may change how they are drawn.)
    if (read && crisp > 0 && closeIn === 0 && (w.kind === 'drowned' || w.kind === 'salt' || w.kind === 'shattered')) closeIn = 1e-6;
    plainInk = !read && nearBand && step >= 1 && crisp === 0;
    const st = (STAR_FROM - d0) / (STAR_FROM - STAR_FULL);
    starIn = st <= 0 ? 0 : st >= 1 ? 1 : st * st * (3 - 2 * st);
    // (The clouds catch it best of all: pale over the night ground.)
    if (starIn > 0) cloudNight = mix(cloudNight, mix(black, mix(v.palette['light-blue'] ?? white, white, 0.5), 0.3), starIn);
    if (rayLift > 0) {
      const hx = CE[0] / d0;
      const hy = CE[1] / d0;
      const hz = CE[2] / d0;
      const under = heightAt(wt, M[0] * hx + M[1] * hy + M[2] * hz, M[3] * hx + M[4] * hy + M[5] * hz, M[6] * hx + M[7] * hy + M[8] * hz, Math.max(h0, 1e-6), frame, v.clock, false);
      const k = (d0 + under * rayLift) / d0;
      CE[0] *= k;
      CE[1] *= k;
      CE[2] *= k;
    }
  }
  // ONE LIGHT (one-light.ts): how much of it there is (0: none, and all is as it was): from space, not where the ground's colours are its warmth, nor on a card's ground.
  const one = !ONE_LIGHT.on || v.inks !== undefined || lift !== null ? 0 : oneShare((cam === undefined ? v.away : Math.hypot(CE[0], CE[1], CE[2])) - 1);
  if (one > 0) {
    ({ pal, nightPal } = oneInks(pal, nightPal, seen.soft.at, one));
  }
  dotsFrame(one, read);
  cloudFrame(cloudLit, cloudShade, stormCol, cloudNight, one);
  const camK = Math.tan(v.fovHalf ?? 0.5);
  const persp = viaCam || (Number.isFinite(v.away) && v.away > 1.0001);
  const D = viaCam ? Math.hypot(CE[0], CE[1], CE[2]) : persp ? v.away : 0;
  const kp = persp && !viaCam ? 1 / Math.sqrt(D * D - 1) : 0;
  const focal = viaCam ? r / camK : persp ? r * Math.sqrt(D * D - 1) : r;
  const ll = Math.hypot(v.lx, v.ly, v.lz) || 1;
  const Lx = v.lx / ll;
  const Ly = v.ly / ll;
  const Lz = v.lz / ll;
  // SECOND SUNS: its other sun too, where its ground is drawn the readable way, and on visitors' own by `SECOND_SKY` (without it a second sun lights neither their land nor their sky).
  const second = (read || SECOND_SKY.on) && v.second !== undefined && twoLit(v.second) ? { ...v.second, lit1: eyeOf(v.second.lit1), lit2: eyeOf(v.second.lit2) } : undefined;
  const two = second !== undefined;
  if (second !== undefined) twoFrame(M, [Lx, Ly, Lz], second, v.sun, v.inks === undefined);
  // The sun in the planet's frame.
  const Px = M[0] * Lx + M[1] * Ly + M[2] * Lz;
  const Py = M[3] * Lx + M[4] * Ly + M[5] * Lz;
  const Pz = M[6] * Lx + M[7] * Ly + M[8] * Lz;
  // (GRAND part 6: and what lights its night, the same way.)
  const heart = v.nightFrom;
  const hl = heart === undefined ? 1 : Math.hypot(heart.x, heart.y, heart.z) || 1;
  const heartOn = heart === undefined ? 0 : 1;
  const heartX = heart === undefined ? 0 : (M[0] * heart.x + M[1] * heart.y + M[2] * heart.z) / hl;
  const heartY = heart === undefined ? 0 : (M[3] * heart.x + M[4] * heart.y + M[5] * heart.z) / hl;
  const heartZ = heart === undefined ? 0 : (M[6] * heart.x + M[7] * heart.y + M[8] * heart.z) / hl;
  const sunLon = Math.atan2(Pz, Px);
  // How tall the relief is drawn: from RELIEF_FAR out past 2.4 radii to RELIEF_NEAR at 1.1.
  const near = persp ? Math.min(1, Math.max(0, (2.4 - D) / 1.3)) : 0;
  const reliefFar = eight ? RELIEF_FAR_EIGHT : RELIEF_FAR;
  const icedShade = read && isIced(w);
  const kRelief = RELIEF * (reliefFar + (RELIEF_NEAR - reliefFar) * near);
  const thick = air.thick;
  // (GRAND part 6: at least the lit edge's cells.)
  const edgeOn = thick > 0 && air.height > 0 && r >= EDGE_LEAST;
  // (ONE LIGHT: how wide its air is, in radii, and how far out it is drawn.)
  const airWide = one > 0 && edgeOn ? Math.max(air.height, viaCam ? (airLeast(focal / D) * D) / focal : airLeast(r) / r) : air.height;
  const airEnds = one > 0 && edgeOn ? airTables(air, second === undefined ? Lz : Math.max(Lz, (second.z / (Math.hypot(second.x, second.y, second.z) || 1)) * Math.min(1, second.lit2 / Math.max(1e-6, second.lit1)))) : 0;
  const airTop = one > 0 && edgeOn ? (one < 1 ? Math.max(air.height, airWide * airEnds) : airWide * airEnds) : air.height;
  const reach = edgeOn || (thick > 0 && air.height * r >= 0.75) ? 1 + Math.max(airTop, edgeOn ? EDGE / r : 0) : 1;
  const hazeK = 0.05 + 0.1 * thick;
  const fogOn = thick > 0 && v.fog !== false && isMisty(w);
  // The warm band's share of cells: full from orbit, a third of it close in, where the same band covers a wide stretch of
  // the ground (T3: ATMOSPHERE LOW's sunset read as a heavy orange sweep).
  const duskK = 0.6 * thick * (1 - 0.65 * near) * (1 - one);
  // T4 SKY: how far inside the air the camera is (0 above SKY_FROM, 1 from SKY_FULL down, a smootherstep between), the
  // sun's height over it, the horizon's dip below level, and the sky's colours at the top and the horizon for this sun.
  const skyT = viaCam ? (SKY_FROM - (D - 1)) / (SKY_FROM - SKY_FULL) : 0;
  const skyS = skyT <= 0 ? 0 : skyT >= 1 ? 1 : skyT * skyT * skyT * (skyT * (skyT * 6 - 15) + 10);
  keepHue = hue.look !== 'not' ? skyS : 0;
  // SURFACE SKY: the air's depth from below is each world's own (skycover.ts), and what shows through the sky is what is
  // brighter than it (`covered`); off, the sky as it was.
  const depth = SKYCOVER.on ? airDepth(w) : 0;
  const skyIn = thick > 0 && air.height > 0 ? skyS * (SKYCOVER.on ? depthStrength(depth) : 0.5 + 0.5 * thick) : 0;
  const covered = SKYCOVER.on && skyIn > 0 && viaCam;
  const upX = viaCam ? CE[0] / D : 0;
  const upY = viaCam ? CE[1] / D : 0;
  const upZ = viaCam ? CE[2] / D : 0;
  const mu1 = upX * Lx + upY * Ly + upZ * Lz;
  // (SECOND SUNS: the day here by whichever of two is higher.)
  const mu2 = two ? secondHigh(upX, upY, upZ) : -1;
  const muCam = two ? bothHigh(upX, upY, upZ) : mu1;
  // SURFACE SKY: the aurora's share: at night, under a sky, from a camera near enough a pole to see its ring, as strong as
  // this world's are.
  const camLat = covered ? Math.asin(Math.min(1, Math.abs(M[3] * upX + M[4] * upY + M[5] * upZ))) : 0;
  const aurNight = muCam >= -0.08 ? 0 : muCam <= -0.24 ? 1 : (-0.08 - muCam) / 0.16;
  const aurLat = camLat <= 0.6 ? 0 : camLat >= 0.8 ? 1 : (camLat - 0.6) / 0.2;
  const aurIn = covered && SKYCOVER.aurora ? aurNight * aurLat * skyS * depth * (0.5 + 0.5 * ((hash32(w.seed, 0xa0a) >>> 8) / 16777216)) : 0;
  const dip = viaCam ? -Math.sqrt(Math.max(0, 1 - 1 / (D * D))) : 0;
  // (What lights the night is read only off the sky over the horizon: never what the ground will cover, a sun set behind
  // the world.)
  if (covered) {
    const by = (n: number): number => CE[n] * upX + CE[n + 1] * upY + CE[n + 2] * upZ;
    coverFrame(pixels, width, height, depth, aurIn, { ahead: by(9), right: by(3) * camK, down: by(6) * camK, wide: camK * camK, dip, cx, cy, r });
  }
  // (Deeper overhead, toward the night's air; a pale haze at the horizon, the scattered light lifted toward white.)
  // (Only worked out when the sky is drawn: the disc's frames and airless worlds skip it; credit review of bccd171e.)
  const topOf = (mu: number): number => mix(airAt(air, mu), air.night, 0.2);
  // OVERHEAD: from 25 degrees down the sky up there goes by how much sun still reaches the air over one's head (`overhead.ts`): how much of the day's light a sun at `mu` leaves there, and its ink. Each sun lights it for itself.
  const highOn = covered && EVENING.on && HIGH_AIR.on && v.inks === undefined;
  if (highOn) {
    // (The practice ground's is made up, as all of it is: worked out, its whole climate came in one picture, 48 ms of it on the way into a galaxy.)
    const ozone = warming ? 1 : ozoneOf(w, v.lived);
    if (HIGH === null || HIGH.depth !== depth || HIGH.ozone !== ozone) HIGH = highAirOf(depth, ozone);
  }
  const highEye = (mu: number): number => {
    highAt(HIGH as HighAir, mu, HIGH_NOW);
    return HIGH_NOW[0];
  };
  const highLight = (mu: number): number => (!highOn || mu >= HIGH_FROM ? lightAt(air, mu) : lightAt(air, HIGH_FROM) * highEye(mu));
  const highInk = (mu: number): number => {
    if (!highOn || HIGH === null || mu >= HIGH_FROM) return topOf(mu);
    highAt(HIGH, mu, HIGH_NOW);
    const day = topOf(HIGH_FROM);
    // (As its light goes the night's own comes through; at 25 degrees there is none of that yet.)
    const [full, left] = [lightAt(air, HIGH_FROM), lightAt(air, HIGH_FROM) * HIGH_NOW[0]];
    const much = Math.min(1, ((left / (left + 0.08)) * (full + 0.08)) / full);
    // (From 8 degrees under to 12 over into the very night there was.)
    const deep = Math.min(1, Math.max(0, (mu + 0.208) / 0.07));
    const night = deep >= 1 ? topOf(-0.4) : mix(topOf(mu), topOf(-0.4), deep);
    // (Rounded once: twice, and its cells trembled by a step as the sun sank.)
    const part = (n: number): number => Math.min(255, Math.round(((night >>> (8 * n)) & 255) * (1 - much) + ((day >>> (8 * n)) & 255) * HIGH_NOW[1 + n] * much));
    return pixel(part(0), part(1), part(2));
  };
  let skyTop = skyIn > 0 ? highInk(mu1) : 0;
  // (GRAND part 6: the dusk's red goes out of it as the sun goes on down, so the galaxy rises over a clear dark horizon.)
  const deepNight = muCam >= -0.06 ? 0 : muCam <= -0.22 ? 1 : (-0.06 - muCam) / 0.16;
  // SECOND SUNS: the sky each of two suns makes, by how much light each gives the air here: one down and one up is a day of the one's own colour. `ofTwo`: the second's share.
  let ofTwo = 0;
  let twoSky = 0;
  if (second !== undefined && skyIn > 0) {
    const up1 = Math.min(1, Math.max(0, (mu1 + 0.25) / 0.3));
    const up2 = Math.min(1, Math.max(0, (mu2 + 0.25) / 0.3));
    const by2 = second.lit2 * (0.05 * up2 + lightAt(air, mu2));
    ofTwo = by2 / (by2 + second.lit1 * (0.05 * up1 + lightAt(air, mu1)) + 0.02);
    const high2 = second.lit2 * (0.05 * up2 + highLight(mu2));
    twoSky = up2;
    skyTop = bothInk(skyTop, second.lit1 * (0.05 * up1 + highLight(mu1)), skyInTwo(highInk(mu2), up2), high2);
  }
  // (SURFACE SKY: by night the sky takes the colour of what lights it: a moon's, a galaxy heart's.)
  if (covered && deepNight > 0 && COVER.tint !== 0) skyTop = mix(skyTop, COVER.tint, Math.min(0.35, COVER.scatter * 4) * deepNight);
  // (And its low sky, which the far ground goes off into, is this world's own air's colour, as bright as it was: a cold world's teal, not a grey.)
  // (Under the evening's sky it goes from the one height's to the next: a bin at a time, a sun going down turned the whole low sky from violet to orange from one picture to the next.)
  const skyHue = (mu: number): number => {
    if (!covered || !EVENING.on || !SECOND_SKY.on) return air.sky[airBin(mu)];
    const k = Math.min(AIR_BINS - 1, Math.max(0, ((mu - AIR_LOW) / (1 - AIR_LOW)) * (AIR_BINS - 1))), n = Math.min(AIR_BINS - 2, k | 0);
    return mix(air.sky[n], air.sky[n + 1], k - n);
  };
  let airHue = skyHue(mu1);
  const lowOf = (mu: number, own: number): number => {
    const plain = mix(mix(mix(airAt(air, mu), own, 0.6), white, 0.4), mix(air.night, air.sky[AIR_BINS - 1], 0.6), deepNight);
    return mix(plain, asBright(own, plain), 0.4 * Math.min(1, Math.max(0, mu * 4)));
  };
  let skyLow = skyIn > 0 ? lowOf(mu1, airHue) : 0;
  if (second !== undefined && skyIn > 0) {
    const hue2 = skyHue(mu2);
    const [low1, low2] = [second.lit1 * (0.05 * Math.min(1, Math.max(0, (mu1 + 0.25) / 0.3)) + lightAt(air, mu1)), second.lit2 * (0.05 * twoSky + lightAt(air, mu2))];
    skyLow = bothInk(skyLow, low1, skyInTwo(lowOf(mu2, hue2), twoSky), low2);
    airHue = bothInk(airHue, low1, skyInTwo(hue2, twoSky), low2);
  }
  // (SURFACE SKY: the night sky's own light by what bears on it: thin air near black, deep air blue-black; a moon, a heart,
  // an aurora lift it.)
  const nightLift = covered ? 0.06 + 0.14 * depth + Math.min(0.1, COVER.scatter * 2) * deepNight + 0.05 * aurIn : 0.2;
  // (SURFACE SKY: and after sunset the whole sky keeps a dusk glow, longer under deeper air, so twilight hides the faint.)
  const duskEnd = 0.21 * (0.5 + 0.5 * depth);
  // (Before it has set as well as after, or it would set with a flash.)
  const duskAt = (mu: number): number => (!covered || mu <= -duskEnd ? 0 : mu >= 0 ? 0.5 : 0.5 * (1 + mu / duskEnd) * (1 + mu / duskEnd));
  const dayAt = (mu: number): number => Math.max(lightAt(air, mu), duskAt(mu));
  const dayLit = second === undefined ? dayAt(mu1) : bothStrong(dayAt(mu1) * second.lit1, dayAt(mu2) * second.lit2);
  const skyLit = skyIn > 0 ? nightLift + (1 - nightLift) * dayLit : 0;
  // (OVERHEAD: ...and how much more of the day there is up there than down here, at 25 degrees nothing: the sky's strength straight overhead, and against what is behind it.)
  const highDay = (mu: number): number => (mu >= HIGH_FROM ? dayAt(mu) : dayAt(HIGH_FROM) * highEye(mu));
  // (Never less than there was: from about 8 degrees under what is left of the old dusk stands for the light scattered twice, which this law leaves out.)
  const highMore = !highOn || muCam >= HIGH_FROM ? 0 : 0.55 * Math.max(0, (second === undefined ? highDay(mu1) : bothStrong(highDay(mu1) * second.lit1, highDay(mu2) * second.lit2)) - dayLit);
  const highLit = (1 - nightLift) * highMore;
  // (Its finer tones come in a block at a time, over four degrees: all at once the whole sky changed its grain in one picture. And go out again so, from 8 degrees under to 12: the night is as it was.)
  const fine = highOn && muCam < HIGH_FROM ? Math.max(0, Math.min(1, (HIGH_FROM - muCam) / 0.07, (muCam + 0.208) / 0.07)) : 0;
  /** How many of the fine tones one tone of this block is: 1, or (coarse) as many as make one of the five. */
  const toneOf = (bi: number, bj: number): number => (fine >= 1 || (fine > 0 && ((Math.imul(bi + 1, 0x9e3779b1) ^ Math.imul(bj + 1, 0x85ebca6b)) >>> 24) < fine * 256) ? 1 : SKY_FINE / SKY_STEPS);
  // SECOND SUNS 4: what the air does to each of its suns (`sunair.ts`), and their light for the land.
  // (`EVENING` off: no sun is handed to that air, nothing of it is worked out, and the sky is the one there was.)
  const airSuns: AirSun[] = [];
  if (covered && EVENING.on) {
    airSuns.push({ x: Lx, y: Ly, z: Lz, ink: v.sun, lit: second === undefined ? 1 : second.lit1 });
    if (second !== undefined) {
      // (Each where it truly is: of three suns the ground's second light can lie between two of them, a glow never.)
      for (const s of second.suns?.map((o) => ({ ...o, lit: eyeOf(o.lit) })) ?? [{ x: second.x, y: second.y, z: second.z, ink: second.ink, lit: second.lit2 }]) {
        const ml = Math.hypot(s.x, s.y, s.z) || 1;
        if (airSuns.length < MOST_SUNS && s.lit > 0) airSuns.push({ x: s.x / ml, y: s.y / ml, z: s.z / ml, ink: s.ink, lit: s.lit });
      }
    }
  }
  const airStands = airFrame({ suns: airSuns, up: [upX, upY, upZ], pole: [M[3], M[4], M[5]], dip, cam: CE, camK, depth, dusty: isDry(w), within: covered ? skyS : 0, seed: w.seed, sky: air.sky[AIR_BINS - 1], dusk: air.dusk, white, plain: v.inks !== undefined, unseen: warming });
  const glowing = glows();
  // (In HEAT the ground's colours are its warmth: no sun colours them.)
  const evening = read && v.inks === undefined && evenings();
  // (The ways to them: three numbers each in the facing frame, three in the planet's.)
  const lows = evening ? airSuns.flatMap((s) => [s.x, s.y, s.z, M[0] * s.x + M[1] * s.y + M[2] * s.z, M[3] * s.x + M[4] * s.y + M[5] * s.z, M[6] * s.x + M[7] * s.y + M[8] * s.z]) : [];
  const lowOnes = lows.length / 6;
  WARM_AT.fill(0);
  if (evening) {
    warmFrame(skyS);
  }
  // (Its path on the sea in the colour it has there, on any ground: a white-blue one lay under an orange sky.)
  if (evening || (v.inks === undefined && evenings())) {
    const low = (1 - Math.min(1, Math.max(0, (mu1 - dip) / 0.42))) * skyS;
    // (On visitors' ground the lower it stands the less white there is in it, and the longer its way through the air down along the water: under an orange sky it is orange.)
    const [way, pale] = evening ? [1, 0.35] : [1 + 0.8 * low, 0.35 - 0.3 * low];
    glint = mix(glint, mix(through(v.sun, way / (Math.max(0, mu1 - dip) + 0.025), depth), white, pale), low);
    glintSoft = mix(glint, pal[BIOME.SEA * TONES + 3], 0.45);
    glintFaint = mix(glint, pal[BIOME.SEA * TONES + 3], 0.8);
  }
  // SECOND SUNS: the second one's path of light, by its own height and its own colour (it had the first one's: white under a red sun while the first was up, red under a white one once it was down).
  const paths2 = [glint, glintSoft, glintFaint];
  if (second !== undefined && !evening && v.inks === undefined) {
    const low = evenings() ? (1 - Math.min(1, Math.max(0, (mu2 - dip) / 0.42))) * skyS : 0;
    const own = mix(mix(white, second.ink, 0.3), mix(through(second.ink, (1 + 0.8 * low) / (Math.max(0, mu2 - dip) + 0.025), depth), white, 0.35 - 0.3 * low), low);
    const sea = pal[BIOME.SEA * TONES + 3];
    [paths2[0], paths2[1], paths2[2]] = [own, mix(own, sea, 0.45), mix(own, sea, 0.8)];
  }
  /** ...where `side` of the light laid over it after is the second's (in SIDES, each made once a picture). */
  const pathInks: (number[] | undefined)[] = [];
  const glints2 = (side: number): number[] => {
    const n = (Math.min(1, side) * SIDES + 0.5) | 0;
    return (pathInks[n] ??= evening || v.inks !== undefined ? paths2 : paths2.map((c) => beforeTwo(c, n / SIDES)));
  };
  /** Whether the light on the sea at a sample is the second sun's: the more of its side is that one's than level water there has. */
  // (Of the light the haze leaves there: both shares are less by it, and far out on the water none was the second's.)
  const secondPath = (s: number): boolean => two && sSide[s] > sLevel[s] + ((farHaze > 0 ? 1 - sPart[s] : 1) - sLevel[s]) * 0.15;
  // SECOND SUNS 4: the light that is left as the suns sink (`nightlight.ts`): asked for once any ground in the picture may be in it.
  const darkens = read && covered && v.inks === undefined && muCam < EVEN_FROM + 0.2;
  // (SECOND SUNS 7: under the evening's sky the live ground's slopes have a side by night only from a light that stands there: how much of that is in.)
  const honest = EVENING.on && covered && !read && v.inks === undefined ? skyS : 0;
  let moon: NightLight | null = null;
  let lead = 1;
  const nights = covered ? (v.nightLights ?? []).map((o) => ({ ...o, strength: o.strength * upBy(o.x * upX + o.y * upY + o.z * upZ - dip) })) : [];
  if (darkens || honest > 0) {
    let next: NightLight | null = null;
    for (const o of nights) {
      if (o.strength <= 0.01) continue;
      if (moon === null || o.strength > moon.strength) [next, moon] = [moon, o];
      else if (next === null || o.strength > next.strength) next = o;
    }
    // (Two nearly as bright: both colours, and no side, till one leads.)
    if (moon !== null && next !== null) {
      lead = leads(moon.strength, next.strength);
      moon = { ...moon, ink: mix(mix(moon.ink, next.ink, 0.5), moon.ink, lead) };
    }
  }
  if (!warming) {
    // (Handed on, for a ground of another making.)
    const there = { ink: 0, strength: 0, red: 0 };
    lightsThere(covered ? SUNLIGHT.map((s) => { sunlightAt(s, s.x * upX + s.y * upY + s.z * upZ - dip, there); return { x: s.x, y: s.y, z: s.z, ink: there.ink, strength: there.strength }; }) : [], nights);
  }
  const [moonX, moonY, moonZ] = moon === null ? [0, 0, 0] : [M[0] * moon.x + M[1] * moon.y + M[2] * moon.z, M[3] * moon.x + M[4] * moon.y + M[5] * moon.z, M[6] * moon.x + M[7] * moon.y + M[8] * moon.z];
  const moonSide = moon === null ? 0 : 2.2 * honest * Math.sqrt(moon.strength) * lead;
  const twi1 = thick * Math.max(0, 1 - Math.abs(mu1) / 0.3) * (second === undefined ? 1 : second.lit1);
  const twi2 = second === undefined ? 0 : thick * Math.max(0, 1 - Math.abs(mu2) / 0.3) * second.lit2;
  const twilight = twi1 > twi2 ? twi1 : twi2;
  if (skyIn > 0) SKY_INK.fill(0);
  // GRAND part 6: how much of the ground's haze is in, and how far off the horizon is (radii).
  const farHaze = skyIn > 0 ? HAZE_MOST * skyS * Math.min(1, 0.5 + thick) : 0;
  const skyline = viaCam ? Math.sqrt(Math.max(1e-9, D * D - 1)) : 1;
  // Whether the rim's glow can still be brighter than the sky anywhere (the most it can be against the least the sky can).
  const rimCan = RIM_MOST * (1 - skyS) > 0.5 * skyS * 0.2 * 0.55;
  // (T7 LOOK: coming down under them, the clouds thin off the ground and are gone once it all stands up: they are painted on
  // it, so on a mountain's face they were flat patches. Clouds overhead are the CLOUDS step's.)
  // (TERRAIN READABLE: and where the whole of its weather has no cloud, none is looked for.)
  const cloudy = v.weather !== null && (!read || anyCloud(v.weather));
  const weather = closeIn >= 1 || !cloudy ? null : v.weather;
  // (TERRAIN READABLE: their shadows stay on the ground all the way down: the clouds are overhead then, not gone.)
  const cast = read && cloudy ? v.weather : null;
  const drift = (v.airClock ?? v.clock) * 0.004;
  // T7 CLOUDS: the deck overhead: how much of it is in (0 above it), and its colours: white by day, dark under its thick
  // of it, warm toward sunset, faint by night, paler toward the horizon with the sky.
  const own = LAND.hand?.deck?.(w) ?? null; // (LAND FOR EVERYBODY: over the new land it comes in lower down)
  const over = viaCam && v.weather !== null && skyIn > 0 ? ((own?.from ?? DECK) - (D - 1)) / (own?.fade ?? DECK_FADE) : 0;
  const deckIn = over <= 0 ? 0 : over >= 1 ? 1 : over * over * (3 - 2 * over);
  const deck = deckIn > 0 ? v.weather : null;
  if (deck !== null) {
    const dayK = muCam <= -0.05 ? 0 : muCam >= 0.12 ? 1 : (muCam + 0.05) / 0.17;
    const duskness = Math.max(0, 1 - Math.abs(muCam) / 0.2);
    for (let n = 0; n < DECK_TONES; n += 1) {
      const thickK = n / (DECK_TONES - 1);
      let c = mix(mix(cloudLit, sunWhite, 0.4), mix(skyTop, cloudShade, 0.55), thickK);
      c = mix(mix(cloudNight, black, thickK * 0.45), c, dayK);
      c = mix(c, cloudDusk, duskness * (0.75 - 0.35 * thickK));
      if (two) c = skyInTwo(c, ofTwo * twoSky);
      for (let k = 0; k < DECK_HAZES; k += 1) DECK_INK[n * DECK_HAZES + k] = mix(c, mix(black, skyLow, skyLit), (k / DECK_HAZES) * 0.75);
    }
  }
  if (read) {
    marksAt(viaCam ? Math.min(1, Math.max(0, (0.11 - (D - 1)) / 0.06)) : 0, w.kind === 'shattered', icedShade);
    CL.near = viaCam && D - 1 < CLUMP_NEAR;
    likesOf(pal, nightPal, starPal, starIn > 0, now.manmade, thirst);
  }
  // (TERRAIN READABLE: on a big screen its samples stand as far apart at rest as moving, wider than they did, so at rest the clouds overhead are asked at each of them, and
  // those over the ground from higher up at any time: they look as they did.)
  const deckWhole = read && width * height > BIG_SCREEN && (ts.rest?.fast ?? 0) === 0;
  // (...and over the ground at every other one while the view moves fast, as they were; TERRAIN READABLE: but from orbit, where every other one is too far apart to hold them still.)
  const cloudCoarse = (viaCam && D - 1 < (read && width * height > BIG_SCREEN ? 0.045 : CLOUD_COARSE)) || (width * height > BIG_SCREEN && (ts.rest?.fast ?? 0) > 0 && !(read && D - 1 > 0.7));

  // Through a camera the planet may fill any part of the screen: the whole screen is looked at.
  const x0 = viaCam ? 0 : Math.max(0, Math.floor(cx - r * reach));
  const x1 = viaCam ? width - 1 : Math.min(width - 1, Math.ceil(cx + r * reach));
  const y0 = viaCam ? 0 : Math.max(0, Math.floor(cy - r * reach));
  const y1 = viaCam ? height - 1 : Math.min(height - 1, Math.ceil(cy + r * reach));
  if (x1 < x0 || y1 < y0) return { cells: 0, baked, tiles: wt.count, wanted: wt.wanted.length + wt.stale.length + (wt.rivers.baked ? 0 : 1), deepest: 0, near: false };
  const reach2 = reach * reach;
  let deepest = 0;
  // (TERRAIN READABLE: the same moving as still, always the wide one on a big screen. Going from one to the other drew a quarter of the ground anew at the start
  // and the end of every move; the kinds' edges are read off the ground for every cell, so they are no coarser for it.)
  // The stride for this disc: its cells on the screen, about.
  const disc = viaCam ? width * height : Math.min(Math.PI * r * r, (x1 - x0 + 1) * (y1 - y0 + 1));
  const SN = warming ? STRIDE : disc <= EVERY_CELL ? 1 : disc <= EVERY_OTHER ? 2 : disc > BIG_SCREEN && (read || (ts.rest?.fast ?? 0) > 0) ? STRIDE_FAST : STRIDE;

  // 1. THE SAMPLES: every STRIDE cells, a ray onto the sphere and all that is costly about the ground there. Samples just
  // off the disc are taken at the limb (so a cell at the edge has four to blend), farther ones are not wanted.
  const GW = Math.floor((x1 - x0) / SN) + 2;
  const GH = Math.floor((y1 - y0) / SN) + 2;
  // (A set in the making is taken in the one not drawn, its rows a share a frame, and drawn once it is whole.)
  const front = inHand;
  const begins = rest === null || rest.phase === 0;
  const ends = rest === null || rest.phase === rest.of - 1;
  const row0 = rest === null ? 0 : Math.floor((GH * rest.phase) / rest.of);
  const row1 = rest === null ? GH : Math.floor((GH * (rest.phase + 1)) / rest.of);
  if (rest !== null) takeBank(1 - front);
  grow(GW * GH);
  const lim = 1 + (SN * 1.5) / r;
  const lim2 = lim * lim;
  // T5 RAYCAST: the samples met with the ground's heights, column by column; each column's skyline comes back finer than
  // the rows (so a ridge's line against the sky is placed to the cell; between columns it is drawn straight from one to
  // the next).
  const rayOn = rayLift > 0;
  const rayRows = GH;
  const RC = Math.ceil((GW - 1) / RAYCAST_COLS) + 1;
  RAY_LAST.on = rayOn;
  if (rayOn && begins) {
    if (rayUs.length < GW) rayUs = new Float64Array(GW);
    if (raySky.length < GW) {
      rayTop = new Int32Array(GW);
      raySky = new Float64Array(GW);
    }
    if (rayVs.length < rayRows) rayVs = new Float64Array(rayRows);
    const us = rayUs.subarray(0, RC);
    const vs = rayVs.subarray(0, rayRows);
    for (let c = 0; c < RC; c += 1) us[c] = (x0 + c * RAYCAST_COLS * SN + 0.5 - cx) / r;
    for (let gj = 0; gj < rayRows; gj += 1) vs[gj] = (y0 + gj * SN + 0.5 - cy) / r;
    const groundOf = (x: number, y: number, z: number, fp: number): number =>
      heightAt(wt, M[0] * x + M[1] * y + M[2] * z, M[3] * x + M[4] * y + M[5] * z, M[6] * x + M[7] * y + M[8] * z, fp, frame, v.clock, warming) * rayLift;
    raycastGrid(CE, camK, us, vs, groundOf, RG, (w.kind === 'shattered' ? RAYCAST_MOST * 5 : RAYCAST_MOST) * rayLift, RAYCAST_STEP / RAYCAST_COLS, false, RAYCAST_WALK);
    RAY_CAM.set(CE);
    RAY_LAST.k = camK;
    RAY_LAST.cols = RC;
    RAY_LAST.rows = rayRows;
    for (let c = 0; c < RC; c += 1) {
      let top = rayRows + 1;
      for (let gj = 0; gj < rayRows; gj += 1) {
        if (RG.hit[gj * RC + c] === 1) {
          top = gj;
          break;
        }
      }
      rayTop[c] = top;
    }
    const skyOf = (c: number): number => (RG.top[c] === Infinity ? Infinity : RG.top[c] * r + cy - 0.5 - y0);
    for (let gi = 0; gi < GW; gi += 1) {
      const c = (gi / RAYCAST_COLS) | 0;
      const a = skyOf(c);
      const f = gi / RAYCAST_COLS - c;
      const b = f > 0 ? skyOf(c + 1) : a;
      // (Between a column that meets ground and one that meets none: the one's line, as rayGround takes it.)
      raySky[gi] = a === Infinity ? b : b === Infinity ? a : a + (b - a) * f;
    }
  }
  /** T5 RAYCAST: a sample's ray from the grid into RAY (as camRay would; a miss near a ridge takes the ridge's top). */
  const gridRay = (gi: number, gj: number, u: number, vv: number): boolean => {
    const c = (gi / RAYCAST_COLS) | 0;
    const f = gi / RAYCAST_COLS - c;
    let i = gj * RC + c;
    let met = RG.hit[i] === 1;
    let mid = false;
    if (f > 0) {
      // Between two columns: on the ground at or below the line between their skylines; its point is the two's middle,
      // or the nearer one's where one column meets a ridge in front and the other passes it.
      const j = i + 1;
      const other = RG.hit[j] === 1;
      if (met && other) {
        const ta = RG.t[i];
        const tb = RG.t[j];
        if (ta < tb * RAY_JUMP && tb < ta * RAY_JUMP) mid = true;
        else if (tb < ta) i = j;
      } else if (other) i = j;
      met = (met || other) && gj * SN >= raySky[gi];
    }
    if (met) {
      let dx = CE[9] + (u * CE[3] + vv * CE[6]) * camK;
      let dy = CE[10] + (u * CE[4] + vv * CE[7]) * camK;
      let dz = CE[11] + (u * CE[5] + vv * CE[8]) * camK;
      const n = 1 / Math.sqrt(dx * dx + dy * dy + dz * dz);
      dx *= n;
      dy *= n;
      dz *= n;
      RAY[0] = dx;
      RAY[1] = dy;
      RAY[2] = dz;
      RAY[6] = RG.t[i];
      RAY[7] = 0;
      if (mid) {
        const j = i + 1;
        const x = RG.gx[i] + (RG.gx[j] - RG.gx[i]) * f;
        const y = RG.gy[i] + (RG.gy[j] - RG.gy[i]) * f;
        const z = RG.gz[i] + (RG.gz[j] - RG.gz[i]) * f;
        const k = 1 / Math.sqrt(x * x + y * y + z * z);
        RAY[3] = x * k;
        RAY[4] = y * k;
        RAY[5] = z * k;
        RAY[6] += (RG.t[j] - RG.t[i]) * f;
      } else {
        RAY[3] = RG.gx[i];
        RAY[4] = RG.gy[i];
        RAY[5] = RG.gz[i];
      }
      return true;
    }
    camRay(u, vv, camK);
    // (Between two columns: the one whose ground stands higher.)
    const col = f > 0 && rayTop[c + 1] < rayTop[c] ? c + 1 : c;
    const top = rayTop[col];
    // Within two strides above the ground's line: kept, standing on the ridge's top (so the ridge's cells have samples).
    if (top <= rayRows && gj >= top - 2) {
      const t = top * RC + col;
      RAY[3] = RG.gx[t];
      RAY[4] = RG.gy[t];
      RAY[5] = RG.gz[t];
      RAY[6] = RG.t[t];
      RAY[7] = 0;
    }
    return false;
  };
  const openSky = rayOn && skyIn > 0 && !rimCan;
  // (From outside the air: a ray this far or farther out, at its nearest, shows no ground, no rim and no lit edge.)
  // (ONE LIGHT, speed: whole blocks of its air read between their samples: how high in the air each ray passes, in its widths, and how high the sun stands there; under 0: not known, or, while there is not yet all of this light, some of the old rim lies there.)
  const airy = one > 0 && edgeOn && viaCam && skyIn <= 0;
  const clearAt = 1 + Math.max(thick > 0 ? airTop + (airy ? (SN * 1.5 * D) / focal : 0) : 0, ((Math.max(SN * 1.5, EDGE) + 0.01) * D) / focal);
  const clearOf = D * D - clearAt * clearAt;
  const spaced = viaCam && !rayOn && skyIn <= 0 && deck === null && clearOf > 0;
  const cliff = cliffOf(w);
  const GRAIN_PER = 1 / ROCK_CELLS / 2;
  // T7 SPEED: a row at a time in a function of its own (as the blocks below are): called many times a frame, it is
  // compiled whole; as loops inside this long function the engine kept entering and leaving half-compiled code.
  // (The frame's numbers are read once a row, into locals of the same names: a number out of a closure is unwrapped at
  // every use.)
  // (SECOND SUNS: the clouds' shadows from the brighter of the two, where that one is up.)
  const main = two ? mainSun() : null;
  const mainK = two ? mainShare() : 0;
  ICE_TEAR = PALE.ice && eight && !read && v.inks === undefined ? iceTearOf(w.hillNoise) : null;
  for (let b = 0; b < 256; b += 1) ROW_OF[b] = ICE_TEAR !== null && b < BIOMES && isSeaIce(b) ? STILL : !eight || VEG_OF[b] === 1 ? 16 : 0;
  const sampleNumbers = { read, hue, sA, sB, sHued, sShade, sTile, eight, GW, SN, x0, y0, cx, cy, r, viaCam, rayOn, camK, focal, skyIn, upX, upY, upZ, dip, Lx, Ly, Lz, heartX, heartY, heartZ, heartOn, rimCan, air, skyS, skyLit, twilight, openSky, spaced, clearOf, sMu, sTv, sCloud, sStorm, sGlint, sPart, sHx, sHy, sQx, sQy, sQz, sH, sBiome, sHit, sSx, sSy, raySky, M, CE, RAY, FA, STEPS, TL, SEA_OF, OFF, lim2, persp, kp, D, ML, wt, frame, clock: v.clock, DS, kRelief, closeIn, crisp, sSteep, sGu, sGv, sUnder, starIn, cliff, GRAIN_PER, grainMap, CRISP_OF: crispOf, Px, Py, Pz, weather, cloudCoarse, deck, deckWhole, deckIn, sDeck, detail, sunLon, drift, thick, hazeK, fogOn, farHaze, skyline, edgeOn, two, twi1, twi2, sSide, sLevel, sLight, main, mainK, honest, moonSide, moonX, moonY, moonZ, one, airTop, airWide, airy, sReach };
  loosen('sample', sampleNumbers);
  const sampleRow = (gj: number): void => {
    const { read, hue, sA, sB, sHued, sShade, sTile, eight, GW, SN, x0, y0, cx, cy, r, viaCam, rayOn, camK, focal, skyIn, upX, upY, upZ, dip, Lx, Ly, Lz, heartX, heartY, heartZ, heartOn, rimCan, air, skyS, skyLit, twilight, openSky, spaced, clearOf, sMu, sTv, sCloud, sStorm, sGlint, sPart, sHx, sHy, sQx, sQy, sQz, sH, sBiome, sHit, sSx, sSy, raySky, M, CE, RAY, FA, STEPS, TL, SEA_OF, OFF, lim2, persp, kp, D, ML, wt, frame, clock, DS, kRelief, closeIn, crisp, sSteep, sGu, sGv, sUnder, starIn, cliff, GRAIN_PER, grainMap, CRISP_OF, Px, Py, Pz, weather, cloudCoarse, deck, deckWhole, deckIn, sDeck, detail, sunLon, drift, thick, hazeK, fogOn, farHaze, skyline, edgeOn, two, twi1, twi2, sSide, sLevel, sLight, main, mainK, honest, moonSide, moonX, moonY, moonZ, one, airTop, airWide, airy, sReach } = sampleNumbers;
    const y = y0 + gj * SN;
    const vy = (y + 0.5 - cy) / r;
    let last: Tile | null = null;
    let lastWant = -1;
    for (let gi = 0; gi < GW; gi += 1) {
      const s = gj * GW + gi;
      const x = x0 + gi * SN;
      const ux = (x + 0.5 - cx) / r;
      const q = ux * ux + vy * vy;
      if (!viaCam && q >= lim2) {
        sBiome[s] = OFF;
        continue;
      }
      let met = true;
      if (viaCam) {
        if (openSky && gj * SN < raySky[gi] - SN * 3) {
          // T7 SPEED: clear of the ridges' line by more than the samples kept above it: the sky's, nothing else asked.
          const dx = CE[9] + (ux * CE[3] + vy * CE[6]) * camK;
          const dy = CE[10] + (ux * CE[4] + vy * CE[7]) * camK;
          const dz = CE[11] + (ux * CE[5] + vy * CE[8]) * camK;
          const n = 1 / Math.sqrt(dx * dx + dy * dy + dz * dz);
          sBiome[s] = OFF;
          sMu[s] = ((dx * upX + dy * upY + dz * upZ) * n - dip) / (1 - dip);
          sTv[s] = two ? glowWay(dx * n, dy * n, dz * n, twi1, twi2) : (dx * Lx + dy * Ly + dz * Lz) * n;
          sHit[s] = 1;
          if (deck !== null) sDeck[s] = ((gi | gj) & 1) === 1 && !deckWhole ? DECK_BETWEEN : deckAt(deck, detail, dx * n, dy * n, dz * n, D, sunLon, drift) - (1 - deckIn) * 0.5;
          continue;
        }
        if (spaced) {
          // Speed: well clear of the world and its air (the nearest its ray comes, squared, against that): empty space, nothing else asked. (Exact.)
          const dx = CE[9] + (ux * CE[3] + vy * CE[6]) * camK;
          const dy = CE[10] + (ux * CE[4] + vy * CE[7]) * camK;
          const dz = CE[11] + (ux * CE[5] + vy * CE[8]) * camK;
          const b = CE[0] * dx + CE[1] * dy + CE[2] * dz;
          if (b * b < clearOf * (dx * dx + dy * dy + dz * dz)) {
            sBiome[s] = OFF;
            sHit[s] = 1;
            sTv[s] = -1; // (Not known, whether or not this light is on: a set kept at rest may be drawn once it is.)
            continue;
          }
        }
        // Through a camera: a ray that misses is kept as a sample at the sphere's side only when it passes within about a
        // stride and a half of it (so a cell at the horizon has four to blend), as the disc keeps its limb.
        met = rayOn ? gridRay(gi, gj, ux, vy) : camRay(ux, vy, camK);
        if (deck !== null) {
          if (met) sDeck[s] = NO_DECK;
          else if (((gi | gj) & 1) === 1 && !deckWhole) sDeck[s] = DECK_BETWEEN;
          else {
            const dx = CE[9] + (ux * CE[3] + vy * CE[6]) * camK;
            const dy = CE[10] + (ux * CE[4] + vy * CE[7]) * camK;
            const dz = CE[11] + (ux * CE[5] + vy * CE[8]) * camK;
            const n = 1 / Math.sqrt(dx * dx + dy * dy + dz * dz);
            sDeck[s] = deckAt(deck, detail, dx * n, dy * n, dz * n, D, sunLon, drift) - (1 - deckIn) * 0.5;
          }
        }
        if (!met && (RAY[6] <= 0 || (RAY[7] / RAY[6]) * focal > SN * 1.5)) {
          sBiome[s] = OFF;
          if (skyIn > 0) {
            // T7 SPEED: a sample of the sky keeps its ray (how far up, the cosine from the sun) in sMu and sTv, so the cells
            // between four of them are the sky's without a ray each; sHit 1 where the rim's glow is clearly the fainter.
            const up = (RAY[0] * upX + RAY[1] * upY + RAY[2] * upZ - dip) / (1 - dip);
            const sd = two ? glowWay(RAY[0], RAY[1], RAY[2], twi1, twi2) : RAY[0] * Lx + RAY[1] * Ly + RAY[2] * Lz;
            sMu[s] = up;
            sTv[s] = sd;
            sHit[s] = 1;
            if (rimCan && RAY[7] < air.height) {
              const a = up < 0 ? 0 : up > 1 ? 1 : up;
              const low = (1 - a) * (1 - a) * (1 - a);
              const kR = rimK(air, two ? bothHigh(RAY[3], RAY[4], RAY[5]) : RAY[3] * Lx + RAY[4] * Ly + RAY[5] * Lz, RAY[7]) * (1 - skyS);
              if (kR > 0.8 * skyIn * (skyLit * (0.55 + 0.45 * low) + (sd > 0 ? twilight * sd * sd * low * 1.2 : 0))) sHit[s] = 0;
            }
          } else if (airy) {
            sTv[s] = RAY[6] > 0 && (one >= 1 || (RAY[7] >= air.height && RAY[7] * focal >= EDGE * RAY[6])) ? RAY[7] / airWide : -1;
            sMu[s] = two ? levelLit(RAY[3], RAY[4], RAY[5]) : RAY[3] * Lx + RAY[4] * Ly + RAY[5] * Lz;
            if (two) {
              sLevel[s] = LIT.level;
              sLight[s] = LIT.light;
            }
            sHit[s] = RAY[7] >= airTop && (one >= 1 || RAY[7] * focal >= EDGE * RAY[6]) ? 1 : 0;
          } else {
            sTv[s] = -1;
            sHit[s] = thick === 0 || (RAY[7] >= airTop && (!edgeOn || RAY[7] * focal >= EDGE * RAY[6])) ? 1 : 0; // (Above the air: 1 where its ray is clear of it.)
          }
          continue;
        }
        if (lift !== null) {
          // (FLY THE LAND: the ground is the card's; each cell here asks for itself whether it is sky.)
          sBiome[s] = OFF;
          sHit[s] = 0;
          continue;
        }
      }
      sHit[s] = met ? 1 : 0;
      const bayer = screenBayer(x, y);
      let dx = 0;
      let dy = 0;
      let dz = 1;
      let hx: number;
      let hy: number;
      let hz: number;
      let dist: number;
      if (viaCam) {
        dx = RAY[0];
        dy = RAY[1];
        dz = RAY[2];
        hx = RAY[3];
        hy = RAY[4];
        hz = RAY[5];
        dist = RAY[6];
      } else if (persp) {
        dx = ux * kp;
        dy = vy * kp;
        const n = 1 / Math.sqrt(dx * dx + dy * dy + 1);
        dx *= n;
        dy *= n;
        dz = n;
        const b2 = D * D * (1 - dz * dz);
        dist = D * dz - Math.sqrt(b2 < 1 ? 1 - b2 : 0);
        hx = dist * dx;
        hy = dist * dy;
        hz = -D + dist * dz;
        if (b2 >= 1) {
          const hl = Math.sqrt(hx * hx + hy * hy + hz * hz);
          hx /= hl;
          hy /= hl;
          hz /= hl;
        }
      } else if (q >= 1) {
        const d = Math.sqrt(q);
        hx = ux / d;
        hy = vy / d;
        hz = 0;
        dist = 1;
      } else {
        hx = ux;
        hy = vy;
        hz = -Math.sqrt(1 - q);
        dist = 1;
      }
      const mu = two ? levelLit(hx, hy, hz) : hx * Lx + hy * Ly + hz * Lz;
      if (lowOnes > 0) WARM_AT.fill(0);
      const facing = -(hx * dx + hy * dy + hz * dz);
      const qx = M[0] * hx + M[1] * hy + M[2] * hz;
      const qy = M[3] * hx + M[4] * hy + M[5] * hz;
      const qz = M[6] * hx + M[7] * hy + M[8] * hz;
      let moonOn = moon === null ? 0 : qx * moonX + qy * moonY + qz * moonZ;
      const moonUp = moonOn;
      let hair = 0.5;
      let level = -1;
      let evens = 0;
      faceOf(qx, qy, qz);
      const face = FA[0];
      const a = FA[1];
      const b = FA[2];
      // The footprint of a cell on the ground (radians), and the tile level whose samples are about a stride apart. Toward
      // the limb a cell is stretched one way only (1/facing across the limb, 1 along it): the level is set by the middle of
      // the two (their geometric mean), so coasts along the limb stay sharp.
      const fp = dist / (focal * Math.sqrt(facing > 0.12 ? facing : 0.12));
      // The level is the whole number of halvings up to 2^level >= lx: its bit count, no logarithm.
      if (thirst) sBand[s] = Math.round(strongAt(fp) * BAND_STEPS);
      const lx = 2 / STEPS / (Math.sqrt(1 + a * a + b * b) * (read ? READ_APART : SN) * fp);
      // (TERRAIN READABLE: down to it instead. A tile's samples closer together than the picture's own were met now here, now there as the view
      // moved: the ground shimmered. Its own detail fades in over the octave from its parent's, `own`, so no ring of a finer level is seen.)
      const want = read ? (lx <= 1 ? 0 : lx >= 1 << ML ? ML : 31 - Math.clz32(lx)) : lx <= 1 ? 0 : lx >= 1 << ML ? ML : 32 - Math.clz32(Math.ceil(lx) - 1);
      let t: Tile;
      if (last !== null && lastWant === want && last.face === face && a >= last.a0 && a <= last.a0 + last.side && b >= last.b0 && b <= last.b0 + last.side) t = last;
      else {
        t = finest(wt, face, a, b, want, frame);
        last = t;
        lastWant = want;
      }
      // Arriving: dissolved in from its middle over DISSOLVE (the parent drawn where it has not reached yet).
      const age = clock - t.born;
      let own = 1;
      if (read) {
        if (t.parent !== null) {
          if (t.level === want && lx > 1) own = Math.min(1, (lx / (1 << want) - 1) * 2);
          if (age < DS) own *= age / DS;
        }
      } else if (age < DS && t.parent !== null) {
        const half = t.side / 2;
        const ea = Math.abs(a - (t.a0 + half)) / half;
        const eb = Math.abs(b - (t.b0 + half)) / half;
        if ((ea > eb ? ea : eb) > (age / DS) * 1.3 - bayer * 0.3) t = t.parent;
      }
      if (t.level > deepest) deepest = t.level;
      let fu = ((a - t.a0) / t.side) * STEPS;
      let fv = ((b - t.b0) / t.side) * STEPS;
      fu = fu < 0 ? 0 : fu > STEPS ? STEPS : fu;
      fv = fv < 0 ? 0 : fv > STEPS ? STEPS : fv;
      const i0 = fu >= STEPS ? STEPS - 1 : fu | 0;
      const j0 = fv >= STEPS ? STEPS - 1 : fv | 0;
      fu -= i0;
      fv -= j0;
      const k = j0 * TL + i0;
      const w00 = (1 - fu) * (1 - fv);
      const w10 = fu * (1 - fv);
      const w01 = (1 - fu) * fv;
      const w11 = fu * fv;
      const H = t.height;
      // The biome: one of the four corners, picked by a dither tied to the ground (its edges dithered, and they stay put).
      const gb = read ? 0.5 : groundBayer(t.i * STEPS + i0, t.j * STEPS + j0, fu, fv);
      // (Round eight: a narrow seam between two grounds, the full dither between one green and another.)
      const gn = eight ? 0.5 + (gb - 0.5) * 0.35 : gb;
      let biome = read ? kindIn(t, k, w00, w10, w01, w11) : t.biome[k + (fu > gn ? 1 : 0) + (fv > 1 - gn ? TL : 0)];
      if (read) {
        sA[s] = a;
        sB[s] = b;
        sTile[s] = t;
        sHued[s] = 0;
      } else if (eight) {
        const full = t.biome[k + (fu > gb ? 1 : 0) + (fv > 1 - gb ? TL : 0)];
        if (VEG_OF[biome] === 1 && VEG_OF[full] === 1) biome = full;
      }
      let tv: number;
      let gl = 0;
      let steepAt = -9;
      if (SEA_OF[biome] === 1) {
        // A SEA: flat, its tone by the sun's height; how near the sun's reflection falls (for its glint).
        tv = 0.7 + mu * (mu > 0 ? 2.4 : 5);
        const whole = tv;
        if (ICE_TEAR !== null && isSeaIce(biome)) tv = iceTone(iceTorn(tv, ICE_TEAR, face, a, b, qx, qy, qz, fp, t));
        // (TERRAIN READABLE: one tone by day, darker only as its sun goes down: a line across open water read as a coast.)
        if (read && (mu > 0.12 || darkens)) tv += (2.2 - tv) * (mu > 0.12 ? 1 : skyS); // (Under air it keeps its day tone: what is left of its light then is the sky's, mirrored in it.)
        if (starIn > 0 && mu < DAY_FROM) {
          // By starlight: the sky's own faint light on the water.
          const day = mu < DAY_TO ? 0 : (mu - DAY_TO) / (DAY_FROM - DAY_TO);
          tv = tv * day + (0.55 + 0.9 * starIn) * (1 - day);
        }
        // (ONE LIGHT: torn sea ice keeps its torn places, so much darker than whole ice there as they were.)
        if (one >= 1 && !two && ICE_TEAR === null) tv = LEVEL_AT[((mu + 1) * FINE) | 0];
        else if (one > 0) tv += ((two ? levelTwo() : LEVEL_AT[((mu + 1) * FINE) | 0]) + (ICE_TEAR !== null && isSeaIce(biome) ? Math.min(0, Math.round(tv - iceTone(whole))) : 0) - tv) * one;
        if (mu > 0 && !isSeaIce(biome)) {
          const gx = Lx - dx;
          const gy = Ly - dy;
          const gz = Lz - dz;
          const gn = Math.sqrt(gx * gx + gy * gy + gz * gz) || 1;
          // (Under GLINT_NONE it is less than half the least that shows: most of a sea, spared the exponential.)
          const thin = (hx * gx + hy * gy + hz * gz) / gn;
          if (thin > GLINT_NONE) gl = GLINT_MOST * Math.exp((((hx * gx + hy * gy + hz * gz) / gn) - 1) * GLINT_THIN);
          if (gl < GLINT_LEAST * 0.5) gl = 0;
        }
        if (two && !isSeaIce(biome)) {
          // (SECOND SUNS: and the second one's own path of light, in its own colour.)
          const gl2 = glintTwo(hx, hy, hz, dx, dy, dz);
          if (gl2 > gl) {
            LIT.side += (1 - LIT.side) * (1 - gl / gl2) * Math.min(1, gl2 * 4);
            gl = gl2;
          }
        }
      } else {
        // LAND: the normal from the slope (the relief drawn taller from far out), its light and shade made stronger than the
        // sphere's curve (ranges read as ridges), day fading into night across the line.
        const S = t.slope;
        const k3 = k * 3;
        let gx = S[k3] * w00 + S[k3 + 3] * w10 + S[k3 + TL * 3] * w01 + S[k3 + TL * 3 + 3] * w11;
        let gy = S[k3 + 1] * w00 + S[k3 + 4] * w10 + S[k3 + TL * 3 + 1] * w01 + S[k3 + TL * 3 + 4] * w11;
        let gz = S[k3 + 2] * w00 + S[k3 + 5] * w10 + S[k3 + TL * 3 + 2] * w01 + S[k3 + TL * 3 + 5] * w11;
        // (Round eight: the light mostly off the noise ground's own slope, so the planes are calm; see finish.ts.)
        let rx = 0;
        let ry = 0;
        let rz = 0;
        let nx = qx - kRelief * gx;
        let ny = qy - kRelief * gy;
        let nz = qz - kRelief * gz;
        if (eight) {
          const RW = t.raw;
          rx = RW[k3] * w00 + RW[k3 + 3] * w10 + RW[k3 + TL * 3] * w01 + RW[k3 + TL * 3 + 3] * w11;
          ry = RW[k3 + 1] * w00 + RW[k3 + 4] * w10 + RW[k3 + TL * 3 + 1] * w01 + RW[k3 + TL * 3 + 4] * w11;
          rz = RW[k3 + 2] * w00 + RW[k3 + 5] * w10 + RW[k3 + TL * 3 + 2] * w01 + RW[k3 + TL * 3 + 5] * w11;
          if (own < 1) {
            // (TERRAIN READABLE: the slopes its parent has here, giving way to its own.)
            parentSlopes(t, i0, j0, fu, fv);
            gx = PS[0] + (gx - PS[0]) * own;
            gy = PS[1] + (gy - PS[1]) * own;
            gz = PS[2] + (gz - PS[2]) * own;
            rx = PS[3] + (rx - PS[3]) * own;
            ry = PS[4] + (ry - PS[4]) * own;
            rz = PS[5] + (rz - PS[5]) * own;
          }
          nx = qx - kRelief * (gx + (rx - gx) * 0.85);
          ny = qy - kRelief * (gy + (ry - gy) * 0.85);
          nz = qz - kRelief * (gz + (rz - gz) * 0.85);
        }
        let evened = 0;
        if (icedShade && COLD_OF[biome] === 1) {
          // (ICE: nearly level ice has no shade of its own: none where it falls less than one in twenty, all of it from one in eight.)
          const [dx, dy, dz] = [nx - qx, ny - qy, nz - qz];
          const falls = Math.sqrt(dx * dx + dy * dy + dz * dz);
          if (falls < ICE_FALLS) {
            const u = falls <= ICE_EVEN ? 0 : (falls - ICE_EVEN) / (ICE_FALLS - ICE_EVEN);
            const much = u * u * (3 - 2 * u);
            evened = 1 - much;
            nx = qx + dx * much;
            ny = qy + dy * much;
            nz = qz + dz * much;
          }
        }
        const up = 1 / Math.sqrt(nx * nx + ny * ny + nz * nz);
        const lit = (nx * Px + ny * Py + nz * Pz) * up;
        const day = mu > DAY_FROM ? 1 : mu < DAY_TO ? 0 : (mu - DAY_TO) / (DAY_FROM - DAY_TO);
        // (TERRAIN READABLE: level ground stays at the middle tone however high the sun, and a slope is told from it more strongly the higher it stands: with the
        // sun overhead level ground and every face to it were one bright tone, and no hill could be seen.)
        // (Snow a little less so: it stays light, check-terrain-snow.cjs.)
        const relit = two ? bothLit(nx * up, ny * up, nz * up, COLD_OF[biome] === 1, day) : read && mu > LEVEL_SUN ? LEVEL_SUN + (mu - LEVEL_SUN) * (COLD_OF[biome] === 1 ? 1 : 0.15) + (lit - mu) * RELIEF_SHADE * (1 + (mu - LEVEL_SUN) * (COLD_OF[biome] === 1 ? TELL_SNOW : TELL)) : mu + (lit - mu) * RELIEF_SHADE;
        tv = 0.55 + (relit > 0 ? relit * day : 0) * 3.9;
        // (Nor is level ice in shade because the sun is low: only well toward the evening does it go dark.)
        if (evened > 0 && mu > ICE_DUSK && tv < 2.05) tv += (2.05 - tv) * evened * Math.min(1, (mu - ICE_DUSK) / ICE_DUSK);
        if (darkens) {
          // (Level ground's tone there, by its suns as they stand.)
          const cold = COLD_OF[biome] === 1;
          const flat = (two ? levelTone(qx, qy, qz, cold, day) : mu > LEVEL_SUN ? LEVEL_SUN + (mu - LEVEL_SUN) * (cold ? 1 : 0.15) : mu) * day;
          level = 0.55 + (flat > 0 ? flat : 0) * 3.9;
          // (Of the lie of the country only: what a place adds to that by itself, a valley's side, a rib, keeps its light and shade, and has more of it the lower the sun.)
          evens = evenBy(mu) * skyS;
          if (evens > 0) {
            broadSlopes(t, i0, j0, fu, fv, own, eight);
            const bx = qx - kRelief * BS[0];
            const by = qy - kRelief * BS[1];
            const bz = qz - kRelief * BS[2];
            const flatUp = 1 / Math.sqrt(bx * bx + by * by + bz * bz);
            let broad: number;
            if (two) {
              const { side } = LIT;
              broad = bothLit(bx * flatUp, by * flatUp, bz * flatUp, cold, day);
              LIT.side = side;
            } else broad = relit - (lit - (bx * Px + by * Py + bz * Pz) * flatUp) * RELIEF_SHADE * (read && mu > LEVEL_SUN ? 1 + (mu - LEVEL_SUN) * (cold ? TELL_SNOW : TELL) : 1);
            const adds = lowBy(mu, (relit - broad) * day * 3.9);
            tv += (toneNear(level, toneBy(level, 0.55 + (broad > 0 ? broad * day : 0) * 3.9) + adds) - tv) * evens;
          }
        }
        if (darkens) {
          // (Relief as the sun shows it: a slope to it well lit, one turned away not.)
          if (moon !== null) moonOn = moonOn + ((nx * moonX + ny * moonY + nz * moonZ) * up - moonOn) * 2.6;
          hair = 0.5 + ((nx * Px + ny * Py + nz * Pz) * up - mu) * 3;
        }
        for (let m = 0; m < lowOnes; m += 1) {
          const k = m * 6;
          WARM_AT[m] = warmth(m, hx * lows[k] + hy * lows[k + 1] + hz * lows[k + 2], (nx * lows[k + 3] + ny * lows[k + 4] + nz * lows[k + 5]) * up);
        }
        if (closeIn > 0) {
          // T7 LOOK (see grainMap). The map's scale here: two whole halvings round the size of a cell, blended.
          const wantG = (focal / dist) * GRAIN_PER;
          const lg = 31 - Math.clz32(wantG < 1 ? 1 : wantG > 1e9 ? 1e9 : wantG);
          const g0 = 1 << lg;
          const gf = wantG / g0 - 1;
          const shade = relit < 0.2 ? (0.2 - relit) * 0.3 * day + (up - 0.5) * 0.4 : 0;
          // How steep, with the face's own bands to it: (nearer 0.5 of the share) some ledges hold what lies on top.
          let steep = (ROCK_FROM - up) / ROCK_SPAN - (1 - closeIn) * 2;
          if (eight) {
            // (Round eight: how steep, partly from the noise ground, so rock shows in its ribs and not only on the planes.)
            const mx = qx - kRelief * rx;
            const my = qy - kRelief * ry;
            const mz = qz - kRelief * rz;
            const upRaw = 1 / Math.sqrt(mx * mx + my * my + mz * mz);
            steep = ((ROCK_FROM - up) / ROCK_SPAN) * 0.6 + ((ROCK_FROM - upRaw) / ROCK_SPAN) * 0.7 - (1 - closeIn) * 2;
          }
          const wall = BEDS.beds && wallHere(t, k) ? Math.min(1, Math.max(0, (WALL_FROM - up) / WALL_SPAN)) * closeIn * day : 0;
          if (BEDS.beds && wallHere(t, k)) {
            // (CANYONS IN BEDS: a wall the beds made shows by its light alone; rock's ink goes by the land without them.)
            const B = t.biomeSlope;
            const s0 = (Math.abs(B[k]) * w00 + Math.abs(B[k + 1]) * w10 + Math.abs(B[k + TL]) * w01 + Math.abs(B[k + TL + 1]) * w11) * (kRelief / RELIEF / (eight ? 3 : 1));
            const flat = Math.max(up, 1 / Math.sqrt(1 + s0 * s0));
            steep = ((ROCK_FROM - flat) / ROCK_SPAN) * (eight ? 1.3 : 1) - (1 - closeIn) * 2;
          }
          if (LOOSE_SAND[biome] === 1) steep = -9;
          if (read) steepAt = steep;
          if (crisp > 0) {
            const high = (H[k] * w00 + H[k + 1] * w10 + H[k + TL] * w01 + H[k + TL + 1] * w11) * RELIEF * RELIEF_NEAR;
            sUnder[s] = biome;
            sGu[s] = a * 0.8 + high * 0.3;
            sGv[s] = b * 0.8 + high * 3;
            steepAt = steep;
          }
          // (The warm-up goes through a steep face's sums whatever stands there: met for the first time beside a grown valley they cost two pictures of 40 ms.)
          if (steep > -0.5 || (warming && (gi & 3) === 0)) {
            const high = (H[k] * w00 + H[k + 1] * w10 + H[k + TL] * w01 + H[k + TL + 1] * w11) * RELIEF * RELIEF_NEAR;
            // (Along the face: whichever of the planet's axes runs most along it, so no face meets its bands end on.)
            const tx = Math.abs(qy * gz - qz * gy);
            const ty = Math.abs(qz * gx - qx * gz);
            const tz = Math.abs(qx * gy - qy * gx);
            const along = tx > ty ? (tx > tz ? qx : qz) : ty > tz ? qy : qz;
            const u0 = along * 0.4 * g0;
            const v0 = (high + along * 0.08) * g0;
            // (Round eight: clean tilted strata on the faces, none on the gentler ground.)
            const bands = eight ? (read ? strataBetween(u0, v0, steep, gf) : cliffStrata(u0, v0, steep)) : crisp >= 1 ? grainMap[((Math.floor(v0) & 63) << 6) | (Math.floor(u0) & 63)] * (1 - gf) + grainMap[((Math.floor(v0 * 2) & 63) << 6) | (Math.floor(u0 * 2) & 63)] * gf : grainAt(u0, v0) * (1 - gf) + grainAt(u0 * 2, v0 * 2) * gf;
            steep -= bands * 0.5;
            steepAt = steep;
            if (steep > 0.45) {
              biome = cliff;
              // (Never its sunlit end, which is the sun's gold: a lit ledge read as a yellow stripe.)
              tv += (bands * 1.3 + 0.5) * closeIn;
              if (eight && steep > 1.1) tv -= 0.9 * closeIn;
              if (tv > 2.6) tv += (2.6 - tv) * closeIn;
            } else {
              // (With the soft grain as well: one lit facet on a dark hillside was a smooth white oval.)
              if (tv > (read ? 3.7 : 2.9)) tv += ((read ? 3.7 : 2.9) - tv) * closeIn;
              const soft = eight || crisp >= 1 ? 0 : (grainAt(a * g0 * 0.6, b * g0 * 0.6) * (1 - gf) + grainAt(a * g0 * 1.2, b * g0 * 1.2) * gf) * 0.9 * (1 - crisp);
              tv += ((bands - 0.25) * 1.6 + soft) * closeIn;
            }
          } else {
            const u0 = a * g0 * 0.6;
            const v0 = b * g0 * 0.6;
            if (tv > 3.7) tv += (3.7 - tv) * closeIn;
            // (Rock and snow have their own, a cell at a time, where CRISP draws them.)
            // (The floor of a dried sea is level mud and salt, grown/dry.ts: the grain laid pale spots on it.)
            const soft = w.dry !== undefined || (icedShade && COLD_OF[biome] === 1) ? 0 : read ? (ROCKY_OF[biome] === 1 ? 1.3 : 0.6) * (1 - crisp) : eight ? (ROCKY_OF[biome] === 1 ? (1 - crisp) * 1.3 : 0.6) : CRISP_OF[biome] === 1 ? 1 - crisp : 1;
            if (soft > 0) tv += (grainAt(u0, v0) * (1 - gf) + grainAt(u0 * 2, v0 * 2) * gf - 0.2) * 0.65 * closeIn * (COMBED[biome] === 1 ? 0 : soft);
          }
          tv += shade * closeIn;
          // (...and has the whole range of light to itself: a wall in full sun stands out from the slope under it as one in shadow does.)
          if (wall > 0) tv += (WALL_LEVEL + Math.min(1, Math.max(-1, (lit - mu) * WALL_TELLS)) * WALL_RANGE - tv) * wall;
        }
        // (A steep face's own shade and ledges, too.)
        if (evens > 0) tv += (toneNear(level, tv) - tv) * evens;
        // (TERRAIN READABLE: with the sun well up the darkest a face goes is the shaded tone, never the one under it: near-black patches in full sun hid the shape.
        // Under a low one that tone stays: it is what tells the hills' far sides.)
        if (read && mu > 0.35) {
          const least = mu > LEVEL_SUN ? 1.05 : ((mu - 0.35) / (LEVEL_SUN - 0.35)) * 1.05;
          if (tv < least) tv = least;
        }
        if (starIn > 0 && day < 1) {
          // By starlight: the slopes turned to one side of the sky (east) catch it, those turned from it stay dark.
          let star: number;
          if (heartOn > 0) {
            // (GRAND part 6: or by the heart's, from where it stands: crests facing it bright, their backs dark; none once it has set.)
            const high = qx * heartX + qy * heartY + qz * heartZ;
            const risen = high < -0.1 ? 0 : high > 0.1 ? 1 : (high + 0.1) * 5;
            const toward = ((nx * heartX + ny * heartY + nz * heartZ) * up - high) * HEART_RELIEF;
            // (Eased, so a plain's low swells show as well as a crater's walls.)
            star = 0.25 + 0.6 * risen + ((1.4 * toward) / (1 + Math.abs(toward))) * risen + (tv - 0.4) * 0.4;
          } else {
            const rho = Math.sqrt(qx * qx + qz * qz);
            const east = rho > 1e-6 ? ((nx * qz - nz * qx) / rho) * up : 0;
            star = up * 0.7 + east * 1.7 * (1 - honest) + (tv - 0.4) * 0.5;
            // (By the moon that is up, as it stands to the slope against level ground.)
            if (moonSide > 0) star += ((nx * moonX + ny * moonY + nz * moonZ) * up - (qx * moonX + qy * moonY + qz * moonZ)) * moonSide;
          }
          tv = tv * day + (0.55 + (star > 0 ? star : 0) * starIn) * (1 - day);
        }
        if (one > 0) {
          let step: number;
          if (two) step = slopeTwo(nx * up, ny * up, nz * up);
          else {
            // (one-light.ts `slopeAt`, written out: a call here put others out of the engine's reach.)
            const lean = (lit - mu) * LEANS_BY;
            const l = mu + (lean < LEAN_MOST ? lean : LEAN_MOST);
            step = l <= -1 ? 0.5 : STEPS_AT[((l < 1 ? l + 1 : 2) * FINE) | 0];
            if (lean > LEAN_BRIGHT && mu > BRIGHT_FROM) {
              const b = (lean - LEAN_BRIGHT) * BRIGHT_PER;
              const d = (mu - BRIGHT_FROM) * BRIGHT_PER;
              step += (b < 1 ? b : 1) * (d < 1 ? d : 1);
            }
          }
          tv = one >= 1 ? step : tv + (step - tv) * one;
        }
      }
      let cover = -1;
      let fury = 0;
      if (weather !== null && (!cloudCoarse || ((gi | gj) & 1) === 0)) {
        cover = (read ? cloudNear(weather, detail, qx, qy, qz, sunLon, drift, true) : cloudAt(weather, detail, qx, qy, qz, sunLon, drift)) - closeIn * 0.8;
        fury = STORM[0];
      }
      // (TERRAIN READABLE: a shadow is soft, so at every other sample each way; the ones between are the middle of those beside them.)
      if (cast !== null && ((gi | gj) & 1) === 0) sShade[s] = main === null ? sunward(cast, detail, qx, qy, qz, Px, Py, Pz, mu, sunLon, drift) : shadeTwo(cast, detail, qx, qy, qz, main, mainK, sunLon, drift);
      // The haze between the camera and here: thicker toward the limb (a longer path), as bright as the sun lights it.
      let part = 0;
      if (thick > 0) {
        const kb = ((mu - AIR_LOW) / (1 - AIR_LOW)) * (AIR_BINS - 1);
        const bin = kb <= 0 ? 0 : kb >= AIR_BINS - 1 ? AIR_BINS - 1 : kb | 0;
        // How much of the light the path takes up (rising like 1 - e^-z, without the exponential).
        const z = (eight ? 1.3 * hazeK * HAZE_EIGHT : 1.3 * hazeK) / ((facing > 0 ? facing : 0) + 0.06);
        part = (z / (1 + z)) * air.light[bin];
        if (part > 0.6) part = 0.6;
        if (farHaze > 0) {
          const hazeFrom = eight ? HAZE_FROM_EIGHT : HAZE_FROM;
          const way = (dist / skyline - hazeFrom) / (1 - hazeFrom);
          const far = way <= 0 ? 0 : way >= 1 ? farHaze : way * farHaze;
          if (far > part) part = far;
        }
      }
      // T4b: valley fog, in the haze share.
      // (Only close in, over land, on a tile with FOG_UP levels above it to read the surroundings from.)
      if (fogOn && fp < 2 * FOG_FP && SEA_OF[biome] === 0 && t.level >= FOG_UP) {
        let c = t;
        for (let n = 0; n < FOG_UP && c.parent !== null; n += 1) c = c.parent;
        const deep = readTile(c, c.height, a, b) - (H[k] * w00 + H[k + 1] * w10 + H[k + TL] * w01 + H[k + TL + 1] * w11);
        const kb = ((mu - AIR_LOW) / (1 - AIR_LOW)) * (AIR_BINS - 1);
        const fog = fogOf(deep, fp, mu, air.light[kb <= 0 ? 0 : kb >= AIR_BINS - 1 ? AIR_BINS - 1 : kb | 0]);
        if (fog > 0) {
          part += fog * (1 - part);
          if (part > FOG_MOST) part = FOG_MOST;
        }
      }
      // (The far ground is the sky's colour already. Nought when no sun is low: a set kept at rest may outlast the hour it was begun in.)
      if (read) {
        // (The night's shadows are its strongest light's: a cloud between it and here.)
        const clear = moon === null || moonUp <= 0 || cast === null || mu > 0.02 ? 1 : Math.max(0, 1 - 2.2 * Math.max(0, sunward(cast, detail, qx, qy, qz, moonX, moonY, moonZ, moonUp, sunLon, drift, thrownBy(moonUp))));
        const sided = moonUp <= -0.02 || moonOn <= 0 ? 0 : Math.min(1, 0.25 + 0.75 * moonOn) * upBy(moonUp) * clear;
        sMoon[s] = moon === null ? 0 : SIDELESS + (sided - SIDELESS) * lead;
        sBase[s] = level < 0 ? tv : Math.max(1, Math.floor(level)) + MIDDLE;
        sEven[s] = level < 0 ? tv : level;
        sHair[s] = hair < 0 ? 0 : hair > 1 ? 1 : hair;
      }
      if (read) for (let m = 0; m < MOST_SUNS; m += 1) sWarm[s * MOST_SUNS + m] = WARM_AT[m] * (1 - part);
      if (two) {
        // (The far ground's haze is the sky's own colour already.)
        const bare = farHaze > 0 ? 1 - part : 1;
        sSide[s] = LIT.side * bare;
        sLevel[s] = LIT.level * bare;
        sLight[s] = 1 - (1 - LIT.light) * bare;
      }
      sMu[s] = mu;
      if (one > 0) sReach[s] = REACH_AT[((mu + 1) * FINE) | 0];
      sTv[s] = tv;
      sCloud[s] = cover;
      sStorm[s] = fury;
      sGlint[s] = gl;
      sPart[s] = part;
      sHx[s] = hx;
      sHy[s] = hy;
      if (viaCam && weather !== null && !read) {
        // The disc's shadow step (0.035 radii along the ground toward the sun) as this camera's screen shows it here.
        const tx = Lx - mu * hx;
        const ty = Ly - mu * hy;
        const tz = Lz - mu * hz;
        const per = (0.035 * focal) / ((dist > 1e-6 ? dist : 1e-6) * SN);
        sSx[s] = (tx * CE[3] + ty * CE[4] + tz * CE[5]) * per;
        sSy[s] = (tx * CE[6] + ty * CE[7] + tz * CE[8]) * per;
      }
      sQx[s] = qx;
      sQy[s] = qy;
      sQz[s] = qz;
      sH[s] = H[k] * w00 + H[k + 1] * w10 + H[k + TL] * w01 + H[k + TL + 1] * w11;
      // (Grown land: a river's own sample too, for its bank's sake: with none there the cells beside the water took the kind's plain ink, a fringe of bright dots.)
      if (read && graded && !plainInk && (SEA_OF[biome] === 0 || (GROWN.rain && sH[s] > 0))) sHued[s] = shareAt(hue, sH[s], mu);
      // (CLIMATE FIRST: where a graded world's own colour begins is a border, not dots: they strewed a cold desert with pink.)
      sBiome[s] = read ? (sHued[s] > 0.5 ? biome + BIOMES : biome) : graded && !plainInk && biome !== OFF && SEA_OF[biome] === 0 && shareAt(hue, sH[s], mu) > (w.first !== undefined ? 0.5 : gb) ? biome + BIOMES : biome;
      if (read && sHued[s] > 0.5) sUnder[s] = biomeUnder(sUnder[s]);
      if (crisp > 0 || read) sSteep[s] = steepAt;
    }
  };
  for (let gj = row0; gj < row1; gj += 1) sampleRow(gj);
  if (deck !== null && ends) deckBetween(GW, GH);
  // (The clouds of the samples between: along the rows first, then the rows between.)
  if ((cast !== null || (cloudCoarse && weather !== null)) && ends) {
    const betweenRow = (gj: number): void => {
      const down = (gj & 1) === 1;
      for (let gi = down ? 0 : 1; gi < GW; gi += down ? 1 : 2) {
        const s = gj * GW + gi;
        if (sBiome[s] === OFF) continue;
        const across = (gi & 1) === 1;
        const a = s - (across ? 1 : 0) - (down ? GW : 0);
        const b = s + (across ? 1 : 0) + (down ? GW : 0);
        const c = s + (across ? 1 : 0) - (down ? GW : 0);
        const d = s - (across ? 1 : 0) + (down ? GW : 0);
        if ((across && gi + 1 >= GW) || (down && gj + 1 >= GH) || sBiome[a] === OFF || sBiome[b] === OFF || sBiome[c] === OFF || sBiome[d] === OFF) {
          if (cloudCoarse && weather !== null) {
            sCloud[s] = cloudAt(weather, detail, sQx[s], sQy[s], sQz[s], sunLon, drift) - closeIn * 0.8;
            sStorm[s] = STORM[0];
          }
          if (cast !== null) sShade[s] = main === null ? sunward(cast, detail, sQx[s], sQy[s], sQz[s], Px, Py, Pz, sMu[s], sunLon, drift) : shadeTwo(cast, detail, sQx[s], sQy[s], sQz[s], main, mainK, sunLon, drift);
        } else {
          if (cast !== null) sShade[s] = (sShade[a] + sShade[b] + sShade[c] + sShade[d]) * 0.25;
          if (cloudCoarse && weather !== null) {
            sCloud[s] = (sCloud[a] + sCloud[b] + sCloud[c] + sCloud[d]) * 0.25;
            sStorm[s] = (sStorm[a] + sStorm[b] + sStorm[c] + sStorm[d]) * 0.25;
          }
        }
      }
    };
    for (let gj = 0; gj < GH; gj += 1) betweenRow(gj);
  }
  // Cloud shadows: the land under a cloud a little toward the sun (read from the samples, a step along the ground toward
  // it as the screen shows that step), by day.
  if (weather !== null && ends && !read) {
    const step = (0.035 * r) / SN;
    const shadowRow = (gj: number): void => {
      for (let gi = 0; gi < GW; gi += 1) {
        const s = gj * GW + gi;
        const biome = sBiome[s];
        if (biome === OFF || SEA_OF[biome] === 1) continue;
        const mu = sMu[s];
        if (mu <= -0.05) continue;
        // (Through a camera: each sample's own step, as the sample loop found it; too long a step is left out.)
        const oi = viaCam ? sSx[s] : (Lx - mu * sHx[s]) * step;
        const oj = viaCam ? sSy[s] : (Ly - mu * sHy[s]) * step;
        if (viaCam && oi * oi + oj * oj > CAM_SHADOW_MOST * CAM_SHADOW_MOST) continue;
        const si = Math.round(gi + oi);
        const sj = Math.round(gj + oj);
        if (si < 0 || sj < 0 || si >= GW || sj >= GH) continue;
        const o = sj * GW + si;
        if (sBiome[o] !== OFF && sCloud[o] > 0) sTv[s] -= 1.4 - 0.4 * one; // (ONE LIGHT: one step, whole.)
      }
    };
    for (let gj = 0; gj < GH; gj += 1) shadowRow(gj);
  }

  if (!ends) takeBank(front);

  // 2. THE CELLS: each blended from its four samples, its own dither choosing the tone, the cloud's edge and the biome.
  // Block by block (the cells between four samples): a plain block (one biome, no cloud near, all day or all night, no
  // glint) takes a short path; the rest go cell by cell.

  // GRAND part 6: the horizon's band is paler still by day: the far ground runs off into it.
  const skyPale = skyIn > 0 ? 0.4 * (second === undefined ? lightAt(air, muCam) : bothStrong(lightAt(air, mu1) * second.lit1, lightAt(air, mu2) * second.lit2)) : 0;
  // GRAND part 6: the world's own sun, where it stands on the screen: its disc shows through its air by day.
  const sunR = skyIn > 0 ? (now.sunDisc?.r ?? 0) : 0;
  const sunX = now.sunDisc?.x ?? 0;
  const sunY = now.sunDisc?.y ?? 0;
  // (Its glow in the air round it, so many cells out, and how strong: none once it is well down.)
  const sunOut = sunR > 0 ? sunR + 24 + Math.min(sunR, 60) : 0;
  // (SURFACE SKY: from under the air its glow is a pale glare, half as strong: no blotches of the sun's own colour in the clouds' gaps.)
  const sunGlow = sunR > 0 && !(covered && EVENING.on) ? (covered ? 0.3 : 0.6) * Math.min(1, Math.max(0, (mu1 + 0.16) / 0.2)) : 0;
  const sunInk = mix(v.sun, white, 0.3);
  const sunPale = mix(v.sun, white, 0.75);
  // (A ringed sun has a dark gap inside its ring: space, so the air's light fills it like the rest of the sky.)
  const sunDark = 0.28 * Math.max(v.sun & 255, (v.sun >>> 8) & 255, (v.sun >>> 16) & 255);
  // (Each colour of the sky lightened once a step: the dither alternates them a cell at a time.)
  if (sunR > 0) SUN_KEY.fill(0);
  /** `c` lightened `step` of 6 of the way to the glow's colour, or (`disc`) the disc's. */
  const sunMix = (c: number, step: number, disc: boolean): number => {
    const key = (disc ? step : step + 16) + 1;
    const n = (Math.imul(c, 0x9e3779b1) >>> 24) ^ (key * 11 & 255);
    if (SUN_FROM[n] !== c || SUN_KEY[n] !== key) {
      SUN_FROM[n] = c;
      SUN_KEY[n] = key;
      SUN_INK[n] = mix(c, disc ? sunPale : sunInk, step / 6);
    }
    return SUN_INK[n];
  };
  const nearSun = (x: number, y: number): boolean => sunR > 0 && (x - sunX) ** 2 + (y - sunY) ** 2 < (sunOut + SN) ** 2;
  /** Cell (x, y) of the sky, by its sun: the air's glow over it, or the disc itself, brighter the stronger the air's light. */
  const sunCell = (x: number, y: number, bayer: number, up: number, sd: number): void => {
    const i = y * width + x;
    const dx = x + 0.5 - sunX;
    const dy = y + 0.5 - sunY;
    const dd = dx * dx + dy * dy;
    let k: number;
    const under = pixels[i];
    const disc = dd < sunR * sunR && Math.max(under & 255, (under >>> 8) & 255, (under >>> 16) & 255) > sunDark;
    if (disc) {
      const q = dd / (sunR * sunR);
      // (SURFACE SKY: from under deep enough air the disc is the sky's glare, its own pattern washed out by day.)
      k = skyLit * (covered ? 0.6 + 0.2 * depth + 0.2 * q * q * q : 0.35 + 0.45 * q * q * q);
    } else {
      skyCell(i, bayer, up, sd, -1);
      const g = 1 - Math.max(0, Math.sqrt(dd) - sunR) / (sunOut - sunR);
      if (g <= 0 || pixels[i] === 0) return;
      k = sunGlow * g * g;
    }
    const step = (k * 6 + bayer) | 0;
    if (step <= 0) return;
    pixels[i] = sunMix(pixels[i], step, disc || covered);
  };
  /** T4 SKY: how strong the sky is this near the horizon (`low`) and toward the sun. */
  const skyK = (low: number, toSun: number): number => skyIn * (skyLit * (0.55 + 0.45 * low) + highLit * (1 - low) + skyPale * low + twilight * toSun * 1.2);
  /** SURFACE SKY: how bright the sky is against what is behind it (its strength with no night floor, the night's own light). */
  const dayLight = covered ? dayLit : 0;
  const highSeen = covered ? highMore : 0;
  const skyVis = (low: number, toSun: number): number => skyIn * (dayLight * (0.55 + 0.45 * low) + highSeen * (1 - low) + skyPale * low + twilight * toSun * 1.2 + COVER.nightGlow * (0.3 + 0.7 * low));
  // (SECOND SUNS: the glow round a low second sun is in its own colour.)
  const skyDusk = two ? skyInTwo(dusk, twi2 / (twi1 + twi2 + 1e-6)) : dusk;
  /** The sky's colour at fine tone `f` (1 to SKY_FINE) of its strength, mixed once a frame each. */
  const skyInk = (low: number, toSun: number, f: number): number => {
    const warm = twilight * toSun * 1.6;
    const wq = warm > 0.02 ? (warm >= 1 ? SKY_WARMS : (warm * SKY_WARMS + 0.5) | 0) : 0;
    const key = (((low * SKY_LOWS + 0.5) | 0) * (SKY_WARMS + 1) + wq) * SKY_FINE + f - 1;
    let c = SKY_INK[key];
    if (c === 0) {
      c = mix(skyTop, skyLow, ((low * SKY_LOWS + 0.5) | 0) / SKY_LOWS);
      if (wq > 0) c = mix(c, skyDusk, wq / SKY_WARMS);
      if (f < SKY_FINE) c = mix(black, c, f / SKY_FINE);
      SKY_INK[key] = c;
    }
    return c;
  };
  /**
   * T4 SKY: cell `i`'s sky, its ray `a` up from the horizon (0) to overhead (1) and `sd` the cosine from the sun; false,
   * drawing nothing, where the rim's glow `kR` is the brighter.
   */
  const skyCell = (i: number, bayer: number, up: number, sd: number, kR: number): boolean => {
    const a = up < 0 ? 0 : up > 1 ? 1 : up;
    const low = (1 - a) * (1 - a) * (1 - a);
    // Toward the sun near the horizon the air glows (the twilight arch), and keeps glowing a little after sunset.
    const toSun = sd > 0 ? sd * sd * low : 0;
    const kS = skyK(low, toSun);
    if (kS < kR) return false;
    if (covered) {
      if (pixels[i] !== 0 && showsThrough(i, pixels[i], skyVis(low, toSun), extOf(a), bayer)) return true;
    } else if (pixels[i] !== 0 && kS < SKY_UNDER + (SKY_OVER - SKY_UNDER) * bayer) return true;
    const one = toneOf((((i % width) - x0) / SN) | 0, ((((i / width) | 0) - y0) / SN) | 0);
    const tones = SKY_FINE / one;
    const f = Math.min(tones, Math.floor(kS * tones + bayer)) * one;
    // From inside the air the sky is the backdrop: a faint (night) sky leaves black, never a bare cell (the page showed
    // through as brown corners in STARFIELD's OMEGA frame at 1.008 radii); dithered in as the sky fades in, so coming
    // down from SKY_FROM there is no step to a black field (credit review of 241a19e).
    if (f <= 0) {
      if ((pixels[i] === 0 || covered) && bayer < skyS) pixels[i] = black;
      return true;
    }
    pixels[i] = skyInk(low, toSun, f);
    return true;
  };
  // GRAND part 6: the horizon's colour over each column of samples: its sky there, as strong as it is (its steps averaged), in
  // this world's own air's hue: the land's mist keeps its teal.
  if (farHaze > 0) {
    if (HAZE_INK.length < GW) HAZE_INK = new Uint32Array(GW);
    // (Where no sun lights the air there is only the horizon's.)
    for (let n = 0; n < AIR_BINS; n += 1) HAZE_DARK[n] = 1 - 4 * air.light[n];
    // (By a high sun brighter than that sky is; a low one leaves the land to darken with it.)
    const hueLent = muCam <= 0 ? 0 : 0.6 * Math.min(1, muCam * muCam * 18);
    for (let gi = 0; gi < GW; gi += 1) {
      const ux = (x0 + gi * SN + 0.5 - cx) / r;
      let dx = CE[9] + ux * camK * CE[3];
      let dy = CE[10] + ux * camK * CE[4];
      let dz = CE[11] + ux * camK * CE[5];
      const u = dx * upX + dy * upY + dz * upZ;
      dx -= u * upX;
      dy -= u * upY;
      dz -= u * upZ;
      const n = Math.sqrt(1 - dip * dip) / (Math.sqrt(dx * dx + dy * dy + dz * dz) + 1e-9);
      const sd = two ? glowWay(dx * n + dip * upX, dy * n + dip * upY, dz * n + dip * upZ, twi1, twi2) : (dx * Lx + dy * Ly + dz * Lz) * n + dip * muCam;
      const toSun = sd > 0 ? sd * sd : 0;
      const kS = skyK(1, toSun);
      const ink = mix(black, skyInk(1, toSun, SKY_FINE), kS >= 1 ? 1 : kS);
      HAZE_INK[gi] = mix(ink, mix(asBright(airHue, ink), airHue, 0.4), hueLent);
      // (SECOND SUNS 4: ...and in its suns' glow, as the sky over it is.)
      for (let m = 0; m < glowing; m += 1) GLOWS_HERE[m] = glowAt(m, dx * n + dip * upX, dy * n + dip * upY, dz * n + dip * upZ);
      if (glowing > 0) HAZE_INK[gi] = litSky(HAZE_INK[gi], 0.47);
    }
  }
  /** The colour of the haze over a block of ground: the air's at its sun's height, the horizon's the farther off it is (`part`, its haze). */
  const hazeAt = (s00: number, mu: number, part: number): number => {
    const bin = airBin(mu);
    const c = air.sky[bin];
    if (farHaze <= 0 || part < 0.04) return c;
    let far = (part - 0.15) * 4;
    if (far < HAZE_DARK[bin]) far = HAZE_DARK[bin];
    return far <= 0 ? c : blend(c, HAZE_INK[s00 % GW], far >= 1 ? skyS : far * skyS);
  };
  /** T7 SPEED: a whole block of the sky, `up` and `sd` its middle's: one colour a step, its cells' dither choosing. */
  // (Kept small, so the block loop that calls it keeps the ground's own drawing inline: the sun's blocks are their own.)
  // SECOND SUNS: the other suns' discs, as they were put down before the sky, and the glow of each in the air, by its true size there and its light.
  const others = skyIn > 0 && second !== undefined ? discsOf(now.second?.discs, pixels, width, height, white, (d) => (covered ? 0 : 0.7) * eyeOf(d.lit) * Math.min(1, Math.max(0, (d.dx * upX + d.dy * upY + d.dz * upZ + 0.16) / 0.2))) : null;
  const otherSuns = (xs: number, xe: number, ys: number, ye: number): void => {
    if (others === null) return;
    for (const o of others) {
      const near = o.out + SN;
      if (Math.abs(xs - o.x) > near || Math.abs(ys - o.y) > near) continue;
      for (let y = ys; y <= ye; y += 1) for (let x = xs; x <= xe; x += 1) {
        const i = y * width + x;
        const dd = (x + 0.5 - o.x) ** 2 + (y + 0.5 - o.y) ** 2;
        const own = o.cells.get(i);
        const bayer = BAYER4[(x & 3) + ((y & 3) << 2)];
        if (own !== undefined) {
          // (Paler the stronger the air's light, as the first one's; and one still coming, no more of it than has come.)
          const step = (skyLit * (covered ? 0.6 + 0.2 * depth : 0.45) * 6 + bayer) | 0;
          pixels[i] = mix(pixels[i], step > 0 ? mix(own, o.pale, step / 6) : own, o.shown);
          continue;
        }
        if (pixels[i] === 0) continue;
        const g = 1 - Math.max(0, Math.sqrt(dd) - o.r) / (o.out - o.r);
        const step = g <= 0 ? 0 : (o.glow * g * g * 6 + bayer) | 0;
        if (step > 0) pixels[i] = mix(pixels[i], o.hue, step / 6);
      }
    }
  };
  const skyBlock = (xs: number, xe: number, ys: number, ye: number, up: number, sd: number): void => {
    if (sunR > 0 && nearSun(xs, ys)) sunBlock(xs, xe, ys, ye, up, sd);
    else skyPlain(xs, xe, ys, ye, up, sd, glowing > 0 && (others === null || !others.some((o) => Math.abs(xs - o.x) <= o.out + SN && Math.abs(ys - o.y) <= o.out + SN)));
    if (others !== null) otherSuns(xs, xe, ys, ye);
  };
  // SECOND SUNS 6: the net of the suns' glows made anew only when the view or a sun has moved.
  if (glowing > 0) {
    if (GLOW.length < GW * GH * glowing) {
      GLOW = new Float32Array(GW * GH * glowing);
      GLOW_NET.fill(NaN);
    }
    if (CLOUD_FAR.length < GW) CLOUD_FAR = new Float64Array(GW);
    if (CORES.length < GW) CORES = new Uint8Array(GW);
    if (GLOW_ROWS.length < GW * SN * glowing) GLOW_ROWS = new Float64Array(GW * SN * glowing);
    if (SKY_ROW.is.length < GW) Object.assign(SKY_ROW, { is: new Uint8Array(GW), one: new Int32Array(GW), two: new Int32Array(GW), from: new Float64Array(GW) });
    const net = [GW, GH, SN, x0 - cx, y0 - cy, r, glowing];
    if (!airStands || net.some((k, n) => k !== GLOW_NET[n])) {
      GLOW.fill(NaN, 0, GW * GH * glowing);
      if (NET_LO.length < GH) [NET_LO, NET_HI] = [new Int32Array(GH), new Int32Array(GH)];
      NET_LO.fill(1e9);
      NET_HI.fill(-1);
      NET_NO += 1;
    }
    if (rest !== null && (SKY_KEPT.length !== width * height || KEPT_NET.length < GW * GH)) {
      SKY_KEPT = new Uint32Array(width * height);
      KEPT_NET = new Int32Array(GW * GH);
      KEPT_INKS = new Int32Array(GW * GH * 2);
      KEPT_FROM = new Float64Array(GW * GH);
    }
    GLOW_NET.set(net);
  }
  /** The net at sample `s` ready to be read. */
  const netAt = (s: number): void => {
    const at = s * glowing;
    if (GLOW[at] === GLOW[at]) return;
    const gi = s % GW;
    const gj = (s / GW) | 0;
    const ux = (x0 + gi * SN + 0.5 - cx) / r;
    const vy = (y0 + gj * SN + 0.5 - cy) / r;
    const aside = gi % NET_WIDE;
    if (aside > 0 && gi - aside + NET_WIDE < GW && coresNear(ux, vy, (NET_FINE * SN) / r) === 0) {
      const from = s - aside;
      const to = from + NET_WIDE;
      netAt(from);
      netAt(to);
      const t = aside / NET_WIDE;
      for (let n = 0; n < glowing; n += 1) GLOW[at + n] = GLOW[from * glowing + n] + (GLOW[to * glowing + n] - GLOW[from * glowing + n]) * t;
      return;
    }
    NET_IN.v = vy;
    glowsRow(GLOW, s - gi, gi, gi, 1, NET_IN);
  };
  /** The row of the net in hand, as `glowsRow` is given it. */
  const NET_IN: NetRow = { x0, size: SN, cx, r, v: 0, cam: CE, camK };
  /** ...and at samples `from` to `to` of the row of them that begins at `s0`. */
  const netRow = (s0: number, from: number, to: number): void => {
    const net = GLOW;
    const gj = (s0 / GW) | 0;
    if (NET_LO[gj] <= from && to <= NET_HI[gj]) return;
    const vy = (y0 + gj * SN + 0.5 - cy) / r;
    const reach = (NET_FINE * SN) / r;
    const near = coreAcross(vy, reach);
    const g1 = from - (from % NET_WIDE);
    // (Every NET_WIDEth place at one go, those that no sun's core is near: then a straight line from each to the next.)
    const last = Math.min(to - (to % NET_WIDE) + NET_WIDE, GW - 1 - ((GW - 1) % NET_WIDE));
    NET_IN.v = vy;
    glowsRow(net, s0, g1, last, NET_WIDE, NET_IN);
    for (let g0 = g1; g0 <= to; g0 += NET_WIDE) {
      if (g0 + NET_WIDE >= GW || (near && coreBetween((x0 + (g0 + 1) * SN + 0.5 - cx) / r, (x0 + (g0 + NET_WIDE - 1) * SN + 0.5 - cx) / r, vy, reach))) {
        for (let gi = Math.max(from, g0); gi < g0 + NET_WIDE && gi <= to; gi += 1) if (net[(s0 + gi) * glowing] !== net[(s0 + gi) * glowing]) netAt(s0 + gi);
        continue;
      }
      const a = (s0 + g0) * glowing;
      const b = a + NET_WIDE * glowing;
      for (let n = 0; n < glowing; n += 1) {
        const by = (net[b + n] - net[a + n]) / NET_WIDE;
        for (let j = 1; j < NET_WIDE; j += 1) net[a + j * glowing + n] = net[a + n] + by * j;
      }
    }
    // (What is known of a row is one piece of it: a second one apart from it takes its place, and what is asked for again there is asked for.)
    if (NET_HI[gj] >= from - 1 && NET_LO[gj] <= to + 1) {
      if (from < NET_LO[gj]) NET_LO[gj] = from;
      if (to > NET_HI[gj]) NET_HI[gj] = to;
    } else [NET_LO[gj], NET_HI[gj]] = [from, to];
  };
  /** The suns whose cores reach into a block. */
  const coresIn = (xs: number, ys: number): number => coresOver((xs + SN / 2 - cx) / r, (ys + SN / 2 - cy) / r, SN / r);
  /** The glows over the row `fv` down the block at s00 (its four samples ready) into GLOW_EDGE. */
  const glowEdge = (s00: number, fv: number): void => {
    const top = s00 * glowing;
    const low = top + GW * glowing;
    for (let n = 0; n < glowing * 2; n += 1) GLOW_EDGE[n] = GLOW[top + n] + (GLOW[low + n] - GLOW[top + n]) * fv;
  };
  /** How far up the sky the block at `s` is. */
  const upOf = (s: number): number => (sMu[s] + sMu[s + 1] + sMu[s + GW] + sMu[s + GW + 1]) * 0.25;
  /** Whether there is any cloud over the block at `s`. */
  const clouded = (s: number): boolean => sDeck[s] >= DECK_LEAST || sDeck[s + 1] >= DECK_LEAST || sDeck[s + GW] >= DECK_LEAST || sDeck[s + GW + 1] >= DECK_LEAST;
  /** A row of blocks' own sky, already drawn (SKY_BLOCKS says which): in its suns' glows, then what is before it. Whole runs of blocks at once: a block is three cells wide. */
  const glowRow = (bj: number): void => {
    const ys = y0 + bj * SN;
    const ye = Math.min(ys + SN - 1, y1);
    const last = GW - 1;
    const coreHere = coreAcross((ys + SN / 2 - cy) / r, SN / r);
    // (Where no sun's core is near its two rows of the net, `netRow` has drawn a straight line from every NET_WIDEth place of them to the next: everywhere but for a short piece of a few rows.)
    const reach = (NET_FINE * SN) / r;
    const [v0, v1] = [(ys + 0.5 - cy) / r, (y0 + (bj + 1) * SN + 0.5 - cy) / r];
    const bends = coreAcross(v0, reach) || coreAcross(v1, reach);
    if (bends) for (let q = 0, g0 = 0; g0 < last; q += 1, g0 += NET_WIDE) {
      const [u0, u1] = [(x0 + (g0 + 1) * SN + 0.5 - cx) / r, (x0 + (g0 + NET_WIDE - 1) * SN + 0.5 - cx) / r];
      STRAIGHT[q] = g0 + NET_WIDE >= GW || coreBetween(u0, u1, v0, reach) || coreBetween(u0, u1, v1, reach) ? 0 : 1;
    }
    for (let from = 0; from < last; from += 1) {
      if (SKY_ROW.is[from] === 0) continue;
      let to = from;
      while (to + 1 < last && SKY_ROW.is[to + 1] > 0) to += 1;
      const net = GLOW;
      const rows = GLOW_ROWS;
      const is = SKY_ROW.is;
      if (rest !== null) {
        for (let bi = from; bi <= to; bi += 1) {
          if (is[bi] !== 3) continue;
          const at = bj * GW + bi;
          if (KEPT_NET[at] === NET_NO && KEPT_INKS[at * 2] === SKY_ROW.one[bi] && KEPT_INKS[at * 2 + 1] === SKY_ROW.two[bi] && KEPT_FROM[at] === SKY_ROW.from[bi]) is[bi] = 4;
          else {
            KEPT_NET[at] = NET_NO;
            KEPT_INKS[at * 2] = SKY_ROW.one[bi];
            KEPT_INKS[at * 2 + 1] = SKY_ROW.two[bi];
            KEPT_FROM[at] = SKY_ROW.from[bi];
          }
        }
      }
      const under = GW * glowing;
      netRow(bj * GW, from, to + 1);
      netRow((bj + 1) * GW, from, to + 1);
      if (coreHere) for (let bi = from; bi <= to; bi += 1) CORES[bi] = coresIn(x0 + bi * SN, ys);
      // (By the row, for the clouds before a sun's core (`deckBlock`).)
      if (coreHere) for (let gi = from; gi <= to + 1; gi += 1) {
        if (deckIn <= 0 || ((gi > to || CORES[gi] === 0) && (gi === from || CORES[gi - 1] === 0))) continue;
        const s = bj * GW + gi;
        const at = s * glowing;
        for (let n = 0; n < glowing; n += 1) {
          const top = net[at + n];
          const by = (net[at + under + n] - top) / SN;
          for (let j = 0, o = gi * glowing + n; j < SN; j += 1, o += under) rows[o] = top + by * j;
        }
      }
      for (let bi = from; bi <= to; bi += 1) {
        if (is[bi] === 2) continue;
        const xs = x0 + bi * SN;
        if (is[bi] === 4) {
          let end = bi;
          while (end + 1 <= to && is[end + 1] === 4) end += 1;
          const stop = Math.min(x1, x0 + (end + 1) * SN - 1);
          for (let y = ys; y <= ye; y += 1) pixels.set(SKY_KEPT.subarray(y * width + xs, y * width + stop + 1), y * width + xs);
          bi = end;
          continue;
        }
        const cores = coreHere ? CORES[bi] : 0;
        if (cores > 0) {
          nearRows(pixels, width, ys, ye, xs, Math.min(xs + SN - 1, x1), SN, net, (bj * GW + bi) * glowing, (bj * GW + bi) * glowing + under, SKY_ROW, bi, cores, cx, cy, r);
          continue;
        }
        let end = bi;
        while (end + 1 <= to && (is[end + 1] & 1) === 1 && (!coreHere || CORES[end + 1] === 0)) end += 1;
        litRows(pixels, width, ys, ye, xs, Math.min(x1, x0 + (end + 1) * SN - 1), SN, net, (bj * GW + bi) * glowing, (bj * GW + bi) * glowing + under, SKY_ROW, bi, NET_WIDE, bends ? STRAIGHT : null);
        bi = end;
      }
      if (rest !== null) {
        for (let bi = from; bi <= to; bi += 1) {
          if (is[bi] !== 3) continue;
          let end = bi;
          while (end + 1 <= to && is[end + 1] === 3) end += 1;
          const xs = x0 + bi * SN;
          const stop = Math.min(x1, x0 + (end + 1) * SN - 1);
          for (let y = ys; y <= ye; y += 1) SKY_KEPT.set(pixels.subarray(y * width + xs, y * width + stop + 1), y * width + xs);
          bi = end;
        }
      }
      // (What is before it: the aurora under its clouds, block by block; the clouds a row at a time, but for those before a sun itself.)
      if (aurIn > 0) for (let bi = from; bi <= to; bi += 1) auroraBlock(x0 + bi * SN, Math.min(x0 + (bi + 1) * SN - 1, x1), ys, ye, bj * GW + bi);
      if (deckIn > 0) {
        if (coreHere) for (let bi = from; bi <= to; bi += 1) if (CORES[bi] > 0 && clouded(bj * GW + bi)) deckBlock(x0 + bi * SN, Math.min(x0 + (bi + 1) * SN - 1, x1), ys, ye, bj * GW + bi, upOf(bj * GW + bi), true);
        fireRow(pixels, width, ys, ye, x0, x1, SN, sDeck, sMu, bj * GW, (bj + 1) * GW, DECK_LEAST, DECK_PER, DECK_HAZES - 1, CLOUD_FAR, from, to, DECK_INK, net, coreHere ? CORES : null);
      }
      from = to;
    }
  };
  /** A block of sky near its sun: the disc cell by cell, or the plain sky and its glow over it. */
  const sunBlock = (xs: number, xe: number, ys: number, ye: number, up: number, sd: number): void => {
    {
      const d = Math.hypot((xs + xe + 1) / 2 - sunX, (ys + ye + 1) / 2 - sunY);
      if (d < sunR + SN) {
        for (let y = ys; y <= ye; y += 1) for (let x = xs; x <= xe; x += 1) sunCell(x, y, BAYER4[(x & 3) + ((y & 3) << 2)], up, sd);
        return;
      }
      // (Clear of its disc: the plain sky, then its glow over it, one strength to the block.)
      skyPlain(xs, xe, ys, ye, up, sd, false);
      const g = 1 - (d - sunR) / (sunOut - sunR);
      const k = g <= 0 ? 0 : sunGlow * g * g * 6;
      if (k + 0.95 < 1) return;
      for (let y = ys; y <= ye; y += 1) {
        const row = (y & 3) << 2;
        let i = y * width + xs;
        for (let x = xs; x <= xe; x += 1, i += 1) {
          const step = (k + BAYER4[(x & 3) + row]) | 0;
          const c = pixels[i];
          if (step <= 0 || c === 0) continue;
          pixels[i] = sunMix(c, step, covered);
        }
      }
    }
  };
  // (`later`: it may be left to be drawn with its suns' glow on it, if nothing shows through it.)
  const skyPlain = (xs: number, xe: number, ys: number, ye: number, up: number, sd: number, later: boolean): void => {
    const a = up < 0 ? 0 : up > 1 ? 1 : up;
    const low = (1 - a) * (1 - a) * (1 - a);
    const toSun = sd > 0 ? sd * sd * low : 0;
    const kS = skyK(low, toSun);
    const under = !covered && kS >= SKY_OVER;
    const vis = covered ? skyVis(low, toSun) : 0;
    const ext = covered ? extOf(a) : 1;
    const least = (kS - SKY_UNDER) / (SKY_OVER - SKY_UNDER);
    const dither = BAYER4;
    const one = toneOf(((xs - x0) / SN) | 0, ((ys - y0) / SN) | 0);
    const tones = SKY_FINE / one;
    const steps = kS * tones;
    const f0 = steps >= tones ? tones : steps | 0;
    // A cell takes the step above where its dither reaches it.
    const up1 = f0 >= tones ? 2 : f0 + 1 - steps;
    const c0 = f0 <= 0 ? 0 : skyInk(low, toSun, f0 * one);
    const c1 = f0 >= tones ? c0 : skyInk(low, toSun, (f0 + 1) * one);
    if (under && f0 >= tones) {
      for (let y = ys; y <= ye; y += 1) {
        const i = y * width;
        for (let x = xs; x <= xe; x += 1) pixels[i + x] = c0;
      }
      return;
    }
    // Round eight (exact): a block whose lights are all too dim to get past the sky is told so by one OR and one mask.
    let blockSees = covered;
    if (covered) {
      const hide = hiddenMask(vis, ext);
      let any = 0;
      for (let y = ys; y <= ye; y += 1) {
        const i0 = y * width;
        for (let x = xs; x <= xe; x += 1) any |= pixels[i0 + x];
      }
      if ((any & hide) === 0) blockSees = false;
    }
    if (later && !blockSees && c0 !== 0) {
      const bi = (xs - x0) / SN;
      SKY_ROW.is[bi] = 3;
      SKY_ROW.one[bi] = c0;
      SKY_ROW.two[bi] = c1;
      // (The first of the dither's sixteen levels at which a cell turns: that is all the picture has of it, so a block whose sun has moved by a hair is still the same block.)
      SKY_ROW.from[bi] = (Math.ceil(up1 * 16 - 0.5) + 0.5) / 16;
      return;
    }
    for (let y = ys; y <= ye; y += 1) {
      const row = (y & 3) << 2;
      let i = y * width + xs;
      for (let x = xs; x <= xe; x += 1, i += 1) {
        const bayer = dither[(x & 3) + row];
        if (covered) {
          if (blockSees && pixels[i] !== 0 && showsThrough(i, pixels[i], vis, ext, bayer)) continue;
        } else if (!under && bayer >= least && pixels[i] !== 0) continue;
        if (bayer >= up1) pixels[i] = c1;
        else if (c0 !== 0) pixels[i] = c0;
        else if ((pixels[i] === 0 || covered) && bayer < skyS) pixels[i] = black;
      }
    }
  };
  /**
   * Blocks of open sky under the evening's glow, from `bi` on along the row at `bj`, as `skyBlock` has each: what its two shades are and where the one turns into the other, left to be laid with the glow on it (`SKY_ROW`). Gives the first block that is
   * none. (The same sums in the same order, in one loop: by itself each block went through a dozen calls, twice as dear as the glow it was asked for.)
   */
  const skyRun = (bj: number, bi: number): number => {
    const { is, one, two: twos, from } = SKY_ROW;
    const pix = pixels;
    const mu = sMu;
    const sun = sTv;
    const deck = sDeck;
    const biomes = sBiome;
    const hits = sHit;
    const known = SKY_INK;
    const up0 = bj * GW;
    const low0 = up0 + GW;
    const ys = y0 + bj * SN;
    const ye = Math.min(ys + SN - 1, y1);
    const decked = deckIn > 0;
    const near2 = sunR > 0 ? (sunOut + SN) ** 2 : -1;
    const [lit1, high1, pale1, warm1] = [skyLit, highLit, skyPale, twilight];
    for (; bi < GW - 1; bi += 1) {
      const s00 = up0 + bi;
      const s01 = low0 + bi;
      if (biomes[s00] !== OFF || biomes[s00 + 1] !== OFF || biomes[s01] !== OFF || biomes[s01 + 1] !== OFF || hits[s00] + hits[s00 + 1] + hits[s01] + hits[s01 + 1] !== 4) return bi;
      // (All cloud: the sky behind it is not drawn.)
      if (decked && deck[s00] >= DECK_SOLID && deck[s00 + 1] >= DECK_SOLID && deck[s01] >= DECK_SOLID && deck[s01 + 1] >= DECK_SOLID) {
        is[bi] = 2;
        continue;
      }
      is[bi] = 1;
      const xs = x0 + bi * SN;
      const xe = xs + SN - 1 < x1 ? xs + SN - 1 : x1;
      const up = (mu[s00] + mu[s00 + 1] + mu[s01] + mu[s01 + 1]) * 0.25;
      const sd = (sun[s00] + sun[s00 + 1] + sun[s01] + sun[s01 + 1]) * 0.25;
      if ((xs - sunX) ** 2 + (ys - sunY) ** 2 < near2) {
        skyBlock(xs, xe, ys, ye, up, sd);
        continue;
      }
      const a = up < 0 ? 0 : up > 1 ? 1 : up;
      const low = (1 - a) * (1 - a) * (1 - a);
      const toSun = sd > 0 ? sd * sd * low : 0;
      const grain = fine >= 1 ? 1 : toneOf(bi, bj);
      const tones = SKY_FINE / grain;
      const steps = skyIn * (lit1 * (0.55 + 0.45 * low) + high1 * (1 - low) + pale1 * low + warm1 * toSun * 1.2) * tones;
      const f0 = steps >= tones ? tones : steps | 0;
      if (f0 > 0) {
        const warm = warm1 * toSun * 1.6;
        const key = (((low * SKY_LOWS + 0.5) | 0) * (SKY_WARMS + 1) + (warm > 0.02 ? (warm >= 1 ? SKY_WARMS : (warm * SKY_WARMS + 0.5) | 0) : 0)) * SKY_FINE + f0 * grain - 1;
        const c0 = known[key] | 0 || skyInk(low, toSun, f0 * grain) | 0;
        const c1 = f0 >= tones ? c0 : known[key + grain] | 0 || skyInk(low, toSun, (f0 + 1) * grain) | 0;
        let any = 0;
        for (let y = ys; y <= ye; y += 1) for (let i = y * width + xs, stop = i + xe - xs; i <= stop; i += 1) any |= pix[i];
        if (any === 0 || (any & hiddenMask(skyVis(low, toSun), extOf(a))) === 0) {
          is[bi] = 3;
          one[bi] = c0;
          twos[bi] = c1;
          from[bi] = (Math.ceil((f0 >= tones ? 2 : f0 + 1 - steps) * 16 - 0.5) + 0.5) / 16;
          continue;
        }
      }
      skyPlain(xs, xe, ys, ye, up, sd, true);
    }
    return bi;
  };
  // SURFACE SKY: the aurora at each sample, worked out when a block first wants it (NaN: not yet).
  if (aurIn > 0) {
    if (AUR.length < GW * GH) AUR = new Float32Array(GW * GH);
    AUR.fill(NaN, 0, GW * GH);
    auroraInks(asBright(air.sky[AIR_BINS - 1], mix(white, black, 0.15)), white, black);
  }
  const auroraOf = (s: number): number => {
    const was = AUR[s];
    if (was === was) return was;
    const gi = s % GW;
    const gj = (s / GW) | 0;
    const ux = (x0 + gi * SN + 0.5 - cx) / r;
    const vy = (y0 + gj * SN + 0.5 - cy) / r;
    let dx = CE[9] + (ux * CE[3] + vy * CE[6]) * camK;
    let dy = CE[10] + (ux * CE[4] + vy * CE[7]) * camK;
    let dz = CE[11] + (ux * CE[5] + vy * CE[8]) * camK;
    const n = 1 / Math.sqrt(dx * dx + dy * dy + dz * dz);
    dx *= n;
    dy *= n;
    dz *= n;
    const a = (dx * upX + dy * upY + dz * upZ - dip) / (1 - dip);
    let k = auroraUp(a);
    if (k > 0) {
      // Where the ray meets the aurora's shell, in the planet's frame.
      const b = CE[0] * dx + CE[1] * dy + CE[2] * dz;
      const c = D * D - (1 + AURORA_H) * (1 + AURORA_H);
      const t = -b + Math.sqrt(Math.max(0, b * b - c));
      const px = CE[0] + dx * t;
      const py = CE[1] + dy * t;
      const pz = CE[2] + dz * t;
      k *= aurIn * auroraAt(M[0] * px + M[1] * py + M[2] * pz, M[3] * px + M[4] * py + M[5] * pz, M[6] * px + M[7] * py + M[8] * pz, v.airClock ?? v.clock, w.seed);
    }
    AUR[s] = k;
    return k;
  };
  /** SURFACE SKY: the aurora's cells over a block of sky already drawn, its four samples' strengths blended. */
  const auroraBlock = (xs: number, xe: number, ys: number, ye: number, s00: number): void => {
    const a00 = auroraOf(s00);
    const a10 = auroraOf(s00 + 1);
    const a01 = auroraOf(s00 + GW);
    const a11 = auroraOf(s00 + GW + 1);
    if (a00 + a10 + a01 + a11 < 0.05) return;
    for (let y = ys; y <= ye; y += 1) {
      const fv = (y - ys) / SN;
      let k = (a00 + (a01 - a00) * fv) * 4;
      const dk = ((a10 + (a11 - a10) * fv) * 4 - k) / SN;
      const row = (y & 3) << 2;
      let i = y * width + xs;
      for (let x = xs; x <= xe; x += 1, k += dk, i += 1) {
        const n = k + BAYER4[(x & 3) + row];
        if (n < 1) continue;
        pixels[i] = AURORA_INK[n >= 4 ? 3 : (n | 0) - 1];
      }
    }
  };
  /** T7 CLOUDS: the deck's own cells over a block of sky already drawn (`s00` its first sample, `up` its height up). */
  const deckBlock = (xs: number, xe: number, ys: number, ye: number, s00: number, up: number, near: boolean): void => {
    const c00 = sDeck[s00];
    const c10 = sDeck[s00 + 1];
    const c01 = sDeck[s00 + GW];
    const c11 = sDeck[s00 + GW + 1];
    if (c00 < DECK_LEAST && c10 < DECK_LEAST && c01 < DECK_LEAST && c11 < DECK_LEAST) return;
    const a = up < 0 ? 0 : up > 1 ? 1 : up;
    const far = (1 - a) * (1 - a) * (1 - a) * (DECK_HAZES - 1);
    const dither = BAYER4;
    const ink = DECK_INK;
    const rows = GLOW_ROWS;
    const perSN = 1 / SN;
    for (let y = ys; y <= ye; y += 1) {
      const fv = (y - ys) / SN;
      let c = c00 + (c01 - c00) * fv;
      const dc = (c10 + (c11 - c10) * fv - c) / SN;
      const by = (y & 3) << 2;
      let i = y * width + xs;
      const glowsAlong = ((y - ys) * GW + (s00 % GW)) * glowing;
      for (let x = xs; x <= xe; x += 1, c += dc, i += 1) {
        const bayer = dither[(x & 3) + by];
        const n = c * DECK_PER + bayer;
        if (n < 1) continue;
        const tone = n >= DECK_TONES ? DECK_TONES - 1 : (n | 0) - 1;
        const id = tone * DECK_HAZES + ((far + bayer) | 0);
        let c1 = ink[id];
        if (glowing > 0) c1 = alight(c1, id, tone, rows, glowsAlong, (x - xs) * perSN, (x & 3) + by);
        // (Before a sun itself: its core comes through.)
        if (near) for (let m = 0; m < glowing; m += 1) c1 = burning(c1, coreAt((x + 0.5 - cx) / r, (y + 0.5 - cy) / r, m), m, tone / DECK_TONES, bayer);
        pixels[i] = c1;
      }
    }
  };
  /** ...and one cell of it, in a block the ground's line crosses (from the samples that are sky). */
  const deckCell = (x: number, y: number, s00: number, fu: number, fv: number): void => {
    if (sDeck[s00] < DECK_LEAST && sDeck[s00 + 1] < DECK_LEAST && sDeck[s00 + GW] < DECK_LEAST && sDeck[s00 + GW + 1] < DECK_LEAST) return;
    let c = 0;
    let tw = 0;
    for (let n = 0; n < 4; n += 1) {
      const s = s00 + (n & 1) + (n >> 1) * GW;
      if (sDeck[s] === NO_DECK) continue;
      const wn = ((n & 1) === 1 ? fu : 1 - fu) * (n > 1 ? fv : 1 - fv) + 1e-4;
      c += sDeck[s] * wn;
      tw += wn;
    }
    if (tw === 0) return;
    const bayer = screenBayer(x, y);
    const n = (c / tw) * DECK_PER + bayer;
    if (n < 1) return;
    const a = (RAY[0] * upX + RAY[1] * upY + RAY[2] * upZ - dip) / (1 - dip);
    const l = a < 0 ? 1 : a > 1 ? 0 : 1 - a;
    const tone = n >= DECK_TONES ? DECK_TONES - 1 : (n | 0) - 1;
    const id = tone * DECK_HAZES + ((l * l * l * (DECK_HAZES - 1) + bayer) | 0);
    // (The row's glows are in hand: `glowEdge`.)
    pixels[y * width + x] = glowing > 0 ? alight(DECK_INK[id], id, tone, GLOW_EDGE, 0, fu, (x & 3) + ((y & 3) << 2)) : DECK_INK[id];
  };
  /** The rim's cell `i`, from outside the air: `hgt` radii up, `out` cells off the edge, the sun's height `mu` over it. */
  const edge = (i: number, hgt: number, out: number, mu: number, bayer: number): void => {
    // (GRAND part 6: the lit edge's whole line is drawn over what is behind it, so the galaxy leaves no gap in it.)
    const whole = edgeOn && out < 1 && mu > 0;
    if (pixels[i] !== 0 && !whole) return;
    if (one >= 1 && edgeOn) {
      const ink = airInk(hgt / airWide, mu, bayer);
      if (ink !== 0) pixels[i] = two ? inTwo(ink, LIT.level, LIT.light) : ink;
      return;
    }
    const was = pixels[i];
    if (hgt < air.height && !whole) rim(pixels, i, air, mu, hgt, bayer, black);
    if (edgeOn && out < EDGE && (whole || pixels[i] === 0)) edgeInk(pixels, i, air, mu, out, bayer, black, white);
    if (one > 0 && edgeOn) {
      const ink = airInk(hgt / airWide, mu, bayer);
      const had = pixels[i] === was && !whole ? 0 : pixels[i];
      if (ink !== 0 || had !== 0) {
        const c = blend(had === 0 ? black : had, ink === 0 ? black : ink, one);
        pixels[i] = had !== 0 || (c & 0xf0f0f0) !== 0 ? c : was;
      }
    }
    if (two && pixels[i] !== was) pixels[i] = inTwo(pixels[i], LIT.level, LIT.light);
  };
  /** ONE LIGHT, speed: a whole block of its air, between its four samples (`airy`): no ray for each cell. */
  const airBlock = (xs: number, xe: number, ys: number, ye: number, s00: number): void => {
    const s10 = s00 + 1, s01 = s00 + GW, s11 = s01 + 1;
    const h00 = sTv[s00], h10 = sTv[s10], h01 = sTv[s01], h11 = sTv[s11];
    if (h00 >= airEnds && h10 >= airEnds && h01 >= airEnds && h11 >= airEnds) return;
    const m00 = sMu[s00], m10 = sMu[s10], m01 = sMu[s01], m11 = sMu[s11];
    // (Under two suns in the light of both, the block's middle's: each ink turned into it once.)
    const side = two ? (sLevel[s00] + sLevel[s10] + sLevel[s01] + sLevel[s11]) * 0.25 : 0;
    const light = two ? (sLight[s00] + sLight[s10] + sLight[s01] + sLight[s11]) * 0.25 : 1;
    let ink0 = 0;
    let out0 = 0;
    let ink1 = 0;
    let out1 = 0;
    for (let y = ys; y <= ye; y += 1) {
      const fv = (y - ys) / SN;
      let h = h00 + (h01 - h00) * fv;
      const dh = (h10 + (h11 - h10) * fv - h) / SN;
      let mu = m00 + (m01 - m00) * fv;
      const dm = (m10 + (m11 - m10) * fv - mu) / SN;
      const by = (y & 3) << 2;
      let i = y * width + xs;
      for (let x = xs; x <= xe; x += 1, i += 1, h += dh, mu += dm) {
        if (pixels[i] !== 0) continue;
        let ink = airInk(h, mu, BAYER4[(x & 3) + by]);
        if (ink === 0) continue;
        if (two) {
          if (ink === ink0) ink = out0;
          else if (ink === ink1) ink = out1;
          else {
            ink1 = ink0;
            out1 = out0;
            ink0 = ink;
            out0 = ink = inTwo(ink, side, light);
          }
        }
        const c = one >= 1 ? ink : blend(black, ink, one);
        // (While hardly any of it is there yet the sky stays empty: black air would hide what lies behind.)
        if (one >= 1 || (c & 0xf0f0f0) !== 0) pixels[i] = c;
      }
    }
  };
  /** THE RIM: the air seen edge-on against space, on the sunny side, on empty cells only (stars show through). `rayed`: its ray is in RAY already. */
  const rimCell = (x: number, y: number, ux: number, vy: number, q: number, rayed: boolean): void => {
    const i = y * width + x;
    if (skyIn > 0) {
      // T4 SKY: the ray's sky, against the rim's glow where the ray passes through the shell: the brighter is drawn.
      if (!rayed) camRay(ux, vy, camK);
      const bayer = screenBayer(x, y);
      const a = (RAY[0] * upX + RAY[1] * upY + RAY[2] * upZ - dip) / (1 - dip);
      const sd = two ? glowWay(RAY[0], RAY[1], RAY[2], twi1, twi2) : RAY[0] * Lx + RAY[1] * Ly + RAY[2] * Lz;
      const hgt = RAY[7];
      if (nearSun(x, y)) {
        sunCell(x, y, bayer, a, sd);
        if (others !== null) otherSuns(x, x, y, y);
        return;
      }
      // (The rim models the shell seen from outside it; as the camera sinks into the air the sky takes its place.)
      // (Two suns' light is only worked out where some rim may show: under a whole sky none does.)
      const rimMu = two ? (rimCan && hgt < air.height ? levelLit(RAY[3], RAY[4], RAY[5]) : -1) : RAY[3] * Lx + RAY[4] * Ly + RAY[5] * Lz;
      const kR = rimCan && hgt < air.height ? rimK(air, rimMu, hgt) * (1 - skyS) : 0;
      if (!skyCell(i, bayer, a, sd, kR) && pixels[i] === 0) {
        rim(pixels, i, air, two && !(rimCan && hgt < air.height) ? levelLit(RAY[3], RAY[4], RAY[5]) : rimMu, hgt, bayer, black);
        if (two && pixels[i] !== 0) pixels[i] = inTwo(pixels[i], LIT.level, LIT.light);
      }
      if (others !== null) otherSuns(x, x, y, y);
      return;
    }
    if (thick === 0) return;
    const bayer = screenBayer(x, y);
    if (viaCam) {
      // Through a camera: the air the ray passes through at its lowest (from inside the air, all the sky above).
      if (!rayed) camRay(ux, vy, camK);
      const hgt = RAY[7];
      edge(i, hgt, RAY[6] > 0 ? (hgt / RAY[6]) * focal : EDGE, two ? levelLit(RAY[3], RAY[4], RAY[5]) : RAY[3] * Lx + RAY[4] * Ly + RAY[5] * Lz, bayer);
    } else if (persp) {
      let dx = ux * kp;
      let dy = vy * kp;
      const n = 1 / Math.sqrt(dx * dx + dy * dy + 1);
      dx *= n;
      dy *= n;
      const dz = n;
      const hgt = Math.sqrt(D * D * (1 - dz * dz)) - 1;
      const out = (Math.sqrt(q) - 1) * r;
      if (hgt >= airTop && out >= EDGE) return;
      const tc = D * dz;
      const mx = tc * dx;
      const my = tc * dy;
      const mz = -D + tc * dz;
      const ml = Math.sqrt(mx * mx + my * my + mz * mz);
      edge(i, hgt, out, two ? levelLit(mx / ml, my / ml, mz / ml) : (mx * Lx + my * Ly + mz * Lz) / ml, bayer);
    } else {
      const d = Math.sqrt(q);
      const hgt = d - 1;
      edge(i, hgt, hgt * r, two ? levelLit(ux / d, vy / d, 0) : (ux * Lx + vy * Ly) / d, bayer);
    }
  };

  // TERRAIN READABLE: the ground's cells pick without a dither, and its clouds are laid over it after (`cloudRow`).
  const DITH = read ? FLAT : BAYER4;
  const under = read ? null : weather;
  /** The day going out of the ground along that line, evenly, in place of night's dots coming in: `c` by day, `tv` its shade. */
  const nightOn = (c: number, biome: number, tv: number, mu: number): number => {
    const star = tv - 0.05;
    const dark = starIn > 0 ? starPal[biome * STARS + (star >= STARS - 1 ? STARS - 1 : star > 0 ? star | 0 : 0)] : nightPal[biome];
    return blend(dark, c, (mu - NIGHT_TO) / NIGHT_SPAN);
  };
  /** ...and life's lights coming on there, from the sun's setting on (as the night's own cells have them). */
  const lightsOn = (c: number, biome: number, s00: number, fu: number, fv: number, fp: number): number => {
    if (!now.manmade || SEA_OF[biome] === 1 || LIGHTS_OF[biome] !== 1) return c;
    const w00 = (1 - fu) * (1 - fv);
    const w10 = fu * (1 - fv);
    const w01 = (1 - fu) * fv;
    const w11 = fu * fv;
    const s10 = s00 + 1;
    const s01 = s00 + GW;
    const s11 = s01 + 1;
    if (sH[s00] * w00 + sH[s10] * w10 + sH[s01] * w01 + sH[s11] * w11 >= 0.07) return c;
    const lit = townLight(sQx[s00] * w00 + sQx[s10] * w10 + sQx[s01] * w01 + sQx[s11] * w11, sQy[s00] * w00 + sQy[s10] * w10 + sQy[s01] * w01 + sQy[s11] * w11, sQz[s00] * w00 + sQz[s10] * w10 + sQz[s01] * w01 + sQz[s11] * w11, fp);
    return lit === 0 ? c : lit === 2 ? lightOn : lightDim;
  };
  /** The warm band along the line into night, as a tint in place of its dots: as much of it at each height of the sun as the dots gave. */
  const duskOn = (c: number, mu: number): number => blend(c, dusk, 0.32 * (1 - Math.abs(mu) / DUSK_HALF) * duskK);
  const cliffHere = closeIn > 0 && crisp <= 0 ? cliff : -1;
  /** The glints of a block's sea, laid over it once it is drawn: where `general` shows sea by day, its ripples' light and the sheen between. */
  const glintNumbers = { read, duskOn, GW, SN, width, weather: under, glint, glintSoft, glintFaint, rippleTime, dusk, duskK, thick, hazeAt, sGlint, sMu, sCloud, sPart, sQx, sQy, sQz, sBiome, BAYER4: DITH, SEA_OF };
  loosen('glint', glintNumbers);
  const glintBlock = (xs: number, xe: number, ys: number, ye: number, s00: number): void => {
    const { read, duskOn, GW, SN, width, weather, glint, glintSoft, glintFaint, rippleTime, dusk, duskK, thick, hazeAt, sGlint, sMu, sCloud, sPart, sQx, sQy, sQz, sBiome, BAYER4, SEA_OF } = glintNumbers;
    const s10 = s00 + 1;
    const s01 = s00 + GW;
    const s11 = s01 + 1;
    const gl00 = sGlint[s00], gl10 = sGlint[s10], gl01 = sGlint[s01], gl11 = sGlint[s11];
    const mu00 = sMu[s00], mu10 = sMu[s10], mu01 = sMu[s01], mu11 = sMu[s11];
    const cl = weather !== null;
    const cv00 = sCloud[s00], cv10 = sCloud[s10], cv01 = sCloud[s01], cv11 = sCloud[s11];
    const k00 = SEA_OF[sBiome[s00]], k10 = SEA_OF[sBiome[s10]], k01 = SEA_OF[sBiome[s01]], k11 = SEA_OF[sBiome[s11]];
    const part = (sPart[s00] + sPart[s10] + sPart[s01] + sPart[s11]) * 0.25;
    const hazed = part >= 0.04;
    const sky = hazeAt(s00, (mu00 + mu10 + mu01 + mu11) * 0.25, part);
    let ink0 = glint;
    let ink1 = glintSoft;
    let ink2 = glintFaint;
    if (two && (secondPath(s00) || secondPath(s10) || secondPath(s01) || secondPath(s11))) {
      const theirs = glints2((sideAt(s00) + sideAt(s10) + sideAt(s01) + sideAt(s11)) * 0.25);
      ink0 = theirs[0];
      ink1 = theirs[1];
      ink2 = theirs[2];
    }
    const bright = hazed ? veil(ink0, sky, part) : ink0;
    const soft = hazed ? veil(ink1, sky, part) : ink1;
    const faint = hazed ? veil(ink2, sky, part) : ink2;
    // The ripples' size here: the whole halving about RIPPLE_WIDE cells across.
    const dx = sQx[s10] - sQx[s00], dy = sQy[s10] - sQy[s00], dz = sQz[s10] - sQz[s00];
    const want = SN / (RIPPLE_WIDE * Math.sqrt(dx * dx + dy * dy + dz * dz) + 1e-12);
    const per = 1 << (31 - Math.clz32(want < 1 ? 1 : want > 4e6 ? 4e6 : want));
    const perSN = 1 / SN;
    const px = dx * per * perSN, py = dy * per * perSN, pz = dz * per * perSN;
    for (let y = ys; y <= ye; y += 1) {
      const fv = (y - ys) * perSN;
      const gL = gl00 + (gl01 - gl00) * fv;
      const gR = gl10 + (gl11 - gl10) * fv;
      if (gL <= GLINT_LEAST && gR <= GLINT_LEAST) {
        RAN[y - ys] = RAN_2[y - ys] = 65535;
        continue;
      }
      const muL = mu00 + (mu01 - mu00) * fv;
      const muR = mu10 + (mu11 - mu10) * fv;
      const cvL = cv00 + (cv01 - cv00) * fv;
      const cvR = cv10 + (cv11 - cv10) * fv;
      let x3 = (sQx[s00] + (sQx[s01] - sQx[s00]) * fv) * per + RIPPLE_FROM;
      let y3 = (sQy[s00] + (sQy[s01] - sQy[s00]) * fv) * per + RIPPLE_FROM;
      let z3 = (sQz[s00] + (sQz[s01] - sQz[s00]) * fv) * per + RIPPLE_FROM;
      // (The two on the left: the block before's.)
      let was = RAN[y - ys];
      let was2 = RAN_2[y - ys];
      let i = y * width + xs;
      for (let x = xs; x <= xe; x += 1, i += 1, x3 += px, y3 += py, z3 += pz) {
        const now = rippleAt(x3, y3, z3, rippleTime);
        // (The three's chances of it: a third of the share each.)
        const turned = (now < was ? (now < was2 ? now : was2) : was < was2 ? was : was2) * RIPPLE_SHARE;
        was2 = was;
        was = now;
        const fu = (x - xs) * perSN;
        const g = gL + (gR - gL) * fu;
        if (g <= GLINT_LEAST) continue;
        if (turned >= g * GLINT_SHEEN) continue;
        const bayer = BAYER4[(x & 3) + ((y & 3) << 2)];
        if (cl && (cvL + (cvR - cvL) * fu) * 4.5 > bayer) continue;
        if ((fu > bayer ? (fv > 1 - bayer ? k11 : k10) : fv > 1 - bayer ? k01 : k00) === 0) continue;
        const mu = muL + (muR - muL) * fu;
        if (read ? mu <= NIGHT_TO : bayer > (mu - NIGHT_TO) / NIGHT_SPAN) continue;
        let c = turned < g ? (turned < g * g * GLINT_BRIGHT ? bright : soft) : faint;
        if (thick > 0 && mu < DUSK_HALF) {
          if (read) c = duskOn(c, mu);
          else if (bayer < (1 - Math.abs(mu) / DUSK_HALF) * duskK) c = blend(c, dusk, 0.32);
        }
        pixels[i] = c;
      }
      RAN[y - ys] = was;
      RAN_2[y - ys] = was2;
    }
  };
  /** The same for one cell of the sea (coloured `c`), where the cells go one by one. */
  const glintOn = (c: number, s00: number, fu: number, fv: number, g: number): number => {
    const turned = turnedAt(s00, fu, fv);
    if (turned >= g * GLINT_SHEEN) return c;
    if (secondPath(s00)) return glints2((sideAt(s00) + sideAt(s00 + 1)) * 0.5)[turned < g ? (turned < g * g * GLINT_BRIGHT ? 0 : 1) : 2];
    return turned < g ? (turned < g * g * GLINT_BRIGHT ? glint : glintSoft) : glintFaint;
  };
  /** ...and how much of the light is on a cell of its path, 0 to 1. */
  const glintOf = (s00: number, fu: number, fv: number, g: number): number => {
    const turned = turnedAt(s00, fu, fv);
    return turned >= g * GLINT_SHEEN ? 0 : turned < g ? (turned < g * g * GLINT_BRIGHT ? 0.92 : 0.55) : 0.2;
  };
  /** How far a cell's ripple, or the nearer of the two on its left, is from turned the sun's way. */
  const turnedAt = (s00: number, fu: number, fv: number): number => {
    const s10 = s00 + 1;
    const s01 = s00 + GW;
    const s11 = s01 + 1;
    const dx = sQx[s10] - sQx[s00], dy = sQy[s10] - sQy[s00], dz = sQz[s10] - sQz[s00];
    const want = SN / (RIPPLE_WIDE * Math.sqrt(dx * dx + dy * dy + dz * dz) + 1e-12);
    const per = 1 << (31 - Math.clz32(want < 1 ? 1 : want > 4e6 ? 4e6 : want));
    const w00 = (1 - fu) * (1 - fv);
    const w10 = fu * (1 - fv);
    const w01 = (1 - fu) * fv;
    const w11 = fu * fv;
    const x = (sQx[s00] * w00 + sQx[s10] * w10 + sQx[s01] * w01 + sQx[s11] * w11) * per + RIPPLE_FROM;
    const y = (sQy[s00] * w00 + sQy[s10] * w10 + sQy[s01] * w01 + sQy[s11] * w11) * per + RIPPLE_FROM;
    const z = (sQz[s00] * w00 + sQz[s10] * w10 + sQz[s01] * w01 + sQz[s11] * w11) * per + RIPPLE_FROM;
    const step = per / SN;
    return RIPPLE_SHARE * Math.min(rippleAt(x, y, z, rippleTime), rippleAt(x - dx * step, y - dy * step, z - dz * step, rippleTime), rippleAt(x - 2 * dx * step, y - 2 * dy * step, z - 2 * dz * step, rippleTime));
  };

  /** SECOND SUNS: the second sun's share of the light at a sample: its slope's, or level where a cloud lies over it. */
  const sideAt = (s: number): number => {
    if (weather !== null && sCloud[s] > 0) return sLevel[s];
    // (In a cloud's shadow what is left is the other sun's. Visitors' ground has none: `cast`.)
    if (cast === null) return sSide[s];
    const shade = sShade[s];
    return shade > SHADOW_FROM && sMu[s] > 0 ? shadedSide(sSide[s], shade >= SHADOW_WHOLE ? 1 : (shade - SHADOW_FROM) / (SHADOW_WHOLE - SHADOW_FROM)) : sSide[s];
  };
  /** Pixel i, drawn as by one sun, in the light of both: `side` the second's share of it, `light` how bright. */
  const twoCell = (i: number, side: number, light: number): void => {
    const k = (((side * SIDES + 0.5) | 0) * (LIGHTS + 1) + ((light * LIGHTS + 0.5) | 0)) * 3;
    const c = pixels[i];
    const red = ((c & 255) * TWO_INK[k]) >>> 8;
    const green = (((c >>> 8) & 255) * TWO_INK[k + 1]) >>> 8;
    const blue = (((c >>> 16) & 255) * TWO_INK[k + 2]) >>> 8;
    pixels[i] = (0xff000000 | ((blue > 255 ? 255 : blue) << 16) | ((green > 255 ? 255 : green) << 8) | (red > 255 ? 255 : red)) >>> 0;
  };
  /** The same over a row of whole blocks, once their ground, its glints and its clouds are drawn. */
  const twoRow = (bj: number): void => {
    const ys = y0 + bj * SN;
    const ye = Math.min(ys + SN - 1, y1);
    for (let bi = 0; bi < GW - 1; bi += 1) {
      const s00 = bj * GW + bi;
      const s10 = s00 + 1;
      const s01 = s00 + GW;
      const s11 = s01 + 1;
      if (sBiome[s00] === OFF || sBiome[s10] === OFF || sBiome[s01] === OFF || sBiome[s11] === OFF) continue;
      if (!(viaCam ? sHit[s10] + sHit[s00] + sHit[s11] + sHit[s01] === 4 : qOf(bi, bj) < 1 && qOf(bi + 1, bj) < 1 && qOf(bi, bj + 1) < 1 && qOf(bi + 1, bj + 1) < 1)) continue;
      const a00 = sideAt(s00), a10 = sideAt(s10), a01 = sideAt(s01), a11 = sideAt(s11);
      const l00 = sLight[s00], l10 = sLight[s10], l01 = sLight[s01], l11 = sLight[s11];
      // (All by the first sun, as bright as it is: drawn already.)
      if (Math.max(a00, a10, a01, a11) * SIDES < 0.5 && Math.min(l00, l10, l01, l11) * LIGHTS > LIGHTS - 0.5) continue;
      const xs = x0 + bi * SN;
      const xe = Math.min(xs + SN - 1, x1);
      for (let y = ys; y <= ye; y += 1) {
        const fv = (y - ys) / SN;
        let a = a00 + (a01 - a00) * fv;
        const da = (a10 + (a11 - a10) * fv - a) / SN;
        let l = l00 + (l01 - l00) * fv;
        const dl = (l10 + (l11 - l10) * fv - l) / SN;
        let i = y * width + xs;
        for (let x = xs; x <= xe; x += 1, i += 1, a += da, l += dl) twoCell(i, a, l);
      }
    }
  };
  // SECOND SUNS 4: THE LIGHT THAT IS LEFT, laid over the ground as the sun goes. (After the ground's own colours, its shadows and its second sun's light: all of those go out with their suns.)
  /** The sky toward a unit way, as it is drawn there (no core of a sun, no cloud, no star). */
  const skyToward = (x: number, y: number, z: number): number => {
    const u = (x * upX + y * upY + z * upZ - dip) / (1 - dip);
    const a = u < 0 ? 0 : u > 1 ? 1 : u;
    const low = (1 - a) * (1 - a) * (1 - a);
    const sd = two ? glowWay(x, y, z, twi1, twi2) : x * Lx + y * Ly + z * Lz;
    const toSun = sd > 0 ? sd * sd * low : 0;
    const c = mix(black, skyInk(low, toSun, SKY_FINE), Math.min(1, skyK(low, toSun)));
    if (glowing === 0) return c;
    for (let n = 0; n < glowing; n += 1) GLOWS_HERE[n] = glowAt(n, x, y, z);
    return litSky(c, 0.47);
  };
  // (Level ways there: to where the first sun stands, and to its side.)
  const levelL = Math.hypot(Lx - mu1 * upX, Ly - mu1 * upY, Lz - mu1 * upZ) || 1;
  const [ax, ay, az] = [(Lx - mu1 * upX) / levelL, (Ly - mu1 * upY) / levelL, (Lz - mu1 * upZ) / levelL];
  const [bx, by, bz] = [upY * az - upZ * ay, upZ * ax - upX * az, upX * ay - upY * ax];
  // SECOND SUNS 5: whose light lies on the sea in a path: each sun by its colour through that air, and the night's strongest light. Five numbers and a colour each.
  const paths: { x: number; y: number; z: number; ink: number; much: number; thin: number }[] = [];
  if (darkens) {
    // The whole sky's light on level ground: nine ways of it, the ones overhead counting most.
    let [red, green, blue, sum] = [0, 0, 0, 0];
    for (let n = 0; n < 9; n += 1) {
      const high = n === 0 ? 1 : n < 5 ? 0.6 : 0.2;
      const turn = (n * Math.PI) / 2 + (n < 5 ? 0 : Math.PI / 4);
      const [c, s, f] = [Math.cos(turn), Math.sin(turn), Math.sqrt(1 - high * high)];
      const ink = skyToward(upX * high + (ax * c + bx * s) * f, upY * high + (ay * c + by * s) * f, upZ * high + (az * c + bz * s) * f);
      red += (ink & 255) * high;
      green += ((ink >>> 8) & 255) * high;
      blue += ((ink >>> 16) & 255) * high;
      sum += high;
    }
    const sky = pixel(Math.round(red / sum), Math.round(green / sum), Math.round(blue / sum));
    let [lr, lg, lb, n] = [0, 0, 0, 0];
    // (Of the kinds there were before the grown lands: these mix two of them, and would only weigh those double.)
    for (let b = BIOME.SEA_ICE + 1; b <= BIOME.SALT; b += 1) if (GLOW_OF[b] === 0) {
      const c = pal[b * TONES + 2];
      [lr, lg, lb, n] = [lr + (c & 255), lg + ((c >>> 8) & 255), lb + ((c >>> 16) & 255), n + 1];
    }
    for (let b = 0; b < BIOMES * 2; b += 1) LAND_OF[b] = pal[b * TONES + 2];
    darkFrame(LAND_OF.subarray(0, BIOMES * 2), pixel(Math.round(lr / n), Math.round(lg / n), Math.round(lb / n)), sky, moon);
    if (SEA_HAS.length < GW * GH) {
      SEA = new Float32Array(GW * GH * SEA_KEEPS);
      SEA_HAS = new Uint8Array(GW * GH);
    }
    SEA_HAS.fill(0, 0, GW * GH);
    SKY_SEEN.fill(NaN);
    SEA_IN.fill(-1);
    EVEN_WAS.fill(-1);
    PATH_WAS.fill(-1);
    for (const o of airSuns) {
      const high = o.x * upX + o.y * upY + o.z * upZ - dip;
      const much = Math.min(1, Math.max(0, (high + 0.012) / 0.03)) * o.lit ** 0.5;
      if (much > 0) paths.push({ x: o.x, y: o.y, z: o.z, much, thin: GLINT_THIN * (1 - 0.5 * Math.min(1, Math.max(0, 1 - high / DUSK_FROM))), ink: mix(through(o.ink, 1 / (Math.max(0, high) + 0.025), depth), white, 0.3) });
    }
    if (moon !== null && moon.strength * lead > 0.15) paths.push({ x: moon.x, y: moon.y, z: moon.z, thin: GLINT_THIN * 0.6, much: Math.min(1, Math.max(0, moon.strength * lead - 0.15) * 1.4), ink: moon.ink });
  }
  /** The sky at height `n` and way round `m` of the table, worked out when it is first wanted, evenly: `at` where its three numbers are. */
  const skySeen = (n: number, m: number): number => {
    const at = (n * SKY_ROUND + m) * 3;
    if (SKY_SEEN[at] === SKY_SEEN[at]) return at;
    const a = (n / (SKY_HIGHS - 1)) ** 2;
    const up = dip + a * (1 - dip);
    const flat = Math.sqrt(Math.max(0, 1 - up * up));
    const [c, d] = [Math.cos((m / SKY_ROUND) * Math.PI * 2) * flat, Math.sin((m / SKY_ROUND) * Math.PI * 2) * flat];
    const [x, y, z] = [upX * up + ax * c + bx * d, upY * up + ay * c + by * d, upZ * up + az * c + bz * d];
    const low = (1 - a) * (1 - a) * (1 - a);
    const sd = two ? glowWay(x, y, z, twi1, twi2) : x * Lx + y * Ly + z * Lz;
    const toSun = sd > 0 ? sd * sd * low : 0;
    const warm = Math.min(1, twilight * toSun * 1.6);
    const k = Math.min(1, skyK(low, toSun));
    for (let i = 0; i < 3; i += 1) {
      const c0 = ((skyTop >>> (i * 8)) & 255) * (1 - low) + ((skyLow >>> (i * 8)) & 255) * low;
      SKY_INKS[i] = (c0 + (((skyDusk >>> (i * 8)) & 255) - c0) * warm) * k;
    }
    for (let o = 0; o < glowing; o += 1) GLOWS_HERE[o] = glowAt(o, x, y, z);
    if (glowing > 0) litEven(SKY_INKS);
    // (And the stars in it, all together.)
    for (let i = 0; i < 3; i += 1) SKY_INKS[i] += STARLIGHT[i] * 30;
    SKY_SEEN[at] = SKY_INKS[0];
    SKY_SEEN[at + 1] = SKY_INKS[1];
    SKY_SEEN[at + 2] = SKY_INKS[2];
    return at;
  };
  /** The sky `high` over the horizon (0 to 1) and `round` steps round, between the table's four places, into SEA at `to`. */
  const skyInto = (high: number, round: number, to: number): void => {
    const h = Math.min(SKY_HIGHS - 1.001, Math.sqrt(high <= 0 ? 0 : high) * (SKY_HIGHS - 1));
    const [n, m] = [h | 0, round | 0];
    const [fn, fm, m1] = [h - n, round - m, m + 1 >= SKY_ROUND ? 0 : m + 1];
    const [a, b, c, d] = [skySeen(n, m), skySeen(n, m1), skySeen(n + 1, m), skySeen(n + 1, m1)];
    for (let i = 0; i < 3; i += 1) SEA[to + i] = (SKY_SEEN[a + i] * (1 - fm) + SKY_SEEN[b + i] * fm) * (1 - fn) + (SKY_SEEN[c + i] * (1 - fm) + SKY_SEEN[d + i] * fm) * fn;
  };
  /** What the sea shows at a sample, worked out when it is first wanted: the ends of the sky its waves mirror, how much of a wave is seen, and the suns' path. */
  const seaSample = (s: number): void => {
    if (SEA_HAS[s] === 1) return;
    SEA_HAS[s] = 1;
    const to = s * SEA_KEEPS;
    const [ux, vy] = [(x0 + (s % GW) * SN + 0.5 - cx) / r, (y0 + ((s / GW) | 0) * SN + 0.5 - cy) / r];
    let [dx, dy, dz] = [CE[9] + (ux * CE[3] + vy * CE[6]) * camK, CE[10] + (ux * CE[4] + vy * CE[7]) * camK, CE[11] + (ux * CE[5] + vy * CE[8]) * camK];
    const l = 1 / Math.sqrt(dx * dx + dy * dy + dz * dz);
    [dx, dy, dz] = [dx * l, dy * l, dz * l];
    const [qx, qy, qz] = [sQx[s], sQy[s], sQz[s]];
    const [hx, hy, hz] = [M[0] * qx + M[3] * qy + M[6] * qz, M[1] * qx + M[4] * qy + M[7] * qz, M[2] * qx + M[5] * qy + M[8] * qz];
    const down = dx * hx + dy * hy + dz * hz;
    const [rx, ry, rz] = [dx - 2 * down * hx, dy - 2 * down * hy, dz - 2 * down * hz];
    const high = (rx * upX + ry * upY + rz * upZ - dip) / (1 - dip);
    let round = (Math.atan2(rx * bx + ry * by + rz * bz, rx * ax + ry * ay + rz * az) / (Math.PI * 2)) * SKY_ROUND;
    if (round < 0) round += SKY_ROUND;
    if (round >= SKY_ROUND) round = 0;
    skyInto(high - 2 * LEAN, round, to);
    skyInto(high + 2 * LEAN, round, to + 3);
    // (Its own hue, as light as the sky it shows; and far off the horizon's, as the haze has it.)
    const deep = pal[(sBiome[s] !== OFF && SEA_OF[sBiome[s]] === 1 ? sBiome[s] : BIOME.SEA) * TONES + 2];
    const hue = ownHue(-down) / Math.max(1, lumaOf(deep));
    const far = sPart[s] < 0.04 ? 0 : sPart[s];
    const sky = far > 0 ? skySeen(0, Math.round(round) % SKY_ROUND) : 0;
    for (let end = to; end < to + 6; end += 3) {
      const light = (0.3 * SEA[end] + 0.59 * SEA[end + 1] + 0.11 * SEA[end + 2]) * hue;
      const kept = 1 - ownHue(-down);
      for (let i = 0; i < 3; i += 1) {
        const c = SEA[end + i] * kept + ((deep >>> (i * 8)) & 255) * light;
        SEA[end + i] = far > 0 ? c + (SKY_SEEN[sky + i] - c) * far : c;
      }
    }
    const cells = ((WAVE_LONG / waveMap) * Math.sqrt(Math.max(0, -down))) / ((Math.hypot(hx - CE[0], hy - CE[1], hz - CE[2]) * camK) / r);
    SEA[to + 6] = wavesBy(cells);
    SEA[to + 11] = wavesBy(cells / 2);
    SEA[to + 12] = wavesBy(cells / 4);
    let [g, red, green, blue] = [0, 0, 0, 0];
    for (const o of paths) {
      const n = Math.sqrt(Math.max(1e-9, 2 - 2 * (o.x * dx + o.y * dy + o.z * dz)));
      const thin = (o.x * hx + o.y * hy + o.z * hz - down) / n;
      if ((thin - 1) * o.thin < -6) continue;
      // (A low sun's path is a long one.)
      const k = GLINT_MOST * Math.exp((thin - 1) * o.thin) * o.much;
      g += k;
      red += k * (o.ink & 255);
      green += k * ((o.ink >>> 8) & 255);
      blue += k * ((o.ink >>> 16) & 255);
    }
    SEA[to + 7] = Math.min(GLINT_MOST, g);
    SEA[to + 8] = g > 0 ? red / g : 0;
    SEA[to + 9] = g > 0 ? green / g : 0;
    SEA[to + 10] = g > 0 ? blue / g : 0;
  };
  // (The waves' map on the water, by how high the eye is over it: a size of them stays while the eye is within a halving of its height, and the next comes in evenly.)
  const waveWant = WAVE_LONG / (WAVE_OF * Math.max(1e-6, D - 1));
  const waveSize = Math.floor(Math.log2(waveWant));
  const waveMap = 2 ** waveSize;
  const waveOdd = (waveSize & 1) === 1;
  const waveRise = waveWant / waveMap - 1;
  const waveTime = (now.airClock ?? now.clock) % 65536;
  /** The sea of the block at s00 taken in hand, and its row `y`. */
  const seaRow = (s00: number, y: number): void => {
    const fv = (y - y0) / SN - ((s00 / GW) | 0);
    if (SEA_IN[0] !== s00) {
      SEA_IN[0] = s00;
      // (On the side of the world its first corner is on, all four.)
      const [ox, oy, oz] = [Math.abs(sQx[s00]), Math.abs(sQy[s00]), Math.abs(sQz[s00])];
      const side = ox >= oy && ox >= oz ? 0 : oy >= oz ? 1 : 2;
      for (let n = 0; n < 4; n += 1) {
        const s = s00 + (n & 1) + (n >> 1) * GW;
        seaSample(s);
        const [p, a, b] = side === 0 ? [sQx[s], sQy[s], sQz[s]] : side === 1 ? [sQy[s], sQz[s], sQx[s]] : [sQz[s], sQx[s], sQy[s]];
        SEA_MAP[n * 2] = (a / p + 2) * waveMap;
        SEA_MAP[n * 2 + 1] = (b / p + 2) * waveMap;
      }
      // (The eye's way over the water: up the picture.)
      const [u, v] = [SEA_MAP[4] - SEA_MAP[0], SEA_MAP[5] - SEA_MAP[1]];
      const l = Math.sqrt(u * u + v * v) + 1e-12;
      WAVE_ROW[4] = u / l;
      WAVE_ROW[5] = v / l;
    }
    SEA_IN[1] = y;
    const [a, b] = [s00 * SEA_KEEPS, (s00 + GW) * SEA_KEEPS];
    for (let k = 0; k < SEA_KEEPS; k += 1) {
      const left = SEA[a + k] + (SEA[b + k] - SEA[a + k]) * fv;
      const right = SEA[a + SEA_KEEPS + k] + (SEA[b + SEA_KEEPS + k] - SEA[a + SEA_KEEPS + k]) * fv;
      SEA_ROW[k] = left;
      SEA_STEP[k] = (right - left) / SN;
    }
    for (let k = 0; k < 2; k += 1) {
      const left = SEA_MAP[k] + (SEA_MAP[4 + k] - SEA_MAP[k]) * fv;
      WAVE_ROW[k] = left;
      WAVE_ROW[2 + k] = (SEA_MAP[2 + k] + (SEA_MAP[6 + k] - SEA_MAP[2 + k]) * fv - left) / SN;
    }
  };
  /** The sea at dusk from cell `from` to cell `to` of a row of its block (at s00, whose first cell is x = `xs`), into SEA_OUT: each cell its wave's piece of the sky, or a glint of a light's path. */
  const seaRun = (s00: number, xs: number, from: number, to: number, y: number): void => {
    if (SEA_IN[0] !== s00 || SEA_IN[1] !== y) seaRow(s00, y);
    // (Numbers of its own, stepped along: this is asked of every cell of a dusk sea.)
    const at = SEA_ROW;
    const by = SEA_STEP;
    SEA_IN[2] = from === 0 && to === SN - 1 ? s00 : -1;
    SEA_IN[3] = y;
    const waves = Math.max(at[6], at[6] + by[6] * SN) > 0.01;
    const glints = Math.max(at[7], at[7] + by[7] * SN) > GLINT_LEAST;
    const dither = BAYER4;
    const line = (y & 3) << 2;
    const dr = by[0], dg = by[1], db = by[2], dR = by[3], dG = by[4], dB = by[5];
    let lr = at[0] + dr * from, lg = at[1] + dg * from, lb = at[2] + db * from;
    let hr = at[3] + dR * from, hg = at[4] + dG * from, hb = at[5] + dB * from;
    for (let n = from; n <= to; n += 1) {
      const t = waves ? 0.5 + 0.5 * leanAt(WAVE_ROW[0] + WAVE_ROW[2] * n, WAVE_ROW[1] + WAVE_ROW[3] * n, WAVE_ROW[4], WAVE_ROW[5], waveOdd, waveRise, at[6] + by[6] * n, at[11] + by[11] * n, at[12] + by[12] * n, waveTime) : 0.5;
      let red = lr + (hr - lr) * t;
      let green = lg + (hg - lg) * t;
      let blue = lb + (hb - lb) * t;
      if (glints) {
        const g = at[7] + by[7] * n;
        // (As by day: the same ripples, turned the same way.)
        const k = g > GLINT_LEAST ? glintOf(s00, n / SN, (y - y0) / SN - ((s00 / GW) | 0), g) : 0;
        if (k > 0) {
          red += (at[8] + by[8] * n - red) * k;
          green += (at[9] + by[9] * n - green) * k;
          blue += (at[10] + by[10] * n - blue) * k;
        }
      }
      SEA_OUT[n] = seaInk(red, green, blue, dither[((xs + n) & 3) + line]);
      lr += dr;
      lg += dg;
      lb += db;
      hr += dR;
      hg += dG;
      hb += dB;
    }
  };
  /** Whether a cell was drawn as a cloud (`cloudCell`'s own rule): it has no slopes, and is no sea. */
  const cloudHere = (s00: number, w00: number, w10: number, w01: number, w11: number, x: number, y: number): boolean => weather !== null && (sCloud[s00] * w00 + sCloud[s00 + 1] * w10 + sCloud[s00 + GW] * w01 + sCloud[s00 + GW + 1] * w11) * 4.5 > screenBayer(x, y);
  /** Brighter than any sea of its own is: a sun's path on it. */
  const SEA_BRIGHT = Math.max(150, 25 + Math.max(...[BIOME.SEA, BIOME.SHELF].map((b) => 0.3 * (pal[b * TONES + 3] & 255) + 0.59 * ((pal[b * TONES + 3] >>> 8) & 255) + 0.11 * ((pal[b * TONES + 3] >>> 16) & 255))));
  /** One cell of ground in the light that is left: kind `biome`, at (fu, fv) of the block at s00; `c` as it is drawn. */
  const darkCell = (c: number, biome: number, s00: number, fu: number, fv: number, haze: number, part: number, x: number, y: number): number => {
    const s10 = s00 + 1;
    const s01 = s00 + GW;
    const s11 = s01 + 1;
    const w00 = (1 - fu) * (1 - fv);
    const w10 = fu * (1 - fv);
    const w01 = (1 - fu) * fv;
    const w11 = fu * fv;
    const mu = sMu[s00] * w00 + sMu[s10] * w10 + sMu[s01] * w01 + sMu[s11] * w11;
    const sea = SEA_OF[biome] === 1 && !isSeaIce(biome);
    if (mu >= EVEN_FROM || GLOW_OF[biome] === 1 || cloudHere(s00, w00, w10, w01, w11, x, y)) return c;
    const e = (sea ? duskSea(mu) : duskLand(mu)) * skyS;
    // (All gone over to what is left of the light: nothing of what follows would show.)
    const even = e >= 1 ? 0 : evenBy(mu) * skyS;
    // (A sun's path on the sea lies on it as it was drawn.)
    let path = false;
    if (sea) {
      if (PATH_WAS[0] !== c) {
        PATH_WAS[0] = c;
        PATH_WAS[1] = lumaOf(c) > SEA_BRIGHT ? 1 : 0;
      }
      path = PATH_WAS[1] === 1;
    }
    if (even > 0 && !path) {
      // The sun's light goes down evenly, not a tone at a time for a whole country: from the tone level ground is drawn in toward the next one's, by where between the two it is.
      // (Sea by the sea's samples, land by the land's, as its tone was.)
      const own = SEA_OF[biome];
      const v00 = SEA_OF[sBiome[s00]] === own ? w00 : 0, v10 = SEA_OF[sBiome[s10]] === own ? w10 : 0, v01 = SEA_OF[sBiome[s01]] === own ? w01 : 0, v11 = SEA_OF[sBiome[s11]] === own ? w11 : 0;
      const sum = v00 + v10 + v01 + v11;
      const near = fu > 0.5 ? (fv > 0.5 ? s11 : s10) : fv > 0.5 ? s01 : s00;
      const mixed = sum > 1e-6;
      // (The tone it is drawn in, and where between that one and the next it truly is: level ground's own place, and as many tones off it as its slope is.)
      const most = sea ? 3 : TONES - 1;
      const tv = mixed ? (sTv[s00] * v00 + sTv[s10] * v10 + sTv[s01] * v01 + sTv[s11] * v11) / sum : sTv[near];
      const tone = Math.min(most, Math.max(0, Math.floor(tv)));
      const evenTone = mixed ? (sEven[s00] * v00 + sEven[s10] * v10 + sEven[s01] * v01 + sEven[s11] * v11) / sum : sEven[near];
      const base = mixed ? (sBase[s00] * v00 + sBase[s10] * v10 + sBase[s01] * v01 + sBase[s11] * v11) / sum : sBase[near];
      const off = Math.min(1, Math.max(tone > 0 ? -1 : 0, evenTone - Math.floor(base)));
      const k = biome * TONES;
      // (A clump on it is a tone darker, and goes with that tone; and an edge between two may fall a cell off from here: it is in the tone it looks to be in.)
      let drawn = tone;
      const was = EVEN_WAS;
      const like = was[0] === c && was[1] === k && was[2] === tone;
      if (like) drawn = was[3];
      else {
        const own1 = lumaOf(c);
        if (tone > 0 && 2 * own1 < lumaOf(pal[k + tone]) + lumaOf(pal[k + tone - 1])) drawn = tone - 1;
        else if (tone < most && 2 * own1 > lumaOf(pal[k + tone]) + lumaOf(pal[k + tone + 1])) drawn = tone + 1;
      }
      // (In steps that lie on the ground: a smooth wash would change every cell a little as the view moves.)
      const by = off - (drawn > tone ? 1 : 0);
      const step = Math.round(Math.abs(by) * even * EVEN_STEPS);
      const next = by >= 0 ? Math.min(most, drawn + 1) : Math.max(0, drawn - 1);
      if (like && was[4] === next && was[5] === step) c = was[6];
      else {
        was[0] = c;
        was[1] = k;
        was[2] = tone;
        was[3] = drawn;
        was[4] = next;
        was[5] = step;
        c = was[6] = evened(c, pal[k + drawn], pal[k + next], step / EVEN_STEPS);
      }
    }
    if (e <= 0) return c;
    let to: number;
    if (sea) {
      // (Its haze is in what it shows.)
      const n = Math.round(fu * SN);
      if (SEA_IN[2] !== s00 || SEA_IN[3] !== y) seaRun(s00, x - n, n, n, y);
      return overInk(c, SEA_OUT[n], e);
    }
    {
      to = darkOf(biome, sMoon[s00] * w00 + sMoon[s10] * w10 + sMoon[s01] * w01 + sMoon[s11] * w11, sHair[s00] * w00 + sHair[s10] * w10 + sHair[s01] * w01 + sHair[s11] * w11);
      if (now.manmade && mu < 0) to = lightsOn(to, biome, s00, fu, fv, lightFp(s00, GW));
    }
    if (part >= 0.04) to = blend(to, haze, part);
    return overInk(c, to, e);
  };
  /** The same over a row of whole blocks. */
  const darkRow = (bj: number): void => {
    const ys = y0 + bj * SN;
    const ye = Math.min(ys + SN - 1, y1);
    for (let bi = 0; bi < GW - 1; bi += 1) {
      const s00 = bj * GW + bi;
      const s10 = s00 + 1;
      const s01 = s00 + GW;
      const s11 = s01 + 1;
      const b = sBiome[s00];
      if (b === OFF || sBiome[s10] === OFF || sBiome[s01] === OFF || sBiome[s11] === OFF || sHit[s10] + sHit[s00] + sHit[s11] + sHit[s01] !== 4) continue;
      if (Math.min(sMu[s00], sMu[s10], sMu[s01], sMu[s11]) >= EVEN_FROM) continue;
      const one = b === sBiome[s10] && b === sBiome[s01] && b === sBiome[s11];
      if (!one) kindsOf(s00, GW, SN, cliffHere);
      const part = (sPart[s00] + sPart[s10] + sPart[s01] + sPart[s11]) * 0.25;
      const haze = part < 0.04 ? 0 : hazeAt(s00, (sMu[s00] + sMu[s10] + sMu[s01] + sMu[s11]) * 0.25, part);
      const xs = x0 + bi * SN;
      const xe = Math.min(xs + SN - 1, x1);
      const low = Math.min(sMu[s00], sMu[s10], sMu[s01], sMu[s11]);
      const open = one && SEA_OF[b] === 1 && !isSeaIce(b) && low < DUSK_FROM;
      // (Open sea with its sun down, no cloud before it: all of it what it mirrors.)
      const all = open && duskSea(Math.max(sMu[s00], sMu[s10], sMu[s01], sMu[s11])) * skyS >= 1 && (weather === null || sCloud[s00] + sCloud[s10] + sCloud[s01] + sCloud[s11] <= 0);
      for (let y = ys; y <= ye; y += 1) {
        if (open) seaRun(s00, xs, 0, SN - 1, y);
        for (let x = xs, i = y * width + xs; x <= xe; x += 1, i += 1) pixels[i] = all ? SEA_OUT[x - xs] : darkCell(pixels[i], one ? b : KINDS[((y - ys) << 3) | (x - xs)], s00, (x - xs) / SN, (y - ys) / SN, haze, part, x, y);
      }
    }
  };
  /** SECOND SUNS 4: how much of a low sun's light a sample has: under a cloud's shadow none. */
  const warmOf = (n: number, s: number): number => sWarm[s * MOST_SUNS + n] * (cast === null || !(sShade[s] > 0) ? 1 : Math.max(0, 1 - sShade[s] * 2.5));
  /** SECOND SUNS 4: the low suns' own light over a row of whole blocks, once they are drawn. */
  const warmRow = (bj: number): void => {
    const ys = y0 + bj * SN;
    const ye = Math.min(ys + SN - 1, y1);
    for (let n = 0; n < lowOnes; n += 1) {
      for (let bi = 0; bi < GW - 1; bi += 1) {
        const s00 = bj * GW + bi;
        const s10 = s00 + 1;
        const s01 = s00 + GW;
        const s11 = s01 + 1;
        if (sBiome[s00] === OFF || sBiome[s10] === OFF || sBiome[s01] === OFF || sBiome[s11] === OFF || sHit[s10] + sHit[s00] + sHit[s11] + sHit[s01] !== 4) continue;
        const a00 = warmOf(n, s00), a10 = warmOf(n, s10), a01 = warmOf(n, s01), a11 = warmOf(n, s11);
        if (Math.max(a00, a10, a01, a11) * WARMTHS < 0.5) continue;
        const xs = x0 + bi * SN;
        const xe = Math.min(xs + SN - 1, x1);
        for (let y = ys; y <= ye; y += 1) {
          const fv = (y - ys) / SN;
          let a = a00 + (a01 - a00) * fv;
          const da = (a10 + (a11 - a10) * fv - a) / SN;
          let i = y * width + xs;
          for (let x = xs; x <= xe; x += 1, i += 1, a += da) {
            const fu = (x - xs) / SN;
            if (!cloudHere(s00, (1 - fu) * (1 - fv), fu * (1 - fv), (1 - fu) * fv, fu * fv, x, y)) pixels[i] = inWarmth(pixels[i], a, n);
          }
        }
      }
    }
  };
  /** ONE LIGHT: a cloud's ink, `c` as it was, as far over to its step's as there is of this light. */
  const cloudInOne = (c: number, mu: number, fury: number, bayer: number, x: number, y: number): number => {
    const ink = CLOUD_ONE[(fury > 0.05 && (PALE.storm ? fury > STORM_DARK : bayer < fury * 1.2) ? 5 : 0) + cloudStep(mu, ONE_DOTS[(x & 3) + ((y & 3) << 2)], bayer > (mu - NIGHT_TO) / NIGHT_SPAN)];
    return one >= 1 ? ink : blend(c, ink, one);
  };
  /** A cell of the disc, the whole way: blended from its four samples (s00 the top left one; fu, fv across them). */
  const general = (x: number, y: number, s00: number, fu: number, fv: number): void => {
    const bayer = read ? 0.5 : screenBayer(x, y);
    const s10 = s00 + 1;
    const s01 = s00 + GW;
    const s11 = s01 + 1;
    const w00 = (1 - fu) * (1 - fv);
    const w10 = fu * (1 - fv);
    const w01 = (1 - fu) * fv;
    const w11 = fu * fv;
    const mu = sMu[s00] * w00 + sMu[s10] * w10 + sMu[s01] * w01 + sMu[s11] * w11;
    const part = sPart[s00] * w00 + sPart[s10] * w10 + sPart[s01] * w01 + sPart[s11] * w11;
    const i = y * width + x;
    // (ONE LIGHT: dots only along the edges of its steps.)
    const calmAt = one > 0 && (sReach[s00] & 1) === 0 && sReach[s00] === sReach[s10] && sReach[s00] === sReach[s01] && sReach[s00] === sReach[s11] ? STILL_AT : 0;
    let c: number;
    if (under !== null) {
      const cover = sCloud[s00] * w00 + sCloud[s10] * w10 + sCloud[s01] * w01 + sCloud[s11] * w11;
      if (cover * 4.5 > bayer) {
        // A cloud: lit tops by day, the dusk's warmth along the line into night, faint by night; a storm darker.
        const fury = sStorm[s00] * w00 + sStorm[s10] * w10 + sStorm[s01] * w01 + sStorm[s11] * w11;
        if (fury > 0.05 && (PALE.storm ? fury > STORM_DARK : bayer < fury * 1.2)) c = mu > 0.05 ? stormCol : cloudNight;
        else if (mu > CLOUD_LIT) c = cover < 0.06 && bayer > 0.55 ? cloudShade : cloudLit;
        else if (mu > 0) c = bayer < mu / CLOUD_LIT ? cloudLit : cloudDusk;
        else c = bayer < (mu - CLOUD_DARK) / -CLOUD_DARK ? cloudDusk : cloudNight;
        if (one > 0) c = cloudInOne(c, mu, fury, bayer, x, y);
        pixels[i] = part < 0.04 ? c : veil(c, hazeAt(s00, mu, part), part);
        return;
      }
    }
    // The ground: one of the four samples' biomes, picked by this cell's dither.
    const pick = eight ? 0.5 + (bayer - 0.5) * 0.35 : bayer;
    let k = fu > pick ? (fv > 1 - pick ? s11 : s10) : fv > 1 - pick ? s01 : s00;
    if (eight && VEG_OF[sBiome[k]] === 1) {
      const full = fu > bayer ? (fv > 1 - bayer ? s11 : s10) : fv > 1 - bayer ? s01 : s00;
      if (VEG_OF[sBiome[full]] === 1) k = full;
    }
    const alike = mu > DAY_LEAST ? LIKE : LIKE_DARK;
    const like = alike[sBiome[s00]];
    const biome = read && !(sBiome[s00] === sBiome[s10] && sBiome[s00] === sBiome[s01] && sBiome[s00] === sBiome[s11]) && !((mu > DAY_LEAST || mu < NIGHT_TO) && like === alike[sBiome[s10]] && like === alike[sBiome[s01]] && like === alike[sBiome[s11]]) && (CL.near || !viaCam) ? kindAt(s00, GW, fu, fv, cliffHere) : sBiome[k];
    const sea = SEA_OF[biome];
    // Night across the line into it: dithered from the first of the dark (NIGHT_FROM) to all of it (NIGHT_TO).
    if (read ? mu <= NIGHT_TO : bayer > (mu - NIGHT_TO) / NIGHT_SPAN) {
      c = nightPal[biome];
      if (starIn > 0) {
        const star = (sTv[s00] * w00 + sTv[s10] * w10 + sTv[s01] * w01 + sTv[s11] * w11) / (w00 + w10 + w01 + w11) - 0.55 + bayer;
        c = starPal[biome * STARS + (star >= STARS - 1 ? STARS - 1 : star > 0 ? star | 0 : 0)];
      }
      if (manmade && sea === 0 && LIGHTS_OF[biome] === 1 && sH[s00] * w00 + sH[s10] * w10 + sH[s01] * w01 + sH[s11] * w11 < 0.07) {
        // Life's lights, tied to the ground (a hash of where it is, never a shape).
        const qx = sQx[s00] * w00 + sQx[s10] * w10 + sQx[s01] * w01 + sQx[s11] * w11;
        const qy = sQy[s00] * w00 + sQy[s10] * w10 + sQy[s01] * w01 + sQy[s11] * w11;
        const qz = sQz[s00] * w00 + sQz[s10] * w10 + sQz[s01] * w01 + sQz[s11] * w11;
        const lit = townLight(qx, qy, qz, lightFp(s00, GW));
        if (lit > 0) c = lit === 2 ? lightOn : lightDim;
      }
    } else {
      // Its tone from the samples of its own kind (sea with sea, land with land), so coasts stay crisp.
      let tw = 0;
      let tv = 0;
      if (SEA_OF[sBiome[s00]] === sea) {
        tw += w00;
        tv += sTv[s00] * w00;
      }
      if (SEA_OF[sBiome[s10]] === sea) {
        tw += w10;
        tv += sTv[s10] * w10;
      }
      if (SEA_OF[sBiome[s01]] === sea) {
        tw += w01;
        tv += sTv[s01] * w01;
      }
      if (SEA_OF[sBiome[s11]] === sea) {
        tw += w11;
        tv += sTv[s11] * w11;
      }
      tv = (tw > 1e-6 ? tv / tw : sTv[k]) + DOTS_AT[(calmAt | ROW_OF[biome]) + (x & 3) + ((y & 3) << 2)];
      if (sea === 1) {
        const tone = tv < 0 ? 0 : tv >= 3 ? 3 : tv | 0;
        c = pal[biome * TONES + tone];
        const g = sGlint[s00] * w00 + sGlint[s10] * w10 + sGlint[s01] * w01 + sGlint[s11] * w11;
        if (g > GLINT_LEAST) c = glintOn(c, s00, fu, fv, g);
      } else {
        let tone = tv < 0 ? 0 : tv >= 4 ? 4 : tv | 0;
        if (GLOW_OF[biome] === 1 && tone < 2) tone = 2;
        c = pal[biome * TONES + tone];
      }
      if (read && mu < NIGHT_FROM) c = nightOn(c, biome, (sTv[s00] * w00 + sTv[s10] * w10 + sTv[s01] * w01 + sTv[s11] * w11) / (w00 + w10 + w01 + w11), mu);
      if (read && mu < 0) c = lightsOn(c, biome, s00, fu, fv, lightFp(s00, GW));
    }
    // Along the line into night, the air's warm band over land and sea alike.
    if (thick > 0 && mu > -DUSK_HALF && mu < DUSK_HALF) {
      if (read) c = duskOn(c, mu);
      else if (bayer < (1 - Math.abs(mu) / DUSK_HALF) * duskK) c = blend(c, dusk, 0.32);
    }
    pixels[i] = part < 0.04 ? c : veil(c, hazeAt(s00, mu, part), part);
    if (cast !== null) cloudCell(i, screenBayer(x, y), sCloud[s00] * w00 + sCloud[s10] * w10 + sCloud[s01] * w01 + sCloud[s11] * w11, sShade[s00] * w00 + sShade[s10] * w10 + sShade[s01] * w01 + sShade[s11] * w11, mu, stormAt(s00, fu, fv), hazeAt(s00, mu, part), part, false);
    if (two) twoCell(i, sideAt(s00) * w00 + sideAt(s10) * w10 + sideAt(s01) * w01 + sideAt(s11) * w11, sLight[s00] * w00 + sLight[s10] * w10 + sLight[s01] * w01 + sLight[s11] * w11);
    if (darkens) pixels[i] = darkCell(pixels[i], biome, s00, fu, fv, part < 0.04 ? 0 : hazeAt(s00, mu, part), part, x, y);
    if (lowOnes > 0 && !cloudHere(s00, w00, w10, w01, w11, x, y)) for (let n = 0; n < lowOnes; n += 1) pixels[i] = inWarmth(pixels[i], warmOf(n, s00) * w00 + warmOf(n, s10) * w10 + warmOf(n, s01) * w01 + warmOf(n, s11) * w11, n);
  };

  /**
   * A whole block inside the disc the way `general` draws each cell (the same choices, cell for cell), its four corners read
   * once and the smooth values carried along each row instead of summed from the corners per cell.
   */
  /** The ground a cell of the block at sample `s` covers, in radians (its two sides' mean: toward the horizon one is far the longer). */
  const lightFp = (s: number, GW: number): number => {
    const across = Math.hypot(sQx[s + 1] - sQx[s], sQy[s + 1] - sQy[s], sQz[s + 1] - sQz[s]);
    const down = Math.hypot(sQx[s + GW] - sQx[s], sQy[s + GW] - sQy[s], sQz[s + GW] - sQz[s]);
    return Math.sqrt(across * down) / SN;
  };
  const generalNumbers = { read, duskOn, nightOn, lightsOn, cliffHere, eight, GW, SN, width, weather: under, thick, duskK, dusk, pal, nightPal, starPal, starIn, hazeAt, manmade, BAYER4: DITH, one, cloudInOne, SEA_OF, TONES, CLOUD_LIT, NIGHT_TO, NIGHT_SPAN, DUSK_HALF, stormCol, cloudNight, cloudLit, cloudDusk, cloudShade, lightOn, lightDim };
  loosen('general', generalNumbers);
  const generalBlock = (xs: number, xe: number, ys: number, ye: number, s00: number): void => {
    const { read, duskOn, nightOn, lightsOn, cliffHere, eight, GW, SN, width, weather, thick, duskK, dusk, pal, nightPal, starPal, starIn, hazeAt, manmade, BAYER4, one, cloudInOne, SEA_OF, TONES, CLOUD_LIT, NIGHT_TO, NIGHT_SPAN, DUSK_HALF, stormCol, cloudNight, cloudLit, cloudDusk, cloudShade, lightOn, lightDim } = generalNumbers;
    const s10 = s00 + 1;
    const s01 = s00 + GW;
    const s11 = s01 + 1;
    const mu00 = sMu[s00], mu10 = sMu[s10], mu01 = sMu[s01], mu11 = sMu[s11];
    const pa00 = sPart[s00], pa10 = sPart[s10], pa01 = sPart[s01], pa11 = sPart[s11];
    const cl = weather !== null;
    const cv00 = sCloud[s00], cv10 = sCloud[s10], cv01 = sCloud[s01], cv11 = sCloud[s11];
    const st00 = sStorm[s00], st10 = sStorm[s10], st01 = sStorm[s01], st11 = sStorm[s11];
    const h00 = sH[s00], h10 = sH[s10], h01 = sH[s01], h11 = sH[s11];
    const tv00 = sTv[s00], tv10 = sTv[s10], tv01 = sTv[s01], tv11 = sTv[s11];
    const b00 = sBiome[s00], b10 = sBiome[s10], b01 = sBiome[s01], b11 = sBiome[s11];
    const k00 = SEA_OF[b00], k10 = SEA_OF[b10], k01 = SEA_OF[b01], k11 = SEA_OF[b11];
    // T7 SPEED: all sea or all land: its tone is the four's plain blend, carried along the rows like the rest.
    const oneKind = k00 === k10 && k00 === k01 && k00 === k11;
    const edges = read && !(b00 === b10 && b00 === b01 && b00 === b11);
    if (edges) kindsOf(s00, GW, SN, cliffHere);
    const clumped = read && Math.max(mu00, mu10, mu01, mu11) > NIGHT_TO && (MARKS[b00] < 1 || MARKS[b10] < 1 || MARKS[b01] < 1 || MARKS[b11] < 1) && clumpsOf(s00, GW, SN);
    const perSN = 1 / SN;
    // (By a high sun never darker than the shaded tone, as at the samples: all the ways a block is drawn.)
    const least = Math.min(mu00, mu10, mu01, mu11) > LEVEL_SUN ? 1 : -9;
    // T7 SPEED: the haze of the block's middle (cells apart it is the same to a shade), each colour hazed once; and what
    // can't happen in this block (a storm, the warm band) never asked per cell.
    const part = (pa00 + pa10 + pa01 + pa11) * 0.25;
    const hazed = part >= 0.04;
    const sky = hazeAt(s00, (mu00 + mu10 + mu01 + mu11) * 0.25, part);
    const muLow = Math.min(mu00, mu10, mu01, mu11);
    const muHigh = Math.max(mu00, mu10, mu01, mu11);
    const calmAt = one > 0 && (sReach[s00] & 1) === 0 && sReach[s00] === sReach[s10] && sReach[s00] === sReach[s01] && sReach[s00] === sReach[s11] ? STILL_AT : 0;
    // (ONE LIGHT, speed: by day its clouds' inks are looked up.)
    // (Two to a block, by its middle: across an edge the checker picks.)
    const cloudTone = cl && muLow > STORM_LIT ? LEVEL_AT[(((mu00 + mu10 + mu01 + mu11) * 0.25 + 1) * FINE) | 0] : -1;
    // (...and all night one: the last of them.)
    const deepAt = cl && muHigh < NIGHT_TO ? CLOUD_DEEP : -1;
    const dayAt = cloudTone < 0 ? deepAt : ((cloudTone - 0.25) | 0) * 3;
    const dayNext = cloudTone < 0 ? deepAt : ((cloudTone + 0.25) | 0) * 3;
    const dusky = thick > 0 && muLow < DUSK_HALF && muHigh > -DUSK_HALF;
    const stormy = st00 > 0.05 || st10 > 0.05 || st01 > 0.05 || st11 > 0.05;
    let lfp = -1;
    let duskFrom = -1;
    let duskStep = 0;
    let duskKind = 0;
    let duskTone = 0;
    let duskInk = 0;
    let ink0 = 0;
    let out0 = 0;
    let ink1 = 0;
    let out1 = 0;
    let ink2 = 0;
    let out2 = 0;
    let ink3 = 0;
    let out3 = 0;
    for (let y = ys; y <= ye; y += 1) {
      const fv = (y - ys) * perSN;
      const tvL = tv00 + (tv01 - tv00) * fv;
      const tvR = tv10 + (tv11 - tv10) * fv;
      const gv = 1 - fv;
      const muL = mu00 + (mu01 - mu00) * fv;
      const muR = mu10 + (mu11 - mu10) * fv;
      const cvL = cv00 + (cv01 - cv00) * fv;
      const cvR = cv10 + (cv11 - cv10) * fv;
      let i = y * width + xs;
      for (let x = xs; x <= xe; x += 1, i += 1) {
        const fu = (x - xs) * perSN;
        const bayer = BAYER4[(x & 3) + ((y & 3) << 2)];
        const mu = muL + (muR - muL) * fu;
        let c: number;
        if (cl) {
          const cover = cvL + (cvR - cvL) * fu;
          if (cover * 4.5 > bayer) {
            const fury = stormy ? (st00 * (1 - fu) + st10 * fu) * gv + (st01 * (1 - fu) + st11 * fu) * fv : 0;
            if (dayAt >= 0) c = CLOUDS_AT[(bayer < 0.5 ? dayAt : dayNext) + (fury > 0.05 && (PALE.storm ? fury > STORM_DARK : bayer < fury * 1.2) ? 2 : cover < 0.06 && bayer > 0.55 ? 1 : 0)];
            else if (fury > 0.05 && (PALE.storm ? fury > STORM_DARK : bayer < fury * 1.2)) c = mu > 0.05 ? stormCol : cloudNight;
            else if (mu > CLOUD_LIT) c = cover < 0.06 && bayer > 0.55 ? cloudShade : cloudLit;
            else if (mu > 0) c = bayer < mu / CLOUD_LIT ? cloudLit : cloudDusk;
            else c = bayer < (mu - CLOUD_DARK) / -CLOUD_DARK ? cloudDusk : cloudNight;
            if (one > 0 && dayAt < 0) c = cloudInOne(c, mu, fury, bayer, x, y);
            if (hazed) {
              if (c === ink0) c = out0;
              else if (c === ink1) c = out1;
              else if (c === ink2) c = out2;
              else if (c === ink3) c = out3;
              else {
                ink3 = ink2;
                out3 = out2;
                ink2 = ink1;
                out2 = out1;
                ink1 = ink0;
                out1 = out0;
                ink0 = c;
                out0 = c = veil(c, sky, part);
              }
            }
            pixels[i] = c;
            continue;
          }
        }
        const pick = eight ? 0.5 + (bayer - 0.5) * 0.35 : bayer;
        const right = fu > pick;
        const down = fv > 1 - pick;
        const biome = edges ? KINDS[((y - ys) << 3) | (x - xs)] : right ? (down ? b11 : b10) : down ? b01 : b00;
        const sea = SEA_OF[biome];
        if (read ? mu <= NIGHT_TO : bayer > (mu - NIGHT_TO) / NIGHT_SPAN) {
          c = nightPal[biome];
          if (starIn > 0) {
            const star = tvL + (tvR - tvL) * fu - 0.55 + bayer;
            c = starPal[biome * STARS + (star >= STARS - 1 ? STARS - 1 : star > 0 ? star | 0 : 0)];
          }
          if (manmade && sea === 0 && LIGHTS_OF[biome] === 1 && (h00 * (1 - fu) + h10 * fu) * gv + (h01 * (1 - fu) + h11 * fu) * fv < 0.07) {
            const w00 = (1 - fu) * gv;
            const w10 = fu * gv;
            const w01 = (1 - fu) * fv;
            const w11 = fu * fv;
            const qx = sQx[s00] * w00 + sQx[s10] * w10 + sQx[s01] * w01 + sQx[s11] * w11;
            const qy = sQy[s00] * w00 + sQy[s10] * w10 + sQy[s01] * w01 + sQy[s11] * w11;
            const qz = sQz[s00] * w00 + sQz[s10] * w10 + sQz[s01] * w01 + sQz[s11] * w11;
            if (lfp < 0) lfp = lightFp(s00, GW);
            const lit = townLight(qx, qy, qz, lfp);
            if (lit > 0) c = lit === 2 ? lightOn : lightDim;
          }
        } else {
          let tv = 0;
          if (oneKind && sea === k00) tv = tvL + (tvR - tvL) * fu + DOTS_AT[(calmAt | ROW_OF[biome]) + (x & 3) + ((y & 3) << 2)];
          else {
            const w00 = (1 - fu) * gv;
            const w10 = fu * gv;
            const w01 = (1 - fu) * fv;
            const w11 = fu * fv;
            let tw = 0;
            if (k00 === sea) {
              tw += w00;
              tv += tv00 * w00;
            }
            if (k10 === sea) {
              tw += w10;
              tv += tv10 * w10;
            }
            if (k01 === sea) {
              tw += w01;
              tv += tv01 * w01;
            }
            if (k11 === sea) {
              tw += w11;
              tv += tv11 * w11;
            }
            tv = (tw > 1e-6 ? tv / tw : right ? (down ? tv11 : tv10) : down ? tv01 : tv00) + DOTS_AT[(calmAt | ROW_OF[biome]) + (x & 3) + ((y & 3) << 2)];
          }
          if (sea === 1) {
            const tone = tv < 0 ? 0 : tv >= 3 ? 3 : tv | 0;
            c = pal[biome * TONES + tone];
          } else {
            if (clumped && MARKS[biome] < 1 && CLUMPS[((y - ys) << 3) | (x - xs)] > MARKS[biome]) tv = Math.max(least, tv - 1);
            let tone = tv < 0 ? 0 : tv >= 4 ? 4 : tv | 0;
            if (GLOW_OF[biome] === 1 && tone < 2) tone = 2;
            c = pal[biome * TONES + tone];
          }
          if (read && mu < DAY_LEAST) {
            const star = starIn > 0 ? tvL + (tvR - tvL) * fu : 0;
            if (manmade && mu < 0) {
              // (Life's lights lie under the warm band, as in `general`.)
              if (mu < NIGHT_FROM) c = nightOn(c, biome, star, mu);
              if (lfp < 0) lfp = lightFp(s00, GW);
              c = lightsOn(c, biome, s00, fu, fv, lfp);
              if (dusky && mu > -DUSK_HALF && mu < DUSK_HALF) c = duskOn(c, mu);
            } else {
              // (Speed: the light goes in steps too small to see, so a cell by its neighbour is most often the same colour: worked out once.)
              const step = (mu * DUSK_STEPS) | 0;
              const from = c;
              // (The tone `nightOn` picks by it.)
              const tone = (star - 0.05) | 0;
              if (from === duskFrom && step === duskStep && biome === duskKind && tone === duskTone) c = duskInk;
              else {
                if (mu < NIGHT_FROM) c = nightOn(c, biome, star, mu);
                if (dusky && mu > -DUSK_HALF && mu < DUSK_HALF) c = duskOn(c, mu);
                duskFrom = from;
                duskStep = step;
                duskKind = biome;
                duskTone = tone;
                duskInk = c;
              }
            }
          }
        }
        if (!read && dusky && mu > -DUSK_HALF && mu < DUSK_HALF) {
          if (bayer < (1 - Math.abs(mu) / DUSK_HALF) * duskK) c = blend(c, dusk, 0.32);
        }
        if (hazed) {
          if (c === ink0) c = out0;
          else if (c === ink1) c = out1;
          else if (c === ink2) c = out2;
          else if (c === ink3) c = out3;
          else {
            ink3 = ink2;
            out3 = out2;
            ink2 = ink1;
            out2 = out1;
            ink1 = ink0;
            out1 = out0;
            ink0 = c;
            out0 = c = veil(c, sky, part);
          }
        }
        pixels[i] = c;
      }
    }
  };

  /**
   * TERRAIN READABLE: the clouds, laid over the ground once it is drawn. They look as they always have (Luke, 2026-12-22: "the clouds actually look okay
   * its just the shadow they cast can seem to be buggy"); their shadow is one of its own kind, not a slope's shade: the ground's own colours with a share of
   * their light gone, half as much at its rim, on land and sea alike, always the same way and as far from its cloud, in flat steps on the ground.
   */
  const shadowFull = 256 - ((SHADOW * 256) | 0);
  const shadowHalf = 256 - ((SHADOW * 128) | 0);
  /** Pixel i in shadow, `k` of 256 of its light left. */
  const dim = (i: number, k: number): void => {
    const from = pixels[i];
    pixels[i] = (0xff000000 | ((((from & 0xff00ff) * k) >>> 8) & 0xff00ff) | ((((from & 0xff00) * k) >>> 8) & 0xff00)) >>> 0;
  };
  /** A cloud's colour at a cell: lit tops by day, the dusk's warmth along the line into night, faint by night; a storm darker (as the ground's own blocks had them). */
  const cloudInk = (mu: number, fury: number, bayer: number, x: number, y: number): number => (one > 0 ? cloudInOne(cloudWas(mu, fury, bayer), mu, fury, bayer, x, y) : cloudWas(mu, fury, bayer));
  const cloudWas = (mu: number, fury: number, bayer: number): number => {
    if (fury > 0.05 && (PALE.storm ? fury > STORM_DARK : bayer < fury * 1.2)) return mu > 0.05 ? stormCol : cloudNight;
    if (mu > CLOUD_LIT) return cloudLit;
    if (mu > 0) return bayer < mu / CLOUD_LIT ? cloudLit : cloudDusk;
    return bayer < (mu - CLOUD_DARK) / -CLOUD_DARK ? cloudDusk : cloudNight;
  };
  const cloudCell = (i: number, bayer: number, cover: number, shade: number, mu: number, fury: number, sky: number, part: number, plain: boolean): void => {
    if (cover * 4.5 > bayer) {
      const c = cloudInk(mu, fury, bayer, i % width, (i / width) | 0);
      // (Over one kind of ground by day a cloud's soft edge took the haze as it is, elsewhere by the hue rule: as it was.)
      pixels[i] = part < 0.04 ? c : plain ? blend(c, sky, part) : veil(c, sky, part);
    } else if (cover <= 0 && shade > SHADOW_FROM && mu > 0) {
      const k = shade < SHADOW_WHOLE ? shadowHalf : shadowFull;
      // (Going out with the light, never at a line.)
      dim(i, mu < SHADOW_LOW ? 256 - (((256 - k) * shadowBy(mu)) | 0) : k);
    }
    // (None in the soft edge of a cloud: seen between its dots, which stand on the screen, it flickered as the view moved.)
  };
  const cloudNumbers = { x0, y0, x1, y1, GW, SN, width, viaCam, cloudLit, shadowHalf, shadowFull, SHADOW_FROM, SHADOW_WHOLE, BAYER: BAYER4, perSN: 1 / SN, sBiome, sCloud, sShade, sStorm, sHit, sMu, sPart, pixels };
  loosen('cloud', cloudNumbers);
  const cloudRow = (bj: number): void => {
    const { x0, y0, x1, y1, GW, SN, width, viaCam, cloudLit, shadowHalf, shadowFull, SHADOW_FROM, SHADOW_WHOLE, BAYER, perSN, sBiome, sCloud, sShade, sStorm, sHit, sMu, sPart, pixels } = cloudNumbers;
    const ys = y0 + bj * SN;
    const ye = Math.min(ys + SN - 1, y1);
    for (let bi = 0; bi < GW - 1; bi += 1) {
      const s00 = bj * GW + bi;
      const s10 = s00 + 1;
      const s01 = s00 + GW;
      const s11 = s01 + 1;
      if (sBiome[s00] === OFF || sBiome[s10] === OFF || sBiome[s01] === OFF || sBiome[s11] === OFF) continue;
      const c00 = sCloud[s00], c10 = sCloud[s10], c01 = sCloud[s01], c11 = sCloud[s11];
      const h00 = sShade[s00], h10 = sShade[s10], h01 = sShade[s01], h11 = sShade[s11];
      const clouded = c00 > 0 || c10 > 0 || c01 > 0 || c11 > 0;
      if (!clouded && h00 <= SHADOW_FROM && h10 <= SHADOW_FROM && h01 <= SHADOW_FROM && h11 <= SHADOW_FROM) continue;
      if (!(viaCam ? sHit[s10] + sHit[s00] + sHit[s11] + sHit[s01] === 4 : qOf(bi, bj) < 1 && qOf(bi + 1, bj) < 1 && qOf(bi, bj + 1) < 1 && qOf(bi + 1, bj + 1) < 1)) continue;
      const m00 = sMu[s00], m10 = sMu[s10], m01 = sMu[s01], m11 = sMu[s11];
      // (By night no shadow falls.)
      if (!clouded && m00 <= 0 && m10 <= 0 && m01 <= 0 && m11 <= 0) continue;
      const part = (sPart[s00] + sPart[s10] + sPart[s01] + sPart[s11]) * 0.25;
      const sky = part < 0.04 || !clouded ? 0 : hazeAt(s00, (m00 + m10 + m01 + m11) * 0.25, part);
      const b00 = sBiome[s00];
      const plain = b00 === sBiome[s10] && b00 === sBiome[s01] && b00 === sBiome[s11] && m00 > STORM_LIT && m10 > STORM_LIT && m01 > STORM_LIT && m11 > STORM_LIT && !(c00 > SOLID && c10 > SOLID && c01 > SOLID && c11 > SOLID);
      const wild = sStorm[s00] > 0.05 || sStorm[s10] > 0.05 || sStorm[s01] > 0.05 || sStorm[s11] > 0.05;
      const xs = x0 + bi * SN;
      const xe = Math.min(xs + SN - 1, x1);
      const stepped = one > 0 && ((sReach[s00] & 1) === 1 || sReach[s00] !== sReach[s10] || sReach[s00] !== sReach[s01] || sReach[s00] !== sReach[s11]);
      if (!wild && !stepped && m00 > SHADOW_LOW && m10 > SHADOW_LOW && m01 > SHADOW_LOW && m11 > SHADOW_LOW) {
        // (Speed: a day's block, no storm: one cloud colour, one strength of light. What `cloudCell` gives each cell, without its sums.)
        const day = one > 0 ? CLOUDS_AT[(LEVEL_AT[((m00 + 1) * FINE) | 0] | 0) * 3] : cloudLit;
        const ink = !clouded || part < 0.04 ? day : plain ? blend(day, sky, part) : veil(day, sky, part);
        const whole = c00 > SOLID && c10 > SOLID && c01 > SOLID && c11 > SOLID;
        // (...and most have only the one or the other in them: a shadow and no cloud, a cloud and no shadow.)
        const shaded = h00 > SHADOW_FROM || h10 > SHADOW_FROM || h01 > SHADOW_FROM || h11 > SHADOW_FROM;
        if (!clouded && h00 >= SHADOW_WHOLE && h10 >= SHADOW_WHOLE && h01 >= SHADOW_WHOLE && h11 >= SHADOW_WHOLE) {
          for (let y = ys; y <= ye; y += 1) {
            const to = y * width + xe;
            for (let i = y * width + xs; i <= to; i += 1) {
              const from = pixels[i];
              pixels[i] = (0xff000000 | ((((from & 0xff00ff) * shadowFull) >>> 8) & 0xff00ff) | ((((from & 0xff00) * shadowFull) >>> 8) & 0xff00)) >>> 0;
            }
          }
          continue;
        }
        if (!shaded && !whole) {
          for (let y = ys; y <= ye; y += 1) {
            const fv = (y - ys) * perSN;
            let c = (c00 + (c01 - c00) * fv) * 4.5;
            const dc = ((c10 + (c11 - c10) * fv) * 4.5 - c) * perSN;
            const by = (y & 3) << 2;
            const row = y * width;
            for (let x = xs; x <= xe; x += 1, c += dc) if (c > BAYER[(x & 3) + by]) pixels[row + x] = ink;
          }
          continue;
        }
        for (let y = ys; y <= ye; y += 1) {
          const fv = (y - ys) * perSN;
          let c = c00 + (c01 - c00) * fv;
          const dc = (c10 + (c11 - c10) * fv - c) * perSN;
          let h = h00 + (h01 - h00) * fv;
          const dh = (h10 + (h11 - h10) * fv - h) * perSN;
          const by = (y & 3) << 2;
          let i = y * width + xs;
          if (whole) for (let x = xs; x <= xe; x += 1, i += 1) pixels[i] = ink;
          else for (let x = xs; x <= xe; x += 1, i += 1, c += dc, h += dh) {
            if (c > 0) {
              if (c * 4.5 > BAYER[(x & 3) + by]) pixels[i] = ink;
            } else if (h > SHADOW_FROM) {
              const k = h < SHADOW_WHOLE ? shadowHalf : shadowFull;
              const from = pixels[i];
              pixels[i] = (0xff000000 | ((((from & 0xff00ff) * k) >>> 8) & 0xff00ff) | ((((from & 0xff00) * k) >>> 8) & 0xff00)) >>> 0;
            }
          }
        }
        continue;
      }
      if (c00 > SOLID && c10 > SOLID && c01 > SOLID && c11 > SOLID && m00 < CLOUD_DARK && m10 < CLOUD_DARK && m01 < CLOUD_DARK && m11 < CLOUD_DARK && !wild && one <= 0) {
        // (All cloud, all night: one colour.)
        const ink = part < 0.04 ? cloudNight : veil(cloudNight, sky, part);
        for (let y = ys; y <= ye; y += 1) for (let i = y * width + xs; i <= y * width + xe; i += 1) pixels[i] = ink;
        continue;
      }
      for (let y = ys; y <= ye; y += 1) {
        const fv = (y - ys) * perSN;
        let c = c00 + (c01 - c00) * fv;
        const dc = (c10 + (c11 - c10) * fv - c) * perSN;
        let h = h00 + (h01 - h00) * fv;
        const dh = (h10 + (h11 - h10) * fv - h) * perSN;
        let mu = m00 + (m01 - m00) * fv;
        const dm = (m10 + (m11 - m10) * fv - mu) * perSN;
        const by = (y & 3) << 2;
        let i = y * width + xs;
        for (let x = xs; x <= xe; x += 1, i += 1, c += dc, h += dh, mu += dm) if (c > 0 || h > SHADOW_FROM) cloudCell(i, BAYER4[(x & 3) + by], c, h, mu, wild ? stormAt(s00, (x - xs) * perSN, fv) : 0, sky, part, plain);
      }
    }
  };
  const stormAt = (s00: number, fu: number, fv: number): number => (sStorm[s00] * (1 - fu) + sStorm[s00 + 1] * fu) * (1 - fv) + (sStorm[s00 + GW] * (1 - fu) + sStorm[s00 + GW + 1] * fu) * fv;
  let drawn = 0;
  const perSN = 1 / SN;
  const qOf = (gi: number, gj: number): number => {
    const ux = (x0 + gi * SN + 0.5 - cx) / r;
    const vy = (y0 + gj * SN + 0.5 - cy) / r;
    return ux * ux + vy * vy;
  };
  /** T5 RAYCAST: whether fine row `yy` lies on the ground at `fx` (0..1) of the way from sample column `gi` to the next. */
  const rayGround = (gi: number, fx: number, yy: number): boolean => {
    const a = raySky[gi];
    const b = raySky[gi + 1];
    if (a === Infinity && b === Infinity) return false;
    const line = a === Infinity ? b : b === Infinity ? a : a + (b - a) * fx;
    return yy >= line;
  };
  // CRISP: a clear day's block of rock or snow, a cell at a time (see CRISP_FROM).
  // Speed E3 (exact): the slow grain's two reads at a block's right-hand corners are the next block's left-hand ones (same corner, same scale g0):
  // kept here, with the corner's place, and used again when the next block starts there. (Only the blend by `rise` is its own.)
  let kG0 = 0;
  KEPT[0] = -1;
  let kU0 = 0;
  let kV0 = 0;
  let kU1 = 0;
  let kV1 = 0;
  let kA0 = 0;
  let kB0 = 0;
  let kA1 = 0;
  let kB1 = 0;
  // (`soil`: how much grain lies on what is no rock: none on the level mud and salt of a dried sea, grown/dry.ts, where it was pale spots.)
  // (`icy`, ICE: no grit on snow or ice: on level ice it was grey blots.)
  const crispNumbers = { icy: icedShade, soil: w.dry === undefined ? 0.5 : 0, read, eight, GW, perSN, width, pal, sMu, sTv, sPart, sSteep, sGu, sGv, sUnder, BAYER4: DITH, TONES, GLOW_OF, grainMap, stoneMap, crisp, cliff };
  loosen('crisp', crispNumbers);
  const crispBlock = (xs: number, xe: number, ys: number, ye: number, s00: number, over: number): void => {
    const { icy, soil, read, eight, GW, perSN, width, pal, sMu, sTv, sPart, sSteep, sGu, sGv, sUnder, BAYER4, TONES, GLOW_OF, grainMap, stoneMap, crisp, cliff } = crispNumbers;
    const s10 = s00 + 1;
    const s01 = s00 + GW;
    const s11 = s01 + 1;
    const part = (sPart[s00] + sPart[s10] + sPart[s01] + sPart[s11]) * 0.25;
    const sky = hazeAt(s00, (sMu[s00] + sMu[s10] + sMu[s01] + sMu[s11]) * 0.25, part);
    const hazed = part >= 0.04;
    let ink0 = 0;
    let out0 = 0;
    let ink1 = 0;
    let out1 = 0;
    const cliffRow = cliff * TONES;
    const cliffRocky = ROCKY_ROW[cliffRow] === 1;
    // (TERRAIN READABLE: by day never darker than the shaded tone, as at the samples.)
    const floor = read && sMu[s00] > LEVEL_SUN && sMu[s10] > LEVEL_SUN && sMu[s01] > LEVEL_SUN && sMu[s11] > LEVEL_SUN ? 1 : 0;
    const dith = eight ? 0 : (1 - crisp) * 0.9;
    // (TERRAIN READABLE: none over an edge between two of the cube's faces, where its map does not join: it drew the edge as a pale stripe.)
    const joined = !read || joins(s00, GW);
    const grit = joined ? crisp * (eight ? (read || soil > 0 ? 1.1 : 0.2) : 0.42) : 0;
    // The map's scale here: the whole halvings that keep a point of it between one cell across and two.
    const du = Math.abs(sGu[s10] - sGu[s00]) + Math.abs(sGu[s01] - sGu[s00]);
    const dv = Math.abs(sGv[s10] - sGv[s00]) + Math.abs(sGv[s01] - sGv[s00]);
    // (TERRAIN READABLE: by the way it changes fastest, and half as fine: a point of the grain smaller than a cell was met now and missed then as the view moved.)
    const wide = read ? Math.sqrt(Math.max(du, dv) * Math.sqrt(du * dv)) / 3 : Math.sqrt(du * dv) / 3;
    const want = wide > 1e-8 ? (read ? 0.36 : 0.6) / wide : 6e7;
    const u0 = sUnder[s00];
    const edges = read && !(u0 === sUnder[s10] && u0 === sUnder[s01] && u0 === sUnder[s11]);
    if (edges) kindsOf(s00, GW, SN, -1);
    const g0 = 1 << (31 - Math.clz32(want < 1 ? 1 : want));
    // (TERRAIN READABLE: one scale of the grain over two thirds of each octave, read once; the next comes in over the last.)
    const rise = read ? Math.min(1, Math.max(0, (want / g0 - 1.66) * 3)) : want / g0 - 1;
    const t00 = sTv[s00];
    const t10 = sTv[s10];
    const t01 = sTv[s01];
    const t11 = sTv[s11];
    const k00 = sSteep[s00];
    const k10 = sSteep[s10];
    const k01 = sSteep[s01];
    const k11 = sSteep[s11];
    const u00 = sGu[s00];
    const v00 = sGv[s00];
    // Round eight, speed T3: the two slow scales of its grain (an eighth and a quarter) move so little across a block that
    // they are read at its four corners and shared out by running sums, as the tone and the steepness are. Near-exact.
    let sl00 = 0;
    let sl10 = 0;
    let sl01 = 0;
    let sl11 = 0;
    if (!joined) {
      kG0 = -1;
      KEPT[0] = -1;
    } else if (read) {
      // (TERRAIN READABLE: all of its grain read at the block's corners and shared out over its cells, as the slow scales are: its bumps are many cells across.)
      // (Kept in an array: a number kept in a closure is a new one on the heap each time, some hundreds of thousand bytes a picture.)
      const same = KEPT[0] === g0 && KEPT[1] === rise && u00 === KEPT[2] && v00 === KEPT[3] && sGu[s01] === KEPT[4] && sGv[s01] === KEPT[5];
      sl00 = same ? KEPT[6] : grainOf(u00, v00, g0, rise);
      sl01 = same ? KEPT[7] : grainOf(sGu[s01], sGv[s01], g0, rise);
      sl10 = grainOf(sGu[s10], sGv[s10], g0, rise);
      sl11 = grainOf(sGu[s11], sGv[s11], g0, rise);
      KEPT[0] = g0;
      KEPT[1] = rise;
      KEPT[2] = sGu[s10];
      KEPT[3] = sGv[s10];
      KEPT[4] = sGu[s11];
      KEPT[5] = sGv[s11];
      KEPT[6] = sl10;
      KEPT[7] = sl11;
    } else if (eight) {
      const lift = GRAIN_LIFT * 0.125;
      const lift4 = GRAIN_LIFT * 0.25;
      const u01 = sGu[s01];
      const v01 = sGv[s01];
      const u10 = sGu[s10];
      const v10 = sGv[s10];
      const u11 = sGu[s11];
      const v11 = sGv[s11];
      let a00: number;
      let b00: number;
      let a01: number;
      let b01: number;
      if (g0 === kG0 && u00 === kU0 && v00 === kV0 && u01 === kU1 && v01 === kV1) {
        a00 = kA0;
        b00 = kB0;
        a01 = kA1;
        b01 = kB1;
      } else {
        a00 = grainAt(u00 * g0 * 0.125 + lift, v00 * g0 * 0.125 + lift);
        b00 = grainAt(u00 * g0 * 0.25 + lift4, v00 * g0 * 0.25 + lift4);
        a01 = grainAt(u01 * g0 * 0.125 + lift, v01 * g0 * 0.125 + lift);
        b01 = grainAt(u01 * g0 * 0.25 + lift4, v01 * g0 * 0.25 + lift4);
      }
      const a10 = grainAt(u10 * g0 * 0.125 + lift, v10 * g0 * 0.125 + lift);
      const b10 = grainAt(u10 * g0 * 0.25 + lift4, v10 * g0 * 0.25 + lift4);
      const a11 = grainAt(u11 * g0 * 0.125 + lift, v11 * g0 * 0.125 + lift);
      const b11 = grainAt(u11 * g0 * 0.25 + lift4, v11 * g0 * 0.25 + lift4);
      kG0 = g0;
      kU0 = u10;
      kV0 = v10;
      kU1 = u11;
      kV1 = v11;
      kA0 = a10;
      kB0 = b10;
      kA1 = a11;
      kB1 = b11;
      sl00 = 0.5 * (a00 * (1 - rise) + b00 * rise);
      sl10 = 0.5 * (a10 * (1 - rise) + b10 * rise);
      sl01 = 0.5 * (a01 * (1 - rise) + b01 * rise);
      sl11 = 0.5 * (a11 * (1 - rise) + b11 * rise);
    }
    if (read) {
      // (TERRAIN READABLE, speed: what the loop below gives with no dither and one grain, and what a whole block shares asked once: no cell of it steep, one kind, no stones on it.)
      if (!joined) sl00 = sl10 = sl01 = sl11 = 0;
      const lean = 1.3 * crisp;
      const e00 = k00 - sl00 * lean;
      const e10 = k10 - sl10 * lean;
      const e01 = k01 - sl01 * lean;
      const e11 = k11 - sl11 * lean;
      // (Both run straight between the corners, so what they come to does too.)
      const steepest = Math.max(e00, e10, e01, e11);
      const faces = steepest > 0.45;
      const stony = steepest > -0.3;
      const shift = crisp * 0.45;
      const small = 10 * crisp;
      const o00 = sGu[s00] * g0 + GRAIN_LIFT;
      const p00 = v00 * g0 + GRAIN_LIFT;
      for (let y = ys; y <= ye; y += 1) {
        const fv = (y - ys) * perSN;
        let g = sl00 + (sl01 - sl00) * fv;
        const dg = (sl10 + (sl11 - sl10) * fv - g) * perSN;
        let t = t00 + (t01 - t00) * fv;
        const dt = (t10 + (t11 - t10) * fv - t) * perSN;
        let steep = e00 + (e01 - e00) * fv;
        const ds = (e10 + (e11 - e10) * fv - steep) * perSN;
        const inRow = (y - ys) << 3;
        let i = y * width + xs;
        for (let x = xs; x <= xe; x += 1, i += 1, t += dt, steep += ds, g += dg) {
          if (over !== 0 && ((over >> (((y - ys) << 2) | (x - xs))) & 1) === 1) continue;
          let c: number;
          if (faces && steep > 0.45) {
            const tv = (t < 0.6 ? 0.6 : t) + g * 1.2 * (cliffRocky ? grit : grit * 0.5) + shift + ((t > 1.4 ? 1.4 : t) - t + g * 1.8) * crisp;
            c = pal[cliffRow + (tv < floor ? floor : tv >= 2 ? 2 : tv | 0)];
          } else {
            const under = edges ? KINDS[inRow | (x - xs)] : u0;
            const row = under * TONES;
            const least = GLOW_OF[under] === 1 ? 2 : floor;
            let tv = (t < 0.6 ? 0.6 : t) + g * 1.2 * (icy && COLD_OF[under] === 1 ? 0 : ROCKY_ROW[row] === 1 ? grit : grit * soil);
            if (stony && steep > -0.3 && LOOSE_ROW[row] === 1 && row !== cliffRow) {
              const fu = (x - xs) * perSN;
              const gu = o00 + ((sGu[s10] - u00) * (1 - fv) * fu + (sGu[s01] - u00) * (1 - fu) * fv + (sGu[s11] - u00) * fu * fv) * g0;
              const gv = p00 + ((sGv[s10] - v00) * (1 - fv) * fu + (sGv[s01] - v00) * (1 - fu) * fv + (sGv[s11] - v00) * fu * fv) * g0;
              if (stoneMap[(((gv / 8) & 63) << 6) | (gu & 63)] < small * Math.min(1, (steep + 0.3) * 2)) tv -= 1.3;
            }
            if (g * 1.6 > MARKS[under]) tv -= 1;
            c = pal[row + (tv < least ? least : tv >= 4 ? 4 : tv | 0)];
          }
          if (hazed) {
            if (c === ink0) c = out0;
            else if (c === ink1) c = out1;
            else {
              ink1 = ink0;
              out1 = out0;
              ink0 = c;
              out0 = c = veil(c, sky, part);
            }
          }
          pixels[i] = c;
        }
      }
      return;
    }
    for (let y = ys; y <= ye; y += 1) {
      const fv = (y - ys) * perSN;
      let sl = sl00 + (sl01 - sl00) * fv;
      const dsl = (sl10 + (sl11 - sl10) * fv - sl) * perSN;
      let t = t00 + (t01 - t00) * fv;
      const dt = (t10 + (t11 - t10) * fv - t) * perSN;
      let st = k00 + (k01 - k00) * fv;
      const ds = (k10 + (k11 - k10) * fv - st) * perSN;
      // (From the block's corner, so the numbers stay small enough to be exact.)
      let gu = ((sGu[s01] - u00) * fv + u00) * g0 + GRAIN_LIFT;
      const dgu = (sGu[s10] + (sGu[s11] - sGu[s10]) * fv - u00 - (sGu[s01] - u00) * fv) * g0 * perSN;
      let gv = ((sGv[s01] - v00) * fv + v00) * g0 + GRAIN_LIFT;
      const dgv = (sGv[s10] + (sGv[s11] - sGv[s10]) * fv - v00 - (sGv[s01] - v00) * fv) * g0 * perSN;
      const by = (y & 3) << 2;
      const i = y * width;
      for (let x = xs; x <= xe; x += 1, t += dt, st += ds, gu += dgu, gv += dgv, sl += dsl) {
        const at = ((gv & 63) << 6) | (gu & 63);
        const at2 = (((gv * 2) & 63) << 6) | ((gu * 2) & 63);
        const ga = grainMap[at];
        const g1 = ga * (1 - rise) + grainMap[at2] * rise;
        // (Round eight: two scales of grain folded together, coarser than today's.)
        let g = g1;
        if (eight) {
          // Speed E2 (exact): grainAt(gu, gv) and grainAt(gu / 2, gv / 2) from one pair of floors: the first read is `ga`, and the half
          // scale's cell is the full scale's halved, its fraction ((fu0 - 2 * half) + fu) / 2, exact in doubles (see the hand-over).
          const fu0 = Math.floor(gu);
          const fv0 = Math.floor(gv);
          const fu = gu - fu0;
          const fv = gv - fv0;
          const x0 = fu0 & 63;
          const x1 = (x0 + 1) & 63;
          const y0 = (fv0 & 63) << 6;
          const y1 = (y0 + 64) & 4095;
          const b = grainMap[y1 + x0];
          const top = ga + (grainMap[y0 + x1] - ga) * fu;
          const full = top + (b + (grainMap[y1 + x1] - b) * fu - top) * fv;
          const hu = fu0 >> 1;
          const hv = fv0 >> 1;
          const hfu = (fu0 - (hu << 1) + fu) * 0.5;
          const hfv = (fv0 - (hv << 1) + fv) * 0.5;
          const hx0 = hu & 63;
          const hx1 = (hx0 + 1) & 63;
          const hy0 = (hv & 63) << 6;
          const hy1 = (hy0 + 64) & 4095;
          const ha = grainMap[hy0 + hx0];
          const hb = grainMap[hy1 + hx0];
          const htop = ha + (grainMap[hy0 + hx1] - ha) * hfu;
          const half = htop + (hb + (grainMap[hy1 + hx1] - hb) * hfu - htop) * hfv;
          g = half * 0.6 * (1 - rise) + full * 0.6 * rise + sl;
        }
        const off = (BAYER4[(x & 3) + by] - 0.5) * dith;
        const steep = st - g * (eight ? 1.3 : 0.4) * crisp + off * 0.5;
        const fu = (x - xs) * perSN + g * 0.25;
        let row: number;
        let most = 4;
        let least = 0;
        if (steep > 0.45) {
          row = cliffRow;
          most = 2;
        } else {
          const fw = fv + g * 0.25;
          const under = sUnder[fu > 0.5 ? (fw > 0.5 ? s11 : s10) : fw > 0.5 ? s01 : s00];
          row = under * TONES;
          most = 3;
          if (GLOW_OF[under] === 1) least = 2;
        }
        let tv: number;
        if (eight) {
          // (Full grit on rock, snow and ice, a quarter of it elsewhere; a face lifted off its flat shade.)
          tv = (t < 0.6 ? 0.6 : t) + off + (g * 0.5 + g1 * 0.7) * (ROCKY_ROW[row] === 1 ? grit : grit * 0.25) + (steep > 0.45 ? crisp * 0.45 + ((t > 1.4 ? 1.4 : t) - t + g * 1.8) * crisp : 0);
          // Round eight's stones: a few dark ones on bare ground where it steepens.
          if (row !== cliffRow && LOOSE_ROW[row] === 1 && steep > -0.3) {
            if (stoneMap[(((gv / 8) & 63) << 6) | (gu & 63)] < 10 * Math.min(1, (steep + 0.3) * 2) * crisp) tv -= 1.3;
          }
        } else tv = t + off + g * grit + (steep > 0.45 ? crisp * 0.45 : 0);
        // Loose stones, thickest under the faces.
        const loose = eight ? 0 : (steep > -0.7 ? (steep > 0.4 ? 18 : 3 + (steep + 0.7) * 18) : 3) * crisp;
        if (loose > 0 && (stoneMap[at] < loose * (1 - rise) || stoneMap[at2] < loose * rise)) {
          if (row === cliffRow) tv -= 1.3;
          else {
            row = cliffRow;
            least = 0;
            tv = 1;
          }
        }
        let c = pal[row + (tv < least ? least : tv >= most ? most : tv | 0)];
        if (hazed) {
          if (c === ink0) c = out0;
          else if (c === ink1) c = out1;
          else {
            ink1 = ink0;
            out1 = out0;
            ink0 = c;
            out0 = c = veil(c, sky, part);
          }
        }
        pixels[i + x] = c;
      }
    }
  };
  const blockNumbers = { read, hidden: read && weather !== null, cliffHere, eight, GW, SN, perSN, x0, y0, x1, y1, width, skyIn, cx, cy, r, viaCam, rayOn, weather: under, pal, nightPal, starPal, starIn, deckIn, cloudLit, cloudNight, stormCol, reach2, camK, sMu, sTv, sCloud, sStorm, sPart, sBiome, sHit, SEA_OF, GLOW_OF, BAYER4: DITH, BAYER: BAYER4, TONES, TONE_INK, CLOUD_LIT, CLOUD_DARK, STORM_LIT, SOLID, DAY_LEAST, NIGHT_TO, DUSK_HALF, STARS, OFF, crisp, CRISP_OF: crispOf, CRISP_STEEP, sSteep, one, airy, airBlock, sReach };
  loosen('block', blockNumbers);
  /** THIRST: the ground's inks for a block whose bands are `n` of BAND_STEPS strong. */
  let bandsNow = BAND_STEPS;
  const bandsFor = (n: number): void => {
    bandsNow = n;
    const own = bandInks(seen, n);
    const inks = one > 0 ? { ...oneInks(own.pal, own.nightPal, seen.soft.at, one), starPal: own.starPal } : own;
    ({ pal, nightPal, starPal } = inks);
    Object.assign(generalNumbers, inks);
    Object.assign(blockNumbers, inks);
    crispNumbers.pal = inks.pal;
  };
  const blockRow = (bj: number): void => {
    const { read, hidden, cliffHere, eight, GW, SN, perSN, x0, y0, x1, y1, width, skyIn, cx, cy, r, viaCam, rayOn, weather, starIn, deckIn, cloudLit, cloudNight, stormCol, reach2, camK, sMu, sTv, sCloud, sStorm, sPart, sBiome, sHit, SEA_OF, GLOW_OF, BAYER4, BAYER, TONES, TONE_INK, CLOUD_LIT, CLOUD_DARK, STORM_LIT, SOLID, DAY_LEAST, NIGHT_TO, DUSK_HALF, STARS, OFF, crisp, CRISP_OF, CRISP_STEEP, sSteep, one, airy, airBlock, sReach } = blockNumbers;
    let { pal, nightPal, starPal } = blockNumbers;
    let cells = 0;
    const ys = y0 + bj * SN;
    const ye = Math.min(ys + SN - 1, y1);
    for (let bi = 0; bi < GW - 1; bi += 1) {
      const xs = x0 + bi * SN;
      const xe = Math.min(xs + SN - 1, x1);
      const s00 = bj * GW + bi;
      const s10 = s00 + 1;
      const s01 = s00 + GW;
      const s11 = s01 + 1;
      const b00 = sBiome[s00];
      const off = b00 === OFF || sBiome[s10] === OFF || sBiome[s01] === OFF || sBiome[s11] === OFF;
      if (thirst && !off && sBand[s00] !== bandsNow) {
        bandsFor(sBand[s00]);
        ({ pal, nightPal, starPal } = blockNumbers);
      }
      const inside = !off && (viaCam ? sHit[s00] + sHit[s10] + sHit[s01] + sHit[s11] === 4 : qOf(bi, bj) < 1 && qOf(bi + 1, bj) < 1 && qOf(bi, bj + 1) < 1 && qOf(bi + 1, bj + 1) < 1);
      if (off && viaCam && b00 === OFF && sBiome[s10] === OFF && sBiome[s01] === OFF && sBiome[s11] === OFF && sHit[s00] + sHit[s10] + sHit[s01] + sHit[s11] === 4) {
        // T7 SPEED: all space, or all sky: the sky's own block, from the middle of its four samples' rays.
        if (skyIn > 0) {
          if (glowing > 0 && covered && others === null) {
            bi = skyRun(bj, bi) - 1;
            continue;
          }
          const up = (sMu[s00] + sMu[s10] + sMu[s01] + sMu[s11]) * 0.25;
          // (All cloud: the sky behind it is not drawn.)
          const open = deckIn <= 0 || sDeck[s00] < DECK_SOLID || sDeck[s10] < DECK_SOLID || sDeck[s01] < DECK_SOLID || sDeck[s11] < DECK_SOLID;
          if (glowing > 0) SKY_ROW.is[bi] = open ? 1 : 2;
          if (open) skyBlock(xs, xe, ys, ye, up, (sTv[s00] + sTv[s10] + sTv[s01] + sTv[s11]) * 0.25);
          if (glowing > 0) {
            // (Its glow and what is before it: a whole row at once, `glowRow`.)
            continue;
          }
          if (aurIn > 0) auroraBlock(xs, xe, ys, ye, s00);
          if (deckIn > 0) deckBlock(xs, xe, ys, ye, s00, up, false);
        }
        continue;
      }
      if (airy && off && b00 === OFF && sBiome[s10] === OFF && sBiome[s01] === OFF && sBiome[s11] === OFF && sTv[s00] >= 0 && sTv[s10] >= 0 && sTv[s01] >= 0 && sTv[s11] >= 0) {
        airBlock(xs, xe, ys, ye, s00);
        continue;
      }
      if (!inside && viaCam) {
        // At the horizon or above it, through a camera: each cell's own ray says ground, air or empty.
        const cores = glowing > 0 ? coresIn(xs, ys) : 0;
        if (glowing > 0) {
          netAt(s00);
          netAt(s10);
          netAt(s01);
          netAt(s11);
        }
        // (No sun's core here: its sky cells are lit together, once the block's own sky is there, and then what cloud is before them.)
        const together = glowing > 0 && cores === 0;
        let sky = 0;
        for (let y = ys; y <= ye; y += 1) {
          const vy = (y + 0.5 - cy) / r;
          const fv = (y - ys) / SN;
          if (glowing > 0 && !together) glowEdge(s00, fv);
          for (let x = xs; x <= xe; x += 1) {
            const ux = (x + 0.5 - cx) / r;
            // (Under a steep ridge's line with no sample of it: the sky behind, never a bare cell.)
            if (!(rayOn ? !off && rayGround(bi, (x - xs) / SN, y - y0) : camRay(ux, vy, camK))) {
              rimCell(x, y, ux, vy, 0, !rayOn);
              if (together) {
                sky |= 1 << ((y - ys) * SN + x - xs);
                continue;
              }
              if (glowing > 0) pixels[y * width + x] = litNear(pixels[y * width + x], (x & 3) + ((y & 3) << 2), GLOW_EDGE, 0, (x - xs) / SN, cores, ux, vy);
              if (deckIn > 0) deckCell(x, y, s00, (x - xs) / SN, fv);
            }
            else if (!off) {
              cells += 1;
              general(x, y, s00, (x - xs) / SN, fv);
            }
            // (FLY THE LAND: whatever the card should leave uncovered under one is air, never space: the sky's own, at its hour. The day's low ink stood there, a bright line on the sea's far edge all night.)
            else if (lift !== null && skyIn > 0) rimCell(x, y, ux, vy, 0, false);
          }
        }
        if (sky !== 0) {
          litSome(pixels, width, xs, ys, SN, sky, GLOW, s00 * glowing, s01 * glowing);
          if (deckIn > 0) for (let y = ys; y <= ye; y += 1) {
            glowEdge(s00, (y - ys) / SN);
            for (let x = xs; x <= xe; x += 1) if ((sky >>> ((y - ys) * SN + x - xs)) & 1) {
              // (Its cloud goes by the cell's own ray.)
              if (sDeck[s00] >= DECK_LEAST || sDeck[s10] >= DECK_LEAST || sDeck[s01] >= DECK_LEAST || sDeck[s11] >= DECK_LEAST) {
                camRay((x + 0.5 - cx) / r, (y + 0.5 - cy) / r, camK);
                deckCell(x, y, s00, (x - xs) / SN, (y - ys) / SN);
              }
            }
          }
        }
        continue;
      }
      if (!inside) {
        // At the limb or off it: each cell asks whether it is on the disc, in the rim, or empty.
        for (let y = ys; y <= ye; y += 1) {
          const vy = (y + 0.5 - cy) / r;
          const fv = (y - ys) / SN;
          for (let x = xs; x <= xe; x += 1) {
            const ux = (x + 0.5 - cx) / r;
            const q = ux * ux + vy * vy;
            if (q >= reach2) continue;
            if (q >= 1) rimCell(x, y, ux, vy, q, false);
            else if (!off) {
              cells += 1;
              general(x, y, s00, (x - xs) / SN, fv);
            }
          }
        }
        continue;
      }
      cells += (xe - xs + 1) * (ye - ys + 1);
      // (TERRAIN READABLE: under whole cloud there is no ground to draw.)
      if (hidden && sCloud[s00] > SOLID && sCloud[s10] > SOLID && sCloud[s01] > SOLID && sCloud[s11] > SOLID) continue;
      // (...and in part of it, the cells that `cloudRow` will surely paint over are left out where a cell is dear: a bit each.)
      let over = 0;
      if (hidden && SN <= 4 && (sCloud[s00] > 0 || sCloud[s10] > 0 || sCloud[s01] > 0 || sCloud[s11] > 0)) {
        for (let y = ys; y <= ye; y += 1) {
          const fv = (y - ys) * perSN;
          let c = (sCloud[s00] + (sCloud[s01] - sCloud[s00]) * fv) * 4.5;
          const dc = ((sCloud[s10] + (sCloud[s11] - sCloud[s10]) * fv) * 4.5 - c) * perSN;
          const by = (y & 3) << 2;
          let bit = 1 << ((y - ys) << 2);
          for (let x = xs; x <= xe; x += 1, c += dc, bit <<= 1) if (c > BAYER[(x & 3) + by] + 1e-6) over |= bit;
        }
      }
      const m00 = sMu[s00];
      const m10 = sMu[s10];
      const m01 = sMu[s01];
      const m11 = sMu[s11];
      // A block under solid cloud (every corner's cover past any dither's reach), the sun well up or well down and no storm by
      // day: one cloud colour, hazed as the plain day block is (what `general` would give each cell, without its sums).
      const c00 = weather === null ? -1 : sCloud[s00];
      const solid = c00 > SOLID && sCloud[s10] > SOLID && sCloud[s01] > SOLID && sCloud[s11] > SOLID;
      const dayUp = m00 > CLOUD_LIT && m10 > CLOUD_LIT && m01 > CLOUD_LIT && m11 > CLOUD_LIT;
      const nightDown = m00 < CLOUD_DARK && m10 < CLOUD_DARK && m01 < CLOUD_DARK && m11 < CLOUD_DARK;
      // (ONE LIGHT: whether all of it lies in one step: no dots then, and by day one ink for its cloud.)
      const calmAt = one > 0 && (sReach[s00] & 1) === 0 && sReach[s00] === sReach[s10] && sReach[s00] === sReach[s01] && sReach[s00] === sReach[s11] ? STILL_AT : 0;
      const steady = one <= 0 || (calmAt === STILL_AT && sReach[s00] > 0);
      if (solid && ((dayUp && steady && sStorm[s00] <= 0.05 && sStorm[s10] <= 0.05 && sStorm[s01] <= 0.05 && sStorm[s11] <= 0.05) || nightDown)) {
        const part = (sPart[s00] + sPart[s10] + sPart[s01] + sPart[s11]) * 0.25;
        const was = dayUp ? cloudLit : cloudNight;
        const col = one <= 0 ? was : dayUp ? CLOUDS_AT[(LEVEL_AT[((m00 + 1) * FINE) | 0] | 0) * 3] : blend(was, CLOUD_ONE[0], one);
        const c = part < 0.04 ? col : veil(col, hazeAt(s00, (m00 + m10 + m01 + m11) * 0.25, part), part);
        for (let y = ys; y <= ye; y += 1) {
          const i = y * width;
          for (let x = xs; x <= xe; x += 1) pixels[i + x] = c;
        }
        continue;
      }
      // No cover at any corner is no cloud anywhere between (a cell shows cloud only past its dither, above 0).
      const clear = weather === null || (c00 <= 0 && sCloud[s10] <= 0 && sCloud[s01] <= 0 && sCloud[s11] <= 0);
      const day = m00 > DAY_LEAST && m10 > DAY_LEAST && m01 > DAY_LEAST && m11 > DAY_LEAST;
      const dark = m00 < NIGHT_TO && m10 < NIGHT_TO && m01 < NIGHT_TO && m11 < NIGHT_TO && m00 < -DUSK_HALF && m10 < -DUSK_HALF && m01 < -DUSK_HALF && m11 < -DUSK_HALF;
      const alike = day ? LIKE : LIKE_DARK;
      const like = alike[b00];
      const oneBiome = read && (day || dark) ? like === alike[sBiome[s10]] && like === alike[sBiome[s01]] && like === alike[sBiome[s11]] : b00 === sBiome[s10] && b00 === sBiome[s01] && b00 === sBiome[s11];
      const plain = clear && oneBiome;
      // T7 SPEED: cloud over one biome by day: lit cloud (or storm) where its cover passes the dither, a clear block's ground
      // elsewhere.
      const fair = !clear && oneBiome && m00 > STORM_LIT && m10 > STORM_LIT && m01 > STORM_LIT && m11 > STORM_LIT;
      const k00 = SEA_OF[b00];
      const k10 = SEA_OF[sBiome[s10]];
      const k01 = SEA_OF[sBiome[s01]];
      const k11 = SEA_OF[sBiome[s11]];
      if (crisp > 0 && clear && day && sSteep[s00] > -8 && sSteep[s10] > -8 && sSteep[s01] > -8 && sSteep[s11] > -8) {
        const of = CRISP_OF[b00] | CRISP_OF[sBiome[s10]] | CRISP_OF[sBiome[s01]] | CRISP_OF[sBiome[s11]];
        if (of === 1 || (of === 0 && (sSteep[s00] > CRISP_STEEP || sSteep[s11] > CRISP_STEEP))) {
          crispBlock(xs, xe, ys, ye, s00, over);
          continue;
        }
      }
      if (!plain && clear && day) {
        // T7 SPEED: a clear day's block of more than one biome (a coast, a treeline): the biome picked by the dither and
        // its tone as `general` has them, with the block's own haze.
        const part = (sPart[s00] + sPart[s10] + sPart[s01] + sPart[s11]) * 0.25;
        const sky = hazeAt(s00, (m00 + m10 + m01 + m11) * 0.25, part);
        const hazed = part >= 0.04;
        const t00 = sTv[s00];
        const t10 = sTv[s10];
        const t01 = sTv[s01];
        const t11 = sTv[s11];
        const calm = (COMBED[b00] | COMBED[sBiome[s10]] | COMBED[sBiome[s01]] | COMBED[sBiome[s11]]) === 1;
        const alone = k00 === k10 && k00 === k01 && k00 === k11;
        const clumped = read && (MARKS[b00] < 1 || MARKS[sBiome[s10]] < 1 || MARKS[sBiome[s01]] < 1 || MARKS[sBiome[s11]] < 1) && clumpsOf(s00, GW, SN);
        if (read) kindsOf(s00, GW, SN, cliffHere);
        const least = m00 > LEVEL_SUN && m10 > LEVEL_SUN && m01 > LEVEL_SUN && m11 > LEVEL_SUN ? 1 : -9;
        let ink0 = 0;
        let out0 = 0;
        let ink1 = 0;
        let out1 = 0;
        for (let y = ys; y <= ye; y += 1) {
          const fv = (y - ys) * perSN;
          const gv = 1 - fv;
          const tl = t00 + (t01 - t00) * fv;
          const tr = t10 + (t11 - t10) * fv;
          const by = (y & 3) << 2;
          const i = y * width;
          for (let x = xs; x <= xe; x += 1) {
            if (over !== 0 && ((over >> (((y - ys) << 2) | (x - xs))) & 1) === 1) continue;
            const fu = (x - xs) * perSN;
            const bayer = BAYER4[(x & 3) + by];
            const pick = eight ? 0.5 + (bayer - 0.5) * 0.35 : bayer;
            const s = fu > pick ? (fv > 1 - pick ? s11 : s10) : fv > 1 - pick ? s01 : s00;
            const biome = read ? KINDS[((y - ys) << 3) | (x - xs)] : sBiome[s];
            const sea = SEA_OF[biome];
            const torn = ICE_TEAR !== null && isSeaIce(biome);
            const dot = DOTS_AT[torn ? STILL_AT : calmAt + (calm ? 0 : 16) + (x & 3) + by];
            let tv: number;
            if (alone && sea === k00) tv = tl + (tr - tl) * fu + dot;
            else {
              const gu = 1 - fu;
              const w00 = k00 === sea ? gu * gv : 0;
              const w10 = k10 === sea ? fu * gv : 0;
              const w01 = k01 === sea ? gu * fv : 0;
              const w11 = k11 === sea ? fu * fv : 0;
              const tw = w00 + w10 + w01 + w11;
              tv = (tw > 1e-6 ? (t00 * w00 + t10 * w10 + t01 * w01 + t11 * w11) / tw : sTv[s]) + dot;
            }
            if (clumped && MARKS[biome] < 1 && CLUMPS[((y - ys) << 3) | (x - xs)] > MARKS[biome]) tv = Math.max(least, tv - 1);
            const most = 4 - sea;
            let tone = tv < 0 ? 0 : tv >= most ? most : tv | 0;
            if (GLOW_OF[biome] === 1 && tone < 2) tone = 2;
            let c = pal[biome * TONES + tone];
            if (hazed) {
              if (c === ink0) c = out0;
              else if (c === ink1) c = out1;
              else {
                ink1 = ink0;
                out1 = out0;
                ink0 = c;
                out0 = c = veil(c, sky, part);
              }
            }
            pixels[i + x] = c;
          }
        }
      } else if ((plain || fair) && day) {
        // A plain day block: the tone blended across it, this cell's dither, the haze.
        const row = b00 * TONES;
        const most = SEA_OF[b00] === 1 ? 3 : 4;
        const glow = GLOW_OF[b00] === 1;
        const t00 = sTv[s00] - 0.5;
        const t10 = sTv[s10] - 0.5;
        const t01 = sTv[s01] - 0.5;
        const t11 = sTv[s11] - 0.5;
        const p00 = sPart[s00];
        const p10 = sPart[s10];
        const p01 = sPart[s01];
        const p11 = sPart[s11];
        // T7 SPEED: the haze of its middle (cells apart the haze is the same to a shade), so each tone is hazed once.
        const part = (p00 + p10 + p01 + p11) * 0.25;
        const sky = hazeAt(s00, (m00 + m10 + m01 + m11) * 0.25, part);
        // (Round eight: flat tones but on the sea and the greens.)
        const dithered = !read && (!eight || (SEA_OF[b00] === 1 && (ICE_TEAR === null || !isSeaIce(b00))) || VEG_OF[b00] === 1);
        const over = read && MARKS[b00] < 1 && clumpsOf(s00, GW, SN) ? MARKS[b00] : 9;
        const least = over < 1 && m00 > LEVEL_SUN && m10 > LEVEL_SUN && m01 > LEVEL_SUN && m11 > LEVEL_SUN ? 1 : 0;
        const dotted = one > 0 ? calmAt !== STILL_AT || (one < 1 && dithered) : dithered;
        const own = ICE_TEAR !== null && isSeaIce(b00) ? STILL_AT : calmAt + (dithered ? 16 : 0);
        // (ONE LIGHT: its checker swings a quarter of a tone, not the whole half.)
        const least4 = one >= 1 ? 0.25 : BAYER_LOW;
        const most4 = one >= 1 ? 0.75 : BAYER_HIGH;
        const tLow = Math.min(t00, t10, t01, t11) + (dotted ? least4 : 0.5) - 1e-6 - (over < 1 ? 1 : 0);
        const tHigh = Math.max(t00, t10, t01, t11) + (dotted ? most4 : 0.5) + 1e-6;
        const toneLow = tLow < 0 ? 0 : tLow >= most ? most : tLow | 0;
        const toneHigh = tHigh < 0 ? 0 : tHigh >= most ? most : tHigh | 0;
        for (let n = toneLow; n <= toneHigh; n += 1) {
          const ink = pal[row + (glow && n < 2 ? 2 : n)];
          TONE_INK[n] = part < 0.04 ? ink : veil(ink, sky, part);
        }
        if (fair) {
          // (ONE LIGHT: across an edge of its steps two inks, of which the checker picks: this one, and `next`.)
          const tone = LEVEL_AT[(((m00 + m10 + m01 + m11) * 0.25 + 1) * FINE) | 0];
          const step = ((tone - 0.25) | 0) * 3;
          const next = one > 0 ? ((tone + 0.25) | 0) * 3 : step;
          const whole = CLOUDS_AT[step];
          const stormy = CLOUDS_AT[step + 2];
          const over = part < 0.04 ? whole : blend(whole, sky, part);
          const c10 = sCloud[s10];
          const c01 = sCloud[s01];
          const c11 = sCloud[s11];
          const f00 = sStorm[s00];
          const f10 = sStorm[s10];
          const f01 = sStorm[s01];
          const f11 = sStorm[s11];
          const wild = f00 > 0.05 || f10 > 0.05 || f01 > 0.05 || f11 > 0.05;
          const dark = wild ? (part < 0.04 ? stormy : blend(stormy, sky, part)) : over;
          const overNext = next === step ? over : part < 0.04 ? CLOUDS_AT[next] : blend(CLOUDS_AT[next], sky, part);
          const darkNext = next === step || !wild ? dark : part < 0.04 ? CLOUDS_AT[next + 2] : blend(CLOUDS_AT[next + 2], sky, part);
          for (let y = ys; y <= ye; y += 1) {
            const fv = (y - ys) * perSN;
            let t = t00 + (t01 - t00) * fv;
            const dt = (t10 + (t11 - t10) * fv - t) * perSN;
            let cover = c00 + (c01 - c00) * fv;
            const dc = (c10 + (c11 - c10) * fv - cover) * perSN;
            const by = (y & 3) << 2;
            const i = y * width;
            for (let x = xs; x <= xe; x += 1, t += dt, cover += dc) {
              const bayer = BAYER4[(x & 3) + by];
              if (cover * 4.5 > bayer) {
                let c = next !== step && bayer >= 0.5 ? overNext : over;
                if (wild) {
                  const fu = (x - xs) * perSN;
                  const fury = (f00 + (f10 - f00) * fu) * (1 - fv) + (f01 + (f11 - f01) * fu) * fv;
                  if (fury > 0.05 && (PALE.storm ? fury > STORM_DARK : bayer < fury * 1.2)) c = next !== step && bayer >= 0.5 ? darkNext : dark;
                }
                pixels[i + x] = c;
              } else {
                // (Only the tones made ready above: flat ground dotted here took another block's, left standing in TONE_INK.)
                const tv = t + UP_AT[own + (x & 3) + by];
                pixels[i + x] = TONE_INK[tv < 0 ? 0 : tv >= most ? most : tv | 0];
              }
            }
          }
          continue;
        }
        if (toneLow === toneHigh) {
          // One tone whatever the dither.
          const c = TONE_INK[toneLow];
          for (let y = ys; y <= ye; y += 1) {
            const i = y * width;
            for (let x = xs; x <= xe; x += 1) pixels[i + x] = c;
          }
          continue;
        }
        for (let y = ys; y <= ye; y += 1) {
          const fv = (y - ys) * perSN;
          let t = t00 + (t01 - t00) * fv;
          const dt = (t10 + (t11 - t10) * fv - t) * perSN;
          const by = (y & 3) << 2;
          const i = y * width;
          for (let x = xs; x <= xe; x += 1, t += dt) {
            const tv = t + (over < 1 && !dithered && CLUMPS[((y - ys) << 3) | (x - xs)] > over ? UP_AT[own + (x & 3) + by] - 1 : UP_AT[own + (x & 3) + by]);
            pixels[i + x] = TONE_INK[tv < least ? least : tv >= most ? most : tv | 0];
          }
        }
      } else if (plain && dark && !(manmade && SEA_OF[b00] === 0 && LIGHTS_OF[b00] === 1)) {
        // A plain night block with no lights to show: its biome's night colour.
        const c = nightPal[b00];
        if (starIn > 0) {
          // T7 LOOK: close in, its slopes by starlight (as `general` has them), under the block's own haze.
          const row = b00 * STARS;
          const part = (sPart[s00] + sPart[s10] + sPart[s01] + sPart[s11]) * 0.25;
          const sky = hazeAt(s00, (m00 + m10 + m01 + m11) * 0.25, part);
          for (let n = 0; n < STARS; n += 1) TONE_INK[n] = part < 0.04 ? starPal[row + n] : veil(starPal[row + n], sky, part);
          const t00 = sTv[s00] - 0.55;
          const t01 = sTv[s01] - 0.55;
          const t10 = sTv[s10] - 0.55;
          const t11 = sTv[s11] - 0.55;
          for (let y = ys; y <= ye; y += 1) {
            const fv = (y - ys) * perSN;
            let t = t00 + (t01 - t00) * fv;
            const dt = (t10 + (t11 - t10) * fv - t) * perSN;
            const by = (y & 3) << 2;
            const i = y * width;
            for (let x = xs; x <= xe; x += 1, t += dt) {
              const star = t + BAYER4[(x & 3) + by];
              pixels[i + x] = TONE_INK[star >= STARS - 1 ? STARS - 1 : star > 0 ? star | 0 : 0];
            }
          }
          continue;
        }
        for (let y = ys; y <= ye; y += 1) {
          const i = y * width;
          for (let x = xs; x <= xe; x += 1) pixels[i + x] = c;
        }
      } else generalBlock(xs, xe, ys, ye, s00);
    }
    drawn += cells;
  };
  /** The glints over a row of blocks, drawn: on the whole ones (a block at the horizon or the limb has its own, cell by cell). */
  const glintRow = (bj: number): void => {
    const ys = y0 + bj * SN;
    const ye = Math.min(ys + SN - 1, y1);
    let last = -2;
    for (let bi = nextOver(sGlint, bj * GW, GW, 0, GLINT_LEAST); bi < GW - 1; bi = nextOver(sGlint, bj * GW, GW, bi + 1, GLINT_LEAST)) {
      const s00 = bj * GW + bi;
      const s01 = s00 + GW;
      if (sBiome[s00] === OFF || sBiome[s00 + 1] === OFF || sBiome[s01] === OFF || sBiome[s01 + 1] === OFF) continue;
      if (!(viaCam ? sHit[s00] + sHit[s00 + 1] + sHit[s01] + sHit[s01 + 1] === 4 : qOf(bi, bj) < 1 && qOf(bi + 1, bj) < 1 && qOf(bi, bj + 1) < 1 && qOf(bi + 1, bj + 1) < 1)) continue;
      if (last !== bi - 1) {
        RAN.fill(65535);
        RAN_2.fill(65535);
      }
      last = bi;
      const xs = x0 + bi * SN;
      glintBlock(xs, Math.min(xs + SN - 1, x1), ys, ye, s00);
    }
  };
  for (let bj = 0; bj < GH - 1; bj += 1) {
    if (glowing > 0) SKY_ROW.is.fill(0);
    blockRow(bj);
    if (glowing > 0) glowRow(bj);
    glintRow(bj);
    if (cast !== null) cloudRow(bj);
    if (two) twoRow(bj);
    if (darkens) darkRow(bj);
    if (evening) warmRow(bj);
  }
  // A TRUE ECLIPSE: the whole of it in what light the shadow leaves.
  if (hidden !== undefined) {
    const eyeAt = viaCam ? CE : Float64Array.of(0, 0, -(persp ? D : 1000), 1, 0, 0, 0, 1, 0, 0, 0, 1);
    shade(pixels, hidden, {
      cam: eyeAt, k: viaCam ? camK : persp ? kp : 1 / Math.sqrt(1000 * 1000 - 1), cx, cy, r, width, height, x0, y0, x1, y1, thick, airTop: reach - 1, skyIn, dusk, white, inks: [v.sun, ...(v.second?.suns ?? []).map((o) => o.ink)], behind: sunBehind,
      ...(rayOn ? { skyline: (x: number): number => { const at = Math.min(GW - 2, Math.floor((x - x0) / SN)); const [a, b] = [raySky[at], raySky[at + 1]]; return (a === Infinity ? b : b === Infinity ? a : a + (b - a) * ((x - x0) / SN - at)) + y0; } } : {}),
      ...(deck === null ? {} : { clouded: (x: number, y: number): boolean => sDeck[Math.round((y - y0) / SN) * GW + Math.round((x - x0) / SN)] >= DECK_LEAST }),
    });
  }
  // BAKE2: what this draw asked for goes to the helpers now, not at the start of the next frame (the descent's hops, one frame each).
  if (!warming) sendMore(wt, now.clock, frame);
  // (HOLD THE DRAWER: every function of this scope, or the one left out is slow again after a clearing. `check-terrain-held-drawer` counts them.)
  if (!warming) {
    held = { ts, key: w.key, drawer: [
      topOf, highEye, highLight, highInk, skyHue, lowOf, duskAt, dayAt, highDay, toneOf, secondPath, gridRay, sampleRow, sunMix, nearSun, sunCell, glints2,
      skyK, skyVis, skyInk, skyCell, hazeAt, otherSuns, skyBlock, netAt, netRow, coresIn, glowEdge, upOf, clouded, glowRow, sunBlock, skyPlain, skyRun,
      auroraOf, auroraBlock, deckBlock, deckCell, edge, airBlock, rimCell, nightOn, lightsOn, duskOn, glintBlock, glintOn, glintOf, turnedAt, sideAt,
      twoCell, twoRow, skyToward, skySeen, skyInto, seaSample, seaRow, seaRun, cloudHere, darkCell, darkRow, warmOf, warmRow, cloudInOne, general,
      lightFp, generalBlock, dim, cloudInk, cloudWas, cloudCell, cloudRow, stormAt, qOf, rayGround, crispBlock, bandsFor, blockRow, glintRow,
    ] };
  }
  return { cells: drawn, baked, tiles: wt.count, wanted: wt.wanted.length + wt.stale.length + (wt.rivers.baked ? 0 : 1), deepest, near: nearBand };
}

/**
 * T7 SPEED: the way down warmed up. Code run for the first time (the sky, the ground standing up, the night, the clouds
 * overhead) runs slowly for some frames, and on the way down each new thing cost one long frame. So before that, small pictures
 * from every height, by day, dusk and night, are drawn out of sight, WARMS of them in all, once a page (about a millisecond each,
 * the first dozen two to nine).
 * SOFT LANDING: on every screen but a thumbnail, and of a practice ground (tiles.ts), which has every kind of land at every slope.
 * SOFT LANDING 2: on the flight there, where a picture has time to spare, of a stand-in world with a state of its own, so nothing of the
 * true one is waited for or touched. What a short flight leaves goes on in orbit so seldom that it is not felt, and quickly once the wheel starts down.
 */
const WARM_HEIGHTS = [1.028, 1.09, 1.04, 1.012, 1.35, 1.075, 1.022, 2.3, 1.017, 1.06, 1.17, 1.085, 1.006];
/** By day, by dusk, and by night from these only: the other nights, and a second day, ran nothing that was new and made no fall quicker (52 became 29). */
const WARM_NIGHTS = [1.028, 1.35, 1.006];
const WARMS = WARM_HEIGHTS.length * 2 + WARM_NIGHTS.length;
const WARM_W = 96;
const WARM_H = 54;
/** One in three seen through a longer glass, so that what is thin on the horizon (the air's edge, a far slope) is some cells high there too. */
const WARM_LONG = 0.2;
const WARM_SUN = new Float64Array(3);
/** One small picture in so many true ones: on the flight there; in orbit, over ground that shows; on the way down (the first WARM_SLOW, the dear ones, every other). */
const WARM_EVERY = { there: 4, here: 30, down: 1 };
const WARM_SLOW = 16;
let warmed = 0;
let warming = false;
let waited = 0;
let shownAt = 0;
/** A set of samples is being taken over some frames (rest.ts) off one grid of rays, near the ground: that must stay till it is whole. */
const midSet = (ts: TerrainState): boolean => RAY_LAST.on && ts.rest !== undefined && ts.rest.phase >= 0 && ts.rest.phase + 1 < ts.rest.of;
/** The stand-in: a world with land, sea and air, made a step a picture, and all that is drawn of it. */
let standIn: { steps: Generator<undefined, World>; w: World | null; ts: TerrainState | null; view: GlobeView | null; cells: Uint32Array } | null = null;
const STAND_IN = { id: 'practice', kind: 'rocky' as const, radius: 0.3, air: 0.012, spin: 0.1, axis: 0.3, starDistance: 6 };
const STAND_IN_SUN = { heat: 0.3 };

/** ...and the sun's ways through the air (`overhead.ts`), which its first picture asks for: once a page, so many heights of the sun a picture. */
const WAYS_AT_ONCE = 4;
function* standInSteps(): Generator<undefined, World> {
  const w = yield* worldSteps(STAND_IN, STAND_IN_SUN);
  let n = 0;
  for (const _ of waysSteps()) if ((n += 1) % WAYS_AT_ONCE === 0) yield;
  return w;
}
/** A picture's share of the practice, before it is drawn (`sim.ts`). `down`: the wheel is taking him down to the ground he sees. */
export function practise(ts: TerrainState, palette: Palette, width: number, height: number, down: boolean): void {
  if (warmed >= WARMS || ts.whole === true || width * height <= EVERY_OTHER) return;
  // (Whether the last picture had true ground in it.)
  const shown = ts.frame !== shownAt;
  shownAt = ts.frame;
  waited += 1;
  const every = !shown ? WARM_EVERY.there : !down ? WARM_EVERY.here : warmed < WARM_SLOW ? 2 : WARM_EVERY.down;
  if (waited < every || midSet(ts)) return;
  standIn ??= { steps: standInSteps(), w: null, ts: null, view: null, cells: new Uint32Array(WARM_W * WARM_H) };
  if (standIn.w === null) {
    const step = standIn.steps.next();
    if (step.done === true) standIn.w = step.value;
    return;
  }
  waited = 0;
  if (standIn.ts === null || standIn.view === null) standInDressed(standIn, standIn.w, ts, palette);
  else warmUp(standIn.w, standIn.ts, standIn.view, standIn.cells);
  if (warmed >= WARMS) {
    standIn = null;
    BANKS[2] = null;
  }
}

/** Its ground (`practiceTiles`), its clouds and its inks: made up, nothing worked out. */
function standInDressed(it: NonNullable<typeof standIn>, w: World, ts: TerrainState, palette: Palette): void {
  const clouds = Float32Array.from({ length: DETAIL_ROOM }, (_, n) => n === DETAIL_W * DETAIL_H ? 0 : 0.5 + 0.5 * Math.sin(n * 0.37) * Math.cos(Math.floor(n / DETAIL_W) * 0.41));
  it.ts = { ...ts, rest: undefined, retune: undefined, seen: new Map(), made: new Map([[w.key, practiceTiles(w, -DISSOLVE / 2)]]), madeDetail: new Map([[w.key, clouds]]) };
  const [rows, cols] = [16, 32];
  const cloud = Float32Array.from({ length: rows * cols }, (_, n) => 0.5 + 0.5 * Math.sin(n * 0.7));
  const storm = Float32Array.from({ length: rows * cols }, (_, n) => Math.max(0, Math.sin(n * 0.23)));
  const white = palette.white ?? pixel(255, 255, 255);
  it.view = { cx: 0, cy: 0, r: 0, away: Infinity, lx: 0, ly: 0, lz: 1, spin: 0, tilt: 0, colour: mix(white, palette['deep-green'] ?? white, 0.5), sun: white, airHeight: 0.017, palette, clock: 0, manmade: true, weather: { cloud, storm, rows, cols, sunAt: 0 }, bakeMs: 0 };
}

function warmUp(w: World, ts: TerrainState, v: GlobeView, cells: Uint32Array): void {
  const n = warmed;
  warmed += 1;
  // A place of its own each time, and the sun over it, along its horizon or under it.
  const y = 0.8 - 1.6 * ((n * 0.618) % 1);
  const flat = Math.sqrt(1 - y * y);
  const gx = Math.cos(n * 2.4) * flat;
  const gz = Math.sin(n * 2.4) * flat;
  const part = Math.floor(n / WARM_HEIGHTS.length);
  const c = makeCamera(gx, y, gz, 0, 1, 0, (part < 2 ? WARM_HEIGHTS : WARM_NIGHTS)[n % WARM_HEIGHTS.length], 0.00005);
  const fovHalf = 0.5 * (n % 3 === 2 ? WARM_LONG : 1);
  c.fovHalf = fovHalf;
  frameOf(v.spin, v.tilt);
  toFacing(part === 0 ? gx : part === 1 ? -gz : -gx, part === 0 ? y : part === 1 ? 0.05 : -y, part === 0 ? gz : part === 1 ? gx : -gz, WARM_SUN, 0);
  // (The first a quarter as big: what grows with the picture has grown once by the time the true one needs more.)
  const [wide, tall] = n === 0 ? [WARM_W / 2, WARM_H / 2] : [WARM_W, WARM_H];
  cells.fill(0);
  const camera = cameraBasis(c, { px: 0, py: 0, pz: 0, rx: 0, ry: 0, rz: 0, dx: 0, dy: 0, dz: 0, fx: 0, fy: 0, fz: 0 });
  // (What a true picture may read from the one before it: the samples, whose they are, and the inks of the last block, which some blocks go on with.)
  const [hand, owner, inks] = [inHand, whose, TONE_INK.slice()];
  takeBank(2);
  warming = true;
  try {
    drawOnce({ ...ts, rest: undefined }, w, cells, wide, tall, { ...v, cx: wide / 2, cy: tall / 2, r: tall / 2, lx: WARM_SUN[0], ly: WARM_SUN[1], lz: WARM_SUN[2], fovHalf, camera, sunDisc: part < 2 ? { x: wide * 0.3, y: 7.5, r: 3.4 } : undefined });
  } finally {
    warming = false;
    takeBank(hand);
    whose = owner;
    TONE_INK.set(inks);
  }
}

/** The air's colour over a sun height, from its table. */
const airAt = (air: Air, mu: number): number => {
  const k = ((mu - AIR_LOW) / (1 - AIR_LOW)) * (AIR_BINS - 1);
  return air.colour[k <= 0 ? 0 : k >= AIR_BINS - 1 ? AIR_BINS - 1 : k | 0];
};
const lightAt = (air: Air, mu: number): number => {
  const k = ((mu - AIR_LOW) / (1 - AIR_LOW)) * (AIR_BINS - 1);
  return air.light[k <= 0 ? 0 : k >= AIR_BINS - 1 ? AIR_BINS - 1 : k | 0];
};

/** The rim's strength at most (rimK with its air at its thickest and lit, at the ground). */
const RIM_MOST = 1.35;
/** The rim against space: three stepped shades, dithered only where it fades. */
function rimK(air: Air, mu: number, hgt: number): number {
  const density = Math.exp(-hgt / (air.height * 0.35));
  return density * (0.15 + 0.85 * lightAt(air, mu)) * (0.55 + 0.45 * air.thick) * RIM_MOST;
}
function rim(pixels: Uint32Array, i: number, air: Air, mu: number, hgt: number, bayer: number, black: number): void {
  const k = rimK(air, mu, hgt);
  if (k <= 0.03) return;
  const c = airAt(air, mu);
  if (k > 0.66) pixels[i] = c;
  else if (k > 0.36) pixels[i] = mix(black, c, 0.62);
  else if (k > bayer * 0.36) pixels[i] = mix(black, c, 0.34);
}
/**
 * GRAND part 6: the lit edge, `out` cells off the edge of a world with air: in its sky's own colour, a whole line and a
 * dithered one outside it by day, a faint dithered one by night.
 */
function edgeInk(pixels: Uint32Array, i: number, air: Air, mu: number, out: number, bayer: number, black: number, white: number): void {
  const lit = lightAt(air, mu);
  const c = air.sky[airBin(mu > 0.2 ? mu : 0.2)];
  // (How near the sun's side of the edge it is: there it is nearly white, and three cells deep.)
  const sunward = mu <= 0 ? 0 : mu >= 0.8 ? 1 : mu / 0.8;
  if (out < 1) {
    if (lit > 0.5 * bayer + 0.1) pixels[i] = mix(c, white, 0.2 + 0.2 * ((sunward * 3 + bayer) | 0));
    else if (bayer < 0.5) pixels[i] = mix(black, c, 0.3);
  } else if (out < 2) {
    if (lit * (0.45 + 0.75 * sunward) > bayer) pixels[i] = mix(black, c, 0.5 + 0.35 * sunward);
  } else if (lit * (0.9 * sunward - 0.1) > bayer) pixels[i] = mix(black, c, 0.4);
}

/** `hue`, made as bright as `ink` is. */
function asBright(hue: number, ink: number): number {
  const light = (c: number): number => 0.3 * (c & 255) + 0.59 * ((c >>> 8) & 255) + 0.11 * ((c >>> 16) & 255);
  const k = light(ink) / Math.max(1, light(hue));
  return pixel(Math.min(255, (hue & 255) * k) | 0, Math.min(255, ((hue >>> 8) & 255) * k) | 0, Math.min(255, ((hue >>> 16) & 255) * k) | 0);
}

/** Under this much of the sky, the climate grid's cloud thins out to none. */
const CLOUD_OUT = 0.15;
/** CLIMATE FIRST: how far the map bends where the grid is read under the winds' law (cells; belts stay belts); from what cover on the sky shuts, and how fast. */
const BENDS = 1.6;
const SHUTS = 0.76;
const SHUT_BY = 3;
/** ...and how ragged its fine shapes make a cloud's edge (as without the winds). Its crumbs and torn ends are what makes a cloud one: made smooth it was a slab. */
const RAGGED = 0.3;
/**
 * ...and BROKEN CLOUD: where the air holds much water the great fronts don't run together (a sky keeps its gaps, `../climate.ts` `FILLS`), but between them stand small ones, in fields, torn, and thin veils: more of the sky is cloud, and it has as much edge for it
 * as before. `from`, `full`: of the weather's cover; `level`, `more`: how high the map must stand for one, and how much less where there is much water; `small`: how many times smaller than the fronts; `thick`: how soon thin is thick.
 */
export const BROKEN = { from: 0.38, full: 0.7, level: 0.82, more: 0.34, small: 4, thick: 0.9 };
/** ...and where a sky is nearly shut its sheet is cut by lanes, thin and drawn out along the wind (where another part of the map goes through its middle): none is one smooth slab. A sky that is shut stays shut. */
const LANES = 0.45;
const LANE_WIDE = 0.06;
/** ...and a great storm: its open eye (of its width), how far its air is wound (radians, at the middle), its arms: how many, how tightly, how strong; and the wall round the eye. */
const EYE_OPEN = 0.075;
const WOUND = 3.4;
const ARMS_MANY = 3;
const ARMS_WIND = 5.6;
const ARMS = 0.78;
const WALL = 0.3;
/** (It lifts its own air, wherever it stands: the dry lane between two belts stops at its rim.) */
const LIFTS = 0.1;

/** The storm strength the last `cloudAt` found. */
const STORM = new Float64Array(3);

/**
 * How far into a cloud a point of the planet (its frame) is: above 0 cloud, below clear. The climate grid (rows north to south, columns round, turned so
 * its sun is over the lit side as cloudDisc turns it) made ragged by the world's detail map, drifting slowly.
 */
export function cloudAt(g: Weather, detail: Float32Array, x: number, y: number, z: number, sunLon: number, drift: number, whole = true): number {
  return cloudOver(g, detail, Math.asin(y < -1 ? -1 : y > 1 ? 1 : y), Math.atan2(z, x), sunLon, drift, whole);
}
/** ...by its latitude and longitude. */
function cloudOver(g: Weather, detail: Float32Array, lat: number, lon: number, sunLon: number, drift: number, whole: boolean): number {
  const winds = detail[DETAIL_W * DETAIL_H] === 1;
  // (CLIMATE FIRST, its one great storm: the air round its middle has been wound up, the more the nearer.)
  let more = 0;
  if (g.eye !== undefined) {
    const e = g.eye;
    const up = lat - e.north;
    if (up < e.wide && up > -e.wide) {
      let across = lon - sunLon + g.sunAt - e.lon;
      across = (across - Math.round(across / (Math.PI * 2)) * Math.PI * 2) * Math.cos(e.north);
      const far = Math.sqrt(up * up + across * across) / e.wide;
      if (far < 1) {
        if (far < EYE_OPEN) return -1.5;
        const by = 1 - far;
        const wound = e.way * WOUND * by * by;
        const [cs, sn] = [Math.cos(wound), Math.sin(wound)];
        lat = e.north + up * cs - across * sn;
        lon += (up * sn + across * cs - across) / Math.cos(e.north);
        // (ONE EYE: round it the cloud is whole, or the wound noise's own gaps stood there like a second one; from a third of its width outward lanes open between its arms, clear from half of it; their ends the noise frays.)
        const arms = ARMS_MANY + (Math.floor(e.wide * 1000) & 1);
        const body = far < 0.38 ? 1 - far / 0.38 : 0;
        const open = Math.min(1, Math.max(0, (far - 0.22) / 0.22)) * Math.min(1, by * 4);
        more = ARMS * open * (Math.cos(arms * Math.atan2(up, across) + e.way * ARMS_WIND * Math.log(far)) - 0.1) + (WALL + 0.6) * Math.sqrt(body) + LIFTS * Math.min(1, by * 2.5);
      }
    }
  }
  // The detail map, read first: it also bends where the grid is read (by up to about two of its cells), so the grid's rows
  // and columns never show as straight edges close up.
  const u = ((lon + Math.PI) / (Math.PI * 2) + drift) * DETAIL_W;
  const vv = ((Math.PI / 2 - lat) / Math.PI) * DETAIL_H;
  STORM[1] = u;
  STORM[2] = vv;
  const coarse = detailRead(detail, u, vv);
  const bend = detailRead(detail, u + DETAIL_W / 2, DETAIL_H - 1 - vv);
  let row = (Math.PI / 2 - lat) * (g.rows / Math.PI) - 0.5 + ((coarse < 1 ? coarse : 1) - 0.5) * (winds ? BENDS : 4);
  row = row < 0 ? 0 : row > g.rows - 1 ? g.rows - 1 : row;
  let col = (lon - sunLon + g.sunAt) * (g.cols / (Math.PI * 2)) - 0.5 + ((bend < 1 ? bend : 1) - 0.5) * (winds ? BENDS : 4);
  col -= Math.floor(col / g.cols) * g.cols;
  if (col >= g.cols) col = 0;
  const r0 = row | 0;
  const r1 = r0 + 1 < g.rows ? r0 + 1 : r0;
  const c0 = col | 0;
  const c1 = c0 + 1 < g.cols ? c0 + 1 : 0;
  const fr = row - r0;
  const fc = col - c0;
  const cl = g.cloud;
  const st = g.storm;
  const cover = (cl[r0 * g.cols + c0] * (1 - fc) + cl[r0 * g.cols + c1] * fc) * (1 - fr) + (cl[r1 * g.cols + c0] * (1 - fc) + cl[r1 * g.cols + c1] * fc) * fr;
  STORM[0] = (st[r0 * g.cols + c0] * (1 - fc) + st[r0 * g.cols + c1] * fc) * (1 - fr) + (st[r1 * g.cols + c0] * (1 - fc) + st[r1 * g.cols + c1] * fc) * fr;
  if (cover <= 0.02 && !(winds && coarse > 1.2)) return -1.5;
  // (Little by little less of it as the grid's cloud runs out: cut off where it ends, a cloud had the grid's own straight
  // sides and square corners.)
  const out = cover < CLOUD_OUT ? 1 - cover / CLOUD_OUT : 0;
  // The grid says how much of the sky is cloud; the detail map says where: cloud wherever the map stands above the level
  // that leaves that share clear (so the shapes are the map's own, crisp-edged swirls, never a blurred grid square).
  let d = whole ? coarse + (detailRead(detail, u * 4 + 137, mirror(vv * 4)) - 0.5) * (winds ? RAGGED : 0.3) : coarse;
  // (CLIMATE FIRST: a sky wholly under cloud is shut. Left at the old level it stood open wherever the map was under some 0.36.)
  if (winds) {
    d += more + (cover > SHUTS ? (cover - SHUTS) * SHUT_BY : 0);
    const lane = Math.abs(bend - 0.5) / LANE_WIDE;
    if (lane < 1 && cover > 0.35 && cover < 0.95 && more === 0) d -= LANES * (1 - lane) * Math.min(1, (cover - 0.35) * 5, (0.95 - cover) * 10);
  }
  d -= 0.72 - 0.42 * cover * 0.85;
  // (Not in a great storm, whose air is all its own.)
  if (winds && more === 0 && cover > BROKEN.from && d < BROKEN.thick) {
    const t = Math.min(1, (cover - BROKEN.from) / (BROKEN.full - BROKEN.from));
    const one = detailRead(detail, u * BROKEN.small + 61, mirror(vv * BROKEN.small));
    const broken = ((one < 1 ? one : 1) - BROKEN.level + BROKEN.more * t * t * (3 - 2 * t)) * BROKEN.thick;
    if (broken > d) d = broken;
  }
  return d - out * out * 1.4;
}

/**
 * T7 CLOUDS: how far into the deck overhead (as cloudAt) the unit ray (dx, dy, dz) from the camera (CE, `D` from the
 * planet's middle) goes: where it leaves the deck's shell, the planet's own clouds with finer shapes, less of them far off.
 */
function deckAt(g: Weather, detail: Float32Array, dx: number, dy: number, dz: number, D: number, sunLon: number, drift: number): number {
  const b = CE[0] * dx + CE[1] * dy + CE[2] * dz;
  const t = Math.sqrt(b * b - D * D + (1 + DECK) * (1 + DECK)) - b;
  const k = 1 / (1 + DECK);
  const x = (CE[0] + dx * t) * k;
  const y = (CE[1] + dy * t) * k;
  const z = (CE[2] + dz * t) * k;
  const qx = M[0] * x + M[1] * y + M[2] * z;
  const qy = M[3] * x + M[4] * y + M[5] * z;
  const qz = M[6] * x + M[7] * y + M[8] * z;
  const c = cloudAt(g, detail, qx, qy, qz, sunLon, drift);
  // (Too far from any cloud for the fine detail to make one.)
  const worn = t < 0.03 ? 0 : t > 0.1 ? DECK_WORN : ((t - 0.03) / 0.07) * DECK_WORN;
  if (c <= -0.24 - worn * 0.7) return c;
  const u = STORM[1];
  const vv = STORM[2];
  const fine = detailRead(detail, u * DECK_FINE + 57, mirror(vv * DECK_FINE)) - 0.5;
  const finer = t < 0.06 ? detailRead(detail, u * DECK_FINER + 211, mirror(vv * DECK_FINER)) - 0.5 : 0;
  // (Far off the deck's edge is seen along it, squeezed into a line: it is worn raggeder the further it is.)
  const rag = worn > 0 ? (detailRead(detail, u * DECK_FINER + 83, mirror(vv * DECK_FINER)) - 0.5) * worn * 0.7 : 0;
  return c + fine * (0.32 + worn) + rag + finer * 0.16 * (1 - t / 0.06);
}

/** T7 CLOUDS: the samples that took no deck of their own (DECK_BETWEEN): the middle of the two beside them (or above and below). */
function deckBetween(GW: number, GH: number): void {
  for (let odd = 0; odd < 2; odd += 1) for (let gj = odd; gj < GH; gj += 2) deckBetweenRow(GW, GH, gj, odd);
}
function deckBetweenRow(GW: number, GH: number, gj: number, odd: number): void {
  const step = odd === 0 ? 1 : GW;
  for (let gi = odd === 0 ? 1 : 0; gi < GW; gi += 2 - odd) {
    const s = gj * GW + gi;
    if (sDeck[s] !== DECK_BETWEEN) continue;
    const a = sDeck[s - step];
    const b = (odd === 0 ? gi + 1 < GW : gj + 1 < GH) ? sDeck[s + step] : NO_DECK;
    const hasA = a > DECK_BETWEEN;
    const hasB = b > DECK_BETWEEN;
    sDeck[s] = hasA ? (hasB ? (a + b) * 0.5 : a) : hasB ? b : -1;
  }
}

/** A value folded back and forth over the detail map's rows (so a finer read of it has no seam at the poles). */
const mirror = (v: number): number => {
  const m = v - Math.floor(v / (2 * DETAIL_H)) * 2 * DETAIL_H;
  return m < DETAIL_H ? m : 2 * DETAIL_H - m;
};

/** The detail map read smoothly (bilinear, round in u, clamped in v). */
function detailRead(detail: Float32Array, u: number, v: number): number {
  u -= 0.5;
  v -= 0.5;
  if (u < 0) u -= Math.floor(u / DETAIL_W) * DETAIL_W;
  v = v < 0 ? 0 : v > DETAIL_H - 1 ? DETAIL_H - 1 : v;
  // (Exact, and no division: the map is a whole halving wide.)
  const down = Math.floor(u);
  const i0 = down & (DETAIL_W - 1);
  const j0 = v | 0;
  const i1 = (i0 + 1) & (DETAIL_W - 1);
  const j1 = j0 + 1 < DETAIL_H ? j0 + 1 : j0;
  const fu = u - down;
  const fv = v - j0;
  return (detail[j0 * DETAIL_W + i0] * (1 - fu) + detail[j0 * DETAIL_W + i1] * fu) * (1 - fv) + (detail[j1 * DETAIL_W + i0] * (1 - fu) + detail[j1 * DETAIL_W + i1] * fu) * fv;
}
