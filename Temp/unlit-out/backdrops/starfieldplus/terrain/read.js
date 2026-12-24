"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.SHADOW_WHOLE = exports.SHADOW_FROM = exports.SHADOW = exports.PATTERN_OF = exports.GREENS = void 0;
exports.kindsOn = kindsOn;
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
        count = new Uint32Array(biome_1.BIOMES);
        for (let n = 0; n < COUNTED; n += 1) {
            const y = 1 - (2 * (n + 0.5)) / COUNTED;
            const out = Math.sqrt(1 - y * y);
            const x = Math.cos(n * 2.399963) * out;
            const z = Math.sin(n * 2.399963) * out;
            const h = (0, planet_1.sample)(w, x, y, z, 0.02, true);
            count[(0, biome_1.biomeAt)(w, x, y, z, h, (0, biome_1.slopeOfOut)() * (w.eight ? 3 : 1))] += 1;
        }
        counts.set(w, count);
    }
    return count;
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
            if (own < 0)
                continue;
            for (const b of family) {
                take(b, own);
                take(b + biome_1.BIOMES, hue.look === 'graded' ? (family === COLD ? own : low + biome_1.BIOMES) : own + biome_1.BIOMES);
            }
        }
        if (hue.look === 'graded')
            take(biome_1.BIOME.ROCK + biome_1.BIOMES, biome_1.BIOME.ROCK);
        // Two of water: the open sea one ink, the shallows (and rivers and lakes) the other.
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
        out[k + 3] = (0, engine_1.mix)(out[k + 3], white, 0.12);
        out[k + 4] = (0, engine_1.mix)(out[k + 4], white, 0.34);
    }
    return out;
}
/** The shadow under a cloud: how much of the light it takes (half of that at its rim), and the cloud toward the sun (cover, as globe.ts `cloudAt` has it) it begins at and is whole from. */
exports.SHADOW = 0.36;
exports.SHADOW_FROM = 0.02;
exports.SHADOW_WHOLE = 0.09;
