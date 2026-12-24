// How much of each world's pans is what.  node Temp/dried-sea/shares.cjs [--plants json]
const D = require('./lib.cjs'); D.switchOn();
const { load } = require('../terrain-readable/lib.cjs');
const i = process.argv.indexOf('--plants');
const L = load({ plants: i < 0 ? [] : JSON.parse(process.argv[i + 1]) }), B = L.G_BIOME, names = Object.keys(B), pts = L.T.fibonacci(20000), all = {};
for (const { id, w } of D.saltWorlds(L)) {
  const n = {}; let pan = 0;
  for (let k = 0; k < 20000; k += 1) { const [b, h] = D.kindAt(L, w, [pts[k * 3], pts[k * 3 + 1], pts[k * 3 + 2]], 0.004); if (h >= 0) continue; pan += 1; n[names[b]] = (n[names[b]] ?? 0) + 1; }
  console.log(id, 'pan', (pan / 200).toFixed(0) + '%', Object.entries(n).map(([k, v]) => { all[k] = (all[k] ?? 0) + v / pan / 10; return `${k} ${((100 * v) / pan).toFixed(1)}`; }).join('  '));
}
console.log('mean', Object.entries(all).map(([k, v]) => `${k} ${(100 * v).toFixed(1)}`).join('  '));
