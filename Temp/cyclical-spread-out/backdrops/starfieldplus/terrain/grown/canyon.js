"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.RUNS = void 0;
exports.cutIn = cutIn;
/**
 * THE CUT (`docs/lanes/canyons/BRIEF.md`): a river that brings its water from afar into a dry land saws down by that water, while its sides, that get no rain, hardly give way. So the cut is
 * deep and narrow where it is dry, and there is none where it rains (there the sides are washed down too: a valley). Its side streams follow it down: no bed lies higher over the next one down
 * than its own fall allows.
 *
 * A last step: how far each sample is cut is kept beside the piece's height (`Piece.cut`), never in it, so that no rain and no finer piece reads it, and all rivers run where they ran.
 */
const grid_1 = require("./grid");
const rain_1 = require("./rain");
/** Water (radians squared of rain) from which a river cuts so, and a side stream follows one; how deep at a middling one (heights). */
const FROM = 5e-5;
const SMALL = 6e-6;
const MID = 1.2e-3;
const DEEP = 0.45;
/** How steep the sides stand, and how steeply a side stream falls to the great one (heights a radian: a side steeper than that is a rope of dots on a piece's samples; its cliffs are the beds' own, `strata.ts`). */
const SIDE = 48;
const FALL = 20;
/** No cut goes deeper than this under the land (heights). */
const MOST = 0.36;
/** Half the floor's width by its water (radians). */
const NARROW = 0.00055;
const BROAD = 0.0011;
/** Water falls by so much a sample at the least, where it can (heights). */
exports.RUNS = 4e-4;
/** So often it is looked at whether water would seem to run up where the land is read between its samples. */
const READS = 4;
/** Less than this is no cut. */
const LEAST = 0.004;
/** A small stream's way is the mean of so many samples to either side. */
const EASE = 3;
/** Where it is worked out: lent. */
const work = { n: 0, bed: new Float32Array(0), px: new Float32Array(0), py: new Float32Array(0), feed: new Int32Array(0), on: new Uint8Array(0) };
/** The most a river with so much water cuts at a place so bare. */
const deepOf = (water, bare) => {
    const q = Math.sqrt(water / MID);
    return DEEP * bare * (0, grid_1.clamp)(Math.sqrt(q), 0, 1.35) * (0, grid_1.smooth)(SMALL, FROM * 2, water);
};
const wideOf = (water) => NARROW + BROAD * Math.min(1.6, Math.sqrt(water / MID));
/**
 * How far each sample of a piece is cut (heights), into a new square; null: nothing is. `h` the piece's land, `way` its water, `cell` a sample's ground (radians squared), `s` its size, `bareAt` how
 * bare the rock is there; `course` the drawn rivers' own lines (`lines.ts`: from, to, and the samples whose water runs there), so that a floor lies under its river.
 */
