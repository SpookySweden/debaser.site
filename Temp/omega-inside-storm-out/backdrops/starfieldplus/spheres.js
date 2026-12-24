"use strict";
/**
 * SCALE-STRETCH cards 7 and 9 (G2 THE TRUE SUN, G3 THE TRUE MOONS), the pure part: the spheres (17.3 "Spheres") and the angle
 * helpers the proofs read. Like `stretch.ts` nothing here reads a clock, keeps state or knows a depth: every function is of where
 * things are, nothing else, and nothing is allocated (results are written into `out`).
 *
 * THE PROBLEM. `stretch.ts`'s ramps widen what hangs on a sun or a planet. A thing that hangs on neither (a thrown body, a sister
 * planet on a crossing orbit, a captured lump) is drawn by its sun's ramp alone, so two things that touch in today's space (where
 * physics stays) are drawn their whole offset x SUN / (STARS x SUN) apart while their sizes were divided by STARS x SUN: a crash
 * drawn 52 radii from what it hit.
 *
 * THE SPHERE. Each world has a sphere round it in today's space: its `reach` (the surface, or the rings' edge) inside, `span` x
 * `reach` outside. A thing within a world's sphere is drawn at that world's drawn centre plus its own true offset from the world
 * (widening 1: they touch where they touch), blended with where the ordinary law would draw it by the sphere's weight, which is 1
 * inside, 0 outside, smooth between (no step, no kink at either edge). Out of every sphere it is drawn exactly as `seen` draws it.
 *
 * WHO ANCHORS. Of two worlds close together the BIGGER one anchors (equal sizes: the lower id), and only it draws the smaller
 * through its sphere: the smaller is drawn by its anchor's place, the anchor's place by its own sun's ramp, so there is never a
 * loop. A sun anchors anything near it (a body falling in is drawn lying on the disc, to its own radius). A moon on a planet's
 * rail is not a case for a sphere: it is `moonRamp`'s. A sphere is all in out to the two surfaces touching (anchor reach plus the
 * thing's radius), so what lies on a world is drawn exactly on it.
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.SPHERE_SPAN = exports.GIANT_RADIUS = exports.GIANT_MOONS = exports.TRUE_RATIOS = void 0;
exports.moonsOf = moonsOf;
exports.sphereWeight = sphereWeight;
exports.seenNear = seenNear;
exports.angleOf = angleOf;
exports.sunAngleAt = sunAngleAt;
exports.moonAngleFromGround = moonAngleFromGround;
exports.planetAngleFromMoon = planetAngleFromMoon;
const stretch_1 = require("./stretch");
/** The ratios OMEGA draws (SCALE-STRETCH 17.1 asks for 211, 52, 18; `SUN_WIDTH` is the one number the width on is, in stretch.ts). G2 and G3 set `RATIOS` to these; the checks read them from here. */
exports.TRUE_RATIOS = { STARS: 211, SUN: stretch_1.SUN_WIDTH, MOONS: stretch_1.MOONS_WIDTH };
/** A giant's moons go this many times out (6), not 18 (SCALE-STRETCH 17.1). */
exports.GIANT_MOONS = 6;
/** A world over this radius (today's space) is a giant: universe.ts gives the same ones four moons. */
exports.GIANT_RADIUS = 0.6;
/** How wide a sphere is, in its world's reach: the blend runs from 1 reach (all in) to this many (all out). */
exports.SPHERE_SPAN = 4;
/** The MOONS ratio a world takes: a giant's 6 or everyone else's `moons` (18). */
function moonsOf(planetRadius, moons = exports.TRUE_RATIOS.MOONS) {
    return planetRadius > exports.GIANT_RADIUS ? Math.min(moons, exports.GIANT_MOONS) : moons;
}
/** Smooth in `t` from 0 to 1, flat at both ends. */
function ease(t) {
    return t * t * (3 - 2 * t);
}
/**
 * A sphere's weight at distance `d` from its world's centre: 1 at `inner` and inside, 0 at `outer` and beyond, smooth between.
 */
