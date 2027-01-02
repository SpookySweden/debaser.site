/*
 * THE DOTS REMEMBERED (`app/lib/backdrops/cyclical/dots-kept.ts`): what this browser keeps of a slow computer's larger dots, and that the sky takes the page's word.
 *   1 kept for the window's size, windows nearly as large being one; another size is not known
 *   2 for a week, then no more; a time to come is not trusted
 *   3 the latest eight sizes, each once
 *   4 a browser that keeps nothing, or nonsense in its place: as if nothing were known, and nothing thrown
 *   5 the sky told "grown" says so itself (the map's own reading, which alone is remembered); told "asked", no more; and it is no touch: the map's flight goes on
 * (In a real browser, two visits and a week: `scripts/drive-omega-dots-kept.cjs`.)
 * Run: node Temp/check-omega-dots-kept.cjs [--plants]
 */
'use strict';
const assert = require('node:assert/strict'), { spawnSync } = require('node:child_process'), L = require('./THE-VIEW/load.cjs');
const argv = process.argv.slice(2), plant = argv.includes('--plant') ? argv[argv.indexOf('--plant') + 1] : null;
const KEPT = 'cyclical/dots-kept.ts', DIVE = 'cyclical/dive.ts';
/** name: [file, what is there, what is put there, the claim that must catch it] */
const PLANTS = {
  any: [KEPT, 'some((one) => one.size === sizeOf(w, h))', 'some(() => true)', '1'],
  exact: [KEPT, 'step: 160', 'step: 1', '1'],
  ever: [KEPT, 'days: 7', 'days: 7000', '2'],
  ahead: [KEPT, 'one.at <= now && ', '', '2'],
  many: [KEPT, '.slice(-KEPT.most)', '', '3'],
  twice: [KEPT, 'notes(now).filter((one) => one.size !== size)', 'notes(now)', '3'],
  nonsense: [KEPT, '    // (A browser that keeps nothing: judged at every visit, as before.)\n    return [];', '    throw new Error();', '4'],
  deaf: [DIVE, 'return tellDots(action === dotsTold(true));', 'return;', '5'],
  near: [DIVE, 'AUTO.dots ? MAP_DOTS : 1', '1', '5'],
};
const edit = plant === null ? null : (file, text) => {
  const [where, from, to] = PLANTS[plant];
  if (!file.replace(/\\/g, '/').endsWith(where)) return text;
  assert.equal(text.split(from).length, 2, `the plant ${plant} finds its place ${text.split(from).length - 1} times`);
  return text.replace(from, () => to);
};
const own = L.engine(edit), D = own.lib(KEPT), NOW = Date.UTC(2027, 0, 2), DAY = 86_400_000;
let box = new Map(), broken = false;
globalThis.window = { localStorage: { getItem: (key) => { if (broken) throw new Error('none here'); return box.get(key) ?? null; }, setItem: (key, text) => { if (broken) throw new Error('none here'); box.set(key, text); } } };
const fresh = () => { box = new Map(); broken = false; };
const claims = {
  1() {
    fresh();
    assert.ok(!D.dotsKept(2400, 1292, NOW), 'known before anything was');
    D.keepDots(2400, 1292, NOW);
    assert.ok(D.dotsKept(2400, 1292, NOW), 'not remembered'); assert.ok(D.dotsKept(2440, 1300, NOW), 'a window 40 wider is another');
    for (const [w, h] of [[1200, 700], [3600, 1940], [2400, 700], [1292, 2400]]) assert.ok(!D.dotsKept(w, h, NOW), `a window of ${w} x ${h} is known too`);
    assert.ok(D.sameSize([2400, 1292], [2440, 1300]) && !D.sameSize([2400, 1292], [1200, 1292]));
    return 'its own size, and no other';
  },
  2() {
    fresh(); D.keepDots(2400, 1292, NOW);
    assert.ok(D.dotsKept(2400, 1292, NOW + 6.9 * DAY), 'forgotten within the week'); assert.ok(!D.dotsKept(2400, 1292, NOW + 7.1 * DAY), 'still remembered after a week');
    assert.ok(!D.dotsKept(2400, 1292, NOW - DAY), 'a note of tomorrow is believed');
    return 'seven days';
  },
  3() {
    fresh();
    for (let n = 1; n <= 12; n += 1) D.keepDots(400 * n, 800, NOW + n);
    for (let n = 1; n <= 12; n += 1) assert.equal(D.dotsKept(400 * n, 800, NOW + 20), n > 4, `size ${n} of 12`);
    D.keepDots(4800, 800, NOW + 30); D.keepDots(4800, 800, NOW + 40);
    const list = JSON.parse([...box.values()][0]);
    assert.equal(list.length, 8, `${list.length} notes kept`); assert.equal(new Set(list.map((one) => one.size)).size, 8, 'one size is kept twice');
    return 'the latest eight, each once';
  },
  4() {
    fresh(); D.keepDots(2400, 1292, NOW); const key = [...box.keys()][0];
    assert.doesNotThrow(() => { for (const text of ['{"size":"15x8","at":1}', '[null, 3, {"size": 4}]', 'not json', '7']) { box.set(key, text); assert.ok(!D.dotsKept(2400, 1292, NOW), `${text} is believed`); D.keepDots(2400, 1292, NOW); assert.ok(D.dotsKept(2400, 1292, NOW), `after ${text} nothing can be kept`); } }, 'nonsense in its place throws');
    broken = true; assert.doesNotThrow(() => { assert.ok(!D.dotsKept(2400, 1292, NOW)); D.keepDots(2400, 1292, NOW); }, 'a browser that keeps nothing throws'); broken = false;
    return 'nonsense and a locked browser: as if nothing were known';
  },
  5() {
    delete globalThis.window;
    const N = own.lib('cyclical/auto-near.ts'), { dotsTold } = D, env = { w: 600, h: 323, pointer: null, solids: [], random: L.random(7), ground: 0 }, values = { ...own.values({ minutes: 10 }), detail: 'auto', cell: N.COMES };
    own.clock.now = own.moment(3950, 0.5, 10);
    const E = own.V.surveyEngine, state = E.init(env, values), says = () => E.meters(state, values, env).find((one) => one.id === N.AUTO_DOTS)?.value;
    E.step(state, values, env); E.action(state, 'zoom-in', values, env);
    const to = JSON.stringify(state.cosmos.root.camTo);
    assert.equal(says(), undefined, 'it says so untold');
    E.action(state, dotsTold(true), values, env);
    assert.equal(says(), N.MAP_DOTS, 'told that they are grown, it does not say so');
    assert.equal(JSON.stringify(state.cosmos.root.camTo), to, 'the word moved the camera');
    assert.equal(E.meters(state, { ...values, detail: 'high' }, env).find((one) => one.id === N.AUTO_DOTS)?.value, N.MAP_DOTS, 'HIGH picked, where they grow too (Luke, 2 January 2027): it does not say so');
    for (const own of [{ detail: 'medium' }, { detail: 'low' }, { cell: 3 }, { detail: 'high', cell: 3 }]) assert.equal(E.meters(state, { ...values, ...own }, env).find((one) => one.id === N.AUTO_DOTS), undefined, `${JSON.stringify(own)} picked, and it says so still`);
    E.action(state, dotsTold(false), values, env);
    assert.equal(says(), undefined, 'told to ask anew, it says so still');
    return 'the sky takes the page\'s word, and goes on with what it did';
  },
};
if (argv.includes('--plants')) {
  let missed = 0;
  for (const [name, [, , , claim]] of Object.entries(PLANTS)) {
    const run = spawnSync(process.execPath, [__filename, '--plant', name, '--only', claim], { encoding: 'utf8' }), why = run.stdout.match(/^RED .*$/m);
    const caught = run.status !== 0 && why !== null && !/the plant|crashed/.test(why[0]);
    if (!caught) missed += 1;
    console.log(`${caught ? 'ok ' : 'RED'} plant ${name}: ${why?.[0] ?? `not noticed ${run.stderr.slice(0, 300)}`}`);
  }
  console.log(missed ? 'RED' : 'GREEN');
  process.exit(missed ? 1 : 0);
}
let red = 0;
for (const n of (argv.includes('--only') ? argv[argv.indexOf('--only') + 1] : '1,2,3,4,5').split(',')) {
  try { console.log(`ok  ${n}: ${claims[n]()}`); } catch (e) { red += 1; console.log(`RED ${n}: ${e.code === 'ERR_ASSERTION' ? e.message.split('\n')[0] : `crashed: ${e.stack}`}`); }
}
console.log(red ? 'RED' : 'GREEN');
process.exit(red ? 1 : 0);
