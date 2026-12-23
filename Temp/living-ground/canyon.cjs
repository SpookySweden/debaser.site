// CANYONS IN BEDS on the grown land (LAND BY RAIN's own, OTHER=<checkout>): node Temp/living-ground/canyon.cjs [--out folder]; pictures: draw.cjs --scenes canyons,canyons2
// Two causes, each a last step that no rain reads.
// 1 A RIVER FROM AFAR IN A DRY LAND cuts down by its own water, while its sides, that get no rain, hardly give way: a narrow deep cut. (Where it rains the sides are washed down too:
//   a valley.) Its side streams follow it down: no bed lies higher over the next than its own fall allows.
// 2 BEDS: the rock lies in hard and soft layers. The same climb takes little ground through a hard bed and much through a soft one: so the height is drawn through ONE RISING CURVE,
//   steep where the bed is hard. A curve of the height alone: no joint, no water turned round, and as sharp as the eye is near. The bed's number is its colour, so cliff and colour can't disagree.
const G = require('./grid.cjs'); const { smooth, clamp, hash } = G;
/** How dry a land must be for its rock to lie bare: all of it under the second, none over the first. */
const BARE = [0.3, 0.16];
/** Water (radians squared of rain) from which a river cuts so; how deep at a middling one (heights); how steep its sides stand (heights a radian); how steep a side stream falls to it. */
const FROM = 5e-5, DEEP = 0.3, MID = 1.2e-3, SIDE = 75, FALL = 20;
/** No cut goes deeper than this under the land (heights): in high steep ranges the side streams' rule ran away with it. */
const MOST = 0.36;
const floorOf = (a) => 0.00055 + 0.0011 * Math.min(1.6, (a / MID) ** 0.4);

/** A world's beds: thick and thin, hard and soft by turns, from its seed; over and over up the whole height. `up(z)`: the height drawn through them; `of(z)`: the bed at a height, whether it is hard, how steep the curve is there. */
function bedsOf(seed) {
  const list = []; let z = 0; for (let k = 0; k < 6; k += 1) { const great = k % 2 === 0; const soft = great ? 0.1 + 0.06 * hash(seed, k, 21) : 0.05 + 0.04 * hash(seed, k, 21), hard = great ? 0.034 + 0.016 * hash(seed, k, 22) : 0.008 + 0.006 * hash(seed, k, 22), tall = great ? 0.72 + 0.08 * hash(seed, k, 23) : 0.42 + 0.1 * hash(seed, k, 23); list.push({ z, soft, hard, tall, whole: soft + hard, ink: Math.floor(4 * hash(seed, k, 24)) }); z += soft + hard; }
  const all = z; const find = (h) => { const n = Math.floor(h / all); let r = h - n * all, k = 0; while (k < list.length - 1 && r >= list[k].z + list[k].whole) k += 1; return [n, list[k], r - list[k].z, k]; };
  // (Within a pair the soft bed below takes most of the way and little of the climb, the hard one over it the rest: its cliff stands on the slope and its top is the next ledge.)
  return { all, list, up(h) { if (h <= 0) return h; const [n, b, r] = find(h); const lo = (1 - b.tall) * b.whole; return n * all + b.z + (r < b.soft ? (r / b.soft) * lo : lo + ((r - b.soft) / b.hard) * b.tall * b.whole); }, of(h) { const [n, b, r, k] = find(Math.max(0, h)); const hard = r >= b.soft; return { bed: (n * list.length + k) * 2 + (hard ? 1 : 0), hard, ink: b.ink, by: hard ? (b.tall * b.whole) / b.hard : ((1 - b.tall) * b.whole) / b.soft }; } };
}

