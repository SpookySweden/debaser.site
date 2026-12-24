"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.BY_EDGE = exports.BY_HOLE = exports.shownAt = exports.insideAt = exports.edgeDateAt = exports.edgeDate = exports.reachOf = exports.clockAt = exports.farOf = exports.REACH_OUT = exports.FALL = exports.drawnFrom = exports.DRAWN = void 0;
exports.clockBack = clockBack;
exports.byClock = byClock;
exports.edgeAt = edgeAt;
exports.heaviestOf = heaviestOf;
exports.apart = apart;
exports.edgeWay = edgeWay;
exports.coastWay = coastWay;
exports.byEdgeOrHole = byEdgeOrHole;
exports.drawnIn = drawnIn;
exports.momentsOf = momentsOf;
const cycle_1 = require("./cycle");
const cosmology_1 = require("./cosmology");
const rails_1 = require("./rails");
/**
 * THE DRAWING IN (docs/lanes/drawing-in-law/BRIEF.md, D1): when each galaxy is taken once the universe has stopped spreading. As
 * every distance shrinks everything falls sooner, and one dark edge spreads from the heaviest hole until nothing is left outside.
 * Two dates for a galaxy, and the earlier holds: its own hole's (the rails' `share` of the way, read on a clock that runs faster
 * as the universe narrows) and the edge's. A date is a share of the cycle, as everywhere on the rails. The edge is no circle: it
 * reaches out to each hole ahead of it (FEEDBACK.md, 2026-12-22), and a hole it has reached takes nothing more.
 *
 * The rails go by it from cycle `DRAWN.from` on (`patchRailsOf`, `makeCycle`). Pure: no clock, no random, nothing drawn (how it looks:
 * `rim-look.ts`). Everything here ends by `LAST_SWALLOW`, so POINT B, the crunch and the opening know nothing of it.
 *
 * NOTHING IS READ AS THIS FILE LOADS: it loads while the rails are still half made (they import each other), and
 * a size read then is `undefined`: every date came out empty in the first film. So the sizes are asked for when they are needed.
 */
/**
 * The switch, and the first cycle that goes by it (as `SCARS.from`): the first hour of 2026-12-24 at the default hour's count, so the web
 * people are in does not change under them. (At a shorter CYCLE the count is higher: there it is the law at once.) Off: every date is as before.
 */
