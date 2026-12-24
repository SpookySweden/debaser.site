/* The views this lane is timed at. */
const { framed } = require('./system.cjs'), { arrive } = require('./world.cjs'), { over } = require('./low.cjs');
const rolls = (p, way, n) => { for (let k = 0; k < n; k += 1) { p.act(way); p.skip(6); } p.skip(60); };
const low = (h) => (p) => { const it = over(p, { nth: 4 }); it.to(h, 0.82, 0, 0.45); p.skip(20); return it; };
module.exports = {
  system: (p) => framed(p, { nth: 5, open: 0.55 }),
  far: (p) => framed(p, { nth: 0, zoom: 6 }),
  world: (p) => arrive(p),
  moons: (p) => { const it = arrive(p); rolls(p, 'zoom-out', 10); return it; },
  orbit: low(0.12), high: low(0.03), mid: low(0.012), lower: low(0.005), under: low(0.0012), floor: low(0.003),
};
