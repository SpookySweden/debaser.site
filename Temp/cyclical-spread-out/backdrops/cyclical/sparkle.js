"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.prickAt = exports.newPoints = exports.SPARKLE_ROOM = exports.SPARKLE = void 0;
exports.sparkleOf = sparkleOf;
exports.sparkling = sparkling;
exports.greatAt = greatAt;
exports.sparkleAt = sparkleAt;
const book_1 = require("./book");
const sun_fate_1 = require("./sun-fate");
exports.SPARKLE = {
    /** A crowd in the thickest gas has so many great suns to show, one in the least that makes a crowd (`RULE.thick`) one or none; each stands for a few. */
    most: 14,
    /** The greatest a crowd can have, by its gas: from, and as much more. */
    greatest: [11, 85],
    /** They are born over so many steps, the smaller mostly first. */
    over: 16,
    /** How far from their middle they lie (the galaxy's units), from and to by the gas, and how flat. */
    wide: [26, 78],
    flat: 0.45,
    /** How many suns one of the list stands for, and how many in a thousand of those blow up late (`book.ts` LATE: 40 million to 40 thousand million years, one over their age). */
    standsFor: 300,
    late: 1.1 / 1000,
    /** How far such a one has wandered from where it was born. */
    wanders: 260,
    /** How long a prick is seen and its afterglow after it (ms at time's own pace), and that no more than one begins in this long. */
    prick: 650,
    glow: 2600,
    seat: 340,
    /** It comes up over so many steps, and swells for this last part of its life. */
    rises: 1.6,
    swells: 0.4,
    /**
     * THE SMALL ONES BORN WITH THEM: far the most of a crowd, too faint to tell apart from outside but for their number. So many of them are shown, in the least crowd and more in the thickest gas; packed toward
     * the middle of where they were born; they stay after the great ones have gone, drifting apart, for so many steps, till they are lost among the rest.
     */
    small: { few: 7, more: 66, stays: [80, 170], light: [0.3, 0.72], drifts: 1.1 },
};
const clamp = (t) => (t <= 0 ? 0 : t >= 1 ? 1 : t);
const smooth = (t) => clamp(t) * clamp(t) * (3 - 2 * clamp(t));
const whole = (v) => Math.round(v + book_1.EDGE);
/** A number 0 to 1 from whole ones: the same everywhere. */
function luck(seed, a, b, salt) {
    let h = Math.imul((seed ^ Math.imul(a, 0x9e3779b1)) >>> 0, 0x5bd1e995) ^ Math.imul(b + 1, 0x85ebca6b) ^ Math.imul(salt + 1, 0x27d4eb2f);
    h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d);
    h = Math.imul(h ^ (h >>> 12), 0x297a2d39);
    h = Math.imul(h ^ (h >>> 15), 0x9e3779b1);
    return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
