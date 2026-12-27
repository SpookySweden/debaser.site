/**
 * EVEN WHEEL (docs/lanes/even-wheel/BRIEF.md): MANY ROLLS ARE ONE GLIDE. The one law of how OMEGA's eye goes after the wheel, from the web of galaxies down to a world's ground. ONE switch, `EVEN_WHEEL.on`; off, nobody here is asked
 * and each stage eases as it always did. An address with `?wheel=1` turns it on for that tab.
 *
 * WHERE a roll goes is each stage's own affair, as ever (`camTo`, `Visit.zoom`, `lhAim`): this file only says how one gets there. A stage tells where it is and where it is sent (`glide`), in any number that grows evenly with the
 * rolls (a logarithm of how near one is), and is told where to be now.
 *
 * THE LAW. A roll makes a new plan from where the eye is, at the pace it has: over to a pace (`sets`), that pace kept, and to rest (`rests`) just where the rolls end. The pace is the hand's own: one roll in the time between two of
 * its rolls. So rolls that come evenly are one even pace; quicker ones make it grow; and only when none comes does it end, `over` after the last. A plan is a function of the clock, so how many pictures are drawn meanwhile is all one.
 *
 * WHO WANTS TO KNOW AHEAD asks `glideEnds` (where this glide comes to rest, and when) or `glideAt` (where it will be). WHO HAS ROLLS STILL TO GIVE OUT (a door that was waited for) asks `owedNow`.
 */
/** On since 2026-12-26 (Luke, having tried `?wheel=1`: "Good, turn it on"). */
export const EVEN_WHEEL = { on: true as boolean };
export const wheelAsked = (search: string): boolean => new URLSearchParams(search).get('wheel') === '1';

/** All in seconds. */
export const LAW = {
  /** So long after the last roll all is at rest... */
  over: 0.59,
  /** ...and so long it takes to come to a new pace; turned round, a little longer. */
  sets: 0.12,
  turns: 0.18,
  /** ...and handed from one stage to the next with the pace it has, hardly any. */
  keeps: 0.03,
  /** What a hand's beat is taken for till a second roll has told it; quicker than `quick` it is a flick. */
  beat: 0.5,
  quick: 0.06,
  /** The longest it takes to come to rest: a slow hand's next roll must find the pace still there, so for it the end is short (`restsIn`). */
  rests: 0.35,
  /** Rolls farther apart than this are no beat. */
  apart: 0.8,
};
/** Into its coming to rest the eye has still 0.85 of its pace this share of the way: that late the next roll may come. */
const STILL_GOING = 0.24;

/* ---- the clock */

/** The glide's clock: the page's own (seconds), less how far it is behind it after a picture that came late. `usual`: how long a picture takes here. `ends`: when all there is to glide is gone; past it nothing is late any more. */
const CLOCK = { now: 0, was: 0, told: null as number | null, step: 1 / 60, usual: 1 / 60, ends: 0 };
/** How far behind the page the clock is (seconds). */
const late = (): number => (CLOCK.told === null ? 0 : CLOCK.told - CLOCK.now);
/**
 * The page's time (ms, `requestAnimationFrame`'s) before the steps of a picture. Never told (a check; a page that draws by itself), every step is a sixtieth of a second. A picture that comes late moves the eye by less than two usual ones
 * would, and what is missing then is made up a little a picture: nothing is lost, and nothing leaps.
 */
export function wheelTime(ms: number): void {
  const t = ms / 1000, before = CLOCK.told;
  // (From here on it is the page's own time: what was before was told in another.)
  if (before === null) HAND.at = CLOCK.ends = LAST.on = -Infinity;
  if (before === null || CLOCK.now >= CLOCK.ends) CLOCK.now = Math.min(t, Math.max(before ?? -Infinity, t - CLOCK.usual));
  const gone = before === null ? CLOCK.usual : Math.max(0, t - before);
  const by = Math.min(Math.max(0, t - CLOCK.now), 1.9 * CLOCK.usual, Math.min(gone, 1.75 * CLOCK.usual) + 0.15 * CLOCK.usual);
  CLOCK.told = t;
  CLOCK.usual += (Math.min(gone, 2 * CLOCK.usual) - CLOCK.usual) * 0.1;
  // (All of it in the picture's first step: only where the last one leaves the eye is seen, and a roll made between two of them is no sooner for it.)
  CLOCK.step = by;
}
/** Once a step of OMEGA, before anything moves. */
export function wheelStep(): void {
  HAND.before = HAND.heard;
  HAND.heard = HAND.count;
  CLOCK.was = CLOCK.now;
  CLOCK.now += CLOCK.told === null ? 1 / 60 : CLOCK.step;
  if (CLOCK.told !== null) CLOCK.step = 0;
}

