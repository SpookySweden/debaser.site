/*
 * Two films of the page's own (`nebula-body/film.cjs`, the same flight by the same counted clock) side by side: <name>.rgb and <name>.film.json. Where a part of the picture changes over 1.6 times what it does in the pictures beside it; and a sheet of both, one row each.
 *   node Temp/nebula-near/page-look.cjs <folder> <name,name> [cols=8] [from=0] [to=1e9]
 */
const fs = require('node:fs'), path = require('node:path'), { png } = require('../NEBULAE/png.cjs');
const [dir, names, ...rest] = process.argv.slice(2), opt = Object.fromEntries(rest.map((a) => a.split('='))), cols = Number(opt.cols ?? 8), cards = [];
let size = null;
for (const name of names.split(',')) {
  const { w, h, kept, says } = JSON.parse(fs.readFileSync(path.join(dir, `${name}.film.json`))), b = fs.readFileSync(path.join(dir, `${name}.rgb`)), B = 20, bw = Math.floor(w / B), bh = Math.floor(h / B), one = w * h * 3, most = [];
  size = [w, h];
  let was = null;
  // (And how many single cells change by more than 40 of 255: a jump is a picture with over 2.5 times as many as those three before and after it, and over 1 in 100 of all.)
  const cells = [0];
  for (let n = 1; n < kept; n += 1) { let c = 0; const p = n * one, q = p - one; for (let i = 0; i < one; i += 3) if (Math.abs(b[p + i] - b[q + i]) > 40 || Math.abs(b[p + i + 1] - b[q + i + 1]) > 40 || Math.abs(b[p + i + 2] - b[q + i + 2]) > 40) c += 1; cells.push(c); }
  const mid = (l) => [...l].sort((x, y) => x - y)[l.length >> 1], jumps = cells.map((c, n) => { const round = [1, 2, 3].flatMap((k) => [cells[n - k], cells[n + k]]).filter((q) => q !== undefined); return [n, c, c / (1 + mid(round))]; }).filter(([, c, r]) => c > w * h * 0.01 && r > 2.5);
  for (let n = 0; n < kept; n += 1) { const blk = new Float32Array(bw * bh); for (let y = 0; y < bh * B; y += 1) for (let x = 0; x < bw * B; x += 1) { const o = n * one + (y * w + x) * 3; blk[Math.floor(y / B) * bw + Math.floor(x / B)] += (0.3 * b[o] + 0.59 * b[o + 1] + 0.11 * b[o + 2]) / (B * B); } let [m, at] = [0, 0]; if (was) blk.forEach((v, k) => { const d = Math.abs(v - was[k]); if (d > m) [m, at] = [d, k]; }); most.push([m, at]); was = blk; }
  const pops = most.map(([m, at], k) => [k, k > 1 && k < kept - 1 ? m / (1 + Math.max(most[k - 1][0], most[k + 1][0])) : 0, m, at]).filter((q) => q[1] > 1.6);
  console.log(`${name}: ${kept} pictures; pops ${pops.length ? pops.map(([k, v, m, at]) => `${k} (${v.toFixed(1)} times, by ${m.toFixed(0)}, at ${(at % bw) * B},${Math.floor(at / bw) * B}; ${says[k]?.[3] ?? '?'} off)`).join(', ') : 'none'}`);
  console.log(`${name}: jumps ${jumps.length ? jumps.map(([n, c, r]) => `${(n / 30).toFixed(2)} s (${c} cells, ${r.toFixed(1)} times, ${says[n]?.[3] ?? '?'} off)`).join(', ') : 'none'}`);
  const [from, to] = [Number(opt.from ?? 0), Math.min(kept - 1, Number(opt.to ?? 1e9))];
  for (let c = 0; c < cols; c += 1) { const n = Math.round(from + ((to - from) * c) / Math.max(1, cols - 1)), px = new Uint32Array(w * h); for (let i = 0, o = n * one; i < px.length; i += 1, o += 3) px[i] = (0xff000000 | (b[o + 2] << 16) | (b[o + 1] << 8) | b[o]) >>> 0; cards.push(px); if (name === names.split(',')[0]) process.stdout.write(`${n}:${says[n]?.join('/')}  `); }
  console.log();
}
png(path.join(dir, `${opt.name ?? 'page-sheet'}.png`), cards, cols, ...size, 1, 0xff202020);
