// Scratch: where the time goes in a make. Prints every slice over 2 ms with its number and the star-steps done, then the first 5 slices.
// Run: node Temp/tidefix/slices.cjs  (through heavy-step --worker-only; times mean nothing on a loaded SERVER)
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
const T = load(process.env.TIDE_SRC || path.join(DIR, 'tide.ts'));
const R = 2200;
const d = (seed) => ({ mass: 1, radius: R, turn: 1, tilt: 0, bearing: 0, seed });
const SW = T.swingPath({ a: { mass: 1, radius: R }, b: { mass: 1, radius: R }, sense: 1 });
const args = [d(5), d(5), SW.path, SW.length, 5000, [], SW.moments.fold, SW.mean];
if (SW.mean !== undefined) args.push(SW.mean);
const it = T.makeTide(...args);
const t0 = performance.now();
let last = t0;
const all = [];
for (;;) {
  const r = it['next']();
  const now = performance.now();
  all.push([now - last, r.value]);
  last = now;
  if (r.done) break;
}
console.log(`${all.length} slices, total ${(last - t0).toFixed(0)} ms, host ${require('node:os').hostname()}`);
console.log('first 5:', all.slice(0, 5).map(([ms, v]) => `${ms.toFixed(2)}ms@${typeof v === 'number' ? v : 'end'}`).join(' '));
const big = all.map(([ms, v], i) => [ms, i, v]).filter((x) => x[0] > 2);
console.log('over 2 ms:', big.map(([ms, i, v]) => `#${i} ${ms.toFixed(2)}ms@${typeof v === 'number' ? v : 'end'}`).join(' '));
const sorted = all.map((x) => x[0]).sort((a, b) => a - b);
console.log(`p50 ${sorted[Math.floor(sorted.length / 2)].toFixed(2)} p95 ${sorted[Math.floor(sorted.length * 0.95)].toFixed(2)} worst ${sorted[sorted.length - 1].toFixed(2)}`);
