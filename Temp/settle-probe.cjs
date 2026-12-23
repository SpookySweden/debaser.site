// The gulf, paused, with nothing drawn on the way there and nothing before the pause (as the law comes to it): when does the picture stand?
const X = require('./SPLIT-OMEGA/same-sky.cjs');
const path = require('node:path');
const L = X.loader(path.join(__dirname, '..'));
const C = L.of('cyclical/cycle.ts'), S = L.of('cyclical/sim.ts'), O = L.of('cyclical/dive.ts'), G = L.of('cyclical/galaxies.ts'), SF = L.of('starfieldplus/sim.ts');
const LEN = 600_000, T0 = C.CYCLE_EPOCH + (2552 + 0.3) * LEN;
let t = T0;
const p = X.omega(L, { minutes: 10, detail: 'high' }, { into: false, wide: true });
S.CYCLICAL_CLOCK.now = () => t;
const step = (n) => { for (let k = 0; k < n; k += 1) { t += 1000 / 60; p.skip(1); } };
const draw = () => { t += 1000 / 60; p.run(1, 99); };
step(30); draw();
const cosmos = () => p.state.cosmos;
const was = { ...p.v };
const calm = { twinkle: 0, drift: 0, dust: 0, moments: 0, music: 0, crowd: 0, spin: -50 / 3 };
for (const dot of [7115, 7116, 7300, 9401]) {
  Object.assign(p.v, was);
  for (let k = 0; k < 900 && p.state.rung !== 'cosmos'; k += 1) { if (k % 3 === 0) p.act('wheel-out'); step(1); }
  t = T0; step(3);
  const m = cosmos().cycle.matter;
  if (cosmos().rails.matterIn[dot] === 1) { console.log('PROBE', dot, 'gone'); continue; }
  const kind = G.specOfDot(cosmos().cycle, m, dot, G.galaxySeed(cosmos().u, cosmos().n, m, dot)).kind;
  S.centreOnDot(cosmos(), dot, S.ZOOM.most);
  p.act('wheel-in');
  for (let k = 0; k < 400 && p.state.rung !== 'galaxy'; k += 1) step(1);
  step(120);
  const g = p.state.galaxy;
  const most = SF.zoomMost(g, g.visit, O.galaxyValues(p.state, p.v));
  // (Drawn at the far end first, as the law measures there before it comes here.)
  g.visit.zoom = g.visit.shown = most * 0.999; step(90); for (let k = 0; k < 40; k += 1) draw();
  g.visit.zoom = g.visit.shown = Math.exp(Math.log(8) + (Math.log(most * 0.999) - Math.log(8)) * 0.2);
  step(90);
  Object.assign(p.v, calm);
  const clock = { own: true, anchorReal: t, anchorSim: t, speed: 1, paused: true, watch: null, glide: null, pace: 3600, world: 0, length: LEN };
  p.act('sandbox ' + JSON.stringify({ on: true, clock, tool: 'look' }));
  step(90);
  const shots = [];
  for (let k = 0; k < 400; k += 1) { draw(); if (k % 10 === 9) shots.push(p.pixels.slice()); }
  const off = (a, b) => { let n = 0; for (let i = 0; i < a.length; i += 1) if (a[i] !== b[i]) n += 1; return ((100 * n) / a.length).toFixed(3); };
  const last = shots.at(-1);
  console.log('PROBE', dot, kind, 'each 10th picture against the 400th, in %:', shots.map((s) => off(s, last)).join(' '));
  p.act('sandbox ' + JSON.stringify({ on: false, clock: { ...clock, own: false, paused: false }, tool: 'look' }));
  step(5);
}
