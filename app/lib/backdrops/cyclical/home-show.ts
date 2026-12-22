import { greenAt, habitability, HABIT, LIFE_YEARS, lifeAt, type LifeNow, type WorldFacts } from '../../life/where';
import { actAt, ageAt, ageWords, fOfYears, measuresAt, NO_MEASURE, NO_SCALE, yearsAt } from './cosmology';
import { STILL_FROM } from './cycle';
import type { HomeReading, Mark } from './home-arrival';

/**
 * HOME's LIFE and ENTROPY keys (LIFE-LAYER.md §15.1, steps 3 and 4), the pure part: which of the two the sky shows, what it
 * counts, the LIFE scale and the panel's words. The sky's half is `home-show-sky.ts`. Every figure is `life/where.ts`'s, at
 * the moment the TIMELINE's clock shows. Pure: no clock, no Math.random.
 */

/** What HOME's sky shows over its suns: nothing, where life is, or where more could be written. */
export type HomeShow = 'off' | 'life' | 'entropy';

const SHOW_ACTION = 'home-show ';

/** The action that tells the sky which is shown (the page says it again every two seconds: a sky started again forgets). */
export const showAction = (show: HomeShow): string => `${SHOW_ACTION}${show}`;

/** What an action asks to show, or undefined when it is not one. Anything unknown is `off`. */
export function readShowAction(action: string): HomeShow | undefined {
  if (!action.startsWith(SHOW_ACTION)) return undefined;
  const which = action.slice(SHOW_ACTION.length);
  return which === 'life' || which === 'entropy' ? which : 'off';
}

/* ------------------------------------------------------------------ what there is to show */

/** The years the universe's clock stands still from (POINT B): nothing is written after it. */
export const WRITE_ENDS = yearsAt(STILL_FROM);

/** The share of the time there is to write in that is still ahead, 1 to 0 at POINT B. */
export const timeLeft = (years: number): number => Math.min(1, Math.max(0, 1 - years / WRITE_ENDS));

/**
 * POTENTIAL ENTROPY (§15.1 step 3: "brighter where more could be written"; before anything is written it is "habitability over
 * the cycle"): how much a world could still have written on it, 0 to 1. Its habitability times the share of the time left. It
 * rises as the gas gathers, from the first 10 million years until its own sun lights; a world the winnowing lets go has none.
 * What IS written waits for peoples (cards 8 and 9), so nothing here says so.
 */
export function potential(w: WorldFacts, years: number): number {
  if (w.small || w.litAt === null || years < LIFE_YEARS.protoFrom) return 0;
  const room = habitability(w, Math.max(years, w.litAt));
  if (room < HABIT.line) return 0;
  const rise = years >= w.litAt ? 1 : (years - LIFE_YEARS.protoFrom) / Math.max(1, w.litAt - LIFE_YEARS.protoFrom);
  return room * rise * timeLeft(years);
}

/** A world as the keys read it: its key (system times 256, plus planet) and its facts. */
export type ShownWorld = { key: number; facts: WorldFacts };

/** One sun's light: its system, the life or the potential round it. `green`, `glow`: its liveliest world's; `room`: its worlds' together, at most 1. */
export type SunShow = { system: number; green: number; glow: number; room: number };

/** What the sky counts for the panel: worlds green and stirring of all with ground, suns with room to write of all with such worlds. */
export type ShowCount = { green: number; stirring: number; worlds: number; room: number; suns: number };

/** The life of one world at an age; the home picked is always alive (his rule). */
export const lifeOfWorld = (world: ShownWorld, home: number, years: number): LifeNow => lifeAt(world.key === home ? { ...world.facts, home: true } : world.facts, years);

/**
 * Every sun with something to show at this age, and the counts. `shown` says which systems are on the screen's chart, so the
 * panel never counts a world the sky does not have out. `home`: the home picked, by its key (-1: none).
 */
export function showAt(worlds: readonly ShownWorld[], shown: (system: number) => boolean, home: number, years: number): { suns: SunShow[]; count: ShowCount } {
  const suns = new Map<number, SunShow>();
  const count: ShowCount = { green: 0, stirring: 0, worlds: 0, room: 0, suns: 0 };
  for (const world of worlds) {
    const system = Math.floor(world.key / 256);
    if (!shown(system)) continue;
    let sun = suns.get(system);
    if (sun === undefined) suns.set(system, (sun = { system, green: 0, glow: 0, room: 0 }));
    const life = lifeOfWorld(world, home, years);
    count.worlds += 1;
    if (life.stage === 'GREEN') count.green += 1;
    else if (life.stage === 'STIRRING') count.stirring += 1;
    sun.green = Math.max(sun.green, life.green);
    sun.glow = Math.max(sun.glow, life.glow);
    sun.room = Math.min(1, sun.room + potential(world.facts, years));
  }
  count.suns = suns.size;
  for (const sun of suns.values()) if (sun.room > 0) count.room += 1;
  return { suns: [...suns.values()].filter((sun) => sun.glow > 0 || sun.room > 0), count };
}

/* ------------------------------------------------------------------ the LIFE scale */

/**
 * The LIFE scale: life's whole beginning, 10 to 470 million years (the last world to green is at its full by then), opened out. On the TIMELINE's own scale the ignition is
 * under two hundredths of the length, a few pixels, too narrow to drag through. The same clock: only the stretch differs.
 */
export const LIFE_SCALE = { from: LIFE_YEARS.protoFrom, to: 470e6 } as const;

