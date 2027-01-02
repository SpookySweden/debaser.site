/**
 * THE DRAWING OUT (`MASS`, app/lib/backdrops/cyclical/drawing-in.ts; docs/lanes/drawing-out/BRIEF.md): the whole map falls to one side and one straight
 * edge of dark comes from there. This half is the law and who takes what; how it looks is held by `check-omega-drawing-out-look.cjs`.
 *   1. LAW: the edge has X 4.5, 5, 5.5, 6, 6.5 at 46:32, 47:57, 49:11, 50:09, 50:42 (5 seconds either way); it stands at 0.45, 1.22, 1.79, 2.99 at
 *      42:00, 46:00, 47:48, 50:00; the map is 1.28 by 0.44 at 42:00 and 2.11 by 0.30 at 46:00; it only ever goes outward; its dates undo it.
 *   2. LEFT: universe 456 at HIGH, galaxies lit and in no hole: 8,397 of 16,026 at 44:00, 6,433 of 16,040 at 46:00 (1 in 100).
 *   3. WEIGHT: every hole's weight at f 0.85 is the switched-off law's, cycles 456 to 459, at HIGH and LOW.
 *   4. OFF: with the switch off every date, and who takes it, is what the law without this file's additions gives (main's text, by git, when there is one).
 *   5. SIDE: the near side is taken first; what lies beside itself up and down goes at one moment; both sides occur in 40 cycles.
 *   6. BEFORE: at 35:59 every galaxy and grain stands where it does switched off (universes 456 and 471: there two would set out for a hole too soon).
 * Plants (each must fail its own claim). Run: node Temp/check-omega-drawing-out.cjs
 */
'use strict';
const assert = require('node:assert/strict');
const { execFile, execFileSync } = require('node:child_process');
const { engine } = require('./THE-VIEW/load.cjs');

const RULE = 'return own > edge || own > joins[h] ? [edge, BY_EDGE] : [own, BY_HOLE];';
const PLANTS = {
  'a smaller share of the fall': ['share: 0.74', 'share: 0.6', /LAW/],
  'a tenth after the turn': [RULE, `if (own > WIDTH.turn && own < edge && (Math.round(x * 1e5) % 10) !== 0) return [edge, BY_EDGE]; ${RULE}`, /LEFT/],
  'the shortest way round': ['MASS.far - 0.5 + (side === 1 ? x : W - x)', 'MASS.far - 0.5 + Math.min(x, W - x)', /SIDE/],
  'the edge takes from the far side': ['(side === 1 ? x : W - x)', '(side === 1 ? W - x : x)', /SIDE/],
  'falls begun before the turn': ['=== BY_EDGE ? WIDTH.turn + FALL_IN : own;', '=== BY_EDGE ? own : own;', /BEFORE/],
  'the switch left on': ['massFrom = (n: number): boolean => MASS.on && drawnFrom(n)', 'massFrom = (n: number): boolean => drawnFrom(n)', /OFF/],
};
const plant = PLANTS[process.env.OUT_PLANT ?? ''];
if (process.env.OUT_CHILD !== '1') {
  const run = (name) =>
    new Promise((done) => {
      execFile(process.execPath, [__filename], { env: { ...process.env, OUT_CHILD: '1', OUT_PLANT: name }, encoding: 'utf8', maxBuffer: 1 << 26 }, (error, out, err) => done({ name, code: error ? 1 : 0, out: `${out}${err}` }));
    });
  (async () => {
    // (Three at a time: each is a process of its own.)
    const names = ['', ...Object.keys(PLANTS)];
    const all = [];
    await Promise.all([0, 1, 2].map(async () => {
      while (names.length > 0) all.push(await run(names.shift()));
    }));
    const clean = all.find((one) => one.name === '');
    process.stdout.write(clean.out);
    let missed = clean.code;
    for (const [name, [, , want]] of Object.entries(PLANTS)) {
      const { code, out } = all.find((one) => one.name === name);
      const failed = out.split('\n').filter((line) => line.includes('FAIL'));
      const red = code !== 0 && failed.some((line) => want.test(line));
      console.log(`  ${red ? 'red ' : 'MISS'} plant ${name}: ${failed.map((line) => line.trim().slice(5, 90)).join(' | ') || out.slice(-300)}`);
      if (!red) missed += 1;
    }
    if (missed === 0) console.log(`check-omega-drawing-out: green, and ${Object.keys(PLANTS).length} plants red`);
    process.exit(missed === 0 ? 0 : 1);
  })();
  return;
}

