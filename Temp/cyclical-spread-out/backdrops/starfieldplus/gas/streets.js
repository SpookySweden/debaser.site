"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.putStreets = exports.STREET = void 0;
exports.streetSteps = streetSteps;
exports.streets = streets;
/**
 * INTO A GAS WORLD: its cloud tops as one sees them from over them, where no single cloud is told any more: long lenses of cloud, soft at their edges, drawn out along the wind and lying one
 * over another. One square of them that meets itself on every side, with its halvings; `skin.ts` lays it over the grown air, bent as the belts are bent. The same everywhere: + - * / and sqrt.
 */
exports.STREET = 512;
const lot = (a, b) => {
    let x = (Math.imul(a + 1013, 374761393) + Math.imul(b + 77, 668265263)) | 0;
    x = Math.imul(x ^ (x >>> 13), 1274126177);
    return ((x ^ (x >>> 16)) >>> 0) / 4294967296;
};
/** Both squares, a piece at a time (a tenth of a second in all: the helper does it). */
function* streetSteps() {
    const n = exports.STREET, mask = n - 1, sheet = new Float32Array(n * n).fill(0.5);
    let seed = 0;
    // (The great ones first, the small ones over them: how many, half how long, half how thick, how much each hides.)
    for (const [many, long, thick, hides] of [[70, 150, 30, 0.8], [260, 84, 13, 0.75], [900, 46, 6.5, 0.6], [2600, 22, 3.2, 0.42]]) {
        for (let k = 0; k < many; k += 1) {
            seed += 1;
            const cx = lot(seed, 1) * n, cy = lot(seed, 2) * n, l = long * (0.55 + 0.9 * lot(seed, 3)), t = thick * (0.55 + 0.9 * lot(seed, 4)), tone = lot(seed, 5), lean = (lot(seed, 6) - 0.5) * 0.09, bow = (lot(seed, 7) - 0.5) * t * 1.6;
            const y0 = Math.ceil(cy - t * 2.1), y1 = Math.floor(cy + t * 2.1);
            for (let y = y0; y <= y1; y += 1) {
                // (Its ends are drawn out in threads: each line of it reaches its own way.)
                const reach = l * (0.72 + 0.28 * (lot(seed, 20 + y - y0) + lot(seed, 21 + y - y0))), row = (y & mask) * n;
                for (let x = Math.ceil(cx - reach); x <= cx + reach; x += 1) {
                    const u = (x - cx) / reach, v = (y - cy - lean * (x - cx) - bow * u * u) / t, d = 1 - u * u - v * v;
                    if (d <= 0)
                        continue;
                    const o = row + (x & mask);
                    sheet[o] += (tone - sheet[o]) * hides * d * d * (3 - 2 * d);
                }
            }
        }
        yield;
    }
    const lie = halved(sheet);
    yield;
    // The swellings: round ones on greater round ones, each hiding what is lower.
    const heap = new Float32Array(n * n);
    for (const [many, wide] of [[420, 34], [1500, 17], [5200, 8]]) {
        const one = new Float32Array(n * n);
        for (let k = 0; k < many; k += 1) {
            seed += 1;
            const cx = lot(seed, 1) * n, cy = lot(seed, 2) * n, r = wide * (0.6 + 0.8 * lot(seed, 3));
            for (let y = Math.ceil(cy - r); y <= cy + r; y += 1)
                for (let x = Math.ceil(cx - r); x <= cx + r; x += 1) {
                    const d = 1 - ((x - cx) * (x - cx) + (y - cy) * (y - cy)) / (r * r), o = (y & mask) * n + (x & mask);
                    if (d > 0) {
                        const z = Math.sqrt(d) * r;
                        if (z > one[o])
                            one[o] = z;
                    }
                }
        }
        for (let k = 0; k < one.length; k += 1)
            heap[k] += one[k] / 90;
        yield;
    }
    return { lie, heaps: halved(heap) };
}
/** Each tone as often as any other; and the halvings. */
function halved(sheet) {
    const count = new Uint32Array(4096), at = (v) => Math.max(0, Math.min(4095, Math.floor(v * 4096)));
    for (let k = 0; k < sheet.length; k += 1)
        count[at(sheet[k])] += 1;
    for (let k = 1; k < 4096; k += 1)
        count[k] += count[k - 1];
    const out = [new Uint8Array(sheet.length)];
    for (let k = 0; k < sheet.length; k += 1)
        out[0][k] = Math.floor((count[at(sheet[k])] / sheet.length) * 255);
    for (let s = exports.STREET >> 1; s >= 1; s >>= 1) {
        const from = out[out.length - 1], half = new Uint8Array(s * s), w = s * 2;
        for (let j = 0; j < s; j += 1)
            for (let i = 0; i < s; i += 1)
                half[j * s + i] = (from[j * 2 * w + i * 2] + from[j * 2 * w + i * 2 + 1] + from[(j * 2 + 1) * w + i * 2] + from[(j * 2 + 1) * w + i * 2 + 1] + 2) >> 2;
        out.push(half);
    }
    return out;
}
let kept = null;
/** The one pair there is: as the helper made it (`put`), or made here at once. */
const putStreets = (made) => void (kept = made);
exports.putStreets = putStreets;
function streets() {
    if (kept !== null)
        return kept;
    const work = streetSteps();
    for (;;) {
        const step = work.next();
        if (step.done === true)
            return (kept = step.value);
    }
}
