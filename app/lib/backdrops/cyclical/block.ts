import type { Engine, EngineEnv, Palette } from '../engine';
import type { Values } from '../knobs';
import { fillCut, makeCut, metersOf, type CutMap } from './block-cut';
import { D } from './block-fields';
import { HALF_CUT } from './block-life';
import { clearStrips, growSheet, layHoles, layRoom, laySheet, newRoom, newSheet, onWay, openWith, paintRoom, readDepth, seatAt, sheetLaid, makeReady, type Bears, type Chart, type DepthRead, type Look, type Room, type Sheet, type Things } from './block-room';
import type { Turn } from './block-slice';
import { blockStarter, startBlockHelper, type BlockHelper, type FromBlockThread } from './block-thread';
import { BLOCK, CUTS, type BlockSays } from './block-words';
import { forgetGo, goOf } from './click-go';
import { ease, RESCALE_FROM, SPREAD_TO, STILL_FROM } from './cycle';
import type { OmegaState } from './dive';
import { trueRails } from './drawing-out';
import { advance, H, W, type Cycle, type Detail, type HolePlaces, type RailState } from './rails';
import { speedNow } from './sandbox';
import { CYCLICAL_CLOCK, minutesOf, panesShown, sparkleOn, type CyclicalState } from './sim';
import { charted, fitBox, letGalaxyGo, SURVEY_ACTION, surveyEngine, surveying } from './survey';

/**
 * THE BLOCK, to turn (off unless the address asks for it, `block-words.ts`): WHOLE's chart as one cut through a block of
 * universe `W` by `H` by `D`. The cut turns about the long line across the screen, and can be made thicker until all of the block
 * is in it. The map's own galaxies are the map's as it runs; the others come from a helper thread (`block-thread.ts`).
 *
 * It lies over `survey.ts`'s engine as that lies over `dive.ts`'s. With the switch off every call goes straight through.
 *
 * - ON THE FIRST CUT, at rest, the picture is WHOLE's own.
 * - WHILE IT TURNS it is the room (`block-room.ts`): the cut, and the block going on behind it and before it.
 * - AT REST ON ANOTHER CUT, what lies on that cut is made into a map of its own (`block-cut.ts`) and put in the universe's place
 *   (`takeCut`): WHOLE draws it, names what is pointed at, goes into what is clicked. The room stays behind it, faint. Turned
 *   again, or taken home, the universe is put back first (`giveBack`), so nothing of the first cut ever changes.
 * - DEPTH COMES BY ITSELF, as much as the picture bears (`readDepth`): a gentle amount at rest, more while it turns, less where it is crowded. The map, or the cut
 *   that is one, stays as it is and in the hand; what is let in comes up under it, where it has nothing (the sheet), slowly. WHAT IS LIT STAYS WHERE IT IS, IN ITS
 *   OWN COLOUR.
 *
 * LETTING GO CHANGES NOTHING (`REST`; Luke, 2026-12-24, of the turning: "it does still need a lot of work to make sense"). Turning and resting are one picture:
 * the room, in the light and with the depth it had under the hand. The cut is still made into a map (`takeCut`), for it answers what is pointed at and clicked,
 * but it is not drawn: only when somebody goes in from it does the room give way to it.
 *
 * NOTHING HOPS WITH ALL THE OTHERS (Luke saw at once, 2026-12-24, that dots popped). The helper is asked where each thing is and where it will be when it is
 * asked again; in between each goes its way (`onWay`), and the next answer (`coming`) begins where the last one ended.
 *
 * A place on the cut: `x` across, `v` along the cut (down the screen), `w` off it. Turned by `a` about a middle (y, z):
 * v = dy cos a + dz sin a, w = dz cos a - dy sin a. The block goes round on every side. A galaxy shows while its w is within its own
 * reach (`block-life.ts`), and farther by as much as the cut is thicker than one.
 */

/**
 * `turn`: degrees a second. `soft`: the share of the way to its speed
 * each step. `leave`: steps from the map's own picture to the points. `back`: degrees a second on the way home.
 * `every`: how often places are asked for (ms), and so how long the way is that each thing is told; in a short cycle more often, for no way may be longer than `share` of the
 * cycle (what falls into its hole falls for 0.012 of it, and not straight), but never more often than each `least` ms; `early`: the share of it that is over when the next is asked for. `wait`: how long a helper is waited for before it is given up
 * (ms). `rest`: steps at rest before the cut is asked for. `fresh`: how much of the
 * cycle goes by before it is asked for again. `moves`: how fast the room's light comes up and goes as it starts and stops.
 */
export const TURN = { turn: 18, grow: 0.42, soft: 0.12, leave: 24, back: 36, every: 8000, least: 2000, share: 0.0066, early: 0.25, wait: 15_000, still: 15, rest: 8, fresh: 0.0006, moves: 0.05 };
/** How the depth goes to its measure: `slow`, seconds to go most of the way; `quick`, the most in a second (both on the logarithm); it sets out when it is `off` by so much, and not for less: so it does not breathe. `up`, `down`: seconds until the turning counts wholly, and until it is forgotten. */
export const DEPTH = { slow: 1.6, quick: 0.55, off: 0.1, there: 0.002, up: 1.2, down: 5 };
/** The next answer is made ready in so many pictures. */
const WARM = 48;
/** Whether a turned block stays the room when the hand lets go; false: it folds into the cut, drawn as a map, with the room faint behind it. */
export const REST = { room: true };
/** The shares of the block's galaxies each DETAIL shows. */
const SHARE: Record<Detail, number> = { high: 1, medium: 0.5, low: 0.25 };

