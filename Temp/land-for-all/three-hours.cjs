// ONE BANK, THREE HOURS: by the page's own thread down to the landing about noon (a universe of ten minutes has no time for a whole day), and there one waits (a day takes ten minutes at the bank) till the sun stands low, and till it is night. Nothing is touched: the same visit, the same eye.
//   node Temp/land-for-all/three-hours.cjs --hours /home/user/lfa-shared/hours --minutes 10 --n 3010 [--f 0.2]      into out/stills/<minutes>-<n>-{day,evening,night}.png
const path = require('node:path'), fs = require('node:fs'), { open, OUT, indexIn } = require('./drive.cjs'), opt = (n, d) => { const i = process.argv.indexOf(`--${n}`); return i < 0 ? d : process.argv[i + 1]; };
const HOURS = path.resolve(opt('hours', path.join(OUT, 'stand-in'))), MINUTES = +opt('minutes', 10), all = indexIn(HOURS, MINUTES), ONE = all.find((o) => o.n === +opt('n', all[0].n)), DIR = path.join(OUT, 'stills'), TURN = 57.29578;
(async () => {
  fs.mkdirSync(DIR, { recursive: true }); const T = await open({ w: 600, h: 323, hours: HOURS, minutes: MINUTES, one: ONE, f: +opt('f', 0.2) }), t0 = Date.now(), at = () => `${((Date.now() - t0) / 1000).toFixed(0)} s`;
  const up = async () => { const q = await T.ask('where'); return Math.asin(q.sun.reduce((a, v, k) => a + v * q.g[k], 0)) * TURN; };
  await T.ask('steps', { n: 5 }); await new Promise((r) => setTimeout(r, 2500)); await T.near(3.2); await T.until((s) => s.share >= 1, { most: 200 }); console.log(at(), 'over', await T.day(0.75, 0.98));
  if ((await T.until((q) => q.up !== null && q.up < 1.75, { most: 400, act: 'wheel-in', every: 3, wait: 5 })) === null) throw new Error('never down');
  // (Everything there, and every tree grown.)
  const whole = async () => { let still = 0; for (let k = 0; k < 200 && still < 8; k += 1) { const q = await T.ask('steps', { n: 1, wait: 60 }); still = q.waiting === 0 && q.grown?.asked === 0 ? still + 1 : 0; } };
  await whole(); for (let k = 0; k < 30; k += 1) await T.ask('steps', { n: 2, wait: 60 }); let was = await up();
  for (const [name, is] of [['day', (u, w) => u < w && u < 45], ['evening', (u, w) => u < w && u < 4], ['night', (u) => u < -25]]) {
    let u = was, far = null; for (let k = 0; k < 4000; k += 1) { if (is(u, was)) break; was = u; const s = await T.ask('steps', { n: 1, each: 30 }); if (s.why) throw new Error(s.why); u = await up(); if (k % 20 === 0) console.log(at(), name, u.toFixed(1)); far = s.up; }
    for (let k = 0; k < 6; k += 1) await T.ask('steps', { n: 1, wait: 60 }); await T.still(path.join(DIR, `${MINUTES}-${ONE.n}-${name}.png`)); const q = await T.ask('where'); console.log(at(), name, `the sun ${(await up()).toFixed(1)} degrees up`, JSON.stringify({ up: far, g: q.g.map((v) => +v.toFixed(8)), t: q.t.map((v) => +v.toFixed(6)) })); was = u; }
  console.log(T.wrong.slice(0, 3)); await T.close(); process.exit(0); })().catch((e) => { console.error(e); process.exit(1); });
