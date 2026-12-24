"use strict";
/**
 * THE BOOK: every birth and death of a galaxy's suns, written down once, each with what caused it (Luke, 2026-12-22: "It should
 * be dictated by what's going on with the sun same as real life. All this stuff should be emergent and simulated").
 *
 * THE LAW: gas falls together and becomes suns. Suns are born in crowds with great ones among them, and their light pushes the gas
 * next door (a FRONT). A great sun ends in a BLAST, which pushes harder. Pushed gas makes the next suns; a small sun breathes off a
 * SHELL, which pushes nothing. NO OUTCOME IS A SETTING: how many blasts there are follows from how many heavy suns were born, and
 * nothing here may be tuned to get more of them. What is chosen is how far and how hard a push goes (`RULE`).
 *
 * How long a sun lives and how it ends follow from what happened to it (`sun-fate.ts`): how heavy it was born, what its gas was made of by then (every death before
 * it, near by most: `ASH`), its spin, its partner, what fell in, what passed. By weight, the Sun = 1:
 *   under about 0.5   small and red, still alight when the cycle ends
 *   0.5 to 8          swells red, breathes off a SHELL, leaves a white dwarf (only if its life is over before the galaxy's)
 *   over 8            a BLAST, about 7 in 1,000 born (https://arxiv.org/abs/1010.2452), soon after its birth; a few of the heaviest fall in DARK
 * And THE LATE KIND: a sun with a close partner. When the first has died its ember takes what the partner sheds as it swells; if that would
 * bring it to 1.4 Suns, the pair ends in a BLAST, long after its birth and wherever the gas has gone; if not, never (`LATE`).
 * Light setting off the next group: Elmegreen & Lada 1977 (https://ui.adsabs.harvard.edu/abs/1977ApJ...214..725E/abstract).
 * Suns setting off suns: Gerola & Seiden 1978 (https://ui.adsabs.harvard.edu/abs/1978ApJ...223..129G/abstract).
 *
 * THE DOOR: a chain magnifies tiny differences. With sums that differ in the thirteenth digit, as two browsers' can, 7 of 42
 * histories came out different. So places, gas, masses, lives and sums are made whole numbers as they come in, and after the door
 * there are only whole numbers: the same book for everyone.
 *
 * PURE: no clock, no random, no DOM, and it never writes what it is given. Nothing on the site calls it yet. It does not spend the
 * gas, and knows no meetings of galaxies and no hole in the middle: those come later.
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.EDGE = exports.NEVER = exports.emberOf = exports.LATE = exports.GREAT_CROWD = exports.ASH = exports.SHOWN = exports.HEAVY = exports.RULE = exports.STEPS = void 0;
exports.lateWait = lateWait;
exports.birthMass = birthMass;
exports.shownOf = shownOf;
exports.eatenOf = eatenOf;
exports.bookOf = bookOf;
exports.writing = writing;
exports.livesOf = livesOf;
exports.pairOf = pairOf;
const sun_fate_1 = require("./sun-fate");
/** Steps in a cycle: every moment in the book is a whole number of them (3 seconds each of a 60 minute cycle). */
exports.STEPS = 1200;
/**
 * Chosen, not measured: `reach` how far a push goes (the galaxy's own units) · `delay` steps from a birth till its light has pushed ·
 * `fade` a push loses one part in this many each step · `blast`, `light` how hard each pushes · `thick` the least gas (thousandths)
 * in which a birth is a crowd with great suns in it · `first` thousandths of the suns made in the first falling together · `lumpy`
 * how unevenly the gas is lumped · `cause` how much push a birth needs on it to be put down to its neighbour · `eaten` how long a
 * hot sun takes to eat its cloud, a share of the cycle (`nebula-deal.ts` STANDS.eaten).
 */
