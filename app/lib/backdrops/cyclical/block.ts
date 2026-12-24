import { dye, mix, pixel, type Engine, type EngineEnv, type Palette } from '../engine';
import type { Values } from '../knobs';
import { D } from './block-fields';
import { EDGE, HALF_CUT, HOLE_STRIDE, SOFT, standOf } from './block-life';
import { blockStarter, startBlockHelper, type BlockHelper, type FromBlockThread } from './block-thread';
import { BLOCK, CUTS, type BlockSays } from './block-words';
import { spreadAt } from './cosmology';
import { ease, RESCALE_FROM, SPREAD_TO, STILL_FROM } from './cycle';
import type { OmegaState } from './dive';
import { BY_HOLE } from './drawing-in';
import { FALL, H, W, type Detail } from './rails';
import { holeThere } from './rim-look';
import { CYCLICAL_CLOCK, discOf, minutesOf, panesShown, viewAt, type CyclicalState } from './sim';
import { dotOf, faded, sightOn, standing } from './sight';
import { charted, fitBox, SURVEY_ACTION, surveyEngine, surveying } from './survey';

/**
 * THE BLOCK, a rough one to turn (off unless the address asks for it, `block-words.ts`): WHOLE's chart as one cut through a block of
 * universe `W` by `H` by `D`. The cut turns about the long line across the screen, and can be made thicker until all of the block
 * is in it. Every galaxy is a plain point: the map's own from the map as it runs, the others from a helper thread
 * (`block-thread.ts`), asked again every few seconds.
 *
 * It lies over `survey.ts`'s engine as that lies over `dive.ts`'s. With the switch off every call goes straight through. On the
 * first cut, at rest, the picture is WHOLE's own; as the cut leaves it the points take its place.
 *
 * A place on the cut: `x` across, `v` along the cut (down the screen), `w` off it. Turned by `a` about a middle (y, z):
 * v = dy cos a + dz sin a, w = dz cos a - dy sin a. The block goes round on every side. A galaxy shows while its w is within its own
 * reach (`block-life.ts`), and farther by as much as the cut is thicker than one.
 */

/**
 * `turn`: degrees a second. `grow`: how fast more is let in (a second, on the logarithm). `soft`: the share of the way to its speed
 * each step. `leave`: steps from the map's own picture to the points. `back`: degrees a second on the way home.
 * `every`: how often places are asked for (ms), turned and on the map. `wait`: how long a helper is waited for before it is given up
 * (ms). `again`: at rest, one picture in so many is drawn afresh.
 */
export const TURN = { turn: 18, grow: 0.42, soft: 0.12, leave: 24, back: 36, every: 2000, mapEvery: 8000, wait: 15_000, still: 15, again: 15 };
/** How bright a square is: `first`, how many galaxies in it make it half as bright as it gets on one cut; `more`, how much that rises with each galaxy a square holds on the average; `top`, the brightest, toward the ink. */
export const POINTS = { first: 0.35, more: 1.6, top: 0.92 };
/** What motion off steps the thickness through. */
const STILL_CUTS = [1, 2, 3, 4, 6, 8, CUTS];
/** The shares of the block's galaxies each DETAIL shows. */
const SHARE: Record<Detail, number> = { high: 1, medium: 0.5, low: 0.25 };
/** How many galaxies the map and the whole block hold at HIGH, for how bright a square is. */
const MAP_COUNT = 18_050;

type Middle = { x: number; y: number; z: number };
/** A turn that runs by itself: home, or back to where the cut was left. */
type Way = { at: number; steps: number; angle: [number, number]; cuts: [number, number]; middle: [Middle, Middle] | null };
type Places = Extract<FromBlockThread, { type: 'places' }>;

