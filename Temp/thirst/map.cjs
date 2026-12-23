// The ground from straight above, kind by kind, off the site's own tiles: `n` samples a side at a tile's depth, round a place. Off beside on.
//   node Temp/thirst/map.cjs <out.png> [level] [kind:nth ...]
const { load, worldOf } = require('../terrain-readable/lib.cjs'); const { grower } = require('../who-lives-where/measure.cjs'); const sharp = require('sharp');
const INK = { GRASS: [96, 140, 70], SAVANNA: [150, 158, 74], HOT_DESERT: [214, 176, 120], COLD_DESERT: [198, 184, 156], FOREST: [44, 92, 50], BOREAL: [40, 80, 70], JUNGLE: [24, 84, 40], WETLAND: [70, 120, 110], TUNDRA: [150, 150, 130], ROCK: [110, 104, 100], SAND: [236, 214, 150], SNOW: [245, 245, 250], ICE: [220, 235, 245], DUNES: [230, 190, 110], SALT: [250, 245, 235], BELT_3: [122, 151, 92], BELT_2: [147, 162, 113], BELT_1: [173, 173, 135], BELT_HOT_3: [166, 163, 86], BELT_HOT_2: [182, 167, 97], BELT_HOT_1: [198, 172, 109] };
const inkOf = (L, b, lit) => { if (L.T.isSea(b)) return [60, 100, 170]; const c = INK[L.T.BIOME_NAMES[b]] ?? [200, 0, 200]; return c.map((v) => Math.max(0, Math.min(255, v * lit))); };
/** Places in the belt, by the two kinds within a wave of each other from afar and slope; apart from one another. */
function belts(L, w, { least = 0.003, most = 0.02, many = 4, apart = 0.25, slope = null } = {}) {
  const pts = L.T.fibonacci(40000); const out = []; const B = L.T.BIOME; const wide = { stream: 0, lake: 0, sea: 0, up: 1, run: () => 1, fp: 0.004 };
  const green = new Set([B.GRASS, B.SAVANNA]), bare = new Set([B.HOT_DESERT, B.COLD_DESERT]);
  for (let n = 0; n < 40000 && out.length < many; n += 1) {
    const k = (n * 7919) % 40000; const p = [pts[k * 3], pts[k * 3 + 1], pts[k * 3 + 2]]; if (L.T.sample(w, ...p, 0.004, true) < 0.01) continue; const s = L.T.slopeOfOut(); if (s < least || s > most) continue;
    if (out.some((o) => Math.hypot(...o.map((v, i) => v - p[i])) < apart)) continue;
    let g = 0, b = 0, all = 0; for (let j = -2; j <= 2; j += 1) for (let i = -2; i <= 2; i += 1) { const e = [p[2], 0, -p[0]], l = Math.hypot(...e) || 1; const u = e.map((v) => v / l), v = [p[1] * u[2], p[2] * u[0] - p[0] * u[2], -p[1] * u[0]]; const q = p.map((c, m) => c + (u[m] * i + v[m] * j) * 0.007), r = Math.hypot(...q).valueOf(), t = q.map((c) => c / r); const h = L.T.sample(w, ...t, 0.004, true); if (h < 0) continue; const kind = L.T.biomeAt(w, ...t, h, L.T.slopeOfOut() * 3, 0.5, wide); all += 1; if (green.has(kind)) g += 1; if (bare.has(kind)) b += 1; }
    if (g >= 7 && b >= 7 && g + b >= 23) out.push(p);
  }
  return out;
}
/** A square of `side` tiles round a place, as pixels. */
function square(L, w, net, p, level, side) {
  const g = grower(L, w, net); L.TL.faceOf(...p); const [f, a, b] = L.TL.FA; const N = 1 << level, i0 = Math.min(N - side, Math.max(0, Math.floor(((a + 1) / 2) * N - side / 2))), j0 = Math.min(N - side, Math.max(0, Math.floor(((b + 1) / 2) * N - side / 2))); const n = side * 16; const kinds = new Uint8Array(n * n), lit = new Float32Array(n * n);
  const V = new Float64Array(3), W = new Float64Array(3); L.TL.facePoint(f, a, b, V); L.TL.facePoint(f, a + 0.01, b, W); const d = [0, 1, 2].map((m) => (W[m] - V[m]) * 100);
  for (let j = 0; j < side; j += 1) for (let i = 0; i < side; i += 1) { const t = g.tile(f, level, i0 + i, j0 + j); for (let y = 0; y < 16; y += 1) for (let x = 0; x < 16; x += 1) { const k = y * 17 + x, o = (n - 1 - (j * 16 + y)) * n + i * 16 + x; kinds[o] = t.biome[k]; lit[o] = 1 + Math.max(-0.35, Math.min(0.35, (d[0] * t.slope[k * 3] + d[1] * t.slope[k * 3 + 1] + d[2] * t.slope[k * 3 + 2]) * -0.02)); } }
  return { kinds, lit, n, f, i0, j0 };
}
module.exports = { belts, square, inkOf };
if (require.main === module) (async () => {
  const [out, lv = '8', ...which] = process.argv.slice(2); const level = Number(lv); const L = load({ plants: process.env.LONG ? [['grown/thirst.ts', 'LONG = 0.0028;', `LONG = ${process.env.LONG};`]] : [] }); L.LIFE.GROWN.on = true; const rows = [];
  const flat = process.env.FLAT === '1';
  for (const id of which.length ? which : ['temperate:0', 'temperate:2']) {
    const [kind, nth] = id.split(':'); const pair = [false, true].map((on) => { L.LIFE.GROWN.thirst.on = on; const { w } = worldOf(L, kind, Number(nth)); const net = L.T.makeRivers(w); L.T.bakeRiversSome(net, Infinity); return { w, net }; });
    for (const p of belts(L, pair[0].w, flat ? { least: 0, most: 0.0012, many: 2 } : { many: 2 })) rows.push(pair.map(({ w, net }) => square(L, w, net, p, level, 24)));
  }
  const n = rows[0][0].n, G = 8, px = Buffer.alloc((rows.length * (n + G)) * (2 * n + G) * 3, 20); const wide = 2 * n + G;
  rows.forEach((r, ri) => r.forEach((s, si) => { for (let y = 0; y < n; y += 1) for (let x = 0; x < n; x += 1) px.set(inkOf(L, s.kinds[y * n + x], s.lit[y * n + x]), ((ri * (n + G) + y) * wide + si * (n + G) + x) * 3); }));
  await sharp(px, { raw: { width: wide, height: rows.length * (n + G), channels: 3 } }).png().toFile(out); console.log(rows.length, 'rows', n);
})();
