// The land under one's feet for the bench: METRE's squares round a place of a piece, as they are drawn. (u, v): cells of the piece.
const { LANDING } = require('./lib.cjs'), R = 6371000;
module.exports = (l) => {
  const { W, f, i, j } = l, C = W.code(), side = 256, squares = new Map();
  const wayOf = (u, v) => C.facePoint(f, ((i + u / side) / 1024) * 2 - 1, ((j + v / side) / 1024) * 2 - 1, [0, 0, 0]);
  const cellOf = (p) => { const F = C.FACES[f], t = C.dot(p, F.slice(0, 3)); return [((C.dot(p, F.slice(3, 6)) / t + 1) * 512 - i) * side, ((C.dot(p, F.slice(6, 9)) / t + 1) * 512 - j) * side]; };
  const at8 = (u, v) => [(i + u / side) * 64, (j + v / side) * 64], name8 = (u, v) => { const [a, b] = at8(u, v); return `8/${f}/${Math.floor(a)}/${Math.floor(b)}`; };
  /** All the squares of level 8 within so many cells. */
  const around = (u, v, r) => { const [a, b] = at8(u - r, v - r), [c, d] = at8(u + r, v + r), out = []; for (let y = Math.floor(b); y <= d; y += 1) for (let x = Math.floor(a); x <= c; x += 1) out.push(`8/${f}/${x}/${y}`); return out; };
  /** What lies there: height, how high over the water beside it (9: none near), how deep the water stands, kind. */
  const here = (u, v) => { const n = name8(u, v); let S = squares.get(n); if (!S) { S = W.one(n); squares.set(n, S); } const [a, b] = at8(u, v), x = (a - S.i) * 128 + 4, y = (b - S.j) * 128 + 4, c = x | 0, r = y | 0, s = x - c, t = y - r, k = r * 136 + c, of = (A) => (A[k] * (1 - s) + A[k + 1] * s) * (1 - t) + (A[k + 136] * (1 - s) + A[k + 137] * s) * t, near = Math.round(y) * 136 + Math.round(x), up = S.up ? S.up[near] : 9; return { h: of(S.h), up, deep: up < 0 ? -up : 0, kind: S.kind[near], wood: S.cover[near] }; };
  const F = (at) => { const q = Math.hypot(at[0], at[2]), e = [at[2] / q, 0, -at[0] / q]; return [e, [at[1] * e[2], at[2] * e[0] - at[0] * e[2], -at[1] * e[0]]]; };
  /** Metres east and north of a place, and back. */
  const metres = (at, u, v) => { const p = wayOf(u, v), [e, n] = F(at), t = C.dot(p, at); return [(C.dot(p, e) / t) * R, (C.dot(p, n) / t) * R]; }, back = (at, x, y) => { const [e, n] = F(at), p = at.map((c, k) => c + (x * e[k] + y * n[k]) / R), m = Math.hypot(...p); return cellOf(p.map((c) => c / m)); };
  return { C, wayOf, cellOf, around, here, metres, back, name8 };
};
