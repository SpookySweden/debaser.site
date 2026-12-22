import { dye, mix, pixel, wheel, type Box, type Engine, type EngineEnv, type Palette, type Reading, DYES } from '../engine';
import type { Values } from '../knobs';
import { line } from '../starfield/sim';
import { atlasStore, type AtlasStore } from './atlas';
import { FULL_LEVEL, loudness } from './music';
import { photographer } from './photo';
import { bandedDisc, BURN, cloudDisc, CLOSE, sunClose } from './closeup';
import type { TwoLight } from './closeup';
import { equatorOf, planetFrame, rollOf as poleRoll, turnBody } from './turns';
import { skyAir } from './edits';
import { BLOOM, bloomDraw, bloomKeep, bloomKeepNone, bloomStart, bloomSun } from './bloom';
import { sunBurn, sunEdge, type Cover } from './suns';
import { makeStorms, rideGround, rideOrbit, stepStorms, stormAct, stormAir, stormRings, stormUnder, type Storms } from './storms';
import { conditionsOf, makeWeather, ready, ruleGrid, stepWeather, LAT, LON, STEPS_A_FRAME_OMEGA, WEATHER, type Climate, type Weather } from './climate';
import { bodyColours, bodyCount, closeShare, drawBody, farHue, GAS_TONES, grainHue, grainWhite, QUIET_LIGHT, quietSuns } from './body';
import { drawGalaxy, glowColours } from './galaxy';
import { dataMoonsOf, railsOf, GLINT_LIGHT, LAYERS, RING_LIGHT } from './layers';
import { AIR, AIR_RUNGS, AIR_SHARE_LEAST, TILT, airDistance, airSky, dayOf, descentOf } from './air';
import { bendRim, bendSky, BIGGEST_DISC, LENS, lensReach, rimReach } from './lensing';
import { drawHeart, HEART_LEAST, HEART_MOST, HEART_REACH } from './heart';
import { drawJets } from './jets';
import { arc, ARRIVE_AT, bendPoint, GRAND_PLANE, drawnOut, drawGrand, GRAND, grand, grandRadius, grandReach, HEART_STEP_TO, HEART_WHEEL, imageOf, NEAREST_AT, CARE, careAfter, newCare, radiiOff, setGrand, skyFrom, skyX, skyY, skyZ, spot as bent, sunk, twinOf, type Care } from './grand';
import { skyLights, skyHear, SKY, type Heard } from './sky';
import { groundView, nightTexture, GROUND, GROUND_FROM } from './ground';
import { anomalyGround, cloudTops, deckEase, deckOf, ringNear, ringside, GAS_DECK, NO_DECK, type Ringside } from './giants';
import {
  CAMERA_FROM,
  awayOf,
  cameraBasis,
  cameraClimb,
  cameraDrag,
  cameraFromOrbit,
  cameraGrab,
  cameraLetGo,
  cameraPan,
  cameraStep,
  cameraTurn,
  cameraWheel,
  makeTerrainState,
  terrainDraw,
  timeEase,
  terrainWorld,
  worldBasis,
  TERRAIN,
  type CameraBasis,
  type TerrainCamera,
  type TerrainState,
} from './terrain';
import { aimOf, emberOf, EMBERS, FAR_DIM, farEnd, GAS_DYE, GAS_GATHER, GAS_HEART, gasOnly, grainCount, GRAIN_AGE, knotOf, litShare, MOST_GRAINS, outwards, pitchOf, reachRatio, RISE_FROM, roadPitch, rollCamera, rollOf, settled, systemLeast, waveOf, type Portrait } from './portrait';
import { cloudLightAt, cloudsAt, drawClouds, drawWisps, wispInk, type Cloud } from './nebulae';
import { makeWisps, nearGas, stepWisps, WISPS, type Wisps } from './wisps';
import { gulfOf as unlitGulf, heatOf, newUnlitGas, rippleOf as wellRipple, ringOf, speedAt, stepUnlit, UNLIT, type UnlitGas } from './unlitgas';
import { HEARTGAS } from './heartgas';
import { newDeadSuns, withShells } from './deadshells';
import { easeLevels, placeLevelsOf, type PlaceLevels } from '../cyclical/placesound';
import { drawVeils, newVeils, stepVeils, type Hush as VeilHush } from './heartveil';
import { GASLIGHT, newNovas, shellsOf, startNova, stepNovas, type Shell } from './gaslight';
import { newWake, stepWake } from './gasflow';
import { drawMoments, newMoments, stepMoments, type Moments } from './moments';
import { drawAround, setSources } from './around';
import { expose, exposeBy, eyeEase, eyeStep, lightOfScreen, newEye, over, rippleDraw, rippleOf, rungOf, springStep, stageSize, type Eye, type Rungs } from './zoomfx';
import { trueInk } from './true-colour';
import { FARSKY, lightOf, makeSky, stepSky, throughOf, tintOf, type Sky } from './starsky';
import { twinkleOf as gasTwinkleOf } from './twinkle';
import { cloudsFactor, coreOf, easeDial, newGovernor, shedOf, starDepth, stepGovernor, wispPlaces, type Governor } from './skydial';
import { armReach, farCell, farFade, haloWeight, hideFar, newFarCells, orbitFade, showFar, signatureOf, sparkWeight, twinkleOf, ARM_FLOOR, ARM_LIGHT, HALO_LIGHT, NEAR_FAR, ORBIT_FADE, STAGE_FAR, STAGES, WHOLE_FROM } from './stages';
import { arcLight, beaconLight, behindOf, fallOf, glareFor, GLARE_CELLS, lightOfSun, moonHaloWeight, ownCrossFor, ownCrossWeight, sunTiers, wakeOf, worldTiers, BEACONS, DISC_FULL, WAKE_PEAK } from './beacons';
import { DIM_COST } from '../cyclical/two-suns';
import { kelvinOf } from '../cyclical/variety';
import type { Companion, VariedSystem } from '../cyclical/variety';
import { wildAt } from './mix';
import {
  aimCamera,
  makeHoles,
  makeUniverse,
  newCamera,
  placeOnOrbit,
  pointOnEllipse,
  project,
  seeded,
  NEAR_PLANE,
  MOST_HOLES,
  MOST_SYSTEMS,
  type Camera,
  type Hole,
  type Orbit,
  type Planet,
  type Projected,
  type StarSystem,
  type Vec,
} from './universe';
import { gearOf, GIANT_MOONS_ROLLS, MOONS_ROLLS, RATIOS, seen, SUN_ROLLS, sunRamp, type Hang, type Ratios } from './stretch';
import { GIANT_RADIUS, moonsOf, seenNear, SPHERE_SPAN, type Anchor } from './spheres';
import {
  addFree,
  clearSandbox,
  massOf,
  newSandbox,
  nova,
  novaFree,
  roundSpeed,
  stepSandbox,
  sunRadiusOf,
  underScreen,
  DWARF,
  GONE,
  HOLE,
  MOST_FREE_EVER,
  freeCap,
  MOST_SPARKS,
  PLANET,
  SUN,
  WHOLE,
  type Free,
  type Grab,
  type Sandbox,
} from './powers';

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

const num = (values: Values, key: string): number => values[key] as number;

/**
 * The far stars are scattered all round the sky, and about one in twelve is in view at a time: FAR STARS counts what you see
 * round you, so each one it asks for is this many round the whole sky (the old screensaver's 200 stars were all in view).
 */
const ALL_ROUND = 8;
/** How many far stars there can be, all round. */
export const MOST_STARS = 1200 * ALL_ROUND;
/** FAR STARS at this is the sky as the galaxy's field says (LIVING SKY part 3): less, fewer; more, more (until part 9 takes the knob away). */
const SKY_KNOB_ONE = 360;
/** How long a warp jump lasts, in seconds. */
export const HYPER_SECONDS = 2;
/** Farther than this nothing of the universe is drawn (the far stars are drawn at any distance: they have none). */
const FAR = 1100;
/** Most things one step can draw: every sun, planet and moon there is, and everything added. */
const MOST_DRAWN = 3200 + MOST_FREE_EVER;
/** The most planets a visit can pick from (PLANETS goes to 7). */
const MOST_PICKED = 12;

/**
 * C6 (OMEGA-STRUCTURE CROWD.md, R10; for CYCLICAL OMEGA's crowd): dots handed to a galaxy, drawn in among its bodies by
 * depth, one cell each (at most MOST_DOTS). The caller keeps the arrays and moves the dots; the first `count` are drawn.
 */
export type StarDots = {
  count: number;
  /** Where, in the galaxy's own places (a system's sun is at its x, y, z). */
  x: ArrayLike<number>;
  y: ArrayLike<number>;
  z: ArrayLike<number>;
  /** Which colour, 0 to 1, as a planet's `tone`. */
  tone: ArrayLike<number>;
  /** How bright, from 0 (not drawn) to 1. */
  light: ArrayLike<number>;
  /**
   * G1 THE STAR GULF: which system each dot is round (its index in the galaxy's systems), or -1 for none. With the gear on a
   * dot round a system moves with its sun (each system at today's size, STARS times as far apart); one round none is a point
   * of the galaxy, as far out as the rest. Left out: every dot round none.
   */
  system?: ArrayLike<number>;
};

export type StarState = {
  w: number;
  h: number;
  systems: StarSystem[];
  /** The black holes between the systems (step 2 of STARFIELDPLUS-3); BLACK HOLES shows the first so many. */
  holes: Hole[];
  camera: Camera;
  /** The universe's own time, in seconds: where every body is on its orbit (unless `simRate` is set: then `simT`). */
  t: number;
  /**
   * R7 (CYCLICAL OMEGA, SPEC-starfield-3): the sim's own rate, split from flight. Unset (the site's STARFIELDPLUS): the orbits
   * read `t`, which TIME stretches with the drift, exactly as before. Set: the orbits, rails, moons and thrown bodies run on
   * `simT`, which goes `simRate` seconds each sixtieth (0 holds them; BACKWARDS runs it back), while the camera's drift and the
   * twinkle keep `t`. Read it through `simTime`.
   */
  simRate?: number;
  /** The sim's own time when `simRate` is set (R7); unused while it is unset. */
  simT: number;
  /**
   * SKY SOUND (R1205-18): what the sky drawn last sounds like, written by `renderStars` each frame (0 to 1, zero out of a
   * planet's air): the `wind` and `storm` at your spot, the lightning `flashes` lit so far (counted once per slot), and how
   * close the last one was (`close`, 1 nearest). The meters carry it to the page while the knob is up. `heard` is the sky's
   * scratch for it. Nothing drawn reads either.
   */
  hear: { wind: number; storm: number; flashes: number; close: number; slot: number; slotLit: number; air: number; space: PlaceLevels; spaceAt: number | null };
  heard: Heard;
  /** How many times wider than THE universe's cloud this galaxy is (`StarWorld.span`; 1: THE universe). */
  span: number;
  /** HEART (R1207-02, for CYCLICAL OMEGA): the realm's pulse on this galaxy's giant hole, 0 to 1, set by the caller: its rim brightens with it. */
  heartLight: number;
  /** How much of a hole's detail this machine has time for (`CARE`, ./grand.ts). */
  care: Care;
  /** C6: dots handed to this galaxy by the caller, drawn in among its bodies (none: null). */
  dots: StarDots | null;
  /** HEART seen from outside its galaxy (OMEGA-STRUCTURE V5): the least its glow reaches, in cells, set by whatever draws the galaxy from there; 0, as it comes, is none. */
  heartKnot: number;
  /** R12 PORTRAIT (`./portrait.ts`): how this galaxy looks from outside (null: STARFIELDPLUS's own sky, which has no outside). */
  portrait: Portrait | null;
  /** OMEGA's road (`cyclical/road.ts`): the camera turned, once this has set it, to hold what is followed where it was pointed at. */
  turn?: (state: StarState) => void;
  /** OMEGA's road: a flight to a sun still playing, stopped where it is, on the road. */
  halt?: (state: StarState, visit: Visit, values: Values) => void;
  /** How far out the view is (`p`, 0 to 1), the visit it was worked out for and what it was when that began, the side of the disc it rises on (-1: above), and where the sun followed is. */
  outer: { p: number; from: number; visit: Visit | null; side: number; sun: Vec; slip?: number };
  /** How far along its slow loop the camera has drifted, and how far its gaze has turned (SPIN). */
  along: number;
  gaze: number;
  /** Seconds of warp jump left. */
  hyper: number;
  /** The far stars: a direction each (unit), a colour and a flicker of its own. */
  stars: Float32Array;
  starTone: Float32Array;
  /** LIVING SKY part 3 (`./starsky.ts`): which far stars are lit where the camera is, in a galaxy that has a field (null: the FAR STARS knob counts them). */
  sky: Sky | null;
  /** LIVING SKY part 9 (`./skydial.ts`): the SKY dial as eased on the screen (-1: not yet), and the governor that sheds when a picture runs long. */
  dial: number;
  gov: Governor;
  /** Each sun's place on the screen last step (NaN when it was not on it), for the streaks of a warp jump. */
  lastX: Float32Array;
  lastY: Float32Array;
  /** What is in view, for the window's strips. */
  systemsInView: number;
  bodiesInView: number;
  /**
   * RUSH (step 2): flying, not drifting. The camera's own place and heading while rushing, and how fast it goes now (units a
   * second, eased toward what SPEED asks: the build-up and the slow-down). `rushing` is whether the last step was RUSH, so the
   * flight picks up from wherever the drift left the camera.
   */
  rushing: boolean;
  velocity: number;
  /**
   * FLY-BYS (STARFIELDPLUS-3 step 3): the system a rush leans toward and passes beside (-1: none), the way from the flight's line
   * out to it when it was chosen (a unit vector; the flight passes on the near side), the last one passed (not chosen again straight away), and seconds of cruise before the next.
   */
  flyBy: number;
  flySide: Vec;
  flyLast: number;
  flyRest: number;
  /** The near dust: places in a box round the camera (wrapped as it flies), and where each was on the screen last step. */
  dust: Float32Array;
  dustX: Float32Array;
  dustY: Float32Array;
  /** Where the camera was last step, to tell a speck that wrapped round the box (no streak) from one that flew past. */
  lastCamera: Vec;
  /**
   * G1 THE STAR GULF: whose ruler the camera's numbers are in (`of`: a system's, -1: the galaxy's) and at what STARS (`g`). In a
   * visit (OMEGA, the gear on) they are the followed system's, the rest of the galaxy `g` times as far (`syncRuler`). `ox`..:
   * the repeat the visit took that sun at (RUSH), so the ruler's middle is where it was entered. `attend`: the system whose
   * ruler is wanted with no visit (-1: none), for close work held on a system from outside (`attendTo`).
   */
  ruler: { of: number; g: number; ox: number; oy: number; oz: number; attend: number };
  /** FIND (step 3): the system the camera has flown to and orbits (null: out in the open), and the ones a tour has seen. */
  visit: Visit | null;
  visited: number[];
  /** Where a drag on the bare desk was last step (null: nobody holding it). */
  dragX: number | null;
  dragY: number | null;
  /**
   * A plain press on the bare desk, waiting to be told from a drag (R1130-41; Luke, 2026-11-30: "make panning around and
   * zooming on planets and following them the default mode"): let go where it was pressed it is a click (follow what is under
   * it), moved further it was a drag (the view pans). Null: none waiting.
   */
  pending: { x: number; y: number; moved: number } | null;
  /** Out in the open in DRIFT, how far a drag has tipped the view up or down (0: as the drift has it). */
  tilt: number;
  /** After WIDE in DRIFT: seconds of the flight back to the drift's loop left, and where it set off from. */
  back: number;
  backFrom: Pose;
  /** In a visit, where its planets and its sun were drawn and how big, so a press can pick one. */
  pickX: Float32Array;
  pickY: Float32Array;
  pickR: Float32Array;
  sunR: number;
  /** SIZE as the last picture drew it (`0.5 + 0.5 * size`): the sizes `seen` reads (stretch.ts). */
  drawnSize: number;
  /** SECTION 24: each system's gear (how wide its orbits are drawn, 1 to the true SUN as you roll in) and each world's moon gear (`k * 16 + p`) as the last picture worked them out; NaN: not yet, the true width. */
  gear: Float32Array;
  moonGear: Float32Array;
  /** Where on the screen a visit is shown and how much room it has, gliding after the bare patch of desk as windows move. */
  aim: { x: number; y: number; r: number };
  /** POWERS (step 4): what has been done to the universe (`./powers.ts`), and a clock that always runs forward (for what pulses). */
  sb: Sandbox;
  clock: number;
  /**
   * OMEGA: how slow time runs near the ground (TERRAIN's `timeEase`; 1 everywhere else), and what it has held back so far:
   * of `t` (which the twinkle and the sway go on by, so they never slow) and of `clock` (which turns the planets, their weather
   * with them). All three stay as they begin in STARFIELDPLUS.
   */
  ease: number;
  heldT: number;
  heldClock: number;
  /** CLIMATE AND WEATHER (DESCENT push 5, `./climate.ts`): the visited system's climate grids. */
  weather: Weather;
  /** STORMS YOU CAN FOLLOW (R1205-20, `./storms.ts`): the followed planet's storms, and the one ridden. OMEGA's galaxies only (`features.omega`): STARFIELDPLUS's stay empty. */
  storms: Storms;
  /** The clock at the last roll of the wheel outward (R1130-41: a flick stops at the far zoom). */
  wheelOut: number;
  /** OMEGA: rolls out in a row at a far zoom, each a notch apart (not a flick's burst): the second steps out from there. */
  wheelSteady?: number;
  /** MOMENTS (STARFIELDPLUS-2 step 2, `./moments.ts`): shooting stars, showers, comets, far stars flaring. */
  moments: Moments;
  /** DISCOVERY (STARFIELDPLUS-2 step 4, `./atlas.ts`): 1 for every system ever visited (kept in this browser), how many, and the one found just now (-1: none). */
  atlas: Uint8Array;
  /**
   * Where this state's atlas is kept (SPEC-starfield-3 R1): 'shared', THE universe's own (`atlasStore.current`, read when
   * used, as always); a store of its own; or null, kept nowhere (a galaxy of its own, unless it is given one).
   */
  atlasKeeper: AtlasStore | null | 'shared';
  /**
   * AGE (SPEC-starfield-3 R3, for CYCLICAL OMEGA's phase): how far through its life this galaxy is, 0 young ... 1 spent;
   * undefined, as STARFIELDPLUS has always been. Set by `ageStars`: its suns redder, a share of them DWARF, its holes larger.
   */
  age: number | undefined;
  /** R3: the holes as this galaxy was born (aged holes are copies of these; these, and THE holes, never change). */
  holesBorn: Hole[];
  /** R3: 1 for each sun its age made a DWARF (a younger age gives back only these, never one POWERS made). */
  agedDwarf: Uint8Array;
  /**
   * What this state has switched on beyond STARFIELDPLUS (2026-12-06: STARFIELDPLUS is frozen as tag `starfieldplus-1`;
   * every addition reaches CYCLICAL OMEGA, STARFIELDPLUS-2, through these). All false unless `newStars` is given them;
   * may be switched while running.
   */
  features: { terrain: boolean; skySound: boolean; omega: boolean };
  atlasCount: number;
  newFind: number;
  /** MUSIC (STARFIELDPLUS-2 step 6, `./music.ts`): how swelled the sky is by what plays, 0 to 1, eased, times the knob. */
  breath: number;
  swell: number;
  /** Until the kept atlas has arrived nothing is written (a save then would wipe it); 'save' writes once it arrives, 'forgot' throws it away (FORGET ATLAS came first). */
  atlasWait: 'none' | 'waiting' | 'save' | 'forgot';
  /**
   * AFTERGLOW (STARFIELDPLUS-3 step 5): the last drawing as it was shown, glow and all, and the clock when it was drawn (null:
   * none kept); and the one before it, of an earlier instant, which a drawing again of the same instant is laid on.
   */
  glow: Float32Array | Uint32Array | null;
  glowAt: number;
  glowBase: Float32Array | Uint32Array | null;
  glowBaseAt: number;
  /** RIPPLE and EYE ADJUSTING (R1201-40 push 4, `./zoomfx.ts`): each sun's and planet's rung and its ripple; the exposure. */
  rungs: Rungs;
  eye: Eye;
  /** The far stages' RIPPLE: each system's size on screen as its stage shows it (catching up from the middle out), and when. */
  stageShown: Float32Array;
  stageAt: number;
  /**
   * TERRAIN (R1206-09, hook H1; SPEC-starfield-terrain.md): the terrain's own per-view state (its tile cache, air table and
   * worlds made), built once and read only while `TERRAIN.on`.
   */
  terrain: TerrainState;
};

/** How much near dust there can be (DUST at 100), all round: about one speck in thirteen is in view. */
export const MOST_DUST = 3000;
/** The box of dust round the camera: this wide each way. */
const DUST_BOX = 46;
/** In RUSH the cosmos has no end: the universe repeats every this far across, and every `REPEAT_UP` up and down. */
export const REPEAT = 900;
const REPEAT_UP = 300;
/** The fastest RUSH, in units a second (a system every second or so). */
export const TOP_SPEED = 140;
/**
 * FLY-BYS: a system is chosen from FLY_NEAREST to FLY_RANGE units ahead, within FLY_CONE (the cosine of the widest angle off
 * the way the flight goes); the flight turns toward a point beside it at FLY_GAIN times the angle still to turn, at most
 * FLY_TURN radians a second (both times the knob), passes FLY_SIDE of its reach out to the side (at least FLY_MISS), eases by
 * up to FLY_EASE as it passes, and cruises FLY_REST seconds before choosing the next.
 */
const FLY_NEAREST = 25;
const FLY_RANGE = 420;
const FLY_CONE = Math.cos(0.7);
const FLY_GAIN = 3;
const FLY_TURN = 1.2;
const FLY_SIDE = 0.6;
const FLY_MISS = 6;
const FLY_EASE = 0.4;
const FLY_REST = 1;
/** Fly-bys look for systems no farther above or below than this: a third of `REPEAT_UP`, so it is always the same repeat. */
const FLY_UP = REPEAT_UP / 3;
/** DUST LIGHT 100: a sun lights the dust out to this many times its reach (half that at the default 50). */
const DUST_LIGHT_REACH = 3;

/** The one universe, made once for the page and shared by every state (it never changes; only the time does). */
let universe: StarSystem[] | null = null;
const theUniverse = () => (universe ??= makeUniverse());
let holesOut: Hole[] | null = null;
const theHoles = () => (holesOut ??= makeHoles(theUniverse()));

/**
 * A galaxy for a state of its own (SPEC-starfield-3 R1, for CYCLICAL OMEGA's dive): its systems (at most MOST_SYSTEMS: the
 * state's arrays are that long; made by `makeUniverse(seed)`, never pushed into THE universe), its holes (unset: made from
 * those systems by `makeHoles`), and where its atlas is kept (unset: nowhere, so another galaxy never marks THE universe's
 * finds; a store to keep one). Nothing given: THE universe, its holes and the browser's atlas, as STARFIELDPLUS has always had.
 */
/**
 * `span` (R1207-02, for CYCLICAL OMEGA's galaxies, eight times wider): how many times wider than THE universe's cloud this
 * galaxy is, 1 unless given (nothing, 0, less or not a number: 1). Every distance sized to the galaxy is that many times
 * longer: how far things are drawn (`FAR`) and the far stages run (`stages.ts`), how far a click reaches, the PULL-BACK's
 * end, the drift's loop, the nebulae, where a loose body is lost. Not a body's or a system's own size, not how fast the
 * drift or a flight goes, and nothing of RUSH (its cosmos repeats by a distance of its own).
 *
 * The additions a state may switch on (all off: STARFIELDPLUS as frozen). `terrain`: the planet followed, rocky with no bands,
 * drawn close up by TERRAIN (as `TERRAIN.on` does for every state). `skySound`: SKY SOUND's readings in the meters (R1205-18), while the state's `skysound` knob is up.
 * `omega`: the small ways a galaxy of CYCLICAL OMEGA's differs (how you get about in it); unset, it is one if it was given
 * an atlas of its own, as only OMEGA's are.
 */
export type StarFeatures = { terrain?: boolean; skySound?: boolean; omega?: boolean };

export type StarWorld = { systems?: StarSystem[]; holes?: Hole[]; atlas?: AtlasStore | null; age?: number; features?: StarFeatures; span?: number; portrait?: Portrait | null };

/**
 * THE DRIVE'S WINDOW (R1206-09 H2-H4). The local mock-data drive (`scripts/drive-starfieldplus.cjs`, TERRAIN ON OMEGA) leaves
 * `globalThis.__debaserDriveSeen` in the sky's thread, an object this module fills each step for a state with
 * `features.terrain` (how far the terrain camera is, the planet, whether it could take the planet): its only window into the
 * thread. Nothing shipped sets it, so on the served site it is absent and nothing changes.
 */
const DRIVE_SEEN = '__debaserDriveSeen';
const dayAt: Vec = { x: 0, y: 0, z: 0 };
const dayOrbit: Vec = { x: 0, y: 0, z: 0 };
function dayFrom(state: StarState, visit: Visit): number {
  const target = visitTarget(state, visit, dayAt);
  placeOnOrbit(state.systems[visit.system].planets[visit.planet], simTime(state), dayOrbit);
  const [cx, cy, cz] = [state.camera.x - target.x, state.camera.y - target.y, state.camera.z - target.z];
  const lc = Math.hypot(cx, cy, cz) || 1;
  const ls = Math.hypot(dayOrbit.x, dayOrbit.y, dayOrbit.z) || 1;
  return -(cx * dayOrbit.x + cy * dayOrbit.y + cz * dayOrbit.z) / (lc * ls);
}
function driveSeen(state: StarState): void {
  const seen = (globalThis as Record<string, unknown>)[DRIVE_SEEN];
  if (typeof seen !== 'object' || seen === null || !state.features.terrain) return;
  const visit = state.visit;
  const c = visit?.terrain?.c ?? null;
  Object.assign(seen, {
    away: terrainAway(state),
    planet: visit?.planet ?? -1,
    can: visit !== null && terrainCanFollow(state, visit),
    kind: visit !== null && terrainCanFollow(state, visit) ? (terrainWorld(state.terrain, state.systems, visit.system, visit.planet)?.kind ?? null) : null,
    climbed: visit?.climbed === true,
    camera: c === null ? null : { g: [...c.g], t: [...c.t], lh: c.lh, user: c.user, held: c.held !== null },
    // How much the camera is over the planet's day side (1 under the sun, -1 under midnight): the drive comes down by day.
    day: visit === null || visit.planet < 0 ? null : dayFrom(state, visit),
    // Its air (0: none, so nothing for SKY SOUND to hear there).
    air: visit === null || visit.planet < 0 ? 0 : skyAir(state.systems[visit.system].planets[visit.planet]),
    // SKY SOUND's hearing as it is, before the meters round it to whole percent.
    hear: { near: state.heard.near, wind: state.hear.wind, storm: state.hear.storm, flashes: state.hear.flashes },
    steps: ((seen as { steps?: number }).steps ?? 0) + 1,
  });
}

export function newStars(w: number, h: number, world: StarWorld = {}): StarState {
  const own = world.systems !== undefined;
  if (own && world.systems!.length > MOST_SYSTEMS) throw new Error(`a galaxy of ${world.systems!.length} systems: at most ${MOST_SYSTEMS}`);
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
  }
  const holes = world.holes ?? (own ? makeHoles(world.systems!) : theHoles());
  const span = world.span !== undefined && Number.isFinite(world.span) && world.span > 0 ? world.span : 1;
  const state: StarState = {
    w,
    h,
    systems: own ? world.systems! : theUniverse(),
    holes,
    camera: newCamera(),
    t: 0,
    simT: 0,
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
    dust: new Float32Array(MOST_DUST * 3).map(() => (random() - 0.5) * DUST_BOX),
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
    ease: 1,
    heldT: 0,
    heldClock: 0,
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
  placeCamera(state);
  loadAtlas(state);
  if (world.age !== undefined) ageStars(state, world.age);
  return state;
}

/** Whether the camera flies (RUSH) rather than drifts. */
export const rushMode = (values: Values): boolean => values.mode === 'rush';

/** A number brought within half a span either side of nothing (where a repeating thing is nearest). */
const wrap = (value: number, span: number): number => value - span * Math.round(value / span);

/**
 * RUSH: the camera flies on along its heading at the eased speed. SPEED asks how fast, REVERSE flies backwards, STEER turns
 * toward the pointer, LOOK AROUND turns the heading slowly, and the flight wanders a little on its own so the same systems are
 * not met in the same order.
 */
function fly(state: StarState, values: Values, env: EngineEnv, dt: number): void {
  const { camera } = state;
  if (!state.rushing) {
    // Picked up from wherever the drift left the camera, at the drift's own speed.
    state.rushing = true;
    // (G1: into the galaxy's ruler before the first step of it, if a system was attended.)
    syncRuler(state);
    state.velocity = (num(values, 'drift') / 100) * 30;
    state.flyBy = -1;
    state.flyRest = FLY_REST;
  }
  // FLY-BYS (STARFIELDPLUS-3 step 3): lean toward the next system ahead and pass beside it. STEER with the pointer out wins,
  // and a warp jump carries straight on. At 0 none of this runs: the old rush, dot for dot.
  const lean = num(values, 'flybys') / 100;
  const leaning = lean > 0 && !(values.steer === true && env.pointer !== null) && state.hyper <= 0;
  if (leaning) flyByStep(state, values, dt, lean);
  // STEER or a warp jump takes over: the system chosen is let go, so the flight never comes back to a far repeat of it.
  else if (state.flyBy >= 0) [state.flyLast, state.flyBy, state.flyRest] = [state.flyBy, -1, FLY_REST];
  let wanted = (num(values, 'speed') / 100) * TOP_SPEED * (1 + 4 * warpOf(state.hyper)) * (values.reverse === true ? -1 : 1) * (1 + RUSH_SWELL * state.swell);
  if (leaning) wanted *= flySlow;
  // The build-up and the slow-down: about a second and a half to reach what is asked.
  state.velocity += (wanted - state.velocity) * Math.min(1, dt * 1.4);
  let turn = (num(values, 'spin') / 100) * 0.3 + Math.sin((state.t + state.heldT) * 0.05) * 0.04;
  let lift = Math.sin((state.t + state.heldT) * 0.037 + 1) * 0.02 - camera.pitch * 0.15;
  if (values.steer === true && env.pointer !== null) {
    turn += ((env.pointer.x - state.w / 2) / (state.w / 2)) * 0.7;
    lift -= ((env.pointer.y - state.h / 2) / (state.h / 2)) * 0.5;
  }
  if (leaning) {
    turn += flyTurn;
    lift += flyLift;
  }
  camera.yaw += turn * dt;
  camera.pitch = Math.max(-1.2, Math.min(1.2, camera.pitch + lift * dt));
  aimCamera(camera);
  camera.x += camera.fx * state.velocity * dt;
  camera.y += camera.fy * state.velocity * dt;
  camera.z += camera.fz * state.velocity * dt;
  // The lens widens as the speed builds: the feel of pulling away.
  camera.focal = Math.max(state.w, state.h) * 0.55 * (1 - 0.3 * Math.min(1, Math.abs(state.velocity) / TOP_SPEED));
}

/** What `flyByStep` asks of the flight this step: radians a second more turn and lift, and the part of the asked speed. */
let flyTurn = 0;
let flyLift = 0;
let flySlow = 1;
const flyAt: Vec = { x: 0, y: 0, z: 0 };
const clampTo = (value: number, most: number): number => Math.max(-most, Math.min(most, value));

/**
 * FLY-BYS: let go of the system passed (behind now, gone, or too far off to reach), choose the next ahead after a cruise, and
 * turn toward a point beside it, on the side it is already on, easing the turn off near it so it never swings round at the pass.
 */
function flyByStep(state: StarState, values: Values, dt: number, lean: number): void {
  const { camera } = state;
  // REVERSE: the flight goes back along the heading, so "ahead" is behind the view.
  const way = state.velocity < 0 ? -1 : 1;
  const count = Math.min(state.systems.length, Math.round(num(values, 'systems')));
  flyTurn = 0;
  flyLift = 0;
  flySlow = 1;
  let k = state.flyBy;
  if (k >= 0) {
    middleOf(state, k, true, flyAt);
    const [rx, ry, rz] = [flyAt.x - camera.x, flyAt.y - camera.y, flyAt.z - camera.z];
    const d = Math.hypot(rx, ry, rz);
    const ahead = way * (rx * camera.fx + ry * camera.fy + rz * camera.fz);
    // Off too far above or below, the nearest repeat of it could soon be the next one up or down (300 away): let it go.
    const lost = (ahead < d * 0.2 && d > state.systems[k].reach * 3) || Math.abs(ry) > FLY_UP;
    if (!sunOn(state, k, count) || state.sb.how[k] === GONE || ahead < 0 || lost) { // SKY
      state.flyLast = k;
      state.flyBy = -1;
      state.flyRest = FLY_REST;
      k = -1;
    }
  }
  if (k < 0) {
    state.flyRest -= Math.abs(dt);
    if (state.flyRest > 0) return;
    k = nextFlyBy(state, count, way);
    if (k < 0) {
      // Nothing ahead in range: look again in a moment.
      state.flyRest = 0.25;
      return;
    }
    state.flyBy = k;
    middleOf(state, k, true, flyAt);
    const [rx, ry, rz] = [flyAt.x - camera.x, flyAt.y - camera.y, flyAt.z - camera.z];
    const along = rx * camera.fx + ry * camera.fy + rz * camera.fz;
    const [px, py, pz] = [rx - camera.fx * along, ry - camera.fy * along, rz - camera.fz * along];
    const off = Math.hypot(px, py, pz);
    if (off > 1e-6) Object.assign(state.flySide, { x: px / off, y: py / off, z: pz / off });
    else Object.assign(state.flySide, { x: camera.rx, y: camera.ry, z: camera.rz });
  }
  // The point to pass: in from the system toward the line the flight was on, so the sun stays on its own side of the view
  // and a turn that falls short passes wider, never through it.
  const system = state.systems[k];
  middleOf(state, k, true, flyAt);
  const miss = Math.max(FLY_MISS, system.reach * FLY_SIDE);
  const ax = flyAt.x - state.flySide.x * miss - camera.x;
  const ay = flyAt.y - state.flySide.y * miss - camera.y;
  const az = flyAt.z - state.flySide.z * miss - camera.z;
  const yawTo = Math.atan2(way * ax, way * az);
  const pitchTo = clampTo(Math.atan2(way * ay, Math.hypot(ax, az)), 1.2);
  const yawOff = Math.atan2(Math.sin(yawTo - camera.yaw), Math.cos(yawTo - camera.yaw));
  const ahead = way * ((flyAt.x - camera.x) * camera.fx + (flyAt.y - camera.y) * camera.fy + (flyAt.z - camera.z) * camera.fz);
  const settle = Math.min(1, Math.max(0, ahead / (miss * 2)));
  const most = FLY_TURN * lean;
  flyTurn = clampTo(yawOff * FLY_GAIN * lean, most) * settle;
  flyLift = clampTo((pitchTo - camera.pitch) * FLY_GAIN * lean, most) * settle;
  // The slingshot: the flight eases as it sweeps past, and builds back after.
  const d = Math.hypot(flyAt.x - camera.x, flyAt.y - camera.y, flyAt.z - camera.z);
  flySlow = 1 - FLY_EASE * lean * Math.max(0, 1 - d / (miss * 4));
}

/** The next system to pass: ahead, in range and in the cone, the nearest to the way the flight goes counting most. */
/** SKY (LIVING SKY part 9): the suns shown are the first `count` (rank order) and any the dial must not hide (`sb.pins`, set by OMEGA's `skyValues`). */
const sunTop = (state: StarState, count: number): number => Math.min(state.systems.length, Math.max(count, state.sb.pinTop + 1));
const sunOn = (state: StarState, k: number, count: number): boolean => k < count || state.sb.pins[k] === 1;

function nextFlyBy(state: StarState, count: number, way: number): number {
  const { camera } = state;
  let best = -1;
  let bestScore = Infinity;
  for (let k = 0; k < sunTop(state, count); k += 1) {
    if (!sunOn(state, k, count)) continue; // SKY
    if (k === state.flyLast || state.sb.how[k] === GONE) continue;
    middleOf(state, k, true, flyAt);
    const [rx, ry, rz] = [flyAt.x - camera.x, flyAt.y - camera.y, flyAt.z - camera.z];
    const d = Math.hypot(rx, ry, rz);
    if (d < FLY_NEAREST || d > FLY_RANGE || Math.abs(ry) > FLY_UP) continue;
    const c = (way * (rx * camera.fx + ry * camera.fy + rz * camera.fz)) / d;
    if (c < FLY_CONE) continue;
    const score = (1 - c) * 2000 + d;
    if (score < bestScore) [best, bestScore] = [k, score];
  }
  return best;
}

/** The loop the camera drifts round: a wandering ring through the cloud, rising and dipping (times the galaxy's `span`). */
const LOOP = 240;

/** Where the camera is for how far along its loop it has drifted, looking along the way it goes (turned by SPIN). */
function placeCamera(state: StarState): void {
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

/** How fast the warp jump is going: up quickly, then easing off. */
export function warpOf(hyper: number): number {
  if (hyper <= 0) return 0;
  const gone = HYPER_SECONDS - hyper;
  return Math.min(1, gone / 0.35) * Math.min(1, hyper / 0.9);
}

/** MUSIC at its most: how much farther the glow spreads, and how much faster the drift and a rush go, on the loudest passage. */
const GLOW_SWELL = 0.5;
const DRIFT_SWELL = 0.6;
const RUSH_SWELL = 0.25;

/** The sky eased toward the loudness of what plays (about a second to follow it), and back to rest when nothing does. */
function breathe(state: StarState, values: Values): void {
  const knob = num(values, 'music') / 100;
  const heard = knob > 0 ? loudness.current() : null;
  const target = heard === null ? 0 : Math.min(1, heard / FULL_LEVEL);
  state.breath += (target - state.breath) * 0.04;
  if (state.breath < 0.002 && target === 0) state.breath = 0;
  state.swell = state.breath * knob;
}

/** R7: thrown bodies step at most TIME's own top (3x a sixtieth) whatever the sim's rate. */
const SANDBOX_MOST_STEP = 3 / 60;

/**
 * The clock the planets turn and have their weather by: `clock`, less what the ground's slow time has held back; in OMEGA's
 * galaxies (`features.omega`) at TIME's pace and back round with BACKWARDS too (R1205-19). STARFIELDPLUS, frozen, holds none back.
 */
const worldClock = (state: StarState): number => state.clock - state.heldClock;
/** The clock the air's lights and sounds go by: OMEGA's, the sky's own time (TIME's pace, BACKWARDS back; R1205-19); STARFIELDPLUS's, the steady one. */
const airClock = (state: StarState): number => (state.features.omega ? state.t + state.heldT : state.clock);
/** What a storm's ride reads (`storms.ts`). */
const skyNow = (state: StarState) => ({ systems: state.systems, weather: state.weather, clock: worldClock(state), time: simTime(state) });

/** How slow time runs where the camera is now: TERRAIN's ease, raised to the planet's own power (`slowing`); 1 from the orbit out. */
function easeNow(state: StarState): number {
  const away = terrainAway(state);
  // (Over a world with no ground, `giants.ts`: its own slowing, from SKYLINE down.)
  return away === null ? deckEase(state.visit?.deck) : Math.pow(timeEase(away), state.visit?.terrain?.slowing ?? 1);
}

/** How fast a planet turns (radians a second of the world's clock). */
const PLANET_SPIN = 0.08;
/** As low as the camera goes, sunrise to sunrise takes this long (seconds; coordinator-1211: "in about ten minutes ... on every planet"). */
const GROUND_DAY = 600;
/**
 * The power TERRAIN's ease is raised to over one planet, so that at the bottom its day takes GROUND_DAY: its day at full
 * speed is the sun's round of its sky (its own turning with its year's taken off or added), or the stars' if that is
 * quicker. Never slower than TERRAIN's own ease.
 */
function slowing(face: TerrainView['face'], state: StarState, k: number, p: number): number {
  const planet = state.systems[k].planets[p];
  // TURNS (T6): its own turning, signed, and its own day at the floor: GROUND_DAY for a world of the middle day of its kind,
  // longer for a slower one (to 2.5 times), shorter for a faster (to half).
  const body = turnBody(state.systems, k, p);
  const rate = body === undefined ? PLANET_SPIN : body.locked === true ? planet.n : Math.abs(body.spin);
  const [x0, ax, , y0, ay, , z0, az] = [...planetTurn(face, state, k, p)];
  const [x1, , , y1, , , z1] = planetTurn(face, state, k, p, 0.5 / Math.max(1e-4, rate));
  const turning = Math.sign(ax * (y0 * z1 - z0 * y1) + ay * (z0 * x1 - x0 * z1) + az * (x0 * y1 - y0 * x1)) * rate;
  const year = Math.sign(ax * (planet.py * planet.qz - planet.pz * planet.qy) + ay * (planet.pz * planet.qx - planet.px * planet.qz) + az * (planet.px * planet.qy - planet.py * planet.qx)) * planet.n;
  const day = (Math.PI * 2) / Math.max(1e-6, Math.abs(turning - year));
  const middle = (Math.PI * 2) / (body?.kind === 'gas' ? GAS_TURN : ROCK_TURN);
  const floor = GROUND_DAY * Math.min(2.5, Math.max(0.5, day / middle));
  return Math.min(1, Math.max(0, Math.log(day / floor) / Math.log(timeEase(1 + TERRAIN_FLOOR))));
}
/** TURNS (T6): the middle turning of a gas world and of a rocky one (bodies.ts's ranges), radians a second. */
const GAS_TURN = 0.245;
const ROCK_TURN = 0.09;

/** R7: where the orbits are in time: `t` (as before) unless the state runs a sim rate of its own, then `simT`. */
export const simTime = (state: StarState): number => (state.simRate === undefined ? state.t : state.simT);

/**
 * One step: a sixtieth of a second of the universe's own time, stretched by TIME (and run backwards with BACKWARDS: the planets
 * go back round, what was thrown flies back; your own flight still goes forward).
 */
export function stepStars(state: StarState, values: Values, env: EngineEnv): void {
  driveSeen(state);
  state.w = env.w;
  state.h = env.h;
  const real = (1 / 60) * num(values, 'time');
  // Near a planet's ground in OMEGA time runs slow (the orbits, the planets' turning and weather, what was thrown).
  const slow = state.features.omega ? easeNow(state) : 1;
  state.ease = slow;
  const asked = values.backwards === true ? -real : real;
  const dt = asked * slow;
  state.t += dt;
  state.heldT += asked - dt;
  // R7: with a sim rate of its own the sim's time goes at that rate (BACKWARDS still turns it round); thrown bodies take at
  // most TIME's own top step (3x), so a rate of a million moves the orbits, solved exactly, without blowing them apart.
  const rate = state.simRate;
  const simStep = rate === undefined ? dt : (values.backwards === true ? -1 : 1) * (Math.max(0, rate) / 60) * slow;
  // Unset, it keeps up with `t` (unread), so a rate set later goes on from where the orbits are, not from 0.
  state.simT = rate === undefined ? state.t : state.simT + simStep;
  const sandboxStep = rate === undefined ? dt : Math.max(-SANDBOX_MOST_STEP, Math.min(SANDBOX_MOST_STEP, simStep));
  state.clock += 1 / 60;
  // (OMEGA's world goes with TIME and BACKWARDS, R1205-19; STARFIELDPLUS's, frozen, only as the ground's slow time holds it, never.)
  state.heldClock += state.features.omega ? 1 / 60 - sandboxStep : (1 - slow) / 60;
  // The weather keeps the clock: the visited system's planets' climates step on (none kept away from a system).
  if (WEATHER.on) stepWeather(state.weather, state.systems, state.visit === null ? -1 : state.visit.system, state.visit === null ? -1 : state.visit.planet, worldClock(state), state.features.omega ? STEPS_A_FRAME_OMEGA : undefined);
  if (state.features.omega) stepStorms(state.storms, state.weather, state.visit, worldClock(state));
  state.hyper = Math.max(0, state.hyper - 1 / 60);
  syncRuler(state);
  state.lastCamera.x = state.camera.x;
  state.lastCamera.y = state.camera.y;
  state.lastCamera.z = state.camera.z;
  breathe(state, values);
  const sb = state.sb;
  if (state.visit !== null && sb.how[state.visit.system] === GONE) leaveVisit(state);
  if (state.visit !== null && sb.how[state.visit.system] === DWARF) state.visit.planet = -1;
  const [dx, dy] = dragStep(state, env);
  if (state.pending !== null && (env.pointer === null || !env.pointer.down)) {
    // Let go: where it was pressed (a click) it follows what is under it; a drag has already panned.
    const press = state.pending;
    state.pending = null;
    if (press.moved < CLICK) clickSky(state, press.x, press.y, values);
  }
  if (state.visit === null && (dx !== 0 || dy !== 0)) panOpen(state, values, dx, dy);
  if ((dx !== 0 || dy !== 0) && (state.pending?.moved ?? Infinity) > CLICK) endFlight(state, values);
  if (state.visit !== null) visitStep(state, values, env, dx, dy);
  else if (rushMode(values)) {
    state.back = 0;
    fly(state, values, env, real);
  } else {
    if (state.rushing) {
      // Back to drifting: the drift's loop takes up from where it was, its streaks not drawn across the jump.
      state.rushing = false;
      state.lastX.fill(Number.NaN);
      state.dustX.fill(Number.NaN);
    }
    // DRIFT: up to 30 units a second along the loop; a warp jump is ten times that at its height.
    const speed = (num(values, 'drift') / 100) * 30 * (1 + 12 * warpOf(state.hyper)) * (1 + DRIFT_SWELL * state.swell);
    state.velocity = speed;
    state.along += (speed * real) / (LOOP * state.span);
    state.gaze += (num(values, 'spin') / 100) * 0.25 * real;
    placeCamera(state);
    outerStep(state, values);
    flyBack(state);
    // (The drift's flight is in the galaxy's numbers: into an attended system's ruler, when the camera works in one.)
    if (state.ruler.of >= 0) setGalaxyCamera(state, { x: state.camera.x, y: state.camera.y, z: state.camera.z });
  }
  if (state.portrait !== null) rollCamera(state.camera, rollOf(state.portrait, state.outer.p));
  state.turn?.(state);
  holdStep(state, values, env);
  const starCount = Math.min(MOST_STARS, Math.round(num(values, 'stars')) * ALL_ROUND);
  stepMoments(state.moments, num(values, 'moments') / 100, state.clock, galaxyCamera(state), state.w, state.h, env.solids, state.stars, starCount);
  const count = Math.min(state.systems.length, Math.round(num(values, 'systems')));
  stepSandbox(sb, state.systems, sunTop(state, count), Math.round(num(values, 'planets')), simTime(state), sandboxStep, num(values, 'pull'), env.random);
}

/** A warp jump. */
export function starsPress(state: StarState): void {
  state.hyper = HYPER_SECONDS;
}

/* ================================================================== FIND: flying to a system and orbiting it (step 3) */

/**
 * A visit (Luke: "allow also the ability to orbit systems and locate them"): the system the camera has flown to, the planet
 * it follows (-1: the sun), and the camera's own orbit round it, which a drag on the bare desk turns, the wheel brings nearer
 * or farther, and which turns slowly by itself while nobody holds it.
 */
export type Visit = {
  system: number;
  planet: number;
  /** Which way round, how high, and how far out (1: the whole system just in view): where the wheel has set it going. */
  yaw: number;
  pitch: number;
  zoom: number;
  /** BOUNCE (R1201-40 push 4, `./zoomfx.ts`): the zoom drawn, following `zoom` on a spring, and how fast it moves (its log, a second). */
  shown: number;
  swing: number;
  /** Which repeat of the system it went to (in RUSH the cosmos repeats), so the camera never jumps to another. */
  ox: number;
  oy: number;
  oz: number;
  /** The flight there: 0 as it sets off, 1 on arrival; how long it takes, and where it set off from. */
  arrive: number;
  seconds: number;
  from: Pose;
  /** OMEGA: a flight made by a click, which takes as long as the way is (`flightSeconds`) and which a roll or a drag ends. */
  clicked?: boolean;
  /** TERRAIN H2 (this state's `features.terrain` only): the terrain camera, while it holds the view below CAMERA_FROM radii. */
  terrain?: TerrainView | null;
  /** OMEGA, a gas giant or an odd world (`giants.ts`): how far the camera is from its middle, in its radii. */
  deck?: number;
  /** OMEGA, a ringed giant rolled down to (`giants.ts` ringside): where the orbit goes so its ring stands open ahead. */
  ringside?: Ringside | null;
  /** The ESC climb remembered (`features.terrain` only): ESC in the air climbed to SKYLINE, so the next one leaves. */
  climbed?: boolean;
  /** OMEGA, TO THE HEART (`goToHeart`): what it goes to and looks at is this, the galaxy's giant hole (`system` is one beside it). */
  heart?: Hole;
  /** OMEGA, a planet arrived at on its day side: the nearness it arrived at; the heading's turn aside from its sun's line, and the heading and the pitch that made (turned by hand it is no longer those). */
  first?: number;
  aside?: number;
  heading?: number;
  lean?: number;
  /**
   * OMEGA's road (`cyclical/road.ts`): what is followed is this point of the galaxy (`system` the sun nearest it); the cell it is
   * kept at, from the middle of the bare patch, and how far round the view of it is turned; how far settled to the far end's view it was when that was chosen
   * (`roadPitch`); and the pointer and the moment it was chosen by.
   */
  spot?: Vec;
  off?: { x: number; y: number };
  turned?: number;
  /** M1: the view is still catching up with where the flight looks (it turned no more than MOST_TURN a frame). */
  behind?: boolean;
  /** M1: the way the flight looked last frame (before the road's own turn on top). */
  looked?: [number, number, number];
  twist?: number;
  /** Each pick's own move of that cell, and how far off what was picked was: given back as the view goes out past there again. */
  trail?: { x: number; y: number; away: number }[];
  pick?: { x: number; y: number; at: number };
};

/**
 * TERRAIN H2-H4 (R1206-09; CYCLICAL OMEGA's galaxies, `features.terrain`): below CAMERA_FROM radii the planet followed is
 * seen through TERRAIN's own camera (`terrain/camera.ts`), not the orbit. `face` is the frame facing the planet at the
 * hand-over (right, up, ahead), held for as long as the camera is: the planet's land is drawn in it, turned by its spin, so
 * the ground under the camera turns with the planet and never slides.
 */
type TerrainView = {
  c: TerrainCamera;
  system: number;
  planet: number;
  face: { rx: number; ry: number; rz: number; ux: number; uy: number; uz: number; fx: number; fy: number; fz: number };
  /** This frame's camera in the planet's frame (as terrainDraw takes it) and in the sky's. */
  basis: CameraBasis;
  sky: CameraBasis;
  /** The press: SHIFT held turns the view (H3, the coordinator's 3a: no right button reaches a background), and where it was. */
  turning: boolean;
  lastX: number;
  lastY: number;
  /** OMEGA, kept to the day side while it is high (`keepOver`): the sun as the planet had it last step; null once let go by hand. */
  sun: [number, number, number] | null;
  /** OMEGA: how far further round from under its sun than usual the ground took over, in radians: made up on the way down (`keepOver`). */
  late: number;
  /** OMEGA: how much time slows over this planet (`slowing`). */
  slowing: number;
};

/** H4: the lowest the wheel takes the terrain camera, in radii over the ground (TERRAIN's floor until T6's SURFACE). */
export const TERRAIN_FLOOR = 0.003;
/** H3: a SHIFT drag across the screen's half-height turns the view this many radians. */
const TERRAIN_TURN = 1.6;
/** H3: one arrow press pans this many screen heights of ground. */
const TERRAIN_PAN = 0.25;
/** H3: one wheel notch, and one press of the zoom keys (notches). */
const TERRAIN_NOTCH = 1;
const TERRAIN_KEY_NOTCHES = 2;

const newBasis = (): CameraBasis => ({ px: 0, py: 0, pz: 0, rx: 1, ry: 0, rz: 0, dx: 0, dy: 1, dz: 0, fx: 0, fy: 0, fz: 1 });


/**
 * The planet's turn now: its frame into the sky's (row-major 3 x 3), from the held facing frame and its spin and lean as
 * terrainDraw puts them (TERRAIN's globeFrame, the very matrix terrainDraw uses: facing (x right, y down, z away) to the planet's frame, whose transpose is used).
 */
const PLANET_M = new Float64Array(9);
const PLANET_TURN = new Float64Array(9);
function planetTurn(face: TerrainView['face'], state: StarState, k: number, p: number, ahead = 0): Float64Array {
  // TURNS (T1): the world's own axis, fixed among the stars, and how far it has turned (turns.ts), not the hand-over's lean.
  planetFrame(PLANET_M, 0, state.systems, k, p, worldClock(state) + ahead, simTime(state) + ahead, face, PLANET_SPIN);
  // The facing frame's axes in the sky: x right, y DOWN, z away.
  const axes = [face.rx, -face.ux, face.fx, face.ry, -face.uy, face.fy, face.rz, -face.uz, face.fz];
  // sky <- facing <- planet: axes * transpose(M).
  for (let r = 0; r < 3; r += 1) for (let c = 0; c < 3; c += 1) PLANET_TURN[r * 3 + c] = axes[r * 3] * PLANET_M[c * 3] + axes[r * 3 + 1] * PLANET_M[c * 3 + 1] + axes[r * 3 + 2] * PLANET_M[c * 3 + 2];
  return PLANET_TURN;
}
/** A sky vector into the planet's frame (the turn's transpose). */
const toPlanet = (m: ArrayLike<number>, x: number, y: number, z: number): [number, number, number] => [m[0] * x + m[3] * y + m[6] * z, m[1] * x + m[4] * y + m[7] * z, m[2] * x + m[5] * y + m[8] * z];

/** H2's gate: this state's `features.terrain`, a planet followed that the terrain draws (rocky, no bands), arrived at. */
function terrainCanFollow(state: StarState, visit: Visit): boolean {
  if (!state.features.terrain || visit.planet < 0 || visit.arrive < 1) return false;
  const planet = state.systems[visit.system].planets[visit.planet];
  return planet !== undefined && planet.radius <= 0.36 && terrainWorld(state.terrain, state.systems, visit.system, visit.planet) !== null;
}

/** How far the terrain camera is from the planet's middle (radii), for CYCLICAL's time ease; null while it holds no view. */
/**
 * SKY SOUND (R1205-18; a state's `features.skySound` only, CYCLICAL OMEGA's): what this frame's sky was heard as, into
 * `state.hear`: the wind and storm where you are, as much as you are in the air; each slot's flashes counted once, also
 * those first lit on a later frame of the slot.
 */
export function takeHeard(state: StarState): void {
  const { hear, heard } = state;
  hear.wind = heard.near * heard.wind;
  hear.storm = heard.near * heard.storm;
  hear.air = heard.near;
  if (heard.slot !== hear.slot) [hear.slot, hear.slotLit] = [heard.slot, 0];
  if (heard.lit > hear.slotLit) {
    hear.flashes += heard.lit - hear.slotLit;
    hear.slotLit = heard.lit;
    hear.close = 1 - heard.far;
  }
}

/** What the gas field says where there is no galaxy to read (between galaxies: empty space). */
const NO_GAS_READ = { stars: 0, gas: 0 };
const NO_GAS = { at: () => NO_GAS_READ };
const SPACE_NOW: PlaceLevels = { wash: 0, hiss: 0, shimmer: 0 };

/**
 * SPACE SOUND (Luke, 2026-12-13: "Separate knob, off (Recommended)"; OMEGA's `features.skySound` only): where the camera is, as
 * the three voices of `../cyclical/placesound.ts` (a wash in gas, a hiss in the gaps, a shimmer where old stars crowd), eased
 * so a jump of the camera glides. Down in a planet's air (last picture's `hear.air`) the sky hears it instead: space is
 * silent there. With the knob at 0 nothing is read and every level is 0, so nothing sounds.
 */
function hearSpace(state: StarState, values: Values): void {
  const { hear } = state;
  if (!(state.features.skySound && state.features.omega === true && Number(values.spacesound) > 0)) {
    [hear.space.wash, hear.space.hiss, hear.space.shimmer, hear.spaceAt] = [0, 0, 0, null];
    return;
  }
  const clock = state.t + state.heldT;
  const dt = hear.spaceAt === null ? 0 : clock - hear.spaceAt;
  hear.spaceAt = clock;
  const open = 1 - Math.min(1, Math.max(0, hear.air));
  placeLevelsOf(state.portrait?.field ?? NO_GAS, state.camera, SPACE_NOW);
  SPACE_NOW.wash *= open;
  SPACE_NOW.hiss *= open;
  SPACE_NOW.shimmer *= open;
  easeLevels(hear.space, SPACE_NOW, dt, hear.space);
}

/**
 * Near the ground, under TERRAIN's camera, AFTERGLOW and the dotted orbits and rings go: the glow smears the ground as the
 * view moves, the ground hides nearly all the dots, and both cost the frame. Whole from the first of these many radii out,
 * none at the second, fading between.
 */
export const NEAR_GROUND = { from: 1.15, gone: 1.1 };

/** How much of them is left: 1 anywhere but down by the ground under TERRAIN's camera. */
function nearGround(state: StarState): number {
  const away = terrainAway(state) ?? state.visit?.deck ?? null;
  return away === null ? 1 : Math.min(1, Math.max(0, (away - NEAR_GROUND.gone) / (NEAR_GROUND.from - NEAR_GROUND.gone)));
}

export function terrainAway(state: StarState): number | null {
  const terrain = state.visit?.terrain;
  return terrain === undefined || terrain === null ? null : awayOf(terrain.c);
}

/** What `stretched` hands `seen` (kept: nothing is made a frame). */
const STRETCH_SUN = { x: 0, y: 0, z: 0, radius: 0 };
const STRETCH_HANG: Hang = { ringEdge: 0, firstMoon: 0 };
/**
 * How big suns, planets and moons are drawn (the SIZE knob's 0.5 to 3), and 1, true size, while G2's `trueSun` is on in OMEGA whatever the knob says
 * (SCALE-STRETCH 17.2 rule 1: the fat chart look retires from OMEGA; the ramps are for touching, so a body falling in meets the disc it is drawn
 * with). `RATIOS.SUN` is 1 as shipped: the knob as it always was. Plain STARFIELDPLUS (not OMEGA) always keeps it.
 */
const sizeOf = (state: StarState, values: Values): number => (sunIn(state) !== 1 ? 1 : 0.5 + 0.5 * num(values, 'size'));
/** READABLE AT TRUE SIZE (SCALE-STRETCH 23.4; cards RT2, RT3): with the planets at their true distance in OMEGA, and only then. */
const readableIn = (state: StarState): boolean => BEACONS.on && sunIn(state) !== 1;
/** G3: the ramp's flat part ends this share of the first moon's distance (a moon inside it would never move out). */
const MOON_FLAT = 0.97;
/** G3: how many times as far out a world's moons are drawn (its own: a giant's 6; 1 as shipped, MOONS off). */
const moonScaleOf = (state: StarState, planet: Planet): number => (moonsIn(state) === 1 ? 1 : moonsOf(planet.radius, moonsIn(state)));
/** G2 and G3 are OMEGA's: plain STARFIELDPLUS (frozen) reads 1 whatever the rulers say, as `starsOf` does for STARS. */
const sunIn = (state: StarState): number => (state.features.omega === true ? RATIOS.SUN : 1);
const moonsIn = (state: StarState): number => (state.features.omega === true ? RATIOS.MOONS : 1);
/**
 * SECTION 24: the true width's half on the screen at the system's arrival framing: where `visitDistance` puts the camera (extent x focal / room, with its extent: the orbits
 * drawn SUN times as wide and a little more), so the gear is exactly full there whatever `room` is. Exported for the proof.
 */
export function arrivalHalf(system: StarSystem, sun: number, size: number, room: number): number {
  return (room * system.reach * sun) / (system.reach * sun * 1.1 + system.radius * size * 2);
}
/** One roll's share of a distance (1.25), as the wheel has it. */
const LOG_ROLL = Math.log(1.25);
/** SECTION 24: system `k`'s gear as the last picture worked it out (the true width `full` until it has been drawn). */
const gearOfSystem = (state: StarState, k: number, full: number): number => {
  const g = k >= 0 ? state.gear[k] : Number.NaN;
  return g > 0 ? g : full;
};
/** SECTION 24: world `p` of system `k`'s moon gear as the last picture worked it out (its true width until then). */
function moonGearOf(state: StarState, k: number, planet: Planet, system: StarSystem, atFull: boolean): number {
  const full = moonsOf(planet.radius, moonsIn(state));
  if (atFull || full === 1) return full;
  const g = k >= 0 ? state.moonGear[k * 16 + system.planets.indexOf(planet)] : Number.NaN;
  return g > 0 ? g : full;
}
/** The rulers `stretched` hands `seen`: STARS as the camera's numbers have it (G1, `shrinkOf`), the rest as they are. */
const STRETCH_RATIOS: Ratios = { STARS: 1, SUN: 1, MOONS: 1 };
/**
 * G1: how many times a system's glow is widened in the drawing's frame, `away` from the camera there (the frame's distances are
 * the same from either ruler, so the switch moves no glow): 1 while it is within BLOOM_NEAR of its reaches (today's look round a
 * sun the camera is near), then as far as it is past that, so its glow keeps its size on the screen (the glare), up to STARS
 * (`g`), where it is today's galaxy glow again.
 */
export const BLOOM_NEAR = 16;
export function bloomStretch(away: number, reach: number, g: number): number {
  return Math.min(g, Math.max(1, away / (BLOOM_NEAR * reach)));
}
/** G1: on while `drawStars` draws the systems in its frame (STARS times the galaxy, each system at today's size). */
const IN_FRAME = { on: false };
/** G2: the sun a loose body is drawn through (`widenFree`): kept, so nothing is made a body. */
const FREE_SUN: Anchor = { id: -1, at: { x: 0, y: 0, z: 0 }, drawn: { x: 0, y: 0, z: 0 }, radius: 0, reach: 0, sun: true };
const FREE_OFFSET: Vec = { x: 0, y: 0, z: 0 };
const FREE_OWN: Vec = { x: 0, y: 0, z: 0 };
const FREE_SPHERES: Anchor[] = [FREE_SUN];
const FREE_WORLD: Vec = { x: 0, y: 0, z: 0 };
/**
 * G2 THE TRUE SUN: where a loose body of system `j` (a crash, a thrown or fallen world; `at` its place in the galaxy's numbers, written back)
 * is drawn in the frame: its offset from its sun widened by the sun's ramp as the worlds' are (so it keeps among them), and, where it comes
 * within the sun's sphere, lying on the sun (a body falling in meets it; the widening alone would draw it 52 radii out). Only with SUN on;
 * the one call is in `freeInFrame` (`if (RATIOS.SUN !== 1) widenFree(state, j, b, at);`).
 */
function widenFree(state: StarState, j: number, b: Free, at: Vec): void {
  const system = state.systems[j];
  const off = state.sb.off;
  const size = state.drawnSize;
  const sx = system.x + off[j * 3], sy = system.y + off[j * 3 + 1], sz = system.z + off[j * 3 + 2];
  const dx = at.x - sx, dy = at.y - sy, dz = at.z - sz;
  const sunR = sunRadiusOf(state.sb, system, j) * size;
  const s = sunRamp(Math.sqrt(dx * dx + dy * dy + dz * dz), sunR, gearOfSystem(state, j, RATIOS.SUN));
  FREE_OWN.x = sx + dx * s;
  FREE_OWN.y = sy + dy * s;
  FREE_OWN.z = sz + dz * s;
  FREE_SUN.drawn.x = sx;
  FREE_SUN.drawn.y = sy;
  FREE_SUN.drawn.z = sz;
  FREE_SUN.radius = sunR;
  FREE_SUN.reach = sunR;
  FREE_OFFSET.x = dx;
  FREE_OFFSET.y = dy;
  FREE_OFFSET.z = dz;
  // (And within a world's sphere, by that world as it is drawn: a comet strikes the world it flies to, not a place 52 times its last gap away.)
  // (Not for what is in the hand: it is drawn under the hand, wherever that passes.)
  let near = 1;
  if (state.sb.how[j] === WHOLE && state.sb.grab?.body !== b) {
    const gear = gearOfSystem(state, j, RATIOS.SUN);
    for (let p = 0; p < system.planets.length; p += 1) {
      const planet = system.planets[p];
      if (planet.gone === true || b.of === j * 16 + p) continue;
      const radius = planet.radius * size;
      placeOnOrbit(planet, simTime(state), FREE_WORLD);
      const gap = Math.hypot(dx - FREE_WORLD.x, dy - FREE_WORLD.y, dz - FREE_WORLD.z);
      if (gap >= (radius + b.r * size) * SPHERE_SPAN) continue;
      const a = (FREE_SPHERES[near] ??= { id: 0, at: { x: 0, y: 0, z: 0 }, drawn: { x: 0, y: 0, z: 0 }, radius: 0, reach: 0 });
      const out = sunRamp(Math.hypot(FREE_WORLD.x, FREE_WORLD.y, FREE_WORLD.z), sunR, gear);
      a.id = p;
      [a.at.x, a.at.y, a.at.z] = [FREE_WORLD.x, FREE_WORLD.y, FREE_WORLD.z];
      [a.drawn.x, a.drawn.y, a.drawn.z] = [sx + FREE_WORLD.x * out, sy + FREE_WORLD.y * out, sz + FREE_WORLD.z * out];
      a.radius = a.reach = radius;
      near += 1;
    }
  }
  // (Those past `near` are a last call's: too far off to pull.)
  for (let n = near; n < FREE_SPHERES.length; n += 1) FREE_SPHERES[n].at.x = Infinity;
  seenNear(FREE_OWN, FREE_OFFSET, b.r * size, -2, FREE_SPHERES, 1, at);
}
/** G2: a dot of a planet's orbit, where the stretch draws it. */
const orbitDot: Vec = { x: 0, y: 0, z: 0 };
/** G2: a system's number, kept for the run of calls that ask about one system (`stretched` asks for every planet and moon in a row). */
const SYSTEM_AT = { system: null as StarSystem | null, k: -1 };
function systemIndex(state: StarState, system: StarSystem): number {
  if (SYSTEM_AT.system !== system || state.systems[SYSTEM_AT.k] !== system) {
    SYSTEM_AT.system = system;
    SYSTEM_AT.k = state.systems.indexOf(system);
  }
  return SYSTEM_AT.k;
}
/** Whose hang STRETCH_HANG holds. */
const STRETCH_HUNG = { planet: null as Planet | null, size: NaN, omega: false, moons: NaN };
/** A planet's own place: nothing hangs off it. */
const NO_MOON: Vec = { x: 0, y: 0, z: 0 };
/** How far out a ring reaches, in its world's radii (the rings drawn, closeup.ts and body.ts, end inside this). */
const RING_REACH = 2.2;
/**
 * SCALE-STRETCH G0, THE SEAM: where a planet (`moon` NO_MOON) or one of its moons is drawn, into `out`: its sun at (sx, sy, sz)
 * (that system's place, its shove and any offset of the visit, as each caller had it), `orbit` the planet's offset from it,
 * `moon` the moon's from the planet (with OMEGA's moons-out already in it). Every ratio 1 (G0): the very sums as before,
 * (sun + orbit) + moon, so no dot moves. Drawing, the camera's target, the flight's held-back step and the hiding ball all ask here.
 */
function stretched(state: StarState, system: StarSystem, planet: Planet | null, sx: number, sy: number, sz: number, orbit: Vec, moon: Vec, out: Vec, atFull = false): Vec {
  const size = state.drawnSize;
  STRETCH_SUN.x = sx;
  STRETCH_SUN.y = sy;
  STRETCH_SUN.z = sz;
  // G2: the sun's own radius as it is drawn (grown by what it swallowed, a dwarf's small one: `sunRadiusOf`, as its disc), the ramp's 2 sun
  // radii counted from there. SUN as shipped is 1, where the radius moves nothing and the made one is kept (no cost, no change).
  const sun = sunIn(state);
  const moonsK = moonsIn(state);
  const index = sun === 1 && moonsK === 1 ? -1 : systemIndex(state, system);
  STRETCH_SUN.radius = sun === 1 ? system.radius * size : sunRadiusOf(state.sb, system, index) * size;
  // SECTION 24: the gears the ramps run at (the camera's own target asks at the full width: where a world will be when you arrive); sizes and the divisor stay the true ones.
  const gear = sun === 1 || atFull ? sun : gearOfSystem(state, index, sun);
  const moonGear = moonsK === 1 || planet === null ? moonsK : moonGearOf(state, index, planet, system, atFull);
  // (A planet's own place has no moon offset, so its moons' hang is never read: not worked out.)
  // (Worked out once for a planet and its moons in a row: the same planet, size and OMEGA give the same hang.)
  if (moon !== NO_MOON && planet !== null && (STRETCH_HUNG.planet !== planet || STRETCH_HUNG.size !== size || STRETCH_HUNG.omega !== (state.features.omega === true) || STRETCH_HUNG.moons !== moonGear)) {
    STRETCH_HUNG.planet = planet;
    STRETCH_HUNG.moons = moonGear;
    STRETCH_HANG.moons = moonsK === 1 ? undefined : moonGear;
    STRETCH_HUNG.size = size;
    STRETCH_HUNG.omega = state.features.omega === true;
    const ringEdge = planet.radius * size * (planet.ring ? RING_REACH : 1);
    const out1 = state.features.omega ? moonsOut(planet, size) : 0;
    let first = Infinity;
    for (const m of planet.moons) first = Math.min(first, m.a + out1);
    STRETCH_HANG.ringEdge = moonsK === 1 ? ringEdge : Math.min(ringEdge, first * MOON_FLAT);
    STRETCH_HANG.firstMoon = moonsK === 1 ? Math.max(first, ringEdge * 1.05) : first;
  }
  // (In the drawing's frame every system is at today's size: G1, `drawStars`.)
  // G2: in the system's own ruler (the frame, or the camera inside the system) bodies keep today's sizes, so with SUN on nothing divides
  // by it there (`FRAME`); in the galaxy's ruler the whole system is divided by STARS x SUN. SUN 1: as it was.
  const frame = IN_FRAME.on || (sun !== 1 && shrinkOf(state) === 1);
  STRETCH_RATIOS.STARS = frame ? 1 : shrinkOf(state);
  STRETCH_RATIOS.SUN = sun;
  STRETCH_RATIOS.SUNGEAR = gear;
  STRETCH_RATIOS.MOONS = moonsK;
  STRETCH_RATIOS.FRAME = frame && sun !== 1;
  return seen(STRETCH_SUN, orbit, moon, STRETCH_HANG, out, STRETCH_RATIOS);
}

const PLACE_AT: Vec = { x: 0, y: 0, z: 0 };
const PLACE_SUN: Vec = { x: 0, y: 0, z: 0 };
/**
 * Where planet `p` of system `k` is drawn now, into `out` (the sun's place plus its offset through the stretch law, in the ruler the camera is in): for the
 * checks that project a world themselves (the rulers move it from where its orbit puts it).
 */
export function planetPlace(state: StarState, k: number, p: number, out: Vec): Vec {
  const system = state.systems[k];
  const planet = system.planets[p];
  inFrameOf(state, system.x + state.sb.off[k * 3], system.y + state.sb.off[k * 3 + 1], system.z + state.sb.off[k * 3 + 2], k, PLACE_SUN);
  placeOnOrbit(planet, simTime(state), PLACE_AT);
  return stretched(state, system, planet, PLACE_SUN.x, PLACE_SUN.y, PLACE_SUN.z, PLACE_AT, NO_MOON, out);
}

/**
 * SECTION 24: a point of system `k` in today's space (a fated world's place, a held body's rail) as the picture draws it, into `out`: its offset from the sun through the
 * system's gear (`sunRamp`, as every planet is), then where the frame has the system (`inFrameOf`). So a crash's mark and rail sit where the world is drawn, at every gear.
 */
export function inFrameDrawn(state: StarState, x: number, y: number, z: number, k: number, out: Vec): Vec {
  const sun = sunIn(state);
  if (k >= 0 && sun !== 1 && k < state.systems.length) {
    const system = state.systems[k];
    const off = state.sb.off;
    const [sx, sy, sz] = [system.x + off[k * 3], system.y + off[k * 3 + 1], system.z + off[k * 3 + 2]];
    const [dx, dy, dz] = [x - sx, y - sy, z - sz];
    const s = sunRamp(Math.sqrt(dx * dx + dy * dy + dz * dz), sunRadiusOf(state.sb, system, k) * state.drawnSize, gearOfSystem(state, k, sun));
    return inFrameOf(state, sx + dx * s, sy + dy * s, sz + dz * s, k, out);
  }
  return inFrameOf(state, x, y, z, k, out);
}
const FREE_PLACE: Vec = { x: 0, y: 0, z: 0 };
/**
 * Where a free body is drawn in the ruler the camera is in, into `out`: a planet of a system (a loose world) through the stretch law (`widenFree`) when the orbits
 * are drawn wider, else its own place. What holds the camera on a loose world (BODY EDITOR's hold) asks here, so the camera stays where the world is DRAWN.
 */
export function freePlace(state: StarState, b: Vec | Free, out: Vec = FREE_PLACE): Vec {
  out.x = b.x;
  out.y = b.y;
  out.z = b.z;
  if ('kind' in b && b.kind === PLANET && b.of !== undefined && sunIn(state) !== 1) widenFree(state, b.of >> 4, b, out);
  return out;
}

/** A bare point asked about as a loose thing of no size and no system. */
const POINT: Free = { kind: HOLE, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, m: 0, r: 0, tone: 0, heat: 0, lx: 0, ly: 0, lz: 0, alive: true, sx: 0, sy: 0, sr: 0 };
const DRAWN_ROUND: Vec = { x: 0, y: 0, z: 0 };
/**
 * TRUE BODIES: where a loose body (or a bare point: a crash's place, a line's dot) is drawn, in the numbers of `state.camera`, into `out`: in a system's own
 * ruler by the very sum the picture uses (`freeInFrame`), so what is projected or flown to from outside the drawing lands where the body is seen. Out in
 * the galaxy's ruler, and with the gear off, its own place.
 */
export function seenPlace(state: StarState, b: Vec | Free, out: Vec): Vec {
  const body = 'kind' in b ? b : POINT;
  [out.x, out.y, out.z] = [b.x, b.y, b.z];
  const ruler = state.ruler;
  if (ruler.of < 0 || ruler.g === 1) return out;
  Object.assign(DRAWN_ROUND, rulerAt(state, ruler.of));
  freeInFrame(state, body, out, DRAWN_ROUND, ruler.g, ruler.of);
  return out;
}
const UNDRAWN: Vec = { x: 0, y: 0, z: 0 };
const UNDRAWN_SUN: Vec = { x: 0, y: 0, z: 0 };
/** The sun a loose body is drawn round in this ruler: its own system's (a planet let loose), else the ruler's; its place, and into `UNDRAWN_SUN` where that is drawn. */
function drawnRound(state: StarState, body: Free): Vec {
  const k = body.kind === PLANET && body.of !== undefined ? body.of >> 4 : state.ruler.of;
  const [system, off] = [state.systems[k], state.sb.off];
  const sun = { x: system.x + off[k * 3], y: system.y + off[k * 3 + 1], z: system.z + off[k * 3 + 2] };
  inFrameOf(state, sun.x, sun.y, sun.z, k, UNDRAWN_SUN);
  return sun;
}
/** Whether what the hand holds has to be taken back through the widening: in a system's own ruler with the true width on. */
const handWidened = (state: StarState): boolean => state.ruler.of >= 0 && state.ruler.g !== 1 && sunIn(state) !== 1;
/**
 * TRUE BODIES: `seenPlace` backwards: `at`, a place under the hand in a system's own ruler, becomes the place `body` (null: a bare point) has to be at to be
 * drawn there. Returns that place's distance from the sun over the drawn one's: what a speed of the hand is times that, to look as fast. 1, and `at` as it
 * was, with the true width off or out in the galaxy's ruler.
 */
export function fromDrawn(state: StarState, body: Free | null, at: Vec): number {
  if (!handWidened(state)) return 1;
  const held = body ?? POINT;
  const sun = drawnRound(state, held);
  const [cx, cy, cz] = [UNDRAWN_SUN.x, UNDRAWN_SUN.y, UNDRAWN_SUN.z];
  const [dx, dy, dz] = [at.x - cx, at.y - cy, at.z - cz];
  const away = Math.hypot(dx, dy, dz);
  if (!(away > 1e-9)) return 1;
  Object.assign(DRAWN_ROUND, rulerAt(state, state.ruler.of));
  // (A thing is never drawn nearer its sun than it is, and farther the farther it is: halved in on.)
  let [least, most] = [0, 1];
  for (let n = 0; n < 30; n += 1) {
    const share = (least + most) / 2;
    [UNDRAWN.x, UNDRAWN.y, UNDRAWN.z] = [sun.x + dx * share, sun.y + dy * share, sun.z + dz * share];
    freeInFrame(state, held, UNDRAWN, DRAWN_ROUND, state.ruler.g, state.ruler.of);
    if (Math.hypot(UNDRAWN.x - cx, UNDRAWN.y - cy, UNDRAWN.z - cz) < away) least = share;
    else most = share;
  }
  [at.x, at.y, at.z] = [sun.x + dx * most, sun.y + dy * most, sun.z + dz * most];
  return most;
}
/** The same share for a body where it is now (`fromDrawn`'s): a throw's speed on the screen, times this, is its speed. */
export function handShare(state: StarState, body: Free): number {
  if (!handWidened(state)) return 1;
  const sun = drawnRound(state, body);
  seenPlace(state, body, UNDRAWN);
  const drawn = Math.hypot(UNDRAWN.x - UNDRAWN_SUN.x, UNDRAWN.y - UNDRAWN_SUN.y, UNDRAWN.z - UNDRAWN_SUN.z);
  const own = Math.hypot(body.x - sun.x, body.y - sun.y, body.z - sun.z);
  return drawn > 1e-9 && own > 1e-9 ? Math.min(1, own / drawn) : 1;
}
/**
 * TRUE BODIES: a moon of world `p` of system `k` at `moon`, its world at `world` (both today's places), as the picture draws it, into `out`: its world out by the
 * sun's ramp, itself out from its world by the moons' (`stretched`, in the frame): a sinking moon's press, rail and mark.
 */
export function moonDrawn(state: StarState, world: Vec, moon: Vec, k: number, p: number, out: Vec): Vec {
  const [system, off] = [state.systems[k], state.sb.off];
  const [sx, sy, sz] = [system.x + off[k * 3], system.y + off[k * 3 + 1], system.z + off[k * 3 + 2]];
  const orbit = { x: world.x - sx, y: world.y - sy, z: world.z - sz };
  const hung = { x: moon.x - world.x, y: moon.y - world.y, z: moon.z - world.z };
  inFrameOf(state, sx, sy, sz, k, out);
  const was = IN_FRAME.on;
  IN_FRAME.on = true;
  stretched(state, system, system.planets[p], out.x, out.y, out.z, orbit, hung, out);
  IN_FRAME.on = was;
  return out;
}

/** G1: STARS as this galaxy draws it (outside OMEGA always 1, so plain STARFIELDPLUS never moves a dot). */
// (The frame's spread: STARS x SUN, as SCALE-STRETCH 17.3 divides a system's drawing by both; SUN is TRUE BODIES' own switch, 1 as shipped.)
const starsOf = (state: StarState): number => (state.features.omega === true ? RATIOS.STARS * RATIOS.SUN : 1);
/** G1: whose ruler a visit puts the camera in: the followed system's; the galaxy's for a heart, a spot, no visit, the gear off. */
function rulerWanted(state: StarState): number {
  const visit = state.visit;
  if (starsOf(state) === 1) return -1;
  if (visit === null) {
    // (RUSH flies, and leans to its fly-bys, in the galaxy's numbers: an attended system waits until it is over.)
    const k = state.ruler.attend;
    return k >= 0 && k < state.systems.length && !state.rushing ? k : -1;
  }
  if (visit.heart !== undefined || visit.spot !== undefined) return -1;
  return visit.system;
}
/**
 * G1 (rule 2, "the camera changes rulers"): close work held on system `k` from outside a visit (an edited system's held camera,
 * a flight to a crash in it) wants that system's ruler, as a visit does: asked for here, and changed at once, so the camera
 * read or written after it is in that system's numbers (its worlds at their places, today's sizes) and nothing on the screen
 * moves. -1: the galaxy's again. A visit's own ruler comes first; the gear off: nothing changes.
 */
export function attendTo(state: StarState, k: number): void {
  state.ruler.attend = k;
  syncRuler(state);
}
/** G1: where the sun whose ruler the camera is in is (its place, its shove, the repeat the visit took it at). */
const RULER_AT: Vec = { x: 0, y: 0, z: 0 };
function rulerAt(state: StarState, k: number): Vec {
  const sun = state.systems[k];
  const ruler = state.ruler;
  RULER_AT.x = sun.x + state.sb.off[k * 3] + ruler.ox;
  RULER_AT.y = sun.y + state.sb.off[k * 3 + 1] + ruler.oy;
  RULER_AT.z = sun.z + state.sb.off[k * 3 + 2] + ruler.oz;
  return RULER_AT;
}
/** Everything kept in the camera's own numbers, taken `by` times as far from `f`. */
function rescaleAbout(state: StarState, f: Vec, by: number): void {
  for (const p of state.visit?.from === undefined ? [state.camera, state.lastCamera] : [state.camera, state.lastCamera, state.visit.from]) {
    p.x = f.x + (p.x - f.x) * by;
    p.y = f.y + (p.y - f.y) * by;
    p.z = f.z + (p.z - f.z) * by;
  }
}
/**
 * G1 THE STAR GULF (SCALE-STRETCH 17.2 rule 2): the camera changes rulers where a visit starts and ends, a change of units with
 * nothing on the screen moving. Inside a system its numbers are the system's own (NEAR_PLANE, the limb, TERRAIN's radii keep
 * their meaning) and the rest of the galaxy is STARS times as far; out in the galaxy they are the galaxy's and every system is
 * drawn STARS times smaller. `at`: the sun's place as the visit took it (`goTo`'s), else where it is. Nothing happens with the
 * gear off: the ruler is the galaxy's and stays so.
 */
export function syncRuler(state: StarState, at?: Vec, want = rulerWanted(state)): void {
  const g = starsOf(state);
  const ruler = state.ruler;
  if (ruler.of === want && (want < 0 || ruler.g === g)) return;
  if (ruler.of >= 0 && ruler.of < state.systems.length) rescaleAbout(state, rulerAt(state, ruler.of), 1 / ruler.g);
  if (want >= 0) {
    const sun = state.systems[want];
    const k3 = want * 3;
    ruler.ox = at === undefined ? (state.visit?.ox ?? 0) : at.x - sun.x - state.sb.off[k3];
    ruler.oy = at === undefined ? (state.visit?.oy ?? 0) : at.y - sun.y - state.sb.off[k3 + 1];
    ruler.oz = at === undefined ? (state.visit?.oz ?? 0) : at.z - sun.z - state.sb.off[k3 + 2];
    rescaleAbout(state, rulerAt(state, want), g);
  }
  ruler.of = want;
  ruler.g = want < 0 ? 1 : g;
  // What was seen a moment ago was in the other numbers: no streak across the change.
  state.lastX.fill(Number.NaN);
  state.dustX.fill(Number.NaN);
}
/**
 * G1: how much smaller than today a system is drawn in the camera's numbers: STARS in the galaxy's ruler (the gear on), 1 in a
 * system's (there every system keeps today's sizes, the others STARS times as far: `renderStars`). 1 with the gear off.
 */
const shrinkOf = (state: StarState): number => (state.ruler.of < 0 ? starsOf(state) : 1);

/** G1's galaxy camera (kept: nothing is made a frame). */
const GALAXY_CAMERA: Camera = { x: 0, y: 0, z: 0, yaw: 0, pitch: 0, focal: 1, fx: 0, fy: 0, fz: 1, rx: 1, ry: 0, rz: 0, ux: 0, uy: 1, uz: 0 };
/**
 * G1 THE STAR GULF (SCALE-STRETCH 17.2, 17.3): the camera the galaxy's own layers are drawn with. In a system's ruler the rest
 * of the galaxy is G times as far round the followed sun F; seeing it so from the camera is the very picture of seeing it as it
 * is from F + (camera - F) / G (a projection has no scale), so this camera is there, turned and with the lens of the real one.
 * Its depths are true galaxy distances, so every light and fade by distance reads the galaxy (rule 3). In the galaxy's ruler
 * (no visit, the gear off, outside OMEGA) it IS the real camera, the same object: every picture as before, dot for dot.
 */
function galaxyCamera(state: StarState): Camera {
  const ruler = state.ruler;
  if (ruler.of < 0 || ruler.g === 1) return state.camera;
  const c = state.camera;
  const f = rulerAt(state, ruler.of);
  Object.assign(GALAXY_CAMERA, c);
  GALAXY_CAMERA.x = f.x + (c.x - f.x) / ruler.g;
  GALAXY_CAMERA.y = f.y + (c.y - f.y) / ruler.g;
  GALAXY_CAMERA.z = f.z + (c.z - f.z) / ruler.g;
  return GALAXY_CAMERA;
}

/**
 * G1: the camera in the galaxy's own numbers, whichever ruler it works in: a copy (into `out`, else a new one), for code
 * that measures it against the galaxy's places (suns, holes, the cosmos). The gear off or no system's ruler: the camera as it is.
 */
export function galaxyCameraOf(state: StarState, out?: Camera): Camera {
  return Object.assign(out ?? ({} as Camera), galaxyCamera(state));
}
/**
 * G1: put the camera at a place given in the galaxy's own numbers (with any turn or lens given beside it, as they are):
 * into the followed system's ruler when it works in one. The gear off or no system's ruler: set as given.
 */
export function setGalaxyCamera(state: StarState, pose: Pick<Camera, 'x' | 'y' | 'z'> & Partial<Camera>): void {
  const c = state.camera;
  const [x, y, z] = [pose.x, pose.y, pose.z];
  Object.assign(c, pose);
  const ruler = state.ruler;
  if (ruler.of < 0 || ruler.g === 1) return;
  const f = rulerAt(state, ruler.of);
  c.x = f.x + (x - f.x) * ruler.g;
  c.y = f.y + (y - f.y) * ruler.g;
  c.z = f.z + (z - f.z) * ruler.g;
}

/** How many of its radii the camera is from the planet followed (Infinity: none followed). */
const followedAt: Vec = { x: 0, y: 0, z: 0 };
function followedRadii(state: StarState, size: number, camera: Camera = state.camera): number {
  const visit = state.visit;
  if (visit === null || visit.planet < 0) return Infinity;
  const system = state.systems[visit.system];
  const planet = system?.planets[visit.planet];
  if (planet === undefined) return Infinity;
  placeOnOrbit(planet, simTime(state), at);
  const off = state.sb.off;
  const k = visit.system * 3;
  const p = stretched(state, system, planet, system.x + off[k], system.y + off[k + 1], system.z + off[k + 2], at, NO_MOON, followedAt);
  return Math.hypot(p.x - camera.x, p.y - camera.y, p.z - camera.z) / (planet.radius * size);
}

type Pose = { x: number; y: number; z: number; yaw: number; pitch: number };

const poseOf = (camera: Camera): Pose => ({ x: camera.x, y: camera.y, z: camera.z, yaw: camera.yaw, pitch: camera.pitch });
/** Slow at both ends. */
const ease = (k: number): number => k * k * (3 - 2 * k);
/** An angle part of the way to another, the short way round. */
const turnToward = (from: number, to: number, k: number): number => from + Math.atan2(Math.sin(to - from), Math.cos(to - from)) * k;
/** How far a visit's orbit tips up or down (its pitch, either way). */
const PITCH_MOST_ORBIT = 1.35;
const clampPitch = (pitch: number): number => Math.max(-PITCH_MOST_ORBIT, Math.min(PITCH_MOST_ORBIT, pitch));
/** THE 7a SWEEP, B3: close up, the most the view's own pitch is asked for (under the ±1.5 clamp, clear of its Euler swing). */
export const PITCH_MOST_CLOSE = 1.4;

/** How long the flight back to the drift's loop takes after WIDE, in seconds. */
const BACK_SECONDS = 2.2;

/** A system's middle as the camera sees it (where POWERS pushed it): in RUSH the repeat nearest the camera. */
function middleOf(state: StarState, k: number, rush: boolean, out: Vec): Vec {
  const system = state.systems[k];
  const { camera, sb } = state;
  const x = system.x + sb.off[k * 3];
  const y = system.y + sb.off[k * 3 + 1];
  const z = system.z + sb.off[k * 3 + 2];
  out.x = rush ? camera.x + wrap(x - camera.x, REPEAT) : x;
  out.y = rush ? camera.y + wrap(y - camera.y, REPEAT_UP) : y;
  out.z = rush ? camera.z + wrap(z - camera.z, REPEAT) : z;
  return out;
}

const visitAt: Vec = { x: 0, y: 0, z: 0 };
const orbitAt: Vec = { x: 0, y: 0, z: 0 };

/** What the camera looks at in a visit: the sun, or the planet it follows, where it is now. */
function visitTarget(state: StarState, visit: Visit, out: Vec): Vec {
  if (visit.spot !== undefined) {
    out.x = visit.spot.x;
    out.y = visit.spot.y;
    out.z = visit.spot.z;
    return out;
  }
  const system = state.systems[visit.system];
  const off = state.sb.off;
  out.x = system.x + off[visit.system * 3] + visit.ox;
  out.y = system.y + off[visit.system * 3 + 1] + visit.oy;
  out.z = system.z + off[visit.system * 3 + 2] + visit.oz;
  if (visit.heart !== undefined) seenAt(state, visit.heart.x, visit.heart.y, visit.heart.z, out);
  if (visit.planet >= 0) {
    const planet = system.planets[visit.planet];
    placeOnOrbit(planet, simTime(state), orbitAt);
    // (SECTION 24: at the full width, where the world will be when the camera gets there, whatever its system's gear is now.)
    stretched(state, system, planet, out.x, out.y, out.z, orbitAt, NO_MOON, out, true);
  }
  return out;
}

/** TO THE HEART: how much of the view's width its black disc takes on arrival (a spiral's, HOME's: 18%; a giant's: 25%), and at the nearest. */
const heartShare = (r: number): number => Math.min(0.25, Math.max(0.16, 0.18 + (r - 10) * 0.0125));
export const HEART_NEAREST = 0.44;

/** Whether this state's giant hole is drawn GRAND (OMEGA's; never in RUSH, whose cosmos repeats). */
const grandly = (state: StarState): boolean => GRAND.on && state.features.omega && !state.rushing;

/**
 * The wheel's notch out at OMEGA's giant hole, as a factor of the distance (a notch in goes the same way back): HEART_WHEEL's
 * share of a notch from ARRIVE_AT in (as it always was), growing smoothly to OMEGA's whole notch at HEART_STEP_TO times as
 * far; null where it is not the heart's. CYCLICAL's road takes it too (`../cyclical/road.ts`), so a roll out goes back the
 * way a roll in came.
 */
export function heartStep(state: StarState, visit: Visit): number | null {
  if (visit.heart === undefined || !grandly(state)) return null;
  const k = Math.min(1, Math.max(0, Math.log(Math.max(1, visit.zoom)) / Math.log(HEART_STEP_TO)));
  return Math.pow(1.22, HEART_WHEEL * (1 - k)) * Math.pow(1.25, k);
}

/** How far out the camera sits: the whole system in view for a sun, the planet and its moons for a planet; times the zoom. */
function visitDistance(state: StarState, visit: Visit, values: Values, room: number, zoom = visit.zoom): number {
  const system = state.systems[visit.system];
  // GRAND (`./grand.ts`): so many of the hole's own radii, farther for a small bare patch of desk.
  if (visit.heart !== undefined && grandly(state)) return radiiOff(grandRadius(visit.heart.r), ARRIVE_AT) * Math.max(1, Math.min(state.w, state.h) / 2 / Math.max(8, room)) * zoom;
  if (visit.heart !== undefined) return ((visit.heart.r * state.camera.focal) / (heartShare(visit.heart.r) * Math.min(state.w / 2, (room * state.w) / Math.min(state.w, state.h)))) * zoom;
  const size = sizeOf(state, values);
  // How far from its middle what is shown reaches: the whole system, or a planet and its moons.
  let extent: number;
  // (G2: the system drawn SUN times as wide; a visit that follows a SPOT, the galaxy's middle a dive arrives on, is in the GALAXY's ruler and keeps today's width here: with the last system's reach x 52 in its unit zoomMost fell to its floor and the camera arrived farther out than the galaxy's far end, so the hand-over's depth dropped: STARFIELD, 2026-12-19.)
  if (visit.planet < 0) extent = system.reach * (visit.spot !== undefined ? 1 : sunIn(state)) * 1.1 + system.radius * size * 2;
  else {
    const planet = system.planets[visit.planet];
    if (readableIn(state)) {
      // RT3, THE FRAMINGS (rule 8): the sum as it is worked with the true sun off, the SIZE knob's own number and the moons where that draws them; then
      // the camera that many times nearer. So the world is as wide on the screen as it always was on arrival, and nothing is drawn bigger than it is.
      const knob = 0.5 + 0.5 * num(values, 'size');
      const rails = values.moons === true && planet.moons.length > 0 ? (planet.moons[planet.moons.length - 1].a + moonsOut(planet, knob)) * 1.15 : 0;
      return (((Math.max(planet.radius * knob * 3.5, rails) + 0.3) / knob) * state.camera.focal * zoom) / Math.max(8, room);
    }
    const moons = values.moons === true && planet.moons.length > 0 ? (planet.moons[planet.moons.length - 1].a + (state.features.omega ? moonsOut(planet, size) : 0)) * moonScaleOf(state, planet) * 1.15 : 0;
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
export const ZOOM_SYSTEM = 6;
export const PULL_FAR = 3400;
const PULL_FAR_RUSH = 380;
/** The bracket's corners, in cells from the sun followed, and its light at full strength. */
export const BRACKET = 4;
const BRACKET_LIGHT = 0.55;

/** RT3: the outermost moon's rail, at its true distance, takes this share of the view's half-width in "a world with its moons". */
export const MOONS_FRAME = 0.8;
/**
 * A WORLD WITH ITS MOONS (rule 8): the zoom at which its outermost moon's rail is MOONS_FRAME of the view. Null with the true sun off, for a sun, and
 * for a world with no moon (or the moons switched off).
 */
export function zoomMoons(state: StarState, visit: Visit, values: Values): number | null {
  if (!readableIn(state) || visit.planet < 0 || visit.heart !== undefined || values.moons !== true) return null;
  const planet = state.systems[visit.system].planets[visit.planet];
  if (planet.moons.length === 0) return null;
  const last = planet.moons[planet.moons.length - 1];
  const room = Math.max(8, Number.isNaN(state.aim.r) ? Math.min(state.w, state.h) / 2 : state.aim.r);
  const away = ((last.a * (1 + last.e) + moonsOut(planet, sizeOf(state, values))) * moonScaleOf(state, planet) * state.camera.focal) / (MOONS_FRAME * room);
  return away / Math.max(1e-6, visitDistance(state, visit, values, room, 1));
}
/** How far out a planet's own visit goes: ZOOM_SYSTEM; at true sizes to its moons' framing, when that is farther (the wheel stops there, and steps out to its sun from there). */
const planetMost = (state: StarState, visit: Visit, values: Values): number => Math.max(ZOOM_SYSTEM, zoomMoons(state, visit, values) ?? 0);

/** How far out the wheel may take this visit: `planetMost` for a planet, the PULL-BACK's end for a sun. */
export function zoomMost(state: StarState, visit: Visit, values: Values): number {
  if (visit.planet >= 0) return planetMost(state, visit, values);
  const room = Number.isNaN(state.aim.r) ? Math.min(state.w, state.h) / 2 : state.aim.r;
  const unit = visitDistance(state, visit, values, room) / visit.zoom;
  // R12: a galaxy with a portrait ends where it is as big as the cosmos's oval of it.
  const farthest = state.portrait !== null ? farEnd(state.portrait, state.camera.focal) : PULL_FAR * state.span;
  // G1: those are galaxy distances; a sun's visit is in its system's ruler, where the galaxy is STARS times as far.
  const g = visit.heart === undefined && visit.spot === undefined ? starsOf(state) : 1;
  return Math.max(ZOOM_SYSTEM, ((state.rushing ? PULL_FAR_RUSH : farthest) * g) / Math.max(1e-6, unit));
}

/**
 * R12's roll, 0 to 1, at zoom `shown` of a visit whose pull-back ends at `most`: by how far out the camera is in the GALAXY
 * (G1: a sun's visit zooms in its system's ruler, the galaxy STARS times as far, so its zooms are taken back to the galaxy's;
 * the first STARS times out from the system is the gulf, the roll not begun). The gear off: `outwards` as it was.
 */
export function outOf(state: StarState, visit: Visit, shown: number, most: number): number {
  // (Section 24: the gulf is STARS rolls of the zoom, not STARS x SUN: the unit already carries the true sun width (`visitDistance`), so the
  // roll starts as far out in the galaxy as it does with the true width off.)
  const g = visit.heart === undefined && visit.spot === undefined ? starsOf(state) / sunIn(state) : 1;
  return outwards(shown / g, ZOOM_SYSTEM, most / g);
}

/** R12: how far out the view is now: by the zoom drawn, and eased across from the last visit's through a flight (or back to the drift's loop). */
function outerStep(state: StarState, values: Values): number {
  const { outer, visit, portrait } = state;
  if (portrait === null) return 0;
  if (outer.visit !== visit) [outer.visit, outer.from] = [visit, outer.p];
  if (state.rushing) outer.p = 0;
  else if (visit === null) outer.p = outer.from * ease(Math.max(0, state.back / BACK_SECONDS));
  else {
    const p = visit.planet >= 0 ? 0 : outOf(state, visit, visit.shown, zoomMost(state, visit, values));
    outer.p = outer.from + (p - outer.from) * ease(visit.arrive);
    // (OMEGA's road: another sun followed is a little differently far out; made up over a few steps, so nothing jumps.)
    if (outer.slip !== undefined && outer.slip !== 0) {
      outer.p = Math.min(1, Math.max(0, outer.p + outer.slip));
      outer.slip = Math.abs(outer.slip) < 1e-3 ? 0 : outer.slip * 0.9;
    }
  }
  if (outer.p <= RISE_FROM) outer.side = visit !== null && visit.pitch > 0 ? 1 : -1;
  return outer.p;
}

/**
 * SKYLINE (R1201-40 push 3; Luke, 2026-12-01: "make it so planets have atmospheres and you can zoom up real close", and
 * 2026-12-02, to "how close can you zoom on a planet?": "Skyline (Recommended)"). On a planet the wheel goes on past the old
 * nearest zoom (0.2) until the camera is SKYLINE planet radii from its middle: the planet then reaches past the screen's edges
 * and the view tips up as it comes, so its curved edge, the air glowing on it, lies across the top third with space above.
 * The tipping starts at SKY_FROM radii. A sun's nearest zoom stays 0.2.
 */
export const SKYLINE = 1.1;
const SKY_FROM = 2.4;
const ZOOM_NEAREST = 0.2;
/** From this many radii in, the planet followed is drawn at its true size close up (blended over one radius). */
const LIMB_FROM = 4;

/** A planet's radius as drawn (its SIZE knob counted). */
const radiusOf = (state: StarState, visit: Visit, values: Values): number => state.systems[visit.system].planets[visit.planet].radius * sizeOf(state, values);

/** How near the wheel may take this visit: 0.2 for a sun, and for a planet as near as SKYLINE (nearer than 0.2). */
export function zoomLeast(state: StarState, visit: Visit, values: Values): number {
  if (visit.heart !== undefined) {
    // TO THE HEART: in to where its disc is as big as it gets (`HEART_NEAREST` of the height, in radius), and no nearer.
    const unit = visitDistance(state, visit, values, Number.isNaN(state.aim.r) ? Math.min(state.w, state.h) / 2 : state.aim.r) / visit.zoom;
    if (grandly(state)) return Math.min(1, radiiOff(grandRadius(visit.heart.r), NEAREST_AT) / Math.max(1e-6, unit));
    return Math.min(1, (visit.heart.r * state.camera.focal) / (state.h * HEART_NEAREST) / Math.max(1e-6, unit));
  }
  if (visit.planet < 0) {
    // SECTION 24: at the true width a sun is come up to by its own radii (its disc 62 cells across its radius as at width 1), not by a share of a unit grown about 52 times.
    if (sunIn(state) === 1 || visit.spot !== undefined) return ZOOM_NEAREST;
    const unit = visitDistance(state, visit, values, Number.isNaN(state.aim.r) ? Math.min(state.w, state.h) / 2 : state.aim.r) / visit.zoom;
    const sunR = sunRadiusOf(state.sb, state.systems[visit.system], visit.system) * sizeOf(state, values);
    return Math.min(ZOOM_NEAREST, (sunR * state.camera.focal) / (62 * Math.max(1e-6, unit)));
  }
  // INTO THE AIR (DESCENT push 4): on down past SKYLINE to AIR_LOW (`air.ts`: the height over the ground follows the zoom).
  if (AIR.on) return skylineZoom(state, visit, values) * AIR_SHARE_LEAST;
  return Math.min(ZOOM_NEAREST, skylineZoom(state, visit, values));
}

/** The zoom that puts the camera SKYLINE radii from the planet visited's middle. */
function skylineZoom(state: StarState, visit: Visit, values: Values): number {
  const room = Number.isNaN(state.aim.r) ? Math.min(state.w, state.h) / 2 : state.aim.r;
  const unit = visitDistance(state, visit, values, room) / visit.zoom;
  return (SKYLINE * radiusOf(state, visit, values)) / Math.max(1e-6, unit);
}

/** How far into the PULL-BACK a visit is, 0 (at ZOOM_SYSTEM or nearer) to 1 (three times as far out and on). */
const pulledBack = (visit: Visit | null, drawn = false): number => {
  if (visit === null || visit.planet >= 0) return 0;
  const zoom = drawn ? visit.shown : visit.zoom;
  return zoom <= ZOOM_SYSTEM ? 0 : Math.min(1, Math.log(zoom / ZOOM_SYSTEM) / Math.log(3));
};

/**
 * Where on the screen a visit is shown: the middle of the biggest bare square of desk, clear of the site window, the windows
 * open on the desk and the bars (the whole screen when the site window is put away), and that square's half-width. Worked out
 * again only when the windows move.
 */
const GRAIN = 4;
let spotFor: readonly Box[] | null = null;
let spotW = 0;
let spotH = 0;
const spot = { x: 0, y: 0, r: 0 };
let spotGrid = new Uint16Array(0);
function bareSpot(w: number, h: number, solids: readonly Box[]): typeof spot {
  if (solids === spotFor && w === spotW && h === spotH) return spot;
  [spotFor, spotW, spotH] = [solids, w, h];
  const gw = Math.ceil(w / GRAIN);
  const gh = Math.ceil(h / GRAIN);
  if (spotGrid.length < gw * gh) spotGrid = new Uint16Array(gw * gh);
  const grid = spotGrid;
  let [best, bx, by] = [0, 0, 0];
  const centred = (gx: number, gy: number, size: number) => Math.abs((gx + 1 - size / 2) * GRAIN - w / 2) + Math.abs((gy + 1 - size / 2) * GRAIN - h / 2);
  for (let gy = 0; gy < gh; gy += 1) {
    for (let gx = 0; gx < gw; gx += 1) {
      const x0 = gx * GRAIN;
      const y0 = gy * GRAIN;
      const covered = solids.some((box) => x0 < box.x1 && x0 + GRAIN > box.x0 && y0 < box.y1 && y0 + GRAIN > box.y0);
      const n = gy * gw + gx;
      // The biggest bare square with this grain at its bottom right corner.
      grid[n] = covered ? 0 : gx === 0 || gy === 0 ? 1 : 1 + Math.min(grid[n - 1], grid[n - gw], grid[n - gw - 1]);
      // Of the biggest, the one nearest the middle of the screen.
      if (grid[n] > best || (grid[n] === best && centred(gx, gy, best) < centred(bx, by, best))) [best, bx, by] = [grid[n], gx, gy];
    }
  }
  const side = best * GRAIN;
  if (side < Math.min(w, h) * 0.12) {
    // Hardly any desk showing: the middle of the screen, as if there were no windows.
    [spot.x, spot.y, spot.r] = [w / 2, h / 2, Math.min(w, h) / 2];
  } else [spot.x, spot.y, spot.r] = [(bx + 1) * GRAIN - side / 2, (by + 1) * GRAIN - side / 2, side / 2];
  return spot;
}

const aimAt: Projected = { sx: 0, sy: 0, depth: 0 };

/**
 * Turns the camera (no roll) so a point shows exactly at a spot on the screen: the ray through the spot, f + a·right + b·up,
 * points at it. Its rise fixes the pitch (sin p + b·cos p, over the ray's length, is the point's rise); then the yaw turns
 * what is left round to it. A point too nearly straight up or down to reach gets as near as the pitch's ±1.5 allows.
 */
function aimExactly(camera: Camera, at: Vec, sx: number, sy: number, w: number, h: number): void {
  const a = (sx - w / 2) / camera.focal;
  const b = -(sy - h / 2) / camera.focal;
  const [dx, dy, dz] = [at.x - camera.x, at.y - camera.y, at.z - camera.z];
  const away = Math.hypot(dx, dy, dz);
  if (away <= 0) return;
  const rise = ((dy / away) * Math.sqrt(1 + a * a + b * b)) / Math.sqrt(1 + b * b);
  const pitch = Math.max(-1.5, Math.min(1.5, Math.asin(Math.max(-1, Math.min(1, rise))) - Math.atan(b)));
  const yaw = Math.atan2(dx, dz) - Math.atan2(a, Math.cos(pitch) - b * Math.sin(pitch));
  // The same way round as before (the yaw is never wrapped elsewhere: a flight away turns from it).
  camera.yaw += Math.atan2(Math.sin(yaw - camera.yaw), Math.cos(yaw - camera.yaw));
  camera.pitch = pitch;
  aimCamera(camera);
}

/** The camera's frame turned to look straight at a point: forward to it, right and up as near the camera's as can be. */
const face = { rx: 1, ry: 0, rz: 0, ux: 0, uy: 1, uz: 0, fx: 0, fy: 0, fz: 1 };
function facingFrame(camera: Camera, x: number, y: number, z: number): void {
  let [fx, fy, fz] = [x - camera.x, y - camera.y, z - camera.z];
  const fl = Math.hypot(fx, fy, fz) || 1;
  [fx, fy, fz] = [fx / fl, fy / fl, fz / fl];
  const rf = camera.rx * fx + camera.ry * fy + camera.rz * fz;
  let [rx, ry, rz] = [camera.rx - fx * rf, camera.ry - fy * rf, camera.rz - fz * rf];
  const rl = Math.hypot(rx, ry, rz) || 1;
  [rx, ry, rz] = [rx / rl, ry / rl, rz / rl];
  const uf = camera.ux * fx + camera.uy * fy + camera.uz * fz;
  const ur = camera.ux * rx + camera.uy * ry + camera.uz * rz;
  const [ux, uy, uz] = [camera.ux - fx * uf - rx * ur, camera.uy - fy * uf - ry * ur, camera.uz - fz * uf - rz * ur];
  const ul = Math.hypot(ux, uy, uz) || 1;
  Object.assign(face, { rx, ry, rz, ux: ux / ul, uy: uy / ul, uz: uz / ul, fx, fy, fz });
}

/** Nearer than this (and behind) nothing is placed on the screen, even by `projectNear`. */
const NEAR_LEAST = 1e-3;
/**
 * As `project`, but also nearer than NEAR_PLANE: for the planet followed, which SKYLINE brings closer than that when it is a
 * small one (before, the smallest vanished at the nearest zoom). Only what is behind the camera, or at it, is left unplaced.
 */
function projectNear(camera: Camera, x: number, y: number, z: number, w: number, h: number, out: Projected): Projected {
  project(camera, x, y, z, w, h, out);
  if (out.depth >= NEAR_PLANE || out.depth <= NEAR_LEAST) return out;
  const [dx, dy, dz] = [x - camera.x, y - camera.y, z - camera.z];
  const scale = camera.focal / out.depth;
  out.sx = w / 2 + (dx * camera.rx + dy * camera.ry + dz * camera.rz) * scale;
  out.sy = h / 2 - (dx * camera.ux + dy * camera.uy + dz * camera.uz) * scale;
  return out;
}

/** Sets off for a system (and, from inside one, a planet of it or its sun), from wherever the camera is now. */
/**
 * AGE (R3): at age 1, a sun's heat is this much cooler (so in the 'sky' colours it is drawn redder: SUN_HEAT runs from
 * salmon up to light blue), this share of the suns are DWARF, and the holes this much larger (2.5 times). First picks:
 * OMEGA tunes them.
 */
export const AGE_COOL = 0.75;
export const AGE_DWARFS = 0.5;
export const AGE_HOLES = 1.5;

/** A sun's own fixed draw for ageing, 0..1: the same every time for the same system, so an older age only adds dwarfs. */
const ageDraw = (k: number): number => {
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
  const count = Math.min(state.systems.length, MOST_SYSTEMS);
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
  const grow = 1 + AGE_HOLES * (a ?? 0);
  state.holes = grow === 1 ? state.holesBorn : state.holesBorn.map((hole) => ({ ...hole, r: hole.r * grow }));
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
function keepAtlas(state: StarState, over = false): void {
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

/** OMEGA: a flight this far (the galaxy's units) takes `FLIGHT_SECONDS`; every doubling of that, `FLIGHT_DOUBLED` more. */
const FLIGHT_NEAR = 250;
const FLIGHT_SECONDS = 4;
const FLIGHT_DOUBLED = 1.5;
const FLIGHT_LONGEST = 9;
/** To another body of the same system, the shortest. */
const FLIGHT_SHORTEST = 2.5;

/** OMEGA: how many seconds a flight that long takes, so that far feels far; `same`: to a body of the system already at. */
export function flightSeconds(far: number, same: boolean): number {
  if (far > FLIGHT_NEAR) return Math.min(FLIGHT_LONGEST, FLIGHT_SECONDS + FLIGHT_DOUBLED * Math.log2(far / FLIGHT_NEAR));
  return same ? FLIGHT_SHORTEST + (FLIGHT_SECONDS - FLIGHT_SHORTEST) * (far / FLIGHT_NEAR) : FLIGHT_SECONDS;
}

export function goTo(state: StarState, k: number, values: Values, planet = -1, rolled = false): void {
  const rush = rushMode(values) || state.rushing;
  const system = state.systems[k];
  middleOf(state, k, rush, visitAt);
  const { camera } = state;
  const was = state.visit;
  const same = was !== null && was.system === k;
  // G1: the camera goes into this system's ruler now, so the flight starts from where it is in the numbers it ends in.
  if (!same) syncRuler(state, visitAt, starsOf(state) === 1 ? -1 : k);
  // Coming in from where the camera is: the orbit starts on the near side, a little above.
  const dx = visitAt.x - camera.x;
  const dz = visitAt.z - camera.z;
  const yaw = same ? was.yaw : Math.atan2(dx, dz);
  const pitch = same ? was.pitch : -0.32;
  const distance = Math.hypot(dx, visitAt.y - camera.y, dz);
  state.visit = {
    system: k,
    planet,
    yaw,
    pitch,
    // The wheel's nearness is kept only while it stays on the same body: a new one starts where it fits the view.
    zoom: same && was.planet === planet ? was.zoom : 1,
    shown: same && was.planet === planet ? was.shown : 1,
    swing: same && was.planet === planet ? was.swing : 0,
    // Which repeat: where it is seen, less where it is (POWERS may have pushed it).
    ox: visitAt.x - system.x - state.sb.off[k * 3],
    oy: visitAt.y - system.y - state.sb.off[k * 3 + 1],
    oz: visitAt.z - system.z - state.sb.off[k * 3 + 2],
    arrive: 0,
    // (By how far it is in the galaxy, whichever ruler the camera is in.)
    seconds: same ? 1.3 : 1.6 + Math.min(2.2, distance / state.ruler.g / 260),
    from: poseOf(camera),
  };
  // OMEGA, outside RUSH, not by the wheel: by how far off it is. (Looked at afresh from close by, what is already followed is soon there.)
  if (state.features.omega && !rush && !rolled) {
    state.visit.clicked = true;
    visitTarget(state, state.visit, visitAt);
    // (A flight from another system by how far it is in the galaxy; one inside the system by the system's own numbers.)
    const far = Math.hypot(visitAt.x - camera.x, visitAt.y - camera.y, visitAt.z - camera.z) / (same ? 1 : state.ruler.g);
    if (!same || was.planet !== planet || was.heart !== undefined || far > FLIGHT_NEAR) state.visit.seconds = flightSeconds(far, same);
  }
  if (state.features.omega && planet >= 0) toDaySide(state, state.visit, values);
  // M1: the flight's first frame turns from where the last visit looked (its own facing: the camera as drawn has the road's
  // leftover turn on it, which the road adds again on top). Not from the ground: the terrain camera held the view there, and
  // `looked` is where the orbit last looked (the first frame then turns from the camera as drawn, `visitStep`).
  if (state.features.omega && was !== null && was.looked !== undefined && (was.terrain === undefined || was.terrain === null)) {
    state.visit.looked = [was.looked[0], was.looked[1], was.looked[2]];
    state.visit.behind = true;
  }
  // OMEGA: a planet of what the road follows keeps the cell its sun was kept at (`keptAt`, `stepOut`).
  if (state.features.omega && planet >= 0 && was !== null && was.system === k && was.off !== undefined) {
    Object.assign(state.visit, { off: was.off, trail: was.trail ?? [], twist: was.twist });
  }
  if (!state.visited.includes(k)) state.visited.push(k);
  // DISCOVERY: the first time ever (in this browser) is a find, and written down.
  if (state.atlas[k] === 0) {
    state.atlas[k] = 1;
    state.atlasCount += 1;
    state.newFind = k;
    keepAtlas(state);
  }
  state.back = 0;
  state.hyper = 0;
}

/** OMEGA: a roll or a drag ends a flight where it is: what it was going to stays what is followed, looked at from there. */
function endFlight(state: StarState, values: Values): void {
  const { visit, camera } = state;
  if (visit === null || visit.clicked !== true || visit.arrive >= 1) return;
  visitTarget(state, visit, visitAt);
  const room = Number.isNaN(state.aim.r) ? Math.min(state.w, state.h) / 2 : state.aim.r;
  const off = () => Math.hypot(visitAt.x - camera.x, visitAt.y - camera.y, visitAt.z - camera.z) / Math.max(1e-6, visitDistance(state, visit, values, room, 1));
  if (visit.planet < 0) state.halt?.(state, visit, values);
  if (visit.arrive >= 1) return;
  visitTarget(state, visit, visitAt);
  const [dx, dy, dz] = [visitAt.x - camera.x, visitAt.y - camera.y, visitAt.z - camera.z];
  const zoom = Math.max(zoomLeast(state, visit, values), off());
  // (The view only turns the rest of the way to face it.)
  state.visit = { ...visit, yaw: Math.atan2(dx, dz), pitch: clampPitch(Math.atan2(dy, Math.hypot(dx, dz))), zoom, shown: zoom, swing: 0, from: poseOf(camera), arrive: 0, seconds: END_SECONDS, clicked: false };
}
const END_SECONDS = 1.2;

const sunward: Vec = { x: 0, y: 0, z: 0 };
/** How far round from straight under its sun a planet is first seen from, in radians: the sun behind you and off to one side. */
const DAY_ASIDE = 0.62;
/** How fast the view goes round with it after that, in radians a second, to keep to its day side. */
const DAY_TURN = 0.45;

/** The pitch that looks down the way the sun (`out` away, `sunward`) shines on a planet, from a little above it. */
const dayPitch = (out: number): number => clampPitch(Math.max(-0.9, Math.min(0.9, Math.asin(Math.max(-1, Math.min(1, sunward.y / out))) * 0.85 - 0.16)));

/**
 * OMEGA: a planet is arrived at on its day side. The camera comes to rest between the planet and its sun, the sun behind it
 * and off to the side that is the shorter way round: never further from the planet than the sun is (the small inner ones are
 * seen from nearer than usual), and from further round still where that would be up against the sun.
 */
function toDaySide(state: StarState, visit: Visit, values: Values): void {
  const system = state.systems[visit.system];
  const planet = system.planets[visit.planet];
  if (planet === undefined) return;
  placeOnOrbit(planet, simTime(state), sunward);
  const yaw = Math.atan2(sunward.x, sunward.z);
  // (How far out it will be by then: one that goes round fast has gone a good way.)
  placeOnOrbit(planet, simTime(state) + visit.seconds * (values.backwards === true ? -1 : 1) * (state.simRate ?? num(values, 'time')), sunward);
  const out = Math.max(1e-6, Math.hypot(sunward.x, sunward.y, sunward.z));
  const size = sizeOf(state, values);
  // The bare patch and the view's width as they will be followed (flown straight to from roaming, neither is set yet).
  const room = Number.isNaN(state.aim.x) ? Math.min(state.w, state.h) / 2 : state.aim.r;
  const usual = visitDistance(state, visit, values, room, 1) * ((Math.max(state.w, state.h) * 0.55) / state.camera.focal);
  // (RT3: at true sizes a world close in to its sun is come to as near as the knob's size always made it, and its sun is as far off as it is drawn.)
  const [nearer, sunOut] = readableIn(state) ? [0.5 + 0.5 * num(values, 'size'), out * RATIOS.SUN] : [1, out];
  const distance = Math.min(usual, Math.max(out * 0.6, planet.radius * size * nearer * 3.2) / nearer);
  visit.first = visit.zoom = visit.shown = distance / usual;
  visit.swing = 0;
  visit.lean = visit.pitch = dayPitch(out);
  let aside = DAY_ASIDE;
  while (aside < 1.35 && Math.hypot(Math.cos(aside) * sunOut - distance, Math.sin(aside) * sunOut) < system.radius * size * 2.4) aside += 0.1;
  const away = (side: number): number => Math.abs(turnBetween(visit.yaw, yaw + side));
  visit.aside = away(aside) <= away(-aside) ? aside : -aside;
  visit.heading = visit.yaw = yaw + visit.aside;
}

/** Whether a planet passes inside its own sun (or within `room` of its radii), both as big as SIZE draws them. */
function swallowed(state: StarState, k: number, n: number, values: Values, room = 1.1, size = sizeOf(state, values)): boolean {
  const system = state.systems[k];
  const planet = system.planets[n];
  return planet.a * (1 - planet.e) < system.radius * size * room;
}
/** What FOLLOW takes a sun's size to be when it skips the worlds skimming it: the default SIZE's 3 (at true size the sun is drawn 3 times smaller, but the innermost worlds go round faster than the day side can be held, `DAY_TURN`). */
const FOLLOW_SKIM_SIZE = 3;

/** The way round from one heading to another, the short way. */
const turnBetween = (a: number, b: number): number => Math.atan2(Math.sin(b - a), Math.cos(b - a));

/**
 * The orbit's heading and pitch kept on the day side: at once while flying there (the planet goes on round its sun meanwhile), then
 * no faster than `DAY_TURN`, so the sky does not whirl round an inner planet. LOOK AROUND lets it be meanwhile.
 * Over once it has been turned by hand. Wheeled in, it goes on (and `keepOver` after it, down to the ground).
 */
function keepDay(state: StarState, visit: Visit): void {
  const planet = state.systems[visit.system].planets[visit.planet];
  if (planet === undefined) return;
  placeOnOrbit(planet, simTime(state), sunward);
  const line = Math.atan2(sunward.x, sunward.z);
  visit.ringside = ringside(state.systems, visit.system, visit.planet, visit.deck, line, sunward, equatorOf(state.systems, visit.system, visit.planet), visit.ringside ?? null);
  const turn = turnBetween(visit.yaw, line + (visit.ringside?.aside ?? visit.aside ?? 0));
  visit.yaw += visit.arrive < 1 ? turn : Math.max(-DAY_TURN / 60, Math.min(DAY_TURN / 60, turn));
  visit.heading = visit.yaw;
  const tip = (visit.ringside?.pitch ?? dayPitch(Math.max(1e-6, Math.hypot(sunward.x, sunward.y, sunward.z)))) - visit.pitch;
  visit.pitch += visit.arrive < 1 ? tip : Math.max(-DAY_TURN / 60, Math.min(DAY_TURN / 60, tip));
  visit.lean = visit.pitch;
}

/**
 * OMEGA, TO THE HEART: flown to the galaxy's giant hole, looked at as a sun is (`k`: a system beside it, whose readings the
 * visit gives). Nothing in a galaxy with none.
 */
export function goToHeart(state: StarState, k: number, values: Values): void {
  const heart = state.holes.find((hole) => hole.giant === true);
  if (heart === undefined || state.systems[k] === undefined) return;
  goTo(state, k, values);
  // (G1: the heart is the galaxy's: its flight is in the galaxy's numbers, so the camera leaves the system's ruler first.)
  syncRuler(state, undefined, -1);
  const visit = state.visit as Visit;
  const { camera } = state;
  seenAt(state, heart.x, heart.y, heart.z, visitAt);
  const [dx, dy, dz] = [visitAt.x - camera.x, visitAt.y - camera.y, visitAt.z - camera.z];
  visit.heart = heart;
  // GRAND: from already nearer than it is come to, on in, not back out.
  const unit = visitDistance(state, visit, values, Number.isNaN(state.aim.x) ? Math.min(state.w, state.h) / 2 : state.aim.r, 1);
  const zoom = grandly(state) ? Math.min(1, Math.max(zoomLeast(state, visit, values) * 1.5, (Math.hypot(dx, dy, dz) * 0.8) / unit)) : 1;
  Object.assign(visit, { yaw: Math.atan2(dx, dz), pitch: Math.max(-0.5, Math.min(-0.16, Math.atan2(dy, Math.hypot(dx, dz)))), zoom, shown: zoom, swing: 0, seconds: grandly(state) ? GRAND_SECONDS : HEART_SECONDS });
}
/** How long the flight to the heart takes. */
const HEART_SECONDS = 3;
const GRAND_SECONDS = 6;

/** Back to the wide view: the drift's loop (flown back to) or, in RUSH, on along the way the camera faces. */
export function leaveVisit(state: StarState): void {
  if (state.visit === null) return;
  state.visit = null;
  syncRuler(state);
  // (In the galaxy's numbers: the drift's flight back is; a system attended keeps its ruler past the visit.)
  state.backFrom = poseOf(galaxyCamera(state));
  state.back = BACK_SECONDS;
  state.velocity = 0;
  state.lastX.fill(Number.NaN);
  state.dustX.fill(Number.NaN);
}

/** The systems in sight now (SYSTEMS), each with how far it is from a place. */
function nearestTo(state: StarState, values: Values, x: number, y: number, z: number, skip: readonly number[], test: (k: number) => boolean = () => true): number {
  const count = Math.min(state.systems.length, Math.round(num(values, 'systems')));
  const rush = rushMode(values) || state.rushing;
  // (G1: the place and the camera are in the camera's numbers; the suns are measured in the galaxy's.)
  const camera = galaxyCamera(state);
  if (state.ruler.of >= 0) {
    const f = rulerAt(state, state.ruler.of);
    const g = state.ruler.g;
    [x, y, z] = [f.x + (x - f.x) / g, f.y + (y - f.y) / g, f.z + (z - f.z) / g];
  }
  let best = -1;
  let bestScore = Infinity;
  for (let k = 0; k < sunTop(state, count); k += 1) {
    if (!sunOn(state, k, count)) continue; // SKY
    if (skip.includes(k) || state.sb.how[k] === GONE || !test(k)) continue;
    middleOf(state, k, rush, visitAt);
    const dx = visitAt.x - x;
    const dy = visitAt.y - y;
    const dz = visitAt.z - z;
    const d = Math.hypot(dx, dy, dz);
    // Ahead counts for more than behind: the nearest one you can see, rather than one just over your shoulder.
    const ahead = (visitAt.x - camera.x) * camera.fx + (visitAt.y - camera.y) * camera.fy + (visitAt.z - camera.z) * camera.fz;
    const score = d * (ahead > 0 ? 1 : 2.5);
    if (score < bestScore) [best, bestScore] = [k, score];
  }
  return best;
}

/**
 * The FIND and POWERS keys, the wheel and the keyboard (`../../components/backdrops/CanvasBackdrop.tsx` hands the last two
 * in).
 */
export function actOn(state: StarState, action: string, values: Values, env?: EngineEnv): void {
  const visit = state.visit;
  if (state.features.omega && stormAct(state.storms, action, visit)) return;
  const { camera, sb } = state;
  const most = Math.round(num(values, 'planets'));
  const random = env?.random ?? Math.random;
  const here = visit === null ? null : visitTarget(state, visit, { x: 0, y: 0, z: 0 });
  // TERRAIN H3: while the terrain camera holds the view, the wheel, the zoom keys, the arrows and ESC are its (ESC climbs back
  // up to the hand-over, where H2's back-out gives the view to the orbit; the next ESC leaves). Every other key as ever.
  const terrain = visit?.terrain;
  if (terrain !== undefined && terrain !== null) {
    const c = terrain.c;
    const [u, v] = terrainPoint(state, env);
    if (action === 'wide') return void cameraClimb(c, CAMERA_FROM);
    if (action === 'wheel-in' || action === 'wheel-out') return void cameraWheel(c, action === 'wheel-in' ? TERRAIN_NOTCH : -TERRAIN_NOTCH, u, v);
    if (action === 'zoom-in' || action === 'zoom-out') return void cameraWheel(c, action === 'zoom-in' ? TERRAIN_KEY_NOTCHES : -TERRAIN_KEY_NOTCHES, 0, 0);
    if (action === 'left' || action === 'right' || action === 'up' || action === 'down') terrain.sun = null;
    if (action === 'left' || action === 'right') return void cameraPan(c, action === 'left' ? -TERRAIN_PAN : TERRAIN_PAN, 0);
    if (action === 'up' || action === 'down') return void cameraPan(c, 0, action === 'up' ? TERRAIN_PAN : -TERRAIN_PAN);
  }
  // THE ESC CLIMB REMEMBERED (`features.terrain` only, coordinator-1206's ruling on CYCLICAL's drive): any zoom forgets it.
  if (visit !== null && state.features.terrain && (action === 'zoom-in' || action === 'zoom-out' || action === 'wheel-in' || action === 'wheel-out')) visit.climbed = false;
  switch (action) {
    case 'nova': {
      // The sun you are at, or the nearest one ahead, blows apart.
      const k = visit !== null && sb.how[visit.system] === WHOLE ? visit.system : nearestTo(state, values, camera.x, camera.y, camera.z, [], (n) => sb.how[n] === WHOLE);
      if (k >= 0) {
        nova(sb, state.systems[k], k, most, simTime(state), random);
        novaInGas(state, k);
      }
      return;
    }
    case 'hole': {
      // A black hole: beside the system you are at (off to the right, as far out again as its planets go), or ahead of you.
      const at = { x: 0, y: 0, z: 0 };
      if (visit !== null && here !== null) {
        const out = state.systems[visit.system].reach * 1.6 + 6;
        [at.x, at.y, at.z] = [here.x + camera.rx * out, here.y + camera.ry * out, here.z + camera.rz * out];
      } else [at.x, at.y, at.z] = [camera.x + camera.fx * 70, camera.y + camera.fy * 70, camera.z + camera.fz * 70];
      toUniverse(state, at);
      addFree(sb, HOLE, at, { x: 0, y: 0, z: 0 }, 25, 1.2, 0, 0);
      return;
    }
    case 'shower': {
      // A dozen planets thrown in from the sides, across what you look at.
      const depth = holdDepth(state, values, state.w / 2, state.h / 2);
      const from = { x: 0, y: 0, z: 0 };
      const to = { x: 0, y: 0, z: 0 };
      for (let n = 0; n < 12; n += 1) {
        const left = n % 2 === 0;
        underScreen(camera, state.w, state.h, left ? -state.w * 0.1 : state.w * 1.1, state.h * (0.15 + random() * 0.7), depth * (0.8 + random() * 0.4), from);
        underScreen(camera, state.w, state.h, state.w * (0.3 + random() * 0.4), state.h * (0.3 + random() * 0.4), depth, to);
        fromDrawn(state, null, from);
        fromDrawn(state, null, to);
        const dx = to.x - from.x;
        const dy = to.y - from.y;
        const dz = to.z - from.z;
        const length = Math.hypot(dx, dy, dz) || 1;
        // Fast enough to cross the view in about four seconds.
        const speed = (length / 4) * (0.8 + random() * 0.5);
        toUniverse(state, from);
        addFree(sb, PLANET, from, { x: (dx / length) * speed, y: (dy / length) * speed, z: (dz / length) * speed }, 0.06, 0.2 + random() * 0.35, random(), 0);
      }
      return;
    }
    case 'clear':
      clearSandbox(sb);
      // R3: CLEAR puts back what POWERS did, not the galaxy's age.
      if (state.age !== undefined) {
        state.agedDwarf.fill(0);
        ageStars(state, state.age);
      }
      return;
    case 'nearest': {
      const k = nearestTo(state, values, camera.x, camera.y, camera.z, visit === null ? [] : [visit.system]);
      if (k >= 0) goTo(state, k, values);
      return;
    }
    case 'next': {
      // A tour: the nearest one not yet seen on it, from where you are; when every one has been seen, it starts again.
      const from = here ?? camera;
      // OMEGA: suns with planets first, round and round them; those without only where there are no others.
      const full = (n: number): boolean => state.sb.how[n] === WHOLE && state.systems[n].planets.length > 0;
      let k = nearestTo(state, values, from.x, from.y, from.z, state.visited, state.features.omega ? full : undefined);
      if (k < 0 && state.features.omega) {
        const again = visit === null ? [] : [visit.system];
        k = nearestTo(state, values, from.x, from.y, from.z, again, full);
        if (k >= 0) state.visited = again;
        else k = nearestTo(state, values, from.x, from.y, from.z, state.visited);
      }
      if (k < 0) {
        state.visited = visit === null ? [] : [visit.system];
        k = nearestTo(state, values, from.x, from.y, from.z, state.visited);
      }
      if (k >= 0) goTo(state, k, values);
      return;
    }
    case 'big': {
      // The nearest of the fullest systems: as many planets as PLANETS lets a sun keep (six at most asked).
      const want = Math.min(6, most);
      const k = nearestTo(state, values, camera.x, camera.y, camera.z, visit === null ? [] : [visit.system], (n) => state.sb.how[n] === WHOLE && state.systems[n].planets.length >= want);
      if (k >= 0) goTo(state, k, values);
      return;
    }
    case 'unseen': {
      // The nearest sun never visited (in this browser): the goal of the atlas.
      const from = here ?? camera;
      const k = nearestTo(state, values, from.x, from.y, from.z, visit === null ? [] : [visit.system], (n) => state.atlas[n] === 0 && state.sb.how[n] === WHOLE);
      if (k >= 0) goTo(state, k, values);
      return;
    }
    case 'photo':
      // PHOTO (`./photo.ts`): the sky as it is on the screen, saved as a picture.
      photographer.current?.();
      return;
    case 'forget':
      state.atlas.fill(0);
      state.atlasCount = 0;
      state.newFind = -1;
      if (state.atlasWait !== 'none') state.atlasWait = 'forgot';
      keepAtlas(state, true);
      return;
    case 'follow': {
      // Each planet in turn, outward, then the sun again. Out in the open: the nearest system first.
      if (visit === null) {
        actOn(state, 'nearest', values);
        return;
      }
      const planets = state.sb.how[visit.system] === WHOLE ? Math.min(most, state.systems[visit.system].planets.length) : 0;
      let next = visit.planet + 1 < planets ? visit.planet + 1 : -1;
      // OMEGA: not one skimming its sun, drawn as big as SIZE makes it (round in seconds, and nothing else in the picture),
      // while there are others; nor ever one its sun has swallowed.
      if (state.features.omega) {
        let room = 1.1;
        const skim = sunIn(state) === 1 ? sizeOf(state, values) : Math.max(sizeOf(state, values), FOLLOW_SKIM_SIZE);
        for (let n = 0; n < planets; n += 1) if (!swallowed(state, visit.system, n, values, 1.6, skim)) room = 1.6;
        while (next >= 0 && swallowed(state, visit.system, next, values, room, skim)) next = next + 1 < planets ? next + 1 : -1;
      }
      goTo(state, visit.system, values, next);
      return;
    }
    case 'wide':
      // INTO THE AIR: down in a planet's air, ESC (WIDE) climbs back up to SKYLINE first; the next one leaves.
      if (AIR.on && visit !== null && visit.planet >= 0) {
        const skyline = skylineZoom(state, visit, values);
        // With `features.terrain` (CYCLICAL OMEGA's) a climb is remembered: SKYLINE follows the bare patch of desk, which eases
        // for a second or two after the windows move, so a second ESC could find itself under it again and climb again
        // (CYCLICAL's drive: hide and show every window, then two ESCs did not leave). STARFIELDPLUS as frozen: as ever.
        if (visit.zoom < skyline * 0.999 && !(state.features.terrain && visit.climbed === true)) {
          visit.zoom = skyline;
          if (state.features.terrain) visit.climbed = true;
          return;
        }
      }
      leaveVisit(state);
      return;
    case 'zoom-in':
    case 'zoom-out':
      if (visit !== null) visit.zoom = Math.max(zoomLeast(state, visit, values), Math.min(zoomMost(state, visit, values), visit.zoom * (action === 'zoom-in' ? 0.82 : 1.22)));
      return;
    case 'wheel-in':
    case 'wheel-out':
      wheelAt(state, action === 'wheel-in', values, env?.pointer ?? null);
      return;
    case 'left':
    case 'right':
    case 'up':
    case 'down': {
      const [sideways, upward] = action === 'left' ? [-0.18, 0] : action === 'right' ? [0.18, 0] : action === 'up' ? [0, 0.12] : [0, -0.12];
      if (visit !== null) {
        visit.yaw += sideways;
        visit.pitch = clampPitch(visit.pitch - upward);
      } else if (rushMode(values)) {
        camera.yaw += sideways;
        camera.pitch = Math.max(-1.2, Math.min(1.2, camera.pitch + upward));
        aimCamera(camera);
      } else state.gaze += sideways;
      return;
    }
    default:
  }
}

/** One step of a visit: the flight there, then the orbit round what it looks at, turned by a drag (`dx`, `dy`) or by itself. */
function visitStep(state: StarState, values: Values, env: EngineEnv, dx: number, dy: number): void {
  const visit = state.visit as Visit;
  const { camera } = state;
  // TERRAIN H2: below CAMERA_FROM the terrain camera holds the view, until it climbs back out (then the orbit, this frame).
  if (visit.terrain !== undefined && visit.terrain !== null && terrainStep(state, visit, visit.terrain, values, env)) return;
  // M1: a flight's first frame turns from where the view looked last frame, as every frame after it does (it turned to its
  // body at once: up to 85 degrees in a frame).
  if (state.features.omega && visit.looked === undefined && visit.arrive === 0 && Math.hypot(camera.fx, camera.fy, camera.fz) > 0.5) {
    visit.looked = [camera.fx, camera.fy, camera.fz];
    visit.behind = true;
  }
  if (state.dragX !== null) {
    // Held (nothing in the hand: that is POWERS, and the drag moves it, not the view): the drag turns the view round it.
    visit.yaw += (dx / Math.max(1, state.w)) * 5;
    visit.pitch = clampPitch(visit.pitch - (dy / Math.max(1, state.h)) * 3.5);
  } else if (visit.aside !== undefined && visit.heading === visit.yaw && visit.lean === visit.pitch) keepDay(state, visit);
  else if (state.sb.grab === null) {
    // Nobody holding it: it turns slowly round by itself (faster or the other way with LOOK AROUND).
    visit.yaw += ((0.05 + (num(values, 'spin') / 100) * 0.3) / 60) * deckEase(visit.deck);
  }
  if (state.features.omega && state.storms.ride !== null && visit.planet >= 0) rideOrbit(state.storms, skyNow(state), visit, skylineZoom(state, visit, values), PITCH_MOST_ORBIT, dx !== 0 || dy !== 0);
  // The flight there keeps the clock, not TIME: a slow universe does not make a slow trip.
  visit.arrive = Math.min(1, visit.arrive + 1 / 60 / visit.seconds);
  // OMEGA's road, in a galaxy drawn from outside: no view turns by itself, and what is followed may be kept off the middle.
  const road = state.turn !== undefined && state.portrait !== null;
  // BOUNCE: the zoom drawn follows where the wheel set it going, on a spring (at once under reduced motion). In OMEGA (M1,
  // SCALE-STRETCH section 7): one easing of the zoom's logarithm with no overshoot, as the cosmos's own web follows its wheel,
  // and never more than MOST_ZOOM a frame however hard the wheel is flung (the rest follows on).
  if (state.features.omega) easeZoom(visit, env.still === true);
  else springStep(visit, env.still === true);
  const target = visitTarget(state, visit, visitAt);
  camera.focal = Math.max(state.w, state.h) * 0.55;
  const spotNow = bareSpot(state.w, state.h, env.solids);
  const bare = state.aim;
  if (Number.isNaN(bare.x) || visit.arrive < 1) [bare.x, bare.y, bare.r] = [spotNow.x, spotNow.y, spotNow.r];
  else {
    bare.x += (spotNow.x - bare.x) * 0.06;
    bare.y += (spotNow.y - bare.y) * 0.06;
    bare.r += (spotNow.r - bare.r) * 0.06;
  }
  // R12: from outside the view rises over the disc and turns from the sun followed to the galaxy's middle (0, 0, 0).
  const outside = outerStep(state, values);
  if (state.portrait !== null) {
    Object.assign(state.outer.sun, target);
    const left = road ? 1 : 1 - aimOf(outside);
    // (G1: the middle where the frame draws it; in a system's ruler, its g times as far from that sun. The gear off: 0, 0, 0.)
    const f = state.ruler.of >= 0 ? rulerAt(state, state.ruler.of) : null;
    const [mx, my, mz] = f === null ? [0, 0, 0] : [f.x * (1 - state.ruler.g), f.y * (1 - state.ruler.g), f.z * (1 - state.ruler.g)];
    [target.x, target.y, target.z] = [mx + (target.x - mx) * left, my + (target.y - my) * left, mz + (target.z - mz) * left];
  }
  // SKYLINE: never nearer a planet's middle than SKYLINE radii (a bare patch of desk growing would otherwise bring it in).
  const radius = visit.planet >= 0 ? radiusOf(state, visit, values) : 0;
  const plain = visitDistance(state, visit, values, bare.r, visit.shown);
  // INTO THE AIR (DESCENT push 4): nearer than SKYLINE the height over the ground follows the zoom, down to AIR_LOW.
  const distance = AIR.on && radius > 0 ? airDistance(plain, radius) : Math.max(plain, SKYLINE * radius);
  visit.deck = state.features.omega && GROUND.on && radius > 0 && visit.arrive >= 1 && deckOf(state.systems, visit.system, visit.planet) !== NO_DECK ? distance / radius : undefined;
  // And the view tips to look across the planet as it goes down: the horizon from a third of the way down toward the middle.
  const across = AIR.on && radius > 0 ? 1 - TILT * descentOf(distance / radius) : 1;
  // Nearer than SKY_FROM radii the view tips up as it comes: at SKYLINE the planet's edge lies a third of the way down the
  // bare patch (its middle far below the screen, `limb` cells down from that edge: the true size of a ball seen this close).
  const near = radius > 0 ? Math.min(1, Math.max(0, (SKY_FROM - distance / radius) / (SKY_FROM - SKYLINE))) : 0;
  const limb = near > 0 ? camera.focal / Math.sqrt(Math.max(1e-4, (distance / radius) ** 2 - 1)) : 0;
  // THE 7a SWEEP, B3: close up the view tips up past the line to the planet's middle by `tip` (to put that middle `limb` cells
  // under the bare patch, the horizon on the screen). With the orbit dragged round under the planet that asked for more than
  // the pitch's ±1.5: it stopped short, the horizon left the top and the screen was all ground, looking down, the Euler turn
  // swinging near the clamp. So the orbit's pitch is held where the view needs no more than PITCH_MOST_CLOSE.
  if (near > 0) {
    const tip = Math.atan((bare.y - state.h / 2 + near * (limb - (bare.r / 3) * across)) / camera.focal);
    const kept = visit.lean === visit.pitch;
    visit.pitch = Math.min(visit.pitch, Math.max(-PITCH_MOST_ORBIT, PITCH_MOST_CLOSE - tip));
    if (kept) visit.lean = visit.pitch;
  }
  // Where the orbit puts the camera: out from the target, against the way it looks.
  if (road && settled(outside) <= 0) visit.turned = 0;
  const pitch = state.portrait === null ? visit.pitch : road ? roadPitch(state.portrait, outside, visit.pitch, state.outer.side, PITCH_MOST_ORBIT, visit.turned ?? 0) : pitchOf(state.portrait, outside, visit.pitch, state.outer.side, PITCH_MOST_ORBIT);
  const cos = Math.cos(pitch);
  const fx = Math.sin(visit.yaw) * cos;
  const fy = Math.sin(pitch);
  const fz = Math.cos(visit.yaw) * cos;
  const k = ease(visit.arrive);
  const from = visit.from;
  camera.x = from.x + (target.x - fx * distance - from.x) * k;
  camera.y = from.y + (target.y - fy * distance - from.y) * k;
  camera.z = from.z + (target.z - fz * distance - from.z) * k;
  if (k < 1 && state.features.omega) {
    if (visit.heart !== undefined) heartFlight(camera, from, target, fx, fy, fz, distance, visit.arrive);
    else if (visit.planet >= 0) roundSun(state, visit, camera, target, fx, fy, fz, distance);
  }
  // Turning to face it early in the flight, then looking at it all the way (on arrival that is the orbit's own heading).
  const lx = target.x - camera.x;
  const ly = target.y - camera.y;
  const lz = target.z - camera.z;
  const lookYaw = Math.atan2(lx, lz);
  const lookPitch = Math.atan2(ly, Math.hypot(lx, lz));
  const facing = ease(Math.min(1, visit.arrive / 0.3));
  camera.yaw = turnToward(from.yaw, lookYaw, facing);
  camera.pitch = from.pitch + (lookPitch - from.pitch) * facing;
  aimCamera(camera);
  // Then turned a little so what it looks at sits in the bare patch of desk, not behind a window (two small corrections).
  // (What OMEGA's road keeps where it was pointed at is turned to there by `state.turn`, afterwards.)
  const bareward = road ? 1 - keptAt(visit) : 1;
  let [asideX, asideY] = [(bare.x - state.w / 2) * facing * bareward, (bare.y - state.h / 2 + near * (limb - (bare.r / 3) * across)) * facing * bareward];
  // GRAND: near enough, the hole's top edge is what is looked at (`sunk`).
  if (visit.heart !== undefined && grandly(state)) asideY += sunk(grandRadius(visit.heart.r), Math.hypot(lx, ly, lz), camera.focal, state.h) * facing;
  // R12: the roll at the far end turns the screen about its middle, so it is put where the roll takes it to that patch.
  const roll = state.portrait === null ? 0 : rollOf(state.portrait, outside);
  if (roll !== 0) [asideX, asideY] = [asideX * Math.cos(roll) + asideY * Math.sin(roll), asideY * Math.cos(roll) - asideX * Math.sin(roll)];
  const [wantX, wantY] = [state.w / 2 + asideX, state.h / 2 + asideY];
  for (let n = 0; n < 2 && facing > 0; n += 1) {
    projectNear(camera, target.x, target.y, target.z, state.w, state.h, aimAt);
    if (aimAt.depth <= NEAR_LEAST) break;
    camera.yaw += Math.atan((aimAt.sx - wantX) / camera.focal);
    camera.pitch = Math.max(-1.5, Math.min(1.5, camera.pitch - Math.atan((aimAt.sy - wantY) / camera.focal)));
    aimCamera(camera);
  }
  // Close up beside a window (SKYLINE and the air: the planet's middle far below a narrow bare patch at the side) the two fall
  // short, since a turn sideways while looking steeply up moves it less than it says: the horizon missed the screen and the
  // whole sky was the planet's face (DESCENT push 4's drive, 2026-12-04). There (close up only: farther out the two did as
  // they always have) it is turned exactly instead.
  if (facing > 0 && near > 0) {
    projectNear(camera, target.x, target.y, target.z, state.w, state.h, aimAt);
    if (aimAt.depth > NEAR_LEAST && (Math.abs(aimAt.sx - wantX) >= 0.5 || Math.abs(aimAt.sy - wantY) >= 0.5)) aimExactly(camera, target, wantX, wantY, state.w, state.h);
  }
  // M1 (SCALE-STRETCH): in OMEGA a flight's view turns no more than MOST_TURN a frame, and once there it eases on till it has
  // caught up. Passing the planet it flew to close by, sideways, it swung 72 degrees in a frame and the corrections made 104.
  // Held still (less motion asked for), it is there at once, as the zoom is.
  if (state.features.omega) {
    const was = visit.looked;
    if (env.still === true) visit.behind = false;
    else if (k < 1 || visit.behind === true) visit.behind = was !== undefined && mostTurn(camera, was[0], was[1], was[2]);
    visit.looked = [camera.fx, camera.fy, camera.fz];
  }
  // TERRAIN H2, THE HAND-OVER: the first frame nearer than CAMERA_FROM radii, the terrain camera takes the view from here, from
  // just where the orbit put it (this frame drawn through it already).
  if (radius > 0 && distance / radius < CAMERA_FROM && terrainCanFollow(state, visit)) handOver(state, visit, target, radius, distance);
  // How fast the camera moves, for the dust and the streaks (G1: in the galaxy's numbers, whichever ruler the camera is in).
  state.velocity = (Math.hypot(camera.x - state.lastCamera.x, camera.y - state.lastCamera.y, camera.z - state.lastCamera.z) * 60) / state.ruler.g;
}

/** M1: the most a flight's view turns in a frame (the scale check holds every frame to 10 degrees). */
const MOST_TURN = (2.4 * Math.PI) / 180;
/** Turns the camera back toward the way it looked last frame so it has turned at most MOST_TURN; true when it was held. */
function mostTurn(camera: Camera, lastFx: number, lastFy: number, lastFz: number): boolean {
  const angle = Math.acos(Math.max(-1, Math.min(1, camera.fx * lastFx + camera.fy * lastFy + camera.fz * lastFz)));
  if (!(angle > MOST_TURN)) return false;
  // (Turned right round: held where it looked, till the next frame says which way.)
  if (Math.sin(angle) < 1e-6) {
    camera.yaw = Math.atan2(lastFx, lastFz);
    camera.pitch = Math.asin(Math.max(-1, Math.min(1, lastFy)));
    aimCamera(camera);
    return true;
  }
  // Along the great circle from the last facing toward this one, MOST_TURN of the way.
  const [a, b] = [Math.sin(angle - MOST_TURN) / Math.sin(angle), Math.sin(MOST_TURN) / Math.sin(angle)];
  const [x, y, z] = [lastFx * a + camera.fx * b, lastFy * a + camera.fy * b, lastFz * a + camera.fz * b];
  camera.yaw = Math.atan2(x, z);
  camera.pitch = Math.asin(Math.max(-1, Math.min(1, y / Math.hypot(x, y, z))));
  aimCamera(camera);
  return true;
}

/** OMEGA: the zoom drawn follows the wheel as the cosmos's web does (0.3 of the way a thirtieth of a second, on its logarithm). */
const ROAD_EASE = 1 - Math.sqrt(0.7);
/** M1: the most the zoom drawn moves in a frame (C's 1.2x: what is followed grows or shrinks no faster on the screen). */
const MOST_ZOOM = Math.log(1.2);
function easeZoom(visit: Visit, still: boolean): void {
  visit.swing = 0;
  if (still || !(visit.shown > 0)) {
    visit.shown = visit.zoom;
    return;
  }
  const goal = Math.log(visit.zoom);
  const now = Math.log(visit.shown);
  const was = now - goal;
  const next = Math.abs(was) > 1e-4 ? goal + was * (1 - ROAD_EASE) : goal;
  visit.shown = Math.exp(now + Math.max(-MOST_ZOOM, Math.min(MOST_ZOOM, next - now)));
}

/** OMEGA's road: how much of `Visit.off` is kept: all of it out in the pull-back, none once the system fits the bare patch. */
export function keptAt(visit: Visit): number {
  if (visit.off === undefined || visit.arrive < 1) return 0;
  // A planet the road went to: centred close in, its sun given back to the road's cell by its far zoom (DIVE.md rule 2).
  if (visit.planet >= 0) return ease(Math.min(1, Math.log(Math.max(1, visit.shown)) / Math.log(ZOOM_SYSTEM)));
  return ease(Math.min(1, Math.max(0, Math.log2(visit.shown) / 2)));
}

/**
 * TO THE HEART's flight: off at once, and nearer by the same share every moment (so a hole a thousand times as far off as
 * it ends swells all the way, not in the last half second), easing in at the end; round it from the side it set off on.
 */
function heartFlight(camera: Camera, from: Pose, target: Vec, fx: number, fy: number, fz: number, distance: number, arrive: number): void {
  const t = 1 - (1 - arrive) * (1 - arrive);
  const [ax, ay, az] = [from.x - target.x, from.y - target.y, from.z - target.z];
  const start = Math.max(1e-3, Math.hypot(ax, ay, az));
  const [x, y, z] = [(ax / start) * (1 - t) - fx * t, (ay / start) * (1 - t) - fy * t, (az / start) * (1 - t) - fz * t];
  const length = Math.hypot(x, y, z);
  const far = Math.exp(Math.log(start) * (1 - t) + Math.log(distance) * t);
  if (length < 1e-3) return;
  camera.x = target.x + (x / length) * far;
  camera.y = target.y + (y / length) * far;
  camera.z = target.z + (z / length) * far;
}

/**
 * A flight to a planet goes round its sun, never through it or up against it: as TO THE HEART's does round the hole, nearer
 * its sun by the same share every moment (from where it set off to where it ends), turning round it at a steady rate from
 * the side it set off on to the side it ends on. (It was the straight line, pushed out onto a ball round the sun where it
 * came too near: where the line ran close to the sun's middle the push threw the camera across the ball, 11 units and 34
 * degrees in a frame, the sun 34 to 367 cells. Luke, 2026-12-12: "i need the scale to be entirely retained".)
 */
const drawnAt: Vec = { x: 0, y: 0, z: 0 };
const flownPast: Vec = { x: 0, y: 0, z: 0 };
function roundSun(state: StarState, visit: Visit, camera: Camera, target: Vec, fx: number, fy: number, fz: number, distance: number): void {
  const system = state.systems[visit.system];
  const off = state.sb.off;
  const [sx, sy, sz] = [system.x + off[visit.system * 3] + visit.ox, system.y + off[visit.system * 3 + 1] + visit.oy, system.z + off[visit.system * 3 + 2] + visit.oz];
  const { from } = visit;
  const [ax, ay, az] = [from.x - sx, from.y - sy, from.z - sz];
  const [ex, ey, ez] = [target.x - fx * distance - sx, target.y - fy * distance - sy, target.z - fz * distance - sz];
  const start = Math.hypot(ax, ay, az);
  const end = Math.hypot(ex, ey, ez);
  if (start < 1e-3 || end < 1e-3) return;
  const [ux, uy, uz] = [ax / start, ay / start, az / start];
  const cos = Math.max(-1, Math.min(1, (ux * ex + uy * ey + uz * ez) / end));
  // The way round: toward where it ends, square to where it set off (any square way when the two are opposite).
  let [px, py, pz] = [ex / end - ux * cos, ey / end - uy * cos, ez / end - uz * cos];
  let side = Math.hypot(px, py, pz);
  if (side < 1e-6) {
    [px, py, pz] = Math.abs(uy) < 0.9 ? [-uz, 0, ux] : [0, uz, -uy];
    side = Math.hypot(px, py, pz);
  }
  const angle = Math.acos(cos);
  const at = (a: number, out: Vec): Vec => {
    const k = ease(a);
    const far = Math.exp(Math.log(start) * (1 - k) + Math.log(end) * k);
    const [c, s] = [Math.cos(angle * k) * far, (Math.sin(angle * k) * far) / side];
    [out.x, out.y, out.z] = [sx + ux * c + px * s, sy + uy * c + py * s, sz + uz * c + pz * s];
    return out;
  };
  // And no frame of it brings the sun or a planet of the system nearer by more than CLOSING: where one would, the flight is
  // held back (to the most it may go) that frame. (The hop past a planet: 4.27 to 3.38 away in a frame.)
  // (Nearer as it is drawn: by its depth along the view (the way the camera looked last frame), for one off to the side grows
  // as its depth closes, passed by; one behind or level with the camera, by how far it is.)
  const time = simTime(state);
  const [lx, ly, lz] = [camera.fx, camera.fy, camera.fz];
  const nearer = (p: Vec, q: Vec, bx: number, by: number, bz: number): boolean => {
    const [was, now] = [(bx - p.x) * lx + (by - p.y) * ly + (bz - p.z) * lz, (bx - q.x) * lx + (by - q.y) * ly + (bz - q.z) * lz];
    if (was > NEAR_PLANE && now * CLOSING < was) return true;
    return Math.hypot(q.x - bx, q.y - by, q.z - bz) * CLOSING < Math.hypot(p.x - bx, p.y - by, p.z - bz);
  };
  const near = (p: Vec, q: Vec): boolean => {
    if (nearer(p, q, sx, sy, sz)) return false;
    for (const planet of system.planets) {
      placeOnOrbit(planet, time, orbitAt);
      const b = stretched(state, system, planet, sx, sy, sz, orbitAt, NO_MOON, flownPast);
      if (nearer(p, q, b.x, b.y, b.z)) return false;
    }
    return true;
  };
  const before = Math.max(0, visit.arrive - 1 / 60 / visit.seconds);
  const was = at(before, flownWas);
  // What earlier frames were held back is made up now where it may be (so a flight keeps its time when it can).
  visit.arrive = Math.min(1, visit.arrive + (owed.get(visit) ?? 0));
  owed.delete(visit);
  if (!near(was, at(visit.arrive, flownNow))) {
    let [lo, hi] = [before, visit.arrive];
    for (let n = 0; n < 14; n += 1) {
      const mid = (lo + hi) / 2;
      if (near(was, at(mid, flownNow))) lo = mid;
      else hi = mid;
    }
    // (A quarter of the frame's way at the least: a flight never stops short of where it goes.)
    const wanted = visit.arrive;
    visit.arrive = Math.max(lo, before + (visit.arrive - before) * 0.25);
    owed.set(visit, wanted - visit.arrive);
  }
  at(visit.arrive, camera);
}
/** A flight's most closing on any body in a frame: the coordinator's 1.25 on the screen, less a margin for the view's own turn as it goes. */
const CLOSING = 1.2;
const flownWas: Vec = { x: 0, y: 0, z: 0 };
/** How much of its way each flight to a planet was held back by CLOSING, to make up later (a new flight is a new visit). */
const owed = new WeakMap<Visit, number>();
const flownNow: Vec = { x: 0, y: 0, z: 0 };

/** H2: the terrain camera made from the orbit camera as it is now, and this frame's pose put through it. */
function handOver(state: StarState, visit: Visit, target: Vec, radius: number, distance: number): void {
  const { camera } = state;
  facingFrame(camera, target.x, target.y, target.z);
  const held = { ...face };
  const m = planetTurn(held, state, visit.system, visit.planet);
  const out = [camera.x - target.x, camera.y - target.y, camera.z - target.z];
  const length = Math.hypot(out[0], out[1], out[2]) || 1;
  const dir = toPlanet(m, out[0] / length, out[1] / length, out[2] / length);
  const up = toPlanet(m, camera.ux, camera.uy, camera.uz);
  const c = cameraFromOrbit(dir, up, distance / radius, TERRAIN_FLOOR);
  c.fovHalf = Math.atan(state.h / 2 / Math.max(1, camera.focal));
  visit.terrain = { c, system: visit.system, planet: visit.planet, face: held, basis: newBasis(), sky: newBasis(), turning: false, lastX: 0, lastY: 0, sun: null, late: 0, slowing: slowing(held, state, visit.system, visit.planet) };
  if (visit.aside !== undefined) {
    visit.terrain.sun = sunOver(state, visit.terrain);
    visit.terrain.late = Math.max(0, angleOf(c.g, visit.terrain.sun) - DAY_ASIDE);
  }
  // The orbit looks a little above the middle as it nears SKYLINE (its tip): that much more of the user's own tilt, so the
  // first frame looks just where the orbit's last did (TERRAIN's camera starts looking at the middle).
  const [f0x, f0y, f0z] = [camera.fx, camera.fy, camera.fz];
  placeFromTerrain(state, visit, visit.terrain, target, radius);
  const tip = Math.atan2(f0x * camera.ux + f0y * camera.uy + f0z * camera.uz, f0x * camera.fx + f0y * camera.fy + f0z * camera.fz);
  c.user += tip;
  c.userAim = c.user;
  placeFromTerrain(state, visit, visit.terrain, target, radius);
}

/** Which way the sun is from the planet the terrain camera is over, in the planet's own frame. */
function sunOver(state: StarState, terrain: TerrainView): [number, number, number] {
  const planet = state.systems[terrain.system].planets[terrain.planet];
  placeOnOrbit(planet, simTime(state), sunward);
  const out = -Math.max(1e-6, Math.hypot(sunward.x, sunward.y, sunward.z));
  return toPlanet(planetTurn(terrain.face, state, terrain.system, terrain.planet), sunward.x / out, sunward.y / out, sunward.z / out);
}

/** How fast the terrain camera goes round to the day on the way down, in radians a second. */
const DOWN_TURN = 0.8;
/** The heights (in radii over the ground) the day side is kept above: wholly from the first, not at all under the second. */
const KEEP_DAY = { from: 0.5, gone: 0.04 };

/**
 * OMEGA, a planet arrived at on its day side (`keepDay`): coming down to it, the terrain camera goes on round with the sun
 * while it is high, less and less as it nears the ground, where time is slow: so you land by day. Where the ground takes
 * over by night (a planet near a big sun, `toDaySide`; one that goes round its sun faster than `keepDay` turns), the way back
 * to day is made on the way down. Let go by a hand on it.
 */
function keepOver(state: StarState, visit: Visit, terrain: TerrainView, values: Values): void {
  if (terrain.sun === null) return;
  const c = terrain.c;
  if (c.held !== null || terrain.turning) {
    terrain.sun = null;
    return;
  }
  const was = terrain.sun;
  const sun = (terrain.sun = sunOver(state, terrain));
  const high = Math.min(1, Math.max(0, (Math.log(awayOf(c) - 1) - Math.log(KEEP_DAY.gone)) / Math.log(KEEP_DAY.from / KEEP_DAY.gone)));
  const held = ease(high);
  const went = angleOf(was, sun);
  turnFrom(c, was, sun, went * held);
  terrain.late += went * (1 - held);
  if (terrain.late <= 0 || held <= 0) return;
  // Never up against the sun: as far round as keeps the camera clear of it.
  const out = Math.hypot(sunward.x, sunward.y, sunward.z);
  const distance = awayOf(c) * radiusOf(state, visit, values);
  const clear = state.systems[terrain.system].radius * sizeOf(state, values) * 1.6;
  let least = DAY_ASIDE;
  while (least < 1.35 && Math.hypot(Math.cos(least) * out - distance, Math.sin(least) * out) < clear) least += 0.05;
  const round = Math.min(terrain.late, (DOWN_TURN / 60) * held, Math.max(0, angleOf(c.g, sun) - least));
  terrain.late -= round;
  turnFrom(c, c.g, sun, round);
}

/** The angle between two ways. */
const angleOf = (a: ArrayLike<number>, b: ArrayLike<number>): number => Math.atan2(Math.hypot(a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]), a[0] * b[0] + a[1] * b[1] + a[2] * b[2]);

/** The terrain camera taken round its planet by an angle, the way that goes from one way to another. */
function turnFrom(c: TerrainView['c'], from: ArrayLike<number>, to: ArrayLike<number>, angle: number): void {
  const [x, y, z] = [from[1] * to[2] - from[2] * to[1], from[2] * to[0] - from[0] * to[2], from[0] * to[1] - from[1] * to[0]];
  const across = Math.hypot(x, y, z);
  if (across < 1e-12 || angle === 0) return;
  const [cos, sin] = [Math.cos(angle), Math.sin(angle)];
  for (const v of [c.g, c.t, c.gAim, c.tAim]) {
    const k = ((x * v[0] + y * v[1] + z * v[2]) / across) * (1 - cos);
    const [a, b, d] = [v[0] * cos + ((y * v[2] - z * v[1]) / across) * sin + (x / across) * k, v[1] * cos + ((z * v[0] - x * v[2]) / across) * sin + (y / across) * k, v[2] * cos + ((x * v[1] - y * v[0]) / across) * sin + (z / across) * k];
    [v[0], v[1], v[2]] = [a, b, d];
  }
}

/**
 * With windows open the orbit looks aside, so the planet sits in the bare patch of desk (`state.aim`); TERRAIN's camera always
 * looks at its own middle. So the frame it is drawn through (and the scene camera with it) is turned aside by the same angle,
 * round its own down: the hand-over keeps the planet where the orbit had it (coordinator-1206, (b)). 0 with no windows.
 */
const lookAside = (state: StarState): number => (Number.isNaN(state.aim.x) ? 0 : Math.atan((state.aim.x - state.w / 2) / Math.max(1, state.camera.focal)));
function turnAside(b: CameraBasis, angle: number): void {
  if (angle === 0) return;
  const [c, s] = [Math.cos(angle), Math.sin(angle)];
  const [rx, ry, rz, fx, fy, fz] = [b.rx, b.ry, b.rz, b.fx, b.fy, b.fz];
  [b.rx, b.ry, b.rz] = [rx * c + fx * s, ry * c + fy * s, rz * c + fz * s];
  [b.fx, b.fy, b.fz] = [fx * c - rx * s, fy * c - ry * s, fz * c - rz * s];
}
/** A point on the screen as TERRAIN's own camera (not turned aside) sees it, in half-heights from the middle. */
function terrainUV(state: StarState, x: number, y: number): [number, number] {
  const half = Math.max(1, state.h / 2);
  const f = Math.max(1, state.camera.focal);
  const angle = lookAside(state);
  const [a, b] = [(x - state.w / 2) / f, (y - state.h / 2) / f];
  const z = a * Math.sin(angle) + Math.cos(angle);
  if (angle === 0 || z <= 1e-3) return [(a * f) / half, (b * f) / half];
  return [(((a * Math.cos(angle) - Math.sin(angle)) / z) * f) / half, ((b / z) * f) / half];
}

/** H2: the scene camera (stars, the other bodies, the sun) put where the terrain camera is, turned with the planet. */
function placeFromTerrain(state: StarState, visit: Visit, terrain: TerrainView, target: Vec, radius: number): void {
  const { camera } = state;
  cameraBasis(terrain.c, terrain.basis);
  turnAside(terrain.basis, lookAside(state));
  const sky = worldBasis(terrain.basis, planetTurn(terrain.face, state, visit.system, visit.planet), terrain.sky);
  camera.x = target.x + sky.px * radius;
  camera.y = target.y + sky.py * radius;
  camera.z = target.z + sky.pz * radius;
  Object.assign(camera, { rx: sky.rx, ry: sky.ry, rz: sky.rz, ux: -sky.dx, uy: -sky.dy, uz: -sky.dz, fx: sky.fx, fy: sky.fy, fz: sky.fz });
  // Its yaw and pitch only for what reads them (a flight back after WIDE starts from them); the roll is in the vectors.
  camera.yaw = Math.atan2(sky.fx, sky.fz);
  camera.pitch = Math.asin(Math.max(-1, Math.min(1, sky.fy)));
}

/**
 * H2 and H3: one step of the terrain camera, the pointer's input first (a press grabs the ground, SHIFT held turns the view;
 * let go, it glides). False once it has climbed back out past CAMERA_FROM: the orbit has its distance and direction back and
 * takes this frame.
 */
function terrainStep(state: StarState, visit: Visit, terrain: TerrainView, values: Values, env: EngineEnv): boolean {
  const { camera } = state;
  const c = terrain.c;
  if (terrain.system !== visit.system || terrain.planet !== visit.planet || !terrainCanFollow(state, visit)) {
    visit.terrain = null;
    return false;
  }
  camera.focal = Math.max(state.w, state.h) * 0.55;
  // The bare patch glides after the windows as it does for the orbit (the view's look aside goes with it).
  const spotNow = bareSpot(state.w, state.h, env.solids);
  const bare = state.aim;
  if (Number.isNaN(bare.x)) [bare.x, bare.y, bare.r] = [spotNow.x, spotNow.y, spotNow.r];
  else {
    bare.x += (spotNow.x - bare.x) * 0.06;
    bare.y += (spotNow.y - bare.y) * 0.06;
    bare.r += (spotNow.r - bare.r) * 0.06;
  }
  const fovHalf = Math.atan(state.h / 2 / camera.focal);
  const dt = 1 / 60;
  const pointer = env.pointer;
  const half = Math.max(1, state.h / 2);
  if (pointer !== null && pointer.down && state.sb.grab === null) {
    const [u, v] = terrainUV(state, pointer.x, pointer.y);
    if (terrain.turning) cameraTurn(c, -((pointer.x - terrain.lastX) / half) * TERRAIN_TURN, ((pointer.y - terrain.lastY) / half) * TERRAIN_TURN);
    else if (c.held !== null) cameraDrag(c, u, v, dt);
    terrain.lastX = pointer.x;
    terrain.lastY = pointer.y;
  } else {
    if (c.held !== null) cameraLetGo(c);
    terrain.turning = false;
  }
  if (state.features.omega && state.storms.ride !== null && rideGround(state.storms, skyNow(state), c, c.held !== null || terrain.turning)) terrain.sun = null;
  keepOver(state, visit, terrain, values);
  cameraStep(c, dt, fovHalf);
  const target = visitTarget(state, visit, visitAt);
  const radius = radiusOf(state, visit, values);
  if (awayOf(c) > CAMERA_FROM - 1e-3) {
    // BACK OUT: the orbit looks at the planet's middle from where the camera is, CAMERA_FROM radii out.
    placeFromTerrain(state, visit, terrain, target, radius);
    const [ox, oy, oz] = [camera.x - target.x, camera.y - target.y, camera.z - target.z];
    const length = Math.hypot(ox, oy, oz) || 1;
    visit.yaw = Math.atan2(-ox, -oz);
    visit.pitch = clampPitch(Math.asin(Math.max(-1, Math.min(1, -oy / length))));
    const room = Number.isNaN(state.aim.r) ? Math.min(state.w, state.h) / 2 : state.aim.r;
    const zoom = (CAMERA_FROM * 1.0005 * radius) / Math.max(1e-9, visitDistance(state, visit, values, room, 1));
    visit.zoom = zoom;
    visit.shown = zoom;
    visit.swing = 0;
    // Back in orbit it goes on being kept to the day side, unless a hand has been on it.
    if (terrain.sun !== null) Object.assign(visit, { heading: visit.yaw, lean: visit.pitch });
    visit.terrain = null;
    return false;
  }
  placeFromTerrain(state, visit, terrain, target, radius);
  state.velocity = (Math.hypot(camera.x - state.lastCamera.x, camera.y - state.lastCamera.y, camera.z - state.lastCamera.z) * 60) / state.ruler.g;
  return true;
}

/** H3: the pointer's (u, v) on the terrain camera's screen (half-heights from the middle), the middle without one. */
const terrainPoint = (state: StarState, env?: EngineEnv): [number, number] => {
  const pointer = env?.pointer ?? null;
  return pointer === null ? [0, 0] : terrainUV(state, pointer.x, pointer.y);
};

/** After WIDE in DRIFT: the drift's loop is where the camera is going, flown to from where the visit left it. */
function flyBack(state: StarState): void {
  if (state.back <= 0) return;
  state.back = Math.max(0, state.back - 1 / 60);
  const k = ease(1 - state.back / BACK_SECONDS);
  const { camera } = state;
  const from = state.backFrom;
  camera.x = from.x + (camera.x - from.x) * k;
  camera.y = from.y + (camera.y - from.y) * k;
  camera.z = from.z + (camera.z - from.z) * k;
  camera.yaw = turnToward(from.yaw, camera.yaw, k);
  camera.pitch = from.pitch + (camera.pitch - from.pitch) * k;
  aimCamera(camera);
}

/* ================================================================== POWERS: what a press does to the universe (step 4) */

/** In RUSH the cosmos repeats, and the sandbox has one copy of it: a place in the repeat the camera is in, brought to that copy. */
function toUniverse(state: StarState, at: Vec): Vec {
  if (!state.rushing) return at;
  at.x = wrap(at.x, REPEAT);
  at.y = wrap(at.y, REPEAT_UP);
  at.z = wrap(at.z, REPEAT);
  return at;
}

/** Where something added is seen: in RUSH the repeat of it nearest the camera. */
function seenAt(state: StarState, x: number, y: number, z: number, out: Vec): Vec {
  const { camera } = state;
  out.x = state.rushing ? camera.x + wrap(x - camera.x, REPEAT) : x;
  out.y = state.rushing ? camera.y + wrap(y - camera.y, REPEAT_UP) : y;
  out.z = state.rushing ? camera.z + wrap(z - camera.z, REPEAT) : z;
  return out;
}

const holdAt: Vec = { x: 0, y: 0, z: 0 };
const handAt: Vec = { x: 0, y: 0, z: 0 };
const handWas: Vec = { x: 0, y: 0, z: 0 };
const depthOf = (camera: Camera, at: Vec): number => (at.x - camera.x) * camera.fx + (at.y - camera.y) * camera.fy + (at.z - camera.z) * camera.fz;

/** How far in front something made by a press goes: as far as what a visit looks at, a sun pressed near, or a middling way out. */
function holdDepth(state: StarState, values: Values, x: number, y: number): number {
  const { camera, visit } = state;
  if (visit !== null) return Math.max(4, depthOf(camera, visitTarget(state, visit, holdAt)));
  const k = sunUnder(state, values, x, y, 10);
  if (k >= 0) {
    const depth = depthOf(camera, middleOf(state, k, state.rushing, holdAt));
    if (depth > NEAR_PLANE * 10) return depth;
  }
  return 60;
}

/** The sun drawn nearest a spot on the screen, within `reach` dots (-1: none). */
function sunUnder(state: StarState, values: Values, x: number, y: number, reach: number): number {
  const count = Math.min(state.systems.length, Math.round(num(values, 'systems')));
  let best = -1;
  let bestGap = reach;
  for (let k = 0; k < sunTop(state, count); k += 1) {
    if (!sunOn(state, k, count)) continue; // SKY
    if (Number.isNaN(state.lastX[k])) continue;
    const gap = Math.hypot(state.lastX[k] - x, state.lastY[k] - y);
    if (gap < bestGap) [best, bestGap] = [k, gap];
  }
  return best;
}

/** What was added that is drawn nearest a spot on the screen (null: nothing near). */
function freeUnder(sb: Sandbox, x: number, y: number): Free | null {
  let best: Free | null = null;
  let bestGap = Infinity;
  for (const b of sb.free) {
    if (Number.isNaN(b.sx)) continue;
    const gap = Math.hypot(b.sx - x, b.sy - y);
    if (gap < Math.max(4, b.sr + 2) && gap < bestGap) [best, bestGap] = [b, gap];
  }
  return best;
}

/** Takes hold of something: from now on it follows the hand at `depth` until let go. `seen` is where it is seen now. */
function take(state: StarState, what: Grab['what'], index: number, body: Free | null, depth: number, x: number, y: number, seen: Vec, real: Vec, orbit = false): void {
  const sb = state.sb;
  sb.grab = {
    what,
    index,
    body,
    depth,
    vx: 0,
    vy: 0,
    vz: 0,
    handX: x,
    handY: y,
    moved: 0,
    shiftX: real.x - seen.x,
    shiftY: real.y - seen.y,
    shiftZ: real.z - seen.z,
    startX: what === 'system' ? sb.off[index * 3] : 0,
    startY: what === 'system' ? sb.off[index * 3 + 1] : 0,
    startZ: what === 'system' ? sb.off[index * 3 + 2] : 0,
    orbit,
  };
  sb.touched = true;
}

/**
 * A press with a POWER (Luke: "the other interactions need to be massively reworked to be more fun powerful and meaningfully
 * interactive"). FLING takes hold of a sun (a whole system) or of anything added, to throw it; a press on one without a drag
 * flies to it, and a press on nothing is as LOOK. SUN, PLANET and BLACK HOLE make one where you press, in your hand to throw
 * (a planet let go still goes into orbit round what pulls it hardest). WELL pulls everything toward the hand while held. NOVA
 * blows up the sun pressed. Returns whether the press was used.
 */
function pressPower(state: StarState, x: number, y: number, values: Values, power: string, random: () => number): boolean {
  const { camera, sb, w, h } = state;
  const seen = { x: 0, y: 0, z: 0 };
  const real = { x: 0, y: 0, z: 0 };
  if (power === 'move' || power === 'nova') {
    const body = freeUnder(sb, x, y);
    if (body !== null) {
      if (power === 'nova') {
        if (body.kind === SUN) novaFree(sb, body, random);
        return true;
      }
      // (TRUE BODIES: held where it is drawn; `holdStep` takes the hand's place back through the widening.)
      const widened = handWidened(state);
      if (widened) seenPlace(state, body, seen);
      else seenAt(state, body.x, body.y, body.z, seen);
      take(state, 'free', -1, body, Math.max(1, depthOf(camera, seen)), x, y, seen, widened ? seen : body);
      return true;
    }
    const k = sunUnder(state, values, x, y, Math.max(6, state.visit !== null ? state.sunR + 2 : 0));
    if (k < 0) return power === 'nova';
    if (power === 'nova') {
      nova(sb, state.systems[k], k, Math.round(num(values, 'planets')), simTime(state), random);
      novaInGas(state, k);
      return true;
    }
    // The system you are at stays where it is: the view is held to it (a press on its sun looks at it again).
    if (state.visit !== null && state.visit.system === k) return false;
    middleOf(state, k, state.rushing, seen);
    const system = state.systems[k];
    [real.x, real.y, real.z] = [system.x + sb.off[k * 3], system.y + sb.off[k * 3 + 1], system.z + sb.off[k * 3 + 2]];
    take(state, 'system', k, null, Math.max(1, depthOf(camera, seen)), x, y, seen, real);
    return true;
  }
  const depth = holdDepth(state, values, x, y);
  underScreen(camera, w, h, x, y, depth, seen);
  [real.x, real.y, real.z] = [seen.x, seen.y, seen.z];
  toUniverse(state, real);
  // (TRUE BODIES: made where it will be DRAWN under the hand; the hand's own numbers go on being the drawn ones.)
  const put = { ...real };
  fromDrawn(state, null, put);
  const still = { x: 0, y: 0, z: 0 };
  switch (power) {
    case 'sun':
      take(state, 'free', -1, addFree(sb, SUN, put, still, 1.6, 0.8, random(), 0.3 + random() * 0.7), depth, x, y, seen, real);
      return true;
    case 'planet':
      take(state, 'free', -1, addFree(sb, PLANET, put, still, 0.06, 0.25 + random() * 0.3, random(), 0), depth, x, y, seen, real, true);
      return true;
    case 'hole':
      take(state, 'free', -1, addFree(sb, HOLE, put, still, 25, 1.2, 0, 0), depth, x, y, seen, real);
      return true;
    case 'well':
      sb.well = { x: put.x, y: put.y, z: put.z };
      take(state, 'well', -1, null, depth, x, y, seen, real);
      return true;
    default:
      return false;
  }
}

/** What is in the hand follows it; let go, it flies on as the hand was moving. */
function holdStep(state: StarState, values: Values, env: EngineEnv): void {
  const sb = state.sb;
  const grab = sb.grab;
  if (grab === null) return;
  const pointer = env.pointer;
  if (pointer === null || !pointer.down) {
    letGo(state, values);
    return;
  }
  const { camera, w, h } = state;
  // How the hand moves, the camera's own motion left out (that is no throw): eased over a few steps.
  underScreen(camera, w, h, pointer.x, pointer.y, grab.depth, handAt);
  underScreen(camera, w, h, grab.handX, grab.handY, grab.depth, handWas);
  grab.vx += ((handAt.x - handWas.x) * 60 - grab.vx) * 0.35;
  grab.vy += ((handAt.y - handWas.y) * 60 - grab.vy) * 0.35;
  grab.vz += ((handAt.z - handWas.z) * 60 - grab.vz) * 0.35;
  grab.moved += Math.hypot(pointer.x - grab.handX, pointer.y - grab.handY);
  [grab.handX, grab.handY] = [pointer.x, pointer.y];
  const x = handAt.x + grab.shiftX;
  const y = handAt.y + grab.shiftY;
  const z = handAt.z + grab.shiftZ;
  if (grab.body !== null) {
    [handAt.x, handAt.y, handAt.z] = [x, y, z];
    const share = fromDrawn(state, grab.body, handAt);
    [grab.body.x, grab.body.y, grab.body.z] = [handAt.x, handAt.y, handAt.z];
    [grab.body.vx, grab.body.vy, grab.body.vz] = [grab.vx * share, grab.vy * share, grab.vz * share];
  } else if (grab.what === 'system') {
    const k = grab.index;
    const system = state.systems[k];
    [sb.off[k * 3], sb.off[k * 3 + 1], sb.off[k * 3 + 2]] = [x - system.x, y - system.y, z - system.z];
    [sb.vel[k * 3], sb.vel[k * 3 + 1], sb.vel[k * 3 + 2]] = [grab.vx, grab.vy, grab.vz];
    if (!sb.moving.includes(k)) sb.moving.push(k);
  } else {
    [handAt.x, handAt.y, handAt.z] = [x, y, z];
    fromDrawn(state, null, handAt);
    sb.well = { x: handAt.x, y: handAt.y, z: handAt.z };
  }
}

/** A throw is the hand's speed, a little more. Read by CYCLICAL OMEGA's aim path (where a held body flies if let go now). */
export const THROW = 1.4;

function letGo(state: StarState, values: Values): void {
  const sb = state.sb;
  const grab = sb.grab as Grab;
  sb.grab = null;
  // (TRUE BODIES: as fast as the hand on the screen, which is that much slower among orbits drawn wider: `handShare`.)
  const thrown = grab.body === null ? THROW : THROW * handShare(state, grab.body);
  const vx = grab.vx * thrown;
  const vy = grab.vy * thrown;
  const vz = grab.vz * thrown;
  if (grab.what === 'well') {
    sb.well = null;
    return;
  }
  if (grab.what === 'system') {
    const k = grab.index;
    if (grab.moved < 3) {
      // A press, not a throw: it goes back where it was, and you fly to it.
      [sb.off[k * 3], sb.off[k * 3 + 1], sb.off[k * 3 + 2]] = [grab.startX, grab.startY, grab.startZ];
      [sb.vel[k * 3], sb.vel[k * 3 + 1], sb.vel[k * 3 + 2]] = [0, 0, 0];
      goTo(state, k, values);
      return;
    }
    [sb.vel[k * 3], sb.vel[k * 3 + 1], sb.vel[k * 3 + 2]] = [vx, vy, vz];
    return;
  }
  const body = grab.body as Free;
  if (body.kind === PLANET && grab.orbit && Math.hypot(vx, vy, vz) < 3) setOnOrbit(state, values, body);
  else [body.vx, body.vy, body.vz] = [vx, vy, vz];
}

/** A planet let go still: set going round what pulls it hardest, in the plane that faces you, at the speed of a round orbit. */
export function setOnOrbit(state: StarState, values: Values, body: Free): void {
  const { sb, camera } = state;
  const count = Math.min(state.systems.length, Math.round(num(values, 'systems')));
  let [best, cx, cy, cz, cvx, cvy, cvz, cm] = [0, 0, 0, 0, 0, 0, 0, 0];
  for (let k = 0; k < sunTop(state, count); k += 1) {
    if (!sunOn(state, k, count)) continue; // SKY
    if (sb.how[k] === GONE) continue;
    const system = state.systems[k];
    const x = system.x + sb.off[k * 3];
    const y = system.y + sb.off[k * 3 + 1];
    const z = system.z + sb.off[k * 3 + 2];
    const m = massOf(sb, system, k);
    const pull = m / ((x - body.x) ** 2 + (y - body.y) ** 2 + (z - body.z) ** 2 + 0.01);
    if (pull > best) [best, cx, cy, cz, cvx, cvy, cvz, cm] = [pull, x, y, z, sb.vel[k * 3], sb.vel[k * 3 + 1], sb.vel[k * 3 + 2], m];
  }
  for (const other of sb.free) {
    if (other === body || !other.alive || other.kind === PLANET) continue;
    const pull = other.m / ((other.x - body.x) ** 2 + (other.y - body.y) ** 2 + (other.z - body.z) ** 2 + 0.01);
    if (pull > best) [best, cx, cy, cz, cvx, cvy, cvz, cm] = [pull, other.x, other.y, other.z, other.vx, other.vy, other.vz, other.m];
  }
  if (best === 0) return;
  const dx = body.x - cx;
  const dy = body.y - cy;
  const dz = body.z - cz;
  const r = Math.hypot(dx, dy, dz) || 1;
  // Across the line to it and across the way you look: round in the plane facing you.
  let [tx, ty, tz] = [dy * camera.fz - dz * camera.fy, dz * camera.fx - dx * camera.fz, dx * camera.fy - dy * camera.fx];
  let length = Math.hypot(tx, ty, tz);
  if (length < 1e-6) [tx, ty, tz, length] = [camera.rx, camera.ry, camera.rz, 1];
  const speed = roundSpeed(cm, r);
  [body.vx, body.vy, body.vz] = [cvx + (tx / length) * speed, cvy + (ty / length) * speed, cvz + (tz / length) * speed];
}

/** How far (in dots) a press may wander before it is a drag, not a click. */
const CLICK = 2;
const STILL: readonly [number, number] = [0, 0];

/** How far the hand moved this step while it holds the bare desk with nothing in it; [0, 0] when it doesn't. */
function dragStep(state: StarState, env: EngineEnv): readonly [number, number] {
  const pointer = env.pointer;
  if (state.sb.grab !== null || pointer === null || !pointer.down) {
    state.dragX = null;
    state.dragY = null;
    return STILL;
  }
  const dx = state.dragX === null || state.dragY === null ? 0 : pointer.x - state.dragX;
  const dy = state.dragX === null || state.dragY === null ? 0 : pointer.y - state.dragY;
  state.dragX = pointer.x;
  state.dragY = pointer.y;
  if (state.pending !== null) state.pending.moved += Math.hypot(dx, dy);
  return dx === 0 && dy === 0 ? STILL : [dx, dy];
}

/** Out in the open a drag pans: the sky goes with the hand (in DRIFT the gaze turns and tips; in RUSH the heading). */
function panOpen(state: StarState, values: Values, dx: number, dy: number): void {
  const { camera } = state;
  const turn = Math.atan(dx / camera.focal);
  const tip = Math.atan(dy / camera.focal);
  if (rushMode(values)) {
    camera.yaw -= turn;
    camera.pitch = Math.max(-1.2, Math.min(1.2, camera.pitch + tip));
    aimCamera(camera);
  } else {
    state.gaze -= turn;
    state.tilt = Math.max(-1.1, Math.min(1.1, state.tilt + tip));
  }
}

/**
 * The sun or planet drawn under a spot out in the open, as [system, planet] (planet -1: the sun); null: nothing near.
 * Read-only (exported for CYCLICAL OMEGA's hover label, SPEC-starfield-3 R5): it reads the last picture and writes nothing.
 */
export function bodyUnder(state: StarState, x: number, y: number): readonly [number, number] | null {
  if (drawnBy !== state) {
    // Another sky was drawn last (never on the page, which has one): its suns only, as they were last drawn.
    const k = sunUnder(state, { systems: state.systems.length }, x, y, 5);
    return k < 0 ? null : [k, -1];
  }
  const s = scratch;
  let best = -1;
  let bestGap = Infinity;
  // (G1: a drawn depth is the frame's, the ruler's g times the galaxy's; the old reach is the galaxy's.)
  const far = NEAR_FAR * state.span * (state.ruler.of >= 0 ? state.ruler.g : starsOf(state));
  for (let n = 0; n < drawnLast; n += 1) {
    // Moons, black holes and what POWERS added (no system of its own) are not followed.
    if (s.kind[n] > 1 || s.system[n] < 0) continue;
    // Past the old reach (a big system drawn WHOLE far off, R1201-11): not followed by a click, as before.
    if (s.depth[n] > far) continue;
    const gap = Math.hypot(s.sx[n] - x, s.sy[n] - y);
    // A sun is easy to hit (as before: 5 dots); a planet within its size and two dots more; the nearer of two that overlap.
    const reach = s.kind[n] === 0 ? Math.max(5, s.rad[n] + 1) : Math.max(3.5, s.rad[n] + 2);
    // OMEGA: what is behind a black hole's disc is not there to point at, through it or beside it.
    if (gap < reach && state.features.omega && (behindHole(x, y, s.depth[n]) || behindHole(s.sx[n], s.sy[n], s.depth[n]))) continue;
    if (gap < reach && (gap < bestGap || (gap === bestGap && best >= 0 && s.depth[n] < s.depth[best]))) [best, bestGap] = [n, gap];
  }
  if (best < 0) {
    if (state.features.omega && behindHole(x, y, Infinity)) return null;
    // A STAR TO CLICK (R1201-14 step 2): nothing near there, so a far coloured star there is its system's sun.
    const star = farStarUnder(x, y);
    return star < 0 ? null : [star, -1];
  }
  return s.kind[best] === 0 ? [s.system[best], -1] : [s.system[best], (s.which[best] - 1) % 16];
}

/** Whether a drawn thing is a giant hole that is not in front of the camera: it is on no spot of the screen. */
const notInFront = (n: number): boolean => scratch.kind[n] === 4 && scratch.which[n] < 0;

/** Whether a spot is on the disc of a black hole the last picture drew, one nearer than a depth. */
function behindHole(x: number, y: number, depth: number): boolean {
  const s = scratch;
  for (let n = 0; n < drawnLast; n += 1) if (s.kind[n] >= 3 && !notInFront(n) && s.depth[n] < depth && Math.hypot(s.sx[n] - x, s.sy[n] - y) < s.rad[n]) return true;
  return false;
}

/** The system whose far star the last picture drew nearest a spot, within FAR_PICK cells; -1: none. */
function farStarUnder(x: number, y: number): number {
  let best = -1;
  let bestGap = FAR_PICK;
  for (let n = 0; n < farPick.n; n += 1) {
    const gap = Math.hypot(farPick.sx[n] - x, farPick.sy[n] - y);
    if (gap <= bestGap) [best, bestGap] = [farPick.k[n], gap];
  }
  return best;
}

/** Back down to the sun followed from the PULL-BACK, flown to as a click on a sun flies (the zoom as it first fits). */
function comeBack(state: StarState, values: Values): void {
  const visit = state.visit as Visit;
  if (visit.heart !== undefined) return goToHeart(state, visit.system, values);
  goTo(state, visit.system, values, -1);
  Object.assign(state.visit as Visit, { zoom: 1, shown: 1, swing: 0 });
}

/** OMEGA: rolls further apart than this (seconds) are a hand's steady notches, not a flick; this many at a far zoom step out. */
export const STEADY_GAP = 0.08;
export const STEADY_ROLLS = 2;

/**
 * The wheel (R1130-41: "zooming on planets"): toward what the pointer is over. In a visit, rolled in over another of its
 * planets (or its sun) it follows that one, anywhere else it comes nearer; rolled out it goes farther, and when it is as far
 * as it goes, out a step: from a planet to its sun, from the sun back to the open sky. Out in the open, rolled in over a sun
 * or a planet it flies to it and follows it; elsewhere it does nothing (the wheel never jumps you somewhere you didn't point).
 * In OMEGA (`features.omega`) the wheel stays with the planet followed (`keepsTo`).
 */
function wheelAt(state: StarState, inward: boolean, values: Values, pointer: EngineEnv['pointer']): void {
  endFlight(state, values);
  const visit = state.visit;
  const [inBy, outBy] = state.features.omega ? [0.8, 1.25] : [0.82, 1.22];
  if (visit === null) {
    if (!inward || pointer === null) return;
    const hit = bodyUnder(state, pointer.x, pointer.y);
    if (hit !== null) goTo(state, hit[0], values, hit[1], true);
    return;
  }
  if (inward) {
    const under = pointer === null ? -2 : pickedInVisit(state, visit, pointer.x, pointer.y);
    const picked = pointer !== null && state.features.omega && keepsTo(state, visit, under, pointer.x, pointer.y) ? -2 : under;
    // Out in the PULL-BACK, rolled in over another star it flies there (A STAR TO CLICK). Nearer in, the wheel only comes
    // nearer: the pointer wandering over a faint star while zooming on a sun never jumps you somewhere else.
    const other = picked === -2 && pointer !== null && pulledBack(visit) > 0 ? bodyUnder(state, pointer.x, pointer.y) : null;
    if (picked > -2 && picked !== visit.planet) goTo(state, visit.system, values, picked, true);
    else if (other !== null && other[0] !== visit.system) goTo(state, other[0], values, other[1], true);
    else visit.zoom = Math.max(zoomLeast(state, visit, values), visit.zoom / (heartStep(state, visit) ?? 1 / inBy));
    return;
  }
  // A flick (a trackpad or a free-spinning wheel sends many rolls at once) stops at the far zoom: a step out, planet to sun or
  // a sun on into the PULL-BACK, needs a fresh roll after a pause, so one hard flick never throws you out of what you follow.
  // Once in the PULL-BACK it backs away roll by roll to its end and stays there (NEVER LOST: it no longer leaves by itself).
  const gap = state.clock - state.wheelOut;
  state.wheelOut = state.clock;
  // OMEGA: a steady roll (a notch at a time, as a hand turns a mouse's wheel) steps out too, one notch's beat at the stop: rolled out
  // steadily from a planet it never left (Luke, 2026-12-11: zooming out is "really buggy"; CYCLICAL's steady drive). A flick's
  // burst comes faster than STEADY_GAP and still stops there.
  const stop = visit.planet >= 0 ? planetMost(state, visit, values) : ZOOM_SYSTEM;
  const atStop = visit.zoom >= stop && (visit.planet >= 0 || visit.zoom === ZOOM_SYSTEM);
  state.wheelSteady = state.features.omega && atStop && gap > STEADY_GAP ? (state.wheelSteady ?? 0) + 1 : 0;
  const fresh = gap > 0.4 || state.wheelSteady >= STEADY_ROLLS;
  if (visit.zoom < stop) visit.zoom = Math.min(stop, visit.zoom * (heartStep(state, visit) ?? outBy));
  else if (visit.planet >= 0) {
    if (fresh) stepOut(state, visit, values);
  } else if (visit.zoom > ZOOM_SYSTEM || fresh) visit.zoom = Math.min(zoomMost(state, visit, values), visit.zoom * outBy);
}

/**
 * Out from a planet to its sun. OMEGA, on the road: no flight, the sun followed from just where it is drawn (`StarState.halt`),
 * the road's cell the planet kept going on with it, so what was picked stays under the pointer (DIVE.md's rule 2: "the picked
 * thing stays under the pointer at every scale").
 */
function stepOut(state: StarState, visit: Visit, values: Values): void {
  goTo(state, visit.system, values, -1, true);
  const sun = state.visit;
  if (!state.features.omega || state.halt === undefined || sun === null) return;
  state.halt(state, sun, values);
  if (visit.off !== undefined && sun.arrive >= 1 && sun.off !== undefined) Object.assign(sun, { off: visit.off, trail: visit.trail ?? [] });
}

/**
 * OMEGA: whether a roll in keeps to the planet followed, though another body of its system (`under`) is nearest the pointer.
 * Close in, the planet's middle is off the screen and its sun, huge behind it, is all there is to point at: rolling down to
 * a planet threw you to its sun, every time (2026-12-11, `scripts/drive-omega-journey.cjs`). So it never goes to the sun
 * (a click on it does, or rolling out); nor to another planet on the way here, once rolled in at all, or over this one's disc.
 */
function keepsTo(state: StarState, visit: Visit, under: number, x: number, y: number): boolean {
  if (visit.heart !== undefined) return true;
  if (visit.planet < 0) return false;
  // (SECTION 24: while the planet's system is still opening (its gear under the full width) the camera aims at where the planet WILL be and it is drawn nearer its sun, so another world can sit under the pointer: the roll stays with the planet followed.)
  const full = sunIn(state);
  const gear = state.gear[visit.system];
  if (full !== 1 && gear > 0 && gear < full - 1e-6) return true;
  if (under < 0 || visit.arrive < 1 || visit.zoom < (visit.first ?? 1) * 0.99) return true;
  const gap = Math.hypot(state.pickX[visit.planet] - x, state.pickY[visit.planet] - y);
  return gap < state.pickR[visit.planet] + 2;
}

/** The rule's grid for a planet drawn close without a climate of its own (one at a time: filled when it is drawn). */
const ruled: { grid: Climate | undefined } = { grid: undefined };
/**
 * The weather to draw on planet `planet` of system `system`: its climate grid when the visited system has one caught up with the
 * clock; else the conditions rule alone at this clock; null for a planet with no air.
 */
function weatherOf(state: StarState, system: number, planet: number): Climate | null {
  const grid = state.weather.system === system ? state.weather.grids.get(system * 16 + planet) : undefined;
  if (ready(grid, worldClock(state), planet)) return grid;
  const conditions = conditionsOf(state.systems, system, planet);
  if (conditions === null) return null;
  ruled.grid = ruleGrid(conditions, worldClock(state), ruled.grid);
  return ruled.grid;
}

/** In a visit, which of its bodies is drawn under a spot: a planet's number, -1 the sun, -2 neither. */
function pickedInVisit(state: StarState, visit: Visit, x: number, y: number): number {
  let best = -2;
  let bestGap = Infinity;
  const sunX = state.lastX[visit.system];
  if (!Number.isNaN(sunX)) {
    const gap = Math.hypot(sunX - x, state.lastY[visit.system] - y);
    if (gap < Math.max(4, state.sunR) && gap < bestGap) [best, bestGap] = [-1, gap];
  }
  for (let p = 0; p < state.pickX.length; p += 1) {
    if (Number.isNaN(state.pickX[p])) continue;
    const gap = Math.hypot(state.pickX[p] - x, state.pickY[p] - y);
    if (gap < Math.max(3.5, state.pickR[p] + 2) && gap < bestGap) [best, bestGap] = [p, gap];
  }
  return best;
}

/**
 * A press on the bare background (R1130-41; Luke, 2026-11-30: "by default you can accidentallly click and move a planet when
 * trying to pan around, make panning around and zooming on planets and following them the default mode"). A plain press
 * moves nothing: it waits to be told from a drag. Dragged, the view pans; let go where it was pressed, it is a click
 * (`clickSky`). A body is moved only on purpose: with SHIFT held (`move`), or with PRESS set to MOVE; PRESS's other POWERS
 * (SUN, PLANET, BLACK HOLE, WELL, NOVA) still act at once when chosen, and SHIFT does what MOVE does whatever PRESS is.
 */
export function pressSky(state: StarState, x: number, y: number, values: Values, env?: EngineEnv, move = false): void {
  const chosen = typeof values.press === 'string' ? values.press : 'look';
  const terrain = state.visit?.terrain;
  if (terrain !== undefined && terrain !== null) {
    // TERRAIN H3: on the terrain camera a press grabs the ground under it (nothing held off the planet), or with SHIFT turns
    // the view; never a click that leaves. PRESS's own POWERS still act when chosen.
    if (!move && chosen !== 'look' && pressPower(state, x, y, values, chosen, env?.random ?? Math.random)) return;
    terrain.turning = move;
    terrain.lastX = x;
    terrain.lastY = y;
    const half = Math.max(1, state.h / 2);
    if (!move) cameraGrab(terrain.c, (x - state.w / 2) / half, (y - state.h / 2) / half);
    return;
  }
  const power = move ? 'move' : chosen;
  if (power !== 'look' && pressPower(state, x, y, values, power, env?.random ?? Math.random)) return;
  // The drag is measured from here: the first step already counts how far the hand has gone since the press.
  state.pending = { x, y, moved: 0 };
  state.dragX = x;
  state.dragY = y;
}

/**
 * A click on the bare background (let go where it was pressed). In a visit: a planet clicked is followed, the sun clicked
 * is looked at again, another star (near or far) is flown to; anywhere else nothing (out in the PULL-BACK: the open sky).
 * Out in the open: a sun, planet or far star clicked is flown to and followed; the empty sky is a warp jump.
 */
function clickSky(state: StarState, x: number, y: number, values: Values): void {
  const visit = state.visit;
  if (visit !== null) {
    const best = pickedInVisit(state, visit, x, y);
    if (state.features.omega && best >= 0 && best === visit.planet && stormUnder(state.storms, x, y)) return;
    if (best > -2 && (best !== visit.planet || visit.heart !== undefined)) goTo(state, visit.system, values, best);
    else if (best === -2) {
      // A STAR TO CLICK (R1201-14 step 2): another star clicked, near or far, is flown to and followed; the star followed,
      // clicked out in the PULL-BACK, is flown back down to. Out in the PULL-BACK a click on nothing goes back to the open sky
      // (the coordinator's default for R1201-14, Q4 A); nearer in, nothing, as before.
      const hit = bodyUnder(state, x, y);
      const out = pulledBack(visit) > 0;
      if (hit !== null && hit[0] !== visit.system) goTo(state, hit[0], values, hit[1]);
      else if (hit !== null && out) comeBack(state, values);
      else if (hit === null && out) leaveVisit(state);
    }
    return;
  }
  const hit = bodyUnder(state, x, y);
  if (hit !== null) goTo(state, hit[0], values, hit[1]);
  else starsPress(state);
}

/* ================================================================== drawing */

type DyeName = (typeof DYES)[number];

/** Suns by heat, cool to hot; planets; and the other sets COLOURS offers. */
const SUN_HEAT: readonly DyeName[] = ['salmon', 'tangerine', 'daffodil', 'vellum', 'white', 'light-blue'];
const PLANET_DYES: readonly DyeName[] = ['mint', 'light-blue', 'salmon', 'tangerine', 'ash', 'orchid', 'daffodil', 'coral'];
const SETS: Readonly<Record<string, readonly DyeName[]>> = {
  white: ['white'],
  dyes: ['white', 'daffodil', 'light-blue', 'brilliant-pink', 'mint'],
  warm: ['vellum', 'daffodil', 'tangerine', 'salmon'],
};

/**
 * The far stars by heat once the galaxy is on (step 1 of STARFIELDPLUS-2): blue-white, white, pale, yellow, orange, red, in
 * about the shares a real sky has to the eye (`STAR_HEAT_OF` is 25 slots, each naming one), and the brightest few glint.
 */
const STAR_HEAT: readonly DyeName[] = ['light-blue', 'white', 'vellum', 'daffodil', 'tangerine', 'salmon'];
const STAR_HEAT_OF = [0, 0, 0, 1, 1, 1, 1, 1, 1, 1, 1, 1, 2, 2, 2, 2, 2, 3, 3, 3, 4, 4, 4, 5, 5];
const heatDyes = new Uint32Array(STAR_HEAT.length);
const GLINT = 0.975;

/** A 4 x 4 ordered dither: which cells of a faint glow are lit. */
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((n) => (n + 0.5) / 16);

function dot(pixels: Uint32Array, w: number, h: number, x: number, y: number, size: number, colour: number): void {
  const x0 = Math.round(x);
  const y0 = Math.round(y);
  for (let dy = 0; dy < size; dy += 1) {
    for (let dx = 0; dx < size; dx += 1) {
      const px = x0 + dx;
      const py = y0 + dy;
      if (px >= 0 && px < w && py >= 0 && py < h) pixels[py * w + px] = colour;
    }
  }
}


/** LIVING SKY: a galaxy with no clouds; a share of its gas its knob values carry (`gasShare`, `youngShare`: CYCLICAL's), 1 with none. */
const NO_CLOUDS: readonly Cloud[] = [];
const shareOf = (values: Values, key: string): number => {
  const v = values[key];
  return typeof v === 'number' && Number.isFinite(v) ? Math.max(0, Math.min(1, v)) : 1;
};
/**
 * The near wisps of the galaxy drawn (one sky's at a time: a new portrait, or a new sky of the same galaxy, starts them again, so
 * two skies of one galaxy never share them), and the clock they were stepped at.
 */
const wispsHeld = { portrait: null as Portrait | null, sky: null as StarState | null, wisps: null as Wisps | null };
const wispClock = { at: 0 };
/** LIVING SKY: the shells round this galaxy's dead suns, joined to its clouds (`./deadshells.ts`). */
export const deadSuns = newDeadSuns();
/**
 * LIVING SKY part 8: what the heart of a lit galaxy draws in (`./heartveil.ts`): the near wisps streaming round it, in the hot
 * disc's own plane and way, each seen past the hole where the hole bends it.
 */
export const heartVeils = newVeils();
const DISC_WAY = [GRAND_PLANE.NX, GRAND_PLANE.NY, GRAND_PLANE.NZ] as const;
const veilAt: Projected = { sx: 0, sy: 0, depth: 0 };
/** Steps and draws the veils, and says where the still wisps go quiet (null: no heart here). */
function drawHeartVeils(state: StarState, pixels: Uint32Array, w: number, h: number, camera: Camera, wisps: Wisps, look: { seed: number; clock: number; still: boolean; ground: number; white: number }): VeilHush | null {
  const heart = state.holes.find((hole) => hole.giant === true);
  if (heart === undefined) return null;
  stepVeils(heartVeils, { heart, wisps, seed: look.seed, normal: DISC_WAY, clock: look.clock, still: look.still, share: look.still ? 1 : state.care.share });
  drawVeils(heartVeils, {
    ground: look.ground,
    white: look.white,
    see: (x, y, z, out) => {
      project(camera, x, y, z, w, h, veilAt);
      if (veilAt.depth < NEAR_PLANE) return false;
      const bends = grand.on && bendPoint(camera, x, y, z, w, h);
      out.sx = bends ? bent.x : veilAt.sx;
      out.sy = bends ? bent.y : veilAt.sy;
      return true;
    },
    put: (x, y, colour) => farCell(farCells, pixels, w, h, x, y, colour),
  });
  return heartVeils.hush;
}
/**
 * C8 part 2 (COSMOLOGY.md, INSIDE AN UNLIT GALAXY): the gas falling toward a heart that has no suns yet (`./unlitgas.ts` moves it): places of gas
 * along three to five lanes, the nearest streaming round and down as `heartgas.ts` has them, the well's one ripple, and the lanes shown by
 * the far stars they bend. One galaxy's at a time. Cells only (farCell), under the bodies, nothing allocated a frame.
 */
const unlitHeld = { sky: null as StarState | null, gas: null as UnlitGas | null, seed: -1, at: 0 };
const unlitA: Projected = { sx: 0, sy: 0, depth: 0 };
const unlitB: Projected = { sx: 0, sy: 0, depth: 0 };
const unlitC: Projected = { sx: 0, sy: 0, depth: 0 };
/** The cool blue of far gas and the white-hot of the ring, mixed by heat (0 to 1) and dimmed by `level`. */
const gasInk = (heat: number, level: number): number => {
  const k = Math.max(0, Math.min(1, heat));
  const r = 70 + 185 * k;
  const g = 110 + 135 * k;
  const b = 230 - 10 * k;
  const l = Math.max(0, Math.min(1, level));
  return pixel(Math.round(r * l), Math.round(g * l), Math.round(b * l));
};
/** What the last picture drew (read by `Temp/check-omega-unlit-gas.cjs`). */
/** The check's switch: the gas off, the same view (the picture beside it that shows what the gas adds). */
export const unlitOff = { on: false };
export const unlitSeen = { phase: 'groove' as 'groove' | 'rush' | 'seed', places: 0, streams: 0, lanes: 0, ring: 0, speed: 0, cells: 0, fallen: 0 };
function drawUnlitGas(state: StarState, pixels: Uint32Array, w: number, h: number, camera: Camera, hole: { x: number; y: number; z: number; r: number }, share: number, clock: number, still: boolean): void {
  const gulf = unlitGulf(hole.r);
  const reach = HEARTGAS.reach * gulf;
  const key = ((Math.imul(Math.round(hole.x), 73856093) ^ Math.imul(Math.round(hole.y), 19349663) ^ Math.imul(Math.round(hole.z), 83492791)) >>> 0) % 1000003;
  if (unlitHeld.sky !== state || unlitHeld.gas === null || unlitHeld.seed !== key) Object.assign(unlitHeld, { sky: state, gas: newUnlitGas(key, reach), seed: key, at: clock });
  const g = unlitHeld.gas as UnlitGas;
  const dt = still ? 0 : Math.max(0, Math.min(0.5, clock - unlitHeld.at));
  unlitHeld.at = clock;
  stepUnlit(g, { heart: hole, share, dt });
  const before = farCells.count;
  const top = reach / UNLIT.crossing;
  const rush = g.phase === 'rush';
  const ringWorld = ringOf(hole.r);
  let places = 0;
  // The places of gas: each a run of cells along its fall toward the heart (along its lane), cool blue at its outer end and white-hot at the
  // inner, the longer the faster it goes (a dot or two in the groove, up to 4 times its width in the rush).
  for (let i = 0; i < UNLIT.places; i += 1) {
    const p = g.list[i];
    project(camera, p.x, p.y, p.z, w, h, unlitA);
    if (unlitA.depth < NEAR_PLANE) continue;
    const v = speedAt(g.phase, g.rho[i], reach, g.lane[i] >= 0);
    const n = rush ? Math.round(3 + 11 * Math.min(1, v / (top * 4))) : g.phase === 'seed' ? 3 : 2;
    places += 1;
    const heat0 = heatOf(g.rho[i], ringWorld);
    project(camera, p.x - g.dx[i] * 10, p.y - g.dy[i] * 10, p.z - g.dz[i] * 10, w, h, unlitB);
    const ux = unlitB.depth < NEAR_PLANE ? 0 : unlitB.sx - unlitA.sx;
    const uy = unlitB.depth < NEAR_PLANE ? 0 : unlitB.sy - unlitA.sy;
    const l = Math.hypot(ux, uy) || 1;
    for (let c = 0; c < n; c += 1) {
      const along = n > 1 ? c / (n - 1) : 0;
      farCell(farCells, pixels, w, h, Math.round(unlitA.sx - 0.5 + (ux / l) * c), Math.round(unlitA.sy - 0.5 + (uy / l) * c), gasInk(Math.min(1, heat0 + 0.5 * along), (rush ? 0.7 : 0.5) + 0.4 * along));
    }
  }
  // The streamers (`heartgas.ts`): the nearest, each a dotted run along its way round and down, tinted by how near the ring it is.
  const sg = g.streams;
  let streams = 0;
  const longer = rush ? 1 + (UNLIT.streak - 1) * 0.5 : 1;
  for (let k = 0; k < HEARTGAS.most; k += 1) {
    if (!(sg.light[k] > 0)) continue;
    project(camera, sg.x[k], sg.y[k], sg.z[k], w, h, unlitA);
    if (unlitA.depth < NEAR_PLANE) continue;
    project(camera, sg.x[k] + sg.tx[k] * 10, sg.y[k] + sg.ty[k] * 10, sg.z[k] + sg.tz[k] * 10, w, h, unlitB);
    if (unlitB.depth < NEAR_PLANE) continue;
    const ux = unlitB.sx - unlitA.sx;
    const uy = unlitB.sy - unlitA.sy;
    const l = Math.hypot(ux, uy) || 1;
    const heat = heatOf(Math.hypot(sg.x[k] - hole.x, sg.y[k] - hole.y, sg.z[k] - hole.z), ringWorld);
    const n = Math.max(1, Math.round(sg.run[k] * longer));
    streams += 1;
    for (let c = 0; c < n; c += 1) farCell(farCells, pixels, w, h, Math.round(unlitA.sx - 0.5 + (ux / l) * c), Math.round(unlitA.sy - 0.5 + (uy / l) * c), gasInk(Math.min(1, heat + 0.3 * (c / n)), 0.9 * Math.min(1, sg.light[k])));
  }
  // The lanes, shown by the far stars they bend: along each lane two rows of faint stars, pushed out from its axis (the more the nearer the heart),
  // so a lane reads as a band with clear ground between and the stars bunched along its edges.
  const flank = pixel(104, 134, 220);
  const SAMPLES = 90;
  for (let k = 0; k < g.laneCount; k += 1) {
    for (let side = -1; side <= 1; side += 2) {
      for (let j = 1; j <= SAMPLES; j += 1) {
        const at = (0.04 + 0.96 * (j / SAMPLES)) * UNLIT.outTo * reach;
        const lx = hole.x + side * g.lanes[k * 3] * at;
        const ly = hole.y + side * g.lanes[k * 3 + 1] * at;
        const lz = hole.z + side * g.lanes[k * 3 + 2] * at;
        project(camera, lx, ly, lz, w, h, unlitA);
        if (unlitA.depth < NEAR_PLANE) continue;
        project(camera, lx + g.lanes[k * 3] * 10, ly + g.lanes[k * 3 + 1] * 10, lz + g.lanes[k * 3 + 2] * 10, w, h, unlitC);
        if (unlitC.depth < NEAR_PLANE) continue;
        const ux = unlitC.sx - unlitA.sx;
        const uy = unlitC.sy - unlitA.sy;
        const l = Math.hypot(ux, uy) || 1;
        const off = 2 + 7 * Math.exp(-at / reach) + 1.2 * Math.sin(j * 1.9 + k * 2.3);
        farCell(farCells, pixels, w, h, Math.round(unlitA.sx - 0.5 - (uy / l) * off), Math.round(unlitA.sy - 0.5 + (ux / l) * off), flank);
        farCell(farCells, pixels, w, h, Math.round(unlitA.sx - 0.5 + (uy / l) * off), Math.round(unlitA.sy - 0.5 - (ux / l) * off), flank);
      }
    }
  }
  // The well: a ring 1.6 times the hole's full radius snaps in and one ripple runs out through the gas.
  const rip = wellRipple(g, hole.r);
  let ring = 0;
  if (rip !== null) {
    project(camera, hole.x, hole.y, hole.z, w, h, unlitA);
    if (unlitA.depth > NEAR_PLANE) {
      const rc = (rip.radius * camera.focal) / unlitA.depth;
      const n = Math.max(12, Math.min(260, Math.round(rc * 2.2)));
      const level = g.ripple < 0.4 ? 1 : rip.left;
      const ink = gasInk(1, 0.35 + 0.65 * level);
      for (let c = 0; c < n; c += 1) {
        const a = (c / n) * Math.PI * 2;
        farCell(farCells, pixels, w, h, Math.round(unlitA.sx - 0.5 + Math.cos(a) * rc), Math.round(unlitA.sy - 0.5 + Math.sin(a) * rc), ink);
      }
      ring = rc;
    }
  }
  unlitSeen.phase = g.phase;
  unlitSeen.places = places;
  unlitSeen.streams = streams;
  unlitSeen.lanes = g.laneCount;
  unlitSeen.ring = ring;
  unlitSeen.speed = g.speed;
  unlitSeen.cells = farCells.count - before;
  unlitSeen.fallen = sg.fallen;
}
const WISP_FIELD = { stars: 0, gas: 0, dust: 0, young: 0, arm: 0 };
function wispsFor(portrait: Portrait, seed: number, sky: StarState): Wisps {
  if (wispsHeld.portrait !== portrait || wispsHeld.sky !== sky || wispsHeld.wisps === null) Object.assign(wispsHeld, { portrait, sky, wisps: makeWisps(seed, WISPS.most) });
  return wispsHeld.wisps as Wisps;
}
/**
 * LIVING SKY part 6: the novas lighting a galaxy's gas (`./gaslight.ts`: a shell over 9 s, an afterglow over a minute), and part 7's wake (`./gasflow.ts`), one
 * sky's at a time (as the wisps), and those blown since the last picture (started there, where the sun's colour is known; each
 * with its sky, so one blown in another sky is never started in this one).
 */
const novasHeld = { portrait: null as Portrait | null, sky: null as StarState | null, novas: newNovas(), at: 0, flow: { wake: newWake(), moving: false }, blown: [] as { x: number; y: number; z: number; k: number; sky: StarState }[] };
/** The shells the wisps are handed each picture (kept, so none is made a picture). */
const wispShells: Shell[] = [];
/** (Read by `Temp/check-omega-gaslight-real.cjs`.) */
export const NOVAS_IN_GAS = novasHeld;
function novaInGas(state: StarState, k: number): void {
  if (state.portrait?.clouds === undefined || novasHeld.blown.length >= GASLIGHT.kept) return;
  const s = state.systems[k];
  novasHeld.blown.push({ x: s.x + state.sb.off[k * 3], y: s.y + state.sb.off[k * 3 + 1], z: s.z + state.sb.off[k * 3 + 2], k, sky: state });
}

/**
 * Whether a sun's glow falls on what is behind it too (OMEGA, where a galaxy has nebulae of its own: a sun in one lights the gas
 * round it, or in the thick of it no sun would have a glow).
 */
let glowOver = false;

/** A sun: a solid disc, and round it a glow that thins out in an ordered dither. Glow only lands on empty cells (but for `glowOver`). */
function sunDisc(pixels: Uint32Array, w: number, h: number, cx: number, cy: number, r: number, glow: number, colour: number, core: number): void {
  const outer = Math.min(220, r * (1.6 + glow * 2.4) + glow * 3);
  const x0 = Math.max(0, Math.floor(cx - outer));
  const x1 = Math.min(w - 1, Math.ceil(cx + outer));
  const y0 = Math.max(0, Math.floor(cy - outer));
  const y1 = Math.min(h - 1, Math.ceil(cy + outer));
  const black = pixel(0, 0, 0);
  const rr = r * r;
  const inner = (r * 0.55) ** 2;
  for (let y = y0; y <= y1; y += 1) {
    const ddy = y + 0.5 - cy;
    for (let x = x0; x <= x1; x += 1) {
      const ddx = x + 0.5 - cx;
      const d2 = ddx * ddx + ddy * ddy;
      const i = y * w + x;
      if (d2 <= rr) {
        pixels[i] = d2 <= inner ? core : colour;
        continue;
      }
      const under = pixels[i];
      // (Never on a hole's dark.)
      if (glow <= 0 || (under !== 0 && (!glowOver || under === black))) continue;
      const d = Math.sqrt(d2);
      if (d >= outer) continue;
      const k = (1 - (d - r) / (outer - r)) ** 2;
      if (k > BAYER[(x & 3) + ((y & 3) << 2)] * 1.15) pixels[i] = mix(under === 0 ? black : under, colour, 0.18 + k * 0.5);
    }
  }
}

/**
 * SCALE STRETCH L1: a small world's night colour lifted toward its BEACON's (its own ink, `colour`, at `beaconLight`) by the
 * BEACON's weight at radius `rad` on the screen (`beacons.ts`), so its speck is never the dim night side.
 */
function beaconed(night: number, colour: number, rad: number, id: number): number {
  const beacon = worldTiers(rad, id).beacon;
  return beacon <= 0 ? night : mix(night, mix(pixel(0, 0, 0), colour, beaconLight(rad)), beacon);
}

/**
 * A planet or moon: a disc lit on the side facing its sun (`lx, ly, lz`: toward the sun, in the camera's frame, screen-down
 * positive), the night side dim, the edge between dithered. Under two cells across it is one dot.
 */
function litDisc(pixels: Uint32Array, w: number, h: number, cx: number, cy: number, r: number, lx: number, ly: number, lz: number, colour: number, night: number, two?: TwoLight): void {
  if (r < 1) {
    // A speck: lit if most of what faces the camera is lit (by either sun of a pair, the dimmer one only if not much dimmer).
    dot(pixels, w, h, cx - 0.5, cy - 0.5, 1, lz < 0.35 || (two !== undefined && two.z < 0.35 && two.cut2 < DIM_COST / 2) ? colour : night);
    return;
  }
  const x0 = Math.max(0, Math.floor(cx - r));
  const x1 = Math.min(w - 1, Math.ceil(cx + r));
  const y0 = Math.max(0, Math.floor(cy - r));
  const y1 = Math.min(h - 1, Math.ceil(cy + r));
  for (let y = y0; y <= y1; y += 1) {
    const ny = (y + 0.5 - cy) / r;
    for (let x = x0; x <= x1; x += 1) {
      const nx = (x + 0.5 - cx) / r;
      const d2 = nx * nx + ny * ny;
      if (d2 > 1) continue;
      const one = nx * lx + ny * ly - Math.sqrt(1 - d2) * lz;
      const lit = two === undefined ? one : Math.max(one - two.cut1, nx * two.x + ny * two.y - Math.sqrt(1 - d2) * two.z - two.cut2);
      pixels[y * w + x] = lit > 0.12 ? colour : lit > -0.12 && BAYER[(x & 3) + ((y & 3) << 2)] < 0.5 ? colour : night;
    }
  }
}

/** TWO SUNS: the systems with other suns than the first (a dealt galaxy's pairs and triples; never HOME's), else null. */
const companionsOf = (system: StarSystem): readonly Companion[] | null => {
  const list = (system as VariedSystem).companions;
  return list !== undefined && list.length > 0 ? list : null;
};
const TWO_AT: Vec = { x: 0, y: 0, z: 0 };
const TWO: TwoLight = { x: 0, y: 0, z: 0, cut1: 0, cut2: 0 };
/** The shape's second light for the disc drawers, or none (one sun: drawn exactly as before). */
function twoAt(n: number): TwoLight | undefined {
  const s = scratch;
  if (s.two[n] !== 1) return undefined;
  [TWO.x, TWO.y, TWO.z, TWO.cut1, TWO.cut2] = [s.l2x[n], s.l2y[n], s.l2z[n], s.cut1[n], s.cut2[n]];
  return TWO;
}
type Axes = { rx: number; ry: number; rz: number; ux: number; uy: number; uz: number; fx: number; fy: number; fz: number };
/**
 * TWO SUNS: the light of a world of a pair (`at`: its place from the first sun, as its first light is worked out): the brightest
 * of the other suns there, its direction in `fr` (the frame the first light is in), and each sun's cut for being dimmer than the
 * brightest there (`two-suns.ts` `litValue`; a triple's dimmest other sun lights nothing).
 */
function twoLight(system: StarSystem, pair: readonly Companion[], at: Vec, time: number, n: number, fr: Axes): void {
  const l1 = lightOfSun(system.radius, kelvinOf(system.heat)) / Math.max(at.x * at.x + at.y * at.y + at.z * at.z, 1e-9);
  let [best, bx, by, bz] = [0, 0, 0, 0];
  for (const comp of pair) {
    placeOnOrbit(comp.orbit, time, TWO_AT);
    const [vx, vy, vz] = [TWO_AT.x - at.x, TWO_AT.y - at.y, TWO_AT.z - at.z];
    const d2 = vx * vx + vy * vy + vz * vz;
    const l = lightOfSun(comp.radius, kelvinOf(comp.heat)) / Math.max(d2, 1e-9);
    if (l > best) {
      const d = Math.sqrt(d2) || 1;
      [best, bx, by, bz] = [l, vx / d, vy / d, vz / d];
    }
  }
  if (!(best > 0)) return;
  const most = Math.max(l1, best);
  const s = scratch;
  s.two[n] = 1;
  s.l2x[n] = bx * fr.rx + by * fr.ry + bz * fr.rz;
  s.l2y[n] = -(bx * fr.ux + by * fr.uy + bz * fr.uz);
  s.l2z[n] = bx * fr.fx + by * fr.fy + bz * fr.fz;
  s.cut1[n] = (1 - l1 / most) * DIM_COST;
  s.cut2[n] = (1 - best / most) * DIM_COST;
}

/** Which sky was drawn last into `scratch`, and how many bodies it listed (a click looks there for what is under it). */
let drawnBy: StarState | null = null;
/** The far stages' cells this frame (`./stages.ts`): at most a sun, four arms and seven planets for each system. */
// Room for RUSH's repeats as distant stars too (R1201-11 push (b): a few thousand in view at most).
// (And for a galaxy's grains, R12.)
const farCells = newFarCells(MOST_SYSTEMS * 24 + MOST_GRAINS);
/** C8: a clump of gas where a sun will be: 5 cells, dithered (its middle and the four corners round it), no disc. */
const CLUMP_X = [0, -1, 1, -1, 1];
/** C8: the suns round a heart in a galaxy with none lit (one list, so what is worked out round it is kept). */
const NO_SUNS: StarSystem[] = [];
const CLUMP_Y = [0, -1, -1, 1, 1];
/** C8: a clump's ink, half the ground's light plus 12 in each colour (dim, but never lost on the ground). */
const clumpOf = (ground: number): number => pixel(Math.min(255, Math.round((ground & 255) * 0.5 + 12)), Math.min(255, Math.round(((ground >>> 8) & 255) * 0.5 + 12)), Math.min(255, Math.round(((ground >>> 16) & 255) * 0.5 + 12)));
const grainInks = new Uint32Array(256);
const bodySuns = new Uint32Array(MOST_SYSTEMS);
let drawnLast = 0;
/**
 * A STAR TO CLICK (R1201-14 step 2): where each system drawn past the old reach (a far stage's cell, its sun's place) was
 * drawn last, so a click or a roll in over one flies to it. FAR_PICK: how near the pointer must be, in cells (a single cell
 * is hard to hit; a sun's own reach is 5).
 */
const farPick = { k: new Int32Array(MOST_SYSTEMS), sx: new Float32Array(MOST_SYSTEMS), sy: new Float32Array(MOST_SYSTEMS), n: 0 };
export const FAR_PICK = 3;
/** Where the giant hole was drawn last, in cells (NaN when it was not): read only, for the dive film's HEART scenario. */
export const heartAt = { x: NaN, y: NaN };
/** The far stars the last picture drew, as [system, x, y] (for the check). */
export function farStarsDrawn(): Array<readonly [number, number, number]> {
  return Array.from({ length: farPick.n }, (_, n) => [farPick.k[n], farPick.sx[n], farPick.sy[n]] as const);
}
/** TWO SUNS: where the last picture drew each other sun of a pair, as [system, x, y] (a disc's centre, a far cell's middle; for checks). */
const pairPick = { k: new Int32Array(MOST_SYSTEMS * 4), sx: new Float32Array(MOST_SYSTEMS * 4), sy: new Float32Array(MOST_SYSTEMS * 4), n: 0 };
export function pairDrawn(): Array<readonly [number, number, number]> {
  return Array.from({ length: pairPick.n }, (_, n) => [pairPick.k[n], pairPick.sx[n], pairPick.sy[n]] as const);
}
/** G3: where the last picture drew each moon (a disc's centre) and how far from its world's drawn centre (in space, not on the screen), as [system, planet, moon, x, y, apart], for checks; at most MOON_PICKS. */
const MOON_PICKS = 96;
const moonPick = { at: new Float32Array(MOON_PICKS * 6), n: 0 };
export function moonsDrawn(): Array<readonly [number, number, number, number, number, number]> {
  return Array.from({ length: moonPick.n }, (_, n) => [moonPick.at[n * 6], moonPick.at[n * 6 + 1], moonPick.at[n * 6 + 2], moonPick.at[n * 6 + 3], moonPick.at[n * 6 + 4], moonPick.at[n * 6 + 5]] as const);
}
const pairPicked = (k: number, x: number, y: number) => {
  if (pairPick.n >= pairPick.k.length) return;
  pairPick.k[pairPick.n] = k;
  pairPick.sx[pairPick.n] = x;
  pairPick.sy[pairPick.n] = y;
  pairPick.n += 1;
};

/** Reused every step: nothing is made anew while drawing. */
const scratch = {
  kind: new Uint8Array(MOST_DRAWN),
  sx: new Float32Array(MOST_DRAWN),
  sy: new Float32Array(MOST_DRAWN),
  depth: new Float32Array(MOST_DRAWN),
  rad: new Float32Array(MOST_DRAWN),
  colour: new Uint32Array(MOST_DRAWN),
  night: new Uint32Array(MOST_DRAWN),
  /** Toward the sun, in the camera's frame (planets and moons). */
  lx: new Float32Array(MOST_DRAWN),
  ly: new Float32Array(MOST_DRAWN),
  lz: new Float32Array(MOST_DRAWN),
  /** Which system and planet, for a ring. -1: no ring. */
  ring: new Int32Array(MOST_DRAWN),
  /** Close up (`./closeup.ts`): stripes on a big planet (0: patches instead), their tilt, and which one it is for its own turn. */
  bands: new Uint8Array(MOST_DRAWN),
  tilt: new Float32Array(MOST_DRAWN),
  /** TURNS (turns.ts): a planet's own frame (9 numbers each: facing to planet, as globeFrame's) and how far it has turned. */
  frame: new Float64Array(MOST_DRAWN * 9),
  spun: new Float64Array(MOST_DRAWN),
  air: new Float32Array(MOST_DRAWN),
  cap: new Float32Array(MOST_DRAWN),
  /** TWO SUNS: 1 where a world has a second sun's light (`l2x..`, its frame as `lx..`), with each sun's cut (`twoLight`). */
  two: new Uint8Array(MOST_DRAWN),
  l2x: new Float32Array(MOST_DRAWN),
  l2y: new Float32Array(MOST_DRAWN),
  l2z: new Float32Array(MOST_DRAWN),
  cut1: new Float32Array(MOST_DRAWN),
  cut2: new Float32Array(MOST_DRAWN),
  which: new Int32Array(MOST_DRAWN),
  system: new Int32Array(MOST_DRAWN),
  wx: new Float32Array(MOST_DRAWN),
  wy: new Float32Array(MOST_DRAWN),
  wz: new Float32Array(MOST_DRAWN),
  order: [] as number[],
};
const where: Projected = { sx: 0, sy: 0, depth: 0 };
/** Where a HALO's planet is on the screen (R1201-11). */
const haloAt: Projected = { sx: 0, sy: 0, depth: 0 };
/** Where `cameFrom` puts a thing as the camera saw it a step ago, from where it was then but facing as it does now. */
const came: Projected = { sx: 0, sy: 0, depth: 0 };

/**
 * OMEGA's streaks (grey streaks, 2026-12-12): where (x, y, z) was on the screen a step ago if the camera had faced then as it
 * does now: its move streaks a thing, its turn does not. Put in `came` (with the hole's bend, `bentX`/`bentY`, as now);
 * false when it was not in front then.
 */
function cameFrom(camera: Camera, last: Vec, x: number, y: number, z: number, w: number, h: number, bentX: number, bentY: number): boolean {
  project(camera, x + camera.x - last.x, y + camera.y - last.y, z + camera.z - last.z, w, h, came);
  came.sx += bentX;
  came.sy += bentY;
  return came.depth > NEAR_PLANE;
}
/** The black holes between the systems seen big enough this frame to draw their disc: where, how big, how far. */
const holeSX = new Float32Array(MOST_HOLES);
const holeSY = new Float32Array(MOST_HOLES);
const holeSR = new Float32Array(MOST_HOLES);
const holeSD = new Float32Array(MOST_HOLES);
/** Which of the state's holes, where it may be drawn GRAND (OMEGA's); -1. */
const holeOf = new Int32Array(MOST_HOLES);
/** A hole out between the suns is drawn GRAND from so many cells across its dark's half on, wholly from so many more. */
const LOOSE_FROM = 6;
const LOOSE_OVER = 6;
/** Where the giant hole is seen this frame (`grand` may hold another). */
const giantSeen = { hx: 0, hy: 0, front: false, edge: 0, distance: 1, ahead: 1, reach: 0 };
/** The same for the giants (HEART): a galaxy has one. */
const MOST_HEARTS = 2;
const heartSX = new Float32Array(MOST_HEARTS);
const heartSY = new Float32Array(MOST_HEARTS);
const heartSR = new Float32Array(MOST_HEARTS);
const heartSD = new Float32Array(MOST_HEARTS);
/** 1: the giant hole is near but not in front of the camera, so its place on the screen is an old one (grand.ts writes it only in front). */
const heartBack = new Uint8Array(MOST_HEARTS);
/** Every black hole in view this frame that bends the sky: where, its ring, how far; and the order to bend them in. */
const lensX: number[] = [];
const lensY: number[] = [];
const lensRing: number[] = [];
const lensDepth: number[] = [];
/** For a giant (HEART), its disc's radius on the screen; 0 for a plain hole. */
const lensDisc: number[] = [];
/** The colours a heart was drawn in this frame: an orbit's dot in front of it goes over them as over empty sky. */
const heartInk = new Set<number>();
/** The colours of the galaxy band's dither this frame, which a giant bends as an even dither (`bendRim`); none with GALAXY at 0. */
const bandGlow: number[] = [];
const lensOrder: number[] = [];
/** The most holes bent in one frame (the biggest rings), and how much sky they may bend in all, in screens. */
const MOST_LENSES = 8;
const LENS_SCREENS = 2;
const lensKeep: number[] = [];
/** Orbit dots in front of a hole that bends the sky under them: where, their colour, how far; drawn once it has bent. */
const laterAt: number[] = [];
/** A square of the picture kept, and given back where what was drawn over it is not to be seen yet (`share` of it: in the same cells as a hole that is so much there, `./grand.ts`). */
let kept = new Uint32Array(0);
const keptBox = { x0: 0, y0: 0, x1: -1, y1: -1 };
function keepCells(pixels: Uint32Array, w: number, h: number, cx: number, cy: number, reach: number): void {
  const [x0, x1] = [Math.max(0, Math.floor(cx - reach)), Math.min(w - 1, Math.ceil(cx + reach))];
  const [y0, y1] = [Math.max(0, Math.floor(cy - reach)), Math.min(h - 1, Math.ceil(cy + reach))];
  Object.assign(keptBox, { x0, y0, x1, y1 });
  if (x1 < x0 || y1 < y0) return;
  const wide = x1 - x0 + 1;
  if (kept.length < wide * (y1 - y0 + 1)) kept = new Uint32Array(wide * (y1 - y0 + 1));
  for (let y = y0; y <= y1; y += 1) kept.set(pixels.subarray(y * w + x0, y * w + x1 + 1), (y - y0) * wide);
}
function giveBack(pixels: Uint32Array, w: number, share: number): void {
  const { x0, y0, x1, y1 } = keptBox;
  for (let y = y0; y <= y1; y += 1) {
    for (let x = x0; x <= x1; x += 1) if (BAYER[((x >> 1) & 3) + (((y >> 1) & 3) << 2)] <= share) pixels[y * w + x] = kept[(y - y0) * (x1 - x0 + 1) + x - x0];
  }
}
const laterCol: number[] = [];
const laterDepth: number[] = [];
const laterOrder: number[] = [];
/**
 * THE ORBIT LAYERS (DESCENT push 3, `./layers.ts`): what is painted in among the bodies by depth (the near half of each
 * layer's rings, and the satellites' and stations' lights), so a planet hides what is behind it and what is in front shows:
 * where, its colour, how far, and `glintOver` how much it lightens a cell already drawn (-1: a light, drawn over whatever is
 * there).
 */
const glintAt: number[] = [];
const glintCol: number[] = [];
const glintDepth: number[] = [];
const glintOver: number[] = [];
/** A near dot's own ink over what is drawn already (RT2's wakes); 0 or none: white, as every one was. */
const glintInk: number[] = [];
const glintOrder: number[] = [];
/** C6, the dots handed over: where, their colours, how far, and each one's depth and number in one number, to sort by. */
export const MOST_DOTS = 8192;
const dotAt = new Int32Array(MOST_DOTS);
const dotCol = new Uint32Array(MOST_DOTS);
const dotDepth = new Float64Array(MOST_DOTS);
/** Each one's depth in 64ths (one whole number), and the order they sort into: nearest first (see `sortDots`). */
const dotKey = new Uint32Array(MOST_DOTS);
const dotOrder = new Uint16Array(MOST_DOTS);
const dotSpare = new Uint16Array(MOST_DOTS);
const dotCount = new Uint32Array(256);
const DOT_TONES = 64;
const dotTones = new Uint32Array(DOT_TONES);
const dotSeen: Vec = { x: 0, y: 0, z: 0 };
/** The far half of each ring: put down last, on the cells still empty, so it covers nothing (a body, its air, an orbit). */
const backAt: number[] = [];
const backCol: number[] = [];
const layerAt: Vec = { x: 0, y: 0, z: 0 };
const layerWhere: Projected = { sx: 0, sy: 0, depth: 0 };

/**
 * READABLE AT TRUE SIZE (SCALE-STRETCH 23.4 rules 4 and 5, card RT2), only while `RATIOS.SUN` is not 1 in OMEGA (`readable`): off, as shipped,
 * every dotted orbit and rail is drawn by the lines it always was. At true size a world is one cell, and an orbit's dots were drawn on the empty
 * sky only, so in a galaxy's gas the orbit was gone and the world one lit cell among thousands. Here a dot is its ink laid over whatever the sky has
 * there (on the empty sky exactly the colour it was), its near arc brighter, and behind the body a wake in the body's own ink.
 */
/** An orbit has at most this many dots. */
const RING_MOST = 140;
/** Each dot of the ring being drawn: where, and how far (0 depth: not drawn). */
const ringX = new Float64Array(RING_MOST);
const ringY = new Float64Array(RING_MOST);
const ringDepth = new Float64Array(RING_MOST);
/** The nearest and farthest of them, and how much of the near arc's difference the ring's tilt earns (none face-on, all from a quarter). */
const ringSpan = { near: 0, far: 0, tilt: 0 };
/** What is under this ring's dots, so two dots of a small ring in one cell lay the ink once (the brighter), not twice. */
let ringNo = 0;
let ringSeen = new Int32Array(0);
let ringUnder = new Uint32Array(0);
let ringLit = new Float32Array(0);
/** RT2 rule 3: the cells a small world's moon holds this frame (stamped `heldNo`); no near orbit dot is laid over them. Only with the readable sky on. */
let moonHold = false;
let heldNo = 0;
let heldCells = new Uint32Array(0);
/** The body on the ring: its mean anomaly, its ink, its light (0 to 1) and its disc's radius in cells. */
const onRing = { m: 0, e: 0, ink: 0, light: 0, disc: 0 };
const NEAR_ARC_TILT = 0.25;

function ringSpans(dots: number, radius: number, cells: number): void {
  let near = Infinity, far = 0;
  for (let d = 0; d < dots; d += 1) {
    if (ringDepth[d] <= 0) continue;
    near = Math.min(near, ringDepth[d]);
    far = Math.max(far, ringDepth[d]);
  }
  ringSpan.near = near;
  ringSpan.far = far;
  ringSpan.tilt = far > near ? Math.min(1, (far - near) / (2 * radius * NEAR_ARC_TILT)) : 0;
  if (ringSeen.length !== cells) [ringSeen, ringUnder, ringLit, ringNo] = [new Int32Array(cells), new Uint32Array(cells), new Float32Array(cells), 0];
  ringNo += 1;
}
/** The light of a ring's dot (of its ink) and, in `wakeShare`, how much of that ink is the body's: `own` its light with no body near. */
let wakeShare = 0;
function ringLight(own: number, dotE: number, depth: number): number {
  const base = own * (1 - (1 - arcLight(depth, ringSpan.near, ringSpan.far)) * ringSpan.tilt);
  const lit = wakeOf(behindOf(onRing.m, dotE, onRing.e), base, onRing.light, onRing.disc);
  wakeShare = lit > base ? Math.min(1, (lit - base) / Math.max(1e-6, WAKE_PEAK * onRing.light - base)) : 0;
  return lit;
}
function ringDot(pixels: Uint32Array, i: number, ink: number, lit: number, black: number): void {
  if (ringSeen[i] === ringNo) {
    if (lit <= ringLit[i]) return;
  } else {
    ringSeen[i] = ringNo;
    ringUnder[i] = pixels[i];
  }
  // (Never on a hole's dark.)
  if (ringUnder[i] === black) return;
  ringLit[i] = lit;
  pixels[i] = mix(ringUnder[i] === 0 ? black : ringUnder[i], ink, lit);
}

/**
 * One faint dotted ring round a planet at (px, py, pz), `depth` away: `rail` scaled by `scale` (1 for a moon's rail in world
 * units, the planet's drawn radius for a satellite's), `light` its share of the planet's colour, fading in from 3 cells
 * across as the planets' orbits do. Its far half on the empty sky only, as every orbit dot is (the planet then covers it);
 * its near half in among the bodies by depth, so it crosses its planet's face as a faint lighter dotted line (a moon goes
 * round just outside its world's disc, so most of a moon's ring is in front of it or behind it).
 */
function layerRing(pixels: Uint32Array, camera: Camera, w: number, h: number, rail: Orbit, scale: number, px: number, py: number, pz: number, depth: number, focal: number, colour: number, light: number, black: number, readable = false): void {
  const onScreen = (rail.a * scale * focal) / depth;
  const shown = Math.min(1, Math.max(0, (onScreen - 3) / ORBIT_FADE));
  if (shown <= 0.02 || light <= 0) return;
  const col = mix(black, colour, light * shown);
  const dots = Math.max(10, Math.min(140, Math.round((onScreen * 6.3) / 4)));
  if (readable) {
    for (let d = 0; d < dots; d += 1) {
      pointOnEllipse(rail, (d / dots) * Math.PI * 2, layerAt);
      const [x, y, z] = [px + layerAt.x * scale, py + layerAt.y * scale, pz + layerAt.z * scale];
      project(camera, x, y, z, w, h, layerWhere);
      [ringX[d], ringY[d]] = [layerWhere.sx, layerWhere.sy];
      ringDepth[d] = layerWhere.depth < NEAR_PLANE ? 0 : layerWhere.depth;
    }
    ringSpans(dots, rail.a * scale, w * h);
    for (let d = 0; d < dots; d += 1) {
      const [ox, oy] = [Math.floor(ringX[d]), Math.floor(ringY[d])];
      if (ringDepth[d] <= 0 || ox < 0 || ox >= w || oy < 0 || oy >= h) continue;
      const E = (d / dots) * Math.PI * 2;
      const lit = ringLight(light * shown, E, ringDepth[d]);
      const ink = wakeShare > 0 ? mix(colour, onRing.ink, wakeShare) : colour;
      pointOnEllipse(rail, E, layerAt);
      if (ringDepth[d] < depth && !hiddenByFollowed(camera, px + layerAt.x * scale, py + layerAt.y * scale, pz + layerAt.z * scale)) {
        // The near half goes over its world and under every moon nearer than it, so no dot lies on a moon's one cell; its wake in the moon's ink, not white.
        glintAt.push(oy * w + ox);
        glintCol.push(mix(black, ink, lit));
        glintDepth.push(depth * (1 - 1e-9));
        glintOver.push(lit);
        glintInk[glintAt.length - 1] = wakeShare > 0 ? mix(pixel(255, 255, 255), onRing.ink, wakeShare) : 0;
      } else ringDot(pixels, oy * w + ox, ink, lit, black); // (The far half now, before any body: over the sky, under every world.)
    }
    return;
  }
  for (let d = 0; d < dots; d += 1) {
    pointOnEllipse(rail, (d / dots) * Math.PI * 2, layerAt);
    project(camera, px + layerAt.x * scale, py + layerAt.y * scale, pz + layerAt.z * scale, w, h, layerWhere);
    if (layerWhere.depth < NEAR_PLANE) continue;
    const ox = Math.floor(layerWhere.sx), oy = Math.floor(layerWhere.sy);
    if (ox < 0 || ox >= w || oy < 0 || oy >= h) continue;
    // (B9: a near dot the followed planet's sphere hides goes with the far half, under it.)
    if (layerWhere.depth < depth && !hiddenByFollowed(camera, px + layerAt.x * scale, py + layerAt.y * scale, pz + layerAt.z * scale)) {
      glintAt.push(oy * w + ox);
      glintCol.push(col);
      glintDepth.push(layerWhere.depth);
      glintOver.push(light * shown);
    } else {
      backAt.push(oy * w + ox);
      backCol.push(col);
    }
  }
}

/** GRAND's hole in the list (its `lensDisc` Infinity: the sky is bent as it is drawn, not after): how far out it is drawn. */
let grandLens = Infinity;

/** How far round a hole of the list the sky is touched: what it bends, and for a giant what is drawn of it. */
const lensOut = (k: number): number => (lensDisc[k] === Infinity ? grandLens : lensDisc[k] > 0 ? Math.max(rimReach(lensDisc[k]), lensDisc[k] * HEART_REACH) : lensReach(lensRing[k]));

/** Keeps the biggest rings, giants first, at most MOST_LENSES and about LENS_SCREENS screens of sky bent in all (always the biggest one). */
function capLenses(w: number, h: number): void {
  lensKeep.length = lensX.length;
  for (let k = 0; k < lensX.length; k += 1) lensKeep[k] = k;
  lensKeep.sort((a, b) => Number(lensDisc[b] > 0) - Number(lensDisc[a] > 0) || lensRing[b] - lensRing[a]);
  let area = 0;
  let kept = 0;
  for (const k of lensKeep) {
    const side = lensOut(k) * 2;
    const more = lensDisc[k] === Infinity ? 0 : Math.min(w, side) * Math.min(h, side);
    if (kept >= MOST_LENSES || (kept > 0 && area + more > LENS_SCREENS * w * h)) break;
    area += more;
    kept += 1;
  }
  if (kept === lensX.length) return;
  const keep = lensKeep.slice(0, kept);
  const [xs, ys, rs, ds, gs] = [keep.map((k) => lensX[k]), keep.map((k) => lensY[k]), keep.map((k) => lensRing[k]), keep.map((k) => lensDepth[k]), keep.map((k) => lensDisc[k])];
  lensX.length = lensY.length = lensRing.length = lensDepth.length = lensDisc.length = 0;
  lensX.push(...xs);
  lensY.push(...ys);
  lensRing.push(...rs);
  lensDepth.push(...ds);
  lensDisc.push(...gs);
}

/** Whether a dot here is in front of a hole that bends the sky under it (so it is drawn after that hole has bent). */
function beforeALens(sx: number, sy: number, depth: number): boolean {
  for (let k = 0; k < lensX.length; k += 1) {
    if (lensDepth[k] <= depth) continue;
    const reach = lensOut(k);
    const dx = sx - lensX[k], dy = sy - lensY[k];
    if (dx * dx + dy * dy < reach * reach) return true;
  }
  return false;
}
const at: Vec = { x: 0, y: 0, z: 0 };
const moonAt: Vec = { x: 0, y: 0, z: 0 };

/**
 * THE 7a SWEEP, B9: the planet followed as a ball in the world (middle and radius; radius 0: none), so what its sphere hides
 * is put down behind it. Bodies and lights were put in order by their MIDDLE's depth, and close up the planet's middle is a
 * radius away under the ground: a moon off to the side, a satellite's glint or an orbit dot nearer than that middle was drawn
 * over the ground even from behind the horizon.
 */
const hider = { x: 0, y: 0, z: 0, r: 0, depth: 0, horizon: 0 };
const hiderWhere: Projected = { sx: 0, sy: 0, depth: 0 };
/** Whether the followed planet's sphere lies between the camera and the point (x, y, z). */
function hiddenByFollowed(camera: Camera, x: number, y: number, z: number): boolean {
  if (hider.r <= 0) return false;
  const dx = x - camera.x, dy = y - camera.y, dz = z - camera.z;
  const length = Math.hypot(dx, dy, dz);
  if (length <= 0) return false;
  const cx = hider.x - camera.x, cy = hider.y - camera.y, cz = hider.z - camera.z;
  const along = (cx * dx + cy * dy + cz * dz) / length;
  if (along <= 0) return false;
  const off2 = cx * cx + cy * cy + cz * cz - along * along;
  const r2 = hider.r * hider.r;
  if (off2 >= r2) return false;
  // Where the line first meets the sphere: before the point, so the point is behind it.
  return along - Math.sqrt(r2 - off2) < length;
}
/**
 * C6: the handed dots that can be seen, farthest last, into `dotAt` and the rest; returns how many. (Sorted as plain
 * numbers, a radix sort of their depths in 64ths: several times quicker than sorting with a function.)
 */
/** `dotOrder` = the first n dots, nearest first (a stable radix sort of `dotKey`: four passes of eight bits). */
function sortDots(n: number): void {
  for (let k = 0; k < n; k += 1) dotOrder[k] = k;
  let from = dotOrder, to = dotSpare;
  for (let shift = 0; shift < 32; shift += 8) {
    dotCount.fill(0);
    for (let k = 0; k < n; k += 1) dotCount[(dotKey[from[k]] >>> shift) & 255] += 1;
    let at = 0;
    for (let b = 0; b < 256; b += 1) {
      const c = dotCount[b];
      dotCount[b] = at;
      at += c;
    }
    for (let k = 0; k < n; k += 1) to[dotCount[(dotKey[from[k]] >>> shift) & 255]++] = from[k];
    [from, to] = [to, from];
  }
  // (An even number of passes: the sorted order is back in dotOrder.)
}

/**
 * G1: a loose body is wholly a system's out to LOOSE_IN of its reaches (and 2) from its sun, a point of the galaxy's past
 * LOOSE_OUT (OMEGA's suns are only a few reaches apart in the galaxy's numbers); a system whose edge is LOOSE_SHARE reaches
 * further off than the nearest one's has no part of it. Shared evenly between two suns' edges, it is drawn between the two
 * systems as drawn, as the galaxy's point halfway between them is.
 */
const LOOSE_IN = 1.5;
const LOOSE_OUT = 2;
const LOOSE_SHARE = 0.5;
const looseAt: Vec = { x: 0, y: 0, z: 0 };
const looseOver: number[] = [];
/**
 * G1: a loose body's place (`at`, the galaxy's) into the frame, in place: a planet let loose from a system (`of`) with that
 * system, moved with its sun; anything else a point of the galaxy (`gearG` times as far from `rf`) pulled with each system it
 * is in or near, by any sun (so the ruler's switch never moves it): wholly within LOOSE_IN reaches, easing off to nothing at
 * LOOSE_OUT, shared out where two systems' edges meet (their suns are only a few reaches apart in the galaxy's numbers), so
 * that it never jumps as it goes from one to the gulf or the next.
 */
function freeInFrame(state: StarState, b: Free, at: Vec, rf: Vec, gearG: number, rulerSun: number): void {
  if (b.kind === PLANET && b.of !== undefined) {
    if (sunIn(state) !== 1) widenFree(state, b.of >> 4, b, at);
    shiftInFrame(state, at, b.of >> 4, rf, gearG, rulerSun);
    return;
  }
  const { systems, sb } = state;
  const [x, y, z] = [at.x, at.y, at.z];
  shiftInFrame(state, at, -1, rf, gearG, rulerSun);
  const [gx, gy, gz] = [at.x, at.y, at.z];
  let [wx, wy, wz, sum, least] = [0, 0, 0, 0, Infinity];
  for (let n = 0; n < systems.length; n += 1) {
    const s = systems[n];
    const c = n === rulerSun ? rulerAt(state, n) : null;
    const d = c !== null ? Math.hypot(x - c.x, y - c.y, z - c.z) : Math.hypot(x - s.x - sb.off[n * 3], y - s.y - sb.off[n * 3 + 1], z - s.z - sb.off[n * 3 + 2]);
    looseOver[n] = sb.how[n] === GONE ? Infinity : (d - 2) / Math.max(s.reach, 1e-6);
    least = Math.min(least, looseOver[n]);
  }
  for (let n = 0; n < systems.length; n += 1) {
    const u = (Math.max(looseOver[n], LOOSE_IN) - LOOSE_IN) / (LOOSE_OUT - LOOSE_IN);
    const v = (looseOver[n] - least) / LOOSE_SHARE;
    if (u >= 1 || v >= 1) continue;
    const t = (1 - u * u * (3 - 2 * u)) * (1 - v * v * (3 - 2 * v));
    [looseAt.x, looseAt.y, looseAt.z] = [x, y, z];
    if (sunIn(state) !== 1) widenFree(state, n, b, looseAt);
    shiftInFrame(state, looseAt, n, rf, gearG, rulerSun);
    [wx, wy, wz, sum] = [wx + t * (looseAt.x - gx), wy + t * (looseAt.y - gy), wz + t * (looseAt.z - gz), sum + t];
  }
  const by = sum > 1 ? 1 / sum : 1;
  [at.x, at.y, at.z] = [gx + wx * by, gy + wy * by, gz + wz * by];
}

/** G1: `at`, a point of system `j`'s (-1: a galaxy point), moved to where the frame draws it (its system `gearG` times as far round `rf`, at today's size). */
function shiftInFrame(state: StarState, at: Vec, j: number, rf: Vec, gearG: number, rulerSun: number): void {
  const sb = state.sb;
  if (j >= 0 && j < state.systems.length) {
    if (j === rulerSun) return;
    const s = state.systems[j];
    at.x += (gearG - 1) * (s.x + sb.off[j * 3] - rf.x);
    at.y += (gearG - 1) * (s.y + sb.off[j * 3 + 1] - rf.y);
    at.z += (gearG - 1) * (s.z + sb.off[j * 3 + 2] - rf.z);
    return;
  }
  at.x = rf.x + (at.x - rf.x) * gearG;
  at.y = rf.y + (at.y - rf.y) * gearG;
  at.z = rf.z + (at.z - rf.z) * gearG;
}

/**
 * G1, THE ONE SHARED PROJECTION HELPER (coordinator-1218's rule 2): a point (x, y, z) of system `k`'s (-1: a point of the galaxy's
 * own), in the numbers it is drawn in for `state.camera`, into `out`: project it with `state.camera` and it lands where the
 * picture has it (its system at today's size, the galaxy STARS times as far), whichever ruler. Gear off, or `k` the ruler's
 * own system: as it is. A caller that projects a system's body itself (FATED's press, seen and rail) asks here first.
 */
export function inFrameOf(state: StarState, x: number, y: number, z: number, k: number, out: Vec): Vec {
  out.x = x;
  out.y = y;
  out.z = z;
  const rulerSun = state.ruler.of;
  const gearG = rulerSun >= 0 ? state.ruler.g : starsOf(state);
  if (gearG === 1) return out;
  shiftInFrame(state, out, k, rulerSun >= 0 ? rulerAt(state, rulerSun) : state.camera, gearG, rulerSun);
  return out;
}

function listDots(state: StarState, dots: StarDots, w: number, h: number, colourOf: (tone: number) => number, black: number, rf: Vec | null = null, gearG = 1): number {
  const { camera, sb } = state;
  const rulerSun = state.ruler.of;
  for (let k = 0; k < DOT_TONES; k += 1) dotTones[k] = colourOf((k + 0.5) / DOT_TONES);
  const { x, y, z, tone, light } = dots;
  const most = Math.min(dots.count, x.length);
  let n = 0;
  for (let k = 0; k < most && n < MOST_DOTS; k += 1) {
    const lit = light[k];
    if (!(lit > 0)) continue;
    seenAt(state, x[k], y[k], z[k], dotSeen);
    if (rf !== null) {
      // (G1: into the frame, with its system's sun, or as a point of the galaxy.)
      const j = dots.system === undefined ? -1 : dots.system[k];
      if (j >= 0 && j < state.systems.length) {
        if (j !== rulerSun) {
          const s = state.systems[j];
          dotSeen.x += (gearG - 1) * (s.x + sb.off[j * 3] - rf.x);
          dotSeen.y += (gearG - 1) * (s.y + sb.off[j * 3 + 1] - rf.y);
          dotSeen.z += (gearG - 1) * (s.z + sb.off[j * 3 + 2] - rf.z);
        }
      } else {
        dotSeen.x = rf.x + (dotSeen.x - rf.x) * gearG;
        dotSeen.y = rf.y + (dotSeen.y - rf.y) * gearG;
        dotSeen.z = rf.z + (dotSeen.z - rf.z) * gearG;
      }
    }
    project(camera, dotSeen.x, dotSeen.y, dotSeen.z, w, h, layerWhere);
    const gx = Math.floor(layerWhere.sx), gy = Math.floor(layerWhere.sy);
    if (!(layerWhere.depth >= NEAR_PLANE && gx >= 0 && gx < w && gy >= 0 && gy < h)) continue;
    if (hiddenByFollowed(camera, dotSeen.x, dotSeen.y, dotSeen.z)) continue;
    const colour = dotTones[Math.max(0, Math.min(DOT_TONES - 1, Math.floor(tone[k] * DOT_TONES)))];
    dotAt[n] = gy * w + gx;
    dotCol[n] = lit < 1 ? mix(black, colour, lit) : colour;
    dotDepth[n] = layerWhere.depth;
    dotKey[n] = Math.min(0xffffffff, Math.floor(layerWhere.depth * 64));
    n += 1;
  }
  sortDots(n);
  return n;
}

/**
 * OMEGA: how much farther out a planet's moons go round than their rails say. SIZE swells the planets (three times, as it
 * comes) and not the rails, so close to a planet its moons were half in its ground: out past where its ground takes over
 * (2.4 radii, CAMERA_FROM) for one you can land on, and clear of its disc for the rest. (`MOONS` off: where STARFIELDPLUS has them, for the checks, as `BURN` is.)
 */
export const MOONS = { on: true };
const moonsOut = (planet: Planet, size: number): number => (MOONS.on ? 1 : 0) * Math.max(0, planet.radius * size * (planet.radius > 0.36 ? 1.6 : 2.6) - planet.radius * 2.2 - 0.35);
/**
 * A body's depth for the drawing order: one the followed planet hides (its middle behind the sphere) goes down before it.
 * Through the terrain camera all that is farther than the horizon does, in its own order (a moon half under it, too).
 */
function depthBehind(camera: Camera, x: number, y: number, z: number, depth: number): number {
  if (hider.r > 0 && hider.horizon > 0) {
    const away = Math.hypot(x - camera.x, y - camera.y, z - camera.z);
    return away > hider.horizon ? Math.max(depth, hider.depth * 1.000001 + away * 1e-7) : depth;
  }
  return hiddenByFollowed(camera, x, y, z) ? Math.max(depth, hider.depth * 1.000001 + 1e-9) : depth;
}

/** THE BLOOM: how much of its sun's colour a planet's or a moon's lit side takes (its lit edge takes more: `sunEdge`). */
const SUN_TINT = 0.03;
/** The cells (x, y pairs) of this frame's planet dots out beside their suns: the glow is kept off them, as it is off a planet's disc. */
const BLOOM_DOTS: number[] = [];
/** The planet followed hides the cells well inside its edge, once it is this many cells across its radius. */
const COVER_FROM = 24;
const COVER_IN = 0.97;
const cover: Cover = { from: new Int32Array(0), to: new Int32Array(0) };
/**
 * The cells of each row the planet followed is sure to cover, into `cover`: its disc, or through the terrain camera (`ground`)
 * the ball as that camera sees it, each a little smaller than it is drawn.
 */
function coverOf(camera: Camera, w: number, h: number, ground: boolean, sx: number, sy: number, rad: number): void {
  if (cover.from.length < h) [cover.from, cover.to] = [new Int32Array(h), new Int32Array(h)];
  const r = ground ? hider.r * COVER_IN : rad * COVER_IN - 1;
  const [cx, cy, cz] = [hider.x - camera.x, hider.y - camera.y, hider.z - camera.z];
  const right = cx * camera.rx + cy * camera.ry + cz * camera.rz;
  const up = cx * camera.ux + cy * camera.uy + cz * camera.uz;
  const ahead = cx * camera.fx + cy * camera.fy + cz * camera.fz;
  // A line of sight meets the ball where (its way . the middle)^2 >= its length^2 x q: along a row, between two ends.
  const q = cx * cx + cy * cy + cz * cz - r * r;
  const a = right * right - q;
  for (let y = 0; y < h; y += 1) {
    let [left, last] = [0, -1];
    if (ground) {
      const tall = (h / 2 - y - 0.5) / camera.focal;
      const c = ahead + tall * up;
      const b = c * right;
      const d = b * b - a * (c * c - (1 + tall * tall) * q);
      if (a < 0 && d > 0) {
        const [x0, x1] = [(-b + Math.sqrt(d)) / a, (-b - Math.sqrt(d)) / a];
        if (c + ((x0 + x1) / 2) * right > 0) [left, last] = [x0 * camera.focal + w / 2, x1 * camera.focal + w / 2];
      }
    } else {
      const off = y + 0.5 - sy;
      const half = Math.sqrt(Math.max(0, r * r - off * off));
      if (half > 0) [left, last] = [sx - half, sx + half];
    }
    cover.from[y] = Math.max(0, Math.ceil(left - 0.5));
    cover.to[y] = Math.min(w - 1, Math.floor(last - 0.5));
  }
}

/**
 * R1201-11 push (b): in RUSH the cosmos repeats every REPEAT (REPEAT_UP upward) and a system was drawn only at its nearest
 * repeat, out to half a repeat. Under the far stages every repeat of it out to RUSH_FAR is a distant star as well: one cell
 * in the system's own colour, fading in from a quarter repeat as the nearest repeat's body fades out, at a distant star's
 * light (`farFade`), twinkling past DISTANT_FROM as the drift's do, and fading out over the last RUSH_EDGE, so nothing pops
 * in or out. Kept with the far stages' cells: no AFTERGLOW trail.
 */
const RUSH_FAR = 1800;
const RUSH_EDGE = 300;
const rushAt = { sx: 0, sy: 0, depth: 0 };
function rushRepeats(state: StarState, pixels: Uint32Array, count: number, far: number, ground: number, twinkle: number, still: boolean, colourOf: (k: number) => number): void {
  const { camera, w, h, sb } = state;
  const fromNear = far * 0.5;
  const reach2 = RUSH_FAR * RUSH_FAR;
  const across = Math.ceil((RUSH_FAR + REPEAT / 2) / REPEAT) - 1;
  const up = Math.ceil((RUSH_FAR + REPEAT_UP / 2) / REPEAT_UP) - 1;
  for (let k = 0; k < sunTop(state, count); k += 1) {
    if (!sunOn(state, k, count)) continue; // SKY
    if (sb.how[k] === GONE) continue;
    const system = state.systems[k];
    // The nearest repeat, from the camera.
    const nx = wrap(system.x + sb.off[k * 3] - camera.x, REPEAT);
    const ny = wrap(system.y + sb.off[k * 3 + 1] - camera.y, REPEAT_UP);
    const nz = wrap(system.z + sb.off[k * 3 + 2] - camera.z, REPEAT);
    let colour = -1;
    for (let i = -across; i <= across; i += 1) {
      const x = nx + i * REPEAT;
      for (let l = -across; l <= across; l += 1) {
        const z = nz + l * REPEAT;
        const flat = x * x + z * z;
        if (flat > reach2) continue;
        for (let j = -up; j <= up; j += 1) {
          const y = ny + j * REPEAT_UP;
          if (flat + y * y > reach2) continue;
          const depth = x * camera.fx + y * camera.fy + z * camera.fz;
          if (depth <= fromNear || depth > RUSH_FAR) continue;
          project(camera, camera.x + x, camera.y + y, camera.z + z, w, h, rushAt);
          if (rushAt.sx < 0 || rushAt.sx >= w || rushAt.sy < 0 || rushAt.sy >= h) continue;
          // Each repeat twinkles in its own time.
          const shine = farFade(depth) * Math.min(1, (depth - fromNear) / fromNear) * Math.min(1, (RUSH_FAR - depth) / RUSH_EDGE) * twinkleOf(state.t + state.heldT, k + i * 7 + l * 13 + j * 31, twinkle, depth, still);
          if (shine < ARM_FLOOR) continue;
          if (colour < 0) colour = colourOf(k);
          farCell(farCells, pixels, w, h, Math.round(rushAt.sx - 0.5), Math.round(rushAt.sy - 0.5), mix(ground, colour, shine));
        }
      }
    }
  }
}

/** The sun of a system as it was put down to be drawn this frame, on the screen; undefined: not drawn. */
function sunDiscOf(system: number, drawn: number): { x: number; y: number; r: number } | undefined {
  const s = scratch;
  for (let n = 0; n < drawn; n += 1) if (s.kind[n] === 0 && s.which[n] === system && s.system[n] === system) return { x: s.sx[n], y: s.sy[n], r: s.rad[n] };
  return undefined;
}

/** GRAND part 6: another planet of the system, seen from the ground of one: a bright cell with arms of light (the air's sky goes over it by day). */
function neighbourStar(pixels: Uint32Array, w: number, h: number, x: number, y: number, r: number, ink: number, white: number): void {
  const cx = Math.floor(x);
  const cy = Math.floor(y);
  const put = (px: number, py: number, colour: number): void => {
    if (px >= 0 && px < w && py >= 0 && py < h) pixels[py * w + px] = colour;
  };
  const long = 1 + Math.min(3, Math.round(r * 2));
  for (let n = 1; n <= long; n += 1) {
    const faint = mix(pixel(0, 0, 0), ink, 0.85 * (1 - (n - 1) / long));
    const out = Math.round(r) + n - 1;
    put(cx + out, cy, faint);
    put(cx - out, cy, faint);
    put(cx, cy + out, faint);
    put(cx, cy - out, faint);
  }
  put(cx, cy, white);
}

/** GRAND part 6: what lights the night ground of a system's worlds: its galaxy's heart's own gold, for one in its court. */
const COURT = 420;
function nightLightOf(state: StarState, system: StarSystem, palette: Palette, face: Pick<Camera, 'rx' | 'ry' | 'rz' | 'ux' | 'uy' | 'uz' | 'fx' | 'fy' | 'fz'>): { nightLight?: number; nightFrom?: { x: number; y: number; z: number } } {
  for (const hole of state.holes) {
    const [x, y, z] = [hole.x - system.x, hole.y - system.y, hole.z - system.z];
    if (hole.giant !== true || Math.hypot(x, y, z) >= COURT * Math.max(1, state.span / 8)) continue;
    // (The way to it as a planet's sun is given: in the frame facing the planet.)
    return {
      nightLight: mix(pixel(0, 0, 0), dye(palette, 'tangerine'), 0.75),
      nightFrom: { x: x * face.rx + y * face.ry + z * face.rz, y: -(x * face.ux + y * face.uy + z * face.uz), z: x * face.fx + y * face.fy + z * face.fz },
    };
  }
  return {};
}

/** The universe as colours: far stars, then dotted orbits, then suns, planets and moons from the farthest to the nearest. */
export function renderStars(state: StarState, values: Values, pixels: Uint32Array, palette: Palette, env?: EngineEnv): void {
  // G1: the galaxy's layers are drawn with `state.camera` set to the galaxy camera; whatever happens, it is the camera again after.
  const own = state.camera;
  try {
    drawStars(state, values, pixels, palette, env);
  } finally {
    state.camera = own;
    IN_FRAME.on = false;
  }
}

function drawStars(state: StarState, values: Values, pixels: Uint32Array, palette: Palette, env?: EngineEnv): void {
  const { w, h } = state;
  // G1 THE STAR GULF: the galaxy's own layers from the galaxy camera (`galaxyCamera`), then the systems in one frame `gearG`
  // (STARS) times the galaxy, every system at today's size in it: round the followed sun in its ruler (the camera's own
  // numbers), round the camera in the galaxy's. So a near plane, a reach or a size in the frame means what it means today, in
  // either ruler, and the picture is the same from both. Gear off: one camera, gearG 1, dot for dot.
  const realCamera = state.camera;
  const gcam = galaxyCamera(state);
  const gearG = state.ruler.of >= 0 ? state.ruler.g : starsOf(state);
  let camera = gcam;
  state.camera = gcam;
  pixels.fill(0);
  hearSpace(state, values);
  // SKY SOUND hears nothing until the sky over the followed planet's horizon is drawn below (out of the air: silence).
  state.hear.air = 0;
  state.hear.wind = 0;
  state.hear.storm = 0;
  const black = pixel(0, 0, 0);
  // MIX (Luke, 2026-12-11: "also yes make colours mix the default", OMEGA's): the suns and planets (and a sun's own light: its
  // glow, its flashes, the dust it lights) as SKY has them; everything else (the galaxy's band and grains, nebulae, far stars,
  // moments, sparks, the hole's light) as RAINBOW.
  const picked = values.colours as string;
  const chosen = picked === 'mix' ? 'rainbow' : picked;
  const bodies = picked === 'mix' ? 'sky' : picked;
  const set = chosen === 'rainbow' || chosen === 'sky' ? null : (SETS[chosen] ?? SETS.white).map((name) => dye(palette, name));
  const fromSet = (tone: number) => (set === null ? wheel(tone) : set[Math.floor(tone * set.length) % set.length]);
  // R3: an aged galaxy's suns are cooler (undefined age: 1, the heat as it always was).
  const cool = 1 - AGE_COOL * (state.age ?? 0);
  // MIX's RAINBOW SYSTEMS (`./mix.ts`): one system in 50 keeps rainbow suns and planets. A sun or planet is asked with its
  // system's number `k`; without one it is SKY's.
  const skyFor = (k: number | undefined) => bodies === 'sky' && !(picked === 'mix' && k !== undefined && k >= 0 && k < state.systems.length && wildAt(state, state.systems[k]));
  const sunColour = (heat: number, tone: number, k?: number) => (skyFor(k) ? dye(palette, SUN_HEAT[Math.min(SUN_HEAT.length - 1, Math.floor(heat * cool * SUN_HEAT.length))]) : fromSet(tone));
  const planetColour = (tone: number, k?: number) => (skyFor(k) ? dye(palette, PLANET_DYES[Math.floor(tone * PLANET_DYES.length) % PLANET_DYES.length]) : fromSet(tone));
  // TRUE COLOUR (`./true-colour.ts`): a planet whose land TERRAIN draws close up is its land's hue from afar too.
  const landed = chosen !== 'white' && (state.features.terrain || TERRAIN.on);
  const planetInk = (k: number, p: number): number => {
    const planet = state.systems[k].planets[p];
    const own = planetColour(planet.tone, k);
    if (!landed || planet.radius > 0.36) return own;
    const heat = state.systems[k].heat;
    return trueInk(state.terrain, state.systems, k, p, palette, own, sunColour(heat, (heat * 7.3) % 1, k));
  };
  const white = dye(palette, 'white');
  const size = sizeOf(state, values);
  state.drawnSize = size;
  // READABLE AT TRUE SIZE (RT2): with the true sun on, and only then.
  const readable = readableIn(state);
  moonHold = readable;
  if (readable) {
    if (heldCells.length < w * h) heldCells = new Uint32Array(w * h);
    heldNo = (heldNo + 1) >>> 0 || 1;
  }
  STRETCH_HUNG.planet = null;
  const orbitsShown = num(values, 'orbits') / 100;
  const glow = (num(values, 'glow') / 100) * (1 + GLOW_SWELL * state.swell);
  const twinkle = num(values, 'twinkle') / 100;
  const warp = warpOf(state.hyper);
  const focal = camera.focal;
  const rush = state.rushing;
  // In RUSH the cosmos repeats, so nothing farther than half a repeat is drawn (it fades in before that).
  const span = state.span;
  const far = rush ? REPEAT / 2 : FAR * span;
  // THE FAR STAGES (R1201-11, `./stages.ts`): out of RUSH a system is drawn on past `far`, as a halo, a spark, a distant star,
  // out to STAGE_FAR. Everything else (black holes, what POWERS added) stops at `far` as before.
  const staged = STAGES.on;
  // R12: from outside, the far edge moves out past the far end, and no system is drawn fainter than `least` of its colour.
  const { portrait } = state;
  const risen = portrait === null || rush ? 0 : waveOf(state.outer.p);
  // (Not yet at all, however a sum is rounded.)
  const wave = risen < 1e-6 ? 0 : risen;
  const reach = portrait === null || wave <= 0 ? span : reachRatio(portrait, wave, focal, span);
  const least = systemLeast(wave);
  // (One with no sun lit yet: its gas, with no bright heart.)
  const gas = portrait !== null && wave > 0 && gasOnly(Math.round(num(values, 'systems')), coreOf(state.systems), state.age); // SKY: the lit share is of the galaxy's own suns
  // (Its knot goes as the view rises, as the GRAND look of its hole does below: put out at once, the heart dropped from 14.9
  // cells to 3.4 and its rings went in one frame. Luke, 2026-12-12: "i need the scale to be entirely retained".)
  if (portrait !== null) state.heartKnot = knotOf(portrait, camera, wave) * (gas ? 1 - wave : 1);
  const farSys = rush || !staged ? far : STAGE_FAR * reach;
  const still = env?.still === true;
  // The far stages fade toward the ground the empty sky is painted (a theme's tinted desk), so the faintest stays in sight on it.
  const farGround = env?.ground ?? black;
  farCells.count = 0;
  // C8, INSIDE AN UNLIT GALAXY (COSMOLOGY.md; OMEGA only): `starless` draws no sun, planet, ring or moon, but a small dim clump of
  // gas where each sun will be (the blueprint); `heart` (0 to 1) is the share of its full radius the giant hole is drawn and bends
  // the sky at: 0 before its well locks (none at all), 0.12 by the end of the rush, 1 once grown. Both missing: as it was.
  const starless = state.features.omega && values.starless === true;
  const heartShare = state.features.omega ? shareOf(values, 'heart') : 1;
  const clumpInk = starless ? clumpOf(farGround) : black;
  // How strongly things streak: a warp jump, or the speed of a rush; and how long the streaks are (WARP).
  const streak = Math.max(warp, rush ? Math.min(1, Math.abs(state.velocity) / TOP_SPEED) * 0.9 : 0);
  // WARP 0: no streaks, but a warp jump always streaks a little.
  const trail = Math.max((num(values, 'warp') / 100) * 8, warp * 3);

  // THE GALAXY behind everything (`./galaxy.ts`): its band, its glow, the far galaxies. GALAXY 0 draws none of it and leaves
  // the far stars as they were.
  const galaxy = num(values, 'galaxy') / 100;
  // GRAND (`./grand.ts`): OMEGA's giant hole bends the whole sky, each thing as it is drawn.
  grand.on = false;
  grand.drawn = false;
  // One that is out between the suns does too, when it is near enough to look bigger.
  let grandHole: Hole | null = null;
  let mainHole: Hole | null = null;
  let mainSize = 0;
  // (A galaxy of gas too: its hole's look fades by 1 - wave where it is drawn, as a lit one's does.)
  if (grandly(state) && wave < 1) {
    if (heartShare > 0) for (const hole of state.holes) if (hole.giant === true) { grandHole = hole; break; }
    if (grandHole !== null) {
      mainHole = grandHole;
      mainSize = grandRadius(grandHole.r) * heartShare;
      setGrand(camera, grandHole.x, grandHole.y, grandHole.z, mainSize, w, h);
      Object.assign(giantSeen, { hx: grand.hx, hy: grand.hy, front: grand.front, edge: grand.edge, distance: grand.distance, ahead: grand.ex * camera.fx + grand.ey * camera.fy + grand.ez * camera.fz, reach: grandReach(camera.focal) });
    }
    let biggest = Math.max(LOOSE_FROM, (camera.focal * mainSize) / Math.max(1e-6, grandHole === null ? 1 : giantSeen.distance));
    let plain = 0;
    for (const hole of state.holes) {
      if (hole.giant === true) continue;
      if (plain >= Math.round((MOST_HOLES * num(values, 'holes')) / 100)) break;
      plain += 1;
      const rad = (hole.r * (0.5 + 0.5 * num(values, 'size')) * camera.focal) / Math.max(1e-6, Math.hypot(hole.x - camera.x, hole.y - camera.y, hole.z - camera.z));
      if (rad > biggest) [biggest, mainHole, mainSize] = [rad, hole, hole.r * (0.5 + 0.5 * num(values, 'size'))];
    }
    if (mainHole !== null) {
      if (mainHole !== grandHole) setGrand(camera, mainHole.x, mainHole.y, mainHole.z, mainSize, w, h);
      grand.on &&= Math.round(num(values, 'holes')) > 0 || (starless && mainHole === grandHole);
      if (grand.on && (galaxy > 0 || (portrait?.clouds !== undefined ? portrait.clouds.length > 0 : num(values, 'nebulae') > 0))) skyFrom(camera, w, h);
    }
  }
  const from = CARE.now();
  let holed = false;
  /** A hole drawn GRAND, with all it has round it, behind it and in front. */
  // (G1: a hole is the galaxy's: from the galaxy camera, also when drawn in among the systems.)
  const drawWhole = (hole: Hole, dark: number, colour: number, part: number): void => {
    if (hole !== mainHole) setGrand(gcam, hole.x, hole.y, hole.z, dark, w, h);
    const look = { camera: gcam, clock: still ? 0 : state.clock, colour, white, black, light: hole.giant === true ? state.heartLight : 0, part, share: still ? 1 : state.care.share };
    holed = true;
    const ink = laterAt.length > 0 ? heartInk : undefined;
    // (C8: an unlit galaxy has no sun yet to light round its heart.)
    setSources(starless ? NO_SUNS : state.systems, (k) => sunColour(state.systems[k].heat, (state.systems[k].heat * 7.3) % 1, k), hole.x, hole.y, hole.z, radiiOff(dark, 1));
    drawAround(pixels, w, h, look, true, ink);
    drawGrand(pixels, w, h, look, ink);
    drawAround(pixels, w, h, look, false, ink);
    if (hole !== mainHole && mainHole !== null) {
      const { on } = grand;
      setGrand(gcam, mainHole.x, mainHole.y, mainHole.z, mainSize, w, h);
      grand.on = on;
    }
  };
  drawGalaxy(camera, w, h, pixels, galaxy, palette, { sky: chosen === 'sky', set: fromSet }, portrait === null || rush ? 1 : 0, 1 - FAR_DIM * wave);
  if (portrait !== null && !rush) {
    // THE GALAXY'S BODY (OMEGA GRAND parts 2 and 9, `./body.ts`): its other suns, in place of the band.
    const suns = Math.min(state.systems.length, Math.round(num(values, 'systems')));
    const gasBody = gasOnly(Math.round(num(values, 'systems')), coreOf(state.systems), state.age); // SKY
    const band = (heat: number, tone: number) => (picked === 'mix' ? fromSet(tone) : sunColour(heat, tone));
    if (gasBody) grainInks.fill(dye(palette, GAS_DYE));
    // (A galaxy's body is its band, not its suns: in MIX, every colour, as V4's grains had it.)
    else for (let n = 0; n < 256; n += 1) grainInks[n] = mix(mix(band(n / 256, grainHue(n / 256)), white, grainWhite(n / 256)), band(n / 256, farHue(n / 256)), wave);
    for (let k = 0; k < state.systems.length; k += 1) bodySuns[k] = gasBody || (k >= suns && state.sb.pins[k] !== 1) || state.sb.how[k] === GONE ? 0 : state.sb.how[k] === DWARF ? white : sunColour(state.systems[k].heat, (state.systems[k].heat * 7.3) % 1, k);
    const close = closeShare(followedRadii(state, size, realCamera));
    const shown = gasBody ? 1 : litShare(suns, coreOf(state.systems)) /* SKY */;
    drawBody(pixels, w, h, camera, portrait, {
      count: Math.round(bodyCount(portrait, grainCount(portrait, camera, shown), shown, wave) * close),
      stands: 1 / close,
      sun: state.outer.sun,
      light: gasBody ? 1 : 1 - GRAIN_AGE * (state.age ?? 0),
      small: (gasBody ? GAS_GATHER : 1) * settled(state.outer.p),
      bend: 1 - wave,
      outside: wave,
      heart: grandHole?.r ?? 0,
      clock: still ? 0 : state.clock,
      ground: farGround,
      white,
      inks: grainInks,
      suns: bodySuns,
      tones: gasBody ? GAS_TONES : undefined,
      care: still ? 1 : state.care.share,
    });
    const jetsOf = gasBody ? undefined : state.holes.find((hole) => hole.giant === true);
    if (jetsOf !== undefined) drawJets(pixels, w, h, camera, { radius: portrait.radius, heart: jetsOf, clock: still ? 0 : state.clock, ground: farGround, white, gold: chosen === 'sky' ? dye(palette, 'tangerine') : fromSet(0.08), light: 1 - 0.55 * settled(state.outer.p) });
  }

  // The far stars: directions only, so they turn with the camera and never come nearer.
  // LIVING SKY part 3: in a galaxy with a field the sky says which are lit where the camera is (FAR STARS, 360 = as the field says, is then only its share).
  const { sky } = state;
  const skyField = portrait?.skyField;
  // The SKY dial (SPARSE 0 to RICH 100, 50 as designed; OMEGA's knob, so STARFIELDPLUS alone has none: 50) scales the depth, eased over half a second; the governor's last step puts the stars over rank 0.7 out.
  const dialWanted = typeof values.sky === 'number' ? values.sky : 50;
  state.dial = still || state.dial < 0 ? dialWanted : easeDial(state.dial, dialWanted, 1 / 60);
  if (sky !== null && portrait !== null && skyField !== undefined) stepSky(sky, { x: camera.x, y: camera.y, z: camera.z, radius: portrait.radius, field: skyField(state.age), share: (num(values, 'stars') / SKY_KNOB_ONE) * starDepth(state.dial), ceil: shedOf(state.gov.level).starRank, outside: wave, snap: still });
  const skyOn = sky !== null && skyField !== undefined;
  // LIVING SKY: a far star seen through lit gas twinkles more (`./twinkle.ts`), by the TWINKLE dial; held still, not at all.
  const gasTwinkle = skyOn && !still ? twinkle * shareOf(values, 'gasShare') : 0;
  let skyDrawn = 0;
  const starCount = skyOn ? FARSKY.stars : Math.min(MOST_STARS, Math.round(num(values, 'stars')) * ALL_ROUND);
  if (galaxy > 0) {
    // With the galaxy: each star its heat's colour (COLOURS SKY), most faint and a few bright, the brightest with a small glint.
    for (let s = 0; s < STAR_HEAT.length; s += 1) heatDyes[s] = dye(palette, STAR_HEAT[s]);
    for (let n = 0; n < starCount; n += 1) {
      const lit = skyOn ? lightOf(sky, n) : 1;
      if (lit <= 0) continue;
      let x = state.stars[n * 3], y = state.stars[n * 3 + 1], z = state.stars[n * 3 + 2];
      let spread = 1;
      if (grand.on) {
        bentTwin(state, n, pixels, chosen, black, fromSet);
        imageOf(x, y, z);
        [x, y, z, spread] = [bent.x, bent.y, bent.z, bent.spread];
      }
      const depth = x * camera.fx + y * camera.fy + z * camera.fz;
      if (depth < 0.05) continue;
      const sx = w / 2 + ((x * camera.rx + y * camera.ry + z * camera.rz) / depth) * focal;
      const sy = h / 2 - ((x * camera.ux + y * camera.uy + z * camera.uz) / depth) * focal;
      if (sx < 0 || sx >= w || sy < 0 || sy >= h) continue;
      if (skyOn && (skyDrawn += 1) > FARSKY.most) continue;
      const tone = state.starTone[n];
      const flicker = (1 - twinkle * 0.7 * (0.5 + 0.5 * Math.sin((state.t + state.heldT) * (3 + tone * 7) + tone * 40))) * lit * (gasTwinkle > 0 ? gasTwinkleOf(throughOf(sky as Sky, n) * gasTwinkle, n, state.t + state.heldT) : 1);
      const bright = (tone * 13) % 1;
      const heat = STAR_HEAT_OF[Math.floor(((tone * 7.31) % 1) * STAR_HEAT_OF.length)];
      const base = chosen === 'sky' ? heatDyes[skyOn ? Math.max(0, Math.min(STAR_HEAT.length - 1, Math.round(heat + tintOf(sky, n) * (STAR_HEAT.length - 1)))) : heat] : fromSet(tone);
      const px = Math.floor(sx);
      const py = Math.floor(sy);
      const i = py * w + px;
      pixels[i] = mix(black, base, (0.14 + 0.6 * bright ** 2.2) * flicker);
      if (spread > ARC_FROM) {
        arc(pixels, w, h, sx, sy, spread, mix(black, base, drawnOut(0.2 + 0.6 * bright ** 2.2, spread) * flicker), black);
        continue;
      }
      if (bright > GLINT && px > 0 && px < w - 1 && py > 0 && py < h - 1) {
        // The glint: the four cells round it, fainter, and its middle nearly white.
        pixels[i] = mix(base, white, 0.5 * flicker);
        const arm = mix(black, base, 0.35 * flicker);
        pixels[i - 1] = arm;
        pixels[i + 1] = arm;
        pixels[i - w] = arm;
        pixels[i + w] = arm;
      }
    }
  }
  for (let n = 0; galaxy <= 0 && n < starCount; n += 1) {
    const lit = skyOn ? lightOf(sky, n) : 1;
    if (lit <= 0) continue;
    let x = state.stars[n * 3], y = state.stars[n * 3 + 1], z = state.stars[n * 3 + 2];
    if (grand.on) {
      imageOf(x, y, z);
      [x, y, z] = [bent.x, bent.y, bent.z];
    }
    const depth = x * camera.fx + y * camera.fy + z * camera.fz;
    if (depth < 0.05) continue;
    const sx = w / 2 + ((x * camera.rx + y * camera.ry + z * camera.rz) / depth) * focal;
    const sy = h / 2 - ((x * camera.ux + y * camera.uy + z * camera.uz) / depth) * focal;
    if (sx < 0 || sx >= w || sy < 0 || sy >= h) continue;
    if (skyOn && (skyDrawn += 1) > FARSKY.most) continue;
    const tone = state.starTone[n];
    const flicker = (1 - twinkle * 0.7 * (0.5 + 0.5 * Math.sin((state.t + state.heldT) * (3 + tone * 7) + tone * 40))) * lit * (gasTwinkle > 0 ? gasTwinkleOf(throughOf(sky as Sky, n) * gasTwinkle, n, state.t + state.heldT) : 1);
    const base = chosen === 'sky' ? (tone < 0.8 ? white : dye(palette, SUN_HEAT[Math.floor(tone * 37) % SUN_HEAT.length])) : fromSet(tone);
    pixels[Math.floor(sy) * w + Math.floor(sx)] = mix(black, base, (0.15 + 0.4 * ((tone * 13) % 1)) * flicker);
  }

  if (portrait?.clouds === undefined || rush) drawNebulae(state, values, pixels, palette, rush);

  // MOMENTS (`./moments.ts`): over the clouds, under the systems. MOMENTS 0 has none.
  if (num(values, 'moments') > 0) {
    const sky = chosen === 'sky';
    const blue = dye(palette, 'light-blue');
    drawMoments(state.moments, camera, w, h, pixels, state.stars, {
      streak: (tone) => (sky ? mix(white, blue, 0.15) : fromSet(tone)),
      comet: (tone) => (sky ? mix(blue, white, 0.35) : fromSet(tone)),
      star: (n) => {
        const tone = state.starTone[n];
        return sky ? dye(palette, STAR_HEAT[STAR_HEAT_OF[Math.floor(((tone * 7.31) % 1) * STAR_HEAT_OF.length)]]) : fromSet(tone);
      },
      white,
    });
  }

  // BLACK HOLES (step 2 of STARFIELDPLUS-3; `./lensing.ts`): every black hole in view, the ones out between the systems and the
  // ones added with POWERS, bends what is behind it round it. Listed here, bent in depth order as the bodies are drawn below, so
  // a hole bends the far sky and the suns and planets behind it, and not what is in front. BLACK HOLES 0 lists none, and holes
  // added look as they did.
  const holesShown = Math.round((MOST_HOLES * num(values, 'holes')) / 100);
  let holesSeen = 0;
  lensX.length = 0;
  lensY.length = 0;
  lensRing.length = 0;
  lensDepth.length = 0;
  lensDisc.length = 0;
  heartInk.clear();
  bandGlow.length = 0;
  // THE HEART (R1207-02): a giant hole is drawn from anywhere in its galaxy, whatever BLACK HOLES says (that only decides
  // whether it bends the sky). Listed with the holes that bend, first, so an orbit's dots in front of it are drawn over it.
  let heartsSeen = 0;
  heartAt.x = NaN;
  heartAt.y = NaN;
  for (const hole of state.holes) {
    if (hole.giant !== true || heartsSeen >= MOST_HEARTS || heartShare <= 0) continue;
    if (hole === grandHole) {
      // In sight at all: its middle or its disc (near by, that is everywhere you look).
      const g = giantSeen;
      grandLens = g.reach;
      if (grandLens < Infinity && (!g.front || g.hx < -grandLens || g.hx > w + grandLens || g.hy < -grandLens || g.hy > h + grandLens)) continue;
      grand.drawn = true;
      heartAt.x = g.hx;
      heartAt.y = g.hy;
      lensX.push(g.hx);
      lensY.push(g.hy);
      lensRing.push(Infinity);
      lensDepth.push(Math.fround(g.ahead * g.distance * gearG));
      lensDisc.push(Infinity);
      heartSX[heartsSeen] = g.hx;
      heartSY[heartsSeen] = g.hy;
      heartSR[heartsSeen] = focal * Math.tan(Math.min(1.5, g.edge));
      heartSD[heartsSeen] = g.ahead * g.distance * gearG;
      heartBack[heartsSeen] = g.front ? 0 : 1;
      heartsSeen += 1;
      continue;
    }
    seenAt(state, hole.x, hole.y, hole.z, at);
    project(camera, at.x, at.y, at.z, w, h, where);
    if (where.depth < NEAR_PLANE) continue;
    // Its true size: SIZE swells the suns and planets, so they can be seen; a heart is big enough.
    let rad = Math.min((hole.r * (hole.giant === true ? heartShare : 1) * focal) / where.depth, h * (state.visit?.heart === hole ? HEART_NEAREST : HEART_MOST));
    // In RUSH, where only the nearest repeat of anything is drawn, it grows out of nothing at the edge instead of popping in.
    if (rush) rad *= Math.min(1, Math.max(0, (far - where.depth) / (far * 0.4)));
    if (rad <= 0) continue;
    const out = Math.max(rad * HEART_REACH, HEART_LEAST, state.heartKnot);
    const touched = holesShown > 0 ? Math.max(out, rimReach(rad)) : out;
    if (where.sx < -touched || where.sx > w + touched || where.sy < -touched || where.sy > h + touched) continue;
    lensX.push(where.sx);
    lensY.push(where.sy);
    lensRing.push(rad * LENS.ring);
    // Rounded as the bodies' depths are, so the sky is bent before the heart is drawn, never after.
    lensDepth.push(Math.fround(where.depth * gearG));
    lensDisc.push(rad);
    heartSX[heartsSeen] = where.sx;
    heartSY[heartsSeen] = where.sy;
    heartSR[heartsSeen] = rad;
    heartSD[heartsSeen] = where.depth * gearG;
    heartBack[heartsSeen] = 0;
    heartsSeen += 1;
  }
  if (heartsSeen > 0 && portrait !== null && !rush) bodyColours(bandGlow);
  else if (heartsSeen > 0 && galaxy > 0) glowColours(bandGlow);
  if (holesShown > 0) {
    const bend = (x: number, y: number, z: number, r: number, natural: boolean, hole = -1) => {
      seenAt(state, x, y, z, at);
      project(camera, at.x, at.y, at.z, w, h, where);
      if (where.depth < NEAR_PLANE || where.depth > far) return;
      const rad = (r * size * focal) / where.depth;
      const ring = rad * LENS.ring;
      if (hole < 0 || rad < LOOSE_FROM) {
        if (where.sx < -ring * 4 || where.sx > w + ring * 4 || where.sy < -ring * 4 || where.sy > h + ring * 4) return;
        lensX.push(where.sx);
        lensY.push(where.sy);
        lensRing.push(ring);
        lensDepth.push(where.depth * gearG);
        lensDisc.push(0);
      }
      if (natural && rad >= 1.2 && holesSeen < MOST_HOLES) {
        // Big enough to show its disc: drawn with the bodies, in depth order.
        [holeSX[holesSeen], holeSY[holesSeen], holeSR[holesSeen], holeSD[holesSeen], holeOf[holesSeen]] = [where.sx, where.sy, rad, where.depth * gearG, hole];
        holesSeen += 1;
      }
    };
    let plain = 0;
    const loose = grandly(state) && wave < 1;
    for (let k = 0; k < state.holes.length; k += 1) {
      const hole = state.holes[k];
      if (hole.giant === true) continue;
      if (plain >= holesShown) break;
      plain += 1;
      bend(hole.x, hole.y, hole.z, hole.r, true, loose ? k : -1);
    }
    for (const b of state.sb.free) {
      if (b.kind !== HOLE) continue;
      if (state.ruler.of < 0 || state.ruler.g === 1) {
        bend(b.x, b.y, b.z, b.r, false);
        continue;
      }
      // (TRUE BODIES: in a system's own ruler the sky is bent where the hole is DRAWN, by the real camera, whose depths are the frame's already.)
      seenPlace(state, b, at);
      project(realCamera, at.x, at.y, at.z, w, h, where);
      const ring = ((b.r * size * focal) / where.depth) * LENS.ring;
      if (where.depth < NEAR_PLANE || where.depth / state.ruler.g > far || where.sx < -ring * 4 || where.sx > w + ring * 4 || where.sy < -ring * 4 || where.sy > h + ring * 4) continue;
      lensX.push(where.sx);
      lensY.push(where.sy);
      lensRing.push(ring);
      lensDepth.push(Math.fround(where.depth));
      lensDisc.push(0);
    }
    if (lensX.length > 1) capLenses(w, h);
  }
  laterAt.length = 0;
  glintAt.length = 0;
  glintCol.length = 0;
  glintDepth.length = 0;
  glintOver.length = 0;
  glintInk.length = 0;
  backAt.length = 0;
  backCol.length = 0;
  laterCol.length = 0;
  laterDepth.length = 0;

  // The systems: what is near enough and in front is worked out, its orbits dotted in, its bodies listed to be drawn in depth order.
  const count = Math.min(state.systems.length, Math.round(num(values, 'systems')));
  const most = Math.round(num(values, 'planets'));
  const moons = values.moons === true;
  let drawn = 0;
  scratch.two.fill(0);
  let systemsInView = 0;
  let bodiesInView = 0;
  const s = scratch;
  const visiting = state.visit === null ? -1 : state.visit.system;
  const followedPlanet = state.visit === null ? -1 : state.visit.planet;
  // TERRAIN H2: the terrain camera, while it holds the view (`features.terrain` only).
  const terrainNow = state.visit !== null && state.visit.terrain !== undefined ? state.visit.terrain : null;
  // Near the ground the orbits' dots and the glow go (1 everywhere else, so everything is as it was).
  const airy = nearGround(state);
  // The PULL-BACK's bracket round the sun followed (NEVER LOST): where that sun is on the screen, NaN while it is not drawn.
  // It goes as a galaxy's far stars come: from outside it would be as big as the galaxy.
  const bracket = state.visit?.spot !== undefined ? 0 : pulledBack(state.visit, true) * (1 - wave);
  // RIPPLE: the body followed is picked a rung by where the zoom is going (its size there: `ahead` times its size now), and
  // the planet followed by how many radii off it is (`followedAway`; Infinity: none).
  const ahead = state.visit === null ? 1 : state.visit.shown / state.visit.zoom;
  // The far stages' RIPPLE: zoomed onto a system (not under reduced motion), a far system's look follows its size from the
  // middle of the screen out, so a roll's hand-overs spread as a ring (`stageSize`).
  const stageDt = state.clock - state.stageAt;
  state.stageAt = state.clock;
  const stageWatching = staged && state.visit !== null && !still;
  const halfDiagonal = Math.hypot(w / 2, h / 2);
  // SECTION 24: the room the arrival framing uses (visitDistance's own: the bare patch of desk, else the view's half), a world's moons at 0.8 of it (RT3's zoomMoons).
  const gearRoom = Math.max(8, Number.isNaN(state.aim.r) ? Math.min(w, h) / 2 : state.aim.r);
  const gearFrameMoons = gearRoom * 0.8;
  let followedAway = Infinity;
  let bracketX = Number.NaN;
  let bracketY = Number.NaN;
  state.pickX.fill(Number.NaN);
  farPick.n = 0;
  pairPick.n = 0;
  moonPick.n = 0;
  state.sunR = 0;
  const sb = state.sb;
  // THE 7a SWEEP, B9: the planet followed, as a ball, where this drawing puts it (none in RUSH, whose repeats move it).
  hider.r = 0;
  if (state.visit !== null && !rush && state.visit.planet >= 0 && state.visit.planet < most && sunOn(state, state.visit.system, count) && sb.how[state.visit.system] !== GONE) {
    const vs = state.systems[state.visit.system];
    placeOnOrbit(vs.planets[state.visit.planet], simTime(state), at);
    const k3 = state.visit.system * 3;
    stretched(state, vs, vs.planets[state.visit.planet], vs.x + sb.off[k3], vs.y + sb.off[k3 + 1], vs.z + sb.off[k3 + 2], at, NO_MOON, hider);
    hider.r = vs.planets[state.visit.planet].radius * size;
    hider.depth = projectNear(realCamera, hider.x, hider.y, hider.z, w, h, hiderWhere).depth;
    // Only within LIMB_FROM radii, where it is drawn at the true size of its ball. Farther out it is drawn bigger than its
    // moons' rails (the SIZE knob swells the planets, not the orbits), so a ball that size would hide them all: the old order.
    const off = Math.hypot(hider.x - realCamera.x, hider.y - realCamera.y, hider.z - realCamera.z);
    if (off >= hider.r * LIMB_FROM) hider.r = 0;
    // TERRAIN H2: through the terrain camera it is put down as far off as its middle is (below), whichever way that lies:
    // what is past its horizon goes down before that. (By its middle's depth, a moon was drawn over the sea.)
    hider.horizon = terrainNow === null ? 0 : Math.sqrt(Math.max(0, off * off - hider.r * hider.r));
    if (terrainNow !== null) hider.depth = off;
  }
  const quiet = portrait === null || rush ? null : quietSuns(state.systems, sb.off, count, camera, visiting);
  // OMEGA GRAND part 3: a galaxy's own nebulae, over its grains and under its systems.
  // LIVING SKY part 2: which it has, and how thick, come from the place (`cloudsAt`: the gas its galaxy has left), not a knob.
  // LIVING SKY part 9: the SKY dial says how many of them, and what the governor has shed (the flow, then a third of their samples).
  const shed = shedOf(state.gov.level);
  // ROUND EIGHT's ground step (skydial.ts GROUND_GOVERN): whether the terrain's camera was in the wide band this picture.
  let groundNear = false;
  let groundMs = -1;
  const shown = portrait?.clouds === undefined ? NO_CLOUDS : cloudsAt(portrait.clouds, shareOf(values, 'gasShare'), shareOf(values, 'youngShare'), cloudsFactor(state.dial), portrait.moreClouds);
  glowOver = shown.length > 0 && !rush;
  if (portrait?.clouds !== undefined && !rush) {
    const colourOfSun = (k: number) => (k < 0 || !sunOn(state, k, count) || sb.how[k] === GONE || sb.how[k] === DWARF ? 0 : sunColour(state.systems[k].heat, (state.systems[k].heat * 7.3) % 1));
    // LIVING SKY part 6: the novas in the gas step once a picture (a new galaxy starts them afresh), and those blown since the
    // last start here, in their sun's colour (motion off: no shell, the afterglow at once).
    if (novasHeld.portrait !== portrait || novasHeld.sky !== state) Object.assign(novasHeld, { portrait, sky: state, novas: newNovas(), at: state.t + state.heldT, flow: { wake: newWake(), moving: false } });
    const gasDt = Math.max(0, Math.min(0.25, state.t + state.heldT - novasHeld.at));
    stepNovas(novasHeld.novas, gasDt);
    // LIVING SKY part 7: the camera's last places, its wake in the gas (`./gasflow.ts`), once a picture; motion off, none.
    stepWake(novasHeld.flow.wake, camera.x, camera.y, camera.z, gasDt, !still);
    novasHeld.flow.moving = !still;
    novasHeld.at = state.t + state.heldT;
    for (const b of novasHeld.blown) if (b.sky === state) startNova(novasHeld.novas, b.x, b.y, b.z, sunColour(state.systems[b.k].heat, (state.systems[b.k].heat * 7.3) % 1), !still);
    novasHeld.blown.length = 0;
    // LIVING SKY: and the shells round the suns that have died of the galaxy's age (`./deadshells.ts`).
    const gassed = state.features.omega === true && !starless ? withShells(deadSuns, shown, { systems: state.systems, count: MOST_SYSTEMS, drawOf: ageDraw, dwarfs: AGE_DWARFS, age: state.age, radius: portrait.radius, seed: portrait.field?.seed ?? 0 }) : shown;
    drawClouds(pixels, w, h, camera, gassed, { thick: 1, palette, colours: chosen, ground: farGround, clock: still ? 0 : state.t + state.heldT, keep: true, fade: state.features.omega === true, owner: state, radius: portrait.radius, endCells: portrait.endCells, suns: state.systems, sunColour: colourOfSun, sun: colourOfSun(visiting) === 0 ? null : { ...state.systems[visiting], colour: colourOfSun(visiting) }, sky: grand.on ? { x: skyX, y: skyY, z: skyZ, hole: grand } : null, novas: novasHeld.novas, flow: shed.flow ? novasHeld.flow : null, samples: shed.samples });
    // LIVING SKY part 4: the near wisps, the gas you fly through (`./wisps.ts` moves them, `./nebulae.ts` draws them): over the
    // great clouds, under the systems. Where the field's gas is, plus half a great cloud's light; none from outside the galaxy.
    if (portrait.field !== undefined) {
      const field = portrait.field;
      const gasNow = shareOf(values, 'gasShare');
      const clock = state.t + state.heldT;
      const wisps = wispsFor(portrait, field.seed, state);
      const heart = state.visit?.heart;
      const nearHeart = heart !== undefined && Math.hypot(heart.x - camera.x, heart.y - camera.y, heart.z - camera.z) < ARRIVE_AT * grandRadius(heart.r);
      const look = { palette, colours: chosen, suns: state.systems, sunColour: colourOfSun };
      stepWisps(wisps, {
        camera,
        dt: wisps.last === null ? 0 : clock - wispClock.at,
        width: w,
        height: h,
        motion: !still,
        places: wispPlaces(state.dial),
        share: shed.wisps,
        gasAt: nearGas((x, y, z) => field.at(x, y, z, WISP_FIELD).gas * gasNow + 0.5 * cloudLightAt(shown, x, y, z)),
        inkAt: (x, y, z) => wispInk(shown, x, y, z, look),
        ...(nearHeart ? { most: 24 } : {}),
        // LIVING SKY part 6: a nova's shell crossing a wisp brightens it and carries it outward.
        shells: shellsOf(novasHeld.novas, wispShells),
      });
      wispClock.at = clock;
      // LIVING SKY part 8: round the galaxy's heart the near wisps stream instead of drifting (an unlit galaxy has its own: below).
      const hush = state.features.omega === true && !starless ? drawHeartVeils(state, pixels, w, h, camera, wisps, { seed: field.seed, clock, still, ground: farGround, white }) : null;
      drawWisps(pixels, w, h, camera, wisps, { ground: farGround, clock: still ? 0 : clock, hush });
    }
  }
  // C8 part 2: the gas falling toward an unlit galaxy's heart (`unlitgas.ts`), over the far stars and under the bodies.
  if (starless && !rush && !unlitOff.on) {
    const unlitHole = state.holes.find((hole) => hole.giant === true);
    if (unlitHole !== undefined) drawUnlitGas(state, pixels, w, h, camera, unlitHole, heartShare, state.t + state.heldT, still);
  }
  const blooming = BLOOM.on && state.features.omega === true && glow > 0 && airy > 0 && wave < 1;
  if (blooming) bloomStart(w, h);
  BLOOM_DOTS.length = 0;
  // G1: the systems in the frame, gearG times as far apart round `rf` (the followed sun, where it is; or the camera). Light
  // and fade by distance read the galaxy's (`gd`, rule 3).
  camera = realCamera;
  const rulerSun = state.ruler.of;
  const rf = gearG === 1 ? null : rulerSun >= 0 ? { ...rulerAt(state, rulerSun) } : { x: gcam.x, y: gcam.y, z: gcam.z };
  // (Where the camera was last frame, in the same frame: for the streaks.)
  const L = state.lastCamera;
  const lastCam = rf === null || rulerSun >= 0 ? L : { ...L, x: rf.x + (L.x - rf.x) * gearG, y: rf.y + (L.y - rf.y) * gearG, z: rf.z + (L.z - rf.z) * gearG };
  IN_FRAME.on = true;
  for (let k = 0; k < sunTop(state, count); k += 1) {
    if (!sunOn(state, k, count)) continue; // SKY
    const system = state.systems[k];
    const how = sb.how[k];
    if (how === GONE) {
      state.lastX[k] = Number.NaN;
      state.stageShown[k] = Number.NaN;
      continue;
    }
    // Where it is (pushed about by POWERS): in RUSH the nearest of its repeats, so the cosmos never ends.
    const ux = system.x + sb.off[k * 3], uy = system.y + sb.off[k * 3 + 1], uz = system.z + sb.off[k * 3 + 2];
    const gbx = rush ? gcam.x + wrap(ux - gcam.x, REPEAT) : ux;
    const gby = rush ? gcam.y + wrap(uy - gcam.y, REPEAT_UP) : uy;
    const gbz = rush ? gcam.z + wrap(uz - gcam.z, REPEAT) : uz;
    // (In the frame another sun is gearG times as far from the followed one (or the camera) as in the galaxy.)
    const spread = rf !== null && k !== rulerSun;
    const bx = spread ? rf.x + (gbx - rf.x) * gearG : gbx;
    const by = spread ? rf.y + (gby - rf.y) * gearG : gby;
    const bz = spread ? rf.z + (gbz - rf.z) * gearG : gbz;
    project(camera, bx, by, bz, w, h, where);
    const depth = where.depth;
    // Its true distance in the galaxy, whichever ruler the camera is in.
    const gd = depth / gearG;
    if (starless && how === WHOLE && !sb.moving.includes(k)) {
      state.lastX[k] = Number.NaN;
      state.stageShown[k] = Number.NaN;
      if (depth > NEAR_PLANE && gd <= farSys) {
        const cx = Math.round(where.sx - 0.5), cy = Math.round(where.sy - 0.5);
        for (let c = 0; c < CLUMP_X.length; c += 1) farCell(farCells, pixels, w, h, cx + CLUMP_X[c], cy + CLUMP_Y[c], clumpInk);
      }
      continue;
    }
    // GRAND: one behind the hole is seen where the hole bends its light to, with all it has round it.
    let [bentX, bentY] = [0, 0];
    if (grand.on && (k !== visiting || state.visit?.heart !== undefined) && depth > NEAR_PLANE && bendPoint(gcam, gbx, gby, gbz, w, h)) {
      [bentX, bentY] = [bent.x - where.sx, bent.y - where.sy];
      [where.sx, where.sy] = [bent.x, bent.y];
      if (how !== DWARF) sunArcs(pixels, w, h, gcam, gbx, gby, gbz, bent.x, bent.y, bent.spread, sunColour(system.heat, (system.heat * 7.3) % 1, k), black, gas ? emberOf(k < EMBERS, wave) : 1);
    }
    // THE BLOOM: its sun's colour, as the glow of its whole system, whether or not the sun itself is in view (and where a hole bends it to).
    const [aside, above] = [(bentX * depth) / focal, (-bentY * depth) / focal];
    // (G1: its glow by how far it truly is, whichever ruler: today's round a sun the camera is near, today's galaxy glow far off,
    // and in between a glare that keeps its size on the screen, `bloomStretch`.)
    // (SECTION 24: and a system drawn wider glows wider: its glow is the whole system's, as wide as its orbits are drawn now, its gear; 1 as it was with the true width off.)
    const bloomGear = sunIn(state) === 1 ? 1 : gearOfSystem(state, k, sunIn(state));
    const glowBy = gearG === 1 ? 1 : bloomStretch(Math.hypot(bx - camera.x, by - camera.y, bz - camera.z), Math.max(system.reach, 6) * bloomGear, gearG);
    if (blooming) bloomSun(camera, w, h, bx + camera.rx * aside + camera.ux * above, by + camera.ry * aside + camera.uy * above, bz + camera.rz * aside + camera.uz * above, Math.max(system.reach, 6) * bloomGear * glowBy, system.radius * glowBy, how === DWARF ? white : sunColour(system.heat, (system.heat * 7.3) % 1, k), Math.min(1, glow * 1.8) * (1 - wave) * (gas ? emberOf(k < EMBERS || k === visiting, wave) : 1));
    const reachOnScreen = depth > NEAR_PLANE ? (system.reach * sunIn(state) * focal) / depth : Infinity; // (G2: its orbits drawn SUN times as wide: the TRUE width, whatever its gear)
    // SECTION 24, THE WIDTH GROWS AS YOU ZOOM: this system's gear from how near it is: n rolls out from its own arrival framing (its true width filling the view), full width there and nearer,
    // 1 from SUN_ROLLS out. Worked from the true width on the screen, so a roll is 1.25 everywhere and it winds back exactly when you roll out.
    const sunTrue = sunIn(state);
    let gearHere = sunTrue;
    if (sunTrue !== 1) {
      // (By the sun's true DISTANCE, not its depth, so it does not change as the camera turns, and a system behind the camera has its own.)
      const away = Math.max(1e-6, Math.hypot(bx - camera.x, by - camera.y, bz - camera.z));
      gearHere = gearOf(Math.log((away * arrivalHalf(system, sunTrue, state.drawnSize, gearRoom)) / (system.reach * sunTrue * focal)) / LOG_ROLL, sunTrue, SUN_ROLLS);
      state.gear[k] = gearHere;
    }
    // (Which look it gets goes by its DRAWN size: its true width on the screen as wide as its gear lets the orbits be.)
    const drawnReach = reachOnScreen * (gearHere / sunTrue);
    // Behind the camera and not reaching round it, or too far: not drawn.
    if (depth < -system.reach * sunIn(state) || gd > farSys) {
      state.lastX[k] = Number.NaN;
      state.stageShown[k] = Number.NaN;
      continue;
    }
    if (depth > NEAR_PLANE && (where.sx < -reachOnScreen || where.sx > w + reachOnScreen || where.sy < -reachOnScreen || where.sy > h + reachOnScreen)) {
      state.lastX[k] = Number.NaN;
      state.stageShown[k] = Number.NaN;
      continue;
    }
    const sunInFront = depth > NEAR_PLANE;
    // Its size as its stage shows it (fresh, or off the screen last time: as it is).
    const middleOut = Math.min(1, Math.hypot(where.sx - w / 2, where.sy - h / 2) / halfDiagonal);
    const stageR = stageSize(state.stageShown, k, drawnReach, middleOut, stageDt, stageWatching);
    if (k === visiting && bracket > 0 && sunInFront) [bracketX, bracketY] = [where.sx, where.sy];
    // Inside the old reach a sun is a body as it always was (counted, clicked, glowing); past it, a far stage's cell.
    const near = gd <= far;
    if (near && sunInFront && where.sx >= 0 && where.sx < w && where.sy >= 0 && where.sy < h) systemsInView += 1;
    // A sun that went nova is a small white dead one, with nothing left going round it.
    const sunCol = how === DWARF ? white : sunColour(system.heat, (system.heat * 7.3) % 1, k);
    // Far off: a sun is one dot, its planets too small to tell apart; past the old reach, fading on to a distant star's floor.
    const lit = (gas ? emberOf(k < EMBERS || k === visiting, wave) : 1) * (quiet === null ? 1 : 1 - (1 - QUIET_LIGHT) * (1 - wave) * quiet[k]);
    const fade = lit * Math.max(least, near ? Math.min(1, Math.max(rush ? 0 : 0.25, 1 - (gd - far * 0.5) / (far * 0.5))) : farFade(gd / reach));
    // The far stages: how much HALO and SPARK this system shows at its size on screen, and its own colour from SPARK on.
    const loud = quiet === null ? 1 : 1 - (1 - wave) * quiet[k];
    const halo = how === DWARF || !sunInFront || !staged ? 0 : loud * haloWeight(stageR, k);
    const spark = sunInFront && staged ? loud * (BEACONS.on && state.features.omega && spread ? sunTiers(stageR, k, gearG).spark : sparkWeight(stageR, k)) : 0;
    let signature = sunCol;
    // (OMEGA: TRUE COLOUR, a sun is its own colour from afar.)
    if (spark > 0 && how !== DWARF && !state.features.omega) {
      let biggest = -1;
      for (let p = 0; p < Math.min(most, system.planets.length); p += 1) if (biggest < 0 || system.planets[p].radius > system.planets[biggest].radius) biggest = p;
      signature = signatureOf(sunCol, biggest < 0 ? null : planetColour(system.planets[biggest].tone, k));
    }
    const centre = spark > 0 ? mix(sunCol, signature, spark) : sunCol;
    // TWO SUNS (OMEGA, SCALE STRETCH V2): a pair's or triple's other suns (a dealt galaxy's; HOME has none).
    const pair = state.features.omega && how !== DWARF ? companionsOf(system) : null;
    if (!near) {
      state.lastX[k] = Number.NaN;
      if (sunInFront) {
        const cx = Math.round(where.sx - 0.5), cy = Math.round(where.sy - 0.5);
        const shine = Math.max(lit * least, fade * twinkleOf(state.t + state.heldT, k, twinkle, gd / reach, still));
        farCell(farCells, pixels, w, h, cx, cy, mix(farGround, centre, shine));
        // TWO SUNS: far off a pair is two cells of two colours, never one: a companion's cell is where it is on the screen, stepped
        // aside off a cell already used (`two-suns.ts` `sparkCells`'s rule), as bright as its light is to the brightest's.
        if (pair !== null) {
          let most = lightOfSun(system.radius, kelvinOf(system.heat));
          for (const comp of pair) most = Math.max(most, lightOfSun(comp.radius, kelvinOf(comp.heat)));
          let [lastX, lastY] = [0, 0];
          for (let c = 0; c < pair.length; c += 1) {
            const comp = pair[c];
            placeOnOrbit(comp.orbit, simTime(state), TWO_AT);
            const ex = ((TWO_AT.x * camera.rx + TWO_AT.y * camera.ry + TWO_AT.z * camera.rz) * focal) / depth;
            const ey = (-(TWO_AT.x * camera.ux + TWO_AT.y * camera.uy + TWO_AT.z * camera.uz) * focal) / depth;
            let [dx, dy] = [Math.round(ex), Math.round(ey)];
            const alongX = Math.abs(ex) >= Math.abs(ey);
            const sign = (alongX ? ex : ey) < 0 ? -1 : 1;
            for (let tries = 0; tries < 4 && ((dx === 0 && dy === 0) || (c > 0 && dx === lastX && dy === lastY)); tries += 1) {
              if (alongX) dx += sign;
              else dy += sign;
            }
            [lastX, lastY] = [dx, dy];
            const share = 0.4 + (0.6 * lightOfSun(comp.radius, kelvinOf(comp.heat))) / most;
            farCell(farCells, pixels, w, h, cx + dx, cy + dy, mix(farGround, sunColour(comp.heat, (comp.heat * 7.3) % 1, k), shine * share));
            pairPicked(k, cx + dx + 0.5, cy + dy + 0.5);
          }
        }
        if (cx >= 0 && cx < w && cy >= 0 && cy < h && farPick.n < MOST_SYSTEMS) {
          farPick.k[farPick.n] = k;
          farPick.sx[farPick.n] = where.sx;
          farPick.sy[farPick.n] = where.sy;
          farPick.n += 1;
        }
        const arm = ARM_LIGHT * shine * spark * armReach(stageR, k);
        if (arm >= ARM_FLOOR) {
          const armCol = mix(farGround, signature, arm);
          farCell(farCells, pixels, w, h, cx - 1, cy, armCol);
          farCell(farCells, pixels, w, h, cx + 1, cy, armCol);
          farCell(farCells, pixels, w, h, cx, cy - 1, armCol);
          farCell(farCells, pixels, w, h, cx, cy + 1, armCol);
        }
      }
    } else if (sunInFront && ARM_LIGHT * fade * spark * armReach(stageR, k) >= ARM_FLOOR) {
      // A SPARK inside the old reach: the sun is the body it always was, in the system's own colour, with the glint round it.
      const cx = Math.round(where.sx - 0.5), cy = Math.round(where.sy - 0.5);
      const armCol = mix(farGround, signature, ARM_LIGHT * fade * spark * armReach(stageR, k));
      farCell(farCells, pixels, w, h, cx - 1, cy, armCol);
      farCell(farCells, pixels, w, h, cx + 1, cy, armCol);
      farCell(farCells, pixels, w, h, cx, cy - 1, armCol);
      farCell(farCells, pixels, w, h, cx, cy + 1, armCol);
    }
    // SCALE STRETCH L1, the GLARE (OMEGA): a sun still one cell, far or inside the old reach, its cross lengthening and
    // brightening as you fall toward it (`beacons.ts` `glareFor`: in as the SPARK goes, out as the HALO opens). Only a sun drawn
    // gearG times farther in the frame (`spread`: the gear on, not the followed sun); gear off, nothing here runs.
    if (BEACONS.on && state.features.omega && spread && sunInFront && how !== DWARF) {
      const cells = glareFor(stageR, k, gearG, state.rushing ? system.radius : system.radius / state.span, kelvinOf(system.heat), GLARE_CELLS);
      const gx = Math.round(where.sx - 0.5), gy = Math.round(where.sy - 0.5);
      for (let c = 0; c < cells; c += 1) farCell(farCells, pixels, w, h, gx + GLARE_CELLS.dx[c], gy + GLARE_CELLS.dy[c], mix(farGround, signature, GLARE_CELLS.w[c] * fade));
    } else if (BEACONS.on && state.features.omega && RATIOS.SUN !== 1 && sunInFront && how !== DWARF) {
      // THE SUN KEEPS ITS CROSS INSIDE ITS OWN SYSTEM (SCALE-STRETCH 23.4 rule 2): at true size the sun you are in is under a cell, so its cross
      // (its own at the end of its fall) and its cell at full light hand over to its disc by 6 cells of radius. Only with trueSun on.
      // (And out of its system it fades to a SPARK as any sun does: from the far end of its galaxy no cross stands over it.)
      const disc = (sunRadiusOf(state.sb, system, k) * size * focal) / depth;
      const shown = 1 - sunTiers(stageR, k, gearG).spark;
      const cells = ownCrossFor(state.rushing ? system.radius : system.radius / state.span, kelvinOf(system.heat), disc, GLARE_CELLS, fallOf(stageR, k, gearG), shown);
      const gx = Math.round(where.sx - 0.5), gy = Math.round(where.sy - 0.5);
      const keep = ownCrossWeight(disc) * shown;
      if (keep > 0) farCell(farCells, pixels, w, h, gx, gy, mix(farGround, signature, keep * fade));
      for (let c = 0; c < cells; c += 1) farCell(farCells, pixels, w, h, gx + GLARE_CELLS.dx[c], gy + GLARE_CELLS.dy[c], mix(farGround, signature, GLARE_CELLS.w[c] * fade));
    }
    if (halo > 0.02) {
      // The HALO: each planet one cell of its colour where it is on its orbit, at least a cell out from the sun.
      for (let p = 0; p < Math.min(most, system.planets.length); p += 1) {
        const planet = system.planets[p];
        placeOnOrbit(planet, simTime(state), at);
        const hp = stretched(state, system, planet, bx, by, bz, at, NO_MOON, drawnAt);
        project(camera, hp.x, hp.y, hp.z, w, h, haloAt);
        if (haloAt.depth < NEAR_PLANE) continue;
        haloAt.sx += bentX;
        haloAt.sy += bentY;
        let dx = haloAt.sx - where.sx, dy = haloAt.sy - where.sy;
        const gap = Math.hypot(dx, dy);
        if (gap < 1e-6) continue;
        if (gap < 1) [dx, dy] = [dx / gap, dy / gap];
        const [hx, hy] = [Math.round(where.sx - 0.5 + dx), Math.round(where.sy - 0.5 + dy)];
        farCell(farCells, pixels, w, h, hx, hy, mix(farGround, planetInk(k, p), HALO_LIGHT * fade * halo));
        if (blooming) BLOOM_DOTS.push(hx, hy);
      }
    }
    if (near && sunInFront && drawn < MOST_DRAWN) {
      s.kind[drawn] = 0;
      s.sx[drawn] = where.sx;
      s.sy[drawn] = where.sy;
      s.depth[drawn] = terrainNow === null ? depth : depthBehind(camera, bx, by, bz, depth);
      s.rad[drawn] = (sunRadiusOf(sb, system, k) * size * focal) / depth;
      s.colour[drawn] = fade < 1 ? mix(black, centre, fade) : centre;
      s.night[drawn] = mix(centre, white, 0.6);
      s.ring[drawn] = -1;
      s.which[drawn] = k;
      s.system[drawn] = k;
      drawn += 1;
      // A warp jump, or a rush: the sun streaks back along the way it came, longer with WARP.
      // (OMEGA: back along the way the camera came, as it faces now (`cameFrom`): the view turning streaks nothing. Its last spot
      // on the screen moved with every turn, so a turn of the view drew every sun streaking the same way, the long lines at one
      // angle Luke saw (and rainbow dashes over the gas, each sun in its own colour).)
      if (streak > 0.05 && trail > 0.2 && !Number.isNaN(state.lastX[k]) && (!state.features.omega || cameFrom(camera, lastCam, bx, by, bz, w, h, bentX, bentY))) {
        const [lx, ly] = state.features.omega ? [came.sx, came.sy] : [state.lastX[k], state.lastY[k]];
        const ex = where.sx + (lx - where.sx) * trail, ey = where.sy + (ly - where.sy) * trail;
        if (Math.abs(ex - where.sx) + Math.abs(ey - where.sy) < (w + h) / 3) line(pixels, w, h, where.sx, where.sy, ex, ey, 1, mix(black, sunCol, 0.25 + streak * 0.45));
      }
      state.lastX[k] = where.sx;
      state.lastY[k] = where.sy;
      if (k === visiting) state.sunR = s.rad[drawn - 1];
    } else state.lastX[k] = Number.NaN;
    // TWO SUNS: near, each other sun is its own disc in its own heat, on its rail round the first (through `seen`, as a planet).
    // Not a system's own sun (`system` -1: no ripple, no discovery ring, never the visit's); `which` -(k x 4 + c + 1) for its burn.
    if (pair !== null && near) {
      for (let c = 0; c < pair.length && drawn < MOST_DRAWN; c += 1) {
        const comp = pair[c];
        placeOnOrbit(comp.orbit, simTime(state), TWO_AT);
        const cp = stretched(state, system, null, bx, by, bz, TWO_AT, NO_MOON, drawnAt);
        project(camera, cp.x, cp.y, cp.z, w, h, where);
        if (where.depth <= NEAR_PLANE || where.depth / gearG > farSys) continue;
        where.sx += bentX;
        where.sy += bentY;
        const cr = (comp.radius * size * focal) / where.depth;
        if (where.sx < -cr * 3 - 4 || where.sx > w + cr * 3 + 4 || where.sy < -cr * 3 - 4 || where.sy > h + cr * 3 + 4) continue;
        const cc = sunColour(comp.heat, (comp.heat * 7.3) % 1, k);
        s.kind[drawn] = 0;
        s.sx[drawn] = where.sx;
        s.sy[drawn] = where.sy;
        s.depth[drawn] = terrainNow === null ? where.depth : depthBehind(camera, cp.x, cp.y, cp.z, where.depth);
        s.rad[drawn] = cr;
        s.colour[drawn] = fade < 1 ? mix(black, cc, fade) : cc;
        s.night[drawn] = mix(cc, white, 0.6);
        s.ring[drawn] = -1;
        s.which[drawn] = -(k * 4 + c + 1);
        s.system[drawn] = -1;
        drawn += 1;
        pairPicked(k, where.sx, where.sy);
      }
    }
    if (stageR < WHOLE_FROM || how === DWARF || loud <= 0) continue;

    const planets = Math.min(most, system.planets.length);
    for (let p = 0; p < planets; p += 1) {
      const planet = system.planets[p];
      // FATED CRASHES (CYCLICAL OMEGA's F4): a world fallen into its sun is not drawn (nor picked: picks are what is drawn).
      if (planet.gone === true) continue;
      // The orbit, dotted, once it is a few cells across: more dots the bigger it is on the screen.
      const orbitOnScreen = depth > NEAR_PLANE ? (planet.a * gearHere * focal) / depth : 400;
      // Under the far stages it fades in from 3 cells across and dims past the old reach (`orbitFade`), never popping out.
      const shownFor = (staged ? orbitFade(orbitOnScreen, near, fade) : 1) * airy;
      if (orbitsShown > 0 && orbitOnScreen > 3 && shownFor > 0.02) {
        const dots = Math.max(10, Math.min(140, Math.round((orbitOnScreen * 6.3) / 4)));
        const orbitCol = mix(black, sunCol, (0.12 + orbitsShown * 0.32) * shownFor);
        if (readable) {
          placeOnOrbit(planet, simTime(state), at);
          const body = stretched(state, system, planet, bx, by, bz, at, NO_MOON, orbitDot);
          const off = Math.hypot(body.x - camera.x, body.y - camera.y, body.z - camera.z);
          onRing.m = planet.m0 + planet.n * simTime(state);
          onRing.e = planet.e;
          onRing.ink = planetInk(k, p);
          onRing.light = shownFor * Math.min(1, fade);
          onRing.disc = (planet.radius * size * focal) / Math.max(NEAR_LEAST, off);
          for (let d = 0; d < dots; d += 1) {
            pointOnEllipse(planet, (d / dots) * Math.PI * 2, at);
            stretched(state, system, planet, bx, by, bz, at, NO_MOON, orbitDot);
            project(camera, orbitDot.x, orbitDot.y, orbitDot.z, w, h, where);
            [ringX[d], ringY[d]] = [where.sx + bentX, where.sy + bentY];
            ringDepth[d] = where.depth < NEAR_PLANE || where.depth / gearG > farSys ? 0 : where.depth;
          }
          ringSpans(dots, planet.a * RATIOS.SUN, w * h);
          for (let d = 0; d < dots; d += 1) {
            const [ox, oy] = [Math.floor(ringX[d]), Math.floor(ringY[d])];
            if (ringDepth[d] <= 0 || ox < 0 || ox >= w || oy < 0 || oy >= h) continue;
            const lit = ringLight((0.12 + orbitsShown * 0.32) * shownFor, (d / dots) * Math.PI * 2, ringDepth[d]);
            const ink = wakeShare > 0 ? mix(sunCol, onRing.ink, wakeShare) : sunCol;
            if (lensX.length > 0 && beforeALens(ringX[d], ringY[d], ringDepth[d])) {
              laterAt.push(oy * w + ox);
              laterCol.push(mix(black, ink, lit));
              laterDepth.push(ringDepth[d]);
            } else ringDot(pixels, oy * w + ox, ink, lit, black);
          }
        } else for (let d = 0; d < dots; d += 1) {
          pointOnEllipse(planet, (d / dots) * Math.PI * 2, at);
          // (G2: through the same law as the world on it, so the dotted orbit passes through the world; SUN 1: the old line, exactly.)
          if (sunIn(state) === 1) project(camera, bx + at.x, by + at.y, bz + at.z, w, h, where);
          else {
            stretched(state, system, planet, bx, by, bz, at, NO_MOON, orbitDot);
            project(camera, orbitDot.x, orbitDot.y, orbitDot.z, w, h, where);
          }
          if (where.depth < NEAR_PLANE || where.depth / gearG > farSys) continue;
          where.sx += bentX;
          where.sy += bentY;
          const ox = Math.floor(where.sx), oy = Math.floor(where.sy);
          if (ox >= 0 && ox < w && oy >= 0 && oy < h && pixels[oy * w + ox] === 0) {
            // In front of a hole that bends the sky here: drawn after it has bent (below), so the hole never bends it.
            if (lensX.length > 0 && beforeALens(where.sx, where.sy, where.depth)) {
              laterAt.push(oy * w + ox);
              laterCol.push(orbitCol);
              laterDepth.push(where.depth);
            } else pixels[oy * w + ox] = orbitCol;
          }
        }
      }
      placeOnOrbit(planet, simTime(state), at);
      const pp = stretched(state, system, planet, bx, by, bz, at, NO_MOON, drawnAt);
      const px = pp.x, py = pp.y, pz = pp.z;
      // The planet followed is placed however near it is (SKYLINE brings a small one nearer than NEAR_PLANE).
      const followed = k === visiting && p === followedPlanet;
      // TERRAIN H2: through the terrain camera the planet followed fills the screen whatever its middle does (below the
      // horizon, behind the camera): drawn at the screen's middle, half its height across, as far as its middle is.
      const terra = followed && terrainNow !== null;
      if (followed) projectNear(camera, px, py, pz, w, h, where);
      else project(camera, px, py, pz, w, h, where);
      // SECTION 24: this world's moon gear, from how near its moons' true width is to filling the view ("a world with its moons": 0.8 of the half view), a giant's in 6 rolls, the rest's in 9.
      if (moonsIn(state) !== 1 && planet.moons.length > 0) {
        const trueMoons = moonsOf(planet.radius, moonsIn(state));
        const outer = planet.moons[planet.moons.length - 1];
        // (The same sum `zoomMoons` frames by, the outermost moon's FAR end: so the gear is exactly full where the wheel stops.)
        const reachMoons = where.depth > NEAR_PLANE ? (((outer.a * (1 + outer.e) + (state.features.omega ? moonsOut(planet, size) : 0)) * trueMoons) * focal) / where.depth : Infinity;
        state.moonGear[k * 16 + p] = reachMoons === Infinity ? trueMoons : gearOf(Math.log(gearFrameMoons / reachMoons) / LOG_ROLL, trueMoons, planet.radius > GIANT_RADIUS ? GIANT_MOONS_ROLLS : MOONS_ROLLS);
      }
      if (terra) [where.sx, where.sy, where.depth] = [w / 2, h / 2, Math.hypot(px - camera.x, py - camera.y, pz - camera.z)];
      else if ((followed ? where.depth <= NEAR_LEAST : where.depth < NEAR_PLANE) || where.depth / gearG > farSys || drawn >= MOST_DRAWN) continue;
      if (terra && drawn >= MOST_DRAWN) continue;
      where.sx += bentX;
      where.sy += bentY;
      let rad = terra ? h / 2 : (planet.radius * size * focal) / where.depth;
      // SKYLINE: close up, the true size of a ball seen this near (bigger than its depth says), blended in from LIMB_FROM
      // radii away, so farther out it is drawn as it always was.
      const away = followed ? Math.hypot(px - camera.x, py - camera.y, pz - camera.z) / (planet.radius * size) : Infinity;
      if (away < LIMB_FROM && !terra) rad += (focal / Math.sqrt(Math.max(1e-4, away * away - 1)) - rad) * Math.min(1, LIMB_FROM - away);
      if (followed) followedAway = away;
      if (where.sx < -rad * 3 || where.sx > w + rad * 3 || where.sy < -rad * 3 || where.sy > h + rad * 3) continue;
      if (near && where.sx >= 0 && where.sx < w && where.sy >= 0 && where.sy < h) bodiesInView += 1;
      if (k === visiting && p < MOST_PICKED) {
        state.pickX[p] = where.sx;
        state.pickY[p] = where.sy;
        state.pickR[p] = rad;
      }
      // Toward its sun, in the camera's frame.
      const tx = -at.x, ty = -at.y, tz = -at.z;
      const length = Math.hypot(tx, ty, tz) || 1;
      // THE BLOOM: what its sun shines on takes a little of the sun's own colour (never its night).
      const hue = planetInk(k, p);
      const col = blooming ? mix(hue, sunCol, SUN_TINT) : hue;
      s.kind[drawn] = 1;
      s.sx[drawn] = where.sx;
      s.sy[drawn] = where.sy;
      // B9: so does another planet whose middle is behind it.
      s.depth[drawn] = followed ? where.depth : depthBehind(camera, px, py, pz, where.depth);
      s.rad[drawn] = rad;
      s.colour[drawn] = fade < 1 ? mix(black, col, fade) : col;
      s.night[drawn] = mix(black, hue, 0.22 * fade);
      // SCALE STRETCH L1, the BEACON (OMEGA): a world too small to draw is one cell in its own ink, never its dim night side and
      // never under BEACON_FLOOR, so it never vanishes when small; it hands over to its disc as it grows (`beacons.ts`).
      if (BEACONS.on && state.features.omega && rad < DISC_FULL * 1.5) s.night[drawn] = beaconed(s.night[drawn], s.colour[drawn], rad, k * 16 + p + 1);
      if (away < LIMB_FROM) {
        // Close up its disc is drawn as if looked at straight on, so its sun is too: in the frame facing the planet, not the
        // camera's (which SKYLINE tips up). A sun just over its edge then lights the air along it.
        // (Through the terrain camera: the frame facing the planet at the hand-over, the one its land is drawn in.)
        if (terra && terrainNow !== null) Object.assign(face, terrainNow.face);
        else facingFrame(camera, px, py, pz);
        s.lx[drawn] = (tx * face.rx + ty * face.ry + tz * face.rz) / length;
        s.ly[drawn] = -(tx * face.ux + ty * face.uy + tz * face.uz) / length;
        s.lz[drawn] = (tx * face.fx + ty * face.fy + tz * face.fz) / length;
        // And only the cap of it nearer than its horizon can be seen (from `away` radii, an angle of acos(1 / away) from the
        // middle of the cap to its edge), blended in like its size.
        s.cap[drawn] = Math.PI / 2 + (Math.acos(1 / Math.max(1, away)) - Math.PI / 2) * Math.min(1, LIMB_FROM - away);
      } else {
        s.lx[drawn] = (tx * camera.rx + ty * camera.ry + tz * camera.rz) / length;
        s.ly[drawn] = -(tx * camera.ux + ty * camera.uy + tz * camera.uz) / length;
        s.lz[drawn] = (tx * camera.fx + ty * camera.fy + tz * camera.fz) / length;
        s.cap[drawn] = Math.PI / 2;
      }
      // TWO SUNS: a world of a pair is lit by its brightest other sun too (two lit sides, two shadows; `two-suns.ts`).
      if (pair !== null) twoLight(system, pair, at, simTime(state), drawn, away < LIMB_FROM ? face : camera);
      s.ring[drawn] = planet.ring && rad > 1.2 ? p : -1;
      s.which[drawn] = k * 16 + p + 1;
      s.bands[drawn] = planet.radius > 0.36 ? 3 + Math.floor(((planet.tone * 91.7) % 1) * 5) : 0;
      // TURNS (T1): its own axis and turning (turns.ts), in the frame its light is in; the lean across the screen from it.
      s.spun[drawn] = planetFrame(s.frame, drawn * 9, state.systems, k, p, worldClock(state), simTime(state), away < LIMB_FROM ? face : camera, PLANET_SPIN);
      s.tilt[drawn] = poleRoll(s.frame, drawn * 9);
      s.air[drawn] = skyAir(planet);
      s.system[drawn] = k;
      s.wx[drawn] = px;
      s.wy[drawn] = py;
      s.wz[drawn] = pz;
      drawn += 1;
      const out = state.features.omega ? moonsOut(planet, size) : 0;
      const moonScale = moonsIn(state) === 1 ? 1 : moonGearOf(state, k, planet, system, false); // (G3 and SECTION 24: the moons' rails and halo are drawn that many times as far out as the gear has them now: x1 as shipped)
      if (LAYERS.on && k === visiting) {
        // THE ORBIT LAYERS (DESCENT push 3): the moons' rails (the sky's, and the ringed giant's data-only ones), and with
        // MAN-MADE on the satellites' and stations', each a faint dotted ring; a satellite or a station a light on its ring.
        if (moons) {
          for (const moon of planet.moons) {
            if (readable) {
              onRing.m = moon.m0 + moon.n * (out > 0 ? simTime(state) * (1 + out / moon.a) ** -1.5 : simTime(state));
              onRing.e = moon.e;
              onRing.ink = planetColour(moon.tone * 0.3 + 0.55, k);
              onRing.light = Math.min(1, fade) * airy * Math.min(1, Math.max(0, ((moon.a + out) * moonScale * focal) / where.depth - 3) / ORBIT_FADE);
              onRing.disc = (moon.radius * size * focal) / where.depth;
            }
            layerRing(pixels, camera, w, h, moon, (1 + out / moon.a) * moonScale, px, py, pz, where.depth, focal, col, RING_LIGHT.moons * fade * airy, black, readable);
          }
          onRing.light = 0; // (A ringed giant's rails with no moon drawn on them leave no wake.)
          for (const rail of dataMoonsOf(state.systems, k, p)) layerRing(pixels, camera, w, h, rail, (1 + out / rail.a) * moonScale, px, py, pz, where.depth, focal, col, RING_LIGHT.moons * fade * airy, black, readable);
        }
        if (values.manmade === true) {
          const scale = planet.radius * size;
          for (const rail of railsOf(state.systems, k, p)) {
            layerRing(pixels, camera, w, h, rail, scale, px, py, pz, where.depth, focal, col, RING_LIGHT[rail.layer] * fade * airy, black);
            const shown = Math.min(1, Math.max(0, ((rail.a * scale * focal) / where.depth - 3) / ORBIT_FADE));
            if (shown <= 0.02) continue;
            placeOnOrbit(rail, simTime(state), layerAt);
            project(camera, px + layerAt.x * scale, py + layerAt.y * scale, pz + layerAt.z * scale, w, h, layerWhere);
            const gx = Math.floor(layerWhere.sx), gy = Math.floor(layerWhere.sy);
            if (layerWhere.depth < NEAR_PLANE || gx < 0 || gx >= w || gy < 0 || gy >= h) continue;
            // B9: behind the followed planet's sphere, not seen.
            if (hiddenByFollowed(camera, px + layerAt.x * scale, py + layerAt.y * scale, pz + layerAt.z * scale)) continue;
            glintAt.push(gy * w + gx);
            glintCol.push(mix(black, white, GLINT_LIGHT[rail.layer] * shown * fade));
            glintDepth.push(layerWhere.depth);
            glintOver.push(-1);
          }
        }
      }
      if (BEACONS.on && moons && rad < 0.6 && state.features.omega && planet.moons.length > 0) {
        // SCALE STRETCH L1, the MOON HALO (OMEGA): too small for its moons to be drawn, a world shows them as cells round it, at
        // least a cell out, coming in as their rounds open on the screen (as a system's HALO does round its sun).
        const shown = moonHaloWeight(((planet.moons[planet.moons.length - 1].a + out) * moonScale * focal) / where.depth, k * 16 + p + 1);
        if (shown > 0.02) {
          for (const moon of planet.moons) {
            placeOnOrbit(moon, out > 0 ? simTime(state) * (1 + out / moon.a) ** -1.5 : simTime(state), moonAt);
            if (out > 0) for (const way of ['x', 'y', 'z'] as const) moonAt[way] *= 1 + out / moon.a;
            const mh = stretched(state, system, planet, bx, by, bz, at, moonAt, drawnAt);
            project(camera, mh.x, mh.y, mh.z, w, h, haloAt);
            if (haloAt.depth < NEAR_PLANE) continue;
            if (moonPick.n < MOON_PICKS) {
              const at6 = moonPick.n * 6;
              [moonPick.at[at6], moonPick.at[at6 + 1], moonPick.at[at6 + 2], moonPick.at[at6 + 3], moonPick.at[at6 + 4], moonPick.at[at6 + 5]] = [k, p, planet.moons.indexOf(moon), haloAt.sx + bentX, haloAt.sy + bentY, Math.hypot(mh.x - px, mh.y - py, mh.z - pz)];
              moonPick.n += 1;
            }
            let dx = haloAt.sx + bentX - where.sx, dy = haloAt.sy + bentY - where.sy;
            const gap = Math.hypot(dx, dy);
            if (gap < 1e-6) continue;
            if (gap < 1) [dx, dy] = [dx / gap, dy / gap];
            const [mhx, mhy] = [Math.round(where.sx - 0.5 + dx), Math.round(where.sy - 0.5 + dy)];
            let moonCell = mix(farGround, planetColour(moon.tone * 0.3 + 0.55, k), HALO_LIGHT * fade * shown);
            if (readable && mhx >= 0 && mhx < w && mhy >= 0 && mhy < h) {
              // (RT2 rule 3: a cell of its own over whatever brighter gas lies there, laid on as its round opens, so nothing switches.)
              const under = pixels[mhy * w + mhx];
              moonCell = mix(under === 0 ? farGround : under, moonCell, Math.min(1, shown * 1.5) * Math.min(1, fade));
              pixels[mhy * w + mhx] = 0;
              heldCells[mhy * w + mhx] = heldNo; // (its sisters' near rails go round it, not over it)
            }
            farCell(farCells, pixels, w, h, mhx, mhy, moonCell);
          }
        }
      }
      if (!moons || rad < 0.6) continue;
      let moonNo = -1;
      for (const moon of planet.moons) {
        moonNo += 1;
        if (drawn >= MOST_DRAWN) break;
        // (Farther out it goes round slower, as far things do: at its own rail's pace it would cross the sky several times as fast.)
        placeOnOrbit(moon, out > 0 ? simTime(state) * (1 + out / moon.a) ** -1.5 : simTime(state), moonAt);
        if (out > 0) for (const way of ['x', 'y', 'z'] as const) moonAt[way] *= 1 + out / moon.a;
        const mp = stretched(state, system, planet, bx, by, bz, at, moonAt, drawnAt);
        project(camera, mp.x, mp.y, mp.z, w, h, where);
        if (where.depth < NEAR_PLANE) continue;
        if (moonPick.n < MOON_PICKS) {
          const at6 = moonPick.n * 6;
          [moonPick.at[at6], moonPick.at[at6 + 1], moonPick.at[at6 + 2], moonPick.at[at6 + 3], moonPick.at[at6 + 4], moonPick.at[at6 + 5]] = [k, p, moonNo, where.sx + bentX, where.sy + bentY, Math.hypot(mp.x - px, mp.y - py, mp.z - pz)];
          moonPick.n += 1;
        }
        where.sx += bentX;
        where.sy += bentY;
        const mcol = planetColour(moon.tone * 0.3 + 0.55, k);
        const mx = -(at.x + moonAt.x), my = -(at.y + moonAt.y), mz = -(at.z + moonAt.z);
        const ml = Math.hypot(mx, my, mz) || 1;
        s.kind[drawn] = 2;
        s.sx[drawn] = where.sx;
        s.sy[drawn] = where.sy;
        // B9: a moon whose middle is behind the followed planet's sphere goes down before it (the planet covers what it hides).
        s.depth[drawn] = depthBehind(camera, px + moonAt.x, py + moonAt.y, pz + moonAt.z, where.depth);
        s.rad[drawn] = (moon.radius * size * focal) / where.depth;
        s.colour[drawn] = mix(black, blooming ? mix(mcol, sunCol, SUN_TINT) : mcol, 0.85 * fade);
        s.night[drawn] = mix(black, mcol, 0.18 * fade);
        if (BEACONS.on && state.features.omega && s.rad[drawn] < DISC_FULL * 1.5) s.night[drawn] = beaconed(s.night[drawn], s.colour[drawn], s.rad[drawn], (k * 16 + p + 1) * 64 + moonNo);
        s.lx[drawn] = (mx * camera.rx + my * camera.ry + mz * camera.rz) / ml;
        s.ly[drawn] = -(mx * camera.ux + my * camera.uy + mz * camera.uz) / ml;
        s.lz[drawn] = (mx * camera.fx + my * camera.fy + mz * camera.fz) / ml;
        s.ring[drawn] = -1;
        s.bands[drawn] = 0;
        // (OMEGA draws its face close up: a number of its own, below any planet's, and no air.)
        s.which[drawn] = state.features.omega ? -1 - Math.floor(moon.tone * 65536) : 0;
        s.tilt[drawn] = 0;
        s.air[drawn] = 0;
        s.cap[drawn] = Math.PI / 2;
        s.system[drawn] = k;
        drawn += 1;
      }
    }
  }
  if (rush && staged) rushRepeats(state, pixels, count, far, farGround, twinkle, still, (k) => {
    const system = state.systems[k];
    const sunCol = sb.how[k] === DWARF ? white : sunColour(system.heat, (system.heat * 7.3) % 1, k);
    let biggest = -1;
    for (let p = 0; p < Math.min(most, system.planets.length); p += 1) if (biggest < 0 || system.planets[p].radius > system.planets[biggest].radius) biggest = p;
    return sb.how[k] === DWARF || state.features.omega ? sunCol : signatureOf(sunCol, biggest < 0 ? null : planetColour(system.planets[biggest].tone, k));
  });

  // What was added (POWERS): suns, planets and black holes, in among the rest. G1, in the frame (as the dots): a body
  // with its system (a planet let loose from one, or one within the followed system's reach) at its place there, moved
  // with that system's sun; the rest points of the galaxy. (Gear off: the galaxy's camera, which is the camera.)
  IN_FRAME.on = false;
  camera = rf === null ? gcam : realCamera;
  const holeColour = chosen === 'sky' ? dye(palette, 'tangerine') : fromSet(0.08);
  for (const b of sb.free) {
    b.sx = Number.NaN;
    if (drawn >= MOST_DRAWN) continue;
    seenAt(state, b.x, b.y, b.z, at);
    if (rf !== null) freeInFrame(state, b, at, rf, gearG, rulerSun);
    project(camera, at.x, at.y, at.z, w, h, where);
    if (where.depth < NEAR_PLANE || (rf === null ? where.depth : where.depth / gearG) > far) continue;
    const rad = (b.r * size * focal) / where.depth;
    if (where.sx < -rad * 3 || where.sx > w + rad * 3 || where.sy < -rad * 3 || where.sy > h + rad * 3) continue;
    [b.sx, b.sy, b.sr] = [where.sx, where.sy, rad];
    s.sx[drawn] = where.sx;
    s.sy[drawn] = where.sy;
    // (Into the drawing order in the camera's own numbers: `at` is in the frame already.)
    s.depth[drawn] = terrainNow === null ? where.depth : depthBehind(realCamera, at.x, at.y, at.z, where.depth);
    s.rad[drawn] = rad;
    s.ring[drawn] = -1;
    s.bands[drawn] = 0;
    s.which[drawn] = 0;
    s.system[drawn] = -1;
    if (b.kind === SUN) {
      s.kind[drawn] = 0;
      s.colour[drawn] = sunColour(b.heat, b.tone);
      s.night[drawn] = mix(s.colour[drawn], white, 0.6);
    } else if (b.kind === PLANET) {
      const from = b.of === undefined ? undefined : state.systems[b.of >> 4]?.planets[b.of & 15];
      const col = from === undefined || b.of === undefined ? planetColour(b.tone) : planetInk(b.of >> 4, b.of & 15);
      s.kind[drawn] = 1;
      s.colour[drawn] = col;
      s.night[drawn] = mix(black, col, 0.22);
      s.lx[drawn] = b.lx * camera.rx + b.ly * camera.ry + b.lz * camera.rz;
      s.ly[drawn] = -(b.lx * camera.ux + b.ly * camera.uy + b.lz * camera.uz);
      s.lz[drawn] = b.lx * camera.fx + b.ly * camera.fy + b.lz * camera.fz;
    } else {
      s.kind[drawn] = 3;
      s.colour[drawn] = holeColour;
    }
    drawn += 1;
  }

  for (let k = 0; k < holesSeen && drawn < MOST_DRAWN; k += 1) {
    s.sx[drawn] = holeSX[k];
    s.sy[drawn] = holeSY[k];
    s.depth[drawn] = holeSD[k];
    s.rad[drawn] = holeSR[k];
    s.ring[drawn] = -1;
    s.bands[drawn] = 0;
    s.which[drawn] = holeOf[k] + 1;
    s.system[drawn] = -1;
    s.kind[drawn] = 3;
    s.colour[drawn] = holeColour;
    drawn += 1;
  }
  for (let k = 0; k < heartsSeen && drawn < MOST_DRAWN; k += 1) {
    s.sx[drawn] = heartSX[k];
    s.sy[drawn] = heartSY[k];
    s.depth[drawn] = heartSD[k];
    s.rad[drawn] = heartSR[k];
    s.ring[drawn] = -1;
    s.bands[drawn] = 0;
    s.which[drawn] = heartBack[k] === 1 ? -1 : 0;
    s.system[drawn] = -1;
    s.kind[drawn] = 4;
    s.colour[drawn] = holeColour;
    drawn += 1;
  }

  camera = realCamera;
  state.camera = realCamera;
  // Farthest first, so nearer bodies cover farther ones.
  const order = s.order;
  drawnBy = state;
  drawnLast = drawn;
  order.length = drawn;
  for (let n = 0; n < drawn; n += 1) order[n] = n;
  order.sort((a, b) => s.depth[b] - s.depth[a]);
  // The holes, farthest first, each bent just before the first body that is not behind it (its own disc among them).
  lensOrder.length = lensX.length;
  for (let k = 0; k < lensX.length; k += 1) lensOrder[k] = k;
  lensOrder.sort((a, b) => lensDepth[b] - lensDepth[a]);
  laterOrder.length = laterAt.length;
  for (let k = 0; k < laterAt.length; k += 1) laterOrder[k] = k;
  laterOrder.sort((a, b) => laterDepth[b] - laterDepth[a]);
  let laterNext = 0;
  // The orbit dots held back, as far as this depth (on the empty sky only, as all orbit dots are).
  const dotsTo = (depth: number) => {
    for (; laterNext < laterOrder.length && laterDepth[laterOrder[laterNext]] >= depth; laterNext += 1) {
      const d = laterOrder[laterNext];
      if (pixels[laterAt[d]] === 0 || heartInk.has(pixels[laterAt[d]])) pixels[laterAt[d]] = laterCol[d];
    }
  };
  glintOrder.length = glintAt.length;
  for (let k = 0; k < glintAt.length; k += 1) glintOrder[k] = k;
  glintOrder.sort((a, b) => glintDepth[b] - glintDepth[a]);
  let glintNext = 0;
  const glintsTo = (depth: number) => {
    for (; glintNext < glintOrder.length && glintDepth[glintOrder[glintNext]] >= depth; glintNext += 1) {
      const g = glintOrder[glintNext];
      const i = glintAt[g];
      if (moonHold && glintOver[g] >= 0 && heldCells[i] === heldNo) continue; // (RT2: a near orbit dot goes round a small world's moon, as round a drawn one)
      pixels[i] = glintOver[g] < 0 || pixels[i] === 0 ? glintCol[g] : mix(pixels[i], glintInk[g] || white, glintOver[g]);
    }
  };
  // The handed dots (C6), as far as this depth: each covers what is behind it, as a satellite's light does.
  let handed = state.dots ? listDots(state, state.dots, w, h, planetColour, black, rf, gearG) : 0;
  const handedTo = (depth: number) => {
    for (; handed > 0; handed -= 1) {
      const d = dotOrder[handed - 1];
      if (dotDepth[d] < depth) break;
      pixels[dotAt[d]] = dotCol[d];
    }
  };
  const bendAt = (k: number) => {
    if (lensDisc[k] === Infinity) return;
    if (lensDisc[k] <= 0) bendSky(pixels, w, h, lensX[k], lensY[k], lensRing[k]);
    else if (holesShown > 0) bendRim(pixels, w, h, lensX[k], lensY[k], lensDisc[k], bandGlow);
  };
  let lensNext = 0;
  // OMEGA's burning sun is not drawn where the planet followed will cover it (but whole if a hole between bends it).
  let front = -1;
  if (BURN.cover && state.features.omega && followedPlanet >= 0) for (let n = 0; n < drawn; n += 1) if (s.kind[n] === 1 && s.which[n] === visiting * 16 + followedPlanet + 1 && s.rad[n] >= COVER_FROM) front = n;
  if (front >= 0) coverOf(camera, w, h, terrainNow !== null, s.sx[front], s.sy[front], s.rad[front]);
  for (const n of order) {
    glintsTo(s.depth[n]);
    handedTo(s.depth[n]);
    const mine = s.system[n] >= 0 && s.system[n] === visiting && (s.kind[n] === 0 ? followedPlanet < 0 : s.which[n] === visiting * 16 + followedPlanet + 1);
    // TERRAIN H2: the planet followed seen through the terrain camera: drawn whole by the terrain, through that camera, with
    // no ring, no ripple and no air sky of the disc's (the terrain draws its own air).
    const terraHere = mine && terrainNow !== null && s.kind[n] === 1;
    // Seen from the ground (the terrain camera), every hole bends the sky before the ground and its air are drawn over it,
    // never after: a bend laid over the ground was 4-terrain's pale stepped rectangle.
    while (lensNext < lensOrder.length && (terraHere || lensDepth[lensOrder[lensNext]] >= s.depth[n])) {
      const k = lensOrder[lensNext++];
      dotsTo(lensDepth[k]);
      bendAt(k);
    }
    // RIPPLE (R1201-40 push 4): suns and planets of a system are drawn at their rung (`rungOf`, with slack, from where the
    // zoom is going for the body followed), and a change of rung spreads across the disc (`rippleDraw`).
    const ah = mine ? ahead : 1;
    if (s.kind[n] === 0) {
      const r = s.rad[n];
      const entry = s.system[n] < 0 || r < 2 ? null : rungOf(state.rungs, s.which[n] * 2, state.clock, still, (was) => (over(was < 0 ? null : was >= 1, r * ah, CLOSE.sun) ? 1 : 0));
      const level = entry === null ? (r > CLOSE.sun ? 1 : 0) : entry.rung;
      const drawSun = (close: boolean) => {
        const burning: { heat: number; radius: number } = s.which[n] < 0 ? (companionsOf(state.systems[(-s.which[n] - 1) >> 2]) ?? [])[(-s.which[n] - 1) & 3] : state.systems[s.which[n]];
        if (close && BURN.on && state.features.omega) sunBurn(pixels, w, h, s.sx[n], s.sy[n], r, glow, s.colour[n], s.night[n], state.clock, s.which[n], burning.heat * cool, burning.radius, s.which[n] >= 0 && sb.how[s.which[n]] === DWARF, front >= 0 && s.depth[front] < s.depth[n] && lensDepth.every((d) => d >= s.depth[n]) ? cover : undefined);
        else if (close) sunClose(pixels, w, h, s.sx[n], s.sy[n], r, glow, s.colour[n], s.night[n], state.clock * 0.05, s.which[n]);
        else if (r < 0.9) dot(pixels, w, h, s.sx[n] - 0.5, s.sy[n] - 0.5, 1, s.colour[n]);
        else sunDisc(pixels, w, h, s.sx[n], s.sy[n], r, glow, s.colour[n], s.night[n]);
      };
      const part = entry === null ? 1 : rippleOf(entry, state.clock);
      if (part < 1 && entry !== null) rippleDraw(pixels, w, h, s.sx[n], s.sy[n], r * 2.5 + 3, part, entry.from === level ? null : () => drawSun(entry.from >= 1), () => drawSun(level >= 1));
      else drawSun(level >= 1);
      // DISCOVERY: a sun you have been to wears a faint dotted ring, so you can see where you have been.
      if (s.system[n] >= 0 && state.atlas[s.system[n]] === 1 && r < 24) dottedRing(pixels, w, h, s.sx[n], s.sy[n], Math.max(4, r * 2.4 + 2), mix(black, white, 0.32));
      continue;
    }
    if (s.kind[n] === 4) {
      if (grand.drawn) {
        // (Seen from outside its galaxy it gives way to the knot the rest of the galaxy's heart is.)
        if (grandHole !== null) drawWhole(grandHole, grandRadius(grandHole.r) * heartShare, s.colour[n], 1 - wave);
        if (wave <= 0) continue;
        // (That comes as the hole goes, a few cells more at a time.)
        keepCells(pixels, w, h, s.sx[n], s.sy[n], Math.max(s.rad[n] * HEART_REACH, HEART_LEAST, state.heartKnot) + 12);
      }
      drawHeart(pixels, w, h, { cx: s.sx[n], cy: s.sy[n], r: s.rad[n], camera: gcam, clock: state.clock, colour: gas ? mix(black, s.colour[n], 1 - GAS_HEART * wave) : s.colour[n], white: gas ? mix(black, white, 1 - GAS_HEART * wave) : white, black, light: state.heartLight, knot: state.heartKnot, risen: portrait === null ? 1 : wave }, laterAt.length > 0 ? heartInk : undefined);
      if (grand.drawn) giveBack(pixels, w, 1 - wave);
      continue;
    }
    if (s.kind[n] === 3) {
      const hole = s.which[n] > 0 ? state.holes[s.which[n] - 1] : undefined;
      const whole = hole === undefined ? 0 : Math.min(1, (s.rad[n] - LOOSE_FROM) / LOOSE_OVER);
      if (hole !== undefined && whole > 0) {
        if (whole < 1) holeDisc(pixels, w, h, s.sx[n], s.sy[n], s.rad[n], state.clock * 1.4, s.colour[n]);
        drawWhole(hole, hole.r * size, s.colour[n], whole * (1 - wave));
        continue;
      }
      // With BLACK HOLES on, no bigger than its bent ring allows (a close pass shows the ring round it, not a black screen).
      if (holesShown > 0) s.rad[n] = Math.min(s.rad[n], BIGGEST_DISC);
      holeDisc(pixels, w, h, s.sx[n], s.sy[n], s.rad[n], state.clock * 1.4, s.colour[n]);
      continue;
    }
    const ring = s.ring[n];
    const r = s.rad[n];
    const away = mine ? followedAway / ah : Infinity;
    // A planet's rungs: banded close up (CLOSE.planet), and for the planet followed, drawn true size (LIMB_FROM radii) and
    // tipped to its skyline (SKY_FROM): those two look as they did, so only the ripple's seam shows them coming in.
    const entry =
      s.kind[n] !== 1 || s.system[n] < 0 || r < 2
        ? null
        : rungOf(state.rungs, s.which[n] * 2 + 1, state.clock, still, (was) => {
            const fresh = was < 0;
            let rung = over(fresh ? null : was >= 1, r * ah, CLOSE.planet) ? 1 : 0;
            if (over(fresh ? null : was >= 2, LIMB_FROM / away, 1)) rung = 2;
            if (over(fresh ? null : was >= 3, SKY_FROM / away, 1)) rung = 3;
            return rung;
          });
    // (OMEGA: a moon big on the screen has its patches, as a planet has: it was one flat colour.)
    const level = entry === null ? ((s.kind[n] === 1 || (s.kind[n] === 2 && state.features.omega && s.system[n] >= 0)) && r > CLOSE.planet ? 1 : 0) : entry.rung;
    // LOW ACROSS THE GROUND (DESCENT push 7a, `./ground.ts`): at the bottom of the descent onto a rocky or metal world, its
    // ground seen across, a rung of its own (picked by where the zoom is going), so it ripples in from the planet's middle out.
    // (GAS GIANTS, DESCENT 7b, `./giants.ts`: in OMEGA a gas giant's cloud tops or an odd world's pattern comes in the same way.)
    const deck = state.features.omega && mine && s.kind[n] === 1 && !terraHere ? deckOf(state.systems, s.system[n], (s.which[n] - 1) % 16) : NO_DECK;
    const groundRung =
      GROUND.on && AIR.on && mine && s.kind[n] === 1 && (s.bands[n] === 0 || deck !== NO_DECK) && followedAway < Infinity
        ? rungOf(state.rungs, -0.5 - s.which[n] /* the half-steps between the air sky's keys */, state.clock, still, (was) => (over(was < 0 ? null : was > 0, descentOf(1 + (followedAway - 1) / ah), GROUND_FROM) ? 1 : 0))
        : null;
    const groundPart = groundRung === null ? 0 : groundRung.rung === 1 ? rippleOf(groundRung, state.clock) : groundRung.from === 1 ? 1 - rippleOf(groundRung, state.clock) : 0;
    // TURNS (turns.ts): a planet on its rails has its own frame and turning; a moon or a loose body turns as before.
    const own = s.kind[n] === 1 && s.system[n] >= 0;
    const frame = own ? s.frame.subarray(n * 9, n * 9 + 9) : undefined;
    const spun = own ? s.spun[n] : worldClock(state) * PLANET_SPIN;
    const low = deck === NO_DECK || frame === undefined ? null : { colour: s.colour[n], night: s.night[n], white, which: s.which[n], bands: s.bands[n], lx: s.lx[n], ly: s.ly[n], lz: s.lz[n], frame, away: followedAway, focal, air: s.air[n], day: dayOf(s.lz[n]), clock: state.clock, pattern: deck };
    const drawDeck = (part: number) => low !== null && (deck === GAS_DECK ? cloudTops : anomalyGround)(pixels, w, h, s.sx[n], s.sy[n], r, part, low);
    const drawPlanet = (close: boolean) => {
      const ringDots = ring >= 0 && (low === null || groundPart === 0);
      if (ringDots && !terraHere) drawRing(pixels, state, n, ring, size, true, close);
      // TERRAIN (R1206-09, hook H1): with its gate on (or this state's `features.terrain`: CYCLICAL OMEGA's), the planet followed, rocky with no bands, is drawn by the terrain (its
      // disc, night side, ground and clouds, from tiles), in place of the four draws below. Gas giants and anomalies keep
      // today's (`terrainWorld` gives none for them), as does every planet with the gate off.
      const world = close && (state.features.terrain || TERRAIN.on) && mine && s.kind[n] === 1 && s.bands[n] === 0 && s.system[n] >= 0 ? terrainWorld(state.terrain, state.systems, s.system[n], (s.which[n] - 1) % 16) : null;
      if (world !== null) {
        const system = state.systems[s.system[n]];
        const climate = WEATHER.on ? weatherOf(state, s.system[n], (s.which[n] - 1) % 16) : null;
        const groundFrom = CARE.now();
        const groundDrawn = terrainDraw(state.terrain, world, pixels, w, h, {
          crispStep: state.gov.ground,
          cx: terraHere ? w / 2 : s.sx[n],
          cy: terraHere ? h / 2 : s.sy[n],
          r: terraHere ? h / 2 : r,
          away,
          ...(terraHere && terrainNow !== null ? { camera: terrainNow.basis, fovHalf: Math.atan(h / 2 / focal), sunDisc: sunDiscOf(visiting, drawn) } : {}),
          lx: s.lx[n],
          ly: s.ly[n],
          lz: s.lz[n],
          spin: spun,
          tilt: s.tilt[n],
          frame,
          colour: planetColour(system.planets[(s.which[n] - 1) % 16].tone, s.system[n]),
          ...(terraHere && terrainNow !== null ? nightLightOf(state, system, palette, terrainNow.face) : {}),
          sun: state.sb.how[s.system[n]] === DWARF ? white : sunColour(system.heat, (system.heat * 7.3) % 1, s.system[n]),
          airHeight: s.air[n],
          palette,
          clock: state.clock,
          manmade: values.manmade === true,
          weather: climate === null ? null : { cloud: climate.cloud, storm: climate.storm, rows: LAT, cols: LON, sunAt: climate.sunAt },
        });
        if (groundDrawn.near) groundNear = true;
        groundMs = (groundMs < 0 ? 0 : groundMs) + (CARE.now() - groundFrom);
      } else if (close && low !== null && groundPart === 1) drawDeck(1);
      else if (close) {
        bandedDisc(pixels, w, h, s.sx[n], s.sy[n], r, s.lx[n], s.ly[n], s.lz[n], s.colour[n], s.night[n], s.bands[n], s.tilt[n], spun, s.which[n], white, s.air[n], s.cap[n], frame, twoAt(n));
        if (GROUND.on) {
          // NIGHT TEXTURE (R1202-08): its patches or bands, very dim, on its night side, close up only (the planet visited: the
          // open sky as before), and not where the ground covers it all.
          // THE 7a SWEEP, B5: the ground first, so it still finds bandedDisc's night cells (texture first, they were recoloured
          // and the ground drew them as lit day: a flash of day on the night side through every ripple); the texture then
          // takes only the night cells the ground has not reached.
          if (groundPart > 0 && low === null) groundView(pixels, w, h, s.sx[n], s.sy[n], r, groundPart, { colour: s.colour[n], night: s.night[n], which: s.which[n], spin: spun, lx: s.lx[n], ly: s.ly[n], air: s.air[n], day: dayOf(s.lz[n]), manmade: values.manmade === true, clock: state.clock, white });
          if (mine && groundPart < 1) nightTexture(pixels, w, h, s.sx[n], s.sy[n], r, s.colour[n], s.night[n], s.bands[n], s.tilt[n], spun, s.which[n], white);
        }
        // Its weather: the visited system's own climate once it has caught up with the clock, else the conditions rule alone.
        const weather = WEATHER.on && s.system[n] >= 0 ? weatherOf(state, s.system[n], (s.which[n] - 1) % 16) : null;
        if (weather !== null) cloudDisc(pixels, w, h, s.sx[n], s.sy[n], r, s.lx[n], s.ly[n], s.lz[n], s.colour[n], s.night[n], white, s.bands[n] > 0 ? s.tilt[n] : 0, s.cap[n], weather.cloud, weather.storm, LAT, LON, weather.sunAt, frame);
        if (groundPart > 0) drawDeck(groundPart);
      } else litDisc(pixels, w, h, s.sx[n], s.sy[n], r, s.lx[n], s.ly[n], s.lz[n], s.colour[n], s.night[n], twoAt(n));
      // THE BLOOM: its sun's colour along its lit edge (the terrain's own planets have their light from their sun already).
      if (blooming && world === null && r >= 3 && s.system[n] >= 0) sunEdge(pixels, w, h, s.sx[n], s.sy[n], r, s.lx[n], s.ly[n], s.lz[n], sunColour(state.systems[s.system[n]].heat, (state.systems[s.system[n]].heat * 7.3) % 1, s.system[n]));
      if (ringDots) drawRing(pixels, state, n, ring, size, false, close);
    };
    const part = entry === null ? 1 : rippleOf(entry, state.clock);
    if (terraHere) drawPlanet(true);
    else if (part < 1 && entry !== null) rippleDraw(pixels, w, h, s.sx[n], s.sy[n], r * (ring >= 0 ? 2.3 : 1.15) + 3, part, (entry.from >= 1) === (level >= 1) ? null : () => drawPlanet(entry.from >= 1), () => drawPlanet(level >= 1));
    else drawPlanet(level >= 1);
    // Its storms' rings, over it and under its air and whatever is nearer (OMEGA's galaxies only: STARFIELDPLUS is frozen).
    if (state.features.omega && mine && frame !== undefined && (level >= 1 || terraHere)) stormRings(state.storms, state.weather, pixels, w, h, white, { cx: s.sx[n], cy: s.sy[n], r, cap: s.cap[n], frame, lx: s.lx[n], ly: s.ly[n], lz: s.lz[n], globe: (state.features.terrain || TERRAIN.on) && s.bands[n] === 0 && terrainWorld(state.terrain, state.systems, s.system[n], (s.which[n] - 1) % 16) !== null, camera: terraHere && terrainNow !== null ? terrainNow.basis : null, fovHalf: Math.atan(h / 2 / focal), aim: state.aim, solids: env?.solids ?? [] });
    if (terrainNow !== null && s.kind[n] === 1 && s.system[n] === visiting && r >= 0.25 && r < 3) neighbourStar(pixels, w, h, s.sx[n], s.sy[n], r, mix(s.colour[n], white, 0.35), white);
    // INTO THE AIR (DESCENT push 4): under SKYLINE, the sky over the followed planet's horizon fills with its air (over what
    // is farther, drawn already; under what is nearer, drawn after). Its bands are a rung, picked by where the zoom is going,
    // so a new band ripples in from the horizon.
    if (AIR.on && mine && s.kind[n] === 1 && s.air[n] > 0 && !terraHere) {
      const d = descentOf(followedAway);
      if (d > 0) {
        const going = descentOf(1 + (followedAway - 1) / ah);
        const sky = rungOf(state.rungs, -1 - s.which[n], state.clock, still, (was) => AIR_RUNGS.reduce((count, edge, i) => (over(was < 0 ? null : was > i, going, edge) ? i + 1 : count), 0));
        const drawSky = () => airSky(pixels, w, h, s.sx[n], s.sy[n], r, d, sky.rung, s.colour[n], s.air[n], dayOf(s.lz[n]), black, white);
        const skyPart = rippleOf(sky, state.clock);
        if (skyPart < 1) rippleDraw(pixels, w, h, s.sx[n], s.sy[n], r + h * 2, skyPart, null, drawSky);
        else drawSky();
        // THE SKY (DESCENT push 6): lightning in its storms, meteors, and with MAN-MADE on glints, contrails and missile
        // trails, over the sky bands. The storms and the wind are its own climate's.
        if (SKY.on) {
          const planet = (s.which[n] - 1) % 16;
          const climate = WEATHER.on && s.system[n] >= 0 ? weatherOf(state, s.system[n], planet) : null;
          const ground = climate === null ? null : { lx: s.lx[n], ly: s.ly[n], lz: s.lz[n], tilt: s.bands[n] > 0 ? s.tilt[n] : 0, grid: state.features.omega ? stormAir(state.storms, climate) : climate };
          skyLights(pixels, w, h, s.sx[n], s.sy[n], r, d, s.air[n], dayOf(s.lz[n]), airClock(state), Math.max(0, s.system[n]) * 16 + planet + 1, values.manmade === true, ground, white, state.features.skySound ? state.heard : undefined);
          if (state.features.skySound) takeHeard(state);
        }
      }
    }
    // A ringed giant's ring across the sky, over its air (or the day would hide it).
    if (low !== null && ring >= 0 && groundPart > 0) ringNear(pixels, w, h, s.sx[n], s.sy[n], r, groundPart, low);
    // SKY SOUND under TERRAIN's camera (OMEGA's `features.skySound` only): down in the air the terrain view is the sky, so
    // nothing of the air sky is drawn over it, but its wind, storm and lightning are heard as they would be, as far down as
    // the terrain camera is.
    if (terraHere && state.features.skySound && AIR.on && SKY.on && s.air[n] > 0) {
      const d = descentOf(terrainAway(state) ?? followedAway);
      const planet = (s.which[n] - 1) % 16;
      const climate = WEATHER.on && s.system[n] >= 0 ? weatherOf(state, s.system[n], planet) : null;
      const ground = climate === null ? null : { lx: s.lx[n], ly: s.ly[n], lz: s.lz[n], tilt: s.bands[n] > 0 ? s.tilt[n] : 0, grid: state.features.omega ? stormAir(state.storms, climate) : climate };
      skyHear(pixels, w, h, s.sx[n], s.sy[n], r, d, s.air[n], dayOf(s.lz[n]), airClock(state), Math.max(0, s.system[n]) * 16 + planet + 1, values.manmade === true, ground, white, state.heard);
      takeHeard(state);
    }
  }
  // Holes with nothing in front of them: bent over everything drawn (not the sparks, flashes and dust close by).
  for (; lensNext < lensOrder.length; lensNext += 1) {
    const k = lensOrder[lensNext];
    dotsTo(lensDepth[k]);
    bendAt(k);
  }
  dotsTo(-Infinity);
  glintsTo(-Infinity);
  handedTo(-Infinity);
  for (let k = 0; k < backAt.length; k += 1) if (pixels[backAt[k]] === 0) pixels[backAt[k]] = backCol[k];
  if (sb.touched) {
    drawSparks(state, pixels, gcam, (tone) => (chosen === 'sky' ? dye(palette, SUN_HEAT[Math.floor(tone * SUN_HEAT.length) % SUN_HEAT.length]) : fromSet(tone)));
    drawFlashes(state, pixels, (heat) => sunColour(heat, heat), white);
  }
  // AFTERGLOW before the near dust: the dust already draws its own speed streaks, and glowing those turned a RUSH into a web
  // of lines (the first look renders, STARFIELDPLUS-3 step 5), so the dust is drawn over the glow and never kept in it.
  // The far stages' cells are kept out of the glow: a twinkle or a hand-over fading leaves nothing behind (R1201-11).
  if (!Number.isNaN(bracketX)) {
    // NEVER LOST: a small dotted bracket round the sun followed, fading in over the PULL-BACK's first stretch. Its four corners
    // are three dots each, BRACKET cells out; kept with the far stages' cells, so it leaves no AFTERGLOW trail as the view turns.
    const cx = Math.round(bracketX - 0.5);
    const cy = Math.round(bracketY - 0.5);
    const ink = mix(farGround, white, BRACKET_LIGHT * bracket);
    for (const sx of [-1, 1]) {
      for (const sy of [-1, 1]) {
        farCell(farCells, pixels, w, h, cx + sx * BRACKET, cy + sy * BRACKET, ink);
        farCell(farCells, pixels, w, h, cx + sx * (BRACKET - 2), cy + sy * BRACKET, ink);
        farCell(farCells, pixels, w, h, cx + sx * BRACKET, cy + sy * (BRACKET - 2), ink);
      }
    }
  }
  hideFar(farCells, pixels);
  // EYE ADJUSTING (R1201-40 push 4): the picture at the exposure the eye has (the far stages' cells, out just now, left as drawn);
  // it adjusts only while zoomed onto a system.
  // (OMEGA's is smooth and quick; STARFIELDPLUS, frozen, keeps its steps.)
  if (state.features.omega) exposeBy(pixels, eyeEase(state.eye, lightOfScreen(pixels, w, h), state.clock, still, EYE_GAP, state.visit !== null));
  else expose(pixels, eyeStep(state.eye, lightOfScreen(pixels, w, h), state.clock, still, EYE_GAP, state.visit !== null));
  keepGlow(state, values, pixels, airy);
  showFar(farCells, pixels);
  drawDust(state, values, pixels, palette, trail, count, (k) => sunColour(state.systems[k].heat, (state.systems[k].heat * 7.3) % 1, k));
  // THE BLOOM, on what is still empty sky (and as light on its faintest dots): never on a planet, a moon or a hole, and AFTERGLOW
  // never keeps it.
  if (blooming) {
    bloomKeepNone(h);
    // (A planet's or a moon's dot, however small, keeps its own colour: the glow lights only the sky and the faint stars, never a world: Luke, 2026-12-11, planets changing colour with distance.)
    for (let n = 0; n < drawn; n += 1) if (s.kind[n] !== 0 && !notInFront(n) && (s.rad[n] >= 1.5 || s.kind[n] <= 2)) bloomKeep(w, h, s.sx[n], s.sy[n], s.kind[n] >= 3 ? s.rad[n] * 1.06 + 1 : Math.max(0.8, s.rad[n]));
    for (let n = 0; n < BLOOM_DOTS.length; n += 2) bloomKeep(w, h, BLOOM_DOTS[n] + 0.5, BLOOM_DOTS[n + 1] + 0.5, 0.8);
    bloomDraw(pixels, w, h, farGround, airy, terrainNow === null);
  }
  state.systemsInView = systemsInView;
  state.bodiesInView = bodiesInView;
  if (holed && !still) careAfter(state.care, CARE.now() - from);
  if (!still) stepGovernor(state.gov, CARE.now() - from, 1 / 60, groundNear, groundMs);
}

/**
 * AFTERGLOW (STARFIELDPLUS-3 step 5): the half-life of the glow, in seconds; 0: no glow at all. 10 (the default since R1201-31):
 * 0.04 s, a bright tail about 0.07 s; 30: 0.36 s, so a bright planet's tail glows on for about 0.6 s and a faint star's for
 * 0.2 s; 50: 1 s; 100: 4 s, a long exposure (a bright tail 6 s).
 */
export function afterglowHalf(values: Values): number {
  const part = num(values, 'afterglow') / 100;
  return part > 0 ? 4 * part * part : 0;
}

/**
 * A gap longer than this between two drawings drops the glow instead of fading it: the tab asleep, and the still sky under
 * reduced motion, whose every frame comes `stillSteps` (30, half a second) after the last, so it never glows. Running, the
 * thread draws after at most three steps (0.05 s).
 */
export const GLOW_GAP = 0.25;
/** EYE ADJUSTING: a gap longer than this between two drawings (the tab asleep, the still sky) starts the eye afresh. */
const EYE_GAP = 0.5;
/**
 * Each colour fades toward this far below black and stops at black, as a phosphor's light does: a faint dot is gone in about a
 * third of the time a bright one takes, so the faint galaxy band does not smear into dashes while a planet leaves its tail.
 */
export const GLOW_SINK = 128;

/**
 * One drawing with an earlier one's glow laid under it: for every dot and colour the brighter of what is drawn now and the
 * earlier drawing (`from`) faded by `fade` (0 to 1: 0.5 after one half-life) toward GLOW_SINK below black, written to `into`
 * (which may be `from`). Drawings are kept three colours a dot in fractions (whole steps would make a glow drawn often fade
 * faster than one drawn seldom); the fade is the same however the time is cut into drawings. Behind everything is black (0),
 * so the glow fades toward the page behind; a dot faded to black in every colour is bare again (0, the theme's ground shows).
 */
export function layGlow(from: Float32Array, into: Float32Array, pixels: Uint32Array, fade: number): void {
  // (x + GLOW_SINK) * fade - GLOW_SINK, as x * fade + below; the loop runs over every dot of the sky, so it reads each kept
  // colour once and packs the dot itself (the same numbers as pixel() and Math.round for these, which are never below 0).
  const below = GLOW_SINK * fade - GLOW_SINK;
  const count = pixels.length;
  for (let i = 0, j = 0; i < count; i += 1, j += 3) {
    const now = pixels[i];
    const fr = from[j];
    const fg = from[j + 1];
    const fb = from[j + 2];
    const nr = now & 255;
    const ng = (now >>> 8) & 255;
    const nb = (now >>> 16) & 255;
    if (now === 0 ? fr === 0 && fg === 0 && fb === 0 : fr <= nr && fg <= ng && fb <= nb) {
      // Nothing kept here is brighter than the drawing, and a fade only dims: the drawing as it is (bare, or most of a
      // lit sky).
      into[j] = nr;
      into[j + 1] = ng;
      into[j + 2] = nb;
      continue;
    }
    let r = fr * fade + below;
    let g = fg * fade + below;
    let b = fb * fade + below;
    if (r < 0) r = 0;
    if (g < 0) g = 0;
    if (b < 0) b = 0;
    if (now !== 0) {
      if (nr > r) r = nr;
      if (ng > g) g = ng;
      if (nb > b) b = nb;
    } else if (r < 0.5 && g < 0.5 && b < 0.5) {
      into[j] = 0;
      into[j + 1] = 0;
      into[j + 2] = 0;
      continue;
    }
    into[j] = r;
    into[j + 1] = g;
    into[j + 2] = b;
    pixels[i] = ((255 << 24) | ((b + 0.5) << 16) | ((g + 0.5) << 8) | (r + 0.5)) >>> 0;
  }
}

/**
 * OMEGA's glow: the same (`layGlow`), each dot's three colours kept in one number, in quarter steps (a third of the memory to
 * go through: at the heart of a galaxy the glow cost more than anything drawn there). `turn` (0 to 1, another each drawing) is
 * where the quarters are cut, so that a slow fade is neither quicker nor slower for being counted in them.
 */
export function layPacked(from: Uint32Array, into: Uint32Array, pixels: Uint32Array, fade: number, turn: number): void {
  for (let v = 0; v < 1024; v += 1) faded[v] = Math.max(0, Math.floor(4 * ((v / 4 + GLOW_SINK) * fade - GLOW_SINK) + turn));
  const count = pixels.length;
  for (let i = 0; i < count; i += 1) {
    const now = pixels[i];
    const kept = from[i];
    if (kept === 0) {
      into[i] = ((now & 0xff) << 2) | ((now & 0xff00) << 4) | ((now & 0xff0000) << 6);
      continue;
    }
    let r = faded[kept & 1023];
    let g = faded[(kept >>> 10) & 1023];
    let b = faded[kept >>> 20];
    if (now !== 0) {
      const nr = (now & 0xff) << 2;
      const ng = (now & 0xff00) >>> 6;
      const nb = (now & 0xff0000) >>> 14;
      if (r <= nr && g <= ng && b <= nb) {
        into[i] = nr | (ng << 10) | (nb << 20);
        continue;
      }
      if (nr > r) r = nr;
      if (ng > g) g = ng;
      if (nb > b) b = nb;
    } else if (r < 2 && g < 2 && b < 2) {
      into[i] = 0;
      continue;
    }
    into[i] = r | (g << 10) | (b << 20);
    pixels[i] = (0xff000000 | (((b + 2) >> 2) << 16) | (((g + 2) >> 2) << 8) | ((r + 2) >> 2)) >>> 0;
  }
}
const faded = new Uint16Array(1024);

/** A drawing as OMEGA's glow keeps it. */
export function packedOf(pixels: Uint32Array): Uint32Array {
  const kept = new Uint32Array(pixels.length);
  for (let i = 0; i < pixels.length; i += 1) kept[i] = ((pixels[i] & 0xff) << 2) | ((pixels[i] & 0xff00) << 4) | ((pixels[i] & 0xff0000) << 6);
  return kept;
}

/** A drawing as the glow keeps it: three colours a dot. */
export function glowOf(pixels: Uint32Array): Float32Array {
  const kept = new Float32Array(pixels.length * 3);
  for (let i = 0, j = 0; i < pixels.length; i += 1, j += 3) {
    const p = pixels[i];
    kept[j] = p & 255;
    kept[j + 1] = (p >>> 8) & 255;
    kept[j + 2] = (p >>> 16) & 255;
  }
  return kept;
}

/**
 * AFTERGLOW after a drawing: lays under it the drawing of the last earlier instant, dimmed by the time passed on the engine's
 * own clock, so a slow machine's glow lasts as long. A drawing again of the same instant (a knob moved while the sky rests, a
 * screen that draws faster than the steps) is laid on that same earlier drawing, never on itself, so a knob turned down shows
 * at once and nothing piles up.
 */
function keepGlow(state: StarState, values: Values, pixels: Uint32Array, part: number): void {
  const half = afterglowHalf(values) * part;
  if (half <= 0) {
    // AFTERGLOW 0 (or down by the ground): the drawing as it is, nothing kept (turned up again, it starts afresh).
    state.glow = null;
    state.glowBase = null;
    return;
  }
  const packed = state.features.omega;
  const size = packed ? pixels.length : pixels.length * 3;
  const keep = packed ? packedOf : glowOf;
  const gap = state.clock - state.glowAt;
  // None kept yet, a new size of sky, or a long gap (the tab asleep): this drawing starts the glow.
  if (state.glow === null || state.glow.length !== size || gap < 0 || gap > GLOW_GAP) {
    state.glow = keep(pixels);
    state.glowAt = state.clock;
    state.glowBase = null;
    return;
  }
  if (gap > 0) {
    // A new instant: the drawing kept so far is what this one is laid on (its buffer reused for the new one).
    const into = state.glowBase ?? (packed ? new Uint32Array(size) : new Float32Array(size));
    state.glowBase = state.glow;
    state.glowBaseAt = state.glowAt;
    state.glow = into;
    state.glowAt = state.clock;
  } else if (state.glowBase === null) {
    // The first instant drawn again: nothing earlier to lay under it.
    state.glow = keep(pixels);
    return;
  }
  const fade = 0.5 ** ((state.clock - state.glowBaseAt) / half);
  if (packed) layPacked(state.glowBase as Uint32Array, state.glow as Uint32Array, pixels, fade, (state.clock * 37.0820393) % 1);
  else layGlow(state.glowBase as Float32Array, state.glow as Float32Array, pixels, fade);
}

/** A planet's ring, dotted, in the plane of its orbit: the half behind it (`behind`) before the planet, the half in front after. */
function drawRing(pixels: Uint32Array, state: StarState, n: number, p: number, size: number, behind: boolean, close: boolean): void {
  const { w, h, camera } = state;
  const s = scratch;
  const planet = state.systems[s.system[n]].planets[p];
  // TURNS (T3): round its middle, square to its axis (turns.ts).
  const round = equatorOf(state.systems, s.system[n], p) ?? planet;
  // Close up (closeup.ts) a ring is three, a gap between them, the middle one the brightest.
  for (let band = close ? 0 : 1; band < (close ? 3 : 2); band += 1) {
    const reach = planet.radius * size * (close ? 1.55 + band * 0.32 : 2.1);
    const dots = Math.max(12, Math.min(close ? 220 : 90, Math.round(s.rad[n] * (close ? 6 + band * 3 : 9))));
    const colour = mix(pixel(0, 0, 0), s.colour[n], close ? (band === 1 ? 0.75 : 0.45) : 0.55);
    for (let d = 0; d < dots; d += 1) {
      const turn = (d / dots) * Math.PI * 2;
      const c = Math.cos(turn) * reach;
      const sn = Math.sin(turn) * reach;
      project(camera, s.wx[n] + round.px * c + round.qx * sn, s.wy[n] + round.py * c + round.qy * sn, s.wz[n] + round.pz * c + round.qz * sn, w, h, where);
      if (where.depth < NEAR_PLANE || (where.depth > s.depth[n]) !== behind) continue;
      const x = Math.floor(where.sx);
      const y = Math.floor(where.sy);
      if (x >= 0 && x < w && y >= 0 && y < h) pixels[y * w + x] = colour;
    }
  }
}

/**
 * A black hole: a disc of true black with a thin bright edge, and round it a flat dotted ring of hot matter turning, brighter on
 * the side coming toward you; the far half of the ring behind the disc, the near half in front.
 */
function holeDisc(pixels: Uint32Array, w: number, h: number, cx: number, cy: number, r: number, turn: number, colour: number): void {
  const black = pixel(0, 0, 0);
  if (r < 1.2) {
    dot(pixels, w, h, cx - 0.5, cy - 0.5, 1, colour);
    return;
  }
  const rx = r * 2.6;
  const ry = r * 0.7;
  const dots = Math.max(16, Math.min(220, Math.round(rx * 4)));
  const ringDots = (far: boolean) => {
    for (let d = 0; d < dots; d += 1) {
      const a = (d / dots) * Math.PI * 2 + turn;
      if (Math.sin(a) < 0 !== far) continue;
      const x = Math.floor(cx + Math.cos(a) * rx);
      const y = Math.floor(cy + Math.sin(a) * ry);
      if (x >= 0 && x < w && y >= 0 && y < h) pixels[y * w + x] = mix(black, colour, 0.45 + 0.55 * (0.5 + 0.5 * Math.cos(a)));
    }
  };
  ringDots(true);
  const edge = (r + 1) * (r + 1);
  const x0 = Math.max(0, Math.floor(cx - r - 1));
  const x1 = Math.min(w - 1, Math.ceil(cx + r + 1));
  const y0 = Math.max(0, Math.floor(cy - r - 1));
  const y1 = Math.min(h - 1, Math.ceil(cy + r + 1));
  for (let y = y0; y <= y1; y += 1) {
    const dy = y + 0.5 - cy;
    for (let x = x0; x <= x1; x += 1) {
      const dx = x + 0.5 - cx;
      const d2 = dx * dx + dy * dy;
      if (d2 <= r * r) pixels[y * w + x] = black;
      else if (d2 <= edge) pixels[y * w + x] = colour;
    }
  }
  ringDots(false);
}

/** The sparks of what blew apart or was swallowed: dots flying out, fading as they go. */
function drawSparks(state: StarState, pixels: Uint32Array, gcam: Camera, colourOf: (tone: number) => number): void {
  const { w, h, camera, ruler } = state;
  // (TRUE BODIES: in a system's own ruler, one near its sun among its worlds as they are drawn; the rest by the galaxy's camera, as the galaxy is.)
  const sun = ruler.of >= 0 && ruler.g !== 1 ? { ...rulerAt(state, ruler.of) } : null;
  const near = sun === null ? 0 : state.systems[ruler.of].reach * LOOSE_OUT + 2;
  const black = pixel(0, 0, 0);
  const s = state.sb.sparks;
  for (let n = 0; n < MOST_SPARKS; n += 1) {
    const i = n * 8;
    const life = s[i + 6];
    if (life <= 0) continue;
    const own = sun !== null && Math.hypot(s[i] - sun.x, s[i + 1] - sun.y, s[i + 2] - sun.z) < near;
    if (own) inFrameDrawn(state, s[i], s[i + 1], s[i + 2], ruler.of, at);
    else seenAt(state, s[i], s[i + 1], s[i + 2], at);
    project(own ? camera : gcam, at.x, at.y, at.z, w, h, where);
    if (where.depth < NEAR_PLANE || where.sx < 0 || where.sx >= w || where.sy < 0 || where.sy >= h) continue;
    pixels[Math.floor(where.sy) * w + Math.floor(where.sx)] = mix(black, colourOf(s[i + 7]), Math.min(1, life / 1.5) * 0.95);
  }
}

/** A dotted ring round a place on the screen. */
function dottedRing(pixels: Uint32Array, w: number, h: number, cx: number, cy: number, r: number, colour: number): void {
  const dots = Math.max(12, Math.min(400, Math.round(r * 3.1)));
  for (let d = 0; d < dots; d += 1) {
    const a = (d / dots) * Math.PI * 2;
    const x = Math.floor(cx + Math.cos(a) * r);
    const y = Math.floor(cy + Math.sin(a) * r);
    if (x >= 0 && x < w && y >= 0 && y < h) pixels[y * w + x] = colour;
  }
}

/** How much wider a flash is drawn in a system's own ruler: its gear for one on that sun and as wide as its system (a nova), 1 for any other. */
function flashWide(state: StarState, f: Vec & { size: number }): number {
  const k = state.ruler.of;
  const [system, off] = [state.systems[k], state.sb.off];
  if (f.size < system.reach || Math.hypot(f.x - system.x - off[k * 3], f.y - system.y - off[k * 3 + 1], f.z - system.z - off[k * 3 + 2]) > system.radius * 2) return 1;
  return sunIn(state) === 1 ? 1 : gearOfSystem(state, k, sunIn(state));
}

/** Flashes (a ring growing and fading, white at its heart for a moment) and the gravity well (rings drawn in toward the hand). */
function drawFlashes(state: StarState, pixels: Uint32Array, colourOf: (heat: number) => number, white: number): void {
  const { w, h, camera, sb } = state;
  const black = pixel(0, 0, 0);
  const own = state.ruler.of >= 0 && state.ruler.g !== 1;
  for (const f of sb.flashes) {
    // (TRUE BODIES: where the bodies that met are drawn.)
    if (own) seenPlace(state, f, at);
    else seenAt(state, f.x, f.y, f.z, at);
    project(camera, at.x, at.y, at.z, w, h, where);
    if (where.depth < NEAR_PLANE) continue;
    const k = f.age / 1.6;
    // (A sun's own flash, as wide as its system, goes as wide as its orbits are drawn.)
    const wide = own ? flashWide(state, f) : 1;
    const r = (f.size * wide * (0.1 + 0.9 * Math.sqrt(k)) * camera.focal) / where.depth;
    if (r > w + h) continue;
    if (f.age < 0.15) {
      const core = Math.min(120, r * 0.6);
      const glow = mix(black, white, 1 - f.age / 0.15);
      for (let y = Math.max(0, Math.floor(where.sy - core)); y <= Math.min(h - 1, Math.ceil(where.sy + core)); y += 1) {
        for (let x = Math.max(0, Math.floor(where.sx - core)); x <= Math.min(w - 1, Math.ceil(where.sx + core)); x += 1) {
          if ((x - where.sx) ** 2 + (y - where.sy) ** 2 <= core * core) pixels[y * w + x] = glow;
        }
      }
    }
    dottedRing(pixels, w, h, where.sx, where.sy, r, mix(black, colourOf(f.heat), (1 - k) * 0.9));
  }
  if (sb.well !== null) {
    if (own) seenPlace(state, sb.well, at);
    else seenAt(state, sb.well.x, sb.well.y, sb.well.z, at);
    project(camera, at.x, at.y, at.z, w, h, where);
    if (where.depth < NEAR_PLANE) return;
    for (let ring = 0; ring < 3; ring += 1) {
      const phase = (state.clock * 0.7 + ring / 3) % 1;
      dottedRing(pixels, w, h, where.sx, where.sy, (9 * (1 - phase) * camera.focal) / where.depth, mix(black, white, 0.15 + 0.5 * phase));
    }
  }
}

/**
 * Nebulae: great faint clouds of colour among the systems, drawn as a sparse ordered dither every other cell (so even one that
 * fills the screen costs a quarter of the screen), thickest in the middle. NEBULAE sets how thick.
 */
const NEBULA_DYES: readonly DyeName[] = ['orchid', 'light-blue', 'brilliant-pink', 'mint', 'salmon', 'royal-blue'];
type Nebula = { x: number; y: number; z: number; r: number; dye: DyeName; tone: number };
const NEBULAE: readonly Nebula[] = (() => {
  const random = seeded(4242);
  return Array.from({ length: 9 }, () => {
    const turn = random() * Math.PI * 2;
    const out = 120 + random() * 320;
    return { x: out * Math.cos(turn), y: (random() - 0.5) * 120, z: out * Math.sin(turn), r: 90 + random() * 110, dye: NEBULA_DYES[Math.floor(random() * NEBULA_DYES.length)], tone: random() };
  });
})();

const SHADES = 64;
const shades = new Uint32Array(SHADES);

function drawNebulae(state: StarState, values: Values, pixels: Uint32Array, palette: Palette, rush: boolean): void {
  // (OMEGA's galaxies, in RUSH: as thick as the gas the place has left, the knob's old 60 at the most: no knob there, LIVING SKY.)
  const thick = state.portrait?.clouds !== undefined ? 0.6 * shareOf(values, 'gasShare') : num(values, 'nebulae') / 100;
  if (thick <= 0) return;
  const { w, h, camera } = state;
  const black = pixel(0, 0, 0);
  // (MIX: nebulae as RAINBOW has them.)
  const chosen = values.colours === 'mix' ? 'rainbow' : (values.colours as string);
  // As wide apart and as big as the galaxy is (its `span`; RUSH's cosmos has none).
  const span = rush ? 1 : state.span;
  if (grand.on) {
    bentNebulae(state, pixels, palette, thick, chosen);
    return;
  }
  for (const cloud of NEBULAE) {
    const cloudR = cloud.r * span;
    const cx = rush ? camera.x + wrap(cloud.x - camera.x, REPEAT) : cloud.x * span;
    const cy = rush ? camera.y + wrap(cloud.y - camera.y, REPEAT_UP) : cloud.y * span;
    const cz = rush ? camera.z + wrap(cloud.z - camera.z, REPEAT) : cloud.z * span;
    project(camera, cx, cy, cz, w, h, where);
    // Close enough to be inside it: it is drawn as if a little way in front, filling the view thinly.
    const depth = Math.max(where.depth, cloudR * 0.6);
    if (where.depth < -cloudR) continue;
    const sx = where.depth < NEAR_PLANE ? w / 2 : where.sx;
    const sy = where.depth < NEAR_PLANE ? h / 2 : where.sy;
    const r = (cloudR * camera.focal) / depth;
    if (r < 4 || sx < -r || sx > w + r || sy < -r || sy > h + r) continue;
    const base = chosen === 'sky' || chosen === 'dyes' ? dye(palette, cloud.dye) : chosen === 'rainbow' ? wheel(cloud.tone) : dye(palette, chosen === 'warm' ? 'tangerine' : 'white');
    // Fainter far off and up close, so it neither pops in nor smothers.
    const near = Math.min(1, Math.max(0, 1 - (where.depth - 500 * span) / (600 * span))) * Math.min(1, where.depth / cloudR + 0.4);
    const strength = thick * near;
    if (strength <= 0.02) continue;
    // Its shades worked out once (in 64 steps, finer than the eye sees through the dither), not mixed again for every dot.
    for (let s = 0; s < SHADES; s += 1) shades[s] = mix(black, base, 0.1 + ((s + 0.5) / SHADES) * strength * 0.22);
    const y0 = Math.max(0, Math.floor(sy - r)) & ~1;
    const y1 = Math.min(h - 1, Math.ceil(sy + r));
    const rr = r * r;
    for (let y = y0; y <= y1; y += 2) {
      const dy = y - sy;
      // Only the span of this row inside the circle, not the corners of the square round it.
      const half = Math.sqrt(Math.max(0, rr - dy * dy));
      const x0 = Math.max(0, Math.floor(sx - half)) & ~1;
      const x1 = Math.min(w - 1, Math.ceil(sx + half));
      const row = y * w;
      const bayerRow = ((y >> 1) & 3) << 2;
      for (let x = x0 + ((y >> 1) & 1); x <= x1; x += 2) {
        const dx = x - sx;
        const d2 = (dx * dx + dy * dy) / rr;
        if (d2 >= 1) continue;
        const fall = (1 - d2) * (1 - d2);
        const i = row + x;
        if (pixels[i] === 0 && fall * strength > BAYER[((x >> 1) & 3) + bayerRow]) pixels[i] = shades[Math.min(SHADES - 1, Math.floor(fall * SHADES))];
      }
    }
  }
}

/** The same clouds, bent round GRAND's hole: each cell by the sky it shows (`skyFrom`), so the bend carries their shapes. */
function bentNebulae(state: StarState, pixels: Uint32Array, palette: Palette, thick: number, chosen: string): void {
  const { w, h, camera, span } = state;
  const black = pixel(0, 0, 0);
  const across = (w + 1) >> 1;
  const down = (h + 1) >> 1;
  for (const cloud of NEBULAE) {
    const r = cloud.r * span;
    const [x, y, z] = [cloud.x * span - camera.x, cloud.y * span - camera.y, cloud.z * span - camera.z];
    const distance = Math.hypot(x, y, z);
    if (distance < 1e-3) continue;
    const near = Math.min(1, Math.max(0, 1 - (distance - 500 * span) / (600 * span))) * Math.min(1, distance / r + 0.4);
    const strength = thick * near;
    if (strength <= 0.02) continue;
    const base = chosen === 'sky' || chosen === 'dyes' ? dye(palette, cloud.dye) : chosen === 'rainbow' ? wheel(cloud.tone) : dye(palette, chosen === 'warm' ? 'tangerine' : 'white');
    for (let s = 0; s < SHADES; s += 1) shades[s] = mix(black, base, 0.1 + ((s + 0.5) / SHADES) * strength * 0.22);
    const [dx, dy, dz] = [x / distance, y / distance, z / distance];
    const t = r / Math.max(distance, r * 0.6);
    const least = 1 / Math.sqrt(1 + t * t);
    const inv = 1 / (t * t);
    for (let gy = 0; gy < down; gy += 1) {
      const row = gy * across;
      const out = gy * 2 * w + (gy & 1);
      const bayerRow = (gy & 3) << 2;
      for (let gx = 0; gx < across; gx += 1) {
        const i = row + gx;
        const c = skyX[i] * dx + skyY[i] * dy + skyZ[i] * dz;
        if (c <= least) continue;
        const d2 = (1 / (c * c) - 1) * inv;
        if (d2 >= 1) continue;
        const fall = d2 > 0 ? (1 - d2) * (1 - d2) : 1;
        if (fall * strength <= BAYER[(gx & 3) + bayerRow]) continue;
        const px = gx * 2 + (gy & 1);
        if (px < w && pixels[out + gx * 2] === 0) pixels[out + gx * 2] = shades[Math.min(SHADES - 1, (fall * SHADES) | 0)];
      }
    }
  }
}

/** A sun behind GRAND's hole: the arc it is drawn out to where it is seen (`sx`, `sy`), and its second picture on the hole's far side. */
function sunArcs(pixels: Uint32Array, w: number, h: number, camera: Camera, x: number, y: number, z: number, sx: number, sy: number, spread: number, colour: number, black: number, lit: number): void {
  if (spread > ARC_FROM) arc(pixels, w, h, sx, sy, spread, mix(black, colour, drawnOut(0.5 * lit, spread)), black);
  const [dx, dy, dz] = [x - camera.x, y - camera.y, z - camera.z];
  const length = Math.hypot(dx, dy, dz);
  const light = twinOf(dx / length, dy / length, dz / length);
  if (light <= 0.05) return;
  const depth = bent.x * camera.fx + bent.y * camera.fy + bent.z * camera.fz;
  if (depth < 0.05) return;
  const tx = w / 2 + ((bent.x * camera.rx + bent.y * camera.ry + bent.z * camera.rz) / depth) * camera.focal;
  const ty = h / 2 - ((bent.x * camera.ux + bent.y * camera.uy + bent.z * camera.uz) / depth) * camera.focal;
  arc(pixels, w, h, tx, ty, bent.spread, mix(black, colour, drawnOut(0.6 * light * lit, bent.spread)), black);
}

/** Past this spread, a star seen through GRAND's bend is drawn out to an arc. */
const ARC_FROM = 1.4;

/** A far star's second picture, on the far side of GRAND's hole. */
function bentTwin(state: StarState, n: number, pixels: Uint32Array, chosen: string, black: number, fromSet: (tone: number) => number): void {
  const { w, h, camera } = state;
  const light = twinOf(state.stars[n * 3], state.stars[n * 3 + 1], state.stars[n * 3 + 2]);
  if (light <= 0.05) return;
  const depth = bent.x * camera.fx + bent.y * camera.fy + bent.z * camera.fz;
  if (depth < 0.05) return;
  const sx = w / 2 + ((bent.x * camera.rx + bent.y * camera.ry + bent.z * camera.rz) / depth) * camera.focal;
  const sy = h / 2 - ((bent.x * camera.ux + bent.y * camera.uy + bent.z * camera.uz) / depth) * camera.focal;
  if (sx < 0 || sx >= w || sy < 0 || sy >= h) return;
  const tone = state.starTone[n];
  const base = chosen === 'sky' ? heatDyes[STAR_HEAT_OF[Math.floor(((tone * 7.31) % 1) * STAR_HEAT_OF.length)]] : fromSet(tone);
  arc(pixels, w, h, sx, sy, bent.spread, mix(black, base, drawnOut(light * (0.2 + 0.5 * ((tone * 13) % 1) ** 2.2), bent.spread)), black);
}

/** Where `streakEnd` puts a streak's far end. */
const streakTo = { x: 0, y: 0 };

/**
 * A dust speck's streak, drawn back along its last step on the screen, `trail` times that step (STARFIELDPLUS-3 step 4): its
 * far end stopped short of the middle of the screen, the point the flight heads for. Nothing coming toward the camera was ever
 * past it, but a speck near the line of flight can move so far between two drawings (more when drawing falls behind the
 * steps) that `trail` of that step ran on through the middle and out the other side. The systems' streaks never do (they are
 * far off), so they keep their own formula.
 */
function streakEnd(sx: number, sy: number, lastX: number, lastY: number, trail: number, w: number, h: number): void {
  let dx = (lastX - sx) * trail;
  let dy = (lastY - sy) * trail;
  const [rx, ry] = [sx - w / 2, sy - h / 2];
  const out = rx * rx + ry * ry;
  // How far the streak goes back toward the middle; kept to nine tenths of the way there.
  const back = dx * rx + dy * ry;
  if (back < 0 && out + back < out * 0.1) {
    const k = (-0.9 * out) / back;
    dx *= k;
    dy *= k;
  }
  streakTo.x = sx + dx;
  streakTo.y = sy + dy;
}

/** DUST LIGHT: the suns near enough the camera to light its dust this frame, at most `LIT_MOST` (which, where, how far, colour). */
const LIT_MOST = 6;
const lit = { k: new Int32Array(LIT_MOST), x: new Float64Array(LIT_MOST), y: new Float64Array(LIT_MOST), z: new Float64Array(LIT_MOST), r: new Float64Array(LIT_MOST), edge: new Float64Array(LIT_MOST), colour: new Uint32Array(LIT_MOST), count: 0 };
const litAt: Vec = { x: 0, y: 0, z: 0 };

/**
 * The near dust: specks in a box round the camera that fly past as it moves, streaking back along their way the faster it
 * goes (as long as WARP says). Only in RUSH and while drifting fast enough to show; DUST sets how many. DUST LIGHT (step 4):
 * a speck near a sun takes its colour, more the nearer; 0 leaves every speck white.
 */
function drawDust(state: StarState, values: Values, pixels: Uint32Array, palette: Palette, trail: number, systems: number, sunColourOf: (k: number) => number): void {
  const { w, h, camera } = state;
  const count = Math.round((num(values, 'dust') / 100) * MOST_DUST);
  const moving = Math.abs(state.velocity);
  if (count === 0 || moving < 1) {
    state.dustX.fill(Number.NaN);
    return;
  }
  const black = pixel(0, 0, 0);
  const white = dye(palette, 'white');
  const half = DUST_BOX / 2;
  // The suns whose light reaches into the dust's box: how far a sun lights is a part of its reach, more with DUST LIGHT.
  const light = num(values, 'dustlight') / 100;
  lit.count = 0;
  if (light > 0) {
    for (let k = 0; k < systems; k += 1) {
      const how = state.sb.how[k];
      if (how === GONE || how === DWARF) continue;
      const r = state.systems[k].reach * DUST_LIGHT_REACH * light;
      middleOf(state, k, state.rushing, litAt);
      // (G1: in a system's ruler another sun is that many times as far from the followed one, where the camera's numbers are.)
      if (state.ruler.of >= 0 && k !== state.ruler.of) {
        const f = rulerAt(state, state.ruler.of);
        [litAt.x, litAt.y, litAt.z] = [f.x + (litAt.x - f.x) * state.ruler.g, f.y + (litAt.y - f.y) * state.ruler.g, f.z + (litAt.z - f.z) * state.ruler.g];
      }
      // How far the camera is from the edge of its light (less than nothing: inside it).
      const edge = Math.hypot(litAt.x - camera.x, litAt.y - camera.y, litAt.z - camera.z) - r;
      if (edge > half * 1.8) continue;
      // When the list is full, the sun whose light reaches least far in gives its place to a nearer one (review finding:
      // kept in order of number, the sun being passed was left out in about a quarter of a rush at DUST LIGHT 100).
      let n = lit.count;
      if (n === LIT_MOST) {
        n = 0;
        for (let m = 1; m < LIT_MOST; m += 1) if (lit.edge[m] > lit.edge[n]) n = m;
        if (edge >= lit.edge[n]) continue;
      } else lit.count += 1;
      [lit.k[n], lit.x[n], lit.y[n], lit.z[n], lit.r[n], lit.edge[n], lit.colour[n]] = [k, litAt.x, litAt.y, litAt.z, r, edge, sunColourOf(k)];
    }
  }
  const strength = Math.min(1, light * 1.6);
  // Specks show as the speed builds: barely while drifting, bright in a rush.
  const shown = Math.min(1, moving / 40);
  const jumped = Math.hypot(camera.x - state.lastCamera.x, camera.y - state.lastCamera.y, camera.z - state.lastCamera.z) > half;
  for (let n = 0; n < count; n += 1) {
    const rx = wrap(state.dust[n * 3] - camera.x, DUST_BOX);
    const ry = wrap(state.dust[n * 3 + 1] - camera.y, DUST_BOX);
    const rz = wrap(state.dust[n * 3 + 2] - camera.z, DUST_BOX);
    // Where it was relative to the camera a step ago: if that wrapped to the other side of the box, it has just come round.
    const ox = wrap(state.dust[n * 3] - state.lastCamera.x, DUST_BOX);
    const oy = wrap(state.dust[n * 3 + 1] - state.lastCamera.y, DUST_BOX);
    const oz = wrap(state.dust[n * 3 + 2] - state.lastCamera.z, DUST_BOX);
    const cameBack = jumped || Math.abs(rx - ox) > half || Math.abs(ry - oy) > half || Math.abs(rz - oz) > half;
    project(camera, camera.x + rx, camera.y + ry, camera.z + rz, w, h, where);
    const [lastX, lastY] = [state.dustX[n], state.dustY[n]];
    if (where.depth < NEAR_PLANE * 2 || where.sx < 0 || where.sx >= w || where.sy < 0 || where.sy >= h) {
      state.dustX[n] = Number.NaN;
      continue;
    }
    state.dustX[n] = where.sx;
    state.dustY[n] = where.sy;
    // Brighter near, gone at the box's edge so none pops in.
    let bright = Math.max(0, 1 - where.depth / half) * shown;
    if (bright <= 0.03) continue;
    // Lit by the nearest sun whose light reaches it: its colour, and a little brighter, the nearer the more.
    let tint = white;
    if (lit.count > 0) {
      const [px, py, pz] = [camera.x + rx, camera.y + ry, camera.z + rz];
      let most = 0;
      for (let m = 0; m < lit.count; m += 1) {
        const near = 1 - Math.hypot(px - lit.x[m], py - lit.y[m], pz - lit.z[m]) / lit.r[m];
        if (near > most) [most, tint] = [near, lit.colour[m]];
      }
      if (most > 0) {
        tint = mix(white, tint, strength * Math.min(1, most * 1.5));
        bright = Math.min(1, bright * (1 + most * strength));
      } else tint = white;
    }
    const colour = mix(black, tint, 0.15 + bright * 0.75);
    if (trail > 0.2 && !cameBack && !Number.isNaN(lastX) && (!state.features.omega || cameFrom(camera, state.lastCamera, camera.x + rx, camera.y + ry, camera.z + rz, w, h, 0, 0))) {
      // (OMEGA: back along the way the camera came, as it faces now, as a sun's streak: the view turning streaks no speck.)
      if (state.features.omega) streakEnd(where.sx, where.sy, came.sx, came.sy, trail, w, h);
      else streakEnd(where.sx, where.sy, lastX, lastY, trail, w, h);
      const [ex, ey] = [streakTo.x, streakTo.y];
      if (Math.abs(ex - where.sx) + Math.abs(ey - where.sy) < (w + h) / 2.5) line(pixels, w, h, where.sx, where.sy, ex, ey, 1, mix(black, colour, 0.55));
    }
    dot(pixels, w, h, where.sx, where.sy, where.depth < half * 0.25 ? 2 : 1, colour);
  }
}

/**
 * SKY SOUND's readings (R1205-18), in the meters the page already gets every half second: the wind and the storm where you
 * are (0 to 100, 0 out of the air), the lightning flashes lit so far (a count: the page rolls thunder for each new one) and
 * how close the last one was (100 nearest). Their ids are what `SkySound.tsx` reads.
 */
export function skySoundMeters(state: StarState): Reading[] {
  const { hear } = state;
  return [
    { id: 'sky-wind', label: 'WIND HERE', value: Math.round(hear.wind * 100), most: 100 },
    { id: 'sky-storm', label: 'STORM HERE', value: Math.round(hear.storm * 100), most: 100 },
    { id: 'sky-flashes', label: 'FLASHES', value: hear.flashes, most: Math.max(10, hear.flashes) },
    { id: 'sky-close', label: 'LAST FLASH NEAR', value: Math.round(hear.close * 100), most: 100 },
  ];
}

/** SPACE SOUND's readings (0 to 100): the three voices where the camera is. Their ids are what `SkySound.tsx` reads. */
export function spaceSoundMeters(state: StarState): Reading[] {
  const { space } = state.hear;
  return [
    { id: 'space-wash', label: 'SPACE WASH', value: Math.round(space.wash * 100), most: 100 },
    { id: 'space-hiss', label: 'SPACE HISS', value: Math.round(space.hiss * 100), most: 100 },
    { id: 'space-shimmer', label: 'SPACE SHIMMER', value: Math.round(space.shimmer * 100), most: 100 },
  ];
}

export const starfieldplusEngine: Engine<StarState> = {
  id: 'starfieldplus',
  cell: (values) => num(values, 'cell'),
  rate: () => 60,
  init: (env) => newStars(env.w, env.h),
  step: stepStars,
  render: renderStars,
  press: pressSky,
  action: actOn,
  meters: (state, values) => [
    // SKY SOUND (R1205-18): only for a state with `features.skySound` (CYCLICAL OMEGA's; STARFIELDPLUS is frozen and has no
    // knob) and while its knob is up, what the page's sound plays from (`app/components/backdrops/SkySound.tsx`).
    ...(state.features.skySound && Number(values.skysound) > 0 ? skySoundMeters(state) : []),
    // SPACE SOUND: the three voices, only while its own knob is up (OMEGA's).
    ...(state.features.skySound && state.features.omega === true && Number(values.spacesound) > 0 ? spaceSoundMeters(state) : []),
    { id: 'systems', label: 'SYSTEMS IN VIEW', value: state.systemsInView, most: MOST_SYSTEMS },
    { id: 'bodies', label: 'PLANETS IN VIEW', value: state.bodiesInView, most: 400 },
    {
      id: 'visit',
      label: state.visit === null ? `FREE FLIGHT, ATLAS ${state.atlasCount}` : `AT ${state.systems[state.visit.system].name}${state.newFind === state.visit.system ? ' (NEW)' : ''}${state.visit.planet >= 0 ? `, PLANET ${state.visit.planet + 1}` : ''}`,
      value: state.visit === null ? state.atlasCount : state.systems[state.visit.system].planets.length,
      most: state.visit === null ? MOST_SYSTEMS : 8,
    },
    { id: 'added', label: 'ADDED', value: state.sb.free.length, most: freeCap(state.sb) },
  ],
  stillSteps: 30,
};
