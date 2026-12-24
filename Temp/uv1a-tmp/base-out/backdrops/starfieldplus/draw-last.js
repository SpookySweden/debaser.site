"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.drawBracket = drawBracket;
exports.drawLast = drawLast;
/* OMEGA's picture, 8, OVER EVERYTHING: the bracket, the eye's exposure, the afterglow, the near dust, the bloom. (Cut from `sim.ts`, 2026-12-22; which file for what: docs/omega-files.md.) */
const engine_1 = require("../engine");
const bloom_1 = require("./bloom");
const looking_1 = require("../seeing/looking");
const faraway_1 = require("./faraway");
const galaxy_1 = require("./galaxy");
const nightsky_1 = require("./nightsky");
const grand_1 = require("./grand");
const zoomfx_1 = require("./zoomfx");
const skydial_1 = require("./skydial");
const sun_now_1 = require("./sun-now");
const stages_1 = require("./stages");
const draw_added_1 = require("./draw-added");
const draw_dust_1 = require("./draw-dust");
const draw_glow_1 = require("./draw-glow");
const draw_lists_1 = require("./draw-lists");
const draw_marks_1 = require("./draw-marks");
const framing_1 = require("./framing");
const hands_picks_1 = require("./hands-picks");
const inside_1 = require("./inside");
/**
 * NEVER LOST: a small dotted bracket round the sun followed, fading in over the PULL-BACK's first stretch. Its four corners
 * are three dots each, BRACKET cells out; kept with the far stages' cells, so it leaves no AFTERGLOW trail as the view turns.
 */
