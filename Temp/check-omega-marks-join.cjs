/**
 * CYCLICAL OMEGA's far-view join, X4 (app/lib/backdrops/marks.ts `joinMarks`; TURNS-AND-CRASHES.md), held on the real function:
 *   1. marks nearer than 6 screen pixels to each other join into one, farther ones stay apart (at 2 px a cell and at 1 px a cell);
 *   2. the count is of every record in the systems joined, shown or not (`x7`), and a system is counted once;
 *   3. the joined mark is red if any of its marks is coming, and a coming one stands for the group;
 *   4. a mark alone stays alone, with no count of its own beyond its system's records.
 * Plants (MARKSJOIN_PLANT=name, or --plants): the reach read as cells instead of pixels (1), a system counted once per mark (2),
 * the colour read from the last mark alone (3).
 * Run: node Temp/check-omega-marks-join.cjs [--plants]
 */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const ts = require('typescript');

const FILE = path.join(__dirname, '..', 'app', 'lib', 'backdrops', 'marks.ts');
const PLANTS = {
  'reach-in-cells': ['const reach = JOIN_PX / Math.max(1, cell);', 'const reach = JOIN_PX;'],
  'counted-per-mark': ['else if (!seen.has(m.sys)) {', 'else if (true) {'],
  'colour-of-last': ['soon: list.some((m) => m.soon) };', 'soon: list[list.length - 1].soon };'],
};
const plant = process.env.MARKSJOIN_PLANT;

if (process.argv.includes('--plants')) {
  let bad = 0;
  for (const name of Object.keys(PLANTS)) {
    const run = spawnSync(process.execPath, [__filename], { env: { ...process.env, MARKSJOIN_PLANT: name }, encoding: 'utf8' });
    const caught = run.status !== 0;
    console.log(`${caught ? 'caught' : 'MISSED'}: ${name}${caught ? ` (${(run.stderr.match(/AssertionError[^\n]*/) || [''])[0].slice(0, 120)})` : ''}`);
    if (!caught) bad += 1;
  }
  process.exit(bad === 0 ? 0 : 1);
}

let src = fs.readFileSync(FILE, 'utf8').replace(/\r\n/g, '\n');
if (plant) {
  const [from, to] = PLANTS[plant];
  assert.ok(src.includes(from), `the plant ${plant} applies`);
  src = src.replace(from, to);
}
src = src.replace(/^import .*time-scale.*$/m, 'const YEAR_S = 31557600;');
// (Its one switch stands as it is shipped: off.)
src = src.replace(/^import .*world-pace.*$/m, 'const ONE_TIME = { on: false }, WORLD_PACE = 144;');
const out = ts.transpileModule(src, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 } }).outputText;
const mod = { exports: {} };
new Function('module', 'exports', out)(mod, mod.exports);
const { joinMarks } = mod.exports;

let held = 0;
const ok = (c, m) => {
  assert.ok(c, m);
  held += 1;
};
const mark = (key, x, y, o = {}) => ({ key, x, y, soon: false, strength: 0.7, looked: false, ago: 10, words: ['A', 'B'], fast: false, outcome: 'merged', made: 0, ...o });

// 1. reach
const pair = [mark('a', 100, 100, { sys: 1, all: 2 }), mark('b', 102, 100, { sys: 1, all: 2 })];
ok(joinMarks(pair, 2).length === 1, '1a two marks 4 px apart (2 cells at 2 px a cell) join');
ok(joinMarks(pair, 4).length === 2, '1b the same two marks 8 px apart (4 px a cell) stay apart');
ok(joinMarks(pair, 1).length === 1, '1c at 1 px a cell, 2 px apart: they join');

// 2. the count is of the systems' records, a system once
const joined = joinMarks(pair, 2)[0];
ok(joined.count === 2 && joined.joined === 2, `2a two marks of one system holding 2 records count 2 (${joined.count})`);
const seven = [mark('a', 50, 50, { sys: 4, all: 7 }), mark('b', 50.5, 50, { sys: 4, all: 7 }), mark('c', 51, 50, { sys: 4, all: 7 })];
ok(joinMarks(seven, 2)[0].count === 7, `2b three marks of a system holding 7 records say x7 (${joinMarks(seven, 2)[0].count})`);
const two = [mark('a', 50, 50, { sys: 4, all: 7 }), mark('b', 50.5, 50, { sys: 9, all: 3 })];
ok(joinMarks(two, 2)[0].count === 10, `2c two systems joined count 7 + 3 (${joinMarks(two, 2)[0].count})`);

// 3. colour
const mixed = [mark('p', 10, 10, { sys: 1, all: 2, strength: 0.9 }), mark('s', 10.5, 10, { sys: 1, all: 2, soon: true, strength: 0.4 })];
const jm = joinMarks(mixed, 2);
ok(jm.length === 1 && jm[0].soon === true && jm[0].head.key === 's', '3a a coming mark in a group makes it red and stands for it even when weaker');
const pasts = [mark('p', 10, 10, { sys: 1, all: 2 }), mark('q', 10.5, 10, { sys: 1, all: 2, strength: 0.9 })];
ok(joinMarks(pasts, 2)[0].soon === false && joinMarks(pasts, 2)[0].head.key === 'q', '3b all past: purple, the strongest stands for it');
const redTail = [mark('p', 10, 10, { sys: 1, all: 2, strength: 0.9 }), mark('r', 10.5, 10, { sys: 1, all: 2, soon: true, strength: 0.4 }), mark('z', 10.2, 10, { sys: 1, all: 2, strength: 0.95 })];
ok(joinMarks(redTail, 2)[0].soon === true, '3c red wherever the coming one sits in the group');

// 4. alone
const alone = joinMarks([mark('a', 5, 5, { sys: 2, all: 3 }), mark('b', 60, 60)], 2);
ok(alone.length === 2 && alone[0].joined === 1 && alone[1].joined === 1, '4a far marks stay alone');
ok(alone.find((j) => j.head.key === 'b').count === 1, '4b a mark with no system counts 1');

console.log(`ok: ${held} things held`);
