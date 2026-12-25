"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.listDots = listDots;
exports.drawSparks = drawSparks;
exports.drawFlashes = drawFlashes;
exports.drawWell = drawWell;
exports.addBodies = addBodies;
/* OMEGA's picture, 6: what was added to the sky (loose bodies, holes, the crowd's dots), and its sparks and flashes. (Cut from `sim.ts`, 2026-12-22; which file for what: docs/omega-files.md.) */
const engine_1 = require("../engine");
const draw_ends_1 = require("./draw-ends");
const sun_now_1 = require("./sun-now");
const looking_1 = require("../seeing/looking");
const universe_1 = require("./universe");
const loose_1 = require("./loose");
const powers_1 = require("./powers");
const draw_lists_1 = require("./draw-lists");
const draw_marks_1 = require("./draw-marks");
const state_1 = require("./state");
const whereabouts_1 = require("./whereabouts");
const on_page_1 = require("./on-page");
/**
 * C6: the handed dots that can be seen, farthest last, into `dotAt` and the rest; returns how many. (Sorted as plain
 * numbers, a radix sort of their depths in 64ths: several times quicker than sorting with a function.)
 */
/** `dotOrder` = the first n dots, nearest first (a stable radix sort of `dotKey`: four passes of eight bits). */
function sortDots(n) {
    for (let k = 0; k < n; k += 1)
        draw_lists_1.dotOrder[k] = k;
    let from = draw_lists_1.dotOrder, to = draw_lists_1.dotSpare;
    for (let shift = 0; shift < 32; shift += 8) {
        draw_lists_1.dotCount.fill(0);
        for (let k = 0; k < n; k += 1)
            draw_lists_1.dotCount[(draw_lists_1.dotKey[from[k]] >>> shift) & 255] += 1;
        let at = 0;
        for (let b = 0; b < 256; b += 1) {
            const c = draw_lists_1.dotCount[b];
            draw_lists_1.dotCount[b] = at;
            at += c;
        }
        for (let k = 0; k < n; k += 1)
            to[draw_lists_1.dotCount[(draw_lists_1.dotKey[from[k]] >>> shift) & 255]++] = from[k];
        [from, to] = [to, from];
    }
    // (An even number of passes: the sorted order is back in dotOrder.)
}
function listDots(state, dots, w, h, colourOf, black, rf = null, gearG = 1) {
    const { camera, sb } = state;
    const rulerSun = state.ruler.of;
    for (let k = 0; k < draw_lists_1.DOT_TONES; k += 1)
        draw_lists_1.dotTones[k] = colourOf((k + 0.5) / draw_lists_1.DOT_TONES);
    const { x, y, z, tone, light } = dots;
    const most = Math.min(dots.count, x.length);
    let n = 0;
    for (let k = 0; k < most && n < draw_lists_1.MOST_DOTS; k += 1) {
        const lit = light[k];
        if (!(lit > 0))
            continue;
        (0, whereabouts_1.seenAt)(state, x[k], y[k], z[k], draw_lists_1.dotSeen);
        // (SUNS LIVE AND DIE: the dust its sun's skin has reached is swept up with the worlds there.)
        if (sun_now_1.SUNS_LIVE.on && dots.system !== undefined && dots.system[k] >= 0 && (0, draw_ends_1.sweptUp)(state, dots.system[k], draw_lists_1.dotSeen))
            continue;
        if (rf !== null) {
            // (G1: into the frame, with its system's sun, or as a point of the galaxy.)
            const j = dots.system === undefined ? -1 : dots.system[k];
            if (j >= 0 && j < state.systems.length) {
                if (j !== rulerSun) {
                    const s = state.systems[j];
                    draw_lists_1.dotSeen.x += (gearG - 1) * (s.x + sb.off[j * 3] - rf.x);
                    draw_lists_1.dotSeen.y += (gearG - 1) * (s.y + sb.off[j * 3 + 1] - rf.y);
                    draw_lists_1.dotSeen.z += (gearG - 1) * (s.z + sb.off[j * 3 + 2] - rf.z);
                }
            }
            else {
                draw_lists_1.dotSeen.x = rf.x + (draw_lists_1.dotSeen.x - rf.x) * gearG;
                draw_lists_1.dotSeen.y = rf.y + (draw_lists_1.dotSeen.y - rf.y) * gearG;
                draw_lists_1.dotSeen.z = rf.z + (draw_lists_1.dotSeen.z - rf.z) * gearG;
            }
        }
        (0, universe_1.project)(camera, draw_lists_1.dotSeen.x, draw_lists_1.dotSeen.y, draw_lists_1.dotSeen.z, w, h, draw_lists_1.layerWhere);
        const gx = Math.floor(draw_lists_1.layerWhere.sx), gy = Math.floor(draw_lists_1.layerWhere.sy);
        if (!(draw_lists_1.layerWhere.depth >= universe_1.NEAR_PLANE && gx >= 0 && gx < w && gy >= 0 && gy < h))
            continue;
        if ((0, draw_lists_1.hiddenByFollowed)(camera, draw_lists_1.dotSeen.x, draw_lists_1.dotSeen.y, draw_lists_1.dotSeen.z))
            continue;
        const colour = draw_lists_1.dotTones[Math.max(0, Math.min(draw_lists_1.DOT_TONES - 1, Math.floor(tone[k] * draw_lists_1.DOT_TONES)))];
        draw_lists_1.dotAt[n] = gy * w + gx;
        draw_lists_1.dotCol[n] = lit < 1 ? (0, on_page_1.overPage)(black, colour, lit) : colour;
        draw_lists_1.dotDepth[n] = draw_lists_1.layerWhere.depth;
        draw_lists_1.dotKey[n] = Math.min(0xffffffff, Math.floor(draw_lists_1.layerWhere.depth * 64));
        n += 1;
    }
    sortDots(n);
    return n;
}
/** The sparks of what blew apart or was swallowed: dots flying out, fading as they go. */
function drawSparks(state, pixels, gcam, colourOf) {
    const { w, h, camera, ruler } = state;
    // (TRUE BODIES: in a system's own ruler, one near its sun among its worlds as they are drawn; the rest by the galaxy's camera, as the galaxy is.)
    const sun = ruler.of >= 0 && ruler.g !== 1 ? { ...(0, whereabouts_1.rulerAt)(state, ruler.of) } : null;
    const near = sun === null ? 0 : state.systems[ruler.of].reach * whereabouts_1.LOOSE_OUT + 2;
    const black = (0, engine_1.pixel)(0, 0, 0);
    const s = state.sb.sparks;
    for (let n = 0; n < powers_1.MOST_SPARKS; n += 1) {
        const i = n * 8;
        const life = s[i + 6];
        if (life <= 0)
            continue;
        const own = sun !== null && Math.hypot(s[i] - sun.x, s[i + 1] - sun.y, s[i + 2] - sun.z) < near;
        if (own)
            (0, whereabouts_1.inFrameDrawn)(state, s[i], s[i + 1], s[i + 2], ruler.of, draw_lists_1.at);
        else
            (0, whereabouts_1.seenAt)(state, s[i], s[i + 1], s[i + 2], draw_lists_1.at);
        (0, universe_1.project)(own ? camera : gcam, draw_lists_1.at.x, draw_lists_1.at.y, draw_lists_1.at.z, w, h, draw_lists_1.where);
        if (draw_lists_1.where.depth < universe_1.NEAR_PLANE || draw_lists_1.where.sx < 0 || draw_lists_1.where.sx >= w || draw_lists_1.where.sy < 0 || draw_lists_1.where.sy >= h)
            continue;
        pixels[Math.floor(draw_lists_1.where.sy) * w + Math.floor(draw_lists_1.where.sx)] = (0, on_page_1.overPage)(black, colourOf(s[i + 7]), Math.min(1, life / 1.5) * 0.95);
    }
}
/** How much wider a flash is drawn in a system's own ruler: its gear for one on that sun and as wide as its system (a nova), 1 for any other. */
function flashWide(state, f) {
    const k = state.ruler.of;
    const [system, off] = [state.systems[k], state.sb.off];
    if (f.size < system.reach || Math.hypot(f.x - system.x - off[k * 3], f.y - system.y - off[k * 3 + 1], f.z - system.z - off[k * 3 + 2]) > system.radius * 2)
        return 1;
    return (0, whereabouts_1.sunIn)(state) === 1 ? 1 : (0, whereabouts_1.gearOfSystem)(state, k, (0, whereabouts_1.sunIn)(state));
}
/** Flashes (a ring growing and fading, white at its heart for a moment) and the gravity well (rings drawn in toward the hand). */
function drawFlashes(state, pixels, colourOf, white) {
    const { w, h, camera, sb } = state;
    const black = (0, engine_1.pixel)(0, 0, 0);
    const own = state.ruler.of >= 0 && state.ruler.g !== 1;
    for (const f of sb.flashes) {
        // (TRUE BODIES: where the bodies that met are drawn.)
        if (own)
            (0, whereabouts_1.seenPlace)(state, f, draw_lists_1.at);
        else
            (0, whereabouts_1.seenAt)(state, f.x, f.y, f.z, draw_lists_1.at);
        (0, universe_1.project)(camera, draw_lists_1.at.x, draw_lists_1.at.y, draw_lists_1.at.z, w, h, draw_lists_1.where);
        if (draw_lists_1.where.depth < universe_1.NEAR_PLANE)
            continue;
        const k = f.age / 1.6;
        // (A sun's own flash, as wide as its system, goes as wide as its orbits are drawn.)
        const wide = own ? flashWide(state, f) : 1;
        const r = (f.size * wide * (0.1 + 0.9 * Math.sqrt(k)) * camera.focal) / draw_lists_1.where.depth;
        if (r > w + h)
            continue;
        if (f.age < 0.15) {
            const core = Math.min(120, r * 0.6);
            const glow = (0, on_page_1.overPage)(black, white, 1 - f.age / 0.15);
            for (let y = Math.max(0, Math.floor(draw_lists_1.where.sy - core)); y <= Math.min(h - 1, Math.ceil(draw_lists_1.where.sy + core)); y += 1) {
                for (let x = Math.max(0, Math.floor(draw_lists_1.where.sx - core)); x <= Math.min(w - 1, Math.ceil(draw_lists_1.where.sx + core)); x += 1) {
                    if ((x - draw_lists_1.where.sx) ** 2 + (y - draw_lists_1.where.sy) ** 2 <= core * core)
                        pixels[y * w + x] = glow;
                }
            }
        }
        (0, draw_marks_1.dottedRing)(pixels, w, h, draw_lists_1.where.sx, draw_lists_1.where.sy, r, (0, on_page_1.overPage)(black, colourOf(f.heat), (1 - k) * 0.9));
    }
    drawWell(state, pixels, white);
}
/** The hand's own pull on things (POWERS): its rings, drawing in. */
function drawWell(state, pixels, white) {
    const { w, h, camera, sb } = state;
    const black = (0, engine_1.pixel)(0, 0, 0);
    const own = state.ruler.of >= 0 && state.ruler.g !== 1;
    if (sb.well !== null) {
        if (own)
            (0, whereabouts_1.seenPlace)(state, sb.well, draw_lists_1.at);
        else
            (0, whereabouts_1.seenAt)(state, sb.well.x, sb.well.y, sb.well.z, draw_lists_1.at);
        (0, universe_1.project)(camera, draw_lists_1.at.x, draw_lists_1.at.y, draw_lists_1.at.z, w, h, draw_lists_1.where);
        if (draw_lists_1.where.depth < universe_1.NEAR_PLANE)
            return;
        for (let ring = 0; ring < 3; ring += 1) {
            const phase = (state.clock * 0.7 + ring / 3) % 1;
            (0, draw_marks_1.dottedRing)(pixels, w, h, draw_lists_1.where.sx, draw_lists_1.where.sy, (9 * (1 - phase) * camera.focal) / draw_lists_1.where.depth, (0, on_page_1.overPage)(black, white, 0.15 + 0.5 * phase));
        }
    }
}
/** Where the picture has put body `part` of a system it drew itself, among the first `drawn` of the list, on `b` (nowhere: not on the screen). */
function whereDrawn(b, part, drawn) {
    const s = draw_lists_1.scratch;
    if (part.m >= 0) {
        for (let n = 0; n < draw_lists_1.moonPick.n; n += 1) {
            const i = n * 6;
            if (draw_lists_1.moonPick.at[i] === part.k && draw_lists_1.moonPick.at[i + 1] === part.p && draw_lists_1.moonPick.at[i + 2] === part.m)
                [b.sx, b.sy, b.sr] = [draw_lists_1.moonPick.at[i + 3], draw_lists_1.moonPick.at[i + 4], 1];
        }
        return;
    }
    const [kind, which] = part.p < 0 ? [0, part.k] : [1, part.k * 16 + part.p + 1];
    for (let n = 0; n < drawn; n += 1)
        if (s.kind[n] === kind && s.which[n] === which && s.system[n] === part.k)
            [b.sx, b.sy, b.sr] = [s.sx[n], s.sy[n], s.rad[n]];
}
/** What was added, and the holes, put in the list of bodies. */
function addBodies(f) {
    const { state, palette, w, h, realCamera, gcam, gearG, black, chosen, fromSet, sunColour, planetColour, planetInk, white, size, focal, far, holesSeen, heartsSeen, terrainNow, sb, rulerSun, rf, values, } = f;
    let { camera, drawn } = f;
    const s = draw_lists_1.scratch;
    // What was added (POWERS): suns, planets and black holes, in among the rest. G1, in the frame (as the dots): a body
    // with its system (a planet let loose from one, or one within the followed system's reach) at its place there, moved
    // with that system's sun; the rest points of the galaxy. (Gear off: the galaxy's camera, which is the camera.)
    whereabouts_1.IN_FRAME.on = false;
    camera = rf === null ? gcam : realCamera;
    const holeColour = (0, looking_1.looking)() !== null ? (0, looking_1.hotInk)((0, looking_1.looking)(), palette) : chosen === 'sky' ? (0, engine_1.dye)(palette, 'tangerine') : fromSet(0.08);
    for (const b of sb.free) {
        b.sx = Number.NaN;
        if (drawn >= state_1.MOST_DRAWN)
            continue;
        if (b.kind === powers_1.HOLE && values.showing === true)
            continue; // (SHOW VIEW: the holes you dropped are not drawn.)
        // BODY EDITOR B6: a body of a system off its rails that its own system has drawn already (`loose.ts`): only where that is, for the hand.
        if (b.part !== undefined && (0, loose_1.drawnByItsSystem)(sb, b)) {
            whereDrawn(b, b.part, f.drawn);
            continue;
        }
        const world = b.part !== undefined && b.part.p >= 0 && b.part.m >= 0 ? (0, loose_1.looseBody)(sb, b.part.k, b.part.p) : undefined;
        if (world !== undefined && b.part !== undefined && world.kind === powers_1.PLANET)
            (0, whereabouts_1.moonDrawn)(state, world, b, b.part.k, b.part.p, draw_lists_1.at);
        else {
            (0, whereabouts_1.seenAt)(state, b.x, b.y, b.z, draw_lists_1.at);
            if (rf !== null)
                (0, whereabouts_1.freeInFrame)(state, b, draw_lists_1.at, rf, gearG, rulerSun);
        }
        (0, universe_1.project)(camera, draw_lists_1.at.x, draw_lists_1.at.y, draw_lists_1.at.z, w, h, draw_lists_1.where);
        if (draw_lists_1.where.depth < universe_1.NEAR_PLANE || (rf === null ? draw_lists_1.where.depth : draw_lists_1.where.depth / gearG) > far)
            continue;
        const rad = (b.r * size * focal) / draw_lists_1.where.depth;
        if (draw_lists_1.where.sx < -rad * 3 || draw_lists_1.where.sx > w + rad * 3 || draw_lists_1.where.sy < -rad * 3 || draw_lists_1.where.sy > h + rad * 3)
            continue;
        [b.sx, b.sy, b.sr] = [draw_lists_1.where.sx, draw_lists_1.where.sy, rad];
        s.sx[drawn] = draw_lists_1.where.sx;
        s.sy[drawn] = draw_lists_1.where.sy;
        // (Into the drawing order in the camera's own numbers: `at` is in the frame already.)
        s.depth[drawn] = terrainNow === null ? draw_lists_1.where.depth : (0, draw_lists_1.depthBehind)(realCamera, draw_lists_1.at.x, draw_lists_1.at.y, draw_lists_1.at.z, draw_lists_1.where.depth);
        s.rad[drawn] = rad;
        s.ring[drawn] = -1;
        s.bands[drawn] = 0;
        s.which[drawn] = 0;
        s.system[drawn] = -1;
        if (b.kind === powers_1.SUN) {
            s.kind[drawn] = 0;
            s.colour[drawn] = sunColour(b.heat, b.tone);
            s.night[drawn] = (0, engine_1.mix)(s.colour[drawn], white, 0.6);
        }
        else if (b.kind === powers_1.PLANET) {
            const from = b.of === undefined ? undefined : state.systems[b.of >> 4]?.planets[b.of & 15];
            const col = from === undefined || b.of === undefined ? planetColour(b.tone) : planetInk(b.of >> 4, b.of & 15);
            s.kind[drawn] = 1;
            s.colour[drawn] = col;
            s.night[drawn] = (0, engine_1.mix)(black, col, 0.22);
            s.lx[drawn] = b.lx * camera.rx + b.ly * camera.ry + b.lz * camera.rz;
            s.ly[drawn] = -(b.lx * camera.ux + b.ly * camera.uy + b.lz * camera.uz);
            s.lz[drawn] = b.lx * camera.fx + b.ly * camera.fy + b.lz * camera.fz;
        }
        else {
            s.kind[drawn] = 3;
            s.colour[drawn] = holeColour;
        }
        drawn += 1;
    }
    for (let k = 0; k < holesSeen && drawn < state_1.MOST_DRAWN; k += 1) {
        s.sx[drawn] = draw_lists_1.holeSX[k];
        s.sy[drawn] = draw_lists_1.holeSY[k];
        s.depth[drawn] = draw_lists_1.holeSD[k];
        s.rad[drawn] = draw_lists_1.holeSR[k];
        s.ring[drawn] = -1;
        s.bands[drawn] = 0;
        s.which[drawn] = draw_lists_1.holeOf[k] + 1;
        s.system[drawn] = -1;
        s.kind[drawn] = 3;
        s.colour[drawn] = holeColour;
        drawn += 1;
    }
    for (let k = 0; k < heartsSeen && drawn < state_1.MOST_DRAWN; k += 1) {
        s.sx[drawn] = draw_lists_1.heartSX[k];
        s.sy[drawn] = draw_lists_1.heartSY[k];
        s.depth[drawn] = draw_lists_1.heartSD[k];
        s.rad[drawn] = draw_lists_1.heartSR[k];
        s.ring[drawn] = -1;
        s.bands[drawn] = 0;
        s.which[drawn] = draw_lists_1.heartBack[k] === 1 ? -1 : 0;
        s.system[drawn] = -1;
        s.kind[drawn] = 4;
        s.colour[drawn] = holeColour;
        drawn += 1;
    }
    return { camera, drawn };
}
