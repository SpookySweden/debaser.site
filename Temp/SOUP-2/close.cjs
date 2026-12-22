/*
 * The soup from beside a star of a galaxy not lit yet, looking towards the galaxy's middle: OMEGA's own close-up, its empty sky lit by
 * the very soup the map shows, about the place where that galaxy is (clip only: the site's close-up has its own first glow).
 */
'use strict';
const { CW, CH, N } = require('./sky.cjs');
const { engine, random } = require('./load.cjs');
/** How much nearer than the map's widest view the soup is seen. */
const NEAR = 3.2;
function close() {
  const e = engine();
  const { S, O, D, clock, palette } = e;
  const Soup = e.lib('cyclical/soup.ts');
  Soup.SOUP.on = true;
  e.lib('cyclical/map-marks.ts').MAP_MARKS.on = false;
  const ground = e.lib('theme.ts').themeGround('signal', true);
  const values = e.values();
  const G = e.lib('starfieldplus/nightsky.ts');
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
  step(3, 0);
  const [cx, cy] = [cosmos.rails.matterX[dot], cosmos.rails.matterY[dot]];
  const size = (CH / 0.5) * NEAR;
  const view = { s: size, ox: cx * size - CW / 2, oy: cy * size - CH / 2, ws: size, hs: size / 2, z: NEAR, cx, cy };
  const sky = new Uint32Array(CW * CH);
  const held = new Uint32Array(CW * CH);
  const brighter = (a, b) => (0xff000000 | Math.max(a & 0xff0000, b & 0xff0000) | Math.max(a & 0xff00, b & 0xff00) | Math.max(a & 0xff, b & 0xff)) >>> 0;
  const own = G.drawGlow;
  let now = 0;
  G.drawGlow = (pixels, w, h, floor, ...rest) => {
    if (now >= Soup.SOUP.to) return undefined;
    sky.fill(0);
    if (now <= Soup.SOUP.from || Soup.soupNeedsOpening(now)) D.drawUnseen(sky, w, h, view, cosmos.cycle, { ...cosmos.rails, f: now }, palette, floor, clock.now, false, () => floor);
    else {
      const soup = Soup.soupOf(cosmos.cycle, null, true);
      Soup.drawSoup(sky, w, h, view, soup, now, palette, floor);
    }
    held.set(pixels);
    const dark = (x, y) => {
      const c = x < 0 || y < 0 || x >= w || y >= h ? 0 : held[y * w + x];
      return c !== 0 && brighter(c, floor) === floor ? 1 : 0;
    };
    for (let y = 0; y < h; y += 1) for (let x = 0; x < w; x += 1) {
      const i = y * w + x;
      const was = held[i];
      if (was !== 0 && dark(x, y) === 1 && dark(x - 1, y) + dark(x + 1, y) + dark(x, y - 1) + dark(x, y + 1) >= 2) continue;
      pixels[i] = was === 0 ? sky[i] : brighter(was, sky[i]);
    }
    return undefined;
  };
  void own;
  void S;
  return { e, frame: (f) => {
    now = f;
    clock.now = e.moment(N, f);
    step(2, 0);
    const pixels = new Uint32Array(CW * CH);
    O.omegaEngine.render(state, values, pixels, palette, env);
    for (let i = 0; i < pixels.length; i += 1) if (pixels[i] === 0) pixels[i] = ground;
    return pixels;
  } };
}
module.exports = { close };
