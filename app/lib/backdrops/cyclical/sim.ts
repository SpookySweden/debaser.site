import { COMPANIONS, DEEP, drawAllCompanions, drawDeepField, placeStand, practiseWeb, readWeb, webOf } from './deepfield';
import { feed, hold, newGovernor, reset, rungOf } from './governor';
import { mayGrow } from './auto-near';
import { dye, mix, pixel, shade, type Engine, type EngineEnv, type Palette, type Reading } from '../engine';
import type { Values } from '../knobs';
import { TORN } from './torn';
import { drawFalls, tornAway, tornInto, tornPlace, tornStep, type Held as TornHeld } from './torn-live';
import { bendRim, bendSky, BIGGEST_DISC, lensReach, seenBent } from '../starfieldplus/lensing';
import { ROLL_PACE } from '../starfieldplus/zoomfx';
import { SHARED, newId, refused } from '../shared-universe/deeds';
import { EVEN_WHEEL, glide, glideEnds, glideSeen } from '../even-wheel';
import { nearWords, placeWords } from './readout';
import { placeCode, PULL_FROM, surroundingsOf } from './surroundings';
import { HOME_HEART, KIND_IDS, PLACE_IDS, SUNS_PER_MASS as SEAT_SUNS_PER_MASS, heartOf, heartWords, patchIndexOf, placesOf, seatHeart } from './places';
import { galaxySeed, HOME_SEED, isHomePatch, patchOf } from './galaxies';
import { HOME } from './home-switch';
import { secondLine, skeletonFor } from './words';
import { visitedSeeds } from './map-marks';
import { bendWebToHoles, type UniverseFrame } from './web-bend';
import { drawStreams } from './stream-look';
import { BLAZING, BUBBLE_LONGEST, bubbleOf, drawBubbles, drawHoleLight, GLARE_REACH, holeLookOf, JET_LONGEST, nextTakeIn, QUIET_LOOK, type HoleInks, type HoleLook } from './hole-look';
import { actAt, heartBornOf, heartShareAt, seedStage, seedSuns, shownSuns, WIDTH, type SeedStage } from './cosmology';
import { heightOf, LIFT, liftsOf, newLifted, openAt, pickDot, placeDots, refocus, webLiftAt, zoomOf, type LiftView } from './lift';
import { burnAt, fateAt, leftAt, newFate, newPlace, stageIntoBuf, stageWord } from './fate';
import { holdsWords } from './way-out';
import { BY_EDGE, centreAt, massFrom } from './drawing-in';
import { nearerAt, slidAt } from './ending';
import { blown, drawGreatDark, inGreatDark } from './ending-draw';
import { BANDED, gatherBand, paintBand, paintRecords } from './ending-band';
import { COMES, drawMass, GREAT, greatDisc } from './mass-draw';
import { mapSpread, seenAt, seenRails, trueRails, type SeenRails } from './drawing-out';
import { discAt, layDiscs, luck, ONE_HOLE } from './one-hole';
import { heldOf, holds, layHeld, ownAt, TILE, type Held } from './one-hole-deep';
import { seeRings } from './ring-inks';
import { behindsOf, bendRound, bodiesAhead, bodyOf, drawBodies, pulseOutward, drawDropped, droppedAt, fallingAt, gatherBehind, addBehind, giveWay, givingWay, glassesInto, layBehinds, shownNow, type Behinds, type HolesAsk } from './one-hole-map';
import { bandAt, blackAt, discOf, dustShown, ENDS, goesOf, goingOf, holeThere, strokeOf, GOING, type Band, type Going, type Stroke } from './rim-look';
import { CYCLE_EPOCH, CYCLE_MINUTES, cycleAt, DISSOLVE_FROM, ease, realNow, STILL_FROM, universeMs, universeTime } from './cycle';
import { distanceShare } from './width-words';
import { foldOn, SHEET, wayOn } from './sheet';
import { advance, CYCLICAL_SEED, gentleFrom, H, hash, LATTICES, lifePatchOf, makeCycle, newState, patchRailsOf, stateAt, TAU_REF, W, type Cycle, type Detail, type HolePlaces, type RailState } from './rails';
import { AFTER, glowAt, SETTLE, waveRun, waveStrength } from './momentum';
import { keptOf, meetingsOf, meetingsSoon, meetingWords, thinOf, type Meeting } from './great';
import { blueAt, lastBlueOf, makeLastBlue, type LastBlue } from './last-blue';
import { behindLight, DARK, drawEnding, drawRise, drawUnseen, ENDING, keepBare, riseOf, shownScale as scaleAt, type Rise, type Round, type Thing } from './darkmatter';
import { drawBent } from './darkweb';
import { CALM, gliding, readSandboxAction, simNow, speedNow, type Sandbox } from './sandbox';
import { DWARFS, dwarfInk, dwarfsOf, type Dwarfs } from './dwarfs';
import { grainsFor, LIES, lightAt, lightOf, ONE_LIGHT } from './one-light';
import { dwarfSwarm, GIANT, giantOf, giantSwarm, readyGiants, swarmAt, type Swarm } from './giants';
import { formInto, meetingsOfPatch } from './form';
import { heartAt } from './heart-life';
import { lieOfStep, lieStep } from './lie';
import { codeOf, leansTo, newForm, thickOf, QUIET_HEART, type Form, type HeartLife } from './form-look';
import { GALAXIES_LIVE } from './galaxies-switch';
import { lookOf, makeCache, stampable, stampAt, STAMPS, type Stamp } from './stamps';
import { SEEING, galaxyInk, looking } from '../seeing/looking';
import { SOUP, webShows } from './soup';
import { weighLight, weighSmall, weighWeb } from '../seeing/weigh-web';
import { burstInk, drawPairs, besideRide, inMeeting, lensFor, lensOf, markUnder, markWords, MEET, oneWith, oneWithAt, pairCam, pairJobs, pairLift, pairPlace, pairsAt, pairsInto, rideArm, rideEnd, riding, rideRoll, rideStep, rideTake, skyBehind } from './pair-map';
import { clickedTo, forgetGo, GO, goHeld, goOf, goPress, goRelease, pressedDot, stopGo } from './click-go';

export { DISC, discOf } from './rim-look';
/**
 * CYCLICAL OMEGA's picture (SPEC-starfield-2.md, push 2): the rails (`./rails.ts`) moved on by the real clock and drawn. The
 * goo (the dark matter, his "cosmic information goo") as faint dithered density per cell; the matter as dots whose colour is
 * what it has left and whose brightness is how hard it burns now (his "Both"); the black holes as black discs, the biggest
 * bending the dots behind them (STARFIELDPLUS's lens, reused, `../starfieldplus/lensing.ts`). Dots, density and light only:
 * nothing is a picture of anything (the art rule).
 *
 * The universe is one periodic sheet, W by H; the screen shows it filled edge to edge ("cover"), cropped the long way.
 */

/**
 * The clock the picture reads (the checks pin it; the page and its thread read the real one). `now` is the REAL clock: SANDBOX's
 * own time is laid over it (`./sandbox.ts`), and the realm's pulse stays on it whatever SANDBOX does. `perf`: what AUTO's ladder
 * times a frame with.
 */
export const CYCLICAL_CLOCK = { now: (): number => universeMs(CYCLICAL_CLOCK.real()), perf: (): number => performance.now(), /** The real clock itself (THE SHARED PACE: the universe's `now` may run slower). */ real: realNow };

/**
 * The camera on the cosmos (SPEC-starfield-3, push 1): the middle of the screen in universe units, and the zoom (1: the whole
 * universe fills the screen, as it always has). The universe is periodic, so panning wraps. Only one universe on the screen
 * has a camera: with PARALLEL's panes the wheel leaves them alone. `lift`: how high the galaxy its zoom is read from stands
 * over the map (`./lift.ts`; unset: the map's own middle).
 */
export type Cam = { x: number; y: number; z: number; lift?: number };
export const HOME_CAM: Readonly<Cam> = { x: W / 2, y: H / 2, z: 1 };
/**
 * Where OMEGA opens, and where ESC goes: with HOME on, the view that rests on it (`HOME_CAM`). With HOME off there is nothing to
 * rest on, so the whole web, however far its galaxies have spread by now (GL6b: `k`, `spreadAt`; the wheel's own floor, 1/k).
 */
export const openCam = (k: number): Cam => ({ ...HOME_CAM, z: HOME.on ? HOME_CAM.z : 1 / k });
/**
 * The zoom's range and the wheel's step; from where the matter's dots are drawn as small smudges of light (the KNOT rung: a
 * galaxy seen from afar), and how big (cells per zoom); how far the camera eases toward where it is sent each step.
 */
export const ZOOM = { most: 48, step: 1.25, smudgeFrom: 3, smudge: 0.28, ease: 0.3 };

/**
 * OMEGA-STRUCTURE part 7 (DEPTH): a galaxy's smudge shows its kind. Its size is the kind's (dwarf, spiral, giant) times the
 * plain one, to at most `most` cells; from `shapeFrom` it is a dithered oval with a bright core cell (a spiral tilted, from
 * its patch, and flat; a giant round; a dwarf faint, with no core); from `heartFrom` a galaxy with a heart has one dark cell
 * inside its core. At most `cells` cells of shaped smudge a frame in all: past that, the ones farthest from the middle of the
 * screen are drawn at the plain size.
 */
export const SMUDGE = { sizes: [0.65, 1.35] as readonly number[], swarm: { density: 1, power: 2.5, dim: 0.5, core: 0.4 }, size: [0.6, 1, 1.5] as readonly number[], most: 96, shapeFrom: 16, blend: 11, heartFrom: 32, flat: 0.5, faint: 0.55, boost: 0.7, longer: 0.5, halo: 1.3, dim: 0.65, middle: 0.35, middleTo: 0.3, core: 0.8 };

/**
 * The seam for `bendRim` (OMEGA-STRUCTURE part 2, `starfieldplus/lensing.ts`, STARFIELD's lane): how a hole whose disc is
 * past `BIGGEST_DISC` bends the sky. Until it is on main this is null and such a hole bends nothing (its black inside hides
 * what `bendSky` could reach); when it lands, one line wires it: `RIM.bend = bendRim` (it returns the cells it moved).
 * `budget`: the most cells those bends may move in a frame, in screens (biggest hole first).
 */
export const RIM: { bend: ((pixels: Uint32Array, w: number, h: number, cx: number, cy: number, r: number, dither?: readonly number[], unit?: number) => number) | null; budget: number } = { bend: bendRim, budget: 1.5 };

/**
 * POINTER's pokes (SPEC-starfield-2's push 5, folded into SPEC-3's push 1): FRICTION, stirring, makes the matter under it burn
 * (friction added by you); BLACK HOLE drops a small hole that grows like the others. A poke is this browser's own and fades back
 * into the seeded timeline over `fade` ms (Luke's "your pokes are yours and fade back in a few minutes"), on the real clock.
 * The stirring is kept as points `gap` apart (universe units), at most `most`; their heat is laid on a coarse grid of the
 * universe (`HEAT_W` by `HEAT_H`), `reach` of its squares round each, and adds up to `burn` to a dot's burn.
 */
export const POKE = { fade: 180_000, most: 96, gap: 0.004, reach: 3, burn: 0.6, holeMass: 0.3, holeGrow: 0.02 };
export const HEAT_W = 128;
export const HEAT_H = 64;
export type Poke = { kind: 'friction' | 'hole'; x: number; y: number; at: number; /** ONE SHARED UNIVERSE (`shared-universe/deeds.ts`): which hole of everybody's it is. */ id?: string };

/** How much of a poke is left at this age (1 new, 0 gone), eased. */
export function pokeFade(age: number): number {
  return age <= 0 ? 1 : age >= POKE.fade ? 0 : 1 - ease(age / POKE.fade);
}

/** A poked hole's mass at this age: it grows like the others, then fades back with the poke. */
export function pokeMass(age: number): number {
  return (POKE.holeMass + (POKE.holeGrow * Math.max(0, age)) / 1000) * pokeFade(age);
}

/**
 * AUTO's ladder (SPEC-starfield-2, "Fallback ladder"; SPEC-starfield-3 D9 (b), push 2b): DETAIL AUTO watches its own frame in
 * windows of `window` ms, back to back (`governor.ts`, PORTABLE: GOVERNOR). A window whose median frame is over `over` ms
 * drops it one step (HIGH, MEDIUM, LOW); `every` ms of calm windows (a median at most 0.6 of `over`) climbs it back one, and
 * a climb that fails at once doubles the quiet it waits for next time, so it never flaps. `level` lives with the thread, so
 * a new grid keeps it. The 4-pixel grid after LOW is the page's to set and is not done here. `on`: the checks turn it off
 * where they pin pictures.
 */
// `least`: the fewest frames a window decides on. Kept low: a machine slow enough to need it may draw only a handful of frames
// in five seconds (at 20, a 300 ms frame never stepped down).
/**
 * (By beats missed, 2027-01-02: fewer galaxies is another universe, so none goes while the picture keeps up. It went by a middle frame over 8 ms, from when the map was drawn on the page's own thread and the page
 * needed the rest; there, `page`, it still does. `beat`: a frame this long is late for its beat (16.7, less the handing over), and this share of beats may be missed. `window`: fifteen seconds of them, or one stumble of a few would cost half the galaxies (the gaming PC, 2 in 100 missed over a minute, lost them so). `over`: what it climbs by. `settles`: a sky just made
 * is still getting ready: only frames over two beats count in its first seconds.)
 * THE DOTS GO FIRST (Luke, 2026-12-22: up to 6 pixels on a slow computer; the coordinator, 2027-01-02): `dots`: one size larger, every galaxy kept: the same universe seen coarser. Once, never two, and never back while
 * the page is open; only what is late even so loses galaxies, and WHAT IS REAL says both. Where it is `plain`, over a third of the beats missed for five seconds, they grow at once, and not only after the sky has got ready. The
 * page remembers it (`dots-kept.ts`) and says so as it opens.
 */
export const AUTO = { on: true, level: 0, dots: false, window: 15_000, every: 60_000, over: 14, least: 5, beat: { ms: 16, missed: 0.1 }, settles: 20_000, page: 8, plain: { from: 5_000, window: 5_000, missed: 1 / 3 } };
const LADDER: readonly Detail[] = ['high', 'medium', 'low'];
/** The ladder's watch, kept with its level (a sky started again at a new grid goes on watching where it was). */
const GOVERNOR = newGovernor({ rungs: LADDER.length, ...(typeof document === 'undefined' ? { budgetMs: AUTO.over, beat: AUTO.beat } : { budgetMs: AUTO.page }), window: AUTO.window, least: AUTO.least, quietMs: AUTO.every });
/** Whether it is plain that the dots must grow. */
const PLAIN = newGovernor({ rungs: 2, budgetMs: AUTO.over, beat: { ms: AUTO.beat.ms, missed: AUTO.plain.missed }, window: AUTO.plain.window, least: AUTO.least });
/** AUTO back at HIGH with its first window to come (the checks, between their runs). */
export function resetAuto(): void {
  reset(GOVERNOR);
  AUTO.level = rungOf(GOVERNOR);
  AUTO.dots = false;
  reset(PLAIN);
}
/** What the page knows as it opens, or as the window changes: the dots begin grown, or all is to be judged anew. */
export function tellDots(grown: boolean): void {
  if (grown === AUTO.dots) return;
  resetAuto();
  AUTO.dots = grown;
}

/** What a black hole's mass is in suns, for the hover label (masses run from about 0.3 to 40 and more: a few hundred million to tens of billions; `places.ts` holds the figure, one for the seats' hearts too). */
export const SUNS_PER_MASS = SEAT_SUNS_PER_MASS;

/**
 * One realm (SPEC "Black holes share one realm", B9, his "Yes, always"): now and then every black hole in every pane brightens
 * on the same frame. On the real clock from the seed, so every pane and every visitor sees the same moment: time is cut into
 * `slot`s, and each slot has one pulse at a seeded point between `from` and `from + span` into it, so one pulse follows the
 * last by 40 to 120 seconds. Each lasts `lasts` ms (about a third of a second), rising and falling.
 */
export const REALM = { slot: 80_000, from: 20_000, span: 40_000, lasts: 333 };

/** When the realm's pulse in slot `slot` starts (whole ms since the epoch of cycles, so it begins and ends on exact times). */
export function realmStart(slot: number): number {
  return slot * REALM.slot + REALM.from + Math.floor((hash(CYCLICAL_SEED, 21, slot) / 2 ** 32) * REALM.span);
}

/** Ms since the last realm pulse began (a pulse's slot holds all its carry-on: the next slot's pulse is 40 s or more away), or -1 before this slot's. */
function sincePulse(nowMs: number): number {
  const t = nowMs - CYCLE_EPOCH;
  const into = t - realmStart(Math.floor(t / REALM.slot));
  return into >= 0 && into < SETTLE ? into : -1;
}

/** The realm pulse with its carry-on (`./momentum.ts`): the ring's glow, 0 to 1: today's rise, then a slow cooling. */
export function realmGlow(nowMs: number): number {
  return glowAt(sincePulse(nowMs));
}

/** How bright the realm's pulse is at this real time, 0 (none, nearly always) to 1 (its middle). */
export function realmPulse(nowMs: number): number {
  const t = nowMs - CYCLE_EPOCH;
  const into = t - realmStart(Math.floor(t / REALM.slot));
  return into >= 0 && into < REALM.lasts ? Math.sin((Math.PI * into) / REALM.lasts) : 0;
}

/** The wave this frame (`renderCyclical` sets it, once, for every pane): how far it has run (0 to 1) and how strong it is (0: none). */
const wave = { run: 0, strength: 0 };

/** How much a pulse lightens the ring round a hole, at its middle, next to the disc. */
const PULSE = 0.75;
/** The dye the ring lightens toward: the freshest matter's (light only, nothing drawn). */
const PULSE_DYE = 'light-blue';

/**
 * PARALLEL (SPEC "The parallel switch"): the panes side by side. Pane 0 is the main timeline (so OFF and the first pane always
 * agree); pane i > 0 is its sibling universe i, from a related seed (`makeCycle(i, ...)`). With SPREAD they sit i/k of a cycle
 * apart (B8, "not concurrent but parallel"); IN STEP all at the same moment. They share one budget of dots (1/k each) and of
 * lenses (`MOST_LENSES` between them).
 */
export function parallelOf(values: Values): number {
  const asked = Number(values.parallel);
  return asked === 2 || asked === 3 || asked === 4 ? asked : 1;
}

/** PBH SPREAD as the rails take it: 0 narrow, 0.5 as it comes, 1 wide. */
export function pbhOf(values: Values): number {
  return values.pbh === 'narrow' ? 0 : values.pbh === 'wide' ? 1 : 0.5;
}

/** Pane `i` of `k`: its universe, how far ahead of the main timeline it is (in cycles), and its share of the budget. */
export function paneOf(values: Values, i: number): { u: number; offset: number; share: number; spread: number; lenses: number } {
  const k = parallelOf(values);
  return {
    u: i,
    offset: values.spread === 'step' ? 0 : i / k,
    share: 1 / k,
    spread: pbhOf(values),
    lenses: Math.max(1, Math.floor(MOST_LENSES / k)),
  };
}

/**
 * Where pane `i` of `k` sits on a grid `w` by `h`: its first column and width, and whether its universe is drawn turned a
 * quarter. The universe is twice as wide as it is tall; a tall pane drawn upright would show only a strip of it (a fifth, at
 * PARALLEL 4) and its share of the dots would look grainy, so a pane draws it whichever way round shows more of it (a cosmic
 * web has no up). Drawn into a buffer `bw` by `bh` (upright: the pane; turned: the pane on its side), then copied across.
 */
export function paneBox(w: number, h: number, k: number, i: number): { x0: number; pw: number; turned: boolean; bw: number; bh: number } {
  const x0 = Math.floor((i * w) / k);
  const pw = Math.floor(((i + 1) * w) / k) - x0;
  const turned = k > 1 && Math.max(h / W, pw / H) < Math.max(pw / W, h / H);
  return { x0, pw, turned, bw: turned ? h : pw, bh: turned ? pw : h };
}

/**
 * The goo is moved a sixteenth at a time (see `advance`), each dot about twice a second: it creeps a few hundredths of a cell
 * a second at most (a tenth in a 10-minute cycle), so nobody sees the slices. Its picture is drawn again a band of rows a
 * frame, in as many bands. On SERVER the whole goo moved at once was 5 ms; drawn whole every fourth frame it made the slowest
 * frames 7.
 */
export const GOO_PARTS = 16;

/** The most black holes that bend the sky at once (SPEC: "At most 6 black holes bend the sky at once"). */
export const MOST_LENSES = 6;
/**
 * A hole's ring as so many times its disc. STARFIELDPLUS bends a sparse sky at 5 (`LENS.ring`); here the goo fills the sky, and
 * at 5 its dithered threads were pulled into rings round rings that read as a drawn target, so this bends it less.
 */
export const RING = 3;
/** The faint light round a hole: out to so many times its disc, and never less than so many cells. */
const GLOW_SPAN = 0.9;
const GLOW_LEAST = 2.5;
/** The one width of the warm ring round every disc, from a disc of the width GLOW_SPAN makes it to the greatest (nothing jumps between sizes). */
const RING_WIDTH = GLOW_SPAN * BIGGEST_DISC;
const RIM_WARM = 4;
const RIM_DYE = 'tangerine';
/** ...which comes little by little over this much more of its size, as a hole grows, feeds or is rolled in on. */
const RIM_COMES = 0.3;
const ringOf = (r: number): number => Math.max(GLOW_LEAST, Math.min(r * GLOW_SPAN, RING_WIDTH * lensUnit));

/** Matter's colour by what it has left (A2, "wood more than ash"): fresh, then gold, red, and ash. From the site's dyes. */
export const RAMP: readonly { p: number; name: Parameters<typeof dye>[1] }[] = [
  { p: 1, name: 'light-blue' },
  { p: 0.8, name: 'white' },
  { p: 0.6, name: 'daffodil' },
  { p: 0.4, name: 'tangerine' },
  { p: 0.25, name: 'salmon' },
  { p: 0.12, name: 'deep-red' },
  { p: 0, name: 'ash' },
];
const POTENTIAL_STEPS = 32;
const BRIGHT_STEPS = 8;
/** How dim a dot that is not burning is, and how much brighter one burning hardest is. */
const DIM = 0.5;
const GLOW = 0.7;
/** THE LONG RED GLOW: how much brighter than DIM an old galaxy stays with hardly any burning (its many small red stars): the more, the less it has left. */
const RED_LIGHT = 0.5;
/**
 * A dot's burn (`friction`, its rate against the reference: about 0.3 to 0.5 for most at the peak, near 1 just after it
 * lights, under 0.1 for the embers late in FRICTION) to its brightness: full at 0.6, on a square root so the embers still
 * show. One over 0.6.
 */
const BURN_FULL = 1 / 0.6;
/**
 * The goo's four tones: how far from the ground toward moon-ink. Faint: the goo never glows. (Push 3: the top tone was 0.42
 * and held a fifth of the goo's squares from DARK MATTER to EVENT HORIZON, a flat light-grey wash on the plum theme with the
 * web lost in it; now dimmer, and a tenth.)
 */
const GOO_TONES = [0.1, 0.18, 0.26, 0.36];
/** How many goo dots in a cell, against the even spread, make its fullest tone (push 2: 2.5). */
const GOO_FULL = 3.5;

const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((n) => (n + 0.5) / 16);
const HOLE = pixel(0, 0, 0);

export type CyclicalState = {
  n: number;
  minutes: number;
  detail: Detail;
  cycle: Cycle & HolePlaces;
  rails: SeenRails;
  tick: number;
  /**
   * Goo dots per cell, kept as they move: each dot's cell (-1 off screen or inside a hole) is kept, and a dot that changes cell
   * moves its count, so a step counts only the slice it moved. `countW` and `countH` are the grid it was counted for (-1:
   * count afresh). And the counts smoothed one way.
   */
  density: Float32Array;
  gooCell: Int32Array;
  countW: number;
  countH: number;
  smoothed: Float32Array;
  /**
   * The goo as shown (`gooLayer`), kept between frames, and the next picture being made (`gooBack`): a band of rows of the
   * next is drawn each frame (`band`, the next), all from one copy of the counts taken as its round began (`gooFrozen`), and
   * the whole of it takes the shown one's place when the last band is in. So the screen never shows rows from two moments
   * (Luke, 2026-12-06: "scan lines ... from top to bottom, as the pixels update", when the bands went straight to the
   * screen). The whole of it is drawn at once when the cycle is made or the colours or the size change (`gooStale`).
   */
  gooLayer: Uint32Array;
  gooBack: Uint32Array;
  /** The galaxies of one frame at the oval rung, gathered so that the farthest are drawn first. */
  crowd: Crowd;
  gooFrozen: Float32Array;
  gooStale: boolean;
  band: number;
  /** The colour tables, made again when the palette or the ground changes. */
  palette: Palette | null;
  ground: number;
  matterLut: Uint32Array;
  gooLut: Uint32Array;
  /** How much of its light the goo has (`hazeAt`), as the colours were last worked out. */
  haze?: number;
  /** The layer (FOUR WAYS OF SEEING) its colours were last made for (unset: none). */
  seenIn?: string;
  /**
   * The next cycle at its first moment, made once POINT B begins (the screen is still, so the moment it takes is not seen):
   * the zoom's last frames show it through the dust, and at the turn it becomes this cycle without being made again.
   */
  next: { n: number; cycle: Cycle & HolePlaces; rails: RailState } | null;
  /** For the universe drawn smaller than full size (the zoom, and the new cycle spreading out): see `drawSmall`. */
  small: Small;
  /** The same for the next cycle, while it shows through the zoom's last frames; and its picture, before it is let through. */
  smallNext: Small;
  /** THE BLACK ENDING: the crunch's lights as they come up out of the black, gathered once, and what they were gathered for (`renderPane`). */
  rise?: { of: readonly unknown[]; lights: Rise };
  other: Uint32Array;
  /** Which universe this pane shows, how far ahead of the main timeline (cycles), its share of the dots, PBH SPREAD, its lenses. */
  u: number;
  offset: number;
  share: number;
  spread: number;
  lenses: number;
  /** One more hole lensed besides the biggest (OMEGA's stage veil, push 3b: the hole that took the dot); unset or -1: none. */
  lensAlso?: number;
  /** The galaxy being drawn from its own sky in place of its oval (`dive.ts`), and how much of the oval is left: 1 all of it, 0 none. */
  standIn?: { dot: number; left: number } | null;
  /**
   * PARALLEL's other panes, each a whole state of its own (empty when OFF: this state is the one pane), the knobs they were made
   * for (`layout`), and this pane's own picture before it is copied into its place (`buf`).
   */
  panes: CyclicalState[];
  layout: string;
  buf: Uint32Array;
  /** What the goo was counted for (`View.key`): a new screen, camera or grain counts it afresh. */
  countKey: string;
  /** The goo summed on a coarse grain when zoomed in (`View.g` over 1), smoothed both ways. */
  coarse: Float32Array;
  /** What the whole universe on the screen shares (SANDBOX, the camera, the pokes, the frame's timing): the first pane's. */
  root: Root;
};

/** See `CyclicalState.root`. */
export type Root = {
  /** WHOLE draws its chart through it now, the map drawn out (`survey.ts`). */
  charted?: boolean;
  sandbox: Sandbox;
  /** The share of the way the camera eases a step; unset, `ZOOM.ease`. OMEGA steps the web every frame and eases half as far each time. */
  ease?: number;
  /** The camera as drawn, and where it is easing to. */
  cam: Cam;
  camTo: Cam;
  /** The hand holding the web (`dragCyclical`): where it was last step and its speed (cells, a step), how far it has gone, and the poke its press made; null when nothing is held. */
  drag: { x: number; y: number; vx: number; vy: number; far: number; poke: Poke | null } | null;
  /** The web gliding on after a drag: cells a step; null at rest. */
  glide: { vx: number; vy: number } | null;
  /** Dragged off its home: rolling all the way out then leaves the web where it was put (ESC takes it home). */
  roamed: boolean;
  pokes: Poke[];
  /** The stirring's heat on the coarse grid (0 when no FRICTION poke is left), and whether any is. */
  heat: Float32Array;
  heated: boolean;
  /** AUTO's ladder: when this frame's first step began (-1: none yet). */
  frameFrom: number;
  /** AUTO's ladder: when this sky's first frame was done. */
  watched?: number;
  /** 7c, THE AIM: the dot a roll of the wheel is aimed at (the zoom keeps it under the pointer, or `dx`, `dy` cells off it; -1: none was near), where the pointer was, and when it last rolled. */
  aim: { dot: number; px: number; py: number; at: number; dx: number; dy: number; follow?: boolean } | null;
  /** Aimed at a galaxy of another height, the zoom reads otherwise though the picture is the same (`lift.ts`): what goes by the zoom alone (the haze, the light) takes this (a logarithm) off it, easing to nothing. */
  lag: number;
  /** WHOLE's own (`survey.ts`), while it draws: its picture is laid again beside itself, to the window's edges. */
  round?: Round;
};

/** `k`: the spread as it opens (`openCam`). (SURVEY, `survey.ts`, looks through a root of its own, so the one it came from is left as it is; it sets its own camera.) */
export function newRoot(k = 1): Root {
  return { sandbox: CALM, cam: openCam(k), camTo: openCam(k), drag: null, glide: null, roamed: false, pokes: [], heat: new Float32Array(HEAT_W * HEAT_H), heated: false, frameFrom: -1, aim: null, lag: 0 };
}

/**
 * Where the universe falls on a grid of `w` by `h` cells through a camera: cells per unit (`s`), the crop (`ox`, `oy`, folded
 * into the universe's size on the screen, `ws` by `hs`, since it is periodic), and the grain the goo is counted on (`g` cells a
 * square, `cw` by `ch` squares: zoomed in, a cell holds too few goo dots to read as density). At the home camera every number
 * is the one `viewOf` gives, worked out the same way, so the picture is the one it always was (`free` false). At zoom 1 the
 * web is moved by whole cells from home (`bx`, `by`: which of the dither's four columns and rows that brings to the corner),
 * so a drag slides the one picture along and nothing in it boils.
 */
export type View = { s: number; ox: number; oy: number; ws: number; hs: number; free: boolean; g: number; cw: number; ch: number; key: string; z: number; cx: number; cy: number; bx: number; by: number; lift: number; k: number };

/** GL6b: the camera's zoom `cam.z` is the size zoom; times `k` (`spreadAt`, the galaxies drawn further apart) it is the place zoom. */
export function viewAt(w: number, h: number, cam: Cam, k = 1): View {
  const base = Math.max(w / W, h / H);
  // (Zoomed all the way out, 1/k by k is the whole universe: 1, as at POINT B.)
  const zk = Math.abs(cam.z * k - 1) < 1e-9 ? 1 : cam.z * k;
  const s = base * zk;
  const ws = W * s;
  const hs = H * s;
  // (Free: the camera moved. Centred, at the whole universe (zk 1) or at the resting view (z 1, the spread alone), the still
  // picture's ways are kept: the goo a slice a step.)
  const free = (zk !== 1 && cam.z !== 1) || cam.x !== HOME_CAM.x || cam.y !== HOME_CAM.y;
  // (THE DRAWING OUT: the map goes round no more, so where the camera is is where it is.)
  if (SHEET.flat) return { s, ox: cam.x * s - w / 2, oy: cam.y * s - h / 2, ws, hs, free: false, g: 1, cw: w, ch: h, key: `${w} ${h} ${s} ${cam.x} ${cam.y} flat`, z: cam.z, cx: cam.x, cy: cam.y, bx: 0, by: 0, lift: cam.lift ?? 0, k };
  const homeX = (W * s - w) / 2;
  const homeY = (H * s - h) / 2;
  const whole = free && zk === 1;
  const px = whole ? Math.round((cam.x - HOME_CAM.x) * s) : 0;
  const py = whole ? Math.round((cam.y - HOME_CAM.y) * s) : 0;
  const ox = whole ? fold(homeX + px, ws) : free ? fold(cam.x * s - w / 2, ws) : homeX;
  const oy = whole ? fold(homeY + py, hs) : free ? fold(cam.y * s - h / 2, hs) : homeY;
  const g = free ? Math.max(1, Math.round(zk)) : 1;
  return { s, ox, oy, ws, hs, free, g, cw: Math.ceil(w / g), ch: Math.ceil(h / g), key: `${w} ${h} ${s} ${ox} ${oy} ${g}`, z: cam.z, cx: cam.x, cy: cam.y, bx: px & 3, by: py & 3, lift: cam.lift ?? 0, k };
}

