"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.ringCellY = exports.ringCellX = exports.ringDots = exports.DOT = exports.easeUnits = exports.easeSpan = exports.LANE_CHOICES = exports.LANE_LOOK = exports.SPAN_BRIGHT = exports.SPAN_TRUNK = void 0;
exports.makeLanes = makeLanes;
exports.ringCells = ringCells;
exports.planLanes = planLanes;
const chart_1 = require("../cyclical/chart");
/**
 * GALAXY MEANING part M5a, THE LINES, part 1 (`GALAXY-MEANING-BUILD.md` "REVISION 2026-12-18", R6, R10 and R11): the dots of one
 * galaxy's chart lines in the sky, planned in a pure piece. It draws nothing and imports neither sim.ts: STARFIELD's call in
 * `starfieldplus/sim.ts` (part 2) hands it where the charted suns stand on the screen this frame and paints what it plans, behind
 * `CHART.on`. PORTABLE: no canvas, no DOM, no clock, no random, no sim state; the same input gives the same dots, and no input is
 * changed (only the `out` it is handed is written).
 *
 * What it plans, as R6's first table has it with R11's rungs:
 *   TRUNK  a dot every 2 cells, ink 0.55, the galaxy's own light colour, from `span` 40;
 *   LANE   a dot every 3, ink 0.32, ash, from 20 units a cell when an end is an anchor or a hub, else from 10;
 *   TRACE  pairs of dots every 6, ink 0.22, ash, from 10 units a cell;
 *   the fade inside 20 units a cell by lines away from the sun you are at (1, 0.6, 0.3, 0.12), on every line dot;
 *   ANCHOR two dotted rings of 3 and 5 cells from `span` 40, and one bright cell from `span` 24;
 *   HUB    one dotted ring of 3 cells from 20 units a cell.
 * Two kinds of rung (R11). The galaxy-wide marks go by `span = radius / u`, the galaxy's long half on screen in cells (trunks,
 * the anchors' rings, the bright cell); the local marks go by units a cell (hub rings, lanes, traces, the fade). Every rung eases
 * in over a fifth of its number, in the ink (`easeSpan`, `easeUnits`); a dot whose ease is 0 is not planned at all.
 * No ring and no colour on an OUTLIER, a REMOTE or an uncharted sun; no line or ring dot on a body cell (every shown sun's own cell
 * counts as a body; only the bright cell sits on its own sun); over the budget every kind is thinned together, evenly.
 */
/** R11's two galaxy-wide rungs, in cells of `span`. */
exports.SPAN_TRUNK = 40;
exports.SPAN_BRIGHT = 24;
/** R6's table, as named numbers. `every`: cells between dots, counted from the line's `a` end. */
exports.LANE_LOOK = {
    trunk: { every: 2, ink: 0.55 },
    lane: { every: 3, ink: 0.32, fromBig: 20, fromSmall: 10 },
    trace: { every: 6, ink: 0.22, from: 10 },
    /** Inside this many units a cell the fade by lines away is on; from it outward there is none. */
    fadeInside: 20,
    /** Ink multiplier by the lesser of a line's two suns' lines away: 0, 1, 2, and 3 or more (or -1: no way). */
    fade: [1, 0.6, 0.3, 0.12],
    anchorRings: [3, 5],
    hubRings: [3],
    hubFrom: 20,
    /** The shared cap of cells planned in a frame. */
    budget: 6000,
};
/** What R6 leaves open, taken here (each a choice beyond the head, listed in the report). */
exports.LANE_CHOICES = {
    /** A trace in ash (1) rather than the galaxy's light (0). */
    traceAsh: 1,
    /** A trace pair: the second dot stands this many cells on from the first along the line's longer way. */
    traceSecond: 1,
    /** The rings take the trunk's ink, in the galaxy's own light colour. */
    ringInk: 0.55,
    /** The bright cell: the anchor's own cell, in the light colour, at full ink; it stays inside the rings once they come. */
    brightInk: 1,
};
/** Ink of a `span` rung: 0 at `from`, full from 1.2 x `from` (a fifth of its number). */
const easeSpan = (span, from) => Math.max(0, Math.min(1, (span - from) / (from / 5)));
exports.easeSpan = easeSpan;
/** Ink of a units-a-cell rung: 0 at `n`, full from 0.8 x `n`. */
const easeUnits = (u, n) => Math.max(0, Math.min(1, (n - u) / (n / 5)));
exports.easeUnits = easeUnits;
/** What a planned dot is. */
exports.DOT = { trunk: 0, lane: 1, trace: 2, ring: 3, bright: 4 };
const KINDS = 5;
function makeLanes(capacity = exports.LANE_LOOK.budget) {
    return {
        capacity,
        x: new Int16Array(capacity),
        y: new Int16Array(capacity),
        ink: new Float32Array(capacity),
        colour: new Uint32Array(capacity),
        kind: new Uint8Array(capacity),
        count: 0,
        demand: new Int32Array(KINDS),
        planned: new Int32Array(KINDS),
        table: new Int32Array(1024),
        blocked: new Uint8Array(4096),
    };
}
/**
 * A ring's dot count and cells: the twin of `dottedRing` in `starfieldplus/sim.ts` (n = max(12, min(400, round(r x 3.1))) dots, dot d
 * at angle d / n x 2 pi, cell floor(cx + cos x r), floor(cy + sin x r)). Written in that order so the floats agree bit for bit.
 * Part 2 makes the two one rule; until then the check compares them cell for cell.
 */