type Middle = { x: number; y: number; z: number };
/** A turn that runs by itself: home, or back to where the cut was left. */
type Way = { at: number; steps: number; angle: [number, number]; middle: [Middle, Middle] | null };
type Places = Extract<FromBlockThread, { type: 'places' }>;
type Sliced = Extract<FromBlockThread, { type: 'slice' }>;
type Universe = { cycle: Cycle & HolePlaces; rails: RailState };
/** A cut in the universe's place: the universe as it was (kept running), the cut as a map, whether somebody has gone in from it, whether it is on its way out. */
type Taken = { first: Universe; map: CutMap; entered: boolean; leaving: boolean; fresh: number };

/** A painted room, what it was painted for, and how many pictures ago. */
type Painting = { room: Room; of: string };

export type Block = {
  /** Degrees turned, and how fast (a second); how many cuts are let in, whether that is on its way to its measure, the measure as last read in the picture, and how much the turning counts (0 to 1). */
  angle: number;
  spin: number;
  cuts: number;
  growing: boolean;
  bears: Bears | null;
  stirred: number;
  /** What is held down. */
  turn: -1 | 0 | 1;
  middle: Middle;
  way: Way | null;
  /** 0: WHOLE's own picture; 1: the points. */
  off: number;
  still: BlockSays['still'];
  rings: boolean;
  /** Where the cut was when WHOLE was left. */
  kept: { angle: number; middle: Middle } | null;
  was: boolean;
  drag: { x: number; y: number; vx: number; vy: number } | null;
  glide: { vx: number; vy: number } | null;
  helper: BlockHelper | null;
  failed: boolean;
  /** Since when a helper has been waited for. */
  since: number;
  places: Places | null;
  askedAt: number;
  /** The next answer, till its moment has come. */
  coming: Places | null;
  /** How much of it is made ready. */
  warm: number;
  /** One cut as last heard, and the one in the universe's place. */
  sliced: Sliced | null;
  cut: Taken | null;
  /** The time it has turned up to (real ms): a machine that draws few pictures turns farther in each. */
  clock: number;
  /** Steps at rest; how much the room's light has come up with its moving (0 to 1); where the hand went down. */
  rested: number;
  /** Steps since the map under the room was last moved on. */
  unseen: number;
  moving: number;
  pressed: { x: number; y: number } | null;
  /** The room as last painted; and the sheet that lies under a cut that is a map, with what it is of. */
  room: Painting;
  sheet: Sheet;
  sheetOf: string;
  sheetAt: Places | null;
  /** What the sheet in the making is of: the same from its first part to its last. */
  sheetIs: { things: Things; places: Places } | null;
  /** The sheet is new, and the picture not yet read by it (`readDepth`). */
  unread: boolean;
  /** ... or being read, a little a picture. */
  read: DepthRead | null;
  /** The words as last sent, and the marks they went with. */
  told: string;
  marks: object;
};
const BLOCKS = new WeakMap<OmegaState, Block>();
/** The words of the block run on this thread, for a page whose sky is one still picture. */
let said: BlockSays | null = null;
export const blockHere = (): BlockSays | null => said;
/** The helpers this thread has started: one for each sky with its block on. */
const helping = new Set<BlockHelper>();
/** Ends them, for a page whose sky ran here and is gone. */
export function endBlockHere(): void {
  for (const helper of helping) helper.end();
  helping.clear();
  said = null;
}
/** A sky's block, or nothing while its switch is off (the checks). */
export const blockOf = (state: OmegaState): Block | undefined => BLOCKS.get(state);

const near = (d: number, span: number): number => d - span * Math.round(d / span);
const fold = (v: number, span: number): number => v - span * Math.floor(v / span);

/** The part of the cycle in which the cut can be turned: the web has spread, and it is not yet POINT B. */
export const turnable = (f: number): boolean => f >= SPREAD_TO && f < STILL_FROM;
/** On the first cut, whatever is let in: neither turned nor moved off it. The map is live, and in the hand. */
const flat = (b: Block): boolean => b.angle === 0 && Math.abs(b.middle.z) < 1e-9;

const newBlock = (): Block => ({
  angle: 0, spin: 0, cuts: 1, growing: false, bears: null, stirred: 0, turn: 0, middle: { x: W / 2, y: H / 2, z: 0 }, way: null, off: 0, still: 'screen', rings: true,
  kept: null, was: false, drag: null, glide: null, helper: null, failed: false, since: Infinity, places: null, askedAt: -Infinity, coming: null, warm: 0, sliced: null, cut: null, clock: -Infinity, rested: 0, unseen: 0, moving: 0, pressed: null, room: { room: newRoom(), of: '' }, sheet: newSheet(), sheetOf: '', sheetAt: null, sheetIs: null, unread: false, read: null, told: '', marks: { mode: 'smart', now: 0, rate: 1, marks: [] },
});

/** A sky's helper ended, and its block let go. */
function endHelper(b: Block): void {
  if (b.helper === null) return;
  b.helper.end();
  helping.delete(b.helper);
  b.helper = null;
}

/** The answer for these galaxies, or null while there is none. */
function placesOf(b: Block, cosmos: CyclicalState): Places | null {
  const { places } = b;
  return places !== null && places.n === cosmos.n && places.u === cosmos.u ? places : null;
}

