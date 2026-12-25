"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.drawWorlds = drawWorlds;
/* OMEGA's picture, 5a, THE WORLDS of one open system, put in the list of bodies. (Cut from `sim.ts`, 2026-12-22; which file for what: docs/omega-files.md.) */
const engine_1 = require("../engine");
const turns_1 = require("./turns");
const edits_1 = require("./edits");
const near_ways_1 = require("./near-ways");
const fly_the_land_1 = require("../fly-the-land");
const own_ink_1 = require("./own-ink");
const stages_1 = require("./stages");
const draw_lists_1 = require("./draw-lists");
const beacons_1 = require("./beacons");
const looking_1 = require("../seeing/looking");
const universe_1 = require("./universe");
const stretch_1 = require("./stretch");
const spheres_1 = require("./spheres");
const draw_lists_2 = require("./draw-lists");
const draw_marks_1 = require("./draw-marks");
const draw_moons_1 = require("./draw-moons");
const draw_orbits_1 = require("./draw-orbits");
const framing_1 = require("./framing");
const state_1 = require("./state");
const step_visit_1 = require("./step-visit");
const whereabouts_1 = require("./whereabouts");
const draw_ends_1 = require("./draw-ends");
const bloom_1 = require("./bloom");
const sun_now_1 = require("./sun-now");
const on_page_1 = require("./on-page");
/** One open system's worlds. */
function drawWorlds({ state, values, pixels, w, h, gearG, camera, black, planetColour, planetInk, white, size, readable, orbitsShown, focal, staged, farSys, farGround, most, moons, drawn, bodiesInView, visiting, followedPlanet, terrainNow, airy, gearFrameMoons, followedAway, blooming, k, system, bx, by, bz, depth, bentX, bentY, gearHere, near, sunCol, fade, pair, }) {
    const s = draw_lists_2.scratch;
    const planets = Math.min(most, system.planets.length);
    // SUNS LIVE AND DIE: its sun as it is now: how far out its skin is, how far that has been; and what light a blast near by throws on its worlds.
    const itsSun = (0, sun_now_1.sunHere)(state, k);
    const swallows = itsSun === null ? 0 : (0, draw_ends_1.swallowsTo)(system, itsSun, (0, whereabouts_1.sunIn)(state));
    const skin = itsSun === null || itsSun.size <= 1.5 ? 0 : (0, draw_ends_1.skinOut)(system, itsSun, (0, whereabouts_1.sunIn)(state));
    const glowing = (0, bloom_1.deepOf)(sunCol);
    const flashed = itsSun === null ? 0 : (0, draw_ends_1.blastOn)(state, k);
    for (let p = 0; p < planets; p += 1) {
        const planet = system.planets[p];
        // FATED CRASHES (CYCLICAL OMEGA's F4): a world fallen into its sun is not drawn (nor picked: picks are what is drawn).
        if (planet.gone === true || planet.lost === true)
            continue;
        // (What its skin has reached is swallowed.)
        if (swallows > 0 && planet.a < swallows)
            continue;
        // The orbit, dotted, once it is a few cells across: more dots the bigger it is on the screen.
        (0, draw_orbits_1.drawOrbit)({
            state, pixels, w, h, gearG, camera, black, planetInk, size, readable, orbitsShown, focal, staged, farSys, airy, k, system, bx, by, bz,
            depth, bentX, bentY, gearHere, near, sunCol, fade, p, planet,
        });
        (0, universe_1.placeOnOrbit)(planet, (0, state_1.simTime)(state), draw_lists_2.at);
        const pp = (0, whereabouts_1.stretched)(state, system, planet, bx, by, bz, draw_lists_2.at, whereabouts_1.NO_MOON, step_visit_1.drawnAt);
        const px = pp.x, py = pp.y, pz = pp.z;
        // The planet followed is placed however near it is (SKYLINE brings a small one nearer than NEAR_PLANE).
        const followed = k === visiting && p === followedPlanet;
        // TERRAIN H2: through the terrain camera the planet followed fills the screen whatever its middle does (below the
        // horizon, behind the camera): drawn at the screen's middle, half its height across, as far as its middle is.
        const terra = followed && terrainNow !== null;
        if (followed)
            (0, whereabouts_1.projectNear)(camera, px, py, pz, w, h, draw_lists_2.where);
        else
            (0, universe_1.project)(camera, px, py, pz, w, h, draw_lists_2.where);
        // SECTION 24: this world's moon gear, from how near its moons' true width is to filling the view ("a world with its moons": 0.8 of the half view), a giant's in 6 rolls, the rest's in 9.
        if ((0, whereabouts_1.moonsIn)(state) !== 1 && planet.moons.length > 0) {
            const trueMoons = (0, spheres_1.moonsOf)(planet.radius, (0, whereabouts_1.moonsIn)(state));
            const outer = planet.moons[planet.moons.length - 1];
            // (The same sum `zoomMoons` frames by, the outermost moon's FAR end: so the gear is exactly full where the wheel stops.)
            const reachMoons = draw_lists_2.where.depth > universe_1.NEAR_PLANE ? (((outer.a * (1 + outer.e) + (state.features.omega ? (0, whereabouts_1.moonsOut)(planet, size) : 0)) * trueMoons) * focal) / draw_lists_2.where.depth : Infinity;
            state.moonGear[k * 16 + p] = reachMoons === Infinity ? trueMoons : (0, stretch_1.gearOf)(Math.log(gearFrameMoons / reachMoons) / whereabouts_1.LOG_ROLL, trueMoons, planet.radius > spheres_1.GIANT_RADIUS ? stretch_1.GIANT_MOONS_ROLLS : stretch_1.MOONS_ROLLS);
        }
        if (terra)
            [draw_lists_2.where.sx, draw_lists_2.where.sy, draw_lists_2.where.depth] = [w / 2, h / 2, Math.hypot(px - camera.x, py - camera.y, pz - camera.z)];
        else if ((followed ? draw_lists_2.where.depth <= whereabouts_1.NEAR_LEAST : draw_lists_2.where.depth < universe_1.NEAR_PLANE) || draw_lists_2.where.depth / gearG > farSys || drawn >= state_1.MOST_DRAWN)
            continue;
        if (terra && drawn >= state_1.MOST_DRAWN)
            continue;
        draw_lists_2.where.sx += bentX;
        draw_lists_2.where.sy += bentY;
        let rad = terra ? h / 2 : (planet.radius * size * focal) / draw_lists_2.where.depth;
        // SKYLINE: close up, the true size of a ball seen this near (bigger than its depth says), blended in from LIMB_FROM
        // radii away, so farther out it is drawn as it always was.
        const away = followed ? Math.hypot(px - camera.x, py - camera.y, pz - camera.z) / (planet.radius * size) : Infinity;
        if (away < framing_1.LIMB_FROM && !terra)
            rad += (focal / Math.sqrt(Math.max(1e-4, away * away - 1)) - rad) * Math.min(1, framing_1.LIMB_FROM - away);
        if (followed)
            followedAway = away;
        if (draw_lists_2.where.sx < -rad * 3 || draw_lists_2.where.sx > w + rad * 3 || draw_lists_2.where.sy < -rad * 3 || draw_lists_2.where.sy > h + rad * 3)
            continue;
        if (near && draw_lists_2.where.sx >= 0 && draw_lists_2.where.sx < w && draw_lists_2.where.sy >= 0 && draw_lists_2.where.sy < h)
            bodiesInView += 1;
        if (k === visiting && p < state_1.MOST_PICKED) {
            state.pickX[p] = draw_lists_2.where.sx;
            state.pickY[p] = draw_lists_2.where.sy;
            state.pickR[p] = rad;
        }
        // Toward its sun, in the camera's frame.
        const tx = -draw_lists_2.at.x, ty = -draw_lists_2.at.y, tz = -draw_lists_2.at.z;
        const length = Math.hypot(tx, ty, tz) || 1;
        // THE BLOOM: what its sun shines on takes a little of the sun's own colour (never its night).
        const hue = planetInk(k, p);
        const plain = blooming ? (0, engine_1.mix)(hue, sunCol, (draw_lists_2.SUN_TINT + (itsSun === null ? 0 : 0.35 * itsSun.red)) * ((0, near_ways_1.nearly)('colour') || fly_the_land_1.LAND.hand !== null ? 1 - (0, own_ink_1.ownPart)(state, k, p) : 1)) : hue; // (a red sun lights nothing blue)
        const hot = skin > 0 ? (0, draw_ends_1.scorched)(skin, planet.a) : 0;
        const col = hot > 0 ? (0, engine_1.mix)(plain, glowing, 0.8 * hot) : plain;
        s.kind[drawn] = 1;
        s.sx[drawn] = draw_lists_2.where.sx;
        s.sy[drawn] = draw_lists_2.where.sy;
        // B9: so does another planet whose middle is behind it.
        s.depth[drawn] = followed ? draw_lists_2.where.depth : (0, draw_lists_2.depthBehind)(camera, px, py, pz, draw_lists_2.where.depth);
        s.rad[drawn] = rad;
        s.colour[drawn] = fade < 1 ? (0, on_page_1.overPage)(black, col, fade) : col;
        s.night[drawn] = (0, engine_1.mix)(black, hue, (0, looking_1.nightShare)(0.22) * fade);
        if (hot > 0)
            s.night[drawn] = (0, engine_1.mix)(s.night[drawn], glowing, 0.6 * hot);
        // (A blast in the next system makes a day of its night.)
        if (flashed > 0)
            s.night[drawn] = (0, engine_1.mix)(s.night[drawn], (0, engine_1.mix)(hue, white, 0.7), 0.65 * flashed);
        // SCALE STRETCH L1, the BEACON (OMEGA): a world too small to draw is one cell in its own ink, never its dim night side and
        // never under BEACON_FLOOR, so it never vanishes when small; it hands over to its disc as it grows (`beacons.ts`).
        if (beacons_1.BEACONS.on && state.features.omega && rad < beacons_1.DISC_FULL * 1.5)
            s.night[drawn] = (0, draw_marks_1.beaconed)(s.night[drawn], s.colour[drawn], rad, k * 16 + p + 1);
        // (NEAR WAYS: in the system one is in, a world too small for a disc is a point of its own colour with a little cross: one finds it, and knows it again.)
        if (k === visiting && near && rad < 1.6 && !terra && state.features.omega && (0, near_ways_1.nearly)('dust')) {
            const gx = Math.floor(draw_lists_2.where.sx), gy = Math.floor(draw_lists_2.where.sy), small = (1.6 - rad) / 1.6;
            const side = (0, engine_1.mix)(black, col, Math.min(1, 0.35 + small)), edge = (0, engine_1.mix)(black, col, 0.55 * small), arm = (0, engine_1.mix)(black, col, 0.4 * small);
            for (const [dx, dy, ink] of [[-1, 0, side], [1, 0, side], [0, -1, side], [0, 1, side], [-1, -1, edge], [1, -1, edge], [-1, 1, edge], [1, 1, edge], [-2, 0, arm], [2, 0, arm], [0, -2, arm], [0, 2, arm]])
                (0, stages_1.farCell)(draw_lists_1.farCells, pixels, w, h, gx + dx, gy + dy, ink);
        }
        if (away < framing_1.LIMB_FROM) {
            // Close up its disc is drawn as if looked at straight on, so its sun is too: in the frame facing the planet, not the
            // camera's (which SKYLINE tips up). A sun just over its edge then lights the air along it.
            // (Through the terrain camera: the frame facing the planet at the hand-over, the one its land is drawn in.)
            if (terra && terrainNow !== null)
                Object.assign(whereabouts_1.face, terrainNow.face);
            else
                (0, whereabouts_1.facingFrame)(camera, px, py, pz);
            s.lx[drawn] = (tx * whereabouts_1.face.rx + ty * whereabouts_1.face.ry + tz * whereabouts_1.face.rz) / length;
            s.ly[drawn] = -(tx * whereabouts_1.face.ux + ty * whereabouts_1.face.uy + tz * whereabouts_1.face.uz) / length;
            s.lz[drawn] = (tx * whereabouts_1.face.fx + ty * whereabouts_1.face.fy + tz * whereabouts_1.face.fz) / length;
            // And only the cap of it nearer than its horizon can be seen (from `away` radii, an angle of acos(1 / away) from the
            // middle of the cap to its edge), blended in like its size.
            s.cap[drawn] = Math.PI / 2 + (Math.acos(1 / Math.max(1, away)) - Math.PI / 2) * Math.min(1, framing_1.LIMB_FROM - away);
        }
        else {
            s.lx[drawn] = (tx * camera.rx + ty * camera.ry + tz * camera.rz) / length;
            s.ly[drawn] = -(tx * camera.ux + ty * camera.uy + tz * camera.uz) / length;
            s.lz[drawn] = (tx * camera.fx + ty * camera.fy + tz * camera.fz) / length;
            s.cap[drawn] = Math.PI / 2;
        }
        // TWO SUNS: a world of a pair is lit by its brightest other sun too (two lit sides, two shadows; `two-suns.ts`).
        if (pair !== null)
            (0, draw_lists_2.twoLight)(system, pair, draw_lists_2.at, (0, state_1.simTime)(state), drawn, away < framing_1.LIMB_FROM ? whereabouts_1.face : camera);
        s.ring[drawn] = planet.ring && rad > 1.2 ? p : -1;
        s.which[drawn] = k * 16 + p + 1;
        s.bands[drawn] = (0, edits_1.isBanded)(planet) ? 3 + Math.floor(((planet.tone * 91.7) % 1) * 5) : 0;
        // TURNS (T1): its own axis and turning (turns.ts), in the frame its light is in; the lean across the screen from it.
        s.spun[drawn] = (0, turns_1.planetFrame)(s.frame, drawn * 9, state.systems, k, p, (0, state_1.worldClock)(state), (0, state_1.simTime)(state), away < framing_1.LIMB_FROM ? whereabouts_1.face : camera, state_1.PLANET_SPIN);
        s.tilt[drawn] = (0, turns_1.rollOf)(s.frame, drawn * 9);
        s.air[drawn] = (0, edits_1.skyAir)(planet);
        s.system[drawn] = k;
        s.wx[drawn] = px;
        s.wy[drawn] = py;
        s.wz[drawn] = pz;
        drawn += 1;
        const { out } = (0, draw_moons_1.drawRails)({
            state, values, pixels, w, h, camera, black, planetColour, white, size, readable, focal, farGround, moons, visiting, airy, k, system,
            bx, by, bz, bentX, bentY, fade, p, planet, px, py, pz, rad, col,
        });
        if (!moons || rad < 0.6)
            continue;
        ({ drawn } = (0, draw_moons_1.drawMoons)({
            state, w, h, camera, black, planetColour, size, focal, drawn, blooming, k, system, bx, by, bz, bentX, bentY, sunCol, fade, pair, p, planet,
            px, py, pz, out,
        }));
    }
    return { drawn, bodiesInView, followedAway };
}
