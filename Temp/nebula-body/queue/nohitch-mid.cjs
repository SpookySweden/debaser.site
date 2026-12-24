// The middle of three runs for every line of Temp/no-hitch/laptop.cjs, scaled by the largest map-and-sky factor (1.29 middle, 1.36 one in twenty).
const fs = require('fs');
const files = process.argv.slice(2);
const mid = (a) => [...a].sort((x, y) => x - y)[a.length >> 1];
const rows = new Map();
for (const f of files) {
  let part = '';
  for (const l of fs.readFileSync(f, 'utf8').split(/\r?\n/)) {
    const h = l.match(/^(\w+, MEET\.on \w+)\s+before\s+now/);
    if (h) { part = h[1]; continue; }
    const m = l.match(/^ {2}(\S.*?)\s{2,}([\d.]+) \/\s+([\d.]+) \/\s+([\d.]+) \((\d+)\)\s+([\d.]+) \/\s+([\d.]+) \/\s+([\d.]+) \((\d+)\)/);
    if (!m) continue;
    const key = `${part} | ${m[1]}`;
    if (!rows.has(key)) rows.set(key, []);
    rows.get(key).push(m.slice(2).map(Number));
  }
}
const F = [1.29, 1.36];
for (const [key, runs] of rows) {
  const c = (i) => mid(runs.map((r) => r[i]));
  const b = [c(0), c(1), c(2)], n = [c(4), c(5), c(6)];
  const s = [n[0] * F[0], n[1] * F[1]], sb = [b[0] * F[0], b[1] * F[1]];
  const pct = (i) => `${((n[i] / b[i] - 1) * 100).toFixed(0)}%`;
  const over = [s[0] > 14 ? 'MIDDLE OVER 14' : '', s[1] > 18 ? 'ONE IN 20 OVER 18' : ''].filter(Boolean).join(', ');
  console.log(`${key} (${runs.length} runs)\n   before ${b.join(' / ')}  now ${n.join(' / ')}  change ${pct(0)} / ${pct(1)}  scaled ${s.map((x) => x.toFixed(1)).join(' / ')} (before ${sb.map((x) => x.toFixed(1)).join(' / ')})  ${over}`);
}
