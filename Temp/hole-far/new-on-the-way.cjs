/* What is new on each roll of the way: which rolls bring something, and which bring nothing.   node Temp/hole-far/new-on-the-way.cjs [way]
 * New: a sun or a star of the crowd that one comes past (it slides over the edge and is gone), or the hole's own: its light, its bending. */
const K = require('./kit.cjs');
const way = Number(process.argv[2] ?? 1);
const L = K.open({ on: true, way });
const p = K.into(L, { nth: Number(process.env.NTH ?? 3), hour: 20, kind: process.env.KIND ?? 'spiral' });
K.stand(p, K.nearest(p)[0].k, { aside: 0.3 });
const c = K.heartCell(p);
p.env.pointer = { x: Math.round(c.x), y: Math.round(c.y), down: false };
p.env.still = true; p.step(2);
// (By true place, not by the picture's edge: the view turns slowly by itself, and a few far ones cross the edge for that alone.)
const suns = p.sky.systems.map((q) => Math.hypot(q.x, q.y, q.z));
const g = p.sky.portrait.grains, grains = Array.from({ length: g.n }, (_, i) => Math.hypot(g.x[i], g.y[i], g.z[i]));
const { grand } = L.of('starfieldplus/grand');
const between = (list, a, b) => list.filter((d) => d >= a && d < b).length;
const rows = [];
let was = p.off();
for (let r = 1; r < 130; r += 1) {
  p.act('wheel-in'); p.step(1); p.draw();
  const now = p.off();
  rows.push({ r, gone: between(suns, now, was), passed: between(grains, now, was), left: between(grains, 0, now), hole: grand.drawn ? 'the hole' : grand.on ? 'the sky bends' : '', said: p.said() });
  was = now;
  if (/^AT THE HEART/.test(p.said())) break;
}
for (const { r, gone, passed, left, hole, said } of rows) console.log(String(r).padStart(3), said.split(' · ')[0].padEnd(26), `suns gone ${gone}`.padEnd(13), `stars passed ${passed}`.padEnd(20), `still ahead ${left}`.padEnd(18), hole);
const empty = rows.filter((x) => x.gone + x.passed < 3 && x.hole === '').map((x) => x.r);
console.log(`way ${way}: ${rows.length} rolls; nothing new (under three stars go by, no hole yet) on ${empty.length}: ${empty.join(' ')}`);
