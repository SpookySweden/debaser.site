import { pixel, type Engine, type EngineEnv, type Palette } from '../engine';
import type { Values } from '../knobs';
import { omegaDoor } from './block-door';
import type { OmegaState } from './dive';
import { newCaster, type Caster } from './web-cast';
import { atShape, eyeOf, inAtLast, lensFor, lookOf, pointed, SIZES, turned, zoomed, type Stand, type V3 } from './web-eye';
import type { Moment } from './web-moment';
import { fallingOf, type Look, type Shown } from './web-paint';
import { placeOf, type Asked } from './web-places';
import { startWebHelper, type FromWebThread, type WebHelper } from './web-thread';
import { HOUR, WEB, type WebSays } from './web-words';

/**
 * THE WEB IN DEPTH on the screen (off unless asked for, `web-words.ts`): over today's OMEGA, which goes on beneath it untouched. Until the web
 * is made, where it can't be, and outside its part of the hour, the picture is today's; the web comes over it cell by cell, never through black.
 *
 * The wheel goes in to where one points, and out again; the last step out is the shape. The right button turns, about what one points at, with a
 * little glide; with SHIFT it moves a plane that cuts all before it away.
 */
/** `step`: minutes of the hour from one moment of the web to the next. `roll`: how much nearer a notch goes. `most`: the farthest a picture goes, however the wheel is spun (on the logarithm): so the light never jumps. `come`: steps in which the web comes over the map. `over`: the fewest steps one moment takes to go over into the next (fewer only where the hour itself runs quicker than that). `far`: moments farther apart than this many minutes are not run between. */
export const TURNS = { step: 0.25, roll: 0.8, soft: 0.12, most: 0.0135, glide: 0.93, come: 45, over: 180, far: 4, wait: 900, again: 12 };
type Web = {
  helper: WebHelper | null;
  waited: number;
  failed: boolean;
  before: Moment | null;
  after: Moment | null;
  /** The one after that, if it is made already: so that where the hour runs quicker than the helper works, the web still never stands. */
  next: Moment | null;
  /** How many steps the helper has been at the one asked for, and how many it took for the last; the minute at the last step, and minutes to a step. */
  asked: number;
  took: number;
  minute: number;
  pace: number;
  /** Motion off: whether a hand has asked for something since the last still. Else the web stands as it was shown, whatever the hour, though the page draws its still again. */
  asks: boolean;
  /** The minute it is shown at. */
  at: number;
  /** Places to be told of with every moment (`web-places.ts`): none yet. */
  places: Asked | null;
  turned: number;
  shown: Shown[];
  caster: Caster | null;
  stand: Stand | null;
  /** How far there still is to go in or out (on the logarithm), and about what. */
  going: number;
  to: V3 | null;
  held: V3 | null;
  spin: { turn: number; tip: number; about: V3 } | null;
  cut: Look['cut'];
  come: number;
  /** What was last painted, and for what. */
  picture: Uint32Array;
  of: string;
  age: number;
  told: string;
  /** The window's own lens. */
  lens: number;
  marks: object;
};
const WEBS = new WeakMap<OmegaState, Web>();
/** For the checks, and for a page whose sky is one still picture. */
export const webOf = (state: OmegaState): Web | undefined => WEBS.get(state);
let said: WebSays | null = null;
/** THE DOOR FOR PLACES: a list to be told of with every moment from the next on, and where its place `i` is now, in step with the picture (`placeOf`). */
export function askPlaces(state: OmegaState, places: Asked | null): void {
  const web = WEBS.get(state);
  if (web !== undefined) web.places = places;
}
export function placeNow(state: OmegaState, i: number, out: Float32Array | number[]): boolean {
  const web = WEBS.get(state);
  return web !== undefined && web.places !== null && placeOf(web, web.places.id, i, out);
}
export const webHere = (): WebSays | null => said;
const helping = new Set<WebHelper>();
export function endWebHere(): void {
  for (const helper of helping) helper.end();
  helping.clear();
  said = null;
}
const newWeb = (): Web => ({ helper: null, waited: 0, failed: false, before: null, after: null, next: null, asked: 0, took: 0, minute: NaN, pace: 0, asks: true, at: NaN, places: null, turned: 0, shown: [], caster: null, stand: null, going: 0, to: null, held: null, spin: null, cut: null, come: 0, picture: new Uint32Array(0), of: '', age: 0, told: '', lens: lensFor(16, 9), marks: { mode: 'smart', now: 0, rate: 1, marks: [] } });

