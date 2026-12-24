"use strict";
/**
 * PORTABLE: LIFE WHERE IT CAN BE, the pure part (LIFE-LAYER.md card 6, L2a; §13.2, his framework: life "an intrinsic
 * objective of the panphysical universe"). Life ignites almost everywhere at once, then the cooling universe winnows it:
 *   - PROTO-LIFE, the primordials (from 10 Myr): no bodies yet; full from 30 Myr, fading slowly from 100 to 200 Myr, when
 *     typical life takes over (their hover line, `wellLine`);
 *   - THE IGNITION (200 to 250 Myr): every body with water in a lit system stirs, a wave whose start runs through the first
 *     part of the window (`ignition`);
 *   - THE WINNOWING (250 to 300 Myr): life holds only where its own sun keeps it (`habitability`); small bodies go still, the
 *     rest fade (`winnowing`);
 *   - BIOSPHERES (300 to 450 Myr): kept worlds go GREEN a seeded 100 to 250 Myr after life could begin under their sun
 *     (`greening`).
 * HOME is always alive (his rule). MINDS and entropy potential wait for the lifted core (card 5).
 *
 * Everything here is a pure function of the universe's age in years and a world's facts: no clock, no Math.random, no
 * DOM, inputs never changed. A decision (stirs or not, kept or not, green or not) compares years and plain shares only, so
 * every browser decides alike; `skyWarmth` (a power) only describes, it never decides.
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.WARM = exports.OLD_ENOUGH = exports.HABIT = exports.WAVE = exports.LIFE_YEARS = void 0;
exports.seeded = seeded;
exports.skyWarmth = skyWarmth;
exports.habitability = habitability;
exports.igniteAt = igniteAt;
exports.ignition = ignition;
exports.winnowing = winnowing;
exports.greenAt = greenAt;
exports.greening = greening;
exports.lifeAt = lifeAt;
exports.lifeLine = lifeLine;
exports.protoLife = protoLife;
exports.wellLine = wellLine;
/**
 * The dates, in years. Luke's, 22 December 2026: primordial life early, fading slowly from 100 to 200 million years, and
 * typical life from about 200. The first suns at 100 with his leave. The rest keep their old lengths, moved to follow.
 */
exports.LIFE_YEARS = {
    protoFrom: 10e6,
    protoTo: 30e6,
    firstSuns: 100e6,
    protoFadeFrom: 100e6,
    igniteFrom: 200e6,
    igniteTo: 250e6,
    winnowTo: 300e6,
    greenFrom: 300e6,
    greenTo: 450e6,
};
/** The ignition's wave: a world's start falls within this share of the ignition window; its glow takes `rise` years to full. */
exports.WAVE = { spread: 0.6, rise: 5e6 };
/** Habitability's line (a world under it is winnowed), and the pieces of it (LIFE-LAYER.md §2). */
exports.HABIT = { line: 0.2, wetFrom: 0.1, lockedShare: 0.25 };
/** "Old enough": a seeded wait after a world's sun lit before it goes GREEN (his 100 to 250 Myr), and its rise to full. */
exports.OLD_ENOUGH = { least: 100e6, most: 250e6, rise: 20e6 };
/** The sky's warmth, kelvin: room warm in the primordials' time; typical life begins under a cold sky, by its own sun. */
exports.WARM = { room: 293, from: 50e6, to: 100e6 };
const clamp01 = (n) => (n <= 0 ? 0 : n >= 1 ? 1 : n);
/** A share in [0, 1) from a seed and a salt: integer mixing only (Math.imul), alike in every engine. */
function seeded(seed, salt) {
    let h = (seed ^ Math.imul(salt + 0x9e3779b9, 0x85ebca6b)) >>> 0;
    h = Math.imul(h ^ (h >>> 16), 0x7feb352d) >>> 0;
    h = Math.imul(h ^ (h >>> 15), 0x846ca68b) >>> 0;
    h = (h ^ (h >>> 16)) >>> 0;
    return h / 4294967296;
}
/**
 * The sky's warmth (kelvin) at an age: room warm from 50 to 100 Myr; hotter before, cooling after as the
 * universe grows (a matter-filled universe's light cools as t^-2/3). Describes only: no decision reads it.
 */
