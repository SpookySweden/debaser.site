import { pixel, type Engine, type EngineEnv, type Palette } from '../engine';
import type { Values } from '../knobs';
import { omegaDoor } from './block-door';
import { ENDING } from './darkmatter';
import type { OmegaState } from './dive';
import { blockSide } from './life-block';
import type { LifeView } from './life-cast';
import { DARK, fallenAt, sideOf } from './life-dark';
import { clearedAt, drawHot, fallsIn, HOT, isHot } from './life-hot';
import { partSeen, seenAt } from './life-look';
import { farAt, GOES, goneAt, rider, standAt, viewAt, wholeSize } from './life-view';
import { wayIn } from './life-way';
import { askLife, endLifeWeb, LIFE_PACE, minuteOf, newLifeWeb, readyOf, turnLife, type LifeWeb } from './life-web';
import { chartOf, CROWD, cutApart, dotsOf, drawnFor, dustOf, inkSome, layDust, newSheet, takeApart, type Sheet } from './out-map';
import { dotAt, freeAt, inkAt, newPose, OUT, rolledIn, ROLLS, type Chart, type Pose } from './out-view';
import { ENDS, risenAt } from './rim-look';
import { SOUP } from './soup';
import { charted, SURVEY_ACTION } from './survey';
import { joined, JOINS, type Dots } from './web-cast';
import { eyeOf } from './web-eye';
import { ease } from './web-ripples';
import { ROLL, type WebSays } from './web-words';

/**
 * THE LIFE OF THE SHAPE on the page (`JOURNEY.life`, `web-words.ts`; docs/lanes/life-of-the-shape/BRIEF.md): past the whole map one goes on out, the map's own galaxies with one, till the whole hangs in black; and there one may stay
 * FOR ALL ITS LIFE, from its opening to its end and on into the next. Before the turn a roll in leads back to the map. After it (36:00) no roll does, for the two show different lengths: a roll in leads through the shell to the last
 * light, and W or ESC to the map as it is then.
 */
