// The law from straight above, without the globe: today beside the law, wide and near, for one place a row. node Temp/dunes/map.cjs out.png [half,half]
const B = require('./lib.cjs'); const L = B.load(); const { N, D, T } = L; const sharp = require('sharp'); const M = 420;
const halves = (process.argv[3] ?? '0.05,0.012').split(',').map(Number);
const INK = { [T.BIOME.HOT_DESERT]: [232, 194, 130], [T.BIOME.DUNES]: [232, 194, 130], [T.BIOME.LOOSE_SAND]: [232, 194, 130], [T.BIOME.HALF_SAND]: [220, 182, 124], [T.BIOME.THIN_SAND]: [206, 168, 118], [T.BIOME.BARE]: [192, 154, 110] };
function pick() { const out = {}; for (const w of [...B.worldsOf(L, 'desert', 5), ...B.worldsOf(L, 'eye', 2)]) for (const q of B.spread(L, 2500)) { const s = B.sandAt(L, w, q); if (s < 0.95 || Math.abs(q[1]) > 0.8) continue; const W = B.windWay(L, w, q); const name = w.kind === 'eye' ? 'eye' : W.dir < -0.99 && Math.abs(q[1]) < 0.35 ? 'west' : W.dir > 0.99 ? 'east' : Math.abs(W.dir) < 0.2 ? 'edge' : null; if (name === null) continue; const near = [0, 1, 2, 3, 4, 5].map((k) => { const a = k; return B.sandAt(L, w, B.fine(q.map((v, i) => v + 0.04 * (W.along[i] * Math.cos(a) + W.across[i] * Math.sin(a))))); }); const mark = Math.min(...near); if (mark > (out[name]?.mark ?? 0)) out[name] = { w, q, mark }; } return out; }
module.exports = { pick };
if (require.main === module) (async () => {
  const at = pick(); const parts = []; let row = 0;
  for (const [name, s] of Object.entries(at)) { let col = 0; console.log(name, s.w.kind, s.w.nth, s.q.map((v) => v.toFixed(3)).join(' '), s.mark.toFixed(2));
    const up = B.fine(B.cross(s.q, B.cross([0, 1, 0], s.q))), right = B.fine(B.cross(up, s.q));
    // (`right` is east as the climate counts it: the way longitude grows, looked at from outside it runs to the left; so it is turned.)
    const east = B.fine([-s.q[2], 0, s.q[0]]);
    for (const half of halves) for (const law of [false, true]) { const fp = 2 * half / M; const hs = new Float32Array(M * M), ink = new Uint8Array(M * M); for (let i = 0; i < M * M; i++) { const a = ((i % M) / M * 2 - 1) * half, b = (1 - ((i / M) | 0) / M * 2) * half; const q = B.fine(s.q.map((v, k) => v + east[k] * a + up[k] * b)); const sand = 1; if (law) { N.combedAt(s.w, ...q, fp, sand); ink[i] = N.groundUnder(s.w, T.BIOME.HOT_DESERT, 1, sand); } else { D.dunesAt(s.w, ...q, fp, sand); ink[i] = T.BIOME.DUNES; } hs[i] = D.DUNE[0]; }
      const px = Buffer.alloc(M * M * 3); for (let i = 0; i < M * M; i++) { const x = i % M, y = (i / M) | 0; const gx = x > 0 && x < M - 1 ? (hs[i + 1] - hs[i - 1]) / 2 : 0, gy = y > 0 && y < M - 1 ? (hs[i + M] - hs[i - M]) / 2 : 0; const v = Math.max(-0.5, Math.min(0.2, (gx * 0.94 + gy * 0.34) * 0.0012 / fp * 5)); px.set(INK[ink[i]].map((o) => Math.min(255, Math.round(o * (1 + v)))), i * 3); }
      parts.push({ input: await sharp(px, { raw: { width: M, height: M, channels: 3 } }).png().toBuffer(), left: col * (M + 6), top: row * (M + 6) }); col++; } row++; }
  await sharp({ create: { width: 4 * (M + 6) - 6, height: row * (M + 6) - 6, channels: 3, background: '#000' } }).composite(parts).png().toFile(process.argv[2]);
})();
