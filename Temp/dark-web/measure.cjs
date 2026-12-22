const { sky, load } = require('./kit.cjs');
const L = load('cyclical/darkweb.js');
for (const f of [0.1, 0.15, 0.25, 0.4, 0.6, 0.75]) {
  const s = sky({ f }); s.draw();
  const { now } = L.layerOf(s.state.cycle, s.state.rails);
  const t = Array.from(now.thick).sort((a, b) => b - a);
  const turn = Array.from(now.tx, (x, i) => Math.hypot(x, now.ty[i])).sort((a, b) => b - a);
  // where light is folded: 1 - d(tx)/dx etc has a negative determinant
  let fold = 0;
  for (let y = 0; y < 128; y += 1) for (let x = 0; x < 256; x += 1) { const g = (a, dx, dy) => (a[((y + dy) & 127) * 256 + ((x + dx) & 255)] - a[((y - dy) & 127) * 256 + ((x - dx) & 255)]) * 128; const xx = 1 - g(now.tx, 1, 0), yy = 1 - g(now.ty, 0, 1), xy = g(now.tx, 0, 1); if (xx * yy - xy * xy < 0) fold += 1; }
  const best = [...now.thick.keys()].sort((a, b) => now.thick[b] - now.thick[a]).slice(0, 400);
  const knots = []; for (const i of best) { const x = (i % 256 + .5) / 256, y = ((i >> 8) + .5) / 256; if (knots.every((k) => Math.hypot(k[0] - x, k[1] - y) > 0.06)) knots.push([+x.toFixed(3), +y.toFixed(3), +now.thick[i].toFixed(1)]); }
  console.log(f, 'thick top', t[0].toFixed(1), '1%', t[328].toFixed(1), '10%', t[3277].toFixed(1), 'mid', t[16384].toFixed(2), 'turn (cells at widest) top', (turn[0] * 646).toFixed(2), '10%', (turn[3277] * 646).toFixed(2), 'folded %', (fold / 327.68).toFixed(2), JSON.stringify(knots.slice(0, 7)));
}
