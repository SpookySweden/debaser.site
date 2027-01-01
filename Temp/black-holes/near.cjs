// How two holes of the live map come together before they begin to circle: how far apart (in both half widths), and for how long. node Temp/black-holes/near.cjs <from> <to>
'use strict';
const { page } = require('./kit.cjs');
const [from, to] = process.argv.slice(2).map(Number);
for (let N = from; N < to; N += 1) {
  const p = page(true, N, 20);
  const { cycle } = p.state.cosmos;
  const { discAcross } = p.own.lib('cyclical/rim-look.ts');
  for (const u of p.map.bodiesOf(cycle).unions) {
    if (u.at < 0.3 || u.at > 0.74) continue;
    const say = [];
    for (const s of [240, 120, 60, 30, 15, 5, 0]) {
      const f = u.at - s / 600;
      const [a, b] = [p.map.bodyAt(cycle, u.a, f, false, null, true), p.map.bodyAt(cycle, u.b, f, false, null, true)];
      const near = (d, span) => d - span * Math.round(d / span);
      say.push(`${s}s ${((Math.hypot(near(a.x - b.x, 1), near(a.y - b.y, 0.5)) * p.own.spreadAt(f)) / (discAcross(a.mass) * a.grown + discAcross(b.mass) * b.grown)).toFixed(2)}`);
    }
    console.log(`NEAR ${N} ${(u.at * 60).toFixed(2)} same way ${u.a.plane.by * u.b.plane.by > 0}: ${say.join(', ')}`);
  }
}
