"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.SHADOW_WHOLE = exports.SHADOW_FROM = exports.SHADOW = exports.PATTERN_OF = exports.GREENS = void 0;
exports.kindsOn = kindsOn;
exports.kindsSteps = kindsSteps;
exports.fourInks = fourInks;
/**
 * TERRAIN READABLE (Luke, 2026-12-22: "its really buggy and messy looking especially in motion, and with the shadows and clouds, the terrain
 * itself is also not readable yet"; "i like the geometry"): the same ground, read at a glance and staying put as the view moves. SHAPE FIRST:
 * the shape is clean and still, its skin never hides it. In order of loudness: water against land, a lit slope against a shaded one, height,
 * the kind of ground, the weather. This file holds the colours' and patterns' side of it; globe.ts draws with it (`read` there):
 *   - nothing on the ground is dithered against the screen: a tone is a flat step, a kind's edge is worked out for every cell from the tile's own
 *     samples, so both sit on the ground;
 *   - a world shows at most four land colours and two of water (`fourInks`): its kinds share the colour of their family (green, dry, rock, cold)
 *     and are told apart by the pattern lying on them (`PATTERN_OF`);
 *   - the clouds look as they did (Luke: "the clouds actually look okay"); their shadow is one steady kind of its own.
 */
const engine_1 = require("../../engine");
const biome_1 = require("./biome");
const frost_1 = require("./grown/frost");
const palette_1 = require("./palette");
const planet_1 = require("./planet");
/** What grows. */
const GREEN = [biome_1.BIOME.GRASS, biome_1.BIOME.FOREST, biome_1.BIOME.BOREAL, biome_1.BIOME.JUNGLE, biome_1.BIOME.WETLAND];
const DRY = [biome_1.BIOME.SAND, biome_1.BIOME.SAVANNA, biome_1.BIOME.HOT_DESERT, biome_1.BIOME.COLD_DESERT, biome_1.BIOME.TUNDRA, biome_1.BIOME.DUNES, biome_1.BIOME.SALT];
const COLD = [biome_1.BIOME.ICE, biome_1.BIOME.SNOW];
const COLD_ALL = new Set([...COLD, biome_1.BIOME.SEA_ICE]);
exports.GREENS = new Set([...GREEN, biome_1.BIOME.SAVANNA]);
/** The kinds with things standing or lying on them, drawn as clumps a tone darker, fixed to the ground: how much of it they cover (of 255). */
exports.PATTERN_OF = new Uint8Array(256);
for (const [b, share] of [[biome_1.BIOME.FOREST, 92], [biome_1.BIOME.JUNGLE, 128], [biome_1.BIOME.BOREAL, 64], [biome_1.BIOME.WETLAND, 40], [biome_1.BIOME.SAVANNA, 30], [biome_1.BIOME.TUNDRA, 40], [biome_1.BIOME.GRASS, 14], [biome_1.BIOME.COLD_DESERT, 28], [biome_1.BIOME.HOT_DESERT, 22], [biome_1.BIOME.BASALT, 34], [biome_1.BIOME.ASH, 24], [biome_1.BIOME.METAL, 16], [biome_1.BIOME.ICE, 18], [biome_1.BIOME.SNOW, 10]])
    exports.PATTERN_OF[b] = exports.PATTERN_OF[b + biome_1.BIOMES] = share;
// (THIRST's in-between kinds: the clumps of their two, by how much of each there is.)
for (const [b, green, bare, share] of biome_1.BELTS)
    exports.PATTERN_OF[b] = exports.PATTERN_OF[b + biome_1.BIOMES] = Math.round(exports.PATTERN_OF[green] * share + exports.PATTERN_OF[bare] * (1 - share));
/** GROWN.dunes: the bare ground between dunes is the dry ground's own ink, so much darker, and the tints between lie between. */
const SANDS = [[biome_1.BIOME.BARE, 0.82], [biome_1.BIOME.THIN_SAND, 0.88], [biome_1.BIOME.HALF_SAND, 0.94], [biome_1.BIOME.SALT_SAND, 1], [biome_1.BIOME.LOOSE_SAND, 1]];
const counts = new WeakMap();
/** How many points the kinds are counted at, spread evenly over the world. */
const COUNTED = 500;
/**
 * How much of each kind of ground a world has, by points of its own (worked out once, about a millisecond). Never off its baked tiles: what they
 * hold depends on whether its rivers were in yet, so the same world could come out in other colours.
 */