/* ---- the hand */

/** The hand's rolls: which way, the last one's moment, how far apart the last few came, how many there have been, and had been at the last step and the one before; `own`: that the glide is still theirs. */
const HAND = { way: 0, at: -Infinity, gaps: [] as number[], count: 0, heard: 0, before: 0, own: false, next: null as number | null };
const WAYS: Readonly<Record<string, 1 | -1>> = { 'wheel-in': 1, 'zoom-in': 1, 'wheel-out': -1, 'zoom-out': -1 };
/** When the next roll was made, by the page's clock (an event's `timeStamp`, ms); without it, at the step before it. */
export function rollMoment(ms: number): void {
  HAND.next = ms / 1000;
}
/** Another has the eye from here (ESC's flight, a storm's ride): it goes as it always did, till the next roll. */
export function wheelLetGo(): void {
  HAND.own = false;
}
/** Every action of OMEGA's, before it is carried out: the rolls among them are the hand's beat; ESC flies as it always did. */
export function wheelHeard(action: string): void {
  const told = HAND.next;
  HAND.next = null;
  if (action === 'wide') wheelLetGo();
  const way = WAYS[action];
  if (way === undefined) return;
  // (Not before the last roll, nor from before what was drawn long ago.)
  const at = Math.max(HAND.at, told === null || CLOCK.told === null ? CLOCK.now : Math.max(CLOCK.now - 0.1, told - late()));
  const gap = at - HAND.at;
  if (way !== HAND.way || gap > LAW.apart) HAND.gaps.length = 0;
  else HAND.gaps = [...HAND.gaps.slice(-2), gap];
  Object.assign(HAND, { way, at, count: HAND.count + 1, own: true });
}
/** The time between two rolls of this hand. */
function beat(): number {
  const { gaps } = HAND;
  if (gaps.length === 0) return LAW.beat;
  return Math.min(LAW.beat, Math.max(LAW.quick, gaps.reduce((a, b) => a + b, 0) / gaps.length));
}

/* ---- a plan */

/** From `x` at `t`, at pace `v`: to pace `level` in `sets`, on so till `rests` before `ends`, and to rest at `goal`. */
type Plan = { t: number; x: number; v: number; sets: number; level: number; rests: number; ends: number; goal: number };
const whole = (u: number): number => u * u * (3 - 2 * u);
/** The way made under `whole`, from 0 to `u`. */
const under = (u: number): number => u * u * u - (u * u * u * u) / 2;
function at(p: Plan, t: number): { x: number; v: number } {
  if (t >= p.ends) return { x: p.goal, v: 0 };
  const s = Math.max(0, t - p.t), left = p.ends - t;
  if (s < p.sets) return { x: p.x + p.v * s + (p.level - p.v) * p.sets * under(s / p.sets), v: p.v + (p.level - p.v) * whole(s / p.sets) };
  if (left >= p.rests) return { x: p.x + ((p.v + p.level) / 2) * p.sets + p.level * (s - p.sets), v: p.level };
  return { x: p.goal - p.level * p.rests * under(left / p.rests), v: p.level * whole(left / p.rests) };
}
/** `size`: how far one roll goes; null: no roll, only handed on, the rest of the way to be gone in `within` at the latest. `most`: the fastest it may go. */
function planned(t: number, x: number, v: number, goal: number, size: number | null, within: number, most: number, sets = v * (goal - x) < 0 ? LAW.turns : size === null ? LAW.keeps : LAW.sets): Plan {
  const way = goal - x, to = Math.sign(way) || 1, T = beat();
  const rests = Math.min(LAW.rests, (LAW.over - T) / (1 - STILL_GOING)), late = (1 - STILL_GOING) * rests;
  const ramps = (sets + rests) / 2, togo = Math.abs(way) - (to * v * sets) / 2;
  // It would be past it before it had slowed down: straight to rest, just there.
  if (togo <= 0) {
    const soon = v === 0 ? 0 : (2 * way) / v;
    return { t, x, v, sets: soon, level: 0, rests: 0, ends: t + soon, goal };
  }
  // A roll: at the hand's pace; handed on: at the pace it has. The next roll must find it going, and it ends in time.
  const wanted = togo / Math.max(1e-9, size === null ? to * v : size / T) + ramps, next = size === null ? HAND.at + T - t : T;
  const long = Math.max(sets + rests, togo / most + ramps, next + late, Math.min(size === null ? within : LAW.over, wanted));
  const level = (to * togo) / (long - ramps);
  // (Handed on where the pace must be another after all: over to that softly.)
  if (sets === LAW.keeps && Math.abs(level - v) > 0.1 * Math.abs(v)) return planned(t, x, v, goal, size, within, most, LAW.sets);
  return { t, x, v, sets, level, rests, ends: t + long, goal };
}

