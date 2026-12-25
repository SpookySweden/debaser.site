"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.CURL = void 0;
exports.curlSteps = curlSteps;
/**
 * INTO A GAS WORLD: what a belt's edge is made of nearer than its grown map shows: a square of stirred air that meets itself on every side, the same for every world. Laid at three sizes
 * it bends the map's own edges into curls and those into finer curls (`skin.ts`): nothing changes its shape, there is only more of it. Two numbers a place, 0 to 255, kept at
 * every halving. Our own sines: the same in every browser.
 */
const hearth_sums_1 = require("../../cyclical/hearth-sums");
exports.CURL = 512;
function* curlSteps() {
    const n = exports.CURL, mask = n - 1, TAU = 6.283185307179586;
    let x = 90210;
    const random = () => { x = (Math.imul(x, 1664525) + 1013904223) >>> 0; return x / 4294967296; };
    const waves = (many, from, to, fall) => {
        const out = new Float32Array(n * n);
        for (let k = 0; k < many; k += 1) {
            const size = from + (to - from) * random() * random(), way = random() * TAU;
            const a = Math.round(size * (0, hearth_sums_1.cosOf)(way)), b = Math.round(size * (0, hearth_sums_1.sinOf)(way)), phase = random() * TAU;
            if (a === 0 && b === 0)
                continue;
            const strong = 1 / (Math.sqrt(a * a + b * b) ** fall);
            const ca = new Float64Array(n), sa = new Float64Array(n), cb = new Float64Array(n), sb = new Float64Array(n);
            for (let i = 0; i < n; i += 1) {
                ca[i] = (0, hearth_sums_1.cosOf)((TAU * a * i) / n + phase);
                sa[i] = (0, hearth_sums_1.sinOf)((TAU * a * i) / n + phase);
                cb[i] = (0, hearth_sums_1.cosOf)((TAU * b * i) / n);
                sb[i] = (0, hearth_sums_1.sinOf)((TAU * b * i) / n);
            }
            for (let j = 0; j < n; j += 1)
                for (let i = 0; i < n; i += 1)
                    out[j * n + i] += (ca[i] * cb[j] - sa[i] * sb[j]) * strong;
        }
        return out;
    };
    let one = waves(26, 2, 14, 0.8);
    yield;
    let two = waves(26, 2, 14, 0.8);
    yield;
    // Three winds one after another, each finer: what one draws out the next rolls up.
    for (let turn = 0; turn < 3; turn += 1) {
        const stream = waves(22, 2 + turn * 2, 6 + turn * 6, 1.9);
        let most = 0;
        for (let k = 0; k < n * n; k += 1)
            most = Math.max(most, Math.abs(stream[(k & ~mask) | ((k + 1) & mask)] - stream[k]), Math.abs(stream[(k + n) & (n * n - 1)] - stream[k]));
        const pace = 3.2 / most;
        yield;
        for (let step = 0; step < 44 - turn * 14; step += 1) {
            const a = new Float32Array(n * n), b = new Float32Array(n * n);
            for (let j = 0; j < n; j += 1) {
                for (let i = 0; i < n; i += 1) {
                    const u = (stream[((j + 1) & mask) * n + i] - stream[((j - 1) & mask) * n + i]) * 0.5 * pace, v = -(stream[j * n + ((i + 1) & mask)] - stream[j * n + ((i - 1) & mask)]) * 0.5 * pace;
                    const px = i - u, py = j - v, xi = Math.floor(px), yi = Math.floor(py), fx = px - xi, fy = py - yi;
                    const p = (yi & mask) * n, q = ((yi + 1) & mask) * n, l = xi & mask, r = (xi + 1) & mask;
                    const wa = (1 - fx) * (1 - fy), wb = fx * (1 - fy), wc = (1 - fx) * fy, wd = fx * fy;
                    a[j * n + i] = one[p + l] * wa + one[p + r] * wb + one[q + l] * wc + one[q + r] * wd;
                    b[j * n + i] = two[p + l] * wa + two[p + r] * wb + two[q + l] * wc + two[q + r] * wd;
                }
            }
            [one, two] = [a, b];
            yield;
        }
    }
    const first = new Uint8Array(n * n * 2);
    for (const [k, from] of [one, two].entries()) {
        let sum = 0, square = 0;
        for (let i = 0; i < n * n; i += 1) {
            sum += from[i];
            square += from[i] * from[i];
        }
        const middle = sum / (n * n), wide = Math.sqrt(square / (n * n) - middle * middle);
        for (let i = 0; i < n * n; i += 1)
            first[i * 2 + k] = Math.max(0, Math.min(255, Math.floor(128 + ((from[i] - middle) / wide) * 52)));
    }
    const mips = [first];
    for (let s = n >> 1; s >= 1; s >>= 1) {
        const from = mips[mips.length - 1], out = new Uint8Array(s * s * 2);
        for (let j = 0; j < s; j += 1)
            for (let i = 0; i < s; i += 1)
                for (let k = 0; k < 2; k += 1)
                    out[(j * s + i) * 2 + k] = (from[(j * 2 * s * 2 + i * 2) * 2 + k] + from[(j * 2 * s * 2 + i * 2 + 1) * 2 + k] + from[((j * 2 + 1) * s * 2 + i * 2) * 2 + k] + from[((j * 2 + 1) * s * 2 + i * 2 + 1) * 2 + k] + 2) >> 2;
        mips.push(out);
    }
    return mips;
}
