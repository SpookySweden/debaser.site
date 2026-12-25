"use strict";
/**
 * PORTABLE: PHASE. CYCLICAL OMEGA's phase layer (SPEC-starfield-3.md, "The phase layer"; push 3): the stage of the galaxy a
 * dive lands in, turned into values laid over the reader's own knob values (as the store's EASED layer lays its values), plus
 * the `age` for STARFIELD's `ageStars` (R3) and whether the galaxy is stepped at all.
 *
 *   `unlit` is the DARK end (SPEC-starfield-3.md: dark-matter threads with no stars yet): systems its own (C8 blueprint), glow 0,
 *   holes at the knob's minimum, few far stars, no band, no nebulae, age undefined (OMEGA's veil, `veil.ts`, shows the cosmos's
 *   own web there). Push 3b (coordinator-1206, 2026-12-07: "the stages are too faint"): `young` is the BRIGHTEST, brighter
 *   than the reader's own: SYSTEMS, GLOW, FAR STARS, the GALAXY band and NEBULAE lifted toward their tops, holes fewer; the lift
 *   runs out by the end of `burning` (back to the reader's own). Through `fading` to `spent` it is ash: suns, glow, far
 *   stars and the band fall to a share of the reader's own (`ASH`), BLACK HOLES rise most of the way to their top, and
 *   COLOURS go to SKY so R3's cooled suns and its dwarfs show in their heat. `swallowed` is the hole-dominated end (holes at
 *   their top, systems and glow at their bottom, a few far stars). Every stage is monotone: holes never fall, the rest never rise.
 *
 * The HOME galaxy (seed 1998) goes like any other (Luke, 2026-12-22): OMEGA passes `opts.homeFollows`. Without it (the default) HOME is
 * neutral in every stage and at POINT B (values equal the reader's own, age undefined, stepped true).
 * At POINT B a galaxy that is not home is truly still: `stepped` is false.
 *
 * Pure: no DOM, no engine, no random, no clock. Never writes its inputs. Odd input has a stated answer, never a throw:
 *   - an unknown stage (or a missing/odd `at`) is read as NEUTRAL: a copy of `own`, age undefined, stepped true;
 *   - a NaN / non-finite age gives age `undefined` (as `ageStars` reads it: no age) and sits at the start of its stage's band;
 *   - a number outside 0..1 is clamped, as `ageStars` clamps it.
 *
 * The stage strings are the same as fate.ts's `Stage` (defined here so the file stands alone).
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.AGE_HOLES = exports.AGE_DWARFS = exports.SPENT_HOLES = exports.YOUNG_HOLES = exports.DARK = exports.END = exports.RED_AGE = exports.ASH = exports.LIFT = exports.LIFT_TO = exports.LOOK_RANGES = exports.KEY_COLOURS = exports.KEY_NEBULAE = exports.KEY_BAND = exports.KEY_STARS = exports.RANGES = exports.KEY_HEART = exports.KEY_STARLESS = exports.KEY_GLOW = exports.KEY_SYSTEMS = exports.KEY_HOLES = exports.STAGES = void 0;
exports.phaseLayer = phaseLayer;
exports.weights = weights;
/** The stages in the order a dot lives them (the same list fate.ts has). */
exports.STAGES = ['unlit', 'young', 'burning', 'fading', 'spent', 'swallowed'];
/** The three knobs the layer moves: the keys in STARFIELDPLUS's def (`starfieldplus/def.ts`). */
exports.KEY_HOLES = 'holes';
exports.KEY_SYSTEMS = 'systems';
exports.KEY_GLOW = 'glow';
/**
 * C8 (COSMOLOGY.md, inside an unlit galaxy), laid over for STARFIELD's drawing: `starless` (true while `unlit`: no sun, planet,
 * ring or moon; a clump for each system) and `heart` (0 to 1: the share of its full radius the heart is drawn, lensed and pulls
 * at; `cosmology.ts`'s `heartShareAt` from the shared clock; 1 when none is given). The neutral answer (HOME, junk) has neither:
 * read a missing `starless` as false and a missing `heart` as 1.
 */