const REST = { /** At rest one picture in so many is made afresh; when more than so much of a cell moves between two, sooner. */ again: 12, moves: 0.4, /** The chart drawn afresh at rest, and on the way. */ chart: 12, old: 270, /** Steps after one is home, or the chart stands unused, till all of it is let go of. */ home: 3600, unused: 7200 };
/** A notch of the way into the last light, and how the eye follows. The map comes up out of the whole in so many steps, if one goes home where no way leads. */
const INTO = { notch: 1 / 9, soft: 0.06, most: 0.006, comes: 42 };
/** The map's own picture for the hot hours: so wide, made one picture in so many. */
const SHEET = { w: 256, h: 128, every: 3 };
type Life = {
  web: LifeWeb;
  sheet: Sheet;
  pose: Pose;
  to: number;
  goes: number;
  /** The whole hangs there: `pose.k` is as far as the minute has it. */
  all: boolean;
  /** The way into the last light: where one is, where to, how fast. */
  z: number;
  into: number;
  runs: number;
  home: { from: number; at: number; steps: number } | null;
  /** Steps the map has been coming up in the whole's place. */
  leaves: number;
  held: boolean;
  spin: { turn: number; tip: number } | null;
  rests: number;
  went: boolean;
  age: number;
  /** There is a picture of out there that may stand once more. */
  shown: boolean;
  from: string;
  picture: Uint32Array;
  chart: Chart;
  told: string;
  marks: object;
  waits: boolean;
  bars: { left: EngineEnv['solids']; now: EngineEnv['solids'] | null; steps: number } | null;
  hot: { px: Uint32Array; of: string; age: number };
  dots: Dots;
};
const newLife = (): Life => ({ web: newLifeWeb(), sheet: newSheet(), pose: newPose(), to: 0, goes: 0, all: false, z: 0, into: 0, runs: 0, home: null, leaves: 0, held: false, spin: null, rests: 0, went: false, age: 0, shown: false, from: '', picture: new Uint32Array(0), chart: { x: 0.5, y: 0.25, per: 1 }, told: '', marks: { mode: 'smart', now: 0, rate: 1, marks: [] }, waits: false, bars: null, hot: { px: new Uint32Array(0), of: '', age: 0 }, dots: { at: new Float32Array(0), ink: new Uint32Array(0), who: new Int32Array(0), own: new Float32Array(0), count: 0, worth: 1 } });
const LIVES = new WeakMap<OmegaState, Life>();
/** For the checks. */
export const lifeOf = (state: OmegaState): Life | undefined => LIVES.get(state);
let live: Life | null = null;
let said: WebSays | null = null;
export const lifeHere = (): WebSays | null => said;
export function endLifeHere(): void {
  if (live !== null) endLifeWeb(live.web);
  live = null;
  said = null;
}
function lifeFor(state: OmegaState): Life {
  let life = LIVES.get(state);
  if (life === undefined) {
    endLifeHere();
    life = newLife();
    LIVES.set(state, life);
    live = life;
  }
  return life;
}
const away = (life: Life): boolean => life.pose.k > 0 || life.to > 0;
/** The part of the hour in which a way leads from the map out, and back. */
const open = (minute: number): boolean => minute >= SOUP.to * 60 && minute < DARK.from;
const isBlack = (f: number): boolean => f * 60 > LIFE_PACE.next && f < ENDS.rise;
function letGo(life: Life): void {
  endLifeWeb(life.web);
  Object.assign(life, { web: newLifeWeb(), sheet: newSheet(), picture: new Uint32Array(0) });
}
function atHome(life: Life): void {
  if (away(life)) life.rests = 0;
  Object.assign(life.sheet, { w: 0, drawn: false, never: true });
  Object.assign(life, { pose: newPose(), to: 0, goes: 0, all: false, z: 0, into: 0, runs: 0, home: null, leaves: 0, held: false, spin: null, waits: false, age: 1e4, shown: false });
}
function goHome(life: Life, minute: number, still: boolean, far: number): void {
  if (still) return atHome(life);
  if (life.home !== null || life.leaves > 0) return;
  Object.assign(life, { to: 0, goes: 0, held: false, spin: null, waits: false });
  // (Where no way leads the map comes up in the whole's place, a dot at a time.)
  if (!open(minute) || life.z > 0) life.leaves = 1;
  else Object.assign(life, { all: false, home: { from: life.pose.k, at: 0, steps: Math.max(12, Math.round(ROLLS.home * Math.sqrt(Math.min(1, life.pose.k / far)))) } });
}
/** The same moment with the bars where they were as one left the map (as `out-journey.ts`). */
function fitted(life: Life, env: EngineEnv, steps = 0): EngineEnv {
  const { bars } = life;
  if (bars === null) return env;
  if (!away(life)) {
    bars.now ??= env.solids;
    bars.steps += steps;
    if (env.solids !== bars.now || bars.steps > 45) {
      life.bars = null;
      return env;
    }
  }
  return { ...env, solids: bars.left };
}
/** The look of the hour: the fog's and the crunch's hours have the size of their minute. */
const farNow = (life: Life, { w, h }: EngineEnv, minute: number): number => farAt(life.chart.per, w, h, minute);

