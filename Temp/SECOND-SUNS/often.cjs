/* SECOND SUNS: how many of each a spiral has in one cycle (an hour), over the web's own spirals and their own lives. node Temp/SECOND-SUNS/often.cjs */
const T = require('./stage.cjs');
const M = T.open();
Object.assign(M.F.BRIEF, { pass: true, caught: true });
const ST = require(T.OUT + '/backdrops/cyclical/structure.js');
const sum = { spirals: 0, lit: 0, pass: 0, caught: 0, seen: 0 };
for (const { dot } of M.dots(200, 0.45).slice(0, 220)) {
  const g = M.into(200, 0.45, dot);
  if (g === null || ST.STRUCTURE_OF.get(g.galaxy)?.kind !== 'spiral') continue;
  sum.spirals += 1;
  sum.lit += Math.max(0, Math.min(1, g.live.lives[1]) - Math.max(0, Math.min(1, g.live.lives[0]))) * 60;
  for (const e of g.live.events.filter(M.W.isWanderer)) { sum[e.kind] += 1; sum.seen += e.kind === 'pass' ? 3 : e.minutes; }
  if (sum.spirals >= 40) break;
}
console.log(sum, 'a spiral: suns lit', (sum.lit / sum.spirals).toFixed(0), 'min of the hour;', (sum.pass / sum.spirals).toFixed(2), 'pass,', (sum.caught / sum.spirals).toFixed(2), 'caught; one in some system of it', (sum.seen / sum.spirals).toFixed(1), 'min of the hour');
