/**
 * PRESS A SUN AND BE TOLD WHY (app/lib/backdrops/cyclical/why.ts): held on the ten galaxies of cycle 420 that THE BOOK's check uses, made by the site's own code:
 *   1. the book keeps, for every sun born, the branch of the rule that decided (`sun-fate.ts` lifeFrom, worked out beside it), and that branch's end is the book's end;
 *   2. every branch is reached, and each says its own words;
 *   3. the words agree with the book: the weight, the true years, who or what set the gas falling;
 *   4. what is to come is said so before it happens and as done after; nothing is said of a sun not yet born;
 *   5. only `?why=1` asks for it.
 * Plants (WHY_PLANT=name, or --plants): each must fail, at the claim it is about.
 * Run: node Temp/check-omega-why.cjs [--plants]
 */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const ts = require('typescript');

const OUT = path.join(__dirname, '..', 'app', 'lib', 'backdrops');
/** Each: the claim it must fail at, the file, and the edit (from, to). */
const PLANTS = {
  'branch-swapped': [1, 'cyclical/sun-fate.ts', 'why = mass < LINES.faint ? WHY.faint : WHY.middle;', 'why = mass < LINES.faint ? WHY.middle : WHY.faint;'],
  'branch-not-kept': [1, 'cyclical/book.ts', 'why[best] = whyBy[at];', ''],
  'words-shared': [2, 'cyclical/why.ts', "'IT IS A MIDDLING SUN, LEFT ALONE'", "'IT IS TOO LIGHT TO THROW MUCH OFF'"],
  'weight-dealt': [3, 'cyclical/why.ts', 'weightWords(book.mass[k] / 1000)', 'weightWords(book.mass[k] / 500)'],
  'nobody-pushed': [3, 'cyclical/why.ts', 'line.because < 0 ? undefined : book.lines[line.because]', 'undefined'],
  'done-before-time': [4, 'cyclical/why.ts', 'ended ? done : toCome', 'done'],
  'told-unborn': [4, 'cyclical/why.ts', 'if (born < 0 || born > now) return null;', 'if (born < 0) return null;'],
  'always-asked': [5, 'cyclical/why.ts', ".get('why') === '1'", ".get('why') !== '0'"],
};
const plant = process.env.WHY_PLANT;

if (process.argv.includes('--plants')) {
  let bad = 0;
  for (const name of ['', ...Object.keys(PLANTS)]) {
    let said = '';
    let failed = false;
    try {
      said = execFileSync(process.execPath, [__filename], { env: { ...process.env, WHY_PLANT: name }, stdio: ['ignore', 'pipe', 'pipe'] }).toString();
    } catch (error) {
      failed = true;
      said = String(error.stderr);
    }
    if (name === '') {
      process.stdout.write(said);
      if (failed) bad += 1;
      continue;
    }
    const claim = (said.match(/AssertionError[^\n]*/) || [''])[0];
    const caught = failed && claim.includes(`: ${PLANTS[name][0]}: `);
    console.log(`${caught ? 'caught' : 'MISSED'}: ${name} (${claim.slice(0, 160) || 'no claim failed'})`);
    if (!caught) bad += 1;
  }
  process.exit(bad === 0 ? 0 : 1);
}

function resolveTs(from, spec) {
  const base = path.resolve(path.dirname(from), spec);
  for (const f of [base + '.ts', path.join(base, 'index.ts'), base]) if (fs.existsSync(f) && fs.statSync(f).isFile()) return f;
  throw new Error(`cannot resolve ${spec} from ${from}`);
}
const cache = new Map();
function load(file) {
  if (cache.has(file)) return cache.get(file).exports;
  let code = fs.readFileSync(file, 'utf8');
  if (plant && file === path.join(OUT, PLANTS[plant][1])) {
    const [, , from, to] = PLANTS[plant];
    assert.ok(code.includes(from), `plant text found: ${plant}`);
    code = code.replace(from, to);
  }
  const js = ts.transpileModule(code, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2015 } }).outputText;
  const mod = { exports: {} };
  cache.set(file, mod);
  new Function('module', 'exports', 'require', js)(mod, mod.exports, (spec) => (spec.startsWith('.') ? load(resolveTs(file, spec)) : require(spec)));
  return mod.exports;
}
const B = load(path.join(OUT, 'cyclical/book.ts'));
const F = load(path.join(OUT, 'cyclical/sun-fate.ts'));
const W = load(path.join(OUT, 'cyclical/why.ts'));
const R = load(path.join(OUT, 'cyclical/rails.ts'));
const P = load(path.join(OUT, 'cyclical/places.ts'));
const { buildGalaxy } = load(path.join(OUT, 'cyclical/structure.ts'));
const { fieldFor } = load(path.join(OUT, 'cyclical/field.ts'));
const { RADIUS } = load(path.join(OUT, 'cyclical/layout.ts'));
const { seeded } = load(path.join(OUT, 'starfieldplus/universe.ts'));

