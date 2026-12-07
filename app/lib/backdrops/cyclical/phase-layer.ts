/**
 * PORTABLE: PHASE. CYCLICAL OMEGA's phase layer (SPEC-starfield-3.md, "The phase layer"; push 3): the stage of the galaxy a
 * dive lands in, turned into values laid over the reader's own knob values (as the store's EASED layer lays its values), plus
 * the `age` for STARFIELD's `ageStars` (R3) and whether the galaxy is stepped at all.
 *
 *   `unlit` is the DARK end (SPEC-starfield-3.md: dark-matter threads with no stars yet): systems at the knob's minimum, glow 0,
 *   holes at the knob's minimum, age undefined. `young` is the brightest (the reader's own values). From `young` on, BLACK HOLES
 *   (`holes`) rise through the stages, SYSTEMS (`systems`, living suns) and GLOW (`glow`) fall; `swallowed` is the
 *   hole-dominated end (holes at their top, systems and glow at their bottom).
 *
 * The HOME galaxy (seed 1998) is ALWAYS ALIVE: neutral in every stage and at POINT B (values equal the reader's own, age
 * undefined, stepped true). `opts.homeFollows` (default false) is the one switch that lets it follow the cycle.
 * At POINT B a galaxy that is not home is truly still: `stepped` is false.
 *
 * Pure: no DOM, no engine, no random, no clock. Never writes its inputs. Odd input has a stated answer, never a throw:
 *   - an unknown stage (or a missing/odd `at`) is read as NEUTRAL: a copy of `own`, age undefined, stepped true;
 *   - a NaN / non-finite age gives age `undefined` (as `ageStars` reads it: no age) and sits at the start of its stage's band;
 *   - a number outside 0..1 is clamped, as `ageStars` clamps it.
 *
 * The stage strings are the same as fate.ts's `Stage` (defined here so the file stands alone).
 */

export type Stage = 'unlit' | 'young' | 'burning' | 'fading' | 'spent' | 'swallowed';

/** The stages in the order a dot lives them (the same list fate.ts has). */
export const STAGES: readonly Stage[] = ['unlit', 'young', 'burning', 'fading', 'spent', 'swallowed'];

/** The three knobs the layer moves: the keys in STARFIELDPLUS's def (`starfieldplus/def.ts`). */
export const KEY_HOLES = 'holes';
export const KEY_SYSTEMS = 'systems';
export const KEY_GLOW = 'glow';

/** Each knob's own range and step, copied from def.ts (BLACK HOLES 0..100 by 5, SYSTEMS 20..320 by 10, GLOW 0..100 by 5), with its default (the stand-in when the reader's own has none). */
export type Range = { min: number; max: number; step: number; dflt: number };
export const RANGES: Readonly<Record<'holes' | 'systems' | 'glow', Range>> = {
  holes: { min: 0, max: 100, step: 5, dflt: 50 },
  systems: { min: 20, max: 320, step: 10, dflt: 220 },
  glow: { min: 0, max: 100, step: 5, dflt: 50 },
};

/**
 * `ageStars`'s own shares (starfieldplus/sim.ts AGE_DWARFS, AGE_HOLES), copied so this file imports nothing: at age 1 this share
 * of the suns are DWARF and the holes are (1 + AGE_HOLES) times larger. The check reads sim.ts and fails if these drift.
 */
export const AGE_DWARFS = 0.5;
export const AGE_HOLES = 1.5;

/** Where each lit stage's age band runs (fate.ts: young to 0.25, burning to 0.6, fading to 1, spent is 1). */
const BAND: Readonly<Record<'young' | 'burning' | 'fading' | 'spent', readonly [number, number]>> = {
  young: [0, 0.25],
  burning: [0.25, 0.6],
  fading: [0.6, 1],
  spent: [1, 1],
};

/** How far along the cycle the layer's look is: the lit stages 0..0.9 by age (young at 0 is the reader's own), swallowed 1. */
export const PROGRESS_LIT_FROM = 0;
export const PROGRESS_LIT_TO = 0.9;

export type PhaseAt = { stage: Stage; age: number; home: boolean; pointB: boolean };
export type PhaseOut = { values: Record<string, unknown>; age: number | undefined; stepped: boolean };
export type PhaseOpts = { homeFollows?: boolean };
export type Weights = { hot: number; dwarf: number; holeGrowth: number };

const isStage = (s: unknown): s is Stage => typeof s === 'string' && (STAGES as readonly string[]).includes(s);
const clamp01 = (x: number): number => (x < 0 ? 0 : x > 1 ? 1 : x);

