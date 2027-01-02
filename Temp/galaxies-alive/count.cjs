/*
 * GALAXIES THAT LIVE: what the galaxies of a cycle have been through, minute by minute: how many burn times since first light, how much gas is left, how many have met another.
 * Run: node Temp/galaxies-alive/count.cjs [cycle]
 */
'use strict';
const path = require('node:path');
const { loader } = require('../no-hitch/kit.cjs');
const L = loader(path.join(__dirname, '..', '..'));
const R = L('cyclical/rails.ts'), P = L('cyclical/places.ts'), G = L('cyclical/great.ts'), F = L('cyclical/fate.ts');
const n = Number(process.argv[2] || 900);
const cycle = R.makeCycle(0, n, { detail: "high" });
const rails = R.patchRailsOf(cycle), { kind } = P.placesOf(cycle), all = G.meetingsOf(cycle);
const q = (a, p) => a.length ? a[Math.min(a.length - 1, Math.floor(p * a.length))].toFixed(2) : '-';
console.log(`cycle ${n}: ${kind.length} patches, ${all.length} meetings, ${G.keptOf(all, undefined, G.thinOf(n)).length} shown`);
for (const k of [0, 1, 2]) {
  console.log(P.KIND_IDS[k]);
  for (const f of [0.27, 0.3, 0.35, 0.4, 0.45, 0.5, 0.6, 0.7, 0.8]) {
    const x = [], ids = new Set(); let dark = 0, gone = 0;
    for (let i = 0; i < kind.length; i += 1) { if (kind[i] !== k) continue; if (rails.swallow[i] <= f) { gone += 1; continue; } if (rails.ignite[i] > f) { dark += 1; continue; } x.push((f - rails.ignite[i]) / rails.tau[i]); ids.add(i); }
    x.sort((a, b) => a - b); let met = 0; for (const m of all) if (m.start < f) met += (ids.has(m.i) ? 1 : 0) + (ids.has(m.j) ? 1 : 0);
    const share = (t) => ((100 * x.filter((v) => F.gasAt(v) > t).length) / Math.max(1, x.length)).toFixed(0);
    console.log(`  f ${f}  lit ${x.length} dark ${dark} gone ${gone}  burn times 10/50/90%: ${q(x, 0.1)} ${q(x, 0.5)} ${q(x, 0.9)}  gas over half: ${share(0.5)}%  over a fifth: ${share(0.2)}%  over 3%: ${share(0.03)}%  met per galaxy ${(met / Math.max(1, x.length)).toFixed(2)}`);
  }
}
