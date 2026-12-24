/* TRUE SIZES: at a world. `at(p, ...)` flies to one with moons (temperate or ocean, the most moons first) and stands at its arrival; prints how big it stands. */
const B = require('./bench.cjs');
function arrive(p, { nth = 0, gal = 0, kinds = /temperate|ocean/ } = {}) {
  B.into(p, { nth: gal });
  const all = B.worlds(p).filter((o) => o.q.moons.length > 0 && kinds.test(o.kind)).sort((a, b) => b.q.moons.length - a.q.moons.length || b.q.radius - a.q.radius);
  const it = all[nth];
  p.P.goTo(p.sky, it.k, p.gv(), it.n);
  p.skip(760);
  return it;
}
module.exports = { arrive };
if (require.main === module) (async () => {
  const [out, page = 'black', nth = '0', rolls = '0', on = 'trails'] = process.argv.slice(2), shots = [];
  for (const [t, sw] of [['BEFORE', []], ['NEW', on.split(',')]]) {
    const p = B.start(B.ROOT, { on: sw, page }).open(24), it = arrive(p, { nth: Number(nth) });
    for (let k = 0; k < Math.abs(Number(rolls)); k += 1) { p.act(Number(rolls) > 0 ? 'zoom-in' : 'zoom-out'); p.skip(6); }
    p.skip(60);
    B.settle(p, 30);
    console.log(t, it.kind, it.q.moons.length, 'moons; radius in cells', p.sky.pickR[it.n].toFixed(2), 'zoom', p.sky.visit.zoom.toFixed(3));
    shots.push([t, B.shown(p)]);
  }
  await B.beside(shots, out);
  for (const [t, px] of shots) await B.png(px, out.replace('.png', `-${t}.png`));
})();