exports.KEY_STARLESS = 'starless';
exports.KEY_HEART = 'heart';
exports.RANGES = {
    holes: { min: 0, max: 100, step: 5, dflt: 50 },
    systems: { min: 20, max: 320, step: 10, dflt: 220 },
    glow: { min: 0, max: 100, step: 5, dflt: 50 },
};
/** Push 3b: the sky's knobs the layer moves too (def.ts: FAR STARS 0..1200 by 20, GALAXY 0..100 by 5, NEBULAE 0..100 by 5). */
exports.KEY_STARS = 'stars';
exports.KEY_BAND = 'galaxy';
exports.KEY_NEBULAE = 'nebulae';
exports.KEY_COLOURS = 'colours';
exports.LOOK_RANGES = {
    stars: { min: 0, max: 1200, step: 20, dflt: 360 },
    galaxy: { min: 0, max: 100, step: 5, dflt: 60 },
    nebulae: { min: 0, max: 100, step: 5, dflt: 0 },
};
const ALL_RANGES = { ...exports.RANGES, ...exports.LOOK_RANGES };
/** Where the youth lift (young and burning brighter than the reader's own) has run out, on the lit age line. */
exports.LIFT_TO = 0.6;
/** How far the lift takes each knob toward its top, at a newborn young galaxy (far stars and nebulae short of it). */
exports.LIFT = { systems: 1, glow: 1, stars: 0.8, galaxy: 1, nebulae: 0.6 };
/** What is left at SPENT, as a share of the way from the knob's minimum to the reader's own: THE LONG RED GLOW (Luke, 2026-12-22;
 * until then ash, a quarter of the suns and an eighth of the glow). Most suns are small red ones and still shine; none are being born. */
exports.ASH = { systems: 0.8, glow: 0.7, stars: 0.6, galaxy: 0.7, nebulae: 0 };
/** How far `ageStars` ages the red glow's suns (its cooling, its white dwarfs and its holes): a little short of all the way, so the hottest stay orange. */
exports.RED_AGE = 0.85;
/** What is left when SWALLOWED (the same share), and in an UNLIT galaxy. */
exports.END = { systems: 0, glow: 0, stars: 0.1, galaxy: 0, nebulae: 0 };
exports.DARK = { stars: 0.2, galaxy: 0, nebulae: 0 };
/** A newborn galaxy's holes, as a share of the way from none to the reader's own; at SPENT they are this far to the top. */
exports.YOUNG_HOLES = 0.5;
exports.SPENT_HOLES = 0.3;
/**
 * `ageStars`'s own shares (starfieldplus/sim.ts AGE_DWARFS, AGE_HOLES), copied so this file imports nothing: at age 1 this share
 * of the suns are DWARF and the holes are (1 + AGE_HOLES) times larger. The check reads sim.ts and fails if these drift.
 */
