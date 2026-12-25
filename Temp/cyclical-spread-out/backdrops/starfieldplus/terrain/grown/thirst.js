"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.strongAt = exports.KNOWN = exports.LONG = void 0;
exports.bandsAt = bandsAt;
/**
 * THIRST (Luke, 2026-12-23: "i want a way of terrain gen that accounts for natural structures and biology and ecosytems"): where rain falls short, plants
 * help each other close by and rob each other farther off, so between grass and bare ground there is no blurred edge but a pattern of one wavelength: green
 * with gaps, bands lying across the slope like the lines of a map, lone spots, nothing (tiger bush: Niger, Somalia). Drawn hundreds of times larger than life.
 *
 * Near its beginning such a pattern is a sum of waves. So at places fixed to the ground stand short trains of waves, all of one length, each running uphill
 * (Lagae's sparse Gabor noise, 2009; made even by its own strength: Tricard's phasor noise, 2019; `Temp/living-ground/stripes.cjs` on
 * claude/laughing-tesla-a81b0e). A place adds up those near it, and `life.ts` `lives` moves the line over which it is green by how much better grass or
 * bare ground lives there. One place asked alone: no rounds, no margin, no joint. The places stand in a grid of space, not of a face: a cube's edge is nowhere.
 * Only + - * /, floor and sqrt, and the ground's own slope, in what decides land; no draw from a world's own dice.
 */
const finish_1 = require("../finish");
const noise_1 = require("../noise");
const planet_1 = require("../planet");
const under_1 = require("../under");
const life_1 = require("./life");
/** The switch. It works only where `GROWN.on` is on too, and a world keeps what it was made with (`World.thirst`). OFF: Luke sees a film first. */
life_1.GROWN.thirst = { on: false };
/** From one band to the next (radians). */
exports.LONG = 0.0028;
/** How far a train of waves reaches, and how far apart they stand (about twenty in reach of a place). */
const REACH = exports.LONG * 1.66;
const APART = exports.LONG * 0.66;
/** How steep the ground must be, broadly, for bands (radii a radian): none under the first, whole from the second. Water runs off no flatter ground in sheets, and there the edge stays as it is without this. */
const STEEP_NONE = 0.0012;
const STEEP_FULL = 0.0028;
/** How much of the ground round a place must fall one way (1: all of it, as steep as can be): ground that turns within a band's width has none. */
const ONE_WAY = 0.7;
const ONE_WAY_FULL = 0.92;
/** The fineness the broad slope is read at, over several bands (coarser than `biome.ts` BIOME_FOOTPRINT): trains side by side then agree on the way, and bands run on. */
const BROAD = 0.012;
/** On land grown by rain: its middle fineness, whole (wherever a band is drawn the land is here finer still). */
const GROWN_BROAD = 0.0062;
/**
 * ONE LAND AT EVERY HEIGHT (Luke, 2026-12-23: "when zooming in a lot of structure changes and pops in"). A tile knows of the bands from two and a half samples a wave; farther off the belt is one
 * middle tone (`life.ts` `lives`). How plainly they show is not the tile's to say: `strongAt`.
 */
exports.KNOWN = exports.LONG / 2.5;
/**
 * AN EDGE MEANS SOMETHING (docs/lanes/lands-together/, 4): how strongly the bands stand out goes evenly with how large one is in the picture, 0 to 1, by how much ground a cell of it covers (radians): nothing while a band
 * and the gap after it take under SMALL cells (coarser tiles don't know of them), all of it from LARGE. So all of a place comes in together, and near and far pass into each other with no line.
 */
const SMALL = 12;
const LARGE = 46;
const strongAt = (fp) => {
    const s = (exports.LONG / fp - SMALL) / (LARGE - SMALL);
    return s <= 0 ? 0 : s >= 1 ? 1 : s;
};
exports.strongAt = strongAt;
/** From farther off only the slope at the place itself is asked, not the trains round it: this steep it has no bands, and this steep it has all. */
const ALONE_NONE = 0.0021;
const ALONE_FULL = 0.0032;
/**
 * FEWER OF THEM, AND UNEVEN (docs/lanes/lands-together/, 4): bands need ground that sheds its rain in sheets, and only some of it has such a skin: patches some eight bands across (how long the noise's wave is),
 * between them grass and bare ground meet as anywhere. Hard by the line where the two live as well as each other nearly any skin will do (EASY); the farther from it, the better it must be (HARD), so the bands keep
 * to that line and are no spots strewn over the green. And where the ground takes water faster the next band stands nearer: so much either way, slowly over the
 * ground and a little from train to train, which is where one band ends and another begins.
 */
