/**
 * HOW LONG A SUN LIVES AND HOW IT ENDS, FROM WHAT HAPPENED TO IT (Luke, 2026-12-23: "true lifespan for suns that emergently vary depending on the appropriate
 * circumstances"). Nothing here is dealt and nothing is a dial for how many of what there should be:
 *
 *   HOW HEAVY   it was born. The heavier the hotter it burns: 60 Suns' worth lasts 3 million years, one like ours 10 thousand million, half of one outlasts the cycle.
 *   ITS GAS     and what that was made of (`ash`). Clean gas, before any sun had died, holds its light in less well: a small sun of it burns brighter and is spent
 *               in two thirds of the time. A great one keeps its skin, for its light has no dust to push on; one of dusty gas blows its own skin away.
 *   ITS SPIN    A cloud's swirl goes into worlds and partners or stays in the sun. A great sun that kept it is stirred, and burns more of itself: up to a quarter longer.
 *               One lighter than 1.3 Suns is braked by its own wind, and it makes no difference.
 *   WHAT FALLS IN   in thick gas a great sun goes on drinking. Two suns so near that they touch become one, heavier, and its life is the heavier one's.
 *   A PARTNER   near by takes the skin of the first to swell, before it can become a giant. (Fed itself, it may blow up long after: `book.ts` LATE.)
 *   WHAT PASSES near the heart suns pass so close that a swollen one's thin skin is torn off it.
 *
 * Lives: Raiteri, Villata and Navarro 1996 (Astronomy and Astrophysics 315, 105), a formula in mass and metals for 0.6 to 120 Suns. Which great ones fall in with next to no
 * blast: Sukhbold and others 2016 (https://arxiv.org/abs/1510.04643: 22 to 25 and 27 to 30 Suns "rarely explode"), and of clean gas those over 40 (Heger and
 * others 2003, https://arxiv.org/abs/astro-ph/0212469). Winds that bare a great sun: from about 30, in dusty gas (the same).
 *
 * PURE sums. `book.ts` calls them at its door and keeps only the whole numbers that come out.
 */

/** One cycle in years (`fate.ts` YEARS_PER_CYCLE, a hundred thousand million). */
const CYCLE_YEARS = 1e11;
/** The kinds of gas a sun can be born of, by its metals: from what the first suns had to three halves of our own Sun's. */
export const METALS = [0.0001, 0.0004, 0.001, 0.003, 0.006, 0.01, 0.015, 0.022] as const;

/** Lines drawn by what is known (the Sun = 1): see the top for whose. */
export const LINES = {
  /** Lighter than this at birth it outlasts the cycle. */
  least: 0.5,
  /** Up to here it breathes its skin off so slowly that the ember is cold before there is anything to light: it fades. */
  faint: 0.85,
  /** From here it ends in a blast. */
  heavy: 8,
  /** Falls in with next to no blast, from and to; a fast spinner is thrown apart all the same (`flung`). */
  dark: [[22, 25], [27, 30]] as const,
  flung: 0.6,
  /** From here its own light blows its skin away, if there is dust in it (`METALS` from this one up); if there is none, and it is heavier than `falls`, it goes dark. */
  bares: 30,
  dusty: 4,
  falls: 40,
  /** Lighter than this its wind brakes it. */
  braked: 1.3,
} as const;

/** How a sun ends. */
export const END = { outlives: 0, fades: 1, ring: 2, bared: 3, blast: 4, bare: 5, dark: 6 } as const;
export type End = (typeof END)[keyof typeof END];
/** In words, for the card and the table. */
export const END_WORDS: Readonly<Record<End, string>> = {
  0: 'outlives the cycle',
  1: 'fades to an ember',
  2: 'swells, pulses, sheds lit shells',
  3: 'stripped before it is done',
  4: 'swells and blows up',
  5: 'blows its skin off, then up',
  6: 'falls in and goes dark',
};

/** WHICH RULE decided the end: one for each branch of `lifeFrom`, set there and nowhere else, so what is said of a sun (`why.ts`) can't drift from what is done to it. */
export const WHY = { small: 0, faint: 1, middle: 2, stripped: 3, torn: 4, great: 5, partner: 6, window: 7, ownLight: 8, cleanGreat: 9, cleanVast: 10 } as const;
export type Why = (typeof WHY)[keyof typeof WHY];

/** How many years a sun of this mass, of gas with these metals, shines. */
export function yearsOf(mass: number, metals: number): number {
  const z = Math.log10(Math.max(7e-5, Math.min(0.03, metals)));
  const m = Math.log10(Math.max(0.3, Math.min(120, mass)));
  const a = 10.13 + 0.07547 * z - 0.008084 * z * z; /* REAL C13 */
  const b = -4.424 - 0.7939 * z - 0.1187 * z * z; /* REAL C13 */
  const c = 1.262 + 0.3385 * z + 0.05417 * z * z; /* REAL C13 */
  return 10 ** (a + b * m + c * m * m);
}

