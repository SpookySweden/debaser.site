/* OMEGA's galaxy, the STATE: everything a sky keeps between frames (`StarState`), a visit to a system (`Visit`), and the few numbers every other piece reads. (Cut from `sim.ts`, 2026-12-22; which file for what: docs/omega-files.md.) */
import type { Values } from '../knobs';
import type { AtlasStore } from './atlas';
import type { Weather } from './climate';
import type { Care } from './grand';
import type { Heard } from './sky';
import type { Ringside } from './giants';
import type { CameraBasis, TerrainCamera, TerrainState } from './terrain';
import type { Portrait } from './portrait';
import type { PlaceLevels } from '../cyclical/placesound';
import type { Moments } from './moments';
import type { Eye, Rungs } from './zoomfx';
import type { Sky } from './starsky';
import type { Governor } from './skydial';
import type { Sky as StormSky, Storms } from './storms';
import type { WorldWay } from './world-way';
import type { Camera, Hole, StarSystem, Vec } from './universe';
import { MOST_FREE_EVER, type Sandbox } from './powers';
import { dayAt, orbitAt } from './world-pace';

export const num = (values: Values, key: string): number => values[key] as number;

/**
 * The far stars are scattered all round the sky, and about one in twelve is in view at a time: FAR STARS counts what you see
 * round you, so each one it asks for is this many round the whole sky (the old screensaver's 200 stars were all in view).
 */
export const ALL_ROUND = 8;
/** How many far stars there can be, all round. */
export const MOST_STARS = 1200 * ALL_ROUND;
/** FAR STARS at this is the sky as the galaxy's field says (LIVING SKY part 3): less, fewer; more, more (until part 9 takes the knob away). */
export const SKY_KNOB_ONE = 360;
/** How long a warp jump lasts, in seconds. */
export const HYPER_SECONDS = 2;
/** Farther than this nothing of the universe is drawn (the far stars are drawn at any distance: they have none). */
export const FAR = 1100;
/** Most things one step can draw: every sun, planet and moon there is, and everything added. */
export const MOST_DRAWN = 3200 + MOST_FREE_EVER;
/** The most planets a visit can pick from (PLANETS goes to 7). */
export const MOST_PICKED = 12;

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
  /** THE DEVICE (`cyclical/device-live.ts`): a system by itself, its galaxy no more: the sky about it is as black as about any star, and what shines in is the map's alone. Unset everywhere else. */
  alone?: true;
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
  halt?: (state: StarState, visit: Visit, values: Values, from?: Visit) => void;
  /** How far out the view is (`p`, 0 to 1), the visit it was worked out for and what it was when that began, the side of the disc it rises on (-1: above), and where the sun followed is. */
  outer: { p: number; from: number; visit: Visit | null; side: number; sun: Vec; slip?: number; /** How much farther out the view still is than what is drawn, on the flight to a far hole (`framing.ts` `viewOut`). */ lag?: number };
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
   * with them; TIME and BACKWARDS move that clock too, R1205-19). All three stay as they begin in STARFIELDPLUS.
   */
  ease: number;
  heldT: number;
  heldClock: number;
  /** OMEGA: what a slow or paused clock of your own (`simRate`) has held back of the air's clock (`airClock`); 0 while there is none. */
  heldAir: number;
  /** OMEGA: the share of its pace the air goes at while a clock of your own holds the sky (0 paused; `cyclical/dive.ts` paceGalaxy), the ground's slowing left out; unset: `simRate`'s. */
  airRate?: number;
  /** OMEGA: how much of its own slow turn the view round a sun or a world has: 1, and softly down to 0 while time is paused (`timeStands`). */
  turns?: number;
  /** The view does not turn by itself at all: somebody waits in it for its first light (`../cyclical/dive.ts` `waitStep`). */
  waits?: boolean;
  /** CLIMATE AND WEATHER (DESCENT push 5, `./climate.ts`): the visited system's climate grids. */
  weather: Weather;
  /** STORMS YOU CAN FOLLOW (R1205-20, `./storms.ts`): the followed planet's, in OMEGA only (none are watched in STARFIELDPLUS). */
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
export const DUST_BOX = 46;
/** In RUSH the cosmos has no end: the universe repeats every this far across, and every `REPEAT_UP` up and down. */
export const REPEAT = 900;
export const REPEAT_UP = 300;
/** The fastest RUSH, in units a second (a system every second or so). */
export const TOP_SPEED = 140;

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
 *
 * `now` (ONE WORLD CLOCK): the world time it begins at, in seconds: its orbits, its days and its weather (`cyclical/world-clock.ts`); nought unless given.
 */
