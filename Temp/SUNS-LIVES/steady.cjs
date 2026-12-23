/** Is the film steady? How much of the picture changes from each picture to the next, and where it jumps against its neighbours. node Temp/SUNS-LIVES/steady.cjs <folder of parts> [shots,] */
const fs = require('node:fs'), path = require('node:path'), zlib = require('node:zlib');
const [folder, only = 'far,among,ring,world,bare,dark,old'] = process.argv.slice(2), N = 480 * 270 * 3;
for (const s of only.split(',')) {
  const files = fs.readdirSync(folder).filter((f) => new RegExp(`^${s}-\\d+\\.gz$`).test(f)).sort((a, b) => parseInt(a.slice(s.length + 1)) - parseInt(b.slice(s.length + 1)));
  const diffs = [], borders = []; let was = null;
  for (const f of files) { const raw = zlib.gunzipSync(fs.readFileSync(path.join(folder, f))); borders.push(diffs.length); for (let k = 0; k * N < raw.length; k += 1) { const now = raw.subarray(k * N, (k + 1) * N); if (was) { let d = 0; for (let i = 0; i < N; i += 7) d += Math.abs(now[i] - was[i]); diffs.push((d * 7) / N); } was = now; } }
  const jumps = diffs.map((d, i) => { const near = diffs.slice(Math.max(0, i - 8), i + 9).sort((a, b) => a - b); return [d / Math.max(0.3, near[near.length >> 1]), i]; }).filter(([q]) => q > 2.2).sort((a, b) => b[0] - a[0]).slice(0, 8);
  console.log(s, 'usual change', diffs.slice().sort((a, b) => a - b)[diffs.length >> 1].toFixed(2), '| parts begin at', borders.join(' '), '| jumps:', jumps.map(([q, i]) => `${(i / 30).toFixed(2)}s x${q.toFixed(1)}`).join(', ') || 'none');
}
