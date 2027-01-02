/* THE CROSSING in plain node: OMEGA with `through-journey.ts`, its clock in hand and read as the page's is (pinned where the tab is). */
'use strict';
const { engine, png, random } = require('../THE-VIEW/load.cjs');
/** (One engine for all the tabs of a run: to make it takes longer than all they do.) */
let kept = null;
function crossing({ line = 1, n = 674, f = 0.4, w = 600, h = 323, minutes = 10, planted = null, still = false, black = true } = {}) {
  const e = (kept ??= engine(planted)), lib = (name) => e.lib(`cyclical/${name}.ts`);
  const [T, J, B, I, D, Wh] = ['through-switch', 'through-journey', 'ball', 'opening-inside', 'whole-door', 'survey'].map(lib);
  // (As the files have it when nobody has touched it.)
  const fresh = (e.fresh ??= { ...B.BALL });
  Object.assign(e.S.CYCLICAL_CLOCK, { now: () => e.C.universeMs(e.clock.now), real: () => e.clock.now });
  Object.assign(B.BALL, { by: fresh.by, look: fresh.look });
  const values = e.values({ minutes }), env = { w, h, pointer: null, solids: [], random: random(7), ground: 0xff2e1a1e, still };
  // (Everybody's moment: `f` of universe `n`; the tab's own is pinned to the start of that universe.)
  e.clock.now = e.moment(n, f, minutes);
  e.C.PINNED.by = line === 0 ? null : { at: n, from: e.clock.now, minutes };
  Object.assign(T.THROUGH, { line, black: line !== 0 && black });
  const E = J.throughEngine, state = E.init(env, values), pixels = new Uint32Array(w * h);
  const run = {
    e, T, J, B, I, D, Wh, E, state, values, env, w, h, n, minutes,
    step(count = 1, dt = 1000 / 60) { for (let k = 0; k < count; k += 1) { e.clock.now += dt; E.step(state, values, env); } },
    draw() { pixels.fill(0); E.render(state, values, pixels, e.palette, env); for (let i = 0; i < pixels.length; i += 1) if (pixels[i] === 0) pixels[i] = env.ground; return pixels.slice(); },
    act(name) { E.action(state, name, values, env); },
    way: () => J.wayOf(state),
    hour: () => e.C.cycleAt(e.S.CYCLICAL_CLOCK.now(), minutes),
    /** So many rolls, one every `gap` steps, a picture every other step. */
    roll(name, times, gap = 6) { for (let k = 0; k < times; k += 1) { run.act(name); for (let j = 0; j < gap; j += 1) { run.step(1); if (j % 2 === 0) run.draw(); } } },
    rest(count) { for (let k = 0; k < count; k += 1) { run.step(1); if (k % 3 === 0) run.draw(); } return run.draw(); },
  };
  return run;
}
module.exports = { crossing, png, random };
