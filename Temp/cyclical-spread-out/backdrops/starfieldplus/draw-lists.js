"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.laterAt = exports.lensKeep = exports.LENS_SCREENS = exports.MOST_LENSES = exports.lensOrder = exports.bandGlow = exports.heartInk = exports.lensDisc = exports.lensDepth = exports.lensRing = exports.lensY = exports.lensX = exports.heartBack = exports.heartSD = exports.heartSR = exports.heartSY = exports.heartSX = exports.MOST_HEARTS = exports.giantSeen = exports.LOOSE_OVER = exports.LOOSE_FROM = exports.holeOf = exports.holeSD = exports.holeSR = exports.holeSY = exports.holeSX = exports.came = exports.haloAt = exports.where = exports.scratch = exports.pairPicked = exports.moonPick = exports.MOON_PICKS = exports.pairPick = exports.heartAt = exports.FAR_PICK = exports.farPick = exports.drawnLast = exports.bodySuns = exports.grainInks = exports.clumpOf = exports.CLUMP_Y = exports.NO_SUNS = exports.CLUMP_X = exports.farCells = exports.drawnBy = exports.TWO_AT = exports.comersOf = exports.comerFar = exports.companionsOf = void 0;
exports.BLOOM_DOTS = exports.SUN_TINT = exports.hiderWhere = exports.hider = exports.moonAt = exports.at = exports.ringDepth = exports.ringY = exports.ringX = exports.layerWhere = exports.layerAt = exports.backCol = exports.backAt = exports.dotSeen = exports.dotTones = exports.DOT_TONES = exports.dotCount = exports.dotSpare = exports.dotOrder = exports.dotKey = exports.dotDepth = exports.dotSky = exports.dotCol = exports.dotAt = exports.MOST_DOTS = exports.glintOrder = exports.glintInk = exports.glintOver = exports.glintDepth = exports.glintCol = exports.glintAt = exports.laterOrder = exports.laterDepth = exports.laterCol = void 0;
exports.twoAt = twoAt;
exports.twoLight = twoLight;
exports.othersSeen = othersSeen;
exports.othersThere = othersThere;
exports.farStarsDrawn = farStarsDrawn;
exports.pairDrawn = pairDrawn;
exports.moonsDrawn = moonsDrawn;
exports.cameFrom = cameFrom;
exports.keepCells = keepCells;
exports.giveBack = giveBack;
exports.hiddenByFollowed = hiddenByFollowed;
exports.depthBehind = depthBehind;
/* OMEGA's picture, WHAT IT KEEPS WHILE IT DRAWS: the list of bodies in view, the dots held back, the cells that can be picked. (Cut from `sim.ts`, 2026-12-22; which file for what: docs/omega-files.md.) */
const engine_1 = require("../engine");
const closeup_1 = require("./closeup");
const engine_2 = require("../engine");
const portrait_1 = require("./portrait");
const stages_1 = require("./stages");
const beacons_1 = require("./beacons");
const two_suns_1 = require("../cyclical/two-suns");
const variety_1 = require("../cyclical/variety");
const universe_1 = require("./universe");
const draw_marks_1 = require("./draw-marks");
const state_1 = require("./state");
/** TWO SUNS: the systems with other suns than the first (a dealt galaxy's pairs and triples; never HOME's), else null. */
const companionsOf = (system) => {
    const list = system.companions;
    return list !== undefined && list.length > 0 ? list : null;
};
exports.companionsOf = companionsOf;
/** SECOND SUNS: how far out the one that has come to a system is (0: none is there), so a system is drawn while that one may be in view; and its suns, where the first is burnt out and only such a one is still drawn. */
const comerFar = (system) => (0, exports.companionsOf)(system)?.reduce((far, c) => (c.shows === undefined ? far : Math.max(far, c.orbit.a)), 0) ?? 0;
exports.comerFar = comerFar;
const comersOf = (system) => ((0, exports.comerFar)(system) > 0 ? (0, exports.companionsOf)(system) : null);
exports.comersOf = comersOf;
exports.TWO_AT = { x: 0, y: 0, z: 0 };
const TWO = { x: 0, y: 0, z: 0, cut1: 0, cut2: 0, lit1: 1, lit2: 0, ink: 0 };
/** The shape's second light for the disc drawers, or none (one sun: drawn exactly as before); `inkOf`: with its sun's own colour, from that sun's heat. */
function twoAt(n, inkOf) {
    const s = exports.scratch;
    if (s.two[n] !== 1)
        return undefined;
    [TWO.x, TWO.y, TWO.z, TWO.cut1, TWO.cut2] = [s.l2x[n], s.l2y[n], s.l2z[n], s.cut1[n], s.cut2[n]];
    [TWO.lit1, TWO.lit2, TWO.ink] = [s.lit1[n], s.lit2[n], inkOf === undefined ? 0 : s.part3[n] > 0 ? (0, engine_2.mix)(inkOf(s.heat2[n]), inkOf(s.heat3[n]), s.part3[n]) : inkOf(s.heat2[n])];
    return TWO;
}
/**
 * TWO SUNS: the light of a world of a pair (`at`: its place from the first sun, as its first light is worked out): the brightest
 * of the other suns there, its direction in `fr` (the frame the first light is in), and each sun's cut for being dimmer than the
 * brightest there (`two-suns.ts` `litValue`; a triple's dimmest other sun lights nothing).
 * The side of one that comes and goes (`Companion.shows`) brightens from nothing as its disc swells, and fades so.
 */
