/**
 * CYCLICAL OMEGA's fate-to-stage piece (app/lib/backdrops/cyclical/fate.ts, push 3: a galaxy looks its dot's age), held from
 * fates this check builds itself and from a real cycle:
 *   1. before ignite 'unlit', age 0; from swallow on 'swallowed' (its age: what it had at that moment);
 *   2. age rises with f from ignite until the glow is all red and holds at 1 after, always inside 0..1;
 *   3. the stage boundaries are exact, at the named ages (YOUNG_TO, BURNING_TO, FADING_TO), the later stage owning
 *      the boundary; the named ages are in order;
 *   4. never lit and never swallowed; a NaN f or a NaN fate gives a stated answer, never NaN;
 *   5. a real cycle (makeCycle, compiled in memory here): every matter dot's stage over f 0..1 only moves forward;
 *   6. the words: upper case, only the site's characters, at most WORDS_MOST, the stage word first;
 *   8. THE LONG RED GLOW (Luke, 2026-12-22): the age is what is left of the galaxy's light, and that is gas turning into three sorts of
 *      star, each burning for its own time: worked out again here a birth at a time, it is the same curve; it never falls to nothing.
 *      (Until then age was the share of one burn time gone, a straight line; sections 1 to 3 held that and now ask `ageOf`.)
 *   7. pure (frozen inputs, same answers twice), and fateAt / stageInto allocate nothing (1M calls, heap within slack).
 * fate.ts is transpiled in memory (no files written). FATE_SRC names another source to test (the mutate script's plants).
 * rails.ts is compiled into a temp folder that is removed after.
 * Run: node Temp/check-cyclical-fate.cjs
 */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const v8 = require('node:v8');
const vm = require('node:vm');
const ts = require('typescript');

const ROOT = path.join(__dirname, '..');
const SRC = process.env.FATE_SRC || path.join(ROOT, 'app', 'lib', 'backdrops', 'cyclical', 'fate.ts');
const js = ts.transpileModule(fs.readFileSync(SRC, 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 } }).outputText;
const mod = { exports: {} };
new Function('module', 'exports', 'require', js)(mod, mod.exports, () => {
  throw new Error('fate.ts must import types only (PORTABLE: FATE)');
});
const F = mod.exports;

/** rails.ts and what it imports, compiled to a temp folder and loaded (only the check does this, never fate.ts). */
function loadRails() {
  const out = fs.mkdtempSync(path.join(os.tmpdir(), 'fate-rails-'));
  try {
    const entry = path.join(ROOT, 'app', 'lib', 'backdrops', 'cyclical', 'rails.ts');
    const program = ts.createProgram([entry], {
      outDir: out,
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2020,
      moduleResolution: ts.ModuleResolutionKind.NodeJs,
      skipLibCheck: true,
      esModuleInterop: true,
      noEmitOnError: false,
    });
    program.emit();
    const find = (dir) => {
      for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
        const p = path.join(dir, e.name);
        if (e.isDirectory()) {
          const r = find(p);
          if (r) return r;
        } else if (e.name === 'rails.js') return p;
      }
      return null;
    };
    const file = find(out);
    assert.ok(file, 'rails.js compiled');
    return require(file);
  } finally {
    // Loaded modules stay in memory; the files are not needed after the require.
    fs.rmSync(out, { recursive: true, force: true });
  }
}

const fate = (ignite, tau, swallow = Infinity) => ({ ignite, tau, swallow });
const ORDER = F.STAGES;
const rank = (s) => ORDER.indexOf(s);
const EPS = 1e-9;
/** How many burn times after first light a galaxy has this age (the curve turned round). */
const sinceAge = (age) => {
  let [lo, hi] = [0, 32];
  for (let k = 0; k < 80; k += 1) if (F.ageOf((lo + hi) / 2) < age) lo = (lo + hi) / 2;
  else hi = (lo + hi) / 2;
  return hi;
};

// Constants: named, in order, stage list as the brief says.
assert.deepEqual([...F.STAGES], ['unlit', 'young', 'burning', 'fading', 'spent', 'swallowed']);
assert.ok(0 < F.YOUNG_TO && F.YOUNG_TO < F.BURNING_TO && F.BURNING_TO < F.FADING_TO && F.FADING_TO <= 1, '3: the shares are in order and inside 0..1');
assert.ok(F.TAU_LEAST > 0 && Number.isFinite(F.TAU_LEAST));

