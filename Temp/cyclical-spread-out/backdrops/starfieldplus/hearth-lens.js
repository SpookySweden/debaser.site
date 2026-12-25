"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.seesNothing = void 0;
exports.wholeFrom = wholeFrom;
exports.lensOver = lensOver;
exports.lensNow = lensNow;
const layers_1 = require("../seeing/layers");
const glow_1 = require("../cyclical/glow");
const sun_fate_1 = require("../cyclical/sun-fate");
const hearth_map_1 = require("../cyclical/hearth-map");
const draw_lists_1 = require("./draw-lists");
const draw_marks_1 = require("./draw-marks");
const hearth_1 = require("./hearth");
const hearth_live_1 = require("./hearth-live");
const portrait_1 = require("./portrait");
const skydial_1 = require("./skydial");
const state_1 = require("./state");
const sun_now_1 = require("./sun-now");
const universe_1 = require("./universe");
const whereabouts_1 = require("./whereabouts");
const kindOf = (portrait) => portrait?.field?.kind;
/** The age at which its suns are as old as they get (`draw-behind.ts`). */
const RED_AGE = 0.85;
/** How much of a galaxy is seen whole from here, 0 to 1 (0 too where HEARTH has none to show: off, STARFIELDPLUS's own, before its first suns). */
function wholeFrom(state, values) {
    const { portrait } = state;
    const kind = kindOf(portrait);
    if (!hearth_1.HEARTH.on || !state.features.omega || portrait === null || kind === undefined || state.rushing || values.starless === true)
        return 0;
    const wave = (0, portrait_1.waveOf)(state.outer.p);
    if (wave < 1e-6 || (0, portrait_1.gasOnly)(Math.round((0, state_1.num)(values, 'systems')), (0, skydial_1.coreOf)(state.systems), state.age))
        return 0;
    return (0, hearth_live_1.lensShare)(kind, (0, whereabouts_1.galaxyCameraOf)(state), portrait.radius, wave);
}
/** The holes there are, the great one first: as many as BLACK HOLES lets be seen. */
function holesOf(state, values) {
    const portrait = state.portrait;
    if (portrait === null || Math.round((0, state_1.num)(values, 'holes')) <= 0)
        return [];
    const unit = (0, hearth_map_1.unitOf)(kindOf(portrait) ?? 'spiral', portrait.radius);
    const great = state.holes.find((hole) => hole.giant === true);
    const others = state.holes.filter((hole) => hole.giant !== true).slice(0, Math.round((universe_1.MOST_HOLES * (0, state_1.num)(values, 'holes')) / 100));
    // (What a hole weighs goes as its own radius does.)
    const most = great?.r ?? Math.max(1e-6, ...others.map((hole) => hole.r));
    return [...(great === undefined ? [] : [great]), ...others].map((hole) => ({ x: hole.x / unit, y: hole.y / unit, z: hole.z / unit, weight: hole.r / most, great: hole === great }));
}
/** The suns that went dark whole, each where it stood: a hole too small for a ring. */
function shutOf(state) {
    const portrait = state.portrait;
    if (portrait === null)
        return [];
    const unit = (0, hearth_map_1.unitOf)(kindOf(portrait) ?? 'spiral', portrait.radius);
    const out = [];
    for (let k = 0; k < state.systems.length; k += 1) {
        const now = (0, sun_now_1.sunHere)(state, k);
        if (now === null || now.state !== 'gone' || now.end !== sun_fate_1.END.dark)
            continue;
        const { x, y, z } = state.systems[k];
        out.push({ x: x / unit, y: y / unit, z: z / unit, weight: 0, great: false });
    }
    return out;
}
/** The way a galaxy is seen in has nothing to show of this one. */
const seesNothing = (state, values, way) => (0, hearth_live_1.nothingIn)(way, kindOf(state.portrait) ?? 'spiral', (0, glow_1.glowIn)(values)?.gas ?? (0, draw_marks_1.shareOf)(values, 'gasShare'), (0, draw_marks_1.shareOf)(values, 'youngShare'), way === 'sealed' ? holesOf(state, values).length : 1);
exports.seesNothing = seesNothing;
/** `k` parts of 256 of `b`, the rest of `a`. */
const blend = (a, b, k) => (0xff000000 | ((((a & 0xff00ff) * (256 - k) + (b & 0xff00ff) * k) >>> 8) & 0xff00ff) | ((((a & 0xff00) * (256 - k) + (b & 0xff00) * k) >>> 8) & 0xff00)) >>> 0;
let own = new Uint32Array(0);
/** The lens over the picture so far, `by` of it (1: nothing is left of what is under). */
function lensOver(f, lens, by) {
    const { state, values, pixels, w, h, gcam, palette, farGround, still } = f;
    const { portrait } = state;
    if (portrait === null)
        return;
    if (own.length !== w * h)
        own = new Uint32Array(w * h);
    const at = by >= 1 ? pixels : own;
    (0, hearth_live_1.drawLens)(state, portrait, gcam, at, w, h, { wave: 1, palette, still, ground: farGround, age: (state.age ?? 0) / RED_AGE, gas: (0, draw_marks_1.shareOf)(values, 'gasShare'), young: (0, draw_marks_1.shareOf)(values, 'youngShare'), way: lens, mist: (0, glow_1.glowIn)(values) }, by, lens === 'sealed' ? holesOf(state, values) : [], lens === 'sealed' ? shutOf(state) : []);
    if (by >= 1) {
        // (The hover, the clicks and the meters read what was listed, whatever it is seen through.)
        draw_lists_1.drawnBy.is = state;
        draw_lists_1.drawnLast.is = f.drawn;
        state.systemsInView = f.systemsInView;
        state.bodiesInView = f.bodiesInView;
        return;
    }
    // (A hole lets no light by, in any way of seeing: over its dark the lens comes last.)
    for (let n = 0; n < f.drawn; n += 1) {
        if (draw_lists_1.scratch.kind[n] < 3)
            continue;
        const [X, Y, r] = [draw_lists_1.scratch.sx[n], draw_lists_1.scratch.sy[n], draw_lists_1.scratch.rad[n]];
        if (r < 1)
            continue;
        const late = Math.round(256 * by * by * by);
        for (let y = Math.max(0, Math.floor(Y - r)); y <= Math.min(h - 1, Y + r); y += 1)
            for (let x = Math.max(0, Math.floor(X - r)); x <= Math.min(w - 1, X + r); x += 1) {
                if ((x + 0.5 - X) * (x + 0.5 - X) + (y + 0.5 - Y) * (y + 0.5 - Y) > r * r)
                    continue;
                const i = y * w + x;
                own[i] = blend(pixels[i] || farGround, own[i] || farGround, Math.min(256, Math.round((256 * late) / Math.max(1, 256 * by))));
            }
    }
    const k = Math.round(256 * by);
    for (let i = 0; i < pixels.length; i += 1) {
        if (pixels[i] === own[i])
            continue;
        pixels[i] = blend(pixels[i] || farGround, own[i] || farGround, k);
    }
}
/** The lens this picture is drawn in and how much of it there is; from outside no light is worked out for the rest. (`SEEING.layer` is put back by `sim.ts`.) */
function lensNow(state, values) {
    const { lens } = layers_1.SEEING;
    if (lens === null)
        return null;
    const by = wholeFrom(state, values);
    return by > 0 ? { lens, by } : null;
}