function twoLight(system, pair, at, time, n, fr) {
    const l1 = (0, beacons_1.lightOfSun)(system.radius, (0, variety_1.kelvinOf)(system.heat)) / Math.max(at.x * at.x + at.y * at.y + at.z * at.z, 1e-9);
    let [best, bx, by, bz, heat] = [0, 0, 0, 0, 0];
    // The next brightest: as near as twice as dim it draws the light toward itself, so where the two change places nothing jumps (a born pair a third sun passes).
    let [next, nx, ny, nz, nextHeat] = [0, 0, 0, 0, 0];
    for (const comp of pair) {
        const there = lightThere(comp, at, time);
        // (One that is still coming counts for as much as has come.)
        const l = there.l * (comp.shows ?? 1) ** 4;
        if (l > best) {
            [next, nx, ny, nz, nextHeat] = [best, bx, by, bz, heat];
            [best, bx, by, bz, heat] = [l, there.x, there.y, there.z, comp.heat];
        }
        else if (l > next)
            [next, nx, ny, nz, nextHeat] = [l, there.x, there.y, there.z, comp.heat];
    }
    if (!(best > 0))
        return;
    const most = Math.max(l1, best);
    const near = Math.max(0, (next / best) * 2 - 1);
    const part = near / (1 + near);
    if (part > 0) {
        // (Round from the one to the other, never through the middle: two on opposite sides would put each other out.)
        const angle = Math.acos(Math.max(-1, Math.min(1, bx * nx + by * ny + bz * nz)));
        const sin = Math.sin(angle);
        if (sin > 1e-3) {
            const [p, q] = [Math.sin(angle * (1 - part)) / sin, Math.sin(angle * part) / sin];
            [bx, by, bz] = [bx * p + nx * q, by * p + ny * q, bz * p + nz * q];
        }
    }
    const s = exports.scratch;
    s.two[n] = 1;
    s.l2x[n] = bx * fr.rx + by * fr.ry + bz * fr.rz;
    s.l2y[n] = -(bx * fr.ux + by * fr.uy + bz * fr.uz);
    s.l2z[n] = bx * fr.fx + by * fr.fy + bz * fr.fz;
    s.cut1[n] = (1 - l1 / most) * two_suns_1.DIM_COST;
    s.cut2[n] = (1 - best / most) * two_suns_1.DIM_COST;
    s.lit1[n] = (0, closeup_1.litShare)(l1 / most);
    // (`best` has how much of it has come in it, to the fourth: the fourth root litShare takes gives `shows` back.)
    s.lit2[n] = (0, closeup_1.litShare)(best / most);
    s.heat2[n] = heat;
    s.heat3[n] = nextHeat;
    s.part3[n] = part;
}
const THERE = { l: 0, x: 0, y: 0, z: 0 };
/** How bright `comp` is at `at` (from the first sun), and the way to it. */
function lightThere(comp, at, time) {
    (0, universe_1.placeOnOrbit)(comp.orbit, time, exports.TWO_AT);
    const [vx, vy, vz] = [exports.TWO_AT.x - at.x, exports.TWO_AT.y - at.y, exports.TWO_AT.z - at.z];
    const d2 = vx * vx + vy * vy + vz * vz;
    const d = Math.sqrt(d2) || 1;
    [THERE.l, THERE.x, THERE.y, THERE.z] = [(0, beacons_1.lightOfSun)(comp.radius, (0, variety_1.kelvinOf)(comp.heat)) / Math.max(d2, 1e-9), vx / d, vy / d, vz / d];
    return THERE;
}
/**
 * SECOND SUNS, from the ground: every other sun of system `k` that is in the picture (of the `drawn` bodies put down), as the sky there needs it: its disc, the way to it
 * (`fr`, the frame the world's light is in) from its world at `at`, its colour and how bright it is there.
 */
