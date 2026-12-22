// DROWNED and SALT WORLDS: places worth a look (a great ring's edge, a small stack, a pan's shore), as unit points.
const D = require('./old-draw.cjs');
const { T } = D;
const [k, p] = process.argv.slice(2).map(Number);
const s = D.subject(k, p);
const w = s.world;
const pts = T.fibonacci(200000);
const sun = D.unit([-0.7, 0.3, 0.65]);
const got = { sand: [], stack: [], bench: [], pan: [] };
const count = {};
for (let n = 0; n < 200000; n += 1) {
  const q = [pts[n * 3], pts[n * 3 + 1], pts[n * 3 + 2]];
  const h = T.sample(w, ...q, 0.004, true);
  const b = T.BIOME_NAMES[T.biomeAt(w, ...q, h, T.slopeOfOut() * 3, 0.5)];
  count[b] = (count[b] ?? 0) + 1;
  const mu = q[0] * sun[0] + q[1] * sun[1] + q[2] * sun[2];
  if (mu < 0.35 || mu > 0.75) continue;
  if (h > 0.6 && w.kind === 'drowned') got.stack.push([h, q]);
  if (b === 'SAND') got.sand.push([h, q]);
  if (w.kind === 'salt' && h > 0.02 && h < 0.03) got.bench.push([h, q]);
}
console.log(Object.entries(count).sort((a, b) => b[1] - a[1]).map(([b, n]) => `${b} ${(n / 2000).toFixed(1)}`).join(', '));
for (const [k2, l] of Object.entries(got)) for (let n = 0; n < Math.min(3, l.length); n += 1) { const [h, q] = l[Math.floor((n * l.length) / 3)]; console.log(k2, h.toFixed(3), q.map((v) => v.toFixed(5)).join(',')); }