function drawBracket(f, put) {
    const { bracket, bracketX, bracketY, farGround, white } = f;
    if (Number.isNaN(bracketX))
        return;
    const cx = Math.round(bracketX - 0.5);
    const cy = Math.round(bracketY - 0.5);
    const ink = (0, engine_1.mix)(farGround, white, framing_1.BRACKET_LIGHT * bracket);
    for (const sx of [-1, 1]) {
        for (const sy of [-1, 1]) {
            put(cx + sx * framing_1.BRACKET, cy + sy * framing_1.BRACKET, ink);
            put(cx + sx * (framing_1.BRACKET - 2), cy + sy * framing_1.BRACKET, ink);
            put(cx + sx * framing_1.BRACKET, cy + sy * (framing_1.BRACKET - 2), ink);
        }
    }
}
let soupLit = new Uint32Array(0);
/** What goes over everything. */
function drawLast(f) {
    const { state, values, pixels, palette, w, h, gcam, chosen, fromSet, sunColour, white, still, farGround, trail, from, holed, count, drawn, systemsInView, bodiesInView, terrainNow, airy, sb, groundNear, groundMs, blooming, clouded, } = f;
    const s = draw_lists_1.scratch;
    if (sb.touched) {
        (0, draw_added_1.drawSparks)(state, pixels, gcam, (tone) => (chosen === 'sky' ? (0, engine_1.dye)(palette, draw_marks_1.SUN_HEAT[Math.floor(tone * draw_marks_1.SUN_HEAT.length) % draw_marks_1.SUN_HEAT.length]) : fromSet(tone)));
        (0, draw_added_1.drawFlashes)(state, pixels, (heat) => sunColour(heat, heat), white);
    }
    // AFTERGLOW before the near dust: the dust already draws its own speed streaks, and glowing those turned a RUSH into a web
    // of lines (the first look renders, STARFIELDPLUS-3 step 5), so the dust is drawn over the glow and never kept in it.
    // The far stages' cells are kept out of the glow: a twinkle or a hand-over fading leaves nothing behind (R1201-11).
    drawBracket(f, (x, y, ink) => (0, stages_1.farCell)(draw_lists_1.farCells, pixels, w, h, x, y, ink));
    (0, stages_1.hideFar)(draw_lists_1.farCells, pixels);
    // EYE ADJUSTING (R1201-40 push 4): the picture at the exposure the eye has (the far stages' cells, out just now, left as drawn);
    // it adjusts only while zoomed onto a system.
    // (OMEGA's is smooth and quick; STARFIELDPLUS, frozen, keeps its steps.)
    // (A flash of lightning is over before an eye can follow it: `inside.ts`.)
    if (state.features.omega)
        (0, zoomfx_1.exposeBy)(pixels, (0, zoomfx_1.eyeEase)(state.eye, (0, inside_1.flashing)(state) ? state.eye.seen : (0, zoomfx_1.lightOfScreen)(pixels, w, h), state.clock, still, draw_glow_1.EYE_GAP, state.visit !== null), farGround, 1);
    else
        (0, zoomfx_1.expose)(pixels, (0, zoomfx_1.eyeStep)(state.eye, (0, zoomfx_1.lightOfScreen)(pixels, w, h), state.clock, still, draw_glow_1.EYE_GAP, state.visit !== null));
    (0, draw_glow_1.keepGlow)(state, values, pixels, airy, farGround);
    (0, stages_1.showFar)(draw_lists_1.farCells, pixels);
    (0, draw_dust_1.drawDust)(state, values, pixels, palette, trail, count, (k) => sunColour((0, sun_now_1.heatSeen)(state, k, state.systems[k].heat), (state.systems[k].heat * 7.3) % 1, k));
    // THE BLOOM, on what is still empty sky (and as light on its faintest dots): never on a planet, a moon or a hole, and AFTERGLOW
    // never keeps it.
    if (blooming) {
        (0, bloom_1.bloomKeepNone)(h);
        // (A planet's or a moon's dot, however small, keeps its own colour: the glow lights only the sky and the faint stars, never a world: Luke, 2026-12-11, planets changing colour with distance.)
        for (let n = 0; n < drawn; n += 1)
            if (s.kind[n] !== 0 && !(0, hands_picks_1.notInFront)(n) && (s.rad[n] >= 1.5 || s.kind[n] <= 2))
                (0, bloom_1.bloomKeep)(w, h, s.sx[n], s.sy[n], s.kind[n] >= 3 ? s.rad[n] * 1.06 + 1 : Math.max(0.8, s.rad[n]));
        for (let n = 0; n < draw_lists_1.BLOOM_DOTS.length; n += 2)
            (0, bloom_1.bloomKeep)(w, h, draw_lists_1.BLOOM_DOTS[n] + 0.5, draw_lists_1.BLOOM_DOTS[n + 1] + 0.5, 0.8);
        // (NEBULAE: among its clouds the glow is added in its own dots all the way, or on their faint light its first whole step is the edge of a disc.)
        (0, bloom_1.bloomDraw)(pixels, w, h, farGround, airy, terrainNow === null, clouded ? 1 : faraway_1.farNow.along);
    }
    // NIGHT SKY: the light the empty sky has of its own at this hour of the universe (none through the long middle: black).
    // (Close to a star only, never over the whole galaxy: there the black round it stays black. Luke: "the space itself needs to be blacker".)
    // (While the universe is a hot soup it is all round you wherever you are, and is all the sky's light.)
    if (galaxy_1.farSky.soup !== undefined) {
        const hour = (0, nightsky_1.skyHour)(galaxy_1.farSky.hour);
        if (soupLit.length !== pixels.length)
            soupLit = new Uint32Array(pixels.length);
        (0, nightsky_1.fillGlow)(soupLit, w, h, farGround, (0, engine_1.dye)(palette, 'tangerine'), hour.glow * faraway_1.farNow.along * (0, looking_1.skyShare)());
        if (galaxy_1.farSky.soup(soupLit, w, h, gcam))
            (0, nightsky_1.laySky)(pixels, soupLit, w, h, farGround);
        else
            (0, nightsky_1.drawGlow)(pixels, w, h, farGround, (0, engine_1.dye)(palette, 'tangerine'), hour.glow * faraway_1.farNow.along * (0, looking_1.skyShare)(), hour.first);
    }
    else if (faraway_1.farNow.along > 0) {
        const hour = (0, nightsky_1.skyHour)(galaxy_1.farSky.hour);
        (0, nightsky_1.drawGlow)(pixels, w, h, farGround, (0, engine_1.dye)(palette, hour.first ? 'tangerine' : 'light-red'), hour.glow * faraway_1.farNow.along * (0, looking_1.skyShare)(), hour.first);
    }
    state.systemsInView = systemsInView;
    state.bodiesInView = bodiesInView;
    if (holed.is && !still)
        (0, grand_1.careAfter)(state.care, grand_1.CARE.now() - from);
    // (In OMEGA with DETAIL on AUTO, what this comes to is AUTO's to let through: `cyclical/auto-near.ts` shedNear. A DETAIL picked: as it is.)
    if (!still)
        (0, skydial_1.stepGovernor)(state.gov, grand_1.CARE.now() - from, 1 / 60, groundNear, groundMs);
}
