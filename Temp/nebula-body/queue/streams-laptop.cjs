/*
 * THE STREAMS ON THE LIVE MAP (claude/stream-back), the time: the page's own engine, a whole step and picture each, the streams on and off (off is main, cell for cell) picture by picture in turn.
 *   node Temp/stream-time/laptop.cjs [--pictures 400]
 * The places are THINK DRAWING IN 2's: 60 minutes a cycle; cycle 456 minute 33.6, hole 23 (26 feeds beside it); cycle 458 minute 41.9, hole 24; the same at the size the map rests at.
 * Two views of the same sky, each with a state of its own; which of them has the streams changes half way, so that neither is the lucky one.
 */
'use strict';
const assert = require('node:assert/strict');
const T = require('../THE-VIEW/load.cjs');
const opt = (n, or) => (process.argv.includes(`--${n}`) ? process.argv[process.argv.indexOf(`--${n}`) + 1] : or);
const PICTURES = Number(opt('pictures', 400));
const now = () => Number(process.hrtime.bigint()) / 1e6;
const at = (l, q) => [...l].sort((a, b) => a - b)[Math.min(l.length - 1, Math.floor(l.length * q))];
const e = T.engine();
const { V, clock, palette } = e;
const SL = e.lib('cyclical/stream-look.ts');
let grains = 0;
const draw = SL.drawStreams;
SL.drawStreams = (...a) => { const n = draw(...a); grains += n; return n; };
const PLACES = [['minute 33, close, two feeding holes', 456, 0.56, 23, 3.2], ['minute 42, close, a feeding hole', 458, 0.699, 24, 3.2], ['minute 42, the map at rest', 458, 0.699, 24, 1]];
for (const [w, h, cell] of [[384, 216, 5], [600, 323, 4]]) for (const [name, n, f, hole, z] of PLACES) {
  const views = [0, 1].map(() => {
    const values = e.values({ detail: 'high', minutes: 60, cell, pointer: 'ignore' });
    const env = { w, h, pointer: null, solids: [], random: T.random(7), ground: 0 };
    let t = e.moment(n, f, 60);
    clock.now = t;
    const state = V.surveyEngine.init(env, values), px = new Uint32Array(w * h);
    const picture = (on) => {
      t += 1000 / 60;
      clock.now = t;
      px.fill(0);
      SL.STREAMS.on = on;
      const { root, rails } = state.cosmos;
      const cam = { x: rails.holeX[hole], y: rails.holeY[hole], z, lift: 0 };
      Object.assign(root, { cam, camTo: { ...cam } });
      grains = 0;
      const from = now();
      V.surveyEngine.step(state, values, env);
      V.surveyEngine.render(state, values, px, palette, env);
      return [now() - from, grains];
    };
    return { picture, px };
  });
  for (let k = 0; k < 90; k += 1) { views[0].picture(true); views[1].picture(false); }
  const took = { on: [], off: [] };
  let [dots, none] = [0, 0];
  for (let k = 0; k < PICTURES; k += 1) {
    const swap = k >= PICTURES / 2 ? 1 : 0;
    // (Just after the change of sides each draws a few unmeasured ones.)
    if (k === PICTURES / 2) for (let j = 0; j < 30; j += 1) { views[1].picture(true); views[0].picture(false); }
    for (const on of k % 2 ? [true, false] : [false, true]) {
      const [ms, g] = views[on ? swap : 1 - swap].picture(on);
      took[on ? 'on' : 'off'].push(ms);
      if (on) dots = Math.max(dots, g); else none = Math.max(none, g);
    }
  }
  assert.ok(dots > 50, `${name}: the streams are drawn (${dots})`);
  assert.equal(none, 0, `${name}: and none with the switch off`);
  const say = (l) => `${at(l, 0.5).toFixed(2)} / ${at(l, 0.95).toFixed(2)} / ${Math.max(...l).toFixed(1)}`;
  const more = (q) => (at(took.on, q) / at(took.off, q) - 1) * 100;
  console.log(`STREAMS ${w}x${h} | ${name} | ${dots} dots | main ${say(took.off)} | now ${say(took.on)} | ${more(0.5).toFixed(1)}% / ${more(0.95).toFixed(1)}% | ${(at(took.on, 0.5) - at(took.off, 0.5)).toFixed(2)} ms more`);
}
