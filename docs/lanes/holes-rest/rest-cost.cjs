/* eslint-disable */
// The map at rest, the holes on beside off: what each function takes of a picture (its own time), by the engine's profiler; and the pictures by turns.
'use strict';
const { engine, random } = require('./THE-VIEW/load.cjs'), { performance } = require('node:perf_hooks'), { Session } = require('node:inspector/promises');
const N = 456, M = Number(process.argv[2] ?? 30), W = 480, H = 258;
function page(on) {
  const own = engine(); own.lib('cyclical/drawing-in.ts').MASS.on = false; own.lib('cyclical/one-hole.ts').ONE_HOLE.on = on; const map = own.lib('cyclical/one-hole-map.ts');
  const env = { w: W, h: H, pointer: null, solids: [], random: random(7), ground: own.lib('theme.ts').themeGround('signal', true) }, values = own.values({ minutes: 10 }), px = new Uint32Array(W * H); let k = 0;
  own.clock.now = own.moment(N, M / 60, 10); const state = own.V.surveyEngine.init(env, values); const { root } = state.cosmos;
  const go = () => { root.cam = { x: 0.5, y: 0.25, z: 1 / 3, lift: 0 }; root.camTo = { ...root.cam }; root.roamed = true; own.clock.now = own.moment(N, (M + k / 600) / 60, 10); k += 1; const t = performance.now(); own.V.surveyEngine.step(state, values, env); px.fill(0); own.V.surveyEngine.render(state, values, px, own.palette, env); return performance.now() - t; };
  return { go, map };
}
(async () => {
  const pages = [page(false), page(true)], mid = (a, p) => [...a].sort((x, y) => x - y)[Math.floor(a.length * p)];
  for (let k = 0; k < 400; k += 1) for (const p of pages) p.go();
  const took = [[], []]; for (let k = 0; k < 600; k += 1) pages.forEach((p, i) => took[i].push(p.go()));
  console.log('REST minute', M, '| off', mid(took[0], .5).toFixed(2), '/', mid(took[0], .95).toFixed(2), '| on', mid(took[1], .5).toFixed(2), '/', mid(took[1], .95).toFixed(2), 'ms | holes', pages[1].map.LAST.shown.length, 'tiny', pages[1].map.LAST.shown.filter((s) => s.then !== undefined).length);
  const self = []; const s = new Session(); s.connect(); await s.post('Profiler.enable'); await s.post('Profiler.setSamplingInterval', { interval: 100 });
  for (const i of [0, 1, 0, 1]) { await s.post('Profiler.start'); for (let k = 0; k < 400; k += 1) pages[i].go(); const { profile } = await s.post('Profiler.stop'); const by = (self[i] ??= new Map()), node = new Map(profile.nodes.map((n) => [n.id, n])); profile.samples.forEach((id, q) => { const n = node.get(id).callFrame, name = (n.functionName || '(nameless)') + ':' + n.lineNumber; by.set(name, (by.get(name) ?? 0) + profile.timeDeltas[q] / 1000 / 800); }); }
  const names = new Set([...self[0].keys(), ...self[1].keys()]), rows = [...names].map((n) => [n, self[0].get(n) ?? 0, self[1].get(n) ?? 0]).map((r) => [...r, r[2] - r[1]]).sort((a, b) => b[3] - a[3]);
  console.log('SELF all: off', [...self[0].values()].reduce((a, b) => a + b, 0).toFixed(2), 'on', [...self[1].values()].reduce((a, b) => a + b, 0).toFixed(2));
  for (const r of [...rows.slice(0, 22), ...rows.slice(-10)]) console.log('SELF', r[0].padEnd(34), 'off', r[1].toFixed(3), 'on', r[2].toFixed(3), 'more', r[3].toFixed(3));
})();
