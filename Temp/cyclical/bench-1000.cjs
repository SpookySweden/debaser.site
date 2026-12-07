// Times nbody stepping 1,000 live bodies (all pairs, one fixed step a frame) and the tools on top of it. Prints the machine.
// A measurement, no assertion about speed. Run: node Temp/cyclical/bench-1000.cjs   (through heavy-step --alone)
const os = require('node:os');
const path = require('node:path');
const { loadTs } = require('./ts-load.cjs');
setTimeout(() => process.exit(3), 120_000).unref();
const DIR = path.join(__dirname, '..', '..', 'app', 'lib', 'backdrops', 'cyclical');
const N = loadTs(path.join(DIR, 'nbody.ts'));
const T = loadTs(path.join(DIR, 'throw.ts'));
const w = N.newWorld({ soft: T.softFor(40), limits: { budgetMs: 0 } });
T.throwGalaxy(w, T.discOf(1, 1000, 500, 40, { soft: w.soft }), [0, 0, 0], [0, 0, 0]);
for (let k = 0; k < 20; k += 1) N.substep(w, w.limits.h);
const ms = [];
for (let k = 0; k < 200; k += 1) {
  const t0 = process.hrtime.bigint();
  N.substep(w, w.limits.h);
  ms.push(Number(process.hrtime.bigint() - t0) / 1e6);
}
ms.sort((a, b) => a - b);
console.log(`nbody substep, ${w.n} live bodies, all pairs: median ${ms[100].toFixed(2)} ms, p90 ${ms[180].toFixed(2)} ms, max ${ms[199].toFixed(2)} ms (200 steps)`);
console.log(`machine: ${os.hostname()} / ${os.cpus()[0].model.trim()} / node ${process.version} (SANDBOX budget 8 ms median on the CPU path)`);