function cutIn(h, way, cell, s, bareAt, course) {
    const { n, rec, order, area, count } = way;
    const cells = n * n;
    if (work.n !== n)
        Object.assign(work, { n, bed: new Float32Array(cells), px: new Float32Array(cells), py: new Float32Array(cells), feed: new Int32Array(cells), on: new Uint8Array(cells) });
    const { bed, px, py, feed, on } = work;
    bed.fill(9);
    feed.fill(-1);
    on.fill(0);
    let any = false;
    // (The lowest first: each knows how deep the one it runs to lies.)
    for (let k = 0; k < count; k += 1) {
        const i = order[k];
        const water = area[i] * cell;
        if (h[i] <= 0 || water < SMALL)
            continue;
        const j = rec[i];
        const x = i % n;
        const y = (i - x) / n;
        const bare = bareAt(x, y);
        const deep = deepOf(water, bare);
        let b = (h[i] * h[i]) / (h[i] + deep);
        if (j >= 0 && bed[j] < 9) {
            if (feed[j] < 0 || area[feed[j]] < area[i])
                feed[j] = i;
            const dx = (j % n) - x;
            const dy = Math.floor(j / n) - y;
            const step = Math.sqrt(dx * dx + dy * dy) * s;
            b = Math.min(b, bed[j] + Math.max(FALL * step, 0.2 * (h[i] - h[j])));
            b = Math.max(b, h[i] - MOST * bare, bed[j]);
        }
        bed[i] = Math.min(h[i], b);
        if (h[i] - bed[i] >= LEAST)
            any = true;
    }
    if (!any)
        return null;
    const cut = new Float32Array(cells);
    /** One stretch laid in: its floor, and its sides rising from it. */
    const lay = (x0, y0, i0, x1, y1, i1) => {
        if (bed[i0] >= 9 || bed[i1] >= 9)
            return;
        const deepest = Math.max(h[i0] - bed[i0], h[i1] - bed[i1]);
        if (deepest < LEAST)
            return;
        const w0 = wideOf(area[i0] * cell) / s;
        const w1 = wideOf(area[i1] * cell) / s;
        const side = SIDE * s;
        const r = Math.max(w0, w1) + (deepest + 0.05) / side;
        const lx = x1 - x0;
        const ly = y1 - y0;
        const ll = lx * lx + ly * ly || 1e-9;
        const a0 = Math.max(0, Math.floor(Math.min(x0, x1) - r));
        const a1 = Math.min(n - 1, Math.ceil(Math.max(x0, x1) + r));
        const b0 = Math.max(0, Math.floor(Math.min(y0, y1) - r));
        const b1 = Math.min(n - 1, Math.ceil(Math.max(y0, y1) + r));
        for (let y = b0; y <= b1; y += 1) {
            for (let x = a0; x <= a1; x += 1) {
                const i = y * n + x;
                if (h[i] <= 0)
                    continue;
                const t = (0, grid_1.clamp)(((x - x0) * lx + (y - y0) * ly) / ll, 0, 1);
                const ex = x - x0 - lx * t;
                const ey = y - y0 - ly * t;
                const off = Math.sqrt(ex * ex + ey * ey) - w0 - (w1 - w0) * t;
                const to = h[i] - (bed[i0] + (bed[i1] - bed[i0]) * t + (off > 0 ? off * side : 0));
                // (Nor is the ground beside a river cut deeper than the river may be.)
                const by = to > MOST ? MOST : to;
                if (bareAt(x, y) <= 0)
                    continue;
                if (by > cut[i])
                    cut[i] = by;
            }
        }
    };
    for (let k = 0; k < course.length; k += 6) {
        lay(course[k], course[k + 1], course[k + 2], course[k + 3], course[k + 4], course[k + 5]);
        on[course[k + 2]] = on[course[k + 5]] = 1;
    }
    // (The small streams that are not drawn: their way eased, or a cut would go in stairs.)
    for (let k = 0; k < count; k += 1) {
        const i = order[k];
        if (bed[i] >= 9)
            continue;
        let sx = i % n;
        let sy = Math.floor(i / n);
        let many = 1;
        let up = feed[i];
        let down = rec[i];
        for (let m = 0; m < EASE && up >= 0 && down >= 0; m += 1) {
            sx += (up % n) + (down % n);
            sy += Math.floor(up / n) + Math.floor(down / n);
            many += 2;
            up = feed[up];
            down = rec[down];
        }
        px[i] = sx / many;
        py[i] = sy / many;
    }
    for (let k = 0; k < count; k += 1) {
        const i = order[k];
        const j = rec[i];
        if (j < 0 || bed[i] >= 9 || bed[j] >= 9 || on[i] === 1)
            continue;
        lay(px[i], py[i], i, px[j], py[j], j);
    }
    // (Where the water itself runs it is as deep as its bed, though the eased line pass a little beside.)
    const inBed = () => {
        for (let k = 0; k < count; k += 1) {
            const i = order[k];
            if (bed[i] < 9 && h[i] - bed[i] >= LEAST && h[i] - bed[i] > cut[i])
                cut[i] = h[i] - bed[i];
        }
    };
    inBed();
    (0, rain_1.easeOver)(cut, n, 1, px);
    inBed();
    // (And the water keeps running down: no place is cut lower than the one it drains to.)
    const settle = () => {
        for (let k = 0; k < count; k += 1) {
            const i = order[k];
            const j = rec[i];
            if (j < 0 || cut[i] <= 0)
                continue;
            const low = h[j] - cut[j] + exports.RUNS;
            if (h[i] - cut[i] < low)
                cut[i] = Math.max(0, h[i] - low);
        }
    };
    settle();
    // (...as the picture reads it, too: between samples a little of the wall beside is read with the floor.)
    for (let m = 0; m < READS; m += 1) {
        (0, grid_1.asRead)(h, cut, px, n);
        for (let k = 0; k < count; k += 1) {
            const i = order[k];
            const j = rec[i];
            if (j >= 0 && cut[i] > 0 && px[i] < px[j])
                cut[i] = Math.max(0, cut[i] - 2 * (px[j] - px[i]) - exports.RUNS);
        }
    }
    settle();
    return cut;
}