function step(state: OmegaState, values: Values, page: EngineEnv): void {
  const life = lifeFor(state);
  const env = fitted(life, page, 1);
  const still = env.still === true;
  const past = away(life);
  omegaDoor.step(state, values, past ? { ...env, pointer: null, trail: undefined } : env);
  const minute = minuteOf(state);
  if (!charted(state)) {
    if (past) atHome(life);
    life.rests += 1;
    if (life.rests > REST.home) letGo(life);
    return;
  }
  const { web } = life;
  if (!past) {
    life.rests += 1;
    if (life.rests === (life.went ? REST.home : REST.unused)) letGo(life);
    if (life.rests < (life.went ? REST.home : REST.unused) && open(minute)) askLife(web, state, true);
    return;
  }
  askLife(web, state, false);
  turnLife(web, minute, still);
  const ready = readyOf(web, state);
  web.come = !ready ? 0 : still ? 1 : Math.min(1, web.come + 1 / LIFE_PACE.comes);
  life.chart = chartOf(state, env);
  const far = farNow(life, env, minute);
  if (web.failed) goHome(life, minute, still, far);
  if (life.leaves > 0) {
    life.leaves += 1;
    if (life.leaves > INTO.comes) return atHome(life);
  }
  let { k } = life.pose;
  if (life.home !== null) {
    life.home.at += 1;
    k = life.home.from * (1 - ease(life.home.at / life.home.steps));
    if (life.home.at >= life.home.steps) return atHome(life);
  } else if (life.all) k = far;
  else {
    // (The turn has come and one is on the way: on out, or home, whichever is nearer.)
    if (!open(minute)) {
      if (k < far * 0.4) goHome(life, SOUP.to * 60 + 1, still, far);
      else life.to = far;
    }
    const gives = Math.log(OUT.gives);
    const goal = ready ? Math.min(far, life.to) : Math.min(Math.max(k, gives), gives * (1 - Math.exp(-life.to / gives / 2)));
    life.waits = !ready;
    const left = goal - k;
    const { soft, most } = ROLLS;
    const goes = Math.max(-most, Math.min(most, life.goes + soft * soft * left - 2 * soft * life.goes));
    const there = still || (Math.abs(left) < 2e-4 && Math.abs(goes) < 2e-4);
    life.goes = there ? 0 : goes;
    k = there ? goal : Math.max(0, Math.min(far, k + goes));
    if (k <= 2e-4 && life.to <= 0) return atHome(life);
    if (ready && life.to >= far - 1e-6 && k > far - 3e-4) Object.assign(life, { all: true, goes: 0 });
  }
  life.pose = k < life.pose.k && !life.all ? rolledIn(life.pose, k) : { ...life.pose, k };
  // The way into the last light, and out again. (When it is gone one hangs outside again, before the black: there is nothing to be in.)
  if (!(minute >= DARK.from && minute < LIFE_PACE.next)) life.into = life.z = life.runs = 0;
  else {
    const left = life.into - life.z;
    life.runs = still ? 0 : Math.max(-INTO.most, Math.min(INTO.most, life.runs + INTO.soft * INTO.soft * left - 2 * INTO.soft * life.runs));
    life.z = still || (Math.abs(left) < 1e-4 && Math.abs(life.runs) < 1e-4) ? life.into : Math.max(0, Math.min(1, life.z + life.runs));
  }
  if (life.held) return;
  if (life.spin !== null) {
    turnBy(life, life.spin.turn, life.spin.tip);
    const { turn, tip } = life.spin;
    life.spin = still || Math.hypot(turn, tip) < 2e-4 ? null : { turn: turn * ROLLS.glide, tip: tip * ROLLS.glide };
  }
  const { slide } = life.pose;
  if (life.all && Math.hypot(...slide) > 0) {
    const by = still || Math.hypot(...slide) < 1e-4 ? 0 : ROLLS.back;
    life.pose = { ...life.pose, slide: [slide[0] * by, slide[1] * by, slide[2] * by] };
  }
}
function turnBy(life: Life, turn: number, tip: number): void {
  const free = freeAt(life.pose.k);
  const { pose } = life;
  life.pose = { ...pose, turn: pose.turn + turn * free, tip: Math.max(-1.3, Math.min(1.1, pose.tip + tip * free)) };
}