/** The birth mass of a great sun by its rank among them, up to `top`: falling as m^-2.3, as all are (`book.ts` MIX). */
const greatMass = (rank, top) => (book_1.HEAVY ** -1.3 - rank * (book_1.HEAVY ** -1.3 - top ** -1.3)) ** (-1 / 1.3);
/** Every great sun of a galaxy, all at once. */
function sparkleOf(input) {
    const run = sparkling(input);
    let step = run.next();
    while (!step.done)
        step = run.next();
    return step.value;
}
/** The same, a little at a time (`next()` as long as there is time). */
function* sparkling({ seed, cycle, book, suns }) {
    const own = (seed ^ Math.imul(cycle + 1, 0x51ed270b)) >>> 0;
    const all = [];
    const small = [];
    for (let k = 0; k < book.born.length; k += 1) {
        if (book.born[k] < 0)
            continue;
        const s = suns[k];
        const gas = book.gas[k] / 1000;
        const metals = sun_fate_1.METALS[book.metal[k]];
        const wide = exports.SPARKLE.wide[0] + (exports.SPARKLE.wide[1] - exports.SPARKLE.wide[0]) * Math.sqrt(clamp(gas));
        // (Its heaps: two to four, no two groups alike; each great one lies in one of them.)
        const heaps = 2 + Math.floor(3 * luck(own, k, 0, 1));
        const at = (j) => {
            const heap = Math.floor(heaps * luck(own, k, j, 2) ** 1.6);
            const [ha, hr] = [6.283 * luck(own, k, heap, 3), wide * Math.sqrt(luck(own, k, heap, 4))];
            const [a, r] = [6.283 * luck(own, k, j, 5), wide * 0.42 * luck(own, k, j, 6) ** 1.5];
            return [s.x + hr * Math.cos(ha) + r * Math.cos(a), s.y + exports.SPARKLE.flat * wide * (luck(own, k, j, 7) - 0.5), s.z + hr * Math.sin(ha) + r * Math.sin(a)];
        };
        const rich = gas < book_1.RULE.thick / 1000 ? 0 : 0.6 + exports.SPARKLE.most * ((gas - book_1.RULE.thick / 1000) / (1 - book_1.RULE.thick / 1000)) ** 0.8;
        const count = Math.floor(rich + luck(own, k, 0, 8));
        const top = exports.SPARKLE.greatest[0] + exports.SPARKLE.greatest[1] * clamp(gas);
        for (let j = 0; j < count; j += 1) {
            const mass = whole(1000 * greatMass((j + luck(own, k, j, 9)) / count, top)) / 1000;
            const life = (0, sun_fate_1.lifeFrom)({ mass, spin: luck(own, k, j, 10), gas: 0, passes: 0 }, metals);
            const [x, y, z] = at(j);
            // (The least of them light first: the greatest take their gas away from the rest.)
            const born = book.born[k] + exports.SPARKLE.over * (0.25 * luck(own, k, j, 11) + 0.75 * clamp((mass - book_1.HEAVY) / 30) * luck(own, k, j, 12));
            const heat = clamp(0.72 + 0.28 * ((Math.log(mass / book_1.HEAVY) / Math.log(60 / book_1.HEAVY)) ** 0.8));
            all.push({ x, y, z, born, dies: born + (0, book_1.shownOf)(life.years, true, 'true'), mass, heat, size: clamp(Math.log(mass / book_1.HEAVY) / Math.log(80 / book_1.HEAVY)), end: life.end, late: false, of: k });
        }
        const crowd = gas < book_1.RULE.thick / 1000 ? 0 : Math.round(exports.SPARKLE.small.few + exports.SPARKLE.small.more * ((gas - book_1.RULE.thick / 1000) / (1 - book_1.RULE.thick / 1000)) ** 1.1);
        for (let j = 0; j < crowd; j += 1) {
            const a = 6.283 * luck(own, k, j, 21);
            const r = 1.05 * wide * luck(own, k, j, 22) ** 2.4;
            const faint = luck(own, k, j, 23);
            small.push({ x: s.x, y: s.y, z: s.z, dx: r * Math.cos(a), dy: exports.SPARKLE.flat * r * (2 * luck(own, k, j, 24) - 1), dz: r * Math.sin(a), born: book.born[k] + exports.SPARKLE.over * luck(own, k, j, 25), stays: exports.SPARKLE.small.stays[0] + (exports.SPARKLE.small.stays[1] - exports.SPARKLE.small.stays[0]) * luck(own, k, j, 26), heat: 0.1 + 0.55 * faint ** 1.5, light: exports.SPARKLE.small.light[0] + (exports.SPARKLE.small.light[1] - exports.SPARKLE.small.light[0]) * faint ** 2, of: k });
        }
        // And of the hundreds, now and then a pair whose ember will be fed too much.
        if (luck(own, k, 1, 13) < exports.SPARKLE.standsFor * exports.SPARKLE.late) {
            const waits = book_1.LATE.soonest * book_1.LATE.span ** luck(own, k, 2, 14) * book_1.STEPS;
            const [a, r] = [6.283 * luck(own, k, 3, 15), exports.SPARKLE.wanders * Math.sqrt(luck(own, k, 4, 16))];
            const born = book.born[k];
            all.push({ x: s.x + r * Math.cos(a), y: s.y + 0.3 * r * (2 * luck(own, k, 5, 17) - 1), z: s.z + r * Math.sin(a), born, dies: born + waits, mass: 1.4, heat: 1, size: 0.7, end: sun_fate_1.END.blast, late: true, of: k });
        }
        if (k % 32 === 31)
            yield;
    }
    all.sort((a, b) => a.born - b.born || a.of - b.of || a.mass - b.mass);
    const ends = all.map((g, k) => ({ at: g.dies, k })).filter(({ k }) => all[k].end !== sun_fate_1.END.dark).sort((a, b) => a.at - b.at || a.k - b.k);
    small.sort((a, b) => a.born - b.born || a.of - b.of || a.light - b.light);
    return { all, small, ends };
}
const spot = { x: 0, y: 0, z: 0 };
/** Room for all there can be at once. */
exports.SPARKLE_ROOM = 6000;
const newPoints = () => ({ n: 0, x: new Float32Array(exports.SPARKLE_ROOM), y: new Float32Array(exports.SPARKLE_ROOM), z: new Float32Array(exports.SPARKLE_ROOM), light: new Float32Array(exports.SPARKLE_ROOM), size: new Float32Array(exports.SPARKLE_ROOM), heat: new Float32Array(exports.SPARKLE_ROOM), white: new Float32Array(exports.SPARKLE_ROOM) });
exports.newPoints = newPoints;
/** How one looks at `step` (a share of a step counts): how much light, how hot; none (light 0) before it and after. */
function greatAt(g, step) {
    if (g.late || step <= g.born || step >= g.dies)
        return { light: 0, heat: g.heat, size: g.size };
    const life = g.dies - g.born;
    const swells = smooth((step - (g.dies - exports.SPARKLE.swells * life)) / (0.5 * exports.SPARKLE.swells * life));
    // (One its own light bares is blue again at the end; one that falls in goes down into the red and out.)
    const bared = g.end === sun_fate_1.END.bare ? smooth((step - (g.dies - 0.2 * life)) / (0.06 * life)) : 0;
    const sinks = g.end === sun_fate_1.END.dark ? 1 - 0.85 * smooth((step - (g.dies - 0.14 * life)) / (0.14 * life)) : 1;
    const red = swells * (1 - bared);
    return { light: smooth((step - g.born) / exports.SPARKLE.rises) * (0.62 + 0.38 * g.size) * sinks, heat: g.heat * (1 - red) + 0.04 * red, size: Math.min(1, g.size + 0.18 * red) };
}
/** How bright a prick is, `t` (0 to 1) of the way through: up at once, and down softly. */
const prickAt = (t) => (t < 0 || t >= 1 ? 0 : smooth(t / 0.14) * (1 - smooth((t - 0.3) / 0.7)));
exports.prickAt = prickAt;
/**
 * The points there are when the cycle (`minutes` long) is `f` (0 to 1) of the way through, into `out`. `pace`: how many times as fast as its own
 * pace time runs (1: everyone's); `still`: motion off (no pricks).
 */
