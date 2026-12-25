"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.bright = exports.un = exports.lin = void 0;
exports.lightOfHeat = lightOfHeat;
exports.setBright = setBright;
exports.dayAir = dayAir;
exports.whiteUnder = whiteUnder;
exports.inLight = inLight;
const LIN = Float64Array.from({ length: 256 }, (_, n) => { const x = n / 255; return x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4; });
/** A colour's number (0 to 255) as light, and light as such a number again (not rounded). */
const lin = (v) => { if (v <= 0)
    return 0; if (v >= 255)
    return 1; const n = v | 0; return LIN[n] + (LIN[n + 1] - LIN[n]) * (v - n); };
exports.lin = lin;
const UN = Float64Array.from({ length: 4098 }, (_, n) => { const v = Math.min(1, (n / 4096) ** 2); return 255 * (v <= 0.0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - 0.055); });
const un = (v) => { if (v <= 0)
    return 0; if (v >= 1)
    return 255; const x = Math.sqrt(v) * 4096, n = x | 0; return UN[n] + (UN[n + 1] - UN[n]) * (x - n); };
exports.un = un;
const bright = (c) => 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
exports.bright = bright;
const clamp = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);
const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const OURS = 0.4;
const kelvin = (heat) => 3200 * 4.4 ** heat;
const WAVE = [0.61, 0.55, 0.465];
function raw(heat) {
    const k0 = kelvin(OURS), d = 14388 * (1 / (k0 * (kelvin(heat) / k0) ** 1.05) - 1 / k0), of = (w) => Math.exp(-d / w), g = of(WAVE[1]);
    const gas = 1 - smooth(3900, 3150, kelvin(heat));
    return { light: [of(WAVE[0]) / g, 0.6 + 0.4 * gas, (of(WAVE[2]) / g) * (0.72 + 0.28 * gas)], violet: of(0.42) / g };
}
/** The light on the ground as the eye has it: a thing's own colour is multiplied by it. */
function lightOfHeat(heat) {
    const l = raw(heat).light.map((v) => v ** (2 / 3)), y = (0, exports.bright)(l);
    return [l[0] / y, l[1] / y, l[2] / y];
}
/** A colour's hue at so much light; what a channel can't give goes toward white. */
function setBright(c, y) {
    const k = y / Math.max(1e-6, (0, exports.bright)(c)), v = [c[0] * k, c[1] * k, c[2] * k], m = Math.max(...v);
    if (m <= 1)
        return v;
    const f = (m - 1) / (m - y);
    return [v[0] + (y - v[0]) * f, v[1] + (y - v[1]) * f, v[2] + (y - v[2]) * f];
}
const AIR = [0.661, 1, 1.957];
function scattered(heat) {
    const { light, violet } = raw(heat), s = light.map((l, i) => l * (1 - Math.exp(-0.35 * AIR[i])));
    if (violet > 1)
        s[0] += 0.1 * (violet - 1);
    const m = Math.max(...s);
    return s.map((v, i) => (v / m) ** 1.65 / light[i] ** (1 / 3));
}
const brightOf = (heat) => (heat < OURS ? 0.72 + 0.28 * smooth(-0.05, 0.13, heat) : 1 + 0.12 * smooth(OURS, 1, heat));
/** Today's day sky under another sun; `low` 0 overhead to 1 at the horizon. */
function skyUnder(base, heat, low) {
    const a0 = scattered(heat), b0 = scattered(OURS), y = (0, exports.bright)(base) * brightOf(heat) * (heat < OURS ? 1 - 0.3 * (1 - low) * (1 - smooth(0, 0.3, heat)) : 1);
    const own = base.map((v, i) => (v * a0[i]) / b0[i]), a = setBright(own, y), c = setBright(own, y * Math.max(1, Math.max(...base) / Math.max(...a)) ** 0.55);
    const white = setBright(raw(heat).light, (0, exports.bright)(c)), k = (heat < OURS ? 0.6 : 0.3) * low * smooth(0, 0.3, Math.abs(heat - OURS));
    return [c[0] + (white[0] - c[0]) * k, c[1] + (white[1] - c[1]) * k, c[2] + (white[2] - c[2]) * k];
}
/** Today's sky over a mild world: what the table is worked out on. */
const TOP = [(0, exports.lin)(88), (0, exports.lin)(115), (0, exports.lin)(175)];
const LOW = [(0, exports.lin)(135), (0, exports.lin)(170), (0, exports.lin)(235)];
/** How far a sun is from ours, for a sky's hue: none under one like ours, all of it far from one. */
const farFrom = (heat) => 1 - Math.exp(-(((heat - OURS) / 0.15) ** 2));
const inkOf = (c) => (0xff000000 | (Math.round((0, exports.un)(c[2])) << 16) | (Math.round((0, exports.un)(c[1])) << 8) | Math.round((0, exports.un)(c[0]))) >>> 0;
const lightsOf = (ink) => [(0, exports.lin)(ink & 255), (0, exports.lin)((ink >>> 8) & 255), (0, exports.lin)((ink >>> 16) & 255)];
/** A world's own day air under its sun: ITS HUE TURNS to the table's, its lightness goes as the table's does. (Multiplied by the table's own factors a strong blue came out lavender under a red sun: tried on the bench.) */
function dayAir(ink, heat) {
    const own = lightsOf(ink), k = farFrom(heat), to = skyUnder(TOP, heat, 0.8), y = (0, exports.bright)(own) * ((0, exports.bright)(to) / (0, exports.bright)(skyUnder(TOP, OURS, 0.8)));
    const hue = setBright(to, y), kept = setBright(own, y);
    return inkOf([kept[0] + (hue[0] - kept[0]) * k, kept[1] + (hue[1] - kept[1]) * k, kept[2] + (hue[2] - kept[2]) * k]);
}
/** What the horizon is whitened with: that sun's own white, ours under ours. */
function whiteUnder(white, heat) {
    const w = lightsOf(white), k = farFrom(heat), low = setBright(skyUnder(LOW, heat, 1), 0.62);
    return inkOf([w[0] + (low[0] - w[0]) * k, w[1] + (low[1] - w[1]) * k, w[2] + (low[2] - w[2]) * k]);
}
/** A thing's own colour in that sun's light (its lightness kept under white). */
function inLight(ink, heat) {
    const l = lightOfHeat(heat), c = lightsOf(ink), m = [c[0] * l[0], c[1] * l[1], c[2] * l[2]];
    return inkOf(setBright(m, Math.min(0.86, (0, exports.bright)(m))));
}