/** GL6b: how much further apart the galaxies are drawn now (`spreadAt`); 1 outside OUT AND BACK. */
/** (And, riding a meeting, how much its lens draws everything apart and big: `lensOf`, pair-map.ts; 1 but there.) */
export const spreadOf = (state: CyclicalState): number => mapSpread(state.n, state.rails.f) * lensOf(state);

/** The same view of what lies lowest of all, behind every galaxy: the web's haze and its black holes (`lift.ts`). */
function lowView(w: number, h: number, view: View): View {
  const z = refocus(view.z, view.lift, LIFT.floor);
  return z === null || z === view.z ? view : viewAt(w, h, { x: view.cx, y: view.cy, z }, view.k);
}

/** What `lift.ts` places the galaxies through. `seen`: the zoom it reads. */
const liftView = (w: number, h: number, cam: Cam, seen = cam.z, k = 1): LiftView => ({ w, h, x: cam.x, y: cam.y, height: heightOf(cam.z, cam.lift ?? 0), seen, k });
const isDeep = (cam: Cam): boolean => openAt(heightOf(cam.z, cam.lift ?? 0)) > 0;
const placed = newLifted();
/** The galaxies placed again, far past the edges, for their companions (GRAND part 4). */
const farPlaced = newLifted();

/** The camera this pane draws through: the one universe on the screen has the root's; PARALLEL's panes are seen whole. */
function camOf(state: CyclicalState, k: number): Cam {
  return k === 1 ? state.root.cam : HOME_CAM;
}

/** How many panes are drawn: PARALLEL's, or one while SANDBOX has the screen (the main timeline alone). */
export function panesShown(state: CyclicalState): number {
  return state.root.sandbox.on ? 1 : state.panes.length + 1;
}

/**
 * The buffers for the universe drawn small (`drawSmall`). The goo is counted on the full-size grid of the whole universe (`count`,
 * `tw` by `th` squares, fixed for a screen), summed along its rows (`pre`); each screen column's span of it (`cols`: four edges)
 * gives a sum per grid row and screen column (`hor`), summed down the columns (`down`); each screen row's span (`rows`) reads
 * those. The count is made once for a cycle's moment (`rails` and `tw` say what it is for) and then kept: each step moves only
 * the dots it moved from square to square (`cell`: each dot's square, -1 when a hole has it), as the full-size count does,
 * and only the rows that changed (`dirty`) are summed again.
 */
type Small = {
  count: Int32Array;
  pre: Int32Array;
  hor: Int32Array;
  down: Int32Array;
  cols: Int32Array;
  rows: Int32Array;
  wraps: Int32Array;
  widths: Int32Array;
  scale: Float32Array;
  rails: RailState | null;
  tw: number;
  th: number;
  /** How many goo dots are outside the holes, as counted. */
  outside: number;
  cell: Int32Array;
  dirty: Uint8Array;
};

const newSmall = (): Small => ({
  count: new Int32Array(0),
  pre: new Int32Array(0),
  hor: new Int32Array(0),
  down: new Int32Array(0),
  cols: new Int32Array(0),
  rows: new Int32Array(0),
  wraps: new Int32Array(0),
  widths: new Int32Array(0),
  scale: new Float32Array(0),
  rails: null,
  tw: 0,
  th: 0,
  outside: 0,
  cell: new Int32Array(0),
  dirty: new Uint8Array(0),
});

const num = (values: Values, key: string, fallback: number): number => (typeof values[key] === 'number' ? (values[key] as number) : fallback);

/** The detail asked for; AUTO is HIGH until its ladder steps it down (`AUTO.level`). */
export function detailOf(values: Values): Detail {
  const asked = values.detail;
  if (asked === 'medium' || asked === 'low' || asked === 'high') return asked;
  return LADDER[Math.min(LADDER.length - 1, Math.max(0, AUTO.level))];
}

export function minutesOf(values: Values): number {
  return Math.min(CYCLE_MINUTES.most, Math.max(CYCLE_MINUTES.least, num(values, 'minutes', CYCLE_MINUTES.default)));
}

/** The knobs the panes are made for: a change to any of them makes them all again. */
function layoutOf(values: Values): string {
  return `${parallelOf(values)} ${values.spread === 'step' ? 'step' : 'spread'} ${pbhOf(values)}`;
}

/** The moment the universe is at: the shared one, or SANDBOX's own (`./sandbox.ts`). */
export function momentOf(state: CyclicalState | null): number {
  return simNow(state?.root.sandbox.clock ?? CALM.clock, CYCLICAL_CLOCK.now());
}

/** Every pane at this moment: the first is this state, the others its `panes` (their buffers kept where they were). */
function build(state: CyclicalState | null, values: Values): CyclicalState {
  const now = momentOf(state);
  const first = buildPane(state, values, 0, now);
  const old = state?.panes ?? [];
  first.panes = Array.from({ length: parallelOf(values) - 1 }, (_, j) => buildPane(old[j] ?? null, values, j + 1, now));
  first.layout = layoutOf(values);
  return first;
}

/** Pane `i` at moment `now` (see `paneOf`). */
function buildPane(state: CyclicalState | null, values: Values, i: number, now: number): CyclicalState {
  const minutes = minutesOf(values);
  const detail = detailOf(values);
  const pane = paneOf(values, i);
  const { n, f } = cycleAt(now, minutes, pane.offset);
  // At the turn the next cycle is already made (at POINT B): it goes on from its first moment, so the turn costs nothing.
  const ready =
    state !== null && state.next !== null && state.next.n === n && state.detail === detail && state.minutes === minutes &&
    state.u === pane.u && state.share === pane.share && state.spread === pane.spread
      ? state.next
      : null;
  const cycle = ready?.cycle ?? makeCycle(pane.u, n, { detail, share: pane.share, spread: pane.spread });
  const rails = ready !== null ? advance(cycle, ready.rails, f) : stateAt(cycle, f, newState(cycle));
  const built: CyclicalState = {
    n,
    minutes,
    detail,
    cycle,
    rails,
    tick: 0,
    density: state?.density ?? new Float32Array(0),
    gooCell: new Int32Array(cycle.goo.n),
    countW: -1,
    countH: -1,
    smoothed: state?.smoothed ?? new Float32Array(0),
    gooLayer: state?.gooLayer ?? new Uint32Array(0),
    gooBack: state?.gooBack ?? new Uint32Array(0),
    crowd: state?.crowd ?? newCrowd(),
    gooFrozen: state?.gooFrozen ?? new Float32Array(0),
    gooStale: true,
    band: 0,
    palette: null,
    ground: 0,
    matterLut: state?.matterLut ?? new Uint32Array(POTENTIAL_STEPS * BRIGHT_STEPS),
    gooLut: state?.gooLut ?? new Uint32Array(GOO_TONES.length),
    next: null,
    small: state?.small ?? newSmall(),
    smallNext: state?.smallNext ?? newSmall(),
    other: state?.other ?? new Uint32Array(0),
    ...pane,
    panes: state?.panes ?? [],
    layout: state?.layout ?? '',
    buf: state?.buf ?? new Uint32Array(0),
    countKey: '',
    coarse: state?.coarse ?? new Float32Array(0),
    root: state?.root ?? newRoot(mapSpread(n, f)),
  };
  built.rails = seenRails(cycle, rails, built.rails);
  SHEET.flat = built.rails.flat === true;
  traitsOf(cycle);
  liftsOf(cycle);
  if (f >= STILL_FROM) makeNext(built);
  return built;
}

/** The next cycle at its first moment (see `CyclicalState.next`). */
function makeNext(state: CyclicalState): void {
  const cycle = makeCycle(state.u, state.n + 1, { detail: state.detail, share: state.share, spread: state.spread });
  traitsOf(cycle);
  liftsOf(cycle);
  state.next = { n: state.n + 1, cycle, rails: stateAt(cycle, 0, newState(cycle)) };
}

export function stepCyclical(state: CyclicalState, values: Values, env: EngineEnv): void {
  stampsAgain(state);
  const root = state.root;
  // AUTO's ladder times from the first step after a picture to the end of the next picture (what the thread does a frame).
  if (root.frameFrom < 0) root.frameFrom = CYCLICAL_CLOCK.perf();
  if (layoutOf(values) !== state.layout) {
    Object.assign(state, build(state, values));
    return;
  }
  const now = momentOf(state);
  const k = panesShown(state);
  steer(state, values, env, k);
  if (k === 1) {
    const was = followed(state, env);
    stepPane(state, values, env, 0, now, lowView(env.w, env.h, viewAt(env.w, env.h, camOf(state, 1), spreadOf(state))));
    slideView(state);
    // (After the step: the spread of the moment it moved to.)
    if (was !== null) follow(state, was);
    floorCam(root, spreadOf(state));
    if (TORN.on) tornStep(state, env, liftView(env.w, env.h, root.cam, root.cam.z, spreadOf(state)));
    return;
  }
  // (Over PARALLEL's panes there is no camera to follow with.)
  root.aim = null;
  for (let i = 0; i < k; i += 1) {
    const box = paneBox(env.w, env.h, k, i);
    stepPane(i === 0 ? state : state.panes[i - 1], values, { ...env, w: box.bw, h: box.bh }, i, now, viewAt(box.bw, box.bh, HOME_CAM));
  }
}

/**
 * One pane moved on to moment `now`, on its grid (`env`: the pane's own buffer, `bw` by `bh`) through `view`. The goo moves a
 * sixteenth a step while time creeps; when it jumps (SANDBOX's speeds, the strip scrubbed, the glide back) all of it moves at
 * once, or it would trail behind the matter for half a second.
 */
function stepPane(state: CyclicalState, values: Values, env: EngineEnv, i: number, now: number, view: View): void {
  const minutes = minutesOf(values);
  const detail = detailOf(values);
  const { n, f } = cycleAt(now, minutes, state.offset);
  if (n !== state.n || detail !== state.detail || minutes !== state.minutes) {
    Object.assign(state, buildPane(state, values, i, now));
    return;
  }
  const creeping = state.rails.f >= 0 && f >= state.rails.f && f - state.rails.f < JUMP;
  const raw = trueRails(state.rails);
  advance(state.cycle, raw, f, creeping ? { part: state.tick % GOO_PARTS, parts: GOO_PARTS } : undefined);
  state.rails = seenRails(state.cycle, raw, state.rails);
  SHEET.flat = state.rails.flat === true;
  MASS_K.is = spreadOf(state) / lensOf(state);
  state.tick += 1;
  if (f >= STILL_FROM && state.next === null) makeNext(state);
  // Drawn small, the goo is counted on the universe's full-size grid (`drawSmall`): kept here as it moves, like the full-size
  // count, which starts again after. At full size the small count is let go, so the next zoom counts afresh.
  if (scaleAt(f) < 1) {
    state.countKey = '';
    if (state.rails.movedParts > 0) sliceSmall(state.small, state.rails, env.w, env.h, state.rails.movedPart, state.rails.movedParts);
    return;
  }
  state.small.rails = null;
  // DARK MATTER unseen: the goo is not drawn, so it is not counted.
  if (DARK.look !== 'goo' || countGoo(state, env.w, env.h, view)) return;
  if (state.rails.movedParts > 0) countSlice(state, view, env.w, env.h, state.rails.movedPart, state.rails.movedParts);
}

/**
 * How far through the cycle one step may go with the goo still moved a sixteenth at a time: x1 moves a 60-minute cycle about
 * 1/100,000 a step; past x10 or a scrub, the whole goo moves at once.
 */
const JUMP = 2e-4;

/**
 * The goo counted afresh when the grid isn't the one it was counted for (a new cycle, a new size, the camera moved); true when
 * it was.
 */
function countGoo(state: CyclicalState, w: number, h: number, view: View): boolean {
  if (state.countKey === view.key && state.countW === w && state.countH === h) return false;
  const squares = view.g === 1 ? w * h : view.cw * view.ch;
  if (state.density.length !== squares) {
    state.density = new Float32Array(squares);
    state.smoothed = new Float32Array(squares);
  }
  if (state.gooLayer.length !== w * h) state.gooLayer = new Uint32Array(w * h);
  state.density.fill(0);
  state.gooCell.fill(-1);
  state.countW = w;
  state.countH = h;
  state.countKey = view.key;
  state.gooStale = true;
  countSlice(state, view, w, h, 0, 1);
  return true;
}

/**
 * Every `parts`-th goo dot from `part` moved: those that changed cell move their count. Through a moved camera the universe
 * wraps (a dot just off one edge is on the other); at the home camera a dot off the screen stays off it, as before.
 */
const COUNTED = new WeakMap<Int32Array, Float32Array>();
function countSlice(state: CyclicalState, view: View, w: number, h: number, part: number, parts: number): void {
  const { s, ox, oy, ws, hs, g, cw } = view;
  const edge = view.free ? 0 : -1;
  const rails = state.rails;
  const density = state.density;
  const cell = state.gooCell;
  const n = state.cycle.goo.n;
  // (What each dot was counted as, so that the same is taken off again: one that the edge of the dark is coming for counts for less and less.)
  let counted = COUNTED.get(cell);
  if (counted === undefined) COUNTED.set(cell, (counted = new Float32Array(n)));
  for (let i = part; i < n; i += parts) {
    let now = -1;
    if (rails.gooIn[i] !== 1) {
      let fx = rails.gooX[i] * s - ox;
      let fy = rails.gooY[i] * s - oy;
      if (fx < 0 && fx <= edge) fx += ws;
      if (fy < 0 && fy <= edge) fy += hs;
      const x = fx | 0;
      const y = fy | 0;
      if (x >= 0 && x < w && y >= 0 && y < h) now = g === 1 ? y * w + x : ((y / g) | 0) * cw + ((x / g) | 0);
    }
    const was = cell[i];
    const there = dustShown(state.cycle, i, rails.t);
    if (now === was && there === counted[i]) continue;
    if (was >= 0) density[was] -= counted[i];
    if (now >= 0) density[now] += there;
    counted[i] = there;
    cell[i] = now;
  }
}

function colours(state: CyclicalState, palette: Palette, ground: number, zoom = 1): void {
  const haze = hazeAt(zoom);
  const layer = looking();
  if (state.palette === palette && state.ground === ground && state.haze === haze && (state.seenIn ?? 'off') === SEEING.layer) return;
  state.seenIn = SEEING.layer;
  state.haze = haze;
  state.palette = palette;
  state.ground = ground;
  state.gooStale = true;
  const stops = RAMP.map((stop) => ({ p: stop.p, c: dye(palette, stop.name) }));
  for (let k = 0; k < POTENTIAL_STEPS; k += 1) {
    const p = k / (POTENTIAL_STEPS - 1);
    let j = 0;
    while (j < stops.length - 2 && p < stops[j + 1].p) j += 1;
    const a = stops[j];
    const b = stops[j + 1];
    const base = mix(b.c, a.c, (p - b.p) / (a.p - b.p));
    for (let m = 0; m < BRIGHT_STEPS; m += 1) state.matterLut[k * BRIGHT_STEPS + m] = layer === null || layer === 'natural' ? shade(base, Math.max(DIM + RED_LIGHT * (1 - p), DIM + (GLOW * m) / (BRIGHT_STEPS - 1))) : galaxyInk(layer, palette, p, m / (BRIGHT_STEPS - 1));
  }
  const floor = ground === 0 ? pixel(0, 0, 0) : ground;
  const ink = dye(palette, 'moon-ink');
  for (let k = 0; k < GOO_TONES.length; k += 1) state.gooLut[k] = mix(floor, ink, GOO_TONES[k] * haze);
}

/** UV3a: how many more feeding holes bend the sky besides the biggest, and how fast the jets' knots travel (turns of the cycle's share). */
const FED_LENSES = 4;
const JET_TURNS = 4000;

/** The colours a feeding hole's light is made of: white-hot, and the meal's (a galaxy's colour by what it had left, the goo's tone for goo). */
function holeInksOf(state: CyclicalState, look: HoleLook, bright: number, floor: number): HoleInks {
  const top = Math.round(look.left * (POTENTIAL_STEPS - 1)) * BRIGHT_STEPS + BRIGHT_STEPS - 1;
  const galaxy = state.matterLut[top];
  const goo = state.gooLut[state.gooLut.length - 1];
  const meal = look.galaxies === 0 ? goo : mix(galaxy, goo, look.gooShare);
  return { white: mix(bright, pixel(255, 255, 255), 0.75), meal, floor };
}

/** The web's haze thins out as you come in (gone at the deepest zoom, where a galaxy's own sky takes over): none of it goes at once. */
const HAZE = { from: 12, to: 46 };
export function hazeAt(zoom: number): number {
  return zoom <= HAZE.from ? 1 : 1 - smooth(Math.min(1, Math.log(zoom / HAZE.from) / Math.log(HAZE.to / HAZE.from)));
}

/** Where the universe falls on a grid of `w` by `h` cells: cells per unit, and the crop. */
export function viewOf(w: number, h: number): { s: number; ox: number; oy: number } {
  const s = Math.max(w / W, h / H);
  return { s, ox: (W * s - w) / 2, oy: (H * s - h) / 2 };
}

/**
 * NOTHING POPS: a hole on the web comes from nothing when it is born, over the first of these shares of the cycle, and grows to its full disc by the
 * law its words and its galaxy's heart go by (`heartShareAt`: a seed, then grown some minutes later). Everything of a hole's goes by this disc:
 * its light, its bend, its pull, and what is pointed at. (A galaxy needs none of it: its light climbs by its own burning.)
 */
const HOLE_COMES = 0.012;
/** (And THE DRAWING IN: a hole the edge of the dark has reached goes the same way, `holeThere`.) */
const comeOf = (cycle: Cycle & HolePlaces, f: number, k: number): number => smooth(Math.max(0, Math.min(1, (f - cycle.holes[k].born) / HOLE_COMES))) * holeThere(cycle, f, k);
export const grownOf = (cycle: Cycle & HolePlaces, f: number, k: number): number => heartShareAt(f, cycle.holes[k].born, cycle.holes[k].id, cycle.n) * comeOf(cycle, f, k);
/** The holes there are, the biggest first by what is drawn of them now: one just born takes no other's place among those that bend the sky. */
/** Whether hole `k` is on the map now: born, and not gone into the dark. */
const stands = (cycle: Cycle & HolePlaces, rails: RailState, k: number): boolean => rails.holeMass[k] > 0 && holeThere(cycle, rails.f, k) > 0 && !inGreatDark(cycle, rails, k);
function bornBySize(cycle: Cycle & HolePlaces, rails: RailState): number[] {
  const size = Array.from(rails.holeMass, (mass, k) => (mass > 0 ? mass * grownOf(cycle, rails.f, k) : 0));
  const born: number[] = [];
  for (let k = 0; k < cycle.holes.length; k += 1) if (stands(cycle, rails, k)) born.push(k);
  return born.sort((a, b) => size[b] - size[a]);
}
/** ONE BLACK HOLE (`one-hole-map.ts`): the galaxies not drawn by the web in this picture, for they are drawn at a hole: 1. */
let atHoles: Uint8Array | null = null;
/** And those that stand behind one, while each galaxy is a cell: put in here, to be bent one by one (null: nobody is asked). */
let behindHoles: Behinds | null = null;
/** (In `atHoles`: one that is giving way to its own stars.) */
const GIVES = 2;
/** And near by those where a hole bends anything: held back (`HELD`) until what is far behind them all is bent, for each is bent by its own depth (null: nobody is asked). */
let holding: Held | null = null;
const HOLDS = heldOf();
/** Those held back, in the picture being drawn; and one of them at a time, as it is drawn by itself. */
const HELD = { crowd: newCrowd(), one: newCrowd(), j: 0, ink: null as InkSource | null, part: 0, gives: 0, tile: new Uint32Array(0) };
/** One galaxy held back that is giving way to its own stars (`givingWay`): so many of its cells are gone. */
function drawGiving(pixels: Uint32Array, w: number, h: number, x: number, y: number): void {
  const size = TILE.wide;
  if (HELD.tile.length === 0) HELD.tile = new Uint32Array(size * size);
  // (By whole fours of cells off its place: its dither is the picture's.)
  const [mx, my] = [4 * Math.round((size / 2 - x) / 4), 4 * Math.round((size / 2 - y) / 4)];
  drawHeldOne(HELD.tile, size, size, x + mx, y + my);
  const [cx, cy] = [Math.floor(x + mx), Math.floor(y + my)];
  const reach = Math.ceil(HELD.crowd.r[HELD.j] * longOf(HELD.crowd.zoom[HELD.j]) * SMUDGE.halo) + 3;
  for (let b = Math.max(0, cy - reach); b <= Math.min(size - 1, cy + reach); b += 1) for (let a = Math.max(0, cx - reach); a <= Math.min(size - 1, cx + reach); a += 1) {
    const ink = HELD.tile[b * size + a];
    HELD.tile[b * size + a] = 0;
    const [px, py] = [a - mx, b - my];
    if (ink !== 0 && px >= 0 && py >= 0 && px < w && py < h && luck(a - cx, b - cy, 91) >= HELD.gives) pixels[py * w + px] = ink;
  }
}
/** One galaxy held back, onto `pixels`, as `drawDeep` would have laid it. */
function drawHeldOne(pixels: Uint32Array, w: number, h: number, x: number, y: number): void {
  const { crowd: c, one, j, ink, part } = HELD;
  const zoom = c.zoom[j];
  if (zoom < ZOOM.smudgeFrom) {
    if (x >= 0 && y >= 0 && x < w && y < h) pixels[Math.floor(y) * w + Math.floor(x)] = c.colour[j];
  } else if (zoom >= SMUDGE.blend) {
    one.n = 0;
    crowdAdd(one, x, y, c.r[j], c.colour[j], c.trait[j], zoom, c.dot[j], c.light[j]);
    crowdDraw(one, pixels, w, h, ink);
  } else smudgeAt(pixels, w, h, x, y, c.r[j], c.colour[j], part, c.trait[j]);
}
/** All that were held back, the farthest first, each as the holes bend it. */
function layAllHeld(state: CyclicalState, pixels: Uint32Array, held: Held, giving: readonly { i: number; part: number }[], heat: Float32Array | null, still: boolean): void {
  const { crowd: c } = HELD;
  const band = bandNow(state);
  HELD.ink = { state, heat, floor: state.ground === 0 ? pixel(0, 0, 0) : state.ground, whole: still };
  const order = Array.from({ length: c.n }, (_, j) => j).sort((a, b) => c.zoom[a] - c.zoom[b]);
  for (const j of order) {
    HELD.j = j;
    HELD.gives = giving.find(({ i }) => i === c.dot[j])?.part ?? 0;
    HELD.part = band === null ? 0 : 1 - goingNow(state, c.dot[j]).left;
    layHeld(pixels, held, c.dot[j], c.x[j], c.y[j], 1 / c.zoom[j], c.r[j] * longOf(c.zoom[j]) * SMUDGE.halo + 1, HELD.gives > 0 ? drawGiving : drawHeldOne);
  }
  HELD.ink = null;
  c.n = 0;
}
/** THE ONE CENTRE: its dark, and what is left along it of the holes that went in. (What goes into it is laid with the web, under the holes, which bend it: `renderPane`.) */
function drawTheEnding(state: CyclicalState, pixels: Uint32Array, w: number, h: number, low: View): void {
  const { cycle, rails } = state;
  if (centreAt(cycle, rails.f) === null) return;
  const floor = state.ground === 0 ? pixel(0, 0, 0) : state.ground;
  // (The whole map repeats its border rows, and there a hole's second copy gives way to the picture without holes, `Round`: the dark is on that one as well, or it would have bites out of it.)
  const bare = state.root.round?.bare;
  for (const on of bare !== undefined && bare.length === pixels.length ? [bare, pixels] : [pixels]) {
    drawGreatDark(on, w, h, low, cycle, rails);
    // (Outside the dark, and along it: laid after it, so that a swelling beside it hides none.)
    paintRecords(on, w, h, low, cycle, rails, floor);
  }
}
/** Hole `k` as it is seen: one with another, it stands where they stand together, and only the heaviest of them is asked for (null: not this one). */
function seenHole(state: CyclicalState, k: number): { x: number; y: number; mass: number } | null {
  const { cycle, rails } = state;
  const body = ONE_HOLE.on && !SHEET.flat ? bodyOf(cycle, k, rails.f) : null;
  if (body === null) return { x: rails.holeX[k], y: rails.holeY[k], mass: rails.holeMass[k] };
  return body.first ? { x: fold(body.x, W), y: fold(body.y, H), mass: body.mass } : null;
}
/** What the map says of itself to its holes. `then`: at another moment than the picture's, a little before it or after: by that and the camera alone. */
function holesAsk(state: CyclicalState, view: View, low: View, w: number, h: number, then: number | null = null): HolesAsk {
  const { cycle, rails } = state;
  const lens = lensOf(state);
  const size = low.s / (low.k / lens);
  const traits = view.z >= ZOOM.smudgeFrom ? traitsOf(cycle) : NO_TRAITS;
  const dwarfs = DWARFS.on ? dwarfsOf(cycle) : null;
  const flags = MEET.on ? (pairsAt(state)?.flags ?? null) : null;
  const f = then ?? rails.f;
  const ground = state.ground === 0 ? pixel(0, 0, 0) : state.ground;
  // (The whole map stays the whole map as it spreads.)
  const whole = Math.abs(view.z * view.k - 1) < 1e-9;
  // (Near by each galaxy is seen at a depth of its own, and the holes lie lowest of all.)
  const height = heightOf(view.z, view.lift);
  const open = view.z >= ZOOM.smudgeFrom ? openAt(height) : 0;
  const lifts = open > 0 ? liftsOf(cycle).lift : null;
  const zoomAt = (i: number): number => (lifts === null ? view.z : zoomOf(height, lifts[i]) || low.z * 4);
  return {
    ...(lifts === null ? {} : { deep: (i: number) => Math.min(4, zoomAt(i) / low.z) }),
    w, h, f, minutes: state.minutes, ground, s: low.s, flat: null, of: cycle,
    cell: (x, y) => ({ x: x * low.s - low.ox, y: y * low.s - low.oy }),
    disc: (mass, grown) => discOf(mass, size, h) * grown, grown: (k) => grownOf(cycle, f, k),
    ink: (i) => (then === null ? inkOf(state, i, null, 0, dwarfs) : inkThen(state, i, dwarfs, then)), size: (i) => (traits.length > i ? smudgeRadius(zoomAt(i), traits[i]) * longOf(zoomAt(i)) * 0.7 : 0.6),
    one: (i) => flags !== null && (then === null ? flags[i] !== 0 && oneWith(state, i) !== i : oneWithAt(state, i, then)),
    // (Shown once but filling the picture, the map still has its holes at either border: every copy that shows is drawn, so none leaves at one side to come in at the other.)
    ...(low.free || (low.s * W >= w && low.s * H >= h) ? { ws: low.s * W, hs: low.s * H } : { ws: 0, hs: 0 }), near: view.z >= ZOOM.smudgeFrom,
    at: (t) => {
      const k = mapSpread(state.n, t) * lens;
      const seen = k === view.k ? view : viewAt(w, h, { x: view.cx, y: view.cy, z: whole ? 1 / k : view.z, lift: view.lift }, k);
      return holesAsk(state, seen, k === view.k ? low : lowView(w, h, seen), w, h, t);
    },
    look: [w, h, whole ? 'whole' : view.z, view.cx, view.cy, view.lift, lens, state.minutes, ground, state.palette, SEEING.layer],
  };
}
export const holeDisc = (cycle: Cycle & HolePlaces, rails: SeenRails, k: number, s: number, h = 0): number => (rails.flat === true ? darkDisc(cycle, rails, k, rails.holeMass[k], s, h) : discOf(rails.holeMass[k], s, h) * grownOf(cycle, rails.f, k));
/** THE DRAWING OUT: a hole's disc grows evenly from what it was at the turn to a great dark's (`mass-draw.ts`), which goes by the map's width on the screen: `s` is the size zoom's cells, the places' are `MASS_K` times as many. */
function darkDisc(cycle: Cycle & HolePlaces, rails: SeenRails, k: number, mass: number, s: number, h: number): number {
  return greatDisc(rails.f, mass, heartShareAt(rails.f, cycle.holes[k].born, cycle.holes[k].id, cycle.n), s, h, MASS_K.is);
}
/** How much further apart the places are drawn than at the size zoom, in the pane being drawn (one of PARALLEL's: 1). */
const MASS_K = { is: 1 };

/**
 * The goo's rows `y0` to `y1` (not included) into `layer`, from the counts `density`: smoothed a little (1-2-1 each way),
 * then cut to four tones with an ordered dither. Measured against every goo dot spread evenly, swallowed ones included, so
 * the sky darkens as the holes take it.
 */
function drawGoo(state: CyclicalState, w: number, h: number, s: number, y0: number, y1: number, density: Float32Array, layer: Uint32Array, bx = 0, by = 0): void {
  const goo = state.cycle.goo;
  const smoothed = state.smoothed;
  // The rows' own, and one each side for the smoothing down the screen.
  for (let y = Math.max(0, y0 - 1); y <= Math.min(h - 1, y1); y += 1) {
    const row = y * w;
    for (let x = 0; x < w; x += 1) {
      const left = x > 0 ? density[row + x - 1] : density[row + x];
      const right = x < w - 1 ? density[row + x + 1] : density[row + x];
      smoothed[row + x] = left + 2 * density[row + x] + right;
    }
  }
  // The even spread: every goo dot over the whole universe's cells (W*H*s*s), times the 4 and the 4 of the blur.
  const even = (goo.n / (W * H * s * s)) * 16;
  const full = even > 0 ? 1 / (even * GOO_FULL) : 0;
  const tones = GOO_TONES.length;
  for (let y = y0; y < y1; y += 1) {
    const row = y * w;
    const up = y > 0 ? row - w : row;
    const down = y < h - 1 ? row + w : row;
    const b = ((y + by) & 3) << 2;
    for (let x = 0; x < w; x += 1) {
      const sum = smoothed[up + x] + 2 * smoothed[row + x] + smoothed[down + x];
      const level = sum === 0 ? 0 : Math.min(tones, Math.floor(sum * full * tones + BAYER[b + ((x + bx) & 3)]));
      layer[row + x] = level > 0 ? state.gooLut[level - 1] : 0;
    }
  }
}

/**
 * The goo zoomed in (`view.g` cells a square): counted on the coarse grain, smoothed 1-2-1 each way there, then read back at
 * every cell between the four nearest squares and cut to the same four tones with the same dither. So a knot's goo is the same
 * soft density at any zoom rather than a scatter of single dots. The whole of it each frame (the camera moves it anyway).
 */
