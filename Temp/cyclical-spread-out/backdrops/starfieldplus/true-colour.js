"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.worldKindOf = worldKindOf;
exports.hueWorldAt = hueWorldAt;
exports.faceInk = faceInk;
exports.trueInk = trueInk;
/**
 * TRUE COLOUR (Luke, 2026-12-11: "some planets and stars are changing colour entirely at a distance, its okay sometimes for
 * that to happen tho, like yellow to white"): a planet keeps one colour at every distance.
 *
 * A rocky planet you follow is drawn close up by TERRAIN, in natural land colours (Luke's "Natural, tinted"), so the dot it
 * was from afar, in an ink of its own off the colour wheel, was often another colour altogether: a pink dot, a green world.
 * So from afar it wears the hue of what it shows most of instead (its sea, its sand, its ice, its rock), as vivid as the ink
 * it would have had (coordinator-1211: "Keep it as vivid as today's dots, so a system seen from afar is still a colourful
 * one"). TERRAIN tints its land with that same ink, so worlds of one kind still come out apart, and a green world's sea and
 * forests together give it a teal of its own. Never the mean of everything: blue sea and tan sand make a grey of neither.
 *
 * THE HUE RULE (TERRAIN P4, terrain/hue.ts): a world whose land is drawn in its own colour (fully, or in part: graded) shows
 * that tinted land from afar too: the dot of a world with seas leans from its sea's colour toward it, by the share of dry
 * ground it covers, never further than LEAN (a blend further off is the colour of neither: green land and blue sea make a
 * teal no part of the close-up has). Natural land stays out, as before: from afar it reads as its sea.
 */
const engine_1 = require("../engine");
const edits_1 = require("./edits");
const layers_1 = require("./layers");
const biome_1 = require("./terrain/biome");
const hue_1 = require("./terrain/hue");
const noise_1 = require("./terrain/noise");
const dry_1 = require("./terrain/grown/dry");
const palette_1 = require("./terrain/palette");
const planet_1 = require("./terrain/planet");
const universe_1 = require("./universe");
/** What each kind of world shows most of: its biomes, by share. Where there are two faces, the world's own ink picks. */
const FACES = {
    ocean: [[[biome_1.BIOME.SEA, 0.5], [biome_1.BIOME.DEEP, 0.5]]],
    temperate: [[[biome_1.BIOME.SEA, 0.5], [biome_1.BIOME.DEEP, 0.5]], [[biome_1.BIOME.SEA, 0.41], [biome_1.BIOME.DEEP, 0.41], [biome_1.BIOME.FOREST, 0.18]]],
    desert: [[[biome_1.BIOME.DUNES, 1]]],
    ice: [[[biome_1.BIOME.SEA_ICE, 0.7], [biome_1.BIOME.ICE, 0.3]]],
    volcanic: [[[biome_1.BIOME.BASALT, 1]]],
    metal: [[[biome_1.BIOME.METAL, 0.6], [biome_1.BIOME.MIRROR, 0.4]]],
    // (EYE WORLDS: the scorched middle is what its lit side shows most of.)
    eye: [[[biome_1.BIOME.DUNES, 1]]],
    drowned: [[[biome_1.BIOME.SEA, 0.5], [biome_1.BIOME.DEEP, 0.5]]],
    salt: [[[biome_1.BIOME.SALT, 1]]],
    // (SHATTERED WORLDS: their one rock: its bare slabs are the same, paler: read.ts.)
    shattered: [[[biome_1.BIOME.BASALT, 1]]],
    airless: [[[biome_1.BIOME.REGOLITH, 1]]],
};
/** ...and a SALT world whose pans are dried seas (terrain/grown/dry.ts): more mud than salt. */
const DRIED = [[[biome_1.BIOME.MUD, 0.65], [biome_1.BIOME.SALT, 0.35]]];
/** The land a world with seas shows beside them when the hue rule colours it. */
const LAND_OF = { ocean: biome_1.BIOME.FOREST, temperate: biome_1.BIOME.FOREST, ice: biome_1.BIOME.ICE };
/** Land this near grey (its brightest channel less its darkest, of its brightest) has no hue of its own. */
const GREY_LAND = 0.06;
/** The furthest (degrees of hue) a world's dot leans from its sea toward its tinted land. */
const LEAN = 35;
/** A graded world's tinted share of its land is read at this height and sun (hue.ts `shareAt`): a plain under a mid sun. */
const PLAIN_H = 0.7;
const PLAIN_MU = 0.5;
const red = (c) => c & 255;
const green = (c) => (c >>> 8) & 255;
const blue = (c) => (c >>> 16) & 255;
/** What kind of world planet `p` of system `k` is (`terrain/planet.ts`'s own roll, without making the world). */
function worldKindOf(ts, systems, k, p) {
    // (The sky's own body list, the one EDIT writes on the rails: `layers.ts`, `edits.ts`.)
    ts.bodies ?? (ts.bodies = (0, layers_1.bodiesOf)(systems));
    const sys = ts.bodies[k];
    const body = sys?.bodies.find((b) => b.planet === p && b.moon === -1);
    if (body === undefined)
        return 'gas';
    let idHash = 0;
    for (let n = 0; n < body.id.length; n += 1)
        idHash = (0, noise_1.hash32)(idHash, body.id.charCodeAt(n), n);
    return (0, planet_1.kindOf)(body, (0, planet_1.lightOf)(sys.suns[0].heat, body.starDistance), (0, noise_1.stream)((0, noise_1.hash32)(universe_1.UNIVERSE_SEED, idHash, 0x7e44a1))(), (0, hue_1.hueAge)({ key: `${universe_1.UNIVERSE_SEED}:${body.id}`, age: 0.5 }));
}
/** What the hue rule reads of planet `p` of system `k` (null for a gas giant or a missing body), as TERRAIN makes it. */
function hueWorldAt(ts, systems, k, p) {
    ts.bodies ?? (ts.bodies = (0, layers_1.bodiesOf)(systems));
    const sys = ts.bodies[k];
    const body = sys?.bodies.find((b) => b.planet === p && b.moon === -1);
    return body === undefined || body.kind === 'gas' || body.kind === 'anomaly' ? null : (0, planet_1.hueWorldOf)(body, sys.suns[0]);
}
/**
 * The colour a world of `kind` is from afar, its own ink `own` and its sun's `sun`; `hw` (the hue rule's reading of it) when
 * its land may be drawn in its own colour.
 */
