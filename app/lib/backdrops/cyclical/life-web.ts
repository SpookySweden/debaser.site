import type { OmegaState } from './dive';
import { newLifeCaster, type LifeCaster } from './life-cast';
import { lifeMoves, STILL } from './life-cloth';
import { startLifeHelper, type FromLife, type LifeHelper } from './life-thread';

/**
 * THE LIFE OF THE SHAPE, its cloths as the page holds them: two at a time, one box after another going from the one into the next, a third asked for ahead. By even steps of the web's growth and not of the clock, so that places move by about
 * a cell from one to the next; from `STILL` on the last one, to the end. When nothing is left to be seen the next cycle's helper begins, and has a quarter of an hour.
 */
export const LIFE_PACE = { /** How far the web moves from one cloth to the next (`lifeMoves`), while one is out; and while one only stands at the map. */ grows: 0.0062, rests: 0.05, /** The first there is (minutes): the fog hides what comes before it. */ from: 4.6, /** From here on the next cycle's are made (minutes). */ next: 50.8, /** Steps in which one goes over into the next at least; and in which the web comes to one who waited. */ over: 90, comes: 45, wait: 900 };
type Cloth = Extract<FromLife, { type: 'cloth' }>;
type Of = { u: number; n: number; spread: number };
export type LifeWeb = { helper: LifeHelper | null; of: string; waited: number; failed: boolean; before: Cloth | null; after: Cloth | null; next: Cloth | null; /** The next cycle's first. */ early: Cloth | null; turned: number; caster: LifeCaster; come: number; /** Something new was taken in at this step: it costs half a picture. */ fresh: boolean; pace: number; minute: number; took: number };
export const newLifeWeb = (): LifeWeb => ({ helper: null, of: '', waited: 0, failed: false, before: null, after: null, next: null, early: null, turned: 0, caster: newLifeCaster(), come: 0, fresh: false, pace: 0, minute: NaN, took: 0 });
export function endLifeWeb(web: LifeWeb): void {
  web.helper?.end();
  web.helper = null;
  web.of = '';
}
const keyOf = ({ u, n, spread }: Of): string => `${u} ${n} ${spread}`;
export const minuteOf = (state: OmegaState): number => state.cosmos.rails.f * 60;
const isOf = (m: Cloth | null, of: Of): m is Cloth => m !== null && keyOf(m) === keyOf(of);
/** The minute at which the web has moved so far. */
export function whenMoved(by: number): number {
  let [a, b] = [LIFE_PACE.from, STILL];
  for (let i = 0; i < 30; i += 1) {
    const m = (a + b) / 2;
    if (lifeMoves(m) < by) a = m;
    else b = m;
  }
  return Math.min(STILL, Math.round(b * 1000) / 1000);
}
/** Whether there is a web of this hour to be seen. */
export const readyOf = (web: LifeWeb, state: OmegaState): boolean => {
  const of = state.cosmos;
  const minute = Math.max(LIFE_PACE.from, minuteOf(state));
  const last = web.after ?? web.before;
  return isOf(web.before, of) && isOf(last, of) && (last.minute >= STILL || lifeMoves(Math.min(STILL, minute)) - lifeMoves(last.minute) < LIFE_PACE.rests * 1.6);
};
function hold(web: LifeWeb): void {
  // (First what is shown no longer, so that its place is free.)
  const [a, b] = [web.before?.boxed ?? null, web.after?.boxed ?? null];
  web.caster.hold(1, b === null || web.caster.has(b) ? b : null);
  web.caster.hold(0, a);
  web.caster.hold(1, b);
  web.fresh = true;
}
function hear(web: LifeWeb, reply: FromLife): void {
  if (reply.type === 'failed') {
    web.failed = true;
    endLifeWeb(web);
    return;
  }
  if (reply.type !== 'cloth') return;
  web.took = reply.ms;
  if (web.before === null) web.before = reply;
  else if (keyOf(web.before) !== keyOf(reply)) {
    web.early = reply;
    return;
  } else if (web.after === null) Object.assign(web, { after: reply, turned: 0 });
  else {
    web.next = reply;
    return;
  }
  hold(web);
}
/** The next cloth asked for, if the helper is free. `rests`: nobody is out there: one now and then is enough. */
export function askLife(web: LifeWeb, state: OmegaState, rests: boolean): void {
  if (web.failed) return;
  const { cosmos } = state;
  const minute = minuteOf(state);
  const ran = minute - web.minute;
  if (ran > 0 && ran < 1) web.pace = web.pace === 0 ? ran : web.pace + (ran - web.pace) * 0.1;
  web.minute = minute;
  const own: Of = { u: cosmos.u, n: cosmos.n, spread: cosmos.spread };
  // (Another cycle: its first cloth may be there already.)
  if (web.before !== null && !isOf(web.before, own)) {
    Object.assign(web, { before: isOf(web.early, own) ? web.early : null, after: null, next: null, early: null, turned: 0 });
    hold(web);
  }
  const ahead = minute > LIFE_PACE.next;
  if (ahead && rests) return;
  const of = ahead ? { ...own, n: own.n + 1 } : own;
  const key = keyOf(of);
  if (web.of !== key && web.helper !== null) endLifeWeb(web);
  if (web.helper === null) {
    web.helper = startLifeHelper((reply) => hear(web, reply));
    web.of = key;
    if (web.helper === null) {
      // (Where its thread is made may still be on its way.)
      web.waited += 1;
      web.failed = web.waited > LIFE_PACE.wait;
      return;
    }
  }
  if (web.helper.busy()) return;
  if (ahead) {
    if (!isOf(web.early, of)) web.helper.ask({ ...of, minute: LIFE_PACE.from });
    return;
  }
  const now = Math.max(LIFE_PACE.from, minute);
  const last = web.next ?? web.after ?? web.before;
  if (!isOf(last, own) || (last.minute < STILL && lifeMoves(Math.min(STILL, now)) - lifeMoves(last.minute) > LIFE_PACE.rests * 1.6)) {
    // (Not a web that is long past: this very minute's.)
    if (last !== null) Object.assign(web, { before: null, after: null, next: null, turned: 0 });
    web.helper.ask({ ...of, minute: Math.min(STILL, Math.round(now * 1000) / 1000) });
    return;
  }
  if (last.minute >= STILL || web.next !== null) return;
  // (So far ahead that it is there in time, however fast the hour runs.)
  const by = rests ? LIFE_PACE.rests : LIFE_PACE.grows;
  if (rests && lifeMoves(now) < lifeMoves(last.minute) + by) return;
  const lead = now + Math.min(6, (web.took / 1000) * 60 * web.pace * 1.6);
  const to = Math.max(whenMoved(lifeMoves(last.minute) + by), lead);
  // (The last one is asked for in good time: it takes three times as long.)
  web.helper.ask({ ...of, minute: to > STILL - 2 || lifeMoves(STILL) - lifeMoves(to) < by ? STILL : Math.round(to * 1000) / 1000 });
}
/** A step of the way from one cloth over into the next. */
export function turnLife(web: LifeWeb, minute: number, still: boolean): void {
  if (web.before === null || web.after === null) return;
  const span = web.after.minute - web.before.minute;
  const goal = Math.max(0, Math.min(1, span <= 0 ? 1 : (minute - web.before.minute) / span));
  web.turned = Math.min(goal, still ? 1 : web.turned + Math.max(1 / LIFE_PACE.over, span <= 0 ? 1 : (3 * web.pace) / span));
  if (web.turned < 1) return;
  Object.assign(web, { before: web.after, after: web.next, next: null, turned: 0 });
  hold(web);
}
