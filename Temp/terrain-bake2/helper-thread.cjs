// A bake helper in a Node worker_thread: what the browser's `bake-thread.worker.ts` does (the same `makeBakeHelper`, the same
// messages, buffers transferred), for Temp/check-terrain-bake2.cjs and Temp/terrain-bake2/time.cjs.
const path = require('node:path');
const { parentPort } = require('node:worker_threads');
const { makeLoader, TERRAIN } = require('./loader.cjs');

const B = makeLoader()(path.join(TERRAIN, 'bake-thread.ts'));
const handle = B.makeSafeHelper((reply, transfer) => parentPort.postMessage(reply, transfer));
parentPort.on('message', (msg) => {
  const out = handle(msg);
  if (out !== null) parentPort.postMessage(out.reply, out.transfer);
});
