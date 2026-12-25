"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.nightLightsOf = nightLightsOf;
exports.hearAir = hearAir;
exports.drawBodies = drawBodies;
/* OMEGA's picture, 7, EVERY BODY, the farthest first: suns, worlds with their weather, rings, air and ground, the heart. (Cut from `sim.ts`, 2026-12-22; which file for what: docs/omega-files.md.) */
const engine_1 = require("../engine");
const looking_1 = require("../seeing/looking");
const closeup_1 = require("./closeup");
const turns_1 = require("./turns");
const veil_1 = require("./veil");
const suns_1 = require("./suns");
const climate_1 = require("./climate");
const air_1 = require("./air");
const lensing_1 = require("./lensing");
const heart_1 = require("./heart");
const grand_1 = require("./grand");
const hole_far_1 = require("./hole-far");
const sky_1 = require("./sky");
const ground_1 = require("./ground");
const giants_1 = require("./giants");
const live_1 = require("./gas/live");
const inside_1 = require("./inside");
const fly_the_land_1 = require("../fly-the-land");
const terrain_1 = require("./terrain");
const portrait_1 = require("./portrait");
const zoomfx_1 = require("./zoomfx");
const universe_1 = require("./universe");
const bloom_1 = require("./bloom");
const powers_1 = require("./powers");
const draw_ends_1 = require("./draw-ends");
const sun_now_1 = require("./sun-now");
const new_stars_1 = require("./new-stars");
const draw_added_1 = require("./draw-added");
const draw_lists_1 = require("./draw-lists");
const draw_marks_1 = require("./draw-marks");
const draw_orbits_1 = require("./draw-orbits");
const framing_1 = require("./framing");
const hear_1 = require("./hear");
const state_1 = require("./state");
const step_ground_1 = require("./step-ground");
const edits_1 = require("./edits");
const loose_1 = require("./loose");
const near_ways_1 = require("./near-ways");
const own_ink_1 = require("./own-ink");
const looking_2 = require("../seeing/looking");
const storms_1 = require("./storms");
const on_page_1 = require("./on-page");
const nightlight_1 = require("./terrain/nightlight");
const whereabouts_1 = require("./whereabouts");
const way_1 = require("./gas/way");
/** Where the world whose ground is drawn is, from its first sun. */
const HERE = { x: 0, y: 0, z: 0 };
/** The rule's grid for a planet drawn close without a climate of its own (one at a time: filled when it is drawn). */
const ruled = { grid: undefined };
/**
 * The weather to draw on planet `planet` of system `system`: its climate grid when the visited system has one caught up with the
 * clock; else the conditions rule alone at this clock; null for a planet with no air.
 */
function weatherOf(state, system, planet) {
    const grid = state.weather.system === system ? state.weather.grids.get(system * 16 + planet) : undefined;
    if ((0, climate_1.ready)(grid, (0, state_1.worldClock)(state), planet))
        return grid;
    const conditions = (0, climate_1.conditionsOf)(state.systems, system, planet);
    if (conditions === null)
        return null;
    ruled.grid = (0, climate_1.ruleGrid)(conditions, (0, state_1.worldClock)(state), ruled.grid);
    return ruled.grid;
}
/**
 * EYE WORLDS (`terrain/eye.ts`): the same weather gathered over its living ring, for all that is drawn or heard of it outside
 * `terrainDraw` (which does so itself): so the clouds of its plain disc (`disc`: as thick as that draws them) are its ground's.
 */
function skyWeather(state, system, planet, disc = false) {
    const climate = weatherOf(state, system, planet);
    if (climate === null || !(0, terrain_1.isEyeBody)((0, turns_1.turnBody)(state.systems, system, planet)))
        return climate;
    const { cloud, storm } = (0, terrain_1.eyeSky)({ cloud: climate.cloud, storm: climate.storm, rows: climate_1.LAT, cols: climate_1.LON, sunAt: climate.sunAt }, disc);
    return { ...climate, cloud, storm };
}
/** The planet followed hides the cells well inside its edge, once it is this many cells across its radius. */
const COVER_FROM = 24;
const COVER_IN = 0.97;
const cover = { from: new Int32Array(0), to: new Int32Array(0) };
/**
 * The cells of each row the planet followed is sure to cover, into `cover`: its disc, or through the terrain camera (`ground`)
 * the ball as that camera sees it, each a little smaller than it is drawn.
 */
function coverOf(camera, w, h, ground, sx, sy, rad) {
    if (cover.from.length < h)
        [cover.from, cover.to] = [new Int32Array(h), new Int32Array(h)];
    const r = ground ? draw_lists_1.hider.r * COVER_IN : rad * COVER_IN - 1;
    const [cx, cy, cz] = [draw_lists_1.hider.x - camera.x, draw_lists_1.hider.y - camera.y, draw_lists_1.hider.z - camera.z];
    const right = cx * camera.rx + cy * camera.ry + cz * camera.rz;
    const up = cx * camera.ux + cy * camera.uy + cz * camera.uz;
    const ahead = cx * camera.fx + cy * camera.fy + cz * camera.fz;
    // A line of sight meets the ball where (its way . the middle)^2 >= its length^2 x q: along a row, between two ends.
    const q = cx * cx + cy * cy + cz * cz - r * r;
    const a = right * right - q;
    for (let y = 0; y < h; y += 1) {
        let [left, last] = [0, -1];
        if (ground) {
            const tall = (h / 2 - y - 0.5) / camera.focal;
            const c = ahead + tall * up;
            const b = c * right;
            const d = b * b - a * (c * c - (1 + tall * tall) * q);
            if (a < 0 && d > 0) {
                const [x0, x1] = [(-b + Math.sqrt(d)) / a, (-b - Math.sqrt(d)) / a];
                if (c + ((x0 + x1) / 2) * right > 0)
                    [left, last] = [x0 * camera.focal + w / 2, x1 * camera.focal + w / 2];
            }
        }
        else {
            const off = y + 0.5 - sy;
            const half = Math.sqrt(Math.max(0, r * r - off * off));
            if (half > 0)
                [left, last] = [sx - half, sx + half];
        }
        cover.from[y] = Math.max(0, Math.ceil(left - 0.5));
        cover.to[y] = Math.min(w - 1, Math.floor(last - 0.5));
    }
}
/** The sun of a system as it was put down to be drawn this frame, on the screen; undefined: not drawn. */
function sunDiscOf(system, drawn) {
    const s = draw_lists_1.scratch;
    for (let n = 0; n < drawn; n += 1)
        if (s.kind[n] === 0 && s.which[n] === system && s.system[n] === system)
            return { x: s.sx[n], y: s.sy[n], r: s.rad[n] };
    return undefined;
}
/** GRAND part 6: another planet of the system, seen from the ground of one: a bright cell with arms of light (the air's sky goes over it by day). */
function neighbourStar(pixels, w, h, x, y, r, ink, white) {
    const cx = Math.floor(x);
    const cy = Math.floor(y);
    const put = (px, py, colour) => {
        if (px >= 0 && px < w && py >= 0 && py < h)
            pixels[py * w + px] = colour;
    };
    const long = 1 + Math.min(3, Math.round(r * 2));
    for (let n = 1; n <= long; n += 1) {
        const faint = (0, on_page_1.overPage)((0, engine_1.pixel)(0, 0, 0), ink, 0.85 * (1 - (n - 1) / long));
        const out = Math.round(r) + n - 1;
        put(cx + out, cy, faint);
        put(cx - out, cy, faint);
        put(cx, cy + out, faint);
        put(cx, cy - out, faint);
    }
    put(cx, cy, white);
}
/** GRAND part 6: what lights the night ground of a system's worlds: its galaxy's heart's own gold, for one in its court. */
const COURT = 420;
function nightLightOf(state, system, palette, face) {
    for (const hole of state.holes) {
        const [x, y, z] = [hole.x - system.x, hole.y - system.y, hole.z - system.z];
        if (hole.giant !== true || Math.hypot(x, y, z) >= COURT * Math.max(1, state.span / 8))
            continue;
        // (The way to it as a planet's sun is given: in the frame facing the planet.)
        return {
            nightLight: (0, engine_1.mix)((0, engine_1.pixel)(0, 0, 0), (0, engine_1.dye)(palette, 'tangerine'), 0.75),
            nightFrom: { x: x * face.rx + y * face.ry + z * face.rz, y: -(x * face.ux + y * face.uy + z * face.uz), z: x * face.fx + y * face.fy + z * face.fz },
        };
    }
    return {};
}
/**
 * SECOND SUNS 4: what lights the night of planet `p` of system `k`: each of its moons as it hangs there (where `drawMoons` puts it, as wide, by how much of its lit side is seen), the other worlds
 * of its system big enough in that sky, and its galaxy's heart. The ways are in `face`, as its sun's is; which of them are up the ground asks for itself.
 */
