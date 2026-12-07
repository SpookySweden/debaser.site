/**
 * PORTABLE: PHASE. CYCLICAL OMEGA's phase layer (SPEC-starfield-3.md, "The phase layer"; push 3): the stage of the galaxy a
 * dive lands in, turned into values laid over the reader's own knob values (as the store's EASED layer lays its values), plus
 * the `age` for STARFIELD's `ageStars` (R3) and whether the galaxy is stepped at all.
 *
 *   `unlit` is the DARK end (SPEC-starfield-3.md: dark-matter threads with no stars yet): systems at the knob's minimum, glow 0,
 *   holes at the knob's minimum, few far stars, no band, no nebulae, age undefined (OMEGA's veil, `veil.ts`, shows the cosmos's
 *   own web there). Push 3b (coordinator-1206, 2026-12-07: "the stages are too faint"): `young` is the BRIGHTEST, brighter
 *   than the reader's own: SYSTEMS, GLOW, FAR STARS, the GALAXY band and NEBULAE lifted toward their tops, holes fewer; the lift
 *   runs out by the end of `burning` (back to the reader's own). Through `fading` to `spent` it is ash: suns, glow, far
 *   stars and the band fall to a share of the reader's own (`ASH`), BLACK HOLES rise most of the way to their top, and
 *   COLOURS go to SKY so R3's cooled suns and its dwarfs show in their heat. `swallowed` is the hole-dominated end (holes at
 *   their top, systems and glow at their bottom, a few far stars). Every stage is monotone: holes never fall, the rest never rise.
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
/** The stages in the order a dot lives them (the same list fate.ts has). */
export const STAGES = ['unlit', 'young', 'burning', 'fading', 'spent', 'swallowed'];
/** The three knobs the layer moves: the keys in STARFIELDPLUS's def (`starfieldplus/def.ts`). */
export const KEY_HOLES = 'holes';
export const KEY_SYSTEMS = 'systems';
export const KEY_GLOW = 'glow';
export const RANGES = {
    holes: { min: 0, max: 100, step: 5, dflt: 50 },
    systems: { min: 20, max: 320, step: 10, dflt: 220 },
    glow: { min: 0, max: 100, step: 5, dflt: 50 },
};
/** Push 3b: the sky's knobs the layer moves too (def.ts: FAR STARS 0..1200 by 20, GALAXY 0..100 by 5, NEBULAE 0..100 by 5). */
export const KEY_STARS = 'stars';
export const KEY_BAND = 'galaxy';
export const KEY_NEBULAE = 'nebulae';
export const KEY_COLOURS = 'colours';
export const LOOK_RANGES = {
    stars: { min: 0, max: 1200, step: 20, dflt: 360 },
    galaxy: { min: 0, max: 100, step: 5, dflt: 60 },
    nebulae: { min: 0, max: 100, step: 5, dflt: 0 },
};
const ALL_RANGES = { ...RANGES, ...LOOK_RANGES };
/** Where the youth lift (young and burning brighter than the reader's own) has run out, on the lit age line. */
export const LIFT_TO = 0.6;
/** How far the lift takes each knob toward its top, at a newborn young galaxy (far stars and nebulae short of it). */
export const LIFT = { systems: 1, glow: 1, stars: 0.8, galaxy: 1, nebulae: 0.6 };
/** What is left at SPENT, as a share of the way from the knob's minimum to the reader's own (the ash). */
export const ASH = { systems: 0.25, glow: 0.15, stars: 0.3, galaxy: 0.2, nebulae: 0 };
/** What is left when SWALLOWED (the same share), and in an UNLIT galaxy. */
export const END = { systems: 0, glow: 0, stars: 0.1, galaxy: 0, nebulae: 0 };
export const DARK = { stars: 0.2, galaxy: 0, nebulae: 0 };
/** A newborn galaxy's holes, as a share of the way from none to the reader's own; at SPENT they are this far to the top. */
export const YOUNG_HOLES = 0.5;
export const SPENT_HOLES = 0.9;
/**
 * `ageStars`'s own shares (starfieldplus/sim.ts AGE_DWARFS, AGE_HOLES), copied so this file imports nothing: at age 1 this share
 * of the suns are DWARF and the holes are (1 + AGE_HOLES) times larger. The check reads sim.ts and fails if these drift.
 */
export const AGE_DWARFS = 0.5;
export const AGE_HOLES = 1.5;
/** Where each lit stage's age band runs (fate.ts: young to 0.25, burning to 0.6, fading to 1, spent is 1). */
const BAND = {
    young: [0, 0.25],
    burning: [0.25, 0.6],
    fading: [0.6, 1],
    spent: [1, 1],
};
const isStage = (s) => typeof s === 'string' && STAGES.includes(s);
const clamp01 = (x) => (x < 0 ? 0 : x > 1 ? 1 : x);
/** What `ageStars` is given: undefined for junk, clamped 0..1 otherwise; a swallowed dot is fully aged (1). */
function ageFor(stage, age) {
    if (stage === 'swallowed')
        return 1;
    if (stage === 'unlit')
        return undefined; // suns that do not exist yet do not age
    return typeof age === 'number' && Number.isFinite(age) ? clamp01(age) : undefined;
}
/**
 * 0..1 along the lit part of the cycle (a newborn young galaxy 0, spent 1; swallowed past the end, 1): monotone across the
 * stages even if a stage is given an age outside its own band. `unlit` is not on this line (it is the dark end, see phaseLayer).
 */
