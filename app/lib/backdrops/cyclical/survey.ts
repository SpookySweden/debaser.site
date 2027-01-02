import { type Box, type Engine, type EngineEnv, type Palette } from '../engine';
import type { Values } from '../knobs';
import { layerOfValues } from '../seeing/looking';
import { photographer } from '../starfieldplus/photo';
import { forgetGo, goOf } from './click-go';
import { CRASHES_ACTION } from './crash-log';
import { ease, RESCALE_FROM } from './cycle';
import { shownScale, type Round, type Thing } from './darkmatter';
import { AUTO_DOTS } from './auto-near';
import { climb, goneNow, omegaEngine, seen, STAND, WEB_EASE, type OmegaState } from './dive';
import { readHomeAction } from './home-arrival';
import { drawGoBracket, drawMapMarks } from './map-marks';
import { mapSpread } from './drawing-out';
import { H, W } from './rails';
import { foldOn, SHEET, wayOn } from './sheet';
import { readSandboxAction, SANDBOX_ACTION } from './sandbox';
import { pageTells } from '../system-list';
import { AUTO, camForDot, comesOver, cyclicalEngine, dotZoom, endingAt, follow, holesWhole, HOME_CAM, newRoot, panesShown, ZOOM, type Cam, type CyclicalState, type Followed, type Root } from './sim';

/**
 * SURVEY (Luke, 2026-12-22: the whole universe in one look, whenever he wants it; on the page he named it WHOLE): one key (W), from anywhere at any minute,
 * shows the WHOLE universe fitted to the screen; the same key takes you back exactly where you were. It is OMEGA's own engine
 * with this laid over it (`surveyEngine`), so `dive.ts` knows nothing of it.
 *
 * - FITTED: the web's own furthest zoom FILLS the screen, so what doesn't fit is off its edges (a fourteenth of the width on a
 *   1.86 to 1 screen). Here the universe is drawn into the biggest box of its own shape (`fitBox`), every bit of it, and round the
 *   box, to all four edges of the window, the web goes on (it is periodic) in the same light: nothing says where it loops (NO BARS 2,
 *   2026-12-24). A black hole that would be there twice is there once (`standing`). A window of quite another shape is come nearer to.
 *   The page's own bars along the top and foot cover the sky, so the chart keeps clear of them; the web goes on behind them.
 * - BACK: the web is looked at through a camera of its own (`Root`), and a galaxy you were in is left as it stands, so going
 *   back is putting back what was never touched: the same place, the same zoom, the same thing picked.
 * - IT STAYS: the chart never moves by itself, however the universe spreads. A drag or an arrow slides it. ESC goes back as W
 *   does; a roll in, or a click on a galaxy, leaves it for that place. Rolling out past the furthest zoom comes here too.
 * - THE CRUNCH AND THE OPENING are drawn as they always were: while the universe shrinks, the whole of it is on the screen
 *   without a box (`shrinkZoom`); in the opening each glowing place is there once too, until its light has poured out.
 * - Reduced motion: no way out or back, one still picture fading into the other (the page fades them: `CanvasBackdrop`).
 */

export const SURVEY_ACTION = 'survey';

/** (`dim`, `line`: THE BLOCK's alone, `block.ts`; here nothing is dimmed and no line is drawn.) `least` to `most` steps (sixtieths of a second) for the way out or back, `each` for a doubling; `there`: leaving for a place on the chart. */
export const SURVEY = { least: 16, each: 7, most: 78, there: 8, dim: 0.36, line: 0.6, gone: 6, /** How many a black hole takes to change sides. */ swap: 12 };
/** The most of a window's width or height that may show what stands on it already (the web going round, both sides together). Past it the chart comes nearer instead. */
export const REPEATS = 0.12;

type Mode = 'out' | 'on' | 'back' | 'there';
type Survey = {
  mode: Mode;
  /** Steps into the way out, back or there, of how many. */
  at: number;
  steps: number;
  /** The root (camera, hand, what is picked) of the web as it was left: not touched until it is put back. And SURVEY's own. */
  left: Root;
  own: Root;
  /** The way's near end: where it set off from, or is going back to; and the chart's middle. */
  from: Cam;
  to: Cam;
  /** The galaxy picked on the web when it was left: it moves on its thread, and is put back on its cell. */
  picked: Followed | null;
  /** Which cycle, and how many galaxies, its number and the one you are in are of: others by now, and neither means anything (`same`). */
  n: number;
  detail: CyclicalState['detail'];
  /** Rolled in at a cell: the picture grows about it, and the web goes on from where that leaves it. */
  about: { x: number; y: number } | null;
  /** The picture as it was left: it draws away into its place on the web, and out of it again into a galaxy. */
  shot: Uint32Array | null;
  /** The way of seeing it was taken in. */
  shotIn?: string;
  /** Steps so far, and as many at its last picture; and the black holes that could stand in two places of the window, by place: how much of each is there. */
  tick: number;
  drawn: number;
  swaps: Map<string, number>;
  rolls: string[];
};
const SURVEYS = new WeakMap<OmegaState, Survey>();
/** Asked for in the three steps in which a dive makes its galaxy: done right after them. */
const ASKED = new WeakSet<OmegaState>();

/** Whether the whole universe is what is on the screen, or on its way there. */
export const surveying = (state: OmegaState): boolean => {
  const mode = SURVEYS.get(state)?.mode;
  return mode === 'on' || mode === 'out';
};

/** Whether the chart is what is on the screen, at rest (not on the way out, back or there). */
export const charted = (state: OmegaState): boolean => SURVEYS.get(state)?.mode === 'on';

