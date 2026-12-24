// The middle of three runs of no-bars-laptop.cjs, scaled by the largest map-and-sky factor (1.29 / 1.36).
const fs = require('fs');
const mid = (a) => [...a].sort((x, y) => x - y)[a.length >> 1];
const rows = new Map();
for (const f of process.argv.slice(2)) for (const l of fs.readFileSync(f, 'utf8').split(/\r?\n/)) {
  const m = l.match(/LINE (.+?) \| before ([\d.]+) \/ ([\d.]+) \/ (\d+) \((\d+)\) \| now ([\d.]+) \/ ([\d.]+) \/ (\d+) \((\d+)\) \| (-?[\d.]+)% \/ (-?[\d.]+)%/);
  if (!m) continue;
  if (!rows.has(m[1])) rows.set(m[1], []);
  rows.get(m[1]).push(m.slice(2).map(Number));
}
for (const [name, r] of rows) {
  const c = (i) => mid(r.map((x) => x[i]));
  const [s0, s1, b0, b1] = [c(4) * 1.29, c(5) * 1.36, c(0) * 1.29, c(1) * 1.36];
  const why = [];
  const todayOver = b0 > 16.7 || b1 > 16.7;
  if (s0 > 14) why.push('MIDDLE OVER 14');
  if (s1 > 18) why.push('ONE IN 20 OVER 18');
  if (todayOver) why.push('(before is over 16.7 scaled)');
  console.log(`${name.replace(/ \(.*?\)/, '')} [${r.length}] ${c(0)} / ${c(1)} / ${c(2)} (${c(3)}) -> ${c(4)} / ${c(5)} / ${c(6)} (${c(7)})  ${((c(4) / c(0) - 1) * 100).toFixed(0)}% / ${((c(5) / c(1) - 1) * 100).toFixed(0)}%  scaled ${b0.toFixed(1)} / ${b1.toFixed(1)} -> ${s0.toFixed(1)} / ${s1.toFixed(1)} ${why.join(', ')}`);
}