function sparkleAt(s, f, minutes, pace, still, out) {
    out.n = 0;
    if (!(f >= 0) || f >= 1 || !(minutes > 0))
        return out;
    const step = f * book_1.STEPS;
    const put = (g, light, size, heat, white) => {
        if (light <= 0.02 || out.n >= exports.SPARKLE_ROOM)
            return;
        const i = out.n;
        out.x[i] = g.x;
        out.y[i] = g.y;
        out.z[i] = g.z;
        out.light[i] = light;
        out.size[i] = size;
        out.heat[i] = heat;
        out.white[i] = white;
        out.n = i + 1;
    };
    // (`size` under nought: one of the small ones, a dot and no more.)
    for (const g of s.small) {
        if (g.born > step)
            break;
        const on = (step - g.born) / g.stays;
        if (on >= 1)
            continue;
        const apart = 1 + exports.SPARKLE.small.drifts * on * on;
        spot.x = g.x + g.dx * apart;
        spot.y = g.y + g.dy * apart;
        spot.z = g.z + g.dz * apart;
        put(spot, g.light * smooth((step - g.born) / (2 * exports.SPARKLE.rises)) * (1 - smooth((on - 0.55) / 0.45)), -1, g.heat, 0);
    }
    for (const g of s.all) {
        if (g.born > step)
            break;
        const now = greatAt(g, step);
        put(g, now.light, now.size, now.heat, 0);
    }
    if (still)
        return out;
    // The pricks. A step is `stepMs` long at time's own pace; run faster, each is seen as long and fewer of them are, by doublings, so nothing ever flickers.
    const stepMs = (minutes * 60000) / book_1.STEPS;
    const long = 2 ** Math.ceil(Math.log2(Math.max(1, Math.abs(pace) || 1)) - 0.25);
    const [prick, glow, seat] = [(exports.SPARKLE.prick * long) / stepMs, (exports.SPARKLE.glow * long) / stepMs, (exports.SPARKLE.seat * long) / stepMs];
    let low = 0;
    let high = s.ends.length;
    while (low < high) {
        const mid = (low + high) >> 1;
        if (s.ends[mid].at < step - glow - seat)
            low = mid + 1;
        else
            high = mid;
    }
    let taken = Number.NEGATIVE_INFINITY;
    for (let n = low; n < s.ends.length && s.ends[n].at <= step; n += 1) {
        const { at, k } = s.ends[n];
        // (One to a seat, the first: the rest of them just go out.)
        const mine = Math.floor(at / seat);
        if (mine === taken)
            continue;
        taken = mine;
        const g = s.all[k];
        put(g, 0.55 * smooth((step - at) / (0.3 * prick)) * (1 - smooth((step - at) / glow)), g.late ? 0.15 : 0.3, 0.3, 0);
        put(g, (0, exports.prickAt)((step - at) / prick), g.late ? 0.6 : 0.85, 1, 1);
    }
    return out;
}
