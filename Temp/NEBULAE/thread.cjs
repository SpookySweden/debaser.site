/* NEBULAE's helper thread for Node (the checks and the timings): the same `helper.ts` as `nebula.worker.ts` runs, in a thread of its own; and a stand-in for the browser's Worker. */
const path = require('node:path');
const { Worker, isMainThread, parentPort, workerData } = require('node:worker_threads');
const now = () => Number(process.hrtime.bigint()) / 1e6;
if (isMainThread) {
  module.exports = {
    now,
    /** A thread that looks like the browser's Worker. */
    start: (root, mem = false) => {
      const w = new Worker(__filename, { workerData: { root, mem } });
      const it = { onmessage: null, onerror: null, onmessageerror: null, postMessage: (m, t) => w.postMessage(m, t), terminate: () => w.terminate() };
      w.on('message', (data) => it.onmessage?.({ data }));
      w.on('error', (e) => { console.error(e); it.onerror?.({ preventDefault() {} }); });
      w.unref();
      return it;
    },
  };
} else {
  const L = require('../SPLIT-OMEGA/same-sky.cjs').loader(workerData.root);
  // (What it holds, said now and then: `mem=1` in fly.cjs.)
  if (workerData.mem) setInterval(() => { const m = process.memoryUsage(); console.log(`helper holds ${(m.arrayBuffers / 1e6).toFixed(0)} MB of blocks and tables`); }, 6000);
  const helper = L.of('starfieldplus/nebula/helper.ts').makeHelper((m, t) => parentPort.postMessage(m, t), now);
  let going = false;
  const goOn = () => { going = helper.more(); if (!going) return; helper.goOn(); setTimeout(goOn, 8); };
  parentPort.on('message', (m) => { helper.take(m); if (!going) goOn(); });
}
