"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.placeCode = exports.PULL_FROM = exports.stepOf = exports.SURROUND = void 0;
exports.countAround = countAround;
exports.surroundingsOf = surroundingsOf;
exports.surroundingsReadings = surroundingsReadings;
const cosmology_1 = require("./cosmology");
const drawing_in_1 = require("./drawing-in");
const places_1 = require("./places");
const rails_1 = require("./rails");
/**
 * GALAXY-LIFE GL1, WHERE YOU ARE (I:\DEBASER\sessions\thinkers\OMEGA-STRUCTURE\GALAXY-LIFE.md section 3.1): what a galaxy's
 * surroundings are at the moment the rails stand at. Pure, and read by patch (`rails.ts` `patchRailsOf`): the same answer at
 * every DETAIL, since nothing here reads a dot. Read again only when the rails have moved a step (the deep field's rule:
 * a four-hundredth of the cycle), so the words hold still between steps.
 *
 *   place    void, thread or knot (fixed for the cycle, `places.ts`)
 *   count    the galaxies standing within REACH now, this one with them; `crowd` the same 0 to 1. It changes through the
 *            hour: it rises in a knot as the web gathers and falls in a void as it empties
 *   nearest  up to 8 neighbours: direction and distance (universe units), kind, and whether it is nearing or leaving
 *   pull     the heaviest single pull on it: a neighbour (by kind) or a hole (by its mass now), strength 0 to 1
 *   hole     its own hole: how far, how heavy, and when it takes this galaxy (a share of the cycle; Infinity: the edge of the dark does, `drawing-in.ts`)
 *   opening  the local expansion: how fast the nearest are leaving (above 0) or nearing (below), per cycle
 *   act      the time in the cycle (`cosmology.ts`)
 */
/**
 * `steps` a cycle (the read rule); `reach` in patch spacings (the crowd's circle); `full` the count that reads as the thick of
 * a knot (crowd 1); `weights` a galaxy's pull by kind, in patches' worth of a hole's mass; the pull's strength runs on a log
 * scale from `lo` (0) to `hi` (1) in raw pull (a patch's worth one spacing away is 1): measured over cycles 5, 350 and 900
 * (Temp/cyclical/gl1/raw.cjs), mid-hour the 60th percentile is about 28 and the 90th about 170, so about 4 galaxies in 10
 * are PULLED and 1 in 10 PULLED HARD (`readout.ts` PLACE_LINE), and almost none at the start, before the web has gathered.
 */
