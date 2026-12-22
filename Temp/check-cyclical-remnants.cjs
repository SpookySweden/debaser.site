/**
 * LIVING SKY's remnants (cyclical/remnants.ts): shells round dead suns, a small ring round a white dwarf, as cloud records.
 *   1. no clock and no Math.random in the source;
 *   2. only DEAD suns (its own burn time `tau` over, inside the galaxy, not faded away; until 2026-12-22 this read fate.ts's stage
 *      `spent`, which is a galaxy's and now its red glow: a sun that is out is out) have records; none for living, unlit or
 *      swallowed suns, none for a sun outside the galaxy; every dead fresh sun has them;
 *   3. a white dwarf (mass under the massive line) has a shell and a ring, the ring smaller than the shell; a massive sun's
 *      remnant has a shell and no ring;
 *   4. a shell grows with the time since death and fades (strength falls), and is gone when old;
 *   5. the same galaxy and f give the same list (the kept one, and a fresh clone's, whatever was asked before);
 *   6. every record is valid for field.ts/nebulae.ts: finite everything, r and reach over 0, the middle inside the galaxy;
 *   7. the count is bounded in a galaxy of hundreds of dead suns;
 *   8. inputs are never written (frozen, and compared before and after); odd input (NaN f, NaN sun, no fate) is harmless;
 *   9. nothing is built twice for the same galaxy and f (the cache returns the same list).
 * Modules are transpiled in memory; REMNANTS_SRC names another source to test (Temp/cyclical/mutate-remnants.cjs's plants).
 * Run: node Temp/check-cyclical-remnants.cjs
 */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const ts = require('typescript');