function makeCanyon(T, w, R) {
  const { N, PAD, CORE, SPACING } = R; const beds = bedsOf(w.seed | 0); const kept = new Map();
  /** How bare the rock lies at a place, 0 to 1; how far its beds are tilted up there (heights): both slow, both the world's own. */
  const bareAt = (q) => { T.climateAt(w, q[0], q[1], q[2], 0); return smooth(BARE[0], BARE[1], T.CLIMATE[1]) * smooth(-14, -4, T.CLIMATE[0]); };
  const tilt = (q) => 0.05 * T.snoise(w.contNoise, q[0] * 1.6 + 3.1, q[1] * 1.6 - 8.2, q[2] * 1.6 + 5.5);
  /** The height through the beds: `h` as the land has it. */
  const drawn = (h, bare, t) => (h <= 0 || bare <= 0 ? h : h + bare * smooth(0, 0.05, h) * (beds.up(h + 0.06 + t) - 0.06 - t - h));
  /** A piece with its canyons cut (the beds are not in it: they are asked for at each place, at the fineness it is seen). */
  function cut(p) {
    const had = kept.get(p); if (had !== undefined) return had; const s = SPACING[p.l], n2 = N * N; const g = Float32Array.from(p.h);
    const E = 8, M = Math.ceil((N - 1) / E) + 1, cb = new Float32Array(M * M); for (let y = 0; y < M; y += 1) for (let x = 0; x < M; x += 1) cb[y * M + x] = bareAt(R.point(p.f, p.a0 + ((x * E - PAD) / CORE) * p.side, p.b0 + ((y * E - PAD) / CORE) * p.side)); const bare = new Float32Array(n2); for (let y = 0; y < N; y += 1) for (let x = 0; x < N; x += 1) bare[y * N + x] = G.read(cb, M, x / E, y / E);
    const order = Array.from({ length: n2 }, (_, i) => i).filter((i) => p.h[i] > 0 && p.area[i] > FROM * 0.12).sort((a, b) => p.h[a] - p.h[b] || p.area[b] - p.area[a]); const bed = new Float32Array(n2).fill(9);
    for (const i of order) { const h = p.h[i], j = p.rec[i], a = p.area[i]; const D = DEEP * bare[i] * clamp((a / MID) ** 0.3, 0, 1.35) * smooth(FROM * 0.12, FROM * 2, a); let b = (h * h) / (h + D); if (j >= 0 && bed[j] < 9) { const step = Math.hypot((j % N) - (i % N), ((j / N) | 0) - ((i / N) | 0)) * s; b = Math.min(b, bed[j] + Math.max(FALL * step, 0.2 * (h - p.h[j]))); b = Math.max(b, h - MOST * bare[i], bed[j]); } bed[i] = Math.min(h, b); }
    for (const i of order) { const d0 = p.h[i] - bed[i]; if (d0 < 0.004) continue; const wide = floorOf(p.area[i]); const r = Math.min(15 * s, wide + (d0 + 0.05) / SIDE), k = Math.ceil(r / s), x = i % N, y = (i / N) | 0; for (let b = Math.max(0, y - k); b <= Math.min(N - 1, y + k); b += 1) for (let a = Math.max(0, x - k); a <= Math.min(N - 1, x + k); a += 1) { const d = Math.hypot(a - x, b - y) * s; if (d > r) continue; const j = b * N + a, to = bed[i] + (d < wide ? 0 : (d - wide) * SIDE); if (to < g[j] && p.h[j] > 0) g[j] = to; } }
    const o = { h: g, pre: p.h, bare, bed }; kept.set(p, o); return o;
  }
  return { ...R, beds, bareAt, tilt, drawn, cut };
}
/** Where the deepest cut lies in open, high, dry land. */
function spotOf(C) { const { world } = C; const list = []; for (let c = 0; c < world.h.length; c += 1) { if (world.h[c] < 0.1 || world.area[c] < 3e-4) continue; const q = [world.at[c * 3], world.at[c * 3 + 1], world.at[c * 3 + 2]]; if (Math.abs(q[1]) > 0.75) continue; const bare = C.bareAt(q); if (bare < 0.8) continue; list.push([Math.min(world.h[c], 0.6) * 1.2 + 0.12 * Math.log(world.area[c] / 3e-4), q]); } list.sort((a, b) => b[0] - a[0]); let best = null, top = -1; for (const [, q] of list.slice(0, 24)) { const p = C.pieceOf(2, q), o = C.cut(p); let v = 0; for (let i = 0; i < o.h.length; i += 3) v += Math.max(0, o.pre[i] - o.h[i]); if (v > top) { top = v; best = q; } } return best; }
module.exports = { makeCanyon, bedsOf, spotOf };

