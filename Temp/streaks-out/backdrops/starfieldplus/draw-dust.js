"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.drawDust = drawDust;
exports.skySoundMeters = skySoundMeters;
exports.spaceSoundMeters = spaceSoundMeters;
/* OMEGA's picture, THE NEAR DUST and its streaks. (Cut from `sim.ts`, 2026-12-22; which file for what: docs/omega-files.md.) */
const engine_1 = require("../engine");
const sim_1 = require("../starfield/sim");
const universe_1 = require("./universe");
const loose_1 = require("./loose");
const powers_1 = require("./powers");
const draw_lists_1 = require("./draw-lists");
const draw_marks_1 = require("./draw-marks");
const state_1 = require("./state");
const whereabouts_1 = require("./whereabouts");
const on_page_1 = require("./on-page");
/** DUST LIGHT 100: a sun lights the dust out to this many times its reach (half that at the default 50). */
const DUST_LIGHT_REACH = 3;
/** Where `streakEnd` puts a streak's far end. */
const streakTo = { x: 0, y: 0 };
/**
 * A dust speck's streak, drawn back along its last step on the screen, `trail` times that step (STARFIELDPLUS-3 step 4): its
 * far end stopped short of the middle of the screen, the point the flight heads for. Nothing coming toward the camera was ever
 * past it, but a speck near the line of flight can move so far between two drawings (more when drawing falls behind the
 * steps) that `trail` of that step ran on through the middle and out the other side. The systems' streaks never do (they are
 * far off), so they keep their own formula.
 */
function streakEnd(sx, sy, lastX, lastY, trail, w, h) {
    let dx = (lastX - sx) * trail;
    let dy = (lastY - sy) * trail;
    const [rx, ry] = [sx - w / 2, sy - h / 2];
    const out = rx * rx + ry * ry;
    // How far the streak goes back toward the middle; kept to nine tenths of the way there.
    const back = dx * rx + dy * ry;
    if (back < 0 && out + back < out * 0.1) {
        const k = (-0.9 * out) / back;
        dx *= k;
        dy *= k;
    }
    streakTo.x = sx + dx;
    streakTo.y = sy + dy;
}
/** DUST LIGHT: the suns near enough the camera to light its dust this frame, at most `LIT_MOST` (which, where, how far, colour). */
const LIT_MOST = 6;
const lit = { k: new Int32Array(LIT_MOST), x: new Float64Array(LIT_MOST), y: new Float64Array(LIT_MOST), z: new Float64Array(LIT_MOST), r: new Float64Array(LIT_MOST), edge: new Float64Array(LIT_MOST), colour: new Uint32Array(LIT_MOST), count: 0 };
const litAt = { x: 0, y: 0, z: 0 };
/**
 * The near dust: specks in a box round the camera that fly past as it moves, streaking back along their way the faster it
 * goes (as long as WARP says). Only in RUSH and while drifting fast enough to show; DUST sets how many. DUST LIGHT (step 4):
 * a speck near a sun takes its colour, more the nearer; 0 leaves every speck white.
 */
