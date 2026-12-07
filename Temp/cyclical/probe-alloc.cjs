// Scratch probe (not part of the check): where does prefetchAt's per-call heap growth come from? Run through heavy-step --light.
const fs = require('node:fs');
const path = require('node:path');
const v8 = require('node:v8');
const vm = require('node:vm');
const ts = require('typescript');
const js = ts.transpileModule(fs.readFileSync(path.join(__dirname, '..', '..', 'app', 'lib', 'backdrops', 'cyclical', 'prefetch.ts'), 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 } }).outputText;
const mod = { exports: {} };
new Function('module', 'exports', js)(mod, mod.exports);
const P = mod.exports;
v8.setFlagsFromString('--expose-gc');
const gc = vm.runInNewContext('gc');
const N = 400;
const seeds = new Uint32Array(N);
const xs = new Float32Array(N);
const ys = new Float32Array(N);
for (let i = 0; i < N; i += 1) { seeds[i] = 1 + i * 997; xs[i] = (i * 37) % 800; ys[i] = (i * 91) % 500; }
const cols = { seed: seeds, x: xs, y: ys };
const grow = (body) => {
  gc();
  let prev = process.memoryUsage().heapUsed;
  let up = 0;
  for (let i = 0; i < 1_000_000; i += 1) {
    body(i);
    if (i % 1000 === 999) { const now = process.memoryUsage().heapUsed; if (now > prev) up += now - prev; prev = now; }
  }
  return up;
};
const clock = new Float64Array(1);
function variant(name, { heading, move, zoomMove, holdMs }) {
  const p = P.newPrefetch({ reach: 200, holdMs });
  const h = [1, 0];
  const v = { px: 400.5, py: 250.5, heading: heading ? h : null, zoom: 10.5, zoomMost: 10 };
  const body = (i) => {
    clock[0] += 16;
    if (move) { v.px = 400 + 380 * Math.sin(i / 300); v.py = 250 + 230 * Math.cos(i / 411); }
    if (heading) { h[0] = Math.cos(i / 97); h[1] = Math.sin(i / 97); }
    if (zoomMove) v.zoom = 10 * ((i >> 14) & 7 ? 1.5 : 0.2);
    P.prefetchAt(p, v, cols, clock[0]);
  };
  grow(body);
  console.log(name.padEnd(34), grow(body));
}
variant('still, no heading, no zoom move', { heading: false, move: false, zoomMove: false, holdMs: 100 });
variant('moving, no heading', { heading: false, move: true, zoomMove: false, holdMs: 100 });
variant('moving + heading', { heading: true, move: true, zoomMove: false, holdMs: 100 });
variant('moving + heading + zoom', { heading: true, move: true, zoomMove: true, holdMs: 100 });
variant('moving + heading, hold 0', { heading: true, move: true, zoomMove: false, holdMs: 0 });