function nightLightsOf(state, k, p, size, tones, heart, face) {
    const system = state.systems[k];
    const planet = system.planets[p];
    const time = (0, state_1.simTime)(state);
    const lights = [];
    const own = { ...(0, universe_1.placeOnOrbit)(planet, time, NIGHT_AT) };
    // (Where the drawing has it and them: worlds and moons stand farther out there than their plain rails, `stretched`.)
    const home = { ...(0, whereabouts_1.stretched)(state, system, planet, 0, 0, 0, own, whereabouts_1.NO_MOON, NIGHT_AT) };
    /** A body at `at` from its sun, drawn at `drawn`, `r` wide by half: as bright as it is wide in that sky, and as its first sun's light on it is turned this way. */
    const put = (at, drawn, r, ink) => {
        const [x, y, z] = [drawn.x - home.x, drawn.y - home.y, drawn.z - home.z];
        const far = Math.hypot(x, y, z) || 1;
        const [tx, ty, tz] = [at.x - own.x, at.y - own.y, at.z - own.z];
        const full = (1 + (at.x * tx + at.y * ty + at.z * tz) / ((Math.hypot(at.x, at.y, at.z) || 1) * (Math.hypot(tx, ty, tz) || 1))) / 2;
        const strength = (0, nightlight_1.moonlight)(r / far, full);
        if (strength > 0.03)
            lights.push({ x: (x * face.rx + y * face.ry + z * face.rz) / far, y: -(x * face.ux + y * face.uy + z * face.uz) / far, z: (x * face.fx + y * face.fy + z * face.fz) / far, ink, strength });
    };
    const cool = (0, engine_1.pixel)(168, 192, 240);
    const out = state.features.omega ? (0, whereabouts_1.moonsOut)(planet, size) : 0;
    for (const moon of planet.moons) {
        if (moon.lost === true)
            continue;
        const hung = { ...(0, universe_1.placeOnOrbit)(moon, out > 0 ? time * (0, whereabouts_1.slowed)(moon, out) : time, NIGHT_AT) };
        if (out > 0)
            for (const way of ['x', 'y', 'z'])
                hung[way] *= 1 + out / moon.a;
        put({ x: own.x + hung.x, y: own.y + hung.y, z: own.z + hung.z }, (0, whereabouts_1.stretched)(state, system, planet, 0, 0, 0, own, hung, NIGHT_AT), moon.radius * size, (0, engine_1.mix)(cool, tones(moon.tone * 0.3 + 0.55, k, planet.a), 0.25));
    }
    system.planets.forEach((other, n) => {
        if (n === p || other.lost === true || other.gone === true)
            return;
        const at = { ...(0, universe_1.placeOnOrbit)(other, time, NIGHT_AT) };
        put(at, (0, whereabouts_1.stretched)(state, system, other, 0, 0, 0, at, whereabouts_1.NO_MOON, NIGHT_AT), other.radius * size, (0, engine_1.mix)(cool, tones(other.tone, k, other.a), 0.5));
    });
    if (heart.nightLight !== undefined && heart.nightFrom !== undefined) {
        const l = Math.hypot(heart.nightFrom.x, heart.nightFrom.y, heart.nightFrom.z) || 1;
        lights.push({ x: heart.nightFrom.x / l, y: heart.nightFrom.y / l, z: heart.nightFrom.z / l, ink: (0, engine_1.mix)(heart.nightLight, (0, engine_1.pixel)(255, 214, 150), 0.6), strength: 0.8 });
    }
    return lights;
}
const NIGHT_AT = { x: 0, y: 0, z: 0 };
/** A planet's ring, dotted, in the plane of its orbit: the half behind it (`behind`) before the planet, the half in front after. */
function drawRing(pixels, state, n, p, size, behind, close) {
    const { w, h, camera } = state;
    const s = draw_lists_1.scratch;
    const planet = state.systems[s.system[n]].planets[p];
    // TURNS (T3): round its middle, square to its axis (turns.ts).
    const round = (0, turns_1.equatorOf)(state.systems, s.system[n], p) ?? planet;
    // Close up (closeup.ts) a ring is three, a gap between them, the middle one the brightest.
    for (let band = close ? 0 : 1; band < (close ? 3 : 2); band += 1) {
        const reach = planet.radius * size * (close ? 1.55 + band * 0.32 : 2.1);
        const dots = Math.max(12, Math.min(close ? 220 : 90, Math.round(s.rad[n] * (close ? 6 + band * 3 : 9))));
        const colour = (0, on_page_1.overPage)((0, engine_1.pixel)(0, 0, 0), s.colour[n], close ? (band === 1 ? 0.75 : 0.45) : 0.55);
        for (let d = 0; d < dots; d += 1) {
            const turn = (d / dots) * Math.PI * 2;
            const c = Math.cos(turn) * reach;
            const sn = Math.sin(turn) * reach;
            (0, universe_1.project)(camera, s.wx[n] + round.px * c + round.qx * sn, s.wy[n] + round.py * c + round.qy * sn, s.wz[n] + round.pz * c + round.qz * sn, w, h, draw_lists_1.where);
            if (draw_lists_1.where.depth < universe_1.NEAR_PLANE || (draw_lists_1.where.depth > s.depth[n]) !== behind)
                continue;
            const x = Math.floor(draw_lists_1.where.sx);
            const y = Math.floor(draw_lists_1.where.sy);
            if (x >= 0 && x < w && y >= 0 && y < h)
                pixels[y * w + x] = colour;
        }
    }
}
/**
 * What is heard of the air round body `n`, the planet followed, into `state.hear`, nothing drawn: down under the terrain camera; and, where no air sky is
 * drawn that would be heard (WEIGHT, `../seeing/weigh.ts`: a layer changes how you look, never what you hear), from over a horizon too.
 */