function faceInk(kind, palette, own, sun, hw = null) {
    const faces = kind === 'salt' && dry_1.GROWN.dry ? DRIED : FACES[kind];
    if (faces === undefined)
        return own;
    const look = hw === null ? 'not' : (0, hue_1.hueOf)(hw).look;
    const land = look === 'not' || hw === null ? (0, palette_1.paletteOf)({ seed: 0, kind }, palette, { world: own, sun }) : (0, palette_1.huedPaletteOf)(hw, palette, { world: own, sun });
    // (A green ink's world shows its forests with its sea; any other, its sea.)
    const face = faces.length > 1 && green(own) > red(own) && green(own) > blue(own) ? faces[1] : faces[0];
    let r = 0;
    let g = 0;
    let b = 0;
    for (const [biome, share] of face) {
        // (By day: half its own tone, half its lit one. Land on a hued world as the close-up draws it: wholly its hued half when
        // fully hued, half and half when graded; water is natural in either half.)
        const natural = (0, engine_1.mix)(land[biome * palette_1.TONES + 2], land[biome * palette_1.TONES + 3], 0.5);
        const hued = (0, engine_1.mix)(land[(biome + biome_1.BIOMES) * palette_1.TONES + 2], land[(biome + biome_1.BIOMES) * palette_1.TONES + 3], 0.5);
        const c = look === 'not' ? natural : look === 'fully' || kind === 'shattered' ? hued : (0, engine_1.mix)(natural, hued, 0.5);
        r += red(c) * share;
        g += green(c) * share;
        b += blue(c) * share;
    }
    // A hued world's tinted land beside its sea: how much of the world it covers (the sea is set to cover `water` of it:
    // planet.ts), and no further than LEAN from the sea's own colour.
    const shore = LAND_OF[kind];
    if (hw !== null && look !== 'not' && hw.hasSea && shore !== undefined && !face.some(([at]) => at === shore)) {
        const tinted = (0, engine_1.mix)(land[(shore + biome_1.BIOMES) * palette_1.TONES + 2], land[(shore + biome_1.BIOMES) * palette_1.TONES + 3], 0.5);
        const dry = (1 - hw.water) * (look === 'fully' ? 1 : (0, hue_1.shareAt)((0, hue_1.hueOf)(hw), PLAIN_H, PLAIN_MU));
        const sea = (0, engine_1.pixel)(Math.round(r), Math.round(g), Math.round(b));
        const t = dry / (hw.water + dry);
        const blend = (0, engine_1.mix)(sea, tinted, t);
        const off = (0, hue_1.huesApart)(sea, blend);
        const at = off > LEAN ? (0, engine_1.mix)(sea, tinted, (t * LEAN) / off) : blend;
        r = red(at);
        g = green(at);
        b = blue(at);
    }
    const most = Math.max(r, g, b);
    const least = Math.min(r, g, b);
    if (most - least < GREY_LAND * most)
        return own;
    // Its hue, as bright and as far from grey as its own ink.
    const top = Math.max(red(own), green(own), blue(own));
    const low = Math.min(red(own), green(own), blue(own));
    const at = (v) => Math.round(low + ((v - least) / (most - least)) * (top - low));
    return (0, engine_1.pixel)(at(r), at(g), at(b));
}
const KEPT = new WeakMap();
/**
 * The colour planet `p` of system `k` is drawn in from afar: worked out once, and again only when the inks change, or (BODY
 * EDITOR, caches) when an EDIT on the rails may have changed its kind (a world's TYPE or AIR, its distance out, its sun's
 * heat: `edits.ts`'s LOOK.version moved).
 */
function trueInk(ts, systems, k, p, palette, own, sun) {
    let kept = KEPT.get(ts);
    if (kept === undefined)
        KEPT.set(ts, (kept = new Map()));
    let known = kept.get(k * 16 + p);
    if (known === undefined)
        kept.set(k * 16 + p, (known = { kind: worldKindOf(ts, systems, k, p), hw: hueWorldAt(ts, systems, k, p), look: edits_1.LOOK.version, palette: null, own: 0, sun: 0, ink: 0 }));
    if (known.look !== edits_1.LOOK.version) {
        const kind = worldKindOf(ts, systems, k, p);
        known.look = edits_1.LOOK.version;
        // (An edit may change what the hue rule reads too: its air, its sun's heat, its distance out.)
        Object.assign(known, { kind, hw: hueWorldAt(ts, systems, k, p), palette: null });
    }
    if (known.palette !== palette || known.own !== own || known.sun !== sun)
        Object.assign(known, { palette, own, sun, ink: faceInk(known.kind, palette, own, sun, known.hw) });
    return known.ink;
}