/** The helper, started if there is none; null while it can't be, or once it has failed. */
function helperFor(b: Block): BlockHelper | null {
  if (b.failed) return null;
  // (Ended for a sky that came after: started again, now that this one runs.)
  if (b.helper?.ended() === true) b.helper = null;
  if (b.helper === null && !blockStarter()) {
    const real = CYCLICAL_CLOCK.now();
    b.since = Math.min(b.since, real);
    b.failed = real - b.since > TURN.wait;
    return null;
  }
  if (b.helper === null) {
    b.helper = startBlockHelper((reply) => {
      if (reply.type === 'places') {
        const { places: have } = b;
        // (It begins where the last one ends: then it waits till that is over.)
        if (have !== null && reply.f === have.to && reply.to > reply.f && reply.n === have.n && reply.u === have.u && reply.share === have.share) Object.assign(b, { coming: reply, warm: 0 });
        else Object.assign(b, { places: reply, coming: null });
      }
      else if (reply.type === 'slice') b.sliced = reply;
      else {
        b.failed = true;
        endHelper(b);
      }
    });
    if (b.helper !== null) helping.add(b.helper);
    else b.failed = true;
  }
  return b.helper;
}

/** How much of the cycle goes by from one answer to the next. */
const spanOf = ({ minutes, root }: CyclicalState, real: number): number => {
  const cycle = minutes * 60_000;
  return Math.min(0.02, Math.max(TURN.least / cycle, Math.min(TURN.every / cycle, TURN.share)) * Math.max(1, Math.abs(speedNow(root.sandbox.clock, real))));
};
/** The next answer, once its moment has come. */
function comeTo(b: Block, f: number): void {
  if (b.coming === null || f < b.coming.f) return;
  Object.assign(b, { places: b.coming, coming: null });
}

/** Asks the helper where everything is now, if it is free and it is time. */
function ask(b: Block, cosmos: CyclicalState, force = false): void {
  const helper = helperFor(b);
  if (helper === null || helper.busy()) return;
  const real = CYCLICAL_CLOCK.now();
  const { f } = cosmos.rails;
  const share = SHARE[cosmos.detail];
  const have = placesOf(b, cosmos);
  const span = spanOf(cosmos, real);
  const next = have !== null && have.share === share && have.to > have.f && f >= have.f - span && f <= have.to + (have.to - have.f) / 2;
  if (!force && next && (b.coming !== null || f < have.f + (have.to - have.f) * TURN.early)) return;
  // (Nothing known of now, or what is known is of another moment: from now on. No more than one such asking in a tenth of the time, or a leap of the clock would have it ask for ever.)
  if (!force && !next && have !== null && have.share === share && Math.abs(real - b.askedAt) < TURN.least / 10) return;
  b.askedAt = real;
  const from = next && !force ? have.to : f;
  helper.ask({ u: cosmos.u, n: cosmos.n, spread: cosmos.spread, f: from, to: from + span, share });
}

const turnOf = (b: Block): Turn => ({ a: (b.angle * Math.PI) / 180, y: b.middle.y, z: b.middle.z });
const sameTurn = (a: Turn, b: Turn): boolean => a.a === b.a && a.y === b.y && a.z === b.z;
/** The cut as heard, if it is this one of this universe. */
function slicedOf(b: Block, cosmos: CyclicalState): Sliced | null {
  const { sliced } = b;
  return sliced !== null && sliced.n === cosmos.n && sliced.u === cosmos.u && sliced.share === SHARE[cosmos.detail] && sameTurn(sliced.slice.turn, turnOf(b)) ? sliced : null;
}
/** Asks for all that lies on the cut as it is now. */
function askSlice(b: Block, cosmos: CyclicalState): void {
  const helper = helperFor(b);
  if (helper === null || helper.busy()) return;
  helper.ask({ u: cosmos.u, n: cosmos.n, spread: cosmos.spread, f: cosmos.rails.f, to: cosmos.rails.f + spanOf(cosmos, CYCLICAL_CLOCK.now()), share: SHARE[cosmos.detail], turn: turnOf(b) });
}

/** The cut put in the universe's place: from here on WHOLE, the web and a galaxy's sky are of what lies on it. */
function takeCut(b: Block, cosmos: CyclicalState, sliced: Sliced): void {
  // (THE DRAWING OUT: a cut is made from where things truly stand; WHOLE draws it out as it does the map.)
  const first: Universe = { cycle: cosmos.cycle, rails: trueRails(cosmos.rails) };
  const map = makeCut(first, sliced.slice);
  b.cut = { first, map, entered: false, leaving: false, fresh: sliced.f };
  Object.assign(cosmos, { cycle: map.cycle, rails: map.rails, gooCell: new Int32Array(map.cycle.goo.n) });
  settleOn(b, cosmos);
}
/** The camera on the middle of the cut, and nothing of the old picture picked. */
function settleOn(b: Block, cosmos: CyclicalState): void {
  const { root } = cosmos;
  root.cam = { ...root.cam, x: b.middle.x, y: b.cut === null ? b.middle.y : H / 2 };
  root.camTo = { ...root.cam };
  root.roamed = true;
}
/** The universe's own put back, moved on to now. */
function giveBack(b: Block, state: OmegaState, values: Values, env: EngineEnv): void {
  if (b.cut === null) return;
  const { cosmos } = state;
  const { first, map } = b.cut;
  // (In a galaxy that is not the map's: out of it first, for on the map its number is another's.)
  if (state.rung !== 'cosmos' && state.dot >= 0 && map.cells[state.dot] >= 0) letGalaxyGo(state, values, env);
  b.cut = null;
  if (cosmos.cycle !== map.cycle) return;
  advance(first.cycle, first.rails, cosmos.rails.f);
  Object.assign(cosmos, { cycle: first.cycle, rails: first.rails, gooCell: new Int32Array(first.cycle.goo.n) });
  forgetGo(cosmos.root);
  cosmos.root.aim = null;
}

/** From POINT B on the next cycle's block is made, in the dark, so it is there when the web has spread. */
function askNext(b: Block, cosmos: CyclicalState): void {
  if (b.places !== null && b.places.n === cosmos.n + 1 && b.places.u === cosmos.u) return;
  const helper = helperFor(b);
  if (helper === null || helper.busy()) return;
  helper.ask({ u: cosmos.u, n: cosmos.n + 1, spread: cosmos.spread, f: SPREAD_TO, share: SHARE[cosmos.detail] });
}

