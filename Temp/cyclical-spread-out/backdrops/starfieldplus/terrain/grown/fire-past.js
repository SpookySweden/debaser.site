"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.Past = exports.TELLS = exports.SPARKS = void 0;
exports.dryAt = dryAt;
exports.strokes = strokes;
exports.overlap = overlap;
exports.whole = whole;
exports.groundAt = groundAt;
/**
 * FIRE AND TIME, the sky's fires and the land's past: which fires lightning lights in a country, and what each one burnt, the same whoever asks, from
 * whichever side they came and in whichever order. No picture and no clock in here either: the ground (`fire.ts` `Land`), a country and a moment in.
 *
 * DRY SPELLS come and go by a law of the place and the time (not by the weather drawn: nobody can ask yesterday's). In one, lightning now and then.
 *
 * WHAT A FIRE FOUND is settled in four rounds, so that nothing hangs on a history without a beginning, nor on who came first:
 *   1 ALONE  the fire on old ground, as if nothing had ever burnt;
 *   2 FIRST  the fire on what the earlier fires of ITS OWN country burnt alone (that is too much, so it burns too little);
 *   3 OWN    the fire on what they burnt in round 2 (too little, so it burns at least what it truly does);
 *   4 TRUE   the fire on what the earlier fires of its own country and the eight about it burnt in round 3. As that is never less than what they truly
 *            burnt, no true fire runs over ground a true fire next door has just left black.
 * After 620 world seconds a scar no longer tells, so a true fire hangs on the 2,000 seconds before it and on the countries next to it, and on nothing else:
 * coming at 100 or at 3,500, forwards or back, costs the same. (The bench began every history at one far moment and had to live through all of it.)
 * Every round only takes fuel away from a fire, so no round burns a cell that ALONE didn't: where no earlier scar lies on what a fire burnt alone, that IS
 * the true fire, and nothing is worked out again. Most are so.
 */