/** What the whole hangs in: the dark of the site's darkest ground. */
const BLACK = pixel(3, 7, 5);
/** Out there one looks from here, for the checks too. */
export function lifeView(life: Life, state: OmegaState, w: number, h: number): LifeView {
  const minute = minuteOf(state);
  const { pose, chart, z } = life;
  const far = farAt(chart.per, w, h, minute);
  const stand = standAt(chart, pose, far, w, h);
  if (z > 0) return wayIn(z, minute, stand.turn, stand.tip);
  return viewAt(stand, pose.k, far, minute, sideOf(state.cosmos));
}
/** The map's own galaxies once the map no longer lies flat: each on the skin where the block has it, falling as all else falls, its light in the web's ink. */
function ridden(life: Life, state: OmegaState, w: number, h: number): Dots {
  const { cycle, rails } = state.cosmos;
  const { sheet, dots, pose, chart } = life;
  const n = cycle.matter.n;
  if (dots.ink.length < n) Object.assign(dots, { at: new Float32Array(n * 4), ink: new Uint32Array(n), who: new Int32Array(n), own: new Float32Array(n) });
  dots.count = 0;
  if (sheet.crowd.length !== n || sheet.deep.length !== n) return dots;
  const minute = minuteOf(state);
  const { k } = pose;
  const far = farAt(chart.per, w, h, minute);
  const stand = standAt(chart, pose, far, w, h);
  const { right, down, ahead, lens } = eyeOf(stand, w, h);
  const focal = w / 2 / lens;
  const light = dotAt(k) * Math.max(0.3, Math.abs(ahead[2])) * (1 - ease(life.z / 0.1));
  if (light <= 0) return dots;
  const go = rider(k, far, sideOf(state.cosmos), fallenAt(minute));
  const seen = seenAt(minute);
  const gone = goneAt(k, far);
  const wide = 1 + 0.6 * (1 - gone);
  const near = { ...seen, full: seen.full * wide, out: seen.out * wide };
  const p = new Float64Array(4);
  const { at, ink, who, own } = dots;
  let count = 0;
  for (let i = 0; i < n; i += 1) {
    if (rails.matterIn[i] === 1) continue;
    go(rails.matterX[i], rails.matterY[i], sheet.deep[i], p);
    if (p[3] < 0) continue;
    const much = Math.max(CROWD.least, light * sheet.crowd[i]) * partSeen(p[3], near);
    if (much <= 0.002) continue;
    const [dx, dy, dz] = [p[0] - stand.at[0], p[1] - stand.at[1], p[2] - stand.at[2]];
    const d = dx * ahead[0] + dy * ahead[1] + dz * ahead[2];
    if (d <= 0.05) continue;
    const u = ((dx * right[0] + dy * right[1] + dz * right[2]) / d) * focal + w / 2;
    const v = ((dx * down[0] + dy * down[1] + dz * down[2]) / d) * focal + h / 2;
    if (!(u >= 0 && v >= 0 && u < w && v < h)) continue;
    const o = count * 4;
    at[o] = u;
    at[o + 1] = v;
    at[o + 2] = much;
    at[o + 3] = d;
    ink[count] = sheet.ink[i];
    who[count] = i;
    own[count] = 0;
    count += 1;
  }
  dots.count = count;
  dots.worth = (chart.per / JOINS.wide) * (chart.per / JOINS.wide);
  return dots;
}
/** What of a list lies before the dark. */
function before(dots: Dots, veil: Float32Array, w: number): Dots {
  let to = 0;
  for (let i = 0; i < dots.count; i += 1) {
    if (dots.at[i * 4 + 3] > veil[(dots.at[i * 4 + 1] | 0) * w + (dots.at[i * 4] | 0)]) continue;
    if (to !== i) {
      dots.at.copyWithin(to * 4, i * 4, i * 4 + 4);
      dots.ink[to] = dots.ink[i];
    }
    to += 1;
  }
  dots.count = to;
  return dots;
}
/** The map's own picture of this minute, for the hot hours. */
function sheetNow(life: Life, state: OmegaState, values: Values, palette: Palette, env: EngineEnv): Uint32Array {
  const { hot } = life;
  const of = `${state.cosmos.n} ${palette.orchid}`;
  hot.age += 1;
  if (hot.of !== of || hot.age >= SHEET.every || env.still === true) {
    if (hot.px.length !== SHEET.w * SHEET.h) hot.px = new Uint32Array(SHEET.w * SHEET.h);
    omegaDoor.render(state, values, hot.px, palette, { ...env, w: SHEET.w, h: SHEET.h, solids: [], pointer: null });
    Object.assign(hot, { of, age: 0 });
  }
  return hot.px;
}
/** WHAT THE CRUNCH UNLOCKS: the colours this universe opened with, kept as they stood just before they turned into the soup; and for one who wasn't out there then, the map's own lights of this minute. */
const OPENED = new WeakMap<Life, { of: number; px: Uint32Array }>();
function keepOpening(life: Life, state: OmegaState, f: number): void {
  if (f > SOUP.from - 0.004 && f < SOUP.from && OPENED.get(life)?.of !== state.cosmos.n) OPENED.set(life, { of: state.cosmos.n, px: life.hot.px.slice() });
}

function paintMap(life: Life, state: OmegaState, values: Values, palette: Palette, env: EngineEnv): void {
  const draw = (into: Uint32Array): void => omegaDoor.render(state, values, into, palette, { ...env, pointer: null });
  if (env.still === true) takeApart(life.sheet, state, life.chart, env.w, env.h, env, draw);
  else if (life.sheet.drawn) cutApart(life.sheet, state, life.chart, env);
  else drawnFor(life.sheet, state, life.chart, env.w, env.h, draw);
}
function stale({ sheet, pose: { k }, to }: Life, still: boolean, w: number, h: number, rests: boolean): boolean {
  if (sheet.w !== w || sheet.h !== h || sheet.drawn) return true;
  if (k >= Math.log(OUT.dust * (to < k ? 1.15 : 1))) return false;
  return still || sheet.age >= (rests ? REST.chart * 2 : REST.old);
}

