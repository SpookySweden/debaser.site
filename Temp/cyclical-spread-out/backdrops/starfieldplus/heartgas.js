"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.ready = exports.spinAt = exports.unitOf = exports.HEARTGAS = void 0;
exports.newHeartGas = newHeartGas;
exports.hash01 = hash01;
exports.edgeOf = edgeOf;
exports.stepHeartGas = stepHeartGas;
exports.HEARTGAS = {
    /** At most this many are drawn (they replace, cell for cell, as many of the disc's own streaks: `CARE`'s share sheds both together). */
    most: 24,
    /** It reaches this many gulfs from the heart; inside it, no still cloud is drawn. */
    reach: 3,
    /** The turn of the disc's grains at its inner edge (radians a second) and the radius unit of the disc: `grandRadius` over this is one of the hole's radii. */
    spin: 1.1,
    dark: Math.sqrt(27) / 2,
    darkOf: 5.6,
    discIn: 2.7,
    discOut: 13,
    /**
     * The share of its own speed a streamer also falls inward. The design's Numbers said 0.05, and its proof "at least one a second crosses the
     * disc's edge"; the two cannot both hold (0.05 is one a 14 s with 24 streamers); the coordinator chose the proof (2026-12-12), so 0.8: a plunging
     * orbit, about 1.1 a second.
     */
    inward: 0.8,
    /** A run is this many cells long at three gulfs, this many at the disc's edge. */
    runLeast: 2,
    runMost: 6,
    /** A streamer's height over the disc's plane, as a share of how far out it is, at the most (it settles to the plane as it falls: the disc is thin). */
    height: 0.2,
    /** A place dealt again lies this share of the reach in at the most (so the dealt ones do not fall as one ring). */
    spread: 0.1,
    /** Its light comes and goes at this share of full a second (a whole in `1 / fade` seconds), as a wisp's does. */
    fade: 1 / 1.2,
    /** The heart's stop must be at or under this (milliseconds, at the 95th) for the heart to draw it in at all. */
    waitOver: 25,
};
/** The hole's own radius, in the galaxy's units, from the heart's `r` (`grandRadius(r) / DARK`, `grand.ts`). */
const unitOf = (r) => (exports.HEARTGAS.darkOf * r) / exports.HEARTGAS.dark;
exports.unitOf = unitOf;
function newHeartGas(places) {
    const m = exports.HEARTGAS.most;
    return {
        id: new Int32Array(m).fill(-1),
        rho: new Float32Array(m),
        phi: new Float32Array(m),
        rise: new Float32Array(m),
        cycle: new Uint32Array(m),
        x: new Float32Array(m),
        y: new Float32Array(m),
        z: new Float32Array(m),
        tx: new Float32Array(m),
        ty: new Float32Array(m),
        tz: new Float32Array(m),
        run: new Float32Array(m),
        heat: new Float32Array(m),
        size: new Float32Array(m),
        ink: new Float32Array(m),
        light: new Float32Array(m),
        stillOff: new Uint8Array(Math.max(0, places)),
        drawn: 0,
        fallen: 0,
    };
}
/** A number from 0 to 1 from two whole numbers (no clock, no Math.random: the same on every machine). */
function hash01(a, b) {
    let h = (Math.imul(a | 0, 0x9e3779b1) ^ Math.imul((b | 0) + 0x7f4a7c15, 0x85ebca6b)) >>> 0;
    h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d) >>> 0;
    h = Math.imul(h ^ (h >>> 12), 0x297a2d39) >>> 0;
    return ((h ^ (h >>> 15)) >>> 0) / 4294967296;
}
/** How fast something `rho` out turns (radians a second, positive) round a hole whose radius is `unit`: the disc's own law, 1.1 x (2.7 / r) ^ 1.5 in the hole's radii. */
const spinAt = (rho, unit) => exports.HEARTGAS.spin * Math.pow((exports.HEARTGAS.discIn * unit) / Math.max(1e-6, rho), 1.5);
exports.spinAt = spinAt;
const clamp01 = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);
const smooth = (from, to, v) => {
    const k = clamp01((v - from) / (to - from));
    return k * k * (3 - 2 * k);
};
/** Whether the heart may draw it in: its stop is known and is at or under `waitOver` at the 95th. Unknown (no bench yet) waits. */
const ready = (p95) => typeof p95 === 'number' && Number.isFinite(p95) && p95 <= exports.HEARTGAS.waitOver;
exports.ready = ready;
/** The disc's outer edge in units, kept inside the reach (a heart so big its disc outruns three gulfs still has somewhere to be dealt). */
function edgeOf(r, gulf) {
    return Math.min(exports.HEARTGAS.discOut * (0, exports.unitOf)(r), 0.8 * exports.HEARTGAS.reach * gulf);
}
const HELD = new Set();
const e1 = [0, 0, 0];
const e2 = [0, 0, 0];
/** The plane's two unit axes from its normal, into `e1` and `e2`. */
function plane(n) {
    const len = Math.hypot(n[0], n[1], n[2]) || 1;
    const [nx, ny, nz] = [n[0] / len, n[1] / len, n[2] / len];
    const [ax, ay, az] = Math.abs(ny) < 0.9 ? [0, 1, 0] : [1, 0, 0];
    let [cx, cy, cz] = [ay * nz - az * ny, az * nx - ax * nz, ax * ny - ay * nx];
    const c = Math.hypot(cx, cy, cz) || 1;
    [cx, cy, cz] = [cx / c, cy / c, cz / c];
    e1[0] = cx;
    e1[1] = cy;
    e1[2] = cz;
    e2[0] = ny * cz - nz * cy;
    e2[1] = nz * cx - nx * cz;
    e2[2] = nx * cy - ny * cx;
}
/** Slot `k` set down at its own place (`rho`, `phi`, `rise`), and its place and way read out. */
function place(g, k, hx, hy, hz, n, len, way, unit, edge, reach, inward) {
    const rho = g.rho[k];
    const phi = g.phi[k];
    const [c, s] = [Math.cos(phi), Math.sin(phi)];
    const up = g.rise[k] * rho;
    const [nx, ny, nz] = [n[0] / len, n[1] / len, n[2] / len];
    g.x[k] = hx + rho * (c * e1[0] + s * e2[0]) + up * nx;
    g.y[k] = hy + rho * (c * e1[1] + s * e2[1]) + up * ny;
    g.z[k] = hz + rho * (c * e1[2] + s * e2[2]) + up * nz;
    // The way it runs: round the heart (the heart's own way), and a little inward.
    let [tx, ty, tz] = [way * (-s * e1[0] + c * e2[0]), way * (-s * e1[1] + c * e2[1]), way * (-s * e1[2] + c * e2[2])];
    const [rx, ry, rz] = [c * e1[0] + s * e2[0], c * e1[1] + s * e2[1], c * e1[2] + s * e2[2]];
    tx -= inward * rx;
    ty -= inward * ry;
    tz -= inward * rz;
    const t = Math.hypot(tx, ty, tz) || 1;
    g.tx[k] = tx / t;
    g.ty[k] = ty / t;
    g.tz[k] = tz / t;
    // Its run: 2 cells at the reach, 6 at the disc's edge, by how fast it goes there (it goes faster the nearer: speed ~ rho ^ -0.5).
    const far = Math.sqrt(edge / reach);
    const quick = Math.sqrt(edge / Math.max(edge, rho));
    g.run[k] = Math.round(exports.HEARTGAS.runLeast + (exports.HEARTGAS.runMost - exports.HEARTGAS.runLeast) * clamp01((quick - far) / (1 - far)));
    g.heat[k] = smooth(2 * edge, edge, rho);
    void unit;
}
/** A slot dealt (again) at the reach (a tenth in at the most): its angle and height by the slot's own seeded numbers. */
function deal(g, k, reach) {
    g.cycle[k] += 1;
    g.rho[k] = reach * (1 - exports.HEARTGAS.spread * hash01(k * 13 + 5, g.cycle[k] * 3 + 2));
    g.phi[k] = hash01(k * 31 + 7, g.cycle[k]) * Math.PI * 2;
    g.rise[k] = (hash01(k * 17 + 3, g.cycle[k] * 5 + 1) * 2 - 1) * exports.HEARTGAS.height;
}
/**
 * One frame. Takes the nearest lit wisps within the reach into free slots (at most `most` x `share`, whole), marks every lit wisp
 * within the reach `stillOff` (no still cloud there), turns each streamer round the heart at the disc's own law and falls it
 * inward by `inward` of its speed; one that reaches the disc's edge has gone into the disc and is dealt again at the reach. Light
 * comes in and goes out over `1 / fade` seconds, so nothing pops. Returns `g`.
 */
