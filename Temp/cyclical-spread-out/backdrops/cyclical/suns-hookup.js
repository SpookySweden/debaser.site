"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.markDead = markDead;
exports.joinSuns = joinSuns;
/**
 * SUNS LIVE AND DIE, joined to a galaxy you are in: its book (the same one the sparkle reads: `book-held.ts`), a little at a time, and from then on the
 * universe's own moment, once a step. Nothing on the site calls it yet.
 */
const grand_1 = require("../starfieldplus/grand");
const powers_1 = require("../starfieldplus/powers");
const sun_now_1 = require("../starfieldplus/sun-now");
const book_1 = require("./book");
const book_held_1 = require("./book-held");
const WORK_MS = 0.6;
const READ = new WeakMap();
const here = (0, sun_now_1.newSunNow)();
/** What was last written of each sun of a sky (`markDead`); HAND: a hand has done something to it since, and it is that hand's. */
const HAND = 255;
const WROTE = new WeakMap();
/** Whose each sun is: any that is not as it was written has been in somebody's hand since (true: one of them was put back as it was, all of them after a CLEAR, and the book is to be asked again). */
function handsOn(sky) {
    const { how } = sky.sb;
    let wrote = WROTE.get(how);
    if (wrote === undefined)
        WROTE.set(how, (wrote = new Uint8Array(how.length)));
    let back = false;
    for (let k = 0; k < how.length; k += 1) {
        if (wrote[k] !== HAND && how[k] === wrote[k])
            continue;
        if (how[k] === powers_1.WHOLE || (wrote[k] === HAND && sky.agedDwarf[k] === 1)) {
            wrote[k] = how[k];
            back = true;
        }
        else if (wrote[k] !== HAND) {
            wrote[k] = HAND;
            sky.agedDwarf[k] = 0;
        }
    }
    return back;
}
/**
 * A sun the book has put out is marked as the galaxy's age marks one (`new-stars.ts` ageStars): DWARF, or GONE after a blast, and `agedDwarf`. So all that asks how a
 * sun is (a flight, a hand, gravity, the dust, the fated crashes) finds it so, and knows that nobody's hand did it. Going back in time gives it back; what a hand did is let be.
 */
function markDead(sky, book, f) {
    handsOn(sky);
    const { how } = sky.sb;
    const wrote = WROTE.get(how);
    for (let k = 0; k < book.born.length && k < how.length; k += 1) {
        if (wrote[k] === HAND)
            continue;
        const { state } = (0, sun_now_1.sunNow)(book, k, f, here);
        const now = state === 'ember' ? powers_1.DWARF : state === 'gone' ? powers_1.GONE : powers_1.WHOLE;
        wrote[k] = how[k] = now;
        sky.agedDwarf[k] = now === powers_1.WHOLE ? 0 : 1;
    }
}
/** Once a step (`whole`: all at once, for the picture a galaxy is first seen in, so no sun changes as you arrive). `f`: how far its cycle has gone. */
function joinSuns(sky, seed, fate, f, whole = false) {
    if (!sun_now_1.SUNS_LIVE.on)
        return;
    if (fate === null || sky.portrait?.field === undefined || !Number.isFinite(fate.ignite)) {
        (0, sun_now_1.livesNoMore)(sky);
        return;
    }
    const name = `${seed}/${fate.ignite}/${fate.tau}/${fate.swallow}`;
    let mine = READ.get(sky);
    if (mine === undefined || mine.name !== name) {
        // (Another cycle, another book: the last one's dead are not this one's.)
        (0, sun_now_1.livesNoMore)(sky);
        // (And those its galaxy's own age had put out till now, `ageStars`, are the book's to say.)
        for (let k = 0; k < sky.sb.how.length; k += 1)
            if (sky.agedDwarf[k] === 1)
                [sky.sb.how[k], sky.agedDwarf[k]] = [powers_1.WHOLE, 0];
        mine = { name, run: (0, book_held_1.readingBook)(sky, seed, fate), book: null, marked: Number.NaN };
        READ.set(sky, mine);
    }
    const until = grand_1.CARE.now() + WORK_MS;
    while (mine.book === null) {
        const step = mine.run.next();
        if (step.done === true)
            mine.book = step.value;
        else if (!whole && grand_1.CARE.now() >= until)
            return;
    }
    const at = Math.max(0, Math.min(1, f));
    (0, sun_now_1.livesIn)(sky, mine.book, at);
    // (Once a step of the book: half a second at CYCLE 10.)
    const back = handsOn(sky);
    if (back || Math.floor(at * book_1.STEPS) !== mine.marked) {
        mine.marked = Math.floor(at * book_1.STEPS);
        markDead(sky, mine.book, at);
    }
}