const law = (file) => /cyclical[\\/](drawing-in|ending-switch)\.ts$/.test(file);
let found = plant === undefined;
const e = engine((file, source) => {
  if (!law(file) || plant === undefined) return source;
  // (The law, or its numbers: each plant is in one of the two.)
  found ||= source.split(plant[0]).length === 2;
  return source.replace(plant[0], plant[1]);
});
const [D, R] = [e.lib('cyclical/drawing-in.ts'), e.lib('cyclical/rails.ts')];
assert.ok(found, 'the plant finds its place');
let failed = 0;
const claim = (name, fn) => {
  try {
    const said = fn();
    console.log(`  ok   ${name}${said ? `: ${said}` : ''}`);
  } catch (error) {
    failed += 1;
    console.log(`  FAIL ${name}: ${String(error.message).split('\n')[0]}`);
  }
};
const TURN = 0.6;
const since = (m) => m / 60 - TURN;
const words = (m) => `${Math.floor(Math.round(m * 60) / 60)}:${String(Math.round(m * 60) % 60).padStart(2, '0')}`;
const near = (got, want, by, what) => assert.ok(Math.abs(got - want) <= by, `${what}: ${got} is not within ${by} of ${want}`);
const wasOn = D.MASS.on;

claim('OFF: the switch is off, and then every date is the law of before', () => {
  assert.equal(wasOn, false, 'the switch is off');
  // (The law and the rails that ask it, both as main has them.)
  const texts = new Map();
  try {
    for (const name of ['drawing-in.ts', 'rails.ts']) texts.set(name, execFileSync('git', ['show', `origin/main:app/lib/backdrops/cyclical/${name}`], { encoding: 'utf8', cwd: __dirname, stdio: ['ignore', 'pipe', 'ignore'], maxBuffer: 1 << 26 }));
  } catch {
    return 'the switch only: there is no origin/main here to read the old law from';
  }
  const old = engine((file, source) => (/cyclical[\\/][^\\/]+$/.test(file) ? texts.get(file.split(/[\\/]/).pop()) : undefined) ?? source).lib('cyclical/rails.ts');
  for (const n of [456, 457]) {
    const [a, b] = [R.makeCycle(0, n, { detail: 'medium' }), old.makeCycle(0, n, { detail: 'medium' })];
    for (const key of ['swallow', 'by', 'gooSwallow', 'gooBy', 'joins']) assert.deepEqual(a[key], b[key], `cycle ${n}: ${key}`);
  }
  return 'cycles 456 and 457, galaxies and dust';
});

claim('LAW: the edge and the fall go by the brief\'s numbers', () => {
  const said = [];
  for (const [X, m] of [[4.5, 46 + 32 / 60], [5, 47 + 57 / 60], [5.5, 49 + 11 / 60], [6, 50 + 9 / 60], [6.5, 50.7]]) {
    const got = (D.massDate(X) + TURN) * 60;
    said.push(words(got));
    near(got * 60, m * 60, 5, `the date of ${X}, in seconds`);
  }
  for (const [m, want] of [[42, 0.45], [46, 1.22], [47.8, 1.79], [50, 2.99]]) near(D.massEdge(since(m)), want, 0.006, `the edge at ${words(m)}`);
  for (const [m, long, wide] of [[42, 1.28, 0.44], [46, 2.11, 0.3]]) {
    near(D.fallen(5.5, since(m)) - D.fallen(4.5, since(m)), long, 0.006, `how long the map is at ${words(m)}`);
    near((R.H * D.fallen(5, since(m))) / 5, wide, 0.006, `how wide it is at ${words(m)}`);
  }
  for (let k = 1; k <= 3000; k += 1) assert.ok(D.shellAt((0.245 * k) / 3000) >= D.shellAt((0.245 * (k - 1)) / 3000), 'the edge only goes outward');
  for (const X of [0.5, 2, 4.6, 5.2, 6.3]) near(D.shellAt(D.massDate(X)), X, 1e-3, `the date of ${X} undone`);
  assert.equal(D.fallen(5, 0), 5, 'nothing has fallen at the turn');
  return said.join(', ');
});

