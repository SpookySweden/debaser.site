// How much of the ground changes from one picture to the next, the paper finish beside the readable one (terrain-readable/flicker.cjs `measure`).
//   node Temp/paper-land/steady.cjs [kind:nth,...] [--clouds]
const { Worker, isMainThread, workerData, parentPort } = require('node:worker_threads');
const PATHS = [['drag', 1.012, 10, 1], ['drag', 1.05, 10, 1], ['drag', 1.5, 8, 1], ['drag', 2.2, 8, 1], ['down', 1.006, 120, 1], ['still', 1.05, 6, 1]];
if (isMainThread) {
  const worlds = (process.argv[2]?.includes(':') ? process.argv[2] : 'temperate:0,ice:1,desert:0,airless:0').split(',');
  const clouds = process.argv.includes('--clouds');
  const jobs = worlds.flatMap((w) => [false, true].map((on) => ({ w, on, clouds })));
  const rows = [];
  let next = 0;
  const go = () => { const k = next++; if (k >= jobs.length) return; new Worker(__filename, { workerData: jobs[k] }).on('message', (m) => { rows[k] = { world: jobs[k].w, finish: jobs[k].on ? 'paper' : 'readable', ...m }; if (rows.filter(Boolean).length === jobs.length) console.table(rows); go(); }).on('error', (e) => { console.error(e); process.exit(1); }); };
  for (let n = 0; n < 4; n += 1) go();
} else {
  const { load } = require('../terrain-readable/lib.cjs');
  const { measure } = require('../terrain-readable/flicker.cjs');
  const L = load();
  L.FIN.READ.on = true;
  L.PAPER.on = workerData.on;
  const [kind, nth] = workerData.w.split(':');
  const out = {};
  for (const [way, away, frames, pace] of PATHS) { const m = measure(L, { kind, nth: Number(nth), path: way, away, frames, pace, skip: way === 'down' ? 0 : 40, clouds: workerData.clouds }); out[`${way} ${away}`] = way === 'down' ? `${m.change} / worst ${m.worst}` : m.change; }
  parentPort.postMessage(out);
}