/**
 * Where the whole universe lies on a grid `w` by `h`, in the middle of what the bars right across it (`solids`) leave of its height: THE ONE
 * place that says so (`block.ts` reads it too). It is the biggest box of its own shape that fits, unless more than `REPEATS` of the width or
 * height were then left for the web to go round in: there it is as much bigger as leaves just that, so it reaches past the window's other two
 * edges (`x0` or `y0` under 0), and a drag brings in what is there.
 */
export function fitBox(w: number, height: number, solids: readonly Box[] = []): { x0: number; y0: number; bw: number; bh: number } {
  let [top, foot] = [0, height];
  for (const each of solids) {
    if (each.x0 > 0 || each.x1 < w) continue;
    if (each.y0 <= 0 && each.y1 < height / 4) top = Math.max(top, each.y1);
    else if (each.y1 >= height && each.y0 > (height * 3) / 4) foot = Math.min(foot, each.y0);
  }
  const h = foot - top;
  const tall = w / W <= h / H;
  const bw = tall ? Math.max(w, Math.round((Math.ceil(h * (1 - REPEATS)) * W) / H)) : Math.max(1, Math.ceil(w * (1 - REPEATS)), Math.min(w, Math.round((h * W) / H)));
  const bh = tall ? Math.max(1, Math.ceil(h * (1 - REPEATS)), Math.min(h, Math.round((w * H) / W))) : Math.max(h, Math.round((bw * H) / W));
  return { x0: Math.floor((w - bw) / 2), y0: top + Math.floor((h - bh) / 2), bw, bh };
}

const boxOf = (env: EngineEnv): ReturnType<typeof fitBox> => fitBox(env.w, env.h, env.solids);

/** How much smaller the fitted universe is than one that fills the screen. */
function fitShare(env: EngineEnv): number {
  const { bw, bh } = boxOf(env);
  return Math.min(1, Math.max(bw / W, bh / H) / Math.max(env.w / W, env.h / H));
}

/** While the universe shrinks (`shownScale` under 1, tiled): the zoom that keeps it fitted until it has shrunk that far by itself, then 1, as ever. */
export const shrinkZoom = (share: number, scale: number): number => Math.min(1, share / scale);

/** How much the picture still stands where the chart did, not in the window's middle: it comes there as the crunch begins. */
export function edgeAt(f: number, share: number): number {
  if (f < RESCALE_FROM) return 1;
  return share >= 1 ? 0 : 1 - ease((1 - shownScale(f)) / (1 - share));
}

const [fold, nearOn] = [foldOn, wayOn];
const spreadNow = (cosmos: CyclicalState): number => mapSpread(cosmos.n, cosmos.rails.f);

/** Each web's camera that a roll has sent to the edge: how near that was then. */
const SENT = new WeakMap<Root, number>();
/**
 * Whether one stands at the web's edge, as far out as it goes. A camera sent there is there until it is sent nearer, however far space has spread since: in an hour of ten minutes the
 * edge moves on by a hundredth a second, and whoever rolled once a second was asked to be within a thousandth of it, and never got out. (Coming there it counts from half a roll off.)
 */
const atEdge = (cosmos: CyclicalState): boolean => {
  const { cam, camTo } = cosmos.root, edge = 1.001 / spreadNow(cosmos);
  return (camTo.z <= edge || SENT.get(cosmos.root) === camTo.z) && cam.z <= Math.max(edge, camTo.z * Math.sqrt(ZOOM.step));
};
/** Told after each roll out. */
const sentOut = (cosmos: CyclicalState): void => {
  if (cosmos.root.camTo.z * spreadNow(cosmos) <= 1.001) SENT.set(cosmos.root, cosmos.root.camTo.z);
};

/** (A hair off the web's own middle: a moved camera draws what crosses an edge on both sides of it, and here both show.) */
const MIDDLE: Cam = { ...HOME_CAM, x: HOME_CAM.x + 1e-9 };

/** The same moment through the box: its size, and the pointer in its cells (past its edges is the map going round). */
function boxEnv(env: EngineEnv): EngineEnv {
  const { x0, y0, bw, bh } = boxOf(env);
  const moved = <P extends { x: number; y: number }>(p: P): P => ({ ...p, x: p.x - x0, y: p.y - y0 });
  return { ...env, w: bw, h: bh, pointer: env.pointer === null ? null : moved(env.pointer), trail: env.trail?.map(moved), solids: [] };
}

/** Whether the galaxies are the ones there were as it was left (no new cycle, no other DETAIL). */
const same = (survey: { n: number; detail: CyclicalState['detail'] }, cosmos: CyclicalState): boolean => cosmos.n === survey.n && cosmos.detail === survey.detail;

/** Where the way's near end is on the web: the camera it was left with, or, in a galaxy, the one that draws its dot as it stands. */
function nearEnd(state: OmegaState, { left, picked, ...then }: Pick<Survey, 'left' | 'picked' | 'n' | 'detail'>, env: EngineEnv): Cam {
  const { cosmos } = state;
  if (state.rung !== 'galaxy') {
    if (picked === null || !same(then, cosmos)) return left.cam;
    // (With the galaxy picked, as `putBack` will.)
    const now = { ...cosmos, root: { ...left } };
    follow(now, picked);
    return now.root.cam;
  }
  // (Its cycle over, or a hole has it: from the middle.)
  if (!same(then, cosmos) || !(state.dot >= 0 && state.dot < cosmos.cycle.matter.n) || cosmos.rails.matterIn[state.dot] === 1) return { ...HOME_CAM, z: ZOOM.most };
  return camForDot(cosmos, state.dot, ZOOM.most, env.w / 2, env.h / 2, env);
}

