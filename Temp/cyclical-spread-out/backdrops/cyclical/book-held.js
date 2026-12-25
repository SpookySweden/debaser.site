"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.STORY_TO = void 0;
exports.bookInput = bookInput;
exports.readingBook = readingBook;
const book_1 = require("./book");
const purse_1 = require("./purse");
const sun_fate_1 = require("./sun-fate");
/** The book's story stops here, wherever the galaxy is (a share of the cycle: the last act, when all holds still). */
exports.STORY_TO = 0.85;
const HELD = new WeakMap();
/** (One that has only come by is no partner it was born with: `wander-play.ts` asCompanion; else the book would hang on when you came.) A galaxy as the book reads it: its suns as dealt, with their close partners, and the gas they stand in. */
function bookInput(systems, field, seed, fate) {
    const { radius } = field;
    const suns = systems.map((s) => ({ x: s.x, y: s.y, z: s.z, mass: s.mass, heat: s.heat, pair: (0, book_1.pairOf)(s), spin: (0, sun_fate_1.spinOf)(s.planets.length, s.companions?.some((c) => c.role === 'wide' && c.shows === undefined) === true), passes: (0, sun_fate_1.passesAt)(Math.hypot(s.x, s.y, s.z), radius) }));
    return { seed, suns, gas: (s) => field.at(s.x, s.y, s.z).gas, from: fate.ignite, tau: fate.tau, until: Math.min(fate.swallow, exports.STORY_TO), lives: 'true', keeps: 1 - purse_1.PURSE.thrown[field.kind] };
}
/** The book of `sky`'s galaxy, a piece at a time (one already written is there at once). */
function* readingBook(sky, seed, fate) {
    const name = `${seed}/${fate.ignite}/${fate.tau}/${fate.swallow}`;
    let held = HELD.get(sky.systems);
    if (held === undefined || held.name !== name) {
        const field = sky.portrait?.field;
        held = { name, book: null, run: (0, book_1.writing)(bookInput(sky.systems, field, seed, fate)) };
        HELD.set(sky.systems, held);
    }
    while (held.book === null) {
        const step = held.run.next();
        if (step.done === true)
            held.book = step.value;
        else
            yield;
    }
    return held.book;
}
