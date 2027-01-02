/**
 * ANOTHER LINE OF CAUSES (`?through=1`, app/lib/backdrops/cyclical/through.ts): the same universe with one cause changed at its start.
 *   1. OFF: as shipped the line is 0, and then every galaxy's number and the pictures of the map are what the code without the line gives, cell for cell; the address asks for 1 or -1 and for nothing else.
 *   2. SAME WEB: in the other lines the web, the old holes, every galaxy's place, kind and dates are the same, and the map is the same picture but for a few cells (a galaxy's heart is sized by its number).
 *   3. OTHER SUNS: every galaxy has another number, in each line its own, and the suns of one of them stand elsewhere.
 *   4. CAUSE: the line below goes by the galaxy that is taken last, which nobody follows and which is the same one at every DETAIL.
 *   5. FOR ALL: asked at another moment, in another order, by another page: the same numbers.
 *   6. WORDS: the corner names the line, and in everybody's it says what it always said.
 * Plants (each must fail its own claim). Run: node Temp/check-omega-through.cjs
 */
'use strict';
const assert = require('node:assert/strict');
const { execFile } = require('node:child_process');
const { engine, random } = require('./THE-VIEW/load.cjs');

const PLANTS = {
  'the switch left on': ['through-switch.ts', 'line: 0 as number', 'line: 1 as number', /OFF/],
  'another number in everybody\'s line too': ['galaxies.ts', 'THROUGH.line === 0 ? own :', 'THROUGH.line === 0 ? hash(own, 1) :', /OFF/],
  'the web goes by the line': ['rails.ts', 'const random = seeded(hash(CYCLICAL_SEED, 4, u, n));', 'const random = seeded(hash(CYCLICAL_SEED, 4, u, n, (globalThis as unknown as { __line: number }).__line));', /SAME WEB/],
  'nothing is changed': ['through.ts', 'line === 0 ? own : hash(own, causeOf(line, u, n))', 'own', /OTHER SUNS/],
  'the first taken, not the last': ['through.ts', 'swallow[i] > swallow[last]', 'swallow[i] < swallow[last]', /CAUSE/],
  'it goes by the clock': ['through.ts', 'return hash(CYCLICAL_SEED, CHOSEN, u, n, line);', 'return hash(CYCLICAL_SEED, CHOSEN, u, n, line, Math.floor(performance.now() * 1000));', /FOR ALL/],
  'the corner says nothing': ['through-switch.ts', "THROUGH.line === 0 ? ''", "THROUGH.line <= 9 ? ''", /WORDS/],
};
const plant = PLANTS[process.env.THROUGH_PLANT ?? ''];
if (process.env.THROUGH_CHILD !== '1') {
  const run = (name) => new Promise((done) => {
    execFile(process.execPath, [__filename], { env: { ...process.env, THROUGH_CHILD: '1', THROUGH_PLANT: name }, encoding: 'utf8', maxBuffer: 1 << 26 }, (error, out, err) => done({ name, code: error ? 1 : 0, out: `${out}${err}` }));
  });
  (async () => {
    const names = ['', ...Object.keys(PLANTS)], all = [];
    await Promise.all([0, 1, 2].map(async () => { while (names.length > 0) all.push(await run(names.shift())); }));
    const clean = all.find((one) => one.name === '');
    process.stdout.write(clean.out);
    let missed = clean.code;
    for (const [name, [, , , want]] of Object.entries(PLANTS)) {
      const { code, out } = all.find((one) => one.name === name);
      const failed = out.split('\n').filter((line) => line.includes('FAIL'));
      const red = code !== 0 && failed.some((line) => want.test(line));
      console.log(`  ${red ? 'red ' : 'MISS'} plant ${name}: ${failed.map((line) => line.trim().slice(5, 110)).join(' | ') || out.slice(-300)}`);
      if (!red) missed += 1;
    }
    if (missed === 0) console.log(`check-omega-through: green, and ${Object.keys(PLANTS).length} plants red`);
    process.exit(missed === 0 ? 0 : 1);
  })();
  return;
}

