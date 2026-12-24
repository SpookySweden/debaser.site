/*
 * THE EVENING's cost, a clock round each stage of the ground's drawing (its switch off, and on): what the profiler's lines could only guess at.
 *   node Temp/SECOND-SUNS/stages.cjs [--place 0] [--size 384x216]     (alone on the machine; each stage's middle picture, ms)
 */
'use strict';
const path = require('node:path');
const { build, open, stand, PLACES, TMP } = require('./laptop.cjs');
const opt = (k, d) => { const i = process.argv.indexOf(`--${k}`); return i > 0 ? process.argv[i + 1] : d; };
const mid = (v, k = 0.5) => [...v].sort((a, b) => a - b)[Math.min(v.length - 1, Math.floor(v.length * k))];
const G = path.join('terrain', 'globe.js');
const T = globalThis.CLOCK = {}, now = performance.now.bind(performance);
globalThis.TIMED = (name, f) => { const own = (f.own ??= {}); return (own[name] ??= (...a) => { const t = now(); const r = f(...a); T[name] = (T[name] ?? 0) + now() - t; return r; }); };
const round = (name, code) => [G, code, `{ const t_ = performance.now(); ${code} CLOCK[${JSON.stringify(name)}] = (CLOCK[${JSON.stringify(name)}] ?? 0) + performance.now() - t_; }`];
const patches = [
  [G, 'blockRow(bj);\n', '{ const t_ = performance.now(); blockRow(bj); const d_ = performance.now() - t_; let g_ = 0; for (let b_ = 0; b_ < GW; b_ += 1) if (sBiome[bj * GW + b_] !== OFF || sBiome[(bj + 1) * GW + b_] !== OFF) g_ += 1; const k_ = g_ === 0 ? "blocks, rows all sky" : g_ === GW ? "blocks, rows all ground" : "blocks, rows of both"; CLOCK[k_] = (CLOCK[k_] ?? 0) + d_; CLOCK.rows_ = 0; }\n'], round('clouds and their shadows', 'cloudRow(bj);'), round('glowRow, all of it', 'glowRow(bj);'), round('glints', 'glintRow(bj);'),
  round('  its net', 'netRow(bj * GW, from, to + 1);'), round('  its net', 'netRow((bj + 1) * GW, from, to + 1);'),
  [G, '(0, sunair_1.litRows)(', 'TIMED("  its cells", sunair_1.litRows)('], [G, '(0, sunair_1.nearRows)(', 'TIMED("  the cells near a sun", sunair_1.nearRows)('], [G, '(0, sunair_1.fireRow)(', 'TIMED("  its clouds", sunair_1.fireRow)('],
  round('samples', 'sampleRow(gj);'),
  [G, 'if (HAZE_INK.length < GW)', 'CLOCK.h_ = performance.now(); if (HAZE_INK.length < GW)'], [G, 'const hazeAt = (s00, mu, part) => {', 'if (CLOCK.h_ > 0) { CLOCK["the haze\'s inks"] = (CLOCK["the haze\'s inks"] ?? 0) + performance.now() - CLOCK.h_; CLOCK.h_ = 0; }\n    const hazeAt = (s00, mu, part) => {'],
];
(async () => {
  const out = path.join(TMP, 'second-suns-out'), [W, H] = opt('size', '384x216').split('x').map(Number), p = PLACES[Number(opt('place', '0'))];
  await build(null, out);
  const all = [false, true].map((on) => { const M = open(out, patches); M.AIR.EVENING.on = on; return { on, s: stand(M, p, W, H, false), took: {}, whole: [] }; });
  for (const q of all) for (let n = 0; n < 60; n += 1) q.s.frame(n, true);
  for (let n = 0; n < 400; n += 1) for (const q of n % 2 ? [...all].reverse() : all) {
    for (const k of Object.keys(T)) T[k] = 0;
    q.whole.push(q.s.frame(n % 240, true, undefined, n)[1]);
    for (const k of Object.keys(T)) if (!k.endsWith('_')) (q.took[k] ??= []).push(T[k]);
  }
  const [off, on] = all;
  console.log(`STAGE ${p.name} ${W}x${H}: the whole ${mid(off.whole).toFixed(2)} off, ${mid(on.whole).toFixed(2)} on, ${(mid(on.whole) - mid(off.whole)).toFixed(2)} more`);
  for (const k of new Set([...Object.keys(off.took), ...Object.keys(on.took)])) { const [a, b] = [mid(off.took[k] ?? [0]), mid(on.took[k] ?? [0])]; console.log(`STAGE   ${k.padEnd(28)} ${a.toFixed(3)} off  ${b.toFixed(3)} on  ${(b - a).toFixed(3)} more`); }
})();
