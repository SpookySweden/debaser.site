// WORLD LADDER's bench (docs/lanes/world-ladder/): the site's own land in Node, the ladder under it (grown/deep.ts), places by a river, and pictures of it from straight above.
const path = require('node:path'), fs = require('node:fs'), zlib = require('node:zlib'); const B = require('../lands-together-2/lib.cjs');
const now = () => performance.now();
/** `rev`: the terrain as that commit has it (no ladder is loaded then). `deep`: with its switch on and its door open, as the tiles read it. */
function open({ rev, deep = false, ...opts } = {}, on = 'rain,seas') {
  const bench = require('../terrain-readable/lib.cjs'), load = bench.load; if (rev !== undefined) bench.load = (o) => load({ ...o, rev }); let L; try { L = B.open(on, opts); } finally { bench.load = load; }
  if (rev !== undefined) return L; const of = (n) => L.get(path.join(L.bench.TERRAIN, 'grown', `${n}.ts`)); L.DEEP = of('deep'); L.LADDER = of('deep-switch'); if (deep) { L.LADDER.GROWN.deep = true; L.DEEP_AT = of('deep-at'); L.DEEP_AT.openDoor(); } return L;
}
const world = (L, name) => B.world(L, name, { fans: 0 });
/** A piece of any level with all it needs; `took` its own milliseconds, its parents' not among them. */
const T = { took: 0 };
function grow(L, land, name) {
  const l = L.ball.whereIs(name).l; if (l <= L.ball.FINEST) { const had = land.kept.get(name); if (had) return had; for (const p of L.pieces.parentsOf(name)) grow(L, land, p); const t = now(); const p = L.pieces.whole(L.pieces.pieceSteps(land, name)); T.took = now() - t; return p; }
  const had = land.deep?.get(name); if (had) return had; for (const p of L.pieces.parentsOf(name)) grow(L, land, p); const t = now(); const p = L.pieces.whole(L.DEEP.deepSteps(land, name)); T.took = now() - t; return p;
}
const growAt = (L, land, l, q) => grow(L, land, L.ball.pieceAt(l, ...q));
/** Where sample (x, y) of a kept piece lies on the ball. */
const placeOf = (L, name, x, y) => { const o = L.ball.whereIs(name), P = new Float64Array(3); L.TL.facePoint(o.f, o.a0 + ((x - L.ball.EDGE) / L.ball.CORE) * o.side, o.b0 + ((y - L.ball.EDGE) / L.ball.CORE) * o.side, P); return [...P]; };
const within = (L, name, q) => { const o = L.ball.whereIs(name); L.ball.onFace(o.f, ...q); return [((L.ball.ON[0] - o.a0) / o.side) * L.ball.CORE + L.ball.EDGE, ((L.ball.ON[1] - o.b0) / o.side) * L.ball.CORE + L.ball.EDGE]; };
/** Who has a say at a place, each piece grown. */
function said(L, land, l, q) { const n = L.ball.whoAt(l, ...q); const W = L.ball.WHO; const list = Array.from({ length: n }, (_, k) => [W.name[k], W.x[k], W.y[k], W.k[k]]); return list.map(([name, x, y, k]) => { grow(L, land, name); return [L.DEEP.aboveOf(land, name), x, y, k, name]; }); }
/** Metres at a place, blended as a reader has it. */
const heightAt = (L, land, l, q) => said(L, land, l, q).reduce((s, [p, x, y, k]) => s + k * L.grid.read(p.h, L.ball.KEEPS, x, y), 0);
/** Places on rivers between hills, well apart: COUNTRY's own, by how much water (square metres) they have. */
function riverSpots(L, land, many, least = 2e9, most = 1.2e10) {
  const w = land.world, list = []; for (let c = 0; c < w.h.length; c += 1) { const m2 = w.area[c] * 6.371e6 ** 2; if (w.h[c] > 0.01 && w.h[c] < 0.3 && m2 > least * 2) list.push([w.h[c], [w.at[c * 3], w.at[c * 3 + 1], w.at[c * 3 + 2]]]); }
  const out = []; let s = 1; const next = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
  for (let t = 0; t < 400 && out.length < many && list.length > 0; t += 1) {
    const [, q] = list[Math.floor(next() * list.length)]; if (out.some((o) => o[0] * q[0] + o[1] * q[1] + o[2] * q[2] > 0.97)) continue;
    const p = growAt(L, land, 2, q); const E = L.ball.EDGE, K = L.ball.KEEPS; let best = -1, top = 0; for (let y = E + 12; y < K - E - 12; y += 1) for (let x = E + 12; x < K - E - 12; x += 1) { const k = y * K + x, m2 = p.area[k] * 6.371e6 ** 2; if (p.h[k] > 0.003 && m2 > least && m2 < most && p.h[k] < 0.2) { let hi = 0; for (const [a, b] of [[4, 0], [-4, 0], [0, 4], [0, -4], [3, 3], [-3, 3], [3, -3], [-3, -3]]) hi += Math.min(0.08, Math.max(0, p.h[k + b * K + a] - p.h[k])); if (hi > top) { top = hi; best = k; } } }
    if (best >= 0) out.push(placeOf(L, p.name, best % K, Math.floor(best / K)));
  }
  return out;
}
const crc = (() => { const t = Array.from({ length: 256 }, (_, n) => { let c = n; for (let k = 0; k < 8; k += 1) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; }); return (b) => { let c = 0xffffffff; for (const v of b) c = t[(c ^ v) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; }; })();
/** An RGB picture written. */
function png(file, px, w, h) {
  const raw = Buffer.alloc((w * 3 + 1) * h); for (let y = 0; y < h; y += 1) for (let x = 0; x < w * 3; x += 1) raw[y * (w * 3 + 1) + 1 + x] = px[y * w * 3 + x];
  const part = (t, d) => { const b = Buffer.concat([Buffer.from(t, 'latin1'), d]); const o = Buffer.alloc(b.length + 8); o.writeUInt32BE(d.length, 0); b.copy(o, 4); o.writeUInt32BE(crc(b), b.length + 4); return o; };
  const head = Buffer.alloc(13); head.writeUInt32BE(w, 0); head.writeUInt32BE(h, 4); head[8] = 8; head[9] = 2; fs.writeFileSync(file, Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), part('IHDR', head), part('IDAT', zlib.deflateSync(raw)), part('IEND', Buffer.alloc(0))]));
}
/** The land from straight above `q`, `high` metres up, `W` by `H` cells (70 degrees across): shaded relief, and rivers as lines whose width is their water's. `pick`: which level (else the first no coarser than a cell, or `most`). */
function above(L, land, q, high, W = 600, H = 300, { pick, most = L.ball.DEEPEST, names = null } = {}) {
  const R = 6.371e6, cell = (high * 1.4) / W; let l = pick ?? 0; if (pick === undefined) { while (l < most && L.ball.SIZE[l] * R > cell * 2.6) l += 1; }
  const el = Math.hypot(q[0], q[2]), e = [q[2] / el, 0, -q[0] / el], n = [q[1] * e[2], q[2] * e[0] - q[0] * e[2], -q[1] * e[0]]; const at = (x, y) => { const u = ((x - W / 2) * cell) / R, v = ((H / 2 - y) * cell) / R; const p = q.map((c, i) => c + u * e[i] + v * n[i]), m = Math.hypot(...p); return p.map((c) => c / m); };
  const Z = new Float64Array((W + 1) * (H + 1)), sea = new Uint8Array(Z.length), kind = new Uint8Array(Z.length), px = new Uint8Array(W * H * 3); const met = new Set();
  for (let y = 0; y <= H; y += 1) for (let x = 0; x <= W; x += 1) { const list = said(L, land, l, at(x, y)); let z = 0; for (const [p, u, v, k, name] of list) { met.add(name); z += k * L.grid.read(p.h, L.ball.KEEPS, u, v); } Z[y * (W + 1) + x] = z; const [p, u, v] = list[0]; const c = Math.round(v) * L.ball.KEEPS + Math.round(u); kind[y * (W + 1) + x] = p.ground === null ? 0 : p.ground[c]; sea[y * (W + 1) + x] = z <= 0 || (p.ground !== null && p.ground[c] === 2) ? 1 : 0; }
  const lift = Math.min(8, Math.max(1.2, cell / 150)); for (let y = 0; y < H; y += 1) for (let x = 0; x < W; x += 1) { const c = y * (W + 1) + x, gx = ((Z[c + 1] - Z[c]) / cell) * lift, gy = ((Z[c] - Z[c + W + 1]) / cell) * lift, m = Math.sqrt(1 + gx * gx + gy * gy), light = Math.max(0, (-gx * -0.5 - gy * 0.5 + 0.7) / m / 0.995); const t = Math.min(1, Math.max(0, Z[c] / 2500)); const ink = sea[c] ? [38, 62, 92] : kind[c] === 6 ? [196, 208, 222] : [118 + 70 * t, 132 + 40 * t, 88 + 70 * t]; const k = sea[c] ? 1 : 0.35 + 0.95 * light; for (let i = 0; i < 3; i += 1) px[(y * W + x) * 3 + i] = Math.min(255, ink[i] * k); }
  // The rivers of every piece met, each its own ground's.
  const spot = (p) => { const d = p[0] * q[0] + p[1] * q[1] + p[2] * q[2]; return [W / 2 + (((p[0] * e[0] + p[1] * e[1] + p[2] * e[2]) / d) * R) / cell, H / 2 - (((p[0] * n[0] + p[1] * n[1] + p[2] * n[2]) / d) * R) / cell]; };
  const s2 = (L.ball.SIZE[l] * R) ** 2, least = Math.max(20 * s2, (cell * 14) ** 2 * 4); const C = L.ball.CORE, E = L.ball.EDGE;
  if (l > 0) for (const name of met) { const r = L.DEEP.riversOf(land, name, 4); for (let k = 0; k < r.length; k += 8) { if (r[k + 6] < least || r[k] < E - 0.5 || r[k + 1] < E - 0.5 || r[k] > E + C + 0.5 || r[k + 1] > E + C + 0.5) continue; const [x0, y0] = spot(placeOf(L, name, r[k], r[k + 1])), [x1, y1] = spot(placeOf(L, name, r[k + 3], r[k + 4])); if (Math.max(x0, x1) < 0 || Math.min(x0, x1) > W || Math.max(y0, y1) < 0 || Math.min(y0, y1) > H) continue;
    const half0 = 0.45 * Math.min(2.6, (r[k + 6] / least) ** 0.25), [pa, pb] = [placeOf(L, name, r[k], r[k + 1]), placeOf(L, name, r[k + 3], r[k + 4])], [ha, hb] = [pa, pb].map((p) => L.DEEP.channelOf(land, r[k + 6], ...p) / 2 / cell); const m = Math.max(1, Math.ceil(Math.hypot(x1 - x0, y1 - y0) * 2)); for (let t = 0; t <= m; t += 1) { const cx = x0 + ((x1 - x0) * t) / m, cy = y0 + ((y1 - y0) * t) / m, half = Math.max(half0, ha + ((hb - ha) * t) / m); for (let y = Math.floor(cy - half); y <= cy + half; y += 1) for (let x = Math.floor(cx - half); x <= cx + half; x += 1) if (x >= 0 && y >= 0 && x < W && y < H && Math.hypot(x - cx, y - cy) <= half + 0.3) { px[(y * W + x) * 3] = 52; px[(y * W + x) * 3 + 1] = 92; px[(y * W + x) * 3 + 2] = 138; } } } }
  if (names) names.push(...met); return { px, W, H, l, pieces: met.size, cell };
}
/** Pictures one below the other, a dark line between. */
function stack(file, list) { const W = list[0].W, H = list.reduce((s, p) => s + p.H + 4, 0) - 4; const px = new Uint8Array(W * H * 3); let y = 0; for (const p of list) { px.set(p.px, y * W * 3); y += p.H + 4; } png(file, px, W, H); }
module.exports = { ...B, open, world, grow, growAt, T, placeOf, within, said, heightAt, riverSpots, png, above, stack, now, OUT: path.join(__dirname, '..', '..', 'docs', 'lanes', 'world-ladder') };
