// WHO LIES ON THE LANDING GORGE'S TWO WALLS: node Temp/lit-rock/walls.cjs [level=6] [metres round the landing=4000]. Of ground by its slope (read over 48 m) and by which way it looks: how much each kind has, and how much each LEADS (what a cell shows).
// The sunny side looks at the noon sun: away from the nearer pole. RECORD_AS keeps the told shares of a try apart, as everywhere on this bench.
const W = require('../round-ground/world.cjs'); const LEVEL = +(process.argv[2] ?? 6), ROUND = +(process.argv[3] ?? 4000), AT = [-0.5178650759145166, -0.4261627081493106, -0.7417554242005227];
/** Every dry sample of a level within `round` metres of a place: `each(slope, sun, shares, from, height)`. */
function around(level, at, round, each) {
  const C = W.code(), S = W.RECORD.S, { HALO, RAST, MANY, SIDE, EDGE, K } = S, R = 6371000, t = 4 ** level, step = (2 * R) / t / 128, e = Math.max(1, Math.round(24.3 / step)); let f = 0, top = -1; C.FACES.forEach((F, k) => { const d = C.dot(at, F.slice(0, 3)); if (d > top) { top = d; f = k; } });
  const F = C.FACES[f], a = ((C.dot(at, F.slice(3, 6)) / top + 1) / 2) * t, b = ((C.dot(at, F.slice(6, 9)) / top + 1) / 2) * t, far = round / step / 128, P = [0, 0, 0];
  for (let j = Math.floor(b - far); j <= b + far; j += 1) for (let i = Math.floor(a - far); i <= a + far; i += 1) {
    const n = C.nameOf(level, f, i, j), u = W.RECORD.shares(n), h = W.wideIs(n).h, y0 = (x, y) => C.facePoint(f, -1 + ((i + x / 128) * 2) / t, -1 + ((j + y / 128) * 2) / t, P)[1];
    for (let y = 0; y < 128; y += 1) for (let x = 0; x < 128; x += 1) { if (Math.hypot((i + x / 128 - a) * 128 * step, (j + y / 128 - b) * 128 * step) > round) continue; const o = ((y + EDGE) * SIDE + x + EDGE) * MANY; if (u[o + K.SEA] || u[o + K.FRESH]) continue; const c = (y + HALO) * RAST + x + HALO, gx = (h[c + e] - h[c - e]) / (2 * e * step), gy = (h[c + e * RAST] - h[c - e * RAST]) / (2 * e * step), g = Math.hypot(gx, gy);
      const s = y0(x, y) >= 0 ? 1 : -1, px = s * (y0(x + 1, y) - y0(x - 1, y)), py = s * (y0(x, y + 1) - y0(x, y - 1)), m = Math.hypot(px, py) || 1; each(g, (gx * px + gy * py) / (m * Math.max(1e-6, g)), u, o, h[c]); } }
}
const BANDS = [0.2, 0.35, 0.45, 0.6, 0.8, 9], SIDES = [['sunny', 0.3, 2], ['between', -0.3, 0.3], ['shaded', -2, -0.3]];
function table(level, at, round) {
  const S = W.RECORD.S, { K, leader, WHOLE } = S, rows = {}; around(level, at, round, (g, sun, u, o) => { const b = BANDS.findIndex((v) => g < v); if (b < 1) return; const side = SIDES.find(([, lo, hi]) => sun >= lo && sun < hi)[0]; for (const key of [`${side} ${BANDS[b - 1]}`, ...(g > 0.6 ? [`${side} over 0.6`] : [])]) { const r = (rows[key] ??= { n: 0, has: {}, leads: {} }); r.n += 1; const q = leader(u, o), put = (k, v) => { k = k === 'BROAD' || k === 'NEEDLE' ? 'WOOD' : k; return [k, v]; }; for (let c = 0; c < S.LAND_KINDS; c += 1) if (u[o + c] > 0) { const [k, v] = put(S.KINDS[c], u[o + c] / WHOLE); r.has[k] = (r.has[k] ?? 0) + v; } const [k] = put(S.KINDS[q], 1); r.leads[k] = (r.leads[k] ?? 0) + 1; } }); return rows;
}
module.exports = { around, table, AT };
if (require.main === module) { const rows = table(LEVEL, AT, ROUND), say = (o, n) => Object.entries(o).sort((a, b) => b[1] - a[1]).filter((v) => v[1] / n > 0.005).map(([k, v]) => `${k} ${((100 * v) / n).toFixed(0)}`).join(' '); console.log(`level ${LEVEL}, ${ROUND} m round the landing`); for (const k of Object.keys(rows).sort()) { const r = rows[k]; console.log(k.padEnd(18), String(r.n).padStart(7), ' has', say(r.has, r.n).padEnd(56), ' leads', say(r.leads, r.n)); } W.rest(); process.exit(0); }