function paint(state: OmegaState, life: Life, values: Values, palette: Palette, env: EngineEnv): void {
  const { w, h } = env;
  const { sheet, web, chart, pose } = life;
  const { k } = pose;
  const pixels = life.picture;
  const minute = minuteOf(state);
  const f = minute / 60;
  const ground = env.ground === undefined || env.ground === 0 ? pixel(0, 0, 0) : env.ground;
  const hot = life.all && isHot(f);
  pixels.fill(BLACK);
  if (life.all && isBlack(f)) return;
  if (k >= Math.log(OUT.dust * 1.15)) sheet.age = Infinity;
  if (k >= Math.log(OUT.dust)) inkSome(sheet, state);
  blockSide(sideOf(state.cosmos));
  const come = readyOf(web, state) ? ease(web.come) : 0;
  const view = lifeView(life, state, w, h);
  const flat = k < GOES.from;
  const far = farAt(chart.per, w, h, minute);
  const stand = standAt(chart, pose, far, w, h);
  const joins = inkAt(k) * come;
  // (While the map lies flat its dust and galaxies go by its own plane's camera, as the way out has them.)
  const dots = flat ? dotsOf(sheet, state, chart, stand, k, w, h, 1, joins) : ridden(life, state, w, h);
  if (come > 0 && (!hot || f >= SOUP.clear[0]) && f < ENDS.rise) {
    const lists = flat ? [dots, dustOf(sheet, chart, stand, k, w, h, ground, joins)] : [dots];
    web.caster.paint(pixels, w, h, { ...view, turned: web.after === null ? 0 : web.turned, light: (view.light ?? 1) * come, joins: (net, veil) => lists.forEach((list) => joined(net, w, minute > DARK.from ? before(list, veil, w) : list)) }, palette, BLACK);
  }
  if (hot) {
    const radius = ((seenAt(minute).size * h) / 2) * HOT.round;
    const base = { sw: SHEET.w, sh: SHEET.h, turn: stand.turn, tip: stand.tip, n: state.cosmos.n, ground: BLACK };
    if (f < SOUP.to) {
      drawHot(pixels, w, h, { ...base, sheet: sheetNow(life, state, values, palette, env), radius: Math.max(2.5, radius), cleared: clearedAt(f) });
      keepOpening(life, state, f);
    } else if (f < ENDING.point) {
      const { size, turned } = fallsIn(Math.max(0, (f - ENDING.from) / (ENDING.point - ENDING.from)));
      const kept = OPENED.get(life);
      const own1 = kept !== undefined && kept.of === state.cosmos.n;
      // (Asked for even where it isn't shown: the map makes the next opening on the way there, a little a picture.)
      const its = sheetNow(life, state, values, palette, env);
      drawHot(pixels, w, h, { ...base, sheet: own1 ? kept.px : its, turn: stand.turn + turned, radius: Math.max(1.2, radius * size), cleared: 0, risen: own1 ? risenAt(f, ENDING.from) : 1 });
    } else if (f < ENDING.out) pixels[(h >> 1) * w + (w >> 1)] = 0xffffffff;
  }
  if (!flat) return;
  layDust(sheet, pixels, chart, stand, k, w, h, ground, BLACK, joins);
  own(pixels, w, dots);
}
/** What the map's galaxies have still of their own colour, over the picture. */
function own(pixels: Uint32Array, w: number, { at, ink, own: part, count }: Dots): void {
  for (let i = 0; i < count; i += 1) {
    const s = Math.round(256 * Math.min(1, at[i * 4 + 2] * part[i]));
    if (s <= 0) continue;
    const o = (at[i * 4 + 1] | 0) * w + (at[i * 4] | 0);
    const [was, its, g] = [pixels[o], ink[i], 256 - s];
    pixels[o] = (0xff000000 | ((((its & 0xff00ff) * s + (was & 0xff00ff) * g) >>> 8) & 0xff00ff) | ((((its & 0xff00) * s + (was & 0xff00) * g) >>> 8) & 0xff00)) >>> 0;
  }
}

