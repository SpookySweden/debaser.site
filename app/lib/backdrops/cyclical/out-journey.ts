import { pixel, type Engine, type EngineEnv, type Palette } from '../engine';
import type { Values } from '../knobs';
import { omegaDoor } from './block-door';
import type { OmegaState } from './dive';
import { BESIDES, chartOf, cutApart, dotsOf, drawnFor, dustOf, fallSome, inkSome, layDust, listed, newSheet, practiseDots, readied, roomFor, takeApart, type Sheet } from './out-map';
import { askWeb, clearSeats, endWeb, heldOf, inHour, minuteOf, newWeb, PACE, readyFor, turnWeb, type Web } from './out-web';
import { newSeated, seatsAt, seatSome, type Seated } from './out-seats';
import { clothLook, deepAt, farOf, freeAt, inkAt, lightAt, lookOut, newPose, OUT, rolledIn, ROLLS, standOf, type Chart, type Pose } from './out-view';
import { spreadOf, viewAt } from './sim';
import { charted, SURVEY_ACTION } from './survey';
import { wideAsked, wideDoor } from './under-door';
import type { Wide } from './under-pane';
import { joinedInked, type Dots } from './web-cast';
import { eyeOf, type Stand, type V3 } from './web-eye';
import { layersOf, starsOf, type Told } from './web-near';
import type { Look } from './web-paint';
import { ease } from './web-ripples';
import { HOMEWARD, ROLL, type WebSays } from './web-words';

/**
 * ONE MORE ROLL OUT (`JOURNEY.out`, `web-words.ts`; docs/lanes/one-more-roll/BRIEF.md): OMEGA with a way on past the whole map. The chart (`survey.ts`) stands beneath it all the while, untouched, and one roll more
 * takes the view out into the web the map lies in; ONE CAMERA (`out-view.ts`), and the map's own galaxies go along (`out-map.ts`). Rolled in again, or by W or ESC, one is home, and the chart stands as it was left.
 * At the map itself this is today's OMEGA: its picture, its hand, its words.
 */
