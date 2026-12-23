// Water worlds' strong storms by day: `node Temp/storm-inside/strong.cjs <seed,sys,planet> ...`: when, for how long, how strong, how high its sun.
const B = require('./bench.cjs');
const path = require('node:path');
const OUT = path.join(B.ROOT, 'Temp/storm-inside/out/tree/backdrops');
for (const where of process.argv.slice(2)) {
  const place = where.split(',').map(Number);
  const k = B.open(OUT, place);
  const g = () => k.s.galaxy;
  const seen = new Map();
  for (let n = 0; n < 9000; n += 20) {
    k.run(20);
    const grid = g().weather.grids.get(place[1] * 16 + place[2]);
    for (const o of g().storms.list) if (!o.over && o.light >= 1) {
      const sun = Math.sqrt(1 - o.y * o.y) * Math.cos(Math.atan2(o.z, o.x) - grid.sunAt) * Math.cos(grid.sunNorth) + o.y * Math.sin(grid.sunNorth);
      if (o.top < 0.29 || sun < 0.15) continue;
      const e = seen.get(o.name) ?? { from: n, to: n, top: 0, sun: 0 };
      if (n - e.to > 200) { e.from = n; e.top = 0; }
      Object.assign(e, { to: n, top: Math.max(e.top, o.top), sun: Math.max(e.sun, sun) });
      seen.set(o.name, e);
    }
  }
  console.log(where, [...seen].filter(([, e]) => e.to - e.from > 240).map(([name, e]) => `${name} ${e.from}-${e.to} top ${e.top.toFixed(2)} sun ${e.sun.toFixed(2)}`).join('; '));
}
