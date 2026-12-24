"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.ORBIT_FADE = exports.ARM_FLOOR = exports.ARM_LIGHT = exports.HALO_LIGHT = exports.EDGE_FROM = exports.DISTANT_FLOOR = exports.DISTANT_FULL = exports.DISTANT_FROM = exports.SPARK_AT = exports.WHOLE_FROM = exports.NEAR_FAR = exports.STAGE_FAR = exports.STAGES = void 0;
exports.offsetOf = offsetOf;
exports.sparkWeight = sparkWeight;
exports.haloWeight = haloWeight;
exports.armReach = armReach;
exports.orbitFade = orbitFade;
exports.distantWeight = distantWeight;
exports.farFade = farFade;
exports.twinkleOf = twinkleOf;
exports.signatureOf = signatureOf;
exports.newFarCells = newFarCells;
exports.farCell = farCell;
exports.lightOf = lightOf;
exports.hideFar = hideFar;
exports.showFar = showFar;
/**
 * THE FAR STAGES (R1201-11; SPEC-backgrounds.md, "STARFIELDPLUS far stages"). Luke, 2026-12-01: "give starfield much more
 * impressive render distance using creative multi stage lods that look good and unique at every distance as they sttle into
 * distant colourful stars".
 *
 * A system is drawn in one of four looks, chosen by how big it is on the screen (its reach in cells, `r`), so a wide screen and
 * a narrow one hand over at the same look:
 * - WHOLE (r 2.5 and up): as it always was: dotted orbits, planets, moons.
 * - HALO (r 2.5 down to about 1.2): the orbits are past telling apart, and its planets are single cells of their own colours
 *   round the sun, where they are on their orbits: a small ring of colours that turns slowly.
 * - SPARK (smaller): one cell in the system's own colour (its sun's heat with its biggest planet's tone) and a four-cell cross
 *   glint, as the brightest far stars have, its arms fading as the system shrinks on to half the size it became a SPARK at.
 * - DISTANT STAR (past `DISTANT_FROM`): that one cell, faint, twinkling as the far stars do, never fainter than `DISTANT_FLOOR`
 *   while it is in view, out to `STAGE_FAR`, past the whole cloud from anywhere the camera goes.
 * Each hand-over is a cross-fade across a band, its middle moved a little for each system (`offsetOf`), so a crowd of systems
 * at one distance does not switch together, and no system flickers on an edge: the weights are smooth in `r`, so there is no
 * switch to flicker. A system keeps one colour from SPARK on, so a system you know is the same coloured star far off.
 *
 * The cells these stages draw are kept out of AFTERGLOW (`hideFar` before it, `showFar` after): a twinkle, or a hand-over
 * fading, never leaves a glow behind. Their light is the theme's own heat inks and the planets' own inks, mixed toward black as
 * every dot of the sky is, so the light themes show them as they show the far stars.
 */
const engine_1 = require("../engine");
/**
 * On for everyone; there is no setting for it. Only the check turns it off, to hold the older steps' pinned pictures (each
 * pinned with its own new thing at 0) to the sky as it was before the stages, dot for dot.
 */
exports.STAGES = { on: true };
/**
 * How far a system is drawn at all, out of RUSH: past the whole cloud (760 across) from anywhere the camera goes. In a galaxy
 * that many times wider (`StarWorld.span`) this and the distances below are that many times longer: sim.ts multiplies the
 * two it compares, and hands `farFade` and `twinkleOf` a depth divided by the span.
 */
exports.STAGE_FAR = 4000;
/** Where the old drawing ended (today's FAR): inside it a sun is a body (it can be clicked, it glows); past it a far cell. */
exports.NEAR_FAR = 1100;
/** WHOLE is drawn from this size on screen (the reach, in cells) up; below it the planets were never drawn (as before). */
exports.WHOLE_FROM = 2.5;
/** The middle of the HALO-to-SPARK hand-over, before each system's own offset. */
exports.SPARK_AT = 1.2;
/** The DISTANT STAR's twinkle starts here and is whole by `DISTANT_FULL`. */
exports.DISTANT_FROM = 1300;
exports.DISTANT_FULL = 1900;
/** A distant star is never fainter than this (of its colour), so it never goes out while in view. */
exports.DISTANT_FLOOR = 0.12;
/** Over the last stretch before `STAGE_FAR` a distant star fades to nothing, so nothing pops out at the edge. */
exports.EDGE_FROM = 3700;
/** How strong a planet's cell in the HALO is, and a glint arm in the SPARK (of their colour, times the system's fade). */
exports.HALO_LIGHT = 0.7;
exports.ARM_LIGHT = 0.35;
/** A glint arm fainter than this (of its colour) is not drawn: too dark to see, it would only blur a distant star's one cell. */
exports.ARM_FLOOR = 0.025;
/** How much of the biggest planet's tone is in the system's own colour. */
const SIGNATURE_PLANET = 0.35;
/** Each system's own move of the hand-over's middle: -0.2 to 0.2 (a fraction of `SPARK_AT`), the same every frame. */
function offsetOf(k) {
    return (((k * 0.6180339887 + 0.137) % 1) - 0.5) * 0.4;
}
const clamp01 = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);
/** How much of the SPARK a system of this size on screen shows (0: none, all HALO; 1: all SPARK). */
function sparkWeight(r, k) {
    const middle = exports.SPARK_AT * (1 + offsetOf(k));
    return clamp01((middle * 1.2 - r) / (middle * 0.4));
}
/**
 * How much of the HALO a system of this size on screen shows: all of it as soon as its planets are no longer drawn (they turn
 * into their cells where they are, so nothing drops out), and out as the SPARK comes.
 */