/** Turned by `by` degrees: what stays where it is is the screen's middle, or the universe's. */
function turnBy(b: Block, by: number): void {
  b.angle += by;
  if (b.still === 'screen') return;
  const a = (by * Math.PI) / 180;
  const y = near(b.middle.y - H / 2, H);
  const z = near(b.middle.z, D);
  b.middle = { x: b.middle.x, y: fold(H / 2 + y * Math.cos(a) - z * Math.sin(a), H), z: near(y * Math.sin(a) + z * Math.cos(a), D) };
}

/** Slid by so many cells: along the cut, at whatever angle it is. */
function slide(b: Block, dx: number, dy: number, cells: number): void {
  const a = (b.angle * Math.PI) / 180;
  const v = dy / cells;
  b.middle = { x: fold(b.middle.x - dx / cells, W), y: fold(b.middle.y - v * Math.cos(a), H), z: near(b.middle.z - v * Math.sin(a), D) };
}

const stepsOf = (angle: number): number => Math.round(60 * (0.7 + Math.abs(angle) / TURN.back));

/** Back to the first cut, the nearer way round. */
function goHome(b: Block): void {
  const to = b.angle > 180 ? 360 : b.angle < -180 ? -360 : 0;
  Object.assign(b, { turn: 0, spin: 0, glide: null });
  b.way = { at: 0, steps: stepsOf(to - b.angle), angle: [b.angle, to], middle: null };
}

/** At the first cut, at once. */
function land(b: Block): void {
  Object.assign(b, { angle: 0, spin: 0, way: null, glide: null, drag: null });
  b.middle = { ...b.middle, z: 0 };
}

/**
 * How long this step is, in seconds: a sixtieth, and what the machine is behind the clock, up to `BEHIND.most`: a busy one that draws a picture a second turns as far in it as another in sixty.
 * After a stop, or a jump, (`BEHIND.stop`) nothing.
 */
const BEHIND = { most: 1, stop: 3 };
function stepOf(b: Block): number {
  const now = CYCLICAL_CLOCK.now();
  const even = 1 / 60;
  const behind = (now - b.clock) / 1000 - even;
  if (!(Math.abs(behind) < BEHIND.stop)) {
    b.clock = now;
    return even;
  }
  const dt = even + (behind > 0.02 ? Math.min(BEHIND.most, behind) : 0);
  b.clock += dt * 1000;
  return dt;
}

/** One step along a way. */
function along(b: Block, way: Way, dt = 1 / 60): void {
  const from = ease(way.at / way.steps);
  way.at = Math.min(way.steps, way.at + dt * 60);
  const to = ease(way.at / way.steps);
  const angle = way.angle[0] + (way.angle[1] - way.angle[0]) * to;
  if (way.middle === null) {
    turnBy(b, angle - b.angle);
    b.middle = { ...b.middle, z: to >= 1 ? 0 : (b.middle.z * (1 - to)) / Math.max(1e-9, 1 - from) };
    if (to >= 1) land(b);
    return;
  }
  b.angle = angle;
  const [a, z] = way.middle;
  b.middle = { x: fold(a.x + near(z.x - a.x, W) * to, W), y: fold(a.y + near(z.y - a.y, H) * to, H), z: near(a.z + near(z.z - a.z, D) * to, D) };
  if (to >= 1) b.way = null;
}

/** How many cuts are to be let in now: as the picture bears at rest, and more by how much it has been turned of late. `may`: there is a block to let in. */
function aimOf(b: Block, may: boolean): number {
  if (!may || b.bears === null) return 1;
  return Math.min(CUTS, 1 + (b.bears.rest + (b.bears.turn - b.bears.rest) * ease(b.stirred)) / HALF_CUT);
}
/** The depth a step nearer to its measure, slowly. */
function grow(b: Block, dt: number, may: boolean): void {
  // (In the room there is as much depth at rest as in the turn.)
  const stirs = REST.room ? !flat(b) : Math.abs(b.spin) > 0.5;
  b.stirred = Math.min(1, Math.max(0, b.stirred + (stirs ? dt / DEPTH.up : -dt / DEPTH.down)));
  // (The turn over, it only sinks to its rest, whatever is read of the picture meanwhile.)
  const sinks = b.stirred > 0 && !stirs;
  const aim = sinks ? Math.min(b.cuts, aimOf(b, may)) : aimOf(b, may);
  const away = Math.log(aim / b.cuts);
  if (Math.abs(away) > DEPTH.off) b.growing = true;
  if (!b.growing) return;
  b.cuts *= Math.exp(Math.min(DEPTH.quick, Math.max(-DEPTH.quick, away / DEPTH.slow)) * dt);
  if (Math.abs(Math.log(aim / b.cuts)) > DEPTH.there) return;
  b.cuts = aim;
  b.growing = false;
}

