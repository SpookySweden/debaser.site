/**
 * Luke's cyclical cosmology as CYCLICAL OMEGA's map and clock (C1 of `thinkers/OMEGA-STRUCTURE/COSMOLOGY.md`; Luke, 2026-12-12:
 * "follow the cosmology i layed out in how exactly they function", and to the box: "Slow opening", "Your diagram's").
 *
 * THE ACTS: the cycle cut by what happens in it, his five phases among OMEGA's own. `cycle.ts`'s `PHASES` are not these and are
 * not touched (other code reads their ids); their words are on no screen (2026-12-22): every line that names a moment, the corner's, the
 * strip's, HOME's and the hover's, takes it from `actAt`.
 * THE CLOCK: the universe's age starts at 0 with the flight out (f 0), races to its first year as the flight ends, runs slow
 * through the rest of the opening and lets go at dawn. From 0 to the first sun (f 0.25) it covers the first 100 million years; from there on it is OMEGA's own, a cycle's worth of `YEARS_PER_CYCLE`, so every
 * "years in" a sun or galaxy reads (`fate.ts`, all at or after `IGNITE.from` 0.25) is as it was. It stops at POINT B.
 *
 * Pure: nothing is kept, nothing is drawn. The corner readout reads it (C2, the naming line): the act's name in its title, the
 * age beside the time, an act's line once as it begins; SANDBOX's strip is cut by the acts.
 */
import { RESCALE_FROM, SPREAD_TO, STILL_FROM, ease, scaleAt } from './cycle';
import { smallWords, YEAR_S } from '../shared/time-scale';
import { drawnFrom } from './drawing-in';
import { YEARS_PER_CYCLE } from './fate';
import { CYCLICAL_SEED, hash } from './rails';
import { SOUP } from './soup';

/**
 * GALAXY-LIFE section 6.2, OUT AND BACK (Luke, 2026-12-13: "Out and back"): the universe's true width, 1 at POINT B. THE SPREAD
 * (to f SPREAD_TO) and THE SHRINK (from RESCALE_FROM) are `scaleAt`'s, his; between them OUT, a quarter of a sine
 * up to WIDEST at THE TURN (f 0.6, EVENT HORIZON), and BACK, the code's `ease` down to 1 by POINT B (f STILL_FROM), still at
 * both ends. The true number only: the readout, the merger reach (section 6.4) and the far light read it; the picture's own
 * size is GL6's.
 */
export const WIDTH = { widest: 3, turn: 0.6 }; /* REAL B3 B6 */
export function widthAt(f: number): number {
  if (f < SPREAD_TO || f >= RESCALE_FROM) return scaleAt(f);
  if (f < WIDTH.turn) return 1 + (WIDTH.widest - 1) * Math.sin((Math.PI / 2) * ((f - SPREAD_TO) / (WIDTH.turn - SPREAD_TO)));
  if (f < STILL_FROM) return 1 + (WIDTH.widest - 1) * (1 - ease((f - WIDTH.turn) / (STILL_FROM - WIDTH.turn)));
  return 1;
}

/**
 * GL6b, THE PICTURE SPREADS (his Q5, "(a) You see it spread"): how much further apart the galaxies are drawn than at POINT B,
 * `widthAt` between SPREAD_TO and POINT B and 1 elsewhere (the spread and the shrink keep `scaleAt`'s own picture). Each galaxy keeps
 * its size: the camera's zoom stays the size zoom, this times it is the place zoom (`viewAt`). In steps of 1/512, so the picture
 * moves about a cell at the screen's edge at a time and the goo is not counted afresh every frame. `SPREAD.on` false is the way
 * back: 1 everywhere.
 */
export const SPREAD = { on: true, step: 512 };
export function spreadAt(f: number): number {
  if (!SPREAD.on || f < SPREAD_TO || f >= STILL_FROM) return 1;
  return Math.round(widthAt(f) * SPREAD.step) / SPREAD.step;
}

export type ActId = 'bounce' | 'infant' | 'dispersal' | 'dark-ages' | 'phase-lock' | 'dawn' | 'friction' | 'event-horizon' | 'point-b' | 'shrink' | 'pinch';
/** `line`: what is said as it begins (C2 shows it). */
export type Act = { id: ActId; from: number; name: string; line: string };