const fire_1 = require("./fire");
/** Lightning is looked for twice in each so long (steps: 30 world seconds). */
const SLOT = (0, fire_1.ticks)(30);
const STROKES = 2;
/** How many of 1024 chances of a stroke come true at 1024 dry. More of them make the woods younger and the sums dearer. */
exports.SPARKS = { of1024: 60 };
/** Steps until a scar no longer tells, its fire's own length with it. */
exports.TELLS = fire_1.BACK.young + fire_1.LONGEST;
/** How wide a dry spell reaches: 8 x 8 countries share one. Its two lengths (steps), and that of each country's own share in it. */
const LONG = (0, fire_1.ticks)(170);
const SHORT = (0, fire_1.ticks)(61);
const OWN = (0, fire_1.ticks)(113);
/** The wind keeps to its belt and swings about it, another way each so long. */
const WIND_HOLDS = (0, fire_1.ticks)(90);
const wave = (seed, t, long) => {
    const n = Math.floor(t / long);
    const a = (0, fire_1.mix)(seed, n, long) >>> 22;
    const b = (0, fire_1.mix)(seed, n + 1, long) >>> 22;
    return a + (((b - a) * (0, fire_1.swell)(0, long, t - n * long)) >> 10);
};
/** How dry a country is at a moment: 0 to about 1331, 1024 being dry. */
function dryAt(skies, country, at) {
    const region = (0, fire_1.mix)(skies.seed, (0, fire_1.countryOf)(country >> 12, (country & 63) >> 3, ((country >> 6) & 63) >> 3), 0x5be11);
    // (A share of it each country's own: in one great spell every wood for hundreds of kilometres burnt within ten minutes.)
    const spell = (394 * wave(region, at, LONG) + 230 * wave(region, at, SHORT) + 400 * wave((0, fire_1.mix)(skies.seed, country, 0x0a7), at, OWN)) >> 10;
    const dry = 205 + ((1075 * (0, fire_1.swell)(287, 799, spell)) >> 10) + ((358 * (461 - skies.rain(country))) >> 10);
    const own = 870 + ((0, fire_1.mix)(skies.seed, country, 0xd21) >>> 24);
    const all = (dry * own) >> 10;
    return all < 0 ? 0 : all > 1331 ? 1331 : all;
}
/** The strokes of lightning of a country between two moments (`from` to under `to`), whether or not they find anything to burn. */
function strokes(skies, country, from, to) {
    const all = [];
    for (let slot = Math.floor(from / SLOT); slot * SLOT < to; slot += 1)
        for (let n = 0; n < STROKES; n += 1) {
            const why = slot * STROKES + n;
            const seed = (0, fire_1.mix)(skies.seed, country, why);
            const at = slot * SLOT + (seed % SLOT);
            if (at < from || at >= to)
                continue;
            const dry = dryAt(skies, country, at);
            if ((0, fire_1.mix)(seed, 1, 0) >>> 22 >= (exports.SPARKS.of1024 * dry) >> 10)
                continue;
            const place = (0, fire_1.mix)(seed, 2, 0) >>> 18;
            const swing = ((0, fire_1.mix)(skies.seed, Math.floor(at / WIND_HOLDS), 0x317d) % 5) - 2;
            all.push({ fire: (0, fire_1.lightFire)((0, fire_1.cellAt)(country, place), at, 'SKY', why, { dry, wind: (skies.wind(country) + swing) & 15 }), country, key: (why + 0x400000) * 0x8000 + country });
        }
    return all.sort(earlier);
}
const earlier = (a, b) => a.fire.at - b.fire.at || a.key - b.key;
/** Whether two fires burnt any cell alike. */
const marks = new Uint8Array(1 << 14);
function overlap(a, b) {
    for (const p of a.pages)
        for (const q of b.pages) {
            if (p.country !== q.country)
                continue;
            for (let n = 0; n < p.cells.length; n += 1)
                marks[p.cells[n]] = 1;
            let found = false;
            for (let n = 0; n < q.cells.length && !found; n += 1)
                found = marks[q.cells[n]] === 1;
            for (let n = 0; n < p.cells.length; n += 1)
                marks[p.cells[n]] = 0;
            if (found)
                return true;
        }
    return false;
}
/** Fires kept (each about 10 KB); past it the longest unasked go. */
const MOST = 3000;
class Past {
    constructor(land, skies) {
        this.land = land;
        this.skies = skies;
        /** Countries' strokes, by slot-sized books, and how often each round was worked out (for the checks and the times). */
        this.known = new Map();
        this.books = new Map();
        this.clock = 0;
        this.ran = { alone: 0, first: 0, own: 0, truth: 0 };
    }
    /** A country's fires lit in [from, to), by whole books of ten slots so that each is made once. */
    lit(country, from, to) {
        const long = SLOT * 10;
        const all = [];
        for (let n = Math.floor(from / long); n * long < to; n += 1) {
            const key = `${country}:${n}`;
            let book = this.books.get(key);
            if (book === undefined) {
                book = strokes(this.skies, country, n * long, (n + 1) * long).map((k) => ({ ...k, alone: null, first: null, own: null, truth: null, asked: 0 }));
                this.books.set(key, book);
            }
            for (const f of book)
                if (f.fire.at >= from && f.fire.at < to)
                    all.push(f);
        }
        return all;
    }
    use(f) {
        this.clock += 1;
        f.asked = this.clock;
        this.known.set(f.key, f);
    }
    /** Round 1. */
    *aloneOf(f) {
        this.use(f);
        if (f.alone === null) {
            f.alone = (0, fire_1.atOnce)(this.land, f.fire);
            this.ran.alone += 1;
            yield;
        }
        return f.alone;
    }
    /** Rounds 2 and 3. */
    *ownOf(f, round) {
        const had = f[round];
        if (had !== null)
            return had;
        const most = yield* this.aloneOf(f);
        const scars = [];
        if (most.size > 0)
            for (const g of this.lit(f.country, f.fire.at - exports.TELLS, f.fire.at + 1)) {
                if (earlier(g, f) >= 0)
                    continue;
                // (What it burnt alone is the most it can have burnt.)
                const alone = yield* this.aloneOf(g);
                if (!overlap(most, alone))
                    continue;
                const burnt = round === 'first' ? alone : yield* this.ownOf(g, 'first');
                if (round === 'first' || overlap(most, burnt))
                    scars.push({ at: g.fire.at, burnt });
            }
        const got = yield* this.on(f, most, scars, round);
        f[round] = got;
        return got;
    }
    /** Round 4. */
    *truthOf(f) {
        if (f.truth !== null)
            return f.truth;
        const most = yield* this.aloneOf(f);
        const scars = [];
        if (most.size > 0)
            for (const country of (0, fire_1.about)(f.country))
                for (const g of this.lit(country, f.fire.at - exports.TELLS, f.fire.at + 1)) {
                    if (earlier(g, f) >= 0 || !overlap(most, yield* this.aloneOf(g)))
                        continue;
                    const burnt = yield* this.ownOf(g, 'own');
                    if (overlap(most, burnt))
                        scars.push({ at: g.fire.at, burnt });
                }
        f.truth = yield* this.on(f, most, scars, 'truth');
        return f.truth;
    }
    *on(f, most, scars, round) {
        if (scars.length === 0)
            return most;
        const got = (0, fire_1.atOnce)(this.land, f.fire, scars);
        this.ran[round] += 1;
        yield;
        return got;
    }
    /**
     * Every true fire that burnt anything in a country and was lit in [from, to), the earliest first. In steps (a fire each, some of a millisecond), so a
     * helper can stop between any two. For the ground at a moment ask from TELLS before it.
     */
    *told(country, from, to) {
        const all = [];
        for (const c of (0, fire_1.about)(country))
            for (const f of this.lit(c, from, to)) {
                const alone = yield* this.aloneOf(f);
                if (alone.pages.some((p) => p.country === country))
                    all.push(f);
            }
        all.sort(earlier);
        const out = [];
        for (const f of all) {
            const truth = yield* this.truthOf(f);
            const here = truth.pages.find((p) => p.country === country);
            if (here !== undefined)
                out.push({ at: f.fire.at, who: f.fire.who, id: f.fire.id, cells: here.cells, steps: here.steps });
        }
        this.letGo();
        return out;
    }
    letGo() {
        if (this.known.size <= MOST)
            return;
        const all = [...this.known.values()].sort((a, b) => a.asked - b.asked);
        for (const f of all.slice(0, all.length - Math.floor((MOST * 3) / 4))) {
            f.alone = f.first = f.own = f.truth = null;
            this.known.delete(f.key);
        }
        if (this.books.size > MOST * 4)
            this.books.clear();
    }
}
exports.Past = Past;
/** All of a generator at once. */
function whole(steps) {
    for (;;) {
        const step = steps.next();
        if (step.done === true)
            return step.value;
    }
}
/** A country's ground at a moment: when each of its cells last caught (NEVER where it hasn't, or so long ago that it doesn't tell). */
function groundAt(told, at, last) {
    last.fill(fire_1.NEVER);
    for (const f of told)
        if (f.at <= at && f.at > at - exports.TELLS)
            (0, fire_1.lay)(last, 0, { country: 0, cells: f.cells, steps: f.steps }, f.at, at);
    return last;
}
