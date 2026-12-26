/* ONE HOLE in a galaxy's middle, as one goes to it: stills. node Temp/one-hole/heart.cjs folder on|off */
'use strict';
const path = require('node:path');
const { loader, omega, SIM } = require('../SPLIT-OMEGA/same-sky.cjs');
const { png, REPO } = require('../THE-VIEW/load.cjs');
const [out, how] = process.argv.slice(2);
const L = loader(REPO);
L.of('cyclical/one-hole.ts').ONE_HOLE.on = how === 'on';
const p = omega(L, {}, { nth: 1, wide: true });
const g = p.sky();
const { grand } = L.of('starfieldplus/grand.ts');
const keep = (name) => { p.run(1, 99); console.log(how, name, 'half width', (g.camera.focal * Math.tan(Math.min(1.5, grand.edge))).toFixed(1), 'cells'); png(path.join(out, `heart-${how}-${name}.png`), p.pixels, 455, 256, 2, 0); };
p.act(L.of('cyclical/dive.ts').TO_HEART ?? 'to-heart');
if (!g.visit?.heart) SIM(L).goToHeart(g, 0, p.gv());
let n = 0;
let last = 0;
// (A picture each time it is half as big again.)
for (let k = 1; k <= 900 && n < 6; k += 1) {
  p.skip(1);
  if (k > 400 && k % 25 === 0) p.act('wheel-in');
  if (k % 6 !== 0) continue;
  p.run(1, 99);
  const r = g.camera.focal * Math.tan(Math.min(1.5, grand.edge));
  if (r > 3 && r > last * 1.7) { last = r; keep(String((n += 1))); }
}
