// FIRE AND TIME's helper in a Node thread: what the browser's `fire-thread.worker.ts` does, for the checks. `FIRE_PLANTS`: the plants of whoever started it.
const { parentPort } = require('node:worker_threads'); const { load } = require('../terrain-readable/lib.cjs');
const L = load({ plants: JSON.parse(process.env.FIRE_PLANTS ?? '[]') }); if (process.env.FIRE_SPARKS) L.get('grown/fire-past.ts').SPARKS.of1024 = Number(process.env.FIRE_SPARKS); const handle = L.get('grown/fire-thread.ts').makePastHelper((m, t) => parentPort.postMessage(m, t)); parentPort.on('message', handle);
