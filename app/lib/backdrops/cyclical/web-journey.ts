import { pixel, type Engine, type EngineEnv, type Palette } from '../engine';
import type { Values } from '../knobs';
import { omegaDoor } from './block-door';
import type { OmegaState } from './dive';
import { newCaster, type Caster } from './web-cast';
import { atShape, eyeOf, focused, inAtLast, lensFor, lookOf, pointed, SIZES, turned, zoomed, type Stand, type V3 } from './web-eye';
import { DEPTHS, type Patch } from './web-hairs';
import type { Moment } from './web-moment';
import { aged, alongWith, glidesOn, layered, starsOf, depthOf, followed, following, layersOf, leastOf, NEAR, newNear, pointedNear, taken, untilOf, wanted, type Near } from './web-near';
import { nearest } from './web-cloth';
import { CYCLICAL_SEED, hash } from './rails';
import { fallingAt, fallingOf, type Look, type Shown } from './web-paint';
import { seatsOf, type Seats } from './web-galaxies';
import { placeOf, type Asked } from './web-places';
import { startHairsHelper, startWebHelper, type FromWebThread, type HairsHelper, type WebHelper } from './web-thread';
import { WEB_LY } from './map-width';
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
  /** Steps since the last picture. */
  steps: number;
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
  /** The galaxies the page has of its own (`web-galaxies.ts`), asked for by the door for places unless another list is; and how much of the shape there is at each. */
  seats: Seats | null;
  falls: Float32Array;
  /** Strands and hairs (`web-near.ts`): their helper, the block's ripples it goes on from, and those there. `none`: there can't be any. `steps`: how many the helper has been at the one asked for. */
  hairs: { helper: HairsHelper | null; none: boolean; first: { n: number; u: number; at: Float32Array; amp: number } | null; told: string; near: Near; steps: number; took: number; /** And for one that goes on from the last: a step alone. */ goesOn: number; /** What it is at is to follow on what is there. */ follows: boolean; /** The minute the helper has the block's own coarse run of. */ ready: number; until: number; /** How deep one was when what one steers at was last picked. */ picked: number };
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
const helping = new Set<{ end: () => void }>();
export function endWebHere(): void {
  for (const helper of helping) helper.end();
  helping.clear();
  said = null;
}
const newWeb = (): Web => ({ helper: null, waited: 0, failed: false, before: null, after: null, next: null, asked: 0, took: 0, minute: NaN, pace: 0, asks: true, steps: 0, at: NaN, places: null, turned: 0, shown: [], caster: null, stand: null, going: 0, to: null, held: null, spin: null, cut: null, come: 0, seats: null, falls: new Float32Array(0), hairs: { helper: null, none: false, first: null, told: '', near: newNear(), steps: 0, took: 0, goesOn: 0, follows: false, ready: NaN, until: NaN, picked: NaN }, picture: new Uint32Array(0), of: '', age: 0, told: '', lens: lensFor(16, 9), marks: { mode: 'smart', now: 0, rate: 1, marks: [] } });

const minuteOf = (state: OmegaState): number => state.cosmos.rails.f * 60;
const inHour = (minute: number): boolean => minute >= HOUR.from && minute <= HOUR.to;
const ofNow = (m: Moment | null, state: OmegaState): m is Moment => m !== null && m.n === state.cosmos.n && m.u === state.cosmos.u && m.spread === state.cosmos.spread;