function drawCoarse(state: CyclicalState, view: View, w: number, h: number): void {
  const { g, cw, ch, s } = view;
  const density = state.density;
  const across = state.smoothed;
  if (state.coarse.length !== cw * ch) state.coarse = new Float32Array(cw * ch);
  const coarse = state.coarse;
  for (let y = 0; y < ch; y += 1) {
    const row = y * cw;
    for (let x = 0; x < cw; x += 1) {
      const left = x > 0 ? density[row + x - 1] : density[row + x];
      const right = x < cw - 1 ? density[row + x + 1] : density[row + x];
      across[row + x] = left + 2 * density[row + x] + right;
    }
  }
  for (let y = 0; y < ch; y += 1) {
    const row = y * cw;
    const up = y > 0 ? row - cw : row;
    const down = y < ch - 1 ? row + cw : row;
    for (let x = 0; x < cw; x += 1) coarse[row + x] = across[up + x] + 2 * across[row + x] + across[down + x];
  }
  const even = (state.cycle.goo.n / (W * H * s * s)) * 16 * g * g;
  const full = even > 0 ? 1 / (even * GOO_FULL) : 0;
  const tones = GOO_TONES.length;
  const layer = state.gooLayer;
  const lut = state.gooLut;
  // DEPTH: from about zoom 6 the tone follows the window's own field (its ranks, so every tone takes about a fifth of it) and
  // seeded finer wisps ride on it, eased in with the zoom (`e`) so nothing jumps. The fixed scale clipped a thick web at its top tone.
  const e = smooth((view.z - SLAB.from) / (SLAB.full - SLAB.from));
  const ranks = e > 0 ? ranksOf(state) : RANKS_NONE;
  const invEven = even > 0 ? 1 / even : 0;
  let lo = 0;
  let span = 0;
  const at = (x: number, y: number): number => {
    const gy = Math.min(ch - 1, Math.max(0, (y + 0.5) / g - 0.5));
    const gx = Math.min(cw - 1, Math.max(0, (x + 0.5) / g - 0.5));
    const y0 = Math.floor(gy);
    const x0 = Math.floor(gx);
    const y1 = Math.min(ch - 1, y0 + 1);
    const x1 = Math.min(cw - 1, x0 + 1);
    const top = coarse[y0 * cw + x0] + (coarse[y0 * cw + x1] - coarse[y0 * cw + x0]) * (gx - x0);
    const bottom = coarse[y1 * cw + x0] + (coarse[y1 * cw + x1] - coarse[y1 * cw + x0]) * (gx - x0);
    return top + (bottom - top) * (gy - y0);
  };
  if (e > 0) {
    lo = Infinity;
    let hi = -Infinity;
    for (let y = 0; y < h; y += 8) {
      for (let x = 0; x < w; x += 8) {
        const v = at(x, y);
        if (v < lo) lo = v;
        if (v > hi) hi = v;
      }
    }
    span = hi - lo;
    CDF.fill(0);
    let n = 0;
    for (let y = 0; y < h; y += 8) {
      for (let x = 0; x < w; x += 8) {
        CDF[span > 0 ? Math.min(CDF_BINS - 1, Math.floor(((at(x, y) - lo) / span) * CDF_BINS)) : 0] += 1;
        n += 1;
      }
    }
    let run = 0;
    for (let j = 0; j < CDF_BINS; j += 1) {
      const here = CDF[j];
      CDF[j] = (run + here / 2) / n;
      run += here;
    }
  }
  const spacing = Math.max(2, s * SLAB.wisp);
  const inv1 = 1 / spacing;
  const inv2 = inv1 * SLAB.finer;
  const wx = view.ox;
  const wy = view.oy;
  if (WISPS.length < (w >> 1) + 2) WISPS = new Float32Array((w >> 1) + 2);
  if (SUMS.length < (w >> 2) + 2) SUMS = new Float32Array((w >> 2) + 2);
  if (e > 0) {
    // The tone is worked out once for each 2 by 2 cells (the field and the wisps are wider than that), the dither tells the four apart.
    // The wisps are fixed to the universe: made again only when the view moves.
    const bw = (w >> 1) + 1;
    const wkey = `${view.key} ${inv1}`;
    const rows = (h >> 1) + 1;
    if (WISP_KEY !== wkey || WISP_FIELD.length !== bw * rows || (WISP_COARSE && WISP_STILL > 0)) {
      // While the view moves (a zoom, a glide) the field is made for each 4 by 4 cells and copied (a quarter of the work); the frame
      // after it comes to rest the full one is made.
      const moving = WISP_KEY !== wkey || WISP_FIELD.length !== bw * rows;
      if (WISP_FIELD.length !== bw * rows) WISP_FIELD = new Float32Array(bw * rows);
      WISP_KEY = wkey;
      WISP_COARSE = moving;
      WISP_STILL = 0;
      const step = moving ? 2 : 1;
      for (let yb = 0; yb < rows; yb += step) {
        const py = yb * 2 + 1 + wy;
        for (let xb = 0; xb < bw; xb += step) {
          const px = xb * 2 + 1 + wx;
          const v = (ridge(px * inv1, py * inv1) + 0.6 * ridge(px * inv2 + 17.3, py * inv2 + 5.1)) / 1.6 - 0.5;
          WISP_FIELD[yb * bw + xb] = v;
          if (moving) {
            if (xb + 1 < bw) WISP_FIELD[yb * bw + xb + 1] = v;
            if (yb + 1 < rows) {
              WISP_FIELD[(yb + 1) * bw + xb] = v;
              if (xb + 1 < bw) WISP_FIELD[(yb + 1) * bw + xb + 1] = v;
            }
          }
        }
      }
    } else if (WISP_COARSE) WISP_STILL += 1;
    const wisps = WISP_FIELD;
    for (let y = 0; y < h; y += 1) {
      const row = y * w;
      const b = (y & 3) << 2;
      if ((y & 1) === 0) {
        for (let xb = 0; xb << 1 < w; xb += 1) {
          const x = xb << 1;
          // The field is read once for each 4 by 4 cells.
          if ((xb & 1) === 0 && (y & 3) === 0) SUMS[xb >> 1] = at(x + 2, y + 2);
          const sum = SUMS[xb >> 1];
          const old = sum <= 0 ? 0 : Math.min(1, sum * full) * tones;
          // The rank among the whole cosmos's (once an age), with at most a quarter of the lift from this window's own.
          const rv = CDF[span > 0 ? Math.max(0, Math.min(CDF_BINS - 1, Math.floor(((sum - lo) / span) * CDF_BINS))) : 0];
          const r = sum * invEven;
          const rg = ranks[Math.min(RANK_BINS - 1, ((r / (r + 2)) * RANK_BINS) | 0)];
          const rk = rg + SLAB.view * (rv - rg);
          const wisp = wisps[(y >> 1) * bw + xb];
          const next = (rk - SLAB.black) * SLAB.rise + SLAB.wisps * wisp * (0.2 + rk);
          WISPS[xb] = old + (next - old) * e;
        }
      }
      for (let x = 0; x < w; x += 1) {
        const v = WISPS[x >> 1];
        const level = v < SLAB.floor ? 0 : (v + BAYER[b + (x & 3)]) | 0;
        layer[row + x] = level > 0 ? lut[(level > tones ? tones : level) - 1] : 0;
      }
    }
    return;
  }
  // The fixed scale: each column's squares and share worked out once (not for every cell of every row).
  if (COLS.length < w) {
    COLS = new Int32Array(w);
    COLT = new Float32Array(w);
  }
  for (let x = 0; x < w; x += 1) {
    const gx = Math.min(cw - 1, Math.max(0, (x + 0.5) / g - 0.5));
    const x0 = Math.floor(gx);
    COLS[x] = x0;
    COLT[x] = gx - x0;
  }
  const scale = full * tones;
  for (let y = 0; y < h; y += 1) {
    const gy = Math.min(ch - 1, Math.max(0, (y + 0.5) / g - 0.5));
    const y0 = Math.floor(gy);
    const ty = gy - y0;
    const r0 = y0 * cw;
    const r1 = Math.min(ch - 1, y0 + 1) * cw;
    const b = (y & 3) << 2;
    const row = y * w;
    for (let x = 0; x < w; x += 1) {
      const x0 = COLS[x];
      const x1 = x0 + 1 < cw ? x0 + 1 : x0;
      const tx = COLT[x];
      const a = coarse[r0 + x0];
      const c = coarse[r1 + x0];
      const top = a + (coarse[r0 + x1] - a) * tx;
      const bottom = c + (coarse[r1 + x1] - c) * tx;
      const sum = top + (bottom - top) * ty;
      let level = sum <= 0 ? 0 : (sum * scale + BAYER[b + (x & 3)]) | 0;
      if (level > tones) level = tones;
      layer[row + x] = level > 0 ? lut[level - 1] : 0;
    }
  }
}

let COLS = new Int32Array(0);
let COLT = new Float32Array(0);
// `view`: the most of the window's own ranks a tone takes (a quarter), the rest from the whole cosmos's. Below rank `black` the
// cell is the background; above it the rank climbs `rise` tones to the top. `floor`: under it the cell stays the background.
const SLAB = { from: 1.2, full: 5, wisp: 0.0009, finer: 2.3, wisps: 1.5, view: 0.25, black: 0.5, rise: 7, floor: 0.2 };

// The whole cosmos's own ranks (7b): the goo counted on a fixed grid over the universe, smoothed as the picture's counts are, and
// the density (against an even spread) ranked, once for each age (a fiftieth of the cycle), not once for each view. A void then
// ranks low whichever window it is looked at through, so it stays the background.
const RANK = { w: 256, h: 128, every: 0.02 };
const RANK_BINS = 256;
const RANKS_NONE = new Float32Array(RANK_BINS);
const RANKS = new WeakMap<object, { bucket: number; ranks: Float32Array }>();
const RANK_COUNT = new Float32Array(RANK.w * RANK.h);
const RANK_ACROSS =new Float32Array(RANK.w * RANK.h);
function ranksOf(state: CyclicalState): Float32Array {
  const cycle = state.cycle;
  const bucket = Math.floor(state.rails.f / RANK.every);
  const had = RANKS.get(cycle);
  if (had !== undefined && had.bucket === bucket) return had.ranks;
  const { w, h } = RANK;
  const rails = state.rails;
  const n = cycle.goo.n;
  RANK_COUNT.fill(0);
  for (let i = 0; i < n; i += 1) {
    if (rails.gooIn[i] === 1) continue;
    const x = Math.floor((((rails.gooX[i] % W) + W) % W) * (w / W)) % w;
    const y = Math.floor((((rails.gooY[i] % H) + H) % H) * (h / H)) % h;
    RANK_COUNT[y * w + x] += dustShown(cycle, i, rails.t);
  }
  for (let y = 0; y < h; y += 1) {
    for (let x = 0; x < w; x += 1) {
      RANK_ACROSS[y * w + x] = RANK_COUNT[y * w + ((x + w - 1) % w)] + 2 * RANK_COUNT[y * w + x] + RANK_COUNT[y * w + ((x + 1) % w)];
    }
  }
  const even = n > 0 ? (16 * n) / (w * h) : 0;
  const hist = new Float32Array(RANK_BINS);
  for (let y = 0; y < h; y += 1) {
    const up = ((y + h - 1) % h) * w;
    const down = ((y + 1) % h) * w;
    for (let x = 0; x < w; x += 1) {
      const sum = RANK_ACROSS[up + x] + 2 * RANK_ACROSS[y * w + x] + RANK_ACROSS[down + x];
      const r = even > 0 ? sum / even : 0;
      hist[Math.min(RANK_BINS - 1, ((r / (r + 2)) * RANK_BINS) | 0)] += 1;
    }
  }
  const ranks = had?.ranks ?? new Float32Array(RANK_BINS);
  let run = 0;
  for (let j = 0; j < RANK_BINS; j += 1) {
    ranks[j] = (run + hist[j] / 2) / (w * h);
    run += hist[j];
  }
  RANKS.set(cycle, { bucket, ranks });
  return ranks;
}
let WISPS = new Float32Array(0);
let SUMS = new Float32Array(0);
let WISP_FIELD = new Float32Array(0);
let WISP_KEY = '';
let WISP_COARSE = false;
let WISP_STILL = 0;
const CDF_BINS = 128;
const CDF = new Float32Array(CDF_BINS);
const WISP_TABLE = (() => {
  const t = new Uint8Array(64 * 64);
  for (let i = 0; i < t.length; i += 1) t[i] = Math.floor(rank(i * 7919 + 101) * 256);
  return t;
})();
/** A ridge of value noise at (u, v) lattice units: 1 along the curves where the noise is mid-way, 0 away from them. */
function ridge(u: number, v: number): number {
  const iu = Math.floor(u);
  const iv = Math.floor(v);
  const fu = u - iu;
  const fv = v - iv;
  const su = fu * fu * (3 - 2 * fu);
  const sv = fv * fv * (3 - 2 * fv);
  const a = iu & 63;
  const b = (iu + 1) & 63;
  const c = (iv & 63) << 6;
  const d = ((iv + 1) & 63) << 6;
  const top = WISP_TABLE[c + a] + (WISP_TABLE[c + b] - WISP_TABLE[c + a]) * su;
  const bottom = WISP_TABLE[d + a] + (WISP_TABLE[d + b] - WISP_TABLE[d + a]) * su;
  const n = (top + (bottom - top) * sv) / 255;
  return 1 - Math.abs(2 * n - 1);
}

/**
 * A whole number's place in a fixed shuffle, 0 to 1: which matter dots stay when the universe is drawn small. A full mix: a
 * plain multiply kept every so-many dots of the lattice, and the kept ones stood in diagonal streaks.
 */
function rank(i: number): number {
  let k = Math.imul(i ^ (i >>> 16), 0x7feb352d);
  k = Math.imul(k ^ (k >>> 15), 0x846ca68b);
  return ((k ^ (k >>> 16)) >>> 0) / 4294967296;
}
/** A square's turn in the dissolve into the next cycle, 0 to 1 (a fixed scatter, so no pattern shows). */
function turnOf(x: number, y: number): number {
  let k = Math.imul(x, 0x27d4eb2d) ^ Math.imul(y, 0x165667b1);
  k = Math.imul(k ^ (k >>> 15), 0x85ebca6b);
  return ((k ^ (k >>> 13)) >>> 0) / 4294967296;
}

/** `v` folded into 0 to `span`. */
const round = (v: number, span: number): number => v - span * Math.floor(v / span);
const fold = foldOn;

/**
 * Every `parts`-th goo dot from `part` moved: those that changed square on the small count's grid move their count, and
 * mark their rows. Nothing while the count isn't for these rails and this screen (`drawSmall` then counts afresh).
 */
function sliceSmall(small: Small, rails: RailState, w: number, h: number, part: number, parts: number): void {
  const { s } = viewOf(w, h);
  const tw = Math.max(1, Math.ceil(W * s - 1e-9));
  const th = Math.max(1, Math.ceil(H * s - 1e-9));
  const n = rails.gooIn.length;
  if (small.rails !== rails || small.tw !== tw || small.th !== th || small.cell.length !== n) return;
  const count = small.count;
  const cell = small.cell;
  const dirty = small.dirty;
  const kx = tw / W;
  const ky = th / H;
  for (let i = part; i < n; i += parts) {
    let now = -1;
    if (rails.gooIn[i] !== 1) {
      const x = Math.min(tw - 1, rails.gooX[i] * kx) | 0;
      const y = Math.min(th - 1, rails.gooY[i] * ky) | 0;
      now = y * tw + x;
    }
    const was = cell[i];
    if (now === was) continue;
    if (was >= 0) {
      count[was] -= 1;
      dirty[(was / tw) | 0] = 1;
      small.outside -= 1;
    }
    if (now >= 0) {
      count[now] += 1;
      dirty[(now / tw) | 0] = 1;
      small.outside += 1;
    }
    cell[i] = now;
  }
}

/**
 * The universe drawn at `sigma` of its size (under 1), tiled across the screen (it is periodic), centred as at full size:
 * the zoom into the next cycle, and the new cycle spreading back out. The same goo, matter and holes as at full size:
 * - the goo counted on the universe's full-size grid, which never changes, and each screen square reading the patch of it
 *   that it covers, weighted as the full-size picture smooths it (1-2-1 each way at full size); so its tones are the
 *   full-size ones however small the universe is, and as the scale changes the patches slide smoothly over a grid that
 *   holds still. (Counted on a grid of the shrunken universe's own size, every whole square of change sorted the goo
 *   afresh, and a fifth of the screen flickered at once three times a second);
 * - the matter thinned to `sigma` squared (a fixed share, the same dots each frame), so the screen holds as many lit
 *   squares as at full size and not a solid sheet of them;
 * - every hole at every copy of it on the screen: its disc and its light shrink with it, until each is a dot of faint
 *   light, the size of dust. The six biggest bend what is behind them, every copy, while their rings are a square or more
 *   and there is anything outside the holes to bend (at Luke's POINT B there is none: "The holes take it too").
 */
// Through a camera (SANDBOX's zoom and pan): `cam` scales it further and moves its middle; at the home camera every number is
// the one it always was.
function drawSmall(state: CyclicalState, small: Small, cycle: Cycle & HolePlaces, rails: RailState, sigma: number, out: Uint32Array, w: number, h: number, cam: Cam = HOME_CAM): void {
  const { s } = viewOf(w, h);
  const ss = s * sigma * cam.z;
  const tw = Math.max(1, Math.ceil(W * s - 1e-9));
  const th = Math.max(1, Math.ceil(H * s - 1e-9));
  const goo = cycle.goo;
  const tones = GOO_TONES.length;

  // The goo on the full-size grid (counted afresh only for a new moment or screen; the steps keep it), and summed along the
  // rows that changed.
  if (!(small.rails === rails && small.tw === tw && small.th === th && small.cell.length === goo.n)) {
    if (small.count.length !== tw * th) {
      small.count = new Int32Array(tw * th);
      small.pre = new Int32Array((tw + 1) * th);
    }
    if (small.cell.length !== goo.n) small.cell = new Int32Array(goo.n);
    if (small.dirty.length !== th) small.dirty = new Uint8Array(th);
    small.count.fill(0);
    small.cell.fill(-1);
    small.dirty.fill(1);
    small.outside = 0;
    small.rails = rails;
    small.tw = tw;
    small.th = th;
    sliceSmall(small, rails, w, h, 0, 1);
  }
  const dirty = small.dirty;
  for (let y = 0; y < th; y += 1) {
    if (dirty[y] === 0) continue;
    dirty[y] = 0;
    const count = small.count;
    const pre = small.pre;
    const from = y * tw;
    const to = y * (tw + 1);
    pre[to] = 0;
    for (let x = 0; x < tw; x += 1) pre[to + x + 1] = pre[to + x] + count[from + x];
  }

  if (small.outside === 0 || DARK.look !== 'goo') out.fill(0);
  else {
    // Each screen column's span of the grid: the squares it covers, [e0, e1), and one more each side for the smoothing.
    if (small.cols.length !== 4 * w) small.cols = new Int32Array(4 * w);
    if (small.rows.length !== 4 * h) small.rows = new Int32Array(4 * h);
    const per = 1 / (sigma * cam.z);
    const span = (k: number, size: number, cells: number, whole: number, middle: number, edges: Int32Array): void => {
      const a = (((k - size / 2) / ss + middle) * cells) / whole;
      const e0 = Math.floor(a + 1e-9);
      const e1 = Math.max(e0 + 1, Math.floor(a + per + 1e-9));
      edges[4 * k] = e0 - 1;
      edges[4 * k + 1] = e0;
      edges[4 * k + 2] = e1;
      edges[4 * k + 3] = e1 + 1;
    };
    for (let x = 0; x < w; x += 1) span(x, w, tw, W, cam.x, small.cols);
    for (let y = 0; y < h; y += 1) span(y, h, th, H, cam.y, small.rows);
    // Along: each grid row's weighted sum over each screen column's span (an edge past the grid comes round: it is periodic).
    if (small.hor.length !== th * w) {
      small.hor = new Int32Array(th * w);
      small.down = new Int32Array((th + 1) * w);
    }
    const pre = small.pre;
    const hor = small.hor;
    const cols = small.cols;
    // An edge past the grid: how many whole rows round (`wraps`, counted once a column, with the four edges' signs) and where
    // in the row it lands (the edge itself, folded back into the grid).
    if (small.wraps.length !== w) {
      small.wraps = new Int32Array(w);
      small.widths = new Int32Array(w);
    }
    const wraps = small.wraps;
    const widths = small.widths;
    for (let x = 0; x < w; x += 1) {
      const c = 4 * x;
      widths[x] = cols[c + 2] - cols[c + 1];
      let q = 0;
      for (let j = 0; j < 4; j += 1) {
        const e = cols[c + j];
        const turns = Math.floor(e / tw);
        q += j === 0 || j === 1 ? -turns : turns;
        cols[c + j] = e - turns * tw;
      }
      wraps[x] = q;
    }
    for (let y = 0; y < th; y += 1) {
      const at = y * (tw + 1);
      const total = pre[at + tw];
      const row = y * w;
      for (let x = 0; x < w; x += 1) {
        const c = 4 * x;
        hor[row + x] = wraps[x] * total + pre[at + cols[c + 3]] - pre[at + cols[c]] + pre[at + cols[c + 2]] - pre[at + cols[c + 1]];
      }
    }
    // Down: those summed down each screen column, then each screen row's weighted span of them.
    const down = small.down;
    for (let x = 0; x < w; x += 1) down[x] = 0;
    for (let y = 0; y < th; y += 1) {
      const row = y * w;
      for (let x = 0; x < w; x += 1) down[row + w + x] = down[row + x] + hor[row + x];
    }
    // The weights: (2 cx + 2) across times (2 cy + 2) down (at full size, one square each way, the full size's 16), against
    // the even spread, to the tones: worked out once a column (`scale`) and once a row.
    const even = goo.n / (tw * th);
    const scale = small.scale.length === w ? small.scale : (small.scale = new Float32Array(w));
    for (let x = 0; x < w; x += 1) scale[x] = tones / ((2 * widths[x] + 2) * even * GOO_FULL);
    const last = th * w;
    const rows = small.rows;
    const lut = state.gooLut;
    for (let y = 0; y < h; y += 1) {
      const r = 4 * y;
      const b = (y & 3) << 2;
      const q0 = Math.floor(rows[r] / th);
      const q1 = Math.floor(rows[r + 1] / th);
      const q2 = Math.floor(rows[r + 2] / th);
      const q3 = Math.floor(rows[r + 3] / th);
      const o0 = (rows[r] - q0 * th) * w;
      const o1 = (rows[r + 1] - q1 * th) * w;
      const o2 = (rows[r + 2] - q2 * th) * w;
      const o3 = (rows[r + 3] - q3 * th) * w;
      const q = q3 - q0 + q2 - q1;
      const across = 1 / (2 * (rows[r + 2] - rows[r + 1]) + 2);
      const row = y * w;
      for (let x = 0; x < w; x += 1) {
        const sum = q * down[last + x] + down[o3 + x] - down[o0 + x] + down[o2 + x] - down[o1 + x];
        const level = sum <= 0 ? 0 : (sum * scale[x] * across + BAYER[b + (x & 3)]) | 0;
        out[row + x] = level <= 0 ? 0 : lut[(level > tones ? tones : level) - 1];
      }
    }
  }

  // The matter, thinned, at every copy.
  const pw = W * ss;
  const ph = H * ss;
  const keep = Math.min(1, sigma * cam.z * (sigma * cam.z));
  const lut = state.matterLut;
  let matterOut = false;
  for (let i = 0; i < cycle.matter.n; i += 1) {
    if (rails.matterIn[i] === 1) continue;
    matterOut = true;
    if (rank(i) >= keep) continue;
    const colour = lut[Math.round(rails.potential[i] * (POTENTIAL_STEPS - 1)) * BRIGHT_STEPS + Math.round(Math.min(1, Math.sqrt(rails.friction[i] * BURN_FULL)) * (BRIGHT_STEPS - 1))];
    const x0 = fold((rails.matterX[i] - cam.x) * ss + w / 2, pw);
    const y0 = fold((rails.matterY[i] - cam.y) * ss + h / 2, ph);
    for (let y = y0; y < h; y += ph) {
      const row = (y | 0) * w;
      for (let x = x0; x < w; x += pw) out[row + (x | 0)] = colour;
    }
  }

  // The holes, at every copy: the six biggest bend first, then every disc and its light.
  const born = bornBySize(cycle, rails);
  if (small.outside > 0 || matterOut) {
    for (let j = 0; j < Math.min(state.lenses, born.length); j += 1) {
      const k = born[j];
      const ring = holeDisc(cycle, rails, k, ss) * RING;
      if (!(ring >= 1)) continue;
      const x0 = fold((rails.holeX[k] - cam.x) * ss + w / 2, pw);
      const y0 = fold((rails.holeY[k] - cam.y) * ss + h / 2, ph);
      for (let cy = y0 - ph * Math.ceil(ring / ph); cy < h + ring; cy += ph) {
        for (let cx = x0 - pw * Math.ceil(ring / pw); cx < w + ring; cx += pw) bendSky(out, w, h, cx, cy, ring, lensUnit);
      }
    }
  }
  for (const k of born) {
    const r = holeDisc(cycle, rails, k, ss);
    const glow = Math.max(1, GLOW_LEAST * sigma, r * GLOW_SPAN) * comeOf(cycle, rails.f, k);
    const reach = r + glow;
    const r2 = r * r;
    const reach2 = reach * reach;
    const x0 = fold((rails.holeX[k] - cam.x) * ss + w / 2, pw);
    const y0 = fold((rails.holeY[k] - cam.y) * ss + h / 2, ph);
    for (let cy = y0 - ph * Math.ceil(reach / ph); cy < h + reach; cy += ph) {
      const ya = Math.max(0, Math.floor(cy - reach));
      const yb = Math.min(h - 1, Math.ceil(cy + reach));
      if (ya > yb) continue;
      for (let cx = x0 - pw * Math.ceil(reach / pw); cx < w + reach; cx += pw) {
        const xa = Math.max(0, Math.floor(cx - reach));
        const xb = Math.min(w - 1, Math.ceil(cx + reach));
        for (let y = ya; y <= yb; y += 1) {
          const dy = y + 0.5 - cy;
          const row = y * w;
          for (let x = xa; x <= xb; x += 1) {
            const dx = x + 0.5 - cx;
            const d2 = dx * dx + dy * dy;
            if (d2 <= r2) out[row + x] = HOLE;
            else if (d2 < reach2 && out[row + x] === 0) {
              const fade = 1 - (Math.sqrt(d2) - r) / glow;
              const level = Math.min(tones, Math.floor(fade * fade * tones + BAYER[((y & 3) << 2) + (x & 3)] - 0.25));
              if (level > 0) out[row + x] = state.gooLut[level - 1];
            }
          }
        }
      }
    }
  }
}

/**
 * ONE LOOK (Luke, 2026-12-12): a black hole bends the sky the one way UNSEEN's GRID 4 does, whatever the GRID. The lens's sizes
 * (`lensing.ts`) are set in cells; this is how many of the GRID's cells make one of GRID 4's, so a finer GRID does not shrink the bend
 * or send a great hole through `bendRim` where GRID 4 uses `bendSky`.
 */
let lensUnit = 1;
/** SHOW VIEW is up: the holes a reader dropped are not drawn (they are all still there, and drawn again when it goes). Set as each picture begins. */
let dropsHidden = false;
export function renderCyclical(state: CyclicalState, pixels: Uint32Array, palette: Palette, env: EngineEnv, values?: Values): void {
  dropsHidden = values?.showing === true;
  SHEET.flat = state.rails.flat === true;
  if (values) lensUnit = 4 / Math.max(1, num(values, 'cell', 4));
  // The realm's pulse is read once for the frame, so it lands on the same frame in every pane. Under reduced motion there is
  // none (coordinator-1206): the one still frame (`env.still`) would otherwise keep a pulse caught in it until the next knob.
  // It stays on the real clock whatever SANDBOX's time does (coordinator-1206: no flicker sixty times a minute at x1M).
  const real = CYCLICAL_CLOCK.now();
  const pulse = env.still === true ? 0 : realmGlow(real);
  const since = env.still === true ? -1 : sincePulse(real);
  wave.run = waveRun(since);
  wave.strength = waveStrength(since);
  setSparkle(state, env, real);
  const k = panesShown(state);
  for (let i = 1; i < k; i += 1) greatAhead(state.panes[i - 1].cycle);
  if (k === 1) {
    renderPane(state, pixels, palette, env, pulse, viewAt(env.w, env.h, camOf(state, 1), spreadOf(state)), true);
    watchFrame(state, values);
    return;
  }
  const { w, h } = env;
  for (let i = 0; i < k; i += 1) {
    const pane = i === 0 ? state : state.panes[i - 1];
    const { x0, pw, turned, bw, bh } = paneBox(w, h, k, i);
    if (pane.buf.length !== bw * bh) pane.buf = new Uint32Array(bw * bh);
    const buf = pane.buf;
    // (Each pane has a moment of its own: whether the map goes round is that one's, THE DRAWING OUT.)
    SHEET.flat = pane.rails.flat === true;
    renderPane(pane, buf, palette, { ...env, w: bw, h: bh }, pulse, viewAt(bw, bh, HOME_CAM), false);
    if (turned) {
      // On its side: the pane's column x is the buffer's row x.
      for (let y = 0; y < h; y += 1) {
        const row = y * w + x0;
        for (let x = 0; x < pw; x += 1) pixels[row + x] = buf[x * bw + y];
      }
    } else for (let y = 0; y < h; y += 1) pixels.set(buf.subarray(y * bw, y * bw + pw), y * w + x0);
  }
  SHEET.flat = state.rails.flat === true;
  // The panes' dividers: a dotted line in the theme's ink, every other cell down the first column of each pane after the first
  // (a tile line, not a drawing).
  const ink = mix(state.ground === 0 ? pixel(0, 0, 0) : state.ground, dye(palette, 'moon-ink'), DIVIDER);
  for (let i = 1; i < k; i += 1) {
    const x = paneBox(w, h, k, i).x0;
    for (let y = 0; y < h; y += 2) pixels[y * w + x] = ink;
  }
  watchFrame(state, values);
}

/** How far from the ground toward moon-ink the panes' dotted dividers are. */
const DIVIDER = 0.6;

/** The dots one size larger: the page lays the new grid, and the same sky gets ready on it; it is judged again after that. */
function growDots(root: Root): void {
  AUTO.dots = true;
  hold(GOVERNOR, AUTO.level);
  root.watched = undefined;
}

/**
 * AUTO's ladder (`AUTO`): this frame's time (from its first step to the end of its picture) is fed to the governor, which says
 * when DETAIL steps down or back up.
 */
function watchFrame(state: CyclicalState, values: Values | undefined): void {
  const root = state.root;
  const from = root.frameFrom;
  root.frameFrom = -1;
  if (!AUTO.on || values === undefined || (values.detail !== 'auto' && (AUTO.dots || !mayGrow(values))) || from < 0) return;
  // SANDBOX's own time (x1M, a scrub, WATCH THE CYCLE) and the glide back move the whole sky at once each frame: not the calm
  // background's cost, so not counted (and the gap they leave starts the governor's window afresh: `JUMP_MS`).
  if (root.sandbox.on || gliding(root.sandbox.clock, CYCLICAL_CLOCK.now())) return;
  const t = CYCLICAL_CLOCK.perf();
  root.watched ??= t;
  if (!AUTO.dots && mayGrow(values) && t - root.watched >= AUTO.plain.from && (feed(PLAIN, t - from, t) ?? 0) > 0) return growDots(root);
  if (t - root.watched < AUTO.settles && t - from < 2 * AUTO.beat.ms) return;
  const moved = feed(GOVERNOR, t - from, t);
  if (moved === null) return;
  if (moved > AUTO.level && !AUTO.dots && mayGrow(values)) {
    growDots(root);
  } else AUTO.level = moved;
}

/** The web's gas where it is brightest: what falls into a hole somebody drops. */
const gasInk = (state: CyclicalState): number => state.matterLut[state.matterLut.length - 1];
/** A position on the screen and its copies one universe away each side, those within `reach` of the screen (`size` wide). */
function copiesOf(c: number, span: number, size: number, reach: number, free: boolean): number[] {
  if (!free || SHEET.flat) return [c];
  const c0 = fold(c, span);
  const out: number[] = [];
  for (const v of [c0 - span, c0, c0 + span]) if (v + reach >= 0 && v - reach < size) out.push(v);
  return out;
}

/**
 * One black hole: a black disc of radius `r` with a faint glow of light round it (the light that circles just outside it),
 * fading out over a few cells and dithered like the goo, so it reads as light, not a drawn line; it only lights empty sky.
 * (The map's until ONE BLACK HOLE, `one-hole-map.ts`, and still THE BLOCK's, `block-room.ts`, which has no rings yet.)
 * `lit`: the realm's pulse, lightening the ring toward `bright`, most next to the disc (light only).
 */
export function drawHole(state: CyclicalState, pixels: Uint32Array, w: number, h: number, cx: number, cy: number, r: number, lit: number, bright: number, floor: number, rippling = false, come = 1): void {
  if (rippling && wave.strength > 0) drawWave(pixels, w, h, cx, cy, r, bright, floor);
  const tones = GOO_TONES.length;
  // (`come`: a hole just born has its ring of light little by little, as its disc.)
  const span = ringOf(r) * come;
  const warm = r > BIGGEST_DISC * lensUnit && state.palette !== null ? dye(state.palette, RIM_DYE) : 0;
  const warmth = 0.6 * smooth(Math.min(1, Math.max(0, r / (BIGGEST_DISC * lensUnit) - 1) / RIM_COMES));
  const out = r + span;
  const x0 = Math.max(0, Math.floor(cx - out));
  const x1 = Math.min(w - 1, Math.ceil(cx + out));
  const y0 = Math.max(0, Math.floor(cy - out));
  const y1 = Math.min(h - 1, Math.ceil(cy + out));
  const r2 = r * r;
  const out2 = out * out;
  for (let y = y0; y <= y1; y += 1) {
    const dy = y + 0.5 - cy;
    for (let x = x0; x <= x1; x += 1) {
      const dx = x + 0.5 - cx;
      const d2 = dx * dx + dy * dy;
      if (d2 <= r2) pixels[y * w + x] = HOLE;
      else if (d2 < out2) {
        const fade = 1 - (Math.sqrt(d2) - r) / span;
        if (pixels[y * w + x] === 0) {
          const level = Math.min(tones, Math.floor(fade * fade * tones + BAYER[((y & 3) << 2) + (x & 3)] - 0.25));
          if (level > 0) pixels[y * w + x] = state.gooLut[level - 1];
        }
        if (lit > 0) pixels[y * w + x] = mix(pixels[y * w + x] === 0 ? floor : pixels[y * w + x], bright, lit * fade);
        if (warm !== 0) {
          // A great disc's rim: a thin warm dithered ring at its edge, four cells deep.
          const near = 1 - (Math.sqrt(d2) - r) / RIM_WARM;
          if (near > 0 && near * near * 1.2 > BAYER[((y & 3) << 2) + (x & 3)]) pixels[y * w + x] = mix(pixels[y * w + x] === 0 ? floor : pixels[y * w + x], warm, warmth * near);
        }
      }
    }
  }
}

