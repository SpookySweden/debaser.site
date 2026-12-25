/*
 * THE FIRST LANDING, its cost: today's holes against the new ones, with today's ending (`MASS.on` off). The two by turns in blocks of 70 pictures in one process (picture by picture they would push each other out of the processor's cache, which no browser
 * does); a cycle of 10 minutes, DETAIL HIGH, universe 456. Milliseconds a picture, step and drawing: the middle one and the 95th in 100. No helper thread has a part in it: in this state none is asked (`Temp/check-omega-holes-first.cjs`, NO HELPER).
 *   node Temp/one-hole/cost-holes.cjs                      all of it (about six minutes, and nothing else may run)
 *   node Temp/one-hole/cost-holes.cjs --size 600x323 --at rest|near|44|47|49
 */
'use strict';
const { engine, random } = require('../THE-VIEW/load.cjs');
const opt = (name, or) => (process.argv.includes(`--${name}`) ? process.argv[process.argv.indexOf(`--${name}`) + 1] : or);
const SIZES = opt('size', '384x216,480x258,600x323').split(',').map((v) => v.split('x').map(Number));
const LOOKS = { rest: ['the live map at rest, 33:00', 33], near: ['near a hole, 32:00', 32, { x: 0.359, y: 0.166, z: 5 }], 44: ["today's ending, 44:00", 44], 47: ["today's ending, 47:00", 47], 49: ["today's ending, 49:00", 49] };
const [BLOCKS, LONG, SETTLE] = [6, 70, 10];
const q = (list, p) => [...list].sort((a, b) => a - b)[Math.floor(list.length * p)].toFixed(1);
console.log("| Window | What | Today's holes | The new ones |\n|---|---|---|---|");
for (const [w, h] of SIZES) for (const at of opt('at', 'rest,near,44,47,49').split(',')) {
  const [name, m, view] = LOOKS[at];
  const sides = [false, true].map((on) => {
    const e = engine();
    const law = e.lib('cyclical/drawing-in.ts');
    [law.DRAWN.from, law.MASS.on] = [0, false];
    e.lib('cyclical/one-hole.ts').ONE_HOLE.on = on;
    const env = { w, h, pointer: null, solids: [], random: random(7), ground: e.lib('theme.ts').themeGround('signal', true) };
    const values = e.values({ minutes: 10 });
    const px = new Uint32Array(w * h);
    e.clock.now = e.moment(456, m / 60, 10);
    const state = e.V.surveyEngine.init(env, values);
    if (view !== undefined) { const { root } = state.cosmos; root.cam = { ...view, lift: 0 }; root.camTo = { ...root.cam }; root.roamed = true; }
    return { took: [], go: () => { e.clock.now += 1000 / 60; const t = performance.now(); e.V.surveyEngine.step(state, values, env); px.fill(0); e.V.surveyEngine.render(state, values, px, e.palette, env); return performance.now() - t; } };
  });
  // (The first block warms each up; in every other the first few pictures are its cache coming back.)
  for (let b = 0; b < BLOCKS; b += 1) for (const side of b % 2 === 0 ? sides : [...sides].reverse()) for (let k = 0; k < LONG; k += 1) { const ms = side.go(); if (b > 0 && k >= SETTLE) side.took.push(ms); }
  console.log(`| ${w} x ${h} | ${name} | ${sides.map(({ took }) => `${q(took, 0.5)} / ${q(took, 0.95)}`).join(' | ')} |`);
}
