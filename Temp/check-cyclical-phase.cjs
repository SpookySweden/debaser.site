/**
 * CYCLICAL OMEGA's phase layer (app/lib/backdrops/cyclical/phase-layer.ts, SPEC-starfield-3.md "The phase layer"), held:
 *   1. HOME follows like any galaxy with homeFollows, which is how OMEGA asks (Luke, 2026-12-22: "It goes like any other"); without it
 *      it is neutral in every stage and at POINT B (deep-equal to own, age undefined, stepped true);
 *   2. unlit is the DARK end (systems its own for C8's blueprint, glow 0, holes min, age undefined); young is the brightest, BRIGHTER than the reader's
 *      own (push 3b: a newborn's systems and glow at their tops, holes fewer), back to the reader's own where the lift runs out
 *      (LIFT_TO); from young on, monotone: holes up, systems, glow, far stars, band and nebulae down, through young -> burning
 *      -> fading -> spent; spent is THE LONG RED GLOW (Luke, 2026-12-22; ash until then): a little below the reader's own and never
 *      under half of it, holes a little above; fading, spent and swallowed in SKY colours;
 *      swallowed is the hole-dominated end (holes at max, systems at min, glow at min);
 *   3. own is never written (frozen) and each value out is inside its knob's range and step (ranges read from def.ts, the
 *      sky's three included);
 *   4. POINT B: stepped false for every non-home galaxy (true otherwise);
 *   5. age is clamped 0..1 and given on as RED_AGE of itself (the hottest suns of the red glow stay orange; swallowed = 1; NaN = undefined);
 *   6. weights agree with AGE_DWARFS / AGE_HOLES (constants read from starfieldplus/sim.ts) and with ageStars's real count;
 *   7. junk (unknown stage, NaN age, null at, bad n) gives the stated neutral answer and never throws.
 * The module is transpiled in memory. PHASE_SRC names another source to test (the mutate script's plants).
 * Run: node Temp/check-cyclical-phase.cjs
 */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const ts = require('typescript');

const ROOT = path.join(__dirname, '..');
const SRC = process.env.PHASE_SRC || path.join(ROOT, 'app', 'lib', 'backdrops', 'cyclical', 'phase-layer.ts');
const js = ts.transpileModule(fs.readFileSync(SRC, 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 } }).outputText;
const mod = { exports: {} };
new Function('module', 'exports', js)(mod, mod.exports);
const P = mod.exports;

// ---- the truth, read from the files it must agree with ----
const sim = require('./omega-sim.cjs').simText();
const def = fs.readFileSync(path.join(ROOT, 'app', 'lib', 'backdrops', 'starfieldplus', 'def.ts'), 'utf8');
const constOf = (name) => Number(new RegExp(`export const ${name} = ([0-9.]+);`).exec(sim)[1]);
const AGE_DWARFS = constOf('AGE_DWARFS');
const AGE_HOLES = constOf('AGE_HOLES');
const rangeOf = (key) => {
  const m = new RegExp(`key: '${key}',[^\\n]*?min: (\\d+), max: (\\d+), step: (\\d+)`).exec(def);
  assert.ok(m, `range of ${key} in def.ts`);
  return { min: +m[1], max: +m[2], step: +m[3] };
};
const R = { holes: rangeOf('holes'), systems: rangeOf('systems'), glow: rangeOf('glow'), stars: rangeOf('stars'), galaxy: rangeOf('galaxy'), nebulae: rangeOf('nebulae') };
assert.deepEqual(R, { holes: { min: 0, max: 100, step: 5 }, systems: { min: 20, max: 320, step: 10 }, glow: { min: 0, max: 100, step: 5 }, stars: { min: 0, max: 1200, step: 20 }, galaxy: { min: 0, max: 100, step: 5 }, nebulae: { min: 0, max: 100, step: 5 } }, 'def.ts ranges as read');
for (const k of ['stars', 'galaxy', 'nebulae']) for (const f of ['min', 'max', 'step']) assert.equal(P.LOOK_RANGES[k][f], R[k][f], `LOOK_RANGES.${k}.${f} copied from def.ts`);
const MOVED = ['holes', 'systems', 'glow', 'stars', 'galaxy', 'nebulae'];
const DIMS = ['systems', 'glow', 'stars', 'galaxy', 'nebulae'];

