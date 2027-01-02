/*
 * THE MAP'S STEP (`cyclical/rails.ts` `advance`, `cyclical/sim.ts` `stepPane`): no galaxy is placed oftener than can be seen.
 *   1 a second and a third step before the picture is drawn move nothing; the next picture's step does, and so does one that comes a beat later though nothing was drawn
 *   2 galaxies at rest on the web wait one picture at most: each stands within a fiftieth of a cell of its true place, what falls into a hole exactly at it, what is left and burns as the whole has it
 *   3 seen from near, where a fiftieth of a cell is soon gone, none waits
 *   4 held still, every one stands exactly where the whole cycle worked out afresh has it
 * Run: node Temp/check-omega-step-once.cjs [--only 1,2] [--plants]
 */
'use strict';
const assert = require('node:assert/strict'), { spawnSync } = require('node:child_process'), L = require('./THE-VIEW/load.cjs');
const argv = process.argv.slice(2), plant = argv.includes('--plant') ? argv[argv.indexOf('--plant') + 1] : null;
/** name: [file, what is there, what is put there, the claim that must catch it] */
const PLANTS = {
  twice: ['cyclical/sim.ts', 'const again = state.undrawn === true &&', 'const again = (state.undrawn as unknown) === 7 &&', '1'],
  frozen: ['cyclical/sim.ts', 'const AGAIN_MS = 5;', 'const AGAIN_MS = 5000;', '1'],
  forgotten: ['cyclical/rails.ts', 'const waits = half ? part & 1 : 2;', 'const waits = half ? 1 : 2;', '2'],
  falling: ['cyclical/rails.ts', 'if ((i & 1) === waits && left >= FALL) {', 'if ((i & 1) === waits && left > 0) {', '2'],
  lost: ['cyclical/rails.ts', '      potential += state.potential[i];\n', '', '2'],
  near: ['cyclical/rails.ts', '* slice.cells < HALF.cells', '* 1 < HALF.cells', '3'],
};
const edit = plant === null ? null : (file, text) => {
  const [where, from, to] = PLANTS[plant];
  if (!file.replace(/\\/g, '/').endsWith(where)) return text;
  assert.equal(text.split(from).length, 2, `the plant ${plant} finds its place ${text.split(from).length - 1} times`);
  return text.replace(from, () => to);
};
const own = L.engine(edit), R = own.lib('cyclical/rails.ts'), { trueRails } = own.lib('cyclical/drawing-out.ts');
const BEAT = 1000 / 60, [w, h] = [600, 323], [wide, tall] = [1, 0.5], near = (d, span) => d - span * Math.round(d / span);
/** The map as a visitor has it at share `f` of universe `N`'s hour; `go(ms)` steps it once at that many ms after, and draws it. */
function open(N, f) {
  const env = { w, h, pointer: null, solids: [], random: L.random(7), ground: 0 }, values = own.values({ minutes: 10 }), px = new Uint32Array(w * h), from = own.moment(N, f, 10);
  own.clock.now = from;
  const state = own.V.surveyEngine.init(env, values), { root } = state.cosmos;
  root.cam = { x: 0.5, y: 0.25, z: 1 / own.spreadAt(f), lift: 0 };
  root.camTo = { ...root.cam };
  root.roamed = true;
  const draw = () => own.V.surveyEngine.render(state, values, px, own.palette, env);
  const go = (ms, drawn = true) => { own.clock.now = from + ms; own.V.surveyEngine.step(state, values, env); if (drawn) draw(); };
  return { state, go, draw, rails: () => trueRails(state.cosmos.rails), cycle: () => state.cosmos.cycle };
}
const SCENES = [[3950, 0.566], [3950, 0.3], [3927, 0.51], [505, 0.68]];
/** The farthest any galaxy stands from where the whole cycle has it now (the map's own measure): those at rest, those that fall; and how the sums differ. */
function off(one) {
  const rails = one.rails(), cycle = one.cycle(), whole = R.stateAt(cycle, rails.f);
  let rest = 0, falls = 0, falling = 0;
  for (let i = 0; i < cycle.matter.n; i += 1) {
    const d = Math.hypot(near(rails.matterX[i] - whole.matterX[i], wide), near(rails.matterY[i] - whole.matterY[i], tall)), left = cycle.swallow[i] - rails.t;
    assert.equal(rails.matterIn[i], whole.matterIn[i], `galaxy ${i}: taken or not`);
    if (left >= R.FALL) rest = Math.max(rest, d);
    else { falls = Math.max(falls, d); if (left > 0) falling += 1; }
  }
  return { rest, falls, falling, left: Math.abs(rails.potentialLeft - whole.potentialLeft), burn: Math.abs(rails.frictionNow - whole.frictionNow) };
}
/** Which share of the galaxies outside the holes a step placed anew: each is marked first, and whoever still has the mark was not. (Marked ones get their own back.) */
function placed(one, step) {
  const rails = one.rails(), cycle = one.cycle(), kept = rails.friction.slice();
  rails.friction.fill(-7);
  step();
  let many = 0, out = 0;
  for (let i = 0; i < cycle.matter.n; i += 1) {
    const marked = rails.friction[i] === -7;
    if (rails.matterIn[i] !== 1) { out += 1; if (!marked) many += 1; }
    if (marked) rails.friction[i] = kept[i];
  }
  return many / out;
}
const claims = {
  1() {
    for (const [N, f] of SCENES) {
      const one = open(N, f), said = `universe ${N} at ${f}`;
      for (let q = 1; q <= 8; q += 1) one.go(q * BEAT);
      one.go(9 * BEAT, false);
      const at = one.rails().f;
      for (const late of [1, 2.4]) { const again = placed(one, () => one.go(9 * BEAT + late, false)); assert.equal(again, 0, `${said}: a step ${late} ms after another, nothing drawn between, placed ${(100 * again).toFixed(0)} in 100 anew`); }
      assert.equal(one.rails().f, at);
      assert.ok(placed(one, () => one.go(10 * BEAT, false)) > 0.3, `${said}: a beat later, though nothing was drawn, it stood still`);
      one.draw();
      assert.ok(placed(one, () => one.go(10 * BEAT + 3, false)) > 0.3, `${said}: drawn, and the next step moved nothing`);
    }
    return `${SCENES.length} skies: the second and third step of a picture place none, the next picture's does`;
  },
  2() {
    let [rest, falls, falling, left, burn, waited] = [0, 0, 0, 0, 0, 0];
    for (const [N, f] of SCENES) {
      // (Two rides of the same sky: in one it is only counted who waits, for the count marks them.)
      const count = open(N, f);
      for (let q = 1; q <= 20; q += 1) { if (placed(count, () => count.go(q * BEAT, false)) < 0.75) waited += 1; count.draw(); }
      const one = open(N, f), cells = Math.max(w / wide, h / tall) / own.spreadAt(f);
      for (let q = 1; q <= 90; q += 1) {
        // (Now and then a picture comes late and takes two steps.)
        one.go(q * BEAT, q % 7 !== 3);
        if (q % 7 === 3) one.go(q * BEAT + 2.4);
        if (q % 10 > 1) continue;
        const now = off(one), said = `universe ${N} at ${f}, picture ${q}`;
        rest = Math.max(rest, now.rest * cells); falls = Math.max(falls, now.falls * cells); falling += now.falling; left = Math.max(left, now.left); burn = Math.max(burn, now.burn);
        assert.ok(now.rest * cells < 0.021, `${said}: a galaxy at rest stands ${(now.rest * cells).toFixed(4)} cells off`);
        assert.ok(now.falls * cells < 1e-3, `${said}: one that falls stands ${(now.falls * cells).toFixed(4)} cells off`);
        assert.ok(now.left < 2e-5 && now.burn < 1e-3, `${said}: what is left differs by ${now.left.toExponential(1)}, what burns by ${now.burn.toExponential(1)}`);
      }
    }
    assert.ok(waited >= 60, `only ${waited} of 80 pictures had galaxies waiting: nothing is saved`);
    assert.ok(falling > 20, `only ${falling} seen falling: nothing is proved of them`);
    return `at rest ${rest.toFixed(4)} cells off at most, falling ${falls.toFixed(5)} (${falling} seen), what is left ${left.toExponential(1)}, what burns ${burn.toExponential(1)}; half of them waiting in ${waited} of 80 pictures`;
  },
  3() {
    // (Nearer and nearer, straight at the law: at some nearness the way of one picture is a fiftieth of a cell, and from there on all are placed.)
    const [N, f] = SCENES[0], cycle = open(N, f).cycle(), next = f + BEAT / 600000;
    const half = (cells) => { const rails = R.stateAt(cycle, f); rails.friction.fill(-7); R.advance(cycle, rails, next, { part: 0, parts: 16, cells }); return rails.friction.some((p) => p === -7); };
    assert.ok(half(700), 'the whole map: none waits');
    assert.ok(!half(1e7), 'so near that a picture moves it far, and still they wait');
    assert.ok(!half(undefined), 'nobody said how near, and they wait');
    let [low, high] = [700, 1e7];
    while (high / low > 1.01) { const mid = Math.sqrt(low * high); if (half(mid)) low = mid; else high = mid; }
    // (The true way of the fastest between the two moments, at that nearness.)
    const [a, b] = [R.stateAt(cycle, f), R.stateAt(cycle, next)]; let most = 0;
    for (let i = 0; i < cycle.matter.n; i += 1) if (cycle.swallow[i] - b.t >= R.FALL) most = Math.max(most, Math.hypot(near(b.matterX[i] - a.matterX[i], wide), near(b.matterY[i] - a.matterY[i], tall)));
    assert.ok(most * low < 0.025, `where the last still wait, the fastest goes ${(most * low).toFixed(3)} cells in a picture`);
    return `they wait up to ${low.toFixed(0)} cells to the map's width (the whole map has some 600), where the fastest goes ${(most * low).toFixed(4)} cells in a picture`;
  },
  4() {
    for (const [N, f] of SCENES) {
      const one = open(N, f);
      for (let q = 1; q <= 9; q += 1) one.go(q * BEAT);
      for (let q = 0; q < 2; q += 1) one.go(9 * BEAT);
      const now = off(one);
      assert.ok(now.rest === 0 && now.falls === 0, `universe ${N} at ${f}, held still: ${now.rest} and ${now.falls} off`);
    }
    return `${SCENES.length} skies held still: every galaxy exactly where the cycle worked out afresh has it`;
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
for (const n of (argv.includes('--only') ? argv[argv.indexOf('--only') + 1] : '1,2,3,4').split(',')) {
  try { console.log(`ok  ${n}: ${claims[n]()}`); } catch (e) { red += 1; console.log(`RED ${n}: ${e.code === 'ERR_ASSERTION' ? e.message.split('\n')[0] : `crashed: ${e.stack}`}`); }
}
console.log(red ? 'RED' : 'GREEN');
process.exit(red ? 1 : 0);
