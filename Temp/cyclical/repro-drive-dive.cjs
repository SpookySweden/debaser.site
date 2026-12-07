// Push 2b: the drive's dive step in Node: the clock 1.3 cycles on (as the drive's `webbed`), 14 zoom-ins at the middle with
// steps between, then = at the middle; says whether a dot is under it and whether the dive throws.
const path = require('node:path');
const OUT = path.join(__dirname, '..', 'cyclical-dive-out', 'backdrops');
const C = require(path.join(OUT, 'cyclical/cycle.js'));
const real = Date.now.bind(Date);
const at = C.CYCLE_EPOCH + (C.cycleAt(real(), 60).n + 1.3) * 60 * 60_000;
const by = at - real();
Date.now = () => real() + by;
const O = require(path.join(OUT, 'cyclical/dive.js'));
const S = require(path.join(OUT, 'cyclical/sim.js'));
const { CYCLICAL_DEF } = require(path.join(OUT, 'cyclical/def.js'));
const K = require(path.join(OUT, 'knobs.js'));
const engine = O.omegaEngine;
const v = K.parseValues(CYCLICAL_DEF, { twinkle: 0 });
const w = 456;
const h = 256;
const env = { w, h, pointer: null, solids: [], random: Math.random, ground: 0 };
const state = engine.init(env, v);
for (let n = 0; n < 5; n += 1) engine.step(state, v, env);
for (let n = 0; n < 14; n += 1) {
  engine.action(state, 'zoom-in', v, env);
  for (let k = 0; k < 5; k += 1) engine.step(state, v, env);
}
for (let k = 0; k < 90; k += 1) engine.step(state, v, env);
const c = state.cosmos;
console.log('rung', state.rung, 'camTo.z', c.root.camTo.z, 'most', S.ZOOM.most, 'f', c.rails.f, 'n', c.n, 'matter', c.cycle.matter.n);
let inside = 0;
for (let i = 0; i < c.cycle.matter.n; i += 1) inside += c.rails.matterIn[i] === 1 ? 1 : 0;
console.log('swallowed', inside);
for (let t = 0; t < 9; t += 1) {
  const under = S.dotUnder(c, w / 2, h / 2, env, O.DIVE.reach);
  const far = S.dotUnder(c, w / 2, h / 2, env, 1e9);
  const cam = c.root.cam;
  console.log('try', t, 'dot under', under, 'cam', cam.x.toFixed(1), cam.y.toFixed(1), cam.z, 'nearest', far, far >= 0 ? `${c.rails.matterX[far].toFixed(1)},${c.rails.matterY[far].toFixed(1)}` : '');
  try {
    engine.action(state, 'zoom-in', v, env);
  } catch (e) {
    console.log('THROWS', e && e.stack);
    break;
  }
  if (state.rung !== 'cosmos') {
    console.log('dived: rung', state.rung, 'seed', state.seed);
    break;
  }
  engine.action(state, 'left', v, env);
  for (let k = 0; k < 60; k += 1) engine.step(state, v, env);
}

// Push 2b: the galaxy the + key dives into here (the dot nearest the middle), and where NARSA and ZETEL CYTEL are in it.
{
  const G = require(path.join(OUT, 'cyclical/galaxies.js'));
  const U = require(path.join(OUT, 'starfieldplus/universe.js'));
  const near = S.dotUnder(c, w / 2, h / 2, env, Math.min(w, h) / 2);
  const seed = G.galaxySeed(c.u, c.n, c.cycle.matter, near);
  const systems = seed === G.HOME_SEED ? null : U.makeUniverse(seed);
  console.log('nearest dot', near, 'seed', seed);
  if (systems !== null)
    systems.forEach((s, k) => {
      if (s.name === 'NARSA' || s.planets.some((p) => p.name === 'ZETEL CYTEL' || p.name === 'DRARA BELLUX'))
        console.log(k, s.name, s.planets.map((p) => `${p.name} r${p.radius.toFixed(3)} ${p.kind ?? p.type ?? ''}`).join(' | '));
    });
}
