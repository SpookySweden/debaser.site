const fs = require('fs');
const f = 'app/lib/backdrops/cyclical/cosmology.ts';
const raw = fs.readFileSync(f, 'utf8'); const crlf = raw.includes('\r\n'); let s = raw.replace(/\r\n/g, '\n');
const a = "  if (f < STILL_FROM) return 1 + (WIDTH.widest - 1) * (1 - ease((f - WIDTH.turn) / (STILL_FROM - WIDTH.turn)));\n  return 1;\n}\n";
if (s.split(a).length !== 2) throw new Error('anchor');
s = s.replace(a, a + `
/**
 * GL6b, THE PICTURE SPREADS (his Q5, "(a) You see it spread"): how much further apart the galaxies are drawn than at POINT B,
 * \`widthAt\` between SPREAD_TO and POINT B and 1 elsewhere (the spread and the shrink keep \`scaleAt\`'s own picture). Each galaxy keeps
 * its size: the camera's zoom stays the size zoom, this times it is the place zoom (\`viewAt\`). In steps of 1/512, so the picture
 * moves about a cell at the screen's edge at a time and the goo is not counted afresh every frame. \`SPREAD.on\` false is the way
 * back: 1 everywhere.
 */
export const SPREAD = { on: true, step: 512 };
export function spreadAt(f: number): number {
  if (!SPREAD.on || f < SPREAD_TO || f >= STILL_FROM) return 1;
  return Math.round(widthAt(f) * SPREAD.step) / SPREAD.step;
}
`);
fs.writeFileSync(f, crlf ? s.replace(/\n/g, '\r\n') : s);
console.log('cosmology ok');