function sphereWeight(d, inner, outer) {
    if (!(d > inner))
        return 1;
    if (d >= outer)
        return 0;
    return 1 - ease((d - inner) / (outer - inner));
}
/**
 * Where a thing is drawn (written into `out`): `own` is where `seen` drew it by its own sun's ramp, `at` its offset from the sun in
 * today's space, `radius` its radius, `id` its own number (never an anchor of itself), `shrink` STARS x SUN. Each anchor bigger than
 * the thing (or as big, with a lower id) pulls it by its weight toward `anchor.drawn + (at - anchor.at) / shrink`; with several
 * pulling at once the pulls are shared out so the sum never passes 1. No anchor near: `out` is `own`, exactly.
 */
function seenNear(own, at, radius, id, anchors, shrink, out) {
    let total = 0;
    let px = 0;
    let py = 0;
    let pz = 0;
    for (let n = 0; n < anchors.length; n += 1) {
        const a = anchors[n];
        if (a.id === id)
            continue;
        if (!(a.sun === true || a.radius > radius || (a.radius === radius && a.id < id)))
            continue;
        const dx = at.x - a.at.x;
        const dy = at.y - a.at.y;
        const dz = at.z - a.at.z;
        // (All in out to where the two surfaces touch, so a thing lying on a world is drawn exactly on it, not nearly.)
        const inner = a.reach + radius;
        const w = sphereWeight(Math.sqrt(dx * dx + dy * dy + dz * dz), inner, inner * exports.SPHERE_SPAN);
        if (w <= 0)
            continue;
        total += w;
        px += w * (a.drawn.x + dx / shrink - own.x);
        py += w * (a.drawn.y + dy / shrink - own.y);
        pz += w * (a.drawn.z + dz / shrink - own.z);
    }
    if (total <= 0) {
        out.x = own.x;
        out.y = own.y;
        out.z = own.z;
        return out;
    }
    const share = 1 / Math.max(1, total);
    out.x = own.x + px * share;
    out.y = own.y + py * share;
    out.z = own.z + pz * share;
    return out;
}
const DEG = 180 / Math.PI;
/** The angle (degrees) a ball of `radius` fills at `distance` from its middle: 2 atan(radius / distance). */
function angleOf(radius, distance) {
    return 2 * Math.atan(radius / distance) * DEG;
}
/**
 * The angle the sun fills, in degrees, from a world `distance` from its middle (today's space) round a sun of radius `sunRadius`,
 * as the drawing at ratios `k` shows it: the drawn sun's radius over the drawn distance (`stretch.ts`: STARS cancels).
 */
function sunAngleAt(sunRadius, distance, k = stretch_1.RATIOS) {
    const shrink = k.STARS * k.SUN;
    return angleOf((0, stretch_1.sizeSeen)(sunRadius, k), (distance * (0, stretch_1.sunRamp)(distance, sunRadius, k.SUN)) / shrink);
}
/**
 * The angle a moon of `moonRadius` fills, in degrees, standing on the ground (the surface nearest it) of a world of `planetRadius`,
 * for a moon `moonA` out (today's space) as drawn at ratios `k`, with `ringEdge` and `firstMoon` the world's ramp.
 */
function moonAngleFromGround(moonRadius, planetRadius, moonA, ringEdge, firstMoon, k = stretch_1.RATIOS) {
    const shrink = k.STARS * k.SUN;
    const far = (moonA * (0, stretch_1.moonRamp)(moonA, ringEdge, firstMoon, k.MOONS)) / shrink;
    return angleOf(moonRadius / shrink, far - planetRadius / shrink);
}
/** The angle a world of `planetRadius` fills, in degrees, from the middle of its moon `moonA` out, as drawn at ratios `k`. */
function planetAngleFromMoon(planetRadius, moonA, ringEdge, firstMoon, k = stretch_1.RATIOS) {
    const shrink = k.STARS * k.SUN;
    return angleOf(planetRadius / shrink, (moonA * (0, stretch_1.moonRamp)(moonA, ringEdge, firstMoon, k.MOONS)) / shrink);
}
