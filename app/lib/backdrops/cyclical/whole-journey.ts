import { pixel, type Engine, type EngineEnv, type Palette } from '../engine';
import { EVEN_WHEEL, glide, glideSeen, wheelHeard, wheelStep } from '../even-wheel';
import type { Values } from '../knobs';
import { omegaDoor } from './block-door';
import { WIDTH, widthAt } from './cosmology';
import { shownScale } from './darkmatter';
import { darkAt } from './drawing-in';
import { ONE_CENTRE } from './ending-switch';
import type { OmegaState } from './dive';
import { H, movesAt, W } from './rails';
import { charted, fitBox, SURVEY_ACTION } from './survey';
import { askBody, endBody, newBodies, type Bodies } from './whole-body';
import type { Points } from './whole-points';
import { ballOf, type Ball } from './whole-dark';
import { fogAt, layFog } from './whole-fog';
import { laidOn, newPicture, sheetOf, type Picture, type Sheet } from './whole-paint';
import { ease, eyeOf, farOf, layerAt, mapAt, newPose, rolledIn, turned, VIEW, webAt, type Chart, type Free, type Pose } from './whole-view';
import { WHOLE, WHOLE_ACROSS, WHOLE_ON, WHOLE_WAITS } from './whole-words';

/**
 * THE WHOLE (`whole-words.ts`): OMEGA with a way on past the whole map. The chart (`survey.ts`) stands beneath it all the while, untouched. One roll out more and its picture shrinks away from the window's edges, and the body it is a
 * sheet of comes in about it, before it and behind it; at last all of it hangs in the dark, and the hand turns it. Rolled in again, or by W or ESC, one is home, and the chart stands as it was left. At the map itself this is OMEGA as it was:
 * its picture, its hand, its words.
 */
const PACE = {
  /** The chart is drawn anew for the way out at most once in so many pictures. */
  chart: 20,
  /** The most a step may go (without EVEN WHEEL: how soon, and how fast). */
  most: 0.05, soft: 0.09,
  /** Steps for the whole way home by W; how a turn let go of glides on, and how fast at most. */
  home: 66, glide: 0.94, spin: 0.05,
  /** Still on its way: so far the map gives. */
  gives: Math.log(1.06),
  /** Steps the body takes to come up once it is here. */
  comes: 40,
  /** Steps at the map after which what was made is let go of. */
  rests: 7200,
};
/** The growth in a file against the map's own (as the true map's tables have it: `true-map.ts`). */
const GROWS = 2;
/**
 * ONE MAY STAND OUTSIDE THROUGH A WHOLE CYCLE. The body of matter is asked for from `web` on, as its fog begins to clear (`whole-fog.ts`), until nothing is left: by `gone`, over the last of it, where no one dark has taken it all in (`?ending=1`). After that it is
 * black, then the crunch and the next opening are the map's own picture again. (Minutes of the hour.)
 */
export const SEEN = { web: 4.6, fades: 49.5, gone: 51 };

type Out = {
  bodies: Bodies;
  pose: Pose;
  /** Where the rolls send it; how fast it goes. */
  to: number;
  goes: number;
  home: { from: number; at: number; steps: number } | null;
  spin: { turn: number; tip: number } | null;
  hand: { x: number; y: number } | null;
  come: number;
  rests: number;
  sheet: Sheet | null;
  sheetAge: number;
  /** The map's own picture, for the fog to wear. */
  skin: Uint32Array;
  picture: Picture;
  /** What the last picture showed. */
  of: string;
};
const OUTS = new WeakMap<OmegaState, Out>();
const newOut = (): Out => ({ bodies: newBodies(), pose: newPose(), to: 0, goes: 0, home: null, spin: null, hand: null, come: 0, rests: 0, sheet: null, sheetAge: 0, skin: new Uint32Array(0), picture: newPicture(), of: '' });
/** For the checks. */
export const outOf = (state: OmegaState): Out | undefined => OUTS.get(state);
const away = (out: Out): boolean => out.pose.k > 0 || out.to > 0;
const minuteOf = (state: OmegaState): number => state.cosmos.rails.f * 60;
const inHour = (minute: number): boolean => minute >= SEEN.web && minute < SEEN.gone;
/** Whether there is something to stand outside of: the web's own hours need the body of this universe, the others the map's picture alone. */
const stands = (state: OmegaState, out: Out): boolean => !inHour(minuteOf(state)) || !(out.bodies.failed && out.bodies.asked === state.cosmos.n);
/** Whether all that is to be seen now is here. */
const readyNow = (state: OmegaState, out: Out): boolean => !inHour(minuteOf(state)) || out.bodies.here?.n === state.cosmos.n;

