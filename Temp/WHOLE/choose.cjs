/* Which galaxies of the map stand where on the fabric: node Temp/WHOLE/choose.cjs <out.json>  (places, kinds, how thick it is about each) */
'use strict';
const fs = require('node:fs');
const B = require('./fabric.cjs');
const { lib } = require('../THE-VIEW/load.cjs');
const G = lib('cyclical/galaxies.ts'), n = 456, f = 27 / 60, cycle = B.R.makeCycle(0, n);
B.gather(cycle, { NX: 1024, steps: 32, when: [0.2 * B.C.growthAt(f)], hairs: { more: 1.8, from: 25 }, stick: 4 }, (_, d) => {
  const S = 256, thick = new Float32Array(S * S / 2); for (let i = 0; i < d.x.length; i += 1) thick[Math.min(S / 2 - 1, Math.floor(d.y[i] / 0.5 * S / 2)) * S + Math.min(S - 1, Math.floor(d.x[i] * S))] += 1 / 16;
  const m = cycle.matter, out = [];
  for (let i = 0; i < m.n; i += 1) { const seed = G.galaxySeed(0, n, m, i), kind = G.specOfDot(cycle, m, i, seed).kind, patch = B.R.patchAt(m.qx[i], m.qy[i]), j = Math.floor(((Math.floor(patch / 190) + 0.5) / 95) * 512) * 1024 + Math.floor((((patch % 190) + 0.5) / 190) * 1024); out.push({ i, patch, kind, seed, x: +d.x[j].toFixed(4), y: +d.y[j].toFixed(4), thick: +thick[Math.min(S / 2 - 1, Math.floor(d.y[j] / 0.5 * S / 2)) * S + Math.min(S - 1, Math.floor(d.x[j] * S))].toFixed(1), ignite: cycle.ignite[i], tau: cycle.tau[i] }); }
  fs.writeFileSync(process.argv[2], JSON.stringify(out));
  const good = out.filter((g) => g.kind === 'spiral' && g.thick > 8 && g.thick < 40 && g.x > 0.3 && g.x < 0.7 && g.y > 0.1 && g.y < 0.4 && g.ignite < 0.4);
  console.log(good.length, JSON.stringify(good.slice(0, 30).map((g) => [g.patch, g.x, g.y, g.thick])));
});