// ageStars's own draw (sim.ts ageDraw), copied to count the dwarfs it really makes.
const ageDraw = (k) => {
  let x = Math.imul(k + 1, 0x9e3779b1) ^ 0x5bd1e995;
  x = Math.imul(x ^ (x >>> 15), 0x85ebca6b);
  x ^= x >>> 13;
  return (x >>> 0) / 4294967296;
};
for (const piece of ['Math.imul(k + 1, 0x9e3779b1) ^ 0x5bd1e995', 'Math.imul(x ^ (x >>> 15), 0x85ebca6b)', 'x ^= x >>> 13;', 'ageDraw(k) < share']) assert.ok(sim.includes(piece), `ageDraw in sim.ts is the one copied here (${piece})`);

const ALL = ['unlit', 'young', 'burning', 'fading', 'spent', 'swallowed'];
const AGES = { unlit: 0, young: 0.12, burning: 0.4, fading: 0.8, spent: 1, swallowed: 0 };
const deepFreeze = (o) => { for (const v of Object.values(o)) if (v && typeof v === 'object') deepFreeze(v); return Object.freeze(o); };
const OWNS = [
  { holes: 50, systems: 220, glow: 50, stars: 400, colours: 'sky' },
  { holes: 0, systems: 20, glow: 0 },
  { holes: 100, systems: 320, glow: 100, flag: true },
  { holes: 35, systems: 150, glow: 65, nested: { a: 1 } },
  {},
];
const at = (stage, extra = {}) => ({ stage, age: AGES[stage], home: false, pointB: false, ...extra });

// 1. home neutral
for (const own0 of OWNS) {
  const own = deepFreeze(structuredClone(own0));
  for (const stage of ALL) {
    for (const pointB of [false, true]) {
      const out = P.phaseLayer(at(stage, { home: true, pointB }), own);
      assert.deepEqual(out.values, own0, `home neutral values at ${stage} pointB=${pointB}`);
      assert.equal(out.age, undefined, `home age undefined at ${stage}`);
      assert.equal(out.stepped, true, `home stepped at ${stage} pointB=${pointB}`);
      assert.notEqual(out.values, own, 'values is a copy, not own');
      const f = P.phaseLayer(at(stage, { home: true, pointB }), own, { homeFollows: true });
      const away = P.phaseLayer(at(stage, { home: false, pointB }), own);
      assert.deepEqual(f, away, `homeFollows makes home follow like any galaxy at ${stage}`);
      assert.deepEqual(P.phaseLayer(at(stage, { home: true, pointB }), own, { homeFollows: false }).values, own0, 'homeFollows false is neutral');
    }
  }
}
{
  const own = { holes: 50, systems: 220, glow: 50 };
  assert.notDeepEqual(P.phaseLayer(at('spent', { home: true }), own, { homeFollows: true }).values, own, 'homeFollows changes home in a late stage');
  assert.notEqual(P.phaseLayer(at('burning', { home: true, pointB: true }), own, { homeFollows: true }).stepped, true, 'homeFollows at POINT B: not stepped');
}