exports.DRAWN = { on: true, from: 456 };
/** Whether cycle `n` is drawn in by this law. */
const drawnFrom = (n) => exports.DRAWN.on && n >= exports.DRAWN.from;
exports.drawnFrom = drawnFrom;
/** How strongly a fall hurries as the width shrinks: the clock runs at `widthAt ^ -power`. 0: an even clock. */
exports.FALL = { power: 1.5 };
/** How far ahead of its plain round rim the edge reaches at another hole, as a share of the holes' spacing. 0: a circle. */
exports.REACH_OUT = { share: 1 };
/** Where the clock starts: before anything falls (a hole's first take is after f 0.2). */
const CLOCK_FROM = 0.1;
const CLOCK_STEPS = 4000;
/** How far the edge has to go (`FAR` in the brief, 0.612): half the diagonal of the map with a depth of `H`, so no date moves when the map gets one. The flat map's own far corner (0.559) is reached a little sooner. */
const farOf = () => Math.hypot(rails_1.W / 2, rails_1.H / 2, rails_1.H / 2);
exports.farOf = farOf;
/** The clock and its inverse, each at even steps; made on the first question, and again only if `FALL.power` is changed. */
let on = null;
let back = new Float64Array(0);
let madeFor = NaN;
function clock() {
    if (on !== null && madeFor === exports.FALL.power)
        return on;
    const step = (cycle_1.STILL_FROM - CLOCK_FROM) / CLOCK_STEPS;
    const sums = new Float64Array(CLOCK_STEPS + 1);
    for (let k = 0; k < CLOCK_STEPS; k += 1)
        sums[k + 1] = sums[k] + step * (0, cosmology_1.widthAt)(CLOCK_FROM + (k + 0.5) * step) ** -exports.FALL.power;
    const most = sums[CLOCK_STEPS];
    back = new Float64Array(CLOCK_STEPS + 1);
    for (let j = 0, k = 0; j <= CLOCK_STEPS; j += 1) {
        const v = (most * j) / CLOCK_STEPS;
        while (k < CLOCK_STEPS - 1 && sums[k + 1] < v)
            k += 1;
        back[j] = CLOCK_FROM + (k + Math.min(1, (v - sums[k]) / (sums[k + 1] - sums[k]))) * step;
    }
    on = sums;
    madeFor = exports.FALL.power;
    return sums;
}
/** A table of even steps read at `u` (0 to 1 along it), straight between two steps. */
function readAt(table, u) {
    const x = Math.min(1, Math.max(0, u)) * CLOCK_STEPS;
    const k = Math.min(CLOCK_STEPS - 1, Math.floor(x));
    return table[k] + (table[k + 1] - table[k]) * (x - k);
}
/** How much falling time has passed by `f` (0 at `CLOCK_FROM`, held from POINT B on). Always rising between. */
const clockAt = (f) => readAt(clock(), (f - CLOCK_FROM) / (cycle_1.STILL_FROM - CLOCK_FROM));
exports.clockAt = clockAt;
/** The share of the cycle at which the clock says `v`. */
function clockBack(v) {
    const most = clock()[CLOCK_STEPS];
    return readAt(back, v / most);
}
/** `share` of the way from `start` to the last swallow, on the falling clock: what stands for the rails' `start + (LAST_SWALLOW - start) * share`. */
function byClock(start, share) {
    const from = (0, exports.clockAt)(start);
    return clockBack(from + ((0, exports.clockAt)(rails_1.LAST_SWALLOW) - from) * share);
}
/** How far a hole reaches: the holes' mean spacing. Anything this far or farther has no hole's date, only the edge's. */
const reachOf = (holes) => Math.sqrt((rails_1.W * rails_1.H) / Math.max(1, holes));
exports.reachOf = reachOf;
/** When the edge has come `d` along its way (`edgeWay`): it sets out at the turn, where the universe is widest. */
const edgeDate = (d) => byClock(cosmology_1.WIDTH.turn, Math.min(1, d / (0, exports.farOf)()));
exports.edgeDate = edgeDate;
/** How far the edge's plain round rim is out at `f` (before it reaches out to any hole): 0 to the turn, `farOf()` from the last swallow on. */
function edgeAt(f) {
    if (f <= cosmology_1.WIDTH.turn)
        return 0;
    if (f >= rails_1.LAST_SWALLOW)
        return (0, exports.farOf)();
    const from = (0, exports.clockAt)(cosmology_1.WIDTH.turn);
    return ((0, exports.farOf)() * ((0, exports.clockAt)(f) - from)) / ((0, exports.clockAt)(rails_1.LAST_SWALLOW) - from);
}
/** The hole that weighs most when all is taken, by the galaxies' patches alone, so the same at every DETAIL; -1 with no holes. */
function heaviestOf(cycle) {
    const rails = (0, rails_1.evenRailsOf)(cycle);
    const weight = Float64Array.from(cycle.holes, (hole) => hole.mass0);
    if (weight.length > 0)
        for (let i = 0; i < rails.n; i += 1)
            weight[rails.owner[i]] += rails.unit;
    let best = -1;
    for (let h = 0; h < weight.length; h += 1)
        if (best < 0 || weight[h] > weight[best])
            best = h;
    return best;
}
/** The shortest way round between two places. */
function apart(ax, ay, bx, by) {
    const dx = ax - bx;
    const dy = ay - by;
    const nx = dx - rails_1.W * Math.round(dx / rails_1.W);
    const ny = dy - rails_1.H * Math.round(dy / rails_1.H);
    return Math.sqrt(nx * nx + ny * ny);
}
/**
 * How far the edge has to come before it is at a place (its END place): the shortest way from the heaviest hole, less the reach
 * towards the nearest other hole. Never less than half the way, so nothing beside the heaviest hole goes the moment the turn comes.
 */