function haloWeight(r, k) {
    return r >= exports.WHOLE_FROM ? 0 : 1 - sparkWeight(r, k);
}
/**
 * How strong the SPARK's glint arms are at this size on screen: whole where the system has just become all SPARK, gone by half
 * that size. By size, as the stages are, so every system shows its glint for a while on any screen (by depth, a big system
 * on a wide screen became a SPARK only after its glint was gone).
 */
function armReach(r, k) {
    const full = exports.SPARK_AT * (1 + offsetOf(k)) * 0.8;
    return clamp01((r - full * 0.5) / (full * 0.5));
}
/** An orbit is dotted from 3 cells across (as always); under the stages it comes in over this many more, not all at once. */
exports.ORBIT_FADE = 2;
/** At its old reach a system's fade is this (its suns and planets a quarter of their light), as `farFade` starts from. */
const FADE_AT_NEAR_FAR = 0.25;
/**
 * How bright an orbit's dots are (of their old colour) under the stages: none at 3 cells across, all of it from 5 (so a
 * receding system's outer orbit fades out instead of vanishing in one step), and past `NEAR_FAR` dimming with the system as
 * its sun and planets do, where before it was not drawn at all.
 */
function orbitFade(onScreen, near, fade) {
    const shown = clamp01((onScreen - 3) / exports.ORBIT_FADE);
    return near ? shown : shown * Math.min(1, fade / FADE_AT_NEAR_FAR);
}
/** How much of the DISTANT STAR's twinkle there is at this depth. */
function distantWeight(depth) {
    return clamp01((depth - exports.DISTANT_FROM) / (exports.DISTANT_FULL - exports.DISTANT_FROM));
}
/**
 * The fade of a system past `NEAR_FAR`, going on from where the old one stopped (a quarter there) down to `DISTANT_FLOOR`, and
 * to nothing over the last stretch before `STAGE_FAR`.
 */
function farFade(depth) {
    const fade = Math.max(exports.DISTANT_FLOOR, 0.25 * Math.pow(exports.NEAR_FAR / depth, 0.55));
    return depth > exports.EDGE_FROM ? fade * clamp01((exports.STAGE_FAR - depth) / (exports.STAGE_FAR - exports.EDGE_FROM)) : fade;
}
/** The twinkle of a distant star now (1: its whole light), none in a still frame (reduced motion) or with TWINKLE 0. */
function twinkleOf(t, k, twinkle, depth, still) {
    const weight = distantWeight(depth);
    if (still || twinkle <= 0 || weight <= 0)
        return 1;
    const tone = (k * 0.7548776662 + 0.31) % 1;
    return 1 - twinkle * 0.45 * weight * (0.5 + 0.5 * Math.sin(t * (2.2 + tone * 5) + tone * 40));
}
/** A system's own colour, from SPARK on: its sun's colour with a little of its biggest planet's. */
function signatureOf(sun, biggestPlanet) {
    return biggestPlanet === null ? sun : (0, engine_1.mix)(sun, biggestPlanet, SIGNATURE_PLANET);
}
function newFarCells(most) {
    return { at: new Int32Array(most), colour: new Uint32Array(most), kept: new Uint8Array(most), count: 0 };
}
/**
 * One cell of a far stage, drawn now (under the bodies, which are drawn after and cover it) and listed. A cell already lit
 * brighter (a far star's glint, a nearer system's cell) is left as it is.
 */
function farCell(cells, pixels, w, h, x, y, colour) {
    if (x < 0 || x >= w || y < 0 || y >= h || cells.count >= cells.at.length)
        return;
    const i = y * w + x;
    if (lightOf(pixels[i]) >= lightOf(colour))
        return;
    pixels[i] = colour;
    cells.at[cells.count] = i;
    cells.colour[cells.count] = colour;
    cells.count += 1;
}
/** The light of a dot, for comparing two: the sum of its three colours. */
function lightOf(p) {
    return (p & 255) + ((p >>> 8) & 255) + ((p >>> 16) & 255);
}
/**
 * Before AFTERGLOW: every far cell still showing (not covered by a body, not bent by a black hole) is taken out of the drawing,
 * so the glow neither keeps it nor lays an earlier one under it.
 */
function hideFar(cells, pixels) {
    for (let n = 0; n < cells.count; n += 1) {
        const i = cells.at[n];
        const shown = pixels[i] === cells.colour[n];
        cells.kept[n] = shown ? 1 : 0;
        if (shown)
            pixels[i] = 0;
    }
}
/** After AFTERGLOW: the far cells put back as they were drawn, over whatever glow lies there. */
function showFar(cells, pixels) {
    for (let n = 0; n < cells.count; n += 1)
        if (cells.kept[n] === 1)
            pixels[cells.at[n]] = cells.colour[n];
    cells.count = 0;
}