function stepHeartGas(g, input) {
    const { heart, gulf, normal, way, dt, share, list } = input;
    const inward = exports.HEARTGAS.inward * (typeof input.rate === 'number' && Number.isFinite(input.rate) && input.rate > 0 ? input.rate : 1);
    const { most, reach: gulfs } = exports.HEARTGAS;
    const reach = gulfs * gulf;
    const unit = (0, exports.unitOf)(heart.r);
    const edge = edgeOf(heart.r, gulf);
    const len = Math.hypot(normal[0], normal[1], normal[2]) || 1;
    plane(normal);
    if (g.stillOff.length !== list.length)
        g.stillOff = new Uint8Array(list.length);
    const room = Math.max(0, Math.min(most, Math.floor(most * clamp01(share) + 1e-9)));
    const step = Math.max(0, Math.min(1, dt)) * exports.HEARTGAS.fade;
    // Which lit wisps lie within the reach (their place is no still cloud), and which slots hold which.
    const held = HELD;
    held.clear();
    for (let k = 0; k < most; k += 1)
        if (g.id[k] >= 0 && g.id[k] < list.length)
            held.add(g.id[k]);
    g.stillOff.fill(0);
    for (let i = 0; i < list.length; i += 1) {
        const w = list[i];
        if (!(w.light > 0))
            continue;
        if (Math.hypot(w.x - heart.x, w.y - heart.y, w.z - heart.z) < reach)
            g.stillOff[i] = 1;
    }
    // A slot whose wisp is out (no light, or beyond the list) lets its light go and is free when it has; one above the room does the same.
    for (let k = 0; k < most; k += 1) {
        const id = g.id[k];
        const w = id >= 0 && id < list.length ? list[id] : null;
        const keep = k < room && w !== null && w.light > 0;
        const to = keep && w !== null ? w.light : 0;
        g.light[k] += Math.max(-step * 0.3, Math.min(step * 0.3, to - g.light[k]));
        if (!keep && g.light[k] <= 1e-4) {
            g.light[k] = 0;
            if (id >= 0)
                held.delete(id);
            g.id[k] = -1;
        }
    }
    // Free slots take the nearest lit wisps within the reach (none already held), the nearest first.
    for (let k = 0; k < room; k += 1) {
        if (g.id[k] >= 0)
            continue;
        let [best, bestD] = [-1, Infinity];
        for (let i = 0; i < list.length; i += 1) {
            if (g.stillOff[i] === 0 || held.has(i))
                continue;
            const w = list[i];
            const d = Math.hypot(w.x - heart.x, w.y - heart.y, w.z - heart.z);
            if (d < bestD)
                [best, bestD] = [i, d];
        }
        if (best < 0)
            break;
        const w = list[best];
        held.add(best);
        g.id[k] = best;
        g.size[k] = w.size;
        g.ink[k] = w.ink;
        const [dx, dy, dz] = [w.x - heart.x, w.y - heart.y, w.z - heart.z];
        const [px, py] = [dx * e1[0] + dy * e1[1] + dz * e1[2], dx * e2[0] + dy * e2[1] + dz * e2[2]];
        const up = (dx * normal[0] + dy * normal[1] + dz * normal[2]) / len;
        const rho = Math.hypot(px, py);
        g.cycle[k] += 1;
        if (rho > edge) {
            g.rho[k] = rho;
            g.phi[k] = Math.atan2(py, px);
            g.rise[k] = Math.max(-exports.HEARTGAS.height, Math.min(exports.HEARTGAS.height, up / Math.max(1, rho)));
        }
        else
            deal(g, k, reach);
    }
    // Turn each, fall each, deal again the ones that have gone into the disc.
    let drawn = 0;
    for (let k = 0; k < most; k += 1) {
        if (g.id[k] < 0)
            continue;
        const id = g.id[k];
        if (id < list.length) {
            const w = list[id];
            g.size[k] = w.size;
            g.ink[k] = w.ink;
        }
        const turn = (0, exports.spinAt)(g.rho[k], unit) * (input.gas ?? dt);
        g.phi[k] += way * turn;
        g.rho[k] -= Math.min(0.5, inward * turn) * g.rho[k];
        if (g.rho[k] <= edge) {
            g.fallen += 1;
            deal(g, k, reach);
        }
        else if (turn < 0 && g.rho[k] > reach)
            g.rho[k] = edge * 1.02; // (Streamed back past where it began: the one before it, coming up out of the disc.)
        place(g, k, heart.x, heart.y, heart.z, normal, len, way, unit, edge, reach, inward);
        if (g.light[k] > 0)
            drawn += 1;
    }
    g.drawn = drawn;
    return g;
}
