"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.livedBy = exports.livesNoMore = exports.livesIn = exports.SUNS_LIVE = exports.heatNow = exports.AGE_COOL = exports.newSunNow = exports.giantOf = exports.swellsFor = exports.OUTBURST = exports.SUN_NOW = void 0;
exports.sunNow = sunNow;
exports.sunHere = sunHere;
exports.heatSeen = heatSeen;
/**
 * A SUN AS IT IS NOW, from THE BOOK alone (`cyclical/book.ts`): not born yet, shining, swelling, an ember, or gone; how big it is and how red
 * against how it was dealt; how far on in its life. (Luke, 2026-12-22: "It should be dictated by what's going on with the sun same as real life"; 2026-12-23, of
 * the first film: it "needs lots of work".)
 *
 * THROUGH THE LONG MIDDLE OF ITS LIFE it is today's sun to the last bit (`size` 1, `red` 0), but for its own years, which redden it (`old`: so one born late is as blue as
 * the first were). HOW IT ENDS is the book's too (`sun-fate.ts` END), and each end is its own story, because the suns are not alike:
 *   outlives   under half a Sun: none of this, it outlasts the cycle
 *   fades      it swells, slowly and not so far; its skin drifts off too slowly to be lit; a small ember is left, and hardly a shell
 *   ring       it swells, draws back as its heart lights again, swells once more, and pulses; each pulse a puff leaves it; then all its skin goes and the
 *              bare heart, the hottest thing there is, lights those shells one after another from the inside
 *   bared      a partner, or a sun passing near, takes its skin before it is a giant: it never swells far, and its shell is thrown out in two lobes, or torn
 *   blast      a great one: it swells unevenly, in a few huge cells, hides behind its own dust, sinks for a moment, and blows up
 *   bare       one of the greatest: its own light throws its skin off in two lobes; a small, blue-hot heart shines on alone; then it blows up
 *   dark       it swells as the others do, sinks in, reddens and is gone, with a faint red breath and no blast
 * And an ember a partner fed too much blows up long after (`book.ts` LATE).
 *
 * PURE: a formula of the moment: the same for everyone, backwards as forwards, and still when time is.
 */