/** What the caster shows: the moment before, and the one after while it goes over. */
function hold(web: Web): void {
  const { before, after } = web;
  web.caster ??= newCaster();
  const of = (m: Moment | null, late: boolean): Shown[] => (m === null ? [] : m.grains.map((grains, k) => web.shown.find((s) => s.grains === grains) ?? { grains, level: k as 0 | 1, falling: fallingOf(grains, m.centre.middle, (m.n * 2.39996) % 6.28318), late }).map((s) => ({ ...s, late })));
  web.shown = [...of(before, false), ...of(after, true)];
  web.caster.hold(web.shown);
  if (before !== null && web.seats !== null && before.places?.id === web.seats.id) {
    const { at: there } = before.places;
    const m = before.centre.middle;
    const u = (before.n * 2.39996) % 6.28318;
    web.falls = Float32Array.from(web.seats.light, (_, i) => fallingAt(nearest(there[i * 4] - m[0]), nearest(there[i * 4 + 1] - m[1]), nearest(there[i * 4 + 2] - m[2]), u));
  }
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
    web.helper = startWebHelper((reply) => hear(web, reply), ({ ripples }) => {
      // (Its own copy: the ripples themselves go on to the web's helper.)
      if (ripples.at[1] !== undefined) web.hairs.first = { n: ripples.n, u: ripples.u, at: ripples.at[1].slice(), amp: ripples.amp };
    });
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
  const own = -1 - cosmos.n;
  if (web.seats === null || web.seats.id !== own) web.seats = seatsOf(own, hash(CYCLICAL_SEED, 59, cosmos.u, cosmos.n));
  const { seats } = web;
  const say = (at: number): void => {
    web.asked = 0;
    web.helper?.ask({ u: cosmos.u, n: cosmos.n, spread: cosmos.spread, minute: at, places: web.places ?? { id: seats.id, q: seats.q, weigh: true } });
  };
  const last = web.after ?? web.before;
  if (!ofNow(last, state) || last.minute < minute - TURNS.far || last.minute > minute + 2 * TURNS.far) return say(now);
  // (So far on as the hour runs while the helper works, and a little: where the hour runs quicker than it can follow, its moments lie farther apart.)
  const long = Math.min(TURNS.far, Math.max(TURNS.step, Math.ceil((web.took * web.pace * 1.15) / TURNS.step) * TURNS.step));
  // (And always one ahead: it comes while the one before it is still being gone to.)
  const at = Math.min(HOUR.to, last.minute + TURNS.far, Math.max(last.minute, now + long) + long);
  if (at > last.minute && at >= minute) say(at);
}