const ringDots = (r) => Math.max(12, Math.min(400, Math.round(r * 3.1)));
exports.ringDots = ringDots;
const ringCellX = (cx, r, d, n) => Math.floor(cx + Math.cos((d / n) * Math.PI * 2) * r);
exports.ringCellX = ringCellX;
const ringCellY = (cy, r, d, n) => Math.floor(cy + Math.sin((d / n) * Math.PI * 2) * r);
exports.ringCellY = ringCellY;
/** The on-screen cells of a ring, as the twin gives them (x, y pairs), before any body test or budget. For the check. */
function ringCells(cx, cy, r, w, h) {
    const n = (0, exports.ringDots)(r);
    const cells = [];
    for (let d = 0; d < n; d += 1) {
        const x = (0, exports.ringCellX)(cx, r, d, n);
        const y = (0, exports.ringCellY)(cy, r, d, n);
        if (x >= 0 && x < w && y >= 0 && y < h)
            cells.push(x, y);
    }
    return cells;
}
const on = (v, k) => k < v.length && v[k] !== 0;
/** The step of the fade for a line: the lesser of its two suns' lines away (-1 counts as far). */
function fadeOf(hops, a, b) {
    const ha = hops[a] < 0 ? 3 : hops[a];
    const hb = hops[b] < 0 ? 3 : hops[b];
    return exports.LANE_LOOK.fade[Math.min(3, ha, hb)];
}
/**
 * Plans one galaxy's dots for one frame into `out` (returned). Only cells on the screen are planned and counted; a line is walked
 * over its on-screen stretch only, its dots kept at their places counted from its `a` end, so a clipped line's dots do not crawl
 * as the view moves. Two passes with the same walk: the first counts the on-screen cells of each kind, the budget is shared out
 * from those counts, which leave out the cells a body or a sun's own cell blocks (every kind keeps its share, at least one dot while
 * it has any), the second plans, thinning evenly. A line is planned only while both its suns are shown, not gone and in front of the camera; a ring or
 * bright cell only while its own sun is. A sun index at or past `chart.tier.length` gets nothing.
 */
