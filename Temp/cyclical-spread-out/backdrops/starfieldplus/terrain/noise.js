"use strict";
/**
 * TERRAIN T1 (R1206-09, SPEC-starfield-terrain.md): seeded 3D simplex noise WITH its gradient, the one noise every layer of a
 * planet is made of (`planet.ts`). Sampled on the unit sphere in 3D, so no seam and no pole.
 *
 * The method is Stefan Gustavson's simplex noise ("Simplex noise demystified", 2005; public domain) with the analytic
 * gradient of webgl-noise's `snoise(vec3, out vec3 gradient)` (Ashima Arts and Stefan Gustavson, MIT licence,
 * github.com/stegu/webgl-noise). Ported to TypeScript, with a seeded permutation table in place of the GLSL's fixed
 * polynomial hash, so each world has its own noise. Only additions, multiplications and `Math.floor`: the same seed gives
 * the same numbers on every machine (no `Math.sin` hashing).
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.NZ = exports.GRAD = void 0;
exports.hash32 = hash32;
exports.stream = stream;
exports.makeNoise = makeNoise;
exports.snoise = snoise;
exports.snoiseCore = snoiseCore;
/**
 * Each corner's reach (squared). Gustavson's paper uses 0.6, but then a corner still counts a little past the simplices it
 * belongs to, and the noise steps (by up to about 0.3% of its range) where a point crosses into the next simplex: a seam the
 * warp shows as a line. 0.5 reaches exactly to the far faces, so the noise is continuous everywhere.
 */
