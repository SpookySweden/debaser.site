// scratch probe: where does the heap growth come from (deleted after)
process.env.AIM_PROBE = '1';
const v8 = require('node:v8');
const vm = require('node:vm');
v8.setFlagsFromString('--expose-gc');
const gc = vm.runInNewContext('gc');
const fs = require('node:fs');
const path = require('node:path');
const ts = require('typescript');
const DIR = path.join(__dirname, '..', '..', 'app', 'lib', 'backdrops');
const deps = new Map();
function load(file) {
  if (deps.has(file)) return deps.get(file);
  const js = ts.transpileModule(fs.readFileSync(file, 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 } }).outputText;
  const mod = { exports: {} };
  new Function('module', 'exports', 'require', js)(mod, mod.exports, (s) => load(path.resolve(path.dirname(file), s) + '.ts'));
  deps.set(file, mod.exports);
  return mod.exports;
}
const P = load(path.join(DIR, 'starfieldplus', 'powers.ts'));
const A = load(path.join(DIR, 'cyclical', 'aim-ahead.ts'));
const systems = [];
for (let k = 0; k < 30; k += 1) systems.push({ name: 's', x: k * 5 - 70, y: 0, z: (k * 7) % 60, mass: 3, radius: 2, heat: 0.5, planets: [], reach: 5 });
const sb = P.newSandbox();
for (let j = 0; j < 24; j += 1) P.addFree(sb, P.PLANET, { x: j * 3, y: 0, z: j }, { x: 1, y: 0, z: 0 }, 0.01, 0.2, 0, 0);
const body = sb.free[0];
const aim = A.newAim(600);
const out = new Float32Array(1800);
const grow = (f, n) => {
  gc();
  const a = process.memoryUsage().heapUsed;
  let up = 0;
  let prev = a;
  for (let i = 0; i < n; i += 1) {
    f(i);
    if (i % 100 === 99) {
      const now = process.memoryUsage().heapUsed;
      if (now > prev) up += now - prev;
      prev = now;
    }
  }
  return up;
};
const v = [8, 0, 3];
console.log('ownStep x60 only', grow(() => { for (let s = 0; s < 60; s += 1) P.ownStep(sb, systems, 30, 1 / 60, 1); }, 5000));
console.log('ownStep x60 only (2)', grow(() => { for (let s = 0; s < 60; s += 1) P.ownStep(sb, systems, 30, 1 / 60, 1); }, 5000));
console.log('aimAhead', grow((i) => { v[0] = 8 + (i % 5); A.aimAhead(aim, sb, systems, 30, 1, P.ownStep, body, v, 1, 1 / 60, out, 6); }, 5000));
console.log('aimAhead (2)', grow((i) => { v[0] = 8 + (i % 5); A.aimAhead(aim, sb, systems, 30, 1, P.ownStep, body, v, 1, 1 / 60, out, 6); }, 5000));
