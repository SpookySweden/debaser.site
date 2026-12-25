"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.openFrame = openFrame;
exports.openSystems = openSystems;
/* OMEGA's picture, 1: the colours, the camera and the sizes every later part reads. (Cut from `sim.ts`, 2026-12-22; which file for what: docs/omega-files.md.) */
const engine_1 = require("../engine");
const body_1 = require("./body");
const terrain_1 = require("./terrain");
const portrait_1 = require("./portrait");
const near_ways_1 = require("./near-ways");
const fly_the_land_1 = require("../fly-the-land");
const own_ink_1 = require("./own-ink");
const true_colour_1 = require("./true-colour");
const looking_1 = require("../seeing/looking");
const variety_1 = require("../cyclical/variety");
const skydial_1 = require("./skydial");
const stages_1 = require("./stages");
const mix_1 = require("./mix");
const universe_1 = require("./universe");
const edits_1 = require("./edits");
const loose_1 = require("./loose");
const draw_lists_1 = require("./draw-lists");
const draw_marks_1 = require("./draw-marks");
const draw_orbits_1 = require("./draw-orbits");
const framing_1 = require("./framing");
const hear_1 = require("./hear");
const new_stars_1 = require("./new-stars");
const state_1 = require("./state");
const step_ground_1 = require("./step-ground");
const whereabouts_1 = require("./whereabouts");
const on_page_1 = require("./on-page");
/** The colours, the camera and the sizes of this picture. */
function openFrame(state, values, pixels, palette, env) {
    const { w, h } = state;
    // G1 THE STAR GULF: the galaxy's own layers from the galaxy camera (`galaxyCamera`), then the systems in one frame `gearG`
    // (STARS) times the galaxy, every system at today's size in it: round the followed sun in its ruler (the camera's own
    // numbers), round the camera in the galaxy's. So a near plane, a reach or a size in the frame means what it means today, in
    // either ruler, and the picture is the same from both. Gear off: one camera, gearG 1, dot for dot.
    const realCamera = state.camera;
    const gcam = (0, whereabouts_1.galaxyCamera)(state);
    const gearG = state.ruler.of >= 0 ? state.ruler.g : (0, whereabouts_1.starsOf)(state);
    const camera = gcam;
    state.camera = gcam;
    pixels.fill(0);
    (0, hear_1.hearSpace)(state, values);
    // SKY SOUND hears nothing until the sky over the followed planet's horizon is drawn below (out of the air: silence).
    state.hear.air = 0;
    state.hear.wind = 0;
    state.hear.storm = 0;
    const black = (0, engine_1.pixel)(0, 0, 0);
    // MIX (Luke, 2026-12-11: "also yes make colours mix the default", OMEGA's): the suns and planets (and a sun's own light: its
    // glow, its flashes, the dust it lights) as SKY has them; everything else (the galaxy's band and grains, nebulae, far stars,
    // moments, sparks, the hole's light) as RAINBOW.
    // FOUR WAYS OF SEEING: a layer has its own inks, whatever COLOURS says.
    const layer = (0, looking_1.looking)();
    const picked = layer === null ? values.colours : 'sky';
    const chosen = picked === 'mix' ? 'rainbow' : picked;
    const bodies = picked === 'mix' ? 'sky' : picked;
    const set = chosen === 'rainbow' || chosen === 'sky' ? null : (draw_marks_1.SETS[chosen] ?? draw_marks_1.SETS.white).map((name) => (0, engine_1.dye)(palette, name));
    const fromSet = (tone) => (set === null ? (0, engine_1.wheel)(tone) : set[Math.floor(tone * set.length) % set.length]);
    // R3: an aged galaxy's suns are cooler (undefined age: 1, the heat as it always was).
    const cool = 1 - new_stars_1.AGE_COOL * (state.age ?? 0);
    // MIX's RAINBOW SYSTEMS (`./mix.ts`): one system in 50 keeps rainbow suns and planets. A sun or planet is asked with its
    // system's number `k`; without one it is SKY's.
    const skyFor = (k) => bodies === 'sky' && !(picked === 'mix' && k !== undefined && k >= 0 && k < state.systems.length && (0, mix_1.wildAt)(state, state.systems[k]));
    const sunColour = (heat, tone, k) => (layer !== null ? (0, looking_1.sunInk)(layer, palette, heat * cool) : skyFor(k) ? (0, engine_1.dye)(palette, draw_marks_1.SUN_HEAT[Math.min(draw_marks_1.SUN_HEAT.length - 1, Math.floor(heat * cool * draw_marks_1.SUN_HEAT.length))]) : fromSet(tone));
    // (`a`: how far from its sun, where it is known: HEAT goes by it, a moon's by its planet's.)
    const planetColour = (tone, k, a) => (layer === 'heat' && a !== undefined && k !== undefined && k >= 0 && k < state.systems.length ? (0, looking_1.worldWarm)(palette, (0, variety_1.warmthAt)(state.systems[k].heat, state.systems[k].radius, a)) : layer !== null && layer !== 'natural' ? (0, looking_1.worldInk)(layer, palette, tone) : skyFor(k) ? (0, engine_1.dye)(palette, draw_marks_1.PLANET_DYES[Math.floor(tone * draw_marks_1.PLANET_DYES.length) % draw_marks_1.PLANET_DYES.length]) : fromSet(tone));
    // TRUE COLOUR (`./true-colour.ts`): a planet whose land TERRAIN draws close up is its land's hue from afar too.
    const landed = chosen !== 'white' && (state.features.terrain || terrain_1.TERRAIN.on);
    const planetInk = (k, p) => {
        const planet = state.systems[k].planets[p];
        if (looking_1.SEEING.layer === 'heat')
            return (0, looking_1.worldWarm)(palette, (0, variety_1.warmthAt)(state.systems[k].heat, state.systems[k].radius, planet.a));
        const own = planetColour(planet.tone, k);
        if (!landed || (0, edits_1.isBanded)(planet) || looking_1.SEEING.layer === 'gases')
            return own;
        const heat = state.systems[k].heat;
        const far = (0, true_colour_1.trueInk)(state.terrain, state.systems, k, p, palette, own, sunColour(heat, (heat * 7.3) % 1, k));
        return looking_1.SEEING.layer === 'natural' && ((0, near_ways_1.nearly)('colour') || fly_the_land_1.LAND.hand !== null) ? (0, own_ink_1.ownInk)(state, k, p, far) : far;
    };
    const white = (0, engine_1.dye)(palette, 'white');
    const size = (0, whereabouts_1.sizeOf)(state, values);
    state.drawnSize = size;
    // READABLE AT TRUE SIZE (RT2): with the true sun on, and only then.
    const readable = (0, whereabouts_1.readableIn)(state);
    draw_orbits_1.moonHold.is = readable;
    if (readable) {
        if (draw_orbits_1.heldCells.is.length < w * h)
            draw_orbits_1.heldCells.is = new Uint32Array(w * h);
        draw_orbits_1.heldNo.is = (draw_orbits_1.heldNo.is + 1) >>> 0 || 1;
    }
    whereabouts_1.STRETCH_HUNG.planet = null;
    const orbitsShown = (0, state_1.num)(values, 'orbits') / 100;
    const glow = ((0, state_1.num)(values, 'glow') / 100) * (1 + state_1.GLOW_SWELL * state.swell) * (layer === 'gases' ? 0.25 : 1);
    const twinkle = (0, state_1.num)(values, 'twinkle') / 100;
    const warp = (0, state_1.warpOf)(state.hyper);
    const focal = camera.focal;
    const rush = state.rushing;
    // In RUSH the cosmos repeats, so nothing farther than half a repeat is drawn (it fades in before that).
    const span = state.span;
    const far = rush ? state_1.REPEAT / 2 : state_1.FAR * span;
    // THE FAR STAGES (R1201-11, `./stages.ts`): out of RUSH a system is drawn on past `far`, as a halo, a spark, a distant star,
    // out to STAGE_FAR. Everything else (black holes, what POWERS added) stops at `far` as before.
    const staged = stages_1.STAGES.on;
    // R12: from outside, the far edge moves out past the far end, and no system is drawn fainter than `least` of its colour.
    const { portrait } = state;
    const risen = portrait === null || rush ? 0 : (0, portrait_1.waveOf)(state.outer.p);
    // (Not yet at all, however a sum is rounded.)
    const wave = risen < 1e-6 ? 0 : risen;
    const reach = portrait === null || wave <= 0 ? span : (0, portrait_1.reachRatio)(portrait, wave, focal, span);
    const least = (0, portrait_1.systemLeast)(wave);
    // (One with no sun lit yet: its gas, with no bright heart.)
    const gas = portrait !== null && wave > 0 && (0, portrait_1.gasOnly)(Math.round((0, state_1.num)(values, 'systems')), (0, skydial_1.coreOf)(state.systems), state.age); // SKY: the lit share is of the galaxy's own suns
    // (Its knot goes as the view rises, as the GRAND look of its hole does below: put out at once, the heart dropped from 14.9
    // cells to 3.4 and its rings went in one frame. Luke, 2026-12-12: "i need the scale to be entirely retained".)
    if (portrait !== null)
        state.heartKnot = (0, portrait_1.knotOf)(portrait, camera, wave) * (gas ? 1 - wave : 1);
    const farSys = rush || !staged ? far : stages_1.STAGE_FAR * reach;
    const still = env?.still === true;
    // The far stages fade toward the ground the empty sky is painted (a theme's tinted desk), so the faintest stays in sight on it.
    const farGround = env?.ground ?? black;
    on_page_1.PAGE.on = on_page_1.PAGE.rule && state.features.omega;
    on_page_1.PAGE.ink = on_page_1.PAGE.on ? farGround : 0;
    // Where the windows are: no storm's name is written over one.
    const solids = env?.solids ?? [];
    draw_lists_1.farCells.count = 0;
    // C8, INSIDE AN UNLIT GALAXY (COSMOLOGY.md; OMEGA only): `starless` draws no sun, planet, ring or moon, but a small dim clump of
    // gas where each sun will be (the blueprint); `heart` (0 to 1) is the share of its full radius the giant hole is drawn and bends
    // the sky at: 0 before its well locks (none at all), 0.12 by the end of the rush, 1 once grown. Both missing: as it was.
    const starless = state.features.omega && values.starless === true;
    const heartShare = state.features.omega ? (0, draw_marks_1.shareOf)(values, 'heart') : 1;
    const clumpInk = starless ? (0, draw_lists_1.clumpOf)(farGround) : black;
    // How strongly things streak: a warp jump, or the speed of a rush; and how long the streaks are (WARP).
    const streak = Math.max(warp, rush ? Math.min(1, Math.abs(state.velocity) / state_1.TOP_SPEED) * 0.9 : 0);
    // WARP 0: no streaks, but a warp jump always streaks a little.
    const trail = Math.max(((0, state_1.num)(values, 'warp') / 100) * 8, warp * 3);
    return {
        state, values, pixels, palette, w, h, realCamera, gcam, gearG, camera, black, picked, chosen, fromSet, cool, skyFor, layer, sunColour, planetColour,
        planetInk, white, size, readable, orbitsShown, glow, twinkle, focal, rush, far, staged, portrait, wave, reach, least, gas, farSys, still,
        farGround, solids, starless, heartShare, clumpInk, streak, trail,
    };
}
/** What the systems are drawn by: how many, which is visited, how near the ground. */
function openSystems(f) {
    const { state, values, w, h, realCamera, camera, size, rush, staged, portrait, wave, still } = f;
    // The systems: what is near enough and in front is worked out, its orbits dotted in, its bodies listed to be drawn in depth order.
    const count = Math.min(state.systems.length, Math.round((0, state_1.num)(values, 'systems')));
    const most = Math.round((0, state_1.num)(values, 'planets'));
    const moons = values.moons === true;
    const drawn = 0;
    draw_lists_1.scratch.two.fill(0);
    const systemsInView = 0;
    const bodiesInView = 0;
    const s = draw_lists_1.scratch;
    const visiting = state.visit === null ? -1 : state.visit.system;
    const followedPlanet = state.visit === null ? -1 : state.visit.planet;
    // TERRAIN H2: the terrain camera, while it holds the view (`features.terrain` only).
    const terrainNow = state.visit !== null && state.visit.terrain !== undefined ? state.visit.terrain : null;
    // Near the ground the orbits' dots and the glow go (1 everywhere else, so everything is as it was).
    const airy = (0, step_ground_1.nearGround)(state);
    // The PULL-BACK's bracket round the sun followed (NEVER LOST): where that sun is on the screen, NaN while it is not drawn.
    // It goes as a galaxy's far stars come: from outside it would be as big as the galaxy.
    const bracket = state.visit?.spot !== undefined ? 0 : (0, framing_1.pulledBack)(state.visit, true) * (1 - wave);
    // RIPPLE: the body followed is picked a rung by where the zoom is going (its size there: `ahead` times its size now), and
    // the planet followed by how many radii off it is (`followedAway`; Infinity: none).
    const ahead = state.visit === null ? 1 : state.visit.shown / state.visit.zoom;
    // The far stages' RIPPLE: zoomed onto a system (not under reduced motion), a far system's look follows its size from the
    // middle of the screen out, so a roll's hand-overs spread as a ring (`stageSize`).
    const stageDt = state.clock - state.stageAt;
    state.stageAt = state.clock;
    const stageWatching = staged && state.visit !== null && !still;
    const halfDiagonal = Math.hypot(w / 2, h / 2);
    // SECTION 24: the room the arrival framing uses (visitDistance's own: the bare patch of desk, else the view's half), a world's moons at 0.8 of it (RT3's zoomMoons).
    const gearRoom = Math.max(8, Number.isNaN(state.aim.r) ? Math.min(w, h) / 2 : state.aim.r);
    const gearFrameMoons = gearRoom * 0.8;
    const followedAway = Infinity;
    const bracketX = Number.NaN;
    const bracketY = Number.NaN;
    state.pickX.fill(Number.NaN);
    draw_lists_1.farPick.n = 0;
    draw_lists_1.pairPick.n = 0;
    draw_lists_1.moonPick.n = 0;
    state.sunR = 0;
    const sb = state.sb;
    // THE 7a SWEEP, B9: the planet followed, as a ball, where this drawing puts it (none in RUSH, whose repeats move it).
    draw_lists_1.hider.r = 0;
    if (state.visit !== null && !rush && state.visit.planet >= 0 && state.visit.planet < most && (0, state_1.sunOn)(state, state.visit.system, count) && !(0, loose_1.gone)(sb, state.visit.system)) {
        const vs = state.systems[state.visit.system];
        (0, universe_1.placeOnOrbit)(vs.planets[state.visit.planet], (0, state_1.simTime)(state), draw_lists_1.at);
        const k3 = state.visit.system * 3;
        (0, whereabouts_1.stretched)(state, vs, vs.planets[state.visit.planet], vs.x + sb.off[k3], vs.y + sb.off[k3 + 1], vs.z + sb.off[k3 + 2], draw_lists_1.at, whereabouts_1.NO_MOON, draw_lists_1.hider);
        draw_lists_1.hider.r = vs.planets[state.visit.planet].radius * size;
        draw_lists_1.hider.depth = (0, whereabouts_1.projectNear)(realCamera, draw_lists_1.hider.x, draw_lists_1.hider.y, draw_lists_1.hider.z, w, h, draw_lists_1.hiderWhere).depth;
        // Only within LIMB_FROM radii, where it is drawn at the true size of its ball. Farther out it is drawn bigger than its
        // moons' rails (the SIZE knob swells the planets, not the orbits), so a ball that size would hide them all: the old order.
        const off = Math.hypot(draw_lists_1.hider.x - realCamera.x, draw_lists_1.hider.y - realCamera.y, draw_lists_1.hider.z - realCamera.z);
        if (off >= draw_lists_1.hider.r * framing_1.LIMB_FROM)
            draw_lists_1.hider.r = 0;
        // TERRAIN H2: through the terrain camera it is put down as far off as its middle is (below), whichever way that lies:
        // what is past its horizon goes down before that. (By its middle's depth, a moon was drawn over the sea.)
        draw_lists_1.hider.horizon = terrainNow === null ? 0 : Math.sqrt(Math.max(0, off * off - draw_lists_1.hider.r * draw_lists_1.hider.r));
        if (terrainNow !== null)
            draw_lists_1.hider.depth = off;
    }
    const quiet = portrait === null || rush ? null : (0, body_1.quietSuns)(state.systems, sb.off, count, camera, visiting);
    return {
        count, most, moons, drawn, systemsInView, bodiesInView, s, visiting, followedPlanet, terrainNow, airy, bracket, ahead, stageDt,
        stageWatching, halfDiagonal, gearRoom, gearFrameMoons, followedAway, bracketX, bracketY, sb, quiet,
    };
}
