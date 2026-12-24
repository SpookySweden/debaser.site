const fs = require('fs'); const jobs = process.argv.slice(2).map((f) => fs.readFileSync(f, 'utf8').split(/\r?\n/).filter((l) => l.startsWith('RAW ')).map((l) => JSON.parse(l.slice(4))));
const q = (l, k) => { const s = [...l].sort((a, b) => a - b); return s[Math.min(s.length - 1, Math.floor(s.length * k))]; }; let seed = 11; const rnd = () => (seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296;
// (orbit jobs: one group each; wheel jobs: one group per wait: groups of four pages a side, as the lane's tool pools them.)
for (const kind of ['green', 'ice']) for (const k of [0.5, 0.95]) {
  const groups = jobs.flatMap((j) => [...new Set(j.map((r) => r.wait))].map((w) => j.filter((r) => r.wait === w && r.kind === kind)));
  const of = (g, s) => g.filter((r) => r.which === s).map((r) => r.flight), each = (s) => groups.map((g) => q(of(g, s).flat(), k)), [o, n] = [each('old'), each('new')];
  const pct = n.map((x, i) => (x / o[i] - 1) * 100), pages = (s) => groups.flatMap((g) => of(g, s)), noise = jobs.flatMap((j) => j.filter((r) => r.kind === kind && r.which === 'old:again').map((r) => r.flight));
  const draw = (l) => q(Array.from({ length: l.length }, () => l[Math.floor(rnd() * l.length)]).flat(), k), boot = Array.from({ length: 1000 }, () => (draw(pages('new')) / draw(pages('old')) - 1) * 100);
  const F = k === 0.5 ? 1.34 : 1.47, a = q(pages('old').flat(), k), b = q(pages('new').flat(), k);
  console.log(`${kind} ${k === 0.5 ? 'middle   ' : 'one in 20'} ${pages('old').length} pages: ${a.toFixed(1)} -> ${b.toFixed(1)} (${((b / a - 1) * 100).toFixed(0)}%, by chance ${q(boot, 0.05).toFixed(0)} to ${q(boot, 0.95).toFixed(0)}%), groups ${pct.map((x) => x.toFixed(0)).join(', ')}, middle group ${q(pct, 0.5).toFixed(0)}%; scaled ${(a * F).toFixed(1)} -> ${(b * F).toFixed(1)}; main again ${noise.length ? q(noise.flat(), k).toFixed(1) : '-'}`);
}
