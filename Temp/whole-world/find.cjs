// Where to go down: node Temp/whole-world/find.cjs [spots]. For each good place of the ball: the 780 m step grown there, its fit, its best small river, and a map.
const fs = require('node:fs'), path = require('node:path'), png = require('../valley/png.cjs'), T = require('./ladder.cjs');
const { INKS } = require('../paper-fits/inks.cjs'), { clamp } = require('../valley/num.cjs');
const OUT = path.join(__dirname, '..', 'paper-fits', 'out'); fs.mkdirSync(OUT, { recursive: true });
const NAMES = ['SOIL', 'CRUST', 'MOSS', 'GRASS', 'NEEDLE', 'BROADLEAF', 'MARSH', 'SNOW', 'ROCK'];
const { rainLand } = require('../paper-fits/rain-land.cjs');
const first = rainLand('temperate', 11), spots = first.spots(Number(process.argv[2] ?? 5));
spots.forEach((q0, s) => {
  let t = performance.now(); const B = T.base('temperate', 11, q0); console.log(`spot ${s}`, q0.map((v) => v.toFixed(4)).join('/'), 'ball read in', Math.round(performance.now() - t), 'ms');
  B.rivers = T.countryRivers(B, 420000, 3e9); const A = T.finer(B, { name: '780 m', n: 768, cell: 780, cx: 0, cy: 0, seed: 501, least: 1.1e8 });
  console.log(JSON.stringify(T.fit(B, A)));
  // Small rivers on their way to a great one, in green land with height beside them.
  const n = A.n, best = [];
  for (let j = 200; j < n - 200; j += 1) for (let i = 200; i < n - 200; i += 1) {
    const k = j * n + i, a = A.area[k]; if (a < 2e8 || a > 6e8 || A.Z[k] <= 20) continue;
    let q = k, d = 0; while (A.area[q] < 4e9 && d < 60 && A.to[q] !== q) { q = A.to[q]; d += 1; } if (d < 7 || d > 28 || A.area[q] < 4e9) continue;
    let hi = [0, 0]; for (let b = -5; b <= 5; b += 1) for (let c = -5; c <= 5; c += 1) { const z = A.Z[k + b * n + c] - A.Z[k]; if (z > hi[0]) hi = [z, Math.atan2(b, c)]; }
    const x = A.x0 + i * 780, y = A.y0 + j * 780, kind = B.W.kind(B.M.on(x, y), 0.0002), fall = (A.Z[k] - A.Z[q]) / (d * 780); if (NAMES[kind] !== 'GRASS' && NAMES[kind] !== 'BROADLEAF') continue;
    best.push({ mark: Math.min(hi[0], 700) + (kind === 3 ? 150 : 0) - Math.abs(fall - 0.004) * 2e4 - Math.hypot(x, y) / 2000, x, y, z: Math.round(A.Z[k]), basin_km2: Math.round(a / 1e6), to_great_km: Math.round(d * 0.78), beside_m: Math.round(hi[0]), fall: +fall.toFixed(4), kind: NAMES[kind] });
  }
  best.sort((p, q) => q.mark - p.mark); console.log(JSON.stringify(best.filter((b, i) => i === 0 || best.slice(0, i).every((o) => Math.hypot(o.x - b.x, o.y - b.y) > 9000)).slice(0, 5)));
  const px = new Uint32Array(n * n); for (let j = 0; j < n; j += 1) for (let i = 0; i < n; i += 1) { const k = j * n + i, z = A.Z[k], g = z > 0 && i > 0 && j > 0 ? (A.Z[k] - A.Z[k - 1] - (A.Z[k] - A.Z[k - n])) / 780 : 0; const c = z <= 0 ? INKS.SEA : A.area[k] > 1.1e8 ? INKS.WATER : INKS[NAMES[B.K[clamp(Math.round((A.y0 + j * 780 - B.y0) / B.cell), 0, B.n - 1) * B.n + clamp(Math.round((A.x0 + i * 780 - B.x0) / B.cell), 0, B.n - 1)]] ?? 'SOIL'] ?? INKS.SOIL, l = z <= 0 || A.area[k] > 1.1e8 ? 1 : clamp(1 + g * 3, 0.45, 1.6), v = c.map((u) => Math.min(255, u * l)); px[(n - 1 - j) * n + i] = (0xff000000 | (v[2] << 16) | (v[1] << 8) | v[0]) >>> 0; }
  best.slice(0, 1).forEach((b) => { const i = Math.round((b.x - A.x0) / 780), j = n - 1 - Math.round((b.y - A.y0) / 780); for (let d = 8; d < 20; d += 1) for (const [a, c] of [[d, 0], [-d, 0], [0, d], [0, -d]]) px[(j + c) * n + i + a] = 0xffffffff; });
  png(path.join(OUT, `find-${s}.png`), px, n, n);
});
