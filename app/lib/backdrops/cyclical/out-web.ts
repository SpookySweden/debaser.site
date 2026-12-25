import type { OmegaState } from './dive';
import { newCaster, type Caster } from './web-cast';
import { nearest } from './web-cloth';
import { seatsOf, type Seats } from './web-galaxies';
import type { Moment } from './web-moment';
import { newNear, type Held, type Near } from './web-near';
import { fallingAt, fallingOf, type Shown } from './web-paint';
import { CYCLICAL_SEED, H, hash, W } from './rails';
import { startWebHelper, type FromWebThread, type WebHelper } from './web-thread';
import { HOUR } from './web-words';

/**
 * ONE MORE ROLL OUT, the web it goes out into: moments of it asked of the helper as the hour runs, one ahead of the other, and held for the picture. (As `web-journey.ts` does for `?journey=1`; this one has no
 * strands.)
 */
/** Minutes of the hour from one moment to the next while one only stands at the map (`rests`) and while one is out (`step`), the most between two that are run between, and in how many steps the one goes over into the next at least. */
export const PACE = { rests: 2, step: 0.25, far: 4, over: 180, wait: 900, /** Steps in which the web comes, if one had to wait for it at the roll. */ comes: 45 };
export type Web = {
  helper: WebHelper | null;
  waited: number;
  failed: boolean;
  before: Moment | null;
  after: Moment | null;
  next: Moment | null;
  turned: number;
  asked: number;
  took: number;
  minute: number;
  pace: number;
  shown: Shown[];
  caster: Caster;
  seats: Seats | null;
  near: Near;
  falls: Float32Array;
  /** For which cycle the seats that stand on a galaxy of the map are left out. */
  cleared: string;
  /** What it holds has changed since the last picture. */
  fresh: boolean;
  /** How much of it is there: all, but for the second in which it comes to one who has waited for it. */
  come: number;
};
export const newWeb = (): Web => ({ helper: null, waited: 0, failed: false, before: null, after: null, next: null, turned: 0, asked: 0, took: 0, minute: NaN, pace: 0, shown: [], caster: newCaster(), seats: null, near: newNear(), falls: new Float32Array(0), cleared: '', fresh: false, come: 0 });
export function endWeb(web: Web): void {
  web.helper?.end();
  web.helper = null;
}
export const minuteOf = (state: OmegaState): number => state.cosmos.rails.f * 60;
export const inHour = (minute: number): boolean => minute >= HOUR.from && minute <= HOUR.to;
const isOf = (m: Moment | null, { cosmos }: OmegaState): m is Moment => m !== null && m.n === cosmos.n && m.u === cosmos.u && m.spread === cosmos.spread;
/** Whether there is a web of this very hour to go out into. */
export const readyFor = (web: Web, state: OmegaState): boolean => isOf(web.before, state) && inHour(minuteOf(state)) && Math.abs((web.after ?? web.before).minute - minuteOf(state)) <= PACE.far + 1;

function hold(web: Web): void {
  const { before, after } = web;
  const of = (m: Moment | null, late: boolean): Shown[] => (m === null ? [] : m.grains.map((grains, k) => ({ ...(web.shown.find((s) => s.grains === grains) ?? { grains, level: k as 0 | 1, falling: fallingOf(grains, m.centre.middle, (m.n * 2.39996) % 6.28318) }), late })));
  web.shown = [...of(before, false), ...of(after, true)];
  web.caster.hold(web.shown);
  if (before !== null && web.seats !== null && before.places?.id === web.seats.id) {
    const { at } = before.places;
    const m = before.centre.middle;
    const u = (before.n * 2.39996) % 6.28318;
    web.falls = Float32Array.from(web.seats.light, (_, i) => fallingAt(nearest(at[i * 4] - m[0]), nearest(at[i * 4 + 1] - m[1]), nearest(at[i * 4 + 2] - m[2]), u));
  }
  web.fresh = true;
}

function hear(web: Web, reply: FromWebThread): void {
  if (reply.type === 'failed') {
    web.failed = true;
    endWeb(web);
    return;
  }
  if (reply.type !== 'moment') return;
  const m = reply.moment;
  if (m.first !== true) web.took = Math.max(0, web.asked - m.ms[0] * 0.06);
  const last = web.after ?? web.before;
  // (THE FINE CLOTH TAKES OVER from the first, box by box, where that stands: it is the same web.)
  if (last?.first === true && last.n === m.n && last.u === m.u && last.spread === m.spread) {
    Object.assign(web, { after: m, turned: 0 });
    hold(web);
    return;
  }
  const goesOn = last !== null && last.n === m.n && last.u === m.u && last.spread === m.spread && m.minute > last.minute && m.minute - last.minute <= PACE.far;
  if (!goesOn) Object.assign(web, { before: m, after: null, next: null, turned: 0 });
  else if (web.after !== null) {
    web.next = m;
    return;
  } else Object.assign(web, { after: m, turned: 0 });
  hold(web);
}