export type Block = {
  /** Degrees turned, and how fast (a second); cuts let in, and how fast (on the logarithm). */
  angle: number;
  spin: number;
  cuts: number;
  growing: number;
  /** What is held down. */
  turn: -1 | 0 | 1;
  more: -1 | 0 | 1;
  middle: Middle;
  way: Way | null;
  /** 0: WHOLE's own picture; 1: the points. */
  off: number;
  still: BlockSays['still'];
  rings: boolean;
  /** Where the cut was when WHOLE was left. */
  kept: { angle: number; cuts: number; middle: Middle } | null;
  was: boolean;
  drag: { x: number; y: number; vx: number; vy: number } | null;
  glide: { vx: number; vy: number } | null;
  helper: BlockHelper | null;
  failed: boolean;
  /** Since when a helper has been waited for. */
  since: number;
  places: Places | null;
  askedAt: number;
  /** The points as last drawn, what they were drawn for, and how many pictures ago. */
  shot: Uint32Array;
  shotFor: string;
  shotAge: number;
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
/** On the first cut: neither turned nor thicker nor moved off it. */
const onMap = (b: Block): boolean => b.angle === 0 && b.cuts <= 1 && Math.abs(b.middle.z) < 1e-9;

const newBlock = (): Block => ({
  angle: 0, spin: 0, cuts: 1, growing: 0, turn: 0, more: 0, middle: { x: W / 2, y: H / 2, z: 0 }, way: null, off: 0, still: 'screen', rings: true,
  kept: null, was: false, drag: null, glide: null, helper: null, failed: false, since: Infinity, places: null, askedAt: -Infinity, shot: new Uint32Array(0), shotFor: '', shotAge: 0, told: '', marks: { mode: 'smart', now: 0, rate: 1, marks: [] },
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
      if (reply.type !== 'failed') b.places = reply;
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

/** Asks the helper where everything is now, if it is free and it is time. */
function ask(b: Block, cosmos: CyclicalState, force = false): void {
  const helper = helperFor(b);
  if (helper === null || helper.busy()) return;
  const real = CYCLICAL_CLOCK.now();
  const { f } = cosmos.rails;
  const share = SHARE[cosmos.detail];
  const have = placesOf(b, cosmos);
  const due = have === null || have.share !== share || Math.abs(have.f - f) > 0.002 || Math.abs(real - b.askedAt) >= (onMap(b) ? TURN.mapEvery : TURN.every);
  if (!force && !due) return;
  b.askedAt = real;
  helper.ask({ u: cosmos.u, n: cosmos.n, spread: cosmos.spread, f, share });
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

const stepsOf = (angle: number, cuts: number): number => Math.round(60 * (0.7 + Math.abs(angle) / TURN.back + Math.abs(cuts) * 0.7));

/** Back to the first cut, the nearer way round. */
function goHome(b: Block): void {
  const to = b.angle > 180 ? 360 : b.angle < -180 ? -360 : 0;
  Object.assign(b, { turn: 0, more: 0, spin: 0, growing: 0, glide: null });
  b.way = { at: 0, steps: stepsOf(to - b.angle, Math.log(b.cuts)), angle: [b.angle, to], cuts: [b.cuts, 1], middle: null };
}

/** At the first cut, at once. */
function land(b: Block): void {
  Object.assign(b, { angle: 0, cuts: 1, spin: 0, growing: 0, way: null, glide: null, drag: null });
  b.middle = { ...b.middle, z: 0 };
}

/** One step along a way. */
function along(b: Block, way: Way): void {
  const from = ease(way.at / way.steps);
  way.at += 1;
  const to = ease(way.at / way.steps);
  const angle = way.angle[0] + (way.angle[1] - way.angle[0]) * to;
  b.cuts = way.cuts[0] * (way.cuts[1] / way.cuts[0]) ** to;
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

/** What is held down, and the hand. */
function steer(b: Block, env: EngineEnv, dt: number, cells: number): void {
  if (b.turn !== 0 || b.more !== 0) b.way = null;
  b.spin += (b.turn * TURN.turn - b.spin) * TURN.soft;
  if (b.turn === 0 && Math.abs(b.spin) < 0.05) b.spin = 0;
  b.growing += (b.more * TURN.grow - b.growing) * TURN.soft;
  if (b.more === 0 && Math.abs(b.growing) < 0.004) b.growing = 0;
  if (b.way !== null) along(b, b.way);
  else {
    if (b.spin !== 0) turnBy(b, b.spin * dt);
    if (Math.abs(b.angle) >= 360) b.angle -= 360 * Math.sign(b.angle);
    if (b.growing !== 0) b.cuts = Math.min(CUTS, Math.max(1, b.cuts * Math.exp(b.growing * dt)));
  }
  if (onMap(b)) {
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

/** Cells a unit of the universe on the chart. */
function chartOf(env: EngineEnv): { x0: number; y0: number; bw: number; bh: number; cells: number } {
  const box = fitBox(env.w, env.h, env.solids);
  return { ...box, cells: Math.max(box.bw / W, box.bh / H) };
}

function step(state: OmegaState, values: Values, env: EngineEnv): void {
  const b = BLOCKS.get(state);
  if (b === undefined) return surveyEngine.step(state, values, env);
  const { cosmos } = state;
  const chart = charted(state);
  const { f } = cosmos.rails;
  if (panesShown(cosmos) === 1 && turnable(f)) ask(b, cosmos);
  else if (panesShown(cosmos) === 1 && f >= STILL_FROM) askNext(b, cosmos);
  if (!chart) {
    // Off WHOLE: where the cut was is kept, and its picture gives way to WHOLE's own.
    if (b.was && !onMap(b)) b.kept = { angle: b.angle, cuts: b.cuts, middle: b.middle };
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
    b.way = { at: 0, steps: stepsOf(b.kept.angle, Math.log(b.kept.cuts)), angle: [0, b.kept.angle], cuts: [1, b.kept.cuts], middle: [b.middle, b.kept.middle] };
    b.kept = null;
  }
  if (f < SPREAD_TO || f >= RESCALE_FROM) {
    // The universe is drawn small, or about to be: only the map's own picture.
    land(b);
    b.off = 0;
  } else if (!onMap(b) && b.way === null && (!turnable(f) || !ready)) goHome(b);
  if (turnable(f) && ready) steer(b, env, 1 / 60, chartOf(env).cells);
  else if (b.way !== null) along(b, b.way);
  const away = !onMap(b);
  b.off = Math.min(1, Math.max(0, b.off + (away ? 1 : -1) / TURN.leave));
  if (!away && b.off === 0) {
    surveyEngine.step(state, values, env);
    if (charted(state)) b.middle = { x: state.cosmos.root.cam.x, y: state.cosmos.root.cam.y, z: 0 };
    return;
  }
  // (The map goes on under the points, at the same place, out of the hand's reach.)
  root.cam = { ...root.cam, x: b.middle.x, y: b.middle.y };
  root.camTo = { ...root.cam };
  root.roamed = true;
  surveyEngine.step(state, values, { ...env, pointer: null, trail: undefined });
}

/* ------------------------------------------------------------------ the points */

/** Where galaxies stand off the first cut: their depth, their reach, and how far off a cut they are still at full light. */
type Stand = { depth: Float32Array; reach: Float32Array; full: Float32Array };
/** A cycle's own galaxies: each at full light at least as far off as it stands. */
const STANDS = new WeakMap<object, Stand>();
function standsOf(cosmos: CyclicalState): Stand {
  const { cycle } = cosmos;
  const had = STANDS.get(cycle);
  if (had !== undefined) return had;
  const { n } = cycle.matter;
  const made: Stand = { depth: new Float32Array(n), reach: new Float32Array(n), full: new Float32Array(n) };
  for (let i = 0; i < n; i += 1) {
    const [depth, reach] = standOf(cycle.u, cycle.n, i);
    made.depth[i] = depth;
    made.reach[i] = reach;
    made.full[i] = Math.max(made.depth[i], -made.depth[i], reach * (1 - EDGE));
  }
  STANDS.set(cycle, made);
  return made;
}

/** How thick so many cuts are, from their middle to their face: twelve are as deep as the block. */
export const halfOf = (cuts: number): number => HALF_CUT * cuts;

/** Everything that says which galaxies are on a cut and where, for one picture. */
type Cut = { c: number; s: number; y: number; z: number; thicker: number; cells: number; ox: number; oy: number; ws: number; hs: number; bw: number; bh: number; y0: number; h: number };
let grid = new Float32Array(0);
/** The light of a galaxy so far off a cut: all of it up to `full`, none from `reach` on. */
const lightAt = (off: number, full: number, reach: number): number => (off <= full ? 1 : (reach - off) / (reach - full));
/** How many galaxies the last picture put on the chart, and their light together (the checks). */
export const PUT = { is: 0, light: 0 };

/** Galaxies counted into the grid's squares: every copy round the block that the cut meets, on the chart and wherever it goes on past it. */
function gather(cut: Cut, count: number, xs: Float32Array, ys: Float32Array, zs: Float32Array, reaches: Float32Array, own: { full: Float32Array; gone: Uint8Array; part: Float32Array } | null): void {
  const { c, s, y: my, z: mz, thicker, cells, ox, oy, ws, hs, bw, bh, y0, h } = cut;
  const [halfH, halfD] = [H / 2, D / 2];
  // How far the screen's rows go from the chart's middle.
  const seen = Math.max(halfH, (h / 2 + Math.abs(y0 + bh / 2 - h / 2)) / cells);
  // (Where the cut's own middle is on the chart, whole cells and all as WHOLE lays them.)
  const middle = fold(my * cells - oy - bh / 2 + hs / 2, hs) - hs / 2 + bh / 2;
  // Which copies the cut can meet on the screen at all: the next one down, the next one deeper.
  const most = thicker + HALF_CUT * (1 + SOFT);
  const down = seen * Math.abs(c) + most * Math.abs(s) > halfH;
  const deeper = seen * Math.abs(s) + most * Math.abs(c) > halfD;
  for (let i = 0; i < count; i += 1) {
    if (own !== null && own.gone[i] === 1) continue;
    const out = reaches[i] + thicker;
    let dy = ys[i] - my;
    if (dy >= halfH) dy -= H;
    else if (dy < -halfH) dy += H;
    let dz = (own === null ? zs[i] : zs[i] * own.part[i]) - mz;
    if (dz >= halfD) dz -= D;
    else if (dz < -halfD) dz += D;
    for (let k = 0; k < 4; k += 1) {
      if ((k & 1 && !down) || (k & 2 && !deeper)) continue;
      const py = k & 1 ? (dy >= 0 ? dy - H : dy + H) : dy;
      const pz = k & 2 ? (dz >= 0 ? dz - D : dz + D) : dz;
      const w = pz * c - py * s;
      const off = w < 0 ? -w : w;
      if (off >= out) continue;
      const v = py * c + pz * s;
      if (v < -seen || v > seen) continue;
      const on = v >= -halfH && v < halfH;
      let fy = middle + v * cells;
      if (on) fy = fy < 0 ? fy + hs : fy >= hs ? fy - hs : fy;
      const row = Math.floor(fy);
      // (The chart's rows hold the chart's own; the rows past it, the cut going on.)
      if (on !== (row >= 0 && row < bh) || row + y0 < 0 || row + y0 >= h) continue;
      let fx = xs[i] * cells - ox;
      if (fx < 0) fx += ws;
      const col = Math.floor(fx);
      if (col >= bw) continue;
      const light = lightAt(off, (own === null ? reaches[i] * (1 - EDGE) : own.full[i]) + thicker, out);
      grid[(row + y0) * bw + col] += light;
      if (!on) continue;
      PUT.is += 1;
      PUT.light += light;
    }
  }
}

const TONES = 48;
const tones = new Uint32Array(TONES + 1);
let onHole = new Float32Array(0);

/** The points into `pixels`, `part` of the way from what is there to them. */
function drawPoints(state: OmegaState, b: Block, pixels: Uint32Array, palette: Palette, env: EngineEnv, part: number): void {
  const { cosmos } = state;
  const { rails } = cosmos;
  const places = placesOf(b, cosmos);
  const { w, h } = env;
  const { x0, y0, bw, bh, cells } = chartOf(env);
  const k = spreadAt(rails.f);
  const view = viewAt(bw, bh, { x: b.middle.x, y: b.middle.y, z: 1 / k }, k);
  const a = (b.angle * Math.PI) / 180;
  const cut: Cut = { c: Math.cos(a), s: Math.sin(a), y: b.middle.y, z: b.middle.z, thicker: halfOf(b.cuts) - HALF_CUT, cells, ox: view.ox, oy: view.oy, ws: view.ws, hs: view.hs, bw, bh, y0, h };
  if (grid.length !== bw * h) grid = new Float32Array(bw * h);
  else grid.fill(0);
  PUT.is = PUT.light = 0;
  // The map's own, from the map as it runs; one falling into its hole goes to its hole's depth.
  const { cycle } = cosmos;
  const { depth, reach, full } = standsOf(cosmos);
  if (onHole.length !== depth.length) onHole = new Float32Array(depth.length);
  for (let i = 0; i < depth.length; i += 1) onHole[i] = cycle.by[i] === BY_HOLE ? Math.min(1, Math.max(0, (cycle.swallow[i] - rails.t) / FALL)) : 1;
  gather(cut, depth.length, rails.matterX, rails.matterY, depth, reach, { full, gone: rails.matterIn, part: onHole });
  if (places !== null) gather(cut, places.places.count, places.places.x, places.places.y, places.places.z, places.places.reach, null);

  const floor = env.ground === undefined || env.ground === 0 ? pixel(0, 0, 0) : env.ground;
  const ink = dye(palette, 'moon-ink');
  for (let t = 0; t <= TONES; t += 1) tones[t] = t === 0 ? 0 : mix(floor, ink, POINTS.top * (t / TONES) ** 1.1);
  const each = (MAP_COUNT * SHARE[cosmos.detail] * b.cuts) / (bw * bh);
  const knee = POINTS.first + POINTS.more * Math.max(0, each - (MAP_COUNT * SHARE[cosmos.detail]) / (bw * bh));
  // (NO BARS: the points go out at the edge of sight as WHOLE does, and nothing is past it.)
  const left = sightOn(w, h, { x0, y0, bw, bh });
  const red = dye(palette, 'deep-red');
  // A line of dots along what stays where it is, while it turns.
  const turning = Math.min(1, Math.abs(b.spin) / 6);
  const pivot = turning > 0 ? pivotRow(b, cut) : -1;
  for (let y = 0; y < h; y += 1) {
    const off = y < y0 || y >= y0 + bh;
    const row = y * bw;
    for (let x = 0; x < w; x += 1) {
      const bx = bw === w ? x : fold(x - x0, bw);
      const q = grid[row + bx];
      const past = off || x < x0 || x >= x0 + bw;
      let colour = q === 0 ? 0 : tones[Math.max(1, Math.round((TONES * q) / (q + knee)))];
      const i = y * w + x;
      if (past) colour = 0;
      else {
        if (y === pivot && x % 6 < 2) colour = mix(colour === 0 ? floor : colour, ink, 0.6 * turning);
        colour = faded(colour, left[i], dotOf(x, y), floor, red);
      }
      if (part >= 1) pixels[i] = colour;
      else if (colour !== pixels[i]) pixels[i] = mix(pixels[i] === 0 ? floor : pixels[i], colour === 0 ? floor : colour, part);
    }
  }
  if (part >= 0.5) drawHoles(state, b, places, cut, x0, k, pixels, w, floor, ink);
}

/** The row of the line it turns about. */
function pivotRow(b: Block, cut: Cut): number {
  const middle = cut.y0 + cut.bh / 2;
  if (b.still === 'screen') return Math.floor(middle);
  const v = near(H / 2 - b.middle.y, H) * cut.c + near(-b.middle.z, D) * cut.s;
  return Math.abs(v) < H / 2 ? Math.floor(middle + v * cut.cells) : -1;
}

/** The black holes: one on the cut is a black disc in a ring of dots; one near it, a fainter ring alone. Both go as more is let in. */
function drawHoles(state: OmegaState, b: Block, places: Places | null, cut: Cut, x0: number, k: number, pixels: Uint32Array, w: number, floor: number, ink: number): void {
  const { rails } = state.cosmos;
  const clear = 1 - ease((b.cuts - 1) / 3);
  if (clear <= 0) return;
  const reach = (places?.spacing ?? 0) / 2;
  const { c, s, cells, bh, bw, ox, y0, hs } = cut;
  const half = HALF_CUT + cut.thicker;
  const middle = fold(b.middle.y * cells - cut.oy - bh / 2 + hs / 2, hs) - hs / 2 + bh / 2;
  // (`there`: a hole the edge of the dark has reached goes, as on the map, `rim-look.ts`.)
  const hole = (x: number, y: number, z: number, mass: number, there = 1): void => {
    if (!(mass > 0) || !(there > 0)) return;
    const [dy, dz] = [near(y - b.middle.y, H), near(z - b.middle.z, D)];
    let [v, off] = [0, Infinity];
    for (const py of [dy, dy - Math.sign(dy) * H]) for (const pz of [dz, dz - Math.sign(dz) * D]) {
      const [vv, ww] = [py * c + pz * s, Math.abs(pz * c - py * s)];
      if (Math.abs(vv) <= H / 2 && ww < off) [v, off] = [vv, ww];
    }
    const on = off <= half;
    if (!on && (!b.rings || off > half + reach)) return;
    const cy = y0 + middle + v * cells;
    const cx = x0 + fold(x * cells - ox, cut.ws);
    there *= standing({ x0, y0, bw, bh }, cx, cy, Math.max(2.5, discOf(mass, cells / k)));
    if (!(there > 0)) return;
    const r = Math.max(2.5, discOf(mass, cells / k) * there);
    const strong = clear * there * (on ? 0.95 : 0.5 * (1 - (off - half) / reach) + 0.2);
    const outer = r + 2.2;
    for (let py = Math.max(y0, Math.floor(cy - outer)); py <= Math.min(y0 + bh - 1, Math.ceil(cy + outer)); py += 1) {
      for (let qx = Math.floor(cx - outer); qx <= Math.ceil(cx + outer); qx += 1) {
        const d = Math.hypot(qx + 0.5 - cx, py + 0.5 - cy);
        const px = x0 + fold(qx - x0, bw);
        if (px < 0 || px >= w) continue;
        const i = py * w + px;
        if (on && d <= r) pixels[i] = mix(pixels[i] === 0 ? floor : pixels[i], pixel(0, 0, 0), clear * there);
        else if (Math.abs(d - r - 1.4) < 0.7 && (px + py) % 2 === 0) pixels[i] = mix(pixels[i] === 0 ? floor : pixels[i], ink, strong);
      }
    }
  };
  for (let n = 0; n < rails.holeX.length; n += 1) hole(rails.holeX[n], rails.holeY[n], 0, rails.holeMass[n], holeThere(state.cosmos.cycle, rails.f, n));
  const deep = places?.places.holes;
  if (deep !== undefined) for (let n = 0; n < deep.length; n += HOLE_STRIDE) hole(deep[n], deep[n + 1], deep[n + 2], deep[n + 3], deep[n + 4]);
}

function render(state: OmegaState, values: Values, pixels: Uint32Array, palette: Palette, env: EngineEnv): void {
  const b = BLOCKS.get(state);
  if (b === undefined || b.off <= 0) return surveyEngine.render(state, values, pixels, palette, env);
  const part = ease(b.off);
  if (part < 1) surveyEngine.render(state, values, pixels, palette, env);
  // (DETAIL AUTO times WHOLE's own pictures: none was drawn.)
  else {
    state.cosmos.root.frameFrom = -1;
    // At rest the same picture stands for a few frames.
    const { x, y, z } = b.middle;
    const now = `${b.angle} ${b.cuts} ${x} ${y} ${z} ${b.spin} ${b.rings} ${b.places?.id} ${env.w} ${env.h} ${env.solids.length} ${chartOf(env).bh} ${env.ground} ${state.cosmos.n} ${palette['moon-ink']}`;
    b.shotAge += 1;
    if (now === b.shotFor && b.shotAge < TURN.again && b.shot.length === pixels.length) {
      pixels.set(b.shot);
      return;
    }
    drawPoints(state, b, pixels, palette, env, part);
    if (b.shot.length !== pixels.length) b.shot = new Uint32Array(pixels.length);
    b.shot.set(pixels);
    b.shotFor = now;
    b.shotAge = 0;
    return;
  }
  drawPoints(state, b, pixels, palette, env, part);
}

/* ------------------------------------------------------------------ the keys and the words */

/** With motion off: one step of the turn or the thickness, at once. */
function stillStep(b: Block, name: string): void {
  if (name === BLOCK.turn || name === BLOCK.turnBack) turnBy(b, name === BLOCK.turn ? TURN.still : -TURN.still);
  else if (name === BLOCK.more) b.cuts = STILL_CUTS.find((cuts) => cuts > b.cuts) ?? CUTS;
  else if (name === BLOCK.less) b.cuts = [...STILL_CUTS].reverse().find((cuts) => cuts < b.cuts) ?? 1;
  if (Math.abs(b.angle) >= 360) b.angle = 0;
  b.off = onMap(b) ? 0 : 1;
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
  else if (name === BLOCK.moreStop) b.more = 0;
  else if (name === BLOCK.map) {
    b.kept = null;
    if (env.still === true) {
      land(b);
      b.off = 0;
    } else if (!onMap(b)) goHome(b);
  } else if (name === BLOCK.turn || name === BLOCK.turnBack || name === BLOCK.more || name === BLOCK.less) {
    show();
    if (env.still === true) {
      if (placesOf(b, cosmos) !== null && turnable(cosmos.rails.f)) stillStep(b, name);
    } else if (name === BLOCK.turn || name === BLOCK.turnBack) b.turn = name === BLOCK.turn ? 1 : -1;
    else b.more = name === BLOCK.more ? 1 : -1;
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
    endHelper(b);
    BLOCKS.delete(state);
    said = null;
    if (surveying(state)) surveyEngine.action?.(state, SURVEY_ACTION, values, env);
    return;
  }
  if (OURS.has(name)) return act(state, b, name, values, env);
  if (charted(state) && !onMap(b)) {
    if (ROLLS.has(name)) return;
    if (name === 'wide') return act(state, b, BLOCK.map, values, env);
    const arrow = ARROWS[name];
    if (arrow !== undefined) {
      b.glide = { vx: arrow[0] * env.w * 0.012, vy: arrow[1] * env.w * 0.012 };
      return;
    }
  }
  surveyEngine.action?.(state, name, values, env);
  if (env.still === true) {
    if (name === SURVEY_ACTION) b.off = charted(state) && !onMap(b) ? 1 : 0;
    said = saysOf(state, b);
  }
}

function saysOf(state: OmegaState, b: Block): BlockSays {
  const { cosmos } = state;
  const { f } = cosmos.rails;
  const can = turnable(f);
  const view = panesShown(cosmos) !== 1 ? 'panes' : !surveying(state) ? 'away' : onMap(b) ? 'map' : 'cut';
  const until = f < SPREAD_TO ? SPREAD_TO - f : 1 + SPREAD_TO - f;
  return {
    view,
    made: b.failed ? 'failed' : placesOf(b, cosmos) === null ? 'making' : 'yes',
    angle: Math.round(b.angle),
    cuts: Math.round(b.cuts * 10) / 10,
    can,
    // (The shared clock's; in SANDBOX the time is your own.)
    wait: can || cosmos.root.sandbox.on ? 0 : Math.ceil(until * minutesOf({ minutes: cosmos.minutes }) * 60),
    still: b.still,
    rings: b.rings,
  };
}

/** OMEGA as the page runs it: WHOLE's engine, with the block over it. */
export const blockEngine: Engine<OmegaState> = {
  ...surveyEngine,
  step,
  render,
  action,
  press: (state, x, y, values, env, move) => {
    const b = BLOCKS.get(state);
    if (b !== undefined && charted(state) && b.off > 0) return;
    surveyEngine.press?.(state, x, y, values, env, move);
  },
  probe: (state, x, y, values, env) => {
    const b = BLOCKS.get(state);
    return b !== undefined && b.off > 0 ? null : (surveyEngine.probe?.(state, x, y, values, env) ?? null);
  },
  marks: (state, values, env) => {
    const b = BLOCKS.get(state);
    if (b === undefined) return surveyEngine.marks?.(state, values, env);
    const says = saysOf(state, b);
    const key = `${JSON.stringify(says)} ${b.off > 0}`;
    const marks = (b.off > 0 ? undefined : surveyEngine.marks?.(state, values, env)) as object | undefined;
    if (marks === undefined && key === b.told) return undefined;
    b.told = key;
    if (marks !== undefined) b.marks = marks;
    return { ...b.marks, ...(b.off > 0 ? { marks: [] } : {}), block: says };
  },
};
