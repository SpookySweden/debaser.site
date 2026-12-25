"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.LAYER = exports.serves = exports.kindOfTop = void 0;
exports.leadsOfMetre = leadsOfMetre;
exports.layersFor = layersFor;
/**
 * THE LAND'S RECORD at METRE (docs/lanes/land-record/BRIEF.md, 5.4): what lies on its ground, by the shares of the level above. METRE's own sums say WHERE rock looks out, where it is wet, where bare; the parent's shares say HOW MUCH (`shares.ts`, as at
 * every level). What METRE said is kept wherever it is among what was dealt; where it isn't, the ground's layers are changed as little as makes them the other kind, so whoever draws from the layers draws the same land.
 * Rivers, their gravel and their sand are lines: they aren't dealt. Nothing on the site reads this yet.
 */
const shares_1 = require("../grown/shares");
const make_1 = require("./make");
const ball_1 = require("../grown/ball");
/** Of which kind each of METRE's tops is; `null`: a river's or the sea's own, not dealt. */
const OF = {
    [make_1.LIES.ROCK]: shares_1.K.ROCK, [make_1.LIES.GRAVEL]: null, [make_1.LIES.SCREE]: shares_1.K.SCREE, [make_1.LIES.SAND]: shares_1.K.SAND, [make_1.LIES.SOIL]: shares_1.K.SOIL, [make_1.LIES.GRASS]: shares_1.K.MEADOW, [make_1.LIES.DRY]: shares_1.K.MEADOW, [make_1.LIES.HEATH]: shares_1.K.MEADOW, [make_1.LIES.SEDGE]: shares_1.K.MEADOW, [make_1.LIES.REED]: shares_1.K.MARSH,
    [make_1.LIES.SNOW]: shares_1.K.SNOW, [make_1.LIES.ICE]: shares_1.K.ICE, [make_1.LIES.LAVA]: shares_1.K.ROCK, [make_1.LIES.DUST]: shares_1.K.SOIL, [make_1.LIES.MAT]: shares_1.K.MOSS, [make_1.LIES.SEA]: null, [make_1.LIES.LAKE]: null,
};
const kindOfTop = (lies) => OF[lies & 127] ?? null;
exports.kindOfTop = kindOfTop;
/** Would METRE's own top do for a dealt kind? (A meadow holds straw, heath and sedge as well: the map's meadow is their mixture.) */
const serves = (lies, kind) => { const l = lies & 127; return (0, exports.kindOfTop)(l) === kind || (kind === shares_1.K.STRAW && (l === make_1.LIES.DRY || l === make_1.LIES.HEATH)) || (kind === shares_1.K.MARSH && l === make_1.LIES.SEDGE) || (kind === shares_1.K.CRUST && (l === make_1.LIES.DRY || l === make_1.LIES.SOIL)) || ((kind === shares_1.K.BROAD || kind === shares_1.K.NEEDLE) && l >= make_1.LIES.GRASS && l <= make_1.LIES.REED); };
exports.serves = serves;
/** What METRE's piece says for the dealing: leads (WIDE by WIDE by LAND_KINDS) and what isn't dealt. `crowns`: KEEPS by KEEPS, 1 where a tree's crown stands over the ground; `fray`: an even wander, -1 to 1, some metres wide. */
function leadsOfMetre(p, crowns, fray) {
    const leads = new Float32Array(shares_1.WIDE * shares_1.WIDE * shares_1.LAND_KINDS), water = new Uint8Array(shares_1.WIDE * shares_1.WIDE);
    for (let y = 0; y < shares_1.WIDE; y += 1)
        for (let x = 0; x < shares_1.WIDE; x += 1) {
            const w = y * shares_1.WIDE + x, k = w * shares_1.LAND_KINDS, o = (y - shares_1.REACH + ball_1.EDGE) * ball_1.KEEPS + x - shares_1.REACH + ball_1.EDGE, own = (0, exports.kindOfTop)(p.lies[o]), wet = p.wet[o] / 255, soil = p.soil[o] / 1000, f = fray[w];
            if (own === null) {
                water[w] = shares_1.K.FRESH;
                continue;
            }
            // (Rock looks out where the soil is thinnest, first where METRE has it bare; the fray only bends the edge.)
            leads[k + shares_1.K.ROCK] = (own === shares_1.K.ROCK ? 1.2 : -1.5 - 12 * Math.min(0.4, soil)) + 1.8 * f;
            leads[k + shares_1.K.SCREE] = (own === shares_1.K.SCREE ? 1.5 : -4 - 10 * Math.min(0.4, soil)) + f;
            leads[k + shares_1.K.SOIL] = (own === shares_1.K.SOIL ? 1.2 : -1.5 - 8 * Math.min(0.4, soil)) - 1.8 * f;
            leads[k + shares_1.K.SNOW] = own === shares_1.K.SNOW ? 2 : -4 + f;
            leads[k + shares_1.K.SAND] = own === shares_1.K.SAND ? 3 : 0;
            leads[k + shares_1.K.STRAW] = 9 * (0.4 - wet) + 1.5 * f;
            leads[k + shares_1.K.MARSH] = 14 * (wet - 0.7) + f;
            leads[k + shares_1.K.MOSS] = 3 * (0.5 - soil) + 1.5 * f;
            leads[k + shares_1.K.CRUST] = 6 * (0.35 - wet) - f;
            leads[k + shares_1.K.BROAD] = leads[k + shares_1.K.NEEDLE] = (crowns[o] ? 4 : -1) + 0.5 * f;
            leads[k + shares_1.K.MEADOW] = own === shares_1.K.MEADOW ? 1 : 0;
        }
    for (let k = 0; k < leads.length; k += 1)
        leads[k] = Math.round(leads[k] * 512) / 512;
    return { leads, water };
}
/** The layers of one sample made into those of a kind: soil, sand, gravel (metres), wetness. What METRE says is moved no farther than it must. */
exports.LAYER = { soil: 0, sand: 0, gravel: 0, wet: 0 };
function layersFor(kind) {
    const o = exports.LAYER, between = (v, a, b) => (v < a ? a : v > b ? b : v);
    if (kind === shares_1.K.ROCK) {
        o.soil = 0;
        o.sand = 0;
        o.gravel = 0;
    }
    else if (kind === shares_1.K.SCREE) {
        o.soil = 0;
        o.sand = 0;
        o.gravel = Math.max(o.gravel, 0.4);
    }
    else if (kind === shares_1.K.SAND) {
        o.soil = 0;
        o.sand = Math.max(o.sand, 0.5);
    }
    else if (kind === shares_1.K.SOIL) {
        o.soil = 0.052;
        o.sand = 0;
    }
    else if (kind === shares_1.K.STRAW || kind === shares_1.K.CRUST) {
        o.soil = Math.max(o.soil, 0.24);
        o.wet = Math.min(o.wet, 0.2);
    }
    else if (kind === shares_1.K.MARSH) {
        o.soil = Math.max(o.soil, 0.3);
        o.wet = Math.max(o.wet, 0.86);
    }
    else if (kind === shares_1.K.MEADOW || kind === shares_1.K.BROAD || kind === shares_1.K.NEEDLE) {
        o.soil = Math.max(o.soil, 0.3);
        o.wet = between(o.wet, 0.42, 0.72);
    }
}
