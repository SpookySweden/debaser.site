// PAPER FITS on LAND BY RAIN 3 (4ec7cb3a, its files as they stand in rain3/): the same questions the bench asks of the first land, answered by this one.
// Its rivers are kept as what they are, a way with its water: how far off the nearest one runs and how wide it truly is. How wide it is DRAWN is the picture's to say (rivers.cjs).
const path = require('node:path'); const LIB = require('./rain3/Temp/land-by-rain/lib.cjs'); const { smooth, clamp } = require('../living-ground/grid.cjs');
const K = { SOIL: 0, CRUST: 1, MOSS: 2, GRASS: 3, NEEDLE: 4, BROADLEAF: 5, MARSH: 6, SNOW: 7, ROCK: 8 };
function rainLand(kind = 'temperate', nth = 11) {
  const L = LIB.load(); const ground = L.of(path.join(LIB.GROWN, 'ground.ts')); const { snoise } = L.of(path.join(LIB.TERRAIN, 'noise.ts')); const w = LIB.worldOf(L, kind, nth); const P = L.pieces, B = L.ball, U = L.T.UNDER;
  const land = P.makeLand(w); land.world = P.whole(P.worldSteps(w)); const own = { ...L.T, snoise }; const V = new Float64Array(3);
  // (Every piece that is read, its parents and all its neighbours are grown before it is: what is said of a place never hangs on what was asked before.)
  const need = (name) => { if (land.kept.has(name)) return; for (const p of P.parentsOf(name)) need(p); if (!land.kept.has(name)) P.whole(P.pieceSteps(land, name)); }; const round = new Set();
  const ensure = (q, l) => { for (let m = 1; m <= l; m += 1) { const name = B.pieceAt(m, q[0], q[1], q[2]); if (round.has(name)) continue; round.add(name); need(name); const { f, a0, b0, side } = B.whereIs(name), past = side * 0.02; for (const a of [a0 - past, a0 + side / 2, a0 + side + past]) for (const b of [b0 - past, b0 + side / 2, b0 + side + past]) { L.T.facePoint(f, a, b, V); need(B.pieceAt(m, V[0], V[1], V[2])); } } };
  let lx = 9, ly = 9, lz = 9, lw = 0; const G7 = new Float64Array(7);
  const at = (q, wide) => { if (q[0] === lx && q[1] === ly && q[2] === lz && wide === lw) return G7; ensure(q, Math.ceil(L.ask.levelFor(wide))); ground.groundAt(land, q[0], q[1], q[2], wide); G7.set(U); lx = q[0]; ly = q[1]; lz = q[2]; lw = wide; return G7; };
  const noise = (x, y, z) => snoise(w.hillNoise, x, y, z); const F = B.SIZE[2];
  const slope = (q, wide) => { const g = at(q, wide); const r = g[1] * q[0] + g[2] * q[1] + g[3] * q[2]; return Math.sqrt(Math.max(0, g[1] * g[1] + g[2] * g[2] + g[3] * g[3] - r * r)); };
  const h = (q, wide) => { const v = at(q, wide)[0]; if (v <= 0 || wide > F) return v; const k = smooth(F, F * 0.4, wide), st = Math.min(1, slope(q, wide) / 20), s = F * 5; return Math.max(1e-4, v + k * (0.003 + 0.013 * st) * (noise(q[0] / s, q[1] / s, q[2] / s) + 0.4 * noise((q[0] / s) * 2.3 + 7, (q[1] / s) * 2.3, (q[2] / s) * 2.3))); };
  // RIVERS: two readings of them, one of the coarser pieces for all that is seen from far, one of the finest. How far off its middle the nearest runs, and half its true width (radians).
  const R = { off: 9, half: 0 }; const river = (q, fp) => { const g = at(q, fp > 0.002 ? 0.0049 : 0.0016); R.off = g[4]; R.half = g[5]; return R; };
  const sky = (q) => { B.netAt(q[0], q[1], q[2]); return [B.onNet(land.world.wet), B.onNet(land.world.heat)]; };
  /** What lies there: by warmth, rain, how steep it is and how far from a river; its borders wander by the place's own noise, each wave only where it can be seen. */
  const kind2 = (q, wide) => { const k = kind3(q, wide); /* (A strip of meadow along every river with banks, of uneven width, from a hand's breadth to three rivers wide: a wood to the water's edge hid it as one came down; an even strip looked like a road's verge.) */ if (k !== K.NEEDLE && k !== K.BROADLEAF) return k; const r = river(q, wide); if (r.half <= wide * 0.5 || r.off > r.half * 7) return k; const n = 0.6 * noise(q[0] * 130 + 5, q[1] * 130, q[2] * 130) + 0.4 * noise(q[0] * 420, q[1] * 420 + 8, q[2] * 420); return r.off < r.half * (1.25 + 2.6 * Math.max(0, 0.35 + n * 1.5)) ? (n < -0.1 ? K.MOSS : K.GRASS) : k; };
  const kind3 = (q, wide) => {
    const y = Math.max(0, at(q, Math.max(wide, 1.2e-3))[0]), st = slope(q, Math.max(wide * 1.5, 1.2e-3)); const [rain, heat] = sky(q); let wander = 0; for (const [f, a] of [[9, 0.07], [27, 0.05], [80, 0.035], [240, 0.02]]) wander += a * smooth(0.5, 0.2, wide * f) * noise(q[0] * f + 3, q[1] * f, q[2] * f);
    const T = heat - 32 * y + wander * 18; const r = river(q, wide); const by = r.off < 1 ? smooth(0.02, 0.002, r.off - r.half) : 0; const wet = clamp((rain - 0.08) * 1.25 + wander * 1.6 + 0.22 * by - 0.006 * st, 0, 1);
    if (T < -4) return K.SNOW; if (st > 22 && T < 6) return K.ROCK;
    if (T < 2) return wet > 0.22 ? K.MOSS : K.CRUST; if (T < 8) return wet > 0.34 ? K.NEEDLE : wet > 0.2 ? K.MOSS : wet > 0.12 ? K.CRUST : K.SOIL;
    if (wet > 0.66 && st < 2.5 && y < 0.06) return K.MARSH; const warm = T > 20 ? 0.04 : 0; return wet > 0.5 + warm ? K.BROADLEAF : wet > 0.27 + warm ? K.GRASS : wet > 0.14 ? K.CRUST : K.SOIL;
  };
  return { L, own, w, land, spots: (many) => LIB.spots(L, land, many), h, slope, kind: kind2, river, rain: true, coarse: (q) => LIB.heightAt(L, land, 0, q), S: B.SIZE, sky };
}
module.exports = { rainLand };