/** The steps the way takes: longer the farther in it starts. */
function stepsFor(state: OmegaState, from: Cam, env: EngineEnv): number {
  const doublings = Math.log2(Math.max(1, from.z * spreadNow(state.cosmos)) / fitShare(env));
  return Math.round(Math.min(SURVEY.most, SURVEY.least + SURVEY.each * doublings));
}

function start(state: OmegaState, values: Values, env: EngineEnv): void {
  const { cosmos } = state;
  if (panesShown(cosmos) !== 1) return;
  if (state.rung === 'in') {
    ASKED.add(state);
    return;
  }
  const left = cosmos.root;
  // Nothing in the hand, and nothing on its way anywhere: you come back to it at rest.
  Object.assign(left, { drag: null, glide: null });
  state.due = null;
  state.stay = null;
  state.hint = null;
  state.workFrom = -1;
  const go = goOf(left);
  const dot = state.rung !== 'cosmos' ? -1 : go.to >= 0 ? go.to : left.aim?.follow === true ? left.aim.dot : -1;
  const { rails } = cosmos;
  const picked = dot >= 0 && rails.matterIn[dot] !== 1 ? { dot, n: cosmos.n, x: rails.matterX[dot], y: rails.matterY[dot], k: spreadNow(cosmos) } : null;
  const { n, detail } = cosmos;
  const from = { ...nearEnd(state, { left, picked: null, n, detail }, env) };
  // (The whole web already, dragged somewhere: the chart keeps its middle there.)
  const whole = from.z * spreadNow(cosmos) <= 1.001 || (state.rung === 'cosmos' && atEdge(cosmos));
  const to = whole && left.roamed ? { x: from.x, y: from.y, z: 1 } : { ...MIDDLE };
  const own: Root = { ...newRoot(), sandbox: left.sandbox, pokes: left.pokes, heat: left.heat, heated: left.heated, ease: WEB_EASE, roamed: true, slides: !(whole && left.roamed) };
  const survey: Survey = { mode: 'out', at: 0, steps: stepsFor(state, from, env), left, own, from, to, picked, n, detail, about: null, shot: null, tick: 0, drawn: 0, swaps: new Map(), rolls: [] };
  SURVEYS.set(state, survey);
  cosmos.root = own;
  if (env.still === true) {
    // (The web as it stands in its still: only from inside a galaxy, where it is not kept up, is it brought to now.)
    settle(survey, cosmos);
    if (state.rung === 'galaxy') cyclicalEngine.step(cosmos, values, { ...boxEnv(env), pointer: null });
    settle(survey, cosmos);
  }
}

/** On the chart: its camera at the whole universe, wherever it is slid to, however far space has spread. */
function settle(survey: Survey, cosmos: CyclicalState): void {
  if (survey.mode !== 'on') {
    survey.mode = 'on';
    survey.own.cam = survey.own.camTo = { ...survey.to };
  }
  settleAt(survey, cosmos);
}
function settleAt(survey: Survey, cosmos: CyclicalState): void {
  const z = 1 / spreadNow(cosmos);
  survey.own.cam = { ...survey.own.cam, z };
  survey.own.camTo = { ...survey.own.camTo, z };
  survey.own.glide = null;
}

/** Turned round: the chart left for where you were (`back`), or a way back given up for the chart (`out`). */
function turn(state: OmegaState, survey: Survey, mode: 'back' | 'out', env: EngineEnv): void {
  if (mode === 'back' && survey.mode === 'on') {
    survey.to = { ...survey.own.cam };
    survey.from = { ...nearEnd(state, survey, env) };
    survey.steps = stepsFor(state, survey.from, env);
    survey.at = 0;
  } else survey.at = survey.steps - survey.at;
  survey.mode = mode;
}

/** Off to a place on the chart: the picture grows to fill the screen, about a cell of it or its middle. */
function leaveFor(survey: Survey, about: { x: number; y: number } | null): void {
  Object.assign(survey, { mode: 'there', at: 0, steps: SURVEY.there, to: { ...survey.own.cam }, about });
}

/** What SANDBOX did and what was burned while surveying belongs to the universe, not to the camera. */
function carry(from: Root, to: Root): void {
  Object.assign(to, { sandbox: from.sandbox, pokes: from.pokes, heat: from.heat, heated: from.heated, frameFrom: -1 });
}

/** Back where you were: the web's own root put back as it was left (a picked galaxy on its cell, wherever its thread has taken it). */
function putBack(state: OmegaState, survey: Survey): void {
  carry(survey.own, survey.left);
  state.cosmos.root = survey.left;
  SURVEYS.delete(state);
  if (same(survey, state.cosmos)) {
    if (survey.picked !== null) follow(state.cosmos, survey.picked);
    return;
  }
  // The galaxies there are now are not those: none is picked, and the one you are in is kept as it is, its own cycle over (`GalaxyPhase`).
  forgetGo(survey.left);
  survey.left.aim = null;
  if (state.rung !== 'galaxy') return;
  state.dot = -1;
  if (state.phase) Object.assign(state.phase, { of: state.phase.life?.n ?? state.phase.of, life: null });
}

/** The galaxy you are in left while the chart is open, as rolling out of it leaves it, at once. */
function leaveNow(state: OmegaState, survey: Survey, values: Values, env: EngineEnv): void {
  if (state.rung !== 'galaxy') return;
  const { cosmos } = state;
  carry(survey.own, survey.left);
  cosmos.root = survey.left;
  climb(state, values, { ...env, still: true });
  carry(survey.left, survey.own);
  cosmos.root = survey.own;
}