export type Born = {
  /** Its birth mass (the Sun = 1), and its near partner's, if it has one: how near, 0 (the nearest there are) to 1 (`book.ts` BookPair). */
  readonly mass: number;
  readonly second?: number;
  readonly near?: number;
  /** How much of its cloud's swirl it kept, 0 to 1 (`spinOf`). */
  readonly spin: number;
  /** The gas it was born in, 0 to 1. */
  readonly gas: number;
  /** How often something passes near, against how often in the middle of the heart (0 to 1: `passesAt`). */
  readonly passes: number;
};
export type Life = {
  /** Years, and the mass it burnt as (what fell in counted). */
  readonly years: number;
  readonly mass: number;
  readonly end: End;
  readonly why: Why;
  /** It is two that became one; its skin was taken, by a partner or by one that passed. */
  readonly merged: boolean;
  readonly taken: '' | 'partner' | 'passing';
};

/** Two suns nearer than this touch, and become one. */
const TOUCH = 0.12;
/** How much a great sun goes on drinking from the thickest gas, and from which mass. */
const DRINKS = { most: 0.12, from: 5 } as const;
/** Something passes near enough to tear a swollen sun's skin off once in so many years, in the very heart. */
const PASSES_EVERY = 1.5e8;
/** The part of its life for which a sun is swollen. */
const SWOLLEN = 0.1;

const clamp = (t: number): number => (t > 0 ? (t < 1 ? t : 1) : 0);

export function lifeFrom(b: Born, metals: number): Life {
  const merged = b.second !== undefined && (b.near ?? 1) < TOUCH;
  let mass = merged ? b.mass + 0.93 * (b.second ?? 0) : b.mass; // (A little is thrown out as they join.)
  mass *= 1 + DRINKS.most * clamp(b.gas) * clamp((mass - DRINKS.from) / 10);
  const spin = merged ? 1 : mass < LINES.braked ? 0 : clamp(b.spin);
  // (Stirred by its spin it burns more of itself; the heavier, the more.)
  // (In whole thousands from here on: two browsers' powers may differ in the last digit, and the line below must fall the same way for both.)
  const years = 1000 * Math.round((yearsOf(mass, metals) * (1 + 0.25 * spin * spin * clamp((mass - LINES.braked) / 8))) / 1000 + 0.00123457);
  const partner = !merged && b.second !== undefined && b.second >= LINES.least * 0.5;
  const torn = !partner && years * SWOLLEN * clamp(b.passes) > PASSES_EVERY;
  const taken = partner ? 'partner' : torn ? 'passing' : '';
  const dusty = metals >= METALS[LINES.dusty];
  let end: End;
  let why: Why;
  if (b.mass < LINES.least && !merged) {
    end = END.outlives;
    why = WHY.small;
  } else if (mass >= LINES.heavy) {
    if (mass >= LINES.bares) {
      end = dusty ? END.bare : mass >= LINES.falls ? END.dark : END.blast;
      why = dusty ? WHY.ownLight : mass >= LINES.falls ? WHY.cleanVast : WHY.cleanGreat;
    } else if (LINES.dark.some(([from, to]) => mass >= from && mass < to) && spin < LINES.flung) {
      end = END.dark;
      why = WHY.window;
    } else {
      end = taken === 'partner' ? END.bare : END.blast;
      why = taken === 'partner' ? WHY.partner : WHY.great;
    }
  } else if (taken !== '') {
    end = END.bared;
    why = taken === 'partner' ? WHY.stripped : WHY.torn;
  } else {
    end = mass < LINES.faint ? END.fades : END.ring;
    why = mass < LINES.faint ? WHY.faint : WHY.middle;
  }
  return { years, mass, end, why, merged, taken };
}

/** That life in shares of the cycle. */
export const shareOf = (life: Life): number => life.years / CYCLE_YEARS;

/**
 * How much of its cloud's swirl a sun kept: what went into its worlds and partners it hasn't. (Our own Sun has a hundredth of its family's.)
 * `worlds`: how many it has; `far`: a partner far out took most of it.
 */
export const spinOf = (worlds: number, far: boolean): number => clamp((far ? 0.35 : 1) * (1 - 0.14 * worlds) + 0.02);

/** How often suns pass near one another at a place, against the middle of the heart: `out` from the middle of a galaxy `radius` wide. */
export const passesAt = (out: number, radius: number): number => Math.exp(-out / Math.max(1, 0.07 * radius));
