// Two rides of the same tree laid on one another: how many cells of a hundred differ, still by still (any difference at all, and by more than 8 steps of 255).
//   node Temp/JOURNEY/alike.cjs <one ride's folder of parts> <the other's> <part>
const fs = require('node:fs'), path = require('node:path'), { raw, differ } = require('./strip.cjs');
const [a, b, part] = process.argv.slice(2);
(async () => {
  const [A, B] = [a, b].map((f) => JSON.parse(fs.readFileSync(path.join(f, part, 'part.json'), 'utf8')).stills);
  let [bad, most] = [0, 0];
  for (const s of A) {
    const o = B.find((x) => x.file === s.file);
    if (o === undefined) { bad += 1; console.log(`${s.file} is only in the first`); continue; }
    const [p, q] = [await raw(path.join(a, part, s.file)), await raw(path.join(b, part, o.file))];
    let any = 0; for (let i = 0; i < p.length; i += 3) if (p[i] !== q[i] || p[i + 1] !== q[i + 1] || p[i + 2] !== q[i + 2]) any += 1;
    const by = differ(p, q); most = Math.max(most, by); if (any > 0) bad += 1;
    if (any > 0 || s.steps !== o.steps) console.log(`${s.file}: ${any} cells differ, ${by.toFixed(2)} in 100 by over 8 steps; ${s.steps} and ${o.steps} steps${s.late.length + o.late.length > 0 ? `; late: ${s.late.join(', ') || '-'} | ${o.late.join(', ') || '-'}` : ''}`);
  }
  for (const o of B) if (!A.some((s) => s.file === o.file)) { bad += 1; console.log(`${o.file} is only in the second`); }
  console.log(`${part}: ${A.length} and ${B.length} stills; ${bad} not the same to the cell; at most ${most.toFixed(2)} cells in 100 by over 8 steps`);
})();
