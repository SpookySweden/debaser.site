// The valley as a chart, to look over what the causes made: node Temp/valley/map.cjs out.png [number]
const { kept, FINE, WIDE } = require('./make.cjs'), png = require('./png.cjs');
const L = kept(Number(process.argv[3] ?? 1), console.log), n = 1280, px = new Uint32Array(n * 2 * n), f = FINE;
const put = (x, y, c, l) => { px[y * n * 2 + x] = c.reduce((a, v, i) => a | (Math.max(0, Math.min(255, v * l)) << (i * 8)), 0) >>> 0; };
for (let y = 0; y < n; y += 1) for (let x = 0; x < n; x += 1) {
  const k = (f - 3 - y * 2) * f + x * 2 + 1, gx = (L.Z[k + 1] - L.Z[k - 1]) / 2, gy = (L.Z[k + f] - L.Z[k - f]) / 2, l = 0.35 + 0.9 * Math.max(0, (0.75 + gx * 0.5 + gy * 0.55) / Math.sqrt(1 + gx * gx + gy * gy));
  const so = L.Z[k] - L.S[k], gr = L.G[k] - L.R[k], c = L.snow[k] > 20 ? [220, 225, 240] : so > 0.12 ? [180 - L.wet[k] * 0.42, 150 + 0 * L.wet[k], 70] : L.S[k] - L.G[k] > 0.05 ? [226, 203, 157] : gr > 0.15 ? (L.worn[k] ? [170, 165, 160] : [130, 120, 125]) : [86, 82, 92];
  put(x, y, c, l);
  const i = Math.min(WIDE - 2, Math.max(1, Math.floor((x / n) * WIDE))), j = Math.min(WIDE - 2, Math.max(1, Math.floor((1 - y / n) * WIDE))), q = j * WIDE + i, W = L.wide.Z, ax = (W[q + 1] - W[q - 1]) / 24, ay = (W[q + WIDE] - W[q - WIDE]) / 24;
  put(n + x, y, [150 - L.wide.wet[q] * 0.3, 150, 90], 0.35 + 0.9 * Math.max(0, (0.75 + ax * 0.5 + ay * 0.55) / Math.sqrt(1 + ax * ax + ay * ay)));
}
for (const r of L.reaches) for (const p of r.P) { const x = Math.floor((p.x + 1280) / 2), y = Math.floor((1280 - p.y) / 2); if (x > 0 && y > 0 && x < n - 1 && y < n - 1) { put(x, y, [60, 130, 220], 1); if (r.name === 'river') { put(x + 1, y, [60, 130, 220], 1); put(x, y + 1, [60, 130, 220], 1); } } const u = n + Math.floor(((p.x + L.ox) / (WIDE * 12)) * n), v = Math.floor((1 - (p.y + L.oy) / (WIDE * 12)) * n); if (u > n && v > 0 && u < 2 * n && v < n) put(u, v, [60, 130, 220], 1); }
png(process.argv[2], px, n * 2, n);
const main = L.reaches[0].P; console.log(L.took, 'river', main[0], main[main.length >> 1], main.at(-1));
let [lo, hi] = [1e9, -1e9]; for (const z of L.Z) { if (z < lo) lo = z; if (z > hi) hi = z; } console.log('heights', lo, hi, 'floor', L.floorZ);
