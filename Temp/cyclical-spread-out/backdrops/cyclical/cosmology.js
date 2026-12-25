"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.unmeasured = exports.ageAt = exports.NO_SCALE = exports.NO_MEASURE = exports.FLIGHT_TO = exports.MEASURED = exports.tenths = exports.lineStands = exports.LINES = exports.ACT_SPANS = exports.HEART_SEED = exports.heartBornOf = exports.grownAt = exports.seedSuns = exports.lockOf = exports.rushOf = exports.SEEDS = exports.AGE_FROM = exports.anchoredAges = exports.HOT_AGES = exports.AGES = exports.actOf = exports.lineOf = exports.ACTS = exports.SPREAD = exports.WIDTH = void 0;
exports.widthAt = widthAt;
exports.spreadAt = spreadAt;
exports.actAt = actAt;
exports.yearsAt = yearsAt;
exports.fOfYears = fOfYears;
exports.rateAt = rateAt;
exports.seedStage = seedStage;
exports.shownSuns = shownSuns;
exports.heartShareAt = heartShareAt;
exports.lineAt = lineAt;
exports.ageWords = ageWords;
exports.measuresAt = measuresAt;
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
const cycle_1 = require("./cycle");
const time_scale_1 = require("../shared/time-scale");
const drawing_in_1 = require("./drawing-in");
const fate_1 = require("./fate");
const rails_1 = require("./rails");
const soup_1 = require("./soup");
/**
 * GALAXY-LIFE section 6.2, OUT AND BACK (Luke, 2026-12-13: "Out and back"): the universe's true width, 1 at POINT B. THE SPREAD
 * (to f SPREAD_TO) and THE SHRINK (from RESCALE_FROM) are `scaleAt`'s, his; between them OUT, a quarter of a sine
 * up to WIDEST at THE TURN (f 0.6, EVENT HORIZON), and BACK, the code's `ease` down to 1 by POINT B (f STILL_FROM), still at
 * both ends. The true number only: the readout, the merger reach (section 6.4) and the far light read it; the picture's own
 * size is GL6's.
 */
exports.WIDTH = { widest: 3, turn: 0.6 };
function widthAt(f) {
    if (f < cycle_1.SPREAD_TO || f >= cycle_1.RESCALE_FROM)
        return (0, cycle_1.scaleAt)(f);
    if (f < exports.WIDTH.turn)
        return 1 + (exports.WIDTH.widest - 1) * Math.sin((Math.PI / 2) * ((f - cycle_1.SPREAD_TO) / (exports.WIDTH.turn - cycle_1.SPREAD_TO)));
    if (f < cycle_1.STILL_FROM)
        return 1 + (exports.WIDTH.widest - 1) * (1 - (0, cycle_1.ease)((f - exports.WIDTH.turn) / (cycle_1.STILL_FROM - exports.WIDTH.turn)));
    return 1;
}
/**
 * GL6b, THE PICTURE SPREADS (his Q5, "(a) You see it spread"): how much further apart the galaxies are drawn than at POINT B,
 * `widthAt` between SPREAD_TO and POINT B and 1 elsewhere (the spread and the shrink keep `scaleAt`'s own picture). Each galaxy keeps
 * its size: the camera's zoom stays the size zoom, this times it is the place zoom (`viewAt`). In steps of 1/512, so the picture
 * moves about a cell at the screen's edge at a time and the goo is not counted afresh every frame. `SPREAD.on` false is the way
 * back: 1 everywhere.
 */
