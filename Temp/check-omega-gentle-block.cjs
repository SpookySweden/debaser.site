/*
 * THE MAP GATHERS GENTLY, in the block (`cyclical/block-life.ts`): with the switch on, a cut through the block is the same kind of web as the map. In plain node, cycles 460 and 505:
 *  1. web: at 27:00, cuts as thick as the map beside it and across it have hollows, crowds and threads as the map has (`Temp/gentle/block-bench.cjs` says what each is);
 *  2. calm: from 5:00 to 27:00 the middling galaxy of the block moves no more than 30 of 478 cells (today 42; on the map 14);
 *  3. knots: at 27:00 the block's own holes stand where its galaxies are thickest, as the map's do;
 *  4. off: with the switch off, and in a cycle before the first gentle one, the block is `main`'s, number for number (prints taken from main's 9413c3ea).
 *   --plants: each fault below in turn, each to be seen red at its own claim    --prints: says the prints
 */
'use strict';
const assert = require('node:assert/strict');
const { createHash } = require('node:crypto');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const { block } = require('./BLOCK/run.cjs');
const { numbers, cuts } = require('./gentle/block-bench.cjs');

const PLANTS = {
  // The galaxies at today's growth; at the holes' growth, a fifth of it; the holes at the whole push.
  'today\'s growth': ['calm', 'block-life.ts', 'const gm = carriedAt(life.n, Math.max(0, t - LAG));', 'const gm = growthAt(Math.max(0, t - LAG));'],
  'none carried on': ['web', 'block-life.ts', 'const gm = carriedAt(life.n, Math.max(0, t - LAG));', 'const gm = movesAt(life.n, Math.max(0, t - LAG));'],
  'the holes run past their knots': ['knots', 'block-life.ts', '  const g = movesAt(life.n, t);', '  const g = growthAt(t);'],
};
const PRINTS = { 460: 'a678bc7d9dc2be8b', 505: 'a8bdc9a9b1770e37' };
if (process.argv.includes('--plants')) {
  let missed = 0;
  for (const [name, [claim]] of Object.entries(PLANTS)) {
    const run = spawnSync(process.execPath, [__filename], { encoding: 'utf8', env: { ...process.env, GENTLE_BLOCK_PLANT: name } });
    const red = run.stdout.split('\n').find((line) => line.startsWith(`RED ${claim}:`));
    if (red === undefined) missed += 1;
    console.log(`${red === undefined ? 'NOT CAUGHT' : 'caught    '} ${name}: ${(red ?? run.stderr.split('\n').slice(0, 5).join(' ')).slice(0, 200)}`);
  }
  process.exit(missed === 0 ? 0 : 1);
}
const plant = PLANTS[process.env.GENTLE_BLOCK_PLANT];
const e = block((file, source) => {
  if (plant === undefined || path.basename(file) !== plant[1]) return source;
  assert.equal(source.split(plant[2]).length, 2, 'the plant still has its line');
  return source.replace(plant[2], () => plant[3]).replace("import { ease, STILL_FROM", "import { ease, growthAt, STILL_FROM");
});
const { L, R, F } = e;
const away = (d, span) => d - span * Math.round(d / span);
const KNOTS = 4;
let red = 0;
const ok = (claim, holds, words) => { if (!holds) red += 1; console.log(`${holds ? 'ok ' : 'RED'} ${claim}: ${words}`); };
const pct = (v) => `${(100 * v).toFixed(0)}%`;
/** A print of a block's galaxies and its dust. */
const print = (c) => {
  const fields = F.makeFields(c);
  const life = L.makeLife(c, fields);
  const dust = e.lib('cyclical/block-dust.ts').makeDust(c, fields, life);
  const sum = createHash('sha256');
  for (const a of [life.rails.q, life.rails.steps, life.rails.folds, life.swallow, life.ignite, life.owner, life.by, dust.rails.folds, dust.swallow, dust.owner, dust.thread]) sum.update(Buffer.from(a.buffer, a.byteOffset, a.byteLength));
  return sum.digest('hex').slice(0, 16);
};

const from = R.GENTLE.from;
for (const n of [460, 505]) {
  Object.assign(R.GENTLE, { on: true, from: 0 });
  const c = R.makeCycle(0, n);
  const life = L.makeLife(c);
  const s = R.stateAt(c, 27 / 60);
  const [xs, ys] = [[], []];
  for (let i = 0; i < c.matter.n; i += 1) if (!s.matterIn[i]) { xs.push(s.matterX[i]); ys.push(s.matterY[i]); }
  const [, hollows, crowds, near] = numbers(e, xs, ys);
  const { beside, across, moved } = cuts(e, life);
  for (const [what, cut] of [['beside it', beside], ['across it', across]]) {
    const holds = Math.abs(cut[1] - hollows) < 0.14 && Math.abs(cut[2] - crowds) < 0.14 && cut[3] > near - 0.09;
    ok('web', holds, `cycle ${n}: hollows ${pct(hollows)} of the map, ${pct(cut[1])} of a cut ${what}; crowds ${pct(crowds)}, ${pct(cut[2])}; by a thread ${pct(near)}, ${pct(cut[3])}`);
  }
  ok('calm', moved < 30, `cycle ${n}: from 5:00 to 27:00 a galaxy of the block moves ${moved.toFixed(1)} cells`);
  // (How many more galaxies stand within 0.02 of a hole than would by chance, those falling in left out. The map's in a circle, the block's in a ball.)
  const p = L.placesAt(life, 27 / 60, 1, false);
  let close = 0;
  for (let k = 0; k < p.holes.length; k += L.HOLE_STRIDE) for (let i = 0; i < p.count; i += 1) if (Math.hypot(away(p.x[i] - p.holes[k], 1), away(p.y[i] - p.holes[k + 1], R.H), away(p.z[i] - p.holes[k + 2], F.D)) < 0.02) close += 1;
  const more = close / ((p.holes.length / L.HOLE_STRIDE) * (p.count / (R.H * F.D)) * (4 / 3) * Math.PI * 0.02 ** 3);
  ok('knots', more > KNOTS, `cycle ${n}: round a hole of the block ${more.toFixed(1)} times as many galaxies stand as would by chance`);
  Object.assign(R.GENTLE, { on: false });
  const off = print(R.makeCycle(0, n));
  Object.assign(R.GENTLE, { on: true, from: n + 1 });
  const before = print(R.makeCycle(0, n));
  if (process.argv.includes('--prints')) console.log(`PRINT ${n} ${off}`);
  ok('off', off === PRINTS[n] && before === PRINTS[n], `cycle ${n}: with the switch off, and before the first gentle cycle, the block is main's (${off}, ${before})`);
}
Object.assign(R.GENTLE, { from });
console.log(red === 0 ? 'check-omega-gentle-block: OK' : `check-omega-gentle-block: ${red} red`);
process.exit(red === 0 ? 0 : 1);