/** An engine of its own. `old`: with the line taken out of `patchSeed` again, as it was before there was one. */
function stand(old = false) {
  let found = plant === undefined || old;
  const e = engine((file, source) => {
    const name = file.replace(/\\/g, '/');
    if (old && name.endsWith('cyclical/galaxies.ts')) {
      const line = 'const seed = THROUGH.line === 0 ? own : inLine(THROUGH.line, u, n, own);';
      if (source.split(line).length !== 2) throw new Error('the line has no place in galaxies.ts');
      return source.replace(line, () => 'const seed = own;');
    }
    if (old || plant === undefined || !name.endsWith(`cyclical/${plant[0]}`)) return source;
    found = source.split(plant[1]).length === 2;
    return source.replace(plant[1], () => plant[2]);
  });
  const [T, L, G, R, M, D] = ['through-switch', 'through', 'galaxies', 'rails', 'readout', 'drawing-in'].map((name) => e.lib(`cyclical/${name}.ts`));
  assert.ok(found, 'the plant finds its place');
  const [w, h] = [480, 270], values = e.values({ minutes: 60 });
  const line = (v) => { T.THROUGH.line = v; globalThis.__line = v; };
  /** The map at share `f`, in the line there is. */
  const map = (n, f) => {
    const env = { w, h, pointer: null, solids: [], random: random(7), ground: 0, still: false }, px = new Uint32Array(w * h);
    e.clock.now = e.moment(n, f, 60);
    const state = e.O.omegaEngine.init(env, values);
    for (let k = 0; k < 20; k += 1) { e.clock.now += 1000 / 60; e.O.omegaEngine.step(state, values, env); }
    e.O.omegaEngine.render(state, values, px, e.palette, env);
    return { px, cycle: state.cosmos.cycle };
  };
  const [cols, rows] = G.PATCHES;
  /** Every galaxy's number. */
  const numbers = (n) => Uint32Array.from({ length: cols * rows }, (_, i) => G.patchSeed(0, n, i % cols, Math.floor(i / cols)));
  return { ...e, T, L, G, R, M, D, line, map, numbers, cols };
}
const differ = (a, b) => { let n = a.length === b.length ? 0 : Infinity; for (let i = 0; i < a.length && i < b.length; i += 1) if (!Object.is(a[i], b[i])) n += 1; return n; };

const N = 674, FS = [0.2, 0.4, 0.7];
const e = stand(), shipped = e.T.THROUGH.line;
let failed = 0;
const claim = (name, fn) => {
  try {
    console.log(`  ok   ${name}: ${fn()}`);
  } catch (error) {
    failed += 1;
    console.log(`  FAIL ${name}: ${String(error.message).split('\n')[0]}`);
  }
};
e.line(0);
const ours = { numbers: e.numbers(N), maps: FS.map((f) => e.map(N, f)) };

