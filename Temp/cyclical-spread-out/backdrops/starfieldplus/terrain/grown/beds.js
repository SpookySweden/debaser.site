"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.bedsIn = bedsIn;
exports.heldIn = heldIn;
exports.bankIn = bankIn;
const noise_1 = require("../noise");
const ball_1 = require("./ball");
const coarse_1 = require("./coarse");
const rough_1 = require("./rough");
/** Rivers with this much water (samples of the coarser land, full rain) keep their bed, at each fineness; how far under the ground beside it (heights a sample of the finest grid). */
const LEAST = [0, 1, 4];
/** Smaller water than that is let in at the rim, down to this, but has no bed: many trickles make a river. */
const TRICKLE = 0.6;
const DIP = 0.003;
/** A greater river's bed lies deeper, up to so many times: where two run side by side, the lesser goes to the greater. */
const DEEPEST = 5;
/** From this much water its banks stand over it by `DIP` at the least, so far to either side (our samples). */
const BANKED = 20;
const BANK = 3;
/** How far it bends aside, and over what length (samples of the coarser land). */
const ASIDE = 0.55;
const LONG = 5;
const Q = new Float64Array(3);
/** A point of a river's course in our samples, and its bed's height. */
const AT = new Float64Array(3);
const onOurs = (p, x, y, z, h) => {
    (0, ball_1.onFace)(p.f, x, y, z);
    AT[0] = ((ball_1.ON[0] - p.a0) / p.side) * ball_1.CORE + ball_1.PAD;
    AT[1] = ((ball_1.ON[1] - p.b0) / p.side) * ball_1.CORE + ball_1.PAD;
    AT[2] = h;
};
/** The course eased at one of its places: half of it, a third or so of the next, the rest the one after; and a bend. Its mouth stays where it is. */
function eased(p, w, land, c) {
    land.at(c, Q);
    if (land.sea(c))
        return onOurs(p, Q[0], Q[1], Q[2], 0);
    const d = land.down(c);
    const next = d < 0 ? c : d;
    const e = land.down(next);
    let x = Q[0] * 0.5;
    let y = Q[1] * 0.5;
    let z = Q[2] * 0.5;
    land.at(next, Q);
    x += Q[0] * 0.35;
    y += Q[1] * 0.35;
    z += Q[2] * 0.35;
    land.at(e < 0 ? next : e, Q);
    x += Q[0] * 0.15;
    y += Q[1] * 0.15;
    z += Q[2] * 0.15;
    const s = (0, coarse_1.sizeBefore)(p);
    const wave = 1 / (s * LONG);
    const [a, b, g] = [x * wave, y * wave, z * wave];
    x += ASIDE * s * (0, noise_1.snoise)(w.warpNoise, a, b, g);
    y += ASIDE * s * (0, noise_1.snoise)(w.contNoise, a, b, g);
    z += ASIDE * s * (0, noise_1.snoise)(w.ridgeNoise, a, b, g);
    onOurs(p, x, y, z, Math.max(0, land.h(next)));
}
const innerOf = (x, y) => Math.min(x, y, ball_1.GROWS - 1 - x, ball_1.GROWS - 1 - y);
/** The beds laid in the ground, the greater ones between banks `dip0` high at the least. */
function laid(g, beds, dip0) {
    // A river of some size keeps to its bed on low ground too: no hole beside it lies lower. Then the beds themselves, through whatever bank another was given.
    for (let k = 0; k < beds.length; k += 4) {
        if (beds[k + 2] === 0)
            continue;
        const x = beds[k] % ball_1.GROWS;
        const y = Math.floor(beds[k] / ball_1.GROWS);
        const bank = beds[k + 1] + dip0;
        for (let b = Math.max(0, y - BANK); b <= Math.min(ball_1.GROWS - 1, y + BANK); b += 1)
            for (let a = Math.max(0, x - BANK); a <= Math.min(ball_1.GROWS - 1, x + BANK); a += 1)
                if (g[b * ball_1.GROWS + a] > 0 && g[b * ball_1.GROWS + a] < bank)
                    g[b * ball_1.GROWS + a] = bank;
    }
    for (let k = 0; k < beds.length; k += 4)
        if (g[beds[k]] > beds[k + 1])
            g[beds[k]] = beds[k + 1];
}
/** The coarser rivers' beds drawn into `g`, where each comes in over the rim told to `rim`, and given back: each bed's samples and how high the coarser land has them (`heldIn`). `middle` the piece's own middle on the ball, `dx` as rain has it. */
function bedsIn(g, p, w, land, dx, middle, rim) {
    const s = (0, coarse_1.sizeBefore)(p);
    const reach = p.side * 1.3;
    const least = LEAST[p.l] * s * s;
    const beds = [];
    const dip0 = DIP * dx;
    land.each(TRICKLE * s * s, (c, own) => {
        land.at(c, Q);
        const ex = Q[0] - middle[0];
        const ey = Q[1] - middle[1];
        const ez = Q[2] - middle[2];
        if (ex * ex + ey * ey + ez * ez > reach * reach)
            return;
        const to = land.down(c);
        if (to < 0)
            return;
        if (land.water(c) < least) {
            if (!own)
                return;
            onOurs(p, Q[0], Q[1], Q[2], 0);
            if (innerOf(AT[0], AT[1]) >= 1)
                return;
            land.at(to, Q);
            onOurs(p, Q[0], Q[1], Q[2], 0);
            const x = Math.floor(AT[0] + 0.5);
            const y = Math.floor(AT[1] + 0.5);
            if (innerOf(x, y) >= 1)
                rim.in(c, y * ball_1.GROWS + x, false);
            return;
        }
        eased(p, w, land, c);
        const [x0, y0, h0] = AT;
        eased(p, w, land, to);
        const [x1, y1, h1] = AT;
        const steps = Math.max(1, Math.floor(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)) * 2 + 1));
        const dip = dip0 * Math.min(DEEPEST, Math.sqrt(land.water(c) / least));
        const big = land.water(c) >= BANKED * s * s;
        let was = -1;
        for (let k = 0; k <= steps; k += 1) {
            const t = k / steps;
            const x = Math.floor(x0 + (x1 - x0) * t + 0.5);
            const y = Math.floor(y0 + (y1 - y0) * t + 0.5);
            const inner = innerOf(x, y);
            if (inner >= 0) {
                const i = y * ball_1.GROWS + x;
                // (Under the ground by `dip`, less where the land is low: it runs down all the way and never under the sea.)
                const h = h0 + (h1 - h0) * t;
                const bed = Math.max(rough_1.DRY, h <= 0 ? 0 : (h * h) / (h + dip));
                beds.push(i, bed, big ? 1 : 0, Math.max(rough_1.DRY, h));
                if (inner === 0 && own)
                    rim.on(c, i);
                if (inner === 0 && was >= 1)
                    rim.leaves(i);
                // (The coarser land's water at `c` is all that comes down this stretch: it comes in where the stretch does.)
                if (own && was < 1 && inner >= 1 && k > 0)
                    rim.in(c, i, true);
            }
            was = inner;
        }
    });
    laid(g, beds, dip0);
    return beds;
}
/** `great`: the greater rivers' only. After each round of rain: soil that crept into an old bed is carried off again, so that no river stands higher than the coarser land had it, and none is turned aside. */
function heldIn(g, beds, great = false) {
    for (let k = 0; k < beds.length; k += 4)
        if ((!great || beds[k + 2] === 1) && g[beds[k]] > beds[k + 3])
            g[beds[k]] = beds[k + 3];
}
/** How far an old bed's own valley reaches (samples as wide as at a face's middle) and how its sides rise, at each fineness (heights such a sample, steeper the farther off, without end at its rim: so it has no edge). */
const VALE = 8;
const VALE_RISE = [0, 0.018, 0.009];
/** On a range so many times steeper: a narrow peak beside a river is not planed away. */
const STEEPER = 3;
/** The ground beside an old bed opened into a valley before any rain: it is fixed to the place, so a neighbour has the very same. (By the true way over the ball, not by samples: over a cube's edge the neighbour's lie askew to ours and are of another width.) */
function bankIn(g, beds, p, dx, range, fall) {
    const rise = VALE_RISE[p.l];
    let last = -1;
    for (let k = 0; k < beds.length; k += 4) {
        if (beds[k] === last)
            continue;
        const before = last < 0 ? beds[k] : last;
        last = beds[k];
        const x = last % ball_1.GROWS;
        const y = (last - x) / ball_1.GROWS;
        // (A bed that falls fast has sides that climb with it.)
        const near = Math.abs(x - (before % ball_1.GROWS)) <= 1 && Math.abs(y - Math.floor(before / ball_1.GROWS)) <= 1;
        const climb = near && k >= 4 ? Math.abs(beds[k - 3] - beds[k + 1]) : 0;
        const u = p.a0 + ((x - ball_1.PAD) / ball_1.CORE) * p.side;
        const v = p.b0 + ((y - ball_1.PAD) / ball_1.CORE) * p.side;
        const m = 1 + u * u + v * v;
        const [xx, yy, xy] = [(1 + v * v) / (m * m), (1 + u * u) / (m * m), (-2 * u * v) / (m * m)];
        const ra = Math.ceil(VALE * Math.sqrt(m * (1 + u * u)));
        const rb = Math.ceil(VALE * Math.sqrt(m * (1 + v * v)));
        for (let b = Math.max(0, y - rb); b <= Math.min(ball_1.GROWS - 1, y + rb); b += 1) {
            for (let a = Math.max(0, x - ra); a <= Math.min(ball_1.GROWS - 1, x + ra); a += 1) {
                const j = b * ball_1.GROWS + a;
                const [da, db] = [a - x, b - y];
                const d2 = xx * da * da + yy * db * db + xy * da * db;
                if (g[j] <= beds[k + 1] || d2 >= VALE * VALE)
                    continue;
                const d = Math.sqrt(d2);
                const wall = range[j] * fall[j];
                const most = beds[k + 1] + (climb > wall ? climb : wall) * d + (rise * (1 + STEEPER * range[j]) * (0.6 * d + d2 / 6)) / (1 - d2 / (VALE * VALE));
                if (g[j] > most)
                    g[j] = most;
            }
        }
    }
    // (One river's valley may have reached into another's bank.)
    laid(g, beds, DIP * dx);
}
