/**
 * THE SPARKLE, joined to a galaxy you are in: its book is written (`book.ts`), its points worked out (`sparkle.ts`), a little each step so no
 * picture waits, and from then on `starfieldplus/draw-sparkle.ts` asks for the points of the universe's own moment.
 */
import { CARE } from '../starfieldplus/grand';
import { type Points, sparkleIn } from '../starfieldplus/draw-sparkle';
import type { StarState } from '../starfieldplus/state';
import { writing, type Book } from './book';
import type { Fate } from './fate';
import type { Field } from './field';
import { SPARKLE, newPoints, sparkleAt, sparkling, type Sparkle } from './sparkle';

/** The book's story stops here, wherever the galaxy is (a share of the cycle: the last act, when all holds still). */
const STORY_TO = 0.85;
/** How long it may work a step (ms), and how long it takes to come up once it is ready (ms). */
const WORK_MS = 0.6;
const COMES_UP = 1500;
/** How soon the pace falls back to time's own after it was run fast (a share left each step). */
const SETTLES = 0.985;
/** The two clocks are read a moment apart: over less than this (ms) nothing is said of the pace. */
const LEAST_MS = 8;

type Joined = {
  readonly name: string;
  making: Generator<void, Sparkle, void> | null;
  made: Sparkle | null;
  readonly points: Points;
  f: number;
  minutes: number;
  moment: number;
  real: number;
  pace: number;
  since: number;
};
const JOINED = new WeakMap<StarState, Joined>();

/** The one place that says how many suns are born when, and what pushes what: THE BOOK, from the galaxy's fate. */
export function* making(sky: StarState, seed: number, cycle: number, fate: Fate): Generator<void, Sparkle, void> {
  const portrait = sky.portrait as NonNullable<StarState['portrait']>;
  const field = portrait.field as unknown as Field;
  const suns = sky.systems.map(({ x, y, z, mass, heat }) => ({ x, y, z, mass, heat }));
  const book: Book = yield* writing({ seed, suns, gas: (s) => field.at(s.x, s.y, s.z).gas, from: fate.ignite, tau: fate.tau, until: Math.min(fate.swallow, STORY_TO), lives: 'true' });
  return yield* sparkling({ seed, cycle, book, suns, faint: portrait.grains, at: (x, y, z) => field.at(x, y, z) });
}

/** Once a step, in a galaxy: `f` how far its cycle has gone, `moment` the universe's clock and `real` the wall's (ms). `whole`: motion off, where no step may follow: all at once. */
export function joinSparkle(sky: StarState, seed: number, cycle: number, fate: Fate | null, f: number, minutes: number, moment: number, real: number, whole = false): void {
  if (!SPARKLE.on || fate === null || sky.portrait === null || sky.portrait.field === undefined || !Number.isFinite(fate.ignite)) return;
  const name = `${seed}/${cycle}/${fate.ignite}/${fate.tau}/${fate.swallow}`;
  let mine = JOINED.get(sky);
  if (mine === undefined || mine.name !== name) {
    const fresh: Joined = { name, making: making(sky, seed, cycle, fate), made: null, points: newPoints(), f, minutes, moment, real, pace: 1, since: real };
    JOINED.set(sky, fresh);
    sparkleIn(sky, (still) => {
      if (fresh.made === null || !SPARKLE.on) return null;
      const points = sparkleAt(fresh.made, fresh.f, fresh.minutes, fresh.pace, still, fresh.points);
      const up = still ? 1 : Math.min(1, (fresh.real - fresh.since) / COMES_UP);
      if (up < 1) for (let i = 0; i < points.n; i += 1) points.light[i] *= up;
      return points;
    });
    mine = fresh;
  }
  if (mine.making !== null) {
    const until = CARE.now() + WORK_MS;
    do {
      const step = mine.making.next();
      if (step.done === true) {
        [mine.made, mine.making, mine.since] = [step.value, null, real];
        break;
      }
    } while (whole || CARE.now() < until);
  }
  // How fast time runs: at its own pace it is 1 to the last digit, so everyone has the same points; run fast or dragged, it is felt a little longer.
  const passed = real - mine.real;
  mine.f = f;
  mine.minutes = minutes;
  if (passed >= LEAST_MS || passed < 0) {
    const now = Math.abs((moment - mine.moment) / passed);
    mine.pace = Math.max(now, mine.pace > SPARKLE.calmTo ? mine.pace * SETTLES : 0);
    mine.moment = moment;
    mine.real = real;
  }
}

/** A galaxy's sparkle once it is worked out (null: not yet, or none). */
export const sparkleFor = (sky: StarState): Sparkle | null => JOINED.get(sky)?.made ?? null;