/* ---- the glide */

/** `near`: the logarithm of how near one is (the web, a galaxy, a world). `ground`: of how low one is over the ground. `leg`: rolls along a way (`cyclical/mark-live.ts`). */
type Kind = 'near' | 'ground' | 'leg';
/** Whom the law moves: a web's camera, a visit, the ground's camera. `size`: how far a roll goes there. `on`: when it was last moved. */
type Held = { kind: Kind; x: number; goal: number; v: number; size: number; plan: Plan | null; on: number; most: number };
const HELD = new WeakMap<object, Held>();
/** What moved last, for the next stage to go on from. */
const LAST = { kind: 'near' as Kind, v: 0, size: Math.log(1.25), on: -Infinity, ends: 0 };
/** A sky made anew: the hand and the pace that ran in the one before are not its own; and where no page tells the time, its clock begins at nought (the same place to the last digit, whatever sky there was before it). */
export function wheelAnew(): void {
  if (CLOCK.told === null) Object.assign(CLOCK, { now: 0, was: 0, ends: 0 });
  Object.assign(HAND, { way: 0, at: -Infinity, count: 0, heard: 0, before: 0, own: false, next: null });
  HAND.gaps.length = 0;
  Object.assign(LAST, { v: 0, size: 0, on: -Infinity });
}
/** Not moved for longer than this (seconds), it is another flight. */
const GAP = 0.1;
/** What a stage sends on by itself so long after a roll is still that roll's (a door that opened late). */
const STILL_ITS = 1.5;

/**
 * One step of `who` on the way from `x` to `goal`: where it is now; null: the wheel didn't send it there (a click's flight, a key's), and it goes as it always did: say where it went (`glideSeen`), for a roll that comes meanwhile to go on from.
 * `most`: the fastest it may go, a second.
 */
export function glide(who: object, kind: Kind, x: number, goal: number, most = Infinity): number | null {
  let it = HELD.get(who);
  const strange = it === undefined || Math.abs(CLOCK.now - it.on) > GAP;
  if (it === undefined || strange) {
    const on = CLOCK.now - LAST.on < GAP && LAST.kind === kind;
    HELD.set(who, (it = { kind, x, goal: x, v: on ? LAST.v : 0, size: on ? LAST.size : 0, plan: null, on: CLOCK.was, most }));
  }
  const from = Math.max(CLOCK.was, Math.min(CLOCK.now, it.on)), rolls = HAND.count - HAND.before;
  const moved = x - it.x, went = goal - it.goal - moved;
  const gone = CLOCK.now - CLOCK.was, there = Math.abs(goal - x) < 1e-6;
  // (Carried along by another, as a galaxy on the web by the web's own glide: that is its pace, and no way of its own.)
  if (there && Math.abs(moved) > 1e-9 && rolls === 0) it.plan = null;
  if (it.plan === null && !strange && rolls === 0 && gone > 0 && (there || Math.abs(moved) > 1e-9) && Math.abs(moved) < most * 1.5 * gone) it.v = moved / gone;
  if (!HAND.own) it.plan = null;
  else if (Math.abs(went) <= 1e-9) {
    // (Told from elsewhere, or as it was: the same way on.)
    if (it.plan !== null) Object.assign(it.plan, { x: it.plan.x + moved, goal });
  } else if (x === goal) {
    // (Sent to just where it is: what was still to be rolled is let go, as when a star is marked and gone to (`mark-live.ts`), so it stands. Slowed down softly it went on past, most of a roll, under the way that had set off from there.)
    [it.plan, it.v, LAST.v] = [null, 0, 0];
  } else if (rolls > 0 && !(there && it.plan === null)) {
    // A roll, or some: planned anew from its own moment, on the way it was on then.
    const t = Math.min(CLOCK.now, HAND.at), was = it.plan === null ? { x: it.x, v: it.v } : at(it.plan, t);
    if (!strange || it.size === 0) it.size = Math.abs(went) / rolls;
    it.plan = planned(t, was.x + moved, was.v, goal, Math.max(it.size, 1e-6), LAW.over, most);
  } else if (it.plan !== null || (!there && CLOCK.now - HAND.at < STILL_ITS)) it.plan = planned(from, x, it.v, goal, null, Math.max(0.2, Math.max(it.plan?.ends ?? 0, HAND.at + LAW.over) - from), most);
  [it.x, it.goal, it.on, it.most] = [x, goal, CLOCK.now, most];
  if (it.plan === null) {
    return x === goal ? x : null;
  }
  let { ends } = it.plan, now = at(it.plan, CLOCK.now);
  if (CLOCK.now >= ends) it.plan = null;
  // (No faster than may be just here, whatever was planned where it might go faster: the rest of the way takes longer.)
  if (Math.abs(now.x - x) > most * gone * 1.0001 + 1e-9) {
    const v = Math.sign(now.x - x) * most;
    now = { x: x + v * gone, v };
    it.plan = planned(CLOCK.now, now.x, v, goal, null, Math.max(0.2, ends - CLOCK.now), most);
    ({ ends } = it.plan);
  }
  [it.x, it.v] = [now.x, now.v];
  Object.assign(LAST, { kind, v: now.v, size: it.size, on: CLOCK.now, ends });
  CLOCK.ends = Math.max(CLOCK.ends, ends);
  return now.x;
}
/** `who` went from `was` to `x` in this step by another's hand, on the way to `goal`: its pace is kept, for a roll to go on from. */
export function glideSeen(who: object, kind: Kind, was: number, x: number, goal: number): void {
  // (Those go by steps, of a sixtieth of a second each.)
  HELD.set(who, { size: 0, most: Infinity, ...HELD.get(who), kind, x, goal, v: (x - was) * 60, plan: null, on: CLOCK.now });
}
/** A flight of a click's brings `who` nearer by so much a second (its number stands meanwhile): what a roll that ends the flight goes on from. */
export function glideFlies(who: object, v: number, most: number): void {
  const it = HELD.get(who);
  if (it !== undefined) it.v = Math.max(-most, Math.min(most, v));
}
/** One stage hands the eye to the next in the middle of a glide: `who` goes on from `x` with a pace of `v`, told in its own number; a roll there is `size`. */
export function glideTakes(who: object, kind: Kind, x: number, v: number, size: number): void {
  HELD.set(who, { kind, x, goal: x, v, size, plan: null, on: CLOCK.now, most: Infinity });
}
/** The pace `who` has now, a second (0: at rest, or not known). */
export const glidePace = (who: object): number => (EVEN_WHEEL.on ? (HELD.get(who)?.v ?? 0) : 0);