/**
 * The wave a realm pulse leaves round a hole: one thin dotted ring (the dither, like the glow) that runs out to `AFTER.reach` discs,
 * fast and then ever slower, thinning out as it goes (`./momentum.ts`). It lights only empty sky. Light only, no shape.
 */
function drawWave(pixels: Uint32Array, w: number, h: number, cx: number, cy: number, r: number, bright: number, floor: number): void {
  const rr = r + r * AFTER.reach * wave.run;
  const lo = Math.max(0, rr - 1);
  const hi = rr + 1;
  const y0 = Math.max(0, Math.floor(cy - hi));
  const y1 = Math.min(h - 1, Math.ceil(cy + hi));
  const k = wave.strength * 0.5;
  for (let y = y0; y <= y1; y += 1) {
    const dy = y + 0.5 - cy;
    const outer = hi * hi - dy * dy;
    if (outer <= 0) continue;
    const inner = lo * lo - dy * dy;
    const xo = Math.sqrt(outer);
    const xi = inner > 0 ? Math.sqrt(inner) : 0;
    // The ring's two arcs on this row: left of the middle and right of it.
    for (let side = 0; side < 2; side += 1) {
      const a = side === 0 ? cx - xo : cx + xi;
      const b = side === 0 ? cx - xi : cx + xo;
      const xa = Math.max(0, Math.floor(a));
      const xb = Math.min(w - 1, Math.ceil(b));
      for (let x = xa; x <= xb; x += 1) {
        if (pixels[y * w + x] !== 0) continue;
        const dx = x + 0.5 - cx;
        const edge = 1 - Math.abs(Math.sqrt(dx * dx + dy * dy) - rr);
        if (edge > 0 && edge * wave.strength > BAYER[((y & 3) << 2) + (x & 3)]) pixels[y * w + x] = mix(floor, bright, k * edge);
      }
    }
  }
}

/**
 * A matter dot at the KNOT rung: a small smudge of its light, `r` cells round, thinning out to its edge by the dither. `part`: how
 * far it has turned into its shape (`shapeAt` has those grains of it).
 */
function smudgeAt(pixels: Uint32Array, w: number, h: number, cx: number, cy: number, r: number, colour: number, part = 0, trait = 0): void {
  const [gx, gy] = [Math.floor(cx), Math.floor(cy)];
  const x0 = Math.max(0, Math.floor(cx - r));
  const x1 = Math.min(w - 1, Math.ceil(cx + r));
  const y0 = Math.max(0, Math.floor(cy - r));
  const y1 = Math.min(h - 1, Math.ceil(cy + r));
  const r2 = r * r;
  let hit = r > SMUDGE_SURE;
  for (let y = y0; y <= y1; y += 1) {
    const dy = y + 0.5 - cy;
    const b = (y & 3) << 2;
    for (let x = x0; x <= x1; x += 1) {
      const dx = x + 0.5 - cx;
      const d2 = dx * dx + dy * dy;
      if (d2 >= r2) continue;
      const fade = 1 - d2 / r2;
      if (fade * fade > BAYER[b + (x & 3)] && (part === 0 || grainOf(x - gx, y - gy, trait + 3) >= part)) {
        pixels[y * w + x] = colour;
        hit = true;
      }
    }
  }
  // (So small that it fell between the dither's lit places: one cell, as the dot it was a roll ago. Till 2026-12-25 it went out there.)
  if (!hit && part === 0 && ONE_LIGHT.on && gx >= 0 && gx < w && gy >= 0 && gy < h) pixels[gy * w + gx] = colour;
}
/** Past this half a smudge always hits some. */
const SMUDGE_SURE = 3;

/** (Bits 11-15: how a spiral lies, `lieOf`.) A dot's trait: its galaxy's kind (bits 0-1: 0 dwarf, 1 spiral, 2 giant), 4: it has a heart, bits 3-7: its tilt (32 steps of a half turn), bits 8-10: its size (7b: 0.65 to 1.35 times the kind's, in eight steps). */
export const TRAIT_PLAIN = 1;
const NO_TRAITS = new Uint16Array(0);
const TRAITS = new WeakMap<object, Uint16Array>();
const TRAITS_LIVE = new WeakMap<object, Uint16Array>();

/** The trait of the galaxy in patch `patch`, of kind `kind` (HOME's is its own: `traitsOf`). */
export const traitOf = (kind: number, patch: number): number => kind | ((kind > 0 ? 1 : 0) << 2) | ((hash(CYCLICAL_SEED, 32, patch) & 31) << 3) | ((hash(CYCLICAL_SEED, 33, patch) & 7) << 8);
/** Each matter dot's trait byte, from the place its patch holds (made once with the cycle: about 2 ms over 18,000 dots at HIGH). */
export function traitsOf(cycle: Cycle): Uint16Array {
  const live = GALAXIES_LIVE.on;
  const kept = (live ? TRAITS_LIVE : TRAITS).get(cycle);
  if (kept) return kept;
  const places = placesOf(cycle);
  const m = cycle.matter;
  const out = new Uint16Array(m.n);
  // Home's few dots show the one galaxy it is (`structure.ts` homeSpec): a spiral with a heart, its kind's own size, leaning as it does.
  const home = 1 | (1 << 2) | ((hash(CYCLICAL_SEED, 32, patchIndexOf(W / 2, H / 2)) & 31) << 3);
  for (let i = 0; i < m.n; i += 1) {
    const patch = patchIndexOf(m.qx[i], m.qy[i]);
    out[i] = places.home[patch] === 1 ? home : traitOf(places.kind[patch], patch) | (live && places.kind[patch] === 1 ? lieStep(galaxySeed(cycle.u, cycle.n, m, i)) << 11 : 0);
  }
  (live ? TRAITS_LIVE : TRAITS).set(cycle, out);
  return out;
}

/** The smudges of one frame at the oval rung, gathered so that the farthest are drawn first. */
export type Crowd = {
  n: number;
  shaped: number;
  stood?: number;
  left?: number;
  /** UV1a: how many galaxies were stamped this frame, and their dots (the first `stamped`). */
  stamped?: number;
  stampedDots?: number[];
  stampedStamps?: Stamp[];
  x: Float32Array;
  y: Float32Array;
  r: Float32Array;
  colour: Uint32Array;
  trait: Uint16Array;
  zoom: Float32Array;
  /** UV1a: the matter dot (-1: none), and its light as `drawDeep` gave it (-1: its ink as it is). */
  dot: Int32Array;
  light: Float32Array;
};
export function newCrowd(): Crowd {
  return { n: 0, shaped: 0, x: new Float32Array(0), y: new Float32Array(0), r: new Float32Array(0), colour: new Uint32Array(0), trait: new Uint16Array(0), zoom: new Float32Array(0), dot: new Int32Array(0), light: new Float32Array(0) };
}
export function crowdAdd(c: Crowd, x: number, y: number, r: number, colour: number, trait: number, zoom: number, dot = -1, light = -1): void {
  if (c.n === c.x.length) {
    const size = Math.max(1024, c.n * 2);
    const grow = <T extends Float32Array | Uint32Array | Uint16Array | Int32Array>(a: T): T => {
      const b = new (a.constructor as new (n: number) => T)(size);
      b.set(a);
      return b;
    };
    c.x = grow(c.x);
    c.y = grow(c.y);
    c.r = grow(c.r);
    c.colour = grow(c.colour);
    c.trait = grow(c.trait);
    c.zoom = grow(c.zoom);
    c.dot = grow(c.dot);
    c.light = grow(c.light);
  }
  const n = c.n;
  c.x[n] = x;
  c.y[n] = y;
  c.r[n] = r;
  c.colour[n] = colour;
  c.trait[n] = trait;
  c.zoom[n] = zoom;
  c.dot[n] = dot;
  c.light[n] = light;
  c.n = n + 1;
}

/** 0 to 1 eased: 0 up to the start, 1 from the end. */
const smooth = (v: number): number => {
  const t = Math.min(1, Math.max(0, v));
  return t * t * (3 - 2 * t);
};

/**
 * A galaxy's smudge radius at this zoom, in cells: the kind's size, the plain one's growth with the zoom, and (DEPTH) a boost
 * that makes them 1.7 times bigger at zoom 16 (they are specks there) and brings them back to the old size at 48.
 */
export function smudgeRadius(zoom: number, trait: number): number {
  const boost = 1 + SMUDGE.boost * (zoom <= 16 ? smooth((zoom - ZOOM.smudgeFrom) / (16 - ZOOM.smudgeFrom)) : 1 - smooth((zoom - 16) / 32));
  return Math.min(SMUDGE.most, ZOOM.smudge * zoom * SMUDGE.size[trait & 3] * sizeOf(trait) * boost);
}

/** GALAXIES THAT LIVE: how the galaxy of this trait lies (`lie.ts`), the sine of its angle to the eye; 0: as they all did. */
export const lieOf = (trait: number): number => ((trait & 3) === 1 ? lieOfStep(trait >> 11) : 0);
/** A spiral's short half against its long one, `long` times its old length. */
export const flatOf = (trait: number, long: number): number => lieOf(trait) || SMUDGE.flat / long;
/** The step of it in its trait. */
export const sizeStepOf = (trait: number): number => (trait >> 8) & 7;

/** A galaxy's own size against its kind's: 0.65 to 1.35 (seeded, in its trait). */
export const sizeOf = (trait: number): number => {
  const step = sizeStepOf(trait);
  // Step 0 is the kind's own size (a trait made without one, TRAIT_PLAIN); 1 to 7 run 0.65 to 1.35.
  return step === 0 ? 1 : SMUDGE.sizes[0] + ((SMUDGE.sizes[1] - SMUDGE.sizes[0]) * (step - 1)) / 6;
};

const FORM_NOW = newForm();
/** GALAXIES THAT LIVE (`form.ts`): the shape dot `i`'s life has given it by now (one object, written anew each time it is asked). */
export function formNow(state: CyclicalState, i: number): Form {
  const { cycle, rails } = state;
  const { kind } = placesOf(cycle);
  const patch = patchIndexOf(cycle.matter.qx[i], cycle.matter.qy[i]);
  return formInto(FORM_NOW, { kind: KIND_IDS[traitsOf(cycle)[i] & 3], patch, ignite: cycle.ignite[i], tau: cycle.tau[i], meetings: meetingsOfPatch(allMeetings(cycle), patch), kindOf: (p) => KIND_IDS[kind[p]] }, rails.f);
}
/** How its heart lives by now. (Kept for the last one asked, for a four-thousandth of the cycle: it asks what the galaxy was like a while before, two dozen times.) */
const HEART_KEPT = { cycle: null as Cycle | null, i: -1, f: -1, heart: QUIET_HEART };
export function heartLifeNow(state: CyclicalState, i: number): HeartLife {
  const { cycle, rails } = state;
  const f = Math.round(rails.f * 4000) / 4000;
  if (HEART_KEPT.cycle === cycle && HEART_KEPT.i === i && HEART_KEPT.f === f) return HEART_KEPT.heart;
  const { kind } = placesOf(cycle);
  const patch = patchIndexOf(cycle.matter.qx[i], cycle.matter.qy[i]);
  const heart = heartAt({ kind: KIND_IDS[traitsOf(cycle)[i] & 3], patch, ignite: cycle.ignite[i], tau: cycle.tau[i], meetings: meetingsOfPatch(allMeetings(cycle), patch), kindOf: (p) => KIND_IDS[kind[p]] }, f);
  Object.assign(HEART_KEPT, { cycle, i, f, heart });
  return heart;
}
/** How large it has grown, against its full size (1 while they don't live). */
export const grownTo = (state: CyclicalState, i: number): number => (GALAXIES_LIVE.on ? formNow(state, i).size : 1);

/** How much longer a spiral is than its old length at this zoom: 1 at 16, 1.5 at 48. */
export function longOf(zoom: number): number {
  return 1 + SMUDGE.longer * smooth((zoom - 16) / 32);
}

/** The cells a shaped smudge of radius `r` and this trait covers, with the halo round it: its oval's area. */
function shapeCells(r: number, trait: number, long: number): number {
  const kind = trait & 3;
  return Math.PI * r * r * (kind === 1 ? (lieOf(trait) * long || SMUDGE.flat) * long : 1) * (kind === 0 ? 1 : SMUDGE.halo * SMUDGE.halo) + 1;
}

/**
 * The crowd drawn, the farthest first, each at its own zoom and in its own shape, however many there are. `crowd.shaped` is the cells shaped.
 * UV1a: with `ink` (an `InkSource`: the colours its galaxies are read from) a shaped galaxy is its stamp inside the same oval where `stampable` says so.
 * WHAT A GALAXY LOOKS LIKE IS ITS OWN AFFAIR (2026-12-25): till then only the 64 biggest had their grains, only 60,000 cells in all were shaped and the
 * rest were flat discs, and a fast pan made ovals of them all. In a thick knot (370 at once) one after another went from grains to disc and back as
 * others passed it, up to 18 times on one roll in. Nothing here asks what the others do any more (Temp/GRAINS/flips.cjs, cost.cjs).
 */
export function crowdDraw(c: Crowd, pixels: Uint32Array, w: number, h: number, ink: InkSource | null = null): void {
  // (What of it is on the screen.)
  const cellsOf = (j: number): number => {
    const r = c.r[j] * longOf(c.zoom[j]) * SMUDGE.halo;
    const across = Math.min(w, c.x[j] + r) - Math.max(0, c.x[j] - r);
    const down = Math.min(h, c.y[j] + r) - Math.max(0, c.y[j] - r);
    return across <= 0 || down <= 0 ? 0 : shapeCells(c.r[j], c.trait[j], longOf(c.zoom[j])) * Math.min(1, (across * down) / (4 * r * r));
  };
  let drawn = 0;
  c.stamped = 0;
  let flat = true;
  for (let j = 1; flat && j < c.n; j += 1) flat = c.zoom[j] === c.zoom[0];
  const order = Array.from({ length: c.n }, (_, j) => j);
  if (!flat) order.sort((a, b) => c.zoom[a] - c.zoom[b]);
  for (const j of order) {
    const zoom = c.zoom[j];
    if (c.colour[j] === 0) continue;
    // (The one its own sky is taking the place of: what is left of its oval.)
    const left = j === c.stood ? (c.left ?? 1) : 1;
    if (left <= 0) {
      drawn += cellsOf(j);
      continue;
    }
    const going = ink === null || c.dot[j] < 0 ? null : goingNow(ink.state, c.dot[j]);
    if (ink !== null && going !== null && going.shown < 1) {
      drawn += goingDraw(c, j, pixels, w, h, ink, going, left);
    } else {
      // (Coming near enough it turns from a plain smudge into its shape, grain by grain.)
      const part = zoom >= SMUDGE.shapeFrom ? 1 : (zoom - SMUDGE.blend) / (SMUDGE.shapeFrom - SMUDGE.blend);
      if (part < 1) smudgeAt(pixels, w, h, c.x[j], c.y[j], c.r[j], c.colour[j], part, c.trait[j]);
      const stamp = ink === null ? null : stampFor(c, j, ink);
      if (stamp === null) shapeAt(pixels, w, h, c.x[j], c.y[j], c.r[j], c.colour[j], c.trait[j], zoom, longOf(zoom), Math.min(part, left));
      else {
        // UV1a: the halo round it as the oval's, then its own grains in the oval, then the core and heart on top.
        const shown = Math.min(part, left);
        shapeAt(pixels, w, h, c.x[j], c.y[j], c.r[j], c.colour[j], c.trait[j], zoom, longOf(zoom), shown, false);
        grainsAt(pixels, w, h, c.x[j], c.y[j], stamp, shown);
        if (STAMP_NOW.core) coreAt(pixels, w, h, c.x[j], c.y[j], c.colour[j], c.trait[j], zoom, STAMP_NOW.cells, shown);
        (c.stampedDots ??= [])[c.stamped] = c.dot[j];
        (c.stampedStamps ??= [])[c.stamped] = stamp;
        c.stamped += 1;
      }
      drawn += cellsOf(j);
    }
  }
  c.shaped = drawn;
}

/**
 * THE DRAWING IN: one the edge of the dark is coming for. Grain by grain its own look gives way to an oval of the same light, which turns to the
 * coast and is drawn out along it; past its date the oval is a dotted stroke, going. Returns its share of the crowd's cells.
 */
function goingDraw(c: Crowd, j: number, pixels: Uint32Array, w: number, h: number, ink: InkSource, going: Going, left: number): number {
  const zoom = c.zoom[j];
  const { cycle, rails } = ink.state;
  const long = longOf(zoom);
  const part = zoom >= SMUDGE.shapeFrom ? 1 : (zoom - SMUDGE.blend) / (SMUDGE.shapeFrom - SMUDGE.blend);
  const own = 1 - smooth((1 - going.shown) * 4);
  const shown = Math.min(part, left);
  if (part < 1) smudgeAt(pixels, w, h, c.x[j], c.y[j], c.r[j], c.colour[j], Math.max(part, 1 - going.left), c.trait[j]);
  const stroke = strokeOf(cycle, rails.matterX[c.dot[j]], rails.matterY[c.dot[j]], going);
  shapeAt(pixels, w, h, c.x[j], c.y[j], c.r[j], c.colour[j], c.trait[j], zoom, long, Math.min(shown, going.left * (going.shown > 0 ? 1 : 0.5)), true, stroke);
  const stamp = own > 0 ? stampFor(c, j, ink) : null;
  if (stamp !== null) {
    grainsAt(pixels, w, h, c.x[j], c.y[j], stamp, Math.min(shown, own));
    if (STAMP_NOW.core) coreAt(pixels, w, h, c.x[j], c.y[j], c.colour[j], c.trait[j], zoom, STAMP_NOW.cells, Math.min(shown, own), going.light);
  }
  return shapeCells(c.r[j], c.trait[j], long);
}

const CORE = pixel(255, 255, 255);
/** A grain's luck, 0 to 1, from its cell's place against its galaxy's centre and its trait (so it stays put while the galaxy does). */
function grainOf(ix: number, iy: number, trait: number): number {
  let n = Math.imul(ix, 374761393) + Math.imul(iy, 668265263) + Math.imul(trait + 1, 1274126177);
  n = Math.imul(n ^ (n >>> 13), 1274126177);
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
}
/** A pixel's brightness, 0 to 255. */
const luma = (p: number): number => 0.3 * (p & 255) + 0.59 * ((p >>> 8) & 255) + 0.11 * ((p >>> 16) & 255);
/** One tone of the goo, in brightness: what "two tones above" is counted in. */
export const TONE_STEP = 22;

/**
 * A galaxy at the oval rung (DEPTH): the web round it a tone darker (its halo), then a dithered oval of three tones (a faint
 * edge, a middle, and a bright core of two or three cells in the spirals and giants, always at least two tones above what is
 * behind it), a spiral tilted by its trait and flat and, deep in, longer; a giant round; a dwarf faint with no core. From
 * SMUDGE.heartFrom one dark cell in the core of one with a heart. `body` false (UV1a): the halo only, no oval and no core (a stamp
 * is put down inside it, then `coreAt`).
 */
export function shapeAt(pixels: Uint32Array, w: number, h: number, cx: number, cy: number, r: number, colour: number, trait: number, zoom: number, long = 1, part = 1, body = true, stroke: Stroke | null = null): void {
  const [gx0, gy0] = [Math.floor(cx), Math.floor(cy)];
  const kind = trait & 3;
  // (`stroke`, THE DRAWING IN: drawn out along the coast, no more cells in all, and turned to it the short way; a round one has no lean of its own.)
  const a = (kind === 1 ? r * long : r) * (stroke?.long ?? 1);
  const b = (kind === 1 ? (lieOf(trait) * long || SMUDGE.flat) * r : r) / Math.sqrt(stroke?.long ?? 1);
  const own = (((trait >> 3) & 31) * Math.PI) / 32;
  const turn = stroke === null ? 0 : stroke.lean - own - Math.PI * Math.round((stroke.lean - own) / Math.PI);
  const angle = own + (kind === 1 ? (stroke?.out ?? 0) : 1) * turn;
  const cos = Math.cos(angle);
  const sin = Math.sin(angle);
  const halo = kind === 0 ? 1 : SMUDGE.halo;
  const reach = Math.ceil(a * halo) + 1;
  const x0 = Math.max(0, Math.floor(cx - reach));
  const x1 = Math.min(w - 1, Math.ceil(cx + reach));
  const y0 = Math.max(0, Math.floor(cy - reach));
  const y1 = Math.min(h - 1, Math.ceil(cy + reach));
  const strength = kind === 0 ? SMUDGE.faint : 1;
  const edge = colour;
  const middle = shade(mix(colour, CORE, SMUDGE.middle), stroke?.light ?? 1);
  const h2 = halo * halo;
  // (From where to where a row crosses it: a flat one lying aslant fills a small part of the square round it. A cell to spare at either end; each is asked all the same.)
  const [ia, ib] = [1 / (a * a), 1 / (b * b)];
  const [qa, qb, qc] = [cos * cos * ia + sin * sin * ib, cos * sin * (ia - ib), sin * sin * ia + cos * cos * ib];
  for (let y = y0; y <= y1; y += 1) {
    const dy = y + 0.5 - cy;
    const row = (y & 3) << 2;
    const wide = qb * qb * dy * dy - qa * (qc * dy * dy - h2);
    if (wide <= -1e-9) continue;
    const [middleX, halfX] = [cx - (qb * dy) / qa, Math.sqrt(Math.max(0, wide)) / qa];
    const last = Math.min(x1, Math.ceil(middleX + halfX) + 1);
    // (Its halo alone: over the oval inside it, where nothing is drawn, in one step.)
    const inside = body ? 0 : qb * qb * dy * dy - qa * (qc * dy * dy - 1);
    const halfIn = inside > 0 ? Math.sqrt(inside) / qa : 0;
    const [over, to] = halfIn > 3 ? [Math.ceil(middleX - halfIn) + 1, Math.floor(middleX + halfIn) - 2] : [0, -1];
    for (let x = Math.max(x0, Math.floor(middleX - halfX) - 2); x <= last; x += 1) {
      if (x >= over && x < to) x = to;
      const dx = x + 0.5 - cx;
      const u = (dx * cos + dy * sin) / a;
      const v = (dy * cos - dx * sin) / b;
      const q = u * u + v * v;
      if (q >= h2 || (part < 1 && grainOf(x - gx0, y - gy0, trait + 3) >= part)) continue;
      if (q >= 1) {
        // The web a tone darker just round the galaxy.
        const p = pixels[y * w + x];
        const k = (h2 - q) / (h2 - 1);
        // A giant's surround is half as dark and soft (a swarm has no edge to ring); the others' as before.
        if (p !== 0) {
          // Where galaxies crowd, a whole tone step round each one drew circles; a giant's is dithered away to nothing instead.
          if (kind !== 2) pixels[y * w + x] = shade(p, 1 - (1 - SMUDGE.dim) * k);
          else if (k * k > BAYER[row + (x & 3)]) pixels[y * w + x] = shade(p, 1 - (1 - SMUDGE.dim) * SMUDGE.swarm.dim);
        }
        continue;
      }
      if (!body) continue;
      const fade = 1 - q;
      if (kind === 2) {
        // A giant is a swarm: single grains thinning outward to nothing (the chance falls as fade to the 2.5), no edge.
        // Thickest in the middle with no solid disc: the lighter tone is a grain too, more of them toward the core.
        const gx = Math.floor(x - cx);
        const gy = Math.floor(y - cy);
        if (grainOf(gx, gy, trait) < SMUDGE.swarm.density * fade * fade * Math.sqrt(fade)) pixels[y * w + x] = grainOf(gy, gx, trait + 7) < 1 - q / SMUDGE.swarm.core ? middle : edge;
        continue;
      }
      if (fade * fade * strength > BAYER[row + (x & 3)]) pixels[y * w + x] = q < SMUDGE.middleTo ? middle : edge;
    }
  }
  if (body) coreAt(pixels, w, h, cx, cy, colour, trait, zoom, a, part, stroke?.light);
}

/** How many cells across the core of one `a` cells long is. */
const acrossOf = (a: number): number => (a >= 7 ? 3 : a >= 3.5 ? 2 : 1);
/** A shaped galaxy's bright core (two or three cells, two tones above what is behind it) and its heart: the last of `shapeAt`, and drawn over a stamp. */
export function coreAt(pixels: Uint32Array, w: number, h: number, cx: number, cy: number, colour: number, trait: number, zoom: number, a: number, part: number, light = 1): void {
  const kind = trait & 3;
  if (kind === 0 || a < 2 || part < 0.5) return;
  // The core: two or three cells across, bright, and always two tones above what is behind it.
  const across = acrossOf(a);
  const ix = Math.floor(cx) - ((across - 1) >> 1);
  const iy = Math.floor(cy) - ((across - 1) >> 1);
  // (`light`, THE DRAWING IN: a core goes out with the rest of it.)
  const core = shade(mix(colour, CORE, SMUDGE.core), light);
  for (let y = iy; y < iy + across; y += 1) {
    for (let x = ix; x < ix + across; x += 1) {
      if (x < 0 || x >= w || y < 0 || y >= h) continue;
      pixels[y * w + x] = light < 1 || luma(core) >= luma(pixels[y * w + x]) + 2 * TONE_STEP ? core : CORE;
    }
  }
  const hx = Math.floor(cx);
  const hy = Math.floor(cy);
  if ((trait & 4) !== 0 && zoom >= SMUDGE.heartFrom && hx >= 0 && hx < w && hy >= 0 && hy < h) pixels[hy * w + hx] = HOLE;
}

/** The stirring's heat at a place in the universe, 0 to 1. */
function heatAt(heat: Float32Array, x: number, y: number): number {
  if (SHEET.flat) [x, y] = [round(x, W), round(y, H)];
  const v = heat[Math.min(HEAT_H - 1, ((y / H) * HEAT_H) | 0) * HEAT_W + Math.min(HEAT_W - 1, ((x / W) * HEAT_W) | 0)];
  return v > 1 ? 1 : v;
}

/**
 * The galaxies of the web alone, through this camera, on `pixels` as they are: none of its haze, none of its holes, and not dot
 * `skip` (the one you are in: `dive.ts`).
 */
export function renderNeighbours(state: CyclicalState, pixels: Uint32Array, palette: Palette, env: EngineEnv, cam: Cam, skip: number): void {
  if (scaleAt(state.rails.f) < 1) return;
  colours(state, palette, env.ground ?? 0, cam.z);
  setSparkle(state, env, CYCLICAL_CLOCK.now());
  drawMatter(state, pixels, env.w, env.h, viewAt(env.w, env.h, cam, spreadOf(state)), null, skip, cam.z, env.still === true);
}

/**
 * The matter: colour by what it has left, brightness by how hard it burns now (and how hard you stirred it, POINTER's
 * FRICTION). Zoomed in to the KNOT rung each dot is a small smudge of light, a galaxy seen from afar.
 */
function drawMatter(state: CyclicalState, pixels: Uint32Array, w: number, h: number, view: View, heat: Float32Array | null, skip = -1, seen = view.z, still = false): void {
  const { s, ox, oy, ws, hs, free } = view;
  const { rails, cycle } = state;
  const deep = liftView(w, h, { x: view.cx, y: view.cy, z: view.z, lift: view.lift }, seen, view.k);
  if (openAt(deep.height) > 0) {
    drawDeep(state, pixels, deep, heat, skip, still);
    return;
  }
  const smudge = view.z >= ZOOM.smudgeFrom ? ZOOM.smudge * view.z : 0;
  // A galaxy's kind sets its smudge's size (and, from SMUDGE.shapeFrom, its shape): one trait byte a dot (`traitsOf`).
  const traits = smudge > 0 ? traitsOf(cycle) : NO_TRAITS;
  const band = bandNow(state);
  const drawnOut = band === null ? 1 : GOING.long;
  const biggest = smudge > 0 ? smudgeRadius(view.z, 2) * (1 + SMUDGE.longer) * SMUDGE.halo * drawnOut + 1 : 0;
  const shaped = view.z >= SMUDGE.shapeFrom;
  const crowd = state.crowd;
  crowd.n = 0;
  const edge = free ? 0 : -1;
  const dwarfs = DWARFS.on ? dwarfsOf(cycle) : null;
  const pairs = pairsAt(state);
  const behinds = smudge === 0 ? behindHoles : null;
  const banded = smudge === 0 ? BANDED : null;
  const away = tornHere ? tornAway(state) : null;
  for (let i = 0; i < cycle.matter.n; i += 1) {
    if (away !== null && away.has(i)) continue;
    // (What the edge has taken is there a moment longer, a dotted stroke.)
    if ((rails.matterIn[i] === 1 && (band === null || rails.t >= band.until[i])) || i === skip || (atHoles !== null && atHoles[i] === 1) || (banded !== null && banded[i] === 1)) continue;
    let fx = rails.matterX[i] * s - ox;
    let fy = rails.matterY[i] * s - oy;
    // GALAXIES MEET: where the pass has it; the lighter one, once the two are one, not at all.
    if (pairs !== null && pairs.flags[i] !== 0) {
      if (oneWith(state, i) !== i) continue;
      const at = pairPlace(state, i, deep) as { x: number; y: number };
      [fx, fy] = [free ? fold(at.x, ws) : at.x, free ? fold(at.y, hs) : at.y];
    }
    if (fx < 0 && fx <= edge) fx += ws;
    if (fy < 0 && fy <= edge) fy += hs;
    let x = 0;
    let y = 0;
    if (smudge === 0) {
      x = fx | 0;
      y = fy | 0;
      if (x < 0 || x >= w || y < 0 || y >= h) continue;
    } else if ((fx > w + biggest && fx - ws < -biggest) || (fy > h + biggest && fy - hs < -biggest)) continue;
    const colour = pairs === null ? inkOf(state, i, heat, 0, dwarfs) : burstInk(state, i, inkOf(state, i, heat, 0, dwarfs));
    // ONE BLACK HOLE: what stands behind one is bent, but for whoever is in a meeting, or taken already.
    if (behinds !== null && behinds.tiles[(y >> 3) * behinds.across + (x >> 3)] !== 0 && fx >= 0 && fy >= 0 && rails.matterIn[i] !== 1 && (pairs === null || pairs.flags[i] === 0)) addBehind(behinds, fx, fy, colour, i);
    else if (smudge === 0) pixels[y * w + x] = colour;
    else {
      const trait = traits.length > i ? traits[i] : TRAIT_PLAIN;
      const r = smudgeRadius(view.z, trait) * grownTo(state, i);
      const reachR = shaped ? r * longOf(view.z) * SMUDGE.halo * (band !== null && rails.f > band.from[i] ? drawnOut : 1) + 1 : r;
      for (const sx of copiesOf(fx, ws, w, reachR, true)) {
        for (const sy of copiesOf(fy, hs, h, reachR, true)) {
          if (shaped) crowdAdd(crowd, sx, sy, r, colour, trait, view.z, i);
          else smudgeAt(pixels, w, h, sx, sy, r, colour, band === null ? 0 : 1 - goingNow(state, i).left, trait);
        }
      }
    }
  }
  if (shaped) crowdDraw(crowd, pixels, w, h, { state, heat, floor: 0, whole: still });
}

/** A galaxy's ink: its colour by what it has left, its light by how hard it burns now (and how hard you stirred it). `older`
 * (UV1a): that many age steps on (`STAMP_LOOK.age` of the colour's steps each), as a stamp's core and swell are read. `dwarfs` (UV1b):
 * the web's own drawing, where a dwarf sparkles or sits dim (dwarfs.ts); without them (a stamp, the sky inside a galaxy) the ink is steady. */
