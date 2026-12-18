/**
 * PLACE SOUND (cyclical/placesound.ts): where you are in the gas, as sound levels. Pure; no browser. Claims:
 *   1. a gap is thinner than a cloud: wash(gap) < wash(cloud), and hiss(gap) > hiss(cloud); on a made-up field and on a real galaxy's field;
 *   2. monotone in density: over gas 0..1, wash never falls and hiss never rises; all levels stay 0..1;
 *   3. eased levels never step more than MAX_STEP_AT_60 a frame at 60 fps, even when the camera jumps from a gap to a cloud and back;
 *   4. at rest (target held) the levels reach the target exactly, inside 6 s;
 *   5. inputs untouched (frozen ones are passed), `out` is filled and returned when given, and a fresh object otherwise;
 *   6. no NaN anywhere: empty space (a field answering NaN or nothing), NaN positions, NaN / negative / huge / zero dt, NaN levels;
 *   7. a stall (dt of seconds) cannot leap; zero dt moves nothing; it is pure (same in, same out), no clock or random in the file.
 * Modules are transpiled in memory. PLACESOUND_SRC names another source (Temp/cyclical/mutate-placesound.cjs's plants).
 * Run: node Temp/check-cyclical-placesound.cjs
 */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const ts = require('typescript');

const REAL_DIR = path.join(__dirname, '..', 'app', 'lib', 'backdrops', 'cyclical');
const SRC = process.env.PLACESOUND_SRC || path.join(REAL_DIR, 'placesound.ts');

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
assert.ok(!/Math\.random|performance\.now|Date\.now|new Date\(/.test(bare(SRC)), 'placesound reads no clock and draws no random');

const PS = load(SRC, path.dirname(SRC));
const { placeLevelsOf, easeLevels, MAX_STEP_AT_60 } = PS;
const KEYS = ['wash', 'hiss', 'shimmer'];
const finite01 = (l, what) => {
  for (const k of KEYS) assert.ok(Number.isFinite(l[k]) && l[k] >= 0 && l[k] <= 1, `${what}: ${k} = ${l[k]} is not a level 0..1`);
};
const fake = (gas, stars = 0) => ({ at: () => ({ gas, stars }) });
const P = Object.freeze({ x: 10, y: 0, z: -5 });

// 1. gap thinner than a cloud
{
  const gap = placeLevelsOf(fake(0), P);
  const cloud = placeLevelsOf(fake(0.9), P);
  assert.ok(gap.wash < cloud.wash, `gap wash ${gap.wash} is under cloud wash ${cloud.wash}`);
  assert.ok(cloud.wash >= 0.5, `a thick cloud is a clear wash (${cloud.wash})`);
  assert.ok(gap.wash <= 0.02, `a gap has no wash (${gap.wash})`);
  assert.ok(gap.hiss > cloud.hiss, `gap hiss ${gap.hiss} is over cloud hiss ${cloud.hiss}`);
  assert.ok(gap.hiss > 0.1, 'a gap is thin, not silent: there is a hiss');
  // a real galaxy's field: the gas is nil far outside the disc and rich somewhere in it
  const FIELD = load(path.join(REAL_DIR, 'field.ts'), REAL_DIR);
  const field = FIELD.fieldFor('spiral', 12345, 1500, 'young');
  const out = placeLevelsOf(field, { x: 9000, y: 0, z: 9000 });
  let best = null;
  for (let r = 150; r < 1400; r += 50) {
    for (let a = 0; a < 6.28; a += 0.1) {
      const l = placeLevelsOf(field, { x: r * Math.cos(a), y: 0, z: r * Math.sin(a) });
      finite01(l, 'real field');
      if (best === null || l.wash > best.wash) best = l;
    }
  }
  assert.ok(out.wash < best.wash, `real field: outside wash ${out.wash} under the richest cloud ${best.wash}`);
  assert.ok(best.wash > 0.3, `real field has a cloud with a wash (${best.wash})`);
  assert.ok(out.hiss > best.hiss, 'real field: outside hisses more than the richest cloud');
}

// 2. monotone in density
{
  let prev = null;
  for (let i = 0; i <= 200; i += 1) {
    const gas = i / 200;
    const l = placeLevelsOf(fake(gas, 0.3), P);
    finite01(l, `gas ${gas}`);
    if (prev) {
      assert.ok(l.wash >= prev.wash, `wash falls at gas ${gas}: ${prev.wash} -> ${l.wash}`);
      assert.ok(l.hiss <= prev.hiss, `hiss rises at gas ${gas}: ${prev.hiss} -> ${l.hiss}`);
    }
    prev = l;
  }
  const lo = placeLevelsOf(fake(0), P);
  const hi = placeLevelsOf(fake(1), P);
  assert.ok(hi.wash > lo.wash + 0.5, 'wash spans a wide range');
  assert.ok(hi.wash <= 1 && lo.hiss <= 1, 'levels stay within 0..1 at the extremes');
  assert.ok(placeLevelsOf(fake(0.2, 1), P).shimmer > placeLevelsOf(fake(0.2, 0), P).shimmer, 'crowded stars shimmer more');
  // a field that over- or under-shoots is held to 0..1
  finite01(placeLevelsOf(fake(7, 9), P), 'over-range field');
  finite01(placeLevelsOf(fake(-3, -2), P), 'under-range field');
}

// 3. never steps more than the named amount per frame at 60 fps, even across jumps
{
  assert.ok(MAX_STEP_AT_60 > 0 && MAX_STEP_AT_60 <= 0.05, `the named step (${MAX_STEP_AT_60}) is small but real`);
  const gap = Object.freeze(placeLevelsOf(fake(0), P));
  const cloud = Object.freeze(placeLevelsOf(fake(1, 1), P));
  let cur = gap;
  let worst = 0;
  let moved = 0;
  for (let f = 0; f < 1200; f += 1) {
    // the camera jumps between a gap and a cloud every 150 frames
    const target = Math.floor(f / 150) % 2 === 0 ? cloud : gap;
    const next = easeLevels(cur, target, 1 / 60);
    for (const k of KEYS) {
      const d = Math.abs(next[k] - cur[k]);
      worst = Math.max(worst, d);
      moved += d;
    }
    cur = next;
  }
  assert.ok(worst <= MAX_STEP_AT_60 + 1e-9, `largest step ${worst} is over ${MAX_STEP_AT_60}`);
  assert.ok(moved > 3, `it does move when told to (${moved})`);
  // and it is a glide, not stuck: after one frame of a jump it has moved a little
  const one = easeLevels(gap, cloud, 1 / 60);
  assert.ok(one.wash > gap.wash, 'the first frame already moves');
  assert.ok(one.wash < cloud.wash, 'but never all the way in one frame');
}

// 4. at rest it reaches the target (exactly)
{
  const target = Object.freeze({ wash: 0.73, hiss: 0.21, shimmer: 0.4 });
  let cur = { wash: 0, hiss: 0.45, shimmer: 1 };
  for (let f = 0; f < 360; f += 1) cur = easeLevels(cur, target, 1 / 60);
  for (const k of KEYS) assert.equal(cur[k], target[k], `${k} reaches its target at rest`);
  // already there: stays
  const stay = easeLevels(target, target, 1 / 60);
  for (const k of KEYS) assert.equal(stay[k], target[k], `${k} holds at the target`);
  // and at a different frame rate (30 fps, 144 fps)
  for (const fps of [30, 144]) {
    let c = { wash: 0, hiss: 0, shimmer: 0 };
    for (let f = 0; f < fps * 6; f += 1) c = easeLevels(c, target, 1 / fps);
    for (const k of KEYS) assert.equal(c[k], target[k], `${k} reaches its target at ${fps} fps`);
  }
}

// 5. inputs untouched; out handled
{
  const prev = Object.freeze({ wash: 0.1, hiss: 0.2, shimmer: 0.3 });
  const next = Object.freeze({ wash: 0.9, hiss: 0.8, shimmer: 0.7 });
  const copy = JSON.stringify([prev, next]);
  const a = easeLevels(prev, next, 1 / 60);
  assert.equal(JSON.stringify([prev, next]), copy, 'easeLevels leaves prev and next alone');
  assert.notEqual(a, prev, 'a fresh object, not the input');
  assert.notEqual(a, next, 'a fresh object, not the target');
  const into = { wash: 0, hiss: 0, shimmer: 0 };
  assert.equal(easeLevels(prev, next, 1 / 60, into), into, 'out is returned when given');
  assert.deepEqual(into, a, 'out holds the same answer');
  const at = Object.freeze({ x: 1, y: 2, z: 3 });
  const seen = [];
  const field = Object.freeze({ at: (x, y, z) => (seen.push([x, y, z]), { gas: 0.5, stars: 0.5 }) });
  const l1 = placeLevelsOf(field, at);
  assert.deepEqual(seen[0], [1, 2, 3], 'the field is read at the point asked');
  const into2 = { wash: 0, hiss: 0, shimmer: 0 };
  assert.equal(placeLevelsOf(field, at, into2), into2, 'placeLevelsOf fills out');
  assert.deepEqual(into2, l1, 'same answer in out');
  assert.deepEqual(placeLevelsOf(field, at), l1, 'pure: the same in gives the same out');
  // `out` may be the prev (in-place easing) without trouble
  const inPlace = { wash: 0.1, hiss: 0.2, shimmer: 0.3 };
  const want = easeLevels(inPlace, next, 1 / 60);
  easeLevels(inPlace, next, 1 / 60, inPlace);
  assert.deepEqual(inPlace, want, 'easing into prev gives the same answer');
}

// 6. no NaN in empty space or on bad numbers
{
  const bads = [NaN, Infinity, -Infinity, undefined, null];
  for (const g of bads) {
    finite01(placeLevelsOf({ at: () => ({ gas: g, stars: g }) }, P), `field answers ${g}`);
    assert.equal(placeLevelsOf({ at: () => ({ gas: g, stars: g }) }, P).wash, 0, `a field answering ${g} is empty space: no wash`);
  }
  finite01(placeLevelsOf({ at: () => undefined }, P), 'field answers nothing');
  finite01(placeLevelsOf({ at: () => ({}) }, P), 'field answers an empty record');
  for (const v of [NaN, Infinity, -Infinity]) finite01(placeLevelsOf(fake(0.4), { x: v, y: v, z: v }), `position ${v}`);
  const L = Object.freeze({ wash: 0.2, hiss: 0.3, shimmer: 0.4 });
  const T = Object.freeze({ wash: 0.8, hiss: 0.1, shimmer: 0.9 });
  for (const dt of [NaN, Infinity, -Infinity, -1, 0, 1e9, 1e-12]) finite01(easeLevels(L, T, dt), `dt ${dt}`);
  const junk = Object.freeze({ wash: NaN, hiss: Infinity, shimmer: -5 });
  finite01(easeLevels(junk, T, 1 / 60), 'NaN prev');
  finite01(easeLevels(L, junk, 1 / 60), 'NaN target');
}

// 7. a stall cannot leap; zero time moves nothing
{
  const gap = Object.freeze({ wash: 0, hiss: 0.45, shimmer: 0 });
  const cloud = Object.freeze({ wash: 1, hiss: 0.05, shimmer: 0.5 });
  const stall = easeLevels(gap, cloud, 5);
  assert.ok(stall.wash <= 0.2, `a 5 s stall moved wash to ${stall.wash}: it leapt`);
  const none = easeLevels(gap, cloud, 0);
  for (const k of KEYS) assert.equal(none[k], gap[k], `no time, no move (${k})`);
  const back = easeLevels(cloud, gap, -1);
  for (const k of KEYS) assert.equal(back[k], cloud[k], `negative time, no move (${k})`);
}

console.log('check-cyclical-placesound: all claims held');
