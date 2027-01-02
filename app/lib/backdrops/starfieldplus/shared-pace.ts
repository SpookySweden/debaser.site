/**
 * THE SHARED PACE, its first step (`?pace=1`, one tab, nothing stored): the universe runs quick while nobody acts in it, and the whole of it sinks to a calm pace while somebody does. The corner says why.
 *
 * ONE LIST, "from when, how far down": each line says since which real moment the pace sinks or rises, from which depth to which, over how long, and where the universe and its years stood then. Everything
 * else is a plain sum of it, so two pages with the same list are at the same moment, to the last digit, whenever they came. (Here the page writes its own list; later SERVER writes one for all.)
 *
 * DEPTH 0 is quick, as the universe always ran; 1 would be the calm pace whole (`world-pace.ts`: a middling world's day is ten minutes, a year days long). THE UNIVERSE'S OWN MOMENT, its days, weather and
 * deaths slow by `SINKS.day` to the power of the depth. YEARS slow by `SINKS.year`, far more: ours run some 2,250 times too fast against our days, so by one factor for both the sun would go on racing round
 * every sky the wrong way. The air (lightning, the clouds' own drift) goes by the real clock, as ever.
 *
 * Pure: no clock of its own. Seconds throughout, counted from `CYCLE_EPOCH`.
 */
/** `on`: its one switch. `writes`: this page decides the pace itself, by who is at work in it (the first step); not: it only goes by the list it is given. */
export const PACE = { on: false as boolean, writes: true as boolean };
export const paceAsked = (search: string): boolean => new URLSearchParams(search).get('pace') === '1';

/** World seconds a real second is worth at the calm pace (24 hours take ten minutes), and how many a second of turning and a second of a rail stand for: `world-pace.ts`. */
export const SINKS = { day: 1238 / 144, year: 2_788_000 / 144 };
const [DAY, YEAR] = [Math.log(SINKS.day), Math.log(SINKS.year)];

/** Why it is down: what the corner says. */
export type Why = '' | 'world' | 'storm' | 'deed' | 'lingers';
/** A change of pace: from real time `at`, the universe's moment then and where its rails stood; from depth `from` to `to` over `over` seconds; and why. */
export type Turn = { at: number; moment: number; rails: number; from: number; to: number; over: number; why: Why };

/** How long it holds after the last of it, and how long it takes to sink and to let go (seconds). */
export const LAW = { holds: 30, sinks: 4, lets: 20, deepest: 0.99 };
/** How far down `people` at work bring it: one is enough for all of the way, for a day alone must be worth standing in; more make it last longer, not deeper. Never the whole. */
export const depthOf = (people: number): number => (people <= 0 ? 0 : LAW.deepest);

/** What has run at a rate of e^(-sink x depth) while the depth went from `a` to `b` in `over` seconds. */
const ran = (sink: number, a: number, b: number, over: number): number => (Math.abs(b - a) < 1e-12 ? over * Math.exp(-sink * a) : (over * (Math.exp(-sink * a) - Math.exp(-sink * b))) / (sink * (b - a)));

/** The list, oldest first (empty: always quick). */
export const TURNS: { list: readonly Turn[] } = { list: [] };
const last = (): Turn | undefined => TURNS.list[TURNS.list.length - 1];

/** The depth at real time `real`. */
export function depthAt(real: number): number {
  const t = lineOf(real);
  if (t === undefined) return 0;
  return t.over <= 0 ? t.to : t.from + (t.to - t.from) * Math.min(1, Math.max(0, (real - t.at) / t.over));
}
/** The line in force at a real time; none: before the first. */
function lineOf(real: number): Turn | undefined {
  const { list } = TURNS;
  for (let i = list.length - 1; i >= 0; i -= 1) if (real >= list[i].at) return list[i];
  return undefined;
}
/** The universe's moment (`sink` DAY) or its rails' (YEAR) at a real time. */
function summed(real: number, sink: number, from: (t: Turn) => number): number {
  const t = lineOf(real);
  if (t === undefined) return real;
  const gone = real - t.at, ramp = Math.min(gone, t.over), now = t.over <= 0 ? t.to : t.from + ((t.to - t.from) * ramp) / t.over;
  return from(t) + ran(sink, t.from, now, ramp) + Math.max(0, gone - t.over) * Math.exp(-sink * t.to);
}
/** The universe's moment at a real time. */
export const momentAt = (real: number): number => summed(real, DAY, (t) => t.moment);
export const railsAt = (real: number): number => summed(real, YEAR, (t) => t.rails);
/** How fast the universe's moment goes at a real time: seconds a second, 1 quick. */
export const speedAt = (real: number): number => Math.exp(-DAY * depthAt(real));

