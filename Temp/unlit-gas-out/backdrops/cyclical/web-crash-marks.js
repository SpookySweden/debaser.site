"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.WEB_MOST = exports.WEB_ZOOM_FROM = exports.WEB_LEAD_S = void 0;
exports.webMarksOf = webMarksOf;
const cycle_1 = require("./cycle");
const drawing_in_1 = require("./drawing-in");
const fate_1 = require("./fate");
const pair_map_1 = require("./pair-map");
const rim_look_1 = require("./rim-look");
const sim_1 = require("./sim");
/**
 * CRASH MARKS, X4's web (TURNS-AND-CRASHES.md; Luke, 2026-12-11: "future or past collisions"): on the universe's web, late in the
 * cycle, a red `x` on a galaxy a great hole will take within two minutes of the real clock, and a purple one where one went in
 * the last two minutes. From zoom 3 up, never in POINT B (nothing changes there), at most 8 of each colour, the ones nearest the
 * middle of the view. `swallow` is a share of the cycle (rails.ts), so the time left is `(swallow - f)` cycles at the cycle's own
 * length: one compare a dot, and only the few inside the window are put on the screen.
 */
exports.WEB_LEAD_S = 120;
exports.WEB_ZOOM_FROM = 3;
exports.WEB_MOST = 8;
/** The galaxies of the web the holes take within `WEB_LEAD_S` real seconds, or took within it, on the screen (empty when it is not the time or place). */
function webMarksOf(state, env, minutes) {
    if ((0, sim_1.panesShown)(state) !== 1 || (0, cycle_1.scaleAt)(state.rails.f) < 1)
        return [];
    if (state.root.cam.z < exports.WEB_ZOOM_FROM)
        return [];
    const f = state.rails.f;
    if (f >= cycle_1.STILL_FROM)
        return [];
    const cycleS = Math.max(1, minutes) * 60;
    const column = state.cycle.swallow;
    const n = state.cycle.matter.n;
    const near = [];
    for (let i = 0; i < n; i += 1) {
        const share = column[i];
        if (!(share <= 1) || state.cycle.by[i] !== drawing_in_1.BY_HOLE)
            continue; // Infinity or NaN: never swallowed; and no hole takes what the edge of the dark does
        const left = (share - f) * cycleS;
        if (left > exports.WEB_LEAD_S || left < -exports.WEB_LEAD_S)
            continue; // a taken dot sits at its hole: that is where the purple one goes
        if ((0, pair_map_1.oneWith)(state, i) !== i)
            continue; // one with the galaxy it met (GALAXIES MEET): only that one is taken
        if (left <= 0 && (0, rim_look_1.holeThere)(state.cycle, f, state.cycle.owner[i]) === 0)
            continue; // (that hole has gone into the dark: nothing is drawn there)
        const p = (0, sim_1.dotAt)(state, i, env);
        if (p.x < 0 || p.x >= env.w || p.y < 0 || p.y >= env.h)
            continue;
        const words = (0, sim_1.swallowWords)(state, i);
        near.push({ dot: i, left, years: (share - f) * fate_1.YEARS_PER_CYCLE, x: p.x, y: p.y, knot: words.knot, kind: words.kind });
    }
    const mid = (m) => Math.hypot(m.x - env.w / 2, m.y - env.h / 2);
    const pick = (soon) => near
        .filter((m) => m.left > 0 === soon)
        .sort((p, q) => Math.round(mid(p)) - Math.round(mid(q)) || Math.abs(p.left) - Math.abs(q.left)) // nearest the middle, then the soonest or the latest (the taken ones of one hole sit on one place)
        .slice(0, exports.WEB_MOST);
    return [...pick(true), ...pick(false)];
}