const REST = { /** At rest one picture in so many is made afresh. */ again: 12, /** While its dust is to be seen the chart is drawn afresh: at rest once in so many pictures, on one for which nothing else is made (so little of it changes at a time); on the way only once it is as old as `old`. */ chart: 12, old: 270, /** Steps after one is home, or after the chart stood unused, till the helper and all it made are let go. */ home: 3600, unused: 18000, /** How much of a dot what stands before it may take. */ veils: 0.5, /** About how many points a picture has: so many, and so many a cell. */ points: 26_000, percell: 0.42, /** Where the map's own dust need not be laid, so many times more; and where it must, so much less. */ more: 1.25, less: 0.4, /** And the most light one has. */ dot: 1.4 };
type Out = {
  web: Web | null;
  /** ONE CLOTH (`JOURNEY.cloth`): the map's own woven patches and the whole box beyond them, in place of a web of its own; null: not wanted, or not there yet. And how much of it is there, for one who had to wait. */
  cloth: Wide | null;
  come: number;
  sheet: Sheet;
  /** Where each galaxy sits on the cloth. */
  seated: Seated;
  /** So many pictures of the way out have been practised. */
  practised: number;
  pose: Pose;
  /** How far the hand has rolled (on the logarithm): the view goes there. */
  to: number;
  /** How fast it goes there (a step). */
  goes: number;
  /** On the way home by itself: from where, and how many steps in, of how many. */
  home: { from: number; at: number; steps: number } | null;
  held: boolean;
  spin: { turn: number; tip: number } | null;
  /** Steps one has been home, and whether one was ever out. */
  rests: number;
  went: boolean;
  steps: number;
  age: number;
  of: string;
  /** Where the last picture was seen from. */
  from: string;
  picture: Uint32Array;
  chart: Chart;
  told: string;
  marks: object;
  /** A roll came before the web was there. */
  waits: boolean;
  /** THE BARS STEP ASIDE out there (`OmegaJourney.tsx`), and the chart keeps clear of them: so it is fitted as it was when one left, till they are back (`fitted`). `now`: what the page says of them now. */
  bars: { left: EngineEnv['solids']; now: EngineEnv['solids'] | null; steps: number } | null;
};
const newOut = (): Out => ({ web: null, cloth: null, come: 0, sheet: newSheet(), seated: newSeated(), practised: 0, pose: newPose(), to: 0, goes: 0, home: null, held: false, spin: null, rests: 0, went: false, steps: 0, age: 0, of: '', from: '', picture: new Uint32Array(0), chart: { x: 0.5, y: 0.25, per: 1 }, told: '', marks: { mode: 'smart', now: 0, rate: 1, marks: [] }, waits: false, bars: null });
const OUTS = new WeakMap<OmegaState, Out>();
/** For the checks. */
export const outOf = (state: OmegaState): Out | undefined => OUTS.get(state);
let live: Out | null = null;
let said: WebSays | null = null;
export const outHere = (): WebSays | null => said;
export function endOutHere(): void {
  if (live?.web != null) endWeb(live.web);
  live = null;
  said = null;
}
function outFor(state: OmegaState): Out {
  let out = OUTS.get(state);
  if (out === undefined) {
    endOutHere();
    out = newOut();
    OUTS.set(state, out);
    live = out;
  }
  return out;
}
/** Whether one is past the map at all. */
const away = (out: Out): boolean => out.pose.k > 0 || out.to > 0;
/** All of it let go: the helper, and what it made. */
function letGo(out: Out): void {
  if (out.web !== null) endWeb(out.web);
  Object.assign(out, { web: null, sheet: newSheet(), picture: new Uint32Array(0), of: '' });
}
/** At the map at once, whatever was on its way. */
function atHome(out: Out): void {
  if (away(out)) out.rests = 0;
  Object.assign(out.sheet, { w: 0, drawn: false, never: true });
  Object.assign(out, { pose: newPose(), to: 0, goes: 0, home: null, held: false, spin: null, waits: false, of: '' });
}
/** Sent home by itself. */
function goHome(out: Out, still: boolean, far: number): void {
  if (still) return atHome(out);
  if (out.home !== null) return;
  out.home = { from: out.pose.k, at: 0, steps: Math.max(12, Math.round(ROLLS.home * Math.sqrt(Math.min(1, out.pose.k / far)))) };
  Object.assign(out, { to: 0, goes: 0, held: false, spin: null, waits: false });
}

/** The same moment with the bars where they were as one left the map. */
function fitted(out: Out, env: EngineEnv, steps = 0): EngineEnv {
  const { bars } = out;
  if (bars === null) return env;
  if (!away(out)) {
    // (Home: the page tells of its bars anew within half a second. If they never went it says nothing new, and what it says is as it was.)
    bars.now ??= env.solids;
    bars.steps += steps;
    if (env.solids !== bars.now || bars.steps > 45) {
      out.bars = null;
      return env;
    }
  }
  return { ...env, solids: bars.left };
}