if (require.main === module) {
  const fs = require('node:fs'), path = require('node:path'); const args = process.argv.slice(2); const i0 = args.indexOf('--out'); const OUT = path.resolve(i0 < 0 ? 'Temp/living-ground/out/pan' : args[i0 + 1]); fs.mkdirSync(OUT, { recursive: true }); const lines = []; const say = (t) => { console.log(t); lines.push(t); fs.writeFileSync(path.join(OUT, 'canyon.txt'), lines.join('\n')); };
  const { terrain, worldsOf } = require('./ice2.cjs'); const { makeRound } = require(process.env.OTHER ? './other-round.cjs' : './round2.cjs'); const T = terrain();
  { let bad = 0; for (let seed = 0; seed < 200; seed += 1) { const b = bedsOf(seed * 7919); let was = -1; for (let h = 0.0005; h < 1.6; h += 0.0007) { const u = b.up(h); if (u < was) bad += 1; was = u; if (Math.abs(u - h) > 0.16) bad += 1; } } say(`the curve of the beds: ${bad} places where it falls or leaves the land by over 0.16, on 200 worlds`); }
  for (const [kind, many] of [['desert', 12], ['temperate', 12]]) {
    const share = [], D = [], F = { cliff: 0, cliffHard: 0, all: 0 }, deep = []; let up = 0, runs = 0, ms = 0, n = 0;
    for (const [k, w] of worldsOf(T, kind, many).entries()) {
      const C = makeCanyon(T, w, makeRound(T, w)); const { world } = C; let land = 0, bare = 0; for (let c = 0; c < world.h.length; c += 2) if (world.h[c] > 0) { land += world.size[c]; bare += world.size[c] * (C.bareAt([world.at[c * 3], world.at[c * 3 + 1], world.at[c * 3 + 2]]) > 0.5 ? 1 : 0); } share.push(bare / land); if (k > 3) continue;
      const spot = spotOf(C); if (spot === null) continue; const p = C.pieceOf(2, spot); C.kept.size; const { N, PAD, CORE } = C; const t = process.hrtime.bigint(); const fresh = makeCanyon(T, w, C).cut(p); ms += Number(process.hrtime.bigint() - t) / 1e6; n += 1; const a = C.cut(p); if (!a.h.every((v, i) => v === fresh.h[i])) say('NOT THE SAME');
      deep.push(Math.max(...a.h.map((v, i) => (i % N > PAD && i % N < N - PAD ? a.pre[i] - v : 0))));
      const at = (o, u, v, q) => C.drawn(G.read(o.h, N, u, v), C.bareAt(q), C.tilt(q));
      for (const [i, j] of [[1, 0], [0, 1], [-1, 0], [0, -1]]) { const o = C.pieceOf(2, C.point(p.f, p.a0 + p.side * (0.5 + i), p.b0 + p.side * (0.5 + j))); const c = C.cut(o); for (let m = PAD; m < N - PAD; m += 1) { const [x, y] = i ? [i > 0 ? N - PAD : PAD, m] : [m, j > 0 ? N - PAD : PAD]; const q = C.point(p.f, p.a0 + ((x - PAD) / CORE) * p.side, p.b0 + ((y - PAD) / CORE) * p.side); const [u, v] = C.inPiece(o, q); if (a.pre[y * N + x] <= 0) continue; D.push([Math.abs(a.pre[y * N + x] - G.read(c.pre, N, u, v)), Math.abs(a.h[y * N + x] - G.read(c.h, N, u, v)), Math.abs(at(a, x, y, q) - at(c, u, v, q))]); } }
      for (let i = 0; i < N * N; i += 1) { const j = p.rec[i]; if (j < 0 || a.pre[i] <= 0 || p.area[i] < 5e-5) continue; runs += 1; if (a.bed[i] < 9 && a.bed[j] < 9 && a.bed[j] > a.bed[i] + 1e-6) up += 1; }
      // At four times the piece's fineness: where are the cliffs, and in which beds?
      for (let y = PAD * 4; y < (N - PAD) * 4; y += 3) for (let x = PAD * 4; x < (N - PAD) * 4; x += 3) { const q = C.point(p.f, p.a0 + ((x / 4 - PAD) / CORE) * p.side, p.b0 + ((y / 4 - PAD) / CORE) * p.side); const b = C.bareAt(q), t0 = C.tilt(q), h = G.read(a.h, N, x / 4, y / 4); if (h <= 0.01) continue; const e = C.SPACING[2] / 4; const sx = (C.drawn(G.read(a.h, N, x / 4 + 0.125, y / 4), b, t0) - C.drawn(G.read(a.h, N, x / 4 - 0.125, y / 4), b, t0)) / e, sy = (C.drawn(G.read(a.h, N, x / 4, y / 4 + 0.125), b, t0) - C.drawn(G.read(a.h, N, x / 4, y / 4 - 0.125), b, t0)) / e; F.all += 1; if (Math.hypot(sx, sy) > 60) { F.cliff += 1; if (C.beds.of(h + 0.06 + t0).hard) F.cliffHard += 1; } } }
    const mid = (l, f = 0.5) => [...l].sort((x, y) => x - y)[Math.floor(l.length * f)] ?? 0; const st = (k) => `mean ${(D.reduce((s, d) => s + d[k], 0) / Math.max(1, D.length)).toFixed(4)}, one in a hundred over ${mid(D.map((d) => d[k]), 0.99).toFixed(3)}, worst ${Math.max(0, ...D.map((d) => d[k])).toFixed(3)}`;
    say(`${kind.toUpperCase()}: rock lies bare on ${(100 * mid(share)).toFixed(0)}% of the land (${(100 * mid(share, 0.1)).toFixed(0)} to ${(100 * mid(share, 0.9)).toFixed(0)}); the deepest cut in ${deep.length} pieces ${deep.map((v) => v.toFixed(2)).join(', ')}`);
    say(`  joints before the blend: the land ${st(0)}; with the cuts ${st(1)}; and the beds ${st(2)}`); say(`  water running up in a cut bed: ${up} of ${runs}; cliffs ${(100 * F.cliff / Math.max(1, F.all)).toFixed(1)}% of the ground there, ${(100 * F.cliffHard / Math.max(1, F.cliff)).toFixed(0)}% of them in hard beds; ${(ms / Math.max(1, n)).toFixed(0)} ms a piece, this machine only\n`);
  }
}
