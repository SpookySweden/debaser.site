/* HOW NEAR DYING SUNS STAND TO CLOUDS, counted from the books of real galaxies: for each sun that ends in a ring or a blast, the nearest star-birth or dark cloud that stands then, in halves of that cloud's block (under 1: inside it).
     node Temp/SHELL-LIGHT/near.cjs [first=0] [many=8] */
'use strict';
const path = require('node:path'), { loader } = require('../NEBULAE/loader.cjs'), { home, ROOT } = require('../NEBULAE/fly.cjs');
const [first, many] = [Number(process.argv[2] || 0), Number(process.argv[3] || 8)], END_OF = ['outlives', 'fades', 'ring', 'bared', 'blast', 'bare', 'dark'];
for (let which = first; which < first + many; which += 1) {
  const L = loader(ROOT); let p; try { p = home(L, { w: 228, h: 128, minute: 24, cycle: 60, which }); } catch (e) { console.log(`NEAR ${which}: ${e.message}`); continue; }
  const g = p.sky(), N = L.of('cyclical/nebula-deal.ts'), B = L.of('cyclical/book.ts'), { livedBy } = L.of('starfieldplus/sun-now.ts'), { END } = L.of('cyclical/sun-fate.ts');
  for (let k = 0; k < 400 && livedBy(g) === null; k += 1) p.step();
  const lived = livedBy(g); if (lived === null) { console.log(`NEAR ${which}: no book`); continue; }
  const { book } = lived, map = g.portrait.field, fate = L.of('cyclical/fate.ts').fateOf(p.state.phase.life.fate), field = L.of('cyclical/field.ts').fieldFor(map.kind, map.seed, map.radius, 'young');
  const gas = L.of('cyclical/purse.ts').gasByBook(book, g.systems, fate, field), all = N.allOf(g.systems, gas, map.seed, B.livesOf(book)), names = Object.fromEntries(Object.entries(END).map(([n, v]) => [v, n]));
  const tally = {}, best = [];
  g.systems.forEach((s, k) => {
    const end = names[book.end[k]]; if (!(book.born[k] >= 0) || end === 'outlives' || end === 'fades' || end === 'dark') return;
    const f = (book.dies[k] + 1) / B.STEPS; if (!(f < 1)) return;
    const clouds = N.standingAt(all, g.systems, gas, f).filter((n) => n.kind === 'birth' || n.kind === 'dark');
    let near = null; for (const n of clouds) { const off = Math.hypot(s.x - n.x, s.y - n.y, s.z - n.z) / n.size; if (near === null || off < near.off) near = { off, n }; }
    const t = (tally[end] ??= { all: 0, none: 0, inside: 0, beside: 0, near: 0, far: 0 }); t.all += 1;
    if (near === null) { t.none += 1; return; }
    t[near.off < 1 ? 'inside' : near.off < 1.6 ? 'beside' : near.off < 3 ? 'near' : 'far'] += 1;
    if (near.off < 1.6) best.push({ end, k, off: near.off, minute: f * 60, kind: near.n.kind, seed: near.n.seed, age: near.n.age, size: near.n.size, own: near.n.suns.length, mass: book.mass[k] / 1000 });
  });
  console.log(`NEAR galaxy ${which}: ${Object.entries(tally).map(([e, t]) => `${e} ${t.all} (inside ${t.inside}, beside ${t.beside}, near ${t.near}, far ${t.far}, no cloud ${t.none})`).join('; ')}`);
  for (const b of best.sort((a, c) => a.off - c.off).slice(0, 9)) console.log(`NEAR   ${which}: ${b.end} sun ${b.k} of ${b.mass.toFixed(1)}, minute ${b.minute.toFixed(2)}, ${b.off.toFixed(2)} from ${b.kind} ${b.seed} (size ${b.size.toFixed(0)}, age ${b.age.toFixed(2)}, ${b.own} suns in it)`);
}
process.exit(0);