exports.RULE = { reach: 420, delay: 20, fade: 32, blast: 4000, light: 5000, thick: 120, first: 100, lumpy: 100, cause: 250, eaten: 0.11 };
/** Born with this much or more (the Sun = 1), it explodes. */
exports.HEAVY = sun_fate_1.LINES.heavy;
/**
 * THE ONE STRETCH: a great sun truly shines for a moment here, and nobody would see it before its blast. So it is shown longer: `long` for one that truly has `years`
 * (3.3 minutes of 60, for a sun of about 8), and the shorter a life truly is the shorter it is shown (by its fourth root: the heaviest under 2 minutes). Every other sun has
 * its true length, and how many blow up is the same.
 */
exports.SHOWN = { long: 0.055, years: 3.5e7, root: 0.25 };
/**
 * WHAT THE DEAD GIVE BACK, in hundred-thousandths of a gas's weight that is metal by then (our Sun's gas: 1,400): `all` spreads through the galaxy by the time it has made
 * its last sun; `blast`, `crowd` and `shell` fall on the gas within reach of one. `from`: from how much of it which of `METALS` a birth has.
 */
exports.ASH = { all: 1300, blast: 700, crowd: 420, shell: 40, from: [0, 20, 70, 200, 450, 800, 1250, 1850] };
/** Gas this thick (thousandths) at a birth makes a crowd with great suns in it, whose light makes the cloud glow; in less, down to `RULE.thick`, a small one that only pushes. */
exports.GREAT_CROWD = 500;
/**
 * THE LATE KIND: what an ember weighs (`ember`: so much of its birth mass, and so much more: https://arxiv.org/abs/0706.3894), the most it
 * can weigh, the least mass that dies at all, and how long the pair waits once both have swollen: from `soonest`, `span` times as long for the
 * widest, even in steps of ten as life's own waits are (40 million to 40 billion years, one over the age: https://arxiv.org/abs/1111.4492).
 */
exports.LATE = { ember: [0.109, 0.394], most: 1.4, least: 0.5, soonest: 0.0004, span: 1000 };
/** What a sun leaves when it dies in a SHELL (the Sun = 1). */
const emberOf = (mass) => exports.LATE.ember[0] * mass + exports.LATE.ember[1];
exports.emberOf = emberOf;
/** How long a pair waits, from its birth, in shares of the cycle beyond both suns' lives, or null: it never blows. `near`: 0 the closest pairs, 1 the widest. */
function lateWait(first, second, near) {
    if (first >= exports.HEAVY || first < exports.LATE.least || second < exports.LATE.least)
        return null;
    return (0, exports.emberOf)(first) + second - (0, exports.emberOf)(second) >= exports.LATE.most ? exports.LATE.soonest * exports.LATE.span ** Math.max(0, Math.min(1, near)) : null;
}
exports.NEVER = 2e9;
/** The measured mix of birth masses, 0.1 to 100: falling as m^-1.3 to half a Sun and as m^-2.3 above it (Kroupa 2001). `low` is the small ones' part of `all`. */
const MIX = (() => {
    const part = (a, b, p) => (b ** (1 - p) - a ** (1 - p)) / (1 - p);
    const low = part(0.1, 0.5, 1.3);
    return { low, all: low + 0.5 * part(0.5, 100, 2.3) };
})();
/**
 * The mass a sun was truly born with (the Sun = 1). OMEGA deals masses as `0.6 + 2.6 r^2`, so a sun's rank `r` (0 to 1) can be read
 * back; the same rank in the measured mix is its birth mass (0.1 to about 79: the rank stops at 0.9999). No sun is moved or changed.
 */
