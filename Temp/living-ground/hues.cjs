// Which worlds there are, and how their air dyes them (hue.ts): node Temp/living-ground/hues.cjs
const { makeLoader, ROOT, TERRAIN } = require('../terrain-bake2/loader.cjs'); const path = require('node:path');
const get = makeLoader(); const SF = path.join(ROOT, 'app/lib/backdrops/starfieldplus');
const P = get(path.join(TERRAIN, 'planet.ts')), H = get(path.join(TERRAIN, 'hue.ts')), Bo = get(path.join(SF, 'bodies.ts')), U = get(path.join(SF, 'universe.ts'));
const n = {};
for (const s of Bo.makeBodies(U.makeUniverse())) for (const b of s.bodies) {
  if (b.kind === 'gas' || b.kind === 'anomaly' || b.moon !== -1 || b.planet < 0) continue;
  const w = P.hueWorldOf(b, s.suns[0]); const k = w.kind; n[k] = (n[k] ?? -1) + 1;
  if (n[k] < 14) { const h = H.hueOf(w); console.log(k, n[k], h.look, h.hue.toFixed(2), 'age', h.age.toFixed(2), 'heat', s.suns[0].heat.toFixed(2), 'water', w.water.toFixed(2), 'air', w.thick.toFixed(2)); }
}
