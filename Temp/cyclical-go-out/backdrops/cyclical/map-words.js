"use strict";
/**
 * Words on OMEGA's map, in cells (the map is drawn as cells inside the backdrop's thread, so a page label cannot sit on a
 * galaxy as it moves): a plain 3 by 5 capital face, type only, no drawing (art.md: letters, as the readout's are). First for
 * HOME's word beside its rings (the coordinator, 2026-12-12, from Luke's "why is it kinda showing me here like ive got two
 * home galaxies"), then the way to the light (`light-way.ts`); later `HOME · <NAME>` (LIFE-LAYER.md card 1b). Pure: no clock, no Math.random.
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.wordWidth = exports.LETTER = exports.FACE = void 0;
exports.wordCells = wordCells;
/** Each letter as five rows of three cells, `1` lit. Letters not here are left out (a gap the width of one). */
exports.FACE = {
    A: ['010', '101', '111', '101', '101'],
    B: ['110', '101', '110', '101', '110'],
    C: ['011', '100', '100', '100', '011'],
    D: ['110', '101', '101', '101', '110'],
    E: ['111', '100', '110', '100', '111'],
    F: ['111', '100', '110', '100', '100'],
    G: ['011', '100', '101', '101', '011'],
    H: ['101', '101', '111', '101', '101'],
    I: ['111', '010', '010', '010', '111'],
    J: ['001', '001', '001', '101', '010'],
    K: ['101', '101', '110', '101', '101'],
    L: ['100', '100', '100', '100', '111'],
    M: ['101', '111', '111', '101', '101'],
    N: ['110', '101', '101', '101', '101'],
    O: ['010', '101', '101', '101', '010'],
    P: ['110', '101', '110', '100', '100'],
    Q: ['010', '101', '101', '110', '011'],
    R: ['110', '101', '110', '101', '101'],
    S: ['011', '100', '010', '001', '110'],
    T: ['111', '010', '010', '010', '010'],
    U: ['101', '101', '101', '101', '111'],
    V: ['101', '101', '101', '101', '010'],
    W: ['101', '101', '111', '111', '101'],
    X: ['101', '101', '010', '101', '101'],
    Y: ['101', '101', '010', '010', '010'],
    Z: ['111', '001', '010', '100', '111'],
    '0': ['111', '101', '101', '101', '111'],
    '1': ['010', '110', '010', '010', '111'],
    '2': ['110', '001', '010', '100', '111'],
    '3': ['110', '001', '010', '001', '110'],
    '4': ['101', '101', '111', '001', '001'],
    '5': ['111', '100', '110', '001', '110'],
    '6': ['011', '100', '111', '101', '111'],
    '7': ['111', '001', '010', '010', '010'],
    '8': ['111', '101', '111', '101', '111'],
    '9': ['111', '101', '111', '001', '110'],
    '·': ['000', '000', '010', '000', '000'],
    '-': ['000', '000', '111', '000', '000'],
    '.': ['000', '000', '000', '000', '010'],
};
/** A letter's width and height in cells, and the gap between letters. */
exports.LETTER = { w: 3, h: 5, gap: 1 };
/** How wide `text` is drawn, in cells. */
const wordWidth = (text) => (text.length === 0 ? 0 : text.length * (exports.LETTER.w + exports.LETTER.gap) - exports.LETTER.gap);
exports.wordWidth = wordWidth;
/** The cells `text` lights with its top-left at (x, y), on a screen `w` by `h` (those off it left out). */
function wordCells(text, x, y, w, h) {
    const cells = new Set();
    const x0 = Math.round(x);
    const y0 = Math.round(y);
    [...text.toUpperCase()].forEach((ch, n) => {
        const rows = exports.FACE[ch];
        if (rows === undefined)
            return;
        const left = x0 + n * (exports.LETTER.w + exports.LETTER.gap);
        rows.forEach((row, ry) => {
            for (let rx = 0; rx < exports.LETTER.w; rx += 1) {
                const cx = left + rx;
                const cy = y0 + ry;
                if (row[rx] === '1' && cx >= 0 && cx < w && cy >= 0 && cy < h)
                    cells.add(cy * w + cx);
            }
        });
    });
    return cells;
}