export type StarFeatures = { terrain?: boolean; skySound?: boolean; omega?: boolean };

export type StarWorld = { systems?: StarSystem[]; holes?: Hole[]; atlas?: AtlasStore | null; age?: number; features?: StarFeatures; span?: number; portrait?: Portrait | null; now?: number };

/** Whether the camera flies (RUSH) rather than drifts. */
export const rushMode = (values: Values): boolean => values.mode === 'rush';

/** A number brought within half a span either side of nothing (where a repeating thing is nearest). */
export const wrap = (value: number, span: number): number => value - span * Math.round(value / span);

/** The next system to pass: ahead, in range and in the cone, the nearest to the way the flight goes counting most. */
/** SKY (LIVING SKY part 9): the suns shown are the first `count` (rank order) and any the dial must not hide (`sb.pins`, set by OMEGA's `skyValues`). */
export const sunTop = (state: StarState, count: number): number => Math.min(state.systems.length, Math.max(count, state.sb.pinTop + 1));
export const sunOn = (state: StarState, k: number, count: number): boolean => k < count || state.sb.pins[k] === 1;

/** How fast the warp jump is going: up quickly, then easing off. */
export function warpOf(hyper: number): number {
  if (hyper <= 0) return 0;
  const gone = HYPER_SECONDS - hyper;
  return Math.min(1, gone / 0.35) * Math.min(1, hyper / 0.9);
}

/** MUSIC at its most: how much farther the glow spreads, and how much faster the drift and a rush go, on the loudest passage. */
export const GLOW_SWELL = 0.5;
export const DRIFT_SWELL = 0.6;
export const RUSH_SWELL = 0.25;

/**
 * PAUSE HOLDS THE VIEW TOO (OMEGA, 2026-12-23): whether SANDBOX's clock is paused. Then nothing moves by itself: neither the slow turn round a sun or a
 * world (`step-visit.ts`) nor the slide over the ground (`step-ground.ts`). A hand still turns, rolls and flies as ever.
 */
export const timeStands = (state: StarState): boolean => state.features.omega === true && state.airRate === 0;

/** World time as the days and the weather have it: `clock` (which always goes on), less what was held back or, time run back, taken back. */
export const worldClock = (state: StarState): number => state.clock - state.heldClock;
/**
 * The clock the air goes by (lightning, thunder, meteors, the clouds' own drift and a gas world's storms seen from low down): OMEGA's
 * follows TIME and BACKWARDS, stands with SANDBOX's PAUSE and slows with its REAL TIME, as the weather does, but is never slowed by the
 * ground; STARFIELDPLUS's is the steady one.
 */
export const airClock = (state: StarState): number => (state.features.omega ? state.t + state.heldT - state.heldAir : state.clock);

/**
 * STOPPED IS STOPPED (ONE WORLD CLOCK): the time a galaxy's gas goes by. OMEGA's is world time, at the pace it always had while you watch: paused
 * it stands, run back it goes back. The gas of the sky goes at TIME's pace with the orbits (`gasTime`); what a hole has round it, the galaxy's own
 * wheel and its jets, a second a second with the days (`holeTime`). STARFIELDPLUS keeps the clocks it had.
 */
export const gasTime = (state: StarState): number => (state.features.omega ? simTime(state) : state.t + state.heldT);
export const holeTime = (state: StarState): number => (state.features.omega ? worldClock(state) : state.clock);

