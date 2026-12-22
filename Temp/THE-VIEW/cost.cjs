/*
 * What WHOLE costs a frame against the furthest zoom without it: both timed in turns on the same machine, and the way out and back.
 *   node Temp/THE-VIEW/cost.cjs [--w 384 --h 216]     (1920 by 1080 at 5 dots)
 */
'use strict';
const { engine, random } = require('./load.cjs');
const opt = (name, fallback) => (process.argv.includes(`--${name}`) ? Number(process.argv[process.argv.indexOf(`--${name}`) + 1]) : fallback);
const [w, h] = [opt('w', 384), opt('h', 216)];
const e = engine();
const { S, V, clock, palette, spreadAt } = e;
const values = e.values({ detail: 'high', minutes: 60 });
const ms = () => Number(process.hrtime.bigint()) / 1e6;
const median = (a, share = 0.5) => a.slice().sort((x, y) => x - y)[Math.min(a.length - 1, Math.floor(a.length * share))];
const make = (f) => {
  clock.now = e.moment(40, f, 60);
  const env = { w, h, pointer: null, solids: [], random: random(3), ground: 0 };
  const state = V.surveyEngine.init(env, values);
  const px = new Uint32Array(w * h);
  const one = () => {
    clock.now += 1000 / 60;
    const from = ms();
    V.surveyEngine.step(state, values, env);
    V.surveyEngine.render(state, values, px, palette, env);
    return ms() - from;
  };
  return { state, env, one, act: (name) => V.surveyEngine.action(state, name, values, env) };
};
for (const f of [0.03, 0.3, 0.6]) {
  const plain = make(f);
  const root = plain.state.cosmos.root;
  root.cam = { ...S.HOME_CAM, z: 1 / spreadAt(plain.state.cosmos.rails.f) };
  root.camTo = { ...root.cam };
  const whole = make(f);
  whole.act('survey');
  for (let k = 0; k < 160; k += 1) [plain, whole].forEach((each) => each.one());
  const [a, b] = [[], []];
  for (let k = 0; k < 240; k += 1) {
    a.push(plain.one());
    b.push(whole.one());
  }
  // There and back from the web zoomed in, by WHOLE and by the wheel.
  const [way, wheel] = [[], []];
  const [near, rolled] = [make(f), make(f)];
  for (const each of [near, rolled]) {
    Object.assign(each.state.cosmos.root, { roamed: true, cam: { x: 0.7, y: 0.3, z: 12, lift: 0 }, camTo: { x: 0.7, y: 0.3, z: 12, lift: 0 } });
    for (let k = 0; k < 60; k += 1) each.one();
  }
  for (let k = 0; k < 4; k += 1) {
    near.act('survey');
    for (let n = 0; n < 80; n += 1) {
      // (No farther out than the furthest zoom, or the last roll would be WHOLE.)
      if (n < 64 && n % 5 === 0) rolled.act(k % 2 === 0 ? (rolled.state.cosmos.root.camTo.z * spreadAt(f) > 1.3 ? 'wheel-out' : 'none') : 'zoom-in');
      way.push(near.one());
      wheel.push(rolled.one());
    }
  }
  console.log(`share ${f}, ${w} by ${h}: furthest zoom ${median(a).toFixed(2)} ms (95th ${median(a, 0.95).toFixed(2)}); WHOLE ${median(b).toFixed(2)} (95th ${median(b, 0.95).toFixed(2)}); there and back ${median(way).toFixed(2)} (95th ${median(way, 0.95).toFixed(2)}, most ${Math.max(...way).toFixed(1)}); by the wheel ${median(wheel).toFixed(2)} (95th ${median(wheel, 0.95).toFixed(2)}, most ${Math.max(...wheel).toFixed(1)})`);
}