// 2. monotone
for (const own0 of OWNS) {
  const rows = ALL.map((stage) => P.phaseLayer(at(stage), own0).values);
  const num = (v, k) => (typeof v[k] === 'number' ? v[k] : NaN);
  // unlit is the DARK end: systems its own (C8: a dim clump where each sun will be), glow 0, holes min, whatever the reader's own (and no brighter than any other stage)
  const dark = rows[0];
  assert.equal(dark.holes, R.holes.min, 'unlit: holes at the knob minimum (no grown holes)');
  assert.equal(dark.systems, Math.min(R.systems.max, Math.max(R.systems.min, typeof own0.systems === 'number' ? own0.systems : P.RANGES.systems.dflt)), 'unlit: systems the galaxy\'s own (C8 draws every clump), not cut to the minimum');
  assert.equal(dark.starless, true, 'unlit: starless (the clumps are drawn without suns)');
  assert.equal(dark.glow, R.glow.min, 'unlit: glow at 0');
  for (let i = 1; i < rows.length; i += 1) {
    assert.ok(num(rows[i], 'glow') >= num(dark, 'glow') && num(rows[i], 'holes') >= num(dark, 'holes'), `unlit is the dark end (${ALL[i]})`);
  }
  // young is the brightest, brighter than the reader's own: a newborn's systems and glow at their tops, every dimming knob at
  // least the reader's own, holes no more than the reader's own; the lift is gone where it runs out (LIFT_TO): the reader's own
  const newborn = P.phaseLayer(at('young', { age: 0 }), own0).values;
  assert.equal(newborn.systems, R.systems.max, 'a newborn young galaxy: systems at the knob top');
  assert.equal(newborn.glow, R.glow.max, 'a newborn young galaxy: glow at the knob top');
  for (const k of DIMS) if (typeof own0[k] === 'number' && own0[k] >= R[k].min && own0[k] <= R[k].max) assert.ok(newborn[k] >= own0[k], `a newborn is never dimmer than the reader's own ${k}`);
  if (typeof own0.holes === 'number') assert.ok(newborn.holes <= own0.holes, "a newborn has no more holes than the reader's own");
  const grown = P.phaseLayer({ stage: 'burning', age: P.LIFT_TO, home: false, pointB: false }, own0).values;
  for (const k of MOVED) if (typeof own0[k] === 'number' && (own0[k] - R[k].min) % R[k].step === 0 && own0[k] <= R[k].max) assert.equal(grown[k], own0[k], `at the end of the lift (age ${P.LIFT_TO}) ${k} is the reader's own`);
  assert.ok(rows[1].systems <= newborn.systems && rows[1].glow <= newborn.glow && rows[1].holes >= newborn.holes, 'young never brighter than newborn');
  for (let i = 2; i < rows.length; i += 1) {
    assert.ok(num(rows[i], 'holes') >= num(rows[i - 1], 'holes'), `holes non-decreasing ${ALL[i - 1]} -> ${ALL[i]} (${JSON.stringify(own0)})`);
    for (const k of DIMS) assert.ok(num(rows[i], k) <= num(rows[i - 1], k), `${k} non-increasing ${ALL[i - 1]} -> ${ALL[i]}`);
  }
  // spent is the red glow: somewhat fewer and dimmer suns than the reader's own, never a graveyard; more holes; fading on in SKY colours (R3's cooled suns by heat)
  const spent = rows[4];
  const own = (k) => (typeof own0[k] === 'number' ? Math.min(R[k].max, Math.max(R[k].min, own0[k])) : P[k === 'holes' || k === 'systems' || k === 'glow' ? 'RANGES' : 'LOOK_RANGES'][k].dflt);
  for (const k of ['systems', 'glow', 'galaxy']) if (own(k) > R[k].min) {
    assert.ok(spent[k] < own(k), `spent: ${k} below the reader's own`);
    assert.ok(spent[k] - R[k].min >= 0.5 * (own(k) - R[k].min), `spent: ${k} ${spent[k]} is at least half the reader's own ${own(k)}: most of its suns still shine`);
  }
  if (own('holes') < R.holes.max) assert.ok(spent.holes > own('holes'), "spent: holes above the reader's own");
  for (const [i, stage] of ALL.entries()) assert.equal(rows[i].colours === 'sky', ['fading', 'spent', 'swallowed'].includes(stage) || own0.colours === 'sky', `colours SKY exactly from fading on (${stage})`);
  const end = rows[rows.length - 1];
  assert.equal(end.holes, R.holes.max, 'swallowed: holes at max');
  assert.equal(end.systems, R.systems.min, 'swallowed: systems at min');
  assert.equal(end.glow, R.glow.min, 'swallowed: glow at min');
}
{
  // and moves at all for a mid own: the end is strictly different from the start, and within a stage by age
  const own = { holes: 50, systems: 220, glow: 50 };
  const a = P.phaseLayer(at('young', { age: 0 }), own).values;
  const z = P.phaseLayer(at('swallowed'), own).values;
  assert.ok(z.holes > a.holes && z.systems < a.systems && z.glow < a.glow, 'the cycle moves all three');
  const u = P.phaseLayer(at('unlit'), own).values;
  assert.ok(u.systems < a.systems && u.glow < a.glow && u.holes < a.holes, 'unlit is darker than young on every knob for a mid own');
  let last = null;
  for (let age = 0; age <= 1.0001; age += 0.05) {
    const stage = age < 0.25 ? 'young' : age < 0.6 ? 'burning' : age < 1 ? 'fading' : 'spent';
    const v = P.phaseLayer({ stage, age, home: false, pointB: false }, own).values;
    if (last) assert.ok(v.holes >= last.holes && v.systems <= last.systems && v.glow <= last.glow, `monotone within lit stages at age ${age.toFixed(2)}`);
    last = v;
  }
  // a stage given an age outside its band does not break the order
  const earlyFading = P.phaseLayer({ stage: 'fading', age: 0.0, home: false, pointB: false }, own).values;
  const lateBurning = P.phaseLayer({ stage: 'burning', age: 0.99, home: false, pointB: false }, own).values;
  assert.ok(earlyFading.holes >= lateBurning.holes && earlyFading.systems <= lateBurning.systems, 'banded: fading at age 0 is not younger than burning at 0.99');
}

