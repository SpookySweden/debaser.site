/*
 * THE DRAWING IN, counted again (docs/lanes/drawing-in-fates/COUNTS.md): what the new dates do to what is worked out from them, the same cycles with the law off and on.
 *   node Temp/drawing-in-fates/count.cjs [first 420] [cycles 20]
 */
'use strict';
const { spawn } = require('node:child_process');
const { engine } = require('../THE-VIEW/load.cjs');
const [FIRST, MANY, PART] = [2, 3, 4].map((k) => (process.argv[k] === undefined ? [420, 20, -1][k - 2] : Number(process.argv[k])));
const PARTS = 4;
const MINUTES = [20, 24, 28, 32, 36, 40, 44, 48];
if (PART < 0) {
  const got = [];
  Promise.all(Array.from({ length: PARTS }, (_, p) => new Promise((done) => {
    const c = spawn(process.execPath, [__filename, FIRST, MANY, p], { stdio: ['ignore', 'pipe', 'inherit'] });
    let said = '';
    c.stdout.on('data', (d) => { said += d; });
    c.on('close', () => { got.push(...JSON.parse(said)); done(); });
  }))).then(() => {
    const mean = (on, key, k) => got.filter((g) => g.on === on).reduce((s, g) => s + (k === undefined ? g[key] : g[key][k]), 0) / MANY;
    const row = (name, key, k, d = 0) => console.log(`| ${name} | ${mean(false, key, k).toFixed(d)} | ${mean(true, key, k).toFixed(d)} |`);
    console.log(`Cycles ${FIRST} to ${FIRST + MANY - 1}, the mean of a cycle\n\n| | Law off | Law on |\n|---|---|---|`);
    row('Meetings', 'met'); row('Meetings a minute, of 60', 'rate', undefined, 1); row('Meetings begun after 36:00', 'late'); row('Great collisions kept', 'kept'); row('Of them after 36:00', 'keptLate'); row('Meetings that no longer fit before one is taken', 'unfit');
    row('Meetings that light the last blue ones', 'blue'); row('Fated crashes dealt, by their own rate (thousands)', 'fated', undefined, 1); row('Galaxies with a crash mark coming, at 40:00', 'marks');
    MINUTES.forEach((m, k) => row(`Galaxies shining at ${m}:00, in 100`, 'shine', k, 1));
    MINUTES.forEach((m, k) => row(`Of those out at ${m}:00, past their burn (the red glow), in 100`, 'red', k, 1));
  });
} else {
  const e = engine();
  const lib = (name) => e.lib(`cyclical/${name}.ts`);
  const [D, R, G, P, F, X, B] = ['drawing-in', 'rails', 'great', 'places', 'fate', 'fated', 'last-blue'].map(lib);
  const out = [];
  for (let n = FIRST + PART; n < FIRST + MANY; n += PARTS) for (const on of [false, true]) {
    Object.assign(D.DRAWN, { on, from: 0 });
    const c = R.makeCycle(0, n, { detail: 'low' });
    const p = R.patchRailsOf(c);
    const { kind } = P.placesOf(c);
    const found = G.findMeetings(c, G.GREAT.reach);
    const kept = G.keptOf(found.meetings);
    const gas = (i, f) => (f < p.ignite[i] ? 0 : F.gasAt((f - p.ignite[i]) / p.tau[i]));
    let fated = 0;
    let marks = 0;
    for (let i = 0; i < p.n; i += 1) {
      const end = Math.min(1, p.swallow[i]);
      if (p.ignite[i] < end) fated += X.PER_CYCLE[P.KIND_IDS[kind[i]]] * (end - p.ignite[i] + (X.YOUNG_THICK - 1) * Math.max(0, Math.min(end, p.ignite[i] + 0.15 * p.tau[i]) - p.ignite[i]));
      if (p.by[i] === 0 && p.swallow[i] > 40 / 60 && p.swallow[i] < 42 / 60) marks += 1;
    }
    const shine = [];
    const red = [];
    for (const m of MINUTES) {
      let [lit, old, there] = [0, 0, 0];
      for (let i = 0; i < p.n; i += 1) {
        if (p.swallow[i] <= m / 60) continue;
        there += 1;
        if (p.ignite[i] <= m / 60) { lit += 1; if ((m / 60 - p.ignite[i]) / p.tau[i] >= 1) old += 1; }
      }
      shine.push((100 * lit) / p.n);
      red.push((100 * old) / Math.max(1, there));
    }
    const late = (list) => list.filter((m) => m.start >= 0.6).length;
    out.push({ on, met: found.meetings.length, rate: found.meetings.length / 60, late: late(found.meetings), kept: kept.length, keptLate: late(kept), unfit: found.unfit, blue: found.meetings.filter((m) => Math.min(1, Math.sqrt(Math.max(gas(m.i, m.start), gas(m.j, m.start)) / B.LAST_BLUE.full)) >= B.LAST_BLUE.least).length, fated: fated / 1000, marks, shine, red });
  }
  console.log(JSON.stringify(out));
}
