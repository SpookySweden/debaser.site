// How long a galaxy of its own takes to make, and roughly how much memory it holds (push 2b's keep).
// node --expose-gc Temp/cyclical/galaxy-cost.cjs (after the dive check has compiled Temp/cyclical-dive-out)
const path = require('node:path');
const U = require(path.join(__dirname, '..', 'cyclical-dive-out', 'backdrops', 'starfieldplus', 'universe.js'));
const times = [];
global.gc?.();
const before = process.memoryUsage().heapUsed;
const kept = [];
for (let n = 0; n < 40; n += 1) {
  const t = performance.now();
  const systems = U.makeUniverse(1000 + n * 7919);
  const holes = U.makeHoles(systems);
  times.push(performance.now() - t);
  kept.push({ systems, holes });
}
global.gc?.();
const after = process.memoryUsage().heapUsed;
times.sort((a, b) => a - b);
console.log(`make: median ${times[20].toFixed(2)} ms, worst ${times[39].toFixed(2)} ms; heap per galaxy ~${((after - before) / 40 / 1024).toFixed(0)} KB (${kept.length} kept)`);