const PATCH = 0.026;
const PATCH_FULL = 0.3;
const EASY = 0.36;
const HARD = 1.15;
const UNEVEN = 0.34;
const UNEVEN_LONG = 0.008;
const UNLIKE = 0.22;
const skinAt = (w, x, y, z, far) => (0, life_1.smooth)(0, PATCH_FULL, (0, noise_1.snoise)(w.warpNoise, x / PATCH + 31.7, y / PATCH - 12.9, z / PATCH + 4.4) + EASY - HARD * far);
const EACH = 8;
const MANY = Math.ceil(2 / APART) + 4;
const MOST = 6000;
const ONES = new Map();
const ROUNDS = new Map();
let of = null;
/** Which land what is kept here was read off (-1: today's; else which of `landUnder.turn`). */
let land = -1;
/** The one train of a cell of space, if the sphere passes by it: a point of the cell, taken if it lies in a shell as thick as a cell, brought down to the ground (so they are as many everywhere). */
function trainOf(w, key) {
    const had = ONES.get(key);
    if (had !== undefined)
        return had;
    const i = key % MANY;
    const j = Math.floor(key / MANY) % MANY;
    const k = Math.floor(key / (MANY * MANY));
    const part = (n) => (0, noise_1.hash32)(w.seed, key, n) / 4294967296;
    const x = (i + part(1)) * APART - 1 - 2 * APART;
    const y = (j + part(2)) * APART - 1 - 2 * APART;
    const z = (k + part(3)) * APART - 1 - 2 * APART;
    const l = Math.sqrt(x * x + y * y + z * z);
    let t = null;
    if (l > 1 - APART / 2 && l <= 1 + APART / 2) {
        t = new Float64Array(EACH);
        t[0] = x / l;
        t[1] = y / l;
        t[2] = z / l;
        (0, under_1.lieOf)(w, t[0], t[1], t[2], BROAD, GROWN_BROAD);
        const s = Math.sqrt(planet_1.OUT[1] * planet_1.OUT[1] + planet_1.OUT[2] * planet_1.OUT[2] + planet_1.OUT[3] * planet_1.OUT[3]);
        t[7] = (0, life_1.smooth)(STEEP_NONE, STEEP_FULL, s * planet_1.RELIEF);
        const long = exports.LONG * (1 + UNEVEN * (0, noise_1.snoise)(w.warpNoise, t[0] / UNEVEN_LONG - 7.1, t[1] / UNEVEN_LONG + 2.3, t[2] / UNEVEN_LONG + 19.4) + UNLIKE * (part(5) - 0.5));
        if (s > 0)
            for (let n = 0; n < 3; n += 1)
                t[3 + n] = planet_1.OUT[1 + n] / s / long;
        t[6] = part(4);
    }
    ONES.set(key, t);
    return t;
}
/** The ground is read here in the middle of another place's own reading: what that left behind is kept, and put back. */
const KEEP = new Float64Array(12 + under_1.UNDER.length);
function keep() {
    KEEP.set(planet_1.OUT);
    KEEP.set(finish_1.RAW, 8);
    KEEP[11] = finish_1.BRUSH_ROCK[0];
    KEEP.set(under_1.UNDER, 12);
}
function putBack() {
    for (let n = 0; n < planet_1.OUT.length; n += 1)
        planet_1.OUT[n] = KEEP[n];
    for (let n = 0; n < 3; n += 1)
        finish_1.RAW[n] = KEEP[8 + n];
    finish_1.BRUSH_ROCK[0] = KEEP[11];
    for (let n = 0; n < under_1.UNDER.length; n += 1)
        under_1.UNDER[n] = KEEP[12 + n];
}
/** Every train that may reach into a cell of space, one after another. */
function trainsBy(w, i, j, k) {
    const key = (k * MANY + j) * MANY + i;
    const had = ROUNDS.get(key);
    if (had !== undefined)
        return had;
    if (ONES.size > 8 * MOST)
        ONES.clear();
    if (ROUNDS.size > MOST)
        ROUNDS.clear();
    keep();
    const found = [];
    const far = Math.ceil(REACH / APART);
    for (let c = -far; c <= far; c += 1)
        for (let b = -far; b <= far; b += 1)
            for (let a = -far; a <= far; a += 1) {
                // (Only cells the shell can pass through.)
                const x = (i + a + 0.5) * APART - 1 - 2 * APART;
                const y = (j + b + 0.5) * APART - 1 - 2 * APART;
                const z = (k + c + 0.5) * APART - 1 - 2 * APART;
                const l = Math.sqrt(x * x + y * y + z * z);
                if (l < 1 - 1.4 * APART || l > 1 + 1.4 * APART)
                    continue;
                const t = trainOf(w, ((k + c) * MANY + j + b) * MANY + i + a);
                if (t === null)
                    continue;
                // (Too far to reach any place of this cell: its middle is no more than 0.87 of a cell from any.)
                const dx = t[0] - ((i + 0.5) * APART - 1 - 2 * APART);
                const dy = t[1] - ((j + 0.5) * APART - 1 - 2 * APART);
                const dz = t[2] - ((k + 0.5) * APART - 1 - 2 * APART);
                if (dx * dx + dy * dy + dz * dz > (REACH + 0.87 * APART) * (REACH + 0.87 * APART))
                    continue;
                for (let n = 0; n < EACH; n += 1)
                    found.push(t[n]);
            }
    const all = Float64Array.from(found);
    putBack();
    ROUNDS.set(key, all);
    return all;
}
/** A wave by how many turns it is along: 1 at none, -1 at a half (a curve in place of the cosine, within 2 of 100 of it). */
const wave = (turns) => {
    const t = 4 * Math.abs(turns - Math.floor(turns) - 0.5) - 1;
    return t * (1.5 - 0.5 * t * t);
};
/** The pattern at a place: 1 in the middle of a band, -1 midway between two, 0 where there is none (too flat, a crest, no skin, seen from too far). `far`: how far it is from living as well as each other there (0), to the belt's end (1). */
function bandsAt(w, x, y, z, fp, far = 0) {
    const apart = fp / Math.max(Math.abs(x), Math.abs(y), Math.abs(z));
    life_1.WHOLE[1] = apart <= exports.KNOWN ? 1 : 0;
    life_1.WHOLE[0] = 0;
    const skin = far >= (1 + EASY) / HARD ? 0 : skinAt(w, x, y, z, far);
    if (skin <= 0)
        return 0;
    if (life_1.WHOLE[1] === 0) {
        keep();
        (0, under_1.lieOf)(w, x, y, z, BROAD, GROWN_BROAD);
        life_1.WHOLE[0] = skin * (0, life_1.smooth)(ALONE_NONE, ALONE_FULL, Math.sqrt(planet_1.OUT[1] * planet_1.OUT[1] + planet_1.OUT[2] * planet_1.OUT[2] + planet_1.OUT[3] * planet_1.OUT[3]) * planet_1.RELIEF);
        putBack();
        return 0;
    }
    const now = under_1.landUnder.on ? under_1.landUnder.turn : -1;
    if (of !== w || land !== now) {
        land = now;
        ONES.clear();
        ROUNDS.clear();
        of = w;
    }
    const near = trainsBy(w, Math.floor((x + 1) / APART) + 2, Math.floor((y + 1) / APART) + 2, Math.floor((z + 1) / APART) + 2);
    let re = 0;
    let im = 0;
    let strong = 0;
    let all = 0;
    let ux = 0;
    let uy = 0;
    let uz = 0;
    for (let n = 0; n < near.length; n += EACH) {
        const dx = x - near[n];
        const dy = y - near[n + 1];
        const dz = z - near[n + 2];
        const d = 1 - (dx * dx + dy * dy + dz * dz) / (REACH * REACH);
        if (d <= 0)
            continue;
        const much = d * d * d;
        all += much;
        const m = much * near[n + 7];
        if (m <= 0)
            continue;
        const turns = dx * near[n + 3] + dy * near[n + 4] + dz * near[n + 5] + near[n + 6];
        re += m * wave(turns);
        im += m * wave(turns - 0.25);
        strong += m * m;
        ux += m * near[n + 3];
        uy += m * near[n + 4];
        uz += m * near[n + 5];
    }
    if (strong <= 0)
        return 0;
    // How steep it is round here, and all one way: over a crest, a hollow or crumpled ground the ways cancel, and no band is drawn.
    const one = (0, life_1.smooth)(ONE_WAY, ONE_WAY_FULL, (Math.sqrt(ux * ux + uy * uy + uz * uz) * exports.LONG) / all);
    life_1.WHOLE[0] = one * skin;
    return (one * skin * re) / Math.sqrt(re * re + im * im + 0.25 * strong);
}
