/*
 * THE POSTS, for the coordinator's own machine, about a minute, nothing fetched and no browser: main's picture (POSTS off, HEARTH on) beside this one, in turns, down through a spiral and back, in three windows.
 *   node Temp/posts/laptop.cjs        (in Chromium, with the nebulae on their own thread, as a visitor has it: node Temp/posts/browser.cjs --screen 384x216, and 480x258, 600x323)
 * Each picture by the least of three rounds. The bar: middle and one in twenty no more than a twentieth over; no picture over 16.7 ms that isn't on main.
 */
'use strict';
const { performance } = require('node:perf_hooks'), { open } = require('./kit.cjs');
const q = (a, x) => [...a].sort((b, c) => b - c)[Math.min(a.length - 1, Math.floor(a.length * x))]; console.log(`${require('node:os').cpus()[0].model.trim()}, node ${process.version}`); let bad = 0;
for (const [w, h] of [[384, 216], [480, 258], [600, 323]]) {
  const sides = [false, true].map((on) => { const me = open({ on, nth: 6, w, h }); me.point(w * 0.55, h * 0.52); return me; }), got = [[], []], pic = (me) => { const t = performance.now(); me.step(); me.draw(); return performance.now() - t; };
  for (let f = 0; f < 150; f += 1) for (const me of sides) pic(me);
  for (let round = -1; round < 3; round += 1) { let j = 0; for (const way of ['wheel-in', 'wheel-out']) { for (let r = 0; r < 9; r += 1) { for (const me of sides) me.act(way); for (let f = 0; f < 12; f += 1, j += 1) for (const k of [j & 1, 1 - (j & 1)]) { const ms = pic(sides[k]); if (round >= 0) got[k][j] = Math.min(got[k][j] ?? Infinity, ms); } } for (let f = 0; f < 30; f += 1) for (const me of sides) pic(me); } }
  const [a, b] = got.map((l) => [q(l, 0.5), q(l, 0.95), Math.max(...l), l.filter((v) => v > 16.7).length]), over = b[0] > 1.05 * a[0] || b[1] > 1.05 * a[1] || b[3] > a[3]; if (over) bad += 1;
  console.log(`${w} x ${h}: main ${a.slice(0, 3).map((v) => v.toFixed(1)).join(' / ')} (${a[3]} over 16.7), the posts ${b.slice(0, 3).map((v) => v.toFixed(1)).join(' / ')} (${b[3]}); times main ${(b[0] / a[0]).toFixed(2)}, ${(b[1] / a[1]).toFixed(2)}${over ? '  OVER' : ''}`);
}
console.log(bad ? `OVER in ${bad}` : 'WITHIN');
