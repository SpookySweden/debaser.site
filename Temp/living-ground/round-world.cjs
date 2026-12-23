// The world the round proof is made on, and the spot it comes down to: a great river below high ground, in a mild country, by the world's own numbers.
const path = require('node:path');
const { makeLoader, ROOT, TERRAIN } = require('../terrain-bake2/loader.cjs');
const { makeRound } = require('./round.cjs');
const KIND = 'temperate', NTH = 11;
function terrain(get = makeLoader()) {
  const at = (f) => get(path.join(TERRAIN, `${f}.ts`)); const SF = path.join(ROOT, 'app', 'lib', 'backdrops', 'starfieldplus');
  const T = { ...at('planet'), ...at('tiles'), ...at('biome'), snoise: at('noise').snoise };
  T.worldOf = () => { let left = NTH; for (const s of get(path.join(SF, 'bodies.ts')).makeBodies(get(path.join(SF, 'universe.ts')).makeUniverse())) for (const b of s.bodies) { if (b.kind === 'gas' || b.kind === 'anomaly' || b.moon !== -1 || b.planet < 0) continue; const w = T.makeWorld(b, s.suns[0]); if (w.kind === KIND && left-- === 0) return w; } throw new Error('no such world'); };
  return T;
}
/** The spot: scored over the coarse net. */
function spotOf(R) {
  const { world } = R; let best = -1, top = -Infinity;
  for (let c = 0; c < world.h.length; c += 1) {
    const y = world.at[c * 3 + 1]; if (world.h[c] < 0.03 || world.h[c] > 0.3 || Math.abs(y) > 0.6) continue;
    const q = [world.at[c * 3], y, world.at[c * 3 + 2]];
    let high = 0; for (let k = 0; k < 10; k += 1) { const a = k * 0.6283185; const e = [q[2], 0, -q[0]], n = [q[1] * e[2], q[2] * e[0] - q[0] * e[2], -q[1] * e[0]]; const p = q.map((v, i) => v + 0.07 * (Math.cos(a) * e[i] + Math.sin(a) * n[i])); high = Math.max(high, R.worldAt(world.h, p)); }
    const wet = world.wet[c];
    const mark = Math.log(world.area[c] / 4e-4) * 0.25 + Math.min(0.6, high - world.h[c]) * 4 - Math.abs(wet - 0.42) * 2;
    if (mark > top) { top = mark; best = c; }
  }
  return best;
}
/** One river, found at each fineness: the greatest water near where the coarser land had it. */
function follow(R) {
  const c = spotOf(R); const { world } = R;
  const out = [{ l: 0, q: [world.at[c * 3], world.at[c * 3 + 1], world.at[c * 3 + 2]], water: world.area[c], off: 0 }];
  for (let l = 1; l <= 3; l += 1) {
    const was = out[l - 1]; const p = R.pieceOf(l, was.q); const [x0, y0] = R.inPiece(p, was.q); const reach = Math.ceil((R.SPACING[l - 1] / R.SPACING[l]) * 4);
    // (The nearest place that carries at least half the water: not the greatest, which only leads downstream.)
    let best = -1, top = Infinity;
    for (let y = Math.max(1, Math.round(y0) - reach); y <= Math.min(R.N - 2, Math.round(y0) + reach); y += 1) for (let x = Math.max(1, Math.round(x0) - reach); x <= Math.min(R.N - 2, Math.round(x0) + reach); x += 1) { const i = y * R.N + x; const d = (x - x0) ** 2 + (y - y0) ** 2; if (p.area[i] > was.water * 0.5 && p.h[i] > 0 && d < top) { top = d; best = i; } }
    const lost = best < 0; if (lost) best = Math.round(y0) * R.N + Math.round(x0);
    const x = best % R.N, y = (best / R.N) | 0;
    out.push({ l, lost, q: R.point(p.f, p.a0 + ((x - R.PAD) / R.CORE) * p.side, p.b0 + ((y - R.PAD) / R.CORE) * p.side), water: p.area[best], off: Math.hypot(x - x0, y - y0) * (R.SPACING[l] / R.SPACING[l - 1]) });
  }
  return out;
}
module.exports = { terrain, spotOf, follow, makeRound };
