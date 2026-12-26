/* eslint-disable */
/* The nebulae's helper on a thread of its own in node, as `nebula.worker.ts` has it: real time, from the tree it is told of. */
const { parentPort, workerData } = require('node:worker_threads'), path = require('node:path'), { performance } = require('node:perf_hooks');
const { loader } = require(path.join(workerData.tree, 'Temp', 'nebula-body', 'world.cjs')), L = loader(workerData.tree);
if (workerData.today !== undefined) L.of('starfieldplus/nebula/looking.ts').LOOKS.today = workerData.today;
const helper = L.of('starfieldplus/nebula/helper.ts').makeHelper((m, transfer) => parentPort.postMessage(m, transfer), () => performance.now());
// (Cleared up before it is counted: what is left over from looks done says nothing.)
require('node:v8').setFlagsFromString('--expose_gc'); const gc = require('node:vm').runInNewContext('gc');
let going = false;
const goOn = () => { going = helper.more(); if (!going) return; helper.goOn(); setTimeout(goOn, 8); };
parentPort.on('message', (m) => { if (m === 'memory') { gc(); const own = workerData.today === undefined ? 0 : L.of('starfieldplus/nebula/looking.ts').held(); parentPort.postMessage({ type: 'memory', arrays: process.memoryUsage().arrayBuffers / 1e6, heap: process.memoryUsage().heapUsed / 1e6, own: own / 1e6 }); return; } helper.take(m); if (!going) goOn(); });
