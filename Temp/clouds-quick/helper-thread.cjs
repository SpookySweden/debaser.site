/* eslint-disable */
/* The nebulae's helper on a thread of its own in node, as `nebula.worker.ts` has it: real time, from the tree it is told of. */
const { parentPort, workerData } = require('node:worker_threads'), path = require('node:path'), { performance } = require('node:perf_hooks');
const { loader } = require(path.join(workerData.tree, 'Temp', 'nebula-body', 'world.cjs')), L = loader(workerData.tree);
if (workerData.today !== undefined) L.of('starfieldplus/nebula/looking.ts').LOOKS.today = workerData.today;
const helper = L.of('starfieldplus/nebula/helper.ts').makeHelper((m, transfer) => parentPort.postMessage(m, transfer), () => performance.now());
let going = false;
const goOn = () => { going = helper.more(); if (!going) return; helper.goOn(); setTimeout(goOn, 8); };
parentPort.on('message', (m) => { if (m === 'memory') { global.gc?.(); parentPort.postMessage({ type: 'memory', of: process.memoryUsage() }); return; } helper.take(m); if (!going) goOn(); });