/** The acts in order, each from its `from` to the next one's, covering the cycle. The ids are older than the names (2026-12-22) and stay: other code reads them. */
export const ACTS: readonly Act[] = [
  { id: 'bounce', from: 0, name: 'THE VAULTS OPEN', line: 'THE VAULTS OPEN: WHAT WAS HIDDEN CAN BE READ' },
  { id: 'infant', from: 0.004, name: 'THE GOO', line: 'THE GOO: WHAT WERE HOLES ARE THREADS NOW' },
  { id: 'dispersal', from: 0.02, name: 'THE MAP', line: 'THE MAP: THE GOO IS THE DARK MATTER' },
  { id: 'dark-ages', from: 0.08, name: 'THE DARK AGES', line: "THE DARK AGES: GAS FALLS INTO THE GOO'S OLD GROOVES" },
  { id: 'phase-lock', from: 0.2, name: 'THE SEED', line: 'THE SEED: THE WEB GROWS ALONG THE OLD ONE' },
  { id: 'dawn', from: 0.25, name: 'COSMIC DAWN', line: 'COSMIC DAWN: THE FIRST SUNS LIGHT. FRICTION BEGINS' },
  // The long middle (2026-12-22; its name and line are a proposal, Luke's to choose): until then COSMIC DAWN ran to 35 billion years. From 1.1 billion, about where the real one ended.
  { id: 'friction', from: 0.26, name: 'FRICTION', line: 'FRICTION: POTENTIAL BURNS AWAY AS LIGHT' },
  { id: 'event-horizon', from: 0.6, name: 'EVENT HORIZON', line: 'EVENT HORIZON: THE HOLES WRITE IT ALL DOWN' },
  { id: 'point-b', from: 0.85, name: 'POINT B', line: 'POINT B: ONLY THE HOLES ARE LEFT. NOTHING LEAKS' },
  { id: 'shrink', from: 0.92, name: 'THAT IS THIS AND THIS IS THAT', line: 'THAT IS THIS AND THIS IS THAT: EVERYTHING DRAWS INTO ONE' },
  { id: 'pinch', from: 0.978, name: 'ONE HORIZON', line: 'ONE HORIZON: NOTHING LEFT UNACCOUNTED FOR. RELATIVITY CEASES' },
];

/** POINT B of a cycle that is drawn in, where the holes have gone too (THE BLACK ENDING; Luke, 2026-12-23: "actually one horizon"). */
const BLACK_LINE = 'POINT B: ONE HORIZON HOLDS EVERYTHING';
/** What is said as `act` begins in cycle `n`. */
export const lineOf = (act: Act, n: number): string => (act.id === 'point-b' && drawnFrom(n) ? BLACK_LINE : act.line);
/** The act of that moment, with its own cycle's line (SHOW VIEW's large words). */
export const actOf = ({ n, f }: Pick<Moment, 'n' | 'f'>): Act => {
  const act = actAt(f);
  return { ...act, line: lineOf(act, n) };
};

/** The act at share `f` of the cycle. */
export function actAt(f: number): Act {
  let at = ACTS[0];
  for (const act of ACTS) if (f >= act.from) at = act;
  return at;
}

/** The slow clock's anchors: share of the cycle, age in years. Straight to the second (equal ratios can't start from 0): one second, about a second into the flight out; then by equal ratios between each two, a year as the flight ends (the second and the year are only there to make the race readable: no claim). The opening's colour is all but gone by 1,000 years (4:30 of an hour's cycle); the rest of the 380,000 pass in the 18 seconds after. */
export const AGES: readonly (readonly [number, number])[] = [
  [0, 0],
  [0.0003, 1 / YEAR_S],
  [0.004, 1],
  [0.075, 1_000],
  [0.08, 380_000], /* REAL B8 */
  [0.2, 10e6],
  [0.25, 100e6], /* REAL B8 */
];
/**
 * The same with the hot soup (`soup.ts`, `SOUP.on`), which says what happens when: the bubbles by 3:35 of the hour and the first elements at 4:00 are
 * minutes old, not years. A millionth of a second at 3:00 (the colours come loose), 20 millionths at 3:35, 3 minutes at 4:00, then evenly (by equal ratios) to
 * 380,000 years as it clears. Before 3:00 a race from a millionth of a millionth: no claim but that it is before.
 */
