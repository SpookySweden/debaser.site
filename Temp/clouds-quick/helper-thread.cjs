/* eslint-disable */
/* The nebulae's helper on a thread of its own in node, as `nebula.worker.ts` has it: real time, from the tree it is told of. */
const { parentPort, workerData } = require('node:worker_threads'), path = require('node:path'), { performance } = require('node:perf_hooks');
const { loader } = require(path.join(workerData.tree, 'Temp', 'nebula-body', 'world.cjs')), L = loader(workerData.tree);
if (workerData.today !== undefined) L.of('starfieldplus/nebula/looking.ts').LOOKS.today = workerData.today;
// (What it holds, block by block: node's own count of buffers takes those handed over to the page for the helper's still.)
const MK = L.of('starfieldplus/nebula/makers.ts'), make = MK.makeNebula, blocks = [];
MK.makeNebula = function* (...a) { const v = yield* make(...a); blocks.push(new WeakRef(v)); return v; };
const quick = workerData.today === true ? L.of('starfieldplus/nebula/looking.ts') : null;
const held = () => { let [n, arrays, lists] = [0, 0, 0]; for (const r of blocks) { const v = r.deref(); if (v === undefined) continue; n += 1; for (const q of Object.values(v)) if (ArrayBuffer.isView(q)) arrays += q.byteLength; if ((v.lightings ?? 0) > 0 && !(quick?.byKernel(v) ?? false)) lists += v.m ** 3 * 24; } return { blocks: n, arrays: arrays / 1e6, lists: lists / 1e6, own: (quick?.held() ?? 0) / 1e6 }; };
const helper = L.of('starfieldplus/nebula/helper.ts').makeHelper((m, transfer) => parentPort.postMessage(m, transfer), () => performance.now());
// (Cleared up before it is counted: what is left over from looks done says nothing.)
require('node:v8').setFlagsFromString('--expose_gc'); const gc = require('node:vm').runInNewContext('gc');
let going = false;
const goOn = () => { going = helper.more(); if (!going) return; helper.goOn(); setTimeout(goOn, 8); };
parentPort.on('message', (m) => { if (m === 'memory') { gc(); parentPort.postMessage({ type: 'memory', ...held() }); return; } helper.take(m); if (!going) goOn(); });