let chartUnder = new Uint32Array(0);
function render(state: OmegaState, values: Values, pixels: Uint32Array, palette: Palette, page: EngineEnv): void {
  const life = LIVES.get(state);
  const env = life === undefined ? page : fitted(life, page);
  if (life === undefined || life.pose.k <= 0) return omegaDoor.render(state, values, pixels, palette, env);
  const { w, h } = env;
  if (life.picture.length !== w * h) life.picture = new Uint32Array(w * h);
  const { pose, chart, z, web } = life;
  const minute = minuteOf(state);
  // (Of how far the whole is by the hour only its larger steps: at rest it is made afresh now and then.)
  const of = `${life.all ? 'all' : pose.k} ${pose.turn} ${pose.tip} ${pose.slide.join()} ${z} ${chart.x} ${chart.y} ${chart.per} ${w} ${h} ${palette.orchid} ${life.leaves}`;
  life.age += 1;
  life.sheet.age += 1;
  const rests = of === life.from;
  // (The more moves by itself, the oftener: after the turn all of it does, and in the hot hours.)
  const busy = isHot(minute / 60) ? 1 : minute >= DARK.from ? Math.max(1, Math.min(REST.again, Math.floor(REST.moves / Math.max(1e-6, 170 * web.pace)))) : REST.again;
  const due = !rests || life.age >= busy || web.come < 1;
  life.from = of;
  if (pose.k < GOES.from && stale(life, env.still === true, w, h, rests)) {
    const anew = life.sheet.w !== w || life.sheet.h !== h;
    const early = pose.k < 0.05;
    paintMap(life, state, values, palette, env);
    if (early && env.still !== true && (anew || life.sheet.never)) life.picture.set(life.sheet.chart);
    if (life.sheet.age === 0) life.sheet.never = false;
    if (env.still !== true && (!anew || early)) {
      pixels.set(life.picture);
      return;
    }
  }
  // (A cloth has just been taken in, which costs half a picture: the last one stands for this once.)
  const taken = web.fresh && env.still !== true && life.age < 1e5 && life.shown;
  web.fresh = false;
  if (due && taken) life.age = 2e5;
  else if (due) {
    paint(state, life, values, palette, env);
    Object.assign(life, { age: 0, shown: true });
  }
  pixels.set(life.picture);
  if (life.leaves === 0) return;
  // The map as it is now comes up in the whole's place.
  if (chartUnder.length !== w * h) chartUnder = new Uint32Array(w * h);
  omegaDoor.render(state, values, chartUnder, palette, { ...env, pointer: null });
  const share = ease(life.leaves / INTO.comes);
  for (let i = 0; i < pixels.length; i += 1) if ((Math.imul(i ^ (i >>> 9), 0x9e3779b1) >>> 16) / 65536 < share) pixels[i] = chartUnder[i];
}

