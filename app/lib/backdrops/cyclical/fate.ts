import { STILL_FROM } from './cycle';
import { BY_EDGE, GREAT } from './drawing-in';
import type { Cycle } from './rails';

/**
 * PORTABLE: FATE. CYCLICAL OMEGA's stage of a dot's life, from its rails fate (SPEC-starfield-3.md, push 3: a galaxy looks its
 * age). `rails.ts` fixes every matter dot's whole life when the cycle is made: when it ignites (`ignite`, Infinity: never),
 * how long it burns (`tau`, the time its light takes to fall to 1/e) and when a black hole takes it (`swallow`, Infinity:
 * never), all as shares of the cycle. This reads that fate at the moment `f` and says where in its life the dot is.
 *
 * Pure: no DOM, no engine, no clock, no random. It imports a TYPE from `./rails` and nothing else (never its builders), and
 * never changes what it is given. `rails.ts` names no stages of its own (it speaks of "ignites", "burns", "swallowed"), so these
 * follow its words.
 *
 * The stages (by age, which goes with the time since ignition in burn times, `tau`):
 *   unlit      before it ignites, or never lit                    age 0
 *   young      thick with gas and blue suns                       age 0 .. YOUNG_TO
 *   burning    the gas going, gold                                age YOUNG_TO .. BURNING_TO
 *   fading     the gas gone, reddening                            age BURNING_TO .. 1
 *   spent      the RED GLOW, from about 4.3 tau on, to the end    age 1
 *   swallowed  from `swallow` on: the black hole has it           age as it was at that moment
 * `age` is how far its light has gone from whole to the red glow (`ageOf`, below), 0..1: STARFIELD's `ageStars` takes it (R3:
 * 0 = young, 1 = the red glow). A stage boundary belongs to the LATER stage (an age of YOUNG_TO is burning). Swallowing
 * wins over every other stage from `f >= swallow`, even for a dot that never lit (then age 0).
 *
 * Odd input has a stated answer, never NaN: a NaN `f` is read as 0 (the cycle's start); a NaN `ignite`
 * is never lit (a negative one is lit from the start); a NaN `swallow` is never swallowed; a NaN, zero or
 * negative `tau` is TAU_LEAST (it burns out at once). Infinity as `f` is the far end of time.
 */

export type Stage = 'unlit' | 'young' | 'burning' | 'fading' | 'spent' | 'swallowed';

/** The stages in the order a dot lives them: a dot only ever moves forward through this list. */
export const STAGES: readonly Stage[] = ['unlit', 'young', 'burning', 'fading', 'spent', 'swallowed'];

/** The age at which each stage ends: young, burning and fading; spent is the rest. */
export const YOUNG_TO = 0.25;
export const BURNING_TO = 0.6;
export const FADING_TO = 1;

/**
 * THE LONG RED GLOW (Luke, 2026-12-22: "A long red glow"; and the same day: things "should be emergent"). What a galaxy has left is
 * worked out from what it is made of, in burn times (`tau`) since its first light:
 *   GAS turns into stars, a share of what is left of it at a time (`gasLong`), so births are thick at first and thin out by themselves;
 *   STARS are born in one mix always: big `blue` ones that burn out almost at once, ones like the sun, and small red ones that outlast
 *   the cycle (`part` of each birth, and how `long` they burn).
 * So a galaxy is blue while it has gas, gold when the gas is gone and the blue ones with it, then red: nothing paints its age, and none
 * goes dark by itself (a hole takes it first). Until then it was one fall, `exp(-x)`: most were ash before the universe turned.
 * One curve, read by the web's colour, the meters and the life inside (`ageOf`), so a galaxy has one age at every zoom.
 */