/** The galaxy you are in left at once, on the chart or off it (THE BLOCK, `block.ts`, as it puts the map back). */
export function letGalaxyGo(state: OmegaState, values: Values, env: EngineEnv): void {
  const survey = SURVEYS.get(state);
  if (survey !== undefined) leaveNow(state, survey, values, env);
  else if (state.rung !== 'cosmos') climb(state, values, { ...env, still: true });
}

/** OUT BEFORE THE END (`way-out.ts`): gone while the chart was open, it is not there to go back into: the way back is to the web, over its hole. */
function leaveGone(state: OmegaState, survey: Survey, values: Values, env: EngineEnv): void {
  if (survey.mode !== 'out' && goneNow(state, values) !== null) leaveNow(state, survey, values, env);
}

/** Off to a place on the chart: the web from here on, through the chart's own camera. */
function goThere(state: OmegaState, survey: Survey, values: Values, env: EngineEnv): void {
  const { own, rolls, about } = survey;
  if (about !== null) {
    // What the screen's middle shows now that the picture has grown about the roll's cell.
    const { x0, y0, bw, bh } = boxOf(env);
    const share = fitShare(env);
    const cells = Math.max(bw / W, bh / H);
    const [cx, cy] = [about.x + (env.w / 2 - about.x) * share, about.y + (env.h / 2 - about.y) * share];
    own.cam = { ...own.cam, x: fold(own.cam.x + (cx - x0 - bw / 2) / cells, W), y: fold(own.cam.y + (cy - y0 - bh / 2) / cells, H) };
  }
  own.camTo = { ...own.cam };
  SURVEYS.delete(state);
  // (Then the chart's camera, not the one that stands at its dot.)
  leaveNow(state, survey, values, env);
  const { x0, y0 } = boxOf(env);
  const go = goOf(own);
  go.px += x0;
  go.py += y0;
  own.drag = null;
  if (Math.abs(own.cam.x - HOME_CAM.x) < 1e-6 && Math.abs(own.cam.y - HOME_CAM.y) < 1e-6) {
    own.cam = { ...HOME_CAM, z: own.cam.z };
    own.camTo = { ...own.cam };
    own.roamed = false;
  }
  for (const roll of rolls) omegaEngine.action?.(state, roll, values, env);
}

/** THE WHOLE ROAD (`whole-journey.ts`): the chart steps aside at once, and the web stands at a camera of its own; whoever was in a galaxy has left it. */
export function webInstead(state: OmegaState, values: Values, env: EngineEnv, cam: { x: number; y: number; z: number }): void {
  const survey = SURVEYS.get(state);
  if (survey === undefined) return;
  leaveNow(state, survey, values, env);
  const { own } = survey;
  own.cam = { ...own.cam, ...cam };
  own.camTo = { ...own.cam };
  Object.assign(own, { drag: null, glide: null, aim: null, roamed: true });
  SURVEYS.delete(state);
}
/** And the chart stands again, at once, its middle where it was. */
export function chartAgain(state: OmegaState, values: Values, env: EngineEnv, middle: { x: number; y: number }): void {
  if (!surveying(state)) start(state, values, { ...env, still: true });
  const survey = SURVEYS.get(state);
  if (survey === undefined) return;
  settle(survey, state.cosmos);
  survey.own.cam = { ...survey.own.cam, ...middle };
  survey.own.camTo = { ...survey.own.cam };
}

/** How large the universe is drawn on the way, against one that fills the screen, and the camera for it. */
function wayAt(survey: Survey, cosmos: CyclicalState, env: EngineEnv): { size: number; cam: Cam } {
  const k = spreadNow(cosmos);
  const share = fitShare(env);
  const e = ease(survey.at / survey.steps);
  const out = survey.mode === 'back' ? 1 - e : e;
  const near = Math.max(1, survey.from.z * k);
  // (`there`: from the chart to the web's own furthest zoom, no nearer.)
  const size = survey.mode === 'there' ? share ** (1 - e) : near * (share / near) ** out;
  const shown = Math.max(1, size);
  // The place it set off from slides straight to where it is on the chart.
  const way = near <= 1.001 ? 1 : (1 / shown - 1 / near) / (1 - 1 / near);
  const { from, to } = survey;
  const x = fold(from.x + nearOn(to.x - from.x, W) * way, W);
  const y = fold(from.y + nearOn(to.y - from.y, H) * way, H);
  return { size, cam: size > 1 ? { x, y, z: shown / k, lift: from.lift } : { ...to, z: 1 / k } };
}

/** On the way back to the web, near enough that the galaxy it is aimed at is drawn from its own sky (`Stand`, kept as it was left): OMEGA's own step and picture. Else the web alone. */
const ownWeb = (state: OmegaState, survey: Survey): boolean => {
  const stand = state.stand ?? null;
  return survey.mode === 'back' && state.rung === 'cosmos' && stand !== null && dotZoom(state.cosmos, stand.dot) > STAND.from * 1.01;
};

