// What the check asks of the grown land, as numbers. Each takes a land with its WORLD made and grows what it needs.
const { grow, growAt, placeOf, within, heightAt, point } = require('./lib.cjs');

/** The next sample down in a kept piece (-1: out), and a river's way from a sample. */
const down = (L, p, c) => { const d = p.rec[c]; if (d === 8) return -1; const K = L.ball.KEEPS; const x = (c % K) + L.grid.DX[d], y = Math.floor(c / K) + L.grid.DY[d]; return x < 0 || y < 0 || x >= K || y >= K ? -1 : y * K + x; };

/** JOINTS: a piece beside its neighbour ahead of it and to its right, both read on the line between them before any blend: [mean, worst] apart, per joint. */
function joints(L, land, l, q) {
  const { CORE, EDGE, KEEPS } = L.ball; const p = growAt(L, land, l, q); const out = [];
  for (const side of [0, 1]) {
    const on = (k, past = 0) => (side === 0 ? placeOf(L, p.name, EDGE + CORE + past, EDGE + k) : placeOf(L, p.name, EDGE + k, EDGE + CORE + past));
    let sum = 0, worst = 0, n = 0; const seen = new Set();
    for (let k = 2; k < CORE - 2; k += 1) {
      const z = on(k); const o = growAt(L, land, l, on(k, 1.5)); seen.add(L.ball.whereIs(o.name).f);
      const [u, v] = within(L, o.name, z); if (u < 0 || v < 0 || u > KEEPS - 1 || v > KEEPS - 1) continue;
      const a = side === 0 ? L.grid.read(p.h, KEEPS, EDGE + CORE, EDGE + k) : L.grid.read(p.h, KEEPS, EDGE + k, EDGE + CORE), b = L.grid.read(o.h, KEEPS, u, v);
      if (a <= 0 && b <= 0) continue; const d = Math.abs(a - b); sum += d; worst = Math.max(worst, d); n += 1;
    }
    if (n > 20) out.push({ l, over: [...seen].some((f) => f !== L.ball.whereIs(p.name).f), mean: sum / n, worst });
  }
  return out;
}

/** RIVERS: places on the parent's rivers (over `least` of the parent's samples of water) inside one child; how far off (parent's samples) the child has at least half that water; `within2` how many within two. */
function rivers(L, land, name, least = 40) {
  const B = L.ball; const c = grow(L, land, name); const p = B.whereIs(name); const l = p.l; const ratio = B.SIZE[l - 1] / B.SIZE[l]; const R = Math.ceil(ratio * 2);
  const places = [];
  if (l === 1) { for (let k = 0; k < land.world.h.length; k += 1) { if (land.world.h[k] <= 0.004 || land.world.area[k] < least * B.SIZE[0] ** 2 * 0.5) continue; const q = [...land.world.at.subarray(k * 3, k * 3 + 3)]; if (B.pieceAt(1, ...q) === name) places.push([q, land.world.area[k]]); } }
  else { const mid = point(L, p.f, p.a0 + p.side / 2, p.b0 + p.side / 2); const o = growAt(L, land, l - 1, mid); const cell = B.SIZE[l - 1] ** 2 * 0.5; for (let y = B.EDGE; y < B.EDGE + B.CORE; y += 1) for (let x = B.EDGE; x < B.EDGE + B.CORE; x += 1) { const k = y * B.KEEPS + x; if (o.h[k] <= 0.004 || o.area[k] < least * cell) continue; const q = placeOf(L, o.name, x, y); if (B.pieceAt(l, ...q) === name) places.push([q, o.area[k]]); } }
  // (Where the finer coast has a bay that the coarser land knew nothing of, a river ends sooner: what the parent had below that is no loss.)
  const drowned = new Set(); const sea = (q) => { const [u, v] = within(L, name, q).map(Math.round); for (let b = -2; b <= 2; b += 1) for (let a = -2; a <= 2; a += 1) { const x = u + a, y = v + b; if (x >= 0 && y >= 0 && x < B.KEEPS && y < B.KEEPS && c.h[y * B.KEEPS + x] <= 0) return true; } return false; };
  for (const [q] of places) if (sea(q)) { let k = l === 1 ? B.cellAt(...q) : (() => { const o = B.pieceAt(l - 1, ...q); const [x, y] = within(L, o, q).map(Math.round); return y * B.KEEPS + x; })(); const o = l === 1 ? null : land.kept.get(B.pieceAt(l - 1, ...q)); for (let m = 0; m < 400 && k >= 0; m += 1) { drowned.add(k); k = l === 1 ? land.world.rec[k] : down(L, o, k); } }
  const keyOf = (q) => { if (l === 1) return B.cellAt(...q); const [x, y] = within(L, B.pieceAt(l - 1, ...q), q).map(Math.round); return y * B.KEEPS + x; };
  let gone = 0, had = 0; const lost = [];
  for (const [q, water] of places) {
    const [u, v] = within(L, name, q); let best = Infinity;
    for (let y = Math.max(0, Math.floor(v) - R); y <= Math.min(B.KEEPS - 1, Math.ceil(v) + R); y += 1) for (let x = Math.max(0, Math.floor(u) - R); x <= Math.min(B.KEEPS - 1, Math.ceil(u) + R); x += 1) if (c.area[y * B.KEEPS + x] >= water * 0.5) { const d = Math.sqrt((x - u) ** 2 + (y - v) ** 2) / ratio; if (d < best) best = d; }
    if (best <= 2) had += 1; else if (drowned.has(keyOf(q))) gone += 1; else lost.push([q, water / (B.SIZE[l - 1] ** 2)]);
  }
  return { all: places.length - gone, gone, had, lost };
}

/** COAST: how far (radians) the grown coast at one fineness lies from the world's own at that fineness: over `many` places on the grown coast, the nearest change of sea and land in the world's own. */
function coast(L, land, l, name) {
  const B = L.ball; const { w } = land; const out = []; const s = B.SIZE[l]; const c = grow(L, land, name); let differ = 0, all = 0;
  const own = new Float32Array(B.KEEPS * B.KEEPS); for (let y = 0; y < B.KEEPS; y += 1) for (let x = 0; x < B.KEEPS; x += 1) own[y * B.KEEPS + x] = L.T.sample(w, ...placeOf(L, name, x, y), s, false);
  const lo = B.EDGE, hi = B.EDGE + B.CORE;
  for (let y = lo; y < hi; y += 1) for (let x = lo; x < hi; x += 1) {
    const k = y * B.KEEPS + x; all += 1; const sea = c.h[k] <= 0; if (sea === own[k] <= 0) continue; differ += 1;
    // (How far to the nearest place where the world's own agrees with ours: that is how far the coast has moved here.)
    let best = 99; for (let r = 1; r < 16 && best > r; r += 1) for (let b = -r; b <= r; b += 1) for (let a = -r; a <= r; a += 1) { if (Math.max(Math.abs(a), Math.abs(b)) !== r) continue; const m = (y + b) * B.KEEPS + x + a; if (own[m] <= 0 === sea) best = Math.min(best, Math.sqrt(a * a + b * b)); }
    out.push(best);
  }
  return { all, differ, far: out };
}
module.exports = { down, joints, rivers, coast, heightAt };
