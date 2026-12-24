/*
 * THE EVENING's sky, a commit's beside this tree's, both switched on: the same pictures, cell for cell. Its three places, moving and at rest, and an evening gone through (the suns from high to long set), with READ off and on.
 *   node Temp/SECOND-SUNS/same-evening.cjs <commit> [--place 0] [--size 384x216] [--plant]     --plant: one step of the glow a hair off in this tree, which must be seen
 */
'use strict';
const path = require('node:path');
const { build, open, stand, PLACES, TMP } = require('./laptop.cjs');
const opt = (k, d) => { const i = process.argv.indexOf(`--${k}`); return i > 0 ? process.argv[i + 1] : d; };
(async () => {
  const outs = ['second-suns-main', 'second-suns-out'].map((f) => path.join(TMP, f));
  await Promise.all([build(process.argv[2], outs[0]), build(null, outs[1])]);
  // (The sun's path on the sea has its own colour now, on purpose: as it was, for this.)
  const G = path.join('terrain', 'globe.js'), as = [[G, 'if (evening || (v.inks === undefined && (0, sunair_1.evenings)())) {', 'if (evening) {']];
  const patches = process.argv.includes('--plant') ? [[path.join('terrain', 'sunair.js'), 'exports.STEPS = 14;', 'exports.STEPS = 14.002;'], ...as] : as;
  let [pictures, cells, other, worst] = [0, 0, 0, 0];
  for (const [i, p] of PLACES.entries()) {
    if (opt('place', '') !== '' && Number(opt('place', '')) !== i) continue;
    for (const [W, H] of opt('size', '384x216,601x323').split(',').map((s) => s.split('x').map(Number))) for (const read of [false, true]) {
      const [a, b] = outs.map((o, n) => { const M = open(o, n === 1 ? patches : []); M.AIR.EVENING.on = true; return stand(M, p, W, H, read, true); });
      const [from, seen] = [pictures, other];
      const both = (...f) => { a.frame(...f); b.frame(...f); let n = 0; for (let k = 0; k < a.pixels.length; k += 1) if (a.pixels[k] !== b.pixels[k]) n += 1; pictures += 1; cells += a.pixels.length; other += n; worst = Math.max(worst, n); };
      for (let n = 0; n < 50; n += 1) both(n, true);
      for (let n = 0; n < 12; n += 1) both(n, false);
      // (The world's time run on and back by minutes: its suns from well up to long under.)
      for (let n = -40; n <= 40; n += 2) { both(n + 60, true, p.sec + n * 0.25); both(n + 60, false, p.sec + n * 0.25); }
      console.log(`${p.name}, ${W}x${H}${read ? ', READ on' : ''}: ${pictures - from} pictures, ${other - seen} cells other; its suns ${b.words()}`);
    }
  }
  console.log(`SAME EVENING: ${other} of ${cells} cells other in ${pictures} pictures (${worst} in the worst)`);
  process.exit(other === 0 ? 0 : 1);
})();
