// THE DRIED SEA's bench (docs/lanes/dried-sea/): the ten SALT worlds with the switch on, from the site's own ground code; and squares of ground looked straight down on.
const S = require('../terrain-bake2/loader.cjs');
const switchOn = (dry = true) => S.switchOn('NEW_KINDS.salt', 'READ.on', ...(dry ? ['GROWN.dry'] : []));
/** The SALT worlds of the sky, in its order. */
function saltWorlds(L, most = Infinity) {
  const out = [];
  for (const e of L.Bo.makeBodies(L.systems)) for (const b of e.bodies) {
    if (out.length >= most || b.kind === 'gas' || b.kind === 'anomaly' || b.moon !== -1 || b.planet < 0) continue;
    if (L.T.worldBasics?.(b, e.suns[0]).kind === 'salt' || L.PLANET.worldBasics(b, e.suns[0]).kind === 'salt') out.push({ id: b.id, w: L.T.makeWorld(b, e.suns[0]), b, sun: e.suns[0] });
  }
  return out;
}
const unit = (v) => { const l = Math.hypot(...v); return v.map((x) => x / l); };
/** A square of ground about `c`, `half` radians to each side, `n` samples along. */
function square(c, half, n) {
  const l = Math.hypot(c[0], c[2]) || 1;
  const e = [c[2] / l, 0, -c[0] / l], u = [c[1] * e[2], c[2] * e[0] - c[0] * e[2], -c[1] * e[0]];
  return (x, y) => { const a = (((x + 0.5) / n) * 2 - 1) * half, b = (((y + 0.5) / n) * 2 - 1) * half; return unit(c.map((v, m) => v + e[m] * a + u[m] * b)); };
}
/** What lies at a place, and its height. */
const kindAt = (L, w, p, fp) => { const h = L.T.sample(w, p[0], p[1], p[2], fp, true); return [L.T.biomeAt(w, p[0], p[1], p[2], h, 0, 0.5), h]; };
/** A place where mud, salt and the pool all lie near. */
function shoreOf(L, w, half = 0.1) {
  const B = L.G_BIOME, pts = L.T.fibonacci(5000);
  let best = null, top = -9;
  for (let k = 0; k < 5000; k += 1) {
    const c = [pts[k * 3], pts[k * 3 + 1], pts[k * 3 + 2]];
    if (Math.abs(c[1]) > 0.7 || ![B.SALT, B.BLUSH, B.BLOOM].includes(kindAt(L, w, c, 0.01)[0])) continue;
    const at = square(c, half, 9), n = {};
    for (let i = 0; i < 81; i += 1) { const b = kindAt(L, w, at(i % 9, (i / 9) | 0), 0.01)[0]; n[b] = (n[b] ?? 0) + 1; }
    const m = Math.min(n[B.MUD] ?? 0, 30) + 1.5 * Math.min((n[B.DEEP] ?? 0) + (n[B.SEA] ?? 0) + (n[B.SHELF] ?? 0), 18) + Math.min(n[B.SALT] ?? 0, 14) + Math.min((n[B.BLUSH] ?? 0) + (n[B.BLOOM] ?? 0), 14);
    if (m > top) { top = m; best = c; }
  }
  return best;
}
module.exports = { switchOn, saltWorlds, square, kindAt, shoreOf, unit };
