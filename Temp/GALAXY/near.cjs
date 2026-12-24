/* Do the suns one can visit stand where the gas bears suns? The new light at their places against the mean on their own ring, and against the same suns turned round by chance. */
'use strict';
const path = require('node:path'), { read, unitOf } = require('./gas.cjs'), { who } = require('./who.cjs'), { sampler } = require('./light.cjs');
const [, , from = path.join(__dirname, 'maps')] = process.argv;
for (const [name, patch] of [['o', 5974], ['b', 5978], ['c', 5977], ['d', 6032], ['e', 5979]]) {
  if (!require('node:fs').existsSync(path.join(from, `${name}.maps.gz`))) continue;
  const g = who(456, patch), m = read(path.join(from, `${name}.maps.gz`)), b = g.built(), n = b.structure.chart.core, R = b.portrait.radius, at = { blue: sampler(m.blue, m.M), gas: sampler(m.gas, m.M) }, suns = b.systems.slice(0, n).map((s) => ({ r: Math.hypot(s.x, s.z) / R, t: Math.atan2(s.z, s.x) })).filter((s) => s.r > 0.25 && s.r < 1);
  const say = Object.entries(at).map(([k, f]) => { const mean = (turn) => suns.reduce((q, s) => q + f(s.r * Math.cos(s.t + turn), s.r * Math.sin(s.t + turn)), 0) / suns.length, turned = Array.from({ length: 71 }, (_, i) => mean(((i + 1) / 72) * Math.PI * 2)), even = turned.reduce((a, v) => a + v, 0) / 71, here = mean(0); return `${k} ${(here / even).toFixed(2)} times the mean of all turns, better than ${turned.filter((v) => v < here).length} of 71 turns`; });
  console.log(`${patch}: ${suns.length} suns; ${say.join('; ')}`);
}
