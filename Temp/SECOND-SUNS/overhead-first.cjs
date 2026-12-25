/* WHAT COMES ONLY NOW AND THEN IN THE SKY OVERHEAD: the sun's ways through the air (once a page), a world's table (when its ozone moves a step), and how much of a world lives (once a world), in thousandths of a second, each asked for the first time in a fresh start of the program, as a page has it.  node Temp/SECOND-SUNS/overhead-first.cjs */
'use strict';
const { spawnSync } = require('node:child_process');
if (process.argv[2] === 'one') {
  const { load, worldOf } = require('../terrain-readable/lib.cjs'), L = load(), ms = (f) => { const t = process.hrtime.bigint(); f(); return Number(process.hrtime.bigint() - t) / 1e6; }, w = worldOf(L, 'temperate', 1).w;
  const first = ms(() => L.High.highAirOf(0.7, 1)), next = [0.9, 0.8, 0.7, 0.6, 0.5].map((o) => ms(() => L.High.highAirOf(0.7, o))), lives = ms(() => L.Ozone.livingOf(w));
  console.log(JSON.stringify([first, next[0], next[4], lives]));
} else {
  const runs = Array.from({ length: 7 }, () => JSON.parse(spawnSync(process.execPath, [__filename, 'one'], { encoding: 'utf8' }).stdout.trim().split('\n').pop())), mid = (k) => runs.map((r) => r[k]).sort((a, b) => a - b)[3].toFixed(2), most = (k) => Math.max(...runs.map((r) => r[k])).toFixed(2);
  ['the ways and the first table (once a page)', 'the second table', 'the sixth', 'how much of a world lives (once a world)'].forEach((what, k) => console.log(`FIRST ${what}: ${mid(k)} ms, ${most(k)} at most of seven`));
}