/** The LIFE scale's place `u` (0 to 1) as the cycle's `f`, and back (held at its ends). */
export const fOfLifeScale = (u: number): number => fOfYears(LIFE_SCALE.from + Math.min(1, Math.max(0, u)) * (LIFE_SCALE.to - LIFE_SCALE.from));
export const lifeScaleOf = (f: number): number => Math.min(1, Math.max(0, (yearsAt(f) - LIFE_SCALE.from) / (LIFE_SCALE.to - LIFE_SCALE.from)));

/** Life's ages in order, by the years they begin (`LIFE_YEARS`). */
const AGES: readonly { from: number; word: string }[] = [
  { from: LIFE_YEARS.protoFrom, word: 'PROTO-LIFE' },
  { from: LIFE_YEARS.igniteFrom, word: 'THE IGNITION' },
  { from: LIFE_YEARS.igniteTo, word: 'THE WINNOWING' },
  { from: LIFE_YEARS.greenFrom, word: 'THE GREENING' },
];

/** The LIFE scale's marks: `f` here is the place on that scale, as `TIMELINE`'s are on its own. */
export const lifeMarks = (): Mark[] => AGES.map((age) => ({ f: (age.from - LIFE_SCALE.from) / (LIFE_SCALE.to - LIFE_SCALE.from), word: age.word }));

/** Life's age at `f`, or the cycle's act outside them. */
export function lifeAgeWord(f: number): string {
  const years = yearsAt(f);
  if (years >= LIFE_YEARS.greenTo) return actAt(f).name;
  let word = actAt(f).name;
  for (const age of AGES) if (years >= age.from) word = age.word;
  return word;
}

/** The line under the LIFE scale: `PREVIEW · 82.0 MILLION YEARS IN · THE IGNITION`; where there is no age to give, the panel's own words for that. */
export function lifeMoment(f: number, preview: boolean): string {
  const { age, noScale } = measuresAt(f);
  const at = noScale ? NO_SCALE : age ? `${ageAt(f)} IN` : `AGE ${NO_MEASURE}`;
  return `${preview ? 'PREVIEW' : 'NOW'} · ${at} · ${lifeAgeWord(f)}`;
}

/* ------------------------------------------------------------------ the panel's words */

/** The sky's quiet readings for the panel (`dive.ts`, inside HOME, while one of the two is shown). */
export const SHOW_READINGS = { green: 'home-green', stirring: 'home-stirring', worlds: 'home-worlds', room: 'home-room', suns: 'home-room-suns' } as const;

function reading(meters: readonly HomeReading[], id: string): number | null {
  const value = meters.find((meter) => meter.id === id)?.value;
  return value === undefined || !Number.isFinite(value) ? null : value;
}

/** The counts as the sky sent them, or null until it has. */
export function shownCount(meters: readonly HomeReading[]): ShowCount | null {
  const [green, stirring, worlds, room, suns] = [SHOW_READINGS.green, SHOW_READINGS.stirring, SHOW_READINGS.worlds, SHOW_READINGS.room, SHOW_READINGS.suns].map((id) => reading(meters, id));
  if (green === null || stirring === null || worlds === null || room === null || suns === null) return null;
  return { green, stirring, worlds, room, suns };
}

const thousands = (n: number): string => Math.round(n).toLocaleString('en-US');
const worldsOf = (n: number): string => `${thousands(n)} ${Math.round(n) === 1 ? 'WORLD' : 'WORLDS'}`;

/** ENTROPY's two lines: where more could be written, and how much of the time to write it is left. */
export function entropyLines(count: ShowCount, f: number): string[] {
  const left = timeLeft(yearsAt(f));
  if (count.room === 0) return [left > 0 ? 'NOTHING COULD BE WRITTEN YET' : 'NOTHING MORE CAN BE WRITTEN'];
  return [`MORE COULD BE WRITTEN ROUND ${thousands(count.room)} OF ${thousands(count.suns)} SUNS`, `${Math.round(left * 100)}% OF THE TIME TO WRITE IT IS LEFT`];
}

/** LIFE's line in three parts, each in its own light's colour: `204 WORLDS GREEN`, `12 STIRRING`, `OF 690`. */
export function lifeParts(count: ShowCount): { green: string | null; stirring: string | null; rest: string } {
  if (count.green === 0 && count.stirring === 0) return { green: null, stirring: null, rest: 'NOTHING LIVES YET' };
  return {
    green: count.green > 0 ? `${worldsOf(count.green)} GREEN` : null,
    stirring: count.stirring > 0 ? (count.green > 0 ? `${thousands(count.stirring)} STIRRING` : `${worldsOf(count.stirring)} STIRRING`) : null,
    rest: `OF ${thousands(count.worlds)}`,
  };
}

/** The hover words for a sun while LIFE is shown: `LIFE: 2 WORLDS GREEN, 1 STIRRING`, or when its first will green; null when it never has any. */
export function sunLifeLine(worlds: readonly ShownWorld[], system: number, home: number, years: number): string | null {
  const mine = worlds.filter((world) => Math.floor(world.key / 256) === system);
  const { count } = showAt(mine, () => true, home, years);
  if (count.green > 0 || count.stirring > 0) {
    const parts = lifeParts(count);
    return `LIFE: ${[parts.green, parts.stirring].filter((part) => part !== null).join(', ')}`;
  }
  let first = Infinity;
  for (const { facts } of mine) if (habitability(facts, Math.max(years, facts.litAt ?? Infinity)) >= HABIT.line) first = Math.min(first, greenAt(facts) ?? Infinity);
  return Number.isFinite(first) && first > years ? `LIFE: GREENS AT ${ageWords(first)}` : null;
}