const minuteOf = (state: OmegaState): number => state.cosmos.rails.f * 60;
const inHour = (minute: number): boolean => minute >= HOUR.from && minute <= HOUR.to;
const ofNow = (m: Moment | null, state: OmegaState): m is Moment => m !== null && m.n === state.cosmos.n && m.u === state.cosmos.u && m.spread === state.cosmos.spread;

/** What the caster shows: the moment before, and the one after while it goes over. */
function hold(web: Web): void {
  const { before, after } = web;
  web.caster ??= newCaster();
  const of = (m: Moment | null, late: boolean): Shown[] => (m === null ? [] : m.grains.map((grains, k) => web.shown.find((s) => s.grains === grains) ?? { grains, level: k as 0 | 1 | 2, falling: fallingOf(grains, m.centre.middle, (m.n * 2.39996) % 6.28318), late }).map((s) => ({ ...s, late })));
  web.shown = [...of(before, false), ...of(after, true)];
  web.caster.hold(web.shown);
  web.of = '';
}

function hear(web: Web, reply: FromWebThread): void {
  if (reply.type === 'failed') {
    web.failed = true;
    web.helper?.end();
    return;
  }
  if (reply.type !== 'moment') return;
  const m = reply.moment;
  // (What is made once a cycle doesn't count: the next one won't take that long.)
  web.took = Math.max(0, web.asked - m.ms[0] * 0.06);
  const last = web.after ?? web.before;
  const same = last !== null && last.n === m.n && last.u === m.u && last.spread === m.spread && m.minute > last.minute && m.minute - last.minute <= TURNS.far;
  if (!same) {
    web.asks = true;
    if (web.before === null || web.before.n !== m.n || web.before.u !== m.u) web.stand = null;
    web.before = m;
    web.after = null;
    web.next = null;
    web.turned = 0;
  } else if (web.after !== null) {
    web.next = m;
    return;
  } else {
    web.after = m;
    web.turned = 0;
  }
  web.stand ??= atShape(m.centre.middle, 0.35, 0.21);
  hold(web);
}

/** The next moment asked for, if the helper is free. */
function ask(web: Web, state: OmegaState): void {
  const minute = minuteOf(state);
  if (web.failed || !inHour(minute)) return;
  if (web.helper === null) {
    web.helper = startWebHelper((reply) => hear(web, reply));
    if (web.helper !== null) helping.add(web.helper);
    else {
      web.waited += 1;
      web.failed = web.waited > TURNS.wait;
      return;
    }
  }
  if (web.helper.busy()) {
    web.asked += 1;
    return;
  }
  if (web.next !== null) return;
  const now = Math.floor(minute / TURNS.step) * TURNS.step;
  const { cosmos } = state;
  const say = (at: number): void => {
    web.asked = 0;
    web.helper?.ask({ u: cosmos.u, n: cosmos.n, spread: cosmos.spread, minute: at, places: web.places });
  };
  const last = web.after ?? web.before;
  if (!ofNow(last, state) || last.minute < minute - TURNS.far || last.minute > minute + 2 * TURNS.far) return say(now);
  // (So far on as the hour runs while the helper works, and a little: where the hour runs quicker than it can follow, its moments lie farther apart.)
  const long = Math.min(TURNS.far, Math.max(TURNS.step, Math.ceil((web.took * web.pace * 1.15) / TURNS.step) * TURNS.step));
  // (And always one ahead: it comes while the one before it is still being gone to.)
  const at = Math.min(HOUR.to, last.minute + TURNS.far, Math.max(last.minute, now + long) + long);
  if (at > last.minute && at >= minute) say(at);
}

