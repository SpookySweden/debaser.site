// Which samples of a square lie in a hard bed of the rock (round/rock-words.ts), by METRE's own pile: for the bench, which hands squares over.
const path = require('node:path'); let had = null;
function hardOf(W, name) {
  const { L, w } = (had ??= (() => { W.start(); const L2 = W.RECORD.L(), w2 = W.RECORD.world(); return { L: L2, w: w2, C: W.code() }; })()), { C } = had, N = L.get(path.join(W.T, 'noise.ts')), K = L.get(path.join(W.T, 'metre', 'kinds.ts')), B = L.get(path.join(W.T, 'round', 'rock-words.ts')), [l, f, i, j] = name.split('/').map(Number), side = 2 / 4 ** l, P = [0, 0, 0];
  const way = (k) => C.facePoint(f, -1 + (i + ((k % C.SIDE) - C.EDGE) / C.CORE) * side, -1 + (j + (((k / C.SIDE) | 0) - C.EDGE) / C.CORE) * side, P); return B.hardIn((had.beds ??= B.bedsOf(N.hash32, N.snoise, w)), W.read(name).h, (side * 6371000) / C.CORE, way, (p, high) => K.pileAt(w, p[0], p[1], p[2], high));
}
module.exports = { hardOf };