const CYCLE = 420;
const PATCHES = [648, 37, 1259, 1870, 4925, 3703, 5536, 3092, 4314, 6147];
const cycle = R.makeCycle(0, CYCLE, { detail: 'low' });
const rails = R.patchRailsOf(cycle);
const places = P.placesOf(cycle);
const cases = PATCHES.flatMap((patch) => {
  const kind = P.KIND_IDS[places.kind[patch]];
  const seed = R.hash(1205, 12, 0, CYCLE, patch % 190, Math.floor(patch / 190));
  const { systems } = buildGalaxy(seed, { kind, heart: P.heartOf(kind, seed) });
  const field = fieldFor(kind, seed, RADIUS[kind], 'young');
  const random = seeded(R.hash(1205, 77, CYCLE, patch));
  const tau = P.PLACE_IDS[places.place[patch]] === 'void' ? 0.12 + 0.08 * random() : 0.035 + 0.025 * random();
  const suns = systems.map((s) => ({ x: s.x, y: s.y, z: s.z, mass: s.mass, heat: s.heat, spin: F.spinOf(s.planets.length, s.companions?.some((c) => c.role === 'wide') === true), passes: F.passesAt(Math.hypot(s.x, s.y, s.z), RADIUS[kind]), ...(B.pairOf(s) === undefined ? {} : { pair: B.pairOf(s) }) }));
  const input = { seed, suns, gas: (s) => field.at(s.x, s.y, s.z).gas, from: rails.ignite[patch], tau, until: Math.min(rails.swallow[patch], 0.85), keeps: { spiral: 0.8, dwarf: 0.4, giant: 0.95 }[kind] };
  return ['root', 'true'].map((lives) => ({ patch, lives, names: systems.map((s) => s.name.toUpperCase()), input: { ...input, lives }, book: B.bookOf({ ...input, lives }) }));
});

const ok = (cond, what) => assert.ok(cond, what);
const whole = (v) => Math.round(v + B.EDGE);
/** The rule itself, asked beside the book with what the book was given. */
function lifeOf(input, k, metal) {
  const s = input.suns[k];
  const mass = whole(B.birthMass(s.mass) * 1000) / 1000;
  return F.lifeFrom({ mass, second: s.pair === undefined ? undefined : whole(B.birthMass(s.mass) * s.pair.share * 1000) / 1000, near: s.pair === undefined ? undefined : whole(s.pair.near * 1000) / 1000, spin: whole((s.spin ?? 0) * 1000) / 1000, gas: whole(input.gas(s) * 1000) / 1000, passes: whole((s.passes ?? 0) * 1e6) / 1e6 }, F.METALS[metal]);
}
const END_OF = { small: 'outlives', faint: 'fades', middle: 'ring', stripped: 'bared', torn: 'bared', great: 'blast', partner: 'bare', window: 'dark', ownLight: 'bare', cleanGreat: 'blast', cleanVast: 'dark' };

// ---- 1. the book keeps the rule's own branch ----
let born = 0;
const met = new Set();
for (const c of cases) {
  c.book.born.forEach((at, k) => {
    if (at < 0) return;
    born += 1;
    const life = lifeOf(c.input, k, c.book.metal[k]);
    ok(c.book.why[k] === life.why, `1: ${c.patch} ${c.lives} sun ${k}: the book's branch ${c.book.why[k]} is the rule's ${life.why}`);
    const name = Object.keys(F.WHY).find((n) => F.WHY[n] === life.why);
    ok(c.book.end[k] === F.END[END_OF[name]], `1: ${c.patch} ${c.lives} sun ${k}: branch ${name} ends ${END_OF[name]}`);
    met.add(name);
  });
}
ok(born > 1000, `1: over a thousand suns born (${born})`);