// 1. Before ignite, after swallow.
{
  const d = fate(0.3, 0.05, 0.6); // (six burn times from first light: all red by then)
  for (const f of [0, 0.1, 0.2999]) {
    const r = F.stageOf(d, f);
    assert.equal(r.stage, 'unlit', `1: f=${f} is unlit`);
    assert.equal(r.age, 0, '1: unlit age 0');
  }
  assert.equal(F.stageOf(d, 0.3).stage, 'young', '1: ignition itself is young');
  const at = F.stageOf(d, 0.6);
  assert.equal(at.stage, 'swallowed', '1: swallow itself is swallowed');
  const held = F.stageOf(d, 0.5999999).age;
  assert.ok(Math.abs(at.age - 1) < EPS && Math.abs(held - 1) < 1e-4, `1: swallowed age is what it had then (here 1: all red first); ${at.age}`);
  assert.equal(F.stageOf(d, 1).stage, 'swallowed');
  assert.equal(F.stageOf(d, 1).age, at.age, '1: age holds after swallowing');
  // Swallowed while young: the age it had.
  const young = fate(0.3, 0.1, 0.31);
  assert.ok(Math.abs(F.stageOf(young, 0.9).age - F.ageOf(0.1)) < 1e-6 && F.ageOf(0.1) < F.YOUNG_TO, '1: swallowed young keeps its young age');
  // Swallowed before it lit: age 0.
  const early = fate(0.5, 0.1, 0.2);
  assert.deepEqual([F.stageOf(early, 0.3).stage, F.stageOf(early, 0.3).age], ['swallowed', 0], '1: swallowed unlit: age 0');
  assert.deepEqual([F.stageOf(early, 0.1).stage, F.stageOf(early, 0.1).age], ['unlit', 0]);
}

// 2. Age rises with f, holds after, stays 0..1.
{
  const red = sinceAge(1);
  assert.ok(red > 2 && red < 8, `2: all red after ${red.toFixed(2)} burn times`);
  for (const d of [fate(0.3, 0.1), fate(0.25, 0.03), fate(0.5, 0.2), fate(0, 0.5)]) {
    let prev = -1;
    for (let k = 0; k <= 2000; k += 1) {
      const f = k / 2000;
      const a = F.stageOf(d, f).age;
      assert.ok(a >= 0 && a <= 1, `2: age ${a} inside 0..1`);
      assert.ok(a >= prev, `2: age never falls (f=${f})`);
      prev = a;
    }
    const mid = d.ignite + d.tau / 2;
    if (mid < 1) {
      assert.ok(Math.abs(F.stageOf(d, mid).age - F.ageOf(0.5)) < 1e-6, '2: half a burn time in, the age the curve has there');
      assert.ok(F.stageOf(d, d.ignite + d.tau * 0.25).age < F.stageOf(d, d.ignite + d.tau * 0.75).age, '2: rises strictly inside tau');
    }
    if (d.ignite + red * d.tau < 1) {
      assert.equal(F.stageOf(d, d.ignite + red * d.tau + 1e-6).age, 1);
      assert.equal(F.stageOf(d, 1).age, 1, '2: holds at 1 after');
    }
  }
}

// 3. Exact boundaries: a hair of time either side of the moment the curve reaches each age.
{
  const ignite = 0.25;
  const tau = 0.125;
  const d = fate(ignite, tau);
  const at = (age) => F.stageOf(d, ignite + sinceAge(age) * tau + 1e-9);
  const justBefore = (age) => F.stageOf(d, ignite + sinceAge(age) * tau - 1e-9);
  assert.equal(F.stageOf(d, ignite).stage, 'young');
  assert.equal(justBefore(F.YOUNG_TO).stage, 'young');
  assert.equal(at(F.YOUNG_TO).stage, 'burning', '3: YOUNG_TO is the start of burning');
  assert.equal(justBefore(F.BURNING_TO).stage, 'burning');
  assert.equal(at(F.BURNING_TO).stage, 'fading', '3: BURNING_TO is the start of fading');
  assert.equal(justBefore(F.FADING_TO).stage, 'fading');
  assert.equal(at(F.FADING_TO).stage, 'spent', '3: FADING_TO is the start of spent');
  assert.equal(at(F.FADING_TO).age, 1);
  assert.equal(F.stageOf(d, 1).stage, 'spent');
  // The stage is read off the age it says, wherever on the curve.
  for (let k = 0; k <= 4000; k += 1) {
    const r = F.stageOf(d, ignite + (k / 4000) * 6 * tau);
    const want = r.age < F.YOUNG_TO ? 'young' : r.age < F.BURNING_TO ? 'burning' : r.age < F.FADING_TO ? 'fading' : 'spent';
    assert.equal(r.stage, want, `3: age ${r.age} is ${want}`);
  }
  // The same at a tiny tau, so the burn times (not seconds) are what matter.
  const tiny = fate(0.4, 0.002);
  assert.equal(F.stageOf(tiny, 0.4 + 0.002 * sinceAge(F.BURNING_TO) + 1e-7).stage, 'fading');
  assert.equal(F.stageOf(tiny, 0.4 + 0.002 * sinceAge(F.BURNING_TO) - 1e-7).stage, 'burning');
}

