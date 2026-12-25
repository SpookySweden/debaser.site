"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.SHOW_READINGS = exports.lifeMarks = exports.lifeScaleOf = exports.fOfLifeScale = exports.LIFE_SCALE = exports.lifeOfWorld = exports.timeLeft = exports.WRITE_ENDS = exports.showAction = void 0;
exports.readShowAction = readShowAction;
exports.potential = potential;
exports.showAt = showAt;
exports.lifeAgeWord = lifeAgeWord;
exports.lifeMoment = lifeMoment;
exports.shownCount = shownCount;
exports.entropyLines = entropyLines;
exports.lifeParts = lifeParts;
exports.sunLifeLine = sunLifeLine;
const where_1 = require("../../life/where");
const cosmology_1 = require("./cosmology");
const cycle_1 = require("./cycle");
const SHOW_ACTION = 'home-show ';
/** The action that tells the sky which is shown (the page says it again every two seconds: a sky started again forgets). */
const showAction = (show) => `${SHOW_ACTION}${show}`;
exports.showAction = showAction;
/** What an action asks to show, or undefined when it is not one. Anything unknown is `off`. */
function readShowAction(action) {
    if (!action.startsWith(SHOW_ACTION))
        return undefined;
    const which = action.slice(SHOW_ACTION.length);
    return which === 'life' || which === 'entropy' ? which : 'off';
}
/* ------------------------------------------------------------------ what there is to show */
/** The years the universe's clock stands still from (POINT B): nothing is written after it. */
exports.WRITE_ENDS = (0, cosmology_1.yearsAt)(cycle_1.STILL_FROM);
/** The share of the time there is to write in that is still ahead, 1 to 0 at POINT B. */
const timeLeft = (years) => Math.min(1, Math.max(0, 1 - years / exports.WRITE_ENDS));
exports.timeLeft = timeLeft;
/**
 * POTENTIAL ENTROPY (§15.1 step 3: "brighter where more could be written"; before anything is written it is "habitability over
 * the cycle"): how much a world could still have written on it, 0 to 1. Its habitability times the share of the time left. It
 * rises as the gas gathers, from the first 10 million years until its own sun lights; a world the winnowing lets go has none.
 * What IS written waits for peoples (cards 8 and 9), so nothing here says so.
 */
function potential(w, years) {
    if (w.small || w.litAt === null || years < where_1.LIFE_YEARS.protoFrom)
        return 0;
    const room = (0, where_1.habitability)(w, Math.max(years, w.litAt));
    if (room < where_1.HABIT.line)
        return 0;
    const rise = years >= w.litAt ? 1 : (years - where_1.LIFE_YEARS.protoFrom) / Math.max(1, w.litAt - where_1.LIFE_YEARS.protoFrom);
    return room * rise * (0, exports.timeLeft)(years);
}
/** The life of one world at an age; the home picked is always alive (his rule). */
const lifeOfWorld = (world, home, years) => (0, where_1.lifeAt)(world.key === home ? { ...world.facts, home: true } : world.facts, years);
exports.lifeOfWorld = lifeOfWorld;
/**
 * Every sun with something to show at this age, and the counts. `shown` says which systems are on the screen's chart, so the
 * panel never counts a world the sky does not have out. `home`: the home picked, by its key (-1: none).
 */
function showAt(worlds, shown, home, years) {
    const suns = new Map();
    const count = { green: 0, stirring: 0, worlds: 0, room: 0, suns: 0 };
    for (const world of worlds) {
        const system = Math.floor(world.key / 256);
        if (!shown(system))
            continue;
        let sun = suns.get(system);
        if (sun === undefined)
            suns.set(system, (sun = { system, green: 0, glow: 0, room: 0 }));
        const life = (0, exports.lifeOfWorld)(world, home, years);
        count.worlds += 1;
        if (life.stage === 'GREEN')
            count.green += 1;
        else if (life.stage === 'STIRRING')
            count.stirring += 1;
        sun.green = Math.max(sun.green, life.green);
        sun.glow = Math.max(sun.glow, life.glow);
        sun.room = Math.min(1, sun.room + potential(world.facts, years));
    }
    count.suns = suns.size;
    for (const sun of suns.values())
        if (sun.room > 0)
            count.room += 1;
    return { suns: [...suns.values()].filter((sun) => sun.glow > 0 || sun.room > 0), count };
}
/* ------------------------------------------------------------------ the LIFE scale */
/**
 * The LIFE scale: life's whole beginning, 10 to 470 million years (the last world to green is at its full by then), opened out. On the TIMELINE's own scale the ignition is
 * under two hundredths of the length, a few pixels, too narrow to drag through. The same clock: only the stretch differs.
 */
