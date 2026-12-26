// Worlds with a great basin and long rays beside it.
const { open, grounds } = require('./lib.cjs'); const L = open(); L.P.PASTS.on = true; const rows = [];
for (const g of grounds(L)) { const w = L.T.makeWorld(g.b, g.sun); if (!w.past) continue; const F = w.past.list.find((e) => e.what === 'flood'); for (const b of w.past.list) if (b.what === 'basin' && b.size > 0.28 && b.size < 0.62 && F && b.at < F.at) { const lv = F.deep + F.px * b.x + F.py * b.y + F.pz * b.z; if (b.ground - b.deep > lv - 0.1) continue; for (const r of w.past.rays) { const c = r.x * b.x + r.y * b.y + r.z * b.z; if (r.long > 0.7 && c < 0.93 && c > 0.35) rows.push([g.b.id, b.size.toFixed(2), 'flood', F.size.toFixed(2), 'ray', r.long.toFixed(2), c.toFixed(2)].join(' ')); } } }
console.log(rows.join('\n'));
