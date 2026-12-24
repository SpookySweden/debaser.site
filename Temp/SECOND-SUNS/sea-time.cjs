/*
 * SECOND SUNS 5: what a picture of the open sea costs at 600 x 323 (Luke's laptop's), the sea most of it: by dusk and by day, moving and at rest, against 163c7a95. In turns, so a busy machine slows both.
 *   node Temp/SECOND-SUNS/sea-time.cjs [rounds, 2] [new: only that]        (alone on the machine; ms a picture, the middle one of each run's)
 */
'use strict';
const { load, fly, worldOf } = require('../terrain-readable/lib.cjs');
const both = [...(process.argv[3] === 'new' ? [] : [['old', load({ rev: '163c7a95' })]]), ['new', load()]];
const L = both.at(-1)[1];
const w = worldOf(L, 'ocean', 0).w;
const pts = L.T.fibonacci(3000);
let over = null;
for (let n = 0; n < 3000 && over === null; n += 1) {
  const g = [pts[n * 3], pts[n * 3 + 1], pts[n * 3 + 2]];
  if (Math.abs(g[1]) > 0.5) continue;
  const l = Math.hypot(g[0], g[2]);
  const t = [g[2] / l, 0, -g[0] / l];
  if ([0, 0.03, 0.06, 0.1, 0.15].every((d) => { const q = g.map((v, i) => v + t[i] * d); const m = Math.hypot(...q); return L.T.sample(w, ...q.map((v) => v / m), 0.01, false) < -0.09; })) over = { g, t };
}
const mid = (v) => v.sort((a, b) => a - b)[v.length >> 1];
const all = {};
for (let round = 0; round < Number(process.argv[2] ?? 2); round += 1) for (const [name, from] of round % 2 === 0 ? both : [...both].reverse()) for (const [hour, high] of [['dusk', -0.03], ['day', 0.5]]) for (const path of ['drag', 'still']) {
  from.T.SKYCOVER.depth = 0.85;
  let was = 0;
  const took = [];
  fly(from, { kind: 'ocean', path, pace: 0.3, away: 1.006, frames: 60, W: 600, H: 323, clouds: false, over, suns: (n, q) => { was = performance.now(); return { first: q.g.map((v, i) => v * high + q.t[i] * Math.sqrt(1 - high * high)), second: { x: q.g[0] * 0.02 + q.t[0], y: q.g[1] * 0.02 + q.t[1], z: q.g[2] * 0.02 + q.t[2], lit1: 1, lit2: hour === 'dusk' ? 0.6 : 0, ink: 0xff3c78ff } }; } }, (f) => { if (f.n > 15) took.push(performance.now() - was); });
  (all[`${hour}, ${path === 'drag' ? 'moving' : 'at rest'}`] ??= { old: [], new: [] })[name].push(mid(took));
}
for (const [k, v] of Object.entries(all)) console.log(`${k}: old ${Math.min(...v.old).toFixed(1)} ms, new ${Math.min(...v.new).toFixed(1)} ms (runs ${v.old.map((x) => x.toFixed(1)).join(' ')} | ${v.new.map((x) => x.toFixed(1)).join(' ')})`);
