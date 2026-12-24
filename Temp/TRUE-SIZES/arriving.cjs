/* TRUE SIZES 2, its stills: a world gone to from its system's view, BEFORE beside NEW: as large in the picture (the old zoom stops short), on the way and there. node arriving.cjs <out.png> [page] */
const B = require('./bench.cjs'), { arrive } = require('./world.cjs');
(async () => {
  const [out, page = 'black'] = process.argv.slice(2), shots = [[], []];
  await Promise.all([[], ['trails', 'bodies']].map(async (on, n) => {
    const p = B.start(B.ROOT, { on, page }).open(24), it = arrive(p), g = p.sky; p.P.goTo(g, it.k, p.gv(), -1); p.skip(420); g.visit.zoom = g.visit.shown = 1; g.visit.pitch = -0.8; p.skip(30); B.settle(p, 40);
    p.P.goTo(g, it.k, p.gv(), it.n);
    for (const at of [0.35, 0.62, 0.72, 1]) { while (g.visit.arrive < at) { p.skip(1); if (g.visit.arrive > at - 0.08) p.draw(); } if (at === 1) for (let k = 0; k < 40; k += 1) { p.skip(1); p.draw(); } p.draw(); shots[n].push([`${n ? 'NEW' : 'BEFORE'} · ${at === 1 ? 'THERE' : `${Math.round(at * 100)}% OF THE WAY`}`, B.shown(p)]); }
  }));
  for (let i = 0; i < 4; i += 1) await B.beside([shots[0][i], shots[1][i]], out.replace('.png', `-${i}.png`));
  process.exit(0);
})();