function birthMass(dealt) {
    const rank = dealt > 0.6 ? Math.min(0.9999, Math.sqrt((dealt - 0.6) / 2.6)) : 0;
    const want = rank * MIX.all;
    return want <= MIX.low ? (0.1 ** -0.3 - 0.3 * want) ** (-1 / 0.3) : (0.5 ** -1.3 - 2.6 * (want - MIX.low)) ** (-1 / 1.3);
}
/** A life of so many years as it is shown, in steps (at least one): its true length, but a great sun's (`SHOWN`). */
function shownOf(years, great, lives) {
    const share = years / 1e11;
    const own = lives === 'true' ? share : 0.4 * Math.sqrt(share / 0.1);
    return Math.min(1e6, Math.max(1, whole(own * exports.STEPS), great ? whole(exports.SHOWN.long * (years / exports.SHOWN.years) ** exports.SHOWN.root * exports.STEPS) : 0));
}
/** How long a hot sun takes to eat the cloud it was born in, in steps: the more gas and the cooler the sun, the longer (`nebula-deal.ts`). */
function eatenOf(gas, heat) {
    const hold = ((gas / 400) * 0.6) / (0.04 + 0.96 * heat ** 3);
    return whole(exports.RULE.eaten * Math.max(0.4, Math.min(1.8, hold)) * exports.STEPS) + 1;
}
/**
 * THE DOOR: what comes in becomes a whole number here (an odd one, NaN or endless, is 0). Its edge stands a hair off the half: some
 * suns' heights are exactly a half (236.5: 29 of 250,000 looked at), and a number on the edge itself falls either way on a tiny difference.
 */
exports.EDGE = 0.00123457;
const whole = (v) => (Number.isFinite(v) ? Math.round(v + exports.EDGE) : 0);
/** A number 0 to 1 for place `k`, the same everywhere: whole-number mixing only. */
function draw(k, salt) {
    let x = Math.imul(k + 1, 0x9e3779b1) ^ salt;
    x = Math.imul(x ^ (x >>> 15), 0x85ebca6b);
    x ^= x >>> 13;
    x = Math.imul(x, 0xc2b2ae35);
    x ^= x >>> 16;
    return (x >>> 0) / 4294967296;
}
/** The whole book at once. */
function bookOf(input) {
    const run = writing(input);
    let step = run.next();
    while (!step.done)
        step = run.next();
    return step.value;
}
/**
 * The same book a little at a time, as `great.ts` `searching` is: go on with `next()` as long as there is time. The same book whatever
 * the slices: all it is given is read before the first pause, and nothing is kept outside it.
 */
