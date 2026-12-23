// Which places have storms, how strong, day or night: `node Temp/storm-inside/survey.cjs <out>`.
const path = require('node:path');
const B = require('./bench.cjs');
const { sky, loadOf, sceneAt } = require('../weather/place.cjs');
const OUT = process.argv[2] ?? B.compile('tree');
const { engine, values, env } = sky(OUT);
const L = require(path.join(OUT, 'starfieldplus/layers.js'));
const T = require(path.join(OUT, 'starfieldplus/terrain/index.js'));
const s = engine.init(env, values);
for (let seed = 1; seed <= 14; seed += 1) for (let sys = 0; sys < 3; sys += 1) for (let p = 0; p < 6; p += 1) {
  engine.action(s, loadOf(sceneAt(seed, sys, p)), values, env);
  const g = s.galaxy;
  if (g.visit === null) break;
  const body = L.bodiesOf(g.systems)[sys]?.bodies.find((o) => o.planet === p && o.moon === -1);
  if (!body || body.air <= 0) continue;
  const w = body.kind === 'gas' ? null : T.terrainWorld(g.terrain, g.systems, sys, p);
  for (let n = 0; n < 600; n += 1) engine.step(s, values, env);
  const grid = g.weather.grids.get(sys * 16 + p);
  const say = () => g.storms.list.filter((o) => !o.over).map((o) => `${o.name} ${o.top.toFixed(2)} r${o.size.toFixed(2)} ${(o.x * Math.cos(grid.sunAt) + o.z * Math.sin(grid.sunAt)).toFixed(1)}`).join(', ');
  const a = say();
  if (!a) continue;
  for (let n = 0; n < 1800; n += 1) engine.step(s, values, env);
  console.log(seed, sys, p, body.kind, w?.kind ?? '', '|', a, '|', say());
}