export const HOT_AGES: typeof AGES = [
  [0, 0],
  [0.0003, 1e-12 / YEAR_S],
  [SOUP.from, 1e-6 / YEAR_S],
  [215 / 3600, 20e-6 / YEAR_S],
  [240 / 3600, 180 / YEAR_S],
  ...AGES.slice(4),
];
const ages = (): typeof AGES => (SOUP.on ? HOT_AGES : AGES);
/** The ages the clock is really anchored to, as it runs now (the hot soup's when it is on), without the start and the race before its first claim (WHAT IS REAL's card). */
export const anchoredAges = (): readonly (readonly [number, number])[] => ages().filter(([, years]) => years > 0 && (!SOUP.on || years * YEAR_S >= 0.99e-6));
const DAWN = AGES[AGES.length - 1];
/** Where the age starts (0 years): with the flight out, at the cycle's start. Were it later, the clock would have no years to count before it, as from POINT B on. */
export const AGE_FROM = AGES[0][0];
/** Years a whole share of the cycle over the straight first stretch. */
const firstRate = (): number => ages()[1][1] / (ages()[1][0] - AGE_FROM);

/** The universe's age at share `f`, in years: never falls; held from POINT B on. */
export function yearsAt(f: number): number {
  const g = Math.min(Math.max(f, 0), STILL_FROM);
  if (g >= DAWN[0]) return DAWN[1] + (g - DAWN[0]) * YEARS_PER_CYCLE;
  const AGES = ages();
  if (g <= AGES[1][0]) return Math.max(0, g - AGE_FROM) * firstRate();
  for (let k = 1; k < AGES.length - 1; k += 1) {
    const [fa, ya] = AGES[k];
    const [fb, yb] = AGES[k + 1];
    if (g <= fb) return ya * (yb / ya) ** ((g - fa) / (fb - fa));
  }
  return DAWN[1];
}

/** The share of the cycle at which the universe is `years` old (at 0, where the age starts; the first, where the clock stands still at POINT B). */
export function fOfYears(years: number): number {
  if (years <= 0) return AGE_FROM;
  if (years >= DAWN[1]) return Math.min(STILL_FROM, DAWN[0] + (years - DAWN[1]) / YEARS_PER_CYCLE);
  const AGES = ages();
  if (years <= AGES[1][1]) return AGE_FROM + years / firstRate();
  for (let k = 1; k < AGES.length - 1; k += 1) {
    const [fa, ya] = AGES[k];
    const [fb, yb] = AGES[k + 1];
    if (years <= yb) return fa + ((fb - fa) * Math.log(years / ya)) / Math.log(yb / ya);
  }
  return DAWN[0];
}

/** Years a whole share of the cycle at `f` (the slope of `yearsAt`): 0 from POINT B on. */
export function rateAt(f: number): number {
  if (f < AGE_FROM || f >= STILL_FROM) return 0;
  if (f >= DAWN[0]) return YEARS_PER_CYCLE;
  if (f < ages()[1][0]) return firstRate();
  return yearsAt(f) * slopeOf(f);
}
/** The log-slope of the stretch `f` lies in. */
function slopeOf(f: number): number {
  const AGES = ages();
  for (let k = 1; k < AGES.length - 1; k += 1) {
    const [fa, ya] = AGES[k];
    const [fb, yb] = AGES[k + 1];
    if (f < fb) return Math.log(yb / ya) / (fb - fa);
  }
  return 0;
}

/**
 * C6, THE SEEDS ON THE RAILS (COSMOLOGY.md; Luke, 2026-12-12: the first giants form by DIRECT collapse with no star phase).
 * A hole of the new cycle is not there at its full mass in the frame it appears: its well LOCKS 3 to 5 million years before it
 * is complete (`rushOf`), the gas rushes in straight to a HEAVY SEED of 10,000 to 1,000,000 suns (`seedSuns`), and from its
 * `born` it grows by equal ratios to the figure it reads today by `SEEDS.grown`. No galaxy but HOME has a heart before 10
 * million years. Words only: the hole's pull, swallowing and drawn size are the rails' as before.
 */
export const SEEDS = { rush: [3e6, 5e6] as const, lockLeast: 10e6, suns: [4, 6] as const, grown: 0.3, after: 0.05 }; /* REAL A8 */

/** A share in [0, 1) from a hole's (or a galaxy's) id, the cycle and a salt: the same in every frame and on every machine. */
function unitOf(id: number, n: number, salt: number): number {
  return hash(CYCLICAL_SEED, 47, salt, id, n) / 4294967296;
}

