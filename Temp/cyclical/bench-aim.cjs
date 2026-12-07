// Measures (asserts nothing): AIM's line alone (stepAimPath) in an OMEGA galaxy, a planet held and a free sun about.
//   node Temp/cyclical/compile-dive.cjs, then node Temp/cyclical/bench-aim.cjs
const path = require('node:path');
const OUT = path.join(__dirname, 'dive-plant-out', 'backdrops');
const O = require(path.join(OUT, 'cyclical/dive.js'));
const S = require(path.join(OUT, 'cyclical/sim.js'));
const C = require(path.join(OUT, 'cyclical/cycle.js'));
const K = require(path.join(OUT, 'knobs.js'));
const PW = require(path.join(OUT, 'starfieldplus/powers.js'));
const AP = require(path.join(OUT, 'cyclical/aim-path.js'));
const { CYCLICAL_DEF } = require(path.join(OUT, 'cyclical/def.js'));
S.AUTO.on = false;
const LENGTH = 60 * 60_000;
S.CYCLICAL_CLOCK.now = () => C.CYCLE_EPOCH + 24 * LENGTH + Math.round(0.3 * LENGTH);
const v = K.parseValues(CYCLICAL_DEF, { twinkle: 0 });
const env = { w: 228, h: 128, pointer: { x: 114, y: 64, down: false }, solids: [], random: Math.random, ground: 0 };
const engine = O.omegaEngine;
const state = engine.init(env, v);
engine.step(state, v, env);
const m = state.cosmos.cycle.matter;
let dot = -1;
for (let i = Math.floor(m.n / 5); i < m.n && dot < 0; i += 1) if (state.cosmos.rails.matterIn[i] !== 1) dot = i;
S.centreOnDot(state.cosmos, dot, S.ZOOM.most);
engine.action(state, 'wheel-in', v, env);
for (let k = 0; k < 300 && state.rung !== 'galaxy'; k += 1) engine.step(state, v, env);
const galaxy = state.galaxy;
const sb = galaxy.sb;
const c = galaxy.camera;
const toMid = -(c.x * c.fx + c.y * c.fy + c.z * c.fz);
const hand = { x: 134, y: 54, down: true };
const planet = PW.addFree(sb, PW.PLANET, { x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 0 }, 0.3, 0.5, 0.4, 0);
sb.grab = { what: 'free', index: 0, body: planet, depth: toMid * 0.6, vx: 9, vy: 1, vz: -4, handX: hand.x, handY: hand.y, moved: 40, shiftX: 0, shiftY: 0, shiftZ: 0, startX: 0, startY: 0, startZ: 0, orbit: false };
engine.step(state, v, { ...env, pointer: hand });
PW.addFree(sb, PW.SUN, { x: planet.x + 25, y: planet.y + 12, z: planet.z }, { x: 0, y: 0, z: 0 }, 30, 1.5, 0.5, 0.5);
const gv = O.galaxyValues(state, v);
const ap = AP.newAimPath();
const time = (label, run) => {
  for (let k = 0; k < 10; k += 1) run();
  const t = [];
  for (let k = 0; k < 60; k += 1) {
    const t0 = performance.now();
    run();
    t.push(performance.now() - t0);
  }
  t.sort((a, b) => a - b);
  console.log(`${label}: median ${t[30].toFixed(2)} ms, 95th ${t[57].toFixed(2)} ms (${ap.points} points, systems ${Math.round(gv.systems)})`);
};
time('stepAimPath, live stepper', () => AP.stepAimPath(ap, galaxy, gv));
const keep = sb.stepper;
sb.stepper = null;
time("stepAimPath, STARFIELDPLUS's own step", () => AP.stepAimPath(ap, galaxy, gv));
sb.stepper = keep;
time('stepAimPath, 40 systems', () => AP.stepAimPath(ap, galaxy, { ...gv, systems: 40 }));
