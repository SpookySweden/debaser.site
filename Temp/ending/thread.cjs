/* One of the ending's helpers on a REAL thread, for split.cjs --threads: the hand itself in a world of its own, as mass-dust.worker.ts and mass-rings.worker.ts have it. */
'use strict';
const { parentPort, workerData } = require('node:worker_threads'), { engine } = require('../THE-VIEW/load.cjs'), lib = engine().lib(`cyclical/${workerData}.ts`), hand = workerData === 'mass-dust-hand' ? lib.dustHand() : lib.ringsHand();
parentPort.on('message', (said) => { if (said?.memory !== undefined) { if (said.memory && global.gc) { global.gc(); global.gc(); } parentPort.postMessage({ memory: process.memoryUsage().arrayBuffers }); return; } const t = performance.now(), data = hand(said); parentPort.postMessage({ data, took: performance.now() - t }); });
parentPort.postMessage('ready');