function* writing({ seed, suns, gas: gasAt, from, tau, until, lives = 'root', keeps = 1 }) {
    const n = suns.length;
    // ---- the door: everything read, made whole ----
    const x = new Int32Array(n);
    const y = new Int32Array(n);
    const z = new Int32Array(n);
    const gas = new Int32Array(n);
    const mass = new Int32Array(n);
    // Its life, for each kind of gas it may come to be born of: which it is, the chain says.
    const kinds = sun_fate_1.METALS.length;
    const lifeBy = new Int32Array(n * kinds);
    const massBy = new Int32Array(n * kinds);
    const yearsBy = new Float64Array(n * kinds);
    const endBy = new Uint8Array(n * kinds);
    const marksBy = new Uint8Array(n * kinds);
    const waitBy = new Int32Array(n * kinds).fill(exports.NEVER); // from its birth till the pair blows up
    // How ready its gas is to fall together: the more gas the readier, and gas is lumpy.
    const ready = new Float64Array(n);
    for (let k = 0; k < n; k += 1) {
        const s = suns[k];
        x[k] = whole(s.x);
        y[k] = whole(s.y);
        z[k] = whole(s.z);
        gas[k] = whole(gasAt(s) * 1000);
        const weight = birthMass(s.mass);
        mass[k] = whole(weight * 1000);
        const lump = exports.RULE.lumpy ** (draw(k, seed) + draw(k, seed + 7) + draw(k, seed + 13) - 1.5);
        ready[k] = whole((gas[k] + 80) * 1000 * lump + draw(k, seed + 29) * 900);
        const second = s.pair === undefined ? undefined : whole(weight * s.pair.share * 1000) / 1000;
        const near = s.pair === undefined ? undefined : whole(s.pair.near * 1000) / 1000;
        for (let m = 0; m < kinds; m += 1) {
            const at = k * kinds + m;
            const born = (0, sun_fate_1.lifeFrom)({ mass: mass[k] / 1000, second, near, spin: whole((s.spin ?? 0) * 1000) / 1000, gas: gas[k] / 1000, passes: whole((s.passes ?? 0) * 1e6) / 1e6 }, sun_fate_1.METALS[m]);
            lifeBy[at] = born.end === sun_fate_1.END.outlives ? 1e6 : shownOf(born.years, born.mass >= exports.HEAVY, lives);
            massBy[at] = whole(born.mass * 1000);
            yearsBy[at] = whole(born.years / 1000);
            endBy[at] = born.end;
            marksBy[at] = (born.merged ? 1 : 0) + (born.taken === 'partner' ? 2 : born.taken === 'passing' ? 4 : 0);
            if (second === undefined || near === undefined || born.merged)
                continue;
            const waits = lateWait(massBy[at] / 1000, second, near);
            if (waits !== null)
                waitBy[at] = Math.min(exports.NEVER, Math.max(lifeBy[at], shownOf((0, sun_fate_1.lifeFrom)({ mass: second, spin: 0, gas: 0, passes: 0 }, sun_fate_1.METALS[m]).years, false, lives)) + Math.max(1, whole(waits * exports.STEPS)));
        }
    }
    // The story's steps, inside the cycle; none for a galaxy that never lights. `made[i]`: how many suns it has made by step `first + i`,
    // as fast as it has gas to make them of (a tenth at once, the rest as the gas runs out; stars go as gas to the 1.5: one over tau / 1.5).
    const lit = Number.isNaN(from) ? Infinity : Math.max(0, from);
    const first = Math.ceil(lit * exports.STEPS - exports.EDGE);
    const last = Math.max(first, Math.floor(Math.min(1, until) * exports.STEPS + exports.EDGE)) || first;
    const made = [];
    let all = 0;
    for (let s = first; s < last; s += 1)
        made.push((all += whole(1e6 * Math.exp(-(s / exports.STEPS - lit) / Math.max(1e-6, tau) / 1.5))));
    for (let i = 0; i < made.length; i += 1)
        made[i] = all > 0 ? Math.floor((n * (exports.RULE.first * all + (1000 - exports.RULE.first) * made[i])) / (1000 * all)) : n;
    // ---- from here on, whole numbers only ----
    // Who is near whom: `next[starts[k]] .. next[starts[k + 1]]`, and what is left of a push there (out of `reach2`).
    const reach2 = exports.RULE.reach * exports.RULE.reach;
    const starts = new Int32Array(n + 1);
    const next = [];
    const left = [];
    for (let k = 0; k < n; k += 1) {
        for (let j = 0; j < n; j += 1) {
            const dx = x[k] - x[j];
            const dy = y[k] - y[j];
            const dz = z[k] - z[j];
            const d2 = dx * dx + dy * dy + dz * dz; // (not `** 2`: a power is the machine's own sum, and need not be whole)
            if (j === k || d2 >= reach2)
                continue;
            next.push(j);
            left.push(reach2 - d2);
        }
        starts[k + 1] = next.length;
        if (k % 32 === 31)
            yield;
    }
    const lines = [];
    const born = new Int32Array(n).fill(-1);
    const dies = new Int32Array(n).fill(exports.NEVER);
    const late = new Int32Array(n).fill(exports.NEVER);
    const end = new Uint8Array(n);
    const metal = new Uint8Array(n);
    const years = new Float64Array(n);
    const marks = new Uint8Array(n);
    const birth = new Int32Array(n).fill(-1); // the number of its birth's line
    const shell = new Int32Array(n).fill(-1); // and of its shell's
    const pushed = new Float64Array(n); // how hard its gas is pushed now (whole)
    const pusher = new Int32Array(n).fill(-1); // the line that pushed it last
    const write = (at, what, place, because, more = {}) => lines.push({ at, what, place, because, ...more }) - 1;
    const press = (k, how, line) => {
        for (let i = starts[k]; i < starts[k + 1]; i += 1) {
            pushed[next[i]] += Math.floor((how * left[i]) / reach2);
            pusher[next[i]] = line;
        }
    };
    // What the dead have given back to the gas at each place, over what all of it has by then.
    const ash = new Float64Array(n);
    const kept = whole(Math.max(0, Math.min(1, keeps)) * 1000);
    const dust = (k, how) => {
        const held = Math.floor((how * kept) / 1000);
        ash[k] += held;
        for (let i = starts[k]; i < starts[k + 1]; i += 1)
            ash[next[i]] += Math.floor((held * left[i]) / reach2);
    };
    let count = 0;
    for (let s = first; s < last; s += 1) {
        for (let k = 0; k < n; k += 1) {
            if (pushed[k] > 0)
                pushed[k] = Math.floor((pushed[k] * (exports.RULE.fade - 1)) / exports.RULE.fade);
            if (born[k] < 0)
                continue;
            // A sun here stands for the thousands born with it, great ones among them: in thick gas a birth pushes, the harder the more gas.
            if (born[k] + exports.RULE.delay === s && gas[k] >= exports.RULE.thick) {
                press(k, Math.floor((exports.RULE.light * gas[k]) / 1000), write(s, 'FRONT', k, birth[k]));
                // (The greatest born with it are dead by now.)
                dust(k, Math.floor((exports.ASH.crowd * gas[k]) / 1000));
            }
            if (late[k] === s) {
                press(k, exports.RULE.blast, write(s, 'BLAST', k, shell[k], { late: true }));
                dust(k, exports.ASH.blast);
            }
            if (dies[k] !== s)
                continue;
            if (end[k] === sun_fate_1.END.dark)
                write(s, 'DARK', k, birth[k]);
            else if (mass[k] >= exports.HEAVY * 1000) {
                press(k, exports.RULE.blast, write(s, 'BLAST', k, birth[k]));
                dust(k, exports.ASH.blast);
            }
            else {
                shell[k] = write(s, 'SHELL', k, birth[k]);
                dust(k, exports.ASH.shell);
            }
        }
        // As many suns as there is gas for by now, wherever the gas is readiest and most pushed (the first of two alike).
        for (; count < made[s - first]; count += 1) {
            let best = -1;
            let most = -1;
            for (let k = 0; k < n; k += 1) {
                if (born[k] >= 0)
                    continue;
                const q = ready[k] * (1000 + pushed[k]); // at most about 2e15: still a whole number
                if (q > most) {
                    most = q;
                    best = k;
                }
            }
            born[best] = s;
            const has = ash[best] + Math.floor((Math.floor((exports.ASH.all * kept) / 1000) * count) / n);
            let m = 0;
            while (m < kinds - 1 && has >= exports.ASH.from[m + 1])
                m += 1;
            const at = best * kinds + m;
            [metal[best], mass[best], end[best], years[best], marks[best]] = [m, massBy[at], endBy[at], yearsBy[at], marksBy[at]];
            dies[best] = s + lifeBy[at];
            if (waitBy[at] < exports.NEVER)
                late[best] = s + waitBy[at];
            birth[best] = write(s, 'BORN', best, pushed[best] > exports.RULE.cause ? pusher[best] : -1, { crowd: gas[best] });
        }
        yield;
    }
    return { lines, from: first, until: last, born, dies, mass, gas, late, end, metal, years, marks };
}
/** The book as `Lives`: one life a place (none where no sun was born). A death past the book's end but inside the cycle is told all the same. */
function livesOf(book) {
    const all = Array.from(book.born, (b, k) => (b < 0 ? [] : [{ born: b / exports.STEPS, dies: book.dies[k] < exports.STEPS ? book.dies[k] / exports.STEPS : Infinity }]));
    const last = book.born.reduce((most, b) => Math.max(most, b), book.from);
    return { from: book.from / exports.STEPS, to: last / exports.STEPS, of: (k) => all[k] ?? [], crowd: (k) => (book.gas[k] ?? 0) / 1000, end: (k) => book.end[k] ?? 0 };
}
/** A sun's close partner as the book reads it, from the galaxy's deal (`variety.ts`: a close pair goes 1.3 to 2.2 times the two suns' radii apart). */
function pairOf(sun) {
    const close = sun.companions?.find((c) => c.role === 'close' && c.shows === undefined);
    return close === undefined ? undefined : { share: close.mass / sun.mass, near: Math.max(0, Math.min(1, (close.apart / (sun.radius + close.radius) - 1.3) / 0.9)) };
}
