/*
 * THE GENTLE MAP, the time (NEBULA BODY's, after no-bars-laptop.cjs): today's map and the gentle one picture by picture in turn, a whole step and picture each: W and the map as it rests, at rest and dragged.
 *   node Temp/gentle-time/laptop.cjs [--pictures 240] [--cycle 505] [--same]
 */
'use strict';
const assert = require('node:assert/strict');
const New = require('../THE-VIEW/load.cjs');
const Old = New;
const opt = (n, or) => (process.argv.includes(`--${n}`) ? process.argv[process.argv.indexOf(`--${n}`) + 1] : or);
const PICTURES = Number(opt('pictures', 240));
const same = process.argv.includes('--same');
const now = () => globalThis.performance.now();
const at = (list, q) => [...list].sort((a, b) => a - b)[Math.min(list.length - 1, Math.floor(list.length * q))];
const SIZES = [[384, 216, 'dot 5, 1920x1080'], [480, 258, 'dot 5, 2400x1290']];
const CYCLE = Number(opt('cycle', 505));
const HOURS = [[0.15, '9:00'], [0.45, '27:00'], [0.6, '36:00'], [0.75, '45:00']];

// (An engine each; the switch of the first is set before the second is made: `lib` always answers for the last one.)
const eOld = Old.engine();
Object.assign(eOld.lib('cyclical/rails.ts').GENTLE, { on: false, from: 0 });
const eNew = New.engine();
Object.assign(eNew.lib('cyclical/rails.ts').GENTLE, { on: !same, from: 0 });

function sky(e, L, f, w, h) {
  const { V, clock, palette } = e;
  const values = e.values({ detail: 'high', minutes: 60, pointer: 'ignore' });
  // (Each view has a clock of its own, put in the engine's hand before it is used: with --same two views share an engine.)
  let t = e.moment(CYCLE, f, 60);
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
const cells = (v) => { let c = 0; for (const p of v.px) if (p !== 0) c += 1; return c; };
for (const [w, h, shape] of SIZES) for (const [f, hour] of HOURS) for (const view of ['W', 'map']) {
  const two = [sky(eOld, Old, f, w, h), sky(eNew, New, f, w, h)];
  turns(two, 20);
  if (view === 'W') { for (const v of two) v.press(); turns(two, 100); for (const v of two) assert.ok(v.V.charted(v.state), 'the whole universe is on the screen'); } else turns(two, 80);
  let other = 0; for (let i = 0; i < w * h; i += 1) if (two[0].px[i] !== two[1].px[i]) other += 1;
  const name = `${view} ${w}x${h} (${shape}) ${hour}`;
  if (!same) { assert.ok(other > 200, `${name}: the two maps differ (${other} cells)`); console.log(`SEEN ${name}: lit cells ${cells(two[0])} -> ${cells(two[1])}, ${other} differ`); }
  say(`rest ${name}`, turns(two, PICTURES));
  const r = h / 5;
  say(`drag ${name}`, turns(two, PICTURES, (v, i) => { v.env.pointer = { x: w / 2 + r * Math.cos(i / 20), y: h / 2 + r * Math.sin(i / 20), down: true }; }));
}