function hearAir(f, n) {
    const { state, values, pixels, w, h, white, terrainNow, followedAway } = f;
    const s = draw_lists_1.scratch;
    if (!(state.features.skySound && air_1.AIR.on && sky_1.SKY.on && s.air[n] > 0))
        return;
    const down = terrainNow !== null;
    const d = (0, air_1.descentOf)(down ? (0, step_ground_1.terrainAway)(state) ?? followedAway : followedAway);
    if (!down && d <= 0)
        return;
    const planet = (s.which[n] - 1) % 16;
    const climate = climate_1.WEATHER.on && s.system[n] >= 0 ? skyWeather(state, s.system[n], planet) : null;
    const ground = climate === null ? null : { lx: s.lx[n], ly: s.ly[n], lz: s.lz[n], tilt: s.bands[n] > 0 ? s.tilt[n] : 0, grid: airWeather(state, climate, feltOf(state) !== null) };
    (0, sky_1.skyHear)(pixels, w, h, s.sx[n], s.sy[n], s.rad[n], d, s.air[n], (0, air_1.dayOf)(s.lz[n]), (0, state_1.airClock)(state), Math.max(0, s.system[n]) * 16 + planet + 1, values.manmade === true, ground, white, state.heard, down);
    hearInside(state);
    (0, hear_1.takeHeard)(state);
}
const PARTNER = { x: 0, y: 0, z: 0 };
/** Where sun `k`'s near partner is from it on the picture (radians; NaN: it has none). */
function towardPartner(state, k, camera) {
    const close = (0, draw_lists_1.companionsOf)(state.systems[k])?.find((c) => c.role === 'close');
    if (close === undefined)
        return Number.NaN;
    (0, universe_1.placeOnOrbit)(close.orbit, (0, state_1.simTime)(state), PARTNER);
    const { x, y, z } = PARTNER;
    return Math.atan2(-(x * camera.ux + y * camera.uy + z * camera.uz), x * camera.rx + y * camera.ry + z * camera.rz);
}
/** What it is like inside a storm in the picture being drawn (`inside.ts`): null where none was looked through. */
const feltNow = { is: null, of: null, at: NaN };
/** ...and only of this sky's picture now: seen as WEIGHT (`../seeing/weigh.ts`) nothing is drawn, and what was last felt is no longer so. */
const feltOf = (state) => (inside_1.INSIDE.on && feltNow.of === state && feltNow.at === state.clock ? feltNow.is : null);
/** INSIDE A STORM: thunder is the lightning seen, and no other: each flash once, as strong and as near as it is. */
function hearInside(state) {
    const felt = feltOf(state);
    if (!state.features.omega || felt === null)
        return;
    const { heard } = state;
    heard.storm = Math.max(felt.storm, heard.storm);
    heard.slot = state.storms.inside.count;
    heard.lit = felt.lit > 0 && state.storms.inside.count > 0 ? 1 : 0;
    heard.loud = felt.storm;
    heard.far = felt.far;
}
/** The planet's weather as its air's lights read it: the storm ridden all round (`stormAir`); where INSIDE's storms have their own lightning (`own`), with none. */
const CALM = new Float32Array(climate_1.LAT * climate_1.LON);
const airWeather = (state, climate, own) => (!state.features.omega ? climate : own ? { ...climate, storm: CALM } : (0, storms_1.stormAir)(state.storms, climate));
/** The list of bodies, drawn the farthest first. */
function drawBodies(f) {
    const { state, values, pixels, palette, w, h, realCamera, gcam, gearG, black, cool, skyFor, layer, sunColour, planetColour, white, size, glow, focal, portrait, wave, gas, still, heartShare, grandHole, drawWhole, holesShown, drawn, visiting, followedPlanet, terrainNow, ahead, followedAway, sb, blooming, rf, solids, } = f;
    // (FOUR WAYS OF SEEING: what is white on a world, its clouds and ice.)
    const pale = (0, looking_1.worldWhite)(palette, white);
    let { camera, groundNear, groundMs } = f;
    const s = draw_lists_1.scratch;
    camera = realCamera;
    state.camera = realCamera;
    // Farthest first, so nearer bodies cover farther ones.
    const order = s.order;
    draw_lists_1.drawnBy.is = state;
    draw_lists_1.drawnLast.is = drawn;
    order.length = drawn;
    for (let n = 0; n < drawn; n += 1)
        order[n] = n;
    order.sort((a, b) => s.depth[b] - s.depth[a]);
    // The holes, farthest first, each bent just before the first body that is not behind it (its own disc among them).
    draw_lists_1.lensOrder.length = draw_lists_1.lensX.length;
    for (let k = 0; k < draw_lists_1.lensX.length; k += 1)
        draw_lists_1.lensOrder[k] = k;
    draw_lists_1.lensOrder.sort((a, b) => draw_lists_1.lensDepth[b] - draw_lists_1.lensDepth[a]);
    draw_lists_1.laterOrder.length = draw_lists_1.laterAt.length;
    for (let k = 0; k < draw_lists_1.laterAt.length; k += 1)
        draw_lists_1.laterOrder[k] = k;
    draw_lists_1.laterOrder.sort((a, b) => draw_lists_1.laterDepth[b] - draw_lists_1.laterDepth[a]);
    let laterNext = 0;
    // The orbit dots held back, as far as this depth (on the empty sky only, as all orbit dots are).
    const dotsTo = (depth) => {
        for (; laterNext < draw_lists_1.laterOrder.length && draw_lists_1.laterDepth[draw_lists_1.laterOrder[laterNext]] >= depth; laterNext += 1) {
            const d = draw_lists_1.laterOrder[laterNext];
            if (pixels[draw_lists_1.laterAt[d]] === 0 || draw_lists_1.heartInk.has(pixels[draw_lists_1.laterAt[d]]))
                pixels[draw_lists_1.laterAt[d]] = draw_lists_1.laterCol[d];
        }
    };
    draw_lists_1.glintOrder.length = draw_lists_1.glintAt.length;
    for (let k = 0; k < draw_lists_1.glintAt.length; k += 1)
        draw_lists_1.glintOrder[k] = k;
    draw_lists_1.glintOrder.sort((a, b) => draw_lists_1.glintDepth[b] - draw_lists_1.glintDepth[a]);
    let glintNext = 0;
    const glintsTo = (depth) => {
        for (; glintNext < draw_lists_1.glintOrder.length && draw_lists_1.glintDepth[draw_lists_1.glintOrder[glintNext]] >= depth; glintNext += 1) {
            const g = draw_lists_1.glintOrder[glintNext];
            const i = draw_lists_1.glintAt[g];
            if (draw_orbits_1.moonHold.is && draw_lists_1.glintOver[g] >= 0 && draw_orbits_1.heldCells.is[i] === draw_orbits_1.heldNo.is)
                continue; // (RT2: a near orbit dot goes round a small world's moon, as round a drawn one)
            pixels[i] = draw_lists_1.glintOver[g] < 0 || pixels[i] === 0 ? draw_lists_1.glintCol[g] : (0, engine_1.mix)(pixels[i], draw_lists_1.glintInk[g] || white, draw_lists_1.glintOver[g]);
        }
    };
    // The handed dots (C6), as far as this depth: each covers a body behind it, as a satellite does; over the open sky and its clouds it is a light, and darkens nothing (`on-page.ts`).
    if (sun_now_1.SUNS_LIVE.on)
        (0, draw_ends_1.drawEnds)(state, pixels, w, h, camera, f.farGround, white, still, f.hearth, palette);
    let handed = state.dots ? (0, draw_added_1.listDots)(state, state.dots, w, h, planetColour, black, rf, gearG) : 0;
    for (let d = 0; d < handed; d += 1)
        draw_lists_1.dotSky[d] = pixels[draw_lists_1.dotAt[d]];
    const handedTo = (depth) => {
        for (; handed > 0; handed -= 1) {
            const d = draw_lists_1.dotOrder[handed - 1];
            if (draw_lists_1.dotDepth[d] < depth)
                break;
            pixels[draw_lists_1.dotAt[d]] = pixels[draw_lists_1.dotAt[d]] === draw_lists_1.dotSky[d] ? (0, on_page_1.laidOn)(draw_lists_1.dotSky[d], draw_lists_1.dotCol[d]) : draw_lists_1.dotCol[d];
        }
    };
    const bendAt = (k) => {
        if (draw_lists_1.lensDisc[k] === Infinity)
            return;
        if (draw_lists_1.lensDisc[k] <= 0)
            (0, lensing_1.bendSky)(pixels, w, h, draw_lists_1.lensX[k], draw_lists_1.lensY[k], draw_lists_1.lensRing[k]);
        // (HEARTH: from outside, the heart's light stands round its hole, not behind it: bent, it was hollow.)
        else if (holesShown > 0 && f.hearth < 0.5)
            (0, lensing_1.bendRim)(pixels, w, h, draw_lists_1.lensX[k], draw_lists_1.lensY[k], draw_lists_1.lensDisc[k], draw_lists_1.bandGlow);
    };
    // (NEAR WAYS: the worlds' own colours learnt, out of sight, while none is near enough to show its land.)
    if ((0, near_ways_1.nearly)('colour') && state.features.omega && state.features.terrain && looking_2.SEEING.layer === 'natural' && visiting >= 0 && state.visit?.heart === undefined && f.rulerSun === visiting && terrainNow === null && !(0, loose_1.gone)(sb, visiting) && !(followedAway < 40)) {
        const system = state.systems[visiting], itsHeat = (0, sun_now_1.heatSeen)(state, visiting, system.heat);
        const itsInk = (0, looking_1.landSun)(palette, state.sb.how[visiting] === powers_1.DWARF ? white : sunColour(itsHeat, (system.heat * 7.3) % 1, visiting));
        (0, own_ink_1.learnInks)(state, visiting, followedPlanet, state.visit !== null && Math.abs(state.visit.zoom / state.visit.shown - 1) < 0.01, still, (p) => {
            const planet = system.planets[p], climate = climate_1.WEATHER.on ? weatherOf(state, visiting, p) : null;
            return {
                colour: planetColour(planet.tone, visiting, planet.a), sun: itsInk, airHeight: (0, edits_1.skyAir)(planet), palette: (0, looking_1.landPalette)(palette), inks: (0, looking_1.groundInks)(palette), clock: state.clock,
                airClock: (0, state_1.airClock)(state), manmade: false, weather: climate === null ? null : { cloud: climate.cloud, storm: climate.storm, rows: climate_1.LAT, cols: climate_1.LON, sunAt: climate.sunAt },
            };
        }, (p) => {
            for (let n = 0; n < drawn; n += 1)
                if (s.kind[n] === 1 && s.system[n] === visiting && (s.which[n] - 1) % 16 === p)
                    return { lx: s.lx[n], ly: s.ly[n], lz: s.lz[n], spin: s.spun[n], tilt: s.tilt[n], frame: s.frame.slice(n * 9, n * 9 + 9) };
            return null;
        });
    }
    let lensNext = 0;
    // OMEGA's burning sun is not drawn where the planet followed will cover it (but whole if a hole between bends it).
    let front = -1;
    if (closeup_1.BURN.cover && state.features.omega && followedPlanet >= 0)
        for (let n = 0; n < drawn; n += 1)
            if (s.kind[n] === 1 && s.which[n] === visiting * 16 + followedPlanet + 1 && s.rad[n] >= COVER_FROM)
                front = n;
    if (front >= 0)
        coverOf(camera, w, h, terrainNow !== null, s.sx[front], s.sy[front], s.rad[front]);
    for (const n of order) {
        glintsTo(s.depth[n]);
        handedTo(s.depth[n]);
        const mine = s.system[n] >= 0 && s.system[n] === visiting && (s.kind[n] === 0 ? followedPlanet < 0 : s.which[n] === visiting * 16 + followedPlanet + 1);
        // TERRAIN H2: the planet followed seen through the terrain camera: drawn whole by the terrain, through that camera, with
        // no ring, no ripple and no air sky of the disc's (the terrain draws its own air).
        const terraHere = mine && terrainNow !== null && s.kind[n] === 1;
        // Seen from the ground (the terrain camera), every hole bends the sky before the ground and its air are drawn over it,
        // never after: a bend laid over the ground was 4-terrain's pale stepped rectangle.
        while (lensNext < draw_lists_1.lensOrder.length && (terraHere || draw_lists_1.lensDepth[draw_lists_1.lensOrder[lensNext]] >= s.depth[n])) {
            const k = draw_lists_1.lensOrder[lensNext++];
            dotsTo(draw_lists_1.lensDepth[k]);
            bendAt(k);
        }
        if (sun_now_1.SUNS_LIVE.on)
            (0, draw_ends_1.sparksTo)(s.depth[n], pixels, w, h, camera, f.farGround, still);
        // RIPPLE (R1201-40 push 4): suns and planets of a system are drawn at their rung (`rungOf`, with slack, from where the
        // zoom is going for the body followed), and a change of rung spreads across the disc (`rippleDraw`).
        const ah = mine ? ahead : 1;
        if (s.kind[n] === 0) {
            const r = s.rad[n];
            const entry = s.system[n] < 0 || r < 2 ? null : (0, zoomfx_1.rungOf)(state.rungs, s.which[n] * 2, state.clock, still, (was) => ((0, zoomfx_1.over)(was < 0 ? null : was >= 1, r * ah, closeup_1.CLOSE.sun) ? 1 : 0));
            const level = entry === null ? (r > closeup_1.CLOSE.sun ? 1 : 0) : entry.rung;
            const drawSun = (close) => {
                const lived = s.which[n] >= 0 ? (0, sun_now_1.sunHere)(state, s.which[n]) : null;
                // (It is a while between the two: the sun it was shows through, less and less.)
                const swells = lived === null || lived.state === 'shining' || lived.size <= 1.08 || r < 2.5 ? 0 : lived.state === 'ember' ? Number(lived.size > 1.5) : Math.min(1, (lived.size - 1.08) / 1.6);
                const swollen = () => {
                    if (lived === null)
                        return;
                    // SUNS LIVE AND DIE: swollen, it is another kind of thing: soft, huge, boiling, dim at its rim (`giant.ts`).
                    const k = s.which[n];
                    (0, draw_ends_1.drawSwollen)(state, pixels, w, h, k, lived, s.sx[n], s.sy[n], r, (0, sun_now_1.heatNow)(lived, state.systems[k].heat, new_stars_1.AGE_COOL), (heat) => sunColour(heat / cool, 0, k), f.farGround, still, towardPartner(state, k, camera), camera, swells);
                    // (Its light begins well inside its rim, so that it shows wherever that thin gas has come apart.)
                    if (glow > 0)
                        (0, bloom_1.bloomHalo)(k, s.sx[n], s.sy[n], r * (lived.great ? 0.55 : 0.7), r * (lived.great ? 2.2 : 2.6), (lived.great ? 0.62 : 0.54) * Math.min(1, glow * 1.8) * lived.beat, 0, 2.1, sunColour((0, sun_now_1.heatNow)(lived, state.systems[k].heat, new_stars_1.AGE_COOL) / cool, 0, k), 0, 0, 0, 1, 0);
                };
                if (swells >= 1) {
                    swollen();
                    return;
                }
                const burning = s.which[n] < 0 ? ((0, draw_lists_1.companionsOf)(state.systems[(-s.which[n] - 1) >> 2]) ?? [])[(-s.which[n] - 1) & 3] : state.systems[s.which[n]];
                // SUNS LIVE AND DIE: in its long quiet life it is a hot, fine-grained ball (`quiet.ts`), and so is a partner beside it, by its own weight; newly lit, what it was born in is still round it.
                const mate = s.which[n] < 0 ? (-s.which[n] - 1) >> 2 : -1;
                const shining = mate < 0 ? lived : (0, sun_now_1.sunHere)(state, mate);
                const cradled = mate < 0 && lived !== null && lived.clears > 0.01;
                if (cradled && lived !== null)
                    (0, draw_ends_1.cradleOf)(state, pixels, w, h, s.which[n], lived, s.sx[n], s.sy[n], r, camera, f.farGround, 'back', s.which[n] === visiting);
                if (shining !== null && state.features.omega && r >= 2.5) {
                    const share = mate < 0 ? 0 : burning.mass / state.systems[mate].mass;
                    const heat = (0, sun_now_1.heatSeen)(state, mate < 0 ? s.which[n] : mate, burning.heat, share) * cool;
                    (0, draw_ends_1.drawShining)(state, pixels, w, h, s.which[n], shining, shining.weight * (mate < 0 ? 1 : share), s.sx[n], s.sy[n], r, closeup_1.CLOSE.sun, heat, (at) => sunColour(at / cool, 0, mate < 0 ? s.which[n] : mate), f.farGround, still);
                    if (glow > 0)
                        (0, bloom_1.bloomHalo)(s.which[n], s.sx[n], s.sy[n], r, r * 2.5, 0.56 * Math.min(1, glow * 1.8) * shining.light, 0, 1.7, sunColour(heat / cool, 0, mate < 0 ? s.which[n] : mate), 0, 0, 0, 1, 0);
                }
                else if (close && closeup_1.BURN.on && state.features.omega)
                    (0, suns_1.sunBurn)(pixels, w, h, s.sx[n], s.sy[n], r, glow, s.colour[n], s.night[n], state.clock, s.which[n], burning.heat * cool, burning.radius, s.which[n] >= 0 && sb.how[s.which[n]] === powers_1.DWARF, front >= 0 && s.depth[front] < s.depth[n] && draw_lists_1.lensDepth.every((d) => d >= s.depth[n]) ? cover : undefined);
                else if (close)
                    (0, closeup_1.sunClose)(pixels, w, h, s.sx[n], s.sy[n], r, glow, s.colour[n], s.night[n], state.clock * 0.05, s.which[n]);
                else if (r < 0.9) {
                    // (Smaller than a cell it hides nothing: it adds its light to what shines behind it.)
                    const [x, y] = [Math.round(s.sx[n] - 0.5), Math.round(s.sy[n] - 0.5)];
                    (0, draw_marks_1.dot)(pixels, w, h, x, y, 1, x >= 0 && x < w && y >= 0 && y < h ? (0, on_page_1.laidOn)(pixels[y * w + x], s.colour[n]) : s.colour[n]);
                }
                else
                    (0, draw_marks_1.sunDisc)(pixels, w, h, s.sx[n], s.sy[n], r, glow, s.colour[n], s.night[n]);
                if (cradled && lived !== null)
                    (0, draw_ends_1.cradleOf)(state, pixels, w, h, s.which[n], lived, s.sx[n], s.sy[n], r, camera, f.farGround, 'front', s.which[n] === visiting);
                if (swells > 0)
                    swollen();
            };
            const part = entry === null ? 1 : (0, zoomfx_1.rippleOf)(entry, state.clock);
            if (part < 1 && entry !== null)
                (0, zoomfx_1.rippleDraw)(pixels, w, h, s.sx[n], s.sy[n], r * 2.5 + 3, part, entry.from === level ? null : () => drawSun(entry.from >= 1), () => drawSun(level >= 1));
            else
                drawSun(level >= 1);
            // DISCOVERY: a sun you have been to wears a faint dotted ring, so you can see where you have been.
            if (s.system[n] >= 0 && state.atlas[s.system[n]] === 1 && r < 24 && !(((0, sun_now_1.sunHere)(state, s.system[n])?.size ?? 1) > 1.5))
                (0, draw_marks_1.dottedRing)(pixels, w, h, s.sx[n], s.sy[n], Math.max(4, r * 2.4 + 2), (0, on_page_1.overPage)(black, white, 0.32));
            continue;
        }
        if (s.kind[n] === 4) {
            if (grand_1.grand.drawn) {
                // (Seen from outside its galaxy it gives way to the knot the rest of the galaxy's heart is.)
                if (grandHole !== null)
                    drawWhole(grandHole, (0, hole_far_1.darkOf)(grandHole) * heartShare, s.colour[n], 1 - wave);
                if (wave <= 0)
                    continue;
                // (That comes as the hole goes, a few cells more at a time.)
                (0, draw_lists_1.keepCells)(pixels, w, h, s.sx[n], s.sy[n], Math.max(s.rad[n] * heart_1.HEART_REACH, heart_1.HEART_LEAST, state.heartKnot) + 12);
            }
            (0, heart_1.drawHeart)(pixels, w, h, { cx: s.sx[n], cy: s.sy[n], r: s.rad[n], camera: gcam, clock: (0, state_1.holeTime)(state), colour: gas ? (0, engine_1.mix)(black, s.colour[n], 1 - portrait_1.GAS_HEART * wave) : s.colour[n], white: gas ? (0, engine_1.mix)(black, white, 1 - portrait_1.GAS_HEART * wave) : white, black, light: state.heartLight, knot: state.heartKnot, risen: portrait === null ? 1 : wave, undark: state.holes.some((hole) => hole.giant === true && hole.truly !== undefined) }, draw_lists_1.laterAt.length > 0 ? draw_lists_1.heartInk : undefined);
            if (grand_1.grand.drawn)
                (0, draw_lists_1.giveBack)(pixels, w, 1 - wave);
            continue;
        }
        if (s.kind[n] === 3) {
            const hole = s.which[n] > 0 ? state.holes[s.which[n] - 1] : undefined;
            const whole = hole === undefined ? 0 : Math.min(1, (s.rad[n] - draw_lists_1.LOOSE_FROM) / draw_lists_1.LOOSE_OVER);
            if (hole !== undefined && whole > 0) {
                if (whole < 1)
                    (0, draw_marks_1.holeDisc)(pixels, w, h, s.sx[n], s.sy[n], s.rad[n], (0, state_1.holeTime)(state) * 1.4, s.colour[n]);
                drawWhole(hole, hole.r * size, s.colour[n], whole * (1 - wave));
                continue;
            }
            // With BLACK HOLES on, no bigger than its bent ring allows (a close pass shows the ring round it, not a black screen).
            if (holesShown > 0)
                s.rad[n] = Math.min(s.rad[n], lensing_1.BIGGEST_DISC);
            (0, draw_marks_1.holeDisc)(pixels, w, h, s.sx[n], s.sy[n], s.rad[n], (0, state_1.holeTime)(state) * 1.4, s.colour[n]);
            continue;
        }
        const ring = s.ring[n];
        const r = s.rad[n];
        const away = mine ? followedAway / ah : Infinity;
        // A planet's rungs: banded close up (CLOSE.planet), and for the planet followed, drawn true size (LIMB_FROM radii) and
        // tipped to its skyline (SKY_FROM): those two look as they did, so only the ripple's seam shows them coming in.
        const entry = s.kind[n] !== 1 || s.system[n] < 0 || r < 2
            ? null
            : (0, zoomfx_1.rungOf)(state.rungs, s.which[n] * 2 + 1, state.clock, still, (was) => {
                const fresh = was < 0;
                let rung = (0, zoomfx_1.over)(fresh ? null : was >= 1, r * ah, closeup_1.CLOSE.planet) ? 1 : 0;
                if ((0, zoomfx_1.over)(fresh ? null : was >= 2, framing_1.LIMB_FROM / away, 1))
                    rung = 2;
                if ((0, zoomfx_1.over)(fresh ? null : was >= 3, framing_1.SKY_FROM / away, 1))
                    rung = 3;
                return rung;
            });
        // (OMEGA: a moon big on the screen has its patches, as a planet has: it was one flat colour.)
        const level = entry === null ? ((s.kind[n] === 1 || (s.kind[n] === 2 && state.features.omega && s.system[n] >= 0)) && r > closeup_1.CLOSE.planet ? 1 : 0) : entry.rung;
        // LOW ACROSS THE GROUND (DESCENT push 7a, `./ground.ts`): at the bottom of the descent onto a rocky or metal world, its
        // ground seen across, a rung of its own (picked by where the zoom is going), so it ripples in from the planet's middle out.
        // (GAS GIANTS, DESCENT 7b, `./giants.ts`: in OMEGA a gas giant's cloud tops or an odd world's pattern comes in the same way.)
        const deck = state.features.omega && mine && s.kind[n] === 1 && !terraHere ? (0, giants_1.deckOf)(state.systems, s.system[n], (s.which[n] - 1) % 16) : giants_1.NO_DECK;
        const groundRung = ground_1.GROUND.on && air_1.AIR.on && mine && s.kind[n] === 1 && (s.bands[n] === 0 || deck !== giants_1.NO_DECK) && followedAway < Infinity
            ? (0, zoomfx_1.rungOf)(state.rungs, -0.5 - s.which[n] /* the half-steps between the air sky's keys */, state.clock, still, (was) => ((0, zoomfx_1.over)(was < 0 ? null : was > 0, (0, air_1.descentOf)(1 + (followedAway - 1) / ah), ground_1.GROUND_FROM) ? 1 : 0))
            : null;
        const groundPart = groundRung === null ? 0 : groundRung.rung === 1 ? (0, zoomfx_1.rippleOf)(groundRung, state.clock) : groundRung.from === 1 ? 1 - (0, zoomfx_1.rippleOf)(groundRung, state.clock) : 0;
        // TURNS (turns.ts): a planet on its rails has its own frame and turning; a moon or a loose body turns as before.
        const own = s.kind[n] === 1 && s.system[n] >= 0;
        const frame = own ? s.frame.subarray(n * 9, n * 9 + 9) : undefined;
        const spun = own ? s.spun[n] : (0, state_1.worldClock)(state) * state_1.PLANET_SPIN;
        // (Both suns' heats as they are seen, for the light on its land: only where suns have the colour of their heat, not one from a set or a layer.)
        const heatsHere = (at, dealt) => {
            const k = s.system[at];
            if (layer !== null || !skyFor(k))
                return {};
            const seen = (heat) => (0, sun_now_1.heatSeen)(state, k, heat, 0.7) * cool;
            // (A white dwarf is drawn white: the heat that dye is for.)
            return { heats: [state.sb.how[k] === powers_1.DWARF ? 0.75 : (0, sun_now_1.heatSeen)(state, k, dealt) * cool, seen(s.heat2[at]) * (1 - s.part3[at]) + seen(s.heat3[at]) * s.part3[at]] };
        };
        // TWO SUNS: its other sun's light too, in that sun's own colour, close up and from low over its clouds; and the day there is by whichever is higher.
        const second = (0, draw_lists_1.twoAt)(n, (heat) => sunColour((0, sun_now_1.heatSeen)(state, s.system[n], heat, 0.7), (heat * 7.3) % 1, s.system[n]));
        const day = second === undefined || deck === giants_1.NO_DECK ? (0, air_1.dayOf)(s.lz[n]) : Math.max((0, air_1.dayOf)(s.lz[n]) * second.lit1, (0, air_1.dayOf)(second.z) * second.lit2);
        const low = deck === giants_1.NO_DECK || frame === undefined ? null : { two: second, colour: s.colour[n], night: s.night[n], white: pale, which: s.which[n], bands: s.bands[n], lx: s.lx[n], ly: s.ly[n], lz: s.lz[n], frame, away: followedAway, focal, air: s.air[n], day, clock: (0, state_1.airClock)(state), pattern: deck };
        const drawDeck = (part) => low !== null && (deck === giants_1.GAS_DECK ? giants_1.cloudTops : giants_1.anomalyGround)(pixels, w, h, s.sx[n], s.sy[n], r, part, low);
        // (INSIDE A STORM: a giant under thick cloud is drawn a row in eight: `veil.ts`. Not while one rung ripples over another.)
        const veil = inside_1.INSIDE.on && deck === giants_1.GAS_DECK && state.features.omega && (entry === null || (0, zoomfx_1.rippleOf)(entry, state.clock) >= 1) ? (0, veil_1.veilOf)(state.storms, w, h, state.clock) : null;
        // (A WORLD FROM AFAR: with FLY THE LAND's key a world whose land it draws is its small ball from 2.5 cells on, followed or not.)
        const its = fly_the_land_1.LAND.hand === null || s.kind[n] !== 1 || s.system[n] < 0 ? null : state.terrain.worlds.get(`${s.system[n]}:${(s.which[n] - 1) % 16}:-1`);
        const afar = !terraHere && !!its && fly_the_land_1.LAND.hand?.small(its, { r, away, lx: s.lx[n], ly: s.ly[n], lz: s.lz[n], spin: spun, tilt: s.tilt[n], frame, palette: (0, looking_1.landPalette)(palette) }) === true;
        // INTO A GAS WORLD (`gas/`, `GAS_WAY.on`): one drawer from ball to deep, in place of the disc, its night, its weather, its cloud tops and its air.
        let gassy = false;
        const drawPlanet = (close) => {
            if (close && own && !terraHere && s.bands[n] > 0 && frame !== undefined) {
                const planet = state.systems[s.system[n]];
                // (Its ring is a band, and its own; so small that one can't tell, the dots every ring is.)
                const dots = ring >= 0 && r < 22;
                if (dots && way_1.GAS_WAY.on)
                    drawRing(pixels, state, n, ring, size, true, close);
                gassy = (0, live_1.drawGasWorld)(pixels, w, h, state, { n, mine, focal, frame, facing: followedAway < framing_1.LIMB_FROM && mine ? whereabouts_1.face : realCamera, black: black === 0 ? (0, engine_1.pixel)(0, 0, 0) : black, pale, sun: sunColour((0, sun_now_1.heatSeen)(state, s.system[n], planet.heat), (planet.heat * 7.3) % 1, s.system[n]), clock: (0, state_1.airClock)(state), still, second, size }, () => drawPlanetOld(close));
                if (gassy) {
                    if (dots)
                        drawRing(pixels, state, n, ring, size, false, close);
                    return;
                }
            }
            drawPlanetOld(close);
        };
        const drawPlanetOld = (close) => {
            const ringDots = ring >= 0 && (low === null || groundPart === 0);
            if (ringDots && !terraHere)
                drawRing(pixels, state, n, ring, size, true, close);
            // TERRAIN (R1206-09, hook H1): with its gate on (or this state's `features.terrain`: CYCLICAL OMEGA's), the planet followed, rocky with no bands, is drawn by the terrain (its
            // disc, night side, ground and clouds, from tiles), in place of the four draws below. Gas giants and anomalies keep
            // today's (`terrainWorld` gives none for them), as does every planet with the gate off.
            const world = afar && its ? its : close && (state.features.terrain || terrain_1.TERRAIN.on) && mine && s.kind[n] === 1 && s.bands[n] === 0 && s.system[n] >= 0 ? (0, terrain_1.terrainWorld)(state.terrain, state.systems, s.system[n], (s.which[n] - 1) % 16) : null;
            if (world !== null) {
                const system = state.systems[s.system[n]];
                const climate = climate_1.WEATHER.on ? weatherOf(state, s.system[n], (s.which[n] - 1) % 16) : null;
                const groundFrom = grand_1.CARE.now();
                const nightsOf = (face) => {
                    const heart = nightLightOf(state, system, (0, looking_1.landPalette)(palette), face);
                    return { ...heart, nightLights: nightLightsOf(state, s.system[n], (s.which[n] - 1) % 16, size, planetColour, heart, face) };
                };
                const groundDrawn = (0, terrain_1.terrainDraw)(state.terrain, world, pixels, w, h, {
                    crispStep: state.gov.ground,
                    cx: terraHere ? w / 2 : s.sx[n],
                    cy: terraHere ? h / 2 : s.sy[n],
                    r: terraHere ? h / 2 : r,
                    away,
                    ...(terraHere && terrainNow !== null ? { camera: terrainNow.basis, fovHalf: Math.atan(h / 2 / focal), sunDisc: sunDiscOf(visiting, drawn) } : {}),
                    lx: s.lx[n],
                    ly: s.ly[n],
                    lz: s.lz[n],
                    spin: spun,
                    tilt: s.tilt[n],
                    frame,
                    colour: planetColour(system.planets[(s.which[n] - 1) % 16].tone, s.system[n], system.planets[(s.which[n] - 1) % 16].a),
                    ...(terraHere && terrainNow !== null ? nightsOf(terrainNow.face) : {}),
                    sun: (0, looking_1.landSun)(palette, state.sb.how[s.system[n]] === powers_1.DWARF ? white : sunColour((0, sun_now_1.heatSeen)(state, s.system[n], system.heat), (system.heat * 7.3) % 1, s.system[n])),
                    // SECOND SUNS: its other sun's light on its land and in its air, and from the ground every other sun of its system in its sky.
                    ...(second === undefined
                        ? {}
                        : { second: { x: second.x, y: second.y, z: second.z, lit1: second.lit1, lit2: second.lit2, ink: (0, looking_1.landSun)(palette, second.ink), ...heatsHere(n, system.heat), ...(terraHere && terrainNow !== null ? { discs: (0, draw_lists_1.othersSeen)(system, s.system[n], (0, universe_1.placeOnOrbit)(system.planets[(s.which[n] - 1) % 16], (0, state_1.simTime)(state), HERE), (0, state_1.simTime)(state), terrainNow.face, drawn, (heat) => (0, looking_1.landSun)(palette, sunColour((0, sun_now_1.heatSeen)(state, s.system[n], heat, 0.7), (heat * 7.3) % 1, s.system[n]))), suns: (0, draw_lists_1.othersThere)(system, HERE, (0, state_1.simTime)(state), terrainNow.face, (heat) => (0, looking_1.landSun)(palette, sunColour((0, sun_now_1.heatSeen)(state, s.system[n], heat, 0.7), (heat * 7.3) % 1, s.system[n]))) } : {}) } }),
                    airHeight: s.air[n],
                    lived: state.age,
                    palette: (0, looking_1.landPalette)(palette),
                    inks: (0, looking_1.groundInks)(palette),
                    clock: state.clock,
                    airClock: (0, state_1.airClock)(state),
                    manmade: values.manmade === true,
                    weather: climate === null ? null : { cloud: climate.cloud, storm: climate.storm, rows: climate_1.LAT, cols: climate_1.LON, sunAt: climate.sunAt },
                });
                if (groundDrawn.near)
                    groundNear = true;
                groundMs = (groundMs < 0 ? 0 : groundMs) + (grand_1.CARE.now() - groundFrom);
            }
            else if (close && low !== null && groundPart === 1)
                drawDeck(1);
            else if (close) {
                (0, closeup_1.bandedDisc)(pixels, w, h, s.sx[n], s.sy[n], r, s.lx[n], s.ly[n], s.lz[n], s.colour[n], s.night[n], s.bands[n], s.tilt[n], spun, s.which[n], pale, s.air[n], s.cap[n], frame, second, veil);
                if (ground_1.GROUND.on) {
                    // NIGHT TEXTURE (R1202-08): its patches or bands, very dim, on its night side, close up only (the planet visited: the
                    // open sky as before), and not where the ground covers it all.
                    // THE 7a SWEEP, B5: the ground first, so it still finds bandedDisc's night cells (texture first, they were recoloured
                    // and the ground drew them as lit day: a flash of day on the night side through every ripple); the texture then
                    // takes only the night cells the ground has not reached.
                    if (groundPart > 0 && low === null)
                        (0, ground_1.groundView)(pixels, w, h, s.sx[n], s.sy[n], r, groundPart, { colour: s.colour[n], night: s.night[n], which: s.which[n], spin: spun, lx: s.lx[n], ly: s.ly[n], air: s.air[n], day: (0, air_1.dayOf)(s.lz[n]), manmade: values.manmade === true, clock: state.clock, white: pale });
                    if (mine && groundPart < 1)
                        (0, ground_1.nightTexture)(pixels, w, h, s.sx[n], s.sy[n], r, s.colour[n], s.night[n], s.bands[n], s.tilt[n], spun, s.which[n], pale, veil);
                }
                // Its weather: the visited system's own climate once it has caught up with the clock, else the conditions rule alone.
                const weather = climate_1.WEATHER.on && s.system[n] >= 0 ? skyWeather(state, s.system[n], (s.which[n] - 1) % 16, true) : null;
                if (weather !== null)
                    (0, closeup_1.cloudDisc)(pixels, w, h, s.sx[n], s.sy[n], r, s.lx[n], s.ly[n], s.lz[n], s.colour[n], s.night[n], pale, s.bands[n] > 0 ? s.tilt[n] : 0, s.cap[n], weather.cloud, weather.storm, climate_1.LAT, climate_1.LON, weather.sunAt, frame, second, veil);
                if (veil !== null)
                    (0, veil_1.fill)(veil, pixels, w);
                // (Gone through on a stamp on the way there, so the first cloudy picture is as quick as the next: `inside.ts` PRACTICE.)
                const stamp = inside_1.INSIDE.on && deck === giants_1.GAS_DECK && state.features.omega ? (0, inside_1.stampDisc)() : null;
                if (stamp !== null) {
                    (0, closeup_1.bandedDisc)(stamp.pixels, stamp.w, stamp.h, 64, 90, 88, s.lx[n], s.ly[n], s.lz[n], s.colour[n], s.night[n], s.bands[n], s.tilt[n], spun, s.which[n], pale, s.air[n], s.cap[n], frame, second, stamp.veil);
                    if (mine && groundPart < 1)
                        (0, ground_1.nightTexture)(stamp.pixels, stamp.w, stamp.h, 64, 90, 88, s.colour[n], s.night[n], s.bands[n], s.tilt[n], spun, s.which[n], pale, stamp.veil);
                    if (weather !== null)
                        (0, closeup_1.cloudDisc)(stamp.pixels, stamp.w, stamp.h, 64, 90, 88, s.lx[n], s.ly[n], s.lz[n], s.colour[n], s.night[n], pale, s.bands[n] > 0 ? s.tilt[n] : 0, s.cap[n], weather.cloud, weather.storm, climate_1.LAT, climate_1.LON, weather.sunAt, frame, second, stamp.veil);
                    (0, veil_1.fill)(stamp.veil, stamp.pixels, stamp.w);
                }
                if (groundPart > 0)
                    drawDeck(groundPart);
            }
            else
                (0, draw_marks_1.litDisc)(pixels, w, h, s.sx[n], s.sy[n], r, s.lx[n], s.ly[n], s.lz[n], s.colour[n], s.night[n], second);
            // THE BLOOM: its sun's colour along its lit edge (the terrain's own planets have their light from their sun already).
            if (blooming && world === null && r >= 3 && s.system[n] >= 0)
                (0, suns_1.sunEdge)(pixels, w, h, s.sx[n], s.sy[n], r, s.lx[n], s.ly[n], s.lz[n], sunColour((0, sun_now_1.heatSeen)(state, s.system[n], state.systems[s.system[n]].heat), (state.systems[s.system[n]].heat * 7.3) % 1, s.system[n]));
            // (And its other sun's along the edge that one lights; not on ground the terrain draws, which that sun does not light yet.)
            if (blooming && close && world === null && r >= 3 && second !== undefined)
                (0, suns_1.sunEdge)(pixels, w, h, s.sx[n], s.sy[n], r, second.x, second.y, second.z, (0, engine_1.mix)(black, second.ink, second.lit2));
            if (ringDots)
                drawRing(pixels, state, n, ring, size, false, close);
        };
        const part = entry === null ? 1 : (0, zoomfx_1.rippleOf)(entry, state.clock);
        // (A WORLD FROM AFAR: nothing changes on the way to such a world, so no ripple with its pale front runs over it.)
        if (terraHere || afar)
            drawPlanet(true);
        else if (way_1.GAS_WAY.on && part < 1 && entry !== null && entry.from >= 1 && level >= 1 && own && s.bands[n] > 0)
            drawPlanet(true); // (No seam runs over a world whose look hasn't changed.)
        else if (part < 1 && entry !== null)
            (0, zoomfx_1.rippleDraw)(pixels, w, h, s.sx[n], s.sy[n], r * (ring >= 0 ? 2.3 : 1.15) + 3, part, (entry.from >= 1) === (level >= 1) ? null : () => drawPlanet(entry.from >= 1), () => drawPlanet(level >= 1));
        else
            drawPlanet(level >= 1);
        // INSIDE A STORM (OMEGA's, `inside.ts`): seen through the storms, from low down; over the ground here, over a giant after its air.
        const inside = () => {
            if (gassy || !inside_1.INSIDE.on || !state.features.omega || !mine || frame === undefined || (level < 1 && !terraHere))
                return;
            const planet = (s.which[n] - 1) % 16;
            const grid = climate_1.WEATHER.on ? state.weather.grids.get(state.storms.key) : undefined;
            if (grid === undefined || state.storms.key !== s.system[n] * 16 + planet)
                return;
            const world = deck === giants_1.GAS_DECK ? null : (0, terrain_1.terrainWorld)(state.terrain, state.systems, s.system[n], planet);
            const camera = terraHere && terrainNow !== null ? terrainNow.basis : null;
            const felt = (0, inside_1.drawInside)(state.storms, grid, pixels, w, h, {
                cx: s.sx[n], cy: s.sy[n], r, cap: s.cap[n], frame, lx: s.lx[n], ly: s.ly[n], lz: s.lz[n], globe: world !== null, camera, fovHalf: Math.atan(h / 2 / focal), aim: state.aim, solids,
                kind: deck === giants_1.GAS_DECK ? 'gas' : world?.kind ?? 'rocky', colour: s.colour[n], white: pale,
                rays: low !== null && deck === giants_1.GAS_DECK && followedAway < air_1.AIR_FROM * 1.02 ? (0, giants_1.deckRays)(w, h, s.sx[n], s.sy[n], r, low) : null,
                ...(camera !== null && world !== null ? (0, inside_1.groundSeen)(state.terrain, world.key, state.clock, camera, frame) : { ground: null, height: null }),
                away: followedAway, clock: (0, state_1.airClock)(state), real: state.clock, still,
            });
            Object.assign(feltNow, { is: felt, of: state, at: state.clock });
        };
        feltNow.is = null;
        const overAir = !terraHere && s.kind[n] === 1 && (0, air_1.descentOf)(followedAway) > 0;
        if (!overAir)
            inside();
        // STORMS (OMEGA's): their rings, over the planet (and the cloud you are in) and under whatever is nearer.
        const rings = () => {
            if (state.features.omega && mine && frame !== undefined && (level >= 1 || terraHere)) {
                const globe = (state.features.terrain || terrain_1.TERRAIN.on) && s.bands[n] === 0 && (0, terrain_1.terrainWorld)(state.terrain, state.systems, s.system[n], (s.which[n] - 1) % 16) !== null;
                (0, storms_1.stormRings)(state.storms, state.weather, pixels, w, h, white, {
                    cx: s.sx[n], cy: s.sy[n], r, cap: s.cap[n], frame, lx: s.lx[n], ly: s.ly[n], lz: s.lz[n], globe,
                    camera: terraHere && terrainNow !== null ? terrainNow.basis : null, fovHalf: Math.atan(h / 2 / focal), aim: state.aim, solids,
                });
            }
        };
        if (gassy ? followedAway > 1.03 : !inside_1.INSIDE.on || !overAir)
            rings();
        if (gassy && overAir)
            hearAir(f, n);
        if (terrainNow !== null && s.kind[n] === 1 && s.system[n] === visiting && r >= 0.25 && r < 3)
            neighbourStar(pixels, w, h, s.sx[n], s.sy[n], r, (0, engine_1.mix)(s.colour[n], white, 0.35), white);
        // INTO THE AIR (DESCENT push 4): under SKYLINE, the sky over the followed planet's horizon fills with its air (over what
        // is farther, drawn already; under what is nearer, drawn after). Its bands are a rung, picked by where the zoom is going,
        // so a new band ripples in from the horizon.
        if (air_1.AIR.on && mine && s.kind[n] === 1 && s.air[n] > 0 && !terraHere && !gassy) {
            const d = (0, air_1.descentOf)(followedAway);
            if (d > 0) {
                const going = (0, air_1.descentOf)(1 + (followedAway - 1) / ah);
                const sky = (0, zoomfx_1.rungOf)(state.rungs, -1 - s.which[n], state.clock, still, (was) => air_1.AIR_RUNGS.reduce((count, edge, i) => ((0, zoomfx_1.over)(was < 0 ? null : was > i, going, edge) ? i + 1 : count), 0));
                const drawSky = () => (0, air_1.airSky)(pixels, w, h, s.sx[n], s.sy[n], r, d, sky.rung, s.colour[n], s.air[n], day, black, pale);
                const skyPart = (0, zoomfx_1.rippleOf)(sky, state.clock);
                if (skyPart < 1)
                    (0, zoomfx_1.rippleDraw)(pixels, w, h, s.sx[n], s.sy[n], r + h * 2, skyPart, null, drawSky);
                else
                    drawSky();
                // THE SKY (DESCENT push 6): lightning in its storms, meteors, and with MAN-MADE on glints, contrails and missile
                // trails, over the sky bands. The storms and the wind are its own climate's.
                if (sky_1.SKY.on) {
                    const planet = (s.which[n] - 1) % 16;
                    const climate = climate_1.WEATHER.on && s.system[n] >= 0 ? skyWeather(state, s.system[n], planet) : null;
                    const ground = climate === null ? null : { lx: s.lx[n], ly: s.ly[n], lz: s.lz[n], tilt: s.bands[n] > 0 ? s.tilt[n] : 0, grid: airWeather(state, climate, inside_1.INSIDE.on && deck === giants_1.GAS_DECK) };
                    (0, sky_1.skyLights)(pixels, w, h, s.sx[n], s.sy[n], r, d, s.air[n], day, (0, state_1.airClock)(state), Math.max(0, s.system[n]) * 16 + planet + 1, values.manmade === true, ground, white, state.features.skySound ? state.heard : undefined);
                    if (state.features.skySound && !(inside_1.INSIDE.on && overAir))
                        (0, hear_1.takeHeard)(state);
                }
            }
        }
        if (inside_1.INSIDE.on && overAir && !gassy) {
            inside();
            rings();
            if (state.features.skySound && state.features.omega && air_1.AIR.on && sky_1.SKY.on && s.air[n] > 0 && mine) {
                hearInside(state);
                (0, hear_1.takeHeard)(state);
            }
        }
        // A ringed giant's ring across the sky, over its air (or the day would hide it).
        if (low !== null && ring >= 0 && groundPart > 0 && !gassy)
            (0, giants_1.ringNear)(pixels, w, h, s.sx[n], s.sy[n], r, groundPart, low);
        // SKY SOUND under TERRAIN's camera (OMEGA's `features.skySound` only): down in the air the terrain view is the sky, so
        // nothing of the air sky is drawn over it, but its wind, storm and lightning are heard as they would be, as far down as
        // the terrain camera is.
        if (terraHere)
            hearAir(f, n);
    }
    // Holes with nothing in front of them: bent over everything drawn (not the sparks, flashes and dust close by).
    for (; lensNext < draw_lists_1.lensOrder.length; lensNext += 1) {
        const k = draw_lists_1.lensOrder[lensNext];
        dotsTo(draw_lists_1.lensDepth[k]);
        bendAt(k);
    }
    if (sun_now_1.SUNS_LIVE.on)
        (0, draw_ends_1.sparksTo)(-Infinity, pixels, w, h, camera, f.farGround, still);
    dotsTo(-Infinity);
    glintsTo(-Infinity);
    handedTo(-Infinity);
    for (let k = 0; k < draw_lists_1.backAt.length; k += 1)
        if (pixels[draw_lists_1.backAt[k]] === 0)
            pixels[draw_lists_1.backAt[k]] = draw_lists_1.backCol[k];
    return { camera, groundNear, groundMs };
}
