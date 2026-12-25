"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.ownPart = void 0;
exports.ownInk = ownInk;
exports.learnInks = learnInks;
/**
 * THE NEAR WAYS, 4: ONE COLOUR, NEAR AND FAR. A world too far off to show its land is a dot of the mean of that land, as it will be seen close by: the terrain draws it, small, out of sight, once, and that mean is kept. There is no
 * second rule for the far one: `true-colour.ts` had one, and in one roll an ice world went from violet to green.
 *
 * Made for the worlds of the system one is in, one after another, a little a picture (a world's land is some hundred milliseconds' work: `terrain/globe.ts` makes it in slices), the one gone to first; and it comes in evenly.
 */
const engine_1 = require("../engine");
const fly_the_land_1 = require("../fly-the-land");
const edits_1 = require("./edits");
const terrain_1 = require("./terrain");
/** So many cells across its radius the hidden disc is; from so many sides it is looked at (a world turns, and its sides differ), after so many drawings of each, in which its land comes. */
const DISC = { r: 9, sides: 3, looks: 4 };
const SIDE = DISC.r * 2 + 6;
/** It comes in, in so many pictures. */
const COMES = 45;
/** The world followed goes on being looked at, so often (pictures), as it stands and is lit now: it turns, and its sides differ. Its ink goes after that by so much a picture. */
const AGAIN = 10;
const AFTER = 0.06;
const KNOWN = new WeakMap();
const cells = new Uint32Array(SIDE * SIDE);
/** A WORLD FROM AFAR: with FLY THE LAND's key, a world whose land it draws is a point of its own small ball's mean, as it stands now (null: another world's, or no key). */
const landInk = (state, k, p) => (fly_the_land_1.LAND.hand === null ? null : fly_the_land_1.LAND.hand.ink(state.terrain.worlds.get(`${k}:${p}:-1`)));
/** A world's ink from afar: the mean of its near disc as far as that is known (`was`: what it wore). */
function ownInk(state, k, p, was) {
    const land = landInk(state, k, p);
    if (land !== null)
        return land;
    const known = KNOWN.get(state)?.get(k * 16 + p);
    return known === undefined || known.part <= 0 ? was : known.part >= 1 ? known.ink : (0, engine_1.mix)(was, known.ink, known.part);
}
/** How much of a world's ink from afar is its own mean (its sun's colour is in that already). */
const ownPart = (state, k, p) => landInk(state, k, p) !== null ? 1 : KNOWN.get(state)?.get(k * 16 + p)?.part ?? 0;
exports.ownPart = ownPart;
/** A picture's share of it, for the system one is in. `first`: the world followed (-1: its sun). `resting`: nothing moves, so the others may be made too. `view`: what the terrain is drawn with there. `still`: at once. */
function learnInks(state, k, first, resting, still, view, posed) {
    const { planets } = state.systems[k];
    let all = KNOWN.get(state);
    if (all === undefined)
        KNOWN.set(state, (all = new Map()));
    for (const p of planets.keys()) {
        const one = all.get(k * 16 + p);
        if (one !== undefined && one.looks >= DISC.sides * DISC.looks && one.part < 1)
            one.part = still ? 1 : Math.min(1, one.part + 1 / COMES);
    }
    const wants = (p) => { const one = all.get(k * 16 + p); return planets[p] !== undefined && planets[p].gone !== true && (one === undefined || one.look !== edits_1.LOOK.version || (!one.none && one.looks < DISC.sides * DISC.looks)); };
    const mine = first < 0 ? undefined : all.get(k * 16 + first);
    if (mine !== undefined && mine.part > 0 && mine.look === edits_1.LOOK.version) {
        const world = still || (mine.again += 1) % AGAIN === 0 ? (0, terrain_1.terrainWorld)(state.terrain, state.systems, k, first) : null, pose = world === null ? null : posed(first);
        if (world !== null && pose !== null) {
            look(state, world, view(first), pose);
            const sum = [0, 0, 0, 0];
            dayOf(pose, sum);
            if (sum[3] > 12)
                mine.to = [sum[0] / sum[3], sum[1] / sum[3], sum[2] / sum[3]];
        }
        for (let c = 0; c < 3; c += 1)
            mine.at[c] += (mine.to[c] - mine.at[c]) * (still ? 1 : AFTER);
        mine.ink = (0, engine_1.pixel)(Math.round(mine.at[0]), Math.round(mine.at[1]), Math.round(mine.at[2]));
    }
    const p = first >= 0 && wants(first) ? first : resting ? [...planets.keys()].find(wants) ?? -1 : -1;
    if (p < 0)
        return;
    let known = all.get(k * 16 + p);
    if (known === undefined || known.look !== edits_1.LOOK.version)
        all.set(k * 16 + p, (known = { look: edits_1.LOOK.version, ink: known?.ink ?? 0, at: [0, 0, 0], to: [0, 0, 0], again: 0, part: 0, looks: 0, sum: [0, 0, 0, 0], none: false }));
    const world = (0, terrain_1.terrainWorld)(state.terrain, state.systems, k, p);
    if (world === null) {
        // (Not made yet; or one the terrain does not draw, a giant: its bands keep the ink they have.)
        if (state.terrain.worlds.has(`${k}:${p}:-1`))
            known.none = true;
        return;
    }
    const side = Math.floor(known.looks / DISC.looks);
    // (Lit as it is come to: its sun behind one, and off to a side.)
    const pose = { lx: 0.55, ly: -0.12, lz: -0.826, spin: (side * Math.PI * 2) / DISC.sides, tilt: 0 };
    look(state, world, view(p), pose);
    known.looks += 1;
    if (known.looks % DISC.looks !== 0)
        return;
    dayOf(pose, known.sum);
    if (known.looks < DISC.sides * DISC.looks)
        return;
    const [r, g, b, many] = known.sum;
    known.at = [r / many, g / many, b / many];
    known.to = [...known.at];
    known.ink = (0, engine_1.pixel)(Math.round(r / many), Math.round(g / many), Math.round(b / many));
    known.part = still ? 1 : 0.001;
}
/** A world drawn small, out of sight. */
function look(state, world, view, pose) {
    cells.fill(0);
    (0, terrain_1.terrainDraw)(state.terrain, world, cells, SIDE, SIDE, { ...view, ...pose, cx: SIDE / 2, cy: SIDE / 2, r: DISC.r, away: 60 });
}
/** What of it the day is on, added up. */
function dayOf({ lx, ly, lz }, sum) {
    for (let y = 0; y < SIDE; y += 1)
        for (let x = 0; x < SIDE; x += 1) {
            const [u, v] = [(x + 0.5 - SIDE / 2) / DISC.r, (y + 0.5 - SIDE / 2) / DISC.r], rest = 1 - u * u - v * v;
            if (rest < 0.05 || u * lx + v * ly - Math.sqrt(rest) * lz < 0.13)
                continue;
            const c = cells[y * SIDE + x];
            sum[0] += c & 255;
            sum[1] += (c >>> 8) & 255;
            sum[2] += (c >>> 16) & 255;
            sum[3] += 1;
        }
}