export const GLOW = {
  gasLong: 0.8,
  stars: [
    { name: 'blue', part: 0.52, long: 0.1 },
    { name: 'sunlike', part: 0.28, long: 1.6 },
    { name: 'red', part: 0.2, long: 30 },
  ],
  /** What is left when the glow is all red (age 1). */
  redAt: 0.22,
};
/** The gas not yet turned into stars after `x` burn times, 1 at first light. */
export const gasAt = (x: number): number => (x > 0 ? Math.exp(-x / GLOW.gasLong) : 1);
/** Of all that turned into stars, what stars that burn for `long` still have to burn (every birth so far, each as burnt as it is old). */
const unburnt = (x: number, long: number): number => (long * (Math.exp(-x / long) - Math.exp(-x / GLOW.gasLong))) / (long - GLOW.gasLong);
/** The curve (gas and unburnt stars) and how fast it burns, worked out once: `GLOW_STEPS` a burn time, to `GLOW_MOST` of them. */
const GLOW_STEPS = 32;
const GLOW_MOST = 32;
const LEFT = new Float64Array(GLOW_STEPS * GLOW_MOST + 2);
const BURN = new Float64Array(GLOW_STEPS * GLOW_MOST + 2);
for (let k = 0; k < LEFT.length; k += 1) {
  const x = k / GLOW_STEPS;
  LEFT[k] = gasAt(x);
  for (const sort of GLOW.stars) {
    const still = sort.part * unburnt(x, sort.long);
    LEFT[k] += still;
    BURN[k] += still / sort.long;
  }
}
function onCurve(curve: Float64Array, x: number): number {
  if (!(x > 0)) return curve[0];
  const at = x >= GLOW_MOST ? GLOW_STEPS * GLOW_MOST : x * GLOW_STEPS;
  const k = at | 0;
  return curve[k] + (curve[k + 1] - curve[k]) * (at - k);
}
/** What is left (1 at first light) after `x` burn times, and how fast it burns then (a burn time's share). */
export const leftAt = (x: number): number => onCurve(LEFT, x);
export const burnAt = (x: number): number => onCurve(BURN, x);
/** The age (0 young, 1 the red glow) after `x` burn times: how far it has gone from whole to `GLOW.redAt`. */
export const ageOf = (x: number): number => Math.min(1, Math.max(0, (1 - leftAt(x)) / (1 - GLOW.redAt)));

/** The burn time read for a `tau` that is NaN or not above 0 (a share of the cycle): out in an instant. */
export const TAU_LEAST = 1e-6;

/** How many years one whole cycle stands for: the one number, read by the words, the life inside a galaxy and the time-scale line
 * (the slow clock runs at it from dawn: `cosmology.ts` `rateAt`). A choice: long enough for suns to burn out and holes to swallow the rest (not 13.8 billion,
 * the age of the universe now: that is part way through a cycle). */
export const YEARS_PER_CYCLE = 100e9;

/** The words never read more than this many years (keeps the label within WORDS_MOST characters for any `f`). */
const YEARS_MOST = 99.9e9;

/** The longest `words` is. */
export const WORDS_MOST = 33;

/** A dot's fate: the same three columns `rails.ts` keeps per matter dot. */
export type Fate = { ignite: number; tau: number; swallow: number };

/** What `stageOf` answers. */
export type Reading = { stage: Stage; age: number; words: string };

/** `stageInto`'s answer: the stage and age with no words, so reading it allocates nothing. */
export type Place = { stage: Stage; age: number; years: number };

/** The columns of a cycle that hold fates (a `Cycle` has them). */
export type FateColumns = Pick<Cycle, 'ignite' | 'tau' | 'swallow'> & Partial<Pick<Cycle, 'by'>>;

/**
 * A dot's fate in a typed array (`fateAt`'s output): [IGNITE, TAU, SWALLOW]. A typed array and not an object, because storing
 * doubles into object fields allocated a number on each store in V8 (measured: about 47 bytes a call over three fields).
 */
export type FateBuf = Float64Array;
export const IGNITE_AT = 0;
export const TAU_AT = 1;
export const SWALLOW_AT = 2;

/** A fresh buffer to pass to `fateAt` again and again. */
export const newFate = (): FateBuf => Float64Array.of(Infinity, TAU_LEAST, Infinity);

/** A fresh `Place` for `stageInto`. */
export const newPlace = (): Place => ({ stage: 'unlit', age: 0, years: 0 });

/**
 * Dot `i`'s fate from the columns, written into `out` (returned: nothing is allocated). The columns are read as they are,
 * Float32 rounding and all; junk is answered by `stageInto`, not here.
 */
export function fateAt(columns: FateColumns, i: number, out: FateBuf): FateBuf {
  out[IGNITE_AT] = columns.ignite[i];
  out[TAU_AT] = columns.tau[i];
  // (THE DARK FROM ONE SIDE: the edge passes a galaxy and leaves it be, for whoever is in it: its suns stay to POINT B.)
  out[SWALLOW_AT] = GREAT.on && columns.by?.[i] === BY_EDGE ? STILL_FROM : columns.swallow[i];
  return out;
}

