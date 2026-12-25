/*
 * THE MAP GATHERS GENTLY: OMEGA drawn by the site's own engine (no browser), the map as today and gathering gently, on a near-black
 * ground. The cells are the page's own at GRID 4 on a 1920 by 1080 screen.
 *   node Temp/gentle-map/sides.cjs <folder> [--cycles 420,460] [--at 5,15,27,40,47] [--shares 0,1] [--views whole,rest] [--pair]
 * One picture each, at full size; --pair: today beside new in one picture too.
 */
'use strict';
const path = require('node:path');
const { engine, png, random } = require('../THE-VIEW/load.cjs');
const [w, h] = [480, 270];

/** One side: `at(f)` draws the picture at share `f` of cycle `n`, going on from the one before. `share` as `bench.cjs` has it: 0 today, 1 the switch's own. */
function side({ n, share, minutes = 60, view = 'whole', from = 0, ground = 'signal', keepAs = null }) {
  const e = engine();
  const R = e.lib('cyclical/rails.ts');
  e.lib('cyclical/drawing-in.ts').DRAWN.from = 0;
  Object.assign(R.GENTLE, { on: share > 0, from: 0, ...(share === 1 ? {} : { share: share || 0.2, far: 0 }), ...JSON.parse(process.env.GENTLE ?? '{}') });
  if (keepAs !== null) e.lib('cyclical/great.ts').GREAT.thinGentle = keepAs;
  const GROUND = e.lib('theme.ts').themeGround(ground, true);
  const V = e.V.surveyEngine;
  const values = e.values({ minutes });
  const env = { w, h, pointer: null, solids: [{ x0: 0, x1: w, y0: 0, y1: 9 }, { x0: 0, x1: w, y0: h - 11, y1: h }], random: random(7), ground: GROUND };
  e.clock.now = e.moment(n, from, minutes) - 4000;
  const state = V.init(env, values);
  const px = new Uint32Array(w * h);
  const steps = (k, ms) => { for (let j = 0; j < k; j += 1) { e.clock.now += ms; V.step(state, values, env); } };
  if (view === 'whole') { V.action(state, 'survey', values, env); steps(120, 1000 / 60); }
  return {
    e, R, state, px, GROUND,
    /** `lead`: pictures drawn before it, so that what is made over many pictures is there. */
    at(f, lead = 0) {
      const to = e.moment(n, f, minutes);
      for (let k = lead; k >= 0; k -= 1) {
        steps(2, (to - k * 33 - e.clock.now) / 2);
        px.fill(0);
        V.render(state, values, px, e.palette, env);
      }
      return px;
    },
  };
}
/** Two pictures side by side, a grey line between. */
function pair(a, b, gap = 4) {
  const out = new Uint32Array((2 * w + gap) * h).fill(0xff5a5a5a);
  for (let y = 0; y < h; y += 1) { out.set(a.subarray(y * w, y * w + w), y * (2 * w + gap)); out.set(b.subarray(y * w, y * w + w), y * (2 * w + gap) + w + gap); }
  return [out, 2 * w + gap, h];
}
module.exports = { side, pair, w, h };

if (require.main === module) {
  const arg = (name, or) => (process.argv.includes(name) ? process.argv[process.argv.indexOf(name) + 1] : or);
  const folder = process.argv[2];
  const shares = arg('--shares', '0,1').split(',').map(Number);
  for (const n of arg('--cycles', '420,460').split(',').map(Number)) for (const view of arg('--views', 'whole,rest').split(',')) for (const m of arg('--at', '5,15,27,40,47').split(',').map(Number)) {
    const both = shares.map((share) => {
      const s = side({ n, share, view, from: m / 60 });
      const px = s.at(m / 60, 60).slice();
      for (let i = 0; i < px.length; i += 1) if (px[i] === 0) px[i] = s.GROUND;
      png(path.join(folder, `${n}-${view}-${String(m).padStart(2, '0')}-${share === 0 ? 'today' : `new${share === 1 ? '' : `-${share}`}`}.png`), px, w, h, 4, s.GROUND);
      return px;
    });
    if (process.argv.includes('--pair')) { const [px, pw, ph] = pair(both[0], both[1]); png(path.join(folder, `pair-${n}-${view}-${String(m).padStart(2, '0')}.png`), px, pw, ph, 2); }
  }
}
