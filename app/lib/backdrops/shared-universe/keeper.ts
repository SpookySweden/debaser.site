/**
 * ONE SHARED UNIVERSE: the keeper of its list, on SERVER, in memory alone (a restart begins an empty one). It looks at every deed, stamps its moment by its own clock, and slows the universe while anybody is at
 * work (`shared-pace.ts`'s law: one is enough for all of the way, more make it last longer). Who somebody is, is a key handed in and never said to anybody.
 *
 * ONE ALONE CAN'T HOLD IT: each has `PURSE.most` slow seconds in any `PURSE.within`; while several are at work they pay together, and who has none left slows nothing. So by one alone an hour of the universe
 * takes 70 minutes at the most. (Ours: the numbers.)
 *
 * Pure: the clock is handed in (`real`: seconds since `CYCLE_EPOCH`).
 */
import { H, W } from '../cyclical/rails';
import { CYCLE_EPOCH } from '../cyclical/cycle';
import { LAW, TURNS, depthAt, depthOf, momentAt, turnTo, type Turn, type Why } from '../starfieldplus/shared-pace';
import { HOLE_LIVES, ROOM, isId, type Ask, type Hole, type News } from './deeds';

/** A change of pace is told this long before it begins (seconds), so that it reaches everybody in time and no page has to go back. */
export const LEAD = 0.5;
/** Somebody at work says so again and again; not heard for so long, he has gone (seconds). */
export const HEARD_FOR = 25;
export const PURSE = { most: 600, within: 70 * 60 };

export type Keeper = {
  boot: string;
  turns: readonly Turn[];
  holes: (Hole & { who: string })[];
  work: Map<string, { at: number; why: Why }>;
  dropped: Map<string, number>;
  /** Slow seconds each has used, by the minute. */
  spent: Map<string, Map<number, number>>;
  /** Who was at work last: they pay for the while it lingers. */
  last: readonly string[];
  quiet: number;
  ticked: number;
};
export const newKeeper = (boot: string): Keeper => ({ boot, turns: [], holes: [], work: new Map(), dropped: new Map(), spent: new Map(), last: [], quiet: -Infinity, ticked: -1 });

/** The pace's sums are asked of `TURNS`: this keeper's list stands there for as long as it is asked. */
function by<T>(k: Keeper, ask: () => T): T {
  const was = TURNS.list;
  TURNS.list = k.turns;
  try {
    return ask();
  } finally {
    k.turns = TURNS.list;
    TURNS.list = was;
  }
}
/** Slow seconds somebody has left. */
export function leftOf(k: Keeper, who: string, real: number): number {
  let used = 0;
  const minutes = k.spent.get(who);
  if (minutes !== undefined) for (const [minute, s] of minutes) {
    if (minute * 60 + 60 <= real - PURSE.within) minutes.delete(minute);
    else used += s;
  }
  return PURSE.most - used;
}
const pay = (k: Keeper, who: string, s: number, real: number): void => {
  const minutes = k.spent.get(who) ?? new Map<number, number>(), minute = Math.floor(real / 60);
  minutes.set(minute, (minutes.get(minute) ?? 0) + s);
  k.spent.set(who, minutes);
};

