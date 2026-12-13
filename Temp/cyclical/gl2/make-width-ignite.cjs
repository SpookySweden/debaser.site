// GL2a: widthAt (GALAXY-LIFE section 6.2, OUT AND BACK) in cosmology.ts, and each patch's lighting time in rails.ts
// (patchRailsOf: the dots' rule, one seeded stream by patch, so the same at every DETAIL).
const fs = require('fs');
const edit = (f, pairs) => {
  const raw = fs.readFileSync(f, 'utf8'); const crlf = raw.includes('\r\n'); let s = raw.replace(/\r\n/g, '\n');
  for (const [a, b] of pairs) { if (s.split(a).length !== 2) throw new Error(f + ': ' + a.slice(0, 70)); s = s.replace(a, b); }
  fs.writeFileSync(f, crlf ? s.replace(/\n/g, '\r\n') : s);
};
edit('app/lib/backdrops/cyclical/cosmology.ts', [
  ["import { STILL_FROM } from './cycle';", "import { RESCALE_FROM, SPREAD_TO, STILL_FROM, ease, scaleAt } from './cycle';"],
  ["export type ActId =", `/**
 * GALAXY-LIFE section 6.2, OUT AND BACK (Luke, 2026-12-13: "Out and back"): the universe's true width, 1 at POINT B. THE SPREAD
 * (to f SPREAD_TO) and THE SHRINK and THE PINCH (from RESCALE_FROM) are \`scaleAt\`'s, his; between them OUT, a quarter of a sine
 * up to WIDEST at THE TURN (f 0.6, EVENT HORIZON), and BACK, the code's \`ease\` down to 1 by POINT B (f STILL_FROM), still at
 * both ends. The true number only: the readout, the merger reach (section 6.4) and the far light read it; the picture's own
 * size is GL6's.
 */
export const WIDTH = { widest: 3, turn: 0.6 };
export function widthAt(f: number): number {
  if (f < SPREAD_TO || f >= RESCALE_FROM) return scaleAt(f);
  if (f < WIDTH.turn) return 1 + (WIDTH.widest - 1) * Math.sin((Math.PI / 2) * ((f - SPREAD_TO) / (WIDTH.turn - SPREAD_TO)));
  if (f < STILL_FROM) return 1 + (WIDTH.widest - 1) * (1 - ease((f - WIDTH.turn) / (STILL_FROM - WIDTH.turn)));
  return 1;
}

export type ActId =`],
]);
edit('app/lib/backdrops/cyclical/rails.ts', [
  ["export type PatchRails = Species & { owner: Int16Array; swallow: Float32Array; unit: number };",
   "export type PatchRails = Species & { owner: Int16Array; swallow: Float32Array; unit: number; ignite: Float32Array };"],
]);
console.log('ok');
