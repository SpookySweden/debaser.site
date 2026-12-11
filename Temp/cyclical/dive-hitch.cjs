// The slowest frame of each dive (its making, first step and first picture), in a fresh process, HOME first, then three others:
//   node Temp/cyclical/dive-hitch.cjs
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const ROOT = path.join(__dirname, '..', '..');
const OUT = path.join(__dirname, 'dive-hitch-out');
const tsc = spawnSync(
  'npx',
  [
    'tsc',
    'app/lib/backdrops/cyclical/dive.ts',
    'app/lib/backdrops/cyclical/def.ts',
    'app/lib/backdrops/starfieldplus/def.ts',
    'app/lib/backdrops/backdrop.worker.ts',
    'app/lib/backdrops/knobs.ts',
    'app/lib/backdrops/engine.ts',
    '--outDir', OUT, '--rootDir', 'app/lib', '--module', 'commonjs', '--target', 'es2020', '--moduleResolution', 'node', '--skipLibCheck', '--esModuleInterop', '--strict',
  ],
  { cwd: ROOT, encoding: 'utf8', shell: true },
);
if (tsc.status !== 0) {
  console.log(tsc.stdout + tsc.stderr);
  process.exit(2);
}
const O = require(path.join(OUT, 'backdrops/cyclical/dive.js'));
const S = require(path.join(OUT, 'backdrops/cyclical/sim.js'));
const G = require(path.join(OUT, 'backdrops/cyclical/galaxies.js'));
const C = require(path.join(OUT, 'backdrops/cyclical/cycle.js'));
const K = require(path.join(OUT, 'backdrops/knobs.js'));
const E = require(path.join(OUT, 'backdrops/engine.js'));
const { CYCLICAL_DEF } = require(path.join(OUT, 'backdrops/cyclical/def.js'));
S.AUTO.on = false;
const t0 = C.CYCLE_EPOCH + 24 * 3600e3 + Math.round(0.45 * 3600e3);
let frames = 0;
S.CYCLICAL_CLOCK.now = () => t0 + (frames * 1000) / 60;
const v = K.parseValues(CYCLICAL_DEF, {});
const palette = Object.fromEntries(E.DYES.map((name, n) => [name, E.pixel((n * 97 + 20) % 256, (n * 57 + 140) % 256, (n * 151 + 60) % 256)]));
const W = 640;
const H = 360;
const env = { w: W, h: H, pointer: { x: W / 2, y: H / 2, down: false }, solids: [], random: Math.random, ground: 0 };
const px = new Uint32Array(W * H);
const engine = O.omegaEngine;
const state = engine.init(env, v);
let stepped = 0;
const frame = () => {
  const at = performance.now();
  engine.step(state, v, env);
  stepped = performance.now() - at;
  engine.render(state, v, px, palette, env);
  frames += 1;
  return performance.now() - at;
};
const many = (n) => Array.from({ length: n }, frame);
const worst = (list) => Math.max(...list).toFixed(1);
console.log(`  the web, 2 s: worst ${worst(many(120).slice(5))} ms`);
const { matter } = state.cosmos.cycle;
const dots = [];
for (let i = 0; i < matter.n && dots.length < 4; i += 1) {
  const home = G.galaxySeed(state.cosmos.u, state.cosmos.n, matter, i) === G.HOME_SEED;
  if (home !== (dots.length === 0)) continue;
  if (dots.length > 0 && i % 997 !== 0) continue;
  dots.push(i);
  if (dots.length === 1) i = 0;
}
for (const [k, dot] of dots.entries()) {
  S.centreOnDot(state.cosmos, dot, S.ZOOM.most);
  const before = many(90);
  const at = performance.now();
  engine.action(state, 'wheel-in', v, env);
  const act = performance.now() - at;
  const first = frame();
  const its = stepped;
  const dive = [first, ...many(90)];
  console.log(`  ${k === 0 ? 'HOME' : `dot ${dot}`}: rung ${state.rung}; resting there, worst ${worst(before)} ms; the dive ${act.toFixed(1)} + its first frame ${dive[0].toFixed(1)} (its step ${its.toFixed(1)}) = ${(act + dive[0]).toFixed(1)}; worst of the rest ${worst(dive.slice(1))} (frame ${dive.indexOf(Math.max(...dive.slice(1)))})`);
  engine.action(state, 'wide', v, env);
  for (let n = 0; n < 200 && state.rung !== 'cosmos'; n += 1) {
    if (state.rung === 'galaxy') engine.action(state, 'wide', v, env);
    frame();
  }
}
