// What nebulae.ts changed after parts 6 and 7 on purpose (coordinator-1211's two reds), laid onto an older copy of it, so the
// "as before part 6" and "as before part 7" claims (check-omega-gaslight-real, check-omega-gasflow-real) still test only what
// those parts add: the budget counted as a cloud is laid (every column and row its span touches), and the far stain in its own
// ink. (The heart's lobes and a bent cloud's area do not reach those scenes: proved by Temp/LIVING-SKY/probe-before.cjs.)
const PAIRS = [
  [
    '    const cost = cells / (p.step * p.step);',
    '    const span = (from, to, size) => Math.max(0, Math.ceil(Math.min(size, to) / p.step) - Math.floor(Math.max(0, from) / p.step) + 1);\n    const cost = span(p.x0, p.x1, w) * span(p.y0, p.y1, h);',
  ],
  [
    '      red[at] = red[at] * keep + r * bright;',
    '      if (far > 0) {\n        const most = Math.max(r, g, bl);\n        const deepen = 1 + 1.2 * far;\n        r = Math.max(0, most - (most - r) * deepen);\n        g = Math.max(0, most - (most - g) * deepen);\n        bl = Math.max(0, most - (most - bl) * deepen);\n      }\n      red[at] = red[at] * keep + r * bright;',
  ],
];

/** The older copy's text with them laid on; throws if one's place is not found (the older copy is not what this expects). */
module.exports = function sinceBefore(text) {
  let out = text.replace(/\r\n/g, '\n');
  for (const [from, to] of PAIRS) {
    if (!out.includes(from)) throw new Error(`since-before: not found in the older nebulae.ts: ${from.trim()}`);
    out = out.replace(from, to);
  }
  // (NO HITCH: `clouds.ts` asks for the noise in pieces; the older copy has it whole.)
  return `${out}\nexport function* cloudNoiseSteps(): Generator<void, Uint8Array, void> { return cloudNoise(); }\n`;
};