function step(state: OmegaState, values: Values, page: EngineEnv): void {
  const out = outFor(state);
  const env = fitted(out, page, 1);
  const still = env.still === true;
  const past = away(out);
  omegaDoor.step(state, values, past ? { ...env, pointer: null, trail: undefined } : env);
  const minute = minuteOf(state);
  const chart = charted(state);
  if (!chart || !inHour(minute)) {
    // (Left for a place by some other way, or the hour is over: the map's own again.)
    if (past) atHome(out);
    out.rests += 1;
    if (out.web !== null && (!inHour(minute) || out.rests > REST.home)) letGo(out);
    return;
  }
  if (!past) {
    out.rests += 1;
    if (out.rests > (out.went ? REST.home : REST.unused)) {
      if (out.web !== null) letGo(out);
      return;
    }
  }
  // (One cloth: the map tends it while it is drawn, and past the map this does.)
  const woven = wideAsked();
  const web = woven ? null : (out.web ??= newWeb());
  if (woven) {
    if (out.web !== null) endWeb(out.web);
    out.web = null;
    const door = wideDoor();
    out.cloth = (past ? door?.wideCloth(state.cosmos, { ...env, pointer: null }, viewAt(env.w, env.h, state.cosmos.root.cam, spreadOf(state.cosmos))) : door?.wideThere()) ?? null;
    out.come = out.cloth === null ? 0 : past && !still ? Math.min(1, out.come + 1 / PACE.comes) : 1;
  }
  if (web !== null) {
    askWeb(web, state, !past);
    // (It comes to one who has waited for it; to others it is there.)
    web.come = web.before === null ? 0 : past && !still ? Math.min(1, web.come + 1 / PACE.comes) : 1;
  }
  if (!past) return;
  out.steps += 1;
  if (web !== null) turnWeb(web, minute, still);
  out.chart = chartOf(state, env);
  const far = farOf(out.chart.per, env.w, env.h);
  const ready = web === null ? out.cloth !== null : readyFor(web, state);
  if (minute >= HOMEWARD || web?.failed === true) goHome(out, still, far);
  // (Rolled with the wheel, or by itself while the web is awaited: it gives, more and more slowly.)
  let { k } = out.pose;
  if (out.home !== null) {
    out.home.at += 1;
    k = out.home.from * (1 - ease(out.home.at / out.home.steps));
    if (out.home.at >= out.home.steps) return atHome(out);
  } else {
    const gives = Math.log(OUT.gives);
    const goal = ready ? Math.min(far, out.to) : Math.min(Math.max(k, gives), gives * (1 - Math.exp(-out.to / gives / 2)));
    out.waits = !ready;
    // (It sets off softly and comes to rest softly, and never goes past: so notch after notch is one even way.)
    const left = goal - k;
    const { soft, most } = ROLLS;
    const goes = Math.max(-most, Math.min(most, out.goes + soft * soft * left - 2 * soft * out.goes));
    const there = still || (Math.abs(left) < 2e-4 && Math.abs(goes) < 2e-4);
    out.goes = there ? 0 : goes;
    k = there ? goal : Math.max(0, Math.min(far, k + goes));
    if (k <= 2e-4 && out.to <= 0) return atHome(out);
  }
  if (k < out.pose.k) out.pose = rolledIn(out.pose, k);
  else out.pose = { ...out.pose, k };
  if (out.held) return;
  if (out.spin !== null) {
    turnBy(out, out.spin.turn, out.spin.tip);
    const { turn, tip } = out.spin;
    out.spin = still || Math.hypot(turn, tip) < 2e-4 ? null : { turn: turn * ROLLS.glide, tip: tip * ROLLS.glide };
  }
  // (At the shape what was slid glides back to the middle.)
  const { slide } = out.pose;
  if (k > far * 0.97 && Math.hypot(...slide) > 0) {
    const by = still || Math.hypot(...slide) < 1e-4 ? 0 : ROLLS.back;
    out.pose = { ...out.pose, slide: [slide[0] * by, slide[1] * by, slide[2] * by] };
  }
}
/** Turned about what one looks at. (Hardly at all right beside the map, and at the map not.) */
function turnBy(out: Out, turn: number, tip: number): void {
  const free = freeAt(out.pose.k);
  const { pose } = out;
  out.pose = { ...pose, turn: pose.turn + turn * free, tip: Math.max(-1.3, Math.min(1.1, pose.tip + tip * free)) };
}

/** What the web hangs in: the dark of the site's darkest ground. */
const BLACK = pixel(3, 7, 5);
/** The camera and what it sees of the web, for the checks too. */
export function viewNow(out: Out, w: number, h: number): { stand: Stand; look: Look; middle: V3 | null } {
  const middle = out.cloth?.centre ?? out.web?.before?.centre.middle ?? null;
  const stand = standOf(out.chart, out.pose, middle, w, h);
  return { stand, middle, look: { ...lookOut(stand, out.pose.k, middle), budget: (REST.points + REST.percell * w * h) * (1 - REST.less + (REST.more - 1 + REST.less) * ease((out.pose.k - Math.log(OUT.ink)) / 0.15)), gas: false, dot: REST.dot } };
}

