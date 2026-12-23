/*
 * NEBULA BODY, THE CHECK: does it stay put, and stay one thing? Reads what `body.cjs` measured (its .json) and says yes or no to five claims.
 *   node Temp/nebula-body/claims.cjs <json>...
 * (For the site's own check: `body.cjs` and this in one file, `trips=10`, both wheels. Red on today's live clouds.)
 */
const fs = require('node:fs');
/** Smaller than this (cells from middle to edge) a cloud is a few dots, and one dot is a tenth of it: not asked. */
const LEAST = 12;
const LIMITS = { size: 0.25, stuck: 6, jump: 0.15, folds: 0.85, again: 0.85 };
const mid = (v, at = 0.5) => [...v].sort((a, b) => a - b)[Math.min(v.length - 1, Math.floor(v.length * at))];
let red = 0;
for (const file of process.argv.slice(2)) {
  if (!fs.existsSync(file)) { console.log(`${file}: not there`); red += 1; continue; }
  const R = JSON.parse(fs.readFileSync(file, 'utf8')), flights = Object.entries(R).filter(([, v]) => v.rows);
  const rows = flights.flatMap(([, v]) => v.rows).filter((r) => r.cells >= LEAST), whole = rows.filter((r) => r.onScreen);
  const lit = whole.filter((r) => r.light > 0.02), usual = lit.length > 0 ? mid(lit.map((r) => r.wide)) : 0;
  // (A cloud gone altogether while it should be before you counts as a size of nothing, unless it was let go dark on purpose: `along`, a star you are at.)
  const off = whole.length === 0 ? 1 : Math.max(...lit.map((r) => Math.abs(r.wide / usual - 1)));
  let stuck = 0;
  for (const [, { rows: all }] of flights) for (let a = 0, k = 1; k < all.length; k += 1) {
    const [p, q] = [all[a], all[k]];
    if (q.cells < LEAST || q.light < 0.02 || Math.abs((q.wide * q.cells) / (p.wide * p.cells) - 1) > 0.02) { a = k; continue; }
    if (q.off > 1.1 && Math.abs(q.cells / p.cells - 1) > 0.12) stuck = Math.max(stuck, k - a);
  }
  const jump = Math.max(...rows.filter((r) => r.light > 0.1).map((r) => r.jump ?? 0)), folds = Math.min(1, ...rows.map((r) => r.same).filter(Number.isFinite));
  const again = Object.values(R).filter((v) => typeof v === 'string').map((v) => Number(/folds alike ([-\d.]+)/.exec(v)?.[1])).filter(Number.isFinite);
  const said = [
    ['ONE SIZE: its light is as wide on the screen as a body there would be', off <= LIMITS.size, `out by ${(100 * off).toFixed(0)}% at the worst`],
    ['NOT STUCK TO THE SCREEN: as you come nearer or go off, so does it', stuck <= LIMITS.stuck, `stood still for ${stuck} pictures while its true size changed`],
    ['NO JUMP: no picture shows what the last one and the move do not explain', jump <= LIMITS.jump, `${(100 * jump).toFixed(0)}% of the light at the worst`],
    ['ONE SHAPE: the same folds a third nearer or farther', folds >= LIMITS.folds, `${folds.toFixed(2)} at the worst (1: the same)`],
    ['THE SAME PLACE AGAIN, THE SAME CLOUD: in against out', again.every((v) => v >= LIMITS.again), again.length === 0 ? 'not flown' : again.map((v) => v.toFixed(2)).join(', ')],
  ];
  console.log(`\n${file.split(/[\\/]/).pop()}: ${said.filter((s) => s[1]).length} of ${said.length}`);
  for (const [what, ok, how] of said) { if (!ok) red += 1; console.log(`  ${ok ? 'ok ' : 'RED'}  ${what}: ${how}`); }
}
process.exit(red > 0 ? 1 : 0);