function planLanes(input, out) {
    const { chart, sx, sy, w, h, unitsCell: u } = input;
    const n = chart.tier.length;
    const budget = Math.max(0, Math.min(out.capacity, Math.floor(input.budget ?? exports.LANE_LOOK.budget)));
    out.count = 0;
    out.demand.fill(0);
    out.planned.fill(0);
    if (!(w > 0) || !(h > 0) || !(u > 0))
        return out;
    const span = input.radius / u;
    const easeTrunk = (0, exports.easeSpan)(span, exports.SPAN_TRUNK);
    const easeBright = (0, exports.easeSpan)(span, exports.SPAN_BRIGHT);
    const easeLaneBig = (0, exports.easeUnits)(u, exports.LANE_LOOK.lane.fromBig);
    const easeLaneSmall = (0, exports.easeUnits)(u, exports.LANE_LOOK.lane.fromSmall);
    const easeTrace = (0, exports.easeUnits)(u, exports.LANE_LOOK.trace.from);
    const easeHub = (0, exports.easeUnits)(u, exports.LANE_LOOK.hubFrom);
    if (easeTrunk <= 0 && easeBright <= 0 && easeLaneBig <= 0 && easeLaneSmall <= 0 && easeTrace <= 0 && easeHub <= 0)
        return out;
    const live = (k) => k >= 0 && k < n && on(input.shown, k) && !on(input.gone, k) && on(input.front, k) && k < sx.length && k < sy.length && Number.isFinite(sx[k]) && Number.isFinite(sy[k]);
    const fading = u < exports.LANE_LOOK.fadeInside && input.here >= 0 && input.here < n;
    const hops = fading ? (input.hops ?? (0, chart_1.hopsFrom)(chart, input.here)) : null;
    // The suns' own cells are bodies: a small table of their cells (open addressing, 0 is empty, so keys are stored plus one).
    let size = 1024;
    while (size < n * 4)
        size *= 2;
    if (out.table.length < size)
        out.table = new Int32Array(size);
    const table = out.table;
    const mask = table.length - 1;
    table.fill(0);
    for (let k = 0; k < n; k += 1) {
        if (!live(k))
            continue;
        const cx = Math.floor(sx[k]);
        const cy = Math.floor(sy[k]);
        if (cx < 0 || cx >= w || cy < 0 || cy >= h)
            continue;
        const key = cy * w + cx + 1;
        let at = Math.imul(key, 0x9e3779b1) & mask;
        while (table[at] !== 0 && table[at] !== key)
            at = (at + 1) & mask;
        table[at] = key;
    }
    const isSun = (x, y) => {
        const key = y * w + x + 1;
        let at = Math.imul(key, 0x9e3779b1) & mask;
        while (table[at] !== 0) {
            if (table[at] === key)
                return true;
            at = (at + 1) & mask;
        }
        return false;
    };
    const keep = new Float64Array(KINDS); // dots to keep of each kind (pass 2)
    const seen = new Int32Array(KINDS); // dots of each kind met so far (pass 2)
    let emit = false;
    let seq = 0; // the on-screen cell met so far in this pass: both passes meet the same cells in the same order
    /**
     * One on-screen cell of `kind`. The first pass tests it against the suns and the bodies (once) and counts it if it is free;
     * the second thins the free ones evenly and plans them: so a kind that asked for any cell keeps at least one free one.
     */
    const dot = (kind, x, y, ink, colour, body) => {
        if (x < 0 || x >= w || y < 0 || y >= h)
            return;
        const at = seq++;
        if (!emit) {
            if (at >= out.blocked.length) {
                const grown = new Uint8Array(out.blocked.length * 2);
                grown.set(out.blocked);
                out.blocked = grown;
            }
            const blocked = body && (isSun(x, y) || input.onBody(x, y));
            out.blocked[at] = blocked ? 1 : 0;
            if (!blocked)
                out.demand[kind] += 1;
            return;
        }
        if (out.blocked[at] === 1)
            return;
        const j = seen[kind]++;
        const share = keep[kind] / out.demand[kind];
        if (share < 1 && Math.floor((j + 1) * share) <= Math.floor(j * share))
            return;
        if (out.count >= budget)
            return;
        const i = out.count++;
        out.x[i] = x;
        out.y[i] = y;
        out.ink[i] = ink;
        out.colour[i] = colour;
        out.kind[i] = kind;
        out.planned[kind] += 1;
    };
    /** A line's dots on its on-screen stretch, at `every` cells counted from `a`; a pair has its second dot one cell on along the longer way. */
    const walk = (kind, a, b, every, ink, colour, pair) => {
        const [ax, ay, bx, by] = [sx[a], sy[a], sx[b], sy[b]];
        const len = Math.hypot(bx - ax, by - ay);
        if (!(len > 1e-9))
            return;
        const [ux, uy] = [(bx - ax) / len, (by - ay) / len];
        let s0 = 0;
        let s1 = len;
        for (const [p, d, hi] of [[ax, ux, w], [ay, uy, h]]) {
            if (d === 0) {
                if (p < 0 || p >= hi)
                    return;
            }
            else {
                const [t0, t1] = d > 0 ? [-p / d, (hi - p) / d] : [(hi - p) / d, -p / d];
                s0 = Math.max(s0, t0);
                s1 = Math.min(s1, t1);
            }
        }
        if (s0 > s1)
            return;
        // A little slack either side: every dot is tested on its own cell.
        const i0 = Math.max(0, Math.floor((s0 - 2) / every));
        const i1 = Math.floor(Math.min(len, s1 + 2) / every);
        const major = Math.max(Math.abs(ux), Math.abs(uy));
        for (let i = i0; i <= i1; i += 1) {
            const s = i * every;
            if (s > len)
                break;
            dot(kind, Math.floor(ax + ux * s), Math.floor(ay + uy * s), ink, colour, true);
            if (pair) {
                const s2 = s + exports.LANE_CHOICES.traceSecond / major;
                if (s2 <= len)
                    dot(kind, Math.floor(ax + ux * s2), Math.floor(ay + uy * s2), ink, colour, true);
            }
        }
    };
    const ring = (k, r, ease) => {
        const [cx, cy] = [sx[k], sy[k]];
        if (cx + r < 0 || cx - r >= w || cy + r < 0 || cy - r >= h)
            return;
        const dots = (0, exports.ringDots)(r);
        for (let d = 0; d < dots; d += 1)
            dot(exports.DOT.ring, (0, exports.ringCellX)(cx, r, d, dots), (0, exports.ringCellY)(cy, r, d, dots), exports.LANE_CHOICES.ringInk * ease, input.light, true);
    };
    const pass = () => {
        for (let i = 0; i < chart.count; i += 1) {
            const [a, b] = [chart.a[i], chart.b[i]];
            if (!live(a) || !live(b))
                continue;
            const type = chart.kind[i];
            const ease = type === chart_1.LINE.trunk ? easeTrunk : type === chart_1.LINE.lane ? (chart.tier[a] <= chart_1.TIER.hub || chart.tier[b] <= chart_1.TIER.hub ? easeLaneBig : easeLaneSmall) : easeTrace;
            if (ease <= 0)
                continue;
            const fade = hops === null ? 1 : fadeOf(hops, a, b);
            if (type === chart_1.LINE.trunk)
                walk(exports.DOT.trunk, a, b, exports.LANE_LOOK.trunk.every, exports.LANE_LOOK.trunk.ink * fade * ease, input.light, false);
            else if (type === chart_1.LINE.lane)
                walk(exports.DOT.lane, a, b, exports.LANE_LOOK.lane.every, exports.LANE_LOOK.lane.ink * fade * ease, input.ash, false);
            else
                walk(exports.DOT.trace, a, b, exports.LANE_LOOK.trace.every, exports.LANE_LOOK.trace.ink * fade * ease, exports.LANE_CHOICES.traceAsh === 1 ? input.ash : input.light, true);
        }
        for (let k = 0; k < n; k += 1) {
            const tier = chart.tier[k];
            if ((tier !== chart_1.TIER.anchor && tier !== chart_1.TIER.hub) || !live(k))
                continue;
            if (tier === chart_1.TIER.anchor) {
                if (easeTrunk > 0)
                    for (const r of exports.LANE_LOOK.anchorRings)
                        ring(k, r, easeTrunk);
                if (easeBright > 0)
                    dot(exports.DOT.bright, Math.floor(sx[k]), Math.floor(sy[k]), exports.LANE_CHOICES.brightInk * easeBright, input.light, false);
            }
            else if (easeHub > 0)
                for (const r of exports.LANE_LOOK.hubRings)
                    ring(k, r, easeHub);
        }
    };
    pass();
    // Share the budget out. Over it, every kind keeps its share of what it asked for (at least one while it asked for any); the
    // rounding is taken back from the largest until the whole fits.
    let total = 0;
    let kinds = 0;
    for (let q = 0; q < KINDS; q += 1) {
        total += out.demand[q];
        if (out.demand[q] > 0)
            kinds += 1;
    }
    for (let q = 0; q < KINDS; q += 1)
        keep[q] = out.demand[q];
    if (total > budget) {
        let sum = 0;
        for (let q = 0; q < KINDS; q += 1) {
            keep[q] = out.demand[q] === 0 ? 0 : Math.min(out.demand[q], Math.max(budget >= kinds ? 1 : 0, Math.floor((out.demand[q] * budget) / total)));
            sum += keep[q];
        }
        while (sum > budget) {
            let big = 0;
            for (let q = 1; q < KINDS; q += 1)
                if (keep[q] > keep[big])
                    big = q;
            keep[big] -= 1;
            sum -= 1;
        }
    }
    emit = true;
    seq = 0;
    pass();
    return out;
}