/** A patch of strands has come, or none can. */
function hearHairs(web: Web, patch: Patch | null): void {
  const { hairs } = web;
  if (patch === null) {
    hairs.helper?.end();
    if (hairs.helper !== null) helping.delete(hairs.helper);
    Object.assign(hairs, { helper: null, none: true });
    return;
  }
  if (hairs.follows) hairs.goesOn = Math.max(hairs.steps, hairs.goesOn * 0.8);
  else if (patch.depth >= DEPTHS.first) hairs.took = Math.max(hairs.steps, hairs.took * 0.8);
  if (patch.depth < DEPTHS.first) {
    hairs.ready = patch.minute;
    hairs.until = patch.until;
    return;
  }
  // (Of a cycle that is over: let go.)
  if (web.before === null || patch.n !== web.before.n || patch.u !== web.before.u) return;
  if (hairs.follows) {
    hairs.near.next.push(patch);
    return;
  }
  taken(hairs.near, patch);
  web.caster?.strands(hairs.near.patches.map(({ shown }) => shown));
  web.of = '';
  web.asks = true;
}
/** The next patch asked for, about the place one steers at, if one is near enough to want it. */
function askHairs(web: Web, state: OmegaState, still: boolean): void {
  const { hairs, stand, before, caster } = web;
  if (hairs.none || stand === null || before === null || caster === null || !caster.kernel) return;
  if (hairs.near.names.size === 0 && web.seats !== null) hairs.near = newNear(web.seats);
  if (hairs.near.patches.some(({ patch }) => patch.n !== before.n || patch.u !== before.u)) {
    hairs.near = newNear(web.seats);
    caster.strands([]);
    web.of = '';
  }
  if (followed(hairs.near, minuteOf(state))) {
    caster.strands(hairs.near.patches.map(({ shown }) => shown));
    web.of = '';
  }
  if (aged(hairs.near, still)) caster.strands(hairs.near.patches.map(({ shown }) => shown));
  if (hairs.near.patches.some(({ shine }) => shine < 1)) web.of = '';
  if (hairs.helper?.busy() === true) {
    hairs.steps += 1;
    return;
  }
  const { first } = hairs;
  if (first === null || first.n !== before.n || first.u !== before.u) return;
  const { ahead } = eyeOf(stand);
  // (What one last steered at, while it is still in the picture; else the middle of it.)
  const steered = web.held ?? web.to;
  const off = steered === null ? [9] : [0, 1, 2].map((q) => steered[q] - stand.at[q] - ahead[q] * stand.size);
  const place = steered !== null && Math.hypot(...off) < 0.8 * stand.size ? steered : (stand.at.map((v, q) => v + ahead[q] * stand.size) as unknown as V3);
  const minute = minuteOf(state);
  const key = `${first.u} ${first.n}`;
  // (First of all, and before anybody steers at anything, what all of them go on from; and again while one stays far out and the hour runs on.)
  const early = hairs.told !== key || (hairs.near.patches.length === 0 && !(minute < hairs.until && hairs.ready <= minute + 2));
  const takes = 4 * hairs.took * web.pace;
  const missing = early ? { depth: 1, place } : wanted(hairs.near, stand, place);
  // (The helper goes on from one moment alone: once it has begun with the one to come, what else is wanted goes on from that, and those to come take over.)
  if (missing !== null && followed(hairs.near, minute, true)) {
    caster.strands(hairs.near.patches.map(({ shown }) => shown));
    return;
  }
  // (While one still steers it waits, as long as it can.)
  const goesOn = 4 * (hairs.goesOn === 0 ? hairs.took / 3 : hairs.goesOn) * web.pace;
  const after = missing === null ? following(hairs.near, minute, web.going === 0 && web.held === null ? 2.5 * goesOn : goesOn, HOUR.to) : null;
  const next = missing ?? (after === null ? null : { depth: after.depth, place: after.middle });
  if (next === null) return;
  hairs.follows = after !== null;
  // (The runs of one chain are of one minute: the one they begin with, and a little on, for by the time they are there the hour has run on.)
  const known = hairs.near.patches.find(({ patch, goes }) => !goes && patch.depth === next.depth - 1)?.patch;
  const begun = hairs.near.next[0];
  const at = after !== null ? (begun?.minute ?? after.until) : known !== undefined ? known.minute : !early && hairs.near.patches.length === 0 ? hairs.ready : Math.min(HOUR.to, Math.round((minute + Math.min(2, hairs.took * web.pace)) * 100) / 100);
  const until = after !== null ? (begun?.until ?? untilOf(at, takes, HOUR.to)) : known !== undefined ? known.until : !early && hairs.near.patches.length === 0 ? hairs.until : untilOf(at, takes, HOUR.to);
  if (hairs.helper === null) {
    hairs.helper = startHairsHelper((patch) => hearHairs(web, patch));
    if (hairs.helper === null) {
      hairs.none = true;
      return;
    }
    helping.add(hairs.helper);
  }
  hairs.steps = 0;
  hairs.helper.ask({ u: first.u, n: first.n, minute: at, until, ...(after === null ? {} : { follows: true }), place: next.place, depth: next.depth, ...(hairs.told === key ? {} : { first: first.at, amp: first.amp }) });
  hairs.told = key;
}
/** What one points at: the finest there is of it. */
const at = (web: Web, stand: Stand, x: number, y: number, w: number, h: number): V3 => pointedNear(web.hairs.near, stand, x, y, w, h) ?? pointed(web.shown, stand, x, y, w, h);

