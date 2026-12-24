"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.toOklab = toOklab;
exports.paletteFromPixels = paletteFromPixels;
/**
 * A palette picked from a picture, pure (SPEC-pixel-mode.md, "From a picture"). A picture with `count` colours or fewer gives exactly
 * those; otherwise gifenc's quantize proposes `count`, a few rounds of k-means in OKLab refine them, and each is snapped to the nearest
 * colour that really occurs in the picture. Sorted dark to light.
 */
const gifenc_1 = require("gifenc");
/** sRGB (0-255) to OKLab [L, a, b]. */
function toOklab(r, g, b) {
    const lin = (v) => {
        const c = v / 255;
        return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
    };
    const lr = lin(r);
    const lg = lin(g);
    const lb = lin(b);
    const l = Math.cbrt(0.4122214708 * lr + 0.5363325363 * lg + 0.0514459929 * lb);
    const m = Math.cbrt(0.2119034982 * lr + 0.6806995451 * lg + 0.1073969566 * lb);
    const s = Math.cbrt(0.0883024619 * lr + 0.2817188376 * lg + 0.6299787005 * lb);
    return [
        0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s,
        1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s,
        0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s,
    ];
}
const hex = (key) => `#${key.toString(16).padStart(6, '0')}`;
function paletteFromPixels(data, count) {
    // Every distinct opaque colour and how often it occurs.
    const counts = new Map();
    let opaque = 0;
    for (let i = 0; i + 3 < data.length; i += 4) {
        if (data[i + 3] < 128)
            continue;
        opaque += 1;
        const key = (data[i] << 16) | (data[i + 1] << 8) | data[i + 2];
        counts.set(key, (counts.get(key) ?? 0) + 1);
    }
    const keys = [...counts.keys()];
    const labOf = new Map();
    const lab = (key) => {
        let v = labOf.get(key);
        if (!v) {
            v = toOklab((key >> 16) & 255, (key >> 8) & 255, key & 255);
            labOf.set(key, v);
        }
        return v;
    };
    const byLight = (list) => [...list].sort((a, b) => lab(a)[0] - lab(b)[0] || a - b).map(hex);
    if (count <= 0 || !keys.length)
        return [];
    if (keys.length <= count)
        return byLight(keys);
    // Sample at most ~65,536 opaque pixels, evenly.
    const stride = Math.max(1, Math.ceil(opaque / 65536));
    const sample = [];
    let seen = 0;
    for (let i = 0; i + 3 < data.length; i += 4) {
        if (data[i + 3] < 128)
            continue;
        if (seen % stride === 0)
            sample.push(i);
        seen += 1;
    }
    const rgba = new Uint8ClampedArray(sample.length * 4);
    sample.forEach((src, j) => {
        rgba[j * 4] = data[src];
        rgba[j * 4 + 1] = data[src + 1];
        rgba[j * 4 + 2] = data[src + 2];
        rgba[j * 4 + 3] = 255;
    });
    const proposed = (0, gifenc_1.quantize)(rgba, count);
    const pts = sample.map((src) => toOklab(data[src], data[src + 1], data[src + 2]));
    const centres = proposed.map((c) => toOklab(c[0], c[1], c[2]));
    // A few rounds of k-means in OKLab.
    for (let round = 0; round < 4; round += 1) {
        const sum = centres.map(() => [0, 0, 0, 0]);
        for (const p of pts) {
            let best = 0;
            let bd = Infinity;
            for (let c = 0; c < centres.length; c += 1) {
                const d = (p[0] - centres[c][0]) ** 2 + (p[1] - centres[c][1]) ** 2 + (p[2] - centres[c][2]) ** 2;
                if (d < bd) {
                    bd = d;
                    best = c;
                }
            }
            sum[best][0] += p[0];
            sum[best][1] += p[1];
            sum[best][2] += p[2];
            sum[best][3] += 1;
        }
        sum.forEach((s, c) => {
            if (s[3] > 0)
                centres[c] = [s[0] / s[3], s[1] / s[3], s[2] / s[3]];
        });
    }
    // Snap each centre to the nearest colour that really occurs and is not already taken.
    const used = new Set();
    for (const ctr of centres) {
        let best = -1;
        let bd = Infinity;
        for (const key of keys) {
            if (used.has(key))
                continue;
            const l = lab(key);
            const d = (l[0] - ctr[0]) ** 2 + (l[1] - ctr[1]) ** 2 + (l[2] - ctr[2]) ** 2;
            if (d < bd) {
                bd = d;
                best = key;
            }
        }
        if (best >= 0)
            used.add(best);
    }
    // Fewer centres than asked for: fill with the commonest colours not yet taken.
    if (used.size < count) {
        const rest = keys.filter((k) => !used.has(k)).sort((a, b) => (counts.get(b) ?? 0) - (counts.get(a) ?? 0) || a - b);
        for (const k of rest) {
            if (used.size >= count)
                break;
            used.add(k);
        }
    }
    return byLight([...used]);
}
