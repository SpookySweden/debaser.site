/*
 * THE FIRST LANDING, its cost: today's holes against the new ones, with today's ending (`MASS.on` off). The ENGINE's time in plain node, not the page's: a cycle of 10 minutes, DETAIL HIGH, universe 456, 60 pictures a second.
 * Six pairs by turns (today's, the new, today's, the new ...), a hundred pictures at a time, each alone while it draws; every picture counts but those before the first is drawn. For each side: the middle, the 95th in 100, how many took over 35 ms, the worst.
 * No helper thread has a part in it: in this state none is asked (`Temp/check-omega-holes-first.cjs`, NO HELPER), so with and without them is the same.
 *   node Temp/one-hole/cost-holes.cjs [--size 384x216,480x258,600x323] [--at rest,near,44,47,49]      (all of it: about ten minutes, and nothing else may run)
 *   node --expose-gc Temp/one-hole/cost-holes.cjs --memory off|on                                     what the engine holds, minute by minute, over five at rest (60-minute cycle, 600 x 323, 30 pictures a second)
 */
'use strict';
const { engine, random } = require('../THE-VIEW/load.cjs');
const opt = (name, or) => (process.argv.includes(`--${name}`) ? process.argv[process.argv.indexOf(`--${name}`) + 1] : or);
const LOOKS = { rest: ['the live map at rest, 33:00', 33], near: ['near a hole, 32:00', 32, { x: 0.359, y: 0.166, z: 5 }], 44: ["today's ending, 44:00", 44], 47: ["today's ending, 47:00", 47], 49: ["today's ending, 49:00", 49] };
const [PAIRS, LONG, SLOW] = [6, 100, 35];
function sky(on, [w, h], m, view, minutes) {
  const e = engine();
  const law = e.lib('cyclical/drawing-in.ts');
  [law.DRAWN.from, law.MASS.on] = [0, false];
  e.lib('cyclical/one-hole.ts').ONE_HOLE.on = on;
  const env = { w, h, pointer: null, solids: [], random: random(7), ground: e.lib('theme.ts').themeGround('signal', true) };
  const values = e.values({ minutes });
  const px = new Uint32Array(w * h);
  e.clock.now = e.moment(456, m / 60, minutes);
  const state = e.V.surveyEngine.init(env, values);
  if (view !== undefined) { const { root } = state.cosmos; root.cam = { ...view, lift: 0 }; root.camTo = { ...root.cam }; root.roamed = true; }
  const go = (ms = 1000 / 60) => { e.clock.now += ms; const t = performance.now(); e.V.surveyEngine.step(state, values, env); px.fill(0); e.V.surveyEngine.render(state, values, px, e.palette, env); return performance.now() - t; };
  go();
  return { took: [], go };
}
if (opt('memory', null) !== null) {
  const on = opt('memory') === 'on';
  const { go } = sky(on, [600, 323], 31, undefined, 60);
  const holds = () => { global.gc(); global.gc(); const { heapUsed, arrayBuffers } = process.memoryUsage(); return ((heapUsed + arrayBuffers) / 1e6).toFixed(1); };
  const said = [holds()];
  for (let minute = 1; minute <= 5; minute += 1) { for (let k = 0; k < 1800; k += 1) go(1000 / 30); said.push(holds()); }
  console.log(`| ${on ? 'the new holes' : "today's"} | ${said.join(' | ')} |`);
  process.exit(0);
}
const at = (list, p) => [...list].sort((a, b) => a - b)[Math.floor(list.length * p)].toFixed(1);
console.log("| Window | What | Today's: middle / 95th | over 35 ms | worst | New: middle / 95th | over 35 ms | worst |\n|---|---|---|---|---|---|---|---|");
for (const size of opt('size', '384x216,480x258,600x323').split(',').map((v) => v.split('x').map(Number))) for (const what of opt('at', 'rest,near,44,47,49').split(',')) {
  const [name, m, view] = LOOKS[what];
  const sides = [false, true].map((on) => sky(on, size, m, view, 10));
  for (let pair = 0; pair < PAIRS; pair += 1) for (const side of sides) for (let k = 0; k < LONG; k += 1) side.took.push(side.go());
  console.log(`| ${size.join(' x ')} | ${name} | ${sides.map(({ took }) => `${at(took, 0.5)} / ${at(took, 0.95)} | ${took.filter((ms) => ms > SLOW).length} | ${Math.max(...took).toFixed(0)}`).join(' | ')} |`);
  if (process.argv.includes('--which')) sides.forEach(({ took }, n) => console.log(`   ${n ? 'new' : 'today'}: ${took.map((ms, k) => [ms, k]).filter(([ms]) => ms > SLOW).map(([ms, k]) => `picture ${k} ${ms.toFixed(0)} ms`).join(', ')}`));
}