function step(state: OmegaState, values: Values, env: EngineEnv): void {
  const web = WEBS.get(state);
  if (web !== undefined) web.lens = lensFor(env.w, env.h);
  omegaDoor.step(state, values, web === undefined ? env : { ...env, pointer: null, trail: undefined });
  if (web === undefined) return;
  ask(web, state);
  const minute = minuteOf(state);
  const ran = minute - web.minute;
  if (ran > 0 && ran < 1) web.pace = web.pace === 0 ? ran : web.pace + (ran - web.pace) * 0.1;
  web.minute = minute;
  const there = ofNow(web.before, state) && inHour(minute) && web.stand !== null;
  web.come = Math.max(0, Math.min(1, web.come + (there ? 1 : -1) / (env.still === true ? 1 : TURNS.come)));
  const on = env.still !== true || web.asks;
  web.asks = false;
  if (on || !there) web.at = minute;
  if (on && web.before !== null && web.after !== null) {
    const goal = Math.max(0, Math.min(1, (minute - web.before.minute) / (web.after.minute - web.before.minute)));
    web.turned = Math.min(goal, env.still === true ? 1 : web.turned + Math.max(1 / TURNS.over, (3 * web.pace) / (web.after.minute - web.before.minute)));
    if (web.turned >= 1) {
      Object.assign(web, { before: web.after, after: web.next, next: null, turned: 0 });
      hold(web);
    }
  }
  const { stand, before } = web;
  if (stand === null || before === null) return;
  if (web.to !== null && web.going !== 0) {
    const by = env.still === true || Math.abs(web.going) < 0.002 ? web.going : Math.sign(web.going) * Math.min(TURNS.most, Math.abs(web.going) * TURNS.soft);
    web.going -= by;
    Object.assign(web, zoomed(stand, web.to, Math.exp(by), before.centre.middle));
    const now = web.stand as Stand;
    if ((by < 0 && inAtLast(now)) || (by > 0 && now.size >= SIZES.far)) web.going = 0;
  }
  if (web.spin !== null && web.held === null) {
    const { spin } = web;
    web.stand = turned(web.stand as Stand, spin.about, spin.turn, spin.tip);
    web.spin = env.still === true || Math.hypot(spin.turn, spin.tip) < 2e-4 ? null : { ...spin, turn: spin.turn * TURNS.glide, tip: spin.tip * TURNS.glide };
  }
}

/** What the web hangs in, whatever the page's own ground: the dark of the site's darkest one (`pixel(3, 7, 5)`). */
const BLACK = pixel(3, 7, 5);
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((v) => (v + 0.5) / 16);
function render(state: OmegaState, values: Values, pixels: Uint32Array, palette: Palette, env: EngineEnv): void {
  const web = WEBS.get(state);
  if (web === undefined || web.come < 1 || web.stand === null || web.before === null || web.caster === null) omegaDoor.render(state, values, pixels, palette, env);
  if (web === undefined || web.come <= 0 || web.stand === null || web.before === null || web.caster === null) return;
  const { w, h } = env;
  const { stand } = web;
  const of = `${stand.at.join()} ${stand.turn} ${stand.tip} ${stand.size} ${JSON.stringify(web.cut)} ${w} ${h} ${palette.orchid}`;
  web.age += 1;
  // (At rest one picture in so many is made afresh, for what the web itself does.)
  if (of !== web.of || web.age >= TURNS.again) {
    if (web.picture.length !== w * h) web.picture = new Uint32Array(w * h);
    web.caster.paint(web.picture, w, h, web.after === null ? 0 : web.turned, eyeOf(stand, w, h), lookOf(stand, web.cut, web.before.centre.middle), web.before.scale, palette, BLACK, Number.isNaN(web.at) ? minuteOf(state) : web.at);
    web.of = of;
    web.age = 0;
  }
  if (web.come >= 1) pixels.set(web.picture);
  else for (let y = 0, i = 0; y < h; y += 1) for (let x = 0; x < w; x += 1, i += 1) if (BAYER[(y & 3) * 4 + (x & 3)] < web.come) pixels[i] = web.picture[i];
}

function saysOf(state: OmegaState, web: Web): WebSays {
  const size = web.stand?.size ?? SIZES.far;
  const view = !inHour(minuteOf(state)) ? 'rest' : web.failed ? 'failed' : web.come < 1 ? 'wait' : size > (SIZES.far + SIZES.web) / 2 ? 'shape' : size > SIZES.room ? 'web' : 'room';
  // (The whole is drawn many times too small: a width is told only where one is in the map's own piece of it. A map is 2 billion light-years.)
  return { view, across: view === 'room' ? 2 * web.lens * size * 2e9 : 0 };
}

