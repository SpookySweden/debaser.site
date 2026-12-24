/* The site's own galaxies, by the cycle and the patch they are born in: `who(456, 5974)` gives kind, seed, arms, suns, grains, field. */
'use strict';
const { lib } = require('../THE-VIEW/load.cjs');
const cycles = new Map();
function cycleOf(n) { if (!cycles.has(n)) cycles.set(n, lib('cyclical/rails.ts').makeCycle(0, n)); return cycles.get(n); }
function who(n, patch) {
  const R = lib('cyclical/rails.ts'), G = lib('cyclical/galaxies.ts'), S = lib('cyclical/structure.ts'), L = lib('cyclical/layout.ts'), c = cycleOf(n), m = c.matter;
  let dot = -1; for (let i = 0; i < m.n && dot < 0; i += 1) if (R.patchAt(m.qx[i], m.qy[i]) === patch) dot = i;
  const seed = G.galaxySeed(0, n, m, dot), spec = G.specOfDot(c, m, dot, seed);
  return { n, patch, dot, seed, spec, kind: spec.kind, arms: L.armsOf(spec.kind, seed), fate: { ignite: c.ignite[dot], tau: c.tau[dot], swallow: c.swallow[dot] }, built: () => S.buildGalaxy(seed, spec) };
}
module.exports = { who, cycleOf };
if (require.main === module) {
  const [, , n = '456', ...patches] = process.argv;
  if (patches[0] === 'giants') { const S = lib('cyclical/places.ts'), pl = S.placesOf(cycleOf(Number(n))); patches.length = 0; pl.kind.forEach((k, i) => { if (S.KIND_IDS[k] === 'giant' && patches.length < 12) patches.push(i); }); }
  const all = patches.length ? patches.map(Number) : Array.from({ length: 60 }, (_, k) => 5974 + k);
  for (const p of all) { const g = who(Number(n), p), a = g.arms; console.log(p, g.kind, g.seed, `arms ${a.arms} pitch ${a.pitch.toFixed(1)} bar ${a.bar}`, a.each.map((e) => `${e.bright.toFixed(2)}/${e.reach.toFixed(2)}/${e.wander}`).join(' '), `spurs ${a.spurs.length}`, 'lit', (g.fate.ignite * 60).toFixed(1), 'tau', (g.fate.tau * 60).toFixed(1), 'taken', (g.fate.swallow * 60).toFixed(1)); }
}
