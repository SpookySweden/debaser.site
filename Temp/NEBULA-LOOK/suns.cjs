/* Which star-birth clouds a galaxy has now, how large, and the suns that light each: node Temp/NEBULA-LOOK/suns.cjs [which=0,1,2,3] [minute=24] */
const { ROOT, home, loader } = require('../nebula-body/world.cjs'), opt = Object.fromEntries(process.argv.slice(2).map((a) => a.split('=')));
const L = loader(opt.tree ?? ROOT, []);
for (const which of (opt.which ?? '0,1,2,3').split(',').map(Number)) {
  const p = home(L, { w: 480, h: 270, minute: Number(opt.minute ?? 24), cycle: 60, which, changes: { cell: 4 } }), g = p.sky();
  for (let k = 0; k < 10; k += 1) p.step(1000 / 60);
  const all = require('../NEBULAE/fly.cjs').clouds(p)(Number(opt.minute ?? 24) / 60).filter((n) => n.kind === 'birth');
  const inside = (c) => g.systems.map((s, k) => [Math.hypot(s.x - c.x, s.y - c.y, s.z - c.z) / c.size, k]).filter(([o]) => o < 0.55).map(([, k]) => k);
  const rows = all.map((c) => ({ c, heart: Math.hypot(c.x, c.z) / c.size, stars: inside(c) })).sort((a, b) => b.c.size - a.c.size);
  console.log(`galaxy ${which}: ${rows.length} birth clouds, ${L.of('starfieldplus/sun-now.ts').livedBy(g) === null ? 'no book' : 'by its book'}`);
  const lit = (c) => c.suns.map((k) => [g.systems[k].heat, Math.hypot(g.systems[k].x - c.x, g.systems[k].y - c.y, g.systems[k].z - c.z) / c.size, k]).sort((a, b) => b[0] - a[0]);
  for (const { c, heart, stars } of rows.slice(0, 13)) console.log(`  ${c.seed} size ${c.size.toFixed(0)} age ${c.age.toFixed(2)} heart ${heart.toFixed(1)} stars in ${stars.slice(0, 5).join('/')} lit by ${lit(c).map(([h, o, k]) => `${k}:${h.toFixed(2)}@${o.toFixed(2)}`).join(' ')}`);
}
process.exit(0);
