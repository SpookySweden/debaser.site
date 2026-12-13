const fs = require('fs');
const f = 'Temp/check-omega-where.cjs';
let s = fs.readFileSync(f, 'utf8');
const r = (a, b) => { if (s.split(a).length !== 2) throw new Error(a.slice(0, 60)); s = s.replace(a, b); };
r(` *   2. through the hour the crowd rises in a knot and falls in a void (mean counts at the start against mid-hour), and a void
 *      mid-hour reads less crowded than a knot;`,
` *   2. through the hour (medians): a knot gathers to at least twice its start by mid-hour; a void's galaxies first run out
 *      onto its walls (the Zel'dovich web empties a void that way) and then thin, by f 0.65 under their start and a quarter
 *      under their busiest; mid-hour a void reads under half a knot;`);
const from = s.indexOf('// 2. The crowd through the hour.');
const to = s.indexOf("ok(start.every((s) => s.crowd");
r(s.slice(from, to), `// 2. The crowd through the hour (medians).
const median = (list, place) => {
  const of = list.filter((s) => s.place === place).map((s) => s.count).sort((a, b) => a - b);
  return of.length === 0 ? NaN : of[Math.floor((of.length - 1) / 2)];
};
const start = live(0.05);
const mid = live(0.45);
const knot0 = median(start, 'knot');
const knot1 = median(mid, 'knot');
const voids = [0.05, 0.2, 0.3, 0.45, 0.55, 0.65].map((f) => median(f === 0.05 ? start : f === 0.45 ? mid : live(f), 'void'));
const voidLate = voids[voids.length - 1];
const voidMost = Math.max(...voids);
ok(knot1 >= 2 * knot0, \`2: a knot gathers: median count \${knot0} at the start, \${knot1} mid-hour\`);
ok(voidLate < voids[0] && voidLate <= 0.75 * voidMost, \`2: a void thins late: medians \${voids.join(', ')} (f 0.05 to 0.65)\`);
ok(voids[3] < knot1 / 2, \`2: mid-hour a void (\${voids[3]}) reads under half a knot (\${knot1})\`);
`);
fs.writeFileSync(f, s);
console.log('ok');
