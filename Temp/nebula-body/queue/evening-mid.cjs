// The middle of the runs of Temp/SECOND-SUNS/laptop.cjs (main = evening off, also = as it was, now), scaled by the standing ground's largest factor (1.34 / 1.47).
const fs = require('fs');
const mid = (a) => [...a].sort((x, y) => x - y)[a.length >> 1];
const got = new Map();
for (const f of process.argv.slice(2)) {
  let place = '';
  for (const l of fs.readFileSync(f, 'utf8').split(/\r?\n/)) {
    const p = l.match(/^(EN .+?)\s*$/);
    if (p) { place = p[1]; continue; }
    const m = l.match(/^ {3}(main|also|now)\s+moving\s+([\d.]+) ms \(\s*(-?\d+)%; ground alone ([\d.]+); one in 20 over ([\d.]+), .*?the most ([\d.]+)\)\s+at rest\s+([\d.]+) ms \(\s*(-?\d+)%; ground alone ([\d.]+); one in 20 over ([\d.]+), .*?the most ([\d.]+)\)/);
    if (!m) continue;
    for (const [way, o] of [['moving', 2], ['at rest', 7]]) {
      const key = `${place} | ${way}`;
      if (!got.has(key)) got.set(key, { main: [], also: [], now: [] });
      got.get(key)[m[1]].push(m.slice(o, o + 5).map(Number));
    }
  }
}
for (const [key, g] of got) {
  const c = (w, i) => mid(g[w].map((r) => r[i]));
  const s = (w) => `${(c(w, 0) * 1.34).toFixed(1)} / ${(c(w, 3) * 1.47).toFixed(1)}`;
  const rise = (w, i) => mid(g[w].map((r, k) => (r[i] / g.main[k][i] - 1) * 100)).toFixed(1);
  const each = (w, i) => g[w].map((r, k) => ((r[i] / g.main[k][i] - 1) * 100).toFixed(1)).join(', ');
  console.log(`${key} (${g.now.length} runs)`);
  for (const w of ['main', 'also', 'now']) console.log(`   ${w.padEnd(5)} ${c(w, 0)} / ${c(w, 3)} / ${c(w, 4)}  ground ${c(w, 2)}  scaled ${s(w)}${w === 'main' ? '' : `   against main, middle of the runs: ${rise(w, 0)}% / ${rise(w, 3)}%   each: ${each(w, 0)} | ${each(w, 3)}   the tool's own pairs: ${g[w].map((r) => r[1]).join(', ')}%   ms more ${(mid(g[w].map((r, k) => r[0] - g.main[k][0]))).toFixed(2)}`}`);
}