function step(state: OmegaState, values: Values, env: EngineEnv): void {
  if (ASKED.has(state) && state.rung !== 'in') {
    ASKED.delete(state);
    if (!SURVEYS.has(state)) start(state, values, env);
  }
  const survey = SURVEYS.get(state);
  if (survey === undefined) return omegaEngine.step(state, values, env);
  const { cosmos } = state;
  const { own } = survey;
  survey.tick += 1;
  if (panesShown(cosmos) !== 1) {
    // UNIVERSES turned up while surveying: each is seen whole already.
    putBack(state, survey);
    return omegaEngine.step(state, values, env);
  }
  leaveGone(state, survey, values, env);
  if (survey.mode === 'on') {
    settle(survey, cosmos);
    const { cam } = own;
    cyclicalEngine.step(cosmos, values, boxEnv(env));
    const go = goOf(own);
    if (go.gliding || go.inward) {
      // A galaxy clicked on the chart: there. (The step has set off already: from where the chart is, not a step on.)
      own.cam = { ...cam };
      own.camTo = { ...cam };
      leaveFor(survey, null);
    }
    settleAt(survey, cosmos);
    return;
  }
  // (Motion off: no way there, only the place.)
  survey.at = env.still === true ? survey.steps : survey.at + 1;
  if (survey.at >= survey.steps) {
    if (survey.mode === 'out') {
      settle(survey, cosmos);
      cyclicalEngine.step(cosmos, values, boxEnv(env));
      settle(survey, cosmos);
      return;
    }
    if (survey.mode === 'back') putBack(state, survey);
    else goThere(state, survey, values, env);
    return omegaEngine.step(state, values, env);
  }
  if (survey.mode === 'back') survey.from = { ...nearEnd(state, survey, env) };
  const { size, cam } = wayAt(survey, cosmos, env);
  own.cam = { ...cam };
  own.camTo = { ...cam };
  if (ownWeb(state, survey)) omegaEngine.step(state, values, { ...env, pointer: null });
  else cyclicalEngine.step(cosmos, values, { ...(size > 1 ? env : boxEnv(env)), pointer: null });
  // (Whatever the step sent it after, it is on its way.)
  own.cam = { ...cam };
  own.camTo = { ...cam };
}

let box: Uint32Array = new Uint32Array(0);
let chart: Uint32Array = new Uint32Array(0);
const round: Round = { bare: new Uint32Array(0), kept: false, places: [], hold: 1 };

/** The part of one side of the chart that is drawn: all of it, or, where it reaches past the window, no more than shows, about the same middle. */
function shownOf(from: number, span: number, size: number): { from: number; span: number } {
  const past = Math.max(0, Math.min(-from, from + span - size));
  return { from: from + past, span: span - 2 * past };
}

const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((n) => (n + 0.5) / 16);
type Side = { from: number; span: number };
/** A black hole at one place of the window (the web going round, it may have more than one): how much of it is there, 1 to 0. */
type Stands = Thing & { left: number };

/** How much of a thing `ring` cells about `at` is on a side `size` cells long, 0 to 1. */
const partOn = (at: number, ring: number, size: number): number => Math.max(0, Math.min(size, at + ring) - Math.max(0, at - ring)) / (2 * ring);

/**
 * A BLACK HOLE IS THERE ONCE (and so is a glowing place of the opening, an old one's). Near the seam the window has room for it at two sides, or for all of it at one and a piece at the other: it stands
 * where more of it is (as much at both: nearer the middle), and at the other it is left out as one thing, ring and light. As the web is
 * dragged it changes sides dot by dot, over `SURVEY.swap` steps.
 */
function standing(survey: Survey, cosmos: CyclicalState, things: Thing[], hold: number, across: Side, down: Side, ws: number, hs: number, env: EngineEnv): Stands[] {
  const { w, h } = env;
  const flies = things === round.places;
  const out: Stands[] = [];
  const swaps = new Map<string, number>();
  const by = env.still === true ? 1 : (survey.tick - survey.drawn) / SURVEY.swap;
  survey.drawn = survey.tick;
  for (const hole of things) {
    let best = -1;
    let most = -Infinity;
    const from = out.length;
    const [x0, y0] = [fold(hole.x + across.from + hole.reach, ws) - hole.reach, fold(hole.y + down.from + hole.reach, hs) - hole.reach];
    for (let y = y0; y - hole.reach < h; y += hs) for (let x = x0; x - hole.reach < w; x += ws) {
      // (What flies out of the middle, in the opening, is the one that does, not one coming in from outside.)
      const own = flies && Math.abs(x - hole.x - across.from) < 1 && Math.abs(y - hole.y - down.from) < 1;
      const there = partOn(x, hole.ring, w) * partOn(y, hole.ring, h) - (own ? 0 : 1e-3 * (1 + Math.hypot((x - w / 2) / w, (y - h / 2) / h)));
      if (there > most) [best, most] = [out.length, there];
      out.push({ ...hole, x, y, left: 0 });
    }
    if (out.length - from < 2) {
      if (best >= 0) out[best].left = 1;
      continue;
    }
    for (let n = from; n < out.length; n += 1) {
      const one = out[n];
      // (Which place of the universe's this is: the same one as the web slides, until it is a whole universe on.)
      const { cam } = cosmos.root;
      const key = flies ? `${one.id} ${Math.round((one.x - hole.x - across.from) / ws)} ${Math.round((one.y - hole.y - down.from) / hs)}` : `${one.id} ${Math.round((one.x - fold(-cam.x * ws, ws)) / ws)} ${Math.round((one.y - fold(-cam.y * hs, hs)) / hs)}`;
      const to = n === best ? 1 : 1 - hold;
      const was = survey.swaps.get(key) ?? to;
      one.left = to > was ? Math.min(to, was + by) : Math.max(to, was - by);
      swaps.set(key, one.left);
    }
  }
  survey.swaps = swaps;
  return out;
}