/** (And as it was at another moment of the cycle: worked out from the cycle alone, so that whoever asks has the same.) */
function inkThen(state: CyclicalState, i: number, dwarfs: Dwarfs | null, f: number): number {
  const { rails, cycle } = state;
  const { f: now } = rails;
  const [potential, friction, moment] = [rails.potential[i], rails.friction[i], SPARKLE.moment];
  const [since, inverse] = [universeTime(f) - cycle.ignite[i], 1 / cycle.tau[i]];
  rails.potential[i] = since >= 0 ? leftAt(since * inverse) : 1;
  rails.friction[i] = since >= 0 ? burnAt(since * inverse) * TAU_REF * inverse : 0;
  rails.f = f;
  SPARKLE.moment = Math.round(moment - (now - f) * state.minutes * 60000);
  try {
    return inkOf(state, i, null, 0, dwarfs);
  } finally {
    [rails.potential[i], rails.friction[i], rails.f, SPARKLE.moment] = [potential, friction, now, moment];
  }
}
export function inkOf(state: CyclicalState, i: number, heat: Float32Array | null, older = 0, dwarfs: Dwarfs | null = null): number {
  const { rails } = state;
  const going = goingNow(state, i);
  const stirred = heat === null ? 0 : heatAt(heat, rails.matterX[i], rails.matterY[i]);
  const burn = rails.friction[i] + stirred * POKE.burn;
  const k = Math.round(rails.potential[i] * (POTENTIAL_STEPS - 1));
  const m = Math.round(Math.min(1, Math.sqrt(burn * BURN_FULL)) * (BRIGHT_STEPS - 1));
  const aged = older === 0 && going.shown === 1 ? k : Math.min(POTENTIAL_STEPS - 1, Math.max(0, k - older * STAMP_LOOK.age - Math.round(GOING.cooler * (1 - going.shown))));
  let lit = state.matterLut[aged * BRIGHT_STEPS + m];
  // (Each universe's own bursts: with PARALLEL on, several are drawn in one picture.)
  if (SPARKLE.of !== state.cycle) setBlue(state.cycle);
  const blue = SPARKLE.blue === null ? 0 : blueAt(SPARKLE.blue, i, rails.f);
  if (blue > 0) lit = mix(lit, state.matterLut[state.matterLut.length - 1], blue);
  if (dwarfs !== null && dwarfs.is[i] !== 0) lit = dwarfInk(lit, dwarfs, i, rails.potential[i], Math.min(1, Math.sqrt(rails.friction[i] * BURN_FULL)), stirred, SPARKLE.moment, SPARKLE.calm);
  return dimmed(state, lit, going);
}
/** The ink of a galaxy that lives such a life (its first suns, how long it burns) at a moment of the cycle: `inkOf` for one that is no dot of the map (LOOK BACK, `looking-back.ts`). `left`: how much of it is left then. */
export function lifeInk(state: CyclicalState, ignite: number, tau: number, f: number): { ink: number; left: number } {
  const x = Math.max(0, universeTime(f) - ignite) / tau;
  const [left, burn] = f >= ignite ? [leftAt(x), (burnAt(x) * TAU_REF) / tau] : [1, 0];
  return { ink: state.matterLut[Math.round(left * (POTENTIAL_STEPS - 1)) * BRIGHT_STEPS + Math.round(Math.min(1, Math.sqrt(burn * BURN_FULL)) * (BRIGHT_STEPS - 1))], left };
}
/** The ink of suns just lit: the freshest matter's, burning full, a little toward white (GALAXIES MEET). */
export const topInk = (state: CyclicalState): number => mix(state.matterLut[(POTENTIAL_STEPS - 1) * BRIGHT_STEPS + BRIGHT_STEPS - 1], CORE, 0.3);
/** THE DRAWING IN (`rim-look.ts`): how galaxy `i` stands as the edge of the dark comes for it, and an ink of its with the light it has then. */
const RIM_NOW: { of: Cycle | null; f: number; band: Band | null } = { of: null, f: -1, band: null };
function bandNow({ cycle, rails }: CyclicalState): Band | null {
  // (THE ONE CENTRE has a way in of its own while every galaxy is a cell: `ending-band.ts`.)
  if (BY_CELLS.is && centreAt(cycle, rails.f) !== null) return null;
  if (RIM_NOW.of !== cycle || RIM_NOW.f !== rails.f) Object.assign(RIM_NOW, { of: cycle, f: rails.f, band: bandAt(cycle, rails.f) });
  return RIM_NOW.band;
}
/** Whether the pane being drawn shows every galaxy as one cell. */
const BY_CELLS = { is: false };
export const goingNow = (state: CyclicalState, i: number): Going => goingOf(state.cycle, bandNow(state), i, state.rails.f);
const dimmed = (state: CyclicalState, ink: number, going: Going): number => (going.light === 1 ? ink : mix(state.ground === 0 ? pixel(0, 0, 0) : state.ground, ink, going.light));
/** UV1b: the frame's moment, and whether the sparkle is held still; and the last blue ones of the cycle being drawn (`of`), or null. */
const SPARKLE: { moment: number; calm: boolean; of: Cycle | null; blue: LastBlue | null } = { moment: 0, calm: true, of: null, blue: null };
function setBlue(cycle: Cycle): void {
  SPARKLE.of = cycle;
  SPARKLE.blue = lastBlueOf(cycle);
}
/** Held still under reduced motion and whenever time is not at its own pace (sped up, WATCH THE CYCLE, the glide back to NOW): a spell lasts seconds, so faster it is noise. */
function setSparkle(state: CyclicalState, env: EngineEnv, real: number): void {
  const { clock } = state.root.sandbox;
  SPARKLE.moment = momentOf(state);
  setBlue(state.cycle);
  greatAhead(state.cycle);
  SPARKLE.calm = env.still === true || speedNow(clock, real) > 1 || gliding(clock, real);
}

/** The sparkle's moment moved on in a picture that this file does not draw (`block.ts`, turning): else it would stand still, and leap when the map is back. */
export function sparkleOn(state: CyclicalState, env: EngineEnv): void {
  const { clock } = state.root.sandbox;
  const real = CYCLICAL_CLOCK.now();
  SPARKLE.moment = momentOf(state);
  SPARKLE.calm = env.still === true || speedNow(clock, real) > 1 || gliding(clock, real);
}

/**
 * UV1a: what a stamp reads its colours from. `light`/`floor` are `drawDeep`'s (a galaxy's light against the floor), `heat` the stirring.
 */
type InkSource = { state: CyclicalState; heat: Float32Array | null; floor: number; /** A picture that stands by itself: every stamp is made for it. */ whole?: boolean };
/**
 * UV1a's look: a step of age (of POTENTIAL_STEPS' 32) and how far a bright cell goes to white.
 */
export const STAMP_LOOK = { age: 4, bright: 0.55 };
/** Each sky's own stamps: which are made and which still wait hangs on the way it came, and on nothing another sky did. */
const STAMPS_KEPT = new WeakMap<CyclicalState, ReturnType<typeof makeCache>>();
function stampsOf(state: CyclicalState): ReturnType<typeof makeCache> {
  let kept = STAMPS_KEPT.get(state);
  if (kept === undefined) STAMPS_KEPT.set(state, (kept = makeCache()));
  return kept;
}
/** So many stamps may be made again: once a step, not once a picture, so that a picture drawn twice is the same twice. */
export const stampsAgain = (state: CyclicalState): void => stampsOf(state).begin(STAMPS.made);
/** The stamp drawn now: its long half in cells, the galaxy's twelve colours (four ages by three tones), its young share. */
export const STAMP_NOW = { cells: 0, young: 0, gain: 1, /** (GALAXIES THAT LIVE: one that is still lumps has no heart to show.) */ core: true, tones: new Uint32Array(12), ink: (tone: number, shift: number): number => STAMP_NOW.tones[(shift + 1) * 3 + tone - 1] };
/** A galaxy's light as `drawDeep` puts it on the floor (-1: its ink as it is). */
export function litOf(ink: number, light: number, floor: number): number {
  if (light < 0) return ink;
  return light < 1 ? mix(floor, ink, light) : shade(ink, Math.min(light, 255 / Math.max(1, ink & 255, (ink >>> 8) & 255, (ink >>> 16) & 255)));
}
/** The giant or the dwarf drawn now, and the light its suns are to have (null: another galaxy, or its stamp). */
const SWARM_NOW: { swarm: Swarm | null; want: number; lies: number; older: number; shines: number[] } = { swarm: null, want: 0, lies: LIES, older: 0, shines: [0, 0, 0, 0, 0, 0] };
const swarmInk = (tone: number, older: boolean): number => STAMP_NOW.ink(tone, older ? 1 : 0);
/** The least half (cells) a galaxy is drawn sun by sun at. */
export const SWARM_FROM = 2;
const NO_CELLS = { dens: new Uint8Array(0), shift: new Int8Array(0) };
/** The galaxy `stampFor` was asked for last, put down: a giant and a dwarf sun by sun (`giants.ts`), another by its stamp. */
function grainsAt(pixels: Uint32Array, w: number, h: number, x: number, y: number, stamp: Stamp, part: number): void {
  const { swarm, want, older, shines } = SWARM_NOW;
  if (swarm !== null) swarmAt(pixels, w, h, x, y, STAMP_NOW.cells, swarm, want, SWARM_NOW.lies, swarmInk, shines, older, part);
  else stampAt(pixels, w, h, x, y, stamp, STAMP_NOW.cells, STAMP_NOW.ink, STAMP_NOW.young, part, STAMP_NOW.gain);
}
/**
 * Crowd member `j`'s stamp if it is stamped (GALAXY-LIFE 15.2: its own dealt arms, from the seed the dive enters), or null for the
 * plain oval. Sets STAMP_NOW to what `stampAt` reads.
 * `always`: a stamp however small it is (GALAXIES MEET's two).
 */
export function stampFor(c: Crowd, j: number, source: InkSource, always = false): Stamp | null {
  const i = c.dot[j];
  if (i < 0) return null;
  const trait = c.trait[j];
  const kindIx = trait & 3;
  const kind = KIND_IDS[kindIx];
  const look = lookOf(kind);
  const long = longOf(c.zoom[j]);
  const r = c.r[j];
  // The oval as `shapeAt` draws it: a spiral long and flat, turned by its trait; a giant and a dwarf round.
  const a = kindIx === 1 ? r * long : r;
  const flat = kindIx === 1 ? (GALAXIES_LIVE.on ? leansTo(flatOf(trait, long), thickOf(true, formNow(source.state, i))) : SMUDGE.flat / long) : 1;
  // EACH GIANT ITS OWN, and each dwarf: no stamp, its own suns one by one (from where there is room for more than a cell or two).
  const swarms = !always && kindIx !== 1 && GIANT.on && ONE_LIGHT.on && STAMPS.on;
  // (GALAXIES THAT LIVE: as its life has made it by now; lumps are seen as lumps however few cells they have.)
  const form = GALAXIES_LIVE.on ? formNow(source.state, i) : null;
  const lumpy = form !== null && form.rag > 0.3 && a >= SWARM_FROM;
  if (!always && !(swarms ? a >= SWARM_FROM : stampable(look, lumpy ? Math.max(a, STAMPS.least) : a, flat))) return null;
  const tilt = kindIx === 1 ? (((trait >> 3) & 31) * Math.PI) / 32 : 0;
  const { state, heat, floor } = source;
  const seed = galaxySeed(state.u, state.n, state.cycle.matter, i);
  const giant = swarms && kindIx === 2 ? giantOf(state.cycle, patchIndexOf(state.cycle.matter.qx[i], state.cycle.matter.qy[i]), state.rails.f, allMeetings(state.cycle)) : null;
  SWARM_NOW.lies = LIES;
  SWARM_NOW.swarm = giant !== null ? giantSwarm(giant, seed, form === null ? 0 : Math.round(form.rag * 8)) : swarms ? dwarfSwarm(seed) : null;
  const stamp: Stamp = swarms ? { look, seed, n: 0, half: Math.round(a), flat: giant?.flat ?? 1, tilt: giant?.lean ?? 0, arms: 0, bar: false, sense: 0, ...NO_CELLS } : stampsOf(state).get(look, kind, seed, a, flat, tilt, always || source.whole === true, form === null ? undefined : codeOf(form));
  const light = c.light[j];
  const going = goingNow(state, i).light;
  for (let s = -1; s <= 2; s += 1) {
    const base = litOf(inkOf(state, i, heat, s), light, floor);
    STAMP_NOW.tones[(s + 1) * 3] = base;
    STAMP_NOW.tones[(s + 1) * 3 + 1] = shade(mix(base, CORE, SMUDGE.middle), going);
    STAMP_NOW.tones[(s + 1) * 3 + 2] = shade(mix(base, CORE, STAMP_LOOK.bright), going);
  }
  // Young grains on its arms while it has fuel and burns.
  const m = Math.min(1, Math.sqrt(state.rails.friction[i] * BURN_FULL));
  STAMP_NOW.young = state.rails.potential[i] * m;
  STAMP_NOW.cells = a;
  STAMP_NOW.core = form === null || form.rag <= 0.5;
  // (GALAXIES THAT LIVE: its suns are as bright together however small the room they stand in: one just lit burns hardest of all, so they stand the thicker.)
  const gathered = form === null ? 1 : 1 / (form.size * form.size);
  // (But never so thick that they close up: lumps are a few small places, each with black between its suns.)
  const lies = LIES * Math.min(1.5, gathered);
  // A GALAXY'S LIGHT IS ONE SUM: as many grains as the light takes that it has at this distance, its core's taken off (`coreAt`).
  STAMP_NOW.gain = 1;
  if (swarms) {
    SWARM_NOW.lies = lies;
    const across = kindIx === 0 || !STAMP_NOW.core ? 0 : acrossOf(a);
    SWARM_NOW.want = Math.max(0, lightAt(kind, c.colour[j], c.zoom[j]) * gathered * a * a - across * across * lightOf(mix(c.colour[j], CORE, SMUDGE.core)));
    // (From the one colour its smudge has to its older suns' as its own sky comes.)
    // (A dwarf's suns are all of one age.)
    SWARM_NOW.older = kindIx === 0 ? 0 : smooth(Math.min(1, Math.max(0, Math.log(c.zoom[j] / ONE_LIGHT.from) / Math.log(ONE_LIGHT.full / ONE_LIGHT.from))));
    for (let tone = 1; tone <= 3; tone += 1) for (const old of [false, true]) SWARM_NOW.shines[tone - 1 + (old ? 3 : 0)] = lightOf(swarmInk(tone, old));
  } else if (ONE_LIGHT.on && !always && stamp.thick !== undefined) {
    const across = kindIx === 0 || !STAMP_NOW.core ? 0 : acrossOf(a);
    const core = across * across * lightOf(mix(c.colour[j], CORE, SMUDGE.core));
    STAMP_NOW.gain = grainsFor(stamp.thick, stamp.half, flat, STAMP_NOW.tones, STAMP_NOW.young, Math.max(0, lightAt(kind, c.colour[j], c.zoom[j]) * gathered - core / (a * a)), lies);
  }
  return stamp;
}
/**
 * The web in depth (DIVE part 3; Luke, 2026-12-11: "weeding through the universe on the way to it"): each galaxy at its own zoom
 * (`./lift.ts`), so those nearer than the one you go to grow and slide out past the edges and those beyond it stay behind, dimmer.
 */
function drawDeep(state: CyclicalState, pixels: Uint32Array, view: LiftView, heat: Float32Array | null, skip: number, still: boolean): void {
  const { w, h } = view;
  const traits = traitsOf(state.cycle);
  const floor = state.ground === 0 ? pixel(0, 0, 0) : state.ground;
  const crowd = state.crowd;
  crowd.n = 0;
  crowd.stood = -1;
  crowd.left = state.standIn?.left;
  const band = bandNow(state);
  const lens = lensOf(state);
  placeDots(placed, state.cycle, state.rails, view, MARGIN * lens, 0, undefined, band?.until);
  // GALAXIES MEET: the two of a meeting where the pass has them; those with their grains are drawn after the crowd.
  const jobs = MEET.on ? pairJobs(state, view, skip, still) : [];
  if (MEET.on) pairsInto(placed, state, view, MARGIN * lens, 0, new Set(jobs.map((job) => job.meet)));
  if (tornHere) tornInto(placed, state, view, tornHeld);
  const dwarfs = DWARFS.on ? dwarfsOf(state.cycle) : null;
  for (let n = 0; n < placed.n; n += 1) {
    const i = placed.dot[n];
    const zoom = placed.zoom[n];
    const x = placed.x[n];
    const y = placed.y[n];
    // (What falls into a hole is drawn there, star by star.)
    if (atHoles !== null && atHoles[i] === 1) continue;
    if (zoom < ZOOM.smudgeFrom && (x < 0 || x >= w || y < 0 || y >= h)) continue;
    // (Of no colour, it is not drawn, but has its share of the crowd's cells: the rest look the same without it.)
    if (i === skip) {
      crowdAdd(crowd, x, y, smudgeRadius(zoom, traits[i]) * lens, 0, traits[i], zoom);
      continue;
    }
    const light = placed.light[n] * (lens === 1 ? 1 : besideRide(state, i, zoom));
    if (light <= 0.02 && lens !== 1) continue;
    const ink = MEET.on ? burstInk(state, i, inkOf(state, i, heat, 0, dwarfs)) : inkOf(state, i, heat, 0, dwarfs);
    // (No brighter than its own colour goes: past that it would turn white.)
    const colour = light < 1 ? mix(floor, ink, light) : shade(ink, Math.min(light, 255 / Math.max(1, ink & 255, (ink >>> 8) & 255, (ink >>> 16) & 255)));
    const r = zoom < ZOOM.smudgeFrom ? 0 : smudgeRadius(zoom, traits[i]) * (lens === 1 ? 1 : lensFor(state, i)) * grownTo(state, i);
    if (holding !== null && i !== state.standIn?.dot && ((atHoles !== null && atHoles[i] === GIVES) || holds(holding, x, y, r * longOf(zoom) * SMUDGE.halo + 1))) {
      crowdAdd(HELD.crowd, x, y, r, colour, traits[i], zoom, i, light);
      continue;
    }
    if (zoom < ZOOM.smudgeFrom) {
      pixels[Math.floor(y) * w + Math.floor(x)] = colour;
      continue;
    }
    if (i === state.standIn?.dot) crowd.stood = crowd.n;
    if (zoom >= SMUDGE.blend) crowdAdd(crowd, x, y, r, colour, traits[i], zoom, i, light);
    else smudgeAt(pixels, w, h, x, y, r, colour, band === null ? 0 : 1 - goingNow(state, i).left, traits[i]);
  }
  crowdDraw(crowd, pixels, w, h, { state, heat, floor, whole: still });
  if (jobs.length > 0) drawPairs(state, pixels, view, heat, floor, jobs);
}
/** How far past the screen's edges a galaxy may stand and still show on it: the biggest one's long half, halo and all. */
const MARGIN = 92;

/**
 * THE DRIVE'S WINDOW (as STARFIELDPLUS's `__debaserDriveSeen`; C3's lag, 2026-12-13): the local drive
 * (`scripts/drive-omega-cosmology.cjs`) leaves `globalThis.__debaserDriveSeen` in the sky's thread, and each frame drawn says
 * here the moment it was drawn at, the real time, and the clock SANDBOX gave the sky, so the drive can set the frame beside
 * the readout. Nothing shipped sets it: on the served site it is absent and nothing changes.
 */
function driveSeen(state: CyclicalState, cam: Cam, sigma: number): void {
  const seen = (globalThis as Record<string, unknown>).__debaserDriveSeen;
  if (typeof seen !== 'object' || seen === null) return;
  const clock = state.root.sandbox.clock;
  const was = (seen as { cyclical?: { frames?: number } }).cyclical?.frames ?? 0;
  (seen as Record<string, unknown>).cyclical = {
    frames: was + 1,
    f: state.rails.f,
    n: state.n,
    moment: momentOf(state),
    real: CYCLICAL_CLOCK.now(),
    clock: { own: clock.own, paused: clock.paused, speed: clock.speed, pace: clock.pace, anchorSim: clock.anchorSim, anchorReal: clock.anchorReal },
    cam: { x: cam.x, y: cam.y, z: cam.z },
    sigma,
  };
}

/**
 * One pane drawn into `pixels`, `env.w` by `env.h`, through `view`; `pulse`: the realm's pulse this frame (0 to 1). `main`: the
 * one universe on the screen, which alone carries your pokes.
 */
/** FOUR WAYS OF SEEING, WEIGHT: the opening's own picture, on the map's scale (`weighLight`), till here (a share of the cycle); then the map comes over it as it thins. */
const WEIGHS = { from: 0.05, full: 0.08 };
/** Every black hole of the whole universe as `renderPane` draws it, once each: its middle (cells), its disc, its ring of light, and as far as anything of it is drawn (its bending, its jets and bubbles). Yours too. */
export function holesWhole(state: CyclicalState, env: EngineEnv): Thing[] {
  const { rails, cycle } = state;
  const { s, ox, oy, k: spread } = lowView(env.w, env.h, viewAt(env.w, env.h, state.root.cam, spreadOf(state)));
  const out: Thing[] = [];
  const add = (id: number, x: number, y: number, r: number, blows = false): void => {
    if (r > 0) out.push({ id, x: x * s - ox, y: y * s - oy, r, ring: ONE_HOLE.on ? r * 3.6 : r + ringOf(r), reach: ONE_HOLE.on ? r * 9.5 : Math.max(r * RING, r + ringOf(r), blows ? r * (BUBBLE_LONGEST * 1.25 + 3) : 0, r + (r > BIGGEST_DISC * lensUnit ? lensReach(Infinity, lensUnit) : 0)) });
  };
  for (let k = 0; k < cycle.holes.length; k += 1) if (stands(cycle, rails, k)) {
    const seen = seenHole(state, k);
    if (seen !== null && ONE_HOLE.on && rails.flat !== true) add(k, seen.x, seen.y, discOf(seen.mass, s / (spread / lensOf(state)), env.h) * grownOf(cycle, rails.f, k));
    else if (seen !== null) add(k, rails.holeX[k], rails.holeY[k], holeDisc(cycle, rails, k, s / (spread / lensOf(state)), env.h), holeLookOf(cycle, k, rails.t, rails.f).state !== 0 || blown(cycle, bubbleOf(cycle, k, rails.t, rails.f), rails.f) !== null);
  }
  if (!dropsHidden) for (const poke of state.root.pokes) if (poke.kind === 'hole') add(-poke.at, poke.x, poke.y, discOf(pokeMass(CYCLICAL_CLOCK.now() - poke.at), s / (spread / lensOf(state)), env.h));
  return out;
}
/** The web by its weight, in place of its light (`../seeing/weigh-web.ts`): the hidden sheet, every galaxy where it is drawn, every hole. */
function weighed(state: CyclicalState, pixels: Uint32Array, palette: Palette, w: number, h: number, view: View, low: View, seen: number, cycle: Cycle & HolePlaces, rails: RailState, calm: boolean, clock: number, main: boolean, still: boolean): void {
  // (A ride's lens draws the holes as much bigger as the rest: it is no spread of theirs.)
  if (lensOf(state) !== 1) low = { ...low, k: low.k / lensOf(state) };
  const { s, ox, oy, ws, hs, free } = low;
  pixels.fill(0);
  Object.assign(state, { countKey: '', countW: w, countH: h });
  state.gooStale = true;
  const share = Math.min(1, (rails.f - WEIGHS.from) / (WEIGHS.full - WEIGHS.from));
  if (share < 1) {
    drawUnseen(pixels, w, h, { ...low, seen, tick: state.tick }, cycle, rails, palette, state.ground, clock, calm, () => 0);
    weighLight(pixels, w, palette, state.ground, 1 - ease(share));
  }
  weighWeb(pixels, w, h, low, seen, cycle, rails, palette, state.ground, ease(share), still, (put) => {
    const traits = traitsOf(cycle);
    const deep = liftView(w, h, { x: view.cx, y: view.cy, z: view.z, lift: view.lift }, seen, view.k);
    if (openAt(deep.height) > 0) {
      placeDots(placed, cycle, rails, deep, MARGIN);
      if (MEET.on) pairsInto(placed, state, deep, MARGIN);
      for (let n = 0; n < placed.n; n += 1) put(placed.x[n], placed.y[n], smudgeRadius(placed.zoom[n], traits[placed.dot[n]]) * lensOf(state), false);
    } else for (let i = 0; i < cycle.matter.n; i += 1) {
      if (rails.matterIn[i] === 1 || (MEET.on && oneWith(state, i) !== i)) continue;
      const r = view.z >= ZOOM.smudgeFrom ? smudgeRadius(view.z, traits[i]) : 0;
      // (A cell each, and all of them there: its one place, and no list made for each of eighteen thousand.)
      if (r === 0 && view.free) {
        const x = fold(rails.matterX[i] * view.s - view.ox, view.ws);
        const y = fold(rails.matterY[i] * view.s - view.oy, view.hs);
        if (x < w && y < h) put(x, y, 0, false);
        continue;
      }
      for (const x of copiesOf(rails.matterX[i] * view.s - view.ox, view.ws, w, r * 2, view.free)) for (const y of copiesOf(rails.matterY[i] * view.s - view.oy, view.hs, h, r * 2, view.free)) put(x, y, r, false);
    }
    if (main && state.root.round !== undefined && state.root.round.places.length === 0) keepBare(state.root.round, pixels);
    for (let k = 0; k < cycle.holes.length; k += 1) {
      if (!stands(cycle, rails, k)) continue;
      const r = holeDisc(cycle, rails, k, s / low.k, h);
      if (!(r > 0)) continue; // (Just born, it comes from nothing here as everywhere.)
      for (const x of copiesOf(rails.holeX[k] * s - ox, ws, w, r, free)) for (const y of copiesOf(rails.holeY[k] * s - oy, hs, h, r, free)) put(x, y, r, true);
    }
    // Your own, as they grow and go (POINTER's BLACK HOLE).
    if (main && !dropsHidden) for (const poke of state.root.pokes) {
      const mass = poke.kind === 'hole' ? pokeMass(CYCLICAL_CLOCK.now() - poke.at) : 0;
      if (!(mass > 0)) continue;
      const r = discOf(mass, s / low.k, h);
      for (const x of copiesOf(poke.x * s - ox, ws, w, r, true)) for (const y of copiesOf(poke.y * s - oy, hs, h, r, true)) put(x, y, r, true);
    }
  });
}
/**
 * THE BLACK ENDING (`rim-look.ts`), where it stands: `black`, nothing is left to see; `rises`, the crunch's lights come up out of it, where
 * they will stand as it begins; `laid`, the share of the cycle by which the universe is laid on the screen: the crunch's first, all through
 * the rise. When it is calm there is no rise: black until the small universe's still picture.
 */
