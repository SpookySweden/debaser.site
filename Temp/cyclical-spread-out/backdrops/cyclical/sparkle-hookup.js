"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.sparkleFor = void 0;
exports.making = making;
exports.joinSparkle = joinSparkle;
/**
 * THE SPARKLE, joined to a galaxy you are in: its book is written (`book.ts`), its points worked out (`sparkle.ts`), a little each step so no
 * picture waits, and from then on `starfieldplus/draw-sparkle.ts` asks for the points of the universe's own moment.
 */
const grand_1 = require("../starfieldplus/grand");
const draw_sparkle_1 = require("../starfieldplus/draw-sparkle");
const sun_now_1 = require("../starfieldplus/sun-now");
const book_held_1 = require("./book-held");
const sparkle_1 = require("./sparkle");
/** How long it may work a step (ms), and how long it takes to come up once it is ready (ms). */
const WORK_MS = 0.6;
const COMES_UP = 1500;
/** How soon the pace falls back to time's own after it was run fast (a share left each step). */
const SETTLES = 0.985;
/** The two clocks are read a moment apart: over less than this (ms) nothing is said of the pace. */
const LEAST_MS = 8;
/** Run no faster than this many times its own pace, time is at its own pace. */
const CALM_TO = 1.5;
const JOINED = new WeakMap();
/** How many suns are born when, and what pushes what: THE BOOK (`book-held.ts`). */
function* making(sky, seed, cycle, fate) {
    const book = yield* (0, book_held_1.readingBook)(sky, seed, fate);
    return yield* (0, sparkle_1.sparkling)({ seed, cycle, book, suns: sky.systems });
}
/** Once a step, in a galaxy: `f` how far its cycle has gone, `moment` the universe's clock and `real` the wall's (ms). `whole`: motion off, where no step may follow: all at once. */
function joinSparkle(sky, seed, cycle, fate, f, minutes, moment, real, whole = false) {
    if (!sun_now_1.SUNS_LIVE.on || fate === null || sky.portrait === null || sky.portrait.field === undefined || !Number.isFinite(fate.ignite))
        return;
    const name = `${seed}/${cycle}/${fate.ignite}/${fate.tau}/${fate.swallow}`;
    let mine = JOINED.get(sky);
    if (mine === undefined || mine.name !== name) {
        const fresh = { name, making: making(sky, seed, cycle, fate), made: null, points: (0, sparkle_1.newPoints)(), f, minutes, moment, real, pace: 1, since: real };
        JOINED.set(sky, fresh);
        (0, draw_sparkle_1.sparkleIn)(sky, (still) => {
            if (fresh.made === null || !sun_now_1.SUNS_LIVE.on)
                return null;
            const points = (0, sparkle_1.sparkleAt)(fresh.made, fresh.f, fresh.minutes, fresh.pace, still, fresh.points);
            const up = still ? 1 : Math.min(1, (fresh.real - fresh.since) / COMES_UP);
            if (up < 1)
                for (let i = 0; i < points.n; i += 1)
                    points.light[i] *= up;
            return points;
        });
        mine = fresh;
    }
    if (mine.making !== null) {
        const until = grand_1.CARE.now() + WORK_MS;
        do {
            const step = mine.making.next();
            if (step.done === true) {
                [mine.made, mine.making, mine.since] = [step.value, null, real];
                break;
            }
        } while (whole || grand_1.CARE.now() < until);
    }
    // How fast time runs: at its own pace it is 1 to the last digit, so everyone has the same points; run fast or dragged, it is felt a little longer.
    const passed = real - mine.real;
    mine.f = f;
    mine.minutes = minutes;
    if (passed >= LEAST_MS || passed < 0) {
        const now = Math.abs((moment - mine.moment) / passed);
        // (Paused, time stands, and so does what was felt of its pace: else, stopped after it was run fast, the pricks went on growing shorter for some seconds.)
        if (now > 0)
            mine.pace = Math.max(now, mine.pace > CALM_TO ? mine.pace * SETTLES : 0);
        mine.moment = moment;
        mine.real = real;
    }
}
/** A galaxy's sparkle once it is worked out (null: not yet, or none). */
const sparkleFor = (sky) => JOINED.get(sky)?.made ?? null;
exports.sparkleFor = sparkleFor;
