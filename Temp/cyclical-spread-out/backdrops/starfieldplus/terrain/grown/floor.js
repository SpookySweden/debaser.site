"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.LEFT = void 0;
exports.leftAt = leftAt;
/**
 * WHAT A SHRUNKEN SEA LEFT (docs/lanes/seas-that-shrink/): which ground lies on the floor of a sea that fell (`seas.ts`), told in the dried sea's own words (`dry.ts` `LAID`, `layAt`:
 * mud and its cracks, salt and its ridges, the pink and the red). One number decides, how deep the sea was at a place before it fell, seen broadly, so no speck of one ground lies in
 * another. How much water is left decides what lies round it: a third or more, blue still, with a thin pale rim; to a tenth, brine with a white one; less, salt, and life in it.
 *
 * `biome.ts` asks it before its own table, `tiles.ts` adds the relief it leaves. (It reads `planet.ts` only inside a function: they load in a ring.)
 */
const planet_1 = require("../planet");
const dry_1 = require("./dry");
const seas_1 = require("./seas");
const smooth = (a, b, v) => {
    const t = Math.min(1, Math.max(0, (v - a) / (b - a)));
    return t * t * (3 - 2 * t);
};
/** Whether the last place asked is a dried floor (tiles.ts: its relief is in `RELIEF_LAID`, no dunes blow over it, and its height is never under the water's). */
exports.LEFT = { floor: false };
/** How broadly the old depth is seen (radians); of a sea that fell by little, more broadly: the world's coasts wander up and down by half as much as that, and its floor was all crumbs of mud and salt. */
const BROAD = 0.006;
const BROADEST = 0.022;
const broadOf = (fell) => BROAD + (BROADEST - BROAD) * smooth(0.3, 0.12, fell);
/** No floor lies higher than this. */
const FLOOR_MOST = 0.02;
/** Brine with less of its water than this is dark; and under this depth, too. */
const BRINE_FROM = 3;
const SALT_FROM = 10;
const BRINE_DARK = 0.07;
/** Near the last water its rims go by the water's own line, not by the broad depth: by so much of the way down at the most. */
const AS_IT_LIES = 0.12;
/** The mud has settled finer and darker from this much of its way down: the one old waterline seen from afar. */
const SILT_FROM = 0.5;
/** How thick the mud is, 0 to 1, by how much of the way from the old shore to the salt. */
const mudOf = (q) => (q <= 0 ? 0 : q >= 1 ? 1 : q * Math.sqrt(q));
/** The kind of ground at a place whose height is `h` now, looked at `fp` radians fine, warmed to `heat` degrees; null: no dried floor nor brine, but whatever else is there. */
function leftAt(w, x, y, z, h, fp, heat) {
    exports.LEFT.floor = false;
    const { seas } = w;
    if (seas === undefined || h > FLOOR_MOST || !(0, seas_1.fallAt)(seas, x, y, z, true) || seas_1.FALLEN[1] < 0.5 || seas_1.FALLEN[10] < 0)
        return null;
    const o = seas_1.FALLEN[10] * seas_1.EACH;
    const { each } = seas;
    const l = seas_1.FALLEN[0];
    if (each[o + seas_1.IS.FELL] <= 0)
        return null;
    const less = each[o + seas_1.IS.LESS];
    if (h < 0 && each[o + seas_1.IS.GONE] === 0)
        return less < BRINE_FROM || heat < 0 ? null : h < -BRINE_DARK ? 'BRINE_DEEP' : 'BRINE';
    const [lx, ly, lz] = [seas_1.FALLEN[3], seas_1.FALLEN[4], seas_1.FALLEN[5]];
    const broad = broadOf(each[o + seas_1.IS.FELL]);
    const d = -(0, planet_1.sampleBefore)(w, x, y, z, fp > broad ? fp : broad, true);
    if (d <= 0)
        return null;
    exports.LEFT.floor = true;
    dry_1.RELIEF_LAID.fill(0);
    if (heat < 0)
        return 'COLD_DESERT';
    const salt = each[o + seas_1.IS.SALT];
    const [dx, dy, dz] = [-planet_1.OUT[1], -planet_1.OUT[2], -planet_1.OUT[3]];
    let q = d / l;
    if (each[o + seas_1.IS.GONE] === 0) {
        const lies = Math.min(1, Math.max(0, 1 - h / seas_1.LIP));
        const by = Math.max(-AS_IT_LIES, Math.min(AS_IT_LIES, lies - q));
        q = Math.min(0.9999, q + by * smooth(0.6, 0.9, q > lies ? q : lies));
    }
    // (Of a sea that is gone nothing lies past the salt.)
    const span = each[o + seas_1.IS.GONE] === 1 ? 3 * Math.max(0.2, each[o + seas_1.IS.DEEP] / l - salt) : 1 - salt;
    dry_1.LAID.way = (q - salt) / span;
    dry_1.LAID.waySlope[0] = (dx - q * lx) / l / span;
    dry_1.LAID.waySlope[1] = (dy - q * ly) / l / span;
    dry_1.LAID.waySlope[2] = (dz - q * lz) / l / span;
    dry_1.LAID.mud = mudOf(q / salt);
    const byMud = q < salt ? (1.5 * Math.sqrt(q / salt)) / (salt * l) : 0;
    dry_1.LAID.mudSlope[0] = byMud * dx;
    dry_1.LAID.mudSlope[1] = byMud * dy;
    dry_1.LAID.mudSlope[2] = byMud * dz;
    const steep = Math.max(0.05, Math.sqrt(dx * dx + dy * dy + dz * dz));
    dry_1.LAID.shore = d / steep;
    dry_1.LAID.shoreSlope[0] = dx / steep;
    dry_1.LAID.shoreSlope[1] = dy / steep;
    dry_1.LAID.shoreSlope[2] = dz / steep;
    dry_1.LAID.deep = 0;
    dry_1.LAID.salty = less >= SALT_FROM;
    dry_1.LAID.thin = true;
    const silt = q > salt * SILT_FROM;
    const kind = (0, dry_1.layAt)(w, x, y, z, fp, (cx, cy, cz) => {
        if (!(0, seas_1.fallAt)(seas, cx, cy, cz, false) || seas_1.FALLEN[10] < 0)
            return 0;
        const [fell, own] = [seas_1.FALLEN[0], seas_1.FALLEN[10] * seas_1.EACH];
        return mudOf(-(0, planet_1.sampleBefore)(w, cx, cy, cz, broadOf(each[own + seas_1.IS.FELL]), false) / Math.max(1e-6, fell * each[own + seas_1.IS.SALT]));
    });
    dry_1.LAID.salty = true;
    dry_1.LAID.thin = false;
    // (Dried mud has cracks a little darker than itself where they are only just wide enough to be seen.)
    return kind === 'MUD' ? (silt ? 'SILT' : 'MUD') : kind === 'RUST' || (kind === 'DUNES' && silt) ? 'CRACK' : kind === 'DUNES' ? 'SILT' : kind;
}