export function chartOf(state: OmegaState, env: EngineEnv): Chart {
  const { x0, y0, bw, bh } = fitBox(env.w, env.h, env.solids);
  const { cam } = state.cosmos.root;
  const per = Math.max(bw / W, bh / H);
  const near = (d: number, size: number): number => d - size * Math.round(d / size);
  return { x: near(cam.x - W / 2, W) + (env.w / 2 - x0 - bw / 2) / per, y: near(cam.y - H / 2, H) + (env.h / 2 - y0 - bh / 2) / per, per };
}

/** What the bars right across the window leave of its height (as `fitBox` has it). */
function freeOf({ w, h, solids }: EngineEnv): Free {
  let [top, foot] = [0, h];
  for (const each of solids) {
    if (each.x0 > 0 || each.x1 < w) continue;
    if (each.y0 <= 0 && each.y1 < h / 4) top = Math.max(top, each.y1);
    else if (each.y1 >= h && each.y0 > (h * 3) / 4) foot = Math.min(foot, each.y0);
  }
  return { mid: (top + foot) / 2, high: foot - top };
}

function atHome(out: Out): void {
  Object.assign(out, { pose: newPose(), to: 0, goes: 0, home: null, spin: null, hand: null, rests: 0, sheet: null, of: '' });
}
function goHome(out: Out, still: boolean, far: number): void {
  if (still) return atHome(out);
  if (out.home !== null) return;
  Object.assign(out, { home: { from: out.pose.k, at: 0, steps: Math.max(14, Math.round(PACE.home * Math.sqrt(Math.min(1, out.pose.k / far)))) }, to: 0, goes: 0, spin: null, hand: null });
}

/** The hand on the sky turns the whole as if it held it: pulled across the whole window, half a round. */
function turnByHand(out: Out, env: EngineEnv): void {
  const at = env.pointer;
  if (at === null || !at.down) {
    out.hand = null;
    return;
  }
  const was = out.hand;
  out.hand = { x: at.x, y: at.y };
  if (was === null) {
    out.spin = null;
    return;
  }
  const turn = (-(at.x - was.x) / env.w) * Math.PI;
  const tip = (-(at.y - was.y) / env.w) * Math.PI;
  if (turn === 0 && tip === 0) {
    out.spin = out.spin === null ? null : { turn: out.spin.turn * 0.7, tip: out.spin.tip * 0.7 };
    return;
  }
  out.pose = turned(out.pose, turn, tip);
  const fast = Math.max(1, Math.hypot(turn, tip) / PACE.spin);
  out.spin = { turn: turn / fast, tip: tip / fast };
}

function step(state: OmegaState, values: Values, env: EngineEnv): void {
  let out = OUTS.get(state);
  if (out === undefined) OUTS.set(state, (out = newOut()));
  const still = env.still === true;
  const past = away(out);
  // (While the whole map stands OMEGA's own step isn't taken, and with it the wheel's clock would stand: `survey.ts`.)
  if (EVEN_WHEEL.on && past && charted(state)) wheelStep();
  omegaDoor.step(state, values, past ? { ...env, pointer: null, trail: undefined } : env);
  // (The address asks for it, so it is fetched at once, and is there by the time one has rolled so far.)
  if (out.bodies.asked < 0 && out.rests <= PACE.rests) askBody(out.bodies, state.cosmos.n);
  if (!charted(state) || !stands(state, out)) {
    if (past && !charted(state)) atHome(out);
    else if (past) goHome(out, still, farOf(chartOf(state, env).per, freeOf(env).high));
    else out.rests += 1;
    if (out.rests > PACE.rests) endBody(out.bodies);
    if (!past || !charted(state)) return;
  } else {
    out.rests = past ? 0 : out.rests;
    askBody(out.bodies, state.cosmos.n);
    if (!past) return;
  }
  const chart = chartOf(state, env);
  const far = farOf(chart.per, freeOf(env).high);
  const ready = readyNow(state, out);
  out.come = !ready ? 0 : still ? 1 : Math.min(1, out.come + 1 / PACE.comes);
  let { k } = out.pose;
  if (out.home !== null) {
    out.home.at += 1;
    k = out.home.from * (1 - ease(out.home.at / out.home.steps));
    if (out.home.at >= out.home.steps) return atHome(out);
  } else {
    const goal = ready ? Math.min(far, out.to) : Math.min(Math.max(k, PACE.gives), PACE.gives * (1 - Math.exp(-out.to / PACE.gives / 2)));
    // (It counts how NEAR one is, so the way out has the sign turned. Null: no roll sent it there.)
    const by = EVEN_WHEEL.on && !still ? glide(out, 'near', -k, -goal, PACE.most * 60) : null;
    if (by !== null) {
      out.goes = -by - k;
      k = Math.max(0, Math.min(far, -by));
    } else {
      const was = k;
      const left = goal - k;
      const goes = Math.max(-PACE.most, Math.min(PACE.most, out.goes + PACE.soft * PACE.soft * left - 2 * PACE.soft * out.goes));
      const there = still || (Math.abs(left) < 2e-4 && Math.abs(goes) < 2e-4);
      out.goes = there ? 0 : goes;
      k = there ? goal : Math.max(0, Math.min(far, k + goes));
      if (EVEN_WHEEL.on) glideSeen(out, 'near', -was, -k, -goal);
    }
    if (k <= 2e-4 && out.to <= 0) return atHome(out);
  }
  out.pose = k < out.pose.k ? rolledIn(out.pose, k) : { ...out.pose, k };
  if (out.home !== null) return;
  turnByHand(out, env);
  if (out.hand !== null || out.spin === null) return;
  out.pose = turned(out.pose, out.spin.turn, out.spin.tip);
  out.spin = still || Math.hypot(out.spin.turn, out.spin.tip) < 2e-4 ? null : { turn: out.spin.turn * PACE.glide, tip: out.spin.tip * PACE.glide };
}

