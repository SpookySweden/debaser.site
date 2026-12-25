"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.under = exports.veilOf = exports.VEIL = exports.SIDE = void 0;
exports.fill = fill;
/**
 * UNDER A STORM'S THICK CLOUD (`inside.ts`): the squares of the picture, `SIDE` cells wide, through which so little of a gas giant's disc is left that a row of it says all.
 * The storm says which they were in the picture before; the disc then draws the first row of each and leaves the rest, and `fill` copies that row down.
 * A file of its own, needing none: `closeup.ts` and `ground.ts` read it, `inside.ts` writes it.
 */
exports.SIDE = 8;
/** The mask, whose it is, the size of the picture it is for, the sky's clock as it was made. */
exports.VEIL = { is: { cols: 0, mask: new Uint8Array(0) }, of: null, w: 0, h: 0, at: NaN, any: false };
/** The mask of the picture just before, if that was this sky's. */
const veilOf = (of, w, h, clock) => (exports.VEIL.any && exports.VEIL.of === of && exports.VEIL.w === w && exports.VEIL.h === h && Math.abs(clock - exports.VEIL.at) < 0.1 ? exports.VEIL.is : null);
exports.veilOf = veilOf;
/** Whether the cell is under it. (Past the last whole square, where the picture is no multiple of `SIDE` wide, none is.) */
const under = (veil, x, y) => (x >> 3) < veil.cols && veil.mask[(y >> 3) * veil.cols + (x >> 3)] === 1;
exports.under = under;
/** The first row of each square copied down over the rest of it. */
function fill(veil, pixels, w) {
    const { mask, cols } = veil;
    for (let b = 0; b < mask.length; b += 1) {
        if (mask[b] !== 1)
            continue;
        const from = ((b / cols) | 0) * exports.SIDE * w + (b % cols) * exports.SIDE;
        for (let y = 1; y < exports.SIDE; y += 1)
            for (let x = 0, o = from + y * w; x < exports.SIDE; x += 1, o += 1)
                pixels[o] = pixels[from + x];
    }
}
