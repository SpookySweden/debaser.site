"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.SILT = exports.RAIN = void 0;
exports.openValleys = openValleys;
exports.heldTo = heldTo;
exports.fillUp = fillUp;
exports.easeOver = easeOver;
exports.rainOn = rainOn;
/**
 * RAIN: a river cuts by how much water it has and how steep it runs (the stream power law, by Braun and Willett's solver, 2013: lowest first, so one pass
 * is a whole round however far the river runs); no side stands steeper than its rock can; soil creeps and rounds the tops. The sea floor is never
 * touched and no land is cut under the sea's height: a coast stays where it was.
 */
const grid_1 = require("./grid");
const way_1 = require("./way");
/** How fast water cuts; the land a trickle needs before it cuts a bed; the steepest a side can stand (heights a sample of the finest grid); how soil rounds the tops. */
exports.RAIN = { cut: 0.42, least: 260, lean: 0.0105, creep: 0.35 };
/** A range's rock stands steeper than a hill's, by so many times more; and by so much of what its side falls on the whole, so that a peak as steep as the world's own is no lower for it. */
const CRAG = 1;
const CLIFF = 1.4;
/** Beds on a range are as steep as their side up to about so much water (its root, our samples). */
const REST = 6;
/** A drowned hollow is filled by this much a round, at the most. */
exports.SILT = 0.01;
/** And nowhere does less than this cut, in our own samples: a slope's own water only softens it. */
const GATHERS = 9;
/** A solve: so many rounds taken at once, `worth`. The law of one round is (h + lift + F x the height it drains to) / (1 + F); with lift and F so many times greater one pass, lowest first, goes straight to where the rain was heading. Over a piece, its water's way known: `dx` how many of the finest grid's samples one of ours is, `lift` what the rock rises. `old` lent for the work. */
function solve(h, w, worth, lift, range, fall, dx, old) {
    const { n, rec, order, spread, filled, count } = w;
    const cells = n * n;
    const s = exports.RAIN.lean * dx;
    const least = Math.max(exports.RAIN.least / dx / dx, GATHERS);
    for (let k = 0; k < count; k += 1) {
        const i = order[k];
        const j = rec[i];
        if (j < 0 || h[i] <= 0)
            continue;
        const x = i % n;
        const step = j - i;
        const wet = (spread[i] - least) * dx * dx;
        const cut = wet <= 0 ? 0 : (worth * exports.RAIN.cut * Math.sqrt(wet)) / ((step === 1 || step === -1 || step === n || step === -n ? 1 : Math.SQRT2) * dx);
        const silt = h[i] + exports.SILT < filled[i] ? h[i] + exports.SILT : filled[i];
        const most0 = (h[i] > silt ? h[i] : silt) + worth * lift[i];
        // (On a range a bed comes to rest as steep as its side is, the less the more water it has: a brook falls with its slope, a river lies in its valley's floor. Without that all beds were cut to the level of the lowest, and a peak's sides planed flat.)
        const rest = wet <= 0 ? 0 : range[i] * fall[i] * (REST / Math.sqrt(REST * REST + spread[i])) * (step === 1 || step === -1 || step === n || step === -n ? 1 : Math.SQRT2);
        let to = (most0 + cut * ((h[j] > 0 ? h[j] : 0) + rest)) / (1 + cut);
        if (to > most0)
            to = most0;
        const lean = s * (1 + CRAG * range[i]) + CLIFF * range[i] * fall[i];
        const rim = x === 0 || x === n - 1 || i < n || i >= cells - n;
        for (let d = 0; d < 8; d += 1) {
            if (rim) {
                const a = x + grid_1.DX[d];
                const b = (i - x) / n + grid_1.DY[d];
                if (a < 0 || b < 0 || a >= n || b >= n)
                    continue;
            }
            const m = i + grid_1.DX[d] + grid_1.DY[d] * n;
            if (filled[m] >= filled[i])
                continue;
            const most = (h[m] > 0 ? h[m] : 0) + lean * grid_1.DD[d];
            if (to > most)
                to = most;
        }
        h[i] = to;
    }
    // Soil creeps over the tops and fills what no water keeps open; hardly in a bed.
    old.set(h);
    const bed = least * 6;
    for (let y = 1; y < n - 1; y += 1) {
        for (let i = y * n + 1; i < y * n + n - 1; i += 1) {
            if (old[i] <= 0)
                continue;
            const mean = (2 * (Math.max(0, old[i - 1]) + Math.max(0, old[i + 1]) + Math.max(0, old[i - n]) + Math.max(0, old[i + n])) + Math.max(0, old[i - n - 1]) + Math.max(0, old[i - n + 1]) + Math.max(0, old[i + n - 1]) + Math.max(0, old[i + n + 1])) / 12;
            const to = h[i] + exports.RAIN.creep * (spread[i] > bed ? 0.35 : 1.7) * (mean - old[i]);
            h[i] = to > 1e-4 ? to : 1e-4;
        }
    }
}
/** How steeply a bed's own banks rise at each fineness (heights a sample of ours, steeper the farther off), how much water has them, and how far they reach (samples): the little, and a river. */
const BANKS_RISE = [0, 0.02, 0.0095];
const HAS_BANKS = 9;
const NARROW = 4;
const BROAD = 11;
/** In a range they rise steeper, by so many times more. */
const STEEPER = 3;
const CLIMBS = 1;
/** Every bed opens into a valley: beside it no ground stands higher than its banks may, so a bed is never a scratch one sample wide, and widens as its water grows. */
function openValleys(h, w, l, old, range, fall) {
    const { n, rec, order, spread, count } = w;
    const s = BANKS_RISE[l];
    old.set(h);
    for (let k = 0; k < count; k += 1) {
        const i = order[k];
        if (spread[i] < HAS_BANKS || rec[i] < 0 || old[i] <= 0)
            continue;
        // (A spring's valley is a dell: its banks begin where the ground is, and open as the water comes together.)
        const grown = Math.min(1, Math.sqrt(spread[i] / HAS_BANKS) / 8);
        const r = Math.floor(NARROW + (BROAD - NARROW) * grown);
        const x = i % n;
        const y = (i - x) / n;
        const rise = s * (1.6 - grown) * (1 + STEEPER * range[i]);
        // (And as fast as the bed itself climbs: else a brook on a steep side takes the ground above it away.)
        const climb = Math.max(0, old[i] - Math.max(0, old[rec[i]])) * CLIMBS;
        for (let b = Math.max(0, y - r); b <= Math.min(n - 1, y + r); b += 1) {
            for (let a = Math.max(0, x - r); a <= Math.min(n - 1, x + r); a += 1) {
                const j = b * n + a;
                if (h[j] <= 0)
                    continue;
                const d2 = (a - x) * (a - x) + (b - y) * (b - y);
                if (d2 >= r * r)
                    continue;
                const d = Math.sqrt(d2);
                // (Nor does it take away a wall's foot: what is steep on the whole stays so.)
                const wall = range[j] * fall[j];
                const most = old[i] + (climb > wall ? climb : wall) * d + (rise * (0.5 * d + d2 / 7)) / (1 - d2 / (r * r));
                if (h[j] > most)
                    h[j] = most;
            }
        }
    }
}
/** The most that rain may change the ground a piece began with, at each fineness (heights): what it began with is the same in its neighbour, what each cuts for itself is not quite. */
const MOST = [0, 0.1, 0.05];
/** In a range so many times more: a step there is hidden by how steep the land is. */
const DEEPER = 3;
/** Cuts and fills over half of that count for less and less, and never come to all of it. */
function heldTo(h, first, l, range) {
    for (let i = 0; i < h.length; i += 1) {
        const half = (MOST[l] / 2) * (1 + DEEPER * range[i]);
        if (h[i] <= 0 || first[i] <= 0)
            continue;
        const by = h[i] - first[i];
        const far = (by < 0 ? -by : by) - half;
        if (far <= 0)
            continue;
        const to = half + (far * half) / (far + half);
        h[i] = Math.max(1e-4, by < 0 ? first[i] - to : first[i] + to);
    }
}
/** A dent is filled to its way out; of a deep one so much is left as half of what rain may change, and that is cut open (`downhill`): never a gorge one sample wide through a whole ridge, as where a coarser river's mouth lies inland on the finer coast. */
function fillUp(w, h, l) {
    const { filled } = w;
    const most = MOST[l] / 2;
    for (let i = 0; i < h.length; i += 1)
        if (h[i] > 0 && filled[i] > h[i])
            h[i] = filled[i] - h[i] < most ? filled[i] : filled[i] - most;
}
/** The land's last ease, `times` over: each sample half its own and half its eight neighbours' mean, so that no side shows the grid it was cut on. The sea is left. */
function easeOver(h, n, times, old) {
    for (let r = 0; r < times; r += 1) {
        old.set(h);
        for (let y = 1; y < n - 1; y += 1) {
            for (let x = 1; x < n - 1; x += 1) {
                const i = y * n + x;
                if (old[i] <= 0)
                    continue;
                let sum = 0;
                for (let d = 0; d < 8; d += 1) {
                    const v = old[i + grid_1.DX[d] + grid_1.DY[d] * n];
                    if (v > 0)
                        sum += (d & 1) === 0 ? v * 2 : v;
                }
                const to = old[i] * 0.25 + sum * 0.0625;
                h[i] = to > 1e-4 ? to : 1e-4;
            }
        }
    }
}
/** Some solves on a piece, the water's way looked for before each; `after` is done at the end of each. */
function* rainOn(h, w, solves, worth, dx, lift, range, fall, out, rain, inflow, old, after) {
    for (let r = 0; r < solves; r += 1) {
        (0, way_1.wayOver)(w, h, out, rain, inflow);
        (0, way_1.share)(w, rain, inflow);
        yield;
        solve(h, w, worth, lift, range, fall, dx, old);
        after();
        yield;
    }
}
