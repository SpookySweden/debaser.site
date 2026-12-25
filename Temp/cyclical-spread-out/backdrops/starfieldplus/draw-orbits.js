"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.onRing = exports.heldCells = exports.heldNo = exports.moonHold = void 0;
exports.layerRing = layerRing;
exports.drawOrbit = drawOrbit;
/* OMEGA's picture, 5b, THE DOTTED ORBITS: a world's, and the rails of its moons. (Cut from `sim.ts`, 2026-12-22; which file for what: docs/omega-files.md.) */
const engine_1 = require("../engine");
const stages_1 = require("./stages");
const beacons_1 = require("./beacons");
const universe_1 = require("./universe");
const stretch_1 = require("./stretch");
const draw_holes_1 = require("./draw-holes");
const draw_lists_1 = require("./draw-lists");
const state_1 = require("./state");
const whereabouts_1 = require("./whereabouts");
const on_page_1 = require("./on-page");
/** The nearest and farthest of them, and how much of the near arc's difference the ring's tilt earns (none face-on, all from a quarter). */
const ringSpan = { near: 0, far: 0, tilt: 0 };
/** What is under this ring's dots, so two dots of a small ring in one cell lay the ink once (the brighter), not twice. */
let ringNo = 0;
let ringSeen = new Int32Array(0);
let ringUnder = new Uint32Array(0);
let ringLit = new Float32Array(0);
/** RT2 rule 3: the cells a small world's moon holds this frame (stamped `heldNo`); no near orbit dot is laid over them. Only with the readable sky on. */
exports.moonHold = { is: false };
exports.heldNo = { is: 0 };
exports.heldCells = { is: new Uint32Array(0) };
/** The body on the ring: its mean anomaly, its ink, its light (0 to 1) and its disc's radius in cells. */
exports.onRing = { m: 0, e: 0, ink: 0, light: 0, disc: 0 };
const NEAR_ARC_TILT = 0.25;
function ringSpans(dots, radius, cells) {
    let near = Infinity, far = 0;
    for (let d = 0; d < dots; d += 1) {
        if (draw_lists_1.ringDepth[d] <= 0)
            continue;
        near = Math.min(near, draw_lists_1.ringDepth[d]);
        far = Math.max(far, draw_lists_1.ringDepth[d]);
    }
    ringSpan.near = near;
    ringSpan.far = far;
    ringSpan.tilt = far > near ? Math.min(1, (far - near) / (2 * radius * NEAR_ARC_TILT)) : 0;
    if (ringSeen.length !== cells)
        [ringSeen, ringUnder, ringLit, ringNo] = [new Int32Array(cells), new Uint32Array(cells), new Float32Array(cells), 0];
    ringNo += 1;
}
/** The light of a ring's dot (of its ink) and, in `wakeShare`, how much of that ink is the body's: `own` its light with no body near. */
let wakeShare = 0;
function ringLight(own, dotE, depth) {
    const base = own * (1 - (1 - (0, beacons_1.arcLight)(depth, ringSpan.near, ringSpan.far)) * ringSpan.tilt);
    const lit = (0, beacons_1.wakeOf)((0, beacons_1.behindOf)(exports.onRing.m, dotE, exports.onRing.e), base, exports.onRing.light, exports.onRing.disc);
    wakeShare = lit > base ? Math.min(1, (lit - base) / Math.max(1e-6, beacons_1.WAKE_PEAK * exports.onRing.light - base)) : 0;
    return lit;
}
function ringDot(pixels, i, ink, lit, black) {
    if (ringSeen[i] === ringNo) {
        if (lit <= ringLit[i])
            return;
    }
    else {
        ringSeen[i] = ringNo;
        ringUnder[i] = pixels[i];
    }
    // (Never on a hole's dark.)
    if (ringUnder[i] === black)
        return;
    ringLit[i] = lit;
    pixels[i] = (ringUnder[i] === 0 ? (0, on_page_1.overPage)(black, ink, lit) : (0, on_page_1.laidOn)(ringUnder[i], (0, engine_1.mix)(ringUnder[i], ink, lit)));
}
/**
 * One faint dotted ring round a planet at (px, py, pz), `depth` away: `rail` scaled by `scale` (1 for a moon's rail in world
 * units, the planet's drawn radius for a satellite's), `light` its share of the planet's colour, fading in from 3 cells
 * across as the planets' orbits do. Its far half on the empty sky only, as every orbit dot is (the planet then covers it);
 * its near half in among the bodies by depth, so it crosses its planet's face as a faint lighter dotted line (a moon goes
 * round just outside its world's disc, so most of a moon's ring is in front of it or behind it).
 */