const powers_1 = require("./powers");
const book_1 = require("../cyclical/book");
const sun_fate_1 = require("../cyclical/sun-fate");
/** Chosen, for the eye (steps are the book's: 3 seconds each of a 60 minute cycle): everything else follows from the book. */
exports.SUN_NOW = {
    /** How long a sun takes to come up. */
    rises: 2,
    /** How long its clump is seen falling together before that, and how long after it till its light has cleared the dust away: truly some millions of years, a moment; told slower. */
    gathers: 14,
    clears: 12,
    /** It swells over this last part of its life; over at least so many steps, or as much of its life as this, if that is less: a life of true length, its last act told a little slower. */
    last: 0.12,
    swells: 36,
    most: 0.36,
    /** A great one's life is shown at such a length that half of it can be its end. */
    great: 0.55,
    /** How many times its size it reaches: a sun like ours to where Earth goes round (one astronomical unit, `variety.ts`: 4 units, at true width about 200 of its radii). */
    giant: 200,
    /** And one of the great ones: past where Mars goes round. */
    giants: 420,
    /** But no more than this many times as big in one step. */
    aStep: 1.45,
    /** How long a sun has to shine to be as red as an old galaxy's suns are (a share of the cycle: 12 minutes of 60). */
    ages: 0.2,
    /** How long the swollen sun takes to lay bare its ember (steps): it never goes at a stroke; and how long till that has lit all it let go of. */
    sheds: 5,
    lights: 26,
    /** An ember: its size against the sun's (a true one's a hundredth, too small to see; the powers' DWARF has the same), its light when bare and when cold, and how soon it cools (a share of the cycle). */
    ember: { size: 0.3, light: 1, cold: 0.4, cools: 0.12 },
    /** How long the shell of a middling one and the blast of a great one stand (shares of the cycle: `nebula-deal.ts` STANDS), a flash (steps), and how long a blast's gas stays gold. */
    shell: 0.05,
    blast: 0.035,
    flash: 2.2,
    cools: 9,
};
const clamp = (t) => (t <= 0 ? 0 : t >= 1 ? 1 : t);
const smooth = (t) => clamp(t) * clamp(t) * (3 - 2 * clamp(t));
const SWELLS = {
    [sun_fate_1.END.outlives]: [[0, 0]],
    [sun_fate_1.END.fades]: [[0, 0], [0.7, 0.72], [0.9, 0.8], [1, 0.74]],
    [sun_fate_1.END.ring]: [[0, 0], [0.27, 0.74], [0.35, 0.5], [0.5, 0.52], [0.72, 0.93], [1, 1]],
    [sun_fate_1.END.bared]: [[0, 0], [0.55, 0.56], [0.75, 0.56], [1, 0.4]],
    [sun_fate_1.END.blast]: [[0, 0], [0.3, 0.82], [0.62, 0.97], [0.96, 1], [1, 0.93]],
    [sun_fate_1.END.bare]: [[0, 0], [0.26, 0.74], [0.42, 0.84], [0.54, 0.2], [1, 0.12]],
    [sun_fate_1.END.dark]: [[0, 0], [0.34, 0.84], [0.7, 1], [0.9, 0.98], [1, 0.8]],
};
/** Which of them pulse, from when, and how often; each pulse's end lets a puff go. (`at`: when a great one's skin goes in one outburst.) */
const PULSES = {
    [sun_fate_1.END.ring]: { from: 0.72, times: 3, deep: 0.1 },
    [sun_fate_1.END.blast]: { from: 0.5, times: 2, deep: 0.05 },
    [sun_fate_1.END.dark]: { from: 0.5, times: 2, deep: 0.05 },
};
/** When a great one's skin goes in one outburst. */
exports.OUTBURST = 0.44;
const along = (track, t) => {
    let n = 1;
    while (n < track.length - 1 && track[n][0] < t)
        n += 1;
    if (track.length === 1)
        return track[0][1];
    const [[a, va], [b, vb]] = [track[n - 1], track[n]];
    return va + (vb - va) * smooth((t - a) / (b - a));
};
/** How far swollen a sun of this end is `on` through its last act; and where in a pulse it is (0 to 1: it draws together and brightens, then lets go). */
function swollen(end, on) {
    const p = PULSES[end];
    const g = along(SWELLS[end], on);
    if (p === undefined || on <= p.from)
        return g;
    const beat = (((on - p.from) / (1 - p.from)) * p.times) % 1;
    return g - p.deep * smooth(beat / 0.55) * (1 - smooth((beat - 0.62) / 0.3));
}
/** How long before its end a sun of so long a life begins to swell, in steps. */
const swellsFor = (life, great = false) => (great ? exports.SUN_NOW.great * life : Math.max(exports.SUN_NOW.last * life, Math.min(exports.SUN_NOW.swells, exports.SUN_NOW.most * life)));
exports.swellsFor = swellsFor;
/** How many times its size a sun of so long a life reaches. */
const giantOf = (life, great = false) => Math.min(great ? exports.SUN_NOW.giants : exports.SUN_NOW.giant, exports.SUN_NOW.aStep ** (0, exports.swellsFor)(life, great));
exports.giantOf = giantOf;
const PUFFS = 5;
/** (`beat` begins as a fraction, which it mostly is, or the first sun that beats throws away the quick code of all that reads a sun: `sunNow` sets it before it is read.) */
const newSunNow = () => ({
    state: 'unborn', end: sun_fate_1.END.outlives, age: 0, last: 0, size: 1, reached: 1, red: 0, bare: 0, weight: 1, great: false, old: 0, light: 0, beat: 0.5, gathers: 0, clears: 0, dust: 0, shell: -1, fresh: 0,
    puffs: 0, puff: Array.from({ length: PUFFS }, () => ({ run: 0, much: 0, lit: 0 })), flash: 0,
});
exports.newSunNow = newSunNow;
/** A shell let go of `since` steps ago, that is seen for `stands` of them. */
function letGo(out, since, stands, much, lit) {
    if (!(since > 0) || since >= stands || out.puffs >= PUFFS || much <= 0)
        return;
    const p = out.puff[out.puffs];
    p.run = (since / stands) ** 0.8;
    p.much = much * smooth(since / 3) * (1 - smooth((since / stands - 0.6) / 0.4));
    p.lit = lit;
    out.puffs += 1;
}
/** Sun `k` of `book` at the moment `f` (a share of the cycle), into `out`. A place the book doesn't know is not born. */
function sunNow(book, k, f, out = (0, exports.newSunNow)()) {
    const at = f * book_1.STEPS;
    const born = book.born[k] ?? -1;
    const end = (book.end[k] ?? sun_fate_1.END.outlives);
    const great = book.mass[k] >= book_1.HEAVY * 1000;
    // (Written one by one: it is asked for hundreds of suns a picture, and leaves nothing behind to be swept up.)
    out.state = 'unborn';
    out.end = end;
    out.weight = (book.mass[k] ?? 1000) / 1000;
    out.great = great;
    out.age = out.last = out.red = out.bare = out.old = out.light = out.dust = out.fresh = out.flash = out.puffs = out.gathers = out.clears = 0;
    out.size = out.reached = out.beat = 1;
    out.shell = -1;
    if (born < 0)
        return out;
    if (!(at >= born)) {
        // (In a galaxy already alight: before that there is only gas.)
        out.gathers = smooth(1 - (born - at) / exports.SUN_NOW.gathers) * smooth((at - book.from) / 2);
        return out;
    }
    out.old = smooth((f - born / book_1.STEPS) / exports.SUN_NOW.ages);
    out.light = smooth((at - born) / exports.SUN_NOW.rises);
    out.state = 'shining';
    const dies = book.dies[k];
    const life = dies - born;
    out.age = clamp((at - born) / life);
    out.clears = 1 - smooth((at - born) / Math.min(exports.SUN_NOW.clears, 0.25 * life));
    if (end === sun_fate_1.END.outlives)
        return out;
    const left = dies - at;
    const swells = (0, exports.swellsFor)(life, great);
    const giant = (0, exports.giantOf)(life, great);
    // (It reddens as far as it truly swells: one that lives a moment has no time for either.)
    const redden = (by) => smooth((by * 1.7 * Math.log(giant)) / Math.log(exports.SUN_NOW.giant));
    const stands = exports.SUN_NOW.shell * book_1.STEPS;
    if (left >= swells)
        return out;
    const on = clamp(1 - left / swells);
    out.last = on;
    const g = swollen(end, on);
    // What it has reached: its fullest till now, not how big it is.
    let most = along(SWELLS[end], on);
    const track = SWELLS[end];
    for (let n = 0; n < track.length; n += 1)
        if (track[n][0] <= on)
            most = Math.max(most, track[n][1]);
    out.reached = giant ** most;
    const p = PULSES[end];
    if (left > 0) {
        out.state = 'swelling';
        out.size = giant ** g;
        out.red = redden(g);
        if (p !== undefined && on > p.from) {
            const turn = ((on - p.from) / (1 - p.from)) * p.times;
            const beat = turn % 1;
            // (Drawn together it is hotter: a pulsing sun is brightest when it is small.)
            out.beat = 1 + (p.deep * 2.6) * smooth(beat / 0.55) * (1 - smooth((beat - 0.62) / 0.3));
            for (let n = 0; n < Math.floor(turn); n += 1)
                letGo(out, ((turn - n - 1) / p.times) * (1 - p.from) * swells + 0.5, stands, great ? 0.35 : 0.7, 0);
        }
        if (great && end !== sun_fate_1.END.bare)
            out.dust = smooth((on - 0.5) / 0.2) * (0.55 + 0.45 * Math.sin(on * 19));
        if (end === sun_fate_1.END.bare) {
            out.bare = smooth((on - exports.OUTBURST) / 0.1);
            out.red *= 1 - out.bare;
            letGo(out, (on - exports.OUTBURST) * swells, exports.SUN_NOW.blast * book_1.STEPS * 1.6, 1, 1);
        }
        if (end === sun_fate_1.END.dark)
            out.beat *= 1 - 0.75 * smooth((on - 0.9) / 0.1);
        return out;
    }
    const since = -left;
    const late = book.late[k];
    const blew = end === sun_fate_1.END.blast || end === sun_fate_1.END.bare ? dies : late < book_1.NEVER && at >= late ? late : -1;
    out.age = 1;
    if (blew >= 0) {
        const gone = at - blew;
        const run = gone / (exports.SUN_NOW.blast * book_1.STEPS);
        out.state = 'gone';
        out.size = 0;
        out.light = 0;
        out.shell = run < 1 ? run : -1;
        out.fresh = 1 - smooth(gone / exports.SUN_NOW.cools);
        out.flash = gone < exports.SUN_NOW.flash ? (1 - gone / exports.SUN_NOW.flash) ** 2 : 0;
        if (run < 1)
            letGo(out, gone - 0.7, exports.SUN_NOW.blast * book_1.STEPS, 1, 1); // (Its shell is seen as the flash lets it be.)
        return out;
    }
    if (end === sun_fate_1.END.dark) {
        // It sinks in, and there is only the outermost of it, adrift.
        const goes = clamp(since / exports.SUN_NOW.sheds);
        out.state = goes < 1 ? 'swelling' : 'gone';
        out.size = giant ** (0.8 * (1 - smooth(goes))) * (1 - goes);
        out.red = 1;
        out.beat = 0.25 * (1 - goes);
        out.light *= 1 - goes;
        out.shell = since < stands * 0.6 ? since / (stands * 0.6) : -1;
        letGo(out, since, stands * 0.6, 0.45, 0);
        return out;
    }
    const { size, light, cold, cools } = exports.SUN_NOW.ember;
    const bared = smooth(since / exports.SUN_NOW.sheds);
    const g1 = swollen(end, 1);
    out.state = 'ember';
    out.size = giant ** (g1 * (1 - bared)) * size ** bared;
    out.red = (1 - bared) * redden(g1);
    out.bare = bared;
    out.light *= cold + (light - cold) * Math.exp(-since / (cools * book_1.STEPS));
    out.shell = since < stands ? since / stands : -1;
    // Its light goes out through all it has let go of: the hotter it is laid bare, the farther. One that faded is cold before there is much to light.
    const lit = smooth((since - exports.SUN_NOW.sheds * 0.5) / exports.SUN_NOW.lights) * (end === sun_fate_1.END.fades ? 0.25 : 1);
    if (p !== undefined)
        for (let n = p.times - 1; n > 0; n -= 1)
            letGo(out, since + (1 - (p.times - n) / p.times) * (1 - p.from) * swells + 0.5, stands * 1.25, 0.5 * (1 - lit), lit * 0.5);
    letGo(out, since, stands, end === sun_fate_1.END.fades ? 0.4 : 1, lit);
    return out;
}
/** How much of its heat the oldest sun has lost (R3, `new-stars.ts`: an aged galaxy's suns are cooler). */
exports.AGE_COOL = 0.75;
/**
 * A sun's own colour goes by what it was truly born weighing, as its life does: ours a warm white, two of it white, five and up blue, less than ours gold to orange. (The heat it was dealt
 * goes by the sky's older masses, in which one like ours is among the heaviest, and so nearly blue.) Those under half a Sun keep their own differences, but none is whiter than ours.
 */