const NONE = 0.1;
const NO_STARS = { at: new Float32Array(0), count: 0 };
/** On the way in the chart is drawn this much before its dust shows. */
const NEARS = 1.15;
/** The chart drawn afresh, and in the next picture taken apart; with motion off both at once. (Pictures of their own: nothing else is made for them, so none costs more than the rest.) */
function drawApart(state: OmegaState, out: Out, values: Values, palette: Palette, env: EngineEnv): void {
  const plain = (into: Uint32Array): void => omegaDoor.render(state, values, into, palette, { ...env, pointer: null });
  // (Of the woven cloth nothing is the map's own hand: that is drawn by itself, by this camera.)
  const draw = (into: Uint32Array): void => (wideAsked() ? wideDoor()?.withoutWeb(() => plain(into)) : plain(into));
  if (env.still === true) takeApart(out.sheet, state, out.chart, env.w, env.h, env, draw);
  else if (out.sheet.drawn) cutApart(out.sheet, state, out.chart, env);
  else drawnFor(out.sheet, state, out.chart, env.w, env.h, draw);
}
/** Whether it is time for that: the map's own dust is to be seen (or is about to be), and what there is of it is none, or old. `rests`: the view stands; `due`: a picture is to be made anyway. */
function stale({ sheet, pose: { k }, to }: Out, still: boolean, w: number, h: number, rests: boolean, due: boolean): boolean {
  if (sheet.w !== w || sheet.h !== h || sheet.drawn) return true;
  if (k >= Math.log(OUT.dust * (to < k ? NEARS : 1))) return false;
  return still || sheet.age >= (rests ? REST.chart * (due ? 2 : 1) : REST.old);
}

