/* The five depths in a row. node --max-old-space-size=9000 Temp/WEB-HAIRS/fall.cjs <out> [--budget 1500000] [--mesh 128] [--deep 5] [--set more=0.5] [--turns 0,30] */
'use strict';
const K = require('./kit.cjs'), { Z, L, C, opt } = K, out = process.argv[2], fs = require('node:fs'); fs.mkdirSync(out, { recursive: true });
for (const [k, v] of String(opt('set', '')).split(',').filter(Boolean).map((s) => s.split('='))) { if (k in L.TILE) L.TILE[k] = Number(v); else Z.FALL[k] = Number(v); }
const n = Number(opt('n', 456)), minute = Number(opt('minute', 27)), budget = Number(opt('budget', 1.5e6)), mesh = Number(opt('mesh', 128)), deep = Number(opt('deep', 4)), gain = Number(opt('gain', 1)), room = Z.newRoom(), law = K.lawFor(n, room), top = C.movesAt(minute) * gain, t0 = Date.now(), say = (s) => console.log(`${((Date.now() - t0) / 1000).toFixed(1)} s  ${s}`);
const bad = (a) => { let b = 0; for (const v of a) if (v !== v) b += 1; return b; };
const Dl = (k) => (k ** 3 * L.strengthOf(k)) / 2 / Math.PI ** 2 * (law.amp * top) ** 2; if (opt('law', '')) console.log([10, 25, 50, 100, 200, 500, 1000, 4000, 16000].map((v) => `${v}: ${Math.sqrt(Dl(2 * Math.PI * v)).toFixed(1)}`).join('  '));
const go = (...a) => { const f = K.rope(...a); say(`   a rope: ${(100 * f.along).toFixed(0)} in 100 along its way ${f.way.map((v) => v.toFixed(2)).join(' ')}, ${f.all} dots about it, ${f.m} in its square; ${f.place.map((v) => v.toFixed(5)).join(':')}`); return f.place; };
let run = K.keptWhole(law, top, Number(opt('whole', 256)), n); say(`the whole block: ${run.count} dots, ${run.ms.toFixed(0)} ms`);
let place = opt('place', '') ? opt('place', '').split(':').map(Number) : go(run, [0.5, 0.25, 0], 0.2, 0.012, Number(opt('which', 0))), wide = 1, big = place;
for (const turn of opt('turns', '0').split(',').map(Number)) { const p = K.paint(room, run, `${out}/1-${turn}.png`, { wide: 1, place: [0.5, 0.25, 0], turn: turn * Math.PI / 180, ball: 0.62, many: 2, deep: 0.3, low: Number(opt('low', 0.3)), full: Number(opt('full', 400)) }); say(`1: lit ${p.lit.toFixed(2)}, half ${p.half.toFixed(2)}, top ${p.top.toFixed(0)}`); }
for (let k = 2; k <= deep; k += 1) {
  wide /= 4; const t = Date.now();
  run = Z.nearer(law, run, place, 0.66 * wide, top, budget, [mesh, mesh, mesh], k < deep);
  run.ball = 0.62 * wide;
  say(`${k}: ${wide.toFixed(4)} of a map across; ${run.q.length / 3} parents, ${run.r} each way, ${run.count} dots, one in ${(1 / run.d).toFixed(0)}; ${run.ms.toFixed(0)} ms (${Date.now() - t}); mesh ended at ${(wide / (run.low.at(-1)?.cell ?? NaN)).toFixed(0)} to a width; ${(room.most() / 1e6).toFixed(0)} MB`);
  if (bad(run.dots)) throw new Error(`${bad(run.dots)} dots nowhere; ${run.low.map((l) => bad(l.at)).join()} ${place}`);
  const next = go(run, place, 0.2 * wide, wide * 0.022);
  for (const turn of opt('turns', '0').split(',').map(Number)) { const p = K.paint(room, run, `${out}/${k}-${turn}.png`, { wide, place: next, turn: turn * Math.PI / 180, many: Number(opt('many', 2)), low: Number(opt('low', 0.3)) * 1.7 ** (k - 2), full: Number(opt('full', 400)) * 1.7 ** (k - 2) }); say(`${k}: lit ${p.lit.toFixed(2)}, half ${p.half.toFixed(2)}, top ${p.top.toFixed(0)}, ${p.drawn} points`); }
  place = next;
}
console.log(`place ${place.map((v) => v.toFixed(6)).join(':')}`);