// 3. own never written; ranges and steps held
for (const own0 of [...OWNS, { holes: 500, systems: 9999, glow: -40 }, { holes: 'x', systems: NaN, glow: null }, { holes: 47.3, systems: 233, glow: 12.5 }]) {
  const own = deepFreeze(structuredClone(own0));
  for (const stage of ALL) for (const age of [0, 0.3, 1, 2, -1]) for (const home of [false, true]) {
    const out = P.phaseLayer({ stage, age, home, pointB: false }, own, { homeFollows: true });
    for (const key of MOVED) {
      const v = out.values[key];
      if (typeof v !== 'number') { assert.ok(home === false && false, `${key} must be a number out`); }
      assert.ok(v >= R[key].min && v <= R[key].max, `${key}=${v} inside ${R[key].min}..${R[key].max}`);
      assert.equal((v - R[key].min) % R[key].step, 0, `${key}=${v} on its step`);
    }
    for (const k of Object.keys(own0)) if (![...MOVED, 'colours'].includes(k)) assert.deepEqual(out.values[k], own0[k], `other knob ${k} passes through`);
    if ('colours' in own0 && (home || !['fading', 'spent', 'swallowed'].includes(stage))) assert.equal(out.values.colours, own0.colours, 'colours pass through before fading');
  }
  assert.deepEqual(own, own0, 'own unchanged');
}

// 4. POINT B: stepped
for (const stage of ALL) {
  assert.equal(P.phaseLayer(at(stage, { pointB: true }), {}).stepped, false, `${stage} at POINT B is not stepped`);
  assert.equal(P.phaseLayer(at(stage, { pointB: false }), {}).stepped, true, `${stage} off POINT B is stepped`);
}

// 5. age
const RED = P.RED_AGE;
assert.ok(RED > 0.7 && RED < 1, `the red glow's suns are aged ${RED}, short of all the way`);
for (const [age, want] of [[0, 0], [0.5, 0.5 * RED], [1, RED], [1.7, RED], [-3, 0], [Infinity, undefined], [-Infinity, undefined], [NaN, undefined]]) {
  for (const stage of ['young', 'burning', 'fading', 'spent']) {
    assert.equal(P.phaseLayer({ stage, age, home: false, pointB: false }, {}).age, want, `age ${age} at ${stage}`);
  }
  assert.equal(P.phaseLayer({ stage: 'unlit', age, home: false, pointB: false }, {}).age, undefined, `unlit has no age (given ${age})`);
  assert.equal(P.phaseLayer({ stage: 'swallowed', age, home: false, pointB: false }, {}).age, 1, 'swallowed is fully aged');
}
assert.equal(P.phaseLayer(at('burning', { age: 'x' }), {}).age, undefined, 'a string age is none');

