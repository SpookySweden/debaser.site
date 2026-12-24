/* The rows of a run, one in `every`: node Temp/nebula-body/rows.cjs <json> <part of a name> [every] */
const [, , file, part, every = '30'] = process.argv;
const r = JSON.parse(require('fs').readFileSync(file, 'utf8'));
for (const [name, v] of Object.entries(r)) {
  if (!name.includes(part) || !v.rows) continue;
  console.log(name);
  console.log('  k    off  cells along  wide    dx    dy  light  jump%  odd%');
  v.rows.forEach((q, k) => { if (k % Number(every) === 0) console.log(`${String(q.k).padStart(4)} ${q.off.toFixed(2).padStart(6)} ${q.cells.toFixed(0).padStart(5)}  ${q.along.toFixed(2)}  ${q.wide.toFixed(2)}  ${q.dx.toFixed(2).padStart(5)} ${q.dy.toFixed(2).padStart(5)}  ${q.light.toFixed(2).padStart(5)}  ${(100 * Math.max(...v.rows.slice(Math.max(1, k - 14), k + 15).map((x) => x.jump ?? 0))).toFixed(0).padStart(4)}   ${(100 * Math.max(...v.rows.slice(Math.max(1, k - 14), k + 15).map((x) => x.strange ?? 0))).toFixed(0).padStart(4)}  same ${v.rows.slice(Math.max(1, k - 14), k + 15).filter((x) => Number.isFinite(x.same)).map((x) => x.same.toFixed(2)).join(' ')}`); });
}