function edgeWay(coast, x, y) {
    const { heaviest, spacing } = coast;
    if (heaviest < 0)
        return Infinity;
    const d = apart(x, y, coast.x[heaviest], coast.y[heaviest]);
    // (Asked for every grain of dust: `apart`, squared, and one root at the end.)
    let near = Infinity;
    for (let h = 0; h < coast.x.length; h += 1) {
        if (h === heaviest)
            continue;
        let dx = Math.abs(x - coast.x[h]);
        let dy = Math.abs(y - coast.y[h]);
        if (dx > rails_1.W / 2)
            dx = rails_1.W - dx;
        if (dy > rails_1.H / 2)
            dy = rails_1.H - dy;
        const off = dx * dx + dy * dy;
        if (off < near)
            near = off;
    }
    const pull = (1 - Math.min(1, Math.sqrt(near) / spacing)) ** 2;
    return d - Math.min(exports.REACH_OUT.share * spacing * pull, 0.5 * d);
}
/** When the edge is at a place. */
const edgeDateAt = (coast, x, y) => (coast.heaviest < 0 ? Infinity : (0, exports.edgeDate)(edgeWay(coast, x, y)));
exports.edgeDateAt = edgeDateAt;
/** Whether a place is inside the dark at `f`. */
const insideAt = (coast, x, y, f) => (0, exports.edgeDateAt)(coast, x, y) <= f;
exports.insideAt = insideAt;
/** The way the edge runs at a place, one long: square to the way it is coming, read a ripple's cell apart. */
function coastWay(coast, x, y) {
    const cell = rails_1.W / rails_1.GW;
    const here = edgeWay(coast, x, y);
    const across = edgeWay(coast, x + cell, y) - here;
    const down = edgeWay(coast, x, y + cell) - here;
    const long = Math.hypot(across, down);
    return long > 0 ? [-down / long, across / long] : [1, 0];
}
/** How much of a thing the edge takes at `date` is still drawn at `f`: all of it until `lead` before, none from the date on. */
const shownAt = (date, lead, f) => Math.min(1, Math.max(0, (date - f) / lead));
exports.shownAt = shownAt;
exports.BY_HOLE = 0;
exports.BY_EDGE = 1;
/** The first of a thing's two dates, and which it is. `distance` from its hole `h`, at its end place (`x`, `y`), and its own `share` of the way from `start`. */
function byEdgeOrHole({ coast, joins }, h, x, y, distance, start, share) {
    const edge = (0, exports.edgeDateAt)(coast, x, y);
    // Past a hole's reach it has no hold, and a hole that has joined takes no more.
    const own = distance < coast.spacing ? byClock(start, share) : Infinity;
    return own > edge || own > joins[h] ? [edge, exports.BY_EDGE] : [own, exports.BY_HOLE];
}
/** Kept by the cycle's ripples, for the `FALL.power` and `REACH_OUT.share` it was worked out with. */
const KEPT = new WeakMap();
function drawnIn(cycle) {
    const kept = KEPT.get(cycle.ripples);
    if (kept !== undefined && kept.power === exports.FALL.power && kept.share === exports.REACH_OUT.share)
        return kept.drawn;
    const rails = (0, rails_1.evenRailsOf)(cycle);
    const { holes } = cycle;
    const heaviest = heaviestOf(cycle);
    // Where everything would end with nothing taken: the places the rails pick a galaxy's hole by.
    const end = (0, rails_1.patchesAt)(cycle, { ...rails, swallow: new Float32Array(rails.n).fill(Infinity) }, cycle_1.STILL_FROM);
    const reach = (0, exports.reachOf)(holes.length);
    const coast = { x: end.holeX, y: end.holeY, heaviest, spacing: reach };
    const joins = Float32Array.from(holes, (_, h) => (h === heaviest ? Infinity : (0, exports.edgeDateAt)(coast, end.holeX[h], end.holeY[h])));
    const out = { heaviest, coast, date: new Float32Array(rails.n).fill(Infinity), by: new Uint8Array(rails.n), joins };
    KEPT.set(cycle.ripples, { power: exports.FALL.power, share: exports.REACH_OUT.share, drawn: out });
    if (heaviest < 0)
        return out;
    for (let i = 0; i < rails.n; i += 1) {
        const h = rails.owner[i];
        // The rails' own share of the way, read back from their date.
        const start = Math.max(0, holes[h].fall + rails_1.FALL);
        [out.date[i], out.by[i]] = byEdgeOrHole(out, h, end.x[i], end.y[i], apart(end.x[i], end.y[i], end.holeX[h], end.holeY[h]), start, (rails.swallow[i] - start) / (rails_1.LAST_SWALLOW - start));
    }
    return out;
}
function momentsOf(cycle) {
    const { date, joins } = drawnIn(cycle);
    const sorted = date.slice().sort();
    const by = (share) => sorted[Math.ceil(share * sorted.length) - 1];
    return { firstJoin: joins.reduce((least, at) => Math.min(least, at), Infinity), half: by(0.5), most: by(0.97) };
}