const bornAs = (weight, dealt) => {
    const small = 0.34 * dealt;
    return clamp(small + (0.32 + 0.32 * Math.log(Math.max(0.1, weight)) - small) * smooth((weight - 0.5) / 0.4));
};
/** The heat a sun is drawn at: its own, less by its years, gone to the reddest as it swells, and to the hottest where it is laid bare. `cools`: how much of it the oldest lose (AGE_COOL). */
const heatNow = (sun, dealt, cools) => {
    const own = bornAs(sun.weight, dealt) * (1 - sun.red) * (1 - cools * sun.old) * (1 - 0.72 * sun.clears);
    const bare = sun.state === 'ember' ? Math.min(1, sun.bare * (0.3 + 0.8 * sun.light)) : sun.bare;
    return own + (Math.max(own, bare) - own) * sun.bare;
};
exports.heatNow = heatNow;
/** SUNS LIVE AND DIE: off, and every sun is as it always was (`cyclical/suns-hookup.ts` gives a sky its book). */
exports.SUNS_LIVE = { on: true };
const LIVED = new WeakMap();
/** The last one asked for: a picture asks for the same sun several times on end. */
const asked = { lived: null, k: -1 };
/** Gives a sky its book and the moment it is read at. */
const livesIn = (state, book, f) => void LIVED.set(state, { book, f });
exports.livesIn = livesIn;
/** And takes it away again (another cycle, or a galaxy that never lights). */
const livesNoMore = (state) => void LIVED.delete(state);
exports.livesNoMore = livesNoMore;
const here = (0, exports.newSunNow)();
/** Sun `k` of a sky as it is now, or null: it has no book, or somebody's own hand put it out or destroyed it, and it is as it was. (One object, used again: read it before asking for another.) */
function sunHere(state, k) {
    if (!exports.SUNS_LIVE.on)
        return null;
    const lived = LIVED.get(state);
    if (lived === undefined || (state.sb.how[k] !== powers_1.WHOLE && state.agedDwarf[k] !== 1))
        return null;
    if (asked.lived === lived && asked.k === k)
        return here;
    // (One by one: written as a pair, the site's packer took them for never changing, and put null where the name stands.)
    asked.lived = lived;
    asked.k = k;
    return sunNow(lived.book, k, lived.f, here);
}
/** The book a sky's suns are read from, and its moment (what stands round the dead ones reads it too). */
const livedBy = (state) => (exports.SUNS_LIVE.on ? (LIVED.get(state) ?? null) : null);
exports.livedBy = livedBy;
/**
 * The heat to ask a sun's colour for (`draw-open.ts` `sunColour`), for whatever its light falls on or shines through: sun `k` as it is now; what it was dealt where there is no book.
 * `share`: a partner's weight against it, whose own colour it is then (its years are the same, its swelling is not). `sunColour` takes its whole galaxy's age off, so that is put back.
 */
function heatSeen(state, k, dealt, share = 0) {
    const sun = k < 0 ? null : sunHere(state, k);
    if (sun === null)
        return dealt;
    const own = share > 0 ? bornAs(sun.weight * share, dealt) * (1 - exports.AGE_COOL * sun.old) : (0, exports.heatNow)(sun, dealt, exports.AGE_COOL);
    return own / (1 - exports.AGE_COOL * (state.age ?? 0));
}