/** The cloth as this camera sees it, into `out.picture`; `joins`: whose light goes into it. */
function clothInto(out: Out, { near, caster, centre }: Wide, state: OmegaState, palette: Palette, w: number, h: number, still: boolean, joins: readonly Dots[]): void {
  const { stand, look } = viewNow(out, w, h);
  const minute = minuteOf(state);
  const { pose, chart, to } = out;
  // (Where the view stands once it is so many times as wide: along the way it goes, and no farther than the hand has rolled.)
  const on: NonNullable<Told['on']> = (wider) => {
    const k = wider > 1 ? Math.min(Math.max(pose.k, to), pose.k + Math.log(wider)) : Math.max(Math.min(pose.k, out.home === null ? to : 0), pose.k + Math.log(wider));
    const its = standOf(chart, k < pose.k ? rolledIn(pose, k) : { ...pose, k }, centre, w, h);
    // (Where the shape has no end in the window yet that is said too, or the one of now would stay.)
    return { stand: its, seen: { ends: undefined, ...clothLook(k, lookOut(its, k, centre).open, centre) } };
  };
  const { over } = layersOf(near, stand, w, h, minute, { square: false, on, ...clothLook(out.pose.k, look.open, centre), ink: { palette, ground: BLACK, minute }, atOnce: still });
  caster.glide(out.picture, w, h, over.rests ?? [], BLACK);
  for (const list of joins) joinedInked(out.picture, w, list, palette);
}
/** Each galaxy to its own strand of the newest picture of the cloth: a share of them for every picture. */
function seat({ cosmos: { u, n, cycle, rails } }: OmegaState, out: Out, stand: Stand): void {
  const { k } = out.pose;
  if (seatsAt(k)) seatSome(out.seated, `${u} ${n}`, cycle.matter.n, out.cloth?.near.rest.made ?? [], stand, rails.matterX, rails.matterY, rails.matterIn, out.sheet.deep, ease(k / Math.log(OUT.deep)), k < BESIDES, Math.max(1, out.steps));
}
function paint(state: OmegaState, out: Out, palette: Palette, env: EngineEnv): void {
  const { w, h } = env;
  const { sheet, web } = out;
  const { k } = out.pose;
  const pixels = out.picture;
  const { stand, look } = viewNow(out, w, h);
  // (While its own dust shows the map's galaxies have the inks it was drawn in; past that they are gone through a few a picture.)
  if (k >= Math.log(OUT.dust * NEARS)) sheet.age = Infinity;
  if (k >= Math.log(OUT.dust)) inkSome(sheet, state);
  const ground = env.ground === undefined || env.ground === 0 ? pixel(0, 0, 0) : env.ground;
  const minute = minuteOf(state);
  const about = out.cloth?.centre ?? out.web?.before?.centre.middle;
  if (look.open < 1 && about !== undefined) fallSome(sheet, state, about);
  const come = out.cloth !== null ? ease(out.come) : web === null || !readyFor(web, state) ? 0 : ease(web.come);
  const joins = inkAt(k, out.cloth !== null) * come;
  if (out.cloth !== null) seat(state, out, stand);
  const dots = dotsOf(sheet, state, out.chart, stand, k, w, h, look.open, joins, out.cloth === null ? null : out.seated);
  if (out.cloth !== null) {
    pixels.fill(BLACK);
    clothInto(out, out.cloth, state, palette, w, h, env.still === true, [dots, dustOf(sheet, out.chart, stand, k, w, h, ground, joins)]);
  } else if (web === null || web.before === null || come <= 0) {
    pixels.fill(BLACK);
  } else {
    clearSeats(web, state, out.chart.per);
    // (Beside the map, where only a thin layer is in, the web's own galaxies are not looked for: they come up from none.)
    if (k < NONE) web.near.lit.fill(0);
    const stars = k < NONE ? NO_STARS : starsOf(web.near, heldOf(web), stand, w, h, look, minute, env.still === true ? Infinity : out.steps);
    // (Of the depth that is not in yet its galaxies are not either.)
    const deep = deepAt(k);
    if (deep < 1) for (let i = 0; i < stars.count; i += 1) {
      const d = stars.at[i * 5 + 4];
      const inLayer = Math.min(ease((d - look.near) / Math.max(1e-6, look.clear - look.near)), Math.exp(-Math.max(0, d - look.from) / look.haze));
      stars.at[i * 5 + 2] *= inLayer;
    }
    web.caster.paint(pixels, w, h, web.after === null ? 0 : web.turned, eyeOf(stand, w, h), look, { light: web.before.scale.light * lightAt(k) * come }, palette, BLACK, minute, 1, [], null, [listed(dots, stars), dustOf(sheet, out.chart, stand, k, w, h, ground, joins)]);
  }
  layDust(sheet, pixels, out.chart, stand, k, w, h, ground, BLACK, joins, out.cloth !== null);
  (out.cloth?.caster ?? web?.caster)?.dots(pixels, w, h, dots, REST.veils * deepAt(k));
}