/** How many seconds a second of ours is for its worlds' years: far more than for their days while it is quick. (GUESSED, and said so in WHAT IS REAL: the power by which years slow more than days.) */
export const yearsRate = (real: number): number => SINKS.year * 144 * Math.exp(-YEAR * depthAt(real));
/** That power, in words. */
export const YEARS_POWER = (YEAR / DAY).toFixed(1);

/** The real time at which the universe stood at a moment: the sum undone (the weather asks it of some minutes ago). */
export function realAt(moment: number): number {
  const { list } = TURNS;
  let t: Turn | undefined;
  for (let i = list.length - 1; i >= 0 && t === undefined; i -= 1) if (moment >= list[i].moment) t = list[i];
  if (t === undefined) return moment;
  const gone = moment - t.moment, whole = ran(DAY, t.from, t.to, t.over);
  if (gone >= whole) return t.at + t.over + (gone - whole) * Math.exp(DAY * t.to);
  const k = (t.to - t.from) / t.over;
  if (Math.abs(k) < 1e-12) return t.at + gone * Math.exp(DAY * t.from);
  return t.at + (-Math.log(Math.exp(-DAY * t.from) - gone * DAY * k) / DAY - t.from) / k;
}
/** Where the rails stand at a moment of the universe, and how fast they go then for each second of it. */
export const railsOf = (moment: number): number => railsAt(realAt(moment));
export const shareOf = (moment: number): number => Math.exp((DAY - YEAR) * depthAt(realAt(moment)));

/** Lines older than this are of no use to anybody (the weather and its storms look back some minutes of the universe's). */
const KEEPS = 2 * 3600;
/** From real time `real` on toward depth `to`. */
export function turnTo(real: number, to: number, over: number, why: Why): void {
  const line: Turn = { at: real, moment: momentAt(real), rails: railsAt(real), from: depthAt(real), to, over, why };
  TURNS.list = [...TURNS.list.filter((t, i, all) => i === all.length - 1 || all[i + 1].at > real - KEEPS), line];
}

/** Who is at work in this tab: since when nobody has been. */
const WORK = { quiet: -Infinity, deed: -Infinity };
/** Something was done that changes the universe. */
export const didDeed = (real: number): void => void (WORK.deed = real);
/**
 * Each step: how much is being done now, and a new line where that changes the pace. `standing`: on a world, or down in a giant's air; `riding` a storm; `free`: a clock of one's own (SANDBOX), which moves nobody's.
 */
export function paceStep(real: number, standing: boolean, riding: boolean, free: boolean): void {
  if (!PACE.writes) return;
  const deed = real - WORK.deed < LAW.holds;
  const people = free ? 0 : Math.max(standing || riding ? 1 : 0, deed ? 1 : 0);
  const now = last();
  const aim = now?.to ?? 0;
  const want = depthOf(people);
  if (people > 0 && (standing || riding)) WORK.quiet = real;
  const why: Why = riding ? 'storm' : standing ? 'world' : deed ? 'deed' : 'lingers';
  if (want > aim + 1e-9) turnTo(real, want, LAW.sinks * (want - depthAt(real)), why);
  else if (want < aim - 1e-9 && (free || real - WORK.quiet >= LAW.holds)) turnTo(real, want, LAW.lets * (depthAt(real) - want), '');
  // (As far down as before, but for another reason: the corner never says somebody is there who has gone.)
  else if (aim > 0 && now !== undefined && now.why !== why && real >= now.at + now.over && !free) turnTo(real, aim, 0, why);
}
/** For a check, and for a page opened anew: nobody has done anything yet. */
export function forget(): void {
  TURNS.list = [];
  WORK.quiet = WORK.deed = -Infinity;
}

/** What the corner says of it at a real time; null: nothing, it runs as ever. */
export function paceWords(real: number): string | null {
  const t = lineOf(real), depth = depthAt(real);
  if (t === undefined || depth < 0.01) return null;
  if (t.to < t.from) return 'THE UNIVERSE GATHERS PACE AGAIN';
  if (t.why === 'lingers') return 'THE UNIVERSE RUNS SLOW A WHILE LONGER';
  // (Written by this page, it is the reader's own doing; told by SERVER, somebody's.)
  const why = PACE.writes ? (t.why === 'storm' ? 'YOU RIDE A STORM' : t.why === 'deed' ? 'YOU CHANGED SOMETHING' : 'YOU ARE ON A WORLD') : t.why === 'storm' ? 'SOMEBODY RIDES A STORM' : t.why === 'deed' ? 'SOMEBODY CHANGED SOMETHING' : 'SOMEBODY IS ON A WORLD';
  return `THE UNIVERSE ${real < t.at + t.over ? 'SLOWS' : 'RUNS SLOW'}: ${why}`;
}
