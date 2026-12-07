// Measures (asserts nothing): one OMEGA galaxy step with N live bodies (push 4: the live stepper, all pairs to
// LIVE_PAIRS_MOST, Barnes-Hut beyond). On compile-dive's compile (Temp/cyclical/dive-plant-out):
//   node Temp/cyclical/compile-dive.cjs, then node Temp/cyclical/bench-omega-live.cjs
const path = require('node:path');
const OUT = path.join(__dirname, 'dive-plant-out', 'backdrops');
const O = require(path.join(OUT, 'cyclical/dive.js'));
const S = require(path.join(OUT, 'cyclical/sim.js'));
const C = require(path.join(OUT, 'cyclical/cycle.js'));
const K = require(path.join(OUT, 'knobs.js'));
const PW = require(path.join(OUT, 'starfieldplus/powers.js'));
const { CYCLICAL_DEF } = require(path.join(OUT, 'cyclical/def.js'));
S.AUTO.on = false;
const LENGTH = 60 * 60_000;
S.CYCLICAL_CLOCK.now = () => C.CYCLE_EPOCH + 24 * LENGTH + Math.round(0.3 * LENGTH);
const v = K.parseValues(CYCLICAL_DEF, { twinkle: 0 });
const env = { w: 228, h: 128, pointer: { x: 114, y: 64, down: false }, solids: [], random: Math.random, ground: 0 };
let seed = 7;
const rand = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296);
const ONLY = process.argv[2] ? [Number(process.argv[2])] : [250, 300, 350];
for (const n of ONLY) {
  const engine = O.omegaEngine;
  const state = engine.init(env, v);
  engine.step(state, v, env);
  const m = state.cosmos.cycle.matter;
  let dot = -1;
  for (let i = Math.floor(m.n / 5); i < m.n && dot < 0; i += 1) if (state.cosmos.rails.matterIn[i] !== 1) dot = i;
  S.centreOnDot(state.cosmos, dot, S.ZOOM.most);
  engine.action(state, 'wheel-in', v, env);
  for (let k = 0; k < 300 && state.rung !== 'galaxy'; k += 1) engine.step(state, v, env);
  const sb = state.galaxy.sb;
  // The cap lifted to the count measured (the live stepper as OMEGA sets it, whatever LIVE_MOST is).
  sb.mostFree = Math.max(sb.mostFree, n);
  for (let k = 0; k < n; k += 1) {
    const r = 200 + 400 * rand();
    const a = rand() * 2 * Math.PI;
    PW.addFree(sb, PW.PLANET, { x: r * Math.cos(a), y: (rand() - 0.5) * 40, z: r * Math.sin(a) }, { x: -Math.sin(a) * 3, y: 0, z: Math.cos(a) * 3 }, 0.2, 0.3, rand(), 0);
  }
  for (let k = 0; k < 30; k += 1) engine.step(state, v, env);
  const times = [];
  for (let k = 0; k < 120; k += 1) {
    const t0 = performance.now();
    engine.step(state, v, env);
    times.push(performance.now() - t0);
  }
  times.sort((a, b) => a - b);
  console.log(`${String(n).padStart(4)} bodies (${sb.free.length} alive after): step median ${times[60].toFixed(2)} ms, 95th ${times[114].toFixed(2)} ms, worst ${times[119].toFixed(2)} ms`);
  // The same, one of them held (AIM's line flown ahead each step), a free sun about.
  PW.addFree(sb, PW.SUN, { x: 0, y: 0, z: 300 }, { x: 0, y: 0, z: 0 }, 30, 1.5, 0.5, 0.5);
  const cam = state.galaxy.camera;
  const toMid = -(cam.x * cam.fx + cam.y * cam.fy + cam.z * cam.fz);
  const hand = { x: 134, y: 54, down: true };
  const held = { ...env, pointer: hand };
  const body = sb.free.find((b) => b.kind === PW.PLANET);
  sb.grab = { what: 'free', index: 0, body, depth: toMid * 0.6, vx: 9, vy: 1, vz: -4, handX: hand.x, handY: hand.y, moved: 40, shiftX: 0, shiftY: 0, shiftZ: 0, startX: 0, startY: 0, startZ: 0, orbit: false };
  const holding = [];
  for (let k = 0; k < 120; k += 1) {
    sb.grab.vx = 9;
    const t0 = performance.now();
    engine.step(state, v, held);
    holding.push(performance.now() - t0);
  }
  holding.sort((a, b) => a - b);
  console.log(`     holding one (${state.aimPath ? state.aimPath.points : 0} points): step median ${holding[60].toFixed(2)} ms, 95th ${holding[114].toFixed(2)} ms, worst ${holding[119].toFixed(2)} ms`);
  sb.grab = null;
}
