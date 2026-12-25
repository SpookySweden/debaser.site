"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.totalLight = exports.DIM_COST = void 0;
exports.sunsOf = sunsOf;
exports.lightsAt = lightsAt;
exports.litValue = litValue;
exports.sparkCells = sparkCells;
const universe_1 = require("../starfieldplus/universe");
const beacons_1 = require("../starfieldplus/beacons");
const variety_1 = require("./variety");
/** How much a sun's side-lit part is cut back for being dimmer than the brightest there (0 for the brightest). */
exports.DIM_COST = 0.6;
/** Never nearer than this to a sun, units (a world on a sun's centre has no direction; it is taken the way up). */
const MOST_NEAR = 1e-9;
/** Every sun of the system at `time`: the first at the origin, the companions on their own rails round it. */
function sunsOf(system, time) {
    const first = { x: 0, y: 0, z: 0, radius: system.radius, heat: system.heat, light: (0, beacons_1.lightOfSun)(system.radius, (0, variety_1.kelvinOf)(system.heat)) };
    const suns = [first];
    const companions = system.companions;
    if (companions === undefined)
        return suns;
    const at = { x: 0, y: 0, z: 0 };
    for (const c of companions) {
        (0, universe_1.placeOnOrbit)(c.orbit, time, at);
        suns.push({ x: at.x, y: at.y, z: at.z, radius: c.radius, heat: c.heat, light: (0, beacons_1.lightOfSun)(c.radius, (0, variety_1.kelvinOf)(c.heat)) });
    }
    return suns;
}
/** Each sun's light on the place `at` (units from the system's first sun): direction, true size in the sky, share. */
function lightsAt(suns, at) {
    const out = [];
    let total = 0;
    let most = 0;
    for (const s of suns) {
        const vx = s.x - at.x;
        const vy = s.y - at.y;
        const vz = s.z - at.z;
        const d = Math.hypot(vx, vy, vz);
        const near = d < MOST_NEAR;
        const irradiance = s.light / Math.max(d * d, MOST_NEAR);
        total += irradiance;
        if (irradiance > most)
            most = irradiance;
        out.push({
            dx: near ? 0 : vx / d,
            dy: near ? 1 : vy / d,
            dz: near ? 0 : vz / d,
            dist: d,
            angular: near ? Math.PI / 2 : Math.asin(Math.min(1, s.radius / d)),
            heat: s.heat,
            irradiance,
            share: 0,
            rel: 0,
        });
    }
    for (const l of out) {
        l.share = total > 0 ? l.irradiance / total : 1 / out.length;
        l.rel = most > 0 ? l.irradiance / most : 1;
    }
    return out;
}
/** The light all the suns give the place, in the first sun's light at distance 1 (suns add). */
const totalLight = (lights) => lights.reduce((sum, l) => sum + l.irradiance, 0);
exports.totalLight = totalLight;
/**
 * The lit-side number of a pixel of a world whose surface faces `(nx, ny, nz)` (the camera's frame, as the sun's direction is):
 * each sun's `n . l`, less the cut for being dimmer than the brightest there, the most of them. The caller's thresholds (a lit
 * side over 0.12, the dither under) stay as they are. One sun: its `n . l`, to the bit.
 */
function litValue(lights, nx, ny, nz) {
    let best = -Infinity;
    for (let i = 0; i < lights.length; i += 1) {
        const l = lights[i];
        const v = nx * l.dx + ny * l.dy + nz * l.dz - (1 - l.rel) * exports.DIM_COST;
        if (v > best)
            best = v;
    }
    return best;
}
/**
 * The far SPARK of a system: one cell for each sun, in that sun's own heat (so a pair is two cells of two colours). The first
 * sun's cell is the system's own (0, 0). A companion's cell is where its place from the first sun falls on the screen
 * (`right`, `up`: the camera's axes; `cellsPerUnit` the scale), rounded to a whole cell; where that is on a cell already used (a
 * pair too close to tell apart from afar) it steps to the next cell along the way it lies, so two suns are never one cell.
 */
function sparkCells(suns, cellsPerUnit, right, up) {
    const cells = [];
    const most = suns.reduce((m, s) => Math.max(m, s.light), 0);
    const used = new Set();
    suns.forEach((s, i) => {
        const ex = (s.x * right.x + s.y * right.y + s.z * right.z) * cellsPerUnit;
        const ey = (s.x * up.x + s.y * up.y + s.z * up.z) * cellsPerUnit;
        let dx = i === 0 ? 0 : Math.round(ex);
        let dy = i === 0 ? 0 : Math.round(ey);
        if (i > 0) {
            // The way it lies, for a step: along the longer of its two offsets, a whole cell, or to the right if it is on the first.
            const stepX = Math.abs(ex) >= Math.abs(ey);
            const sign = (stepX ? ex : ey) < 0 ? -1 : 1;
            for (let tries = 0; used.has(`${dx},${dy}`) && tries < 8; tries += 1) {
                if (stepX)
                    dx += sign;
                else
                    dy += sign;
            }
        }
        used.add(`${dx},${dy}`);
        cells.push({ dx, dy, heat: s.heat, light: most > 0 ? 0.4 + 0.6 * (s.light / most) : 1 });
    });
    return cells;
}
