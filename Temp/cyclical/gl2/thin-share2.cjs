/*
 * GALAXY-LIFE 19 (Luke T1 2026-12-13 "Big and gassy, thinned"): with great.ts itself, over 20 cycles (7 + 47k), the most great
 * under way at once for each share GREAT.thin, the B's thinned with the rest. Also the most at once after the turn (f 0.6).
 *   node Temp/cyclical/gl2/thin-share2.cjs
 */
const fs = require('node:fs');
const path = require('node:path');
const ts = require('typescript');
const DIR = path.join(__dirname, '..', '..', '..', 'app', 'lib', 'backdrops', 'cyclical');
const cache = new Map();
function load(file, dir) {
  if (cache.has(file)) return cache.get(file).exports;
  const js = ts.transpileModule(fs.readFileSync(file, 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 } }).outputText;
  const mod = { exports: {} };
  cache.set(file, mod);
  const req = (id) => { if (!id.startsWith('.')) return require(id); const t = path.resolve(dir, id) + '.ts'; return load(t, path.dirname(t)); };
  new Function('module', 'exports', 'require', js)(mod, mod.exports, req);
  return mod.exports;
}
const G = load(path.join(DIR, 'great.ts'), DIR);
const rails = load(path.join(DIR, 'rails.ts'), DIR);
const peak = (list, from = 0) => {
  let most = 0; let at = 0;
  for (let s = 0; s <= 240; s += 1) {
    const f = s / 240; if (f < from) continue;
    let on = 0; for (const m of list) if (m.start <= f && m.end > f) on += 1;
    if (on > most) { most = on; at = f; }
  }
  return { most, minute: Math.round(at * 60) };
};
const cycles = [];
for (let k = 0; k < 20; k += 1) {
  const n = 7 + 47 * k;
  const list = G.meetingsOf(rails.makeCycle(0, n, { detail: 'high' }));
  cycles.push({ n, list });
}
const saved = G.GREAT.thin;
const asked = process.argv.slice(2).map(Number).filter((x) => x > 0);
for (const share of asked.length > 0 ? asked : [1, 0.6, 0.5, 0.45, 0.4, 0.35, 0.3, 0.25]) {
  G.GREAT.thin = share;
  const rows = cycles.map((c) => { const k = G.keptOf(c.list, 'gassy'); return { n: c.n, count: k.length, p: peak(k), late: peak(k, 0.6).most }; });
  const peaks = rows.map((r) => r.p.most).sort((a, b) => a - b);
  const worst = rows.reduce((a, r) => (r.p.most > a.p.most ? r : a));
  console.log(`share ${share}: worst ${worst.p.most} (cycle ${worst.n}, minute ${worst.p.minute}), median ${peaks[10]}, best ${peaks[0]}; over 40 in ${peaks.filter((p) => p > 40).length}/20; busiest minutes ${[...new Set(rows.map((r) => r.p.minute))].sort((a, b) => a - b).join(',')}; most at once after the turn ${Math.max(...rows.map((r) => r.late))}; great a cycle ${(rows.reduce((a, r) => a + r.count, 0) / 20).toFixed(0)}`);
}
G.GREAT.thin = saved;
