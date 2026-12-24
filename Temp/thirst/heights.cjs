// ONE LAND AT EVERY HEIGHT: how much of the belt is green on tiles of every depth, at the same places; and at how many of them the share changes by more than half from one depth to the next.
const { load, worldOf } = require('../terrain-readable/lib.cjs'); const { grower } = require('../who-lives-where/measure.cjs');
/** `worlds` worlds' belts: { share: by depth, jump: by depth }. A place is in the belt when any depth shows an in-between kind there. */
function heights(L, worlds, levels = [3, 4, 5, 6, 7, 8, 9, 10]) {
  const B = L.T.BIOME; const share = new Map(L.G_BELTS.map(([k, , , s]) => [k, s])); for (const [k, s] of [[B.GRASS, 1], [B.SAVANNA, 1], [B.HOT_DESERT, 0], [B.COLD_DESERT, 0]]) share.set(k, s); const mids = new Set(L.G_BELTS.map((b) => b[0])); const sum = levels.map(() => 0), jump = levels.map(() => 0); let n = 0; const V = new Float64Array(3);
  for (const nth of worlds) { const { w } = worldOf(L, 'temperate', nth); const net = L.T.makeRivers(w); L.T.bakeRiversSome(net, Infinity); const g = grower(L, w, net); const pts = L.T.fibonacci(60000);
    // (Patches where bands stand on the ground itself, 9 deep, well inside the belt: many small ones, the coarse depths' samples lie far apart.)
    const green = new Set([B.GRASS, B.SAVANNA]), bare = new Set([B.HOT_DESERT, B.COLD_DESERT]);
    let tiles = 0; for (let k = 0; k < 60000 && tiles < 36; k += 61) { const p = [0, 1, 2].map((m) => pts[k * 3 + m]); if (L.T.sample(w, ...p, 0.012, true) < 0.01) continue; const s0 = L.T.slopeOfOut(); if (s0 < 0.0034 || s0 > 0.02) continue; L.TL.faceOf(...p); const [f, a, b] = L.TL.FA; if (Math.abs(a) > 0.95 || Math.abs(b) > 0.95) continue; let [on, off] = [0, 0]; for (let j = -2; j <= 2; j += 1) for (let i = -2; i <= 2; i += 1) { L.TL.facePoint(f, a + i * 0.0011, b + j * 0.0011, V); const c = g.at(V[0], V[1], V[2], 9); if (green.has(c)) on += 1; if (bare.has(c)) off += 1; } if (on < 6 || off < 6) continue; tiles += 1;
      for (let j = -4; j <= 4; j += 1) for (let i = -4; i <= 4; i += 1) { L.TL.facePoint(f, a + i * 0.0011, b + j * 0.0011, V); const s = levels.map((lv) => share.get(g.at(V[0], V[1], V[2], lv))); if (s.some((x) => x === undefined)) continue; n += 1; s.forEach((x, m) => { sum[m] += x; if (m > 0 && Math.abs(x - s[m - 1]) > 0.5) jump[m] += 1; }); } } }
  return { n, levels, share: sum.map((v) => v / n), jump: jump.map((v) => v / n) };
}
module.exports = { heights };
if (require.main === module) { const L = load(); L.LIFE.GROWN.on = L.LIFE.GROWN.thirst.on = true; const r = heights(L, [2, 4, 16, 28]); console.log(r.n, 'places'); r.levels.forEach((lv, m) => console.log(`tiles ${lv} deep: ${(100 * r.share[m]).toFixed(1)}% green; ${(100 * r.jump[m]).toFixed(1)}% of the places change by more than half`)); }