function render(state: OmegaState, values: Values, pixels: Uint32Array, palette: Palette, page: EngineEnv): void {
  const out = OUTS.get(state);
  const env = out === undefined ? page : fitted(out, page);
  const { w, h } = env;
  if (out !== undefined && out.picture.length !== w * h) out.picture = new Uint32Array(w * h);
  if (out === undefined || out.pose.k <= 0) {
    const door = out !== undefined && wideAsked() && charted(state) && inHour(minuteOf(state)) ? wideDoor() : null;
    if (out === undefined || door === null || door.wideThere() === null) return omegaDoor.render(state, values, pixels, palette, env);
    // THE WHOLE MAP STANDS IN THE CLOTH IT IS A PIECE OF: its galaxies and what else is its own are drawn as ever, and under them the web by the way out's camera, which has beyond the map's faces what truly lies there.
    door.withoutWeb(() => omegaDoor.render(state, values, pixels, palette, env));
    out.chart = chartOf(state, env);
    out.cloth = door.wideCloth(state.cosmos, env, viewAt(w, h, state.cosmos.root.cam, spreadOf(state.cosmos)));
    if (out.cloth === null) return;
    clothInto(out, out.cloth, state, palette, w, h, env.still === true, []);
    // (Each galaxy's seat, and the room for them all, before anybody rolls: the first notch has enough to do.)
    seat(state, out, viewNow(out, w, h).stand);
    roomFor(out.sheet, state.cosmos.cycle.matter.n);
    if (!readied(out.sheet, state, out.cloth.centre) && practiseDots(state, out.chart, viewNow(out, w, h).stand, w, h, out.seated, out.practised)) out.practised += 1;
    const ground = env.ground === undefined || env.ground === 0 ? 0 : env.ground;
    for (let i = 0; i < pixels.length; i += 1) if (pixels[i] === 0 || pixels[i] === ground) pixels[i] = out.picture[i];
    // (The first pictures of the way out are the last one of the map.)
    out.picture.set(pixels);
    return;
  }
  const { pose, chart } = out;
  const of = `${pose.k} ${pose.turn} ${pose.tip} ${pose.slide.join()} ${chart.x} ${chart.y} ${chart.per} ${w} ${h} ${palette.orchid}`;
  out.age += 1;
  out.sheet.age += 1;
  const rests = of === out.from;
  const due = of !== out.of || out.age >= REST.again;
  out.from = of;
  // (A moment of the web has just been taken in, which costs half a picture: the last one stands for this once.)
  const taken = out.web?.fresh === true && env.still !== true && !out.sheet.never;
  if (out.web !== null) out.web.fresh = false;
  if (taken) {
    out.of = '';
    pixels.set(out.picture);
    return;
  }
  if (stale(out, env.still === true, w, h, rests, due)) {
    const anew = out.sheet.w !== w || out.sheet.h !== h;
    const early = out.pose.k < 0.05;
    drawApart(state, out, values, palette, env);
    // (The first two pictures of the way out are the chart's own. Later on the last one stands two sixtieths of a second longer.)
    if (early && env.still !== true && (anew || out.sheet.never) && !wideAsked()) out.picture.set(out.sheet.chart);
    if (out.sheet.age === 0) out.sheet.never = false;
    if (env.still !== true && (!anew || early)) {
      if (due) out.of = '';
      pixels.set(out.picture);
      return;
    }
  }
  if (due) {
    paint(state, out, palette, env);
    out.steps = 0;
    out.age = 0;
    // (While something comes, every picture anew: so it comes evenly.)
    const { web } = out;
    out.of = (out.cloth !== null && (out.cloth.near.rest.goes || out.come < 1)) || (web !== null && (web.near.rising || web.come < 1 || (web.before?.first === true && web.after !== null))) ? '' : of;
  }
  pixels.set(out.picture);
}

function saysOf(state: OmegaState, out: Out, env: EngineEnv): WebSays | null {
  if (!away(out)) return null;
  if (out.waits) return { view: 'wait', across: 0 };
  return { view: out.pose.k > farOf(out.chart.per, env.w, env.h) * 0.96 ? 'shape' : 'out', across: 0 };
}

