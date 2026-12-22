/* SECOND SUNS: scenes worth filming: a living, hot first sun; for a CAUGHT one a gas giant to see it from. node Temp/SECOND-SUNS/scan.cjs <from> <to> */
const T = require('./stage.cjs');
const M = T.open();
Object.assign(M.F.BRIEF, { pass: true, caught: true });
const n = 200;
const dots = M.dots(n, 0.45);
for (const { dot } of dots.slice(Number(process.argv[2]), Number(process.argv[3]))) {
  const g = M.into(n, 0.45, dot);
  if (g === null) continue;
  for (const e of g.live.events.filter(M.W.isWanderer)) {
    const s = g.galaxy.systems[e.system];
    if ((s.heat < (e.kind === "caught" ? 0.3 : 0.38) || g.galaxy.sb.how[e.system] !== 0) || s.companions || (e.kind === 'caught' && (e.end !== process.argv[4] || !s.planets.some((p) => p.radius > 0.37)))) continue;
    console.log(`dot ${dot} ${e.kind} at ${e.at.toFixed(3)} ${e.minutes.toFixed(1)}min ${e.end} wide ${e.wide.toFixed(2)} ${s.name} heat ${s.heat.toFixed(2)} how ${g.galaxy.sb.how[e.system]} age ${g.galaxy.age?.toFixed(2)} planets ${s.planets.map((p) => p.radius.toFixed(2) + '@' + p.a.toFixed(1)).join(' ')}`);
  }
}
