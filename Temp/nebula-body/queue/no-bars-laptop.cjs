/*
 * NO BARS, the time: the W view (WHOLE) before (270d9c04b, whose map code is main's) and now, the same moment in turn, picture by picture, in one run.
 *   node Temp/no-bars-time/laptop.cjs [--pictures 120] [--same]     (--same: the old against itself: how steady this machine is)
 * One picture is the step and the drawing of the whole view, as the page does them. Plain node: a browser adds its own drawing.
 *   rest   the whole universe on the screen, nobody touching it
 *   drag   the same, held and pulled round in a slow circle
 *   roll   W pressed (out to the whole) and pressed again (back in), the first 40 pictures of each
 */
'use strict';
const assert = require('node:assert/strict');
const New = require('../THE-VIEW/load.cjs');
const Old = require('../no-bars-old/Temp/THE-VIEW/load.cjs');
const opt = (n, or) => (process.argv.includes(`--${n}`) ? process.argv[process.argv.indexOf(`--${n}`) + 1] : or);
const PICTURES = Number(opt('pictures', 120));
const same = process.argv.includes('--same');
const now = () => globalThis.performance.now();
const at = (list, q) => [...list].sort((a, b) => a - b)[Math.min(list.length - 1, Math.floor(list.length * q))];
const SIZES = [[384, 216, 'dot 5, 1920x1080'], [480, 258, 'dot 5, 2400x1290'], [600, 323, 'dot 4, 2400x1290']];
const HOURS = [[0.01, '0:36'], [0.15, '9:00'], [0.5, '30:00'], [0.78, '46:48']];

const eOld = Old.engine();
const eNew = same ? eOld : New.engine();

function sky(e, L, f, w, h) {
  const { V, clock, palette } = e;
  const values = e.values({ detail: 'high', minutes: 60, pointer: 'ignore' });
  // (Each view has a clock of its own, put in the engine's hand before it is used: with --same two views share an engine.)
  let t = e.moment(460, f, 60);
  clock.now = t;
  const env = { w, h, pointer: null, solids: [], random: L.random(7), ground: 0 };
  const state = V.surveyEngine.init(env, values);
  const px = new Uint32Array(w * h);
  const one = () => {
    t += 1000 / 60;
    clock.now = t;
    px.fill(0);
    const a = now();
    V.surveyEngine.step(state, values, env);
    const b = now();
    V.surveyEngine.render(state, values, px, palette, env);
    return [now() - a, now() - b];
  };
  const press = () => { clock.now = t; V.surveyEngine.action(state, 'survey', values, env); };
  return { V, state, env, px, one, press };
}
/** Both views, a picture each in turn, the one that goes first changing. */
function turns(two, n, each = () => {}) {
  const took = [[], []];
  for (let i = 0; i < n; i += 1) for (const k of i % 2 ? [1, 0] : [0, 1]) {
    each(two[k], i);
    took[k].push(two[k].one());
  }
  return took;
}
const all = [];
function say(name, took) {
  const whole = took.map((l) => l.map((x) => x[0]));
  const [o, n] = whole.map((l) => [at(l, 0.5), at(l, 0.95), Math.max(...l), l.filter((x) => x > 16.7).length]);
  const pct = (i) => (n[i] / o[i] - 1) * 100;
  const draw = took.map((l) => at(l.map((x) => x[1]), 0.5));
  const row = (r) => `${r[0].toFixed(1)} / ${r[1].toFixed(1)} / ${r[2].toFixed(0)} (${r[3]})`;
  console.log(`LINE ${name} | before ${row(o)} | now ${row(n)} | ${pct(0).toFixed(1)}% / ${pct(1).toFixed(1)}% | the drawing alone ${draw[0].toFixed(1)} -> ${draw[1].toFixed(1)}`);
  all.push({ name, o, n });
}

console.log(`NO BARS${same ? ' (the old against itself)' : ''}: ms a picture: middle / one in twenty / worst (how many over 16.7), ${PICTURES} pictures each`);
for (const [w, h, shape] of SIZES) for (const [f, hour] of HOURS) {
  const two = [sky(eOld, Old, f, w, h), sky(eNew, New, f, w, h)];
  turns(two, 6);
  for (const v of two) v.press();
  const out = turns(two, 40);
  turns(two, 80);
  for (const v of two) assert.ok(v.V.charted(v.state), `${w}x${h} at ${hour}: the whole universe is on the screen`);
  const name = `${w}x${h} (${shape}) ${hour}`;
  // (It says that it compares what it means to: the strips beside the map are lit before and dark now.)
  if (!same) {
    const { x0, y0 } = eNew.V.fitBox(w, h);
    const lit = two.map(({ px }) => { let c = 0; for (let y = 0; y < h; y += 1) for (let x = 0; x < w; x += 1) if ((x < x0 - 1 || y < y0 - 1) && px[y * w + x] !== 0) c += 1; return c; });
    console.log(`SEEN ${name}: strips of ${x0} and ${y0} cells; lit cells there: before ${lit[0]}, now ${lit[1]}`);
  }
  say(`rest ${name}`, turns(two, PICTURES));
  const was = two.map((v) => ({ ...v.state.cosmos.root.cam }));
  const r = h / 5;
  say(`drag ${name}`, turns(two, PICTURES, (v, i) => { v.env.pointer = { x: w / 2 + r * Math.cos(i / 20), y: h / 2 + r * Math.sin(i / 20), down: true }; }));
  for (const [k, v] of two.entries()) {
    const c = v.state.cosmos.root.cam;
    assert.ok(Math.hypot(c.x - was[k].x, c.y - was[k].y) > 1e-4, `${name}: the drag moved the map`);
    v.env.pointer = null;
  }
  turns(two, 60);
  for (const v of two) v.press();
  const back = turns(two, 40);
  say(`roll ${name}`, [0, 1].map((k) => [...out[k], ...back[k]]));
}