// 4. Never lit, never swallowed, junk.
{
  const never = fate(Infinity, 0.1);
  for (const f of [0, 0.5, 1, Infinity]) assert.deepEqual([F.stageOf(never, f).stage, F.stageOf(never, f).age], ['unlit', 0], '4: never lit stays unlit');
  assert.match(F.stageOf(never, 0.5).words, /^UNLIT/);
  assert.equal(F.stageOf(fate(0.3, 0.1, Infinity), 1).stage, 'spent', '4: never swallowed, it ends in the red glow and stays there');
  assert.equal(F.stageOf(fate(Infinity, 0.1, 0.5), 0.9).stage, 'swallowed', '4: never lit but swallowed');
  assert.equal(F.stageOf(fate(0.3, 0.1), Infinity).stage, 'spent', '4: f = Infinity is the far end');
  assert.equal(F.stageOf(fate(-0.1, 0.5), 0).stage, 'young', '4: ignited before the cycle: lit from the start');

  const sane = (r, what) => {
    assert.ok(Number.isFinite(r.age) && r.age >= 0 && r.age <= 1, `4: ${what}: age ${r.age} is a number inside 0..1`);
    assert.ok(F.STAGES.includes(r.stage), `4: ${what}: a real stage`);
    assert.ok(!/NaN|undefined|Infinity/.test(r.words), `4: ${what}: no junk in the words: ${r.words}`);
  };
  const junk = [NaN, undefined, -Infinity, Infinity, -1, 0];
  for (const ignite of [NaN, ...junk]) for (const tau of junk) for (const swallow of [NaN, undefined, -1, 0.5, Infinity]) for (const f of [NaN, undefined, 0, 0.5, 1, 7, -3, Infinity, -Infinity]) {
    sane(F.stageOf({ ignite, tau, swallow }, f), `fate ${ignite}/${tau}/${swallow} f ${f}`);
  }
  // The stated answers.
  assert.deepEqual([F.stageOf(fate(0.3, 0.1), NaN).stage, F.stageOf(fate(0.3, 0.1), NaN).age], ['unlit', 0], '4: NaN f reads as the start');
  assert.equal(F.stageOf(fate(NaN, 0.1), 0.9).stage, 'unlit', '4: NaN ignite is never lit');
  assert.equal(F.stageOf(fate(0.3, 0.1, NaN), 0.9).stage, 'spent', '4: NaN swallow is never swallowed');
  assert.equal(F.stageOf(fate(0.3, NaN), 0.3 + 1e-3).stage, 'spent', '4: NaN tau burns out at once');
  assert.equal(F.stageOf(fate(0.3, 0), 0.3 + 1e-3).stage, 'spent', '4: tau 0 burns out at once');
  assert.equal(F.stageOf(fate(0.3, 0), 0.2999).stage, 'unlit');
}

// 5. A real cycle: every matter dot only moves forward through the stages.
{
  const R = loadRails();
  let checked = 0;
  for (const [u, n] of [[0, 5], [0, 6], [1, 2]]) {
    const cycle = R.makeCycle(u, n, { detail: 'low' });
    const place = F.newPlace();
    const d = F.newFate();
    const seen = new Set();
    const STEPS = 400;
    for (let i = 0; i < cycle.ignite.length; i += 1) {
      F.fateAt(cycle, i, d);
      let prev = 0;
      let prevAge = 0;
      for (let k = 0; k <= STEPS; k += 1) {
        const f = k / STEPS;
        F.stageIntoBuf(place, d, f);
        const r = rank(place.stage);
        assert.ok(r >= prev, `5: dot ${i} of cycle ${n} went back from ${ORDER[prev]} to ${place.stage} at f=${f}`);
        assert.ok(place.age >= 0 && place.age <= 1 && Number.isFinite(place.age));
        if (place.stage !== 'swallowed') assert.ok(place.age >= prevAge, `5: dot ${i} aged backwards at f=${f}`);
        if (place.stage !== 'swallowed') prevAge = place.age;
        prev = r;
        seen.add(place.stage);
      }
      checked += 1;
    }
    for (const s of ['unlit', 'burning', 'swallowed']) assert.ok(seen.has(s), `5: a real cycle shows ${s} somewhere`);
    assert.ok(seen.has('spent') && seen.has('fading'), '5: a real cycle has galaxies all red, and some on the way');
  }
  assert.ok(checked > 500, `5: ${checked} dots walked`);
}