function drawDust(state, values, pixels, palette, trail, systems, sunColourOf) {
    const { w, h, camera } = state;
    const count = Math.round(((0, state_1.num)(values, 'dust') / 100) * state_1.MOST_DUST);
    const moving = Math.abs(state.velocity);
    if (count === 0 || moving < 1) {
        state.dustX.fill(Number.NaN);
        return;
    }
    const black = (0, engine_1.pixel)(0, 0, 0);
    const white = (0, engine_1.dye)(palette, 'white');
    const half = state_1.DUST_BOX / 2;
    // The suns whose light reaches into the dust's box: how far a sun lights is a part of its reach, more with DUST LIGHT.
    const light = (0, state_1.num)(values, 'dustlight') / 100;
    lit.count = 0;
    if (light > 0) {
        for (let k = 0; k < systems; k += 1) {
            const how = state.sb.how[k];
            if (how === powers_1.DWARF || (0, loose_1.gone)(state.sb, k))
                continue;
            const r = state.systems[k].reach * DUST_LIGHT_REACH * light;
            (0, whereabouts_1.middleOf)(state, k, state.rushing, litAt);
            // (G1: in a system's ruler another sun is that many times as far from the followed one, where the camera's numbers are.)
            if (state.ruler.of >= 0 && k !== state.ruler.of) {
                const f = (0, whereabouts_1.rulerAt)(state, state.ruler.of);
                [litAt.x, litAt.y, litAt.z] = [f.x + (litAt.x - f.x) * state.ruler.g, f.y + (litAt.y - f.y) * state.ruler.g, f.z + (litAt.z - f.z) * state.ruler.g];
            }
            // How far the camera is from the edge of its light (less than nothing: inside it).
            const edge = Math.hypot(litAt.x - camera.x, litAt.y - camera.y, litAt.z - camera.z) - r;
            if (edge > half * 1.8)
                continue;
            // When the list is full, the sun whose light reaches least far in gives its place to a nearer one (review finding:
            // kept in order of number, the sun being passed was left out in about a quarter of a rush at DUST LIGHT 100).
            let n = lit.count;
            if (n === LIT_MOST) {
                n = 0;
                for (let m = 1; m < LIT_MOST; m += 1)
                    if (lit.edge[m] > lit.edge[n])
                        n = m;
                if (edge >= lit.edge[n])
                    continue;
            }
            else
                lit.count += 1;
            [lit.k[n], lit.x[n], lit.y[n], lit.z[n], lit.r[n], lit.edge[n], lit.colour[n]] = [k, litAt.x, litAt.y, litAt.z, r, edge, sunColourOf(k)];
        }
    }
    const strength = Math.min(1, light * 1.6);
    // Specks show as the speed builds: barely while drifting, bright in a rush.
    const shown = Math.min(1, moving / 40);
    const jumped = Math.hypot(camera.x - state.lastCamera.x, camera.y - state.lastCamera.y, camera.z - state.lastCamera.z) > half;
    for (let n = 0; n < count; n += 1) {
        const rx = (0, state_1.wrap)(state.dust[n * 3] - camera.x, state_1.DUST_BOX);
        const ry = (0, state_1.wrap)(state.dust[n * 3 + 1] - camera.y, state_1.DUST_BOX);
        const rz = (0, state_1.wrap)(state.dust[n * 3 + 2] - camera.z, state_1.DUST_BOX);
        // Where it was relative to the camera a step ago: if that wrapped to the other side of the box, it has just come round.
        const ox = (0, state_1.wrap)(state.dust[n * 3] - state.lastCamera.x, state_1.DUST_BOX);
        const oy = (0, state_1.wrap)(state.dust[n * 3 + 1] - state.lastCamera.y, state_1.DUST_BOX);
        const oz = (0, state_1.wrap)(state.dust[n * 3 + 2] - state.lastCamera.z, state_1.DUST_BOX);
        const cameBack = jumped || Math.abs(rx - ox) > half || Math.abs(ry - oy) > half || Math.abs(rz - oz) > half;
        (0, universe_1.project)(camera, camera.x + rx, camera.y + ry, camera.z + rz, w, h, draw_lists_1.where);
        const [lastX, lastY] = [state.dustX[n], state.dustY[n]];
        if (draw_lists_1.where.depth < universe_1.NEAR_PLANE * 2 || draw_lists_1.where.sx < 0 || draw_lists_1.where.sx >= w || draw_lists_1.where.sy < 0 || draw_lists_1.where.sy >= h) {
            state.dustX[n] = Number.NaN;
            continue;
        }
        state.dustX[n] = draw_lists_1.where.sx;
        state.dustY[n] = draw_lists_1.where.sy;
        // Brighter near, gone at the box's edge so none pops in.
        let bright = Math.max(0, 1 - draw_lists_1.where.depth / half) * shown;
        if (bright <= 0.03)
            continue;
        // Lit by the nearest sun whose light reaches it: its colour, and a little brighter, the nearer the more.
        let tint = white;
        if (lit.count > 0) {
            const [px, py, pz] = [camera.x + rx, camera.y + ry, camera.z + rz];
            let most = 0;
            for (let m = 0; m < lit.count; m += 1) {
                const near = 1 - Math.hypot(px - lit.x[m], py - lit.y[m], pz - lit.z[m]) / lit.r[m];
                if (near > most)
                    [most, tint] = [near, lit.colour[m]];
            }
            if (most > 0) {
                tint = (0, engine_1.mix)(white, tint, strength * Math.min(1, most * 1.5));
                bright = Math.min(1, bright * (1 + most * strength));
            }
            else
                tint = white;
        }
        const colour = (0, on_page_1.overPage)(black, tint, 0.15 + bright * 0.75);
        if (trail > 0.2 && !cameBack && !Number.isNaN(lastX) && (!state.features.omega || (0, draw_lists_1.cameFrom)(camera, state.lastCamera, camera.x + rx, camera.y + ry, camera.z + rz, w, h, 0, 0))) {
            // (OMEGA: back along the way the camera came, as it faces now, as a sun's streak: the view turning streaks no speck.)
            if (state.features.omega)
                streakEnd(draw_lists_1.where.sx, draw_lists_1.where.sy, draw_lists_1.came.sx, draw_lists_1.came.sy, trail, w, h);
            else
                streakEnd(draw_lists_1.where.sx, draw_lists_1.where.sy, lastX, lastY, trail, w, h);
            const [ex, ey] = [streakTo.x, streakTo.y];
            if (Math.abs(ex - draw_lists_1.where.sx) + Math.abs(ey - draw_lists_1.where.sy) < (w + h) / 2.5)
                (0, sim_1.line)(pixels, w, h, draw_lists_1.where.sx, draw_lists_1.where.sy, ex, ey, 1, (0, on_page_1.overPage)(black, colour, 0.55));
            globalThis.__streak?.('dust', Math.hypot(ex - draw_lists_1.where.sx, ey - draw_lists_1.where.sy), Math.abs(ex - draw_lists_1.where.sx) + Math.abs(ey - draw_lists_1.where.sy) < (w + h) / 2.5);
        }
        (0, draw_marks_1.dot)(pixels, w, h, draw_lists_1.where.sx, draw_lists_1.where.sy, draw_lists_1.where.depth < half * 0.25 ? 2 : 1, colour);
    }
}
/**
 * SKY SOUND's readings (R1205-18), in the meters the page already gets every half second: the wind and the storm where you
 * are (0 to 100, 0 out of the air), the lightning flashes lit so far (a count: the page rolls thunder for each new one) and
 * how close the last one was (100 nearest). Their ids are what `SkySound.tsx` reads.
 */
function skySoundMeters(state) {
    const { hear } = state;
    return [
        { id: 'sky-wind', label: 'WIND HERE', value: Math.round(hear.wind * 100), most: 100 },
        { id: 'sky-storm', label: 'STORM HERE', value: Math.round(hear.storm * 100), most: 100 },
        { id: 'sky-flashes', label: 'FLASHES', value: hear.flashes, most: Math.max(10, hear.flashes) },
        { id: 'sky-close', label: 'LAST FLASH NEAR', value: Math.round(hear.close * 100), most: 100 },
    ];
}
/** SPACE SOUND's readings (0 to 100): the three voices where the camera is. Their ids are what `SkySound.tsx` reads. */
function spaceSoundMeters(state) {
    const { space } = state.hear;
    return [
        { id: 'space-wash', label: 'SPACE WASH', value: Math.round(space.wash * 100), most: 100 },
        { id: 'space-hiss', label: 'SPACE HISS', value: Math.round(space.hiss * 100), most: 100 },
        { id: 'space-shimmer', label: 'SPACE SHIMMER', value: Math.round(space.shimmer * 100), most: 100 },
    ];
}
