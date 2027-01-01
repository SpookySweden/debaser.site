/* KNOTS, THREADS AND HOLLOWS each for themselves: where do far and near part? Limits: GRAVITY.md, "Is it the knots?". Reads what gravity.cjs --each 1 wrote.
   node Temp/TRUE-WEB/knots.cjs <dir> */
'use strict';
const fs = require('node:fs'), path = require('node:path'), files = [], walk = (d) => { for (const e of fs.readdirSync(d, { withFileTypes: true })) { const p = path.join(d, e.name); if (e.isDirectory()) walk(p); else if (/^grav-.*\.json$/.test(e.name)) files.push(p); } }; walk(process.argv[2]);
const at = (l, q) => { const s = [...l].sort((a, b) => a - b); return s.length ? s[Math.min(s.length - 1, Math.floor(q * s.length))] : NaN; };
for (const planted of [0, 1]) { const runs = files.flatMap((f) => JSON.parse(fs.readFileSync(f, 'utf8'))).filter((r) => r.depth === 2 && r.each && r.planted === planted); if (!runs.length) continue;
  const all = runs.flatMap((r) => r.each.split(',').map((t) => [r.n, ...t.split(' ').map(Number)])); console.log(planted ? '\nPLANTED (the far run of another universe)' : 'THE REAL ONES', [...new Set(runs.map((r) => r.n))].join(' '), `${runs.length} places, ${all.length} galaxies`);
  for (const knot of [200, 100, 400]) { console.log(` a knot is over ${knot} times even${knot === 200 ? '  <- this one decides' : ''}`);
    for (const [name, ok] of [['hollows', (v) => v < 1], ['threads', (v) => v >= 1 && v <= knot], ['knots', (v) => v > knot]]) { const g = all.filter((a) => ok(a[1])), d = g.map((a) => a[3]); let per = ''; if (knot === 200) per = [...new Set(g.map((a) => a[0]))].map((n) => { const e = g.filter((a) => a[0] === n).map((a) => a[3]); return `${at(e, 0.5)}/${at(e, 0.9)}`; }).join('  ');
      console.log(`  ${name.padEnd(8)} ${((100 * g.length) / all.length).toFixed(1).padStart(5)} in 100   ${at(d, 0.5)} / ${at(d, 0.9)}   far has it in a knot too: ${((100 * g.filter((a) => a[2] > knot).length) / g.length).toFixed(0)}   ${per}`); } } }
