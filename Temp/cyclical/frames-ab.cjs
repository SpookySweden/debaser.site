// Push 1 against push 4b, the cosmos frame at home (HIGH, 456 x 256), timed in the same run, moment by moment, the two
// engines taking turns, so whatever else the machine is doing weighs on both alike. Then push 1 at KNOT zoom (16).
//   git archive --format=tar e80a95c app/lib -o Temp/cyclical/base.tar   (once; then tar -xf it into Temp/cyclical/base)
//   node Temp/cyclical/frames-ab.cjs
const { execFileSync } = require('node:child_process');
const path = require('node:path');
const fs = require('node:fs');
const ROOT = path.join(__dirname, '..', '..');
const BASE_SRC = path.join(__dirname, 'base');
const TSC = path.join(ROOT, 'node_modules', 'typescript', 'bin', 'tsc');
const FILES = ['app/lib/backdrops/cyclical/rails.ts', 'app/lib/backdrops/cyclical/cycle.ts', 'app/lib/backdrops/cyclical/sim.ts', 'app/lib/backdrops/cyclical/def.ts'];
const compile = (src, out) => {
  fs.rmSync(out, { recursive: true, force: true });
  execFileSync(process.execPath, [TSC, '--strictNullChecks', ...FILES, '--outDir', out, '--module', 'commonjs', '--target', 'es2020', '--moduleResolution', 'node', '--skipLibCheck', '--esModuleInterop'], { cwd: src, stdio: 'inherit' });
};
if (!fs.existsSync(path.join(BASE_SRC, 'app/lib/backdrops/cyclical/sim.ts'))) {
  console.error('frames-ab: no push 4b tree in Temp/cyclical/base (see the header)');
  process.exit(2);
}
compile(BASE_SRC, path.join(__dirname, 'ab-base'));
compile(ROOT, path.join(__dirname, 'ab-now'));
const load = (dir) => ({ S: require(path.join(dir, 'cyclical/sim.js')), C: require(path.join(dir, 'cyclical/cycle.js')), E: require(path.join(dir, 'engine.js')) });
const A = load(path.join(__dirname, 'ab-base'));
const B = load(path.join(__dirname, 'ab-now'));
const w = 456;
const h = 256;
const hex = (value) => B.E.pixelFromHex(value);
const palette = { 'light-blue': hex('#8ecae6'), white: hex('#ffffff'), daffodil: hex('#ffe135'), tangerine: hex('#f28500'), salmon: hex('#fa8072'), 'deep-red': hex('#8b0000'), ash: hex('#9a9a9a'), 'moon-ink': hex('#c8d0e0') };
const values = { minutes: 60, detail: 'high', cell: 3, parallel: 'off', spread: 'spread' };
const base = B.C.CYCLE_EPOCH + 24 * 60 * 60_000;
const pixels = new Uint32Array(w * h);
if (B.S.AUTO) B.S.AUTO.on = false;

/** One engine at one moment: 160 frames, the first 20 not counted; `zoom` turns the wheel over the densest place first. */
function time(M, f, zoom = 1) {
  const env = { w, h, pointer: null, solids: [], random: Math.random, ground: 0 };
  const start = base + f * 60 * 60_000;
  M.S.CYCLICAL_CLOCK.now = () => start;
  const state = M.S.cyclicalEngine.init(env, values);
  if (zoom > 1) {
    M.S.cyclicalEngine.render(state, values, pixels, palette, env);
    let best = -1;
    let at = { x: w >> 1, y: h >> 1 };
    for (let y0 = 0; y0 + 16 <= h; y0 += 8) {
      for (let x0 = 0; x0 + 16 <= w; x0 += 8) {
        let lit = 0;
        for (let y = y0; y < y0 + 16; y += 1) for (let x = x0; x < x0 + 16; x += 1) if (pixels[y * w + x] !== 0) lit += 1;
        if (lit > best) {
          best = lit;
          at = { x: x0 + 8, y: y0 + 8 };
        }
      }
    }
    env.pointer = { ...at, down: false };
    for (let n = 0; n < 40 && state.root.camTo.z < zoom; n += 1) M.S.cyclicalEngine.action(state, 'wheel-in', values, env);
    env.pointer = null;
  }
  const times = [];
  for (let k = 1; k <= 160; k += 1) {
    M.S.CYCLICAL_CLOCK.now = () => start + k * 33;
    const t0 = performance.now();
    M.S.cyclicalEngine.step(state, values, env);
    M.S.cyclicalEngine.render(state, values, pixels, palette, env);
    if (k > 20) times.push(performance.now() - t0);
  }
  return times;
}
const stat = (all) => {
  const s = [...all].sort((a, b) => a - b);
  return `median ${s[s.length >> 1].toFixed(2)} ms, 95% ${s[Math.floor(s.length * 0.95)].toFixed(2)} ms`;
};
const all = { a: [], b: [], knot: [] };
console.log(`CYCLICAL OMEGA frame A/B, ${w} x ${h} at HIGH, on ${require('node:os').cpus()[0].model.trim()}; 4b (e80a95c) and push 1 taking turns`);
for (const f of [0.01, 0.05, 0.15, 0.33, 0.5, 0.7, 0.84, 0.88, 0.95, 0.99]) {
  const a = [];
  const b = [];
  const knot = [];
  for (let round = 0; round < 2; round += 1) {
    a.push(...time(A, f));
    b.push(...time(B, f));
    knot.push(...time(B, f, 16));
  }
  all.a.push(...a);
  all.b.push(...b);
  all.knot.push(...knot);
  console.log(`  ${f.toFixed(2)} ${B.C.phaseAt(f).word.padEnd(32)} 4b ${stat(a)} | push 1 ${stat(b)} | push 1 KNOT ${stat(knot)}`);
}
console.log(`  WHOLE CYCLE  4b home: ${stat(all.a)}`);
console.log(`  WHOLE CYCLE  push 1 home: ${stat(all.b)}`);
console.log(`  WHOLE CYCLE  push 1 KNOT zoom 16: ${stat(all.knot)}  (budget at HIGH: median 4, 95% 6)`);
