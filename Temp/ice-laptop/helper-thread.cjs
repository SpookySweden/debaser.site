// A helper in a Node worker_thread: what the browser's grown/land.worker.ts does (the same `makeLandHelper`). PLANTS in the environment: faults to plant.
const { parentPort } = require('node:worker_threads');
const L = require('./land.cjs').load({ plants: JSON.parse(process.env.PLANTS ?? '[]') });
const handle = L.helper.makeLandHelper((msg, transfer) => parentPort.postMessage(msg, transfer), (run) => setImmediate(run));
parentPort.on('message', handle);
