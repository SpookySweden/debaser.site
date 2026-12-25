"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.beforeALens = beforeALens;
exports.listHoles = listHoles;
/* OMEGA's picture, 3: which black holes are in view and bend the sky. (Cut from `sim.ts`, 2026-12-22; which file for what: docs/omega-files.md.) */
const body_1 = require("./body");
const galaxy_1 = require("./galaxy");
const lensing_1 = require("./lensing");
const heart_1 = require("./heart");
const grand_1 = require("./grand");
const hole_far_1 = require("./hole-far");
const universe_1 = require("./universe");
const powers_1 = require("./powers");
const draw_behind_1 = require("./draw-behind");
const draw_lists_1 = require("./draw-lists");
const framing_1 = require("./framing");
const state_1 = require("./state");
const whereabouts_1 = require("./whereabouts");
/** GRAND's hole in the list (its `lensDisc` Infinity: the sky is bent as it is drawn, not after): how far out it is drawn. */
let grandLens = Infinity;
/** How far round a hole of the list the sky is touched: what it bends, and for a giant what is drawn of it. */
const lensOut = (k) => (draw_lists_1.lensDisc[k] === Infinity ? grandLens : draw_lists_1.lensDisc[k] > 0 ? Math.max((0, lensing_1.rimReach)(draw_lists_1.lensDisc[k]), draw_lists_1.lensDisc[k] * heart_1.HEART_REACH) : (0, lensing_1.lensReach)(draw_lists_1.lensRing[k]));
/** Keeps the biggest rings, giants first, at most MOST_LENSES and about LENS_SCREENS screens of sky bent in all (always the biggest one). */
function capLenses(w, h) {
    draw_lists_1.lensKeep.length = draw_lists_1.lensX.length;
    for (let k = 0; k < draw_lists_1.lensX.length; k += 1)
        draw_lists_1.lensKeep[k] = k;
    draw_lists_1.lensKeep.sort((a, b) => Number(draw_lists_1.lensDisc[b] > 0) - Number(draw_lists_1.lensDisc[a] > 0) || draw_lists_1.lensRing[b] - draw_lists_1.lensRing[a]);
    let area = 0;
    let kept = 0;
    for (const k of draw_lists_1.lensKeep) {
        const side = lensOut(k) * 2;
        const more = draw_lists_1.lensDisc[k] === Infinity ? 0 : Math.min(w, side) * Math.min(h, side);
        if (kept >= draw_lists_1.MOST_LENSES || (kept > 0 && area + more > draw_lists_1.LENS_SCREENS * w * h))
            break;
        area += more;
        kept += 1;
    }
    if (kept === draw_lists_1.lensX.length)
        return;
    const keep = draw_lists_1.lensKeep.slice(0, kept);
    const [xs, ys, rs, ds, gs] = [keep.map((k) => draw_lists_1.lensX[k]), keep.map((k) => draw_lists_1.lensY[k]), keep.map((k) => draw_lists_1.lensRing[k]), keep.map((k) => draw_lists_1.lensDepth[k]), keep.map((k) => draw_lists_1.lensDisc[k])];
    draw_lists_1.lensX.length = draw_lists_1.lensY.length = draw_lists_1.lensRing.length = draw_lists_1.lensDepth.length = draw_lists_1.lensDisc.length = 0;
    draw_lists_1.lensX.push(...xs);
    draw_lists_1.lensY.push(...ys);
    draw_lists_1.lensRing.push(...rs);
    draw_lists_1.lensDepth.push(...ds);
    draw_lists_1.lensDisc.push(...gs);
}
/** Whether a dot here is in front of a hole that bends the sky under it (so it is drawn after that hole has bent). */
function beforeALens(sx, sy, depth) {
    for (let k = 0; k < draw_lists_1.lensX.length; k += 1) {
        if (draw_lists_1.lensDepth[k] <= depth)
            continue;
        const reach = lensOut(k);
        const dx = sx - draw_lists_1.lensX[k], dy = sy - draw_lists_1.lensY[k];
        if (dx * dx + dy * dy < reach * reach)
            return true;
    }
    return false;
}
/** The holes in view, listed; and the lists of dots emptied for this picture. */
function listHoles(f) {
    const { state, values, w, h, realCamera, gearG, camera, size, focal, rush, far, portrait, wave, heartShare, galaxy, grandHole } = f;
    // BLACK HOLES (step 2 of STARFIELDPLUS-3; `./lensing.ts`): every black hole in view, the ones out between the systems and the
    // ones added with POWERS, bends what is behind it round it. Listed here, bent in depth order as the bodies are drawn below, so
    // a hole bends the far sky and the suns and planets behind it, and not what is in front. BLACK HOLES 0 lists none, and holes
    // added look as they did.
    const holesShown = Math.round((universe_1.MOST_HOLES * (0, state_1.num)(values, 'holes')) / 100);
    let holesSeen = 0;
    draw_lists_1.lensX.length = 0;
    draw_lists_1.lensY.length = 0;
    draw_lists_1.lensRing.length = 0;
    draw_lists_1.lensDepth.length = 0;
    draw_lists_1.lensDisc.length = 0;
    draw_lists_1.heartInk.clear();
    draw_lists_1.bandGlow.length = 0;
    // THE HEART (R1207-02): a giant hole is drawn from anywhere in its galaxy, whatever BLACK HOLES says (that only decides
    // whether it bends the sky). Listed with the holes that bend, first, so an orbit's dots in front of it are drawn over it.
    let heartsSeen = 0;
    draw_lists_1.heartAt.x = NaN;
    draw_lists_1.heartAt.y = NaN;
    for (const hole of state.holes) {
        if (hole.giant !== true || heartsSeen >= draw_lists_1.MOST_HEARTS || heartShare <= 0)
            continue;
        if (hole === grandHole) {
            // In sight at all: its middle or its disc (near by, that is everywhere you look).
            const g = draw_lists_1.giantSeen;
            // (NIGHT SKY: drawn away to nothing, it is not there to be found, drawn or bent round.)
            // (THE HOLE IS FAR: too small to see, it is still where its galaxy's bright middle stands, seen from outside.)
            if ((0, draw_behind_1.holeLight)(hole, (0, hole_far_1.darkOf)(hole) * heartShare, camera) <= 0 && (hole.truly === undefined || wave <= 0))
                continue;
            grandLens = g.reach;
            if (grandLens < Infinity && (!g.front || g.hx < -grandLens || g.hx > w + grandLens || g.hy < -grandLens || g.hy > h + grandLens))
                continue;
            grand_1.grand.drawn = true;
            draw_lists_1.heartAt.x = g.hx;
            draw_lists_1.heartAt.y = g.hy;
            draw_lists_1.lensX.push(g.hx);
            draw_lists_1.lensY.push(g.hy);
            draw_lists_1.lensRing.push(Infinity);
            draw_lists_1.lensDepth.push(Math.fround(g.ahead * g.distance * gearG));
            draw_lists_1.lensDisc.push(Infinity);
            draw_lists_1.heartSX[heartsSeen] = g.hx;
            draw_lists_1.heartSY[heartsSeen] = g.hy;
            draw_lists_1.heartSR[heartsSeen] = focal * Math.tan(Math.min(1.5, g.edge));
            draw_lists_1.heartSD[heartsSeen] = g.ahead * g.distance * gearG;
            draw_lists_1.heartBack[heartsSeen] = g.front ? 0 : 1;
            heartsSeen += 1;
            continue;
        }
        (0, whereabouts_1.seenAt)(state, hole.x, hole.y, hole.z, draw_lists_1.at);
        (0, universe_1.project)(camera, draw_lists_1.at.x, draw_lists_1.at.y, draw_lists_1.at.z, w, h, draw_lists_1.where);
        if (draw_lists_1.where.depth < universe_1.NEAR_PLANE)
            continue;
        // Its true size: SIZE swells the suns and planets, so they can be seen; a heart is big enough.
        let rad = Math.min(((hole.truly === undefined ? hole.r : (0, hole_far_1.darkOf)(hole)) * (hole.giant === true ? heartShare : 1) * focal) / draw_lists_1.where.depth, h * (state.visit?.heart === hole ? framing_1.HEART_NEAREST : heart_1.HEART_MOST));
        // In RUSH, where only the nearest repeat of anything is drawn, it grows out of nothing at the edge instead of popping in.
        if (rush)
            rad *= Math.min(1, Math.max(0, (far - draw_lists_1.where.depth) / (far * 0.4)));
        if (rad <= 0)
            continue;
        const out = Math.max(rad * heart_1.HEART_REACH, heart_1.HEART_LEAST, state.heartKnot);
        const touched = holesShown > 0 ? Math.max(out, (0, lensing_1.rimReach)(rad)) : out;
        if (draw_lists_1.where.sx < -touched || draw_lists_1.where.sx > w + touched || draw_lists_1.where.sy < -touched || draw_lists_1.where.sy > h + touched)
            continue;
        draw_lists_1.lensX.push(draw_lists_1.where.sx);
        draw_lists_1.lensY.push(draw_lists_1.where.sy);
        draw_lists_1.lensRing.push(rad * lensing_1.LENS.ring);
        // Rounded as the bodies' depths are, so the sky is bent before the heart is drawn, never after.
        draw_lists_1.lensDepth.push(Math.fround(draw_lists_1.where.depth * gearG));
        draw_lists_1.lensDisc.push(rad);
        draw_lists_1.heartSX[heartsSeen] = draw_lists_1.where.sx;
        draw_lists_1.heartSY[heartsSeen] = draw_lists_1.where.sy;
        draw_lists_1.heartSR[heartsSeen] = rad;
        draw_lists_1.heartSD[heartsSeen] = draw_lists_1.where.depth * gearG;
        draw_lists_1.heartBack[heartsSeen] = 0;
        heartsSeen += 1;
    }
    if (heartsSeen > 0 && portrait !== null && !rush)
        (0, body_1.bodyColours)(draw_lists_1.bandGlow);
    else if (heartsSeen > 0 && galaxy > 0)
        (0, galaxy_1.glowColours)(draw_lists_1.bandGlow);
    if (holesShown > 0) {
        const bend = (x, y, z, r, natural, hole = -1) => {
            (0, whereabouts_1.seenAt)(state, x, y, z, draw_lists_1.at);
            (0, universe_1.project)(camera, draw_lists_1.at.x, draw_lists_1.at.y, draw_lists_1.at.z, w, h, draw_lists_1.where);
            if (draw_lists_1.where.depth < universe_1.NEAR_PLANE || draw_lists_1.where.depth > far)
                return;
            const rad = (r * size * focal) / draw_lists_1.where.depth;
            const ring = rad * lensing_1.LENS.ring;
            if (hole < 0 || rad < draw_lists_1.LOOSE_FROM) {
                if (draw_lists_1.where.sx < -ring * 4 || draw_lists_1.where.sx > w + ring * 4 || draw_lists_1.where.sy < -ring * 4 || draw_lists_1.where.sy > h + ring * 4)
                    return;
                draw_lists_1.lensX.push(draw_lists_1.where.sx);
                draw_lists_1.lensY.push(draw_lists_1.where.sy);
                draw_lists_1.lensRing.push(ring);
                draw_lists_1.lensDepth.push(draw_lists_1.where.depth * gearG);
                draw_lists_1.lensDisc.push(0);
            }
            if (natural && rad >= 1.2 && holesSeen < universe_1.MOST_HOLES) {
                // Big enough to show its disc: drawn with the bodies, in depth order.
                [draw_lists_1.holeSX[holesSeen], draw_lists_1.holeSY[holesSeen], draw_lists_1.holeSR[holesSeen], draw_lists_1.holeSD[holesSeen], draw_lists_1.holeOf[holesSeen]] = [draw_lists_1.where.sx, draw_lists_1.where.sy, rad, draw_lists_1.where.depth * gearG, hole];
                holesSeen += 1;
            }
        };
        let plain = 0;
        const loose = (0, framing_1.grandly)(state) && wave < 1;
        for (let k = 0; k < state.holes.length; k += 1) {
            const hole = state.holes[k];
            if (hole.giant === true)
                continue;
            if (plain >= holesShown)
                break;
            plain += 1;
            bend(hole.x, hole.y, hole.z, hole.r / (0, draw_behind_1.holeAway)(hole, camera), true, loose ? k : -1);
        }
        for (const b of state.sb.free) {
            if (b.kind !== powers_1.HOLE || values.showing === true)
                continue;
            if (state.ruler.of < 0 || state.ruler.g === 1) {
                bend(b.x, b.y, b.z, b.r, false);
                continue;
            }
            // (TRUE BODIES: in a system's own ruler the sky is bent where the hole is DRAWN, by the real camera, whose depths are the frame's already.)
            (0, whereabouts_1.seenPlace)(state, b, draw_lists_1.at);
            (0, universe_1.project)(realCamera, draw_lists_1.at.x, draw_lists_1.at.y, draw_lists_1.at.z, w, h, draw_lists_1.where);
            const ring = ((b.r * size * focal) / draw_lists_1.where.depth) * lensing_1.LENS.ring;
            if (draw_lists_1.where.depth < universe_1.NEAR_PLANE || draw_lists_1.where.depth / state.ruler.g > far || draw_lists_1.where.sx < -ring * 4 || draw_lists_1.where.sx > w + ring * 4 || draw_lists_1.where.sy < -ring * 4 || draw_lists_1.where.sy > h + ring * 4)
                continue;
            draw_lists_1.lensX.push(draw_lists_1.where.sx);
            draw_lists_1.lensY.push(draw_lists_1.where.sy);
            draw_lists_1.lensRing.push(ring);
            draw_lists_1.lensDepth.push(Math.fround(draw_lists_1.where.depth));
            draw_lists_1.lensDisc.push(0);
        }
        if (draw_lists_1.lensX.length > 1)
            capLenses(w, h);
    }
    draw_lists_1.laterAt.length = 0;
    draw_lists_1.glintAt.length = 0;
    draw_lists_1.glintCol.length = 0;
    draw_lists_1.glintDepth.length = 0;
    draw_lists_1.glintOver.length = 0;
    draw_lists_1.glintInk.length = 0;
    draw_lists_1.backAt.length = 0;
    draw_lists_1.backCol.length = 0;
    draw_lists_1.laterCol.length = 0;
    draw_lists_1.laterDepth.length = 0;
    return { holesShown, holesSeen, heartsSeen };
}
