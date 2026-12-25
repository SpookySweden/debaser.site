/*
 * NO BARS 2: is the seam to be seen? WHOLE's chart drawn as it stands and again slid by half the universe (its seam then lies across the middle), and the two laid
 * on each other. A line of cells near the old seam that differ, far more than elsewhere, is something that knows where the universe loops.
 *   node Temp/NO-BARS-2/seam.cjs [--at 0.001,0.5] [--layer heat]
 */
'use strict';
const { engine, random } = require('../THE-VIEW/load.cjs');
const opt = (name, or) => (process.argv.includes(`--${name}`) ? process.argv[process.argv.indexOf(`--${name}`) + 1] : or);
const e = engine();
const { V, clock, palette } = e;
const [w, h] = [400, 216];
const values = { ...e.values({ minutes: 60 }), ...(opt('layer', '') ? { layer: opt('layer') } : {}) };
for (const f of opt('at', '0.001,0.003,0.006,0.012,0.02,0.03,0.05,0.07,0.1,0.15,0.3,0.5,0.65,0.78,0.86').split(',').map(Number)) {
  clock.now = e.moment(460, f, 60) - 1700;
  const env = { w, h, pointer: null, solids: [], random: random(7), ground: 0 };
  const state = V.surveyEngine.init(env, values);
  const px = new Uint32Array(w * h);
  const draw = () => { px.fill(0); V.surveyEngine.render(state, values, px, palette, env); return px.slice(); };
  const run = (n) => { for (let k = 0; k < n; k += 1) { clock.now += 1000 / 60; V.surveyEngine.step(state, values, env); draw(); } };
  V.surveyEngine.step(state, values, env);
  V.surveyEngine.action(state, 'survey', values, env);
  run(90);
  const { y0, bw, bh } = V.fitBox(w, h);
  const own = state.cosmos.root;
  const plain = draw();
  const tell = (dx, dy, name, at) => {
    const was = [own.cam, own.camTo];
    own.cam = own.camTo = { ...own.cam, x: (own.cam.x + dx) % 1, y: (own.cam.y + dy) % 0.5 };
    const slid = draw();
    [own.cam, own.camTo] = was;
    const off = new Float64Array(at.size);
    for (let y = 0; y < bh; y += 1) for (let x = 0; x < bw; x += 1) {
      const there = slid[(((y - Math.round(dy * bw) + bh) % bh) + y0) * w + ((x - Math.round(dx * bw) + bw) % bw)];
      if (plain[(y + y0) * w + x] !== there) off[at.of(x, y)] += 1;
    }
    const mean = off.reduce((a, b) => a + b, 0) / at.size;
    const near = Math.max(...Array.from({ length: 16 }, (_, k) => off[k < 8 ? k : at.size - 16 + k]));
    return `${name}: ${mean.toFixed(1)} a line, worst at the seam ${near}`;
  };
  console.log(`f ${f}:`, tell(0, 0.25, 'top and foot', { size: bh, of: (_, y) => y }), '|', tell(0.5, 0, 'sides', { size: bw, of: (x) => x }));
}
