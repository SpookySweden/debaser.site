/*
 * ONE HOLE, its cost: skies of one process: what is LIVE (both switches off), for the ending the one drawn out without one hole, and with it; a picture of each in turns (so whatever slows the machine slows all), a cycle of 10
 * minutes, DETAIL HIGH. Milliseconds a picture, step and drawing: the middle one and the 95th in 100. Nothing else may run meanwhile.
 *   node Temp/one-hole/cost.cjs [--pictures 120] [--warm 40] [--size 1..3] [--moment 0..4]
 */
'use strict';
const { engine, random } = require('../THE-VIEW/load.cjs');
const opt = (name, or) => Number(process.argv.includes(`--${name}`) ? process.argv[process.argv.indexOf(`--${name}`) + 1] : or);
const [PICTURES, WARM] = [opt('pictures', 120), opt('warm', 40)];
const MOMENTS = [['the map, resting, 33:00', false, 33, null], ['the map, nearer, 33:00', false, 33, { x: 0.359, y: 0.166, z: 5 }], ['the ending, whole, 46:00', true, 46, 'whole'], ['the ending, whole, 47:48', true, 47.8, 'whole'], ['the ending, whole, 50:12', true, 50.2, 'whole']];
const ONLY = opt('moment', -1);
for (const [w, h] of (opt("size", 0) > 0 ? [[[384, 216], [480, 258], [600, 323]][opt("size", 0) - 1]] : [[384, 216], [480, 258], [600, 323]])) for (const [name, mass, m, view] of ONLY < 0 ? MOMENTS : [MOMENTS[ONLY]]) {
  const sides = (mass ? [[false, false], [true, false], [true, true]] : [[false, false], [false, true]]).map(([drawn, on]) => {
    const e = engine();
    const law = e.lib('cyclical/drawing-in.ts');
    law.DRAWN.from = 0;
    law.MASS.on = drawn;
    e.lib('cyclical/one-hole.ts').ONE_HOLE.on = on;
    const env = { w, h, pointer: null, solids: [], random: random(7), ground: e.lib('theme.ts').themeGround('signal', true) };
    const values = e.values({ minutes: 10 });
    e.clock.now = e.moment(456, m / 60, 10);
    const state = e.V.surveyEngine.init(env, values);
    if (view === 'whole') e.V.surveyEngine.action(state, 'survey', values, { ...env, still: true });
    else if (view !== null) { const { root } = state.cosmos; root.cam = { ...view, lift: 0 }; root.camTo = { ...root.cam }; root.roamed = true; }
    const px = new Uint32Array(w * h);
    return { took: [], go: () => { e.clock.now += 1000 / 60; const t = performance.now(); e.V.surveyEngine.step(state, values, env); px.fill(0); e.V.surveyEngine.render(state, values, px, e.palette, env); return performance.now() - t; } };
  });
  for (let k = 0; k < WARM + PICTURES; k += 1) for (const side of k % 2 === 0 ? sides : [...sides].reverse()) { const ms = side.go(); if (k >= WARM) side.took.push(ms); }
  const said = sides.map(({ took }) => { took.sort((a, b) => a - b); return [0.5, 0.95].map((q) => took[Math.floor(q * took.length)].toFixed(1)); });
  console.log(`| ${w} x ${h} | ${name} | ${said[0].join(' / ')} | ${mass ? said[1].join(' / ') : 'the same'} | ${said[said.length - 1].join(' / ')} |`);
}
