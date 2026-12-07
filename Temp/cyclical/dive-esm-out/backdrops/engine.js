/** A pixel from its three colours. */
export const pixel = (r, g, b, a = 255) => ((a << 24) | (b << 16) | (g << 8) | r) >>> 0;
/** Two pixels mixed: `part` of the way from the first to the second (0 to 1). */
export function mix(from, to, part) {
    const t = Math.min(1, Math.max(0, part));
    const r = (from & 255) + (((to & 255) - (from & 255)) * t);
    const g = ((from >>> 8) & 255) + ((((to >>> 8) & 255) - ((from >>> 8) & 255)) * t);
    const b = ((from >>> 16) & 255) + ((((to >>> 16) & 255) - ((from >>> 16) & 255)) * t);
    return pixel(Math.round(r), Math.round(g), Math.round(b));
}
/** A pixel made darker or lighter: `by` under 1 darkens it. */
export function shade(colour, by) {
    const lit = (v) => Math.min(255, Math.max(0, Math.round(v * by)));
    return pixel(lit(colour & 255), lit((colour >>> 8) & 255), lit((colour >>> 16) & 255));
}
/** A colour round the wheel: `hue` in turns (0 to 1), full strength. For the looks that want every colour. */
export function wheel(hue, light = 1) {
    const h = ((hue % 1) + 1) % 1;
    const part = (shift) => {
        const k = (h * 6 + shift) % 6;
        return Math.round(255 * light * (1 - Math.max(0, Math.min(k, 4 - k, 1))));
    };
    return pixel(part(5), part(3), part(1));
}
/** The dyes a background may ask for, by the names the token files give them. */
export const DYES = [
    'black', 'nigrosine', 'royal-blue', 'daffodil', 'flavine', 'brilliant-pink', 'rose', 'emerald', 'white', 'candy', 'carnation', 'salmon', 'coral',
    'tangerine', 'mint', 'orchid', 'lime', 'ash', 'deep-red', 'deep-green', 'light-red', 'light-blue', 'vellum', 'moon-ink', 'sepia-paper', 'sepia-ink',
];
/** A dye from a palette, or white where the palette lacks it (a check's palette, a token since renamed). */
export const dye = (palette, name) => palette[name] ?? pixel(255, 255, 255);
/** A token's value (`#rrggbb`) as a pixel; null when it isn't one. */
export function pixelFromHex(value) {
    const hex = /^#?([0-9a-f]{6})$/i.exec(value.trim());
    if (hex === null)
        return null;
    const n = parseInt(hex[1], 16);
    return pixel((n >>> 16) & 255, (n >>> 8) & 255, n & 255);
}
