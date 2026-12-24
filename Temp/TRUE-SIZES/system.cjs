/* TRUE SIZES 1: a system framed, seen from well over its plane. `at(p)` goes there. */
const B = require('./bench.cjs');
/** The galaxy's `nth` best system: many worlds, none of them two suns; `open`: how far over its plane (0 flat on its edge, 1.57 from straight above is 0). */
function framed(p, { nth = 0, zoom = 0.8, open = 0.95, kind = 'spiral', gal = 0 } = {}) {
  B.into(p, { kind, nth: gal });
  const g = p.sky;
  const list = g.systems.map((s, k) => [s.companions?.length ? -1e9 : Math.min(6, s.planets.length) * 0.3 + (s.planets.some((q) => q.ring) ? 0.3 : 0) - Math.abs(Math.hypot(s.x, s.z) / g.portrait.radius - 0.5), k]).filter(([, k]) => B.shines(g, k)).sort((a, b) => b[0] - a[0]);
  const k = list[nth][1], s = g.systems[k], q = s.planets[0];
  const up = [q.py * q.qz - q.pz * q.qy, q.pz * q.qx - q.px * q.qz, q.px * q.qy - q.py * q.qx], l = Math.hypot(...up) * (up[1] < 0 ? -1 : 1), n = up.map((c) => c / l), side = Math.hypot(q.px, q.py, q.pz);
  const look = [q.px, q.py, q.pz].map((c, i) => -(n[i] * Math.cos(open) + (c / side) * Math.sin(open)));
  B.stand(p, k, zoom, { x: s.x + look[0], y: s.y + look[1], z: s.z + look[2] });
  return k;
}
module.exports = { framed };
if (require.main === module) (async () => {
  const [out, page = 'black', nth = '0', zoom = '0.8'] = process.argv.slice(2);
  const shots = [];
  for (const [t, on] of [['BEFORE', []], ['NEW', ['trails']]]) {
    const p = B.start(B.ROOT, { on, page }).open(24);
    framed(p, { nth: Number(nth), zoom: Number(zoom), open: Number(process.env.OPEN ?? 0.95) });
    B.settle(p);
    if (process.env.HAND) { const v = p.sky; const q = Number(process.env.HAND); p.env.pointer = { x: v.pickX[q], y: v.pickY[q], down: false }; p.draw(); }
    shots.push([t, B.shown(p)]);
  }
  await B.beside(shots, out);
  for (const [t, px] of shots) await B.png(px, out.replace('.png', `-${t}.png`));
})();