exports.SURROUND = {
    steps: 400,
    reach: 2.5,
    full: 120,
    nearest: 8,
    weights: { dwarf: 0.5, spiral: 1, giant: 3 },
    lo: 6,
    hi: 1000,
};
/** The step a moment falls in, and that step's moment. */
const stepOf = (f) => Math.max(0, Math.min(exports.SURROUND.steps, Math.floor(f * exports.SURROUND.steps)));
exports.stepOf = stepOf;
const momentOfStep = (step) => step / exports.SURROUND.steps;
const nearOn = (d, span) => d - span * Math.round(d / span);
/** The last steps' patch places, by cycle (two: now and the next, for nearing and opening). */
const PLACED = new WeakMap();
function placedAt(cycle, step) {
    let kept = PLACED.get(cycle.ripples);
    if (!kept) {
        kept = new Map();
        PLACED.set(cycle.ripples, kept);
    }
    const have = kept.get(step);
    if (have)
        return have;
    const out = (0, rails_1.patchesAt)(cycle, (0, rails_1.patchRailsOf)(cycle), momentOfStep(step));
    if (kept.size >= 4)
        kept.delete(kept.keys().next().value);
    kept.set(step, out);
    return out;
}
/** The last answer, so a frame that asks again for the same galaxy at the same step costs nothing. */
const LAST = new WeakMap();
/** The galaxies within REACH of patch `patch` at `f`, itself with them (`surroundingsOf`'s `count`, and nothing else of it: half the work); 0: it is gone. */
function countAround(cycle, f, patch) {
    const step = (0, exports.stepOf)(f);
    const last = LAST.get(cycle.ripples);
    if (last !== undefined && last.patch === patch && last.step === step)
        return last.count;
    const { x, y, gone } = placedAt(cycle, step);
    if (gone[patch] === 1)
        return 0;
    const reach = (exports.SURROUND.reach * rails_1.W) / rails_1.LATTICES.high.matter[0];
    let count = 0;
    for (let i = 0; i < x.length; i += 1)
        if (gone[i] !== 1 && Math.hypot(nearOn(x[i] - x[patch], rails_1.W), nearOn(y[i] - y[patch], rails_1.H)) <= reach)
            count += 1;
    return count;
}
/** GL1's reading for galaxy patch `patch` (a HIGH patch, `places.ts` `patchIndexOf`) at moment `f` of the cycle. */
function surroundingsOf(cycle, f, patch) {
    const step = (0, exports.stepOf)(f);
    const last = LAST.get(cycle.ripples);
    if (last !== undefined && last.patch === patch && last.step === step)
        return last;
    const rails = (0, rails_1.patchRailsOf)(cycle);
    const now = placedAt(cycle, step);
    const next = placedAt(cycle, Math.min(exports.SURROUND.steps, step + 1));
    const places = (0, places_1.placesOf)(cycle);
    const spacing = rails_1.W / rails_1.LATTICES.high.matter[0];
    const reach = exports.SURROUND.reach * spacing;
    const x = now.x[patch];
    const y = now.y[patch];
    const gone = now.gone[patch] === 1;
    // The crowd, and the nearest few (live ones only; a galaxy its hole has taken is not a neighbour).
    let count = 0;
    const keep = exports.SURROUND.nearest;
    const best = [];
    for (let i = 0; i < rails.n; i += 1) {
        if (now.gone[i] === 1)
            continue;
        const dx = nearOn(now.x[i] - x, rails_1.W);
        const dy = nearOn(now.y[i] - y, rails_1.H);
        const d = Math.hypot(dx, dy);
        if (d <= reach)
            count += 1;
        if (i === patch)
            continue;
        if (best.length < keep || d < best[best.length - 1].d) {
            let at = best.length;
            while (at > 0 && best[at - 1].d > d)
                at -= 1;
            best.splice(at, 0, { i, d });
            if (best.length > keep)
                best.pop();
        }
    }
    if (gone)
        count = 0;
    const nearest = best.map(({ i, d }) => {
        const dx = nearOn(now.x[i] - x, rails_1.W);
        const dy = nearOn(now.y[i] - y, rails_1.H);
        const later = Math.hypot(nearOn(next.x[i] - next.x[patch], rails_1.W), nearOn(next.y[i] - next.y[patch], rails_1.H));
        return { patch: i, dx, dy, distance: d, kind: places_1.KIND_IDS[places.kind[i]], nearing: later < d };
    });
    let opening = 0;
    if (nearest.length > 0 && next !== now) {
        let sum = 0;
        for (const n of nearest) {
            const later = Math.hypot(nearOn(next.x[n.patch] - next.x[patch], rails_1.W), nearOn(next.y[n.patch] - next.y[patch], rails_1.H));
            sum += (later - n.distance) / Math.max(1e-9, n.distance);
        }
        opening = (sum / nearest.length) * exports.SURROUND.steps;
    }
    // The pull: the heaviest single one, a neighbour by its kind or a hole by its mass now (in patches' worth, `rails.unit`).
    let pull = null;
    let raw = 0;
    const own = rails.owner[patch];
    const byEdge = rails.by[patch] === drawing_in_1.BY_EDGE;
    // (A hole the edge has reached is not there to pull any more.)
    const joined = (h) => rails.drawn !== null && now.f >= rails.drawn.joins[h];
    const consider = (mass, dx, dy, from, index) => {
        const d2 = dx * dx + dy * dy;
        if (!(mass > 0) || d2 <= 0)
            return;
        const p = mass / (d2 / (spacing * spacing));
        if (p > raw) {
            raw = p;
            pull = { strength: 0, dx, dy, from, index };
        }
    };
    if (!gone) {
        for (const n of nearest)
            consider(exports.SURROUND.weights[n.kind], n.dx, n.dy, n.kind, n.patch);
        for (let h = 0; h < now.holeMass.length; h += 1) {
            if (!joined(h))
                consider(now.holeMass[h] / rails.unit, nearOn(now.holeX[h] - x, rails_1.W), nearOn(now.holeY[h] - y, rails_1.H), h === own && !byEdge ? 'own-hole' : 'hole', h);
        }
    }
    if (pull !== null)
        pull.strength = Math.max(0, Math.min(1, Math.log(raw / exports.SURROUND.lo) / Math.log(exports.SURROUND.hi / exports.SURROUND.lo)));
    const hole = rails.owner.length === 0 || now.holeMass.length === 0
        ? null
        : {
            index: own,
            distance: Math.hypot(nearOn(now.holeX[own] - x, rails_1.W), nearOn(now.holeY[own] - y, rails_1.H)),
            mass: now.holeMass[own],
            takenAt: byEdge ? Infinity : rails.swallow[patch],
        };
    const out = {
        patch,
        step,
        f: momentOfStep(step),
        gone,
        byEdge,
        place: places_1.PLACE_IDS[places.place[patch]],
        count,
        crowd: Math.min(1, Math.log1p(count) / Math.log1p(exports.SURROUND.full)),
        nearest,
        pull,
        hole,
        opening,
        act: (0, cosmology_1.actAt)(momentOfStep(step)).id,
    };
    LAST.set(cycle.ripples, out);
    return out;
}
/** The pull's source as a code for a reading: 0 its own hole, 1 another hole, 2 a dwarf, 3 a spiral, 4 a giant. */
exports.PULL_FROM = ['own-hole', 'hole', 'dwarf', 'spiral', 'giant'];
/** Where it is, as a code for a reading: see below. */
const placeCode = (s) => (s.gone ? (s.byEdge ? 4 : 3) : places_1.PLACE_IDS.indexOf(s.place));
exports.placeCode = placeCode;
/**
 * The readings the place line is made from (`readout.ts` `placeLine`): `here-place` 0 VOID, 1 THREAD, 2 KNOT, 3 TAKEN by its hole, 4 TAKEN;
 * `here-count` the crowd's count; `near-galaxy-ly` the nearest galaxy in light-years; `pull` 0 to 1 and `pull-from`.
 */
function surroundingsReadings(s, lyPerUnit) {
    const out = [
        { id: 'here-place', label: 'PLACE', value: (0, exports.placeCode)(s), most: (0, exports.placeCode)(s) === 4 ? 4 : 3, quiet: true },
        { id: 'here-count', label: 'CROWD', value: s.count, most: Math.max(1, exports.SURROUND.full), quiet: true },
    ];
    if (s.nearest.length > 0)
        out.push({ id: 'near-galaxy-ly', label: 'NEAREST GALAXY', value: s.nearest[0].distance * lyPerUnit, most: rails_1.W * lyPerUnit, quiet: true });
    if (s.pull !== null) {
        out.push({ id: 'pull', label: 'PULL', value: s.pull.strength, most: 1, quiet: true });
        out.push({ id: 'pull-from', label: 'PULLED BY', value: exports.PULL_FROM.indexOf(s.pull.from), most: exports.PULL_FROM.length - 1, quiet: true });
    }
    return out;
}