exports.LIFE_SCALE = { from: where_1.LIFE_YEARS.protoFrom, to: 470e6 };
/** The LIFE scale's place `u` (0 to 1) as the cycle's `f`, and back (held at its ends). */
const fOfLifeScale = (u) => (0, cosmology_1.fOfYears)(exports.LIFE_SCALE.from + Math.min(1, Math.max(0, u)) * (exports.LIFE_SCALE.to - exports.LIFE_SCALE.from));
exports.fOfLifeScale = fOfLifeScale;
const lifeScaleOf = (f) => Math.min(1, Math.max(0, ((0, cosmology_1.yearsAt)(f) - exports.LIFE_SCALE.from) / (exports.LIFE_SCALE.to - exports.LIFE_SCALE.from)));
exports.lifeScaleOf = lifeScaleOf;
/** Life's ages in order, by the years they begin (`LIFE_YEARS`). */
const AGES = [
    { from: where_1.LIFE_YEARS.protoFrom, word: 'PROTO-LIFE' },
    { from: where_1.LIFE_YEARS.igniteFrom, word: 'THE IGNITION' },
    { from: where_1.LIFE_YEARS.igniteTo, word: 'THE WINNOWING' },
    { from: where_1.LIFE_YEARS.greenFrom, word: 'THE GREENING' },
];
/** The LIFE scale's marks: `f` here is the place on that scale, as `TIMELINE`'s are on its own. */
const lifeMarks = () => AGES.map((age) => ({ f: (age.from - exports.LIFE_SCALE.from) / (exports.LIFE_SCALE.to - exports.LIFE_SCALE.from), word: age.word }));
exports.lifeMarks = lifeMarks;
/** Life's age at `f`, or the cycle's act outside them. */
function lifeAgeWord(f) {
    const years = (0, cosmology_1.yearsAt)(f);
    if (years >= where_1.LIFE_YEARS.greenTo)
        return (0, cosmology_1.actAt)(f).name;
    let word = (0, cosmology_1.actAt)(f).name;
    for (const age of AGES)
        if (years >= age.from)
            word = age.word;
    return word;
}
/** The line under the LIFE scale: `PREVIEW · 82.0 MILLION YEARS IN · THE IGNITION`; where there is no age to give, the panel's own words for that. */
function lifeMoment(f, preview) {
    const { age, noScale } = (0, cosmology_1.measuresAt)(f);
    const at = noScale ? cosmology_1.NO_SCALE : age ? `${(0, cosmology_1.ageAt)(f)} IN` : `AGE ${cosmology_1.NO_MEASURE}`;
    return `${preview ? 'PREVIEW' : 'NOW'} · ${at} · ${lifeAgeWord(f)}`;
}
/* ------------------------------------------------------------------ the panel's words */
/** The sky's quiet readings for the panel (`dive.ts`, inside HOME, while one of the two is shown). */
exports.SHOW_READINGS = { green: 'home-green', stirring: 'home-stirring', worlds: 'home-worlds', room: 'home-room', suns: 'home-room-suns' };
function reading(meters, id) {
    const value = meters.find((meter) => meter.id === id)?.value;
    return value === undefined || !Number.isFinite(value) ? null : value;
}
/** The counts as the sky sent them, or null until it has. */
function shownCount(meters) {
    const [green, stirring, worlds, room, suns] = [exports.SHOW_READINGS.green, exports.SHOW_READINGS.stirring, exports.SHOW_READINGS.worlds, exports.SHOW_READINGS.room, exports.SHOW_READINGS.suns].map((id) => reading(meters, id));
    if (green === null || stirring === null || worlds === null || room === null || suns === null)
        return null;
    return { green, stirring, worlds, room, suns };
}
const thousands = (n) => Math.round(n).toLocaleString('en-US');
const worldsOf = (n) => `${thousands(n)} ${Math.round(n) === 1 ? 'WORLD' : 'WORLDS'}`;
/** ENTROPY's two lines: where more could be written, and how much of the time to write it is left. */
function entropyLines(count, f) {
    const left = (0, exports.timeLeft)((0, cosmology_1.yearsAt)(f));
    if (count.room === 0)
        return [left > 0 ? 'NOTHING COULD BE WRITTEN YET' : 'NOTHING MORE CAN BE WRITTEN'];
    return [`MORE COULD BE WRITTEN ROUND ${thousands(count.room)} OF ${thousands(count.suns)} SUNS`, `${Math.round(left * 100)}% OF THE TIME TO WRITE IT IS LEFT`];
}
/** LIFE's line in three parts, each in its own light's colour: `204 WORLDS GREEN`, `12 STIRRING`, `OF 690`. */
function lifeParts(count) {
    if (count.green === 0 && count.stirring === 0)
        return { green: null, stirring: null, rest: 'NOTHING LIVES YET' };
    return {
        green: count.green > 0 ? `${worldsOf(count.green)} GREEN` : null,
        stirring: count.stirring > 0 ? (count.green > 0 ? `${thousands(count.stirring)} STIRRING` : `${worldsOf(count.stirring)} STIRRING`) : null,
        rest: `OF ${thousands(count.worlds)}`,
    };
}
/** The hover words for a sun while LIFE is shown: `LIFE: 2 WORLDS GREEN, 1 STIRRING`, or when its first will green; null when it never has any. */
function sunLifeLine(worlds, system, home, years) {
    const mine = worlds.filter((world) => Math.floor(world.key / 256) === system);
    const { count } = showAt(mine, () => true, home, years);
    if (count.green > 0 || count.stirring > 0) {
        const parts = lifeParts(count);
        return `LIFE: ${[parts.green, parts.stirring].filter((part) => part !== null).join(', ')}`;
    }
    let first = Infinity;
    for (const { facts } of mine)
        if ((0, where_1.habitability)(facts, Math.max(years, facts.litAt ?? Infinity)) >= where_1.HABIT.line)
            first = Math.min(first, (0, where_1.greenAt)(facts) ?? Infinity);
    return Number.isFinite(first) && first > years ? `LIFE: GREENS AT ${(0, cosmology_1.ageWords)(first)}` : null;
}
