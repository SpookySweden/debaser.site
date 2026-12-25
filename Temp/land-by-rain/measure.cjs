// What the check asks of the grown land, as numbers. Each takes a land with its WORLD made and grows what it needs.
const { grow, growAt, placeOf, within, heightAt, point } = require('./lib.cjs');

/** The next sample down in a kept piece (-1: out), and a river's way from a sample. */
const down = (L, p, c) => { const d = p.rec[c]; if (d === 8) return -1; const K = L.ball.KEEPS; const x = (c % K) + L.grid.DX[d], y = Math.floor(c / K) + L.grid.DY[d]; return x < 0 || y < 0 || x >= K || y >= K ? -1 : y * K + x; };

/** How steep a piece's own ground is round a place on its joint (heights a sample): the mean over the nine by nine samples about it, both ways. A step of a tenth of it for each of the blend's twenty samples is hidden by it. */
const steepBy = (L, p, x, y) => { const K = L.ball.KEEPS; let s = 0; for (let b = -4; b <= 4; b += 2) for (let a = -4; a <= 4; a += 2) { const i = (y + b) * K + x + a; const u = (Math.max(0, p.h[i + 1]) - Math.max(0, p.h[i - 1])) / 2, v = (Math.max(0, p.h[i + K]) - Math.max(0, p.h[i - K])) / 2; s += Math.sqrt(u * u + v * v); } return s / 25; };
/** JOINTS: a piece beside its neighbour ahead of it and to its right, both read on the line between them before any blend: [mean, worst] apart, per joint. */
function joints(L, land, l, q) {
  const { CORE, EDGE, KEEPS } = L.ball; const p = growAt(L, land, l, q); const out = [];
  for (const side of [0, 1]) {
    const on = (k, past = 0) => (side === 0 ? placeOf(L, p.name, EDGE + CORE + past, EDGE + k) : placeOf(L, p.name, EDGE + k, EDGE + CORE + past));
    let sum = 0, worst = 0, n = 0; const seen = new Set(); const at = [];
    for (let k = 2; k < CORE - 2; k += 1) {
      const z = on(k); const o = growAt(L, land, l, on(k, 1.5)); seen.add(L.ball.whereIs(o.name).f);
      const [u, v] = within(L, o.name, z); if (u < 0 || v < 0 || u > KEEPS - 1 || v > KEEPS - 1) continue;
      const a = side === 0 ? L.grid.read(p.h, KEEPS, EDGE + CORE, EDGE + k) : L.grid.read(p.h, KEEPS, EDGE + k, EDGE + CORE), b = L.grid.read(o.h, KEEPS, u, v);
      if (a <= 0 && b <= 0) continue; const d = Math.abs(a - b); sum += d; worst = Math.max(worst, d); n += 1; at.push([d, steepBy(L, p, side === 0 ? EDGE + CORE : EDGE + k, side === 0 ? EDGE + k : EDGE + CORE)]);
    }
    // (And as it is read, blended: the steepest step from sample to sample across the joint, and in the open ground to either side of it. Heights a sample.)
    const far = (k, x) => heightAt(L, land, l, on(k, x)); let step = 0, open = 0;
    for (let k = 4; k < CORE - 4 && n > 20; k += 3) for (let x = -30; x < 30; x += 1) { if (Math.abs(x + 0.5) > 11 && Math.abs(x + 0.5) < 13) continue; const a = far(k, x), b = far(k, x + 1); if (a <= 0 || b <= 0) continue; const d = Math.abs(a - b); if (Math.abs(x + 0.5) < 11) step = Math.max(step, d); else open = Math.max(open, d); }
    // (And what the blend itself adds: how much steeper a step is, as read, than the same step in the steeper of the two pieces' own land.)
    let adds = 0, steps = 0, added = 0; for (let k = 4; k < CORE - 4 && n > 20; k += 3) { const o = growAt(L, land, l, on(k, 1.5)); const own = (g, z) => { const [u, v] = within(L, g.name, z); return u < 0 || v < 0 || u > KEEPS - 1 || v > KEEPS - 1 ? null : L.grid.read(g.h, KEEPS, u, v); }; const s = steepBy(L, p, side === 0 ? EDGE + CORE : EDGE + k, side === 0 ? EDGE + k : EDGE + CORE); for (let x = -11; x < 11; x += 1) { const z0 = on(k, x), z1 = on(k, x + 1); const [a, b] = [far(k, x), far(k, x + 1)]; const [p0, p1, o0, o1] = [own(p, z0), own(p, z1), own(o, z0), own(o, z1)]; if ([a, b, p0, p1, o0, o1].some((v) => v === null || v <= 0)) continue; const more = Math.abs(b - a) - Math.max(Math.abs(p1 - p0), Math.abs(o1 - o0)); steps += 1; if (more > Math.max(0.003, s / 2)) added += 1; adds = Math.max(adds, more); } }
    if (n > 20) out.push({ l, adds, steps, added, step, open, over: [...seen].some((f) => f !== L.ball.whereIs(p.name).f), mean: sum / n, worst, at });
  }
  return out;
}

