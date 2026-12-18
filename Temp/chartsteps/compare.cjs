// M4d proof 2: the 21 charts of this tree against the twigs branch's own (96bbfdf4), snapshots made by snap.cjs.
//   node Temp/chartsteps/compare.cjs <base.json> <now.json>
// Identical charts pass. A galaxy may differ only if its base chart had no charted anchor (repair 1's kind): it is listed with its tiers.
const fs = require('node:fs');
const [base, now] = [process.argv[2], process.argv[3]].map((f) => JSON.parse(fs.readFileSync(f, 'utf8')));
const TIERS = ['anchor', 'hub', 'place', 'outlier', 'remote', 'uncharted'];
const mix = (t) => TIERS.map((_, i) => t.filter((x) => x === i).length);
let same = 0;
let bad = 0;
const differ = [];
for (const [i, x] of base.entries()) {
  const y = now[i];
  const eq = x.name === y.name && ['a', 'b', 'k', 'tier', 'anchors', 'hidden'].every((f) => JSON.stringify(x[f]) === JSON.stringify(y[f]));
  if (eq) {
    same += 1;
    console.log(`same   ${x.name}: ${x.count} lines / ${x.n} suns`);
    continue;
  }
  const allowed = x.anchors.length === 0;
  if (!allowed) bad += 1;
  differ.push(x.name);
  const gx = mix(x.tier.slice(0, x.core));
  const gy = mix(y.tier.slice(0, y.core));
  console.log(`${allowed ? 'DIFFER (no anchor: repair 1)' : 'BAD DIFFER'} ${x.name}: lines ${x.count} -> ${y.count}; own suns anchor/hub/place/outlier/remote/uncharted ${gx.join('/')} -> ${gy.join('/')}`);
}
console.log(`COMPARE ${bad === 0 ? 'OK' : 'FAILED'}: ${same} of ${base.length} identical; differing: ${differ.join(' ') || 'none'}`);
process.exit(bad === 0 ? 0 : 1);
