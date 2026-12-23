/*
 * The soup from beside a star of a galaxy not lit yet, looking towards the galaxy's middle: OMEGA's own close-up, its empty sky lit by
 * the very soup the map shows, all round, from the place where that galaxy is; looking round turns it.
 */
'use strict';
const { CW, CH, N, opt, planted } = require('./sky.cjs');
const { engine, random } = require('./load.cjs');
function close(over = {}) {
  const e = engine(planted(opt('plant')));
  const { O, D, clock, palette } = e;
  const Soup = e.lib('cyclical/soup.ts');
  Soup.SOUP.on = true;
  e.lib('cyclical/map-marks.ts').MAP_MARKS.on = false;
  const ground = e.lib('theme.ts').themeGround('signal', true);
  const values = { ...e.values(), ...over };
  const SP = e.lib('starfieldplus/sim.ts');
  const env = { w: CW, h: CH, pointer: null, solids: [], random: random(7), ground };
  clock.now = e.moment(N, 0.045);
  const state = O.omegaEngine.init(env, values);
  const { cosmos } = state;
  D.pourOf(cosmos.cycle, 60_000);
  const { fateAt, fateOf, newFate, stageOf } = e.lib('cyclical/fate.ts');
  const { galaxySeed, HOME_SEED, specOfDot } = e.lib('cyclical/galaxies.ts');
  const q = cosmos.cycle.matter;
  let dot = -1;
  for (let i = 0; i < q.n && dot < 0; i += 1) {
    const seed = galaxySeed(cosmos.u, cosmos.n, q, i);
    if (cosmos.rails.matterIn[i] !== 1 && seed !== HOME_SEED && specOfDot(cosmos.cycle, q, i, seed).kind === 'spiral' && stageOf(fateOf(fateAt(cosmos.cycle, i, newFate())), 0.16).stage === 'unlit') dot = i;
  }
  const step = (n, dt) => { for (let k = 0; k < n; k += 1) { clock.now += dt; O.omegaEngine.step(state, values, env); } };
  O.dive(state, dot, values, env);
  step(12, 0);
  const g = state.galaxy;
  let [k, best] = [0, Infinity];
  g.systems.forEach((one, n) => {
    const off = Math.abs(Math.hypot(one.x, one.z) / g.portrait.radius - 0.5) + Math.abs(one.y) / 2000;
    if (off < best) [k, best] = [n, off];
  });
  SP.goTo(g, k, O.galaxyValues(state, values), -1);
  step(700, 0);
  const heart = g.holes.find((one) => one.giant) ?? { x: 0, y: 0, z: 0 };
  const s = g.systems[k];
  const [dx, dy, dz] = [heart.x - s.x, heart.y - s.y, heart.z - s.z];
  Object.assign(g.visit, { yaw: Math.atan2(dx, dz) + 0.35, pitch: Math.atan2(dy, Math.hypot(dx, dz)) + 0.12, zoom: 0.05, shown: 0.05 });
  delete g.visit.aside;
  const { yaw, pitch } = g.visit;
  step(3, 0);
  // (The soup is made a part a picture from 1:12 of the hour on: so many pictures on.)
  const spare = new Uint32Array(CW * CH);
  clock.now = e.moment(N, 0.049);
  for (let k = 0; k < 150; k += 1) O.omegaEngine.render(state, values, spare, palette, env);
  /** `at`: the hour's share; `yaw`, `pitch`: how far round from where it first looks; `out`: over the whole galaxy instead. */
  return { e, state, frame: (f, look = {}) => {
    clock.now = e.moment(N, f);
    if (look.yaw !== undefined) g.visit.yaw = yaw + look.yaw;
    if (look.pitch !== undefined) g.visit.pitch = pitch + look.pitch;
    step(2, 0);
    const pixels = new Uint32Array(CW * CH);
    O.omegaEngine.render(state, values, pixels, palette, env);
    for (let i = 0; i < pixels.length; i += 1) if (pixels[i] === 0) pixels[i] = ground;
    return pixels;
  } };
}
module.exports = { close };
