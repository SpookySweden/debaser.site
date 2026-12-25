/* DOTS AND GLOW: the film gone through picture by picture: how many dots leap by more than a tenth (and more than a quarter) from one to the next. node Temp/glow/pops.cjs <folder of show.cjs> [--each: every picture] */
'use strict';
const fs = require('node:fs'), dir = process.argv[2];
for (const part of fs.readdirSync(dir).filter((f) => /^film-.*cells$/.test(f)).sort()) {
  const [w, h] = part.includes('four') ? [192, 108] : [384, 216], b = fs.readFileSync(`${dir}/${part}`), all = new Uint32Array(b.buffer.slice(b.byteOffset, b.byteOffset + b.length)), n = w * h, rows = [];
  for (let f = 1; f < all.length / n; f += 1) { let [ten, quarter] = [0, 0]; const where = []; for (let i = 0; i < n; i += 1) { const p = all[f * n + i], q = all[(f - 1) * n + i]; if (p === q) continue; const d = Math.max(Math.abs((p & 255) - (q & 255)), Math.abs(((p >>> 8) & 255) - ((q >>> 8) & 255)), Math.abs(((p >>> 16) & 255) - ((q >>> 16) & 255))); if (d > 25.5) ten += 1; if (d > 64) { quarter += 1; if (where.length < 4) where.push(`${i % w},${(i / w) | 0}`); } } rows.push({ f, ten, quarter, where }); }
  const mid = [...rows].sort((a, c) => a.ten - c.ten)[rows.length >> 1].ten; console.log(`${part}: ${rows.length + 1} pictures, over a tenth: middle ${mid}, most ${Math.max(...rows.map((r) => r.ten))}; over a quarter: ${rows.filter((r) => r.quarter > 0).length} pictures, most ${Math.max(...rows.map((r) => r.quarter))}`);
  for (const r of [...rows].sort((a, c) => c.ten - a.ten).slice(0, process.argv.includes('--each') ? 1e9 : 6)) console.log(`   ${r.f}: ${r.ten}, ${r.quarter}  ${r.where.join(' ')}`);
}