function step(state: OmegaState, values: Values, env: EngineEnv): void {
  const web = WEBS.get(state);
  if (web !== undefined) web.lens = lensFor(env.w, env.h);
  omegaDoor.step(state, values, web === undefined ? env : { ...env, pointer: null, trail: undefined });
  if (web === undefined) return;
  ask(web, state);
  web.steps += 1;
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
  askHairs(web, state, env.still === true);
  // (What one looks at goes its way, and one goes along with it: only how it gathers is seen, not that all of it drifts.)
  const drift = env.still === true ? null : alongWith(web.hairs.near, stand, minute - ran, minute);
  // (And where it glides from the page's web to where the woven one has it, one goes with it too.)
  const { ahead } = eyeOf(stand);
  const glides = glidesOn(web.hairs.near, stand, web.held ?? web.to ?? (stand.at.map((v, q) => v + ahead[q] * stand.size) as unknown as V3));
  const along = drift === null ? glides : glides === null ? drift : (drift.map((v, q) => v + glides[q]) as unknown as V3);
  if (along !== null) {
    const on = (p: V3): V3 => [p[0] + along[0], p[1] + along[1], p[2] + along[2]];
    web.stand = { ...stand, at: on(stand.at) };
    web.to = web.to === null ? null : on(web.to);
    web.held = web.held === null ? null : on(web.held);
    if (web.spin !== null) web.spin = { ...web.spin, about: on(web.spin.about) };
  }
  const least = leastOf(web.hairs.near, stand);
  if (web.to !== null && web.going !== 0) {
    // (Never at full speed against what isn't there yet: the nearer to it, the slower.)
    const left = Math.log((web.stand as Stand).size / least) / Math.log(4) / NEAR.slows;
    const most = web.going < 0 ? TURNS.most * Math.max(0.02, Math.min(1, left)) : TURNS.most;
    const by = env.still === true || Math.abs(web.going) < 0.002 ? web.going : Math.sign(web.going) * Math.min(most, Math.abs(web.going) * TURNS.soft);
    web.going -= by;
    Object.assign(web, zoomed(web.stand as Stand, web.to, Math.exp(by), before.centre.middle, least));
    if (by < 0 && (web.stand as Stand).size < SIZES.room) web.stand = focused(web.stand as Stand, web.to as V3, least);
    const now = web.stand as Stand;
    if ((by < 0 && inAtLast(now, least)) || (by > 0 && now.size >= SIZES.far)) web.going = 0;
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
    const minute = Number.isNaN(web.at) ? minuteOf(state) : web.at;
    const { base, over } = layersOf(web.hairs.near, stand, w, h, minute);
    const look = lookOf(stand, web.cut, web.before.centre.middle);
    const [a, b] = [web.before.places, (web.after ?? web.before).places];
    const held = web.seats !== null && a?.id === web.seats.id && b?.id === web.seats.id ? { seats: web.seats, a: a.at, b: b.at, turned: web.after === null ? 0 : web.turned, falls: web.falls, lives: a.lives } : null;
    web.caster.paint(web.picture, w, h, web.after === null ? 0 : web.turned, eyeOf(stand, w, h), layered(look, stand, w, h, over.layer ?? 0), web.before.scale, palette, BLACK, minute, base, over, starsOf(web.hairs.near, held, stand, w, h, look, minute, env.still === true || web.come < 1 ? Infinity : web.steps));
    web.steps = 0;
    web.of = web.hairs.near.rising ? '' : of;
    web.age = 0;
  }
  if (web.come >= 1) pixels.set(web.picture);
  else for (let y = 0, i = 0; y < h; y += 1) for (let x = 0; x < w; x += 1, i += 1) if (BAYER[(y & 3) * 4 + (x & 3)] < web.come) pixels[i] = web.picture[i];
}

function saysOf(state: OmegaState, web: Web): WebSays {
  const size = web.stand?.size ?? SIZES.far;
  const view = !inHour(minuteOf(state)) ? 'rest' : web.failed ? 'failed' : web.come < 1 ? 'wait' : size > (SIZES.far + SIZES.web) / 2 ? 'shape' : size > SIZES.room ? 'web' : 'room';
  // (The whole is drawn many times too small: a width is told only where one is in the map's own piece of it. A map is 2 billion light-years.)
  return { view, across: view === 'room' ? 2 * web.lens * size * WEB_LY : 0 };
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
    web.hairs.helper?.end();
    WEBS.delete(state);
    said = null;
    return;
  }
  web.asks = true;
  const { stand } = web;
  const [what, a = 0, b = 0] = name.split(' ').map((v, i) => (i === 0 ? v : Number(v))) as [string, number?, number?];
  if (stand !== null) {
    if (what === WEB.hold) {
      web.held = at(web, stand, a * env.w, b * env.h, env.w, env.h);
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
      // (And afresh as one comes nearer: what was one thread from afar is many, and a finer patch has them a little elsewhere.)
      const depth = depthOf(stand.size);
      const nearer = !(Math.abs(depth - web.hairs.picked) <= 0.2);
      if (web.going === 0 || web.to === null || p === null || env.trail !== undefined || nearer) web.hairs.picked = depth;
      if (web.hairs.picked === depth) web.to = at(web, stand, p?.x ?? env.w / 2, p?.y ?? env.h / 2, env.w, env.h);
      web.spin = null;
      web.going += Math.log(what.endsWith('in') ? TURNS.roll : 1 / TURNS.roll);
    } else if (what === 'left' || what === 'right' || what === 'up' || what === 'down') {
      const about = at(web, stand, env.w / 2, env.h / 2, env.w, env.h);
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
