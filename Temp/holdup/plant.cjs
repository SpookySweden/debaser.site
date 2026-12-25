/*
 * Pictures with hold-ups planted on purpose, for held.cjs to find (nothing else is known to it).   node Temp/holdup/held.cjs -- node Temp/holdup/plant.cjs
 *   lock: another thread holds what the picture waits for (Atomics.wait), 150 ms.   disk: 60 MB written and pressed to the disk.   cores: twice as many busy threads as processors for a second and a half.
 */
const fs = require('node:fs'), os = require('node:os'), path = require('node:path'), { Worker, isMainThread, workerData } = require('node:worker_threads');
if (!isMainThread) { const at = new Int32Array(workerData.shared); if (workerData.spin) { while (Atomics.load(at, 1) === 0) Atomics.wait(at, 1, 0, 50); while (Atomics.load(at, 1) === 1) for (let k = 0; k < 1e5; k += 1) Math.sqrt(k); } else { for (;;) { Atomics.wait(at, 0, 0); const until = performance.now() + 150; while (performance.now() < until) { /* it holds it */ } Atomics.store(at, 0, 0); Atomics.notify(at, 0); if (Atomics.load(at, 1) === 2) break; } } return; }
const shared = new SharedArrayBuffer(8), at = new Int32Array(shared), clock = () => performance.timeOrigin + performance.now(), said = [], own = () => { const c = process.cpuUsage(); return (c.user + c.system) / 1000; }, big = Buffer.alloc(60 << 20, 7), file = path.join(os.tmpdir(), `plant-${process.pid}`);
const helpers = [new Worker(__filename, { workerData: { shared } }), ...Array.from({ length: os.cpus().length * 2 }, () => new Worker(__filename, { workerData: { shared, spin: true } }))];
const work = (ms) => { const until = performance.now() + ms; while (performance.now() < until) { /* a picture */ } };
(async () => {
  await new Promise((go) => setTimeout(go, 1500));
  for (let k = 0; k < 240; k += 1) {
    const from = clock(); let what = '';
    if (k === 60) { what = 'lock'; Atomics.store(at, 0, 1); Atomics.notify(at, 0); while (Atomics.load(at, 0) === 1) Atomics.wait(at, 0, 1); }
    if (k === 120) { what = 'disk'; const f = fs.openSync(file, 'w'); fs.writeSync(f, big); fs.fsyncSync(f); fs.closeSync(f); }
    if (k === 180) Atomics.store(at, 1, 1), Atomics.notify(at, 1);
    if (k >= 181 && k < 200) { what = 'cores'; let n = 0; for (let j = 0; j < 2.5e7; j += 1) n += Math.sqrt(j); if (n < 0) console.log(n); }
    work(6);
    said.push({ from, to: clock(), what });
    if (k === 200) Atomics.store(at, 1, 2);
    await new Promise((go) => setTimeout(go, 8));
  }
  for (const [what, k] of [['lock', 60], ['disk', 120]]) console.log(`PLANTED ${what} at ${((said[k].from - said[0].from) / 1000).toFixed(2)} s: ${(said[k].to - said[k].from).toFixed(0)} ms`);
  const c = said.filter((q) => q.what === 'cores'); console.log(`PLANTED cores from ${((c[0].from - said[0].from) / 1000).toFixed(2)} to ${((c.at(-1).to - said[0].from) / 1000).toFixed(2)} s: ${c.map((q) => (q.to - q.from).toFixed(0)).join(' ')} ms`);
  if (process.env.HELD_FILE) fs.writeFileSync(process.env.HELD_FILE, said.map((q) => JSON.stringify({ from: q.from, to: q.to, own: q.what === '' ? 6 : q.what === 'lock' ? 6 : undefined })).join('\n'));
  fs.rmSync(file, { force: true }); void own; for (const h of helpers) h.terminate(); setTimeout(() => process.exit(0), 200);
})();
