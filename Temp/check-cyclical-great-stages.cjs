/**
 * CYCLICAL GL2b: how a galaxy meeting plays (app/lib/backdrops/cyclical/great-stages.ts), pure geometry, no browser.
 *   1. the form follows the START: the 8-minute form before f 0.6, the 4-minute from it (no TAILS, no SECOND PASS there);
 *   2. the stages come in order (never back, none twice) and their lengths add up to the form, both as `stageLengths` says and
 *      as seen by walking f;
 *   3. offsets are zero at the start and before it; at the form's end (and after) the two hearts are ONE point (offI - offJ == sep);
 *   4. offsets are continuous: no jump across any stage edge, none anywhere on a fine walk;
 *   5. a minor merger keeps the larger heart within 0.2 of its rail (in fractions of the gap), whichever heart is larger;
 *      a major one moves both;
 *   6. no NaN for any f in 0..1 (nor for NaN, negative or huge f, nor a NaN gap); inputs are frozen; no clock, no random.
 * GREATSTAGES_SRC names another source to test (Temp/cyclical/mutate-great-stages.cjs's plants). Run: node Temp/check-cyclical-great-stages.cjs
 */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const ts = require('typescript');

const REAL_DIR = path.join(__dirname, '..', 'app', 'lib', 'backdrops', 'cyclical');
const SRC = process.env.GREATSTAGES_SRC || path.join(REAL_DIR, 'great-stages.ts');