// 6. Words.
{
  const ALLOWED = /^[A-Z0-9 ·.,]+$/;
  const cases = [];
  for (const d of [fate(0.3, 0.1, 0.9), fate(0.25, 0.03), fate(0.5, 0.2), fate(Infinity, 0.1), fate(0.1, 0.0001, 0.95), fate(0, 5), fate(0, 0.4)]) for (let k = 0; k <= 400; k += 1) cases.push([d, k / 400]);
  for (const f of [2, 50, 1e6, 1e12, Infinity]) cases.push([fate(0, 5), f]);
  const stagesSeen = new Set();
  for (const [d, f] of cases) {
    const r = F.stageOf(d, f);
    stagesSeen.add(r.stage);
    assert.equal(r.words, r.words.toUpperCase(), '6: upper case');
    assert.match(r.words, ALLOWED, `6: only the site's characters: ${r.words}`);
    assert.ok(r.words.length <= F.WORDS_MOST && r.words.length > 0, `6: ${r.words.length} chars (${r.words})`);
    // (The last stage's word is RED GLOW since 2026-12-22: SPENT said it had gone out, and none does.)
    assert.ok(r.words.startsWith(r.stage === 'spent' ? 'RED GLOW' : r.stage.toUpperCase()) && !r.words.includes('SPENT'), `6: stage word first: ${r.words}`);
  }
  for (const s of ORDER) assert.ok(stagesSeen.has(s), `6: ${s} was worded`);
  assert.equal(F.stageOf(fate(0.25, 1), 0.75).words, 'BURNING · 50.0 BILLION YEARS IN', '6: the example label, exactly');
  assert.equal(F.stageOf(fate(0.25, 0.1), 0.75).words, 'RED GLOW · 50.0 BILLION YEARS IN', '6: and an old one');
  assert.equal(F.yearsOf(2.1e9), '2.1 BILLION YEARS');
  assert.equal(F.yearsOf(340e6), '340.0 MILLION YEARS');
  assert.equal(F.yearsOf(12000), '12,000 YEARS');
  assert.equal(F.yearsOf(NaN), '0 YEARS');
}