/** The cells of the window where a black hole is left out, each with what is there without it (`bare`) and what the picture has: laid once the rest is. */
function leftOut(all: Stands[], bare: Uint32Array, across: Side, down: Side, env: EngineEnv): number[] {
  const { w, h } = env;
  const out: number[] = [];
  for (const one of all) {
    if (one.left >= 1) continue;
    const others = all.filter((other) => other !== one && Math.hypot(other.x - one.x, other.y - one.y) < other.reach + one.reach);
    for (let y = Math.max(0, Math.floor(one.y - one.reach)); y < Math.min(h, one.y + one.reach); y += 1) {
      const row = fold(y - down.from, down.span) * across.span;
      const half = Math.sqrt(Math.max(0, one.reach ** 2 - (y + 0.5 - one.y) ** 2));
      const to = Math.min(w, one.x + half);
      let x = Math.max(0, Math.floor(one.x - half));
      for (let bx = fold(x - across.from, across.span); x < to; x += 1, bx += 1) {
        if (bx === across.span) bx = 0;
        const i = row + bx;
        if (box[i] === bare[i]) continue;
        if (one.left > BAYER[((y & 3) << 2) | (x & 3)]) continue;
        const off = Math.sqrt((x + 0.5 - one.x) ** 2 + (y + 0.5 - one.y) ** 2) - one.r;
        // (What another hole nearer by has drawn there is that one's.)
        let nearer = false;
        for (let n = 0; n < others.length && !nearer; n += 1) nearer = Math.sqrt((x + 0.5 - others[n].x) ** 2 + (y + 0.5 - others[n].y) ** 2) - others[n].r < off;
        if (nearer) continue;
        out.push(y * w + x, bare[i]);
      }
    }
  }
  return out;
}

/** The whole universe on the screen, to all four edges of it: in its box, and round it the web going on, in the same light. */
function drawChart(state: OmegaState, survey: Survey, values: Values, pixels: Uint32Array, palette: Palette, env: EngineEnv, bare = false): void {
  const { cosmos } = state;
  const { own } = survey;
  const { w, h } = env;
  const { x0, y0, bw, bh } = boxOf(env);
  // (THE BLACK ENDING: its lights come up as the crunch is laid, so they are fitted as the crunch is.)
  const { laid: f } = endingAt(cosmos, env);
  const scale = shownScale(f);
  const { cam } = own;
  if (scale < 1) {
    // The crunch: as it always was, on the whole screen (coming to its middle from the chart's as it begins).
    const z = shrinkZoom(fitShare(env), scale);
    const off = (y0 + bh / 2 - h / 2) * edgeAt(f, fitShare(env));
    own.cam = { ...cam, y: fold(cam.y - off / (Math.max(w / W, h / H) * scale * z), H), z };
    cyclicalEngine.render(cosmos, values, pixels, palette, env);
    own.cam = cam;
    return;
  }
  if (SHEET.flat) {
    // THE DRAWING OUT: the map goes round no more; what stands beside it is drawn with it, so the window is one picture, through a camera that has it where the box is.
    const cells = bw / W;
    own.cam = { ...cam, x: cam.x - (x0 + bw / 2 - w / 2) / cells, y: cam.y - (y0 + bh / 2 - h / 2) / cells, z: cam.z * (cells / Math.max(w / W, h / H)) };
    own.charted = true;
    cyclicalEngine.render(cosmos, values, pixels, palette, env);
    own.charted = false;
    const seenBy = own.cam;
    own.cam = cam;
    comesOver(cosmos, pixels, w, h, (before) => drawChart(state, survey, values, before, palette, env, true));
    own.cam = seenBy;
    drawMapMarks(cosmos, pixels, palette, env, omegaEngine.cell(values));
    if (survey.mode === 'on') drawGoBracket(cosmos, pixels, palette, env);
    own.cam = cam;
    return;
  }
  const [across, down] = [shownOf(x0, bw, w), shownOf(y0, bh, h)];
  if (box.length !== across.span * down.span) box = new Uint32Array(across.span * down.span);
  const { pointer } = env;
  const inside: EngineEnv = { ...boxEnv(env), w: across.span, h: down.span, pointer: survey.mode === 'on' && pointer !== null ? { ...pointer, x: pointer.x - across.from, y: pointer.y - down.from } : null };
  Object.assign(round, { kept: false, places: [], hold: 1 });
  own.round = round;
  try {
    cyclicalEngine.render(cosmos, values, box, palette, inside);
  } finally {
    own.round = undefined;
  }
  for (let y = 0; y < h; y += 1) {
    const from = fold(y - down.from, down.span) * across.span;
    for (let x = 0; x < w; ) {
      const bx = fold(x - across.from, across.span);
      const n = Math.min(w - x, across.span - bx);
      pixels.set(box.subarray(from + bx, from + bx + n), y * w + x);
      x += n;
    }
  }
  if (round.kept) {
    const out = leftOut(standing(survey, cosmos, round.places.length > 0 ? round.places : holesWhole(cosmos, inside), round.hold, across, down, bw, bh, env), round.bare, across, down, env);
    for (let n = 0; n < out.length; n += 2) pixels[out[n]] = out[n + 1];
  }
  if (bare) return;
  // The marks go over all of it, through a camera that has the window where the box is: a ring by the seam is whole, and there once.
  const per = bw / W;
  own.cam = { ...cam, x: fold(cam.x - (x0 + bw / 2 - w / 2) / per, W), y: fold(cam.y - (y0 + bh / 2 - h / 2) / per, H), z: cam.z * (per / Math.max(w / W, h / H)) };
  drawMapMarks(cosmos, pixels, palette, env, omegaEngine.cell(values));
  if (survey.mode === 'on') drawGoBracket(cosmos, pixels, palette, env);
  own.cam = cam;
}