export function endingAt(state: CyclicalState, env: EngineEnv): { black: boolean; rises: boolean; laid: number; calm: boolean; speed: number } {
  const { f } = state.rails;
  // DARK MATTER's ending and opening: not in reduced motion, nor at SANDBOX's speeds where each turn would be a flash.
  const speed = speedNow(state.root.sandbox.clock, CYCLICAL_CLOCK.now());
  const calm = env.still === true || speed > 100;
  const comes = f >= ENDS.rise && f < ENDING.from && goesOf(state.cycle) !== null;
  const rises = comes && !calm;
  const black = DARK.look !== 'goo' && (blackAt(state.cycle, f) || (comes && calm && f < ENDS.still));
  return { black, rises, laid: rises ? ENDING.from : f, calm, speed };
}
/** THE DRAWING OUT: a picture of the map from the turn to POINT B. In its first moments the picture of before gives way to it, cell by cell. */
let coming = new Uint32Array(0);
function massPane(state: CyclicalState, pixels: Uint32Array, palette: Palette, env: EngineEnv, pulse: number, view: View, main: boolean): void {
  const { w, h } = env;
  const { cycle, rails, root } = state;
  MASS_K.is = main ? view.k / lensOf(state) : 1;
  const low = lowView(w, h, view);
  const seen = main ? view.z * Math.exp(-root.lag) : view.z;
  const heat = main && root.heated ? root.heat : null;
  const dwarfs = DWARFS.on ? dwarfsOf(cycle) : null;
  const pairs = pairsAt(state);
  const deep = liftView(w, h, { x: view.cx, y: view.cy, z: view.z, lift: view.lift }, seen, view.k);
  // (Near enough for a galaxy to have a shape, the web draws its own; the band, the copies and the dark are laid over it.)
  const shaped = view.z >= ZOOM.smudgeFrom || openAt(deep.height) > 0;
  const own = shaped ? (): void => drawMatter(state, pixels, w, h, view, heat, -1, seen, env.still === true) : null;
  pixels.fill(0);
  drawMass(pixels, w, h, low, cycle, trueRails(rails), {
    ink: (i) => (pairs === null ? inkOf(state, i, heat, 0, dwarfs) : burstInk(state, i, inkOf(state, i, heat, 0, dwarfs))),
    one: (i) => pairs !== null && oneWith(state, i) !== i,
    off: (i) => {
      if (pairs === null || pairs.flags[i] === 0) return null;
      const at = pairPlace(state, i, deep);
      if (at === null) return null;
      const own = seenAt(rails, i);
      return { x: at.x - (own.x * view.s - view.ox), y: at.y - (own.y * view.s - view.oy) };
    },
    disc: (k, mass) => darkDisc(cycle, rails, k, mass, low.s / MASS_K.is, h),
    meal: (k) => holeInksOf(state, holeLookOf(cycle, k, rails.t, rails.f), 0, 0).meal,
    holes: ONE_HOLE.on ? { ...holesAsk(state, view, low, w, h), disc: (mass, grown) => greatDisc(rails.f, mass, grown, low.s / MASS_K.is, h, MASS_K.is), grown: null, ink: (i) => inkOf(state, i, heat, 0, dwarfs) } : null,
    helped: { made: { detail: state.detail, share: state.share, spread: state.spread }, cells: low.s / MASS_K.is, apart: MASS_K.is },
    own: shaped,
  }, palette, state.ground, env.still === true, own);
  // Your black holes (POINTER's BLACK HOLE), as ever.
  if (main && !dropsHidden) for (const poke of root.pokes) {
    if (poke.kind !== 'hole') continue;
    const age = CYCLICAL_CLOCK.now() - poke.at;
    const mass = pokeMass(age);
    if (!(mass > 0)) continue;
    const ground = state.ground === 0 ? pixel(0, 0, 0) : state.ground;
    const [x, y, r] = [poke.x * low.s - low.ox, poke.y * low.s - low.oy, discOf(mass, low.s / MASS_K.is, h)];
    if (ONE_HOLE.on) drawDropped(pixels, { w, h, ws: 0, hs: 0, ground }, droppedAt(x, y, r, mass, poke.at, age / 1000, pokeFade(age), gasInk(state)));
    else drawHole(state, pixels, w, h, x, y, r, 0, dye(palette, PULSE_DYE), ground);
  }
  if (SEEING.layer === 'weight') {
    weighLight(pixels, w, palette, state.ground);
  }
  // (WHOLE lays its own chart round its box: `survey.ts` does this itself.)
  if (root.charted !== true) comesOver(state, pixels, w, h, (before) => renderPane(state, before, palette, env, pulse, viewAt(w, h, { x: view.cx, y: view.cy, z: view.z, lift: view.lift }, view.k), main));
}
/** In the first moments of the drawing out: `draw`, the picture of before, by the rails as they are and going round, where its cells have not given way yet. */
export function comesOver(state: CyclicalState, pixels: Uint32Array, w: number, h: number, draw: (before: Uint32Array) => void): void {
  const { rails } = state;
  const come = ((rails.f - WIDTH.turn) * 60) / COMES;
  if (come >= 1) return;
  if (coming.length !== w * h) coming = new Uint32Array(w * h);
  state.rails = trueRails(rails);
  SHEET.flat = false;
  try {
    draw(coming);
  } finally {
    state.rails = rails;
    SHEET.flat = true;
  }
  for (let y = 0; y < h; y += 1) for (let x = 0; x < w; x += 1) if (turnOf(x, y) >= come) pixels[y * w + x] = coming[y * w + x];
}
/** Whether the map being drawn is the one universe on the screen, where galaxies are torn (`torn-live.ts`), and not the sky round one, or a pane. */
let tornHere = false;
/** Those on their way in to a hole, kept back by `drawDeep` till the sky is bent; and the crowd they are drawn as. */
const tornHeld: TornHeld[] = [];
const tornCrowd = newCrowd();
function drawTornHeld(state: CyclicalState, pixels: Uint32Array, w: number, h: number, floor: number, bends: ReadonlySet<number>): void {
  const traits = traitsOf(state.cycle);
  tornCrowd.n = 0;
  tornCrowd.stood = -1;
  for (const one of tornHeld) {
    const { x, y, zoom, light } = one.way(bends.has(one.hole) ? (away, r) => seenBent(away, r, lensUnit) : null);
    if (light <= 0.02) continue;
    const ink = litOf(inkOf(state, one.dot, null), light, floor);
    const r = smudgeRadius(zoom, traits[one.dot]);
    if (zoom >= SMUDGE.blend) crowdAdd(tornCrowd, x, y, r, ink, traits[one.dot], zoom, one.dot, light);
    else smudgeAt(pixels, w, h, x, y, r, ink);
  }
  crowdDraw(tornCrowd, pixels, w, h, { state, heat: null, floor, whole: true });
}
function renderPane(state: CyclicalState, pixels: Uint32Array, palette: Palette, env: EngineEnv, pulse: number, view: View, main: boolean): void {
  const { w, h } = env;
  const seen = main ? view.z * Math.exp(-state.root.lag) : view.z;
  colours(state, palette, env.ground ?? 0, seen);
  if (ONE_HOLE.on) seeRings(palette);
  const low = lowView(w, h, view);
  const { s, ox, oy, ws, hs, free } = low;
  const rails = state.rails;
  const cycle = state.cycle;
  const cam: Cam = { x: view.cx, y: view.cy, z: view.z };

  // Smaller than full size: the zoom into the next cycle (and, through its last frames, the next cycle showing through the
  // dust square by square), or the new cycle spreading back out.
  const sigma = scaleAt(rails.f);
  // THE BLACK ENDING: from POINT B nothing is left to see; then the crunch's lights come up. (The next opening is still made meanwhile, inside `drawEnding`.)
  const { black, rises, laid, calm, speed } = endingAt(state, env);
  if (main) driveSeen(state, cam, sigma);
  const small = scaleAt(laid);
  const smallView = { s: viewOf(w, h).s * small * cam.z, cx: cam.x, cy: cam.y, clock: momentOf(state) / Math.max(1, speed) };
  const ending = (): void => drawEnding(pixels, w, h, rails.f, palette, state.ground, state.next?.cycle ?? null, calm, smallView);
  if (black) {
    pixels.fill(0);
    if (sigma < 1) ending();
    Object.assign(state, { countKey: '', countW: w, countH: h, gooStale: true });
    return;
  }
  if (sigma < 1) {
    // (WEIGHT: what stands shrinks as the universe does; what the last pinch makes of it is on the map's scale too.)
    const weighs = SEEING.layer === 'weight';
    // (The rise lasts minutes, over a universe that stands still: its lights are gathered once, and again only when what they are made of has
    // changed: the cycle, the next one, the colours, the screen, the place looked at.)
    const riseFor = rises ? [cycle, state.next?.cycle, state.palette, state.ground, state.haze, state.seenIn, w, h, smallView.s, cam.x, cam.y, state.lenses] : null;
    const kept = riseFor !== null && state.rise !== undefined && riseFor.every((v, k) => v === state.rise?.of[k]);
    if (riseFor === null) state.rise = undefined;
    if (kept) {
      // (Nothing of the zoom's picture is needed.)
    } else if (weighs && rails.f >= STILL_FROM) {
      const ss = viewOf(w, h).s * small * cam.z;
      weighSmall(pixels, w, h, ss, cam.x, cam.y, palette, state.ground, (put) => {
        const traits = traitsOf(cycle);
        for (let i = 0; i < cycle.matter.n; i += 1) if (rails.matterIn[i] !== 1) put(rails.matterX[i], rails.matterY[i], smudgeRadius(cam.z * small, traits[i]) * (cam.z * small >= ZOOM.smudgeFrom ? 1 : 0), false);
        for (let k = 0; k < cycle.holes.length; k += 1) {
          const r = stands(cycle, rails, k) ? holeDisc(cycle, rails, k, ss, h) : 0;
          if (r > 0) put(rails.holeX[k], rails.holeY[k], r, true);
        }
      });
    } else drawSmall(state, state.small, cycle, rails, small, pixels, w, h, cam);
    const next = state.next;
    // (COSMOLOGY's pinch: where the small universe shows each old hole, and the clock, `drawEnding`'s `SmallView`.)
    if (DARK.look !== 'goo') {
      ending();
      if (riseFor !== null) {
        if (!kept) state.rise = { of: riseFor, lights: riseOf(pixels, w, h, palette, state.ground, state.next?.cycle ?? null, smallView) };
        if (state.rise !== undefined) drawRise(pixels, state.rise.lights, rails.f, state.ground);
      }
    } else if (rails.f >= DISSOLVE_FROM && next !== null) {
      if (state.other.length !== w * h) state.other = new Uint32Array(w * h);
      const other = state.other;
      drawSmall(state, state.smallNext, next.cycle, next.rails, sigma, other, w, h, cam);
      const u = (rails.f - DISSOLVE_FROM) / (1 - DISSOLVE_FROM);
      for (let y = 0; y < h; y += 1) for (let x = 0; x < w; x += 1) if (turnOf(x, y) < u) pixels[y * w + x] = other[y * w + x];
    }
    state.gooStale = true;
    if (weighs) weighLight(pixels, w, palette, state.ground);
    return;
  }

  if (rails.flat === true) {
    Object.assign(state, { countKey: '', countW: w, countH: h, gooStale: true });
    massPane(state, pixels, palette, env, pulse, view, main);
    return;
  }
  if (SEEING.layer === 'weight' && rails.f >= WEIGHS.from) {
    weighed(state, pixels, palette, w, h, view, low, seen, cycle, rails, calm, momentOf(state) / Math.max(1, speed), main, env.still === true);
    return;
  }
  if (DARK.look === 'goo') countGoo(state, w, h, low);
  if (DARK.look !== 'goo') {
    Object.assign(state, { countKey: '', countW: w, countH: h });
    pixels.fill(0);
  } else if (low.g > 1) drawCoarse(state, low, w, h);
  else if (state.gooStale) {
    drawGoo(state, w, h, s, 0, h, state.density, state.gooLayer, low.bx, low.by);
    state.gooStale = false;
    state.band = 0;
  } else {
    // A round of bands drawn behind from counts frozen at its start, then swapped in whole (Luke's scan lines, above).
    const band = state.band;
    if (band === 0) {
      if (state.gooFrozen.length !== state.density.length) state.gooFrozen = new Float32Array(state.density.length);
      state.gooFrozen.set(state.density);
      if (state.gooBack.length !== w * h) state.gooBack = new Uint32Array(w * h);
    }
    drawGoo(state, w, h, s, Math.floor((band * h) / GOO_PARTS), Math.floor(((band + 1) * h) / GOO_PARTS), state.gooFrozen, state.gooBack, low.bx, low.by);
    state.band = (band + 1) % GOO_PARTS;
    if (state.band === 0) {
      const shown = state.gooLayer;
      state.gooLayer = state.gooBack;
      state.gooBack = shown;
    }
  }
  if (DARK.look === 'goo') pixels.set(state.gooLayer);
  // UV3b: the web's threads bend toward a hole that is taking something (web-bend.ts), on the goo alone, before anything else is laid.
  // (GL6b: a hole keeps its size while space spreads, its disc from the size zoom; the frame's callers hand it `s`.)
  const unvFrame: UniverseFrame = { cycle, rails, s, ox, oy, ws, hs, free, discOf: (mass, at, hh) => discOf(mass, at / (low.k / lensOf(state)), hh), grown: (k) => grownOf(cycle, rails.f, k), copiesOf };
  if (DARK.look === 'goo') bendWebToHoles(pixels, w, h, unvFrame);

  // OMEGA GRAND part 4: the far galaxies behind the web and each galaxy's companions (`deepfield.ts`), under the galaxies.
  const brightest = (i: number) => state.matterLut[Math.round(rails.potential[i] * (POTENTIAL_STEPS - 1)) * BRIGHT_STEPS + BRIGHT_STEPS - 1];
  if (view.z <= DEEP.from && env.still !== true) practiseWeb({ n: cycle.matter.n, x: rails.matterX, y: rails.matterY, gone: rails.matterIn, colour: brightest });
  if (view.z > DEEP.from) {
    const web = webOf(cycle);
    readWeb(web, `${Math.floor(rails.f * 200)}/${state.matterLut[0]}`, { n: cycle.matter.n, x: rails.matterX, y: rails.matterY, gone: rails.matterIn, colour: brightest });
    // (Seen through a ride's lens there are as many of them as ever: the sky behind is not left bare.)
    drawDeepField(pixels, w, h, lensOf(state) === 1 ? view : { ...view, z: view.z * lensOf(state) }, web, state.ground, skyBehind(state));
    // (A galaxy stands nearer or farther than the view: its companions follow its own zoom.)
    if (view.z > COMPANIONS.from / 2) {
      const traits = traitsOf(cycle);
      placeStand(farPlaced, cycle, rails, liftView(w, h, { x: view.cx, y: view.cy, z: view.z, lift: view.lift }, seen, view.k));
      if (MEET.on) pairsInto(farPlaced, state, liftView(w, h, { x: view.cx, y: view.cy, z: view.z, lift: view.lift }, seen, view.k), COMPANIONS.margin, COMPANIONS.from);
      drawAllCompanions(pixels, w, h, farPlaced, (i, zoom) => smudgeRadius(zoom, traits[i]) * longOf(zoom) * lensFor(state, i), (i) => dimmed(state, brightest(i), goingNow(state, i)), state.ground);
    }
  }
  // ONE BLACK HOLE: what falls into a hole is drawn star by star, and where a galaxy is a cell, what stands behind one is bent one by one: not by the web.
  const holes = ONE_HOLE.on && rails.f < STILL_FROM ? holesAsk(state, view, low, w, h) : null;
  // (Who becomes one with whom is found out a little a picture, before it is asked: until the first suns for the map, and in the minutes before the turn for its ending.)
  if (ONE_HOLE.on && main && env.still !== true) bodiesAhead(cycle, massFrom(cycle.n) && rails.f > WIDTH.turn - 0.06 ? GREAT : null, 2);
  const shown = holes === null ? [] : shownNow(cycle, holes);
  const bents = holes === null || view.z >= ZOOM.smudgeFrom ? null : behindsOf(holes, shown);
  const giving = holes !== null && holes.near === true ? givingWay(cycle, rails.f, state.minutes) : [];
  if (holes !== null) {
    atHoles = fallingAt(cycle, rails.f);
    for (const { i } of giving) atHoles[i] = GIVES;
    // (The flat map's own pass finds those behind a hole as it goes.)
    if (bents !== null && isDeep({ x: view.cx, y: view.cy, z: view.z, lift: view.lift })) gatherBehind(bents, rails, view, w, h, atHoles, pairsAt(state)?.flags ?? null, holes.ink);
    else behindHoles = bents;
    const camera = { x: view.cx, y: view.cy, z: view.z, lift: view.lift };
    if (bents === null && isDeep(camera)) holding = glassesInto(HOLDS, cycle, holes, shown, heightOf(camera.z, camera.lift), openAt(heightOf(camera.z, camera.lift)), ownAt(view.z));
    HELD.crowd.n = 0;
  }
  const held = holding;
  BY_CELLS.is = view.z < ZOOM.smudgeFrom;
  gatherBand(cycle, rails);
  tornHere = main && TORN.on;
  tornHeld.length = 0;
  try {
    drawMatter(state, pixels, w, h, view, main && state.root.heated ? state.root.heat : null, -1, seen, env.still === true);
  } finally {
    tornHere = false;
    behindHoles = null;
    atHoles = null;
    holding = null;
  }
  if (BY_CELLS.is && BANDED !== null) paintBand(pixels, w, h, view, cycle, rails, state.ground === 0 ? pixel(0, 0, 0) : state.ground, (i) => inkOf(state, i, null));
  if (holes !== null && held === null) for (const { i, part } of giving) {
    let [x, y] = [rails.matterX[i] * view.s - view.ox, rails.matterY[i] * view.s - view.oy];
    if (view.free) [x, y] = [fold(x, view.ws), fold(y, view.hs)];
    giveWay(pixels, w, h, x, y, holes.size(i) * 1.6 + 1, part);
  }
  // The dark matter, unseen: what it does to the light behind it (`darkmatter.ts`).
  if (DARK.look !== 'goo') drawUnseen(pixels, w, h, { ...low, seen, tick: state.tick, fast: speed > 100, rough: state.detail !== 'high', round: main ? state.root.round : undefined }, cycle, rails, palette, state.ground, momentOf(state) / Math.max(1, speed), calm, (i) => state.matterLut[Math.round(rails.potential[i] * (POTENTIAL_STEPS - 1)) * BRIGHT_STEPS + BRIGHT_STEPS - 1]);
  // The far galaxies bent round the web (`darkweb.ts`), in the cells nothing has lit; DETAIL LOW leaves them out.
  if (state.detail !== 'low') drawBent(pixels, w, h, { ...low, tick: state.tick }, cycle, rails, palette, state.ground, behindLight(cycle) * webShows(rails.f));

  // The black holes: the biggest few bend what is behind them, then every hole is a black disc with a faint glow of light
  // round it, so that at POINT B, with the goo and the matter all taken, the holes are what is left to see (Luke: "The holes
  // take it too": "at POINT B the sky is dark, with only the holes left"). Through a moved camera, at each copy that shows.
  if (holes !== null) {
    if (main && state.root.round !== undefined && state.root.round.places.length === 0) keepBare(state.root.round, pixels);
    // Yours (POINTER's BLACK HOLE) are holes like any other, and have eaten no galaxy: the gas where one is dropped falls into it.
    if (main && !dropsHidden) for (const poke of state.root.pokes) {
      if (poke.kind !== 'hole') continue;
      const age = CYCLICAL_CLOCK.now() - poke.at;
      const mass = pokeMass(age);
      if (!(mass > 0)) continue;
      const { x, y } = holes.cell(poke.x, poke.y);
      shown.push(droppedAt(x, y, holes.disc(mass, 1), mass, poke.at, age / 1000, pokeFade(age), gasInk(state)));
    }
    bendRound(pixels, holes, shown);
    if (bents !== null) layBehinds(pixels, holes, bents);
    if (held !== null) layAllHeld(state, pixels, held, giving, main && state.root.heated ? state.root.heat : null, env.still === true);
    // (The realm's pulse: every ring burns brighter, all on this frame.)
    holes.glow = pulse * PULSE;
    drawBodies(pixels, cycle, holes, shown);
    pulseOutward(pixels, holes, shown, AFTER.reach, wave.run, wave.strength);
    drawTheEnding(state, pixels, w, h, low);
    if (SEEING.layer !== 'weight') return;
    weighLight(pixels, w, palette, state.ground);
    return;
  }
  const born = bornBySize(cycle, rails);
  const lensed = born.slice(0, Math.min(state.lenses, born.length));
  const also = state.lensAlso ?? -1;
  if (also >= 0 && stands(cycle, rails, also) && !lensed.includes(also)) lensed.push(also);
  // UV3a: a hole that is feeding or blazing bends the sky too (its light is the web it has pushed), at most FED_LENSES more.
  const looks = new Map<number, HoleLook>();
  let fed = 0;
  for (const k of born) {
    const look = holeLookOf(cycle, k, rails.t, rails.f);
    if (look.state === 0) continue;
    looks.set(k, look);
    if (fed < FED_LENSES && !lensed.includes(k) && holeDisc(cycle, rails, k, s / (low.k / lensOf(state)), h) <= BIGGEST_DISC * lensUnit) {
      lensed.push(k);
      fed += 1;
    }
  }
  // A hole whose disc is past BIGGEST_DISC (a great hole, now drawn at its true size) bends through `RIM.bend`, biggest first, to
  // at most RIM.budget screens of cells a frame; the rest as they always were.
  let rimLeft = RIM.budget * w * h;
  if (main && state.root.round !== undefined && state.root.round.places.length === 0) keepBare(state.root.round, pixels);
  for (const k of lensed) {
    const r = holeDisc(cycle, rails, k, s / (low.k / lensOf(state)), h);
    const great = r > BIGGEST_DISC * lensUnit;
    if (great && (RIM.bend === null || rimLeft <= 0)) continue;
    const ring = r * RING;
    const reach = great ? r + lensReach(Infinity, lensUnit) : ring;
    for (const cx of copiesOf(rails.holeX[k] * s - ox, ws, w, reach, free)) {
      for (const cy of copiesOf(rails.holeY[k] * s - oy, hs, h, reach, free)) {
        if (!great) bendSky(pixels, w, h, cx, cy, ring, lensUnit);
        else if (RIM.bend !== null && rimLeft > 0) rimLeft -= RIM.bend(pixels, w, h, cx, cy, r, undefined, lensUnit);
      }
    }
  }
  // GL10: a galaxy in its last three minutes, HOME too, is a dotted stream of its own colour winding into its hole (stream-look.ts), under the holes' light.
  if (DARK.look === 'goo') drawStreams(pixels, w, h, unvFrame, (i) => state.matterLut[Math.round(rails.potential[i] * (POTENTIAL_STEPS - 1)) * BRIGHT_STEPS + BRIGHT_STEPS - 1], pixel(255, 250, 235), MEET.on ? (i) => oneWith(state, i) !== i : undefined);
  // Never from POINT B on: the universe holds truly still there (B3, B7).
  const lit = rails.f < STILL_FROM ? pulse * PULSE : 0;
  const bright = dye(palette, PULSE_DYE);
  const floor = state.ground === 0 ? pixel(0, 0, 0) : state.ground;
  // (ONE BLACK HOLE: nothing of a hole's own shines; from POINT B on there is its disc, and nothing round it.)
  const holeAt = (cx: number, cy: number, r: number, come = 1): void => {
    if (ONE_HOLE.on) layDiscs(pixels, w, h, [discAt(cx, cy, r)]);
    else drawHole(state, pixels, w, h, cx, cy, r, lit, bright, floor, rails.f < STILL_FROM, come);
  };
  for (const k of born) {
    const r = holeDisc(cycle, rails, k, s / (low.k / lensOf(state)), h);
    const come = comeOf(cycle, rails.f, k);
    const reach = r + ringOf(r);
    for (const cx of copiesOf(rails.holeX[k] * s - ox, ws, w, reach, free)) for (const cy of copiesOf(rails.holeY[k] * s - oy, hs, h, reach, free)) holeAt(cx, cy, r, come);
    const look = looks.get(k);
    // UV3b: the bubbles a blazing hole has blown, fading over a few minutes once it is quiet (a faded one in the goo's own tone).
    const bubble = blown(cycle, bubbleOf(cycle, k, rails.t, rails.f), rails.f);
    if (look !== undefined || bubble !== null) {
      const ink = holeInksOf(state, look ?? QUIET_LOOK, bright, floor);
      for (const cx of copiesOf(rails.holeX[k] * s - ox, ws, w, r * (BUBBLE_LONGEST * 1.25 + 3), free)) for (const cy of copiesOf(rails.holeY[k] * s - oy, hs, h, r * (BUBBLE_LONGEST * 1.25 + 3), free)) {
        if (bubble !== null) drawBubbles(pixels, w, h, cx, cy, r, bubble, ink, state.gooLut);
        if (look !== undefined) drawHoleLight(pixels, w, h, cx, cy, r, look, ink, cycle.holes[k].id, rails.f * JET_TURNS);
      }
    }
  }
  // A GALAXY TORN BY A HOLE: its own stars, over the hole they fall round (what is behind it goes round it).
  if (main && tornHeld.length > 0) drawTornHeld(state, pixels, w, h, floor, new Set(lensed));
  if (main && TORN.on) drawFalls(state, pixels, liftView(w, h, cam.lift === undefined ? { ...cam, lift: view.lift } : cam, seen, view.k), floor);
  drawTheEnding(state, pixels, w, h, low);
  // Your black holes (POINTER's BLACK HOLE): the same disc and light, growing, then fading back.
  if (main && !dropsHidden) {
    const real = CYCLICAL_CLOCK.now();
    for (const poke of state.root.pokes) {
      if (poke.kind !== 'hole') continue;
      const mass = pokeMass(real - poke.at);
      if (!(mass > 0)) continue;
      const r = discOf(mass, s / (low.k / lensOf(state)), h);
      const reach = r + ringOf(r);
      for (const cx of copiesOf(poke.x * s - ox, ws, w, reach, true)) for (const cy of copiesOf(poke.y * s - oy, hs, h, reach, true)) holeAt(cx, cy, r);
    }
  }
  // (WEIGHT, before there is a web to weigh: the opening, on the map's scale.)
  if (SEEING.layer === 'weight') weighLight(pixels, w, palette, state.ground);
  if (main && SEEING.layer === 'weight' && state.root.round?.kept === true) weighLight(state.root.round.bare, w, palette, state.ground);
}

/** The box is the observable universe: 93 billion light-years across (the DESIGN's `UNIVERSE_LY`). */
export const UNIVERSE_LY = 93e9; /* REAL A1 A3 A4 */

const HOME_DOTS = new WeakMap<object, number>();
/**
 * Home's own matter dot, in every cycle at every DETAIL (the cycle's dots are the web's): of the dots that hold HOME (their
 * starting place in a HOME patch, `galaxies.ts`), the one that started nearest the universe's middle. Not merely the nearest
 * dot: at HIGH the two middle columns are equally near, and that tie went one patch west of HOME (STARFIELD, 2026-12-13: a
 * dive there was an ordinary, unlit galaxy). With no dot in a HOME patch, the nearest.
 */
export function homeDotOf(cycle: Cycle): number {
  const kept = HOME_DOTS.get(cycle);
  if (kept !== undefined) return kept;
  const m = cycle.matter;
  let best = -1;
  let bestD = Infinity;
  let near = 0;
  let nearD = Infinity;
  for (let i = 0; i < m.n; i += 1) {
    const d = Math.hypot(around(m.qx[i] - W / 2, W), around(m.qy[i] - H / 2, H));
    if (d < nearD) {
      near = i;
      nearD = d;
    }
    if (d < bestD && isHomePatch(...patchOf(m.qx[i], m.qy[i]))) {
      best = i;
      bestD = d;
    }
  }
  const home = best >= 0 ? best : near;
  HOME_DOTS.set(cycle, home);
  return home;
}

/** The knot a patch sits in, numbered as the hover label numbers one (its great hole's: the nearest seat's). */
function knotNumber(cycle: Cycle, patch: number): number {
  const places = placesOf(cycle);
  let best = -1;
  let bestD = Infinity;
  const c = patch % places.cols;
  const r = Math.floor(patch / places.cols);
  for (let h = 0; h < places.seatPatch.length; h += 1) {
    const sc = places.seatPatch[h] % places.cols;
    const sr = Math.floor(places.seatPatch[h] / places.cols);
    const d = Math.hypot(around(sc - c, places.cols), around(sr - r, places.rows));
    if (d < bestD) {
      best = h;
      bestD = d;
    }
  }
  return best + 1;
}

/**
 * The readings quiet readout reads from the cosmos (OMEGA-STRUCTURE part 5's `whereLine`; not meters of the window's): `view-ly`
 * the width of the view in light-years; `place` what the view's middle is in (0 VOID, 1 THREAD, 2 KNOT), `knot` its number
 * (knots only); and with HOME switched on `home-ly` how far home is, `home-in-view` above 0 while home is on the screen. Only for the one universe on the
 * screen at its full size, as the camera is.
 */
function whereReadings(state: CyclicalState): Reading[] {
  if (panesShown(state) !== 1 || scaleAt(state.rails.f) < 1) return [];
  // (Aimed at another galaxy the picture is the same, so what it reads glides there: `Root.lag`.)
  const cam = { ...state.root.cam, z: seenZoom(state) };
  const rails = state.rails;
  const places = placesOf(state.cycle);
  const patch = patchIndexOf(cam.x, cam.y);
  // The screen's shape is the last one counted for (2 to 1 until a picture has been made).
  const aspect = state.countW > 0 && state.countH > 0 ? state.countW / state.countH : W / H;
  const out: Reading[] = [
    // (The web fills the screen, so on one narrower than it its sides are cut off: they are not in view.)
    { id: 'view-ly', label: 'VIEW', value: (UNIVERSE_LY * Math.min(1, aspect / (W / H))) / cam.z, most: UNIVERSE_LY, quiet: true },
    { id: 'place', label: 'PLACE', value: places.place[patch], most: 2, quiet: true },
  ];
  if (places.place[patch] === 2) out.push({ id: 'knot', label: 'KNOT', value: knotNumber(state.cycle, patch), most: Math.max(1, state.cycle.holes.length), quiet: true });
  if (!HOME.on) return out;
  const home = homeDotOf(state.cycle);
  const dx = nearOn(rails.matterX[home] - cam.x, W);
  const dy = nearOn(rails.matterY[home] - cam.y, H);
  const base = Math.max(aspect / W, 1 / H);
  const k = spreadOf(state);
  const halfW = aspect / (2 * base * cam.z * k);
  const halfH = 1 / (2 * base * cam.z * k);
  out.push({ id: 'home-ly', label: 'HOME', value: Math.hypot(dx, dy) * UNIVERSE_LY * k, most: UNIVERSE_LY * k, quiet: true });
  out.push({ id: 'home-in-view', label: 'HOME IN VIEW', value: Math.abs(dx) <= halfW && Math.abs(dy) <= halfH ? 1 : 0, most: 1, quiet: true });
  return out;
}

/** How much of all matter nothing can be seen of any more, 0 to 1: inside a hole or behind the edge. (The rest of ENTROPY is only burned out.) */
function hiddenShare(inside: Uint8Array): number {
  let n = 0;
  for (let i = 0; i < inside.length; i += 1) n += inside[i];
  return inside.length === 0 ? 0 : n / inside.length;
}

export function cyclicalMeters(state: CyclicalState): Reading[] {
  const rails = state.rails;
  return [
    { id: 'entropy', label: 'ENTROPY', value: Math.round(rails.entropy * 100), most: 100 },
    { id: 'potential', label: 'POTENTIAL', value: Math.round(rails.potentialLeft * 100), most: 100 },
    { id: 'friction', label: 'FRICTION', value: Math.round(rails.frictionNow * 100), most: 100 },
    { id: 'hidden', label: 'HIDDEN', value: Math.round(hiddenShare(rails.matterIn) * 100), most: 100, quiet: true },
    { id: 'cycle', label: 'CYCLE', value: state.n, most: Math.max(1, state.n) },
    // What AUTO (or the reader) drew it at: HIGH 3, MEDIUM 2, LOW 1.
    { id: 'detail', label: 'DETAIL', value: LADDER.length - LADDER.indexOf(state.detail), most: LADDER.length },
    // (Fewer galaxies than there are: WHAT IS REAL says so.)
    ...(state.detail === 'high' ? [] : [{ id: 'one-in', label: 'ONE GALAXY IN', value: Math.round((LATTICES.high.matter[0] * LATTICES.high.matter[1]) / state.cycle.matter.n), most: 4, quiet: true as const }]),
    ...whereReadings(state),
  ];
}

/** POINTER's choice on the calm background. */
export function pointerOf(values: Values): 'friction' | 'hole' | 'ignore' {
  return values.pointer === 'hole' ? 'hole' : values.pointer === 'ignore' ? 'ignore' : 'friction';
}

/** A cell of the screen as a place in the universe, through a view. */
export function cellToUniverse(view: View, x: number, y: number): { x: number; y: number } {
  return { x: fold((x + view.ox) / view.s, W), y: fold((y + view.oy) / view.s, H) };
}

/** The nearest way round between two places along a periodic side. */
const around = (d: number, span: number): number => d - span * Math.round(d / span);
const nearOn = wayOn;

/** A poke kept: the newest last, the oldest let go past `POKE.most` (your holes, at most twelve, kept among them). */
function addPoke(root: Root, poke: Poke): void {
  root.pokes.push(poke);
  if (poke.kind === 'hole') {
    const holes = root.pokes.filter((p) => p.kind === 'hole');
    if (holes.length > 12) root.pokes.splice(root.pokes.indexOf(holes[0]), 1);
  }
  while (root.pokes.length > POKE.most) {
    const first = root.pokes.findIndex((p) => p.kind === 'friction');
    root.pokes.splice(first < 0 ? 0 : first, 1);
  }
}

/** FRICTION stirred at a cell: a new point of heat, unless the last one is close by and fresh (`POKE.gap`). */
function stir(root: Root, view: View, x: number, y: number, real: number, force = false): void {
  const at = cellToUniverse(view, x, y);
  let last: Poke | null = null;
  for (let i = root.pokes.length - 1; i >= 0; i -= 1) {
    if (root.pokes[i].kind === 'friction') {
      last = root.pokes[i];
      break;
    }
  }
  if (!force && last !== null && real - last.at < 250 && Math.hypot(nearOn(at.x - last.x, W), nearOn(at.y - last.y, H)) < POKE.gap / view.z) return;
  addPoke(root, { kind: 'friction', x: at.x, y: at.y, at: real });
}

/** ONE SHARED UNIVERSE: everybody's holes among this page's own pokes, each at its moment of the universe; and the one just dropped here on its way to SERVER, once the press was no drag. */
const LAID = new WeakMap<Root, number>();
function laySharedHoles(root: Root): void {
  if (SHARED.held !== null) {
    const held = root.pokes.find((p) => p.id === SHARED.held);
    // (A drag took it back: it was never dropped.)
    if (held === undefined) refused(SHARED.held);
    if (held === undefined || root.drag?.poke !== held) {
      const hole = SHARED.waiting.find((h) => h.id === SHARED.held);
      if (hole !== undefined) SHARED.out.push(hole);
      SHARED.held = null;
    }
  }
  if (LAID.get(root) === SHARED.seen) return;
  LAID.set(root, SHARED.seen);
  const had = new Map(root.pokes.filter((p) => p.id !== undefined).map((p) => [p.id, p]));
  root.pokes = root.pokes.filter((p) => p.id === undefined);
  for (const hole of [...SHARED.holes, ...SHARED.waiting]) {
    const poke = had.get(hole.id) ?? { kind: 'hole' as const, x: hole.x, y: hole.y, at: 0, id: hole.id };
    poke.at = universeMs(hole.at);
    root.pokes.push(poke);
  }
}

/** The stirring's heat laid on its grid again (it fades as the pokes do), and the pokes that have faded let go. */
function heatUp(root: Root, real: number): void {
  root.pokes = root.pokes.filter((p) => real - p.at < POKE.fade);
  const heat = root.heat;
  heat.fill(0);
  let any = false;
  const reach = POKE.reach;
  for (const poke of root.pokes) {
    if (poke.kind !== 'friction') continue;
    const fade = pokeFade(real - poke.at);
    if (!(fade > 0)) continue;
    any = true;
    const hx = (poke.x / W) * HEAT_W;
    const hy = (poke.y / H) * HEAT_H;
    const bx = Math.floor(hx);
    const by = Math.floor(hy);
    for (let dy = -reach; dy <= reach; dy += 1) {
      for (let dx = -reach; dx <= reach; dx += 1) {
        const ex = bx + dx + 0.5 - hx;
        const ey = by + dy + 0.5 - hy;
        const d2 = (ex * ex + ey * ey) / (reach * reach);
        if (d2 >= 1) continue;
        const cell = round(by + dy, HEAT_H) * HEAT_W + round(bx + dx, HEAT_W);
        heat[cell] += fade * (1 - d2);
      }
    }
  }
  root.heated = any;
}

/** The camera eased toward where it was sent (`camTo`): a share of the way each step, the zoom on its logarithm. */
function easeCam(root: Root): void {
  const ease = root.ease ?? ZOOM.ease;
  root.lag = Math.abs(root.lag) < 1e-3 ? 0 : root.lag * (1 - ease);
  const c = root.cam;
  // (Where it is sent is read from the same galaxy it is, whoever sent it: `focusOn` changes the two together.)
  const t = (root.camTo.lift ?? 0) === (c.lift ?? 0) ? root.camTo : (root.camTo = { ...root.camTo, lift: c.lift });
  if (c.x === t.x && c.y === t.y && c.z === t.z) return;
  const lz = Math.log(c.z);
  const lt = Math.log(t.z);
  const dx = nearOn(t.x - c.x, W);
  const dy = nearOn(t.y - c.y, H);
  if (Math.abs(lt - lz) < 1e-3 && Math.abs(dx) < 1e-5 && Math.abs(dy) < 1e-5 && glideEnds(root) === null) {
    root.cam = { ...t };
    return;
  }
  // (In OMEGA, `ease` set, no faster than a galaxy at its far end: the hand-over keeps its pace.)
  const most = root.ease === undefined ? Infinity : ROLL_PACE;
  // (EVEN WHEEL: what the wheel sent it to it goes to by the one law; a click's flight, and any move that is no zoom, as ever.)
  const by = !EVEN_WHEEL.on || root.ease === undefined || goOf(root).gliding || goOf(root).inward ? null : glide(root, 'near', lz, lt, most * 60);
  const z = Math.exp(by ?? lz + Math.max(-most, Math.min(most, (lt - lz) * ease)));
  if (EVEN_WHEEL.on && by === null) glideSeen(root, 'near', lz, Math.log(z), lt);
  // Zoomed about a place, that place stays on its cell all the way there, not only at the end.
  const k = Math.abs(lt - lz) < 1e-3 ? ease : (t.z * (z - c.z)) / (z * (t.z - c.z));
  root.cam = { x: fold(c.x + dx * k, W), y: fold(c.y + dy * k, H), z, lift: c.lift };
}

