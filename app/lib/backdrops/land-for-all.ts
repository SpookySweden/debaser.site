/**
 * LAND FOR EVERYBODY (docs/lanes/land-for-all/BRIEF.md): the one switch, and how THE WORLD OF THE HOUR lies ready. Off: nothing is asked for, nothing is made.
 *
 * A universe is known beforehand: it follows from the clock (`cyclical/cycle.ts` `cycleAt`). So for each one a living world that is in it by itself is chosen and its land made ahead (`Temp/land-for-all/`).
 * Nothing is put anywhere: whoever goes to that world finds its land ready; on any other, and wherever a file is missing or doesn't fit the body that is there, he finds today's ground.
 *
 * HOW IT LIES: `<at>/<minutes>/index.json` (an `HourIndex`, under 1 KB: this universe and the next ones), and beside it a folder for each, `<at>/<minutes>/<n>/`, with the files its entry names.
 * This file loads nothing: the page, the maker and the checks all read it.
 */
export const LAND_FOR_ALL: { on: boolean; at: string } = { on: false, at: '/land-hours' };

/** The lengths of a universe (minutes) that have such a world: as the site comes, and the shortest. Others, and a universe of one's own: today's ground. */
export const LENGTHS: readonly number[] = [60, 10];

/** What one sees the ball and the map with (3 MB together): asked for when somebody has chosen that world or is near it. The rest while one falls. */
export const FIRST = ['small.bin', 'ball.bin', 'paper.bin', 'shares.bin'] as const;

/** One universe's world. */
export type HourWorld = {
  /** Which universe (`cycleAt(now, minutes).n`). */
  n: number;
  /** Its galaxy by its patch, never by its dot (that hangs on DETAIL), and the galaxy's seed (`patchSeed`). */
  patch: [column: number, row: number];
  galaxy: number;
  /** Which system and which planet of it, and the body's own id and kind: a file for another body is no land. */
  system: number;
  planet: number;
  id: number;
  kind: string;
  /** Where one comes down: a way from the world's middle, in the land's own frame. */
  at: [number, number, number];
  /** Each file's bytes, and the first 8 of its sha-256: it is asked for by what is in it. */
  files: Record<string, [bytes: number, sha: string]>;
};
export type HourIndex = { v: 1; minutes: number; worlds: HourWorld[] };

/** The entry for universe `n`, or null: a list of another form or length is none. */
export function worldFor(index: unknown, minutes: number, n: number): HourWorld | null {
  const its = index as HourIndex | null;
  if (typeof its !== 'object' || its === null || its.v !== 1 || its.minutes !== minutes || !Array.isArray(its.worlds)) return null;
  const one = its.worlds.find((w) => w.n === n) ?? null;
  return one !== null && FIRST.every((f) => Array.isArray(one.files?.[f])) ? one : null;
}
export const indexAt = (minutes: number): string => `${LAND_FOR_ALL.at}/${minutes}/index.json`;
export const fileAt = (minutes: number, one: HourWorld, name: string): string => `${LAND_FOR_ALL.at}/${minutes}/${one.n}/${name}?v=${one.files[name][1]}`;


/** The rules, as numbers. (A check may set them: none of them is written anywhere else.) */
export const RULES = {
  /** OMEGA has stood so long before the index is asked for (milliseconds). */
  stood: 10_000,
  /** Near: that world's disc is so many cells wide to a side. */
  near: 40,
  /** The new land comes over today's from so high up only (metres), and would still be so high when all of it is there. */
  from: 100_000,
  /** So long after one has left it all is let go but its small sheet (milliseconds). */
  left: 120_000,
  /** Pictures so far apart (milliseconds, the middle one) for so long: today's ground, for this visit; so many visits: for this session. */
  slow: 25,
  slowFor: 3000,
  visits: 2,
};

/** What the page's thread asks once a step, while the switch is on (`./land-for-all-watch.ts`): what one is near, and what is to be asked for. `end`: another background is worn. */
export type LandWatch = { step: (state: unknown) => void; end: () => void };
export const LAND_WATCH: { now: LandWatch | null } = { now: null };
/** Somebody to watch, once OMEGA is worn with the switch on. */
export function watchForLand(): void {
  if (LAND_WATCH.now !== null) return;
  import('./land-for-all-watch').then(
    (its) => {
      LAND_WATCH.now ??= its.makeWatch();
    },
    () => undefined, // (it didn't come: today's ground)
  );
}
