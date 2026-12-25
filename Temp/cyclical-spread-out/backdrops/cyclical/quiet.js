"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.quietOf = quietOf;
exports.quietReadings = quietReadings;
const layout_1 = require("./layout");
const KEPT = { systems: null, k: -1, shown: -1, quiet: null };
/** The visited sun `k`'s three nearest among the first `shown`, and how lonely that makes it: null with fewer than two suns. */
function quietOf(systems, k, shown) {
    if (KEPT.systems === systems && KEPT.k === k && KEPT.shown === shown)
        return KEPT.quiet;
    const at = systems[k];
    let quiet = null;
    if (at !== undefined) {
        let a = Infinity;
        let b = Infinity;
        let c = Infinity;
        const n = Math.min(shown, systems.length);
        for (let j = 0; j < n; j += 1) {
            if (j === k)
                continue;
            const s = systems[j];
            const d = (s.x - at.x) ** 2 + (s.y - at.y) ** 2 + (s.z - at.z) ** 2;
            if (d < c) {
                c = d;
                if (c < b)
                    [b, c] = [c, b];
                if (b < a)
                    [a, b] = [b, a];
            }
        }
        if (Number.isFinite(a)) {
            // With fewer than three others it is as lonely as can be, as the layout counts it (layout.ts).
            const mean = Number.isFinite(c) ? (Math.sqrt(a) + Math.sqrt(b) + Math.sqrt(c)) / 3 : layout_1.BY_PLACE.lonelyFar;
            const lonely = Math.max(0, Math.min(1, (mean - layout_1.BY_PLACE.lonelyNear) / (layout_1.BY_PLACE.lonelyFar - layout_1.BY_PLACE.lonelyNear)));
            quiet = { lonely, nearestLy: Math.sqrt(a) * layout_1.LY_PER_UNIT, thirdLy: Number.isFinite(c) ? Math.sqrt(c) * layout_1.LY_PER_UNIT : Infinity };
        }
    }
    Object.assign(KEPT, { systems, k, shown, quiet });
    return quiet;
}
/** The quiet readings for the label: `lonely` and the third nearest's light-years (the nearest is structure.ts's `next-ly`). */
function quietReadings(systems, visit, shown) {
    if (visit === null || visit.heart !== undefined)
        return [];
    const q = quietOf(systems, visit.system, shown);
    if (q === null)
        return [];
    const out = [{ id: 'lonely', label: 'LONELY', value: q.lonely, most: 1, quiet: true }];
    if (Number.isFinite(q.thirdLy))
        out.push({ id: 'near3-ly', label: 'THIRD SUN', value: q.thirdLy, most: Math.max(1, q.thirdLy), quiet: true });
    return out;
}