const OUTWARD: ReadonlySet<string> = new Set(['wheel-out', 'zoom-out']);
const INWARD: ReadonlySet<string> = new Set(['wheel-in', 'zoom-in']);
const TURNS: Readonly<Record<string, readonly [number, number]>> = { left: [0.02, 0], right: [-0.02, 0], up: [0, -0.02], down: [0, 0.02] };
function action(state: OmegaState, name: string, values: Values, page: EngineEnv): void {
  const out = outFor(state);
  const env = fitted(out, page);
  const still = env.still === true;
  const tell = (): void => {
    said = saysOf(state, out, env);
  };
  if (name === ROLL.off) {
    atHome(out);
    letGo(out);
    OUTS.delete(state);
    endOutHere();
    return;
  }
  if (name === ROLL.on) return tell();
  const minute = minuteOf(state);
  if (!away(out)) {
    if (OUTWARD.has(name) && charted(state) && inHour(minute) && minute < HOMEWARD && out.web?.failed !== true) {
      Object.assign(out, { to: ROLLS.notch, went: true, rests: 0, held: false, spin: null, home: null, bars: { left: env.solids, now: null, steps: 0 } });
      if (still) step(state, values, env);
      return tell();
    }
    if (name.startsWith('journey-')) return;
    return omegaDoor.action?.(state, name, values, env);
  }
  const far = farOf(out.chart.per, env.w, env.h);
  const [what, a = 0, b = 0] = name.split(' ').map((v, i) => (i === 0 ? v : Number(v))) as [string, number?, number?];
  if (OUTWARD.has(what)) {
    if (out.home !== null && minute < HOMEWARD) Object.assign(out, { home: null, to: out.pose.k });
    out.to = Math.min(far, out.to + ROLLS.notch);
  } else if (INWARD.has(what)) {
    // (The last notch in goes all the way: nothing stands between the map and the way out.)
    out.to = out.home !== null ? 0 : Math.max(0, out.to - ROLLS.notch);
    if (out.to < ROLLS.notch * 0.6) out.to = 0;
  } else if (what === SURVEY_ACTION || what === 'wide') goHome(out, still, far);
  else if (what === ROLL.hold) Object.assign(out, { held: true, spin: null });
  else if (what === ROLL.turn && out.home === null) {
    // (Pulled across the whole window: half a round.)
    const spin = { turn: -a * Math.PI, tip: b * Math.PI * (env.h / env.w) };
    turnBy(out, spin.turn, spin.tip);
    // (It glides on as fast as it was let go, a hasty pull no faster than so much a step.)
    const fast = Math.max(1, Math.hypot(spin.turn, spin.tip) / ROLLS.spin);
    out.spin = { turn: spin.turn / fast, tip: spin.tip / fast };
  } else if (what === ROLL.slide && out.home === null) {
    const { right, down, lens } = eyeOf(viewNow(out, env.w, env.h).stand, env.w, env.h);
    const by = 2 * lens * viewNow(out, env.w, env.h).stand.size * freeAt(out.pose.k);
    const [u, v] = [-a * by, (-b * by * env.h) / env.w];
    const { slide } = out.pose;
    const to = slide.map((s, q) => s + right[q] * u + down[q] * v);
    // (No farther than that some of it is still in the picture.)
    const long = Math.hypot(...to);
    const k = long > 0.9 ? 0.9 / long : 1;
    out.pose = { ...out.pose, slide: [to[0] * k, to[1] * k, to[2] * k] };
  } else if (what === ROLL.let) {
    out.held = false;
    if (still) out.spin = null;
  } else if (TURNS[what] !== undefined) out.spin = { turn: TURNS[what][0], tip: TURNS[what][1] };
  else if (!name.startsWith('journey-')) return omegaDoor.action?.(state, name, values, env);
  if (still) step(state, values, env);
  tell();
}

/** OMEGA with the way on past the whole map. */
export const outEngine: Engine<OmegaState> = {
  ...omegaDoor,
  step,
  render,
  action,
  press: (state, x, y, values, env, move) => {
    const out = OUTS.get(state);
    if (out === undefined || !away(out)) omegaDoor.press?.(state, x, y, values, out === undefined ? env : fitted(out, env), move);
  },
  probe: (state, x, y, values, env) => {
    const out = OUTS.get(state);
    return out !== undefined && away(out) ? null : (omegaDoor.probe?.(state, x, y, values, out === undefined ? env : fitted(out, env)) ?? null);
  },
  marks: (state, values, page) => {
    const out = OUTS.get(state);
    const env = out === undefined ? page : fitted(out, page);
    const marks = omegaDoor.marks?.(state, values, env) as object | undefined;
    if (marks !== undefined && out !== undefined) out.marks = marks;
    const says = out === undefined ? null : saysOf(state, out, env);
    const key = JSON.stringify(says);
    if (out === undefined || (says === null && out.told === '')) return marks;
    said = says;
    if (marks === undefined && key === out.told) return undefined;
    out.told = says === null ? '' : key;
    // (None of the map's marks out there. Home again they are back, and nothing is said.)
    return says === null ? out.marks : { ...out.marks, marks: [], storms: undefined, web: says };
  },
};
