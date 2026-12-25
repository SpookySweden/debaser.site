"use strict";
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
Object.defineProperty(exports, "__esModule", { value: true });
exports.passesAt = exports.spinOf = exports.shareOf = exports.END_WORDS = exports.END = exports.LINES = exports.METALS = void 0;
exports.yearsOf = yearsOf;
exports.lifeFrom = lifeFrom;
/** One cycle in years (`fate.ts` YEARS_PER_CYCLE, a hundred thousand million). */
const CYCLE_YEARS = 1e11;
/** The kinds of gas a sun can be born of, by its metals: from what the first suns had to three halves of our own Sun's. */
exports.METALS = [0.0001, 0.0004, 0.001, 0.003, 0.006, 0.01, 0.015, 0.022];
/** Lines drawn by what is known (the Sun = 1): see the top for whose. */
exports.LINES = {
    /** Lighter than this at birth it outlasts the cycle. */
    least: 0.5,
    /** Up to here it breathes its skin off so slowly that the ember is cold before there is anything to light: it fades. */
    faint: 0.85,
    /** From here it ends in a blast. */
    heavy: 8,
    /** Falls in with next to no blast, from and to; a fast spinner is thrown apart all the same (`flung`). */
    dark: [[22, 25], [27, 30]],
    flung: 0.6,
    /** From here its own light blows its skin away, if there is dust in it (`METALS` from this one up); if there is none, and it is heavier than `falls`, it goes dark. */
    bares: 30,
    dusty: 4,
    falls: 40,
    /** Lighter than this its wind brakes it. */
    braked: 1.3,
};
/** How a sun ends. */
exports.END = { outlives: 0, fades: 1, ring: 2, bared: 3, blast: 4, bare: 5, dark: 6 };
/** In words, for the card and the table. */
exports.END_WORDS = {
    0: 'outlives the cycle',
    1: 'fades to an ember',
    2: 'swells, pulses, sheds lit shells',
    3: 'stripped before it is done',
    4: 'swells and blows up',
    5: 'blows its skin off, then up',
    6: 'falls in and goes dark',
};
/** How many years a sun of this mass, of gas with these metals, shines. */
function yearsOf(mass, metals) {
    const z = Math.log10(Math.max(7e-5, Math.min(0.03, metals)));
    const m = Math.log10(Math.max(0.3, Math.min(120, mass)));
    const a = 10.13 + 0.07547 * z - 0.008084 * z * z;
    const b = -4.424 - 0.7939 * z - 0.1187 * z * z;
    const c = 1.262 + 0.3385 * z + 0.05417 * z * z;
    return 10 ** (a + b * m + c * m * m);
}
/** Two suns nearer than this touch, and become one. */
const TOUCH = 0.12;
/** How much a great sun goes on drinking from the thickest gas, and from which mass. */
const DRINKS = { most: 0.12, from: 5 };
/** Something passes near enough to tear a swollen sun's skin off once in so many years, in the very heart. */
const PASSES_EVERY = 1.5e8;
/** The part of its life for which a sun is swollen. */
const SWOLLEN = 0.1;
const clamp = (t) => (t > 0 ? (t < 1 ? t : 1) : 0);
function lifeFrom(b, metals) {
    const merged = b.second !== undefined && (b.near ?? 1) < TOUCH;
    let mass = merged ? b.mass + 0.93 * (b.second ?? 0) : b.mass; // (A little is thrown out as they join.)
    mass *= 1 + DRINKS.most * clamp(b.gas) * clamp((mass - DRINKS.from) / 10);
    const spin = merged ? 1 : mass < exports.LINES.braked ? 0 : clamp(b.spin);
    // (Stirred by its spin it burns more of itself; the heavier, the more.)
    // (In whole thousands from here on: two browsers' powers may differ in the last digit, and the line below must fall the same way for both.)
    const years = 1000 * Math.round((yearsOf(mass, metals) * (1 + 0.25 * spin * spin * clamp((mass - exports.LINES.braked) / 8))) / 1000 + 0.00123457);
    const partner = !merged && b.second !== undefined && b.second >= exports.LINES.least * 0.5;
    const torn = !partner && years * SWOLLEN * clamp(b.passes) > PASSES_EVERY;
    const taken = partner ? 'partner' : torn ? 'passing' : '';
    const dusty = metals >= exports.METALS[exports.LINES.dusty];
    let end;
    if (b.mass < exports.LINES.least && !merged)
        end = exports.END.outlives;
    else if (mass >= exports.LINES.heavy) {
        if (mass >= exports.LINES.bares)
            end = dusty ? exports.END.bare : mass >= exports.LINES.falls ? exports.END.dark : exports.END.blast;
        else if (exports.LINES.dark.some(([from, to]) => mass >= from && mass < to) && spin < exports.LINES.flung)
            end = exports.END.dark;
        else
            end = taken === 'partner' ? exports.END.bare : exports.END.blast;
    }
    else if (taken !== '')
        end = exports.END.bared;
    else
        end = mass < exports.LINES.faint ? exports.END.fades : exports.END.ring;
    return { years, mass, end, merged, taken };
}
/** That life in shares of the cycle. */
const shareOf = (life) => life.years / CYCLE_YEARS;
exports.shareOf = shareOf;
/**
 * How much of its cloud's swirl a sun kept: what went into its worlds and partners it hasn't. (Our own Sun has a hundredth of its family's.)
 * `worlds`: how many it has; `far`: a partner far out took most of it.
 */
const spinOf = (worlds, far) => clamp((far ? 0.35 : 1) * (1 - 0.14 * worlds) + 0.02);
exports.spinOf = spinOf;
/** How often suns pass near one another at a place, against the middle of the heart: `out` from the middle of a galaxy `radius` wide. */
const passesAt = (out, radius) => Math.exp(-out / Math.max(1, 0.07 * radius));
exports.passesAt = passesAt;
