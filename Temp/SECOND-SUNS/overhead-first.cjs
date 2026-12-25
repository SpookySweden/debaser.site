/* WHAT COMES ONLY NOW AND THEN IN THE SKY OVERHEAD, each in a fresh start of the program, as a page has it: a world made in bites, the longest of them of the new kind; and what is left for the first picture under its evening.  node Temp/SECOND-SUNS/overhead-first.cjs */
'use strict';
const { spawnSync } = require('node:child_process');
if (process.argv[2] === 'one') {
  const { load, worldOf } = require('../terrain-readable/lib.cjs'), L = load(), ms = (f) => { const t = process.hrtime.bigint(); f(); return Number(process.hrtime.bigint() - t) / 1e6; }, w = worldOf(L, 'temperate', 1).w;
  const bites = (steps) => { let [most, all, many] = [0, 0, 0]; for (;;) { let done = false; const t = ms(() => { done = steps.next().done === true; }); most = Math.max(most, t); all += t; many += 1; if (done) return [most, all, many]; } };
  bites(L.Biome.meansSteps(w)); // (As newWorld does, before its ground is counted.)
  const kinds = bites(L.Read.kindsSteps(w)), ways = bites(L.High.waysSteps()), first = ms(() => L.High.highAirOf(0.7, L.Ozone.ozoneOf(w, 0.5)));
  console.log(JSON.stringify([...kinds, ...ways, first]));
} else {
  const runs = Array.from({ length: 7 }, () => JSON.parse(spawnSync(process.execPath, [__filename, 'one'], { encoding: 'utf8' }).stdout.trim().split('\n').pop())), mid = (k) => runs.map((r) => r[k]).sort((a, b) => a - b)[3].toFixed(2), most = (k) => Math.max(...runs.map((r) => r[k])).toFixed(2);
  console.log(`FIRST the count of its ground: ${mid(1)} ms in ${mid(2)} bites, the longest ${mid(0)} (${most(0)} at most of seven)`); console.log(`FIRST the sun's ways: ${mid(4)} ms in ${mid(5)} bites, the longest ${mid(3)} (${most(3)})`); console.log(`FIRST left for the first picture under its evening: ${mid(6)} ms (${most(6)})`);
}
