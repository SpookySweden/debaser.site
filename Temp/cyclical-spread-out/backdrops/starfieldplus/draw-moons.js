"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.drawRails = drawRails;
exports.drawMoons = drawMoons;
/* OMEGA's picture, 5c, THE MOONS of one world, their rails and their halo. (Cut from `sim.ts`, 2026-12-22; which file for what: docs/omega-files.md.) */
const engine_1 = require("../engine");
const looking_1 = require("../seeing/looking");
const layers_1 = require("./layers");
const stages_1 = require("./stages");
const beacons_1 = require("./beacons");
const universe_1 = require("./universe");
const draw_lists_1 = require("./draw-lists");
const draw_marks_1 = require("./draw-marks");
const draw_orbits_1 = require("./draw-orbits");
const state_1 = require("./state");
const step_visit_1 = require("./step-visit");
const whereabouts_1 = require("./whereabouts");
const on_page_1 = require("./on-page");
/** The rails round one world, and its moons as cells while it is too small for them. */
function drawRails({ state, values, pixels, w, h, camera, black, planetColour, white, size, readable, focal, farGround, moons, visiting, airy, k, system, bx, by, bz, bentX, bentY, fade, p, planet, px, py, pz, rad, col, }) {
    const out = state.features.omega ? (0, whereabouts_1.moonsOut)(planet, size) : 0;
    const moonScale = (0, whereabouts_1.moonsIn)(state) === 1 ? 1 : (0, whereabouts_1.moonGearOf)(state, k, planet, system, false); // (G3 and SECTION 24: the moons' rails and halo are drawn that many times as far out as the gear has them now: x1 as shipped)
    if (layers_1.LAYERS.on && k === visiting) {
        // THE ORBIT LAYERS (DESCENT push 3): the moons' rails (the sky's, and the ringed giant's data-only ones), and with
        // MAN-MADE on the satellites' and stations', each a faint dotted ring; a satellite or a station a light on its ring.
        if (moons) {
            for (const moon of planet.moons) {
                if (moon.lost === true)
                    continue;
                if (readable) {
                    draw_orbits_1.onRing.m = moon.m0 + moon.n * (out > 0 ? (0, state_1.simTime)(state) * (0, whereabouts_1.slowed)(moon, out) : (0, state_1.simTime)(state));
                    draw_orbits_1.onRing.e = moon.e;
                    draw_orbits_1.onRing.ink = planetColour(moon.tone * 0.3 + 0.55, k, planet.a);
                    draw_orbits_1.onRing.light = Math.min(1, fade) * airy * Math.min(1, Math.max(0, ((moon.a + out) * moonScale * focal) / draw_lists_1.where.depth - 3) / stages_1.ORBIT_FADE);
                    draw_orbits_1.onRing.disc = (moon.radius * size * focal) / draw_lists_1.where.depth;
                }
                (0, draw_orbits_1.layerRing)(pixels, camera, w, h, moon, (1 + out / moon.a) * moonScale, px, py, pz, draw_lists_1.where.depth, focal, col, layers_1.RING_LIGHT.moons * fade * airy, black, readable);
            }
            draw_orbits_1.onRing.light = 0; // (A ringed giant's rails with no moon drawn on them leave no wake.)
            for (const rail of (0, layers_1.dataMoonsOf)(state.systems, k, p))
                (0, draw_orbits_1.layerRing)(pixels, camera, w, h, rail, (1 + out / rail.a) * moonScale, px, py, pz, draw_lists_1.where.depth, focal, col, layers_1.RING_LIGHT.moons * fade * airy, black, readable);
        }
        if (values.manmade === true) {
            const scale = planet.radius * size;
            for (const rail of (0, layers_1.railsOf)(state.systems, k, p)) {
                (0, draw_orbits_1.layerRing)(pixels, camera, w, h, rail, scale, px, py, pz, draw_lists_1.where.depth, focal, col, layers_1.RING_LIGHT[rail.layer] * fade * airy, black);
                const shown = Math.min(1, Math.max(0, ((rail.a * scale * focal) / draw_lists_1.where.depth - 3) / stages_1.ORBIT_FADE));
                if (shown <= 0.02)
                    continue;
                (0, universe_1.placeOnOrbit)(rail, (0, state_1.simTime)(state), draw_lists_1.layerAt);
                (0, universe_1.project)(camera, px + draw_lists_1.layerAt.x * scale, py + draw_lists_1.layerAt.y * scale, pz + draw_lists_1.layerAt.z * scale, w, h, draw_lists_1.layerWhere);
                const gx = Math.floor(draw_lists_1.layerWhere.sx), gy = Math.floor(draw_lists_1.layerWhere.sy);
                if (draw_lists_1.layerWhere.depth < universe_1.NEAR_PLANE || gx < 0 || gx >= w || gy < 0 || gy >= h)
                    continue;
                // B9: behind the followed planet's sphere, not seen.
                if ((0, draw_lists_1.hiddenByFollowed)(camera, px + draw_lists_1.layerAt.x * scale, py + draw_lists_1.layerAt.y * scale, pz + draw_lists_1.layerAt.z * scale))
                    continue;
                draw_lists_1.glintAt.push(gy * w + gx);
                draw_lists_1.glintCol.push((0, on_page_1.overPage)(black, white, layers_1.GLINT_LIGHT[rail.layer] * shown * fade));
                draw_lists_1.glintDepth.push(draw_lists_1.layerWhere.depth);
                draw_lists_1.glintOver.push(-1);
            }
        }
    }
    if (beacons_1.BEACONS.on && moons && rad < 0.6 && state.features.omega && planet.moons.length > 0) {
        // SCALE STRETCH L1, the MOON HALO (OMEGA): too small for its moons to be drawn, a world shows them as cells round it, at
        // least a cell out, coming in as their rounds open on the screen (as a system's HALO does round its sun).
        const shown = (0, beacons_1.moonHaloWeight)(((planet.moons[planet.moons.length - 1].a + out) * moonScale * focal) / draw_lists_1.where.depth, k * 16 + p + 1);
        if (shown > 0.02) {
            for (const moon of planet.moons) {
                if (moon.lost === true)
                    continue;
                (0, universe_1.placeOnOrbit)(moon, out > 0 ? (0, state_1.simTime)(state) * (0, whereabouts_1.slowed)(moon, out) : (0, state_1.simTime)(state), draw_lists_1.moonAt);
                if (out > 0)
                    for (const way of ['x', 'y', 'z'])
                        draw_lists_1.moonAt[way] *= 1 + out / moon.a;
                const mh = (0, whereabouts_1.stretched)(state, system, planet, bx, by, bz, draw_lists_1.at, draw_lists_1.moonAt, step_visit_1.drawnAt);
                (0, universe_1.project)(camera, mh.x, mh.y, mh.z, w, h, draw_lists_1.haloAt);
                if (draw_lists_1.haloAt.depth < universe_1.NEAR_PLANE)
                    continue;
                if (draw_lists_1.moonPick.n < draw_lists_1.MOON_PICKS) {
                    const at6 = draw_lists_1.moonPick.n * 6;
                    [draw_lists_1.moonPick.at[at6], draw_lists_1.moonPick.at[at6 + 1], draw_lists_1.moonPick.at[at6 + 2], draw_lists_1.moonPick.at[at6 + 3], draw_lists_1.moonPick.at[at6 + 4], draw_lists_1.moonPick.at[at6 + 5]] = [k, p, planet.moons.indexOf(moon), draw_lists_1.haloAt.sx + bentX, draw_lists_1.haloAt.sy + bentY, Math.hypot(mh.x - px, mh.y - py, mh.z - pz)];
                    draw_lists_1.moonPick.n += 1;
                }
                let dx = draw_lists_1.haloAt.sx + bentX - draw_lists_1.where.sx, dy = draw_lists_1.haloAt.sy + bentY - draw_lists_1.where.sy;
                const gap = Math.hypot(dx, dy);
                if (gap < 1e-6)
                    continue;
                if (gap < 1)
                    [dx, dy] = [dx / gap, dy / gap];
                const [mhx, mhy] = [Math.round(draw_lists_1.where.sx - 0.5 + dx), Math.round(draw_lists_1.where.sy - 0.5 + dy)];
                let moonCell = (0, engine_1.mix)(farGround, planetColour(moon.tone * 0.3 + 0.55, k, planet.a), stages_1.HALO_LIGHT * fade * shown);
                if (readable && mhx >= 0 && mhx < w && mhy >= 0 && mhy < h) {
                    // (RT2 rule 3: a cell of its own over whatever brighter gas lies there, laid on as its round opens, so nothing switches.)
                    const under = pixels[mhy * w + mhx];
                    moonCell = (0, engine_1.mix)(under === 0 ? farGround : under, moonCell, Math.min(1, shown * 1.5) * Math.min(1, fade));
                    pixels[mhy * w + mhx] = 0;
                    draw_orbits_1.heldCells.is[mhy * w + mhx] = draw_orbits_1.heldNo.is; // (its sisters' near rails go round it, not over it)
                }
                (0, stages_1.farCell)(draw_lists_1.farCells, pixels, w, h, mhx, mhy, moonCell);
            }
        }
    }
    return { out };
}
/** Where a moon is, from its system's first sun. */
const MOON_FROM = { x: 0, y: 0, z: 0 };
/** One world's moons, put in the list of bodies. */
function drawMoons({ state, w, h, camera, black, planetColour, size, focal, drawn, blooming, k, system, bx, by, bz, bentX, bentY, sunCol, fade, pair, p, planet, px, py, pz, out, }) {
    const s = draw_lists_1.scratch;
    let moonNo = -1;
    for (const moon of planet.moons) {
        moonNo += 1;
        if (moon.lost === true)
            continue;
        if (drawn >= state_1.MOST_DRAWN)
            break;
        // (Farther out it goes round slower, as far things do: at its own rail's pace it would cross the sky several times as fast.)
        (0, universe_1.placeOnOrbit)(moon, out > 0 ? (0, state_1.simTime)(state) * (0, whereabouts_1.slowed)(moon, out) : (0, state_1.simTime)(state), draw_lists_1.moonAt);
        if (out > 0)
            for (const way of ['x', 'y', 'z'])
                draw_lists_1.moonAt[way] *= 1 + out / moon.a;
        const mp = (0, whereabouts_1.stretched)(state, system, planet, bx, by, bz, draw_lists_1.at, draw_lists_1.moonAt, step_visit_1.drawnAt);
        (0, universe_1.project)(camera, mp.x, mp.y, mp.z, w, h, draw_lists_1.where);
        if (draw_lists_1.where.depth < universe_1.NEAR_PLANE)
            continue;
        if (draw_lists_1.moonPick.n < draw_lists_1.MOON_PICKS) {
            const at6 = draw_lists_1.moonPick.n * 6;
            [draw_lists_1.moonPick.at[at6], draw_lists_1.moonPick.at[at6 + 1], draw_lists_1.moonPick.at[at6 + 2], draw_lists_1.moonPick.at[at6 + 3], draw_lists_1.moonPick.at[at6 + 4], draw_lists_1.moonPick.at[at6 + 5]] = [k, p, moonNo, draw_lists_1.where.sx + bentX, draw_lists_1.where.sy + bentY, Math.hypot(mp.x - px, mp.y - py, mp.z - pz)];
            draw_lists_1.moonPick.n += 1;
        }
        draw_lists_1.where.sx += bentX;
        draw_lists_1.where.sy += bentY;
        const mcol = planetColour(moon.tone * 0.3 + 0.55, k, planet.a);
        const mx = -(draw_lists_1.at.x + draw_lists_1.moonAt.x), my = -(draw_lists_1.at.y + draw_lists_1.moonAt.y), mz = -(draw_lists_1.at.z + draw_lists_1.moonAt.z);
        const ml = Math.hypot(mx, my, mz) || 1;
        s.kind[drawn] = 2;
        s.sx[drawn] = draw_lists_1.where.sx;
        s.sy[drawn] = draw_lists_1.where.sy;
        // B9: a moon whose middle is behind the followed planet's sphere goes down before it (the planet covers what it hides).
        s.depth[drawn] = (0, draw_lists_1.depthBehind)(camera, px + draw_lists_1.moonAt.x, py + draw_lists_1.moonAt.y, pz + draw_lists_1.moonAt.z, draw_lists_1.where.depth);
        s.rad[drawn] = (moon.radius * size * focal) / draw_lists_1.where.depth;
        s.colour[drawn] = (0, on_page_1.overPage)(black, blooming ? (0, engine_1.mix)(mcol, sunCol, draw_lists_1.SUN_TINT) : mcol, 0.85 * fade);
        s.night[drawn] = (0, engine_1.mix)(black, mcol, (0, looking_1.nightShare)(0.18) * fade);
        if (beacons_1.BEACONS.on && state.features.omega && s.rad[drawn] < beacons_1.DISC_FULL * 1.5)
            s.night[drawn] = (0, draw_marks_1.beaconed)(s.night[drawn], s.colour[drawn], s.rad[drawn], (k * 16 + p + 1) * 64 + moonNo);
        s.lx[drawn] = (mx * camera.rx + my * camera.ry + mz * camera.rz) / ml;
        s.ly[drawn] = -(mx * camera.ux + my * camera.uy + mz * camera.uz) / ml;
        s.lz[drawn] = (mx * camera.fx + my * camera.fy + mz * camera.fz) / ml;
        // SECOND SUNS: a moon of a system with two is lit by both, as its planet is.
        if (pair !== null) {
            [MOON_FROM.x, MOON_FROM.y, MOON_FROM.z] = [-mx, -my, -mz];
            (0, draw_lists_1.twoLight)(system, pair, MOON_FROM, (0, state_1.simTime)(state), drawn, camera);
        }
        s.ring[drawn] = -1;
        s.bands[drawn] = 0;
        // (OMEGA draws its face close up: a number of its own, below any planet's, and no air.)
        s.which[drawn] = state.features.omega ? -1 - Math.floor(moon.tone * 65536) : 0;
        s.tilt[drawn] = 0;
        s.air[drawn] = 0;
        s.cap[drawn] = Math.PI / 2;
        s.system[drawn] = k;
        // (Where it stands: its shadow on a gas world's clouds, `gas/live.ts`.)
        [s.wx[drawn], s.wy[drawn], s.wz[drawn]] = [px + draw_lists_1.moonAt.x, py + draw_lists_1.moonAt.y, pz + draw_lists_1.moonAt.z];
        drawn += 1;
    }
    return { drawn };
}
