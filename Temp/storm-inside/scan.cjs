// Water worlds with long strong storms by day, slow worlds first in the reading: `node Temp/storm-inside/scan.cjs <from seed> <to seed>`.
const path = require('node:path');
const B = require('./bench.cjs');
const { sky, loadOf, sceneAt } = require('../weather/place.cjs');
const OUT = path.join(B.ROOT, 'Temp/storm-inside/out/tree/backdrops');
const { engine, values, env } = sky(OUT);
const L = require(path.join(OUT, 'starfieldplus/layers.js'));
const T = require(path.join(OUT, 'starfieldplus/terrain/index.js'));
const W = require(path.join(OUT, 'starfieldplus/climate.js'));
const s = engine.init(env, values);
for (let seed = Number(process.argv[2]); seed <= Number(process.argv[3]); seed += 1) for (let sys = 0; sys < 8; sys += 1) for (let p = 0; p < 6; p += 1) {
  engine.action(s, loadOf(sceneAt(seed, sys, p)), values, env);
  const g = s.galaxy;
  if (g.visit === null) break;
  const body = L.bodiesOf(g.systems)[sys]?.bodies.find((o) => o.planet === p && o.moon === -1);
  if (!body || body.air <= 0 || body.kind !== 'rocky') continue;
  const w = T.terrainWorld(g.terrain, g.systems, sys, p);
  if (!w || !['ocean', 'temperate', 'eye'].includes(w.kind)) continue;
  if (w.kind !== 'eye' && body.spin > 0.1) continue;
  // (Its weather alone, stepped straight: no picture, no flight.)
  const c = W.conditionsOf(g.systems, sys, p);
  const grid = W.startClimate(c, 1000, W.offsetOf(p));
  let [strong, most] = [0, 0];
  for (let n = 0; n < 2000; n += 1) {
    W.stepClimate(grid, c, W.offsetOf(p));
    if (n < 1000 || n % 10) continue;
    let top = 0;
    for (let k = 0; k < grid.storm.length; k += 1) {
      const lat = -Math.PI / 2 + (((k / 32) | 0) + 0.5) * Math.PI / 16;
      const sun = Math.cos(lat) * Math.cos(((k % 32) + 0.5) * Math.PI / 16 - grid.sunAt);
      if (sun > 0.2) top = Math.max(top, grid.storm[k]);
    }
    if (top > 0.4) strong += 1;
    most = Math.max(most, top);
  }
  if (strong > 25) console.log(seed, sys, p, w.kind, `spin ${body.spin.toFixed(3)} strong by day ${strong}% of the time, most ${most.toFixed(2)}`);
}