exports.SPREAD = { on: true, step: 512 };
function spreadAt(f) {
    if (!exports.SPREAD.on || f < cycle_1.SPREAD_TO || f >= cycle_1.STILL_FROM)
        return 1;
    return Math.round(widthAt(f) * exports.SPREAD.step) / exports.SPREAD.step;
}
/** The acts in order, each from its `from` to the next one's, covering the cycle. The ids are older than the names (2026-12-22) and stay: other code reads them. */
exports.ACTS = [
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
const lineOf = (act, n) => (act.id === 'point-b' && (0, drawing_in_1.drawnFrom)(n) ? BLACK_LINE : act.line);
exports.lineOf = lineOf;
/** The act of that moment, with its own cycle's line (SHOW VIEW's large words). */
const actOf = ({ n, f }) => {
    const act = actAt(f);
    return { ...act, line: (0, exports.lineOf)(act, n) };
};
exports.actOf = actOf;
/** The act at share `f` of the cycle. */
function actAt(f) {
    let at = exports.ACTS[0];
    for (const act of exports.ACTS)
        if (f >= act.from)
            at = act;
    return at;
}
/** The slow clock's anchors: share of the cycle, age in years. Straight to the second (equal ratios can't start from 0): one second, about a second into the flight out; then by equal ratios between each two, a year as the flight ends (the second and the year are only there to make the race readable: no claim). The opening's colour is all but gone by 1,000 years (4:30 of an hour's cycle); the rest of the 380,000 pass in the 18 seconds after. */
exports.AGES = [
    [0, 0],
    [0.0003, 1 / time_scale_1.YEAR_S],
    [0.004, 1],
    [0.075, 1000],
    [0.08, 380000],
    [0.2, 10e6],
    [0.25, 100e6],
];
/**
 * The same with the hot soup (`soup.ts`, `SOUP.on`), which says what happens when: the bubbles by 3:35 of the hour and the first elements at 4:00 are
 * minutes old, not years. A millionth of a second at 3:00 (the colours come loose), 20 millionths at 3:35, 3 minutes at 4:00, then evenly (by equal ratios) to
 * 380,000 years as it clears. Before 3:00 a race from a millionth of a millionth: no claim but that it is before.
 */
exports.HOT_AGES = [
    [0, 0],
    [0.0003, 1e-12 / time_scale_1.YEAR_S],
    [soup_1.SOUP.from, 1e-6 / time_scale_1.YEAR_S],
    [215 / 3600, 20e-6 / time_scale_1.YEAR_S],
    [240 / 3600, 180 / time_scale_1.YEAR_S],
    ...exports.AGES.slice(4),
];
const ages = () => (soup_1.SOUP.on ? exports.HOT_AGES : exports.AGES);
/** The ages the clock is really anchored to, as it runs now (the hot soup's when it is on), without the start and the race before its first claim (WHAT IS REAL's card). */
const anchoredAges = () => ages().filter(([, years]) => years > 0 && (!soup_1.SOUP.on || years * time_scale_1.YEAR_S >= 0.99e-6));
exports.anchoredAges = anchoredAges;
const DAWN = exports.AGES[exports.AGES.length - 1];
/** Where the age starts (0 years): with the flight out, at the cycle's start. Were it later, the clock would have no years to count before it, as from POINT B on. */
exports.AGE_FROM = exports.AGES[0][0];
/** Years a whole share of the cycle over the straight first stretch. */
const firstRate = () => ages()[1][1] / (ages()[1][0] - exports.AGE_FROM);
/** The universe's age at share `f`, in years: never falls; held from POINT B on. */
function yearsAt(f) {
    const g = Math.min(Math.max(f, 0), cycle_1.STILL_FROM);
    if (g >= DAWN[0])
        return DAWN[1] + (g - DAWN[0]) * fate_1.YEARS_PER_CYCLE;
    const AGES = ages();
    if (g <= AGES[1][0])
        return Math.max(0, g - exports.AGE_FROM) * firstRate();
    for (let k = 1; k < AGES.length - 1; k += 1) {
        const [fa, ya] = AGES[k];
        const [fb, yb] = AGES[k + 1];
        if (g <= fb)
            return ya * (yb / ya) ** ((g - fa) / (fb - fa));
    }
    return DAWN[1];
}
/** The share of the cycle at which the universe is `years` old (at 0, where the age starts; the first, where the clock stands still at POINT B). */
function fOfYears(years) {
    if (years <= 0)
        return exports.AGE_FROM;
    if (years >= DAWN[1])
        return Math.min(cycle_1.STILL_FROM, DAWN[0] + (years - DAWN[1]) / fate_1.YEARS_PER_CYCLE);
    const AGES = ages();
    if (years <= AGES[1][1])
        return exports.AGE_FROM + years / firstRate();
    for (let k = 1; k < AGES.length - 1; k += 1) {
        const [fa, ya] = AGES[k];
        const [fb, yb] = AGES[k + 1];
        if (years <= yb)
            return fa + ((fb - fa) * Math.log(years / ya)) / Math.log(yb / ya);
    }
    return DAWN[0];
}
/** Years a whole share of the cycle at `f` (the slope of `yearsAt`): 0 from POINT B on. */
function rateAt(f) {
    if (f < exports.AGE_FROM || f >= cycle_1.STILL_FROM)
        return 0;
    if (f >= DAWN[0])
        return fate_1.YEARS_PER_CYCLE;
    if (f < ages()[1][0])
        return firstRate();
    return yearsAt(f) * slopeOf(f);
}
/** The log-slope of the stretch `f` lies in. */
function slopeOf(f) {
    const AGES = ages();
    for (let k = 1; k < AGES.length - 1; k += 1) {
        const [fa, ya] = AGES[k];
        const [fb, yb] = AGES[k + 1];
        if (f < fb)
            return Math.log(yb / ya) / (fb - fa);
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
exports.SEEDS = { rush: [3e6, 5e6], lockLeast: 10e6, suns: [4, 6], grown: 0.3, after: 0.05 };
/** A share in [0, 1) from a hole's (or a galaxy's) id, the cycle and a salt: the same in every frame and on every machine. */
function unitOf(id, n, salt) {
    return (0, rails_1.hash)(rails_1.CYCLICAL_SEED, 47, salt, id, n) / 4294967296;
}
/** How long a hole's rush takes, in years. */
const rushOf = (id, n) => exports.SEEDS.rush[0] + (exports.SEEDS.rush[1] - exports.SEEDS.rush[0]) * unitOf(id, n, 1);
exports.rushOf = rushOf;
/** When a hole complete at `born` locks its well (a share of the cycle): its rush before, never under 10 million years. */
const lockOf = (born, id, n) => fOfYears(Math.max(exports.SEEDS.lockLeast, yearsAt(born) - (0, exports.rushOf)(id, n)));
exports.lockOf = lockOf;
/** The heavy seed a hole's rush makes, in suns. */
const seedSuns = (id, n) => 10 ** (exports.SEEDS.suns[0] + (exports.SEEDS.suns[1] - exports.SEEDS.suns[0]) * unitOf(id, n, 2));
exports.seedSuns = seedSuns;
/** When a hole complete at `born` has grown to its figure: f 0.30, or a little after a hole born late. */
const grownAt = (born) => Math.max(exports.SEEDS.grown, born + exports.SEEDS.after);
exports.grownAt = grownAt;
function seedStage(f, born, id, n) {
    if (f < (0, exports.lockOf)(born, id, n))
        return 'none';
    if (f < born)
        return 'rush';
    return f < (0, exports.grownAt)(born) ? 'growing' : 'grown';
}
/**
 * The suns a hole is said to hold at share `f`: 0 before its lock; its seed by `ease(p)^2` through the rush (`p` the share of
 * the rush's years gone); from `born` by equal ratios from its seed to `today` (what the rails' mass says) at `grownAt`; then
 * `today`. Never falls while `today` does not.
 */
function shownSuns(f, born, id, n, today) {
    const lock = (0, exports.lockOf)(born, id, n);
    if (f < lock)
        return 0;
    const seed = (0, exports.seedSuns)(id, n);
    if (f < born) {
        const from = yearsAt(lock);
        const p = Math.min(1, Math.max(0, (yearsAt(f) - from) / Math.max(1, yearsAt(born) - from)));
        const e = p * p * (3 - 2 * p);
        return seed * e * e;
    }
    const grown = (0, exports.grownAt)(born);
    if (f >= grown || !(today > 0))
        return today > 0 ? today : seed;
    return seed * (today / seed) ** ((f - born) / (grown - born));
}
/** A galaxy with a heart but no hole of the cosmos under it: when its own seed is complete (C6: "the same law off a seeded lock of their own in the same window"). */
const heartBornOf = (seed, n) => 0.2126 + 0.0374 * unitOf(seed, n, 3);
exports.heartBornOf = heartBornOf;
/**
 * C8 (COSMOLOGY.md, inside an unlit galaxy): the share of its full radius a galaxy's heart is drawn, lensed and pulls at, now:
 * 0 until its well locks, growing to `HEART_SEED` through the rush (by years), to 1 by `grownAt` (f 0.30), never falling.
 */
exports.HEART_SEED = 0.12;
function heartShareAt(f, born, id, n) {
    const lock = (0, exports.lockOf)(born, id, n);
    if (!(f >= lock))
        return 0;
    if (f < born)
        return exports.HEART_SEED * Math.min(1, (yearsAt(f) - yearsAt(lock)) / Math.max(1, yearsAt(born) - yearsAt(lock)));
    const grown = (0, exports.grownAt)(born);
    return f >= grown ? 1 : exports.HEART_SEED + ((1 - exports.HEART_SEED) * (f - born)) / (grown - born);
}
/** The acts as SANDBOX's strip draws them, each to the next one's start (the last to the cycle's end). */
exports.ACT_SPANS = exports.ACTS.map((act, k) => ({ ...act, to: k + 1 < exports.ACTS.length ? exports.ACTS[k + 1].from : 1 }));
/**
 * THE NAMING LINE (C2; COSMOLOGY.md (3)): an act's line is said once as it begins, while the page watches it begin. `shown` ms
 * in the corner, `fade` ms in and out (none with reduced motion). `jump`: a step of a cycle's share this big or bigger is a
 * scrub (SANDBOX's strip, a reload, a sky started again): nothing is said, the title alone names the act.
 */
exports.LINES = { shown: 12000, fade: 500, jump: 0.01 };
/**
 * The line to say on going from `before` to `after` (`before` null: the page has just opened, or the readout was off): the
 * line of the act begun in between, or null (no act begun, a scrub, a step back, a reload).
 */
function lineAt(before, after) {
    if (before === null)
        return null;
    const step = after.n - before.n + (after.f - before.f);
    if (!(step > 0) || step >= exports.LINES.jump)
        return null;
    const now = actAt(after.f);
    return after.n !== before.n || actAt(before.f).id !== now.id ? (0, exports.lineOf)(now, after.n) : null;
}
/** Whether a line begun at real time `at` still stands at `now`, at share `f` of cycle `n`: for its `shown` ms, while its own act lasts (a scrub into another act takes it down). */
const lineStands = (said, now, { f, n }) => now - said.at < exports.LINES.shown && (0, exports.lineOf)(actAt(f), n) === said.line;
exports.lineStands = lineStands;
const FIRST_YEAR = [
    [86400, 'DAY'],
    [3600, 'HOUR'],
    [60, 'MINUTE'],
    [1, 'SECOND'],
];
/** One decimal, but from 10 up a whole number says no `.0`: `9.8`, `20.2`, `10`, `100`. */
const tenths = (n) => n.toFixed(1).replace(/^(\d\d+)\.0$/, '$1');
exports.tenths = tenths;
/** Three significant figures at most, with commas below a million: `1,000`, `380,000`, `13.1 MILLION`, `60 BILLION`; under a year whole `DAYS`, `HOURS`, `MINUTES` or `SECONDS`. */
function ageWords(years) {
    const y = Math.max(0, years);
    if (y >= 999500000)
        return `${(0, exports.tenths)(y / 1e9)} BILLION YEARS`;
    if (y >= 999500)
        return `${(0, exports.tenths)(y / 1e6)} MILLION YEARS`;
    if (y >= 1e3) {
        const step = 10 ** (Math.floor(Math.log10(y)) - 2);
        return `${(Math.round(y / step) * step).toLocaleString('en-US')} YEARS`;
    }
    if (y < 1) {
        // (The hot soup's first second, in figures: it begins at a millionth of one.)
        const s = y * time_scale_1.YEAR_S;
        if (soup_1.SOUP.on && s < 1)
            return `${(0, time_scale_1.smallWords)(s)} SECONDS`;
        // The first year, by the clock: seconds, minutes, hours, days.
        const [size, word] = FIRST_YEAR.find(([each]) => y * time_scale_1.YEAR_S >= each) ?? FIRST_YEAR[FIRST_YEAR.length - 1];
        const n = Math.floor((y * time_scale_1.YEAR_S) / size);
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
const fromOf = (id) => exports.ACTS.find((act) => act.id === id)?.from ?? 0;
exports.MEASURED = { goneFrom: fromOf('shrink'), noScaleFrom: fromOf('pinch') };
/** Where the flight out ends. */
exports.FLIGHT_TO = fromOf('infant');
function measuresAt(f) {
    const given = f < exports.MEASURED.goneFrom;
    return { size: given, age: given, rate: given, time: f < cycle_1.STILL_FROM, noScale: f >= exports.MEASURED.noScaleFrom };
}
/** What stands where a measurement would be. */
exports.NO_MEASURE = '—';
exports.NO_SCALE = 'NO SCALE';
/** The age at share `f` in words, or `—` where there is none to give. */
const ageAt = (f) => (measuresAt(f).age ? ageWords(yearsAt(f)) : exports.NO_MEASURE);
exports.ageAt = ageAt;
/** A line with its distances and its years taken out: `VIEW 93 BILLION LY ACROSS` to `VIEW — ACROSS`. Counts and masses stay. */
const unmeasured = (line) => line.replace(/\d[\d,.]*(?: (?:THOUSAND|MILLION|BILLION|TRILLION))? (?:LY|AU|LIGHT-YEARS|YEARS?)\b/g, exports.NO_MEASURE);
exports.unmeasured = unmeasured;