function action(state: OmegaState, name: string, values: Values, env: EngineEnv): void {
  let web = WEBS.get(state);
  if (name === WEB.on) {
    if (web === undefined) {
      endWebHere();
      web = newWeb();
      WEBS.set(state, web);
    }
    said = saysOf(state, web);
    return;
  }
  if (web === undefined) return omegaDoor.action?.(state, name, values, env);
  if (name === WEB.off) {
    web.helper?.end();
    WEBS.delete(state);
    said = null;
    return;
  }
  web.asks = true;
  const { stand } = web;
  const [what, a = 0, b = 0] = name.split(' ').map((v, i) => (i === 0 ? v : Number(v))) as [string, number?, number?];
  if (stand !== null) {
    if (what === WEB.hold) {
      web.held = pointed(web.shown, stand, a * env.w, b * env.h, env.w, env.h);
      web.spin = null;
      web.going = 0;
    } else if (what === WEB.turn && web.held !== null) {
      // (Pulled across the whole window: half a round.)
      const by = { turn: -a * Math.PI, tip: b * Math.PI * (env.h / env.w) };
      web.stand = turned(stand, web.held, by.turn, by.tip);
      web.spin = { ...by, about: web.held };
    } else if (what === WEB.cut && web.held !== null) {
      const { ahead } = eyeOf(stand);
      const depth = (p: V3): number => p[0] * ahead[0] + p[1] * ahead[1] + p[2] * ahead[2];
      const n: V3 = web.cut?.n ?? [-ahead[0], -ahead[1], -ahead[2]];
      // (The first pull sets it where the web begins, facing one; pulled back out before that it is gone.)
      const d = (web.cut?.d ?? -(depth(stand.at) + lookOf(stand).near)) - a * 2 * stand.size;
      const gone = -d < n.reduce((sum, v, q) => sum - v * stand.at[q], 0) + lookOf(stand).near * 0.5;
      web.cut = gone ? null : { n, d };
    } else if (what === WEB.let) {
      web.held = null;
      // (Motion off: no glide, not even one step of it.)
      if (env.still === true) web.spin = null;
    } else if (what === 'wheel-in' || what === 'zoom-in' || what === 'wheel-out' || what === 'zoom-out') {
      const p = what.startsWith('wheel') ? env.pointer : null;
      if (web.going === 0 || web.to === null || p === null || env.trail !== undefined) web.to = pointed(web.shown, stand, p?.x ?? env.w / 2, p?.y ?? env.h / 2, env.w, env.h);
      web.spin = null;
      web.going += Math.log(what.endsWith('in') ? TURNS.roll : 1 / TURNS.roll);
    } else if (what === 'left' || what === 'right' || what === 'up' || what === 'down') {
      const about = pointed(web.shown, stand, env.w / 2, env.h / 2, env.w, env.h);
      web.spin = { turn: what === 'left' ? 0.02 : what === 'right' ? -0.02 : 0, tip: what === 'up' ? -0.02 : what === 'down' ? 0.02 : 0, about };
    } else if (what === 'wide') {
      web.cut = null;
      web.to = web.before?.centre.middle ?? null;
      web.going = Math.log(SIZES.far / stand.size) + 0.01;
    }
  }
  if (env.still === true) step(state, values, env);
  said = saysOf(state, web);
}

/** OMEGA with the web over it. Off, it is OMEGA. */
export const webEngine: Engine<OmegaState> = {
  ...omegaDoor,
  step,
  render,
  action,
  press: (state, x, y, values, env, move) => {
    if (!WEBS.has(state)) omegaDoor.press?.(state, x, y, values, env, move);
  },
  probe: (state, x, y, values, env) => (WEBS.has(state) ? null : (omegaDoor.probe?.(state, x, y, values, env) ?? null)),
  marks: (state, values, env) => {
    const web = WEBS.get(state);
    const marks = omegaDoor.marks?.(state, values, env) as object | undefined;
    if (web === undefined) return marks;
    if (marks !== undefined) web.marks = marks;
    const says = saysOf(state, web);
    const key = JSON.stringify(says);
    if (marks === undefined && key === web.told) return undefined;
    web.told = key;
    return { ...web.marks, ...(web.come > 0 ? { marks: [], storms: undefined } : {}), web: says };
  },
};