/** The zoom read from a galaxy of this lift from here on: not a cell of the picture changes (`lift.ts`). False: the view has gone by it. */
function focusOn(root: Root, lift: number): boolean {
  const now = refocus(root.cam.z, root.cam.lift ?? 0, lift);
  const to = refocus(root.camTo.z, root.camTo.lift ?? root.cam.lift ?? 0, lift);
  if (now === null || to === null) return false;
  root.lag += Math.log(now / root.cam.z);
  root.cam = { ...root.cam, z: now, lift };
  root.camTo = { ...root.camTo, z: to, lift };
  return true;
}

/** The zoom the web's picture reads at now. */
export const seenZoom = (state: CyclicalState): number => state.root.cam.z * Math.exp(-state.root.lag);

/** The zoom read from dot `i`, the picture as it is. False: the view has gone by it. */
export const focusDot = (state: CyclicalState, i: number): boolean => focusOn(state.root, pairLift(state, i));

/**
 * THE DRAG (Luke, 2026-12-11: "in the most zoomed out version of the universe U need to be able to click and drag around"): how
 * much of the hand's newest move its speed takes a step, how much of that speed the web keeps each step once let go (gone in
 * about 0.6 of a second), the least it glides at, and how far (cells) a press may
 * stray and still be a plain click.
 */
export const GRIP = { mix: 0.35, keep: 0.875, least: 0.05, click: 2 };

/** `seen`: a galaxy in a meeting goes as the pass has it: the cells it is on, and is sent to. */
export type Followed = { dot: number; n: number; x: number; y: number; k: number; seen?: { env: EngineEnv; at: { x: number; y: number }; to: { x: number; y: number } } };

/**
 * THE FOLLOW BETWEEN ROLLS: the galaxy rolled on, where it is before the web steps, while the pointer stays on it; null: none.
 * Each galaxy moves along its thread, and the spread (GL6b) draws that move up to 3 times longer, so one rolled on slid out from
 * under a still pointer. It is followed only while the camera is being sent to keep it there: a drag, a glide, a click's glide, an
 * arrow, a flight or home sends it elsewhere, and any of them lets go. Followed, the aim does not run out (`AIM.hold`), so rolling
 * back out keeps it too.
 */
function followed(state: CyclicalState, env: EngineEnv): Followed | null {
  const { root, rails } = state;
  const aim = root.aim;
  if (aim === null || aim.dot < 0) return null;
  aim.dot = oneWith(state, aim.dot);
  const p = env.pointer;
  const now = CYCLICAL_CLOCK.now();
  const still = p !== null && !p.down && Math.hypot(p.x - aim.px, p.y - aim.py) <= AIM.moved && rails.matterIn[aim.dot] !== 1;
  // (Let go of, it runs out as before. Followed the step before, a tab left for a minute does not let go of it.)
  if (!still || root.glide !== null || (aim.follow !== true && now - aim.at > AIM.hold)) {
    aim.follow = false;
    return null;
  }
  const sent = dotAt(state, aim.dot, env, root.camTo);
  aim.follow = Math.hypot(sent.x - aim.px - aim.dx, sent.y - aim.py - aim.dy) <= AIM.moved;
  if (!aim.follow) return null;
  aim.at = now;
  const seen = MEET.on && inMeeting(state, aim.dot) ? { env, at: dotAt(state, aim.dot, env), to: sent } : undefined;
  return { dot: aim.dot, n: state.n, x: rails.matterX[aim.dot], y: rails.matterY[aim.dot], k: spreadOf(state), seen };
}

/** The camera, and where it eases to, moved with the galaxy followed (its own move and the spread's): it keeps its cell. */
export function follow(state: CyclicalState, was: Followed): void {
  const { root, rails } = state;
  // (A new universe: none of its galaxies is the one followed.)
  if (state.n !== was.n || rails.matterIn[was.dot] === 1) return;
  if (was.seen !== undefined) {
    const { env, at, to } = was.seen;
    root.cam = camForDot(state, was.dot, dotZoom(state, was.dot, root.cam), at.x, at.y, env);
    root.camTo = camForDot(state, was.dot, dotZoom(state, was.dot, root.camTo), to.x, to.y, env);
    return;
  }
  const by = was.k / spreadOf(state);
  const moved = (cam: Cam): Cam => ({ ...cam, x: fold(rails.matterX[was.dot] - nearOn(was.x - cam.x, W) * by, W), y: fold(rails.matterY[was.dot] - nearOn(was.y - cam.y, H) * by, H) });
  root.cam = moved(root.cam);
  root.camTo = moved(root.camTo);
}

/**
 * THE ONE CENTRE: the resting view goes along (`slidAt`, `nearerAt`), slowly, for as long as nobody has touched it. A drag or a roll, in or out, and it is theirs until the ending is over: it is not taken back.
 * Home again once all is dark. (Never the whole map, key W: that one never moves by itself, `survey.ts`, IT STAYS. Its camera counts as moved from the start.)
 */
const SLID = new WeakMap<Root, number>();
const LET_GO = new WeakSet<Root>();
/** A camera on its way to (`x`, `y`): there at once, or an eighth of the way. */
function slidTo(cam: Cam, x: number, y: number, z: number, now: boolean): Cam {
  const dx = nearOn(x - cam.x, W);
  const dy = nearOn(y - cam.y, H);
  const part = now || Math.hypot(dx, dy) < 0.004 ? 1 : 0.08;
  return { ...cam, x: fold(cam.x + dx * part, W), y: fold(cam.y + dy * part, H), z };
}
function slideView({ root, cycle, rails }: CyclicalState): void {
  const centre = centreAt(cycle, rails.f);
  const last = SLID.get(root);
  if (centre === null) {
    if (last !== undefined && !root.roamed && !LET_GO.has(root)) {
      const home = openCam(mapSpread(cycle.n, rails.f));
      root.cam = { ...root.cam, x: home.x, y: home.y, z: home.z };
      root.camTo = { ...root.cam };
    }
    SLID.delete(root);
    LET_GO.delete(root);
    return;
  }
  if (LET_GO.has(root)) return;
  const open = openCam(mapSpread(cycle.n, rails.f)).z;
  // (Where it was left, to half a hundredth: the floor the whole map has goes up by less than that in a step.)
  if (root.roamed || Math.abs(root.camTo.z / (last ?? open) - 1) > 0.005) {
    LET_GO.add(root);
    return;
  }
  const by = slidAt(rails.f, centre.x, centre.y);
  const z = open * nearerAt(rails.f);
  root.cam = slidTo(root.cam, HOME_CAM.x + by.x, HOME_CAM.y + by.y, z, last === undefined);
  root.camTo = slidTo(root.camTo, HOME_CAM.x + by.x, HOME_CAM.y + by.y, z, last === undefined);
  SLID.set(root, z);
}

/** GL6b: never nearer out than the whole universe (1/k), as BACK draws it in. */
function floorCam(root: Root, k: number): void {
  const least = 1 / k;
  if (root.camTo.z < least) root.camTo = { ...root.camTo, z: least };
  if (root.cam.z < least) root.cam = { ...root.cam, z: least };
}

/** The web moved by this many cells under the hand, the camera and where it is easing to alike. */
function panBy(state: CyclicalState, env: EngineEnv, dx: number, dy: number): void {
  const root = state.root;
  const per = Math.max(env.w / W, env.h / H) * root.cam.z * scaleAt(state.rails.f) * spreadOf(state);
  const ux = dx / per;
  const uy = dy / per;
  root.cam = { ...root.cam, x: fold(root.cam.x - ux, W), y: fold(root.cam.y - uy, H) };
  root.camTo = { ...root.camTo, x: fold(root.camTo.x - ux, W), y: fold(root.camTo.y - uy, H) };
  root.roamed = true;
}

/**
 * A press and drag on the bare web moves the whole cosmos under the hand, every way, with no edge (it is periodic: the far side
 * comes in), and glides on a little when let go (not with motion off). Once a step of the page (OMEGA's cosmos steps every
 * other one). In SANDBOX only LOOK drags: its other tools have the press. A poke the press made goes once it turns out a drag.
 */
export function dragCyclical(state: CyclicalState, env: EngineEnv): void {
  const root = state.root;
  const p = env.pointer;
  const was = root.drag;
  if (p !== null && p.down && panesShown(state) === 1 && (!root.sandbox.on || root.sandbox.tool === 'look')) {
    root.glide = null;
    if (was === null) {
      root.drag = { x: p.x, y: p.y, vx: 0, vy: 0, far: 0, poke: null };
      return;
    }
    const dx = p.x - was.x;
    const dy = p.y - was.y;
    was.vx += (dx - was.vx) * GRIP.mix;
    was.vy += (dy - was.vy) * GRIP.mix;
    if (dx === 0 && dy === 0) return;
    was.x = p.x;
    was.y = p.y;
    was.far += Math.hypot(dx, dy);
    // MAP INTUITIVE N2: the map moved by hand: no galaxy clicked to any more.
    if (was.far > GRIP.click) {
      forgetGo(root);
      rideEnd(root);
    }
    if (was.poke !== null && was.far > GRIP.click) {
      const made = was.poke;
      root.pokes = root.pokes.filter((poke) => poke !== made);
      was.poke = null;
    }
    panBy(state, env, dx, dy);
    return;
  }
  if (was !== null) {
    root.drag = null;
    if (env.still !== true && was.far > GRIP.click) root.glide = { vx: was.vx, vy: was.vy };
    // MAP INTUITIVE N2: a quick click on a galaxy glides to it (or, again, goes in): `click-go.ts`, `goStep`.
    // (On a meeting's mark: the view goes there and stays with the two, `pair-map.ts`.)
    if (rideTake(state, goRelease(root, CYCLICAL_CLOCK.now(), was.far) !== null, env)) forgetGo(root);
  }
  const on = root.glide;
  if (on === null) return;
  if (Math.hypot(on.vx, on.vy) < GRIP.least) {
    root.glide = null;
    return;
  }
  panBy(state, env, on.vx, on.vy);
  on.vx *= GRIP.keep;
  on.vy *= GRIP.keep;
}

/** The web let go of where it is (a dive, a key, a saved scene): nothing held, nothing gliding. */
export function letWebGo(state: CyclicalState): void {
  state.root.drag = null;
  state.root.glide = null;
  forgetGo(state.root);
  rideEnd(state.root);
}

/**
 * MAP INTUITIVE N2: the galaxy a click at a cell means (`click-go.ts`): the one the hover names (its drawn oval, from the smudge
 * rung), or, further out where each is a dot, one within `GO.still` cells; -1: none.
 */
export function goDotAt(state: CyclicalState, x: number, y: number, env: EngineEnv): number {
  if (panesShown(state) !== 1 || state.root.sandbox.on) return -1;
  const named = hoverDot(state, x, y, env);
  if (named >= 0) return named;
  return viewAt(env.w, env.h, state.root.cam, spreadOf(state)).z < ZOOM.smudgeFrom ? dotUnder(state, x, y, env, GO.still) : -1;
}

/**
 * MAP INTUITIVE N2, each step: the map sent after the galaxy a click chose (it moves on its thread), to the middle, at least
 * `GO.zoom` close; going in, to the deepest zoom (`dive.ts` dives once it is there). The camera's own ease is the glide.
 */
function goStep(state: CyclicalState, env: EngineEnv): void {
  const root = state.root;
  const go = goOf(root);
  if (!go.gliding && !go.inward) return;
  if (go.to < 0 || go.to >= state.cycle.matter.n || state.rails.matterIn[go.to] === 1 || panesShown(state) !== 1) {
    forgetGo(root);
    return;
  }
  // (The zoom read from that galaxy's own height all the way: read from another's, the map could go by a near one on its way to it.)
  focusDot(state, go.to);
  const z = go.inward ? ZOOM.most : Math.min(ZOOM.most, Math.max(root.camTo.z, GO.zoom));
  root.camTo = camForDot(state, go.to, z, env.w / 2, env.h / 2, env);
  root.roamed = true;
  if (env.still === true) root.cam = { ...root.camTo };
  const c = root.cam;
  const t = root.camTo;
  const per = Math.max(env.w / W, env.h / H) * t.z * spreadOf(state);
  if (go.gliding && Math.abs(Math.log(c.z / t.z)) < 0.01 && Math.hypot(nearOn(t.x - c.x, W), nearOn(t.y - c.y, H)) * per < 0.5) go.gliding = false;
}

/**
 * Each step, before the panes move: the drag (above), FRICTION's stirring lays heat where the pointer goes (SANDBOX's tool) or
 * where it holds the web (the calm background's POINTER), the camera eases, the pokes fade.
 */
function steer(state: CyclicalState, values: Values, env: EngineEnv, k: number): void {
  const root = state.root;
  const real = CYCLICAL_CLOCK.now();
  const p = env.pointer;
  const mode = root.sandbox.on ? root.sandbox.tool : pointerOf(values);
  dragCyclical(state, env);
  // MAP INTUITIVE N2: a press on a galaxy burns (or drops its hole) only once it is held past a click.
  const held = p !== null && p.down ? goHeld(root, real, root.drag?.far ?? 0) : null;
  if (held === 'due') {
    const pending = goOf(root).pending;
    if (pending !== null) pressNow(state, pending.x, pending.y, values, env);
  }
  goStep(state, env);
  if (MEET.on) rideStep(state, env);
  if (k === 1 && p !== null && p.down && mode === 'friction' && held !== 'wait') {
    const v = viewAt(env.w, env.h, root.cam, spreadOf(state));
    // (Dragging the calm web, the way the hand came lies under it no more: only what it holds burns.)
    if (root.sandbox.on) for (const point of env.trail ?? []) stir(root, v, point.x, point.y, real);
    stir(root, v, p.x, p.y, real);
  }
  if (env.still === true) [root.cam, root.lag] = [{ ...root.camTo }, 0]; // (Motion off: no gliding there.)
  else easeCam(root);
  if (SHARED.on) laySharedHoles(root);
  if (root.pokes.length > 0 || root.heated) heatUp(root, real);
}

/** The camera sent `by` times closer (or further) about a cell, keeping the place under it where it is. */
function zoomAbout(root: Root, env: EngineEnv, by: number, px: number, py: number, anchor: { x: number; y: number } | null = null, most: number = ZOOM.most, k = 1): void {
  // MAP INTUITIVE N2: a roll or a key takes over from a click's glide.
  stopGo(root);
  const base = Math.max(env.w / W, env.h / H);
  const t = root.camTo;
  // (Nearer already than the wheel goes, a galaxy going by, it is not sent back out by a roll in.)
  // (GL6b: the floor is 1/k, the whole universe however far it has spread.)
  const z = by > 1 ? Math.max(t.z, Math.min(most, t.z * by)) : Math.max(1 / k, t.z * by);
  // (All the way out the galaxy rolled on is let go of: where home draws it under the pointer still, the follow would take the view off home.)
  if (z * k <= 1 + 1e-9) root.aim = null;
  // Zoomed all the way out on the calm background, the view goes home, unless you have dragged it elsewhere.
  if (z * k <= 1 + 1e-9 && !root.sandbox.on && !root.roamed) {
    root.camTo = { ...HOME_CAM, z: 1 / k, lift: t.lift };
    return;
  }
  const { x: ux, y: uy } = anchor ?? cellToUniverse(viewAt(env.w, env.h, t, k), px, py);
  // (Whole again, it is drawn by whole cells (`viewAt`): it eases to one of those, four by four as its dither is, so it doesn't twitch as it settles.)
  const whole = (u: number, home: number): number => (Math.abs(z * k - 1) < 1e-9 ? home + (Math.round(((u - home) * base) / 4) * 4) / base : u);
  root.camTo = { x: fold(whole(ux - (px - env.w / 2) / (base * z * k), HOME_CAM.x), W), y: fold(whole(uy - (py - env.h / 2) / (base * z * k), HOME_CAM.y), H), z, lift: t.lift };
}

/**
 * 7c, THE AIM. Zoomed about the pointer's cell the zoom ends where the pointer's own point of the cosmos goes, and at 48 a cell
 * of offset is 40 cells on the screen: pointing at a galaxy a cell or two off and rolling all the way in missed it. So a roll that
 * starts with a galaxy within `AIM.reach` cells of the pointer keeps that galaxy's TRUE place under the pointer, through the
 * whole roll, until the pointer moves more than `AIM.moved` cells or the roll stops for `AIM.hold` ms.
 */
export const AIM = { reach: 2, moved: 2, hold: 1000 };
/**
 * How far from the middle the + key takes a galaxy (cells): any on the screen (to its corners), the nearest the middle. At half a screen, once the
 * view had come down past the galaxies over a deep one, the few left could all be farther: the key only pointed at one (Luke,
 * 2026-12-12: "points to another nearby galaxy"; coordinator-1211: the key "never dives").
 */
export const keyReach = (env: { readonly w: number; readonly h: number }): number => Math.hypot(env.w, env.h) / 2;
function aimOf(state: CyclicalState, env: EngineEnv, px: number, py: number, start: boolean): { x: number; y: number } | null {
  const root = state.root;
  const rails = state.rails;
  const now = CYCLICAL_CLOCK.now();
  const aim = root.aim;
  if (aim !== null) {
    if (Math.hypot(px - aim.px, py - aim.py) <= AIM.moved && now - aim.at <= AIM.hold && (aim.dot < 0 || rails.matterIn[aim.dot] !== 1)) {
      aim.at = now;
      return aimedAt(state, env);
    }
    root.aim = null;
  }
  if (!start || AIM.reach <= 0 || scaleAt(rails.f) < 1) return null;
  const base = Math.max(env.w / W, env.h / H);
  const t = root.camTo;
  const { x: ux, y: uy } = cellToUniverse(viewAt(env.w, env.h, t, spreadOf(state)), px, py);
  let best = -1;
  const hole = holeAt(state, env, px, py);
  if (hole) focusOn(root, LIFT.floor);
  else if (isDeep(t)) {
    placeDots(placed, state.cycle, rails, liftView(env.w, env.h, t, t.z, spreadOf(state)), 0);
    if (MEET.on) pairsInto(placed, state, liftView(env.w, env.h, t, t.z, spreadOf(state)), 0);
    if (TORN.on) tornInto(placed, state, liftView(env.w, env.h, t, t.z, spreadOf(state)));
    best = pickDot(placed, px, py, AIM.reach);
  } else {
    let bestD = AIM.reach;
    for (let i = 0; i < state.cycle.matter.n; i += 1) {
      if (rails.matterIn[i] === 1 || (MEET.on && oneWith(state, i) !== i)) continue;
      const met = MEET.on && inMeeting(state, i) ? dotAt(state, i, env, t) : null;
      const d = met !== null ? Math.hypot(met.x - px, met.y - py) : Math.hypot(nearOn(rails.matterX[i] - ux, W), nearOn(rails.matterY[i] - uy, H)) * base * t.z * spreadOf(state);
      if (d < bestD) {
        best = i;
        bestD = d;
      }
    }
  }
  // None that near, but the pointer on a galaxy the hover names (inside its drawn oval: Luke, 2026-12-12, a giant he pointed at
  // "just goes black and points to another nearby galaxy"): that one, held where it is drawn, not slid to the pointer.
  const named = best < 0 && !hole ? hoverDot(state, px, py, env) : -1;
  if (named >= 0) best = named;
  // (Over the flat map a height changes nothing yet.)
  if (best >= 0) focusDot(state, best);
  else if (!hole) {
    // None there: the zoom is read from the web's own height round that place (not when that is all but gone by).
    const lift = webLiftAt(state.cycle, rails, ux, uy);
    if ((refocus(t.z, t.lift ?? 0, lift) ?? ZOOM.most) < ZOOM.most) focusOn(root, lift);
  }
  const off = named >= 0 ? dotAt(state, named, env, root.camTo) : null;
  root.aim = { dot: best, px, py, at: now, dx: off === null ? 0 : off.x - px, dy: off === null ? 0 : off.y - py };
  return aimedAt(state, env);
}

/**
 * The galaxy the hover names at a cell (`probeCyclical`), or -1: from the smudge rung, the one whose drawn oval the cell is in
 * (on the deep web) or within a smudge's reach of it. A roll that starts there goes to that same galaxy (`aimOf`).
 */
export function hoverDot(state: CyclicalState, x: number, y: number, env: EngineEnv): number {
  const view = viewAt(env.w, env.h, state.root.cam, spreadOf(state));
  if (view.z < ZOOM.smudgeFrom) return -1;
  const deep = isDeep(state.root.cam);
  return dotUnder(state, x, y, env, deep ? 2 : Math.max(2, smudgeRadius(view.z, 1)), deep);
}

/** Whether a cell is on one of the cosmos's black holes. */
function holeAt(state: CyclicalState, env: EngineEnv, px: number, py: number): boolean {
  const { rails } = state;
  const low = lowView(env.w, env.h, viewAt(env.w, env.h, state.root.camTo, spreadOf(state)));
  const at = cellToUniverse(low, px, py);
  for (let k = 0; k < state.cycle.holes.length; k += 1) {
    if (!stands(state.cycle, rails, k)) continue;
    const seen = seenHole(state, k);
    if (seen === null) continue;
    if (Math.hypot(nearOn(seen.x - at.x, W), nearOn(seen.y - at.y, H)) * low.s <= Math.max(holeDisc(state.cycle, rails, k, low.s / (low.k / lensOf(state)), env.h), ONE_HOLE.on && !SHEET.flat ? discOf(seen.mass, low.s / (low.k / lensOf(state)), env.h) * grownOf(state.cycle, rails.f, k) : 0)) return true;
  }
  return false;
}

/** The place that the pointer's cell stands for while the aim holds: what keeps the dot aimed at where it is wanted; null: none. */
function aimedAt(state: CyclicalState, env: EngineEnv): { x: number; y: number } | null {
  const { aim, camTo } = state.root;
  if (aim === null || aim.dot < 0) return null;
  const s = Math.max(env.w / W, env.h / H) * camTo.z * spreadOf(state);
  return { x: state.rails.matterX[aim.dot] - aim.dx / s, y: state.rails.matterY[aim.dot] - aim.dy / s };
}

/** GALAXIES MEET: aimed at a galaxy in a meeting, the view is sent to where the pass has it at the new zoom (its rail is not where it is drawn). */
function aimMet(state: CyclicalState, env: EngineEnv): void {
  const { aim, camTo } = state.root;
  if (!MEET.on || aim === null || riding(state) !== null || !inMeeting(state, aim.dot) || camTo.z * spreadOf(state) <= 1 + 1e-9) return;
  state.root.camTo = camForDot(state, aim.dot, camTo.z, aim.px + aim.dx, aim.py + aim.dy, env);
}

/** The dot the aim holds for a pointer there, or -1. */
export function aimHeld(state: CyclicalState, x: number, y: number): number {
  const aim = state.root.aim;
  if (aim === null || aim.dot < 0 || Math.hypot(x - aim.px, y - aim.py) > AIM.moved || CYCLICAL_CLOCK.now() - aim.at > AIM.hold) return -1;
  return state.rails.matterIn[aim.dot] === 1 ? -1 : aim.dot;
}

/** Dot `i` aimed at from here on, at the cell it is drawn at. True: it is as near as the web's zoom goes (`ZOOM.most`). */
export function aimDot(state: CyclicalState, i: number, env: EngineEnv, p: { x: number; y: number }): boolean {
  if (!focusDot(state, i)) return false;
  const root = state.root;
  if (aimHeld(state, p.x, p.y) !== i) {
    const at = dotAt(state, i, env, root.camTo);
    root.aim = { dot: i, px: p.x, py: p.y, at: CYCLICAL_CLOCK.now(), dx: at.x - p.x, dy: at.y - p.y };
  }
  return root.camTo.z >= ZOOM.most * 0.999;
}

/**
 * The window's keys and the page's: SANDBOX's state (`sandbox {...}`, from `./sandbox.ts`); the wheel over the bare desk zooms
 * where the pointer is, + and - zoom at the middle, the arrows pan a tenth of the screen, ESC (`wide`) goes home. The camera is
 * for the one universe on the screen only.
 */
export function actCyclical(state: CyclicalState, action: string, env: EngineEnv): void {
  const root = state.root;
  const sandbox = readSandboxAction(action);
  if (sandbox !== null) {
    const was = root.sandbox;
    root.sandbox = sandbox;
    // WATCH THE CYCLE starting: the camera pulls back to see the web form. Leaving SANDBOX: back home with the moment.
    const watch = sandbox.clock.watch;
    if (watch !== null && (was.clock.watch === null || was.clock.watch.to !== watch.to)) goHome(state);
    if (was.on && !sandbox.on) goHome(state);
    if (!sandbox.on || sandbox.tool !== 'look') letWebGo(state);
    return;
  }
  if (panesShown(state) !== 1) return;
  root.glide = null;
  const p = env.pointer;
  const mid = { x: env.w / 2, y: env.h / 2 };
  const base = Math.max(env.w / W, env.h / H);
  const step = (dx: number, dy: number) => {
    const t = root.camTo;
    const k = spreadOf(state);
    root.camTo = { x: fold(t.x + (dx * env.w) / (base * t.z * k), W), y: fold(t.y + (dy * env.h) / (base * t.z * k), H), z: t.z, lift: t.lift };
  };
  // (Riding a meeting, the wheel goes nearer or farther about the two.)
  const roll = action === 'wheel-in' || action === 'zoom-in' ? 1 : action === 'wheel-out' || action === 'zoom-out' ? -1 : 0;
  if (MEET.on && roll !== 0 && rideRoll(state, roll > 0)) return;
  if (action === 'wheel-in' || action === 'wheel-out') {
    const at = { x: p?.x ?? mid.x, y: p?.y ?? mid.y };
    zoomAbout(root, env, action === 'wheel-in' ? ZOOM.step : 1 / ZOOM.step, at.x, at.y, aimOf(state, env, at.x, at.y, action === 'wheel-in'), ZOOM.most, spreadOf(state));
    aimMet(state, env);
  }
  else if (action === 'zoom-in') {
    // The + key has nothing to aim with: from the smudge rung it goes to the galaxy its dive takes (the nearest the middle,
    // `dotFor`), its zoom read from that galaxy and the galaxy held where it is drawn (as the wheel's aim holds one), so the
    // deepest zoom it reaches is that galaxy's own and the next press dives. Zoomed about the middle from the web's height, it
    // reached 48 over a deep galaxy still at 9 of its own, the one first nearest having slid away, and that press fell back
    // there (coordinator-1211, 2026-12-12: the key "never dives").
    const middle = viewAt(env.w, env.h, root.cam, spreadOf(state)).z >= ZOOM.smudgeFrom ? dotUnder(state, mid.x, mid.y, env, keyReach(env), true) : -1;
    if (middle >= 0 && focusDot(state, middle)) {
      const at = dotAt(state, middle, env, root.camTo);
      zoomAbout(root, env, ZOOM.step, at.x, at.y, { x: state.rails.matterX[middle], y: state.rails.matterY[middle] }, ZOOM.most, spreadOf(state));
      if (inMeeting(state, middle)) root.camTo = camForDot(state, middle, root.camTo.z, at.x, at.y, env);
    } else zoomAbout(root, env, ZOOM.step, mid.x, mid.y, null, ZOOM.most, spreadOf(state));
  }
  else if (action === 'zoom-out') zoomAbout(root, env, 1 / ZOOM.step, mid.x, mid.y, null, ZOOM.most, spreadOf(state));
  // (Riding a meeting, ESC lets go of it and the view stays; an arrow lets go too.)
  else if (rideEnd(root) && action === 'wide') return;
  else if (action === 'left') step(-0.1, 0);
  else if (action === 'right') step(0.1, 0);
  else if (action === 'up') step(0, -0.1);
  else if (action === 'down') step(0, 0.1);
  else if (action === 'wide') goHome(state);
}

/** The camera sent home, wherever the web was dragged to. */
function goHome(state: CyclicalState): void {
  state.root.camTo = { ...openCam(mapSpread(state.n, state.rails.f)), lift: state.root.cam.lift };
  state.root.aim = null;
  state.root.roamed = false;
  letWebGo(state);
}

/** A press on the bare background: POINTER's poke (calm), or SANDBOX's tool. With PARALLEL's panes it leaves them alone. */
export function pressCyclical(state: CyclicalState, x: number, y: number, values: Values, env: EngineEnv): void {
  const root = state.root;
  if (panesShown(state) !== 1) return;
  // (CLICK IT AGAIN TO GO IN: on the pair your last click went to, a meeting's mark leaves the click to the galaxy. Else one went round: ride, galaxy, ride, never inside.)
  const under = MEET.on ? markUnder(state, x, y, env) : null;
  const to = clickedTo(root);
  const again = under !== null && (to === under.host || to === under.visitor);
  const mark = again ? null : under;
  const mode = root.sandbox.on ? root.sandbox.tool : pointerOf(values);
  const real = CYCLICAL_CLOCK.now();
  // The hand takes hold of the web (and a gliding one stops under it).
  root.glide = null;
  root.drag = !root.sandbox.on || mode === 'look' ? { x, y, vx: 0, vy: 0, far: 0, poke: null } : null;
  // MAP INTUITIVE N2: on a galaxy, nothing yet: a quick click glides to it, a hold presses (`steer`).
  if (root.drag !== null) rideArm(state, mark);
  if (root.drag !== null && mark !== null) {
    goPress(root, real, x, y, mark.host);
    return;
  }
  const on = root.drag === null ? -1 : goDotAt(state, x, y, env);
  const dot = root.drag === null ? -1 : again && on !== under.host && on !== under.visitor ? to : pressedDot(root, x, y, on);
  if (dot >= 0) {
    goPress(root, real, x, y, dot);
    return;
  }
  pressNow(state, x, y, values, env);
}

/** POINTER's press itself (or SANDBOX's tool) at a cell: BLACK HOLE drops one, FRICTION burns. */
function pressNow(state: CyclicalState, x: number, y: number, values: Values, env: EngineEnv): void {
  const root = state.root;
  const mode = root.sandbox.on ? root.sandbox.tool : pointerOf(values);
  const view = viewAt(env.w, env.h, root.cam, spreadOf(state));
  const real = CYCLICAL_CLOCK.now();
  if (mode === 'hole') {
    if (values.showing === true) return; // (SHOW VIEW: a press drops no hole.)
    const at = cellToUniverse(lowView(env.w, env.h, view), x, y);
    const poke: Poke = { kind: 'hole', x: at.x, y: at.y, at: real };
    // (ONE SHARED UNIVERSE: it goes to everybody, once the hand has let go of it; not from a clock of one's own.)
    if (SHARED.on && !root.sandbox.on && !root.sandbox.clock.own) {
      poke.id = newId(Math.random);
      SHARED.waiting.push({ id: poke.id, x: poke.x, y: poke.y, at: CYCLICAL_CLOCK.real() });
      SHARED.mine.add(poke.id);
      SHARED.held = poke.id;
      root.pokes.push(poke);
    } else addPoke(root, poke);
    if (root.drag !== null) root.drag.poke = poke;
  } else if (mode === 'friction') stir(root, view, x, y, real, true);
}

/** A black hole's mass in suns, in words: `3.1 MILLION SUNS`, `300,000 SUNS`. */
export function sunsOf(mass: number): string {
  const n = mass * SUNS_PER_MASS;
  if (n >= 1e9) return `${(n / 1e9).toFixed(1)} BILLION SUNS`;
  if (n >= 1e6) return `${(n / 1e6).toFixed(1)} MILLION SUNS`;
  return `${(Math.round(n / 1000) * 1000).toLocaleString('en-US')} SUNS`;
}

/**
 * The hover label's words for what is under a cell (SPEC-starfield-3, "the hover label"), or null where there is nothing to
 * name: a black hole (`BLACK HOLE · 3.1 MILLION SUNS · SWALLOWING`; yours: `BLACK HOLE · YOURS · ...`), else a knot of the web
 * (`KNOT 41 · FRICTION · 12 GALAXIES ALIGHT`). A knot is the matter one primordial hole will swallow, gathered round it (B5), so it
 * is numbered by that hole. While the universe is drawn small (the zoom at the turn, the spreading after it), the act alone.
 */
