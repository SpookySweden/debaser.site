// A bake helper as a Node thread: what the browser's `bake-thread.worker.ts` does, by the same `makeSafeHelper`.
const { parentPort, workerData } = require('node:worker_threads');
const { loader } = require('./lib.cjs');
const handle = loader(workerData.which, workerData.plants)('starfieldplus/terrain/bake-thread.ts').makeSafeHelper();
parentPort.on('message', (msg) => {
  const out = handle(msg);
  if (out !== null) parentPort.postMessage(out.reply, out.transfer);
});