/** The viewer's own clock, for what their flight does to the gas: OMEGA's never stands or runs back. */
export const ownTime = (state: StarState): number => (state.features.omega ? state.clock : state.t + state.heldT);

/** How fast a planet turns (radians a second of the world's clock). */
export const PLANET_SPIN = 0.08;

/** R7: where the orbits are in time: `t` (as before) unless the state runs a sim rate of its own, then `simT`. */
export const simTime = (state: StarState): number => (state.simRate === undefined ? state.t : state.simT);

/*
 * ONE TIME (`world-pace.ts`): the two readings of world time that say where things are. A rail (a world, a moon, a second sun, a belt) is asked by `orbitTime`, a world's turning and its
 * weather by `dayTime`; a date, an age, a flight and gas go by `simTime` and `worldClock` themselves. `k`: the sun it is of (`EVERY_SUN`: one reading for a whole galaxy); `ahead`: so many real
 * seconds on. The switch off, and in STARFIELDPLUS: `simTime` and `worldClock` as they are.
 */
export const orbitTime = (state: StarState, k: number, ahead = 0): number => (state.features.omega ? orbitAt(simTime(state) + ahead, k) : simTime(state) + ahead);
export const dayTime = (state: StarState, k: number, ahead = 0): number => (state.features.omega ? dayAt(worldClock(state) + ahead, k) : worldClock(state) + ahead);

/** What a storm's ride reads of the sky (`./storms.ts`). */
export const skyNow = (state: StarState): StormSky => ({ systems: state.systems, weather: state.weather, clock: dayTime(state, state.storms.key >> 4), time: orbitTime(state, state.storms.key >> 4) });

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
  /** INTO A GAS WORLD (`gas/`): how high over the middle of its clouds the camera is, in its radii; under them, less than nothing. */
  under?: number;
  /** ...and near them, what the wheel said in the last few steps, the next to be followed first (`step-visit.ts` easeZoom). */
  heard?: number[];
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
  /** NEAR WAYS: on the way to the planet followed by the wheel, or back out from it (`world-way.ts`). */
  way?: WorldWay;
  /** THE PICKER: on a flight from one of this system's worlds: which, and where the camera stood from it as it set off (`world-way.ts`): the world goes round its sun, and the view sets off along with it. */
  left?: { planet: number; x: number; y: number; z: number };
  /** NEAR WAYS: the pitch the view is coming to in the gulf (a hand's drag ends it). */
  level?: number;
  /** FOLLOW AN EYE WORLD (`flights.ts` keepEye): how fast the view turns and tips to keep up with it now (radians a second). */
  eye?: { turn: number; tip: number };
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
  /** The view changes hands this step (a world's ground lets go of it, a roll out to its sun): it goes on from where it looked, and eases (`road.ts` carryOn). */
  carry?: boolean;
  /** ... and is still turning there. */
  carrying?: boolean;
  /** Stepped out from a planet the road went to: the zoom that was at, from which on `off` is kept (`keptAt`). */
  held?: number;
  twist?: number;
  /** Each pick's own move of that cell, and how far off what was picked was: given back as the view goes out past there again. */
  trail?: { x: number; y: number; away: number }[];
  pick?: { x: number; y: number; at: number };
  /** THE POSTS: what its way down through the disc remembers (`posts.ts`). */
  low?: import('./posts').Low;
};

/**
 * TERRAIN H2-H4 (R1206-09; CYCLICAL OMEGA's galaxies, `features.terrain`): below CAMERA_FROM radii the planet followed is
 * seen through TERRAIN's own camera (`terrain/camera.ts`), not the orbit. `face` is the frame facing the planet at the
 * hand-over (right, up, ahead), held for as long as the camera is: the planet's land is drawn in it, turned by its spin, so
 * the ground under the camera turns with the planet and never slides.
 */
export type TerrainView = {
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
  /** NEAR WAYS: how long its day is with time at its own pace (seconds). */
  day: number;
  /** EVEN WHEEL: rolls out made while there was no way left for them here: the orbit's, once it has the view. */
  over?: number;
};

export type Pose = { x: number; y: number; z: number; yaw: number; pitch: number };