claim('1 OFF', () => {
  assert.equal(shipped, 0, 'the switch is on as the site is shipped');
  for (const [search, want] of [['', 0], ['?through=1', 1], ['?through=-1', -1], ['?through=0', 0], ['?through=2', 0], ['?through', 0], ['?x=1', 0]]) assert.equal(e.T.throughAsked(search), want, `${search} asks for ${e.T.throughAsked(search)}`);
  // (An engine of its own, from the code without the line: in this thread the first one is done with its pictures by then.)
  const was = stand(true);
  assert.equal(differ(was.numbers(N), ours.numbers), 0, 'galaxies have other numbers');
  const cells = FS.map((f, k) => differ(was.map(N, f).px, ours.maps[k].px));
  assert.deepEqual(cells, FS.map(() => 0), `cells of the map that differ: ${cells}`);
  assert.ok(ours.maps.every(({ px }) => px.some((v) => v !== 0)), 'a picture is empty');
  return `${ours.numbers.length} numbers and ${FS.length} pictures of the map, all the same`;
});
claim('2 SAME WEB', () => {
  const said = [];
  for (const line of [1, -1]) {
    e.line(line);
    const other = e.map(N, FS[1]), [a, b] = [ours.maps[1].cycle, other.cycle];
    for (const key of ['ripples', 'ignite', 'tau', 'owner', 'swallow', 'gooSwallow', 'joins']) assert.equal(differ(a[key], b[key]), 0, `line ${line}: ${key} differs`);
    for (const [name, kind] of [['goo', 'goo'], ['matter', 'matter']]) for (const key of ['qx', 'qy', 'px', 'py']) assert.equal(differ(a[kind][key], b[kind][key]), 0, `line ${line}: ${name} ${key} differs`);
    assert.deepEqual(b.holes, a.holes, `line ${line}: other holes`);
    assert.equal(e.D.heaviestOf(b), e.D.heaviestOf(a), `line ${line}: another centre`);
    for (let i = 0; i < 400; i += 1) { const k = i * 41; assert.equal(e.G.specOfDot(b, b.matter, k, 5).kind, e.G.specOfDot(a, a.matter, k, 5).kind, `line ${line}: galaxy ${k} is of another kind`); }
    const cells = differ(ours.maps[1].px, other.px);
    assert.ok(cells <= 30, `line ${line}: ${cells} cells of the map differ`);
    said.push(`${cells}`);
  }
  e.line(0);
  return `the same web, holes, centre, places, kinds and dates; ${said.join(' and ')} cells of ${ours.maps[1].px.length} differ`;
});
claim('3 OTHER SUNS', () => {
  e.line(1);
  const up = e.numbers(N);
  e.line(-1);
  const down = e.numbers(N), all = ours.numbers.length;
  for (const [a, b, what] of [[ours.numbers, up, 'line 1'], [ours.numbers, down, 'line -1'], [up, down, 'the two lines']]) assert.ok(differ(a, b) >= all - 2, `${what}: only ${differ(a, b)} of ${all} galaxies are others`);
  const suns = [ours.numbers[5000], up[5000], down[5000]].map((seed) => { e.G.rememberGalaxy(seed, { kind: 'spiral', heart: null, tilt: 0, size: 1 }); return e.G.enterGalaxy(seed).systems.slice(0, 50).map((s) => `${s.x.toFixed(2)} ${s.y.toFixed(2)} ${s.z.toFixed(2)}`); });
  for (const [a, b] of [[0, 1], [0, 2], [1, 2]]) assert.ok(suns[a].length === 50 && suns[a].filter((one) => suns[b].includes(one)).length === 0, 'suns stand where they stood');
  e.line(0);
  return `${all} galaxies, each with another number in each line; of 50 suns none stands where it stood`;
});
claim('4 CAUSE', () => {
  const said = [];
  for (const n of [N, 675, 4110]) {
    const last = e.L.lastTaken(0, n), { swallow } = e.R.patchRailsOf(e.R.makeCycle(0, n, { detail: 'high' }));
    let later = 0;
    for (let i = 0; i < swallow.length; i += 1) if (swallow[i] < Infinity && swallow[i] > swallow[last]) later += 1;
    assert.ok(swallow[last] < Infinity && later === 0, `universe ${n}: ${later} galaxies are taken after it`);
    e.line(0);
    assert.equal(e.L.causeOf(-1, 0, n), e.G.patchSeed(0, n, last % e.cols, Math.floor(last / e.cols)), `universe ${n}: the cause is not its number`);
    // (And the line below that one goes by the same galaxy as line -1 has it.)
    const two = e.L.causeOf(-2, 0, n);
    e.line(-1);
    assert.equal(two, e.G.patchSeed(0, n, last % e.cols, Math.floor(last / e.cols)), `universe ${n}: line -2 does not follow from line -1`);
    e.line(0);
    const s = Math.floor(swallow[last] * 3600);
    said.push(`${n}: ${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`);
  }
  return `the last one goes at ${said.join(', ')}`;
});
claim('5 FOR ALL', () => {
  const at = [[1, N], [-1, N], [1, 675], [-1, 675], [1, N]], ask = (x, list) => list.map(([line, n]) => { x.line(line); const v = x.G.patchSeed(0, n, 31, 17); x.line(0); return v; });
  const first = ask(e, at);
  assert.equal(first[0], first[4], 'asked again it is another');
  assert.equal(new Set(first).size, 4, 'two lines or two universes have the same number');
  const other = stand();
  other.clock.now = 123_456_789;
  assert.deepEqual(ask(other, at.slice().reverse()).reverse(), first, 'another page has other numbers');
  return 'again, in another order and on another page the same';
});
claim('6 WORDS', () => {
  const at = e.moment(N, 0.4, 60), title = (line) => { e.line(line); const said = e.M.readoutAt(at, 60, null, 2).title; e.line(0); return said; };
  assert.equal(title(0), `CYCLICAL OMEGA · CYCLE ${N} · FRICTION`);
  assert.equal(title(1), `CYCLICAL OMEGA · CYCLE ${N} · LINE 1 · FRICTION`);
  assert.equal(title(-1), `CYCLICAL OMEGA · CYCLE ${N} · LINE -1 · FRICTION`);
  assert.ok(e.T.THROUGH_REAL.chosen.some((one) => one.includes('CANNOT BE READ')) && e.T.throughWords(1, 100).includes('OTHER SUNS') && e.T.throughWords(-1, 100).includes('THE LAST GALAXY'), 'the top line does not say what the cause is');
  return title(1);
});
process.exit(failed === 0 ? 0 : 1);
