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
const hearth_map_1 = require("../cyclical/hearth-map");
const hearth_1 = require("./hearth");
const loose_1 = require("./loose");
const kept_1 = require("./nebula/kept");
const live_1 = require("./nebula/live");
const near_ways_1 = require("./near-ways");
const one_light_1 = require("./one-light");
const sky_band_1 = require("./sky-band");
const dust_passing_1 = require("./dust-passing");
const dust_specks_1 = require("./dust-specks");
const system_dust_1 = require("./system-dust");
const draw_behind_1 = require("./draw-behind");
const whereabouts_1 = require("./whereabouts");
const NEAR = new WeakMap();
function nearOf(state) {
    let kept = NEAR.get(state);
    if (kept === undefined)
        NEAR.set(state, (kept = { sheet: null, coarse: null, dust: (0, system_dust_1.newDust)(), band: (0, sky_band_1.newBand)(), seam: 0, goal: -1, lit: 0 }));
    return kept;
}
/** So far over the seam one goes at most in a picture (a click on another sun takes one from beside it to far off at once). */
const SEAM_PACE = 1 / 25;
/** The heart of a galaxy so old, as HEARTH has it (a twelfth of a millisecond, and kept). */
const HEARTS_KEPT = new Map();
let heartsOf = null;
/** So much of its light from among its suns: its crowd carries the rest. (All of it as one glow was a blob that outshone the sun one goes to.) */
const HEART_WITHIN = { young: 0.25, old: 0.3 };
function heartOfAge(palette, giant, age) {
    const old = Math.round(age * 50) / 50, key = `${giant}|${old}`;
    if (heartsOf !== palette || HEARTS_KEPT.size > 60)
        HEARTS_KEPT.clear();
    heartsOf = palette;
    let heart = HEARTS_KEPT.get(key);
    if (heart === undefined)
        HEARTS_KEPT.set(key, (heart = (0, hearth_1.heartTable)((0, hearth_1.inksAt)((name) => (0, engine_1.dye)(palette, name), old), giant ? 'giant' : 'disc')));
    return heart;
}
/** The band's sky made a little further, for the sun one follows: begun when that is chosen, long before one is there. Gives how much of it is to be seen in this picture. */
function stepSkyBand(f) {
    const { state, still } = f, { portrait, visit } = state;
    Object.assign(sky_band_1.bandNow, { share: 0, seam: 0, goal: -1, lit: 0 });
    if (!(0, near_ways_1.nearly)('band') || !state.features.omega || state.rushing || portrait?.skyField === undefined || state.age === undefined || visit === null || visit.heart !== undefined || visit.spot !== undefined)
        return 0;
    const kept = nearOf(state), { band } = kept, goal = state.systems[visit.system], { gcam } = f;
    (0, sky_band_1.bandStep)(band, portrait.skyField(state.age), goal.x, goal.y, goal.z, still, state.age);
    // (It comes by just so much as the galaxy's own drawing goes: that is seen from where one stands, this from the sun one goes to, and by then the two are the same.)
    const want = !(0, near_ways_1.nearly)('seam') ? 0 : (0, sky_band_1.seamAt)(Math.hypot(goal.x - gcam.x, goal.y - gcam.y, goal.z - gcam.z) / portrait.radius) * (1 - f.hearth) * (1 - f.wave);
    kept.seam = still ? want : kept.seam + Math.max(-SEAM_PACE, Math.min(SEAM_PACE, want - kept.seam));
    sky_band_1.bandNow.seam = kept.seam;
    // (Gone to another sun meanwhile, the one's rays draw in before the other's grow.)
    if (kept.goal !== visit.system && (kept.lit = Math.max(0, kept.lit - SEAM_PACE)) === 0)
        kept.goal = visit.system;
    if (kept.goal === visit.system)
        kept.lit = still ? want : Math.min(kept.seam, kept.lit + SEAM_PACE);
    Object.assign(sky_band_1.bandNow, { goal: kept.goal, lit: kept.lit });
    return (0, sky_band_1.bandComes)(band, still) * Math.max(kept.seam, Math.min(1, faraway_1.farNow.along * 10));
}
/** What is faint beside each sun seen as a disc: lost in its glare. */
function drownedBySuns(f, sheet) {
    for (let n = 0; n < f.drawn; n += 1)
        if (draw_lists_1.scratch.kind[n] === 0 && draw_lists_1.scratch.rad[n] > 1.5)
            (0, sky_band_1.drowned)(sheet, draw_lists_1.scratch.sx[n], draw_lists_1.scratch.sy[n], draw_lists_1.scratch.rad[n]);
}
const kindOf = (f) => f.state.portrait?.field?.kind ?? null;
/** The band's own faint light where its suns are thickest (behind the clouds before it: their dust hides it), and after the rest of what is faint its suns. */
function drawBandLight(f, pixels, share, airy, marks) {
    const { state, w, h, gcam, sunColour, white, palette } = f, kept = nearOf(state);
    const coarse = (kept.coarse = (0, system_dust_1.faintSheet)(kept.coarse, w, h, 8));
    for (const [one, part] of (0, sky_band_1.skiesOf)(kept.band))
        (0, sky_band_1.bandInto)(coarse, kept.band, one, gcam, w, h, part * share * (1 - 0.5 * (state.age ?? 0)), (0, engine_1.mix)(sunColour(0.3, 0.2), white, 0.35), (0, engine_1.mix)(sunColour(0.8, 0.7), white, 0.35));
    // (And its heart, the one it has from outside: in the same place, behind this sky's dust.)
    const kind = kindOf(f), old = Math.min(1, (state.age ?? 0) / draw_behind_1.RED_AGE);
    if (kind !== null && kind !== 'dwarf')
        for (const [one, part] of (0, sky_band_1.skiesOf)(kept.band))
            (0, sky_band_1.heartInto)(coarse, one, heartOfAge(palette, kind === 'giant', old), gcam, (0, hearth_map_1.unitOf)(kind, state.portrait?.radius ?? 1), w, h, part * share * (kind === 'giant' ? 1 : HEART_WITHIN.young + (HEART_WITHIN.old - HEART_WITHIN.young) * old));
    drownedBySuns(f, coarse);
    (0, system_dust_1.layFaint)(pixels, w, h, coarse, airy, marks, (0, live_1.dustStands)(w, h), kept_1.VEIL);
}
function drawBandSuns(f, pixels, share, marks) {
    const { state, w, h, gcam, sunColour, white, palette } = f, kept = nearOf(state);
    for (const [one, part] of (0, sky_band_1.skiesOf)(kept.band))
        (0, sky_band_1.bandGrains)(pixels, w, h, kept.band, one, gcam, part * share * (1 - 0.3 * (state.age ?? 0)), (0, engine_1.mix)(sunColour(0.3, 0.2), white, 0.45), (0, engine_1.mix)(sunColour(0.8, 0.7), white, 0.2), marks, (0, live_1.dustStands)(w, h), kept_1.VEIL);
    if (kindOf(f) !== 'spiral' || state.portrait === null)
        return;
    const gold = (0, engine_1.mix)((0, engine_1.dye)(palette, 'tangerine'), (0, engine_1.dye)(palette, 'vellum'), 0.42), cream = (0, engine_1.mix)(gold, white, 0.45), butter = (0, engine_1.mix)(gold, (0, engine_1.dye)(palette, 'daffodil'), 0.2);
    for (const [one, part] of (0, sky_band_1.skiesOf)(kept.band))
        (0, sky_band_1.heartSuns)(pixels, w, h, one, gcam, (0, hearth_map_1.unitOf)('spiral', state.portrait.radius), part * share, [butter, cream, gold, (0, engine_1.dye)(palette, 'tangerine'), white, (0, engine_1.dye)(palette, 'light-red')], marks, (0, live_1.dustStands)(w, h), kept_1.VEIL);
}
/** The suns one goes by on the way to one's own. */
function drawPassing(f, pixels, share, marks) {
    const { state, sb, w, h, gcam, sunColour, white } = f, k = f.visiting, { portrait, visit } = state;
    if (share <= 0 || k < 0 || portrait?.skyField === undefined || visit === null || visit.heart !== undefined || !state.features.omega || state.rushing)
        return;
    const goal = state.systems[k], old = state.age ?? 0;
    const crowd = Math.min(0.85, portrait.skyField(state.age).at(gcam.x, gcam.y, gcam.z, undefined, 'sky').stars * 2.2 + 0.15);
    const inks = old > 0.6 ? [sunColour(0.1, 0.3), sunColour(0.25, 0.5), (0, engine_1.mix)(sunColour(0.35, 0.4), white, 0.5), sunColour(0.15, 0.7)] : [sunColour(0.9, 0.3), sunColour(0.25, 0.5), white, sunColour(0.12, 0.7), (0, engine_1.mix)(sunColour(0.4, 0.4), white, 0.5), sunColour(0.75, 0.2)];
    (0, one_light_1.passingSuns)(pixels, w, h, gcam, (portrait.field?.seed ?? 0) | 0, crowd, { x: goal.x + sb.off[k * 3], y: goal.y + sb.off[k * 3 + 1], z: goal.z + sb.off[k * 3 + 2] }, share, inks, marks);
}
const goalAt = { x: 0, y: 0, z: 0 };
/** The dust of the system one is in, laid over what is behind it. `share`: how much of it is to be seen. */
function drawSystemDust(f, pixels, share, marks) {
    const { state, sb, w, h, sunColour, white } = f;
    const k = f.visiting;
    if (share <= 0 || k < 0 || k !== f.rulerSun || state.visit?.heart !== undefined || !state.features.omega || state.rushing)
        return;
    // (No sun, no light: it is seen by its sun's alone.)
    const sun = (0, sun_now_1.sunHere)(state, k);
    const shines = (0, loose_1.gone)(sb, k) ? 0 : sun === null ? 1 : sun.state === 'unborn' ? 0 : Math.min(1, sun.light);
    if (shines <= 0)
        return;
    const kept = nearOf(state);
    const sheet = (kept.sheet = (0, system_dust_1.faintSheet)(kept.sheet, w, h)), coarse = (kept.coarse = (0, system_dust_1.faintSheet)(kept.coarse, w, h, 8));
    const system = state.systems[k], { off } = sb, camera = f.realCamera;
    const lived = (0, sun_now_1.livedBy)(state);
    const years = lived === null || lived.book.born[k] < 0 ? (state.age ?? 0) * 200 : lived.f * 1200 - lived.book.born[k];
    const heat = (0, sun_now_1.heatSeen)(state, k, system.heat);
    const [sx, sy, sz] = [system.x + off[k * 3] - camera.x, system.y + off[k * 3 + 1] - camera.y, system.z + off[k * 3 + 2] - camera.z];
    const ink = (0, engine_1.mix)(sunColour(heat, (system.heat * 7.3) % 1, k), white, 0.5);
    (0, system_dust_1.dustInto)(sheet, coarse, kept.dust, system, (0, whereabouts_1.gearOfSystem)(state, k, (0, whereabouts_1.sunIn)(state)), camera, w, h, sx, sy, sz, (0, system_dust_1.dustLeft)(years), ink);
    drownedBySuns(f, coarse.any ? coarse : sheet);
    if (coarse.any)
        (0, dust_specks_1.dustSpecks)(pixels, w, h, coarse, kept.dust, camera, Math.hypot(sx, sy, sz), share * shines, f.still, (0, engine_1.mix)(ink, white, 0.2), marks);
    // (One of the two has it: the coarse one, from near and inside. All of one ink.)
    (0, system_dust_1.layFaint)(pixels, w, h, coarse.any ? coarse : sheet, share * shines, marks);
    (0, system_dust_1.dustGrains)(pixels, w, h, kept.dust, camera, sx, sy, sz, ink, share * shines, marks);
    // (And the nearest go by: on the scale of how far off the world is that one goes to, or the sun.)
    const { visit } = state, to = visit !== null && visit.planet >= 0 ? (0, whereabouts_1.visitTarget)(state, visit, goalAt) : null;
    (0, dust_passing_1.dustPassing)(pixels, w, h, kept.dust, camera, sx, sy, sz, to === null ? Math.hypot(sx, sy, sz) : Math.hypot(to.x - camera.x, to.y - camera.y, to.z - camera.z), share * shines, (0, engine_1.mix)(ink, white, 0.3), marks);
}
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
/** Over a world so near that its ground is drawn, only what is still empty sky takes any of the near ways' light (grains lay on the planet): a mark for every cell something stands in. */
let standing = new Uint8Array(0);
function emptyOnly(pixels) {
    if (standing.length !== pixels.length)
        standing = new Uint8Array(pixels.length);
    for (let n = 0; n < pixels.length; n += 1)
        standing[n] = (pixels[n] & 0xffffff) === 0 ? 0 : 1;
    return standing;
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
    // (HEARTH: none from outside a galaxy, whose bright births would drag red shadows after them at every roll.)
    (0, draw_glow_1.keepGlow)(state, values, pixels, airy * (1 - f.hearth), farGround);
    (0, stages_1.showFar)(draw_lists_1.farCells, pixels);
    (0, draw_dust_1.drawDust)(state, values, pixels, palette, trail, count, (k) => sunColour((0, sun_now_1.heatSeen)(state, k, state.systems[k].heat), (state.systems[k].heat * 7.3) % 1, k));
    // THE BLOOM, on what is still empty sky (and as light on its faintest dots): never on a planet, a moon or a hole, and AFTERGLOW
    // never keeps it.
    const banded = stepSkyBand(f);
    if (blooming) {
        (0, bloom_1.bloomKeepNone)(h);
        // (A planet's or a moon's dot, however small, keeps its own colour: the glow lights only the sky and the faint stars, never a world: Luke, 2026-12-11, planets changing colour with distance.)
        for (let n = 0; n < drawn; n += 1)
            if (s.kind[n] !== 0 && !(0, hands_picks_1.notInFront)(n) && (s.rad[n] >= 1.5 || s.kind[n] <= 2))
                (0, bloom_1.bloomKeep)(w, h, s.sx[n], s.sy[n], s.kind[n] >= 3 ? s.rad[n] * 1.06 + 1 : Math.max(0.8, s.rad[n]));
        for (let n = 0; n < draw_lists_1.BLOOM_DOTS.length; n += 2)
            (0, bloom_1.bloomKeep)(w, h, draw_lists_1.BLOOM_DOTS[n] + 0.5, draw_lists_1.BLOOM_DOTS[n + 1] + 0.5, 0.8);
        // (It is there all the way in, to the world: only close round a sun's disc is it lost.)
        const marks = terrainNow === null ? (0, bloom_1.keptMarks)(w) : emptyOnly(pixels);
        if (banded > 0 && airy > 0)
            drawBandLight(f, pixels, banded, airy, marks);
        if ((0, near_ways_1.nearly)('dust'))
            drawSystemDust(f, pixels, faraway_1.farNow.along * airy, marks);
        if ((0, near_ways_1.nearly)('pass'))
            drawPassing(f, pixels, Math.max(sky_band_1.bandNow.seam ** 2, Math.min(1, faraway_1.farNow.along * 5)) * airy, marks);
        if (banded > 0 && airy > 0)
            drawBandSuns(f, pixels, banded * airy, marks);
        sky_band_1.bandNow.share = banded;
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