/** Once a second and after every deed: who has gone, which holes are over, and how fast the universe goes from here. True where something is to be told. */
export function tick(k: Keeper, real: number): boolean {
  return by(k, () => {
    const gone = k.ticked < 0 ? 0 : Math.min(5, Math.max(0, real - k.ticked));
    k.ticked = Math.max(k.ticked, real);
    const holes = k.holes.filter((h) => momentAt(real) - momentAt((h.at - CYCLE_EPOCH) / 1000) < HOLE_LIVES);
    const fewer = holes.length !== k.holes.length;
    k.holes = holes;
    // Who pays for the second that went by: who is at work, or who was last.
    if (depthAt(real) > 0.01 && k.last.length > 0) for (const who of k.last) pay(k, who, gone / k.last.length, real);
    for (const [who, w] of k.work) if (real - w.at > (w.why === 'deed' ? LAW.holds : HEARD_FOR)) k.work.delete(who);
    for (const [who, minutes] of k.spent) {
      leftOf(k, who, real);
      if (minutes.size === 0) k.spent.delete(who);
    }
    for (const [who, at] of k.dropped) if (real - at > 60) k.dropped.delete(who);
    const now = TURNS.list[TURNS.list.length - 1], aim = now?.to ?? 0;
    const at = [...k.work.entries()].filter(([who]) => leftOf(k, who, real) > 0);
    if (at.length > 0) {
      k.last = at.map(([who]) => who);
      // (A deed has its own hold; standing holds on for a while after it.)
      if (at.some(([, w]) => w.why !== 'deed')) k.quiet = real;
    }
    const want = depthOf(at.length), why: Why = at.find(([, w]) => w.why === 'world')?.[1].why ?? at[0]?.[1].why ?? 'lingers';
    const from = Math.max(real + LEAD, (now?.at ?? -Infinity) + 1e-3), before = TURNS.list;
    if (want > aim + 1e-9) turnTo(from, want, LAW.sinks * (want - depthAt(from)), why);
    else if (want < aim - 1e-9 && real - k.quiet >= LAW.holds) turnTo(from, want, LAW.lets * (depthAt(from) - want), '');
    else if (aim > 0 && now !== undefined && now.why !== why && from >= now.at + now.over) turnTo(from, aim, 0, why);
    return fewer || before !== TURNS.list;
  });
}

/** A page's word. `ok`: taken; else why not, and how long to wait (seconds). */
export function take(k: Keeper, who: string, ask: Ask, real: number): { ok: true } | { ok: false; why: 'bad' | 'full' | 'yours' | 'soon'; wait: number } {
  if (ask.work !== undefined) {
    if (ask.work === '') {
      if (k.work.get(who)?.why !== 'deed') k.work.delete(who);
    } else if (['world', 'storm', 'deed'].includes(ask.work)) k.work.set(who, { at: real, why: ask.work === 'deed' ? (k.work.get(who)?.why ?? 'deed') : ask.work });
    else return { ok: false, why: 'bad', wait: 0 };
  }
  const hole = ask.hole;
  if (hole !== undefined) {
    if (!isId(hole.id) || !(hole.x >= 0 && hole.x < W) || !(hole.y >= 0 && hole.y < H) || k.holes.some((h) => h.id === hole.id)) return { ok: false, why: 'bad', wait: 0 };
    const wait = (list: readonly Hole[]): number => by(k, () => Math.max(1, Math.ceil(HOLE_LIVES - momentAt(real) + momentAt((list[0].at - CYCLE_EPOCH) / 1000))));
    const own = k.holes.filter((h) => h.who === who), last = k.dropped.get(who) ?? -Infinity;
    if (real - last < ROOM.wait) return { ok: false, why: 'soon', wait: Math.ceil(ROOM.wait - real + last) };
    if (own.length >= ROOM.one) return { ok: false, why: 'yours', wait: wait(own) };
    if (k.holes.length >= ROOM.all) return { ok: false, why: 'full', wait: wait(k.holes) };
    k.holes.push({ id: hole.id, x: hole.x, y: hole.y, at: CYCLE_EPOCH + real * 1000, who });
    k.dropped.set(who, real);
    if (k.work.get(who) === undefined || k.work.get(who)?.why === 'deed') k.work.set(who, { at: real, why: 'deed' });
  }
  tick(k, real);
  return { ok: true };
}

/** What is told to a page that has heard the pace's lines up to `heard` (-Infinity: it has just come). */
export function newsOf(k: Keeper, real: number, here: number, heard = -Infinity): News {
  const whole = heard === -Infinity;
  return { boot: k.boot, now: CYCLE_EPOCH + real * 1000, whole, holes: k.holes.map(({ id, at, x, y }) => ({ id, at, x, y })), turns: whole ? k.turns : k.turns.filter((t) => t.at > heard), here };
}
