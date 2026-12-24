/*
 * STANDING AT A GALAXY'S HEART: where a picture's time goes, by function, after some seconds there at rest (hole-in.cjs rides there; this one stands).
 *   node Temp/no-hitch/at-heart.cjs [--screen 600x323] [--cell 4] [--pictures 500] [--plain: only the times]
 */
'use strict';
const { side, markAt } = require('./kit.cjs'), { Session } = require('node:inspector/promises'), opt = (n, or) => { const i = process.argv.indexOf(`--${n}`); return i < 0 ? or : process.argv[i + 1]; }, [w, h] = opt('screen', '600x323').split('x').map(Number), N = Number(opt('pictures', 500)), PLAIN = process.argv.includes('--plain');
(async () => {
  const mark = markAt('.', 0.43, { w, h }), me = side('.', { w, h }); me.v.cell = Number(opt('cell', 4)); const go = (n, each = () => {}) => { for (let k = 0; k < n; k += 1) { each(k); me.picture(); } };
  me.point(w / 3, h / 3); go(200); me.click(mark.x, mark.y); go(130, (k) => k === 2 && me.up()); me.click(mark.x, mark.y); for (let k = 0; k < 500 && me.state.rung !== 'galaxy'; k += 1) { if (k === 2) me.up(); me.picture(); } if (me.state.rung !== 'galaxy') throw new Error('never in a galaxy');
  go(120); const g = me.state.galaxy; me.L('starfieldplus/sim.ts').goToHeart(g, g.visit.system, me.v); go(900); g.visit.zoom = g.visit.shown = 1; go(240);
  const s = new Session(); s.connect(); if (!PLAIN) { await s.post('Profiler.enable'); await s.post('Profiler.setSamplingInterval', { interval: 100 }); await s.post('Profiler.start'); } const ms = []; go(N, () => {}); for (let k = 0; k < (PLAIN ? N : 0); k += 1) ms.push(me.picture());
  if (PLAIN) { ms.sort((a, b) => a - b); console.log(`HEART ${require('node:os').cpus()[0].model.trim()}, ${w} x ${h}: middle ${ms[N >> 1].toFixed(1)}, one in twenty ${ms[Math.floor(N * 0.95)].toFixed(1)}, worst ${ms[N - 1].toFixed(1)}`); return; }
  const { profile: p } = await s.post('Profiler.stop'), by = new Map(p.nodes.map((n) => [n.id, `${n.callFrame.functionName || '-'} ${n.callFrame.url}`])), sums = new Map(); p.samples.forEach((id, i) => sums.set(by.get(id), (sums.get(by.get(id)) ?? 0) + p.timeDeltas[i] / 1e3)); const all = [...sums.values()].reduce((a, b) => a + b, 0);
  console.log(`HEART ${require('node:os').cpus()[0].model.trim()}, ${w} x ${h}: ${(all / N).toFixed(2)} ms a picture, by function`); for (const [f, v] of [...sums].sort((a, b) => b[1] - a[1]).slice(0, 26)) console.log(`HEART  ${(v / N).toFixed(2).padStart(5)}  ${f}`);
})().catch((e) => { console.log(`HEART failed: ${e.stack.split('\n').slice(0, 3).join(' | ')}`); process.exit(1); });
