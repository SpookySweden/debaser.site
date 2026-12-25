/* One of the page's own helper threads (`*.worker.ts`), in plain node: what a visitor's browser runs beside the page. */
const { parentPort, workerData } = require('node:worker_threads');
const { loader } = require('../no-hitch/kit.cjs');
globalThis.self = { onmessage: null, postMessage: (m, t) => parentPort.postMessage(m, t ?? []) };
const waits = [];
parentPort.on('message', (m) => { if (globalThis.self.onmessage === null) waits.push(m); else globalThis.self.onmessage({ data: m }); });
loader(workerData.root)(workerData.file);
for (const m of waits) globalThis.self.onmessage({ data: m });
