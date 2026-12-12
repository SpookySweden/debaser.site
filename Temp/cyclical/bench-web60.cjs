// What "the web at 60 Hz" would cost (coordinator-1211, 2026-12-12: "Measure its cost first"). OMEGA steps the web every second
// frame (dive.ts stepOmega, `state.odd`); this times a whole frame (OMEGA's step + picture) on the web at rest at five zooms,
// as it is (the web stepped every second frame) and with the web stepped every frame (an upper bound: the whole step, the
// matter's moving included, where 60 Hz needs only the camera and what the view makes). Asserts nothing.
//   node Temp/cyclical/bench-web60.cjs [w h]
const { execFileSync } = require('node:child_process');
const path = require('node:path');
const ROOT = path.join(__dirname, '..', '..');
const OUT = path.join(ROOT, 'Temp', 'web60-out');
execFileSync(process.execPath, [path.join(ROOT, 'node_modules/typescript/bin/tsc'), 'app/lib/backdrops/cyclical/dive.ts', 'app/lib/backdrops/cyclical/def.ts', '--outDir', OUT, '--rootDir', 'app/lib', '--module', 'commonjs', '--target', 'es2020', '--lib', 'es2023,dom,dom.iterable', '--skipLibCheck', '--strict', '--types', 'node'], { cwd: ROOT, stdio: 'inherit' });
const mod = (f) => require(path.join(OUT, 'backdrops/cyclical', f));
const O = mod('dive.js');
const S = mod('sim.js');
const C = mod('cycle.js');
const { CYCLICAL_DEF } = mod('def.js');
const w = Number(process.argv[2] ?? 640);
const h = Number(process.argv[3] ?? 360);
const V = { ...CYCLICAL_DEF.defaults, detail: 'high' };
let now = C.CYCLE_EPOCH + 24.42 * 3600_000;
S.CYCLICAL_CLOCK.now = () => now;
S.AUTO.on = false;
const at = (sorted, p) => sorted[Math.floor((sorted.length - 1) * p)];
const env = { w, h, pointer: null, solids: [], random: Math.random, ground: 0 };
const s = O.omegaEngine.init(env, V);
const px = new Uint32Array(w * h);
const put = (z) => {
  const cam = { x: S.HOME_CAM.x * 0.97, y: S.HOME_CAM.y * 1.02, z };
  s.cosmos.root.cam = { ...cam };
  s.cosmos.root.camTo = { ...cam };
};
const run = (n, every) => {
  const out = [];
  for (let k = 0; k < n; k += 1) {
    now += 16.7;
    if (every) s.odd = false; // stepOmega turns it true: the web is stepped this frame
    const t = performance.now();
    O.omegaEngine.step(s, V, env);
    O.omegaEngine.render(s, V, px, {}, env);
    out.push(performance.now() - t);
  }
  const mean = out.reduce((a, b) => a + b, 0) / n;
  out.sort((a, b) => a - b);
  return { mean, med: at(out, 0.5), p95: at(out, 0.95) };
};
const f = (r) => `mean ${r.mean.toFixed(2)}, median ${r.med.toFixed(2)}, 95th ${r.p95.toFixed(2)}`;
console.log(`web 60 Hz bench, ${w} x ${h}, deepest zoom ${S.ZOOM.most}; rung ${s.rung}`);
for (const z of [1, 4, 16, 48, S.ZOOM.most]) {
  if (z > S.ZOOM.most) continue;
  put(z);
  run(60, false);
  const half = run(240, false);
  put(z);
  run(30, true);
  const full = run(240, true);
  console.log(`zoom ${z}: as now ${f(half)} ms | stepped every frame ${f(full)} ms | added a frame (mean) ${(full.mean - half.mean).toFixed(2)} ms`);
}