/** The water (its samples of full rain) from which each fineness draws a river as a line (pieces.ts); WORLD draws none itself: from a bed's. */
const DRAWN = [20, 33, 188];
/** RIVERS: places on the parent's streams (from 20 of the parent's samples of water; `big`: those it draws as rivers) inside one child; how far off (parent's samples) the child has at least half that water; `within2` how many within two. */
function rivers(L, land, name, least = 20) {
  const B = L.ball; const c = grow(L, land, name); const p = B.whereIs(name); const l = p.l; const ratio = B.SIZE[l - 1] / B.SIZE[l]; const R = Math.ceil(ratio * 3);
  const places = [];
  if (l === 1) { for (let k = 0; k < land.world.h.length; k += 1) { if (land.world.h[k] <= 0.004 || land.world.area[k] < least * B.SIZE[0] ** 2) continue; const q = [...land.world.at.subarray(k * 3, k * 3 + 3)]; if (B.pieceAt(1, ...q) === name) places.push([q, land.world.area[k]]); } }
  else { const mid = point(L, p.f, p.a0 + p.side / 2, p.b0 + p.side / 2); const o = growAt(L, land, l - 1, mid); const cell = B.SIZE[l - 1] ** 2; for (let y = B.EDGE; y < B.EDGE + B.CORE; y += 1) for (let x = B.EDGE; x < B.EDGE + B.CORE; x += 1) { const k = y * B.KEEPS + x; if (o.h[k] <= 0.004 || o.area[k] < least * cell) continue; const q = placeOf(L, o.name, x, y); if (B.pieceAt(l, ...q) === name) places.push([q, o.area[k]]); } }
  // (In a lake, and hard by its shore, water runs over a level surface: which way is no river's. `lakes.ts`)
  if (land.world.lakes) { const K = L.of(require('node:path').join(require('./lib.cjs').GROWN, 'lakes.ts')); const dry = places.filter(([q]) => !(K.lakeAt(land.w, land.world.lakes, ...q, 1) && K.LAKE[0] > -0.49)); places.length = 0; places.push(...dry); }
  // (Where the finer coast has a bay that the coarser land knew nothing of, a river ends sooner: what the parent had below that is no loss.)
  const drowned = new Set(); const sea = (q) => { const [u, v] = within(L, name, q).map(Math.round); for (let b = -2; b <= 2; b += 1) for (let a = -2; a <= 2; a += 1) { const x = u + a, y = v + b; if (x >= 0 && y >= 0 && x < B.KEEPS && y < B.KEEPS && c.h[y * B.KEEPS + x] <= 0) return true; } return false; };
  for (const [q] of places) if (sea(q)) { let k = l === 1 ? B.cellAt(...q) : (() => { const o = B.pieceAt(l - 1, ...q); const [x, y] = within(L, o, q).map(Math.round); return y * B.KEEPS + x; })(); const o = l === 1 ? null : land.kept.get(B.pieceAt(l - 1, ...q)); for (let m = 0; m < 400 && k >= 0; m += 1) { drowned.add(k); k = l === 1 ? land.world.rec[k] : down(L, o, k); } }
  const keyOf = (q) => { if (l === 1) return B.cellAt(...q); const [x, y] = within(L, B.pieceAt(l - 1, ...q), q).map(Math.round); return y * B.KEEPS + x; };
  let gone = 0, had = 0; const lost = []; let big = 0; const drawn = DRAWN[l - 1] * B.SIZE[l - 1] ** 2;
  for (const [q, water] of places) {
    const [u, v] = within(L, name, q); let best = Infinity;
    for (let y = Math.max(0, Math.floor(v) - R); y <= Math.min(B.KEEPS - 1, Math.ceil(v) + R); y += 1) for (let x = Math.max(0, Math.floor(u) - R); x <= Math.min(B.KEEPS - 1, Math.ceil(u) + R); x += 1) if (c.area[y * B.KEEPS + x] >= water * 0.5) { const d = Math.sqrt((x - u) ** 2 + (y - v) ** 2) / ratio; if (d < best) best = d; }
    if (water >= drawn) big += 1;
    if (best <= 2) had += 1; else if (drowned.has(keyOf(q))) gone += 1; else lost.push([q, water / (B.SIZE[l - 1] ** 2), best]);
  }
  return { all: places.length - gone, gone, had, lost, big, bigLost: lost.filter(([, v]) => v >= DRAWN[l - 1]).length, bigGone: lost.filter(([, v, far]) => v >= DRAWN[l - 1] && far > 3).length };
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
/** Whether the coarser land's own river at a door (our grown sample `i`) runs out of the piece again within a few of its samples: it only cuts a corner. */
function cuts(L, land, name, i) {
  const B = L.ball; const p = B.whereIs(name); const N = B.GROWS; const names = L.pieces.parentsOf(name); const c = L.coarse.coarseOf(p, land.world, land.kept, names); const Q = new Float64Array(3); const inner = (q) => { B.onFace(p.f, ...q); const u = ((B.ON[0] - p.a0) / p.side) * B.CORE + B.PAD, v = ((B.ON[1] - p.b0) / p.side) * B.CORE + B.PAD; return Math.min(u, v, N - 1 - u, N - 1 - v); };
  const x = i % N, y = (i / N) | 0; const at = placeOf(L, name, x - B.PAD + B.EDGE, y - B.PAD + B.EDGE); const s = B.SIZE[p.l - 1]; const e = [at[2], 0, -at[0]], m = [at[1] * e[2], at[2] * e[0] - at[0] * e[2], -at[1] * e[0]];
  // (The greatest water within a sample and a half of the door is its river.)
  let best = -1; for (let b = -3; b <= 3; b += 1) for (let a = -3; a <= 3; a += 1) { const q = at.map((v, k) => v + (s / 2) * (a * e[k] + b * m[k])); const l = Math.hypot(...q); const o = c.of(...q.map((v) => v / l)); if (best < 0 || c.water(o) > c.water(best)) best = o; }
  for (let k = 0, o = best; k < 6 && o >= 0; k += 1, o = c.down(o)) { c.at(o, Q); if (k > 0 && inner([...Q]) < 1.5) return true; }
  return false;
}
module.exports = { cuts, down, joints, rivers, coast, heightAt };
