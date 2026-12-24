/* Finds clip 4's seat: spirals near the middle that neither side's law takes before 49:00, and in each the sun from which the least of the galaxy stands before the way the dark comes from. */
'use strict';
const { side, HERE } = require('./side.cjs');
const { inside, dived } = require('./inside.cjs');
const [n, ...dots] = process.argv.slice(2).map(Number);
for (const dot of dots) {
  const s = dived(HERE, { n, minutes: 10, from: 0.5, seat: { dot } });
  const g = s.state.galaxy; const way = s.state.skyWay; const p = g.portrait;
  // the disc's pole, and suns by how far they stand out towards the way
  const suns = g.systems.map((q, k) => ({ k, out: (q.x * way.x + q.y * way.y + q.z * way.z) / p.radius, planets: q.planets.length })).sort((a, b) => b.out - a.out).slice(0, 3);
  console.log(dot, 'way', way.x.toFixed(2), way.y.toFixed(2), way.z.toFixed(2), 'date', (way.date * 60).toFixed(1), 'pole', JSON.stringify(p.nx !== undefined ? [p.nx, p.ny, p.nz] : Object.keys(p).slice(0, 30)), suns.map((q) => `${q.k}:${q.out.toFixed(2)}:${q.planets}`).join(' '));
}