/** How long a hole's rush takes, in years. */
export const rushOf = (id: number, n: number): number => SEEDS.rush[0] + (SEEDS.rush[1] - SEEDS.rush[0]) * unitOf(id, n, 1);

/** When a hole complete at `born` locks its well (a share of the cycle): its rush before, never under 10 million years. */
export const lockOf = (born: number, id: number, n: number): number => fOfYears(Math.max(SEEDS.lockLeast, yearsAt(born) - rushOf(id, n)));

/** The heavy seed a hole's rush makes, in suns. */
export const seedSuns = (id: number, n: number): number => 10 ** (SEEDS.suns[0] + (SEEDS.suns[1] - SEEDS.suns[0]) * unitOf(id, n, 2));

/** When a hole complete at `born` has grown to its figure: f 0.30, or a little after a hole born late. */
export const grownAt = (born: number): number => Math.max(SEEDS.grown, born + SEEDS.after);

/** Where a hole is at share `f`: no well yet, the rush (the well locked, the seed growing), growing from its seed, or grown. */
export type SeedStage = 'none' | 'rush' | 'growing' | 'grown';
export function seedStage(f: number, born: number, id: number, n: number): SeedStage {
  if (f < lockOf(born, id, n)) return 'none';
  if (f < born) return 'rush';
  return f < grownAt(born) ? 'growing' : 'grown';
}

/**
 * The suns a hole is said to hold at share `f`: 0 before its lock; its seed by `ease(p)^2` through the rush (`p` the share of
 * the rush's years gone); from `born` by equal ratios from its seed to `today` (what the rails' mass says) at `grownAt`; then
 * `today`. Never falls while `today` does not.
 */
export function shownSuns(f: number, born: number, id: number, n: number, today: number): number {
  const lock = lockOf(born, id, n);
  if (f < lock) return 0;
  const seed = seedSuns(id, n);
  if (f < born) {
    const from = yearsAt(lock);
    const p = Math.min(1, Math.max(0, (yearsAt(f) - from) / Math.max(1, yearsAt(born) - from)));
    const e = p * p * (3 - 2 * p);
    return seed * e * e;
  }
  const grown = grownAt(born);
  if (f >= grown || !(today > 0)) return today > 0 ? today : seed;
  return seed * (today / seed) ** ((f - born) / (grown - born));
}

/** A galaxy with a heart but no hole of the cosmos under it: when its own seed is complete (C6: "the same law off a seeded lock of their own in the same window"). */
export const heartBornOf = (seed: number, n: number): number => 0.2126 + 0.0374 * unitOf(seed, n, 3);

/**
 * C8 (COSMOLOGY.md, inside an unlit galaxy): the share of its full radius a galaxy's heart is drawn, lensed and pulls at, now:
 * 0 until its well locks, growing to `HEART_SEED` through the rush (by years), to 1 by `grownAt` (f 0.30), never falling.
 */
export const HEART_SEED = 0.12;
export function heartShareAt(f: number, born: number, id: number, n: number): number {
  const lock = lockOf(born, id, n);
  if (!(f >= lock)) return 0;
  if (f < born) return HEART_SEED * Math.min(1, (yearsAt(f) - yearsAt(lock)) / Math.max(1, yearsAt(born) - yearsAt(lock)));
  const grown = grownAt(born);
  return f >= grown ? 1 : HEART_SEED + ((1 - HEART_SEED) * (f - born)) / (grown - born);
}

/** The acts as SANDBOX's strip draws them, each to the next one's start (the last to the cycle's end). */
export const ACT_SPANS: readonly (Act & { to: number })[] = ACTS.map((act, k) => ({ ...act, to: k + 1 < ACTS.length ? ACTS[k + 1].from : 1 }));

/**
 * THE NAMING LINE (C2; COSMOLOGY.md (3)): an act's line is said once as it begins, while the page watches it begin. `shown` ms
 * in the corner, `fade` ms in and out (none with reduced motion). `jump`: a step of a cycle's share this big or bigger is a
 * scrub (SANDBOX's strip, a reload, a sky started again): nothing is said, the title alone names the act.
 */
export const LINES = { shown: 12_000, fade: 500, jump: 0.01 };

/** A moment: the cycle and the share of it. */
export type Moment = { n: number; f: number };

/**
 * The line to say on going from `before` to `after` (`before` null: the page has just opened, or the readout was off): the
 * line of the act begun in between, or null (no act begun, a scrub, a step back, a reload).
 */
