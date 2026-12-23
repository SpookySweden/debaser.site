// What of today's paper is taken out, one thing at a time: what the pops fall by is what that thing made.
const P = 'paper.ts';
module.exports = {
  today: [],
  // The heights at every second cell and not every sixth, and a curve through those.
  'samples 2 apart': [[P, 'export const PAPER_STRIDE = 6;', 'export const PAPER_STRIDE = 2;']],
  'samples 3 apart': [[P, 'export const PAPER_STRIDE = 6;', 'export const PAPER_STRIDE = 3;']],
  // The step between sheets one all over and always (a sixteenth).
  'step held': [[P, 'const step = near <= 0 || tall <= 0 ? apart', 'sStep[s] = -4; const step = near <= 0 || tall <= 0 ? apart'], [P, 'sStep[s] = Math.min(-2.01, 0.5 * Math.log2(plain2 + step * step + Math.min(0.02 * near, seen * seen)));', 'sStep[s] = -3.99;']],
  // Finer ground is there whole as soon as it is there, and by how far off alone.
  'no arriving in time': [[P, 'Math.min(1, Math.max(0, Math.min((sFine[s] / (1 << t.level) - 1) * 2, (v.clock - t.born) / DISSOLVE)))', 'Math.min(1, Math.max(0, (sFine[s] / (1 << t.level) - 1) * 2))']],
  'one light for walls': [[P, 'const tone = lean < 0 ? LIT : DARK;', 'const tone = DARK;'], [P, 'k = toSun < 0 ? LIT : DARK;\n            edges[i] = 1;', 'k = DARK;\n            edges[i] = 1;'], [P, 'if (h - base < face) kind = toSun < 0 ? LIT : DARK;', 'if (h - base < face) kind = DARK;'], [P, 'if (d < heavy * climb) k = toSun < 0 ? LIT : DARK;', 'if (d < heavy * climb) k = DARK;']],
  'no beds': [[P, 'export const STRATA = { on: true };', 'export const STRATA = { on: false };']],
  'no shadows': [[P, 'let cast = !lit ? NONE', 'let cast = true ? NONE'], [P, 'if (lit) cast =', 'if (false) cast =']],
  'height full from 0.1': [[P, 'return t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t);\n}\nconst RISES_FROM', 'return t <= 0 ? 0 : 1;\n}\nconst RISES_FROM']],
  'far ground not coarser': [[P, 'const FLAT_COARSER = 0.8;', 'const FLAT_COARSER = 0;']],
};
