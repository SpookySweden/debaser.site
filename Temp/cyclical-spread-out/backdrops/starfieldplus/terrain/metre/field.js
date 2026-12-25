"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.curved = curved;
exports.fieldHeight = fieldHeight;
exports.patchOf = patchOf;
exports.between = between;
exports.grain = grain;
/**
 * METRE: what a piece reads of FIELD. A PATCH is FIELD's land on its own net (a NODE is a sample of FIELD's, every fourth of ours) round about a piece, joints blended: what stands at a node hangs on
 * the place alone, so every piece that has the node has the same number there.
 */
const tiles_1 = require("../tiles");
const noise_1 = require("../noise");
const ball_1 = require("../grown/ball");
const deep_1 = require("../grown/deep");
const grid_1 = require("../grown/grid");
const net_1 = require("./net");
/** Sixteen samples through a curve (Catmull and Rom's), held at the rim: as the ladder's own pieces read theirs (`deep.ts`). */
function curved(g, x, y) {
    const u = x < 1 ? 1 : x > ball_1.KEEPS - 2.001 ? ball_1.KEEPS - 2.001 : x;
    const v = y < 1 ? 1 : y > ball_1.KEEPS - 2.001 ? ball_1.KEEPS - 2.001 : y;
    const i = u | 0;
    const j = v | 0;
    const s = u - i;
    const t = v - j;
    const a0 = s * (-0.5 + s * (1 - 0.5 * s));
    const a1 = 1 + s * s * (1.5 * s - 2.5);
    const a2 = s * (0.5 + s * (2 - 1.5 * s));
    const a3 = s * s * (0.5 * s - 0.5);
    let k = (j - 1) * ball_1.KEEPS + i - 1;
    let sum = t * (-0.5 + t * (1 - 0.5 * t)) * (g[k] * a0 + g[k + 1] * a1 + g[k + 2] * a2 + g[k + 3] * a3);
    k += ball_1.KEEPS;
    sum += (1 + t * t * (1.5 * t - 2.5)) * (g[k] * a0 + g[k + 1] * a1 + g[k + 2] * a2 + g[k + 3] * a3);
    k += ball_1.KEEPS;
    sum += t * (0.5 + t * (2 - 1.5 * t)) * (g[k] * a0 + g[k + 1] * a1 + g[k + 2] * a2 + g[k + 3] * a3);
    k += ball_1.KEEPS;
    return sum + t * t * (0.5 * t - 0.5) * (g[k] * a0 + g[k + 1] * a1 + g[k + 2] * a2 + g[k + 3] * a3);
}
const P = new Float64Array(3);
/** FIELD's height at a place of a face, given in ITS samples from the face's corner (`X`, `Y`; past the face's edge too): the one way it is read. */
function fieldHeight(fields, f, X, Y) {
    const i = Math.floor(X / ball_1.CORE);
    const j = Math.floor(Y / ball_1.CORE);
    const u = X - i * ball_1.CORE;
    const v = Y - j * ball_1.CORE;
    if (i >= 0 && j >= 0 && i < ball_1.ACROSS[ball_1.DEEPEST] && j < ball_1.ACROSS[ball_1.DEEPEST] && u > ball_1.BAND && v > ball_1.BAND && u < ball_1.CORE - ball_1.BAND && v < ball_1.CORE - ball_1.BAND)
        return curved(fields((0, ball_1.nameOf)(ball_1.DEEPEST, f, i, j)).h, u + ball_1.EDGE, v + ball_1.EDGE);
    (0, tiles_1.facePoint)(f, (X / net_1.NODES) * 2 - 1, (Y / net_1.NODES) * 2 - 1, P);
    const n = (0, ball_1.whoAt)(ball_1.DEEPEST, P[0], P[1], P[2]);
    let sum = 0;
    for (let k = 0; k < n; k += 1)
        sum += ball_1.WHO.k[k] * curved(fields(ball_1.WHO.name[k]).h, ball_1.WHO.x[k], ball_1.WHO.y[k]);
    return sum;
}
/** FIELD's own flat beside a river (`GROUND.FLOOR`), its beds with it. */
const flat = (k) => (k === deep_1.GROUND.FLOOR || k === deep_1.GROUND.BED ? 1 : 0);
const M = (0, net_1.newMetric)();
const E = new Float64Array(3);
const DX = [1, 1, 0, -1, -1, -1, 0, 1];
const DY = [0, 1, 1, 1, 0, -1, -1, -1];
function patchOf(fields, f, i0, j0, w, t, inner) {
    const n = w * t;
    const g = () => new Float32Array(n);
    const p = { f, i0, j0, w, t, h: g(), east: g(), north: g(), steep: g(), hollow: g(), floor: g(), over: g(), soak: g(), sun: g(), kind: new Uint8Array(n), cold: g(), rain: g(), far: new Float64Array(n * 8), along: new Float64Array(n), skew: new Float64Array(n), width: new Float64Array(n) };
    for (let y = 0; y < t; y += 1)
        for (let x = 0; x < w; x += 1)
            p.h[y * w + x] = fieldHeight(fields, f, i0 + x, j0 + y);
    for (let y = 1; y < t - 1; y += 1) {
        const b = ((j0 + y) / net_1.NODES) * 2 - 1;
        for (let x = 1; x < w - 1; x += 1) {
            const k = y * w + x;
            const a = ((i0 + x) / net_1.NODES) * 2 - 1;
            (0, net_1.metric)(a, b, M);
            p.along[k] = M.along;
            p.skew[k] = M.skew;
            p.width[k] = M.over;
            const gx = (p.h[k + 1] - p.h[k - 1]) / 8;
            const gy = (p.h[k + w] - p.h[k - w]) / 8;
            const east = gx / M.along;
            const north = (gy - M.skew * east) / M.over;
            p.east[k] = east;
            p.north[k] = north;
            const steep = Math.sqrt(east * east + north * north);
            p.steep[k] = steep;
            if (x < inner || y < inner || x >= w - inner || y >= t - inner)
                continue;
            for (let d = 0; d < 8; d += 1)
                p.far[k * 8 + d] = Math.sqrt(M.ee * DX[d] * DX[d] + 2 * M.ff * DX[d] * DY[d] + M.gg * DY[d] * DY[d]);
            p.hollow[k] = (p.h[k + 1] + p.h[k - 1] + p.h[k + w] + p.h[k - w]) / 4 - p.h[k];
            (0, tiles_1.facePoint)(f, a, b, P);
            const m = (0, ball_1.whoAt)(ball_1.DEEPEST, P[0], P[1], P[2]);
            let soak = 0;
            for (let q = 0; q < m; q += 1) {
                const o = fields(ball_1.WHO.name[q]);
                const at = Math.floor(ball_1.WHO.y[q] + 0.5) * ball_1.KEEPS + Math.floor(ball_1.WHO.x[q] + 0.5);
                const s = ball_1.WHO.k[q];
                p.floor[k] += s * flat(o.ground[at]);
                p.over[k] += (s * o.up[at]) / 10;
                soak += s * (0, grid_1.clamp)((Math.sqrt(o.water[at]) / (10 + 260 * steep)) * 1.1, 0, 1);
                p.cold[k] += s * (0, grid_1.read)(o.heat, 5, ball_1.WHO.x[q] / 40, ball_1.WHO.y[q] / 40);
                p.rain[k] += s * (0, grid_1.read)(o.wet, 5, ball_1.WHO.x[q] / 40, ball_1.WHO.y[q] / 40);
                if (q === 0)
                    p.kind[k] = o.ground[at];
            }
            p.soak[k] = soak * 0.75;
            p.cold[k] -= p.h[k] * 0.0065;
            // THE SUN OVER A YEAR, half way up in the south (north of the line; south of it in the north; on it, overhead): how much of it a slope that lies so gets.
            const [px, py, pz] = [P[0], P[1], P[2]];
            (0, tiles_1.facePoint)(f, a + 1e-4, b, E);
            let e0 = E[0] - px;
            let e1 = E[1] - py;
            let e2 = E[2] - pz;
            const l = Math.sqrt(e0 * e0 + e1 * e1 + e2 * e2);
            e0 /= l;
            e1 /= l;
            e2 /= l;
            (0, tiles_1.facePoint)(f, a, b + 1e-4, E);
            let n0 = E[0] - px;
            let n1 = E[1] - py;
            let n2 = E[2] - pz;
            const dot = n0 * e0 + n1 * e1 + n2 * e2;
            n0 -= dot * e0;
            n1 -= dot * e1;
            n2 -= dot * e2;
            n1 /= Math.sqrt(n0 * n0 + n1 * n1 + n2 * n2);
            const poleward = (east * e1 + north * n1) / Math.sqrt(Math.max(0.01, 1 - py * py));
            p.sun[k] = (0, grid_1.clamp)(((1 + poleward * 1.15 * (0, grid_1.clamp)(py * 2.2, -1, 1)) / Math.sqrt(1 + steep * steep)) * 0.5, 0, 1);
        }
    }
    return p;
}
/** What lies between four nodes, evenly: (u, v) in nodes of the patch. */
function between(g, w, u, v) {
    const i = Math.floor(u);
    const j = Math.floor(v);
    const s = u - i;
    const t = v - j;
    const k = j * w + i;
    return (g[k] * (1 - s) + g[k + 1] * s) * (1 - t) + (g[k + w] * (1 - s) + g[k + w + 1] * s) * t;
}
/** Noise fixed to the place (a unit point), its waves so many metres long. (Always a fixed number of them: the ball is a million waves round, and a hundred-thousandth more in length would shift them all.) */
function grain(w, which, metres, x, y, z, off = 0) {
    const k = deep_1.RADIUS / metres;
    return (0, noise_1.snoise)(which === 0 ? w.hillNoise : which === 1 ? w.ridgeNoise : which === 2 ? w.warpNoise : w.contNoise, x * k + off, y * k, z * k);
}