const cache = new Map();
function load(file, dir) {
  if (cache.has(file)) return cache.get(file).exports;
  const js = ts.transpileModule(fs.readFileSync(file, 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 } }).outputText;
  const mod = { exports: {} };
  cache.set(file, mod);
  const req = (id) => {
    if (!id.startsWith('.')) return require(id);
    const target = path.resolve(dir, id) + '.ts';
    return load(target, path.dirname(target));
  };
  new Function('module', 'exports', 'require', js)(mod, mod.exports, req);
  return mod.exports;
}
const bare = (file) => fs.readFileSync(file, 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '');
assert.ok(!/Math\.random|performance\.now|Date\.now|new Date\(/.test(bare(SRC)), 'great-stages.ts reads no clock and draws no random');

const G = load(SRC, REAL_DIR);
const { stageAt, stageLengths, formLength } = G;
const TURN = load(path.join(REAL_DIR, 'cosmology.ts'), REAL_DIR).WIDTH.turn;
assert.equal(TURN, 0.6, 'the turn is f 0.6');

const freeze = (m) => Object.freeze({ ...m });
const SEPS = [{ x: 1, y: 0 }, { x: -0.6, y: 0.8 }, { x: 0, y: 2.5 }];
const STARTS = [0.1, 0.27, 0.45, 0.59, 0.6, 0.62, 0.7, 0.778];
const meetings = [];
for (const start of STARTS) for (const major of [true, false]) for (const larger of [0, 1]) meetings.push(freeze({ i: 3, j: 9, start, end: start + 0.2, major, larger }));
const LONG = 8 / 60;
const SHORT = 4 / 60;
const LONG_NAMES = ['APPROACH', 'FIRST PASS', 'TAILS', 'SECOND PASS', 'ONE GALAXY'];
const SHORT_NAMES = ['APPROACH', 'FIRST PASS', 'ONE GALAXY'];
const close = (a, b, eps = 1e-9) => Math.abs(a - b) <= eps;
const mag = (v) => Math.hypot(v.x, v.y);

// 1 and 2. The form follows the start; stages in order; lengths add up.
for (const m of meetings) {
  const short = m.start >= 0.6;
  const form = short ? SHORT : LONG;
  assert.ok(close(formLength(m), form), `form length at start ${m.start}: ${formLength(m)}`);
  const names = (short ? SHORT_NAMES : LONG_NAMES);
  const lens = stageLengths(m);
  assert.deepEqual(lens.map((s) => s.name), names, `stage names at start ${m.start}`);
  assert.ok(close(lens.reduce((s, k) => s + k.length, 0), form), `lengths sum to the form at start ${m.start}: ${lens.reduce((s, k) => s + k.length, 0)}`);
  assert.ok(lens.every((k) => k.length > 0), 'every stage has a length');
  // Walk f: the stage sequence is the list in order, and each lasts what stageLengths says.
  const N = 24000;
  const seen = [];
  const lasted = {};
  for (let k = 0; k <= N; k += 1) {
    const f = m.start + (form * 1.1 * k) / N;
    const s = stageAt(m, f).stage;
    if (seen[seen.length - 1] !== s) seen.push(s);
    lasted[s] = (lasted[s] ?? 0) + (form * 1.1) / N;
  }
  assert.deepEqual(seen.filter((s) => s !== null), names, `stages in order, once each, at start ${m.start}: ${seen.join(',')}`);
  for (const { name, length } of lens.slice(0, -1)) assert.ok(Math.abs(lasted[name] - length) < (form * 1.1) / N * 3, `${name} lasts ${lasted[name]} not ${length} at start ${m.start}`);
}

// 3. Zero at the start and before; one point at the end and after.
for (const m of meetings) for (const sep of SEPS) {
  const form = formLength(m);
  for (const f of [m.start, m.start - 1e-6, m.start - 0.05, 0]) {
    const s = stageAt(m, f, sep);
    assert.ok(mag(s.offI) === 0 && mag(s.offJ) === 0, `offsets not zero at f ${f} (start ${m.start}): ${JSON.stringify(s.offI)} ${JSON.stringify(s.offJ)}`);
    assert.equal(s.stage, null, `no stage before the start`);
  }
  assert.equal(stageAt(m, m.start + 1e-9, sep).stage, 'APPROACH');
  for (const f of [m.start + form, m.start + form + 1e-6, m.start + form * 1.5, 1]) {
    if (f > 1) continue;
    const s = stageAt(m, f, sep);
    assert.equal(s.stage, 'ONE GALAXY', `ONE GALAXY at the end (f ${f}, start ${m.start})`);
    // heart i at ri + offI, heart j at rj + offJ with rj = ri + sep: the same point when offI - offJ == sep.
    assert.ok(close(s.offI.x - s.offJ.x, sep.x, 1e-12) && close(s.offI.y - s.offJ.y, sep.y, 1e-12), `two points at the end (start ${m.start}, f ${f}): gap ${s.offI.x - s.offJ.x},${s.offI.y - s.offJ.y} of ${sep.x},${sep.y}`);
  }
}

// 4. Continuity: across each stage edge, and on a fine walk.
for (const m of meetings) for (const sep of SEPS) {
  const form = formLength(m);
  let at = m.start;
  const edges = stageLengths(m).map((k) => (at += k.length));
  for (const e of edges) {
    const a = stageAt(m, e - 1e-10, sep);
    const b = stageAt(m, e + 1e-10, sep);
    for (const key of ['offI', 'offJ']) assert.ok(mag({ x: a[key].x - b[key].x, y: a[key].y - b[key].y }) < 1e-5 * mag(sep), `jump of ${key} across the edge at ${e} (start ${m.start}): ${JSON.stringify(a[key])} -> ${JSON.stringify(b[key])}`);
  }
  const N = 60000;
  let prev = stageAt(m, m.start, sep);
  for (let k = 1; k <= N; k += 1) {
    const cur = stageAt(m, m.start - 0.01 * form + (form * 1.2 * k) / N, sep);
    for (const key of ['offI', 'offJ']) assert.ok(mag({ x: cur[key].x - prev[key].x, y: cur[key].y - prev[key].y }) < 0.02 * mag(sep), `jump of ${key} on the walk (start ${m.start}, step ${k})`);
    prev = cur;
  }
}

// 5. Minor: the larger heart stays within 0.2 of its rail (a share of the gap); major: both move.
for (const m of meetings) for (const sep of SEPS) {
  let maxLarger = 0;
  let maxSmaller = 0;
  const form = formLength(m);
  for (let k = 0; k <= 4000; k += 1) {
    const s = stageAt(m, m.start + (form * 1.2 * k) / 4000, sep);
    const large = (m.larger === 1 ? s.offJ : s.offI);
    const small = (m.larger === 1 ? s.offI : s.offJ);
    maxLarger = Math.max(maxLarger, mag(large) / mag(sep));
    maxSmaller = Math.max(maxSmaller, mag(small) / mag(sep));
  }
  if (!m.major) {
    assert.ok(maxLarger <= 0.2, `minor merger: larger heart ${maxLarger} of the gap off its rail (start ${m.start}, larger ${m.larger})`);
    assert.ok(maxSmaller > 0.8, `minor merger: the smaller heart does the travelling (${maxSmaller})`);
  } else {
    assert.ok(maxLarger > 0.3 && maxSmaller > 0.3, `major merger: both hearts move (${maxLarger}, ${maxSmaller})`);
  }
}

// 6. No NaN anywhere; frozen inputs.
const finite = (s) => [s.u, s.progress, s.closed, s.offI.x, s.offI.y, s.offJ.x, s.offJ.y].every(Number.isFinite);
for (const m of meetings) for (const sep of [...SEPS, { x: NaN, y: 1 }, { x: Infinity, y: 0 }, undefined]) {
  for (let k = 0; k <= 1000; k += 1) assert.ok(finite(stageAt(m, k / 1000, sep && Object.freeze({ ...sep }))), `NaN at f ${k / 1000} (start ${m.start}, sep ${JSON.stringify(sep)})`);
  for (const f of [NaN, -1, 2, Infinity, -Infinity]) assert.ok(finite(stageAt(m, f, sep)), `NaN at odd f ${f}`);
}
assert.ok(finite(stageAt(freeze({ i: 0, j: 1, start: NaN, end: 1, major: true }), 0.5)), 'a NaN start is harmless');

console.log('check-cyclical-great-stages: ok (' + meetings.length + ' meetings, ' + SEPS.length + ' gaps)');
