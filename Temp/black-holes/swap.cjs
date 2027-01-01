// Would one see it, if the resting map had today's holes and the new ones came with the first movement? The whole map at one moment, today's above, the new below; how many cells are another, and beside it how many change from one picture to the next in any case.
// node Temp/black-holes/swap.cjs <universe> <minute> <out folder>
'use strict';
const { mkdirSync } = require('node:fs');
const path = require('node:path');
const { page, png, w, h } = require('./kit.cjs');
const [N, M, out] = [Number(process.argv[2]), Number(process.argv[3]), process.argv[4]];
mkdirSync(out, { recursive: true });
const pages = [false, true].map((on) => page(on, N, M - 0.2));
const cam = { x: 0.5, y: 0.25, z: 1 / pages[0].own.spreadAt(M / 60) };
const apart = (a, b, near = () => true) => { let n = 0; for (let i = 0; i < w * h; i += 1) if (a[i] !== b[i] && near(i % w, Math.floor(i / w))) n += 1; return n; };
let was = [null, null];
const moves = [0, 0];
let pics = [];
for (let k = 0; k < 40; k += 1) {
  pics = pages.map((p) => p.go(M + k / 600, cam).slice());
  if (k >= 10) pics.forEach((px, s) => { moves[s] += apart(px, was[s]) / 30; });
  was = pics;
}
const { ask, shown } = pages[1].map.LAST;
const discs = shown.flatMap((o) => o.discs);
const near = (x, y) => discs.some((d) => {
  let [dx, dy] = [Math.abs(x - d.x), Math.abs(y - d.y)];
  if (ask.ws > 0) [dx, dy] = [Math.min(dx % ask.ws, ask.ws - (dx % ask.ws)), Math.min(dy % ask.hs, ask.hs - (dy % ask.hs))];
  return Math.hypot(dx, dy) < d.r * 9 + 4;
});
const all = apart(...pics);
console.log(`FLOWS swap ${N}: ${shown.length} holes; ${all} of ${w * h} cells are another with the new holes, ${apart(...pics, near)} of them round a hole; from one picture to the next ${moves[0].toFixed(0)} cells change with today's, ${moves[1].toFixed(0)} with the new`);
const sheet = new Uint32Array(w * (2 * h + 4)).fill(0xff505050);
pics.forEach((px, s) => { for (let i = 0; i < w * h; i += 1) sheet[s * (h + 4) * w + i] = px[i] || pages[0].ground; });
png(path.join(out, `swap-${N}.png`), sheet, w, 2 * h + 4, 2);
