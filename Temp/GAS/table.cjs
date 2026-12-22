/** The purses in numbers. node Temp/GAS/table.cjs [how many galaxies] */
const { kit, PATCHES } = require('./kit.cjs');
const K = kit();
for (const patch of PATCHES.slice(0, Number(process.argv[2] ?? 10))) {
  const g = K.galaxyOf(patch);
  const n = (what) => g.book.lines.filter((l) => l.what === what).length;
  console.log(`\n${patch} ${g.kind} lit ${(g.fate.ignite * 60).toFixed(1)} tau ${(g.fate.tau * 60).toFixed(1)} taken ${(g.fate.swallow * 60).toFixed(1)} · suns ${g.suns.length} born ${n('BORN')} shells ${n('SHELL')} blasts ${n('BLAST')}`);
  const lit = g.fate.ignite * 60;
  let [i, seen] = [0, 0];
  for (const m of [-1, 0.2, 0.6, 1, 2, 3, 5, 8, 12, 20, 30].map((d) => lit + d).filter((m) => m < 59)) {
    const p = g.purse.at(m / 60);
    // How much of the map's gas is there, on a finer sheet than the purse's own: with its bubbles.
    let [was, now] = [0, 0];
    const wide = 70, reach = g.spent.reach;
    for (let a = 0; a < wide; a += 1) for (let b = 0; b < wide; b += 1) { const x = ((a + 0.37) / wide) * 2 * reach - reach, z = ((b + 0.37) / wide) * 2 * reach - reach; was += g.young.at(x, 0, z).gas; now += g.spent.cold(x, 0, z, m / 60); }
    console.log(`  +${(m - lit).toFixed(1).padStart(5)} min  gas ${(p.gas * 100).toFixed(1).padStart(5)} ash ${(p.ash * 100).toFixed(2).padStart(5)} suns ${(p.suns * 100).toFixed(1).padStart(5)} embers ${(p.embers * 100).toFixed(2).padStart(5)} heart ${(p.heart * 100).toFixed(2)} lost ${(p.lost * 100).toFixed(2)}  seen ${(g.purse.seen(m / 60) * 100).toFixed(1)}  on the map ${((now / was) * 100).toFixed(1)}  dusty ${g.purse.dusty(m / 60).toFixed(2)}`);
  }
}
