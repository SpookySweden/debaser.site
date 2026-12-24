"use strict";
/**
 * A small fast Fourier transform for CYCLICAL OMEGA's ripples (SPEC-starfield-2.md; REUSE CARD R1205-12: no package).
 * In place, radix 2, on separate real and imaginary arrays; a 2D grid is done row by row and then column by column.
 * The inverse divides by the number of points, so forward then inverse gives back what went in.
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.isPowerOfTwo = void 0;
exports.fft2 = fft2;
/** One transform of `n` points (a power of two), `stride` apart from `start`, in place. */
function fft1(re, im, start, stride, n, inverse, cos, sin) {
    // Bit-reversed order.
    for (let i = 1, j = 0; i < n; i += 1) {
        let bit = n >> 1;
        for (; j & bit; bit >>= 1)
            j ^= bit;
        j ^= bit;
        if (i < j) {
            const a = start + i * stride;
            const b = start + j * stride;
            const tr = re[a];
            re[a] = re[b];
            re[b] = tr;
            const ti = im[a];
            im[a] = im[b];
            im[b] = ti;
        }
    }
    const sign = inverse ? 1 : -1;
    for (let size = 2; size <= n; size <<= 1) {
        const half = size >> 1;
        const step = n / size;
        for (let i = 0; i < n; i += size) {
            for (let k = 0; k < half; k += 1) {
                const wr = cos[k * step];
                const wi = sign * sin[k * step];
                const a = start + (i + k) * stride;
                const b = start + (i + k + half) * stride;
                const xr = re[b] * wr - im[b] * wi;
                const xi = re[b] * wi + im[b] * wr;
                re[b] = re[a] - xr;
                im[b] = im[a] - xi;
                re[a] += xr;
                im[a] += xi;
            }
        }
    }
}
const tables = new Map();
function table(n) {
    let found = tables.get(n);
    if (found === undefined) {
        const cos = new Float64Array(n / 2);
        const sin = new Float64Array(n / 2);
        for (let k = 0; k < n / 2; k += 1) {
            cos[k] = Math.cos((2 * Math.PI * k) / n);
            sin[k] = Math.sin((2 * Math.PI * k) / n);
        }
        found = { cos, sin };
        tables.set(n, found);
    }
    return found;
}
/** True for 1, 2, 4, 8 ... */
const isPowerOfTwo = (n) => n >= 1 && (n & (n - 1)) === 0;
exports.isPowerOfTwo = isPowerOfTwo;
/** A 2D transform of a `w` by `h` grid (both powers of two), row by row in the arrays, in place. */
function fft2(re, im, w, h, inverse = false) {
    if (!(0, exports.isPowerOfTwo)(w) || !(0, exports.isPowerOfTwo)(h))
        throw new Error(`fft2: ${w} x ${h} is not powers of two`);
    const rows = table(w);
    for (let y = 0; y < h; y += 1)
        fft1(re, im, y * w, 1, w, inverse, rows.cos, rows.sin);
    const cols = table(h);
    for (let x = 0; x < w; x += 1)
        fft1(re, im, x, w, h, inverse, cols.cos, cols.sin);
    if (inverse) {
        const scale = 1 / (w * h);
        for (let i = 0; i < w * h; i += 1) {
            re[i] *= scale;
            im[i] *= scale;
        }
    }
}