export const KNOT = { reach: 5, dense: 2, least: 3, near: 0.01 };

const PLACE_WORDS: Record<(typeof PLACE_IDS)[number], string> = { void: 'IN A VOID', thread: 'ON A THREAD', knot: 'IN A KNOT' };

/**
 * The dot whose life dot `dot`'s galaxy lives: its own, but HOME's. Several dots of the web lead into HOME, each with rails of its own; there is
 * one HOME, so its age, its end and its heart are its own dot's (`homeDotOf`), whichever you came in by.
 */
export function lifeDotOf(state: CyclicalState, dot: number): number {
  return galaxySeed(state.u, state.n, state.cycle.matter, dot) === HOME_SEED ? homeDotOf(state.cycle) : dot;
}

/** Every black hole of the web as drawn now: its middle and its disc's radius, in cells (`light-way.ts` keeps its words off them). */
export function holesShown(state: CyclicalState, env: EngineEnv): { x: number; y: number; r: number }[] {
  const { rails, cycle } = state;
  const low = lowView(env.w, env.h, viewAt(env.w, env.h, state.root.cam, spreadOf(state)));
  const at = cellToUniverse(low, env.w / 2, env.h / 2);
  const out: { x: number; y: number; r: number }[] = [];
  for (let k = 0; k < cycle.holes.length; k += 1) {
    if (!stands(cycle, rails, k)) continue;
    const r = Math.max(holeDisc(cycle, rails, k, low.s / (low.k / lensOf(state)), env.h), 1);
    const seen = seenHole(state, k);
    if (seen === null) continue;
    const x = env.w / 2 + nearOn(seen.x - at.x, W) * low.s;
    const y = env.h / 2 + nearOn(seen.y - at.y, H) * low.s;
    if (x > -3 * r && x < env.w + 3 * r && y > -3 * r && y < env.h + 3 * r) out.push({ x, y, r });
  }
  return out;
}

/** What a galaxy's heart is, in suns, or 0 for none: home's, a seat's (its cosmos hole's own figure), a spiral's or giant's by its seed. */
export function heartSunsOf(state: CyclicalState, dot: number): number {
  const cycle = state.cycle;
  const places = placesOf(cycle);
  const q = cycle.matter;
  const patch = patchIndexOf(q.qx[dot], q.qy[dot]);
  const kind = KIND_IDS[places.kind[patch]];
  if (kind === 'dwarf') return 0;
  if (places.home[patch] === 1) return HOME_HEART.suns;
  if (places.seat[patch] >= 0) return seatHeart(state.rails.holeMass[places.seat[patch]]).suns;
  return heartOf(kind, galaxySeed(cycle.u, cycle.n, q, dot))?.suns ?? 0;
}

/**
 * The hover label of a galaxy: \`GALAXY · SPIRAL · ON A THREAD · BURNING · HEART 4.0 MILLION SUNS\` (a dwarf: \`NO HEART\`). Its
 * stage is the one the corner's label says inside it (`fate.ts`), HOME's too (Luke, 2026-12-22: "It goes like any other").
 */
export function galaxyLine(state: CyclicalState, dot: number): string {
  const also = GALAXY_ALSO.says?.(state, dot) ?? null;
  const cycle = state.cycle;
  const places = placesOf(cycle);
  const q = cycle.matter;
  const patch = patchIndexOf(q.qx[dot], q.qy[dot]);
  const kind = KIND_IDS[places.kind[patch]].toUpperCase();
  // GALAXY-LIFE GL1: the place with its crowd now (`IN A KNOT OF 31`), and a third line for the nearest galaxy and the pull.
  const here = surroundingsOf(cycle, state.rails.f, patch);
  const place = placeWords(placeCode(here), here.count) ?? PLACE_WORDS[PLACE_IDS[places.place[patch]]];
  const near = nearWords(here.nearest.length > 0 ? here.nearest[0].distance * UNIVERSE_LY * distanceShare(state.rails.f) : null, here.pull?.strength ?? null, here.pull === null ? null : PULL_FROM.indexOf(here.pull.from));
  const home = galaxySeed(state.u, state.n, q, dot) === HOME_SEED;
  const stage = ` · ${stageWord(stageIntoBuf(newPlace(), fateAt(cycle, lifeDotOf(state, dot), newFate()), state.rails.f).stage)}`;
  // MAP INTUITIVE N1: HOME's hover says so first.
  // The second line (GALAXY MEANING M8, `words.ts`): what it has left, its anchors, how much is uncharted, whether you went there.
  const seed = galaxySeed(state.u, state.n, q, dot);
  const second = secondLine(skeletonFor(KIND_IDS[places.kind[patch]], seed, home), state.rails.potential[dot], visitedSeeds().has(seed));
  // GL2b: its meeting and its taking (HOME's taking alone: its meeting is by decree, GALAXY-LIFE 13.1).
  const own = lifeDotOf(state, dot);
  const great = greatLine(state, lifePatchOf(patchIndexOf(q.qx[own], q.qy[own])), home);
  return `${home ? 'HOME · ' : ''}GALAXY · ${kind} · ${place}${stage} · ${heartLine(state, dot)}\n${second}${near === null ? '' : `\n${near}`}${great === null ? '' : `\n${great}`}${also === null ? '' : `\n${also}`}`;
}
/** One more line of a galaxy's hover, from whoever knows more of it than the web does (`life-map.ts`); null: nobody, or nothing. */
export const GALAXY_ALSO: { says: ((state: CyclicalState, dot: number) => string | null) | null } = { says: null };

/**
 * GL2b: the great list of a cycle (every true meeting, and the ones the hour shows: `great.ts`), or null while it is being made.
 * In a page or the backdrop's worker (`backdrop.worker.ts` answers the hover there) it is made a slice at a time, in idle time where
 * the browser offers it and on a timer where it does not (a worker), never inside a frame (one cycle is about a second of work); in
 * node (a check), with neither, it is made at once. The hover asks again until it is there.
 * THE LAST BLUE ONES need it too, hover or no hover: `greatAhead` makes it from the first picture of the web on, in smaller bites.
 */
const GREAT_LISTS = new WeakMap<Float64Array, { all: readonly Meeting[]; kept: ReadonlySet<Meeting> }>();
/** THE BLOCK (`block-cut.ts`): a cycle that is one cut of it: its galaxies' looks, and no meetings (they are the map's). */
export function keepCut(cycle: Cycle, traits: Uint16Array): void {
  TRAITS.set(cycle, traits);
  GREAT_LISTS.set(cycle.ripples, { all: [], kept: new Set() });
}
let greatBuilding: (Cycle & HolePlaces) | null = null;
/** How long a bite of it takes in a worker (ms), 50 ms apart: made ahead of any question, and once the hover waits for it. */
const GREAT_BITE = { ahead: 3, asked: 8 };
let greatBite = GREAT_BITE.asked;
/** No page and no worker: a check, in node. */
const inNode = (): boolean => {
  const scope = globalThis as { window?: unknown; WorkerGlobalScope?: unknown; importScripts?: unknown };
  return scope.window === undefined && scope.WorkerGlobalScope === undefined && typeof scope.importScripts !== 'function';
};
/** The list begun before anybody asks (never in node, where it would be made at once; never while another cycle's is being made). */
function greatAhead(cycle: Cycle & HolePlaces): void {
  if (greatBuilding !== null || GREAT_LISTS.has(cycle.ripples) || inNode()) return;
  greatListOf(cycle);
  greatBite = GREAT_BITE.ahead;
}
function greatListOf(cycle: Cycle & HolePlaces): { all: readonly Meeting[]; kept: ReadonlySet<Meeting> } | null {
  const have = GREAT_LISTS.get(cycle.ripples);
  if (have) return have;
  const made = (all: readonly Meeting[]): { all: readonly Meeting[]; kept: ReadonlySet<Meeting> } => {
    const list = { all, kept: new Set(keptOf(all, undefined, thinOf(cycle.n))) };
    GREAT_LISTS.set(cycle.ripples, list);
    makeLastBlue(cycle, all);
    return list;
  };
  if (inNode()) {
    const list = made(meetingsOf(cycle));
    readyGiants(cycle);
    return list;
  }
  const scope = globalThis as { requestIdleCallback?: (go: (d: { timeRemaining(): number }) => void) => number };
  greatBite = GREAT_BITE.asked;
  if (greatBuilding !== cycle) {
    greatBuilding = cycle;
    const later = (go: (left: number) => void): void => {
      if (typeof scope.requestIdleCallback === 'function') scope.requestIdleCallback((d) => go(d.timeRemaining()));
      else setTimeout(() => go(greatBite), 50);
    };
    const go = (left: number): void => {
      if (greatBuilding !== cycle) return;
      const all = meetingsSoon(cycle, Math.max(1, left - 1), () => performance.now());
      if (all === null) later(go);
      else {
        made(all);
        greatBuilding = null;
        later(() => readyGiants(cycle));
      }
    };
    later(go);
  }
  return null;
}

/** GALAXIES MEET: the meetings the hour shows, or null until the list is made (it is begun, never waited for; a check, in node, has it at once). */
export const keptMeetings = (cycle: Cycle & HolePlaces): ReadonlySet<Meeting> | null => greatReady(cycle)?.kept ?? null;
/** DOTS AND GLOW: all of them, shown or not; or null, the same way. */
export const allMeetings = (cycle: Cycle & HolePlaces): readonly Meeting[] | null => greatReady(cycle)?.all ?? null;
function greatReady(cycle: Cycle & HolePlaces): { all: readonly Meeting[]; kept: ReadonlySet<Meeting> } | null {
  const have = GREAT_LISTS.get(cycle.ripples);
  if (have !== undefined) return have;
  if (inNode()) return greatListOf(cycle);
  greatAhead(cycle);
  return null;
}

/** GL2b's hover line for a galaxy: its meeting and its taking (`MEETS A SPIRAL AT MINUTE 41 · A GREAT COLLISION · TAKEN BY ...`), or null. */
function greatLine(state: CyclicalState, patch: number, home: boolean): string | null {
  const cycle = state.cycle;
  const list = greatListOf(cycle);
  if (list === null) return null;
  const places = placesOf(cycle);
  const words = meetingWords(home ? [] : list.all, list.kept, patch, state.rails.f, state.minutes, (p) => KIND_IDS[places.kind[p]], patchRailsOf(cycle).swallow[patch], patchRailsOf(cycle).by[patch] === BY_EDGE ? null : `KNOT ${knotNumber(cycle, patch)}'S HOLE`);
  return words === '' ? null : words;
}

/** X4's web marks: whose hole a galaxy falls to (`KNOT 41'S HOLE`; nothing for one that falls to none, the edge of the dark taking it) and what kind of galaxy it is (`SPIRAL`). */
export function swallowWords(state: CyclicalState, dot: number): { knot: string; kind: string } {
  const cycle = state.cycle;
  const places = placesOf(cycle);
  const q = cycle.matter;
  const patch = patchIndexOf(q.qx[dot], q.qy[dot]);
  return { knot: patchRailsOf(cycle).by[patch] === BY_EDGE ? '' : `KNOT ${knotNumber(cycle, patch)}'S HOLE`, kind: KIND_IDS[places.kind[patch]].toUpperCase() };
}

/**
 * C6 (COSMOLOGY.md, the seeds on the rails): a galaxy's heart in words at this moment of the cycle: `NO HEART YET` before its
 * well locks, `HEAVY SEED 12,000 SUNS` through the rush, then its heart growing from that seed to its figure by f 0.30. A seat's
 * goes by its cosmos hole; any other heart, HOME's too, by a seeded lock of its own in the same window; a dwarf has none.
 * `heartSeedOf`: whose seed a galaxy's heart is and when it is complete (null for a dwarf); C8's phase layer reads it too.
 */
export function heartSeedOf(state: CyclicalState, dot: number): { id: number; born: number } | null {
  const cycle = state.cycle;
  const q = cycle.matter;
  const places = placesOf(cycle);
  const patch = patchIndexOf(q.qx[dot], q.qy[dot]);
  if (KIND_IDS[places.kind[patch]] === 'dwarf') return null;
  const seat = places.seat[patch];
  const id = seat >= 0 ? cycle.holes[seat].id : galaxySeed(state.u, state.n, q, dot);
  return { id, born: seat >= 0 ? cycle.holes[seat].born : heartBornOf(id, cycle.n) };
}

function heartLine(state: CyclicalState, dot: number): string {
  const now = heartNow(state, dot);
  if (now.stage === 'none') return now.dwarf ? 'NO HEART' : 'NO HEART YET';
  return now.stage === 'rush' ? `HEAVY SEED ${heartWords(now.suns)}` : now.suns > 0 ? `HEART ${heartWords(now.suns)}` : 'NO HEART';
}

/** What a galaxy's heart holds at this moment, for the hover above and for the corner inside it (`dive.ts`): one figure in both. */
export function heartNow(state: CyclicalState, dot: number): { stage: SeedStage; suns: number; dwarf: boolean } {
  const own = heartSeedOf(state, dot);
  if (own === null) return { stage: 'none', suns: 0, dwarf: true };
  const { id, born } = own;
  const cycle = state.cycle;
  const f = state.rails.f;
  const stage = seedStage(f, born, id, cycle.n);
  if (stage === 'none') return { stage, suns: 0, dwarf: false };
  return { stage, suns: stage === 'rush' ? seedSuns(id, cycle.n) : shownSuns(f, born, id, cycle.n, heartSunsOf(state, dot)), dwarf: false };
}

export function probeCyclical(state: CyclicalState, x: number, y: number, env: EngineEnv): string | null {
  if (panesShown(state) !== 1) return null;
  const rails = state.rails;
  const cycle = state.cycle;
  // The act by the corner's own name for it (`cosmology.ts`), never another.
  const act = actAt(rails.f).name;
  if (scaleAt(rails.f) < 1) return act;
  const view = viewAt(env.w, env.h, state.root.cam, spreadOf(state));
  const at = cellToUniverse(view, x, y);
  const real = CYCLICAL_CLOCK.now();
  // (The holes lie lowest of all: `lowView`.)
  const low = lowView(env.w, env.h, view);
  const lowAt = cellToUniverse(low, x, y);
  const cells = (ux: number, uy: number) => Math.hypot(nearOn(ux - lowAt.x, W), nearOn(uy - lowAt.y, H)) * low.s;
  if (!blackAt(cycle, rails.f)) for (const poke of state.root.pokes) {
    if (poke.kind !== 'hole') continue;
    const age = real - poke.at;
    const mass = pokeMass(age);
    if (!(mass > 0)) continue;
    if (cells(poke.x, poke.y) <= Math.max(discOf(mass, low.s / (low.k / lensOf(state)), env.h), 1) + 1.5) return `BLACK HOLE · ${poke.id === undefined || SHARED.mine.has(poke.id) ? 'YOURS' : 'DROPPED BY ANOTHER HAND'} · ${sunsOf(mass)} · ${pokeFade(age) < 0.5 ? 'FADING' : 'GROWING'}`;
  }
  let best = -1;
  let bestD = Infinity;
  for (let k = 0; k < cycle.holes.length; k += 1) {
    if (!stands(cycle, rails, k)) continue;
    const d = cells(rails.holeX[k], rails.holeY[k]);
    if (d <= Math.max(holeDisc(cycle, rails, k, low.s / (low.k / lensOf(state)), env.h), 1) + 1.5 && d < bestD) {
      best = k;
      bestD = d;
    }
  }
  if (best >= 0) {
    // (What falls into it: not what the edge of the dark takes.)
    const list = cycle.feeds[best];
    const t = rails.t;
    let counted = 0;
    while (counted < list.length && list[counted] <= t) counted += 1;
    const look = holeLookOf(cycle, best, t, rails.f);
    const doing =
      rails.f >= STILL_FROM
        ? 'STILL'
        : look.state === BLAZING
          ? 'BLAZING'
          : look.state !== 0
            ? 'FEEDING'
            : (counted < list.length && list[counted] - t < KNOT.near) || (counted > 0 && t - list[counted - 1] < KNOT.near)
              ? 'SWALLOWING'
              : 'QUIET';
    const eating = look.state !== 0 ? ` · EATING ${look.taken} ${look.galaxies === look.taken ? (look.taken === 1 ? 'GALAXY' : 'GALAXIES') : 'THINGS'}` : '';
    const next = nextTakeIn(cycle, best, t);
    const nextSec = next * state.minutes * 60;
    const nextWords = look.state !== 0 && next !== Infinity ? ` · NEXT IN ${nextSec < 90 ? `${Math.max(1, Math.round(nextSec))} SEC` : `${Math.round(nextSec / 60)} MIN`}` : '';
    // C6: never its full mass in the frame it appears: its seed, growing by f 0.30 to what the rails hold.
    const hole = cycle.holes[best];
    const suns = shownSuns(rails.f, hole.born, hole.id, cycle.n, rails.holeMass[best] * SUNS_PER_MASS);
    const growing = doing === 'QUIET' && seedStage(rails.f, hole.born, hole.id, cycle.n) === 'growing';
    return `BLACK HOLE · ${heartWords(suns)} · ${growing ? 'GROWING' : doing}${eating}${nextWords}${holdsWords(cycle, best)}`;
  }
  // C6: a well that has locked and is not yet a hole (the gas rushing in to its heavy seed), where the hole will be.
  for (let k = 0; k < cycle.holes.length; k += 1) {
    const hole = cycle.holes[k];
    if (rails.holeMass[k] > 0 || seedStage(rails.f, hole.born, hole.id, cycle.n) !== 'rush') continue;
    if (cells(rails.holeX[k], rails.holeY[k]) <= 2.5) return `THE WELL · GAS RUSHING IN · HEAVY SEED ${heartWords(seedSuns(hole.id, cycle.n))}`;
  }
  // GALAXIES MEET: a great collision's mark says its words.
  const marked = MEET.on ? markWords(state, x, y, env) : null;
  if (marked !== null) return marked;
  // From the smudge rung a galaxy under the pointer is named (OMEGA-STRUCTURE part 7): its kind, its place in the web, how it
  // burns and its heart.
  if (view.z >= ZOOM.smudgeFrom) {
    const dot = hoverDot(state, x, y, env);
    if (dot >= 0) return galaxyLine(state, dot);
    // As far in as the web goes with nothing there: the nearest, where a roll shows the way to (`dive.ts`).
    const next = view.z >= ZOOM.most * 0.999 ? dotUnder(state, x, y, env, Infinity) : -1;
    if (next >= 0) return `NEAREST · ${galaxyLine(state, next)}`;
  }
  // (THE MAP GATHERS GENTLY: its threads stand from the first moment, where today's still had to grow; but what is on the screen till the soup has cleared is the opening and the
  // hot soup, with no web in it to point at, so no knot is named there.)
  if (gentleFrom(cycle.n) && rails.f < SOUP.to) return null;
  // A knot: enough matter round the pointer, against the even spread, to be one; numbered by the hole most of it will fall into.
  const reach = (KNOT.reach / view.s) * Math.sqrt(view.z);
  const owners = new Map<number, number>();
  let near = 0;
  for (let i = 0; i < cycle.matter.n; i += 1) {
    if (rails.matterIn[i] === 1) continue;
    if (Math.hypot(nearOn(rails.matterX[i] - at.x, W), nearOn(rails.matterY[i] - at.y, H)) > reach) continue;
    near += 1;
    owners.set(cycle.owner[i], (owners.get(cycle.owner[i]) ?? 0) + 1);
  }
  const expected = (cycle.matter.n * Math.PI * reach * reach) / (W * H);
  if (near < Math.max(KNOT.least, expected * KNOT.dense)) return null;
  let owner = -1;
  let most = 0;
  for (const [h, count] of owners) if (count > most) [owner, most] = [h, count];
  // (Each dot is a galaxy, alight from its first light until its hole takes it: none goes dark by itself. Knots light one after
  // another, so one still dark after the first suns has not gone out.)
  let burning = 0;
  let lit = false;
  for (let i = 0; i < cycle.matter.n; i += 1) {
    if (cycle.owner[i] !== owner || !(cycle.ignite[i] <= rails.t)) continue;
    lit = true;
    if (rails.matterIn[i] !== 1) burning += 1;
  }
  const alight = burning > 0 ? `${burning} ${burning === 1 ? 'GALAXY' : 'GALAXIES'} ALIGHT` : lit ? 'NO GALAXIES ALIGHT ANY MORE' : 'NO GALAXIES ALIGHT YET';
  return `KNOT ${owner + 1} · ${act} · ${alight}`;
}

/**
 * The matter dot drawn nearest a cell, within `reach` cells, or -1 (push 2a: the dot the wheel dives into at the cosmos's
 * deepest zoom). The one universe on the screen only, at its full size: with PARALLEL's panes, or once the universe is drawn
 * small at the end of its cycle, there is no dive. `ovals`: a cell inside a galaxy's oval is at no distance from it.
 */
export function dotUnder(state: CyclicalState, x: number, y: number, env: EngineEnv, reach: number, ovals = false): number {
  if (panesShown(state) !== 1 || scaleAt(state.rails.f) < 1) return -1;
  const rails = state.rails;
  if (isDeep(state.root.cam)) {
    const traits = traitsOf(state.cycle);
    placeDots(placed, state.cycle, rails, liftView(env.w, env.h, state.root.cam, state.root.cam.z, spreadOf(state)), MARGIN);
    if (MEET.on) pairsInto(placed, state, liftView(env.w, env.h, state.root.cam, state.root.cam.z, spreadOf(state)), MARGIN);
    if (TORN.on) tornInto(placed, state, liftView(env.w, env.h, state.root.cam, state.root.cam.z, spreadOf(state)));
    return pickDot(placed, x, y, reach, ovals ? (dot, zoom) => smudgeRadius(zoom, traits[dot]) * lensFor(state, dot) : undefined);
  }
  const view = viewAt(env.w, env.h, state.root.cam, spreadOf(state));
  const at = cellToUniverse(view, x, y);
  let best = -1;
  let bestD = reach;
  // (Asked at every picture while a hand rests on the map, and it is the whole web each time: 2 ms on a laptop. So the meetings are asked for once, and of a galaxy that is not in one the way across comes first: too far by that alone, as nearly all are, nothing more is worked out.)
  const flags = MEET.on ? (pairsAt(state)?.flags ?? null) : null;
  for (let i = 0; i < state.cycle.matter.n; i += 1) {
    if (rails.matterIn[i] === 1) continue;
    let d: number;
    if (flags !== null && flags[i] !== 0) {
      if (oneWith(state, i) !== i) continue;
      const met = dotAt(state, i, env);
      d = met !== null ? Math.hypot(met.x - x, met.y - y) : Math.hypot(nearOn(rails.matterX[i] - at.x, W), nearOn(rails.matterY[i] - at.y, H)) * view.s;
    } else {
      const dx = nearOn(rails.matterX[i] - at.x, W);
      if (Math.abs(dx) * view.s >= bestD) continue;
      d = Math.hypot(dx, nearOn(rails.matterY[i] - at.y, H)) * view.s;
    }
    if (d < bestD) {
      best = i;
      bestD = d;
    }
  }
  return best;
}

/** Every galaxy of the web on the screen, where it is drawn now, and its zoom (0 on the far map, where one is a cell or two); nothing with PARALLEL's panes, or while the universe is drawn small. Gives back how many cells the whole universe covers here (0: near, or not drawn). */
export function eachGalaxySeen(state: CyclicalState, env: EngineEnv, each: (dot: number, x: number, y: number, zoom: number) => void): number {
  if (panesShown(state) !== 1 || scaleAt(state.rails.f) < 1) return 0;
  const { rails, cycle } = state;
  if (isDeep(state.root.cam)) {
    const view = liftView(env.w, env.h, state.root.cam, state.root.cam.z, spreadOf(state));
    placeDots(placed, cycle, rails, view, MARGIN);
    if (MEET.on) pairsInto(placed, state, view, MARGIN);
    if (TORN.on) tornInto(placed, state, view);
    for (let n = 0; n < placed.n; n += 1) each(placed.dot[n], placed.x[n], placed.y[n], placed.zoom[n]);
    return 0;
  }
  const view = viewAt(env.w, env.h, state.root.cam, spreadOf(state));
  const at = cellToUniverse(view, env.w / 2, env.h / 2);
  for (let i = 0; i < cycle.matter.n; i += 1) {
    if (rails.matterIn[i] === 1) continue;
    const x = env.w / 2 + nearOn(rails.matterX[i] - at.x, W) * view.s;
    if (x < 0 || x >= env.w) continue;
    const y = env.h / 2 + nearOn(rails.matterY[i] - at.y, H) * view.s;
    if (y >= 0 && y < env.h) each(i, x, y, 0);
  }
  return W * view.s * H * view.s;
}

/**
 * D9 (a), the prefetch: the dots within `reach` cells of (x, y), by the same rules as `dotUnder`, written into the caller's
 * columns (their index and where they lie on the screen, in cells): the nearest `idx.length` of them, when more lie within
 * reach. Returns how many.
 */
export function dotsNear(state: CyclicalState, x: number, y: number, env: EngineEnv, reach: number, idx: Int32Array, sx: Float32Array, sy: Float32Array): number {
  if (panesShown(state) !== 1 || scaleAt(state.rails.f) < 1) return 0;
  const rails = state.rails;
  const view = viewAt(env.w, env.h, state.root.cam, spreadOf(state));
  const at = cellToUniverse(view, x, y);
  const most = Math.min(idx.length, sx.length, sy.length);
  let n = 0;
  const deep = isDeep(state.root.cam);
  if (deep) placeDots(placed, state.cycle, rails, liftView(env.w, env.h, state.root.cam, state.root.cam.z, spreadOf(state)), MARGIN);
  if (deep && MEET.on) pairsInto(placed, state, liftView(env.w, env.h, state.root.cam, state.root.cam.z, spreadOf(state)), MARGIN);
  if (deep && TORN.on) tornInto(placed, state, liftView(env.w, env.h, state.root.cam, state.root.cam.z, spreadOf(state)));
  const count = deep ? placed.n : state.cycle.matter.n;
  for (let m = 0; m < count; m += 1) {
    const i = deep ? placed.dot[m] : m;
    if (rails.matterIn[i] === 1 || (deep && placed.zoom[m] > (LIFT.fade + LIFT.gone) / 2)) continue;
    const dx = deep ? placed.x[m] - x : nearOn(rails.matterX[i] - at.x, W) * view.s;
    const dy = deep ? placed.y[m] - y : nearOn(rails.matterY[i] - at.y, H) * view.s;
    const d = dx * dx + dy * dy;
    if (d > reach * reach) continue;
    let k = n;
    if (n === most) {
      // Full: this dot takes the place of the farthest kept, if it is nearer.
      let far = -1;
      for (let j = 0; j < most; j += 1) {
        const fd = (sx[j] - x) * (sx[j] - x) + (sy[j] - y) * (sy[j] - y);
        if (fd > far) {
          far = fd;
          k = j;
        }
      }
      if (!(d < far)) continue;
    } else n += 1;
    idx[k] = i;
    sx[k] = x + dx;
    sy[k] = y + dy;
  }
  return n;
}

/** The camera put round dot `i` at zoom `z` at once, no glide (push 2a: the climb back out of a galaxy lands on its dot). */
export function centreOnDot(state: CyclicalState, i: number, z: number): void {
  const cam = { x: state.rails.matterX[i], y: state.rails.matterY[i], z: Math.min(ZOOM.most, z), lift: pairLift(state, i) };
  state.root.cam = { ...cam };
  state.root.camTo = { ...cam };
  state.root.aim = null;
}

/** The dive's: the camera that draws dot `i` at the cell (x, y), at zoom `z` (past the deepest too). */
export function camForDot(state: CyclicalState, i: number, z: number, x: number, y: number, env: EngineEnv): Cam {
  const own = pairCam(state, i, z, x, y, env);
  if (own !== null) return own;
  const s = Math.max(env.w / W, env.h / H) * z * spreadOf(state);
  return { x: fold(state.rails.matterX[i] - (x - env.w / 2) / s, W), y: fold(state.rails.matterY[i] - (y - env.h / 2) / s, H), z, lift: liftsOf(state.cycle).lift[i] };
}

/** A roll in at the web's deepest zoom, on past it: the dive takes over once the picture is there (`dive.ts`). */
export function zoomPast(state: CyclicalState, env: EngineEnv, aimed: boolean): void {
  if (panesShown(state) !== 1) return;
  state.root.glide = null;
  const at = (aimed ? env.pointer : null) ?? { x: env.w / 2, y: env.h / 2 };
  zoomAbout(state.root, env, ZOOM.step, at.x, at.y, aimOf(state, env, at.x, at.y, aimed), ZOOM.most * Math.pow(ZOOM.step, 24), spreadOf(state));
  aimMet(state, env);
}

/** The zoom dot `i` is drawn at, through the camera as drawn (`lift.ts`). */
export const dotZoom = (state: CyclicalState, i: number, cam: Cam = state.root.cam): number => zoomOf(heightOf(cam.z, cam.lift ?? 0), pairLift(state, i)) || cam.z;

/** Dot `i`'s ink on the web now (DIVE part 4: its colour in the sky inside a galaxy). */
export const webInkOf = (state: CyclicalState, i: number): number => inkOf(state, i, null);
/** The layer (FOUR WAYS OF SEEING) those inks are for; and the inks made for this picture's, where no web is drawn that would (inside a galaxy). */
export const webSeenIn = (state: CyclicalState): string => state.seenIn ?? 'off';
export const webColours = (state: CyclicalState, palette: Palette, ground: number): void => colours(state, palette, ground, state.root.cam.z);

/** Dot `i`'s oval as the web draws it at `zoom` (`shapeAt`): its long half in cells, its short half against that, its tilt. */
export const webOvalOf = (state: CyclicalState, i: number, zoom: number): { half: number; flat: number; lean: number } => {
  const z = Math.min(zoom, ZOOM.most);
  const trait = traitsOf(state.cycle)[i];
  const r = smudgeRadius(z, trait) * (zoom > ZOOM.most ? zoom / ZOOM.most : 1) * lensFor(state, i) * grownTo(state, i);
  // Only a spiral is long and flat; a giant and a dwarf are round.
  const long = (trait & 3) === 1 ? longOf(z) : 1;
  return { half: r * long, flat: (trait & 3) === 1 ? flatOf(trait, long) : 1, lean: (((trait >> 3) & 31) * Math.PI) / 32 };
};

/** How long dot `i`'s oval is drawn at `zoom`, against the web's deepest. */
export function sizeAt(state: CyclicalState, i: number, zoom: number): number {
  const trait = traitsOf(state.cycle)[i];
  const long = (z: number): number => smudgeRadius(z, trait) * longOf(z);
  return (zoom >= ZOOM.most ? zoom / ZOOM.most : long(zoom) / long(ZOOM.most)) * lensOf(state);
}

/** The cell dot `i` is drawn at now, through the camera as drawn. */
export function dotAt(state: CyclicalState, i: number, env: EngineEnv, cam: Cam = state.root.cam): { x: number; y: number } {
  const own = pairPlace(state, i, liftView(env.w, env.h, cam, cam.z, spreadOf(state)), cam.z);
  if (own !== null) return own;
  const s = Math.max(env.w / W, env.h / H) * dotZoom(state, i, cam) * spreadOf(state);
  const at = { x: env.w / 2 + nearOn(state.rails.matterX[i] - cam.x, W) * s, y: env.h / 2 + nearOn(state.rails.matterY[i] - cam.y, H) * s };
  return (TORN.on && isDeep(cam) ? tornPlace(state, i, liftView(env.w, env.h, cam, cam.z, spreadOf(state)), at.x, at.y) : null) ?? at;
}

export const cyclicalEngine: Engine<CyclicalState> = {
  id: 'cyclical',
  cell: (values) => num(values, 'cell', 3),
  rate: () => 30,
  init: (_env, values) => build(null, values),
  step: (state, values, env) => stepCyclical(state, values, env),
  render: (state, values, pixels, palette, env) => renderCyclical(state, pixels, palette, env, values),
  action: (state, action, _values, env) => actCyclical(state, action, env),
  press: (state, x, y, values, env) => pressCyclical(state, x, y, values, env),
  probe: (state, x, y, _values, env) => probeCyclical(state, x, y, env),
  meters: (state) => cyclicalMeters(state),
  // The still frame is the moment now: nothing to settle.
  stillSteps: 1,
};