function saysOf(state: OmegaState, life: Life, env: EngineEnv): WebSays | null {
  if (!away(life)) return null;
  if (life.waits) return { view: 'wait', across: 0 };
  if (life.z > 0.97) return { view: 'last', across: 0 };
  return { view: life.all || life.pose.k > farNow(life, env, minuteOf(state)) * 0.96 ? 'shape' : 'out', across: 0 };
}
const OUTWARD: ReadonlySet<string> = new Set(['wheel-out', 'zoom-out']);
const INWARD: ReadonlySet<string> = new Set(['wheel-in', 'zoom-in']);
const TURNS: Readonly<Record<string, readonly [number, number]>> = { left: [0.02, 0], right: [-0.02, 0], up: [0, -0.02], down: [0, 0.02] };
function action(state: OmegaState, name: string, values: Values, page: EngineEnv): void {
  const life = lifeFor(state);
  const env = fitted(life, page);
  const still = env.still === true;
  const tell = (): void => {
    said = saysOf(state, life, env);
  };
  if (name === ROLL.off) {
    atHome(life);
    letGo(life);
    LIVES.delete(state);
    endLifeHere();
    return;
  }
  if (name === ROLL.on) return tell();
  const minute = minuteOf(state);
  if (!away(life)) {
    if (OUTWARD.has(name) && charted(state) && open(minute) && !life.web.failed) {
      Object.assign(life, { to: ROLLS.notch, went: true, rests: 0, held: false, spin: null, home: null, bars: { left: env.solids, now: null, steps: 0 } });
      life.chart = chartOf(state, env);
      if (still) step(state, values, env);
      return tell();
    }
    if (name.startsWith('journey-')) return;
    return omegaDoor.action?.(state, name, values, env);
  }
  const far = farNow(life, env, minute);
  const [what, a = 0, b = 0] = name.split(' ').map((v, i) => (i === 0 ? v : Number(v))) as [string, number?, number?];
  if (OUTWARD.has(what)) {
    if (life.home !== null) Object.assign(life, { home: null, to: life.pose.k });
    if (life.all) life.into = Math.max(0, life.into - INTO.notch);
    else life.to = Math.min(far, life.to + ROLLS.notch);
  } else if (INWARD.has(what)) {
    if (life.all && !open(minute)) {
      if (minute >= DARK.from && minute < LIFE_PACE.next) life.into = Math.min(1, life.into + INTO.notch);
    } else {
      if (life.all) Object.assign(life, { all: false, to: far });
      life.to = life.home !== null ? 0 : Math.max(0, life.to - ROLLS.notch);
      if (life.to < ROLLS.notch * 0.6) life.to = 0;
    }
  } else if (what === SURVEY_ACTION || what === 'wide') goHome(life, minute, still, far);
  else if (what === ROLL.hold) Object.assign(life, { held: true, spin: null });
  else if (what === ROLL.turn && life.home === null) {
    const spin = { turn: -a * Math.PI, tip: b * Math.PI * (env.h / env.w) };
    turnBy(life, spin.turn, spin.tip);
    const fast = Math.max(1, Math.hypot(spin.turn, spin.tip) / ROLLS.spin);
    life.spin = { turn: spin.turn / fast, tip: spin.tip / fast };
  } else if (what === ROLL.slide && life.home === null && life.z === 0) {
    const stand = standAt(life.chart, life.pose, far, env.w, env.h);
    const { right, down, lens } = eyeOf(stand, env.w, env.h);
    const by = 2 * lens * stand.size * freeAt(life.pose.k);
    const [u, v] = [-a * by, (-b * by * env.h) / env.w];
    const to = life.pose.slide.map((s, q) => s + right[q] * u + down[q] * v);
    const long = Math.hypot(...to);
    const k = long > 0.9 ? 0.9 / long : 1;
    life.pose = { ...life.pose, slide: [to[0] * k, to[1] * k, to[2] * k] };
  } else if (what === ROLL.let) {
    life.held = false;
    if (still) life.spin = null;
  } else if (TURNS[what] !== undefined) life.spin = { turn: TURNS[what][0], tip: TURNS[what][1] };
  else if (!name.startsWith('journey-')) return omegaDoor.action?.(state, name, values, env);
  if (still) step(state, values, env);
  tell();
}

/** OMEGA with the whole's life past the map. */
export const lifeEngine: Engine<OmegaState> = {
  ...omegaDoor,
  step,
  render,
  action,
  press: (state, x, y, values, env, move) => {
    const life = LIVES.get(state);
    if (life === undefined || !away(life)) omegaDoor.press?.(state, x, y, values, life === undefined ? env : fitted(life, env), move);
  },
  probe: (state, x, y, values, env) => {
    const life = LIVES.get(state);
    return life !== undefined && away(life) ? null : (omegaDoor.probe?.(state, x, y, values, life === undefined ? env : fitted(life, env)) ?? null);
  },
  marks: (state, values, page) => {
    const life = LIVES.get(state);
    const env = life === undefined ? page : fitted(life, page);
    const marks = omegaDoor.marks?.(state, values, env) as object | undefined;
    if (marks !== undefined && life !== undefined) life.marks = marks;
    const says = life === undefined ? null : saysOf(state, life, env);
    const key = JSON.stringify(says);
    if (life === undefined || (says === null && life.told === '')) return marks;
    said = says;
    if (marks === undefined && key === life.told) return undefined;
    life.told = says === null ? '' : key;
    return says === null ? life.marks : { ...life.marks, marks: [], storms: undefined, web: says };
  },
};
export { wholeSize };