/** The same fate as the plain object `stageOf` takes (allocates the object; for the odd one-off, not the hot path). */
export const fateOf = (buf: FateBuf): Fate => ({ ignite: buf[IGNITE_AT], tau: buf[TAU_AT], swallow: buf[SWALLOW_AT] });

/**
 * Where the dot is in its life at `f`, written into `out` (returned): the stage, its age 0..1, and `years` (how long since it
 * ignited, in the words' years: 0 before; for a swallowed dot the years at the moment it was swallowed, 0 if it never lit).
 * Writes numbers into `out`'s fields (the check measures what that costs; it is not claimed free).
 */
export function stageInto(out: Place, fate: Fate, f: number): Place {
  return placeOf(out, fate.ignite, fate.tau, fate.swallow, f);
}

/** `stageInto` for a fate in a buffer (what `fateAt` writes). */
export function stageIntoBuf(out: Place, fate: FateBuf, f: number): Place {
  return placeOf(out, fate[IGNITE_AT], fate[TAU_AT], fate[SWALLOW_AT], f);
}

function placeOf(out: Place, ignite0: number, tau0: number, swallow0: number, f: number): Place {
  const at = f !== f ? 0 : f;
  const ignite = ignite0 !== ignite0 || ignite0 === Infinity ? Infinity : ignite0;
  const swallow = swallow0 !== swallow0 ? Infinity : swallow0;
  const tau = tau0 > 0 ? tau0 : TAU_LEAST; // NaN > 0 is false: TAU_LEAST too
  // The moment the story stops: the swallowing, or never.
  const taken = swallow !== Infinity && at >= swallow;
  const end = taken ? swallow : at;
  const lit = ignite !== Infinity && end >= ignite;
  const gone = lit ? end - ignite : 0;
  const since = gone >= 0 ? gone : 0; // Infinity minus Infinity (both ends unbounded) is no time at all
  const share = since / tau;
  const age = lit ? (share === share ? ageOf(share) : 1) : 0; // Infinity / Infinity (an unending burn at the far end) reads as 1
  out.age = age;
  out.years = since * YEARS_PER_CYCLE;
  if (taken) out.stage = 'swallowed';
  else if (!lit) out.stage = 'unlit';
  else if (age < YOUNG_TO) out.stage = 'young';
  else if (age < BURNING_TO) out.stage = 'burning';
  else if (age < FADING_TO) out.stage = 'fading';
  else out.stage = 'spent';
  return out;
}

/** `2.1 BILLION YEARS`, `340 MILLION YEARS`, `12,000 YEARS`: one decimal, and from 10 up a whole number says no `.0` (as `cosmology.ts`'s `tenths`, which reads this file). */
export function yearsOf(years: number): string {
  const y = years !== years || years < 0 ? 0 : Math.min(YEARS_MOST, years);
  const tenths = (n: number): string => n.toFixed(1).replace(/^(\d\d+)\.0$/, '$1');
  if (y >= 999.95e6) return `${tenths(y / 1e9)} BILLION YEARS`;
  if (y >= 1e6) return `${tenths(y / 1e6)} MILLION YEARS`;
  return `${(Math.round(y / 1000) * 1000).toLocaleString('en-US')} YEARS`;
}

/** The word for a stage, everywhere it is said: the label under the pointer (`sim.ts`) and the corner's (`wordsOf`). */
export function stageWord(stage: Stage): string {
  return stage === 'spent' ? 'RED GLOW' : stage.toUpperCase();
}

/** The readout's label for a place: the stage word first, then how far in (`BURNING · 2.1 BILLION YEARS IN`). */
export function wordsOf(place: Place): string {
  const stage = stageWord(place.stage);
  if (place.stage === 'unlit' || place.stage === 'swallowed') return stage;
  return `${stage} · ${yearsOf(place.years)} IN`;
}

/** The whole answer for one fate at `f`: stage, age and the readout's words (allocates the answer; the hot path uses `stageInto`). */
export function stageOf(fate: Fate, f: number): Reading {
  const place = stageInto(newPlace(), fate, f);
  return { stage: place.stage, age: place.age, words: wordsOf(place) };
}
