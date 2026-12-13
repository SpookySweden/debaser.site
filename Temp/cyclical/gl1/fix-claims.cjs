const fs = require('fs');
const edit = (f, pairs) => { let s = fs.readFileSync(f, 'utf8'); for (const [a, b] of pairs) { if (s.split(a).length !== 2) throw new Error(f + ': ' + a.slice(0, 70)); s = s.replace(a, b); } fs.writeFileSync(f, s); };
edit('Temp/check-omega-where.cjs', [
  ['  for (const f of [0.3, 0.6]) {\n    for (const s of live(f)) {', '  let late = 0;\n  for (const f of [0.3, 0.6, 0.7]) {\n    let here = 0;\n    for (const s of live(f)) {'],
  ['        checked += 1;\n      }\n      if (checked > 2000) break;', '        checked += 1;\n        here += 1;\n        if (f > 0.5) late += 1;\n      }\n      if (here > 1500) break;'],
  ["  ok(checked > 1000, `4: ${checked} neighbours: sorted, not itself, live, nearing as the rails say`);", "  ok(checked > 3000 && late > 1500, `4: ${checked} neighbours (${late} late in the hour, while holes take galaxies): sorted, not itself, live, nearing as the rails say`);"],
]);
edit('Temp/check-omega-brief.cjs', [
  ["execFileSync('git', ['show', 'origin/main:app/lib/backdrops/cyclical/fated.ts']", "execFileSync('git', ['show', '8085924e~1:app/lib/backdrops/cyclical/fated.ts']"],
]);
console.log('ok');