function layerRing(pixels, camera, w, h, rail, scale, px, py, pz, depth, focal, colour, light, black, readable = false) {
    const onScreen = (rail.a * scale * focal) / depth;
    const shown = Math.min(1, Math.max(0, (onScreen - 3) / stages_1.ORBIT_FADE));
    if (shown <= 0.02 || light <= 0)
        return;
    const col = (0, on_page_1.overPage)(black, colour, light * shown);
    const dots = Math.max(10, Math.min(140, Math.round((onScreen * 6.3) / 4)));
    if (readable) {
        for (let d = 0; d < dots; d += 1) {
            (0, universe_1.pointOnEllipse)(rail, (d / dots) * Math.PI * 2, draw_lists_1.layerAt);
            const [x, y, z] = [px + draw_lists_1.layerAt.x * scale, py + draw_lists_1.layerAt.y * scale, pz + draw_lists_1.layerAt.z * scale];
            (0, universe_1.project)(camera, x, y, z, w, h, draw_lists_1.layerWhere);
            [draw_lists_1.ringX[d], draw_lists_1.ringY[d]] = [draw_lists_1.layerWhere.sx, draw_lists_1.layerWhere.sy];
            draw_lists_1.ringDepth[d] = draw_lists_1.layerWhere.depth < universe_1.NEAR_PLANE ? 0 : draw_lists_1.layerWhere.depth;
        }
        ringSpans(dots, rail.a * scale, w * h);
        for (let d = 0; d < dots; d += 1) {
            const [ox, oy] = [Math.floor(draw_lists_1.ringX[d]), Math.floor(draw_lists_1.ringY[d])];
            if (draw_lists_1.ringDepth[d] <= 0 || ox < 0 || ox >= w || oy < 0 || oy >= h)
                continue;
            const E = (d / dots) * Math.PI * 2;
            const lit = ringLight(light * shown, E, draw_lists_1.ringDepth[d]);
            const ink = wakeShare > 0 ? (0, engine_1.mix)(colour, exports.onRing.ink, wakeShare) : colour;
            (0, universe_1.pointOnEllipse)(rail, E, draw_lists_1.layerAt);
            if (draw_lists_1.ringDepth[d] < depth && !(0, draw_lists_1.hiddenByFollowed)(camera, px + draw_lists_1.layerAt.x * scale, py + draw_lists_1.layerAt.y * scale, pz + draw_lists_1.layerAt.z * scale)) {
                // The near half goes over its world and under every moon nearer than it, so no dot lies on a moon's one cell; its wake in the moon's ink, not white.
                draw_lists_1.glintAt.push(oy * w + ox);
                draw_lists_1.glintCol.push((0, on_page_1.overPage)(black, ink, lit));
                draw_lists_1.glintDepth.push(depth * (1 - 1e-9));
                draw_lists_1.glintOver.push(lit);
                draw_lists_1.glintInk[draw_lists_1.glintAt.length - 1] = wakeShare > 0 ? (0, engine_1.mix)((0, engine_1.pixel)(255, 255, 255), exports.onRing.ink, wakeShare) : 0;
            }
            else
                ringDot(pixels, oy * w + ox, ink, lit, black); // (The far half now, before any body: over the sky, under every world.)
        }
        return;
    }
    for (let d = 0; d < dots; d += 1) {
        (0, universe_1.pointOnEllipse)(rail, (d / dots) * Math.PI * 2, draw_lists_1.layerAt);
        (0, universe_1.project)(camera, px + draw_lists_1.layerAt.x * scale, py + draw_lists_1.layerAt.y * scale, pz + draw_lists_1.layerAt.z * scale, w, h, draw_lists_1.layerWhere);
        if (draw_lists_1.layerWhere.depth < universe_1.NEAR_PLANE)
            continue;
        const ox = Math.floor(draw_lists_1.layerWhere.sx), oy = Math.floor(draw_lists_1.layerWhere.sy);
        if (ox < 0 || ox >= w || oy < 0 || oy >= h)
            continue;
        // (B9: a near dot the followed planet's sphere hides goes with the far half, under it.)
        if (draw_lists_1.layerWhere.depth < depth && !(0, draw_lists_1.hiddenByFollowed)(camera, px + draw_lists_1.layerAt.x * scale, py + draw_lists_1.layerAt.y * scale, pz + draw_lists_1.layerAt.z * scale)) {
            draw_lists_1.glintAt.push(oy * w + ox);
            draw_lists_1.glintCol.push(col);
            draw_lists_1.glintDepth.push(draw_lists_1.layerWhere.depth);
            draw_lists_1.glintOver.push(light * shown);
        }
        else {
            draw_lists_1.backAt.push(oy * w + ox);
            draw_lists_1.backCol.push(col);
        }
    }
}
/** One world's dotted orbit. */
function drawOrbit({ state, pixels, w, h, gearG, camera, black, planetInk, size, readable, orbitsShown, focal, staged, farSys, airy, k, system, bx, by, bz, depth, bentX, bentY, gearHere, near, sunCol, fade, p, planet, }) {
    // The orbit, dotted, once it is a few cells across: more dots the bigger it is on the screen.
    const orbitOnScreen = depth > universe_1.NEAR_PLANE ? (planet.a * gearHere * focal) / depth : 400;
    // Under the far stages it fades in from 3 cells across and dims past the old reach (`orbitFade`), never popping out.
    const shownFor = (staged ? (0, stages_1.orbitFade)(orbitOnScreen, near, fade) : 1) * airy;
    if (orbitsShown > 0 && orbitOnScreen > 3 && shownFor > 0.02) {
        const dots = Math.max(10, Math.min(140, Math.round((orbitOnScreen * 6.3) / 4)));
        const orbitCol = (0, on_page_1.overPage)(black, sunCol, (0.12 + orbitsShown * 0.32) * shownFor);
        if (readable) {
            (0, universe_1.placeOnOrbit)(planet, (0, state_1.simTime)(state), draw_lists_1.at);
            const body = (0, whereabouts_1.stretched)(state, system, planet, bx, by, bz, draw_lists_1.at, whereabouts_1.NO_MOON, whereabouts_1.orbitDot);
            const off = Math.hypot(body.x - camera.x, body.y - camera.y, body.z - camera.z);
            exports.onRing.m = planet.m0 + planet.n * (0, state_1.simTime)(state);
            exports.onRing.e = planet.e;
            exports.onRing.ink = planetInk(k, p);
            exports.onRing.light = shownFor * Math.min(1, fade);
            exports.onRing.disc = (planet.radius * size * focal) / Math.max(whereabouts_1.NEAR_LEAST, off);
            for (let d = 0; d < dots; d += 1) {
                (0, universe_1.pointOnEllipse)(planet, (d / dots) * Math.PI * 2, draw_lists_1.at);
                (0, whereabouts_1.stretched)(state, system, planet, bx, by, bz, draw_lists_1.at, whereabouts_1.NO_MOON, whereabouts_1.orbitDot);
                (0, universe_1.project)(camera, whereabouts_1.orbitDot.x, whereabouts_1.orbitDot.y, whereabouts_1.orbitDot.z, w, h, draw_lists_1.where);
                [draw_lists_1.ringX[d], draw_lists_1.ringY[d]] = [draw_lists_1.where.sx + bentX, draw_lists_1.where.sy + bentY];
                draw_lists_1.ringDepth[d] = draw_lists_1.where.depth < universe_1.NEAR_PLANE || draw_lists_1.where.depth / gearG > farSys ? 0 : draw_lists_1.where.depth;
            }
            ringSpans(dots, planet.a * stretch_1.RATIOS.SUN, w * h);
            for (let d = 0; d < dots; d += 1) {
                const [ox, oy] = [Math.floor(draw_lists_1.ringX[d]), Math.floor(draw_lists_1.ringY[d])];
                if (draw_lists_1.ringDepth[d] <= 0 || ox < 0 || ox >= w || oy < 0 || oy >= h)
                    continue;
                const lit = ringLight((0.12 + orbitsShown * 0.32) * shownFor, (d / dots) * Math.PI * 2, draw_lists_1.ringDepth[d]);
                const ink = wakeShare > 0 ? (0, engine_1.mix)(sunCol, exports.onRing.ink, wakeShare) : sunCol;
                if (draw_lists_1.lensX.length > 0 && (0, draw_holes_1.beforeALens)(draw_lists_1.ringX[d], draw_lists_1.ringY[d], draw_lists_1.ringDepth[d])) {
                    draw_lists_1.laterAt.push(oy * w + ox);
                    draw_lists_1.laterCol.push((0, on_page_1.overPage)(black, ink, lit));
                    draw_lists_1.laterDepth.push(draw_lists_1.ringDepth[d]);
                }
                else
                    ringDot(pixels, oy * w + ox, ink, lit, black);
            }
        }
        else
            for (let d = 0; d < dots; d += 1) {
                (0, universe_1.pointOnEllipse)(planet, (d / dots) * Math.PI * 2, draw_lists_1.at);
                // (G2: through the same law as the world on it, so the dotted orbit passes through the world; SUN 1: the old line, exactly.)
                if ((0, whereabouts_1.sunIn)(state) === 1)
                    (0, universe_1.project)(camera, bx + draw_lists_1.at.x, by + draw_lists_1.at.y, bz + draw_lists_1.at.z, w, h, draw_lists_1.where);
                else {
                    (0, whereabouts_1.stretched)(state, system, planet, bx, by, bz, draw_lists_1.at, whereabouts_1.NO_MOON, whereabouts_1.orbitDot);
                    (0, universe_1.project)(camera, whereabouts_1.orbitDot.x, whereabouts_1.orbitDot.y, whereabouts_1.orbitDot.z, w, h, draw_lists_1.where);
                }
                if (draw_lists_1.where.depth < universe_1.NEAR_PLANE || draw_lists_1.where.depth / gearG > farSys)
                    continue;
                draw_lists_1.where.sx += bentX;
                draw_lists_1.where.sy += bentY;
                const ox = Math.floor(draw_lists_1.where.sx), oy = Math.floor(draw_lists_1.where.sy);
                if (ox >= 0 && ox < w && oy >= 0 && oy < h && pixels[oy * w + ox] === 0) {
                    // In front of a hole that bends the sky here: drawn after it has bent (below), so the hole never bends it.
                    if (draw_lists_1.lensX.length > 0 && (0, draw_holes_1.beforeALens)(draw_lists_1.where.sx, draw_lists_1.where.sy, draw_lists_1.where.depth)) {
                        draw_lists_1.laterAt.push(oy * w + ox);
                        draw_lists_1.laterCol.push(orbitCol);
                        draw_lists_1.laterDepth.push(draw_lists_1.where.depth);
                    }
                    else
                        pixels[oy * w + ox] = orbitCol;
                }
            }
    }
}
