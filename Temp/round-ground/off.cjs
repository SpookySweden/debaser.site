// How far from the ladder's own heights places land in the picture, in cells, with the mesh as it is drawn: no card needed. node Temp/round-ground/off.cjs [height ...]
const W = require('./world.cjs'), { eyeOf } = require('./five.cjs');
/** The drawer's choice for one eye, worked out without a card: { drawn, shown, step, square(l,f,i,j) }. */
function choose(C, eye, knobs = {}) {
  const K = { ...C.KNOBS, ...knobs }, roots = [0, 1, 2, 3, 4, 5].map((f) => C.makeNode(0, f, 0, 0, null)), rows = new Map(), had = new Map(), drawn = [], missing = [], shown = []; let step = K.stepCells, lack = 0;
  const square = (l, f, i, j) => { const n = C.nameOf(l, f, i, j); let s = had.get(n); if (s) return s; if (l <= 7) s = W.read(n); else { const p = square(l - 1, f, i >> 2, j >> 2); s = p && C.finerOf(p, i, j); } if (s) had.set(n, s); return s; }, dead = new Set();
  const ready = (n) => rows.has(n.name); const facesOf = () => shown.reduce((s, p) => s + C.MESHES[C.meshFor(p, eye)].faces, 0);
  for (let t = 0; t < 200; t += 1) { C.pick(roots, eye, step, K.deepest, ready, drawn, missing); let made = 0; for (const { node: n } of missing) { const S = square(n.l, n.f, n.si, n.sj), P = n.parent && square(n.parent.l, n.parent.f, n.parent.si, n.parent.sj); if (!S || (n.parent && !P)) { dead.add(n.square); continue; } const o = new Float32Array(C.FLOATS); rows.set(n.name, { o, base: C.cornersOf(n, S, P || null, o) }); n.risen = 1; made += 1; } if (made) continue; C.unhidden(drawn, eye, shown); if (facesOf() <= K.faces) break; step *= 1.03; }
  return { drawn, shown, step, square, rows, faces: facesOf(), lack: dead.size };
}
/** Places on the shown land: samples of the very square that is drawn there; how many cells its mesh is off, up and down. */
function off(C, eye, many = 1000, knobs = {}) {
  const T = choose(C, eye, knobs), out = [], P = [0, 0, 0], sm = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); }; let s = 7; const next = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
  for (let t = 0; t < many * 60 && out.length < many; t += 1) {
    const pick = T.shown[Math.floor(next() * T.shown.length)], n = pick.node, { o, base } = T.rows.get(n.name), { step, x, y } = C.placeIn(n), S = T.square(n.l, n.f, n.si, n.sj), w = 1 << C.meshFor(pick, eye), sx = Math.floor(next() * (16 * step + 1)), sy = Math.floor(next() * (16 * step + 1)), u = Math.min(15.999, sx / step), v = Math.min(15.999, sy / step), side = 2 / 4 ** n.l;
    C.facePoint(n.f, -1 + n.si * side + ((x + sx) / 128) * side, -1 + n.sj * side + ((y + sy) / 128) * side, P); const h = S.h[(y + sy + 4) * 136 + x + sx + 4], r = 6371000 + h * eye.tall, V = P.map((c, k) => c * r - eye.at[k]), z = C.dot(V, eye.ahead), px = C.dot(V, eye.right) / z / eye.cell, py = C.dot(V, eye.down) / z / eye.cell; if (z <= 0 || Math.abs(px) > 300 || Math.abs(py) > 161) continue;
    const d = Math.hypot(...V), R = n.g === 0 ? 1e12 : C.splitAt(n.wide * 2, eye.cell, T.step), i = u - (u % w), j = v - (v % w), a = (u - i) / w, b = (v - j) / w, at = (c, q) => { const k = ((q + 1) * 19 + c + 1) * 8, D = Math.hypot(...[0, 1, 2].map((e) => n.mid[e] * (6371000 + (base + o[k + 4]) * eye.tall) + o[k + e] - eye.at[e])), m = 1 - sm(0.72, 0.96, D / R); return o[k + 4] + (o[k + 3] - o[k + 4]) * m; };
    const zz = base + (a + b <= 1 ? at(i, j) * (1 - a - b) + at(i + w, j) * a + at(i, j + w) * b : at(i + w, j + w) * (a + b - 1) + at(i + w, j) * (1 - b) + at(i, j + w) * (1 - a)); const V2 = V.map((c, k) => c + P[k] * (zz - h) * eye.tall); out.push(Math.hypot(C.dot(V2, eye.right) / C.dot(V2, eye.ahead) / eye.cell - px, C.dot(V2, eye.down) / C.dot(V2, eye.ahead) / eye.cell - py)); void d;
  }
  out.sort((a, b) => a - b); return { ...T, out, middle: out[out.length >> 1], one20: out[Math.floor(out.length * 0.95)], worst: out[out.length - 1], over: out.filter((v) => v > 0.5).length / out.length };
}
module.exports = { choose, off };
if (require.main === module) { const C = W.code(), q = W.river(); for (const up of (process.argv.slice(2).length ? process.argv.slice(2).map(Number) : [40000, 4000, 160, 1.7])) for (const faces of [180000, 1e9]) { const t = Date.now(), r = off(C, eyeOf(C, q, up), 1000, { faces }); console.log(up, 'faces', r.faces, 'nodes', r.shown.length, 'step', r.step.toFixed(1), 'lack', r.lack, '| off by', r.middle.toFixed(2), '20th', r.one20.toFixed(2), 'worst', r.worst.toFixed(2), 'over half', (100 * r.over).toFixed(1), '%', Date.now() - t, 'ms'); } }