// 6. weights
assert.equal(P.AGE_DWARFS, AGE_DWARFS, 'AGE_DWARFS copied right');
assert.equal(P.AGE_HOLES, AGE_HOLES, 'AGE_HOLES copied right');
for (const n of [0, 1, 20, 100, 320, 1000]) {
  assert.deepEqual(P.weights('unlit', 0.7, n), { hot: n, dwarf: 0, holeGrowth: 1 }, `unlit weights: no age, n hot (n=${n})`);
  for (const stage of ['young', 'burning', 'fading', 'spent']) {
    for (const given of [0, 0.1, 0.4, 0.75, 1]) {
      const w = P.weights(stage, given, n);
      const age = given * RED;
      assert.equal(w.hot + w.dwarf, n, `hot + dwarf = n (n=${n}, ${stage}, ${age})`);
      assert.ok(Math.abs(w.dwarf - n * age * AGE_DWARFS) <= 0.5 + 1e-9, `dwarf = n*age*AGE_DWARFS within rounding (n=${n} age=${age}: ${w.dwarf})`);
      assert.ok(Math.abs(w.holeGrowth - (1 + AGE_HOLES * age)) < 1e-12, 'holeGrowth = 1 + AGE_HOLES*age');
      if (n >= 100) {
        let real = 0;
        for (let k = 0; k < n; k += 1) if (ageDraw(k) < age * AGE_DWARFS) real += 1;
        assert.ok(Math.abs(real - w.dwarf) <= Math.max(6, n * 0.08), `weights dwarf ${w.dwarf} within tolerance of ageStars's real ${real} (n=${n}, age=${age})`);
      }
    }
  }
  const s = P.weights('swallowed', 0, n);
  assert.deepEqual([s.hot, s.dwarf], [0, 0], 'swallowed: no suns');
  assert.ok(Math.abs(s.holeGrowth - (1 + AGE_HOLES)) < 1e-12, 'swallowed: holes full growth');
}
{
  let last = -1;
  for (let a = 0; a <= 1.001; a += 0.1) { const d = P.weights('fading', a, 300).dwarf; assert.ok(d >= last, 'dwarfs only grow with age'); last = d; }
}

// 7. junk
const JUNK_OWN = { holes: 40, systems: 100, glow: 30, x: 1 };
for (const bad of ['', 'nope', 'UNLIT', null, undefined, 7, {}]) {
  let out;
  assert.doesNotThrow(() => { out = P.phaseLayer({ stage: bad, age: 0.5, home: false, pointB: false }, JUNK_OWN); }, `unknown stage ${String(bad)} does not throw`);
  assert.deepEqual(out, { values: JUNK_OWN, age: undefined, stepped: true }, `unknown stage ${String(bad)} is neutral`);
  assert.notEqual(out.values, JUNK_OWN, 'neutral values are a copy');
  assert.doesNotThrow(() => P.weights(bad, 0.5, 100));
  assert.deepEqual(P.weights(bad, 0.5, 100), { hot: 100, dwarf: 0, holeGrowth: 1 }, 'junk weights are neutral');
}
for (const age of [NaN, undefined, null, 'x', {}]) {
  let out;
  assert.doesNotThrow(() => { out = P.phaseLayer({ stage: 'burning', age, home: false, pointB: false }, JUNK_OWN); });
  assert.equal(out.age, undefined, 'junk age: undefined');
  assert.equal(typeof out.values.holes, 'number', 'junk age still gives numbers');
  assert.doesNotThrow(() => P.weights('burning', age, 100));
  assert.deepEqual(P.weights('burning', age, 100), { hot: 100, dwarf: 0, holeGrowth: 1 }, 'junk age weights: no age');
}
for (const n of [NaN, -5, Infinity, 'x', undefined]) assert.deepEqual(P.weights('fading', 0.8, n), { hot: 0, dwarf: 0, holeGrowth: 1 + AGE_HOLES * (0.8 * RED) }, `bad n ${String(n)}`);
for (const badAt of [null, undefined, 5, 'x', {}]) {
  assert.doesNotThrow(() => P.phaseLayer(badAt, JUNK_OWN));
  assert.deepEqual(P.phaseLayer(badAt, JUNK_OWN), { values: JUNK_OWN, age: undefined, stepped: true }, 'a bad `at` is neutral');
}
assert.doesNotThrow(() => P.phaseLayer(at('burning'), null));
assert.doesNotThrow(() => P.phaseLayer(at('burning'), undefined));
assert.doesNotThrow(() => P.phaseLayer(null, null));
assert.deepEqual(P.phaseLayer({ stage: 'zzz' }, undefined).values, {}, 'no own, junk: empty values');

console.log(`phase layer (push 3b widened): all 7 promises hold (AGE_DWARFS ${AGE_DWARFS}, AGE_HOLES ${AGE_HOLES}, ranges from def.ts)`);
