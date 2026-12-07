// Measures (asserts nothing): ms per live-step call at 1000 free bodies, and 200 / 500. Run through heavy-step --alone.
const fs = require('node:fs');
const path = require('node:path');
const ts = require('typescript');
const DIR = path.join(__dirname, '..', '..', 'app', 'lib', 'backdrops', 'cyclical');
const cache = new Map();
function load(file) {
  if (cache.has(file)) return cache.get(file).exports;
  const js = ts.transpileModule(fs.readFileSync(file, 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 } }).outputText;
  const mod = { exports: {} };
  cache.set(file, mod);
  new Function('module', 'exports', 'require', js)(mod, mod.exports, (id) => (id.startsWith('.') ? load(path.resolve(path.dirname(file), id) + '.ts') : require(id)));
  return mod.exports;
}
const LS = load(path.join(DIR, 'live-step.ts'));
const P = load(path.join(DIR, '..', 'starfieldplus', 'powers.ts'));
const os = require('node:os');
const NONE = Object.freeze([]);
console.log(`machine: ${os.hostname()} ${os.cpus()[0].model} node ${process.version}`);
for (const n of [200, 500, 1000]) {
  const sb = P.newSandbox();
  sb.mostFree = 2000;
  let s = 5;
  const r = () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
  for (let i = 0; i < n; i += 1) P.addFree(sb, i % 7 === 0 ? P.SUN : P.PLANET, { x: (r() - 0.5) * 300, y: (r() - 0.5) * 100, z: (r() - 0.5) * 300 }, { x: r() - 0.5, y: r() - 0.5, z: r() - 0.5 }, 0.5 + r() * 3, 0.1, 0, 0);
  const step = LS.makeLiveStepper();
  for (let i = 0; i < 5; i += 1) step(sb, NONE, 0, 1 / 120, 1);
  const times = [];
  for (let i = 0; i < 30; i += 1) {
    const t0 = process.hrtime.bigint();
    step(sb, NONE, 0, 1 / 120, 1);
    times.push(Number(process.hrtime.bigint() - t0) / 1e6);
  }
  times.sort((a, b) => a - b);
  console.log(`${n} bodies: median ${times[15].toFixed(2)} ms, worst ${times[29].toFixed(2)} ms per call (two all-pairs passes)`);
}