/** How strongly the universe burns at this moment (FRICTION, as the corner says it), against its best. */
const BEST = 0.8;
const litAt = (state: OmegaState): number => Math.min(1, Math.sqrt(Math.max(0, state.cosmos.rails.frictionNow) / BEST));

/** How wide the universe is now, against its widest. In steps, so that where one stands the picture can come to rest. */
const wideAt = (state: OmegaState): number => Math.round((widthAt(state.cosmos.rails.f) / WIDTH.widest) * 400) / 400;

/** The one dark inside it, where the page has asked for it: at the map's own centre, holding the same share of everything as it does there (`darkAt`). */
function darkNow(state: OmegaState, body: Points, grown: number): Ball | null {
  const { cycle, rails } = state.cosmos;
  const dark = darkAt(cycle, rails.f);
  return dark === null ? null : ballOf(body, grown, { x: dark.x - W / 2, y: dark.y - H / 2, inside: dark.inside });
}

/** What the whole hangs in: the dark of the site's darkest ground. */
const DARK = [3, 7, 5] as const;
function render(state: OmegaState, values: Values, pixels: Uint32Array, palette: Palette, env: EngineEnv): void {
  const out = OUTS.get(state);
  if (out === undefined || out.pose.k <= 0) return omegaDoor.render(state, values, pixels, palette, env);
  const { w, h } = env;
  const { k } = out.pose;
  const still = env.still === true;
  const chart = chartOf(state, env);
  const maps = mapAt(k);
  out.sheetAge += 1;
  const of = `${k} ${out.pose.turn} ${out.pose.tip} ${chart.x} ${chart.y} ${chart.per} ${w} ${h} ${out.come} ${env.ground} ${palette.orchid}`;
  const same = of === out.of;
  // (The map's own picture, which the way out carries along: as it was when one left, drawn anew only where one stands and it can still be seen.)
  if (maps > 0 && (out.sheet === null || out.sheet.w !== w || out.sheet.h !== h || still || (same && out.sheetAge > PACE.chart))) {
    const drawn = out.sheet?.w === w && out.sheet.h === h ? out.sheet.pixels : new Uint32Array(w * h);
    drawn.fill(0);
    omegaDoor.render(state, values, drawn, palette, { ...env, pointer: null });
    out.sheet = sheetOf(drawn, chart, w, h, env.ground ?? 0);
    out.sheetAge = 0;
  }
  if (maps <= 0) out.sheet = null;
  out.of = of;
  const ground = env.ground === undefined || env.ground === 0 ? pixel(0, 0, 0) : env.ground;
  const dark = ease(k / Math.log(1.35));
  const to = [0, 1, 2].map((c) => ((ground >>> (c * 8)) & 255) * (1 - dark) + DARK[c] * dark);
  const body = out.bodies.here?.n === state.cosmos.n ? out.bodies.here : null;
  const { f } = state.cosmos.rails;
  const grown = GROWS * movesAt(state.cosmos.n, f);
  const eye = eyeOf(chart, out.pose, h, freeOf(env), wideAt(state), body?.off);
  // (Nothing of the web in the fog, nor once it is all gone.)
  const minute = f * 60;
  const webs = !inHour(minute) ? 0 : ONE_CENTRE.on ? 1 : 1 - ease((minute - SEEN.fades) / (SEEN.gone - SEEN.fades));
  laidOn(out.picture, pixels, w, h, { body, grown, dark: body === null ? null : darkNow(state, body, grown), eye, layer: layerAt(k), lit: litAt(state), left: state.cosmos.rails.potentialLeft, light: webAt(k) * ease(out.come) * webs, sheet: maps > 0 ? out.sheet : null, maps, ground: to, still });
  const fog = fogAt(f) * webAt(k);
  if (fog <= 0) return;
  // (The map's picture of this very moment: what the fog's skin wears. It is boiling, so it is drawn for every picture.)
  if (out.skin.length !== w * h) out.skin = new Uint32Array(w * h);
  out.skin.fill(0);
  omegaDoor.render(state, values, out.skin, palette, { ...env, pointer: null });
  layFog(pixels, w, h, eye, body?.off ?? [0, 0], out.skin, skinOf(state, env, chart), fog, ground);
}

