/* OMEGA, A NEW SKY: makes a state (`newStars`), ages its suns, and loads and keeps which systems have been found. (Cut from `sim.ts`, 2026-12-22; which file for what: docs/omega-files.md.) */
import { allOf, type Steps } from '../shared/slices';
import { ownSystems } from './loose';
import { type AtlasStore, atlasStore } from './atlas';
import { makeWeather } from './climate';
import { newCare } from './grand';
import { makeTerrainState } from './terrain';
import { newMoments } from './moments';
import { newEye } from './zoomfx';
import { FARSKY, makeSky } from './starsky';
import { newGovernor } from './skydial';
import { makeStorms } from './storms';
import { type Hole, MOST_SYSTEMS, type StarSystem, aimCamera, makeHoles, makeUniverse, newCamera, seeded } from './universe';
import { DWARF, WHOLE, newSandbox } from './powers';
import { AGE_COOL, livedBy } from './sun-now';
import { DUST_BOX, MOST_DUST, MOST_PICKED, MOST_STARS, type StarState, type StarWorld } from './state';

/** The one universe, made once for the page and shared by every state (it never changes; only the time does). */
let universe: StarSystem[] | null = null;
const theUniverse = () => (universe ??= makeUniverse());
let holesOut: Hole[] | null = null;
const theHoles = () => (holesOut ??= makeHoles(theUniverse()));

/** The far stars' ways and tones, and where the dust begins: the same in every sky, so dealt once (NO HITCH: 5 ms of every way in; and `in-view.ts` keeps their lumps by them). Never written to. */
let far: { stars: Float32Array; starTone: Float32Array; dust: Float32Array } | null = null;
const theFar = (): NonNullable<typeof far> => far ?? allOf(farSteps());
/** The same a few hundred at a time, ahead of the first sky (NO HITCH). */
export function* farSteps(): Steps<NonNullable<typeof far>> {
  if (far !== null) return far;
  const random = seeded(77);
  const stars = new Float32Array(MOST_STARS * 3);
  const starTone = new Float32Array(MOST_STARS);
  for (let n = 0; n < MOST_STARS; n += 1) {
    const z = random() * 2 - 1;
    const turn = random() * Math.PI * 2;
    const r = Math.sqrt(1 - z * z);
    stars[n * 3] = r * Math.cos(turn);
    stars[n * 3 + 1] = z;
    stars[n * 3 + 2] = r * Math.sin(turn);
    starTone[n] = random();
    if (n % 2000 === 1999) yield;
  }
  yield;
  return (far ??= { stars, starTone, dust: new Float32Array(MOST_DUST * 3).map(() => (random() - 0.5) * DUST_BOX) });
}

