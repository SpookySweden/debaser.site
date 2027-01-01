/**
 * ONE TIME, step 1 (Luke, 2026-12-28): one calm day for each world of OMEGA's, the same from space and from the ground. A world's day took about half a minute, so near its ground time was
 * slowed for whoever stood there, who then fell behind everybody else. Here a middling world's day is ten minutes long for everyone, so nothing is slowed and nobody can fall behind.
 *
 * World time itself (`state.ts` simTime, worldClock) goes on counting real seconds: dates, ages, flights and gas read it. Only what goes round on a rail or turns asks these two readings of
 * it, by `orbitTime` and `dayTime` (`state.ts`). Never slow a rail itself (`orbit.n`): a world set loose takes its speed from it.
 *
 * ONE switch, `ONE_TIME.on`, off: every picture is as it always was. An address with `?onetime=1` turns it on for that tab, for OMEGA alone. Pure: no clock, no state.
 */
export const ONE_TIME = { on: false as boolean };
export const oneTimeAsked = (search: string): boolean => new URLSearchParams(search).get('onetime') === '1';

/** World seconds in one real second: 24 hours take ten minutes. */
export const WORLD_PACE = 144;
/** How many world seconds one second of a world's turning (`Body.spin`) and of its weather stands for: a middling rocky world (0.09 radians a second) turns once in 24 hours. */
export const DAY_SCALE = 1238;
/** ...and one second of its rail (`Orbit.n`): worlds, moons, second suns and belts. (A quicker year is this line alone.) */
export const YEAR_SCALE = 2_788_000;

/** What the page says one second of the worlds' own time is worth, in seconds: `plain` today (a day, or SANDBOX's hour), so many world seconds with the switch on. */
export const worldSecond = (plain: number): number => (ONE_TIME.on ? WORLD_PACE : plain);

/** Sun `k`'s own share of world time (one for all, for now); `EVERY_SUN` where one reading serves a whole galaxy. */
export const EVERY_SUN = -1;
export const placeShare = (k: number): number => {
  void k;
  return 1;
};

/** World time `t` (real seconds) as the days and the weather have it. */
export const dayAt = (t: number, k: number): number => (ONE_TIME.on ? (t * WORLD_PACE * placeShare(k)) / DAY_SCALE : t);
/** World time `t` (real seconds) as the rails have it. */
export const orbitAt = (t: number, k: number): number => (ONE_TIME.on ? (t * WORLD_PACE * placeShare(k)) / YEAR_SCALE : t);
/** The rails' seconds in one of the weather's own: where the year stands at the weather's moment `day` is `day * yearShare()`. */
export const yearShare = (): number => (ONE_TIME.on ? DAY_SCALE / YEAR_SCALE : 1);
