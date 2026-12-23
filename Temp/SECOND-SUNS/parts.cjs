/* SECOND SUNS 6: the evening sky of part 5 (b4df3223) with one thing after another left out, for `laptop.cjs --also b4df3223 --of also --parts`: what each leaves the picture costing says what it cost. */
const [G, A] = ['terrain/globe.js', 'terrain/sunair.js'].map((f) => f.split('/').join(require('node:path').sep));
module.exports = [
  ['no glow in the sky', [G, 'const glowBlock = (xs, xe, ys, ye, s00) => {', 'const glowBlock = (xs, xe, ys, ye, s00) => {\n return;']],
  ['...laid on, not coloured', [A, 'function lit(c, bayer) {', 'function lit(c, bayer) {\n return c;']],
  ['no streaks', [A, 'function layers(x, y, z, over) {', 'function layers(x, y, z, over) {\n return 0;']],
  ['no glow in the clouds', [G, 'c1 = (0, sunair_1.alight)(c1, glowIn(s00, (x - xs) / SN, fv, m)', 'if (false) c1 = (0, sunair_1.alight)(c1, glowIn(s00, (x - xs) / SN, fv, m)']],
  ['no cells at the horizon', [G, 'glowCell(x, y);\n                            if (deckIn', 'if (false) glowCell(x, y);\n                            if (deckIn']],
  ['none of it', [G, 'const glowing = (0, sunair_1.glows)();', 'const glowing = 0;']],
];
