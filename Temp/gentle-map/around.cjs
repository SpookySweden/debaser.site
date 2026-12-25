/*
 * THE MAP GATHERS GENTLY: what a galaxy has about it, today and gathering gently, for the words (`surroundings.ts`, `readout.ts`).
 *   node Temp/gentle-map/around.cjs [--share 0.2] [--n 420]
 * By place (void, thread, knot) at five minutes: how many stand within reach, the nearest, the raw strongest pull; and how the drawing in goes.
 */
'use strict';
const { engine, cycleOf } = require('./bench.cjs');
const arg = (n, or) => (process.argv.includes(n) ? process.argv[process.argv.indexOf(n) + 1] : or);
const share = Number(arg('--share', 0));
const e = engine();
const U = e.lib('cyclical/surroundings.ts');
const D = e.lib('cyclical/drawing-in.ts');
D.DRAWN.from = 0;
for (const n of arg('--n', '420,460').split(',').map(Number)) {
  if (arg('--nears', '')) e.lib('cyclical/rails.ts').GENTLE.nears = Number(arg('--nears'));
  const c = cycleOf(e, n, share);
  const R = e.lib('cyclical/rails.ts');
  const L = R.patchRailsOf(c);
  if (!process.argv.includes('--taken')) for (const m of [5, 15, 27, 40]) {
    const by = { void: [], thread: [], knot: [] };
    for (let p = 11; p < L.n; p += 61) { const s = U.surroundingsOf(c, m / 60, p); if (!s.gone) by[s.place].push(s); }
    const mid = (l, f, q = 0.5) => { const v = l.map(f).sort((a, b) => a - b); return v[Math.floor(q * v.length)] ?? NaN; };
    console.log(`share ${share} cycle ${n} ${m}:00  ` + Object.entries(by).map(([k, l]) => `${k} ${l.length}: about ${mid(l, (s) => s.count)} (90%: ${mid(l, (s) => s.count, 0.9)}) near ${(mid(l, (s) => s.nearest[0]?.distance ?? 0) * 190).toFixed(2)} opening ${mid(l, (s) => s.opening).toFixed(1)}`).join(' | ') + ` || pull 50/60/90%: ${[0.5, 0.6, 0.9].map((q) => mid(Object.values(by).flat(), (s) => s.pull?.strength ?? 0, q).toFixed(2))}`);
  }
  const M = D.momentsOf(c);
  const edge = L.by.reduce((a, b) => a + b, 0) / L.n;
  const taken = [30, 36, 40, 45, 48, 50, 50.7].map((m) => `${m}: ${(100 * L.swallow.filter((s) => s <= m / 60).length / L.n).toFixed(0)}%`);
  const per = new Array(c.holes.length).fill(0);
  L.owner.forEach((h) => (per[h] += 1));
  console.log(`   taken by ${taken.join(' ')}; by the edge ${(100 * edge).toFixed(0)}%; first joins ${(M.firstJoin * 60).toFixed(1)}, half ${(M.half * 60).toFixed(1)}, 97 in 100 ${(M.most * 60).toFixed(1)}, last ${(Math.max(...L.swallow) * 60).toFixed(2)}; ${c.holes.length} holes own ${per.sort((a, b) => b - a)}`);
}
