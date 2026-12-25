"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.makeLines = exports.REACH = void 0;
exports.linesOf = linesOf;
const noise_1 = require("../noise");
const grid_1 = require("./grid");
/** How far outside a river its field still knows of it (samples). */
exports.REACH = 15;
/** The water, over what a river needs to be drawn, from which it is a great one. */
const GREAT = 8;
/** A river's half width by its water, and how far its bends go (samples) at what length. */
const WIDTH = 0.75;
const BEND = 2.2;
const BEND_LONG = 21;
/** The line is the mean of this many samples to either side, and every third of them. */
const EASE = 4;
const THIN = 3;
const SHORTEST = 10;
const BANK = 2;
function lay(field, broad, n, x0, y0, w0, x1, y1, w1) {
    const lx = x1 - x0;
    const ly = y1 - y0;
    const ll = lx * lx + ly * ly || 1e-9;
    const R = Math.max(w0, w1) + exports.REACH;
    const a0 = Math.max(0, Math.floor(Math.min(x0, x1) - R));
    const a1 = Math.min(n - 1, Math.ceil(Math.max(x0, x1) + R));
    const b0 = Math.max(0, Math.floor(Math.min(y0, y1) - R));
    const b1 = Math.min(n - 1, Math.ceil(Math.max(y0, y1) + R));
    for (let y = b0; y <= b1; y += 1) {
        for (let x = a0; x <= a1; x += 1) {
            const t = (0, grid_1.clamp)(((x - x0) * lx + (y - y0) * ly) / ll, 0, 1);
            const ex = x - x0 - lx * t;
            const ey = y - y0 - ly * t;
            const v = w0 + (w1 - w0) * t - Math.sqrt(ex * ex + ey * ey);
            const i = y * n + x;
            if (v > field[i]) {
                field[i] = v;
                if (broad !== null)
                    broad[i] = w0 + (w1 - w0) * t;
            }
        }
    }
}
const makeLines = (cells) => ({ all: new Float32Array(cells), broad: new Float32Array(cells), great: new Float32Array(cells), fed: new Uint8Array(cells), used: new Uint8Array(cells), long: new Int32Array(cells) });
exports.makeLines = makeLines;
const inner = (x, y, n) => Math.min(x, y, n - 1 - x, n - 1 - y);
/** `margin` how much of the piece it has no say in at all. Every river with more than `least` of water, from its spring to where it joins or ends; `most` the widest half width; `at` each sample's place on the ball, `s` a sample's size there. `course`: where each stretch of a line is told: from (x, y) and the sample whose water that is, to the next. */
function linesOf(L, w, way, h, least, most, at, s, margin, course = null) {
    const { n, rec, order, area, count } = way;
    const { all, broad, great, fed, used, long } = L;
    all.fill(-exports.REACH);
    great.fill(-exports.REACH);
    broad.fill(0);
    fed.fill(0);
    used.fill(0);
    const springs = [];
    for (let k = 0; k < count; k += 1) {
        const i = order[k];
        long[i] = rec[i] < 0 ? 0 : long[rec[i]] + 1;
        if (rec[i] >= 0 && area[i] >= least)
            fed[rec[i]] = 1;
    }
    for (let k = 0; k < count; k += 1) {
        const i = order[k];
        if (area[i] >= least && fed[i] === 0 && h[i] > 0)
            springs.push(i);
    }
    // (The longest first, so that a small one ends on a great one and not the other way.)
    springs.sort((a, b) => long[b] - long[a] || a - b);
    const wave = 1 / (s * BEND_LONG);
    for (const spring of springs) {
        const run = [];
        let over = 0;
        for (let i = spring;; i = rec[i]) {
            run.push(i);
            if (used[i] === 1) {
                over += 1;
                if (over > 7)
                    break;
            }
            used[i] = 1;
            if (rec[i] < 0)
                break;
        }
        // (A river that keeps to where this piece has no say is the neighbour's to draw, or nobody's: drawn here it would stand in the neighbour's land with no beginning and no end.)
        // (Nor a brook that rises hard by the bank of a greater river and runs in it: all there would be to see of it is a speck beside the water.)
        // (`comes`: over the rim, a river already: no spring.)
        let seen = 0;
        for (const i of run)
            if (all[i] < -BANK)
                seen += 1;
        const comes = inner(spring % n, Math.floor(spring / n), n) < 3;
        if (run.length < SHORTEST || (!comes && seen < SHORTEST) || !run.some((i) => inner(i % n, Math.floor(i / n), n) >= margin)) {
            for (let m = 0; m < run.length - over; m += 1)
                used[run[m]] = 0;
            continue;
        }
        // (One hardly long enough is hardly there: its neighbour may find it too short, and a stub would stand at the joint.)
        const there = comes ? 1 : (0, grid_1.smooth)(SHORTEST, SHORTEST * 2.2, seen);
        const end = run.length - 1;
        let px = 0;
        let py = 0;
        let pw = 0;
        let from = spring;
        let first = true;
        for (let m = 0;; m = Math.min(end, m + THIN)) {
            // (No jump in width where another joins.)
            const r = Math.min(EASE, m, end - m);
            let x = 0;
            let y = 0;
            let wide = 0;
            for (let q = m - r; q <= m + r; q += 1) {
                const i = run[q];
                const root = Math.sqrt(Math.sqrt(area[i] / least));
                x += i % n;
                y += Math.floor(i / n);
                wide += Math.min(most, WIDTH * root * Math.sqrt(root));
            }
            const k = 1 / (2 * r + 1);
            x *= k;
            y *= k;
            wide *= k;
            // (Where it runs into another it bends as that one does: else it ended beside the water.)
            const e = (0, grid_1.smooth)(0, 14, over > 7 ? m : Math.min(m, end - m)) * BEND;
            const c = run[m] * 3;
            if (e > 0) {
                x += e * (0, noise_1.snoise)(w.warpNoise, at[c] * wave, at[c + 1] * wave, at[c + 2] * wave);
                y += e * (0, noise_1.snoise)(w.contNoise, at[c] * wave, at[c + 1] * wave, at[c + 2] * wave);
            }
            // (A spring is a point: the line grows out of nothing, it does not begin with a square end.)
            if (m < 12 && !comes)
                wide = -3 + (wide + 3) * ((m + 1) / 12);
            if (there < 1)
                wide = -3 + (wide + 3) * there;
            if (!first) {
                course?.push(px, py, from, x, y, run[m]);
                lay(all, broad, n, px, py, pw, x, y, wide);
                if (area[run[m]] >= least * GREAT)
                    lay(great, null, n, px, py, pw, x, y, wide);
            }
            first = false;
            px = x;
            py = y;
            pw = wide;
            from = run[m];
            if (m === end)
                break;
        }
    }
}