/** What `ageStars` is given: undefined for junk, clamped 0..1 otherwise; a swallowed dot is fully aged (1). */
function ageFor(stage: Stage, age: number): number | undefined {
  if (stage === 'swallowed') return 1;
  if (stage === 'unlit') return undefined; // suns that do not exist yet do not age
  return typeof age === 'number' && Number.isFinite(age) ? clamp01(age) : undefined;
}

/**
 * 0..1 through the lit part of the cycle (young at age 0 = 0, the reader's own look; swallowed 1): monotone across the stages
 * even if a stage is given an age outside its own band. `unlit` is not on this line (it is the dark end, see phaseLayer).
 */
function progressOf(stage: Stage, age: number | undefined): number {
  if (stage === 'unlit') return 0;
  if (stage === 'swallowed') return 1;
  const [lo, hi] = BAND[stage];
  const a = age === undefined ? lo : Math.min(hi, Math.max(lo, age));
  return PROGRESS_LIT_FROM + (PROGRESS_LIT_TO - PROGRESS_LIT_FROM) * a;
}

/** The reader's own value for a knob, clamped to the knob's range (the default if it is not a number). */
function ownOf(own: Record<string, unknown>, key: keyof typeof RANGES): number {
  const r = RANGES[key];
  const v = own[key];
  const x = typeof v === 'number' && Number.isFinite(v) ? v : r.dflt;
  return Math.min(r.max, Math.max(r.min, x));
}

/** `from` moved `p` of the way to `to`, held to the knob's step and range. */
function laid(key: keyof typeof RANGES, from: number, to: number, p: number): number {
  const r = RANGES[key];
  const x = from + (to - from) * p;
  const snapped = r.min + Math.round((x - r.min) / r.step) * r.step;
  return Math.min(r.max, Math.max(r.min, snapped));
}

/** The neutral answer: the reader's own, copied (the caller may change it), no age, stepped. */
const neutral = (own: Record<string, unknown>): PhaseOut => ({ values: { ...(own ?? {}) }, age: undefined, stepped: true });

/**
 * The layer for one galaxy at this moment. `own` is the reader's own knob values (never written). The result's `values` is a
 * new object: `own`'s entries with `holes`, `systems` and `glow` laid over for the stage.
 */
export function phaseLayer(at: PhaseAt, own: Record<string, unknown>, opts?: PhaseOpts): PhaseOut {
  if (at === null || typeof at !== 'object' || !isStage(at.stage)) return neutral(own);
  const follows = opts?.homeFollows === true;
  if (at.home === true && !follows) return neutral(own);
  const base = own ?? {};
  const age = ageFor(at.stage, at.age);
  const values: Record<string, unknown> = { ...base };
  if (at.stage === 'unlit') {
    // the darkest look: dark-matter threads with no stars yet; no grown holes
    values[KEY_HOLES] = RANGES.holes.min;
    values[KEY_SYSTEMS] = RANGES.systems.min;
    values[KEY_GLOW] = RANGES.glow.min;
    return { values, age, stepped: at.pointB !== true };
  }
  const p = progressOf(at.stage, age);
  const h = ownOf(base, KEY_HOLES);
  const s = ownOf(base, KEY_SYSTEMS);
  const g = ownOf(base, KEY_GLOW);
  values[KEY_HOLES] = laid(KEY_HOLES, h, RANGES.holes.max, p);
  values[KEY_SYSTEMS] = laid(KEY_SYSTEMS, s, RANGES.systems.min, p);
  values[KEY_GLOW] = laid(KEY_GLOW, g, RANGES.glow.min, p);
  return { values, age, stepped: at.pointB !== true };
}

/**
 * Per-system weights for a galaxy of `n` suns at this stage and age, in `ageStars`'s own shares: `dwarf` suns are DWARF
 * (n * age * AGE_DWARFS, rounded: `ageStars` picks them by a fixed draw, so its real count is within a few of this), `hot` are
 * the rest, and `holeGrowth` is the factor on every hole's radius (1 + AGE_HOLES * age). A swallowed galaxy has no suns
 * left (hot 0, dwarf 0) and the holes at full growth. Junk (unknown stage, NaN age, bad n) gives age 0: n hot, no dwarfs, growth 1.
 */
export function weights(stage: Stage, age: number, n: number): Weights {
  const count = typeof n === 'number' && Number.isFinite(n) && n > 0 ? Math.floor(n) : 0;
  if (!isStage(stage)) return { hot: count, dwarf: 0, holeGrowth: 1 };
  const a = ageFor(stage, age) ?? 0;
  const holeGrowth = 1 + AGE_HOLES * a;
  if (stage === 'swallowed') return { hot: 0, dwarf: 0, holeGrowth };
  const dwarf = Math.round(count * a * AGE_DWARFS);
  return { hot: count - dwarf, dwarf, holeGrowth };
}
