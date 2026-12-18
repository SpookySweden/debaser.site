// M4d scratch: build the hook-up check's 21 galaxies from a compiled tree and write their charts to a JSON file.
//   node Temp/chartsteps/snap.cjs <compiled folder (holds cyclical/structure.js)> <out.json>
const fs = require('node:fs');
const path = require('node:path');
const OUT = path.resolve(process.argv[2]);
const ST = require(path.join(OUT, 'cyclical', 'structure.js'));
const jobs = [];
for (let i = 0; i < 10; i += 1) jobs.push(['spiral', 1000 + 7919 * i]);
for (let i = 0; i < 5; i += 1) jobs.push(['giant', 50000 + 104729 * i]);
for (let i = 0; i < 5; i += 1) jobs.push(['dwarf', 90000 + 1299709 * i]);
jobs.push(['spiral', 1998, { kind: 'spiral', heart: { r: 10, suns: 4000000 }, home: true, tilt: 0 }]);
const rows = jobs.map(([kind, seed, own]) => {
  const spec = own ?? { kind, heart: null };
  const c = ST.finishBuild(ST.buildSteps(seed, spec)).structure.chart;
  const arr = (t) => Array.from(t);
  return { name: `${kind[0]}${seed}${own ? 'H' : ''}`, kind, count: c.count, core: c.core, n: c.tier.length, a: arr(c.a), b: arr(c.b), k: arr(c.kind), tier: arr(c.tier), anchors: c.anchors, hidden: c.hidden };
});
fs.writeFileSync(path.resolve(process.argv[3]), JSON.stringify(rows));
console.log(`snap: ${rows.length} galaxies -> ${process.argv[3]}`);