function skyWarmth(years) {
    const t = Math.max(1, years);
    if (t < exports.WARM.from)
        return exports.WARM.room * Math.pow(exports.WARM.from / t, 2 / 3);
    if (t <= exports.WARM.to)
        return exports.WARM.room;
    return exports.WARM.room * Math.pow(exports.WARM.to / t, 2 / 3);
}
/** Its sun is burning at this age. */
const litNow = (w, years) => w.litAt !== null && years >= w.litAt && (w.outAt == null || years < w.outAt);
/** Habitability, 0 to 1 (§2): lit, temperate (living share), wet, thick air, calm (locked: its twilight band only). */
function habitability(w, years) {
    if (!litNow(w, years) || !w.thick)
        return 0;
    const wet = w.water <= 0 ? 0 : w.water < exports.HABIT.wetFrom ? w.water / exports.HABIT.wetFrom : 1;
    return clamp01(w.living) * wet * (w.locked ? exports.HABIT.lockedShare : 1);
}
/** When the ignition's wave reaches this world (years): seeded through the first WAVE.spread of the window. */
function igniteAt(w) {
    return exports.LIFE_YEARS.igniteFrom + seeded(w.seed, 1) * exports.WAVE.spread * (exports.LIFE_YEARS.igniteTo - exports.LIFE_YEARS.igniteFrom);
}
/** The ignition's glow, 0 to 1: a world with water whose sun burns stirs at its wave start (or when its sun lights, if later). */
function ignition(w, years) {
    if (w.water <= 0 || w.litAt === null)
        return 0;
    const from = Math.max(igniteAt(w), w.litAt);
    if (years < from || !litNow(w, years))
        return 0;
    return clamp01((years - from) / exports.WAVE.rise);
}
/** The winnowing: the share of the glow kept, 1 until the ignition is over; a habitable world keeps it all, small bodies and the rest fade to 0 by a seeded age within the window. */
function winnowing(w, years) {
    if (years <= exports.LIFE_YEARS.igniteTo)
        return 1;
    if (!w.small && habitability(w, years) >= exports.HABIT.line)
        return 1;
    const end = exports.LIFE_YEARS.igniteTo + (0.4 + 0.6 * seeded(w.seed, 2)) * (exports.LIFE_YEARS.winnowTo - exports.LIFE_YEARS.igniteTo);
    return years >= end ? 0 : 1 - (years - exports.LIFE_YEARS.igniteTo) / (end - exports.LIFE_YEARS.igniteTo);
}
/** When a kept world goes GREEN (years): a seeded wait of 100 to 250 Myr after its sun lit, or after the ignition began if that is later; null if its sun never lit. */
function greenAt(w) {
    if (w.litAt === null)
        return null;
    return Math.max(w.litAt, exports.LIFE_YEARS.igniteFrom) + exports.OLD_ENOUGH.least + seeded(w.seed, 3) * (exports.OLD_ENOUGH.most - exports.OLD_ENOUGH.least);
}
/** Greening, 0 to 1: a world kept through the winnowing (not small), old enough, still lit and habitable. */
function greening(w, years) {
    const at = greenAt(w);
    if (w.small || at === null || years < at || habitability(w, years) < exports.HABIT.line)
        return 0;
    return clamp01((years - at) / exports.OLD_ENOUGH.rise);
}
/** A world's life at an age: its stage and its two levels. HOME is always GREEN. */
function lifeAt(w, years) {
    if (w.home)
        return { stage: 'GREEN', glow: 1, green: 1 };
    const green = greening(w, years);
    const glow = ignition(w, years) * winnowing(w, years);
    if (green > 0)
        return { stage: 'GREEN', glow: Math.max(glow, green), green };
    if (glow > 0)
        return { stage: 'STIRRING', glow, green: 0 };
    return { stage: 'BARREN', glow: 0, green: 0 };
}
/** A world's hover line, or null when there is nothing living to say. */
function lifeLine(now) {
    return now.stage === 'BARREN' ? null : `LIFE: ${now.stage}`;
}
/** Proto-life's share at an age: 0 before 10 Myr, 1 from 30 to 100 Myr, fading to 0 at 200, when typical life takes over. */
function protoLife(years) {
    if (years < exports.LIFE_YEARS.protoFrom || years >= exports.LIFE_YEARS.igniteFrom)
        return 0;
    const rise = clamp01((years - exports.LIFE_YEARS.protoFrom) / (exports.LIFE_YEARS.protoTo - exports.LIFE_YEARS.protoFrom));
    const left = clamp01((exports.LIFE_YEARS.igniteFrom - years) / (exports.LIFE_YEARS.igniteFrom - exports.LIFE_YEARS.protoFadeFrom));
    return rise * left;
}
/** A well's hover line during proto-life, naming the old hole its scar is of; null outside it. */
function wellLine(years, oldHole) {
    return protoLife(years) > 0 ? `PROTO-LIFE · THE CODE ASSEMBLES · OF THE OLD HOLE ${oldHole.toUpperCase()}` : null;
}
