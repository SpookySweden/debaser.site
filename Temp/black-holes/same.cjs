// The kernel against the plain way: the live map drawn by both, cell for cell, near by and from afar, alone, two near each other, and as they become one. node Temp/black-holes/same.cjs <universe> <minute of a meeting>
'use strict';
const { page, pairAt, w, h } = require('./kit.cjs');
const [N, AT] = process.argv.slice(2).map(Number);
const fasts = [];
const pages = [true, false].map((fast) => { const p = page(true, N, AT - 3.1); const { FAST } = p.own.lib('cyclical/one-hole-fast.ts'); FAST.on = fast; p.own.lib('cyclical/one-hole-bend.ts').FAST_BEND.on = fast; fasts.push(FAST); return p; });
const { cycle } = pages[0].state.cosmos;
const u = pages[0].map.bodiesOf(cycle).unions.reduce((a, b) => (Math.abs(a.at - AT / 60) < Math.abs(b.at - AT / 60) ? a : b));
const spent = [0, 0];
let bad = 0;
for (const [s, z] of [[-25, 1 / 3], [-25, 5.5], [-12, 9], [-3, 5.5], [2, 5.5], [4, 2.2], [5.5, 5.5], [7.5, 5.5], [9, 12], [14, 5.5], [14, 1]]) {
  const f = u.at + s / 600;
  const at = pairAt(pages[0].map, cycle, u, f);
  const px = pages.map((p, n) => { p.go((f - 1 / 18000) * 60, { x: at.x, y: at.y, z }); const t = process.hrtime.bigint(); for (let k = 0; k < 6; k += 1) p.go((f + k / 18000) * 60, { x: at.x, y: at.y, z: z * 1.002 ** k }); spent[n] += Number(process.hrtime.bigint() - t) / 1e6; return p.px; });
  let other = 0;
  for (let i = 0; i < w * h; i += 1) if (px[0][i] !== px[1][i]) other += 1;
  bad += other;
  console.log(`FLOWS same ${N} ${s} s, zoom ${z.toFixed(1)}: ${other} cells are another, by the kernel ${fasts[0].last} dots so far`);
}
console.log(`FLOWS same: ${bad} cells are another; six pictures each, by the kernel ${spent[0].toFixed(0)} ms, the plain way ${spent[1].toFixed(0)}`);
