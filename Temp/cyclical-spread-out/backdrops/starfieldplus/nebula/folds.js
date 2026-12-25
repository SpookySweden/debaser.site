"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.FOLDS_SIDE = void 0;
exports.foldsTable = foldsTable;
exports.foldsBySlices = foldsBySlices;
exports.foldsAt = foldsAt;
/**
 * NEBULAE, FOLDS: how gas that has been stirred for a long time lies, at every size at once. Turbulence draws gas out and folds it over
 * itself, great eddies first and small ones in what those have left: long threads that fork and fray, sheets over sheets, and thin gas between.
 * It is worked out once, as a block that joins up with itself on every side, and read at as many sizes as the eye can tell apart (`march.ts`).
 *
 * PURE: seeded, the same on every machine. Made in the helper thread before it is needed.
 */
const universe_1 = require("../universe");
/** Samples a side. */
exports.FOLDS_SIDE = 96;
/** Steps a side of the dice it is made from (its coarsest eddies are a quarter of it across). */
const DICE = 32;
/** Smooth noise that comes round again after `period` steps (a power of two, 32 at the most). */
function round(dice, period, x, y, z) {
    const m = period - 1;
    const ix = Math.floor(x);
    const iy = Math.floor(y);
    const iz = Math.floor(z);
    let fx = x - ix;
    let fy = y - iy;
    let fz = z - iz;
    fx = fx * fx * (3 - 2 * fx);
    fy = fy * fy * (3 - 2 * fy);
    fz = fz * fz * (3 - 2 * fz);
    const x0 = ix & m;
    const x1 = (ix + 1) & m;
    const y0 = (iy & m) * DICE;
    const y1 = ((iy + 1) & m) * DICE;
    const z0 = (iz & m) * DICE * DICE;
    const z1 = ((iz + 1) & m) * DICE * DICE;
    const a = dice[x0 + y0 + z0] + (dice[x1 + y0 + z0] - dice[x0 + y0 + z0]) * fx;
    const b = dice[x0 + y1 + z0] + (dice[x1 + y1 + z0] - dice[x0 + y1 + z0]) * fx;
    const c = dice[x0 + y0 + z1] + (dice[x1 + y0 + z1] - dice[x0 + y0 + z1]) * fx;
    const d = dice[x0 + y1 + z1] + (dice[x1 + y1 + z1] - dice[x0 + y1 + z1]) * fx;
    const e = a + (b - a) * fy;
    return e + (c + (d - c) * fy - e) * fz;
}
let made = null;
/** The block (0: thinnest, 255: a thread's middle; as many of each as of any other). */
function foldsTable() {
    const work = foldsBySlices();
    for (;;) {
        const step = work.next();
        if (step.done === true)
            return step.value;
    }
}
/** ...a piece at a time: the page's own hand makes it so (`./helper.ts`), for in one go it is a long halt. */
function* foldsBySlices() {
    if (made !== null)
        return made;
    const n = exports.FOLDS_SIDE;
    const random = (0, universe_1.seeded)(90210);
    const dice = Array.from({ length: 5 }, () => new Float32Array(DICE ** 3));
    for (const die of dice)
        for (let at = 0; at < die.length; at += 1) {
            if ((at & 8191) === 8191)
                yield;
            die[at] = random();
        }
    // Where the gas now at each place was: back through the small eddies, then the great ones (at every second place each way: between them it is as good as straight).
    const h = n / 2;
    const was = new Float32Array(h ** 3 * 3);
    for (let k = 0, at = 0; k < h; k += 1)
        for (let j = 0; j < h; j += 1)
            for (let i = 0; i < h; i += 1, at += 3) {
                if (i === 0)
                    yield;
                let x = i / h;
                let y = j / h;
                let z = k / h;
                for (const [eddies, far] of [[8, 0.05], [4, 0.13], [2, 0.2]]) {
                    const [px, py, pz] = [x * eddies, y * eddies, z * eddies];
                    const dx = round(dice[0], eddies, px, py, pz) - 0.5;
                    const dy = round(dice[1], eddies, px, py, pz) - 0.5;
                    const dz = round(dice[2], eddies, px, py, pz) - 0.5;
                    x += dx * far * 2;
                    y += dy * far * 2;
                    z += dz * far * 2;
                }
                was[at] = x - i / h;
                was[at + 1] = y - j / h;
                was[at + 2] = z - k / h;
            }
    const raw = new Float32Array(n ** 3);
    const from = [0, 0, 0];
    for (let k = 0, at = 0; k < n; k += 1)
        for (let j = 0; j < n; j += 1)
            for (let i = 0; i < n; i += 1, at += 1) {
                if (i === 0)
                    yield;
                from.fill(0);
                const [i0, j0, k0] = [i >> 1, j >> 1, k >> 1];
                // (On a kept place, or half way between two along each side.)
                for (let c = 0; c <= (k & 1); c += 1)
                    for (let b = 0; b <= (j & 1); b += 1)
                        for (let a = 0; a <= (i & 1); a += 1) {
                            const o = ((((k0 + c) % h) * h + ((j0 + b) % h)) * h + ((i0 + a) % h)) * 3;
                            from[0] += was[o];
                            from[1] += was[o + 1];
                            from[2] += was[o + 2];
                        }
                const share = 1 / ((1 + (i & 1)) * (1 + (j & 1)) * (1 + (k & 1)));
                const x = i / n + from[0] * share;
                const y = j / n + from[1] * share;
                const z = k / n + from[2] * share;
                let sum = 0;
                let weight = 1;
                let ridge = 1;
                for (const size of [4, 8, 16, 32]) {
                    const v = round(dice[size === 8 || size === 32 ? 4 : 3], size, x * size, y * size, z * size);
                    const crest = (1 - Math.abs(2 * v - 1)) ** 2;
                    // (Small threads hang on great ones.)
                    sum += weight * crest * ridge;
                    ridge = Math.min(1, 0.35 + crest);
                    weight *= 0.62;
                }
                raw[at] = sum;
            }
    // By rank: so a share of it is a share of the room, whatever the noise was like.
    const bins = new Uint32Array(4096);
    let most = 0;
    for (let at = 0; at < raw.length; at += 1) {
        if ((at & 65535) === 0)
            yield;
        if (raw[at] > most)
            most = raw[at];
    }
    const by = 4095 / most;
    for (let at = 0; at < raw.length; at += 1) {
        if ((at & 65535) === 0)
            yield;
        bins[(raw[at] * by) | 0] += 1;
    }
    let all = 0;
    const rank = Float32Array.from(bins, (b) => {
        all += b;
        return (all / raw.length) * 255;
    });
    const out = new Uint8Array(raw.length);
    for (let at = 0; at < raw.length; at += 1) {
        if ((at & 65535) === 0)
            yield;
        out[at] = rank[(raw[at] * by) | 0];
    }
    made = out;
    return made;
}
/** The folds at a place, `x` in blocks: 0 to 1, a half on the whole. */
function foldsAt(t, x, y, z) {
    const n = exports.FOLDS_SIDE;
    let gx = x * n;
    let gy = y * n;
    let gz = z * n;
    // (Never as far off as 512 blocks: so it is above nothing, and cutting it off is rounding it down.)
    let ix = (gx + 49152) | 0;
    let iy = (gy + 49152) | 0;
    let iz = (gz + 49152) | 0;
    gx -= ix - 49152;
    gy -= iy - 49152;
    gz -= iz - 49152;
    ix %= n;
    iy %= n;
    iz %= n;
    const jx = ix === n - 1 ? 0 : ix + 1;
    const y0 = iy * n;
    const y1 = iy === n - 1 ? 0 : y0 + n;
    const z0 = iz * n * n;
    const z1 = iz === n - 1 ? 0 : z0 + n * n;
    const o = z0 + y0;
    const p = z0 + y1;
    const q = z1 + y0;
    const r = z1 + y1;
    const a = t[o + ix] + (t[o + jx] - t[o + ix]) * gx;
    const b = t[p + ix] + (t[p + jx] - t[p + ix]) * gx;
    const c = t[q + ix] + (t[q + jx] - t[q + ix]) * gx;
    const d = t[r + ix] + (t[r + jx] - t[r + ix]) * gx;
    const e = a + (b - a) * gy;
    return (e + (c + (d - c) * gy - e) * gz) / 255;
}