const KERNEL = 0.5;
/** Scales the 0.5 kernel's output to the 0.6 kernel's spread (root mean square about 0.43, measured). */
const SCALE = 83;
/** The twelve edge directions of a cube (Gustavson's gradients). */
const GX = Float64Array.from([1, -1, 1, -1, 1, -1, 1, -1, 0, 0, 0, 0]);
const GY = Float64Array.from([1, 1, -1, -1, 0, 0, 0, 0, 1, -1, 1, -1]);
const GZ = Float64Array.from([0, 0, 0, 0, 1, 1, -1, -1, 1, 1, -1, -1]);
/** A 32-bit integer hash of a number stream (for seeds: never `Math.sin`). */
function hash32(a, b = 0, c = 0) {
    let h = Math.imul((a | 0) ^ 0x9e3779b9, 0x85ebca6b);
    h = Math.imul(h ^ (h >>> 13) ^ (b | 0), 0xc2b2ae35);
    h = Math.imul(h ^ (h >>> 16) ^ Math.imul(c | 0, 0x27d4eb2f), 0x165667b1);
    return (h ^ (h >>> 15)) >>> 0;
}
/** A seeded stream of numbers from 0 to 1 (mulberry32, as `universe.ts` seeds its own). */
function stream(seed) {
    let a = seed >>> 0;
    return () => {
        a = (a + 0x6d2b79f5) >>> 0;
        let t = a;
        t = Math.imul(t ^ (t >>> 15), t | 1);
        t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
}
/** A noise from a seed: the 0-255 table shuffled by the seed's own stream. */
function makeNoise(seed) {
    const random = stream(seed);
    const p = new Uint8Array(256);
    for (let n = 0; n < 256; n += 1)
        p[n] = n;
    for (let n = 255; n > 0; n -= 1) {
        const k = Math.floor(random() * (n + 1));
        const t = p[n];
        p[n] = p[k];
        p[k] = t;
    }
    const perm = new Uint8Array(512);
    const grad = new Uint8Array(512);
    for (let n = 0; n < 512; n += 1) {
        perm[n] = p[n & 255];
        grad[n] = perm[n] % 12;
    }
    return { perm, grad };
}
const F3 = 1 / 3;
const G3 = 1 / 6;
/**
 * Where `snoise` writes the gradient (d/dx, d/dy, d/dz) when asked: module scratch, read straight after the call (safe: one
 * thread, nothing between). Doubles, so the finest octaves near the ground keep their precision.
 */
exports.GRAD = new Float64Array(3);
/**
 * Simplex noise at (x, y, z), about -1 to 1. With `withGrad` its gradient goes into `GRAD` (the noise's own derivative,
 * exact, not a finite difference).
 */
function snoise(n, x, y, z, withGrad = false) {
    exports.NZ[0] = x;
    exports.NZ[1] = y;
    exports.NZ[2] = z;
    snoiseCore(n, withGrad);
    return exports.NZ[3];
}
/**
 * Round eight, speed B1: the noise's own body, its point read from `NZ` (0 to 2) and its value left in `NZ[3]`. A call that passes
 * four numbers and returns one boxes each of them (a new heap number apiece) when it is not inlined, and this is not: a bake
 * read it five million times a panel. The same arithmetic, the same numbers.
 */
exports.NZ = new Float64Array(4);
function snoiseCore(n, withGrad) {
    const x = exports.NZ[0];
    const y = exports.NZ[1];
    const z = exports.NZ[2];
    const perm = n.perm;
    const grad = n.grad;
    // Skew to the simplex grid and find the cell.
    const s = (x + y + z) * F3;
    const i = Math.floor(x + s);
    const j = Math.floor(y + s);
    const k = Math.floor(z + s);
    const t = (i + j + k) * G3;
    const x0 = x - (i - t);
    const y0 = y - (j - t);
    const z0 = z - (k - t);
    // Which of the six simplices of the cube.
    let i1 = 0;
    let j1 = 0;
    let k1 = 0;
    let i2 = 0;
    let j2 = 0;
    let k2 = 0;
    if (x0 >= y0) {
        if (y0 >= z0) {
            i1 = 1;
            i2 = 1;
            j2 = 1;
        }
        else if (x0 >= z0) {
            i1 = 1;
            i2 = 1;
            k2 = 1;
        }
        else {
            k1 = 1;
            i2 = 1;
            k2 = 1;
        }
    }
    else if (y0 < z0) {
        k1 = 1;
        j2 = 1;
        k2 = 1;
    }
    else if (x0 < z0) {
        j1 = 1;
        j2 = 1;
        k2 = 1;
    }
    else {
        j1 = 1;
        i2 = 1;
        j2 = 1;
    }
    const x1 = x0 - i1 + G3;
    const y1 = y0 - j1 + G3;
    const z1 = z0 - k1 + G3;
    const x2 = x0 - i2 + 2 * G3;
    const y2 = y0 - j2 + 2 * G3;
    const z2 = z0 - k2 + 2 * G3;
    const x3 = x0 - 1 + 3 * G3;
    const y3 = y0 - 1 + 3 * G3;
    const z3 = z0 - 1 + 3 * G3;
    const ii = i & 255;
    const jj = j & 255;
    const kk = k & 255;
    let value = 0;
    let dx = 0;
    let dy = 0;
    let dz = 0;
    // Each corner: t^4 (g . d), and its derivative t^4 g - 8 t^3 (g . d) d.
    {
        const t0 = KERNEL - x0 * x0 - y0 * y0 - z0 * z0;
        if (t0 > 0) {
            const g = grad[ii + perm[jj + perm[kk]]];
            const t2 = t0 * t0;
            const t4 = t2 * t2;
            const gd = GX[g] * x0 + GY[g] * y0 + GZ[g] * z0;
            value += t4 * gd;
            if (withGrad) {
                const k8 = -8 * t2 * t0 * gd;
                dx += t4 * GX[g] + k8 * x0;
                dy += t4 * GY[g] + k8 * y0;
                dz += t4 * GZ[g] + k8 * z0;
            }
        }
    }
    {
        const t0 = KERNEL - x1 * x1 - y1 * y1 - z1 * z1;
        if (t0 > 0) {
            const g = grad[ii + i1 + perm[jj + j1 + perm[kk + k1]]];
            const t2 = t0 * t0;
            const t4 = t2 * t2;
            const gd = GX[g] * x1 + GY[g] * y1 + GZ[g] * z1;
            value += t4 * gd;
            if (withGrad) {
                const k8 = -8 * t2 * t0 * gd;
                dx += t4 * GX[g] + k8 * x1;
                dy += t4 * GY[g] + k8 * y1;
                dz += t4 * GZ[g] + k8 * z1;
            }
        }
    }
    {
        const t0 = KERNEL - x2 * x2 - y2 * y2 - z2 * z2;
        if (t0 > 0) {
            const g = grad[ii + i2 + perm[jj + j2 + perm[kk + k2]]];
            const t2 = t0 * t0;
            const t4 = t2 * t2;
            const gd = GX[g] * x2 + GY[g] * y2 + GZ[g] * z2;
            value += t4 * gd;
            if (withGrad) {
                const k8 = -8 * t2 * t0 * gd;
                dx += t4 * GX[g] + k8 * x2;
                dy += t4 * GY[g] + k8 * y2;
                dz += t4 * GZ[g] + k8 * z2;
            }
        }
    }
    {
        const t0 = KERNEL - x3 * x3 - y3 * y3 - z3 * z3;
        if (t0 > 0) {
            const g = grad[ii + 1 + perm[jj + 1 + perm[kk + 1]]];
            const t2 = t0 * t0;
            const t4 = t2 * t2;
            const gd = GX[g] * x3 + GY[g] * y3 + GZ[g] * z3;
            value += t4 * gd;
            if (withGrad) {
                const k8 = -8 * t2 * t0 * gd;
                dx += t4 * GX[g] + k8 * x3;
                dy += t4 * GY[g] + k8 * y3;
                dz += t4 * GZ[g] + k8 * z3;
            }
        }
    }
    if (withGrad) {
        exports.GRAD[0] = SCALE * dx;
        exports.GRAD[1] = SCALE * dy;
        exports.GRAD[2] = SCALE * dz;
    }
    exports.NZ[3] = SCALE * value;
}
