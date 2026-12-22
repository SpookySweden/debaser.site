/* SECOND SUNS: which ordinary galaxies have one, and when (a list to choose a film or a drive from). node Temp/SECOND-SUNS/find.cjs [cycle] [how many dots] */
const T = require('./stage.cjs');
T.build();
const M = T.open();
Object.assign(M.F.BRIEF, { pass: true, caught: true });
const n = Number(process.argv[2] ?? 200);
const dots = M.dots(n, 0.3);
console.log('dots', dots.length);
for (const { dot, seed } of dots.slice(0, Number(process.argv[3] ?? 6))) {
  const g = M.into(n, 0.3, dot);
  if (g === null) { console.log(dot, 'no'); continue; }
  console.log(`dot ${dot} seed ${seed} systems ${g.galaxy.systems.length} lives ${g.live.lives.map((x) => x.toFixed(2))}`);
  for (const e of g.live.events.filter(M.W.isWanderer)) {
    const s = g.galaxy.systems[e.system];
    console.log(`   ${e.id} ${e.kind} at ${e.at.toFixed(4)} ${e.minutes.toFixed(1)}min ${e.end} wide ${e.wide.toFixed(2)} ${s.name} #${e.system} planets ${s.planets.map((p) => p.radius.toFixed(2) + '@' + p.a.toFixed(1)).join(' ')} heat ${s.heat.toFixed(2)} r ${s.radius.toFixed(2)} suns ${(s.companions ?? []).map((c) => c.role)}`);
  }
}
