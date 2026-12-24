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
    ['no net worked out', [G, 'const netAt = (s) => {', 'const netAt = (s) => {\n for (let n = 0; n < glowing; n += 1) GLOW[s * glowing + n] = 0.3;\n return;']],
    streaks,
    ['no glow in the clouds', [A, 'for (let n = 0; n < suns; n += 1) {\n                const p = ((from[n]', 'for (let n = 0; n < 0; n += 1) {\n                const p = ((from[n]']],
    ['none by the cell (horizon, core)', [A, 'function litNear(c, d, k, at, t, cores, u, v) {', 'function litNear(c, d, k, at, t, cores, u, v) {\n return c;']],
    none,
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
