// THE HELPER'S SQUARE IS THE BENCH'S, byte for byte: so many squares of a world, levels 2 to 7, a third of them under the landing and the rest by dice. Each part of a square by itself, and what it takes. Side by side in four processes.
//   ROUND_WORLD=desert:2 node Temp/record-alive/same.cjs [squares, 24] [--one 'file|||from|||to' a fault put into record-made.ts in memory]
const fs = require('node:fs'), path = require('node:path'), { fork } = require('node:child_process'); const args = process.argv.slice(2), many = +(args.find((a) => /^\d+$/.test(a)) ?? 24);
const W = require('../round-ground/world.cjs');
/** The squares: down the ladder at places by dice (the first is where the prepared world is landed on), and at each level now and then a neighbour. */
function names() {
  const kept = path.join(W.KEPT, `same-${many}.json`); if (fs.existsSync(kept)) return JSON.parse(fs.readFileSync(kept));
  const C = W.code(), out = []; let s = 11; const next = () => { s = (s * 16807) % 2147483647; return s / 2147483647; }; const at = W.WORLD === 'temperate:3' ? [W.river().at] : [];
  while (at.length < 40) { const z = 2 * next() - 1, a = next() * 2 * Math.PI, r = Math.sqrt(1 - z * z); at.push([r * Math.cos(a), z, r * Math.sin(a)]); }
  const A = require('../metre/lib.cjs').world(W.lib(), W.WORLD).land; const L = W.lib(); // (Only where there is land or a coast: under the open sea nothing is dealt.)
  for (const q of at) { if (out.length >= many) break; L.ball.netAt(...q); if (L.ball.onNet(A.world.h) < 0.002) continue; let f = 0, top = -1; C.FACES.forEach((F, k) => { const d = C.dot(q, F.slice(0, 3)); if (d > top) { top = d; f = k; } }); const F = C.FACES[f], a = (C.dot(q, F.slice(3, 6)) / top + 1) / 2, b = (C.dot(q, F.slice(6, 9)) / top + 1) / 2; for (let l = 2; l <= 7; l += 1) out.push(`${l}/${f}/${Math.floor(a * 4 ** l)}/${Math.floor(b * 4 ** l)}`); }
  fs.writeFileSync(kept, JSON.stringify(out.slice(0, many))); return out.slice(0, many);
}
module.exports = { names };
if (args.includes('--same-hand')) process.on('message', ({ list, plant }) => {
  void W.RECORD.S; const X = require('../metre/lib.cjs'), L = W.lib(), T = path.join(W.T, 'grown', 'record-made.ts'); let file = T; void plant;
  const { RecordMade } = plant ? require('./planted.cjs').load(L, T, plant) : L.get(file), land = X.world(L, W.WORLD).land; const mine = new RecordMade(land, (f, i, j) => W.RECORD.seen(`1/${f}/${i}/${j}`)), took = {}; const grow = (n) => { const t = performance.now(); X.grow(L, land, n); return performance.now() - t; };
  for (const n of list) { let t = performance.now(), g = 0, s = null, longest = 0; const it = mine.square(n); for (;;) { const t1 = performance.now(), r = it.next(); longest = Math.max(longest, performance.now() - t1); if (r.done) { s = r.value; break; } if (r.value) for (const p of r.value) g += grow(p); } const own = performance.now() - t - g;
    const b = W.one(n), bad = []; const diff = (k, x, y) => { let o = Math.abs(x.length - y.length); for (let c = 0; c < x.length; c += 1) if (x[c] !== y[c]) o += 1; if (o) bad.push(`${k} ${o}`); };
    for (const k of ['h', 'kind', 'wet', 'cover', 'lines']) diff(k, s[k], b[k]); const buf = (f) => { const v = fs.readFileSync(f); return new Float32Array(v.buffer.slice(v.byteOffset, v.byteOffset + v.length)); }; if (+n[0] < 5) diff('cuts', s.cuts, buf(W.RECORD.cutsOf(n))); if (+n[0] < 4) { const p = require('./pack.cjs').paperIs(n); diff('paper', s.paper, p.paper); diff('courses', s.courses, p.courses); }
    process.send({ n, own, g, longest, bad }); }
  process.send({ done: 1 }); });
else if (require.main === module) (async () => {
  const t0 = Date.now(), plant = args.includes('--one') ? args[args.indexOf('--one') + 1] : null, all = names(), hands = [[], [], [], []], out = []; all.forEach((n, k) => hands[Math.floor(k / 6) % 4].push(n)); await require('../land-record/ball.cjs').ready(W);
  await Promise.all(hands.filter((h) => h.length).map((list) => new Promise((ok, no) => { const c = fork(__filename, ['--same-hand'], { env: process.env }); c.on('message', (m) => { if (m.done) { c.off('exit', bad); c.kill(); ok(); } else out.push(m); }); const bad = (e) => no(new Error(`a hand ended with ${e}`)); c.on('exit', bad); c.send({ list, plant }); })));
  const by = {}; for (const o of out) (by[o.n[0]] ??= []).push(o); for (const l of Object.keys(by)) { const v = by[l].map((o) => o.own).sort((a, b) => a - b), g = by[l].map((o) => o.g).sort((a, b) => a - b); console.log(`level ${l}: ${v.length} squares, ${v[v.length >> 1].toFixed(0)} ms in the middle (${v[v.length - 1].toFixed(0)} the most), its land ${g[g.length >> 1].toFixed(0)} ms (${g[g.length - 1].toFixed(0)}); longest step ${Math.max(...by[l].map((o) => o.longest)).toFixed(0)} ms`); }
  const bad = out.filter((o) => o.bad.length); for (const o of bad.slice(0, 12)) console.log(o.n, o.bad.join(', ')); console.log(`${W.WORLD}: ${out.length - bad.length} of ${out.length} squares are the bench's byte for byte, ${((Date.now() - t0) / 1000).toFixed(0)} s`); process.exit(bad.length || out.length < many ? 1 : 0);
})();
