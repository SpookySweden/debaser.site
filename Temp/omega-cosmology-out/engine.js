"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.dye = exports.DYES = exports.pixel = void 0;
exports.mix = mix;
exports.shade = shade;
exports.wheel = wheel;
exports.pixelFromHex = pixelFromHex;
/** A pixel from its three colours. */
const pixel = (r, g, b, a = 255) => ((a << 24) | (b << 16) | (g << 8) | r) >>> 0;
exports.pixel = pixel;
/** Two pixels mixed: `part` of the way from the first to the second (0 to 1). */
function mix(from, to, part) {
    const t = Math.min(1, Math.max(0, part));
    const r = (from & 255) + (((to & 255) - (from & 255)) * t);
    const g = ((from >>> 8) & 255) + ((((to >>> 8) & 255) - ((from >>> 8) & 255)) * t);
    const b = ((from >>> 16) & 255) + ((((to >>> 16) & 255) - ((from >>> 16) & 255)) * t);
    return (0, exports.pixel)(Math.round(r), Math.round(g), Math.round(b));
}
/** A pixel made darker or lighter: `by` under 1 darkens it. */
function shade(colour, by) {
    const lit = (v) => Math.min(255, Math.max(0, Math.round(v * by)));
    return (0, exports.pixel)(lit(colour & 255), lit((colour >>> 8) & 255), lit((colour >>> 16) & 255));
}
/** A colour round the wheel: `hue` in turns (0 to 1), full strength. For the looks that want every colour. */
function wheel(hue, light = 1) {
    const h = ((hue % 1) + 1) % 1;
    const part = (shift) => {
        const k = (h * 6 + shift) % 6;
        return Math.round(255 * light * (1 - Math.max(0, Math.min(k, 4 - k, 1))));
    };
    return (0, exports.pixel)(part(5), part(3), part(1));
}
/** The dyes a background may ask for, by the names the token files give them. */
exports.DYES = [
    'black', 'nigrosine', 'royal-blue', 'daffodil', 'flavine', 'brilliant-pink', 'rose', 'emerald', 'white', 'candy', 'carnation', 'salmon', 'coral',
    'tangerine', 'mint', 'orchid', 'lime', 'ash', 'deep-red', 'deep-green', 'light-red', 'light-blue', 'vellum', 'moon-ink', 'sepia-paper', 'sepia-ink',
];
/** A dye from a palette, or white where the palette lacks it (a check's palette, a token since renamed). */
const dye = (palette, name) => palette[name] ?? (0, exports.pixel)(255, 255, 255);
exports.dye = dye;
/** A token's value as a pixel; null when it isn't one. `#rrggbb`, or `#rgb`: the build shortens `#ffffff` to `#fff` and `#000000` to `#000`. */
function pixelFromHex(value) {
    const hex = /^#?([0-9a-f]{6}|[0-9a-f]{3})$/i.exec(value.trim());
    if (hex === null)
        return null;
    const n = parseInt(hex[1].length === 3 ? hex[1].replace(/./g, '$&$&') : hex[1], 16);
    return (0, exports.pixel)((n >>> 16) & 255, (n >>> 8) & 255, n & 255);
}
