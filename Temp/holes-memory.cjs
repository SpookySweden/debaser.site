// What is held, the holes on beside off (a process each): at rest, after four minutes of rolling in to five holes and out, again at rest, and as the next universe begins (62:00 to 64:00). node --expose-gc Temp/holes-memory.cjs <on|off>
'use strict';
const { engine, random } = require('./THE-VIEW/load.cjs'), on = process.argv[2] === 'on', w = 600, h = 323, N = 456, own = engine(); own.lib('cyclical/drawing-in.ts').MASS.on = false; own.lib('cyclical/one-hole.ts').ONE_HOLE.on = on;
const env = { w, h, pointer: null, solids: [], random: random(7), ground: own.lib('theme.ts').themeGround('signal', true) }, values = own.values({ minutes: 10 }), px = new Uint32Array(w * h); own.clock.now = own.moment(N, 28 / 60, 10); const state = own.V.surveyEngine.init(env, values), { root, rails } = state.cosmos; root.roamed = true; let t = 0;
const go = (x, y, z) => { t += 1 / 60; root.cam = { x, y, z, lift: 0 }; root.camTo = { ...root.cam }; own.clock.now = own.moment(N, (28 + t * 0.1) / 60, 10); own.V.surveyEngine.step(state, values, env); px.fill(0); own.V.surveyEngine.render(state, values, px, own.palette, env); };
const order = [...rails.holeMass].map((m, i) => [m, i]).sort((a, b) => b[0] - a[0]).slice(0, 5).map(([, i]) => i);
const held = async (what) => { for (let k = 0; k < 3; k += 1) { global.gc(); await new Promise((r) => setTimeout(r, 10)); } const m = process.memoryUsage(); console.log(`HELD ${on ? 'on ' : 'off'} ${what}: number lists ${(m.arrayBuffers / 1e6).toFixed(1)} MB, objects ${(m.heapUsed / 1e6).toFixed(1)} MB`); };
(async () => {
  for (let k = 0; k < 300; k += 1) go(0.5, 0.25, 1 / 3); await held('at rest');
  // (Every fourth picture of the ride: as many sizes as in four minutes by the wheel.)
  for (let k = 0; k < 3000; k += 1) { const i = order[Math.floor(k / 120) % 5], u = (k % 120 < 60 ? k % 120 : 119 - (k % 120)) / 59 + (k % 7) * 0.001, z = (1 / 3) * 36 ** Math.min(1, u), by = Math.min(1, u * 2.2); go(0.5 + (rails.holeX[i] - 0.5) * by, 0.25 + (rails.holeY[i] - 0.25) * by, z); }
  await held('after rolling'); for (let k = 0; k < 120; k += 1) go(0.5, 0.25, 1 / 3); await held('at rest again');
  // (To the end of this universe a few pictures a minute, then every picture of the first ones of the next.)
  const later = (m) => { own.clock.now = own.moment(N, m / 60, 10); own.V.surveyEngine.step(state, values, env); px.fill(0); own.V.surveyEngine.render(state, values, px, own.palette, env); };
  for (let m = 28 + t * 0.1; m < 61.9; m += 0.1) later(m);
  for (const m of [62, 63, 64]) { for (let k = 0; k < 60; k += 1) later(m - 0.1 + k / 600); await held(`at ${m}:00`); }
})();