// 7. Pure, and no allocation.
{
  const frozen = Object.freeze(fate(0.3, 0.1, 0.8));
  const a = JSON.stringify(F.stageOf(frozen, 0.35));
  assert.equal(JSON.stringify(F.stageOf(frozen, 0.35)), a, '7: same answer twice');
  assert.deepEqual(frozen, { ignite: 0.3, tau: 0.1, swallow: 0.8 }, '7: input untouched');
  const cols = Object.freeze({ ignite: new Float32Array([0.3, Infinity]), tau: new Float32Array([0.1, 0.1]), swallow: new Float32Array([0.8, 0.5]) });
  // Typed arrays cannot be frozen with data; the columns are checked by value instead.
  const before = [cols.ignite.slice(), cols.tau.slice(), cols.swallow.slice()];
  const out = F.newFate();
  assert.equal(F.fateAt(cols, 0, out), out, '7: fateAt returns the object it wrote');
  assert.equal(out[F.IGNITE_AT], Math.fround(0.3));
  assert.equal(out[F.TAU_AT], Math.fround(0.1));
  assert.equal(out[F.SWALLOW_AT], Math.fround(0.8));
  assert.deepEqual(F.fateOf(out), { ignite: Math.fround(0.3), tau: Math.fround(0.1), swallow: Math.fround(0.8) }, '7: fateOf is the same fate as an object');
  F.fateAt(cols, 1, out);
  assert.equal(out[F.IGNITE_AT], Infinity);
  assert.equal(F.stageIntoBuf(F.newPlace(), out, 0.7).stage, 'swallowed', '7: stageIntoBuf reads what fateAt wrote');
  assert.deepEqual([cols.ignite, cols.tau, cols.swallow].map((c) => Array.from(c)), before.map((c) => Array.from(c)), '7: columns untouched');
  const p = F.newPlace();
  const snap = JSON.stringify(frozen);
  F.stageInto(p, frozen, 0.5);
  assert.equal(JSON.stringify(frozen), snap);

  v8.setFlagsFromString('--expose-gc');
  const gc = vm.runInNewContext('gc');
  const N = 4096;
  const ignite = new Float32Array(N);
  const tau = new Float32Array(N);
  const swallow = new Float32Array(N);
  for (let i = 0; i < N; i += 1) {
    ignite[i] = 0.25 + (i % 64) / 128;
    tau[i] = 0.01 + (i % 17) / 100;
    swallow[i] = i % 5 === 0 ? 0.6 + (i % 7) / 40 : Infinity;
  }
  const columns = { ignite, tau, swallow };
  const dot = F.newFate();
  const place = F.newPlace();
  const clock = new Float64Array(1);
  const grow = (body) => {
    gc();
    let prev = process.memoryUsage().heapUsed;
    let up = 0;
    for (let i = 0; i < 1_000_000; i += 1) {
      body(i);
      if (i % 1000 === 999) {
        const now = process.memoryUsage().heapUsed;
        if (now > prev) up += now - prev;
        prev = now;
      }
    }
    return up;
  };
  const run = () =>
    grow((i) => {
      F.fateAt(columns, i & 4095, dot);
    });
  run();
  const control = grow(() => {});
  const used = run();
  assert.ok(used <= control + 1_000_000, `7: fateAt grew the heap by ${used} bytes over 1M calls (control ${control})`);
  // stageIntoBuf writes doubles into a Place's fields: measured and printed, not claimed free.
  const runStage = () =>
    grow((i) => {
      clock[0] = (i & 1023) / 1023;
      F.stageIntoBuf(place, dot, clock[0]);
    });
  runStage();
  console.log(`7: stageIntoBuf heap growth over 1M calls: ${runStage()} bytes (fateAt: ${used}, control: ${control})`);
}

// 8. The long red glow, worked out again a birth at a time.
{
  const STEP = 1 / 4000;
  let gas = 1;
  let left = 1;
  const born = F.GLOW.stars.map(() => 0);
  let most = 0;
  assert.ok(Math.abs(F.GLOW.stars.reduce((t, s) => t + s.part, 0) - 1) < 1e-9, '8: the three sorts are all of every birth');
  for (let k = 0; k <= 8 * 4000; k += 1) {
    const x = k * STEP;
    if (k % 100 === 0) {
      most = Math.max(most, Math.abs(F.leftAt(x) - left));
      assert.ok(Math.abs(F.gasAt(x) - gas) < 2e-3, `8: the gas after ${x} burn times`);
    }
    const birth = gas * (1 - Math.exp(-STEP / F.GLOW.gasLong));
    gas -= birth;
    F.GLOW.stars.forEach((s, j) => { born[j] = born[j] * Math.exp(-STEP / s.long) + birth * s.part; });
    left = gas + born.reduce((a, b) => a + b, 0);
  }
  assert.ok(most < 5e-3, `8: what is left is its gas and its unburnt stars (${most.toFixed(4)} off at most)`);
  // How fast it burns is how fast what is left goes; gas does not burn, so it starts at nothing and rises first.
  for (const x of [0.2, 0.7, 1.5, 3, 6]) assert.ok(Math.abs(F.burnAt(x) - (F.leftAt(x - 1 / 32) - F.leftAt(x + 1 / 32)) * 16) < 0.01, `8: the burn after ${x} burn times`);
  // The rule: none goes dark by itself. The longest life a dot has is under 30 burn times (0.8 of the cycle at the quickest burn).
  assert.ok(F.leftAt(8) > 0.12 && F.leftAt(16) > 0.09, `8: the red ones still shine (${F.leftAt(8).toFixed(2)} left after 8 burn times, ${F.leftAt(16).toFixed(2)} after 16)`);
  assert.ok(F.gasAt(2.4) < 0.0501 && F.gasAt(2.3) > 0.05, '8: the blue ends 2.4 burn times in (no more nebulae)');
}

console.log('check-cyclical-fate: OK');
