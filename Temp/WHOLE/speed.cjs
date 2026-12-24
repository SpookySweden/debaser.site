/* What the whole view would cost, in plain node, a part at a time (middle of several): node Temp/WHOLE/speed.cjs */
'use strict';
const B = require('./fabric.cjs');
const n = 456, cycle = B.R.makeCycle(0, n), g = 0.2 * (0.4 + 0.6 * B.C.growthAt(27 / 60));
const mid = (k, f) => { const t = []; for (let i = 0; i < k; i += 1) { const a = performance.now(); f(); t.push(performance.now() - a); } return t.sort((a, b) => a - b)[k >> 1].toFixed(0); };
for (const NX of [512, 768, 1024]) {
  if (NX === 768) continue;
  let fine = null; const hairs = { only: true, more: 1.8, from: 25 };
  for (const steps of [8, 16]) console.log(`${NX} x ${NX / 2} dots: the finest ripples gather, ${steps} steps, once a cycle: ${mid(3, () => B.gather(cycle, { NX, steps, when: [0.18], hairs, stick: 4 }, (_, d) => { fine = { NX, NY: d.NY, x: d.x, y: d.y }; }))} ms`);
  let dots = null; console.log(`   every dot's place at one moment, by formula: ${mid(7, () => { dots = B.onTheMap(cycle, fine, g); })} ms`);
  const what = B.carried(cycle, 27 / 60, NX, NX / 2);
  for (const w of [432, 600]) console.log(`   the sheet laid on ${w} x ${w / 2} cells: ${mid(7, () => B.lay(dots, what, w, w / 2))} ms`);
}
