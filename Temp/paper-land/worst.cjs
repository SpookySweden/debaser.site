// Where on the way down the most changes at once.  node Temp/paper-land/worst.cjs kind:nth [--off]
const { load, fly } = require('../terrain-readable/lib.cjs');
const { keep, whereIn, far } = require('../terrain-readable/flicker.cjs');
const L = load();
L.FIN.READ.on = true;
L.PAPER.on = !process.argv.includes('--off');
const [kind, nth] = process.argv[2].split(':');
let was = null;
const all = [];
fly(L, { kind, nth: Number(nth), path: 'down', away: 1.006, frames: Number(process.env.FRAMES ?? 120), clouds: false }, (f) => {
  const now = keep(f);
  now.over = Math.hypot(now.C[0], now.C[1], now.C[2]) - 1;
  if (was) { let c = 0, g = 0; const by = {}; for (let i = 0; i < now.px.length; i += 1) { if (Number.isNaN(now.P[i * 3])) continue; const j = whereIn(was, now, i); if (j < 0) continue; g += 1; if (now.px[i] !== was.px[j] && far(now.px[i], was.px[j]) >= 4) { c += 1; const d = Math.min(9, far(now.px[i], was.px[j]) / 6 | 0); by[d] = (by[d] ?? 0) + 1; } } all.push([100 * c / g, f.n, now.over.toFixed(4), g, JSON.stringify(by)]); }
  was = now;
});
all.sort((a, b) => b[0] - a[0]);
for (const r of all.slice(0, 6)) console.log(kind, r[0].toFixed(1) + '%', 'picture', r[1], 'at', r[2], 'cells', r[3], 'by size/6', r[4]);
