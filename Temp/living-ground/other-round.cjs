// LAND BY RAIN's own land (a checkout of its branch, OTHER=<folder>) spoken to in the words of round2.cjs: so that a bench law can be tried on the very land it will stand on.
const path = require('node:path'); const G = require('./grid.cjs');
let L = null; const lib = () => require(path.join(path.resolve(process.env.OTHER), 'Temp/land-by-rain/lib.cjs'));
function load() { if (L === null) { const { TERRAIN, load: get } = lib(); L = get({ plants: [['grown/pieces.ts', "new Set(['temperate', 'ocean', 'desert'])", "new Set(['temperate', 'ocean', 'desert', 'ice'])"], ...(process.env.ROOTS ? require('./shores.cjs').PLANTS : [])] }); L.switch.GROWN.rain = true; L.T.snoise = L.of(path.join(TERRAIN, 'noise.ts')).snoise; } return L; }
const terrain = () => load().T;
function makeRound(T, w) {
  const { ball, pieces, grid } = load(); const NET = ball.NET, land = pieces.makeLand(w); land.world = pieces.whole(pieces.worldSteps(w)); const W = land.world, cells = W.h.length;
  const size = new Float32Array(cells); for (let c = 0; c < cells; c += 1) { const a = ((c % NET + 0.5) / NET) * 2 - 1, b = ((Math.floor(c / NET) % NET + 0.5) / NET) * 2 - 1, m = 1 + a * a + b * b; size[c] = 1 / (m * Math.sqrt(m)); }
  const order = Array.from({ length: cells }, (_, c) => c).sort((a, b) => W.h[a] - W.h[b]); const world = { h: W.h, own: W.own, wet: W.wet, at: W.at, rec: W.rec, area: W.area, size, order };
  const N = ball.KEEPS, PAD = ball.EDGE, CORE = ball.CORE, SPACING = ball.SIZE; const V = new Float64Array(3); const point = (f, a, b) => { T.facePoint(f, a, b, V); const l = Math.hypot(V[0], V[1], V[2]); return [V[0] / l, V[1] / l, V[2] / l]; };
  const kept = new Map(); const byName = (l, name) => { let p = kept.get(name); if (p === undefined) { const raw = pieces.whole(pieces.pieceSteps(land, name)), o = ball.whereIs(name); const rec = new Int32Array(N * N); for (let k = 0; k < N * N; k += 1) { const d = raw.rec[k]; if (d === 8) { rec[k] = -1; continue; } const x = k % N + grid.DX[d], y = ((k / N) | 0) + grid.DY[d]; rec[k] = x < 0 || y < 0 || x >= N || y >= N ? -1 : y * N + x; } const mid = 1 + (o.a0 + o.side / 2) ** 2 + (o.b0 + o.side / 2) ** 2; p = { l, f: o.f, i: o.i, j: o.j, a0: o.a0, b0: o.b0, side: o.side, h: raw.h, area: raw.area, rec, rad: SPACING[l] / Math.sqrt(mid * Math.sqrt(mid)), name }; kept.set(name, p); } return p; };
  const pieceOf = (l, q) => byName(l, ball.pieceAt(l, q[0], q[1], q[2])); const inPiece = (p, q) => { ball.onFace(p.f, q[0], q[1], q[2]); return [((ball.ON[0] - p.a0) / p.side) * CORE + PAD, ((ball.ON[1] - p.b0) / p.side) * CORE + PAD]; };
  const sayAt = (l, q) => { const n = ball.whoAt(l, q[0], q[1], q[2]); const list = Array.from({ length: n }, (_, k) => [ball.WHO.name[k], ball.WHO.x[k], ball.WHO.y[k], ball.WHO.k[k]]); return list.map(([name, x, y, k]) => [byName(l, name), x, y, k]); };
  return { w, world, N, PAD, CORE, SPACING, point, cellAt: (q) => ball.cellAt(q[0], q[1], q[2]), pieceOf, inPiece, sayAt, kept, BAND: ball.BAND, worldAt: (g, q) => { ball.netAt(q[0], q[1], q[2]); return ball.onNet(g); } };
}
module.exports = { terrain, makeRound, G };