function othersSeen(system, k, at, time, fr, drawn, inkOf) {
    const pair = (0, exports.companionsOf)(system);
    if (pair === null)
        return [];
    const s = exports.scratch;
    const l1 = (0, beacons_1.lightOfSun)(system.radius, (0, variety_1.kelvinOf)(system.heat)) / Math.max(at.x * at.x + at.y * at.y + at.z * at.z, 1e-9);
    const lights = pair.map((comp) => ({ ...lightThere(comp, at, time) }));
    const most = Math.max(l1, ...lights.map((l) => l.l));
    const out = [];
    for (let n = 0; n < drawn; n += 1) {
        if (s.kind[n] !== 0 || s.system[n] !== -1)
            continue;
        const c = -s.which[n] - 1 - k * 4;
        if (c < 0 || c >= pair.length)
            continue;
        const { l, x, y, z } = lights[c];
        const shows = pair[c].shows ?? 1;
        out.push({ x: s.sx[n], y: s.sy[n], r: s.rad[n], dx: x * fr.rx + y * fr.ry + z * fr.rz, dy: -(x * fr.ux + y * fr.uy + z * fr.uz), dz: x * fr.fx + y * fr.fy + z * fr.fz, ink: inkOf(pair[c].heat), lit: (0, closeup_1.litShare)(l / most) * shows, shows });
    }
    return out;
}
/** ...and all of them, in the picture or behind you: what the air there does with each one's light. */
function othersThere(system, at, time, fr, inkOf) {
    const pair = (0, exports.companionsOf)(system) ?? [];
    const l1 = (0, beacons_1.lightOfSun)(system.radius, (0, variety_1.kelvinOf)(system.heat)) / Math.max(at.x * at.x + at.y * at.y + at.z * at.z, 1e-9);
    const lights = pair.map((comp) => ({ ...lightThere(comp, at, time) }));
    const most = Math.max(l1, ...lights.map((l) => l.l));
    return lights.map(({ l, x, y, z }, c) => ({ x: x * fr.rx + y * fr.ry + z * fr.rz, y: -(x * fr.ux + y * fr.uy + z * fr.uz), z: x * fr.fx + y * fr.fy + z * fr.fz, ink: inkOf(pair[c].heat), lit: (0, closeup_1.litShare)(l / most) * (pair[c].shows ?? 1) }));
}
/** Which sky was drawn last into `scratch`, and how many bodies it listed (a click looks there for what is under it). */
exports.drawnBy = { is: null };
/** The far stages' cells this frame (`./stages.ts`): at most a sun, four arms and seven planets for each system. */
// Room for RUSH's repeats as distant stars too (R1201-11 push (b): a few thousand in view at most).
// (And for a galaxy's grains, R12.)
exports.farCells = (0, stages_1.newFarCells)(universe_1.MOST_SYSTEMS * 24 + portrait_1.MOST_GRAINS);
/** C8: a clump of gas where a sun will be: 5 cells, dithered (its middle and the four corners round it), no disc. */
exports.CLUMP_X = [0, -1, 1, -1, 1];
/** C8: the suns round a heart in a galaxy with none lit (one list, so what is worked out round it is kept). */
exports.NO_SUNS = [];
exports.CLUMP_Y = [0, -1, -1, 1, 1];
/** C8: a clump's ink, half the ground's light plus 12 in each colour (dim, but never lost on the ground). */
const clumpOf = (ground) => (0, engine_1.pixel)(Math.min(255, Math.round((ground & 255) * 0.5 + 12)), Math.min(255, Math.round(((ground >>> 8) & 255) * 0.5 + 12)), Math.min(255, Math.round(((ground >>> 16) & 255) * 0.5 + 12)));
exports.clumpOf = clumpOf;
exports.grainInks = new Uint32Array(256);
exports.bodySuns = new Uint32Array(universe_1.MOST_SYSTEMS);
exports.drawnLast = { is: 0 };
/**
 * A STAR TO CLICK (R1201-14 step 2): where each system drawn past the old reach (a far stage's cell, its sun's place) was
 * drawn last, so a click or a roll in over one flies to it. FAR_PICK: how near the pointer must be, in cells (a single cell
 * is hard to hit; a sun's own reach is 5).
 */