export function newStars(w: number, h: number, world: StarWorld = {}): StarState {
  const own = world.systems !== undefined;
  if (own && world.systems!.length > MOST_SYSTEMS) throw new Error(`a galaxy of ${world.systems!.length} systems: at most ${MOST_SYSTEMS}`);
  const now = world.now ?? 0;
  const { stars, starTone, dust } = theFar();
  const holes = world.holes ?? (own ? makeHoles(world.systems!) : theHoles());
  const span = world.span !== undefined && Number.isFinite(world.span) && world.span > 0 ? world.span : 1;
  const state: StarState = {
    w,
    h,
    systems: own ? world.systems! : theUniverse(),
    holes,
    camera: newCamera(),
    t: now,
    simT: now,
    hear: { wind: 0, storm: 0, flashes: 0, close: 0, slot: -1, slotLit: 0, air: 0, space: { wash: 0, hiss: 0, shimmer: 0 }, spaceAt: null },
    heard: { near: 0, wind: 0, storm: 0, slot: -1, lit: 0, loud: 0, far: 1 },
    span,
    heartLight: 0,
    care: newCare(),
    dots: null,
    heartKnot: 0,
    portrait: world.portrait ?? null,
    outer: { p: 0, from: 0, visit: null, side: -1, sun: { x: 0, y: 0, z: 0 } },
    along: 0.6,
    gaze: 0,
    hyper: 0,
    stars,
    starTone,
    sky: world.portrait?.skyField !== undefined ? makeSky(7, stars, FARSKY.stars) : null,
    dial: -1,
    gov: newGovernor(),
    lastX: new Float32Array(MOST_SYSTEMS).fill(Number.NaN),
    lastY: new Float32Array(MOST_SYSTEMS).fill(Number.NaN),
    systemsInView: 0,
    bodiesInView: 0,
    rushing: false,
    velocity: 0,
    flyBy: -1,
    flySide: { x: 0, y: 0, z: 0 },
    flyLast: -1,
    flyRest: 0,
    dust: dust.slice(),
    dustX: new Float32Array(MOST_DUST).fill(Number.NaN),
    dustY: new Float32Array(MOST_DUST).fill(Number.NaN),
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
    pickX: new Float32Array(MOST_PICKED).fill(Number.NaN),
    pickY: new Float32Array(MOST_PICKED).fill(Number.NaN),
    pickR: new Float32Array(MOST_PICKED),
    sunR: 0,
    drawnSize: 1,
    gear: new Float32Array(MOST_SYSTEMS).fill(Number.NaN),
    moonGear: new Float32Array(MOST_SYSTEMS * 16).fill(Number.NaN),
    aim: { x: Number.NaN, y: 0, r: 0 },
    sb: newSandbox(span),
    clock: 0,
    ease: 0.5,
    // (What keeps its own pace, the twinkle and the like, still begins at nought.)
    heldT: 0 - now,
    heldClock: 0 - now,
    heldAir: 0 - now,
    weather: makeWeather(),
    storms: makeStorms(),
    wheelOut: -1,
    moments: newMoments(),
    atlas: new Uint8Array(MOST_SYSTEMS),
    atlasKeeper: world.atlas !== undefined ? world.atlas : own ? null : 'shared',
    age: undefined,
    holesBorn: holes,
    agedDwarf: new Uint8Array(MOST_SYSTEMS),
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
    eye: newEye(),
    stageShown: new Float32Array(MOST_SYSTEMS).fill(Number.NaN),
    stageAt: Number.NaN,
    terrain: makeTerrainState(),
  };
  // (SOFT LANDING: said once to be any number, as terrain/globe.ts `loosen` does. Begun as a whole 1 it became a fraction as the ground's camera took
  // over, and the engine threw away the quick code of all that reads the sky's state, some thirty functions, in the middle of a fall.)
  state.ease = 1;
  placeCamera(state);
  loadAtlas(state);
  if (world.age !== undefined) ageStars(state, world.age);
  // (Its systems may have been another galaxy's, with one off its rails.)
  ownSystems(state);
  return state;
}

/** The loop the camera drifts round: a wandering ring through the cloud, rising and dipping (times the galaxy's `span`). */
export const LOOP = 240;

/** Where the camera is for how far along its loop it has drifted, looking along the way it goes (turned by SPIN). */
export function placeCamera(state: StarState): void {
  const { camera, along, span } = state;
  const ring = span * (LOOP + 70 * Math.sin(along * 0.6));
  camera.x = ring * Math.cos(along);
  camera.z = ring * Math.sin(along);
  camera.y = span * 18 * Math.sin(along * 1.7);
  // The way it goes, a little ahead.
  const ahead = along + 0.02;
  const ringAhead = span * (LOOP + 70 * Math.sin(ahead * 0.6));
  const tx = ringAhead * Math.cos(ahead) - camera.x;
  const tz = ringAhead * Math.sin(ahead) - camera.z;
  camera.yaw = Math.atan2(tx, tz) + 0.35 + state.gaze;
  camera.pitch = -0.1 + 0.08 * Math.sin(along * 0.9) + state.tilt;
  camera.focal = Math.max(state.w, state.h) * 0.55;
  aimCamera(camera);
}

/** Sets off for a system (and, from inside one, a planet of it or its sun), from wherever the camera is now. */
/**
 * AGE (R3): at age 1, a sun's heat is this much cooler (so in the 'sky' colours it is drawn redder: SUN_HEAT runs from
 * salmon up to light blue), this share of the suns are DWARF, and the holes this much larger (2.5 times). First picks:
 * OMEGA tunes them.
 */
