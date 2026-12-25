"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.calmKinds = calmKinds;
/**
 * WHAT GROWS AT EACH SAMPLE OF A MEADOW, AS SEEN FROM ABOVE, told once for a square by whoever makes it (`land-helper.ts`, `hand.ts`) and read by the card as one number. It hangs on the square alone, not on the eye. The card found it
 * itself before, for every sample at the 81 round it with two waves each: 35 to 40 ms a skin on the small chip, and a fall stood still while ground was made.
 *
 * It lies in the FOURTH byte of what the card reads (`sideOf`). The map's sheet uses that byte too, but only on levels 0 to 3, whose samples are far too wide for any calm (`calmAt`), so the two never meet.
 * The same numbers as `CALM_RULE` in `calm-words.ts`, which `grows` close by asks: change both or none.
 */
const noise_1 = require("../noise");
const squares_1 = require("./squares");
/** How far past its border straw or sedge must be; and the seed of the valley's own sums (`ground-words.ts`). */
const SURE = 0.04, SEED = 7;
const kindAt = (wet) => (wet > 0.93 + SURE ? 9 : wet > 0.74 + SURE ? 8 : wet > 0.36 - SURE ? 5 : 6);
/** The sixteen ways of `WAYS` in `ground-words.ts`. */
const WX = [1, 12 / 13, 0.8, 8 / 17, 0, -8 / 17, -0.8, -12 / 13, -1, -12 / 13, -0.8, -8 / 17, 0, 8 / 17, 0.8, 12 / 13], WY = [0, 5 / 13, 0.6, 15 / 17, 1, 15 / 17, 0.6, 5 / 13, 0, -5 / 13, -0.6, -15 / 17, -1, -15 / 17, -0.6, -5 / 13];
/** `noise` of `ground-words.ts` over a whole square, each times `much`, onto `out`: a field of it is wide, so its four corners are asked for once and not at every sample. */
function wave(out, x0, y0, dx, dy, wide, seed, much) {
    for (let j = 0, k = 0; j < squares_1.SIDE; j += 1) {
        const y = (y0 + j * dy) / wide, fj = Math.floor(y), v = y - fj, qv = v * v * v * (v * (v * 6 - 15) + 10);
        let had = NaN, a = 0, b = 0, c = 0, d = 0;
        for (let i = 0; i < squares_1.SIDE; i += 1, k += 1) {
            const x = (x0 + i * dx) / wide, fi = Math.floor(x), u = x - fi;
            if (fi !== had) {
                had = fi;
                a = (0, noise_1.hash32)(fi, fj, seed) & 15;
                b = (0, noise_1.hash32)(fi + 1, fj, seed) & 15;
                c = (0, noise_1.hash32)(fi, fj + 1, seed) & 15;
                d = (0, noise_1.hash32)(fi + 1, fj + 1, seed) & 15;
            }
            const qu = u * u * u * (u * (u * 6 - 15) + 10), p = WX[a] * u + WY[a] * v, q = WX[b] * (u - 1) + WY[b] * v, r = WX[c] * u + WY[c] * (v - 1), s = WX[d] * (u - 1) + WY[d] * (v - 1), low = p + (q - p) * qu, high = r + (s - r) * qu;
            out[k] += (low + (high - low) * qv) * 1.5 * much;
        }
    }
}
const COUNT = Uint8Array.from({ length: 512 }, (_, n) => { let c = 0; for (let k = n; k > 0; k >>= 1)
    c += k & 1; return c; });
/** Five in a row anywhere among nine. */
const FIVE = Uint8Array.from({ length: 512 }, (_, n) => ([0, 1, 2, 3, 4].some((i) => ((n >> i) & 31) === 31) ? 1 : 0));
/** ...into every fourth byte of `both`: 5 grass, 6 straw, 8 sedge, 9 reed; left as it is where a sample is too wide or too narrow for any calm. */
function calmKinds(S, both) {
    const step = ((2 / 4 ** S.l) * squares_1.RADIUS) / squares_1.CORE, L = S.layers, close = L !== undefined && S.cut !== undefined && S.up !== undefined, px = close ? step * 0.9 : step;
    if (px >= 20 || px <= 0.03)
        return;
    const N = squares_1.SIDE * squares_1.SIDE, w = new Float32Array(N);
    if (!close)
        for (let k = 0; k < N; k += 1)
            w[k] = S.wet[k] / 255;
    else {
        const a = L.along * L.per, b = L.over * L.per, net = 8192, x = ((S.i * squares_1.CORE * a) % net) - 4 * a, y = ((S.j * squares_1.CORE * b) % net) - 4 * b, in_ = Math.min(1, Math.max(0, (6.1 / px - 4) * 0.25));
        w.set(L.wet);
        if (in_ > 0)
            wave(w, x, y, a, b, 6.1, SEED + 231, 0.06 * in_);
        wave(w, x, y, a, b, 15, SEED + 456, 0.16);
    }
    // Each sample's row of nine, straw and wet and grass, a bit each; past the square's side its last sample stands for all.
    const own = new Uint8Array(N), rows = [new Uint16Array(N), new Uint16Array(N), new Uint16Array(N)];
    let plain = true;
    for (let k = 0; k < N; k += 1) {
        own[k] = kindAt(w[k]);
        if (own[k] !== 5)
            plain = false;
    }
    if (plain) {
        for (let k = 0; k < N; k += 1)
            both[k * 4 + 3] = 5;
        return;
    }
    const last = squares_1.SIDE - 1, which = (k) => (own[k] === 6 ? 0 : own[k] >= 8 ? 1 : 2);
    for (let j = 0; j < squares_1.SIDE; j += 1) {
        const o = j * squares_1.SIDE, bits = [0, 0, 0];
        for (let i = -4; i <= 4; i += 1)
            bits[which(o + Math.max(0, i))] |= 1 << (i + 4);
        for (let i = 0; i < squares_1.SIDE; i += 1) {
            for (let c = 0; c < 3; c += 1)
                rows[c][o + i] = bits[c];
            for (let c = 0; c < 3; c += 1)
                bits[c] >>= 1;
            bits[which(o + Math.min(last, i + 5))] |= 256;
        }
    }
    const at = [0, 0, 0, 0, 0, 0, 0, 0, 0];
    for (let j = 0, k = 0; j < squares_1.SIDE; j += 1)
        for (let i = 0; i < squares_1.SIDE; i += 1, k += 1) {
            for (let n = 0; n < 9; n += 1)
                at[n] = Math.min(last, Math.max(0, j + n - 4)) * squares_1.SIDE + i;
            const mine = rows[which(k)];
            let whole = false;
            for (let n = 0; n < 5 && !whole; n += 1)
                whole = FIVE[mine[at[n]] & mine[at[n + 1]] & mine[at[n + 2]] & mine[at[n + 3]] & mine[at[n + 4]]] === 1;
            let kind = own[k];
            if (!whole) {
                let a = 0, b = 0;
                for (let n = 0; n < 9; n += 1) {
                    a += COUNT[rows[0][at[n]]];
                    b += COUNT[rows[1][at[n]]];
                }
                kind = a > 60 ? 6 : b > 60 ? 8 : 5;
            }
            both[k * 4 + 3] = kind;
        }
}