exports.AGE_DWARFS = 0.15;
exports.AGE_HOLES = 1.5;
/** Where each lit stage's age band runs (fate.ts: young to 0.25, burning to 0.6, fading to 1, spent is 1). */
const BAND = {
    young: [0, 0.25],
    burning: [0.25, 0.6],
    fading: [0.6, 1],
    spent: [1, 1],
};
const isStage = (s) => typeof s === 'string' && exports.STAGES.includes(s);
const clamp01 = (x) => (x < 0 ? 0 : x > 1 ? 1 : x);
/** What `ageStars` is given: undefined for junk, clamped 0..1 otherwise; a swallowed dot is fully aged (1). */
function ageFor(stage, age) {
    if (stage === 'swallowed')
        return 1;
    if (stage === 'unlit')
        return undefined; // suns that do not exist yet do not age
    return typeof age === 'number' && Number.isFinite(age) ? clamp01(age) * exports.RED_AGE : undefined;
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
function phaseLayer(at, own, opts) {
    if (at === null || typeof at !== 'object' || !isStage(at.stage))
        return neutral(own);
    const follows = opts?.homeFollows === true;
    if (at.home === true && !follows)
        return neutral(own);
    const base = own ?? {};
    const age = ageFor(at.stage, at.age);
    const values = { ...base };
    values[exports.KEY_STARLESS] = at.stage === 'unlit';
    values[exports.KEY_HEART] = typeof at.heart !== 'number' || !Number.isFinite(at.heart) ? 1 : clamp01(at.heart);
    if (at.stage === 'unlit') {
        // the darkest look: dark-matter threads with no stars yet; no grown holes
        values[exports.KEY_HOLES] = exports.RANGES.holes.min;
        // `systems` stays the galaxy's own: STARFIELD's C8 blueprint draws a dim clump where each sun will be, so every one shows.
        values[exports.KEY_SYSTEMS] = laid(exports.KEY_SYSTEMS, ownOf(base, exports.KEY_SYSTEMS));
        values[exports.KEY_GLOW] = exports.RANGES.glow.min;
        for (const key of [exports.KEY_STARS, exports.KEY_BAND, exports.KEY_NEBULAE])
            values[key] = laid(key, ALL_RANGES[key].min + (ownOf(base, key) - ALL_RANGES[key].min) * exports.DARK[key]);
        return { values, age, stepped: at.pointB !== true };
    }
    const swallowed = at.stage === 'swallowed';
    const q = progressOf(at.stage, typeof at.age === 'number' && Number.isFinite(at.age) ? clamp01(at.age) : undefined);
    // The youth lift (1 for a newborn, 0 from the end of burning) and the ash (0 until then, 1 at spent and swallowed).
    const lift = swallowed ? 0 : Math.max(0, 1 - q / exports.LIFT_TO);
    const fall = swallowed ? 1 : q <= exports.LIFT_TO ? 0 : (q - exports.LIFT_TO) / (1 - exports.LIFT_TO);
    for (const key of [exports.KEY_SYSTEMS, exports.KEY_GLOW, exports.KEY_STARS, exports.KEY_BAND, exports.KEY_NEBULAE]) {
        const r = ALL_RANGES[key];
        const o = ownOf(base, key);
        const up = Math.max(o, r.min + (r.max - r.min) * exports.LIFT[key]);
        const ash = r.min + (o - r.min) * (swallowed ? exports.END[key] : exports.ASH[key]);
        values[key] = laid(key, o + (up - o) * lift + (ash - o) * fall);
    }
    const h = ownOf(base, exports.KEY_HOLES);
    const born = exports.RANGES.holes.min + (h - exports.RANGES.holes.min) * exports.YOUNG_HOLES;
    values[exports.KEY_HOLES] = swallowed ? exports.RANGES.holes.max : laid(exports.KEY_HOLES, q <= exports.LIFT_TO ? born + (h - born) * (q / exports.LIFT_TO) : h + (exports.RANGES.holes.max - h) * exports.SPENT_HOLES * fall);
    // Ash and the end in their heat: R3's cooled suns and dwarfs, drawn by how hot they burn.
    if (at.stage === 'fading' || at.stage === 'spent' || swallowed)
        values[exports.KEY_COLOURS] = 'sky';
    return { values, age, stepped: at.pointB !== true };
}
/**
 * Per-system weights for a galaxy of `n` suns at this stage and age, in `ageStars`'s own shares: `dwarf` suns are DWARF
 * (n * age * AGE_DWARFS, rounded: `ageStars` picks them by a fixed draw, so its real count is within a few of this), `hot` are
 * the rest, and `holeGrowth` is the factor on every hole's radius (1 + AGE_HOLES * age). A swallowed galaxy has no suns
 * left (hot 0, dwarf 0) and the holes at full growth. Junk (unknown stage, NaN age, bad n) gives age 0: n hot, no dwarfs, growth 1.
 */
function weights(stage, age, n) {
    const count = typeof n === 'number' && Number.isFinite(n) && n > 0 ? Math.floor(n) : 0;
    if (!isStage(stage))
        return { hot: count, dwarf: 0, holeGrowth: 1 };
    const a = ageFor(stage, age) ?? 0;
    const holeGrowth = 1 + exports.AGE_HOLES * a;
    if (stage === 'swallowed')
        return { hot: 0, dwarf: 0, holeGrowth };
    const dwarf = Math.round(count * a * exports.AGE_DWARFS);
    return { hot: count - dwarf, dwarf, holeGrowth };
}