exports.farPick = { k: new Int32Array(universe_1.MOST_SYSTEMS), sx: new Float32Array(universe_1.MOST_SYSTEMS), sy: new Float32Array(universe_1.MOST_SYSTEMS), n: 0 };
exports.FAR_PICK = 3;
/** Where the giant hole was drawn last, in cells (NaN when it was not): read only, for the dive film's HEART scenario. */
exports.heartAt = { x: NaN, y: NaN };
/** The far stars the last picture drew, as [system, x, y] (for the check). */
function farStarsDrawn() {
    return Array.from({ length: exports.farPick.n }, (_, n) => [exports.farPick.k[n], exports.farPick.sx[n], exports.farPick.sy[n]]);
}
/** TWO SUNS: where the last picture drew each other sun of a pair (`c`: which of its system's), as [system, x, y] (a disc's centre, a far cell's middle; for checks). */
exports.pairPick = { k: new Int32Array(universe_1.MOST_SYSTEMS * 4), c: new Uint8Array(universe_1.MOST_SYSTEMS * 4), sx: new Float32Array(universe_1.MOST_SYSTEMS * 4), sy: new Float32Array(universe_1.MOST_SYSTEMS * 4), n: 0 };
function pairDrawn() {
    return Array.from({ length: exports.pairPick.n }, (_, n) => [exports.pairPick.k[n], exports.pairPick.sx[n], exports.pairPick.sy[n]]);
}
/** G3: where the last picture drew each moon (a disc's centre) and how far from its world's drawn centre (in space, not on the screen), as [system, planet, moon, x, y, apart], for checks; at most MOON_PICKS. */
exports.MOON_PICKS = 96;
exports.moonPick = { at: new Float32Array(exports.MOON_PICKS * 6), n: 0 };
function moonsDrawn() {
    return Array.from({ length: exports.moonPick.n }, (_, n) => [exports.moonPick.at[n * 6], exports.moonPick.at[n * 6 + 1], exports.moonPick.at[n * 6 + 2], exports.moonPick.at[n * 6 + 3], exports.moonPick.at[n * 6 + 4], exports.moonPick.at[n * 6 + 5]]);
}
const pairPicked = (k, c, x, y) => {
    if (exports.pairPick.n >= exports.pairPick.k.length)
        return;
    exports.pairPick.k[exports.pairPick.n] = k;
    exports.pairPick.c[exports.pairPick.n] = c;
    exports.pairPick.sx[exports.pairPick.n] = x;
    exports.pairPick.sy[exports.pairPick.n] = y;
    exports.pairPick.n += 1;
};
exports.pairPicked = pairPicked;
/** Reused every step: nothing is made anew while drawing. */
exports.scratch = {
    kind: new Uint8Array(state_1.MOST_DRAWN),
    sx: new Float32Array(state_1.MOST_DRAWN),
    sy: new Float32Array(state_1.MOST_DRAWN),
    depth: new Float32Array(state_1.MOST_DRAWN),
    rad: new Float32Array(state_1.MOST_DRAWN),
    colour: new Uint32Array(state_1.MOST_DRAWN),
    night: new Uint32Array(state_1.MOST_DRAWN),
    /** Toward the sun, in the camera's frame (planets and moons). */
    lx: new Float32Array(state_1.MOST_DRAWN),
    ly: new Float32Array(state_1.MOST_DRAWN),
    lz: new Float32Array(state_1.MOST_DRAWN),
    /** Which system and planet, for a ring. -1: no ring. */
    ring: new Int32Array(state_1.MOST_DRAWN),
    /** Close up (`./closeup.ts`): stripes on a big planet (0: patches instead), their tilt, and which one it is for its own turn. */
    bands: new Uint8Array(state_1.MOST_DRAWN),
    tilt: new Float32Array(state_1.MOST_DRAWN),
    /** TURNS (turns.ts): a planet's own frame (9 numbers each: facing to planet, as globeFrame's) and how far it has turned. */
    frame: new Float64Array(state_1.MOST_DRAWN * 9),
    spun: new Float64Array(state_1.MOST_DRAWN),
    air: new Float32Array(state_1.MOST_DRAWN),
    cap: new Float32Array(state_1.MOST_DRAWN),
    /** TWO SUNS: 1 where a world has a second sun's light (`l2x..`, its frame as `lx..`), with each sun's cut (`twoLight`). */
    two: new Uint8Array(state_1.MOST_DRAWN),
    l2x: new Float32Array(state_1.MOST_DRAWN),
    l2y: new Float32Array(state_1.MOST_DRAWN),
    l2z: new Float32Array(state_1.MOST_DRAWN),
    cut1: new Float32Array(state_1.MOST_DRAWN),
    cut2: new Float32Array(state_1.MOST_DRAWN),
    /** How bright each sun's side is close up (`litShare`), and that second sun's heat, for its colour. */
    lit1: new Float32Array(state_1.MOST_DRAWN),
    lit2: new Float32Array(state_1.MOST_DRAWN),
    heat2: new Float32Array(state_1.MOST_DRAWN),
    /** Where a third sun is nearly as bright there as the second: its heat, and how much of that light is its. */
    heat3: new Float32Array(state_1.MOST_DRAWN),
    part3: new Float32Array(state_1.MOST_DRAWN),
    which: new Int32Array(state_1.MOST_DRAWN),
    system: new Int32Array(state_1.MOST_DRAWN),
    wx: new Float32Array(state_1.MOST_DRAWN),
    wy: new Float32Array(state_1.MOST_DRAWN),
    wz: new Float32Array(state_1.MOST_DRAWN),
    order: [],
};
exports.where = { sx: 0, sy: 0, depth: 0 };
/** Where a HALO's planet is on the screen (R1201-11). */
exports.haloAt = { sx: 0, sy: 0, depth: 0 };
/** Where `cameFrom` puts a thing as the camera saw it a step ago, from where it was then but facing as it does now. */
exports.came = { sx: 0, sy: 0, depth: 0 };
/**
 * OMEGA's streaks (grey streaks, 2026-12-12): where (x, y, z) was on the screen a step ago if the camera had faced then as it
 * does now: its move streaks a thing, its turn does not. Put in `came` (with the hole's bend, `bentX`/`bentY`, as now);
 * false when it was not in front then.
 */