// What every hole weighs at POINT B by the old law, then the switch on.
const weights = (n, detail) => Array.from(R.stateAt(R.makeCycle(0, n, { detail }), 0.85).holeMass);
const before = plant === undefined || /WEIGHT/.test(String(plant[2])) ? [456, 457, 458, 459].flatMap((n) => ['high', 'low'].map((detail) => [n, detail])) : [];
D.MASS.on = false;
const old = before.map(([n, detail]) => weights(n, detail));
D.MASS.on = true;
claim('WEIGHT: every hole weighs at f 0.85 what it did', () => before.forEach(([n, detail], k) => assert.deepEqual(weights(n, detail), old[k], `cycle ${n} at ${detail}`)));

claim('BEFORE: at 35:59 nothing has moved', () => {
  for (const n of [456, 471]) {
    const [off, on] = [false, true].map((mass) => {
      // (Each its own cycle: what is worked out is kept with it.)
      D.MASS.on = mass;
      return R.stateAt(R.makeCycle(0, n, { detail: 'high' }), 35.99 / 60);
    });
    D.MASS.on = true;
    for (const key of ['matterX', 'matterY', 'matterIn', 'gooX', 'gooY', 'gooIn']) assert.ok(off[key].every((v, i) => v === on[key][i]), `universe ${n}: ${key}`);
  }
});

const cycle = R.makeCycle(0, 456, { detail: 'high' });
claim('LEFT: galaxies lit and in no hole, universe 456', () => {
  const said = [];
  for (const [m, want] of [[44, 8397], [46, 6433]]) {
    const { matterIn } = R.stateAt(cycle, m / 60);
    let [left, lit] = [0, 0];
    for (let i = 0; i < cycle.matter.n; i += 1) if (cycle.ignite[i] <= m / 60) {
      lit += 1;
      if (matterIn[i] !== 1) left += 1;
    }
    said.push(`${left} of ${lit} at ${words(m)}`);
    near(left, want, want / 100, `at ${words(m)}`);
  }
  return said.join(', ');
});

claim('SIDE: the near side goes first, row by row alike', () => {
  const sides = Array.from({ length: 40 }, (_, k) => D.massSide({ u: 0, n: 456 + k }));
  assert.ok(sides.includes(1) && sides.includes(-1), 'both sides occur');
  for (const n of [456, 456 + sides.indexOf(-sides[0])]) {
    const one = R.makeCycle(0, n, { detail: 'low' });
    const { coast } = D.drawnIn(one);
    const side = D.massSide(one);
    let was = 0;
    for (let k = 0; k <= 20; k += 1) {
      const x = side === 1 ? k / 20 : 1 - k / 20;
      const dates = [0.02, 0.2, 0.48].map((y) => D.edgeDateAt(coast, x, y));
      assert.ok(dates.every((d) => d === dates[0]), 'as soon at the top as at the bottom');
      assert.ok(dates[0] > was, `cycle ${n}: ${x} goes after what is nearer the dark`);
      was = dates[0];
    }
    assert.ok(one.joins.every((at) => at > 0.6 && at < R.LAST_SWALLOW), 'every hole goes into the edge');
  }
});
process.exit(failed > 0 ? 1 : 0);