/** Where the map's galaxies are now, for the web to be bent to. */
function mapOf({ cosmos: { rails: { matterX, matterY, matterIn } } }: OmegaState): Float32Array {
  return Float32Array.from({ length: matterX.length * 2 }, (_, k) => (matterIn[k >> 1] === 1 ? NaN : (k & 1 ? matterY : matterX)[k >> 1]));
}
/** The next moment asked for, if the helper is free. `rests`: nobody is out there: one now and then is enough. */
export function askWeb(web: Web, state: OmegaState, rests: boolean): void {
  const minute = minuteOf(state);
  const ran = minute - web.minute;
  if (ran > 0 && ran < 1) web.pace = web.pace === 0 ? ran : web.pace + (ran - web.pace) * 0.1;
  web.minute = minute;
  if (web.failed || !inHour(minute)) return;
  // (Nobody sees the first cloth: the fine one stands in its place at once.)
  if (rests && web.before?.first === true && web.after !== null) {
    Object.assign(web, { before: web.after, after: null, next: null, turned: 0 });
    hold(web);
  }
  if (web.helper === null) {
    web.helper = startWebHelper((reply) => hear(web, reply), undefined, true);
    if (web.helper === null) {
      // (Where its thread is made may still be on its way.)
      web.waited += 1;
      web.failed = web.waited > PACE.wait;
      return;
    }
  }
  if (web.helper.busy()) {
    web.asked += 1;
    return;
  }
  if (web.next !== null) return;
  const { cosmos } = state;
  const own = -1 - cosmos.n;
  if (web.seats === null || web.seats.id !== own) {
    web.seats = seatsOf(own, hash(CYCLICAL_SEED, 59, cosmos.u, cosmos.n));
    web.near = newNear(web.seats);
  }
  const { seats } = web;
  const say = (at: number): void => {
    web.asked = 0;
    web.helper?.ask({ u: cosmos.u, n: cosmos.n, spread: cosmos.spread, minute: at, map: mapOf(state), places: { id: seats.id, q: seats.q, weigh: true, dice: seats.dice } });
  };
  const now = Math.floor(minute / PACE.step) * PACE.step;
  const last = web.after ?? web.before;
  if (!isOf(last, state) || last.minute < minute - PACE.far || last.minute > minute + 2 * PACE.far) return say(now);
  if (rests) {
    if (minute - last.minute < PACE.rests) return;
    // (Nobody sees it: it needn't be gone to.)
    if (web.after !== null) {
      Object.assign(web, { before: last, after: null, next: null, turned: 0 });
      hold(web);
    }
  }
  const long = Math.min(PACE.far, Math.max(PACE.step, Math.ceil((web.took * web.pace * 1.15) / PACE.step) * PACE.step));
  const at = Math.min(HOUR.to, last.minute + PACE.far, Math.max(last.minute, now + long) + long);
  if (at > last.minute && at >= minute) say(at);
}

/** A step of the way from one moment over into the next. */
export function turnWeb(web: Web, minute: number, still: boolean): void {
  if (web.before === null || web.after === null) return;
  const goal = web.before.first === true ? 1 : Math.max(0, Math.min(1, (minute - web.before.minute) / (web.after.minute - web.before.minute)));
  web.turned = Math.min(goal, still ? 1 : web.turned + (web.before.first === true ? 1 / PACE.over : Math.max(1 / PACE.over, (3 * web.pace) / (web.after.minute - web.before.minute))));
  if (web.turned < 1) return;
  Object.assign(web, { before: web.after, after: web.next, next: null, turned: 0 });
  hold(web);
}

/** The web's own galaxies as `starsOf` reads them. */
export function heldOf(web: Web): Held | null {
  const [a, b] = [web.before?.places, (web.after ?? web.before)?.places];
  if (web.seats === null || a == null || b == null || a.id !== web.seats.id || b.id !== web.seats.id) return null;
  return { seats: web.seats, a: a.at, b: b.at, turned: web.after === null ? 0 : web.turned, falls: web.falls, lives: a.lives };
}
/**
 * In the map's own block a galaxy of the web is left out where one of the map's stands within two cells of it. Settled once a cycle, so none goes on and off. (THE NEXT STEP, ONE LIST FOR ALL, goes here: then the
 * map's galaxies are the block's own at every depth, and nothing is left out.)
 */
export function clearSeats(web: Web, state: OmegaState, per: number): void {
  const held = heldOf(web);
  const { cosmos } = state;
  const key = `${cosmos.u} ${cosmos.n} ${per}`;
  if (held === null || web.cleared === key) return;
  web.cleared = key;
  const [nx, ny] = [Math.ceil(W * per), Math.ceil(H * per)];
  const taken = new Uint8Array(nx * ny);
  const { matterX, matterY, matterIn } = cosmos.rails;
  for (let i = 0; i < matterX.length; i += 1) {
    if (matterIn[i] === 1) continue;
    const [x, y] = [Math.floor(matterX[i] * per), Math.floor(matterY[i] * per)];
    for (let b = -2; b <= 2; b += 1) for (let a = -2; a <= 2; a += 1) taken[((y + b + ny) % ny) * nx + ((x + a + nx) % nx)] = 1;
  }
  for (let i = 0; i < held.seats.light.length; i += 1) {
    const [x, y, z] = [held.a[i * 4], held.a[i * 4 + 1], held.a[i * 4 + 2]];
    const inside = x >= 0 && x < W && y >= 0 && y < H && Math.abs(z) < 0.25;
    web.near.hers[i] = inside && taken[Math.min(ny - 1, Math.floor(y * per)) * nx + Math.min(nx - 1, Math.floor(x * per))] === 1 ? 1 : 0;
  }
}
