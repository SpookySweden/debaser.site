/*
 * THE EVENING's cost as a page has it: each code draws `--run` pictures in a row before the next has its turn (a page draws nothing else), the first few of each run not counted; beside it the same with one picture a turn (`laptop.cjs`),
 * where every picture finds the processor's caches full of another code's things.
 *   node Temp/SECOND-SUNS/warm.cjs [--was <commit>] [--place 0] [--size 384x216] [--runs 24] [--run 20] [--parts]     (alone on the machine)
 * Each line: the middle picture of the ground's drawing, and the middle of the differences to `off`, run by run.
 */
'use strict';
const path = require('node:path');
const { build, open, stand, PLACES, TMP } = require('./laptop.cjs');
const opt = (k, d) => { const i = process.argv.indexOf(`--${k}`); return i > 0 ? process.argv[i + 1] : d; };
const mid = (v, k = 0.5) => [...v].sort((a, b) => a - b)[Math.min(v.length - 1, Math.floor(v.length * k))];
(async () => {
  const was = opt('was', ''), out = path.join(TMP, 'second-suns-out'), old = path.join(TMP, 'second-suns-main'), [W, H] = opt('size', '384x216').split('x').map(Number), p = PLACES[Number(opt('place', '0'))];
  await Promise.all([build(null, out), ...(was === '' ? [] : [build(was, old)])]);
  const codes = [['off', out, false, []], ...(was === '' ? [] : [['off, was', old, false, []], ['on, was', old, true, []]]), ['on, now', out, true, []], ...(process.argv.includes('--parts') ? require('./parts.cjs').now.map(([n, ...patches]) => [n, out, true, patches]) : [])];
  const all = codes.map(([name, o, on, patches]) => { const M = open(o, patches); M.AIR.EVENING.on = on; const s = stand(M, p, W, H, false); return { name, s, n: 0, run: [], one: [] }; });
  const [runs, run] = [Number(opt('runs', '24')), Number(opt('run', '20'))];
  for (const c of all) for (let n = 0; n < 60; n += 1) c.s.frame(n, true);
  const next = (c) => c.s.frame(c.n++ % 240, true, undefined, c.n)[1];
  for (let k = 0; k < runs; k += 1) for (const c of k % 2 ? [...all].reverse() : all) { const v = []; for (let n = 0; n < run + 4; n += 1) { const ms = next(c); if (n >= 4) v.push(ms); } c.run.push(v); }
  for (const c of all) c.n = 0;
  for (let k = 0; k < runs * 6; k += 1) for (const c of k % 2 ? [...all].reverse() : all) c.one.push([next(c)]);
  for (const c of all) {
    const say = (key) => { const own = c[key].flat(), gap = c[key].map((v, k) => v.reduce((a, x) => a + x, 0) / v.length - all[0][key][k].reduce((a, x) => a + x, 0) / all[0][key][k].length); return `${mid(own).toFixed(2)} ms, one in 20 over ${mid(own, 0.95).toFixed(2)}, more than off ${mid(gap).toFixed(2)}`; };
    console.log(`WARM ${p.name} ${W}x${H} | ${c.name.padEnd(24)} | in a row ${say('run')} | one a turn ${say('one')}`);
  }
})();
