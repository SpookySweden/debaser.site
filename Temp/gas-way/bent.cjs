// HOW FAR THE NEAR CLOUDS SHOWN HAVE TO BE BENT in every picture of the film's own ride: cells, for the nearest of them; and how old their ring is, how fine, how many are on their way. The pictures over `least` cells are named: those are the ones to look at for torn edges.
//   node Temp/gas-way/bent.cjs [least 6] [k p]
setTimeout(() => process.exit(3), 170_000).unref();
require('./quick.cjs');
const P = require('./page.cjs'), { ride } = require('./ride.cjs'), R = P.kit.of('starfieldplus', 'gas', 'rings.ts'), D = P.kit.of('starfieldplus', 'gas', 'draw.ts');
const [least = '6', k = '7', p = '3'] = process.argv.slice(2), all = [], TAU = Math.PI * 2;
let seen = null; const was = D.drawGas; D.drawGas = (...a) => { const r = was(...a), v = a[3]; if (v.height < 0.03) { const it = R.ringShown(), [cells] = R.bentBy(v.height, it.x, it.y, 1, 1); seen = { cells, late: R.RING.late, fine: R.RING.fine, height: v.height / P.WAY.DEEP, of: it.of !== null }; } return r; };
void TAU;
(async () => {
  await ride(P, { k: +k, p: +p, draw: (f) => f > 140 && f < 620, see: (f) => { if (seen !== null) all.push({ f, ...seen }); seen = null; } });
  const cells = all.map((a) => a.cells).sort((a, b) => a - b), at = (s) => cells[Math.floor(cells.length * s)].toFixed(1);
  console.log(`${all.length} pictures: bent by ${at(0.5)} cells in the middle, ${at(0.95)} one in twenty, ${at(0.999)} at most`);
  for (const a of all) if (a.cells > +least) console.log(`  ${(a.f / 30).toFixed(2)} s (${a.f}): ${a.cells.toFixed(1)} cells, ${a.late} steps past its moment, fineness ${a.fine}, height ${a.height.toFixed(2)}`);
  process.exit(0);
})();
