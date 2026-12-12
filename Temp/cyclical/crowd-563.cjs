// Why GRAND 4 (a) (ZOOM.most 160) takes check-cyclical-crowd-hookup's untouched visit from 600+ to 563 dots: the same visit as
// its claim 1, with ZOOM.most set to 48 and then to 160 at run time; prints the dots shown, the systems in view and the camera.
//   node Temp/cyclical/crowd-563.cjs
const path = require('node:path');
const { loadTs } = require('./ts-load.cjs');
const ROOT = path.join(__dirname, '..', '..', 'app', 'lib', 'backdrops');
const load = (file) => loadTs(path.join(ROOT, file));
const O = load('cyclical/dive.ts');
const S = load('cyclical/sim.ts');
const C = load('cyclical/cycle.ts');
const K = load('knobs.ts');
const ST = load('starfieldplus/sim.ts');
const HOOK = load('cyclical/crowd/hookup.ts');
const { CYCLICAL_DEF } = load('cyclical/def.ts');
const { HOME_SEED } = load('cyclical/galaxies.ts');
const engine = O.omegaEngine;
S.AUTO.on = false;
const HOUR = 60 * 60_000;
S.CYCLICAL_CLOCK.now = () => C.CYCLE_EPOCH + 24 * HOUR + Math.round(0.3 * HOUR);
S.CYCLICAL_CLOCK.perf = () => 0;
const [W, H] = [455, 256];
const v = K.parseValues(CYCLICAL_DEF, { twinkle: 0 });
for (const most of [48, 160]) {
  S.ZOOM.most = most;
  const env = { w: W, h: H, pointer: { x: W >> 1, y: H >> 1, down: false }, solids: [], random: Math.random, ground: 0, still: false };
  const state = engine.init(env, v);
  engine.step(state, v, env);
  state.galaxy = O.galaxyOf(HOME_SEED, env);
  state.rung = 'galaxy';
  const galaxy = state.galaxy;
  let k = -1;
  for (let j = 0; j < galaxy.systems.length; j += 1) {
    const s = galaxy.systems[j];
    if (s.planets.length < 5) continue;
    if (k < 0 || Math.hypot(s.x, s.y, s.z) < Math.hypot(galaxy.systems[k].x, galaxy.systems[k].y, galaxy.systems[k].z)) k = j;
  }
  ST.goTo(galaxy, k, O.galaxyValues(state, v));
  for (let i = 0; i < 420; i += 1) engine.step(state, v, env);
  const c = HOOK.CROWD_OF.get(galaxy);
  const cam = galaxy.cam ?? {};
  console.log(`ZOOM.most ${most}: shown ${c.shown}, awake ${c.light.count}, systems near ${c.near?.size ?? c.near?.length ?? '?'}, cam ${JSON.stringify(Object.fromEntries(Object.entries(cam).filter(([, x]) => typeof x === 'number').map(([a, x]) => [a, +x.toFixed(3)])))}; zoomMost ${galaxy.zoomMost ?? galaxy.most ?? '?'}`);
}
