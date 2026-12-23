/** SUNS' LIVES, counted: how long suns live and how they end in real galaxies of cycle 420, and why. A law's outcome, never a setting. node Temp/SUNS-LIVES/lives.cjs [galaxies] */
const { load } = require('../SPARKLE/kit.cjs');
const { galaxiesOf } = require('../SUNS/galaxies.cjs');
const K = load();
const F = K.at('cyclical/sun-fate');
const n = Number(process.argv[2] || 24);
const all = galaxiesOf(K, (r) => Array.from({ length: r.n }, (_, i) => (37 + i * 433) % r.n).filter((p) => r.ignite[p] < 0.6 && Math.min(r.swallow[p], 0.85) > r.ignite[p] + 0.05).slice(0, n));
const pad = (v, w = 8) => String(v).padStart(w);
console.log('one sun of 1.0, by its gas:', F.METALS.map((z) => `${z}: ${(F.yearsOf(1, z) / 1e9).toFixed(1)}`).join('  '), 'thousand million years');
console.log('at our gas, by weight:', [0.6, 0.8, 1, 1.5, 2, 3, 5, 8, 15, 25, 40, 60].map((m) => `${m}: ${(F.yearsOf(m, 0.015) / 1e6).toFixed(0)}`).join('  '), 'million years');
for (const kind of ['spiral', 'giant', 'dwarf']) {
  const these = all.filter((g) => g.kind === kind);
  if (these.length === 0) continue;
  const ends = Array(7).fill(0), inTime = Array(7).fill(0), metals = Array(8).fill(0), marks = Array(8).fill(0); let born = 0, late = 0;
  for (const g of these) for (let k = 0; k < g.book.born.length; k += 1) { const b = g.book; if (b.born[k] < 0) continue; born += 1; ends[b.end[k]] += 1; metals[b.metal[k]] += 1; marks[b.marks[k]] += 1; if (b.dies[k] < b.until) inTime[b.end[k]] += 1; if (b.late[k] < b.until) late += 1; }
  const per = (v) => pad((v / these.length).toFixed(2));
  console.log(`\n${kind.toUpperCase()}: ${these.length} galaxies, ${born} born; to a galaxy, over the hour`);
  for (let e = 0; e < 7; e += 1) console.log(`  ${F.END_WORDS[e].padEnd(34)} ${per(ends[e])}  of them before the galaxy ends ${per(inTime[e])}`);
  console.log(`  late blasts ${per(late)} · gas at birth, cleanest first: ${metals.map((v) => ((100 * v) / born).toFixed(0) + '%').join(' ')} · two in one ${per(marks[1])} · skin taken by a partner ${per(marks[2])}, by one passing ${per(marks[4])}`);
}