/**
 * At which pace the next stage takes the eye over (rolls a second), `rolls` as it came, `same` that which would show no change at all: a roll is longer for the eye before the ground's camera has it than after. As near to that as the one bar allows: a roll's
 * pace is never over 1.25 of the hand's, nor under 0.8.
 */
export const handedPace = (rolls: number, same: number): number => Math.sign(rolls) * Math.min(1.2 * Math.abs(rolls), Math.max(0.87 * Math.abs(rolls), Math.abs(same)));

/* ---- for whoever wants to know ahead */

/** Where the glide of `who` comes to rest, in its own number, and in how many seconds; null: it doesn't glide. */
export function glideEnds(who: object): { at: number; in: number } | null {
  const plan = EVEN_WHEEL.on ? (HELD.get(who)?.plan ?? null) : null;
  return plan === null ? null : { at: plan.goal, in: Math.max(0, plan.ends - CLOCK.now) };
}
/** Where `who` was last sent, in its own number; null: never moved by the law. */
export const glideGoal = (who: object): number | null => HELD.get(who)?.goal ?? null;
/**
 * Where `who` will be in so many seconds, if no roll comes; null: it doesn't glide. `then`: that it will be sent to another goal in so many (a stage that sets off a while after the wheel, as near a gas world's clouds: `HEARD` in
 * `starfieldplus/zoomfx.ts`).
 */
export function glideAt(who: object, seconds: number, then: { goal: number; in: number } | null = null): number | null {
  const it = EVEN_WHEEL.on ? HELD.get(who) : undefined;
  if (it === undefined || (it.plan === null && then === null)) return null;
  const to = CLOCK.now + seconds, now = (t: number): { x: number; v: number } => (it.plan === null ? { x: it.x, v: it.v } : at(it.plan, t));
  if (then === null || seconds <= then.in) return now(to).x;
  // (As `glide` will plan it when that comes.)
  const t = CLOCK.now + then.in, was = now(t);
  return at(planned(t, was.x, was.v, then.goal, null, Math.max(0.2, Math.max(it.plan?.ends ?? 0, HAND.at + LAW.over) - t), it.most), to).x;
}

/** Rolls that were made and are still to be gone (`rolls`), and when the next is due. */
export type Owed = { rolls: number; next?: number };
/** So many rolls are still to be gone: carry them on at the pace that runs now. Asked once a step; true: carry out one now, as the hand's own (`wheelHeard` takes it for one of its beat). One is due a beat after the last, whoever made that. */
export function owedNow(owed: Owed): boolean {
  if (owed.rolls <= 0) return false;
  owed.next ??= Math.max(CLOCK.was, HAND.at + beat());
  if (CLOCK.now < owed.next) return false;
  HAND.next = owed.next + late();
  owed.next += beat();
  owed.rolls -= 1;
  return true;
}
