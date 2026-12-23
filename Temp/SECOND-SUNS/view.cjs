/* SECOND SUNS: the second suns of one galaxy by its seed (cycle 200): the view to time. node Temp/SECOND-SUNS/view.cjs <seed> */
const T = require('./stage.cjs');
const M = T.open();
Object.assign(M.F.BRIEF, { pass: true, caught: true });
for (const at of [0.15, 0.3, 0.45, 0.6]) {
  const d = M.dots(200, at).find((x) => x.seed === Number(process.argv[2]));
  if (d === undefined) { console.log(at, 'not there'); continue; }
  const g = M.into(200, at, d.dot);
  if (g === null) { console.log(at, 'cannot be gone into'); continue; }
  console.log(`at ${at} dot ${d.dot}, suns from ${g.live.lives.map((x) => x.toFixed(2)).join(' to ')}`);
  for (const e of g.live.events.filter(M.W.isWanderer)) console.log(`  ${e.kind} ${e.end} at ${e.at.toFixed(3)} for ${e.minutes.toFixed(1)} min, ${g.galaxy.systems[e.system].name}, worlds ${g.galaxy.systems[e.system].planets.map((p) => p.radius.toFixed(2)).join(' ')}`);
  break;
}
