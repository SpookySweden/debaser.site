/* TRUE SIZES, what it costs: `main`'s code beside this one with its switches on, taking turns in one process, 4 pictures each. node Temp/TRUE-SIZES/cost.cjs <main's tree> <switches> <view> [pictures] */
process.env.TS_W ??= '384'; process.env.TS_H ??= '216';
const B = require('./bench.cjs');
const VIEWS = require('./views.cjs');
const [old, on, view, pics = '700'] = process.argv.slice(2);
const sides = [B.start(old, {}), B.start(B.ROOT, { on: on === '-' ? [] : on.split(',') })].map((s) => { const p = s.open(24), it = VIEWS[view](p); B.settle(p, 60); return { p, ms: [], it }; });
const one = (s, keep) => { const from = process.hrtime.bigint(); s.p.skip(1); s.p.draw(); if (keep) s.ms.push(Number(process.hrtime.bigint() - from) / 1e6); };
for (const s of sides) for (let k = 0; k < 150; k += 1) one(s, false);
for (let k = 0; k < Number(pics); k += 4) for (const s of (k / 4) % 2 ? sides : [...sides].reverse()) for (let n = 0; n < 4; n += 1) one(s, true);
const at = (l, q) => [...l].sort((a, b) => a - b)[Math.floor(l.length * q)];
const [a, b] = sides.map((s) => [at(s.ms, 0.5), at(s.ms, 0.95)]);
console.log(`${view}: main ${a.map((x) => x.toFixed(2)).join(' / ')} ms, new ${b.map((x) => x.toFixed(2)).join(' / ')}: ${b.map((x, i) => `${((x / a[i] - 1) * 100).toFixed(1)}%`).join(' / ')} (middle / one in twenty)`);
process.exit(0);