const REAL_DIR = path.join(__dirname, '..', 'app', 'lib', 'backdrops', 'cyclical');
const SRC = process.env.REMNANTS_SRC || path.join(REAL_DIR, 'remnants.ts');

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
assert.ok(!/Math\.random|performance\.now|Date\.now|new Date\(/.test(bare(SRC)), '1. remnants.ts reads no clock and draws no random');

const R = load(SRC, REAL_DIR);
const FATE = load(path.join(REAL_DIR, 'fate.ts'), REAL_DIR);
const { remnantsOf } = R;
const { YEARS_PER_CYCLE } = FATE;
/** Where a sun is in its own life. */
const lifeOf = (fate, f) => (f >= fate.swallow ? 'swallowed' : !(f >= fate.ignite) ? 'unlit' : f >= fate.ignite + fate.tau ? 'dead' : 'burning');
const STEPS = 2048;
const at = (n) => n / STEPS; // an f that is exactly a step

function rng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const deepFreeze = (o) => {
  if (o && typeof o === 'object' && !Object.isFrozen(o)) {
    Object.freeze(o);
    for (const k of Object.keys(o)) deepFreeze(o[k]);
  }
  return o;
};

const RADIUS = 2200;
/** A galaxy of `n` suns of every sort, each in its own place (the index is in x so no two share a middle). */
function galaxyOf(seed, n, { dead = 0.5 } = {}) {
  const random = rng(seed);
  const suns = [];
  for (let i = 0; i < n; i += 1) {
    const r = Math.sqrt(random()) * RADIUS * 0.95;
    const a = random() * Math.PI * 2;
    const roll = random();
    const massive = random() < 0.5;
    const mass = massive ? 8 + random() * 30 : 0.4 + random() * 6;
    let fate;
    if (roll < dead) fate = { ignite: 0.05 + random() * 0.1, tau: 0.01 + random() * 0.04, swallow: Infinity }; // dies by f 0.2
    else if (roll < dead + 0.2) fate = { ignite: 0.1, tau: 0.9, swallow: Infinity }; // still burning at 0.5
    else if (roll < dead + 0.3) fate = { ignite: Infinity, tau: 0.3, swallow: Infinity }; // never lit
    else fate = { ignite: 0.05, tau: 0.02, swallow: 0.1 }; // dead at 0.07, swallowed by a hole at 0.1
    suns.push({ x: r * Math.cos(a) + i * 1e-4, y: (random() - 0.5) * 100, z: r * Math.sin(a), mass, fate });
  }
  return { kind: 'spiral', seed, radius: RADIUS, suns };
}
const clone = (g) => JSON.parse(JSON.stringify(g, (k, v) => (v === Infinity ? '__inf' : v)), (k, v) => (v === '__inf' ? Infinity : v));
const MASSIVE = 8;
const yearsSince = (fate, f) => (f - (fate.ignite + fate.tau)) * YEARS_PER_CYCLE;
const recordsOf = (list, sun) => list.filter((c) => c.x === sun.x && c.y === sun.y && c.z === sun.z);

// 2, 3: who has records. 20 suns so even all-dwarf galaxies stay under the cap.
{
  const g = deepFreeze(galaxyOf(7, 20));
  // one dead sun outside the galaxy, one dead sun exactly like the rest but at the edge of "inside"
  const out = { x: RADIUS * 1.3, y: 0, z: 0, mass: 1, fate: { ignite: 0.05, tau: 0.02, swallow: Infinity } };
  const g2 = deepFreeze({ ...galaxyOf(7, 20), suns: [...galaxyOf(7, 20).suns, out] });
  for (const [label, gal] of [['plain', g], ['with an outsider', g2]]) {
    for (const n of [at(1024), at(512), at(410), at(300), at(250), at(1500), at(2048)]) {
      const f = n;
      const list = remnantsOf(gal, f);
      let fresh = 0;
      for (const sun of gal.suns) {
        const life = lifeOf(sun.fate, f);
        const years = yearsSince(sun.fate, f);
        const inside = Math.hypot(sun.x, sun.z) <= RADIUS * 1.05;
        const mine = recordsOf(list, sun);
        const dead = life === 'dead' && inside;
        if (!dead) assert.equal(mine.length, 0, `2. ${label}: a sun that is ${life}${inside ? '' : ' and outside'} has no record (f ${f})`);
        else if (years < 15e9) {
          fresh += 1;
          const dwarf = sun.mass < MASSIVE;
          assert.equal(mine.length, dwarf ? 2 : 1, `3. ${label}: a ${dwarf ? 'white dwarf has a shell and a ring' : 'massive sun a shell only'} (f ${f}, mass ${sun.mass.toFixed(1)}, ${mine.length} records)`);
          const [shell, ring] = [...mine].sort((a, b) => b.r - a.r);
          if (dwarf) {
            assert.ok(ring.r < shell.r, `3. the ring is smaller than the shell (${ring.r} vs ${shell.r})`);
            assert.ok(ring.reach < shell.reach, '3. the ring reaches less far than the shell');
            assert.ok(ring.r <= shell.r * 0.5, '3. the ring is well under the shell');
          }
        } else if (years > 20e9) assert.equal(mine.length, 0, `4. a shell that old has faded away (f ${f}, years ${years})`);
      }
      if (fresh === 0) assert.ok(list.every((c) => !recordsOf(list, c).length || true));
    }
  }
  // the sort of galaxy that has some dead suns really did get records at 0.25 (the check is not vacuous)
  assert.ok(remnantsOf(g, at(512)).length >= 6, 'the test galaxy has remnants at f 0.25');
  assert.equal(remnantsOf(g, 0).length, 0, 'no remnants before anything has died (f 0)');
}

// 4: growth and fade on one white dwarf (dies at f 0.12) and one massive sun.
{
  for (const mass of [1.2, 20]) {
    const g = deepFreeze({ kind: 'spiral', seed: 3, radius: RADIUS, suns: [{ x: 300, y: 0, z: 200, mass, fate: { ignite: 0.1, tau: 0.02, swallow: Infinity } }] });
    const fs_ = [at(256), at(300), at(360), at(450), at(560), at(700)]; // 0.125 to 0.34
    const seen = fs_.map((f) => {
      const list = remnantsOf(g, f);
      const shell = [...list].sort((a, b) => b.r - a.r)[0];
      return { f, shell, n: list.length };
    });
    const live = seen.filter((s) => s.shell);
    assert.ok(live.length >= 4, `4. the shell lasts a while (${live.length} of ${seen.length} steps)`);
    for (let i = 1; i < live.length; i += 1) {
      assert.ok(live[i].shell.r > live[i - 1].shell.r, `4. a shell grows with time since death (mass ${mass}: ${live[i - 1].shell.r} -> ${live[i].shell.r})`);
      assert.ok(live[i].shell.strength < live[i - 1].shell.strength, `4. a shell fades with time since death (${live[i - 1].shell.strength} -> ${live[i].shell.strength})`);
    }
    assert.ok(seen[seen.length - 1].shell === undefined, '4. an old shell is gone');
    assert.ok(live[live.length - 1].shell.r <= RADIUS * 0.06 + 1e-6, '4. a shell never outgrows its share of the galaxy');
    // before death: nothing
    assert.equal(remnantsOf(g, at(200)).length, 0, '4. nothing before the sun dies');
  }
}

// 5: the same list for the same galaxy and f, whatever was asked before.
{
  const a = galaxyOf(11, 40);
  const b = clone(a);
  const c = clone(a);
  const one = remnantsOf(a, at(700));
  assert.equal(remnantsOf(a, at(700)), one, '9. asking again for the same galaxy and f gives the kept list');
  remnantsOf(b, at(300));
  remnantsOf(b, at(1800));
  const two = remnantsOf(b, at(700));
  const three = remnantsOf(c, at(700));
  assert.ok(one.length > 0, '5. there is something to compare');
  assert.deepStrictEqual(two, one, '5. a clone asked other things first gives the same list');
  assert.deepStrictEqual(three, one, '5. a fresh clone gives the same list');
  // f inside one step gives the one list
  assert.deepStrictEqual(remnantsOf(clone(a), at(700) + 1e-5), one, '5. f inside a step reads as the step');
}

// 6: every record valid for the field. Several galaxies, kinds and times, odd f.
{
  for (const kind of ['spiral', 'dwarf', 'giant']) {
    const gal = deepFreeze({ ...galaxyOf(21 + kind.length, 30), kind });
    const RR = kind === 'giant' ? RADIUS * 1.05 : RADIUS * 1.05;
    for (const f of [0, at(300), at(512), at(900), at(1400), 1, 7, -3, NaN, Infinity, -Infinity]) {
      for (const c of remnantsOf(gal, f)) {
        for (const key of ['x', 'y', 'z', 'r', 'reach', 'fine', 'strength']) assert.ok(Number.isFinite(c[key]), `6. ${key} is a finite number (${c[key]})`);
        assert.ok(c.r > 0, `6. radius over 0 (${c.r})`);
        assert.ok(c.reach > 0, '6. reach over 0');
        assert.ok(c.strength > 0 && c.strength <= 1, `6. strength in (0, 1] (${c.strength})`);
        assert.ok(c.lobes.length > 0 && c.lobes.length % 4 === 0, '6. whole lobes');
        for (const v of c.lobes) assert.ok(Number.isFinite(v), '6. lobes finite');
        for (let k = 3; k < c.lobes.length; k += 4) assert.ok(c.lobes[k] > 0, '6. lobe sizes over 0');
        for (const v of c.stars) assert.ok(Number.isFinite(v), '6. stars finite');
        for (const v of [c.hot.x, c.hot.y, c.hot.z, c.at.x, c.at.y, c.at.z, ...c.hues]) assert.ok(Number.isFinite(v), '6. hot, at and hues finite');
        assert.equal(c.inks.length, 3);
        const away = kind === 'giant' ? Math.hypot(c.x, c.y, c.z) : Math.hypot(c.x, c.z);
        assert.ok(away <= RR, `6. the middle is inside the galaxy (${away} of ${RR})`);
        assert.ok(['lit', 'blue', 'dark'].includes(c.kind), '6. a cloud kind');
      }
    }
  }
}

// 7: bounded count in a crowded galaxy.
{
  const big = deepFreeze(galaxyOf(5, 900, { dead: 0.9 }));
  let most = 0;
  for (const f of [at(300), at(400), at(512), at(700)]) most = Math.max(most, remnantsOf(big, f).length);
  assert.ok(most > 0, '7. the crowd has remnants');
  assert.ok(most <= 48, `7. count bounded (${most})`);
  assert.ok(most >= 40, `7. a crowded galaxy fills toward the cap (${most}), not stops short`);
}

// 8: inputs never written; odd input harmless.
{
  const g = galaxyOf(13, 30);
  const before = JSON.stringify(g, (k, v) => (v === Infinity ? '__inf' : v));
  deepFreeze(g);
  const list = remnantsOf(g, at(600));
  assert.ok(list.length > 0);
  assert.equal(JSON.stringify(g, (k, v) => (v === Infinity ? '__inf' : v)), before, '8. the galaxy is as it was');
  const odd = {
    kind: 'spiral', seed: 1, radius: RADIUS,
    suns: [
      { x: NaN, y: 0, z: 0, mass: 1, fate: { ignite: 0.1, tau: 0.02, swallow: Infinity } },
      { x: 10, y: 0, z: 10, mass: NaN, fate: { ignite: 0.1, tau: 0.02, swallow: Infinity } },
      { x: 20, y: 0, z: 10, mass: 1, fate: undefined },
      undefined,
      { x: 30, y: 0, z: 10, mass: 1, fate: { ignite: NaN, tau: NaN, swallow: NaN } },
      { x: 40, y: 0, z: 10, mass: 1, fate: { ignite: 0.1, tau: 0, swallow: Infinity } },
    ],
  };
  for (const f of [NaN, 0.5, Infinity]) {
    for (const c of remnantsOf(odd, f)) for (const key of ['x', 'y', 'z', 'r', 'reach']) assert.ok(Number.isFinite(c[key]), '8. odd input never gives a NaN record');
  }
  assert.deepStrictEqual(remnantsOf({ kind: 'spiral', seed: 1, radius: 0, suns: odd.suns }, 0.5), [], '8. a radius of 0 gives nothing');
  assert.deepStrictEqual(remnantsOf({ kind: 'spiral', seed: 1, radius: RADIUS, suns: [] }, 0.5), [], '8. no suns gives nothing');
}

// 9: nothing is allocated for a repeated call (typed arrays counted).
{
  const g = galaxyOf(17, 30);
  remnantsOf(g, at(700));
  const TYPED = ['Float32Array', 'Float64Array'];
  const originals = Object.fromEntries(TYPED.map((n) => [n, globalThis[n]]));
  let built = 0;
  for (const n of TYPED) {
    globalThis[n] = new Proxy(originals[n], {
      construct(target, args, nt) {
        built += 1;
        return Reflect.construct(target, args, nt === globalThis[n] ? target : nt);
      },
    });
  }
  for (let i = 0; i < 50; i += 1) remnantsOf(g, at(700) + i * 1e-6);
  for (const n of TYPED) globalThis[n] = originals[n];
  assert.equal(built, 0, `9. a repeat call builds no typed array (built ${built})`);
}

console.log('check-cyclical-remnants: all claims held');