/** What is held down, and the hand. */
function steer(b: Block, env: EngineEnv, dt: number, cells: number): void {
  if (b.turn !== 0) b.way = null;
  grow(b, dt, true);
  // (Its speed is taken up by time as well: by steps, a slow machine was seconds about it.)
  b.spin += (b.turn * TURN.turn - b.spin) * (1 - (1 - TURN.soft) ** (dt * 60));
  if (b.turn === 0 && Math.abs(b.spin) < 0.05) b.spin = 0;
  if (b.way !== null) along(b, b.way, dt);
  else {
    if (b.spin !== 0) turnBy(b, b.spin * dt);
    if (Math.abs(b.angle) >= 360) b.angle -= 360 * Math.sign(b.angle);
  }
  if (flat(b)) {
    b.drag = b.glide = null;
    return;
  }
  const p = env.pointer;
  if (p !== null && p.down) {
    if (b.drag === null) b.drag = { x: p.x, y: p.y, vx: 0, vy: 0 };
    else {
      const [dx, dy] = [p.x - b.drag.x, p.y - b.drag.y];
      b.drag = { x: p.x, y: p.y, vx: b.drag.vx + (dx - b.drag.vx) * 0.35, vy: b.drag.vy + (dy - b.drag.vy) * 0.35 };
      if (dx !== 0 || dy !== 0) slide(b, dx, dy, cells);
    }
    b.glide = null;
    return;
  }
  if (b.drag !== null) b.glide = { vx: b.drag.vx, vy: b.drag.vy };
  b.drag = null;
  if (b.glide === null) return;
  slide(b, b.glide.vx, b.glide.vy, cells);
  b.glide = { vx: b.glide.vx * 0.9, vy: b.glide.vy * 0.9 };
  if (Math.hypot(b.glide.vx, b.glide.vy) < 0.05) b.glide = null;
}

/** Where the whole universe lies on the window (`fitBox` alone says), and how many cells a unit of it is. */
function chartOf(env: EngineEnv): { x0: number; y0: number; bw: number; bh: number; cells: number } {
  const box = fitBox(env.w, env.h, env.solids);
  return { ...box, cells: Math.max(box.bw / W, box.bh / H) };
}

/**
 * On a cut that is a map, a place beside the chart: above and below it is the block going on (`layRoom`), not the chart going round, so the
 * chart's own hand would mean another galaxy. Nothing is clicked or named there, and a roll goes in at the middle.
 */
function beside(b: Block, state: OmegaState, env: EngineEnv, x: number, y: number): boolean {
  if (b.cut === null || !charted(state)) return false;
  const { x0, y0, bw, bh } = chartOf(env);
  return x < x0 || x >= x0 + bw || y < y0 || y >= y0 + bh;
}
const inChart = (b: Block, state: OmegaState, env: EngineEnv): EngineEnv => (env.pointer !== null && beside(b, state, env, env.pointer.x, env.pointer.y) ? { ...env, pointer: null, trail: undefined } : env);

/** Whether anything turns or slides it, or is about to. (Not letting more in, nor all of that going out again on the first cut: nothing moves then.) */
const moved = (b: Block): boolean => b.spin !== 0 || (b.way !== null && !flat(b)) || (b.way !== null && (b.way.angle[1] !== b.angle || b.way.middle !== null)) || b.drag !== null || b.glide !== null || b.turn !== 0;

/** A step with a cut in the universe's place, or nothing done (false). */
function stepCut(state: OmegaState, b: Block, values: Values, env: EngineEnv, chart: boolean): boolean {
  const { cosmos } = state;
  if (b.cut === null) return false;
  if (cosmos.cycle !== b.cut.map.cycle) {
    // (Another cycle, or another DETAIL: the sky has made the universe anew.)
    b.cut = null;
    return false;
  }
  const { cut } = b;
  const { f } = cosmos.rails;
  const { first } = cut;
  if (Math.abs(first.rails.f - f) > 2e-5 || first.rails.f < 0) advance(first.cycle, first.rails, f);
  if (!chart) {
    // (Gone in from it: the room gives way to the cut's own picture.)
    b.off = Math.max(0, b.off - 1 / TURN.leave);
    if (!surveying(state)) cut.entered = true;
    if (!turnable(f) && state.rung === 'cosmos' && !surveying(state)) {
      giveBack(b, state, values, env);
      land(b);
      b.was = false;
      return false;
    }
    surveyEngine.step(state, values, env);
    metersOf(cut.map, first);
    return true;
  }
  if (!cut.leaving) {
    // The hand: a click is the map's; pulled, the cut is slid along the block.
    const p = env.pointer;
    if (p === null || !p.down) b.pressed = null;
    else b.pressed ??= { x: p.x, y: p.y };
    const pulled = b.pressed !== null && p !== null && Math.hypot(p.x - b.pressed.x, p.y - b.pressed.y) > 2;
    if (pulled) b.drag = { x: (b.pressed as { x: number }).x, y: (b.pressed as { y: number }).y, vx: 0, vy: 0 };
    if (!turnable(f) && b.way === null) goHome(b);
    if (moved(b)) {
      cut.leaving = true;
      cosmos.root.drag = null;
      cosmos.root.glide = null;
      forgetGo(cosmos.root);
      settleOn(b, cosmos);
    }
  }
  if (cut.leaving) return false;
  const dt = stepOf(b);
  grow(b, dt, turnable(f));
  const go = goOf(cosmos.root);
  const stays = REST.room && env.still !== true && turnable(f) && !go.gliding && !go.inward;
  b.off = Math.min(1, Math.max(0, b.off + ((stays ? 60 : -60) * dt) / TURN.leave));
  b.moving = Math.min(1, Math.max(0, b.moving + (stays ? TURN.moves : -TURN.moves)));
  if (b.off > 0 && !REST.room) {
    settleOn(b, cosmos);
    surveyEngine.step(state, values, { ...env, pointer: null, trail: undefined });
  } else {
    const heard = slicedOf(b, cosmos);
    if (!go.gliding && !go.inward) {
      if (heard !== null && heard.f !== cut.fresh) {
        cut.fresh = heard.f;
        fillCut(cut.map, first, heard.slice);
      } else if (Math.abs(f - cut.fresh) > spanOf(cosmos, CYCLICAL_CLOCK.now())) askSlice(b, cosmos);
    }
    surveyEngine.step(state, values, inChart(b, state, env));
  }
  metersOf(cut.map, first);
  return true;
}

