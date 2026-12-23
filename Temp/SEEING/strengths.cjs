/*
 * WEIGHT's web in three strengths at one moment (`LEADS`, `cyclical/darksheet.ts`), each kept as cells. The middle one is what the code has.
 *   HOUR=20 ZOOM=1.7 node Temp/SEEING/strengths.cjs <out folder>
 */
const fs = require('node:fs');
const path = require('node:path');
const P = require('./pictures.cjs');
const { LEADS } = P.L.of('cyclical/darksheet.ts');
const O = P.L.of('cyclical/dive.ts');
const own = { ...LEADS };
const THREE = { gentle: { least: -2.6, most: 2.2, steep: 1, gain: 1.05 }, kept: own, steep: { least: 0, most: 4, gain: 1.7 } };
const p = P.SCENES.web();
fs.mkdirSync(process.argv[2], { recursive: true });
for (const [name, as] of Object.entries(THREE)) {
  Object.assign(LEADS, own, as);
  // (A picture of another size and back: the map kept from the strength before is let go. The first is only its coarse one.)
  P.shot(p, 'weight', 1);
  for (let n = 0; n < 3; n += 1) O.omegaEngine.render(p.st, p.v, new Uint32Array((P.W - 8) * P.H), P.palette, { ...p.env, w: P.W - 8 });
  fs.writeFileSync(path.join(process.argv[2], `strength-${name}.cells`), Buffer.from(P.shot(p, 'weight', 8).buffer));
}
process.exit(0);