function kindsOn(w) {
    let count = counts.get(w);
    if (count === undefined) {
        const steps = kindsSteps(w);
        while (steps.next().done !== true)
            ;
        count = counts.get(w);
    }
    return count;
}
/** ...the same in small bites, while a world is made, once its means are (biome.ts `meansSteps`). */
function* kindsSteps(w) {
    if (counts.has(w))
        return;
    const count = new Uint32Array(biome_1.BIOMES);
    for (let n = 0; n < COUNTED; n += 1) {
        if (n > 0 && n % 20 === 0)
            yield;
        const y = 1 - (2 * (n + 0.5)) / COUNTED;
        const out = Math.sqrt(1 - y * y);
        const x = Math.cos(n * 2.399963) * out;
        const z = Math.sin(n * 2.399963) * out;
        const h = (0, planet_1.sampleBare)(w, x, y, z, 0.02, true);
        count[(0, biome_1.biomeAt)(w, x, y, z, h, (0, biome_1.slopeOfOut)() * (w.eight ? 3 : 1))] += 1;
    }
    counts.set(w, count);
}
/** The commonest of a family on this world (by the counts), or -1 where it has none of it. */
function commonest(family, count) {
    let best = -1;
    for (const b of family)
        if (count[b] > 0 && (best < 0 || count[b] > count[best]))
            best = b;
    return best;
}
/**
 * The palette (palette.ts `huedPaletteOf`'s two halves) with each family in one ink, its commonest kind's, and the steps between the tones made
 * stronger. `count`: how much there is of each kind (`kindsOn`). On a graded world (hue.ts) the coloured half is one ink for
 * all its low ground, and rock and snow stay natural, so the two halves together are still four. An EYE world keeps its rings' own colours.
 */
