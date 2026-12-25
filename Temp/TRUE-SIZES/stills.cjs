/* TRUE SIZES 4, the stills: plain main beside this tree with its switches on, each a file of its own, 600 x 323, a pixel a cell. node Temp/TRUE-SIZES/stills.cjs <main's tree> <out folder> <black|brown> <system|arriving|clouds|evening>... */
process.env.TS_W ??= '600'; process.env.TS_H ??= '323';
const path = require('node:path');
const B = require('./bench.cjs'), { framed } = require('./system.cjs'), { arrive } = require('./world.cjs'), { over } = require('./low.cjs');
const [old, out, page, ...views] = process.argv.slice(2);
const settle = (p, n) => { p.st.passage = undefined; for (let k = 0; k < n; k += 1) { p.skip(1); p.draw(); } };
const VIEWS = {
  system: { on: ['trails', 'bodies'], async take(p, put) { framed(p, { nth: 5, open: 0.55, zoom: 0.95 }); B.settle(p); await put('1-system'); } },
  arriving: { on: ['trails', 'bodies'], async take(p, put) {
    const it = arrive(p), g = p.sky;
    p.P.goTo(g, it.k, p.gv(), -1); p.skip(420); g.visit.zoom = g.visit.shown = 1; g.visit.pitch = -0.8; p.skip(30); B.settle(p, 40);
    p.P.goTo(g, it.k, p.gv(), it.n);
    for (const [name, at] of [['far', 0.35], ['near', 0.72], ['there', 1]]) {
      while (g.visit.arrive < at) { p.skip(1); if (g.visit.arrive > at - 0.08) p.draw(); }
      settle(p, at === 1 ? 40 : 0); p.draw();
      await put(`2-arriving-${name}`);
    }
  } },
  clouds: { on: ['deck'], async take(p, put) {
    const it = over(p, { nth: 4, round: 0.82 });
    for (const [name, high, clouds] of [['high', 0.03, 0.45], ['in', 0.0021, 0.7], ['under', 0.0012, 0.7]]) {
      // (Low down the place with more cloud: there is little to come down through where it is clear.)
      if (name === 'in') it.held = undefined;
      it.to(high * (name === 'in' ? 1.06 : 1), 0.82, 0, clouds); settle(p, 40);
      // (In the deck as one goes through it: one who stays sees out of it.)
      if (name === 'in') { p.sky.visit.terrain.c.lhAim = Math.log(0.0019); for (let k = 0; k < 40 && p.P.terrainAway(p.sky) - 1 > 0.00203; k += 1) { p.skip(1); p.draw(); } }
      await put(`3-clouds-${name}`, p.P.terrainAway(p.sky) - 1);
    }
  } },
  evening: { on: ['deck'], async take(p, put) { for (const [name, high] of [['high', 0.02], ['under', 0.0012]]) { const it = over(p, { nth: 4, round: 1.5 }); it.to(high, 1.5, 0, 0.45); settle(p, 40); await put(`3-evening-${name}`, p.P.terrainAway(p.sky) - 1); } } },
};
(async () => {
  for (const view of views) for (const [name, tree, on] of [['before', old, []], ['after', B.ROOT, VIEWS[view].on]]) {
    const p = B.start(tree, { on, page }).open(24);
    await VIEWS[view].take(p, async (file, high) => { await B.png(B.shown(p), path.join(out, `${file}-${page}-${name}.png`), 1); console.log(`${file} ${page} ${name}${high === undefined ? '' : ` ${high.toFixed(5)} radii up`}`); });
  }
  process.exit(0);
})();