function step(state: OmegaState, values: Values, env: EngineEnv): void {
  const b = BLOCKS.get(state);
  if (b === undefined) return surveyEngine.step(state, values, env);
  const { cosmos } = state;
  const chart = charted(state);
  const { f } = cosmos.rails;
  comeTo(b, f);
  if (panesShown(cosmos) === 1 && turnable(f)) ask(b, cosmos);
  else if (panesShown(cosmos) === 1 && f >= STILL_FROM) askNext(b, cosmos);
  if (stepCut(state, b, values, env, chart)) return;
  if (!chart) {
    // Off WHOLE: where the cut was is kept, and its picture gives way to WHOLE's own.
    if (b.was && !flat(b)) b.kept = { angle: b.angle, middle: b.middle };
    b.was = false;
    b.off = Math.max(0, b.off - 1 / TURN.leave);
    if (b.off === 0) land(b);
    return surveyEngine.step(state, values, env);
  }
  const { root } = cosmos;
  const ready = placesOf(b, cosmos) !== null;
  if (!b.was) {
    b.was = true;
    land(b);
    b.off = 0;
    b.middle = { x: root.cam.x, y: root.cam.y, z: 0 };
  }
  if (b.kept !== null && ready && turnable(f)) {
    b.way = { at: 0, steps: stepsOf(b.kept.angle), angle: [0, b.kept.angle], middle: [b.middle, b.kept.middle] };
    b.kept = null;
  }
  if (f < SPREAD_TO || f >= RESCALE_FROM) {
    // The universe is drawn small, or about to be: only the map's own picture.
    giveBack(b, state, values, env);
    land(b);
    Object.assign(b, { off: 0, cuts: 1, growing: false, bears: null });
  } else if (!flat(b) && b.way === null && (!turnable(f) || !ready)) goHome(b);
  const dt = stepOf(b);
  if (turnable(f) && ready) steer(b, env, dt, chartOf(env).cells);
  else {
    if (b.way !== null) along(b, b.way, dt);
    grow(b, dt, false);
  }
  const away = !flat(b);
  const going = moved(b);
  b.moving = Math.min(1, Math.max(0, b.moving + (going || (REST.room && away) ? TURN.moves : -TURN.moves)));
  b.rested = away && !going ? b.rested + 1 : 0;
  b.off = Math.min(1, Math.max(0, b.off + ((away || b.cut !== null ? 60 : -60) * dt) / TURN.leave));
  // (The old picture has gone under the room: the universe is put back.)
  if (b.cut !== null && b.off >= 1) giveBack(b, state, values, env);
  if (!away && b.off === 0) {
    surveyEngine.step(state, values, env);
    if (charted(state)) b.middle = { x: state.cosmos.root.cam.x, y: state.cosmos.root.cam.y, z: 0 };
    return;
  }
  // (The map goes on under the points, at the same place, out of the hand's reach. While it turns none of it is seen: every third step will do.)
  settleOn(b, cosmos);
  b.unseen = going && b.off >= 1 ? (b.unseen + 1) % 3 : 0;
  if (b.unseen !== 0) return;
  surveyEngine.step(state, values, { ...env, pointer: null, trail: undefined });
  if (b.cut === null && away && env.still !== true && b.off >= 1 && turnable(f) && b.rested >= TURN.rest) {
    const heard = slicedOf(b, cosmos);
    if (heard !== null && Math.abs(heard.f - f) < TURN.fresh * 6) takeCut(b, cosmos, heard);
    else askSlice(b, cosmos);
  }
}

/* ------------------------------------------------------------------ the picture */

/** How thick so many cuts are, from their middle to their face: twelve are as deep as the block. */
export const halfOf = (cuts: number): number => HALF_CUT * cuts;

/** The room as it is to be painted now: `only` what is off the cut, or all of it. */
function lookOf(b: Block, only: boolean, at: number): Look {
  const { a, y, z } = turnOf(b);
  return { a, x: b.middle.x, y, z, thicker: halfOf(b.cuts) - HALF_CUT, open: openWith(b.angle, b.cuts, b.middle.z), moving: b.moving, rings: b.rings, only, at };
}
/** What the room is of: the universe's own, even while a cut stands in its place. */
function thingsOf(b: Block, cosmos: CyclicalState): Things {
  const places = placesOf(b, cosmos);
  return { cosmos: b.cut === null ? cosmos : { ...cosmos, ...b.cut.first }, places: places?.places ?? null, order: places?.order ?? null, dust: places?.dust ?? null, spacing: places?.spacing ?? 0, f: places?.f ?? 0, to: places?.to ?? 0 };
}

/** The room painted, if what it is of has changed: at rest too each thing goes its way. */
function painted(b: Block, into: Painting, things: Things, look: Look, palette: Palette, env: EngineEnv): Room {
  const now = `${JSON.stringify(look)} ${things.cosmos.rails.f} ${b.places?.id} ${env.w} ${env.h} ${chartOf(env).bh} ${env.ground} ${things.cosmos.n} ${palette['moon-ink']}`;
  if (now !== into.of) {
    into.of = now;
    // (The map's own dwarfs glitter by a moment that is told when the map is drawn; now it is not.)
    if (b.off >= 1) sparkleOn(things.cosmos, env);
    paintRoom(into.room, things, look, chartOf(env), palette, env);
  }
  return into.room;
}

/**
 * What lies under the map, or under a cut that is one: the block off the cut, faint behind it and before it, and up to its light as more is let in.
 * The same while the points come and go. The sheet for it is made anew each time the helper has answered, a part a picture; at once for another place or angle.
 */