/** A cell's own luck, 0 to 1: which cells of the picture left behind go first as it draws away. */
function luck(i: number): number {
  let k = Math.imul(i ^ (i >>> 16), 0x7feb352d);
  k = Math.imul(k ^ (k >>> 15), 0x846ca68b);
  return ((k ^ (k >>> 16)) >>> 0) / 4294967296;
}

/** The picture as it was left, drawn `size` of its own size where its middle is on the web now, giving way cell by cell, its edges first (never a card with corners). */
function drawShot(shot: Uint32Array, survey: Survey, pixels: Uint32Array, env: EngineEnv, size: number, cam: Cam, k: number): void {
  const near = Math.max(1, survey.from.z * k);
  const q = size / near;
  const left = 1 - ease(Math.log(1 / q) / Math.log(Math.min(SURVEY.gone, near)));
  if (left <= 0) return;
  const { w, h } = env;
  const round = ease((1 - q) / 0.2);
  const s = Math.max(w / W, h / H) * cam.z * k;
  const px = w / 2 + nearOn(survey.from.x - cam.x, W) * s;
  const py = h / 2 + nearOn(survey.from.y - cam.y, H) * s;
  for (let y = Math.max(0, Math.floor(py - (h / 2) * q)); y < Math.min(h, py + (h / 2) * q); y += 1) {
    const sy = Math.floor(h / 2 + (y + 0.5 - py) / q);
    if (sy < 0 || sy >= h) continue;
    for (let x = Math.max(0, Math.floor(px - (w / 2) * q)); x < Math.min(w, px + (w / 2) * q); x += 1) {
      const sx = Math.floor(w / 2 + (x + 0.5 - px) / q);
      if (sx < 0 || sx >= w) continue;
      const [ex, ey] = [(2 * sx) / w - 1, (2 * sy) / h - 1];
      const edge = 1 - round * ease((Math.sqrt(ex * ex + ey * ey) - 0.35) / 0.6);
      if (luck(y * w + x) >= left * edge) continue;
      pixels[y * w + x] = shot[sy * w + sx];
    }
  }
}

function render(state: OmegaState, values: Values, pixels: Uint32Array, palette: Palette, env: EngineEnv): void {
  const survey = SURVEYS.get(state);
  if (survey === undefined || ownWeb(state, survey)) return omegaEngine.render(state, values, pixels, palette, env);
  // (The picture as it was left is one of a way of seeing: looked at another way since, it is taken again.)
  if ((survey.mode === 'out' && survey.shot === null) || (survey.shot !== null && (survey.mode === 'out' || (survey.mode === 'back' && state.rung === 'galaxy')) && survey.shotIn !== layerOfValues(values))) shoot(state, survey, values, palette, env);
  // FOUR WAYS OF SEEING: the chart is seen as the web is, and one way passes into the next on it too.
  seen(state, values, pixels, env, () => {
    if (survey.mode === 'on') drawChart(state, survey, values, pixels, palette, env);
    else drawWay(state, survey, values, pixels, palette, env);
  }, true);
}

/** What is on the screen as it is left, once. */
function shoot(state: OmegaState, survey: Survey, values: Values, palette: Palette, env: EngineEnv): void {
  survey.shot = new Uint32Array(env.w * env.h);
  survey.shotIn = layerOfValues(values);
  // (Whole in its own way of seeing: one passing into the next is the screen's business, not this picture's.)
  const { passage } = state;
  state.passage = undefined;
  state.cosmos.root = survey.left;
  try {
    omegaEngine.render(state, values, survey.shot, palette, env);
  } finally {
    state.cosmos.root = survey.own;
    state.passage = passage;
  }
}

/** A picture of the way out, back or there. */
function drawWay(state: OmegaState, survey: Survey, values: Values, pixels: Uint32Array, palette: Palette, env: EngineEnv): void {
  const { cosmos } = state;
  const { w, h } = env;
  const { size, cam } = wayAt(survey, cosmos, env);
  if (size <= 1) {
    if (chart.length !== w * h) chart = new Uint32Array(w * h);
    // The last of the way, from filling the screen to fitting it.
    const share = fitShare(env);
    const fitted = share >= 1 ? 1 : Math.min(1, Math.log(size) / Math.log(share));
    drawChart(state, survey, values, chart, palette, env);
    // (In the crunch it may fill the screen already, all of it: then there is nothing left to grow.)
    const { laid } = endingAt(cosmos, env);
    const scale = shownScale(laid);
    const by = (scale < 1 ? shrinkZoom(share, scale) : share) ** (1 - fitted);
    const { y0, bh } = boxOf(env);
    const { about } = survey;
    // (Its middle goes from the screen's to the chart's; rolled in at a cell, that cell stays where it is.)
    // (In the crunch the chart is drawn round the screen's own middle: `drawChart`.)
    const middle = about?.y ?? h / 2 + (y0 + bh / 2 - h / 2) * (scale < 1 ? edgeAt(laid, share) : 1);
    const from = about?.y ?? h / 2 + (middle - h / 2) * fitted;
    const across = about?.x ?? w / 2;
    for (let y = 0; y < h; y += 1) {
      const row = Math.min(h - 1, Math.max(0, Math.floor(middle + (y + 0.5 - from) * by))) * w;
      for (let x = 0; x < w; x += 1) pixels[y * w + x] = chart[row + Math.min(w - 1, Math.max(0, Math.floor(across + (x + 0.5 - across) * by)))];
    }
    return;
  }
  cyclicalEngine.render(cosmos, values, pixels, palette, env);
  drawMapMarks(cosmos, pixels, palette, env, omegaEngine.cell(values));
  // (On the way back to the web the web itself comes up; into a galaxy, which stood still, its own picture.)
  const { shot } = survey;
  if (shot !== null && shot.length === w * h && (survey.mode === 'out' || state.rung === 'galaxy')) drawShot(shot, survey, pixels, env, size, cam, spreadNow(cosmos));
}