function fourInks(w, pal, hue, count, palette, white) {
    const out = Uint32Array.from(pal);
    if (w.kind !== 'eye') {
        const green = commonest(GREEN, count);
        const dry = commonest(DRY, count);
        // (Snow's own ink for all of the cold, whichever there is more of: the one made for his eyes, palette.ts SOFT.)
        const cold = biome_1.BIOME.SNOW;
        const low = green >= 0 && (dry < 0 || count[green] >= count[dry]) ? green : dry;
        const take = (to, from) => {
            for (let n = 0; n < palette_1.TONES; n += 1)
                out[to * palette_1.TONES + n] = pal[from * palette_1.TONES + n];
        };
        for (const [family, own] of [[GREEN, green], [DRY, dry], [COLD, cold]]) {
            // (A SALT world's pan and its sand are two of its three colours, both dry.)
            if (own < 0 || (w.kind === 'salt' && family === DRY))
                continue;
            for (const b of family) {
                // (THE SEAS THAT SHRINK: the salt round one's last water is white beside the sand.)
                if (b === biome_1.BIOME.SALT && w.seas !== undefined)
                    continue;
                take(b, own);
                take(b + biome_1.BIOMES, hue.look === 'graded' ? (family === COLD ? own : low + biome_1.BIOMES) : own + biome_1.BIOMES);
            }
        }
        // (GROWN.dunes: the bare ground between dunes is the dry ground's own ink, darker, and the tints between lie between.)
        for (const [b, dark] of SANDS)
            for (const half of [0, biome_1.BIOMES])
                for (let n = 0; n < palette_1.TONES; n += 1)
                    out[(b + half) * palette_1.TONES + n] = (0, engine_1.shade)(out[(biome_1.BIOME.DUNES + half) * palette_1.TONES + n], dark);
        if (hue.look === 'graded')
            take(biome_1.BIOME.ROCK + biome_1.BIOMES, biome_1.BIOME.ROCK);
        // Two of water: the open sea one ink, the shallows (and rivers and lakes) the other.
        // (But the last pool of a dried sea, grown/dry.ts, is the dark eye of its pan.)
        if (!(0, palette_1.isDried)(w))
            for (const half of [0, biome_1.BIOMES])
                take(biome_1.BIOME.DEEP + half, biome_1.BIOME.SEA);
        // (And its ice, on land or water, one white: a frozen sea is only a water of its own on a world frozen over.)
        if (w.kind !== 'ice')
            for (const half of [0, biome_1.BIOMES])
                take(biome_1.BIOME.SEA_ICE + half, cold);
    }
    const blue = palette['royal-blue'] ?? out[biome_1.BIOME.SEA * palette_1.TONES + 2];
    for (let b = 0; b < biome_1.BIOMES * 2; b += 1) {
        const kind = b % biome_1.BIOMES;
        if (palette_1.GLOWS.has(kind))
            continue;
        const k = b * palette_1.TONES;
        if (kind === biome_1.BIOME.SEA_ICE && (w.kind === 'ice' || w.kind === 'eye')) {
            // (Frozen water is still water: bluer than any ice that lies on land.)
            for (let n = 0; n < palette_1.TONES; n += 1)
                out[k + n] = (0, engine_1.mix)(out[k + n], (0, engine_1.shade)(blue, 0.5 + 0.25 * n), 0.34);
            continue;
        }
        if ((0, biome_1.isSea)(kind) && kind !== biome_1.BIOME.SEA_ICE)
            continue;
        // The tones in strong steps: a shaded face, the ground lying level, a face to the sun.
        const base = out[k + 2];
        out[k + 1] = (0, engine_1.mix)(out[k + 1], (0, engine_1.shade)(base, 0.54), 0.7);
        // (Snow and ice are held under white, for his eyes: palette.ts SOFT. Their level and lit tones stay where that puts them.)
        if (COLD_ALL.has(kind))
            continue;
        out[k + 2] = (0, engine_1.shade)(base, 0.86);
        // (The salt of a dried sea is a ring in its pan, not all of it: whiter lying level than a bare pan's, but under its lit tones and its ridges still.)
        if (kind === biome_1.BIOME.CRUST)
            out[k + 2] = base;
        else if (kind === biome_1.BIOME.SALT && (0, palette_1.hasFloors)(w))
            out[k + 2] = (0, engine_1.shade)(base, 0.94);
        // (Nor is any ground of a SALT world, whose pans fill a view: palette.ts SOFT_SALT.)
        if (w.kind === 'salt' || (0, palette_1.isDried)(w) || kind === biome_1.BIOME.CRUST || (kind === biome_1.BIOME.SALT && (0, palette_1.hasFloors)(w)))
            continue;
        out[k + 3] = (0, engine_1.mix)(out[k + 3], white, 0.12);
        out[k + 4] = (0, engine_1.mix)(out[k + 4], white, 0.34);
    }
    // (ICE: its shade is the blue grey of the open sky, never the brown of a rock or of its world's own colour.)
    if ((0, frost_1.isIced)(w)) {
        const cool = (0, frost_1.iceShade)(palette);
        for (const b of COLD)
            for (const half of [0, biome_1.BIOMES])
                for (let n = 0; n < palette_1.TONES; n += 1) {
                    const k = (b + half) * palette_1.TONES + n;
                    out[k] = n < 2 ? (0, palette_1.keepLight)(cool, out[k]) : w.kind === 'ice' ? (0, engine_1.mix)(out[k], (0, palette_1.keepLight)(cool, out[k]), frost_1.COOLS) : out[k];
                    // (The ice of a tongue is blue and a little darker than the snow about it; a frozen sea is bluer still.)
                    if (b === biome_1.BIOME.ICE && w.kind === 'ice')
                        out[k] = (0, engine_1.shade)((0, engine_1.mix)(out[k], (0, palette_1.keepLight)(blue, out[k]), frost_1.TONGUE_BLUE), frost_1.TONGUE_DARK);
                }
    }
    oldAndYoung(w, out, white);
    (0, palette_1.reefTones)(out);
    for (const half of [0, biome_1.BIOMES])
        (0, palette_1.mixBelts)(out, half * palette_1.TONES);
    return out;
}
/**
 * The three kinds that come of a world's years, in the same few inks. DROWNED (drowned.ts): its shallows paler than another sea's, so a lone rock stands in
 * a pale ring from orbit as from low down. SALT (salt.ts): SAND there is the lip along the top of an old shore, the sand's own colour in full light
 * whichever way it faces: each step has one lit edge over its dark face. SHATTERED (shattered.ts): one dark rock, paler where it is bare, and a seam of one
 * orange with one dull red beside it, by day as by night (in the tones of any ground a seam was crumbs of peach, orange and pink).
 */
