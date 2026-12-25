// WALLS BETWEEN SAMPLES, LEVEL BY LEVEL: node Temp/land-bones/walls-levels.cjs PLACE OUT NAME '{"wet":true}'      the words of ARRIVES as given, rain and seas, within 19 km (5 km at 24 m).
// jumps: ground that climbs more than 1, and more than 1.6, from one sample to the next, in 100; the five greatest, with what the level above says of the climb there. told: each four by four's mean against the level above, both read at the wider distance: how much of it is over 0.36 and over 0.56 above (`said`) and here (`kept`).
const fs = require('node:fs'), path = require('node:path'), X = require('./lib.cjs'), R = X.R, [who, OUT, name, words = '{}'] = process.argv.slice(2); fs.mkdirSync(OUT, { recursive: true });
const PLACES = { town: ['temperate:8', [-0.8617041, -0.2555291, 0.438373]], tables: ['temperate:8', [-0.943654, 0.2801845, 0.1761076]], fall: ['temperate:3', [-0.5178651, -0.4261627, -0.7417554]] };
const P = PLACES[who], q = X.unit(P[1]), L = X.open({ bones: true }), SW = L.get(path.join(L.bench.TERRAIN, 'grown', 'bones-switch.ts')); Object.assign(SW.ARRIVES, JSON.parse(words));
const W = X.world(L, P[0]), S = L.ball.SIZE.map((v) => v * R), out = { who, name, levels: [] };
const sheet = (l, km) => { const n = Math.floor((2 * km * 1000) / S[l]) | 1, z = X.square(L, W, q, l, n, S[l]); return { n, s: S[l], z, at: (x, y) => L.grid.read(z, n, x / S[l] + (n - 1) / 2, y / S[l] + (n - 1) / 2) }; };
const A = { 2: sheet(2, 40), 3: sheet(3, 30), 4: sheet(4, 24), 5: sheet(5, 21), 6: sheet(6, 5.6) };
const mean = (g, x, y) => { let m = 0; for (let b = -1.5; b <= 1.5; b += 1) for (let a = -1.5; a <= 1.5; a += 1) m += g.at(x + a * g.s, y + b * g.s) / 16; return m; };
for (const l of [3, 4, 5, 6]) {
  const g = A[l], p = A[l - 1], n = g.n, c = (n - 1) / 2, r = l === 6 ? 5000 : 19000; let all = 0, one = 0, far = 0; const top = [];
  for (let y = 1; y < n - 1; y += 1) for (let x = 1; x < n - 1; x += 1) {
    if (Math.hypot(x - c, y - c) * g.s > r) continue; const k = y * n + x; if (g.z[k] <= 0) continue; all += 1;
    const dx = Math.abs(g.z[k + 1] - g.z[k]), dy = Math.abs(g.z[k + n] - g.z[k]), d = Math.max(dx, dy); if (d > g.s) one += 1; if (d > 1.6 * g.s) far += 1;
    if (d > 0.8 * g.s) top.push([d, (x - c) * g.s, (y - c) * g.s, dx >= dy]);
  }
  top.sort((a, b) => b[0] - a[0]); const five = []; for (const t of top) { if (five.length === 5) break; if (five.some((o) => Math.hypot(o[1] - t[1], o[2] - t[2]) < g.s * 12)) continue; five.push(t); }
  const w = p.s, st = Math.max(w, 200), rr = r - 2 * w, said = [], kept = []; for (let y = -rr; y <= rr; y += st) for (let x = -rr; x <= rr; x += st) { if (Math.hypot(x, y) > rr) continue; const f = (h) => Math.hypot(h(x + w, y) - h(x - w, y), h(x, y + w) - h(x, y - w)) / (2 * w); said.push(f(p.at)); kept.push(f((a, b) => mean(g, a, b))); }
  const over = (v, t) => +((100 * v.filter((s) => s > t).length) / v.length).toFixed(1);
  out.levels.push({ sample_m: Math.round(g.s), over_1_and_1_6: [one, far].map((v) => +((100 * v) / all).toFixed(3)), greatest: five.map(([d, x, y, east]) => ({ m: Math.round(d), climb: +(d / g.s).toFixed(2), told: +(Math.abs(east ? p.at(x + w, y) - p.at(x - w, y) : p.at(x, y + w) - p.at(x, y - w)) / (2 * w)).toFixed(2), at: [Math.round(x), Math.round(y)] })), said_036_056: [over(said, 0.36), over(said, 0.56)], kept_036_056: [over(kept, 0.36), over(kept, 0.56)] });
}
fs.writeFileSync(path.join(OUT, `wl-${who}-${name}.json`), JSON.stringify(out));