function cameFrom(camera, last, x, y, z, w, h, bentX, bentY) {
    (0, universe_1.project)(camera, x + camera.x - last.x, y + camera.y - last.y, z + camera.z - last.z, w, h, exports.came);
    exports.came.sx += bentX;
    exports.came.sy += bentY;
    return exports.came.depth > universe_1.NEAR_PLANE;
}
/** The black holes between the systems seen big enough this frame to draw their disc: where, how big, how far. */
exports.holeSX = new Float32Array(universe_1.MOST_HOLES);
exports.holeSY = new Float32Array(universe_1.MOST_HOLES);
exports.holeSR = new Float32Array(universe_1.MOST_HOLES);
exports.holeSD = new Float32Array(universe_1.MOST_HOLES);
/** Which of the state's holes, where it may be drawn GRAND (OMEGA's); -1. */
exports.holeOf = new Int32Array(universe_1.MOST_HOLES);
/** A hole out between the suns is drawn GRAND from so many cells across its dark's half on, wholly from so many more. */
exports.LOOSE_FROM = 6;
exports.LOOSE_OVER = 6;
/** Where the giant hole is seen this frame (`grand` may hold another). */
exports.giantSeen = { hx: 0, hy: 0, front: false, edge: 0, distance: 1, ahead: 1, reach: 0 };
/** The same for the giants (HEART): a galaxy has one. */
exports.MOST_HEARTS = 2;
exports.heartSX = new Float32Array(exports.MOST_HEARTS);
exports.heartSY = new Float32Array(exports.MOST_HEARTS);
exports.heartSR = new Float32Array(exports.MOST_HEARTS);
exports.heartSD = new Float32Array(exports.MOST_HEARTS);
/** 1: the giant hole is near but not in front of the camera, so its place on the screen is an old one (grand.ts writes it only in front). */
exports.heartBack = new Uint8Array(exports.MOST_HEARTS);
/** Every black hole in view this frame that bends the sky: where, its ring, how far; and the order to bend them in. */
exports.lensX = [];
exports.lensY = [];
exports.lensRing = [];
exports.lensDepth = [];
/** For a giant (HEART), its disc's radius on the screen; 0 for a plain hole. */
exports.lensDisc = [];
/** The colours a heart was drawn in this frame: an orbit's dot in front of it goes over them as over empty sky. */
exports.heartInk = new Set();
/** The colours of the galaxy band's dither this frame, which a giant bends as an even dither (`bendRim`); none with GALAXY at 0. */
exports.bandGlow = [];
exports.lensOrder = [];
/** The most holes bent in one frame (the biggest rings), and how much sky they may bend in all, in screens. */
exports.MOST_LENSES = 8;
exports.LENS_SCREENS = 2;
exports.lensKeep = [];
/** Orbit dots in front of a hole that bends the sky under them: where, their colour, how far; drawn once it has bent. */
exports.laterAt = [];
/** A square of the picture kept, and given back where what was drawn over it is not to be seen yet (`share` of it: in the same cells as a hole that is so much there, `./grand.ts`). */
let kept = new Uint32Array(0);
const keptBox = { x0: 0, y0: 0, x1: -1, y1: -1 };
function keepCells(pixels, w, h, cx, cy, reach) {
    const [x0, x1] = [Math.max(0, Math.floor(cx - reach)), Math.min(w - 1, Math.ceil(cx + reach))];
    const [y0, y1] = [Math.max(0, Math.floor(cy - reach)), Math.min(h - 1, Math.ceil(cy + reach))];
    Object.assign(keptBox, { x0, y0, x1, y1 });
    if (x1 < x0 || y1 < y0)
        return;
    const wide = x1 - x0 + 1;
    if (kept.length < wide * (y1 - y0 + 1))
        kept = new Uint32Array(wide * (y1 - y0 + 1));
    for (let y = y0; y <= y1; y += 1)
        kept.set(pixels.subarray(y * w + x0, y * w + x1 + 1), (y - y0) * wide);
}
function giveBack(pixels, w, share) {
    const { x0, y0, x1, y1 } = keptBox;
    for (let y = y0; y <= y1; y += 1) {
        for (let x = x0; x <= x1; x += 1)
            if (draw_marks_1.BAYER[((x >> 1) & 3) + (((y >> 1) & 3) << 2)] <= share)
                pixels[y * w + x] = kept[(y - y0) * (x1 - x0 + 1) + x - x0];
    }
}
exports.laterCol = [];
exports.laterDepth = [];
exports.laterOrder = [];
/**
 * THE ORBIT LAYERS (DESCENT push 3, `./layers.ts`): what is painted in among the bodies by depth (the near half of each
 * layer's rings, and the satellites' and stations' lights), so a planet hides what is behind it and what is in front shows:
 * where, its colour, how far, and `glintOver` how much it lightens a cell already drawn (-1: a light, drawn over whatever is
 * there).
 */