const PALE_SHALLOWS = [0.12, 0.2, 0.3, 0.34, 0.38];
/** A SALT world's sand is this much deeper than a desert's, so its pans are the palest ground there under any sun. */
const DEEP_SAND = 0.8;
const LIP = 0.5;
const EVENING = 0.78;
const LIP_TONES = [0.4, 0.7, 1, 1, 1];
/** ...held where snow is (0.8 of white's light), for the same eyes. */
const LIP_MOST = 0.8;
const lightOf = (c) => 0.3 * (c & 255) + 0.59 * ((c >>> 8) & 255) + 0.11 * ((c >>> 16) & 255);
const softly = (c, white) => (0, engine_1.shade)(c, Math.min(1, (LIP_MOST * lightOf(white)) / Math.max(1, lightOf(c))));
/** How much paler a SHATTERED world's bare rock is than its dark one: one hue, so what is seen is the tilt. */
const BARE = [0.05, 0.1, 0.2, 0.24, 0.28];
function oldAndYoung(w, out, white) {
    for (const half of [0, biome_1.BIOMES]) {
        const at = (b) => (b + half) * palette_1.TONES;
        if (w.kind === 'drowned')
            for (let n = 0; n < palette_1.TONES; n += 1)
                out[at(biome_1.BIOME.SHELF) + n] = (0, engine_1.mix)(out[at(biome_1.BIOME.SHELF) + n], white, PALE_SHALLOWS[n]);
        if (w.kind === 'salt') {
            for (let n = 0; n < palette_1.TONES; n += 1)
                out[at(biome_1.BIOME.DUNES) + n] = (0, engine_1.shade)(out[at(biome_1.BIOME.DUNES) + n], DEEP_SAND);
            for (let n = 0; n < palette_1.TONES; n += 1)
                out[at(biome_1.BIOME.SAND) + n] = (0, engine_1.shade)(softly((0, engine_1.mix)(out[at(biome_1.BIOME.DUNES) + 3], white, LIP), white), LIP_TONES[n]);
        }
        // (THE DRIED SEA, grown/dry.ts: the lip of a crack catches the sun a little, never white: a net of bright dots lay along every one.)
        if ((0, palette_1.hasFloors)(w)) {
            // (Its floor is level, so toward evening all of it turns to its shaded tone along one straight line: that tone is near the lit one here, or the line reads as a great shadow.)
            for (const b of [biome_1.BIOME.MUD, biome_1.BIOME.SILT, ...((0, palette_1.isDried)(w) ? [biome_1.BIOME.DUNES] : []), biome_1.BIOME.SALT, biome_1.BIOME.CRUST, biome_1.BIOME.BLUSH, biome_1.BIOME.BLOOM])
                out[at(b) + 1] = (0, engine_1.shade)(out[at(b) + 2], EVENING);
            for (const b of [biome_1.BIOME.MUD, biome_1.BIOME.SILT])
                for (const n of [3, 4])
                    out[at(b) + n] = (0, engine_1.shade)(out[at(b) + 2], 1.07);
            const crack = (0, palette_1.isDried)(w) ? biome_1.BIOME.RUST : biome_1.BIOME.CRACK;
            out[at(crack) + 4] = out[at(crack) + 3];
        }
        // (GROWN.dunes on its old shores: the same tints between them as anywhere, of its own sand.)
        if (w.kind === 'salt')
            for (const [b, dark] of SANDS)
                for (let n = 0; n < palette_1.TONES; n += 1)
                    out[at(b) + n] = (0, engine_1.shade)(out[at(biome_1.BIOME.DUNES) + n], dark);
        if (w.kind === 'shattered')
            for (let n = 0; n < palette_1.TONES; n += 1) {
                out[at(biome_1.BIOME.BASALT) + n] = out[(biome_1.BIOME.BASALT + biome_1.BIOMES) * palette_1.TONES + n];
                out[at(biome_1.BIOME.ROCK) + n] = (0, engine_1.mix)(out[at(biome_1.BIOME.BASALT) + n], white, BARE[n]);
                if (n > 0)
                    for (const b of [biome_1.BIOME.LAVA, biome_1.BIOME.RUST])
                        out[at(b) + n] = out[at(b) + 2];
            }
    }
}
/** The shadow under a cloud: how much of the light it takes (half of that at its rim), and the cloud toward the sun (cover, as globe.ts `cloudAt` has it) it begins at and is whole from. */
exports.SHADOW = 0.36;
exports.SHADOW_FROM = 0.02;
exports.SHADOW_WHOLE = 0.09;
