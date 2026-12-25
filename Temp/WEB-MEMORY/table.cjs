/* The runs of meter.cjs as one table by place.   node Temp/WEB-MEMORY/table.cjs <run.json> [<run.json> ...]  (MB; the tab from outside, as it stood / most since the place before; then all threads together: rows of bytes, kernels, scripts' heaps) */
'use strict';
const fs = require('node:fs'), path = require('node:path'), S = (l) => l.reduce((a, b) => a + b, 0), role = (a) => { const k = Object.keys(a ?? {}).join(' '); return /still/.test(k) ? 'pictures' : /under|hairs/.test(k) ? 'patches and leaves' : /sent/.test(k) ? 'second loom' : /type:init/.test(k) ? 'sky' : k === '' ? 'page' : 'other'; };
for (const f of process.argv.slice(2)) {
  const { rows, still, key } = JSON.parse(fs.readFileSync(f, 'utf8')), roles = ['page', 'sky', 'patches and leaves', 'second loom', 'pictures', 'other'];
  console.log(`\n**${path.basename(f, '.json')}** (\`${key || 'no key'}\`${still ? ', the clock stands' : ''})\n\n| Place | s | The tab | Most on the way | Heaps | ${roles.slice(0, 5).join(' | ')} |\n|---|---|---|---|---|---|---|---|---|---|`);
  for (const r of rows) { const by = Object.fromEntries(roles.map((n) => [n, [0, 0]])); for (const t of r.threads) { const o = by[role(t.asked)]; o[0] += t.rows ?? 0; o[1] += S(t.kernels ?? []); } console.log(`| ${r.name} | ${r.t.toFixed(0)} | **${(r.before.renderer ?? 0).toFixed(0)}** | ${Math.max(r.peak, r.before.renderer ?? 0).toFixed(0)} | ${S(r.threads.map((t) => t.heap ?? 0)).toFixed(0)} | ${roles.slice(0, 5).map((n) => (S(by[n]) < 1 ? '-' : `${by[n][0].toFixed(0)} + ${by[n][1].toFixed(0)}`)).join(' | ')} |`); }
}
