/**
 * LAND FOR EVERYBODY (docs/lanes/land-for-all/BRIEF.md): the one switch, and how THE WORLD OF THE HOUR lies ready. Off: nothing is asked for, nothing is made.
 *
 * A universe is known beforehand: it follows from the clock (`cyclical/cycle.ts` `cycleAt`). So for each one a living world that is in it by itself is chosen and its land made ahead (`Temp/land-for-all/`).
 * Nothing is put anywhere: whoever goes to that world finds its land ready; on any other, and wherever a file is missing or doesn't fit the body that is there, he finds today's ground.
 *
 * HOW IT LIES: `<at>/<minutes>/<n>.json` (one `HourWorld`, under 1 KB), and beside it a folder of the same name, `<at>/<minutes>/<n>/`, with the files it names. Laid down once, nothing in it ever changes; a universe that is over is
 * cleared away. What isn't there is today's ground.
 * This file loads nothing: the page, the maker and the checks all read it.
 */
export const LAND_FOR_ALL: { on: boolean; at: string } = { on: false, at: '/land-hours' };

/** The lengths of a universe (minutes) that have such a world: as the site comes, and the shortest. Others, and a universe of one's own: today's ground. */
export const LENGTHS: readonly number[] = [60, 10];

/** What one sees the ball and the map with (3 MB together): asked for when somebody has chosen that world or is near it. The rest while one falls. */
export const FIRST = ['small.bin', 'ball.bin', 'paper.bin', 'shares.bin'] as const;

/** One universe's world: all of its own small file. */
export type HourWorld = {
  /** The form of this file, and the length of the universe it is of (minutes). */
  v: 1;
  minutes: number;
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
  /** Between which shares of its universe there is anything to go to (its sun shines, its galaxy stands): not told, from first to last. */
  from?: number;
  until?: number;
  /** Each file's bytes, and the first 8 of its sha-256: it is asked for by what is in it. */
  files: Record<string, [bytes: number, sha: string]>;
};

/** What came for universe `n`, or null: another form, another length, another universe or a file too few is none. */
export function worldFor(came: unknown, minutes: number, n: number): HourWorld | null {
  const one = came as HourWorld | null;
  return typeof one === 'object' && one !== null && one.v === 1 && one.minutes === minutes && one.n === n && FIRST.every((f) => Array.isArray(one.files?.[f])) ? one : null;
}
export const indexAt = (minutes: number, n: number): string => `${LAND_FOR_ALL.at}/${minutes}/${n}.json`;
export const fileAt = (minutes: number, one: HourWorld, name: string): string => `${LAND_FOR_ALL.at}/${minutes}/${one.n}/${name}?v=${one.files[name][1]}`;


/** The rules, as numbers. (A check may set them: none of them is written anywhere else.) */
export const RULES = {
  /** OMEGA has stood so long before its universe's small file is asked for (milliseconds). */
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

/** The world of this universe, while it can be gone to (`land-for-all-watch.ts` says it): what the mark on the map reads (`land-for-all-mark.ts`). `there`: one follows it. */
export const LAND_NOW: { one: HourWorld | null; there: boolean } = { one: null, there: false };
/** Its mark on the web and in its galaxy, and its word: a switch of its own, OFF. `left`: with fewer minutes of its time than this there is none, for a fall and a look round are longer. */
export const LAND_MARK: { on: boolean; left: number } = { on: false, left: 2.5 };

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