export function lineAt(before: Moment | null, after: Moment): string | null {
  if (before === null) return null;
  const step = after.n - before.n + (after.f - before.f);
  if (!(step > 0) || step >= LINES.jump) return null;
  const now = actAt(after.f);
  return after.n !== before.n || actAt(before.f).id !== now.id ? lineOf(now, after.n) : null;
}

/** Whether a line begun at real time `at` still stands at `now`, at share `f` of cycle `n`: for its `shown` ms, while its own act lasts (a scrub into another act takes it down). */
export const lineStands = (said: { line: string; at: number }, now: number, { f, n }: Moment): boolean => now - said.at < LINES.shown && lineOf(actAt(f), n) === said.line;

const FIRST_YEAR: readonly (readonly [number, string])[] = [
  [86_400, 'DAY'],
  [3_600, 'HOUR'],
  [60, 'MINUTE'],
  [1, 'SECOND'],
];

/** One decimal, but from 10 up a whole number says no `.0`: `9.8`, `20.2`, `10`, `100`. */
export const tenths = (n: number): string => n.toFixed(1).replace(/^(\d\d+)\.0$/, '$1');

/** Three significant figures at most, with commas below a million: `1,000`, `380,000`, `13.1 MILLION`, `60 BILLION`; under a year whole `DAYS`, `HOURS`, `MINUTES` or `SECONDS`. */
export function ageWords(years: number): string {
  const y = Math.max(0, years);
  if (y >= 999_500_000) return `${tenths(y / 1e9)} BILLION YEARS`;
  if (y >= 999_500) return `${tenths(y / 1e6)} MILLION YEARS`;
  if (y >= 1e3) {
    const step = 10 ** (Math.floor(Math.log10(y)) - 2);
    return `${(Math.round(y / step) * step).toLocaleString('en-US')} YEARS`;
  }
  if (y < 1) {
    // (The hot soup's first second, in figures: it begins at a millionth of one.)
    const s = y * YEAR_S;
    if (SOUP.on && s < 1) return `${smallWords(s)} SECONDS`;
    // The first year, by the clock: seconds, minutes, hours, days.
    const [size, word] = FIRST_YEAR.find(([each]) => y * YEAR_S >= each) ?? FIRST_YEAR[FIRST_YEAR.length - 1];
    const n = Math.floor((y * YEAR_S) / size);
    return `${n} ${word}${n === 1 ? '' : 'S'}`;
  }
  const whole = Math.floor(y);
  return `${whole} ${whole === 1 ? 'YEAR' : 'YEARS'}`;
}

/**
 * NO SCALE (Luke, 2026-12-22): where the readouts give a measurement. From THAT IS THIS AND THIS IS THAT to the turn they give
 * none, and from ONE HORIZON they say NO SCALE. Sizes, the age and the time start again together with the next cycle, as the
 * flight out does, and race with it (`AGES`, `width-words.ts`). Words only: the
 * picture reads none of this. The one rule for the corner, SANDBOX's strip and HOME's panel.
 */
const fromOf = (id: ActId): number => ACTS.find((act) => act.id === id)?.from ?? 0;
export const MEASURED = { goneFrom: fromOf('shrink'), noScaleFrom: fromOf('pinch') };
/** Where the flight out ends. */
export const FLIGHT_TO = fromOf('infant');
/** `rate`: what a second is worth; `time`: the clock, which also stops through POINT B. */
export type Measures = { size: boolean; age: boolean; rate: boolean; time: boolean; noScale: boolean };
export function measuresAt(f: number): Measures {
  const given = f < MEASURED.goneFrom;
  return { size: given, age: given, rate: given, time: f < STILL_FROM, noScale: f >= MEASURED.noScaleFrom };
}

/** What stands where a measurement would be. */
export const NO_MEASURE = '—';
export const NO_SCALE = 'NO SCALE';

/** The age at share `f` in words, or `—` where there is none to give. */
export const ageAt = (f: number): string => (measuresAt(f).age ? ageWords(yearsAt(f)) : NO_MEASURE);

/** A line with its distances and its years taken out: `VIEW 93 BILLION LY ACROSS` to `VIEW — ACROSS`. Counts and masses stay. */
export const unmeasured = (line: string): string => line.replace(/\d[\d,.]*(?: (?:THOUSAND|MILLION|BILLION|TRILLION))? (?:LY|AU|LIGHT-YEARS|YEARS?)\b/g, NO_MEASURE);