export { AGE_COOL };
export const AGE_DWARFS = 0.15;
export const AGE_HOLES = 1.5;
/**
 * THE LONG RED GLOW: a galaxy ages while you are in it, and a hole that changes size has its streams worked out again (a quarter of a
 * millisecond each, 30 holes at once a dropped picture). So the heart grows with every step of age and each of the others through this
 * many sizes, at ages of its own: a few at a time, the same for everyone.
 */
const HOLE_SIZES = 25;
const holeAge = (a: number, k: number, giant: boolean): number => (giant || a <= 0 || a >= 1 ? a : Math.max(0, (Math.floor(a * HOLE_SIZES + ageDraw(k)) - ageDraw(k)) / HOLE_SIZES));

/** A sun's own fixed draw for ageing, 0..1: the same every time for the same system, so an older age only adds dwarfs. */
export const ageDraw = (k: number): number => {
  let x = Math.imul(k + 1, 0x9e3779b1) ^ 0x5bd1e995;
  x = Math.imul(x ^ (x >>> 15), 0x85ebca6b);
  x ^= x >>> 13;
  return (x >>> 0) / 4294967296;
};

/**
 * Sets this state's age (R3; clamped to 0..1; undefined: as STARFIELDPLUS has always been). A share of its living suns
 * become DWARF (the same ones each time; a younger age gives back only those its age made), and its holes are copies of
 * the born ones, larger. The suns' colour reads `state.age` when drawn. CLEAR (POWERS) keeps the age.
 */
export function ageStars(state: StarState, age: number | undefined): void {
  const a = age === undefined || !Number.isFinite(age) ? undefined : Math.min(1, Math.max(0, age));
  state.age = a;
  const share = (a ?? 0) * AGE_DWARFS;
  const how = state.sb.how;
  const count = livedBy(state) !== null ? 0 : Math.min(state.systems.length, MOST_SYSTEMS);
  for (let k = 0; k < count; k += 1) {
    const dwarf = ageDraw(k) < share;
    if (dwarf && how[k] === WHOLE) {
      how[k] = DWARF;
      state.agedDwarf[k] = 1;
    } else if (!dwarf && state.agedDwarf[k] === 1) {
      if (how[k] === DWARF) how[k] = WHOLE;
      state.agedDwarf[k] = 0;
    }
  }
  const was = state.holes;
  state.holes = (a ?? 0) === 0 ? state.holesBorn : state.holesBorn.map((hole, k) => {
    const r = hole.r * (1 + AGE_HOLES * holeAge(a as number, k, hole.giant === true));
    return was[k]?.r === r ? was[k] : { ...hole, r, born: hole.r };
  });
}

/** Where this state's atlas is kept now (R1): THE universe's shared store, its own, or none. */
const keeperOf = (state: StarState): AtlasStore | null => (state.atlasKeeper === 'shared' ? atlasStore.current : state.atlasKeeper);

/** The atlas as it was kept: those systems are marked (when it arrives, which may be a moment after the start). */
function loadAtlas(state: StarState): void {
  const store = keeperOf(state);
  if (store === null) return;
  state.atlasWait = 'waiting';
  store.load((list) => {
    const wait = state.atlasWait;
    state.atlasWait = 'none';
    if (wait === 'forgot') {
      keepAtlas(state, true);
      return;
    }
    for (const k of list) {
      if (Number.isInteger(k) && k >= 0 && k < MOST_SYSTEMS && state.atlas[k] === 0) {
        state.atlas[k] = 1;
        state.atlasCount += 1;
      }
    }
    if (wait === 'save') keepAtlas(state);
  });
}

/** Writes the atlas to where it is kept: onto what is there, or `over` it (FORGET ATLAS). */
export function keepAtlas(state: StarState, over = false): void {
  const store = keeperOf(state);
  if (store === null) return;
  if (state.atlasWait !== 'none') {
    if (state.atlasWait === 'waiting') state.atlasWait = 'save';
    return;
  }
  const list: number[] = [];
  for (let k = 0; k < MOST_SYSTEMS; k += 1) if (state.atlas[k] === 1) list.push(k);
  store.save(list, over);
}