// ---- 2. every branch can be reached, and says its own ----
{
  const made = { small: [0.3, 0.9], faint: [0.7, 0.015], middle: [1.5, 0.015], stripped: [1.5, 0.015, { second: 1, near: 0.5 }], torn: [1.5, 0.015, { passes: 1 }], great: [12, 0.015], partner: [12, 0.015, { second: 1, near: 0.5 }], window: [23, 0.015], ownLight: [35, 0.015], cleanGreat: [35, 0.0001], cleanVast: [60, 0.0001] };
  for (const [name, [mass, metals, more]] of Object.entries(made)) ok(F.lifeFrom({ mass, spin: 0, gas: 0, passes: 0, ...more }, metals).why === F.WHY[name], `2: ${name} is reached (${F.lifeFrom({ mass, spin: 0, gas: 0, passes: 0, ...more }, metals).why})`);
  ok(Object.keys(W.SAID).length === Object.keys(F.WHY).length, '2: a line for every branch');
  ok(new Set(Object.values(W.SAID).map((s) => s[0])).size === Object.keys(F.WHY).length, '2: no two branches give the same cause');
}

// ---- 3 and 4. the words against the book ----
let pushed = 0;
for (const c of cases) {
  const name = (place) => c.names[place];
  c.book.born.forEach((at, k) => {
    if (at < 0) return;
    const line = c.book.lines.find((l) => l.what === 'BORN' && l.place === k);
    const first = (at + 0.5) / B.STEPS;
    const said = W.whySun(c.book, k, first, name);
    const about = `${c.patch} ${c.lives} sun ${k}`;
    ok(typeof said === 'string', `3: ${about}: a sun born has words`);
    ok(said.includes(`BORN AS ${W.weightWords(c.book.mass[k] / 1000)} SUNS`), `3: ${about}: its weight is the book's (${said})`);
    if (c.book.why[k] !== F.WHY.small) ok(said.includes(W.yearsWords(c.book.years[k])), `3: ${about}: its years are the book's (${said})`);
    if (line.because < 0) ok(said.startsWith('BORN WHERE THE GAS FELL TOGETHER BY ITSELF.'), `3: ${about}: nobody pushed it (${said})`);
    else {
      const by = c.book.lines[line.because];
      pushed += 1;
      ok(said.startsWith(by.what === 'BLAST' ? `BORN WHERE THE BLAST OF ${name(by.place)} ` : `BORN WHERE THE LIGHT OF ${name(by.place)} `), `3: ${about}: pushed by ${name(by.place)} (${said})`);
    }
    const [, toCome, done] = W.SAID[c.book.why[k]];
    if (c.book.why[k] !== F.WHY.small) {
      if (c.book.dies[k] > at) ok(said.includes(toCome), `4: ${about}: still to come (${said})`);
      if (c.book.dies[k] < B.STEPS - 1) ok(W.whySun(c.book, k, (c.book.dies[k] + 0.5) / B.STEPS, name).includes(done), `4: ${about}: done once it has died`);
    }
    if (at > 0) ok(W.whySun(c.book, k, (at - 0.5) / B.STEPS, name) === null, `4: ${about}: nothing before it is born`);
  });
}
ok(pushed > 100, `3: over a hundred births that something pushed (${pushed})`);

// ---- 5. only by the address ----
ok(W.whyAsked('?why=1') && W.whyAsked('?seed=1&why=1'), '5: ?why=1 asks');
ok(!W.whyAsked('') && !W.whyAsked('?why=0') && !W.whyAsked('?land=1'), '5: nothing else does');

const one = cases[0];
const k = one.book.born.findIndex((at) => at >= 0);
console.log(`ok: ${born} suns born, ${met.size} of ${Object.keys(F.WHY).length} branches met in them (${[...met].join(', ')}), ${pushed} births pushed`);
console.log(`a sample: ${W.whySun(one.book, k, (one.book.born[k] + 0.5) / B.STEPS, (p) => one.names[p])}`);
