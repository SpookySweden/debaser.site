// node samples.cjs: how many samples the map lays, and how long that alone takes, at five moments (the quick one of five).
const { sky, D, load } = require('./kit.cjs');
const { spreadAt } = load('cyclical/cosmology.js');
D.DARK.look = 'layer';
for (const [f, z] of [[0.13, 0], [0.45, 0], [0.45, 1], [0.7, 0], [0.78, 0]]) {
  const s = sky({ f, cam: { x: 0.5, y: 0.25, z: z || 1 / spreadAt(f) } });
  s.draw();
  const { goo } = s.state.cycle;
  const r = s.state.rails;
  const near = (d, span) => d - span * Math.round(d / span);
  const S = 646 * (z || 1 / spreadAt(f)) * spreadAt(f);
  const long = [];
  for (let i = 0; i < goo.n; i += 1) { const b = (i % goo.cols) + 1 < goo.cols ? i + 1 : i + 1 - goo.cols; if (r.gooIn[i] + r.gooIn[b] === 0) long.push(Math.hypot(near(r.gooX[b] - r.gooX[i], 1), near(r.gooY[b] - r.gooY[i], 0.5)) * S); }
  long.sort((a, b) => a - b);
  let best = 1e9;
  for (let i = 0; i < 5; i += 1) { s.move(33); const a = process.hrtime.bigint(); s.draw(); best = Math.min(best, Number(process.hrtime.bigint() - a) / 1e6); }
  console.log(`f ${f} z ${(z || 1 / spreadAt(f)).toFixed(2)}: a patch's side in cells, middling ${long[long.length >> 1].toFixed(1)}, 1 in 10 over ${long[Math.floor(long.length * 0.9)].toFixed(1)}, 1 in 100 over ${long[Math.floor(long.length * 0.99)].toFixed(1)}; quickest whole frame ${best.toFixed(0)} ms`);
}