/** How the map's picture stands while the universe opens or draws into one (`drawChart` in `survey.ts`): it stays fitted till it is smaller than that by itself, about the window's middle, and goes round on every side. */
function skinOf(state: OmegaState, { w, h }: EngineEnv, chart: Chart): Chart {
  const scale = shownScale(state.cosmos.rails.f);
  if (scale >= 1) return chart;
  const { cam } = state.cosmos.root;
  return { x: cam.x - W / 2, y: cam.y - H / 2, per: Math.min(chart.per, Math.max(w / W, h / H) * scale) };
}

const OUTWARD: ReadonlySet<string> = new Set(['wheel-out', 'zoom-out']);
const INWARD: ReadonlySet<string> = new Set(['wheel-in', 'zoom-in']);
const TURNS: Readonly<Record<string, readonly [number, number]>> = { left: [0.03, 0], right: [-0.03, 0], up: [0, 0.03], down: [0, -0.03] };
function action(state: OmegaState, name: string, values: Values, env: EngineEnv): void {
  let out = OUTS.get(state);
  if (out === undefined) OUTS.set(state, (out = newOut()));
  if (name === WHOLE.on) return;
  const still = env.still === true;
  if (!away(out)) {
    if (!OUTWARD.has(name) || !charted(state) || !stands(state, out)) return omegaDoor.action?.(state, name, values, env);
    if (EVEN_WHEEL.on) {
      // (What was rolled before this one is none of its business.)
      wheelStep();
      wheelHeard(name);
    }
    Object.assign(out, { to: VIEW.notch, rests: 0, home: null, spin: null, hand: null });
    if (still) step(state, values, env);
    return;
  }
  const far = farOf(chartOf(state, env).per, freeOf(env).high);
  if (EVEN_WHEEL.on && (OUTWARD.has(name) || INWARD.has(name) || name === 'wide')) wheelHeard(name);
  if (OUTWARD.has(name)) {
    if (out.home !== null) Object.assign(out, { home: null, to: out.pose.k });
    out.to = Math.min(far, out.to + VIEW.notch);
  } else if (INWARD.has(name)) {
    // (The last notch in goes all the way.)
    out.to = out.home !== null ? 0 : Math.max(0, out.to - VIEW.notch);
    if (out.to < VIEW.notch * 0.6) out.to = 0;
  } else if (name === SURVEY_ACTION || name === 'wide') goHome(out, still, far);
  else if (TURNS[name] !== undefined) out.spin = { turn: TURNS[name][0], tip: TURNS[name][1] };
  else return omegaDoor.action?.(state, name, values, env);
  if (still) step(state, values, env);
}

const isAway = (state: OmegaState): boolean => {
  const out = OUTS.get(state);
  return out !== undefined && away(out);
};
/** OMEGA with the way on past the whole map. */
export const wholeEngine: Engine<OmegaState> = {
  ...omegaDoor,
  step,
  render,
  action,
  press: (state, x, y, values, env, move) => {
    if (!isAway(state)) omegaDoor.press?.(state, x, y, values, env, move);
  },
  probe: (state, x, y, values, env) => (isAway(state) ? null : (omegaDoor.probe?.(state, x, y, values, env) ?? null)),
  meters: (state, values, env) => {
    const had = omegaDoor.meters?.(state, values, env) ?? [];
    const out = OUTS.get(state);
    if (out === undefined) return had;
    // (At the whole map: that there is a way on, where there is one now.)
    if (!away(out)) return charted(state) && stands(state, out) ? [...had, { id: WHOLE_ON, label: 'ON', value: 1, most: 1, quiet: true }] : had;
    const { per } = chartOf(state, env);
    const across = (freeOf(env).high / per) * Math.exp(out.pose.k);
    return [...had, { id: WHOLE_ACROSS, label: 'ACROSS', value: Math.max(1, Math.round(across * 100)), most: 1000, quiet: true }, { id: WHOLE_WAITS, label: 'WAITS', value: readyNow(state, out) ? 0 : 1, most: 1, quiet: true }];
  },
  marks: (state, values, env) => {
    const marks = omegaDoor.marks?.(state, values, env);
    // (None of the map's marks out there.)
    return isAway(state) ? { mode: 'smart', now: 0, rate: 1, marks: [] } : marks;
  },
};
/** The helper's end, with the page. */
export function endWholeHere(state: OmegaState): void {
  const out = OUTS.get(state);
  if (out !== undefined) endBody(out.bodies);
  OUTS.delete(state);
}