function under(state: OmegaState, b: Block, chart: Chart, pixels: Uint32Array, palette: Palette, env: EngineEnv): void {
  const { cosmos } = state;
  // (The first cut shows none of it until more is let in; then as little as is let in of it.)
  const first = b.cut === null;
  const turn = b.cut === null ? { a: 0, y: cosmos.root.cam.y, z: 0 } : b.cut.map.slice.turn;
  const things = thingsOf(b, cosmos);
  const thicker = halfOf(b.cuts) - HALF_CUT;
  const { f } = cosmos.rails;
  const look: Look = { ...lookOf(b, true, onWay(f, things.f, things.to)), ...turn, x: cosmos.root.cam.x, thicker, open: openWith((turn.a * 180) / Math.PI, b.cuts, turn.z), moving: 0 };
  // (The first cut may be slid: all that is let in is kept, and laid for each place.)
  const of = `${first ? 'first' : `${turn.a} ${turn.y} ${turn.z} ${look.x}`} ${env.w} ${env.h} ${chart.x0} ${chart.y0} ${chart.bw} ${chart.bh} ${env.ground} ${cosmos.n} ${cosmos.u} ${palette['moon-ink']}`;
  // (Until anything of it shows it is made in parts, and nobody waits for it.)
  const shows = !first || b.cuts > 1 || env.still === true;
  if (of !== b.sheetOf) {
    b.sheetOf = of;
    Object.assign(b.sheet, { part: 0, ready: false });
    b.read = null;
  }
  const seat = seatAt(cosmos, look.x, look.y, chart);
  // (Made for the end of each answer's way, while the last one still goes over: all else about it is the same as before. For another place or angle at once, for now,
  // and then for the end of that way.)
  const { places } = b;
  if (places !== null && (!b.sheet.ready || b.sheetAt !== places)) {
    const whole = shows && !b.sheet.ready;
    if (whole || b.sheet.part === 0 || b.sheetIs === null) b.sheetIs = { things, places };
    if (growSheet(b.sheet, b.sheetIs.things, look, chart, palette, env, whole, first)) {
      b.sheetAt = whole && !first ? null : b.sheetIs.places;
      b.unread = true;
    }
  }
  // (The holes off a turned cut first, however much is let in, so that nothing coming up shines through them. On the map there are only its own.)
  if (!first) {
    clearStrips(chart, pixels, env);
    layHoles(things, { ...look, thicker: 0 }, chart, pixels, env);
  }
  const most = halfOf(CUTS) - HALF_CUT;
  if (env.still === true && b.unread && b.sheet.ready) {
    // (With motion off there is one picture: laid once to be read, and then as it is to be.)
    laySheet(b.sheet, seat, 0, 0, pixels, env, chart, !first, f);
    b.bears = readDepth(null, b.sheet, pixels, env, most, true).bears;
    b.unread = false;
    b.cuts = aimOf(b, turnable(cosmos.rails.f));
    laySheet(b.sheet, seat, halfOf(b.cuts) - HALF_CUT, openWith((turn.a * 180) / Math.PI, b.cuts, turn.z), pixels, env, chart, !first, f);
    return;
  }
  // (How much the picture bears: read when the sheet is new, and wholly laid; not in a picture that has had enough to do.)
  if (!sheetLaid(b.sheet, first)) b.read = null;
  else if (b.unread && !b.sheet.busy) {
    b.read = readDepth(b.read, b.sheet, pixels, env, most, false);
    if (b.read.bears !== null) Object.assign(b, { bears: b.read.bears, unread: false, read: null });
  }
  laySheet(b.sheet, seat, thicker, look.open, pixels, env, chart, !first, f);
}

function render(state: OmegaState, values: Values, pixels: Uint32Array, palette: Palette, env: EngineEnv): void {
  const b = BLOCKS.get(state);
  if (b === undefined) return surveyEngine.render(state, values, pixels, palette, env);
  const part = ease(b.off);
  if (part < 1) surveyEngine.render(state, values, pixels, palette, env);
  // (DETAIL AUTO times WHOLE's own pictures: none was drawn.)
  else state.cosmos.root.frameFrom = -1;
  const chart = chartOf(env);
  if (part < 1 && charted(state)) under(state, b, chart, pixels, palette, env);
  if (part <= 0) return;
  // (While it turns: the next answer made ready beforehand, a little a picture.)
  if (b.coming !== null && b.warm < WARM) {
    makeReady(b.coming.places, b.coming.order, b.coming.dust, state.cosmos, palette, env, b.warm, WARM);
    b.warm += 1;
  }
  const things = thingsOf(b, state.cosmos);
  const look = lookOf(b, false, onWay(state.cosmos.rails.f, things.f, things.to));
  layRoom(painted(b, b.room, things, look, palette, env), pixels, env, part);
  if (part >= 0.5) layHoles(things, look, chart, pixels, env);
}

/* ------------------------------------------------------------------ the keys and the words */

/** With motion off: one step of the turn, at once. */
function stillStep(b: Block, name: string): void {
  if (name === BLOCK.turn || name === BLOCK.turnBack) turnBy(b, name === BLOCK.turn ? TURN.still : -TURN.still);
  if (Math.abs(b.angle) >= 360) b.angle = 0;
  b.off = flat(b) ? 0 : 1;
  b.was = true;
}

