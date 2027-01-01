/*
 * The web's helper thread (`cyclical/threads-helper.ts`) as a real thread in Node: what `threads-boot.ts` and `threads.worker.ts` are in a browser. `start(lib)`: the engine of `lib` has one from now on, and `said()` tells how it went.
 *   fault `late`: an answer is taken a picture too late; `specks`: a hundred specks of each set lie elsewhere (both must be seen); `slow`: each answer comes half a second after it is ready.
 */
'use strict';
const { Worker, isMainThread, parentPort, workerData } = require('node:worker_threads');
const HAND = 'cyclical/threads-hand.ts', HELPER = 'cyclical/threads-helper.ts';
if (!isMainThread && workerData?.threads) {
  const { threadsHand, threadsParcels } = require('../THE-VIEW/load.cjs').lib(HAND), hand = threadsHand(), { fault } = workerData;
  parentPort.on('message', (asked) => {
    const from = performance.now(), made = hand(asked), ms = performance.now() - from, { laid } = made;
    if (fault === 'specks' && laid?.ways) for (let i = 0; i < 100; i += 1) laid.ways.x[(i * 2000) % laid.n] += 2;
    const go = () => parentPort.postMessage({ ...made, spent: made.spent + Number(fault === 'late'), ms }, threadsParcels(made));
    if (fault === 'slow') setTimeout(go, 500); else go();
  });
}
function start(lib, { fault = null } = {}) {
  let asked = 0;
  const T = lib(HELPER), seen = [], mean = (v) => v.reduce((a, b) => a + b, 0) / Math.max(1, v.length);
  T.threadsThread.start = () => {
    const thread = new Worker(__filename, { workerData: { threads: true, fault } }), sent = new Map();
    thread.unref();
    const as = { onmessage: null, onerror: null, terminate: () => void thread.terminate(), postMessage(said, parcels) { const from = performance.now(); thread.postMessage(said, parcels); asked += 1; sent.set(said.id, { from, asking: performance.now() - from, given: said.was !== null, first: said.was === null && said.after === 0 }); } };
    thread.on('message', (data) => { const one = sent.get(data.id); seen.push({ ...one, ms: data.ms, over: performance.now() - one.from, spent: data.spent, none: data.laid === null }); as.onmessage?.({ data }); });
    thread.on('error', (error) => as.onerror?.({ error, preventDefault() {} }));
    return as;
  };
  const said = () => { const sets = seen.filter((s) => !s.first); return `the helper: ${sets.length} sets, ${mean(sets.map((s) => s.ms)).toFixed(0)} ms each (longest ${Math.max(...sets.map((s) => s.ms)).toFixed(0)}), back after ${mean(sets.map((s) => s.over)).toFixed(0)} ms (longest ${Math.max(...sets.map((s) => s.over)).toFixed(0)}), due after ${mean(sets.map((s) => s.spent * 1000 / 60)).toFixed(0)}; late ${sets.filter((s) => s.over > (s.spent * 1000) / 60).length}; the set before sent along ${sets.filter((s) => s.given).length} times; asking ${mean(sets.map((s) => s.asking)).toFixed(2)} ms (longest ${Math.max(...sets.map((s) => s.asking)).toFixed(2)})`; };
  // (`out`: how many it has been asked for and has not answered yet.)
  return { said, seen, out: () => asked - seen.length, end: T.endThreads };
}
module.exports = { start };
