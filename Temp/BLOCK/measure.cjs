/*
 * How much depth is right? The same place with more and more let in, and what the picture itself says of it: how much light the threads gain, and how much the hollows.
 *   node Temp/BLOCK/measure.cjs [--n 463] [--size 600x323] [--angle 0] [--stills]
 */
'use strict';
const os = require('node:os');
if (os.hostname().toUpperCase() === 'SERVER') { console.log('NOT RUN: not on SERVER'); process.exit(2); }
const { block, png, sky } = require('./run.cjs');
const has = (k) => process.argv.includes(`--${k}`), opt = (k, o) => (has(k) ? process.argv[process.argv.indexOf(`--${k}`) + 1] : o);
const [w, h] = opt('size', '600x323').split('x').map(Number), n = Number(opt('n', 463)), angle = Number(opt('angle', 0));
const e = block(), { B, BLOCK, V } = e, ground = 0xff080606;
const lum = (p) => (p === 0 ? 0 : 0.3 * (p & 255) + 0.59 * ((p >>> 8) & 255) + 0.11 * ((p >>> 16) & 255));
const floor = lum(ground), TILE = 12;
const CUTS = [1, 1.25, 1.5, 2, 2.5, 3, 3.5, 4, 5, 6, 7, 8, 10, 12];
for (const minute of [15, 27, 36]) {
  const run = sky(e, { f: minute / 60, n, w, h, ground, solids: [{ x0: 0, y0: h - 23, x1: w, y1: h }] });
  run.step(2); run.act(BLOCK.on); run.step(110);
  const b = B.blockOf(run.state);
  if (angle > 0) { run.act(BLOCK.turn); for (let k = 0; k < 2000 && b.angle < angle - 3; k += 1) run.step(1); run.act(BLOCK.turnStop); run.step(200, 0); }
  const cols = Math.floor(w / TILE), rows = Math.floor((h - 23) / TILE);
  // Light by tiles, softened over their neighbours: what is a thread and what a hollow is said by the map alone.
  const tiles = (px) => { const t = new Float64Array(cols * rows), lit = new Float64Array(cols * rows); for (let y = 0; y < rows * TILE; y += 1) for (let x = 0; x < cols * TILE; x += 1) { const v = lum(px[y * w + x]), k = Math.floor(y / TILE) * cols + Math.floor(x / TILE); if (v > floor + 1) { t[k] += (v - floor) / (TILE * TILE); lit[k] += 1 / (TILE * TILE); } } return [t, lit]; };
  const soft = (t) => t.map((_, i) => { let [s, m] = [0, 0]; const [x, y] = [i % cols, Math.floor(i / cols)]; for (let dy = -1; dy <= 1; dy += 1) for (let dx = -1; dx <= 1; dx += 1) { const [a, c] = [x + dx, y + dy]; if (a < 0 || c < 0 || a >= cols || c >= rows) continue; const q = dx || dy ? 1 : 2; s += t[c * cols + a] * q; m += q; } return s / m; });
  let order = null, last = null;
  console.log(`\nminute ${minute}, cycle ${n}, ${w} by ${h}, turned ${b.angle.toFixed(0)}\n| cuts | cells lit | light on the threads (brightest quarter) | in the hollows (darkest quarter) | the difference | hollows lit | threads' gain against the hollows' | unevenness of the whole |\n|---|---|---|---|---|---|---|---|`);
  for (const cuts of CUTS) {
    b.cuts = cuts; b.growing = 0; b.more = 0; run.step(1, 0); const px = run.draw();
    const [t, lit] = tiles(px), s = soft(t);
    if (order === null) order = Array.from(s.keys()).sort((p, q) => s[p] - s[q]);
    const q = order.length >> 2, mean = (list, ids) => ids.reduce((m, i) => m + list[i], 0) / ids.length, dark = order.slice(0, q), bright = order.slice(-q);
    const [th, ho, hl, all] = [mean(t, bright), mean(t, dark), mean(lit, dark), mean(lit, order)], avg = mean(s, order), sd = Math.sqrt(mean(s.map((v) => (v - avg) ** 2), order));
    const gain = last === null ? '' : ((th - last[0]) / Math.max(1e-6, ho - last[1])).toFixed(2);
    console.log(`| ${cuts} | ${(100 * all).toFixed(0)} in 100 | ${th.toFixed(1)} | ${ho.toFixed(1)} | ${(th - ho).toFixed(1)} | ${(100 * hl).toFixed(0)} in 100 | ${gain} | ${sd.toFixed(1)} |`);
    last = [th, ho];
    if (has('stills') && [1, 2, 3, 4, 6, 8, 12].includes(cuts)) png(`Temp/shots/measure-${n}-${angle}-${minute}-${String(cuts).padStart(2, '0')}.png`, px, w, h, 2, ground);
  }
}