exports.glintAt = [];
exports.glintCol = [];
exports.glintDepth = [];
exports.glintOver = [];
/** A near dot's own ink over what is drawn already (RT2's wakes); 0 or none: white, as every one was. */
exports.glintInk = [];
exports.glintOrder = [];
/** C6, the dots handed over: where, their colours, how far, and each one's depth and number in one number, to sort by. */
exports.MOST_DOTS = 8192;
exports.dotAt = new Int32Array(exports.MOST_DOTS);
exports.dotCol = new Uint32Array(exports.MOST_DOTS);
/** ...and what the sky has there before any body is drawn: still that, and the dot is over the open sky (a cloud, a star), not before a body. */
exports.dotSky = new Uint32Array(exports.MOST_DOTS);
exports.dotDepth = new Float64Array(exports.MOST_DOTS);
/** Each one's depth in 64ths (one whole number), and the order they sort into: nearest first (see `sortDots`). */
exports.dotKey = new Uint32Array(exports.MOST_DOTS);
exports.dotOrder = new Uint16Array(exports.MOST_DOTS);
exports.dotSpare = new Uint16Array(exports.MOST_DOTS);
exports.dotCount = new Uint32Array(256);
exports.DOT_TONES = 64;
exports.dotTones = new Uint32Array(exports.DOT_TONES);
exports.dotSeen = { x: 0, y: 0, z: 0 };
/** The far half of each ring: put down last, on the cells still empty, so it covers nothing (a body, its air, an orbit). */
exports.backAt = [];
exports.backCol = [];
exports.layerAt = { x: 0, y: 0, z: 0 };
exports.layerWhere = { sx: 0, sy: 0, depth: 0 };
/**
 * READABLE AT TRUE SIZE (SCALE-STRETCH 23.4 rules 4 and 5, card RT2), only while `RATIOS.SUN` is not 1 in OMEGA (`readable`): off, as shipped,
 * every dotted orbit and rail is drawn by the lines it always was. At true size a world is one cell, and an orbit's dots were drawn on the empty
 * sky only, so in a galaxy's gas the orbit was gone and the world one lit cell among thousands. Here a dot is its ink laid over whatever the sky has
 * there (on the empty sky exactly the colour it was), its near arc brighter, and behind the body a wake in the body's own ink.
 */