function act(state: OmegaState, b: Block, name: string, values: Values, env: EngineEnv): void {
  const { cosmos } = state;
  const show = (): void => {
    if (!surveying(state) && panesShown(cosmos) === 1) surveyEngine.action?.(state, SURVEY_ACTION, values, env);
  };
  if (name === BLOCK.still) b.still = b.still === 'screen' ? 'universe' : 'screen';
  else if (name === BLOCK.rings) b.rings = !b.rings;
  else if (name === BLOCK.turnStop) b.turn = 0;
  else if (name === BLOCK.map) {
    b.kept = null;
    if (b.cut !== null) show();
    if (env.still === true) {
      land(b);
      b.off = 0;
    } else if (!flat(b)) goHome(b);
  } else if (name === BLOCK.turn || name === BLOCK.turnBack) {
    show();
    if (env.still === true) {
      if (placesOf(b, cosmos) !== null && turnable(cosmos.rails.f)) stillStep(b, name);
    } else b.turn = name === BLOCK.turn ? 1 : -1;
  }
  if (env.still === true) {
    // (Nothing else moves its time on while it waits to turn.)
    if (name === BLOCK.look) step(state, values, env);
    if (turnable(cosmos.rails.f)) ask(b, cosmos);
    said = saysOf(state, b);
  }
}

const OURS: ReadonlySet<string> = new Set(Object.values(BLOCK));
/** What the first cut alone takes: rolled in or out while turned, nothing happens. */
const ROLLS: ReadonlySet<string> = new Set(['wheel-in', 'wheel-out', 'zoom-in', 'zoom-out']);
const ARROWS: Readonly<Record<string, readonly [number, number]>> = { left: [1, 0], right: [-1, 0], up: [0, 1], down: [0, -1] };

function action(state: OmegaState, name: string, values: Values, env: EngineEnv): void {
  let b = BLOCKS.get(state);
  if (name === BLOCK.on) {
    if (b === undefined) {
      // (A sky made anew on this thread: the one before it is gone, or resting.)
      endBlockHere();
      b = newBlock();
      BLOCKS.set(state, b);
      if (!surveying(state)) surveyEngine.action?.(state, SURVEY_ACTION, values, env);
      if (env.still === true) act(state, b, BLOCK.look, values, env);
    }
    return;
  }
  if (b === undefined) return OURS.has(name) ? undefined : surveyEngine.action?.(state, name, values, env);
  if (name === BLOCK.off) {
    giveBack(b, state, values, env);
    endHelper(b);
    BLOCKS.delete(state);
    said = null;
    if (surveying(state)) surveyEngine.action?.(state, SURVEY_ACTION, values, env);
    return;
  }
  if (OURS.has(name)) return act(state, b, name, values, env);
  if (charted(state) && !flat(b)) {
    if (name === 'wide') return act(state, b, BLOCK.map, values, env);
    // (On a cut that is a map, a roll goes in as on any map.)
    if (ROLLS.has(name)) return b.cut !== null && !b.cut.leaving && (b.off <= 0 || REST.room) ? surveyEngine.action?.(state, name, values, inChart(b, state, env)) : undefined;
    const arrow = ARROWS[name];
    if (arrow !== undefined) {
      b.glide = { vx: arrow[0] * env.w * 0.012, vy: arrow[1] * env.w * 0.012 };
      return;
    }
  }
  // (W, back to where you were before the whole universe came up: that is on the map.)
  if (name === SURVEY_ACTION && b.cut !== null && !b.cut.entered && surveying(state)) giveBack(b, state, values, env);
  surveyEngine.action?.(state, name, values, env);
  if (env.still === true) {
    if (name === SURVEY_ACTION) b.off = charted(state) && !flat(b) ? 1 : 0;
    said = saysOf(state, b);
  }
}

function saysOf(state: OmegaState, b: Block): BlockSays {
  const { cosmos } = state;
  const { f } = cosmos.rails;
  const can = turnable(f);
  const view = panesShown(cosmos) !== 1 ? 'panes' : !surveying(state) ? 'away' : flat(b) ? 'map' : 'cut';
  const when = can || view !== 'map' ? null : f < SPREAD_TO ? 'opens' : 'ended';
  const until = (when === 'opens' ? SPREAD_TO : 1) - f;
  return {
    view,
    made: b.failed ? 'failed' : placesOf(b, cosmos) === null ? 'making' : 'yes',
    angle: Math.round(b.angle),
    can,
    when,
    // (The shared clock's; in SANDBOX the time is your own.)
    wait: when === null || cosmos.root.sandbox.on ? 0 : Math.ceil(until * minutesOf({ minutes: cosmos.minutes }) * 60),
    still: b.still,
    rings: b.rings,
  };
}

/** Whether nothing answers the pointer: the room is over what would. (At rest the cut lies under it and does.) */
const mute = (b: Block): boolean => b.off > 0 && !(REST.room && b.cut !== null && !b.cut.leaving);

/** WHOLE's engine, with the block over it. The page runs it once the block has been asked for (`block-door.ts`). */
export const blockEngine: Engine<OmegaState> = {
  ...surveyEngine,
  step,
  render,
  action,
  press: (state, x, y, values, env, move) => {
    const b = BLOCKS.get(state);
    if (b !== undefined && charted(state) && (mute(b) || beside(b, state, env, x, y))) return;
    surveyEngine.press?.(state, x, y, values, env, move);
  },
  probe: (state, x, y, values, env) => {
    const b = BLOCKS.get(state);
    return b !== undefined && (mute(b) || beside(b, state, env, x, y)) ? null : (surveyEngine.probe?.(state, x, y, values, env) ?? null);
  },
  marks: (state, values, env) => {
    const b = BLOCKS.get(state);
    if (b === undefined) return surveyEngine.marks?.(state, values, env);
    const says = saysOf(state, b);
    const key = `${JSON.stringify(says)} ${mute(b)}`;
    const marks = (mute(b) ? undefined : surveyEngine.marks?.(state, values, env)) as object | undefined;
    if (marks === undefined && key === b.told) return undefined;
    b.told = key;
    if (marks !== undefined) b.marks = marks;
    return { ...b.marks, ...(mute(b) ? { marks: [] } : {}), block: says };
  },
};
