// Push 6 split: argv[3] "nopairs" gives the live stepper a pull pass that does nothing (the free bodies's mutual pull left out),
// so the difference from a plain run is what the card path could take off the processor.
// Measures (asserts nothing): one whole OMEGA galaxy frame (step + drawing) at 455 x 256 cells with N live bodies, not
// holding and holding one (AIM's line built). On compile-dive's compile (Temp/cyclical/dive-plant-out):
//   node Temp/cyclical/compile-dive.cjs, then node Temp/cyclical/bench-omega-frame.cjs [N]
const path = require('node:path');
const OUT = path.join(__dirname, 'dive-plant-out', 'backdrops');
const O = require(path.join(OUT, 'cyclical/dive.js'));
const S = require(path.join(OUT, 'cyclical/sim.js'));
const C = require(path.join(OUT, 'cyclical/cycle.js'));
const K = require(path.join(OUT, 'knobs.js'));
const E = require(path.join(OUT, 'engine.js'));
const PW = require(path.join(OUT, 'starfieldplus/powers.js'));
const { CYCLICAL_DEF } = require(path.join(OUT, 'cyclical/def.js'));
const ST = require(path.join(OUT, 'starfieldplus/sim.js'));
S.AUTO.on = false;
const LENGTH = 60 * 60_000;
S.CYCLICAL_CLOCK.now = () => C.CYCLE_EPOCH + 24 * LENGTH + Math.round(0.3 * LENGTH);
const v = K.parseValues(CYCLICAL_DEF, { twinkle: 0 });
const W = 455;
const H = 256;
const env = { w: W, h: H, pointer: { x: W >> 1, y: H >> 1, down: false }, solids: [], random: Math.random, ground: 0 };
const palette = Object.fromEntries(E.DYES.map((name, n) => [name, E.pixel((n * 97 + 20) % 256, (n * 57 + 140) % 256, (n * 151 + 60) % 256)]));
const pixels = new Uint32Array(W * H);
let seed = 7;
const rand = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296);
const ONLY = process.argv[2] ? process.argv[2].split(',').map(Number) : [0, 250, 300, 350];
const stats = (t) => {
  t.sort((a, b) => a - b);
  return `median ${t[60].toFixed(2)} ms, 95th ${t[114].toFixed(2)} ms, worst ${t[119].toFixed(2)} ms`;
};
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
  sb.mostFree = Math.max(sb.mostFree, n);
  if (process.argv[3] === "nopairs") sb.stepper = require(path.join(OUT, "cyclical/live-step.js")).makeLiveStepper({ forces: () => {} });
  // A visit to a system near the middle (bodies are drawn within 1100 of the camera; the pull-back camera is ~3400 out),
  // the bodies round it, so the drawing has them on screen.
  const gv = O.galaxyValues(state, v);
  const sys = state.galaxy.systems;
  let k0 = 0;
  for (let k = 1; k < Math.min(sys.length, 200); k += 1) if (Math.hypot(sys[k].x, sys[k].y, sys[k].z) < Math.hypot(sys[k0].x, sys[k0].y, sys[k0].z)) k0 = k;
  ST.goTo(state.galaxy, k0, gv);
  for (let k = 0; k < 400; k += 1) engine.step(state, v, env);
  const c0 = sys[k0];
  for (let k = 0; k < n; k += 1) {
    const r = 15 + 60 * rand();
    const a = rand() * 2 * Math.PI;
    PW.addFree(sb, PW.PLANET, { x: c0.x + r * Math.cos(a), y: c0.y + (rand() - 0.5) * 6, z: c0.z + r * Math.sin(a) }, { x: -Math.sin(a) * 2, y: 0, z: Math.cos(a) * 2 }, 0.2, 0.3, rand(), 0);
  }
  PW.addFree(sb, PW.SUN, { x: c0.x + 90, y: c0.y, z: c0.z }, { x: 0, y: 0, z: 0 }, 30, 1.5, 0.5, 0.5);
  const frame = (e) => {
    const t0 = performance.now();
    engine.step(state, v, e);
    engine.render(state, v, pixels, palette, e);
    return performance.now() - t0;
  };
  for (let k = 0; k < 30; k += 1) frame(env);
  const loose = [];
  for (let k = 0; k < 120; k += 1) loose.push(frame(env));
  const drawn = sb.free.filter((b) => !Number.isNaN(b.sx)).length;
  console.log(`${String(n).padStart(4)} bodies (${sb.free.length} alive, ${drawn} on screen, visit ${state.galaxy.visit ? state.galaxy.visit.system : 'none'}), whole frame: ${stats(loose)}`);
  const cam = state.galaxy.camera;
  const toMid = 2 * ((c0.x - cam.x) * cam.fx + (c0.y - cam.y) * cam.fy + (c0.z - cam.z) * cam.fz);
  const hand = { x: (W >> 1) + 40, y: (H >> 1) - 20, down: true };
  const held = { ...env, pointer: hand };
  const body = sb.free.find((b) => b.kind === PW.PLANET) ?? PW.addFree(sb, PW.PLANET, { x: c0.x + 40, y: c0.y, z: c0.z }, { x: 0, y: 0, z: 0 }, 0.2, 0.3, 0.5, 0);
  sb.grab = { what: 'free', index: 0, body, depth: toMid * 0.6, vx: 9, vy: 1, vz: -4, handX: hand.x, handY: hand.y, moved: 40, shiftX: 0, shiftY: 0, shiftZ: 0, startX: 0, startY: 0, startZ: 0, orbit: false };
  for (let k = 0; k < 30; k += 1) frame(held);
  const holding = [];
  for (let k = 0; k < 120; k += 1) {
    sb.grab.vx = 9;
    holding.push(frame(held));
  }
  console.log(`     holding one (${state.aimPath ? state.aimPath.points : 0} points), whole frame: ${stats(holding)}`);
  sb.grab = null;
}
