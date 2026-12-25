/*
 * SECOND SUNS 6: where an evening sky's time goes: the code with one thing after another left out; what each leaves the picture costing says what it cost.
 *   node Temp/SECOND-SUNS/laptop.cjs --parts                              this tree's sky
 *   node Temp/SECOND-SUNS/laptop.cjs --also part5 --of also --parts       part 5's
 */
const [G, A] = ['terrain/globe.js', 'terrain/sunair.js'].map((f) => f.split('/').join(require('node:path').sep));
const none = ['none of it', [G, 'const glowing = (0, sunair_1.glows)();', 'const glowing = 0;']];
const streaks = ['no streaks', [A, 'function layers(x, y, z, over) {', 'function layers(x, y, z, over) {\n return 0;']];
module.exports = {
  now: [
    ['no glow laid on the sky', [A, 'plain, bi, wide) {', 'plain, bi, wide) {\n return;']],
    ['no net worked out', [A, 'function glowsRow(out, row, gi, until, step, n) {', 'function glowsRow(out, row, gi, until, step, n) {\n for (let at = (row + gi) * GLOWS.length; gi <= until; gi += step, at += step * GLOWS.length) for (let m = 0; m < GLOWS.length; m += 1) out[at + m] = 0.3;\n return;']],
    streaks,
    ['no glow in the clouds', [A, 'const p = ((from[n] + step[n] * j) * COMES[n * TONES + tone] + OFFS[d]) | 0;', 'const p = 0;']],
    ['none by the cell (horizon, core)', [A, 'function litNear(c, d, k, at, t, cores, u, v) {', 'function litNear(c, d, k, at, t, cores, u, v) {\n return c;']],
    none,
  ],
  two: [
    ['no second sun', [G, 'const second = v.second !== undefined', 'const second = read && v.second !== undefined']],
    ['its light not on the ground', [G, 'const twoRow = (bj) => {', 'const twoRow = (bj) => {\n return;']],
    ['its glow not in the sky', [G, 'if (second !== undefined) {\n            // (Each', 'if (false) {\n            // (Each']],
    ['a flat part in each step', [A, 'const SOFT = 1;', 'const SOFT = 0.6;']],
  ],
  also: [
    ['no glow in the sky', [G, 'const glowBlock = (xs, xe, ys, ye, s00) => {', 'const glowBlock = (xs, xe, ys, ye, s00) => {\n return;']],
    ['...laid on, not coloured', [A, 'function lit(c, bayer) {', 'function lit(c, bayer) {\n return c;']],
    streaks,
    ['no glow in the clouds', [G, 'c1 = (0, sunair_1.alight)(c1, glowIn(s00, (x - xs) / SN, fv, m)', 'if (false) c1 = (0, sunair_1.alight)(c1, glowIn(s00, (x - xs) / SN, fv, m)']],
    ['no cells at the horizon', [G, 'glowCell(x, y);\n                            if (deckIn', 'if (false) glowCell(x, y);\n                            if (deckIn']],
    none,
  ],
};