function progressOf(stage, age) {
    if (stage === 'unlit')
        return 0;
    if (stage === 'swallowed')
        return 1;
    const [lo, hi] = BAND[stage];
    const a = age === undefined ? lo : Math.min(hi, Math.max(lo, age));
    return a;
}
/** The reader's own value for a knob, clamped to the knob's range (the default if it is not a number). */
function ownOf(own, key) {
    const r = ALL_RANGES[key];
    const v = own[key];
    const x = typeof v === 'number' && Number.isFinite(v) ? v : r.dflt;
    return Math.min(r.max, Math.max(r.min, x));
}
/** `x` held to the knob's step and range. */
function laid(key, x) {
    const r = ALL_RANGES[key];
    const snapped = r.min + Math.round((x - r.min) / r.step) * r.step;
    return Math.min(r.max, Math.max(r.min, snapped));
}
/** The neutral answer: the reader's own, copied (the caller may change it), no age, stepped. */
const neutral = (own) => ({ values: { ...(own ?? {}) }, age: undefined, stepped: true });
/**
 * The layer for one galaxy at this moment. `own` is the reader's own knob values (never written). The result's `values` is a
 * new object: `own`'s entries with `holes`, `systems` and `glow` laid over for the stage.
 */
export function phaseLayer(at, own, opts) {
    if (at === null || typeof at !== 'object' || !isStage(at.stage))
        return neutral(own);
    const follows = opts?.homeFollows === true;
    if (at.home === true && !follows)
        return neutral(own);
    const base = own ?? {};
    const age = ageFor(at.stage, at.age);
    const values = { ...base };
    if (at.stage === 'unlit') {
        // the darkest look: dark-matter threads with no stars yet; no grown holes
        values[KEY_HOLES] = RANGES.holes.min;
        values[KEY_SYSTEMS] = RANGES.systems.min;
        values[KEY_GLOW] = RANGES.glow.min;
        for (const key of [KEY_STARS, KEY_BAND, KEY_NEBULAE])
            values[key] = laid(key, ALL_RANGES[key].min + (ownOf(base, key) - ALL_RANGES[key].min) * DARK[key]);
        return { values, age, stepped: at.pointB !== true };
    }
    const swallowed = at.stage === 'swallowed';
    const q = progressOf(at.stage, age);
    // The youth lift (1 for a newborn, 0 from the end of burning) and the ash (0 until then, 1 at spent and swallowed).
    const lift = swallowed ? 0 : Math.max(0, 1 - q / LIFT_TO);
    const fall = swallowed ? 1 : q <= LIFT_TO ? 0 : (q - LIFT_TO) / (1 - LIFT_TO);
    for (const key of [KEY_SYSTEMS, KEY_GLOW, KEY_STARS, KEY_BAND, KEY_NEBULAE]) {
        const r = ALL_RANGES[key];
        const o = ownOf(base, key);
        const up = Math.max(o, r.min + (r.max - r.min) * LIFT[key]);
        const ash = r.min + (o - r.min) * (swallowed ? END[key] : ASH[key]);
        values[key] = laid(key, o + (up - o) * lift + (ash - o) * fall);
    }
    const h = ownOf(base, KEY_HOLES);
    const born = RANGES.holes.min + (h - RANGES.holes.min) * YOUNG_HOLES;
    values[KEY_HOLES] = swallowed ? RANGES.holes.max : laid(KEY_HOLES, q <= LIFT_TO ? born + (h - born) * (q / LIFT_TO) : h + (RANGES.holes.max - h) * SPENT_HOLES * fall);
    // Ash and the end in their heat: R3's cooled suns and dwarfs, drawn by how hot they burn.
    if (at.stage === 'fading' || at.stage === 'spent' || swallowed)
        values[KEY_COLOURS] = 'sky';
    return { values, age, stepped: at.pointB !== true };
}
/**
 * Per-system weights for a galaxy of `n` suns at this stage and age, in `ageStars`'s own shares: `dwarf` suns are DWARF
 * (n * age * AGE_DWARFS, rounded: `ageStars` picks them by a fixed draw, so its real count is within a few of this), `hot` are
 * the rest, and `holeGrowth` is the factor on every hole's radius (1 + AGE_HOLES * age). A swallowed galaxy has no suns
 * left (hot 0, dwarf 0) and the holes at full growth. Junk (unknown stage, NaN age, bad n) gives age 0: n hot, no dwarfs, growth 1.
 */
export function weights(stage, age, n) {
    const count = typeof n === 'number' && Number.isFinite(n) && n > 0 ? Math.floor(n) : 0;
    if (!isStage(stage))
        return { hot: count, dwarf: 0, holeGrowth: 1 };
    const a = ageFor(stage, age) ?? 0;
    const holeGrowth = 1 + AGE_HOLES * a;
    if (stage === 'swallowed')
        return { hot: 0, dwarf: 0, holeGrowth };
    const dwarf = Math.round(count * a * AGE_DWARFS);
    return { hot: count - dwarf, dwarf, holeGrowth };
}