const ARROWS: ReadonlySet<string> = new Set(['left', 'right', 'up', 'down']);

function action(state: OmegaState, name: string, values: Values, env: EngineEnv): void {
  // (THE PICKER's list, telling of itself: no touch, or the whole universe would go again as it comes.)
  if (pageTells(name)) return omegaEngine.action?.(state, name, values, env);
  const survey = SURVEYS.get(state);
  if (survey === undefined) {
    if (name === SURVEY_ACTION) return start(state, values, env);
    // Rolled out as far as the web goes, once more: the last of it.
    const { cosmos } = state;
    const out = name === 'wheel-out' || name === 'zoom-out';
    if (out && state.rung === 'cosmos' && atEdge(cosmos)) return start(state, values, env);
    omegaEngine.action?.(state, name, values, env);
    if (out && state.rung === 'cosmos') sentOut(cosmos);
    return;
  }
  if (name === SURVEY_ACTION || name === 'wide') {
    if (survey.mode === 'there') return;
    leaveGone(state, survey, values, env);
    // (A touch: the view you go back to is left where it is.)
    state.parked = state.stay = null;
    if (env.still === true) putBack(state, survey);
    else if (survey.mode !== 'back') turn(state, survey, 'back', env);
    else if (name === SURVEY_ACTION) turn(state, survey, 'out', env);
    return;
  }
  if (name === 'wheel-in' || name === 'zoom-in') {
    if (survey.mode === 'on') leaveFor(survey, name === 'wheel-in' && env.pointer !== null && shownScale(state.cosmos.rails.f) >= 1 ? { x: env.pointer.x, y: env.pointer.y } : null);
    if (survey.mode === 'there') survey.rolls.push(name);
    return;
  }
  // (The whole of it is as far out as there is.)
  if (name === 'wheel-out' || name === 'zoom-out') return;
  if (ARROWS.has(name)) {
    if (survey.mode === 'on') cyclicalEngine.action?.(state.cosmos, name, values, boxEnv(env));
    return;
  }
  // PHOTO: of the chart, as it is on the screen.
  if (name === 'photo') return photographer.current?.();
  // SANDBOX opened: the page's own doing; its clock comes as the action below.
  if (name === SANDBOX_ACTION || name === 'sandbox-open') return;
  const { cam, camTo, roamed } = survey.own;
  if (readSandboxAction(name) === null && readHomeAction(name) === undefined && name !== CRASHES_ACTION) putBack(state, survey);
  omegaEngine.action?.(state, name, values, env);
  // (Leaving SANDBOX, or watching the cycle, sends the web's camera home: the chart stays where you slid it.)
  if (state.cosmos.root === survey.own) Object.assign(survey.own, { cam, camTo, roamed });
}

/** What OMEGA says of the web while you survey from inside a galaxy: as if you were out on it. */
function onWeb<T>(state: OmegaState, ask: () => T): T {
  const { rung, galaxy } = state;
  Object.assign(state, { rung: 'cosmos', galaxy: null });
  try {
    return ask();
  } finally {
    Object.assign(state, { rung, galaxy });
  }
}

/** CYCLICAL OMEGA as the page runs it: `dive.ts`'s engine, with SURVEY over it. */
export const surveyEngine: Engine<OmegaState> = {
  ...omegaEngine,
  step,
  render,
  action,
  press: (state, x, y, values, env, move) => {
    const survey = SURVEYS.get(state);
    if (survey === undefined) omegaEngine.press?.(state, x, y, values, env, move);
    else if (survey.mode === 'on') {
      const { x0, y0 } = boxOf(env);
      cyclicalEngine.press?.(state.cosmos, x - x0, y - y0, values, boxEnv(env), move);
    }
  },
  probe: (state, x, y, values, env) => {
    const survey = SURVEYS.get(state);
    if (survey === undefined) return omegaEngine.probe?.(state, x, y, values, env) ?? null;
    if (survey.mode !== 'on') return null;
    const { x0, y0 } = boxOf(env);
    return cyclicalEngine.probe?.(state.cosmos, x - x0, y - y0, values, boxEnv(env)) ?? null;
  },
  meters: (state, values, env) => {
    if (!SURVEYS.has(state)) return omegaEngine.meters?.(state, values, env) ?? [];
    const web = onWeb(state, () => omegaEngine.meters?.(state, values, env) ?? []);
    // (AUTO's bigger dots are the place's you left: not the chart's, and asked for again once you are back, not on the way. The way out keeps them.)
    const own = SURVEYS.get(state)?.mode === 'out' ? web : web.filter((each) => each.id !== AUTO_DOTS || AUTO.dots);
    return [...own, { id: SURVEY_ACTION, label: 'SURVEY', value: surveying(state) ? 1 : 0, most: 1, quiet: true }];
  },
  marks: (state, values, env) => {
    const survey = SURVEYS.get(state);
    if (survey === undefined) return omegaEngine.marks?.(state, values, env);
    // (None while the picture is on its way.)
    if (survey.mode !== 'on') return { mode: state.crashes ?? 'smart', now: 0, rate: 1, marks: [] };
    const { x0, y0 } = boxOf(env);
    const out = onWeb(state, () => omegaEngine.marks?.(state, values, boxEnv(env))) as { marks: { x: number; y: number }[] } | undefined;
    return out === undefined ? undefined : { ...out, marks: out.marks.map((mark) => ({ ...mark, x: mark.x + x0, y: mark.y + y0 })) };
  },
};
