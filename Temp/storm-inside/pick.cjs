// Which moment to set off for a storm: `node Temp/storm-inside/pick.cjs <place> <from> <to> <every>`: the seconds down low in each, how strong, how light.
const B = require('./bench.cjs');
const path = require('node:path');
const OUT = path.join(B.ROOT, 'Temp/storm-inside/out/tree/backdrops');
const [where, from, to, every] = process.argv.slice(2);
const place = where.split(',').map(Number);
const k0 = B.open(OUT, place);
k0.run(Number(from));
for (let at = Number(from); at <= Number(to); at += Number(every)) {
  if (at > Number(from)) k0.run(Number(every));
  const live = k0.s.galaxy.storms.list.filter((o) => !o.over && o.light >= 1 && o.top > 0.1).map((o) => o.name);
  for (const name of live) {
    const k = B.open(OUT, place);
    k.run(at);
    k.act(`storm:${name}`);
    let [low, strong, eyed, lit, first, over] = [0, 0, 0, 0, 0, 0];
    for (let n = 0; n < 1800; n += 10) {
      k.run(10);
      const v = k.s.galaxy.visit;
      const o = k.s.galaxy.storms.list.find((one) => one.name === name && !one.over);
      if (!o || !v || k.s.galaxy.storms.ride === null) break;
      if (!v.terrain || Math.exp(v.terrain.c.lh) > 0.03) continue;
      if (!first) first = n;
      const grid = k.s.galaxy.weather.grids.get(place[1] * 16 + place[2]);
      const sun = Math.sqrt(1 - o.y * o.y) * Math.cos(Math.atan2(o.z, o.x) - grid.sunAt);
      low += 1; over += k.s.galaxy.storms.ride.over; if (o.top > 0.25) strong += 1; if (o.top > 0.33 && sun > 0.1) eyed += 1; if (sun > 0.15) lit += 1;
    }
    if (strong > 20) console.log(where, at, name, `low from ${(first / 60).toFixed(0)}s, ${(low / 6).toFixed(0)}s, strong ${(strong / 6).toFixed(0)}s, eye by day ${(eyed / 6).toFixed(0)}s, lit ${(lit / 6).toFixed(0)}s, over ${(over / low).toFixed(2)}`);
  }
}
