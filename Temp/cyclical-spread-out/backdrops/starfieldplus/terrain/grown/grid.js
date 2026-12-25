"use strict";
/** LAND GROWN BY RAIN: the small tools its laws share. Flat arrays, and nothing but + - * /, floor and sqrt: the same numbers on every machine. */
Object.defineProperty(exports, "__esModule", { value: true });
exports.DD = exports.DY = exports.DX = exports.smooth = exports.clamp = void 0;
exports.between = between;
exports.read = read;
exports.calm = calm;
exports.asRead = asRead;
const clamp = (x, a, b) => (x < a ? a : x > b ? b : x);
exports.clamp = clamp;
/** 0 at `a`, 1 at `b`, whichever of them is the greater. */
const smooth = (a, b, x) => {
    const v = (x - a) / (b - a);
    const t = v <= 0 ? 0 : v >= 1 ? 1 : v;
    return t * t * (3 - 2 * t);
};
exports.smooth = smooth;
/** The eight ways out of a sample, and how far each goes. */
exports.DX = [1, 1, 0, -1, -1, -1, 0, 1];
exports.DY = [0, 1, 1, 1, 0, -1, -1, -1];
exports.DD = [1, Math.SQRT2, 1, Math.SQRT2, 1, Math.SQRT2, 1, Math.SQRT2];
/** A number from 0 to 1 that two places share, and no others: what water chooses by between two ways as good as each other. */
function between(a, b) {
    let h = Math.imul(a, 374761393) ^ Math.imul(b, 668265263) ^ 0x55e1;
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    h ^= h >>> 16;
    return (h >>> 0) / 4294967296;
}
/** A square grid `n` across read smoothly between its samples, held at its rim. */
function read(g, n, x, y) {
    const most = n - 1.001;
    const u = x < 0 ? 0 : x > most ? most : x;
    const v = y < 0 ? 0 : y > most ? most : y;
    const i = u | 0;
    const j = v | 0;
    const s = u - i;
    const t = v - j;
    const k = j * n + i;
    return (g[k] * (1 - s) + g[k + 1] * s) * (1 - t) + (g[k + n] * (1 - s) + g[k + n + 1] * s) * t;
}
/** Each sample the mean of the five by five round it, the rim held: `from` into `to`, `by` lent for the work. */
function calm(from, to, by, n) {
    const r = 2;
    const k = 1 / (2 * r + 1);
    const last = n - 1;
    for (let y = 0; y < n; y += 1) {
        const o = y * n;
        let s = from[o] * r + from[o] + from[o + 1];
        for (let x = 0; x < n; x += 1) {
            s += from[o + (x + r > last ? last : x + r)];
            by[o + x] = s * k;
            s -= from[o + (x < r ? 0 : x - r)];
        }
    }
    for (let x = 0; x < n; x += 1) {
        let s = by[x] * r + by[x] + by[n + x];
        for (let y = 0; y < n; y += 1) {
            s += by[(y + r > last ? last : y + r) * n + x];
            to[y * n + x] = s * k;
            s -= by[(y < r ? 0 : y - r) * n + x];
        }
    }
}
/** Each sample as a smooth curve through the samples reads it there (`ground.ts`: three quarters its own, an eighth each side's, both ways), the rim held: `from` less `less` (null: nothing) into `to`. */
function asRead(from, less, to, n) {
    const last = n - 1;
    for (let y = 0; y < n; y += 1) {
        const o = y * n;
        const up = (y === 0 ? 0 : y - 1) * n;
        const low = (y === last ? last : y + 1) * n;
        for (let x = 0; x < n; x += 1) {
            const a = x === 0 ? 0 : x - 1;
            const b = x === last ? last : x + 1;
            let v = 0.75 * (0.125 * (from[o + a] + from[o + b]) + 0.75 * from[o + x]) + 0.125 * (0.125 * (from[up + a] + from[up + b] + from[low + a] + from[low + b]) + 0.75 * (from[up + x] + from[low + x]));
            if (less !== null)
                v -= 0.75 * (0.125 * (less[o + a] + less[o + b]) + 0.75 * less[o + x]) + 0.125 * (0.125 * (less[up + a] + less[up + b] + less[low + a] + less[low + b]) + 0.75 * (less[up + x] + less[low + x]));
            to[o + x] = v;
        }
    }
}
