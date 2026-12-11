// What a frame of dragging the whole web costs (OMEGA: a step of the page and its picture), against one at rest, at four
// moments of the cycle: node Temp/cyclical/drag-cost.cjs [w h]
const { execFileSync } = require('node:child_process');
const path = require('node:path');
const ROOT = path.join(__dirname, '..', '..');
const OUT = path.join(ROOT, 'Temp', 'drag-cost-out');
execFileSync(process.execPath, [path.join(ROOT, 'node_modules/typescript/bin/tsc'), 'app/lib/backdrops/cyclical/dive.ts', 'app/lib/backdrops/cyclical/def.ts', '--outDir', OUT, '--rootDir', 'app/lib', '--module', 'commonjs', '--target', 'es2020', '--lib', 'es2023,dom,dom.iterable', '--skipLibCheck', '--strict', '--types', 'node'], { cwd: ROOT, stdio: 'inherit' });
const mod = (f) => require(path.join(OUT, 'backdrops/cyclical', f));
const O = mod('dive.js');
const S = mod('sim.js');
const C = mod('cycle.js');
const { CYCLICAL_DEF } = mod('def.js');
const w = Number(process.argv[2] ?? 640);
const h = Number(process.argv[3] ?? 360);
const V = { ...CYCLICAL_DEF.defaults, detail: 'high' };
let now = 0;
S.CYCLICAL_CLOCK.now = () => now;
const at = (sorted, p) => sorted[Math.floor((sorted.length - 1) * p)].toFixed(1);
for (const f of [0.1, 0.42, 0.7, 0.95]) {
  now = C.CYCLE_EPOCH + (24 + f) * 3600_000;
  const env = { w, h, pointer: null, solids: [], random: Math.random, ground: 0 };
  const s = O.omegaEngine.init(env, V);
  const px = new Uint32Array(w * h);
  const run = (n, move) => {
    const out = [];
    for (let k = 0; k < n; k += 1) {
      now += 16.7;
      if (move !== null) env.pointer = move(k);
      const t = performance.now();
      O.omegaEngine.step(s, V, env);
      O.omegaEngine.render(s, V, px, {}, env);
      out.push(performance.now() - t);
    }
    out.sort((a, b) => a - b);
    return `median ${at(out, 0.5)}, 95th ${at(out, 0.95)}, worst ${at(out, 1)}`;
  };
  run(60, null);
  console.log(`f ${f}: rest ${run(150, null)}; drag ${run(150, (k) => ({ x: 100 + ((k * 7) % 400), y: 60 + ((k * 4) % 200), down: true }))} ms (goo ${s.cosmos.cycle.goo.n}, matter ${s.cosmos.cycle.matter.n})`);
}