/** An orbit has at most this many dots. */
const RING_MOST = 140;
/** Each dot of the ring being drawn: where, and how far (0 depth: not drawn). */
exports.ringX = new Float64Array(RING_MOST);
exports.ringY = new Float64Array(RING_MOST);
exports.ringDepth = new Float64Array(RING_MOST);
exports.at = { x: 0, y: 0, z: 0 };
exports.moonAt = { x: 0, y: 0, z: 0 };
/**
 * THE 7a SWEEP, B9: the planet followed as a ball in the world (middle and radius; radius 0: none), so what its sphere hides
 * is put down behind it. Bodies and lights were put in order by their MIDDLE's depth, and close up the planet's middle is a
 * radius away under the ground: a moon off to the side, a satellite's glint or an orbit dot nearer than that middle was drawn
 * over the ground even from behind the horizon.
 */
exports.hider = { x: 0, y: 0, z: 0, r: 0, depth: 0, horizon: 0 };
exports.hiderWhere = { sx: 0, sy: 0, depth: 0 };
/** Whether the followed planet's sphere lies between the camera and the point (x, y, z). */
function hiddenByFollowed(camera, x, y, z) {
    if (exports.hider.r <= 0)
        return false;
    const dx = x - camera.x, dy = y - camera.y, dz = z - camera.z;
    const length = Math.hypot(dx, dy, dz);
    if (length <= 0)
        return false;
    const cx = exports.hider.x - camera.x, cy = exports.hider.y - camera.y, cz = exports.hider.z - camera.z;
    const along = (cx * dx + cy * dy + cz * dz) / length;
    if (along <= 0)
        return false;
    const off2 = cx * cx + cy * cy + cz * cz - along * along;
    const r2 = exports.hider.r * exports.hider.r;
    if (off2 >= r2)
        return false;
    // Where the line first meets the sphere: before the point, so the point is behind it.
    return along - Math.sqrt(r2 - off2) < length;
}
/**
 * A body's depth for the drawing order: one the followed planet hides (its middle behind the sphere) goes down before it.
 * Through the terrain camera all that is farther than the horizon does, in its own order (a moon half under it, too).
 */
function depthBehind(camera, x, y, z, depth) {
    if (exports.hider.r > 0 && exports.hider.horizon > 0) {
        const away = Math.hypot(x - camera.x, y - camera.y, z - camera.z);
        return away > exports.hider.horizon ? Math.max(depth, exports.hider.depth * 1.000001 + away * 1e-7) : depth;
    }
    return hiddenByFollowed(camera, x, y, z) ? Math.max(depth, exports.hider.depth * 1.000001 + 1e-9) : depth;
}
/** THE BLOOM: how much of its sun's colour a planet's or a moon's lit side takes (its lit edge takes more: `sunEdge`). */
exports.SUN_TINT = 0.03;
/** The cells (x, y pairs) of this frame's planet dots out beside their suns: the glow is kept off them, as it is off a planet's disc. */
exports.BLOOM_DOTS = [];
