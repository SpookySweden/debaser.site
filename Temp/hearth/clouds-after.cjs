/*
 * HOW MANY OF A SPIRAL'S CLOUDS ARE DRAWN after a round of the ways of seeing, beside the same time spent in NATURAL (the control: 2026-12-25 they were as few there, 7, 3, 0: the galaxy grows old, the ways do nothing to them). Real threads, as `lens-bench.cjs`.
 *   node Temp/hearth/clouds-after.cjs [--root .] [--way round|natural|weight|left] [--each 100: pictures in each way] [--nth 6]
 */
'use strict';
const path = require('node:path'), { Worker } = require('node:worker_threads'), { side, dotOf, into } = require('./kit.cjs');
const opt = (n, or) => { const i = process.argv.indexOf(`--${n}`); return i < 0 ? or : process.argv[i + 1]; }, root = path.resolve(opt('root', '.')), WAY = opt('way', 'round'), EACH = Number(opt('each', 100));
(async () => {
  const thread = (file) => () => { const t = new Worker(path.join(__dirname, 'live-thread.cjs'), { workerData: { root, file } }), it = { onmessage: null, onerror: null, postMessage: (m, q) => t.postMessage(m, q), terminate: () => void t.terminate() }; t.on('message', (data) => it.onmessage?.({ data })); t.on('error', (e) => { console.log(`THREAD ${e.message}`); it.onerror?.(e); }); return it; };
  const me = side(root, { hearth: true, real: true, w: 600, h: 323, over: { cell: 4 }, before: (L) => { L('starfieldplus/nebula/helper.ts').nebulaThread.start = thread('starfieldplus/nebula/nebula.worker.ts'); L('starfieldplus/hearth-helper.ts').hearthThread.start = thread('starfieldplus/hearth.worker.ts'); } });
  const see = (way) => { me.v = Object.freeze({ ...me.v, layer: way }); }, seen = me.L('starfieldplus/nebula/live.ts').NEBULAE_SEEN, pic = async () => { const t = performance.now(); me.step(); me.draw(); const left = 1000 / 60 - (performance.now() - t); await new Promise((r) => (left > 2 ? setTimeout(r, left - 1) : setImmediate(r))); };
  see('natural'); for (let k = 0; k < 60; k += 1) await pic();
  const g = into(me, dotOf(me, 'spiral', Number(opt('nth', 6)))); for (let f = 0; f < 900 && g.outer.p > 0; f += 1) { if (f % 9 === 0) me.act('wheel-in'); await pic(); }
  for (let k = 0; k < 500; k += 1) await pic(); for (let f = 0; f < 700 && g.outer.p < 0.75; f += 1) { if (f % 9 === 0) me.act('wheel-out'); await pic(); } for (let k = 0; k < 150; k += 1) await pic();
  const start = seen.drawn, said = [], ways = WAY === 'round' ? ['gases', 'heat', 'weight', 'natural', 'left', 'happening', 'goo', 'sealed', 'hot'] : Array(9).fill(WAY);
  for (let round = 0; round < 2; round += 1) { for (const way of ways) { see(way); for (let k = 0; k < EACH; k += 1) await pic(); } see('natural'); const row = []; for (let k = 0; k < 240; k += 1) { await pic(); if (k % 40 === 39) row.push(seen.drawn); } said.push(row.join(' ')); }
  console.log(`CLOUDS ${path.basename(root).padEnd(12)} ${WAY.padEnd(8)} ${start} before; back in NATURAL, every 40 pictures: ${said.join('  |  ')}`); process.exit(0);
})().catch((e) => { console.error(e); process.exit(1); });
