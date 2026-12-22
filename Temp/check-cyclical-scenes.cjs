/**
 * CYCLICAL's PORTABLE: SCENES (app/lib/backdrops/cyclical/scenes.ts, push 7), held with memoryBackend and a tiny fake IndexedDB:
 *   1. round trip exact: knobs (unknown keys kept), clock, bodies (Float64 bit for bit, -0 too), galaxy, savedAt;
 *   2. decode refuses junk, truncated text, a wrong version, a text from another background, bad numbers; never throws;
 *   3. list / save / load / remove; replace by name; names cleaned (trim, upper case, set, 24 chars); caps (bodies, scenes, text);
 *   4. never touches 'debaser-starfieldplus' (default names asserted, and the fake IndexedDB sees only the scenes database);
 *      idbBackend with no IndexedDB: empty lists, refused saves, never throws; opened lazily;
 *   5. fitsRow at exactly the line, measured as store.ts measures a row (its ROW_ROOM and JSON.stringify(..).length read from the source);
 *   6. inputs never mutated (frozen deep), no Math.random, no clock read (Date, performance) anywhere in the module.
 * The module is transpiled in memory (no files written). SCENES_SRC names another source (the mutate script's plants).
 * Run: node Temp/check-cyclical-scenes.cjs
 */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const ts = require('typescript');

const ROOT = path.join(__dirname, '..');
const SRC = process.env.SCENES_SRC || path.join(ROOT, 'app', 'lib', 'backdrops', 'cyclical', 'scenes.ts');
const source = fs.readFileSync(SRC, 'utf8');
const js = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 } }).outputText;

/** Runs the module with Math.random and the clocks trapped, so any use fails the check. */
const trap = (what) => () => {
  throw new Error(`the module read ${what}`);
};
function load() {
  const mod = { exports: {} };
  const FakeDate = new Proxy(Date, { construct: trap('Date'), apply: trap('Date'), get: (t, k) => (k === 'now' ? trap('Date.now') : Reflect.get(t, k)) });
  const fakeMath = Object.create(Math);
  fakeMath.random = trap('Math.random');
  new Function('module', 'exports', 'Math', 'Date', 'performance', js)(mod, mod.exports, fakeMath, FakeDate, { now: trap('performance.now') });
  return mod.exports;
}
const S = load();

const deepFreeze = (o) => {
  if (o !== null && typeof o === 'object' && !Object.isFrozen(o)) {
    Object.freeze(o);
    for (const k of Object.keys(o)) deepFreeze(o[k]);
  }
  return o;
};
const bits = (n) => {
  const b = new DataView(new ArrayBuffer(8));
  b.setFloat64(0, n);
  return b.getBigUint64(0);
};
const sameBits = (a, b, msg) => assert.equal(bits(a), bits(b), `${msg}: ${a} vs ${b}`);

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
const rand = rng(7);
/** A random double of any magnitude, from random bits (finite only). */
const anyDouble = () => {
  for (;;) {
    const b = new DataView(new ArrayBuffer(8));
    b.setUint32(0, (rand() * 4294967296) >>> 0);
    b.setUint32(4, (rand() * 4294967296) >>> 0);
    const n = b.getFloat64(0);
    if (Number.isFinite(n)) return n;
  }
};

function makeScene(over = {}) {
  return {
    v: 1,
    name: 'MY SETUP',
    savedAt: 1765000000123,
    knobs: { gravity: 0.1 + 0.2, mode: 'sandbox', on: true, off: false, nothing: null, list: [1, 2.5, 'x', [3]], nested: { a: { b: 1e-300 } }, futureKnob: 123456789.123456789 },
    clock: { t: 1234.5678901234567, rate: 1 / 3 },
    bodies: [
      { kind: 1, x: 0.1, y: -0.2, z: 3e300, vx: 1e-310, vy: 5e-324, vz: -1.7976931348623157e308, m: Math.PI, r: Math.E, tag: 4 },
      { x: -0, y: 0, z: 1, m: 2 },
    ],
    galaxy: 12345,
    ...over,
  };
}

(async () => {
  // 1. Round trip.
  {
    const s = makeScene();
    const copy = JSON.parse(JSON.stringify(s));
    const text = S.encodeScene(deepFreeze(s));
    assert.equal(typeof text, 'string');
    const back = S.decodeScene(text);
    assert.ok(back, '1: decodes');
    assert.equal(back.v, 1);
    assert.equal(back.name, 'MY SETUP');
    sameBits(back.savedAt, s.savedAt, '1: savedAt');
    assert.deepEqual(back.knobs, copy.knobs, '1: knobs, unknown keys kept');
    sameBits(back.knobs.gravity, 0.1 + 0.2, '1: knob bits');
    sameBits(back.knobs.futureKnob, s.knobs.futureKnob, '1: knob bits 2');
    sameBits(back.clock.t, s.clock.t, '1: clock.t');
    sameBits(back.clock.rate, s.clock.rate, '1: clock.rate');
    assert.equal(back.bodies.length, 2);
    for (const k of ['kind', 'x', 'y', 'z', 'vx', 'vy', 'vz', 'm', 'r', 'tag']) {
      if (s.bodies[0][k] === undefined) assert.equal(back.bodies[0][k], undefined);
      else sameBits(back.bodies[0][k], s.bodies[0][k], `1: body 0 ${k}`);
    }
    sameBits(back.bodies[1].x, -0, '1: negative zero survives');
    assert.equal('vx' in back.bodies[1], false, '1: absent optional stays absent');
    assert.equal(back.galaxy, 12345);
    assert.equal(S.decodeScene(S.encodeScene(makeScene({ galaxy: null }))).galaxy, null, '1: galaxy null');
    // The sky's own part, kept as it is; none reads null; what is not plain data is refused.
    assert.equal(back.sky, null, '1: no sky');
    const sky = { web: { x: 0.1, y: -0, z: 16 }, galaxy: { t: 1 / 3, systems: [[1, 2.5, -3]], place: null } };
    const skied = S.decodeScene(S.encodeScene(makeScene({ sky, bodies: [{ x: 1, y: 2, z: 3, m: 4, tone: 0.3, heat: 0.7 }] })));
    assert.deepEqual(skied.sky, sky, '1: the sky, whole');
    sameBits(skied.sky.web.y, -0, '1: its negative zero');
    assert.deepEqual([skied.bodies[0].tone, skied.bodies[0].heat], [0.3, 0.7], '1: how a body is drawn');
    assert.equal(S.encodeScene(makeScene({ sky: { t: Number.NaN } })), '', '1: a sky with no number refused');
    assert.equal(S.encodeScene(back), text, '1: encode(decode(text)) is text');
    // Random doubles, bit for bit.
    for (let i = 0; i < 300; i += 1) {
      const vals = Array.from({ length: 6 }, anyDouble);
      const sc = makeScene({ knobs: { a: vals[0], b: [vals[1]] }, clock: { t: vals[2], rate: vals[3] }, savedAt: vals[4], bodies: [{ x: vals[5], y: vals[0], z: vals[1], m: vals[2], vx: vals[3] }] });
      const r = S.decodeScene(S.encodeScene(sc));
      assert.ok(r, '1: random decodes');
      sameBits(r.knobs.a, vals[0], '1: r knob');
      sameBits(r.knobs.b[0], vals[1], '1: r knob arr');
      sameBits(r.clock.t, vals[2], '1: r t');
      sameBits(r.clock.rate, vals[3], '1: r rate');
      sameBits(r.savedAt, vals[4], '1: r savedAt');
      sameBits(r.bodies[0].x, vals[5], '1: r body x');
      sameBits(r.bodies[0].vx, vals[3], '1: r body vx');
    }
    // A decoded scene shares nothing with the text's parse or the input.
    const again = S.decodeScene(text);
    again.knobs.nested.a.b = 0;
    assert.equal(S.decodeScene(text).knobs.nested.a.b, 1e-300);
    // A knob called __proto__ never reaches a prototype.
    const evil = text.replace('"knobs":{', '"knobs":{"__proto__":{"polluted":1},');
    const e = S.decodeScene(evil);
    assert.ok(e, '1: proto key tolerated');
    assert.equal({}.polluted, undefined, '1: no pollution');
    assert.equal(Object.getPrototypeOf(e.knobs), Object.prototype);
    assert.equal(e.knobs.polluted, undefined);
    assert.equal(e.knobs.nothing, null);
  }

  // 2. Refusals; never throws.
  {
    const good = S.encodeScene(makeScene());
    const obj = JSON.parse(good);
    const withObj = (f) => {
      const o = JSON.parse(good);
      f(o);
      return JSON.stringify(o);
    };
    const junk = ['', ' ', 'null', 'true', '0', '[]', '{}', '"x"', '{"k":', 'not json', '\u0000', '{"k":"cyclical-scene"}', '[[[[[[[[[[', JSON.stringify({ ...obj, extra: 1, v: 2 })];
    for (const j of junk) assert.equal(S.decodeScene(j), null, `2: junk ${JSON.stringify(j)}`);
    for (const j of [undefined, null, 5, {}, [], Symbol('x'), () => 1, NaN, true]) assert.doesNotThrow(() => S.decodeScene(j));
    for (const j of [undefined, null, 5, {}, [], true]) assert.equal(S.decodeScene(j), null, '2: non-string');
    for (let n = 0; n < good.length; n += 1) assert.equal(S.decodeScene(good.slice(0, n)), null, `2: truncated at ${n}`);
    assert.equal(S.decodeScene(withObj((o) => (o.v = 2))), null, '2: wrong version 2');
    assert.equal(S.decodeScene(withObj((o) => (o.v = 0))), null, '2: wrong version 0');
    assert.equal(S.decodeScene(withObj((o) => delete o.v)), null, '2: no version');
    assert.equal(S.decodeScene(withObj((o) => (o.v = '1'))), null, '2: version as text');
    assert.equal(S.decodeScene(withObj((o) => (o.k = 'starfieldplus-scene'))), null, '2: another background');
    assert.equal(S.decodeScene(withObj((o) => delete o.k)), null, '2: no tag');
    for (const field of ['name', 'savedAt', 'knobs', 'clock', 'bodies', 'galaxy']) assert.equal(S.decodeScene(withObj((o) => delete o[field])), null, `2: no ${field}`);
    assert.equal(S.decodeScene(withObj((o) => (o.name = ''))), null, '2: empty name');
    assert.equal(S.decodeScene(withObj((o) => (o.name = '!!!'))), null, '2: name of nothing allowed');
    assert.equal(S.decodeScene(withObj((o) => (o.name = 5))), null, '2: name not text');
    assert.equal(S.decodeScene(withObj((o) => (o.savedAt = 'now'))), null, '2: savedAt text');
    assert.equal(S.decodeScene(withObj((o) => (o.knobs = []))), null, '2: knobs an array');
    assert.equal(S.decodeScene(withObj((o) => (o.knobs = 5))), null, '2: knobs a number');
    assert.equal(S.decodeScene(withObj((o) => (o.clock = { t: 1 }))), null, '2: clock without rate');
    assert.equal(S.decodeScene(withObj((o) => (o.clock.t = '1'))), null, '2: clock text');
    assert.equal(S.decodeScene(withObj((o) => (o.bodies = {}))), null, '2: bodies an object');
    assert.equal(S.decodeScene(withObj((o) => (o.bodies[0] = 5))), null, '2: body a number');
    assert.equal(S.decodeScene(withObj((o) => delete o.bodies[0].m)), null, '2: body without mass');
    assert.equal(S.decodeScene(withObj((o) => (o.bodies[0].x = 'a'))), null, '2: body x text');
    assert.equal(S.decodeScene(withObj((o) => (o.bodies[0].vx = null))), null, '2: body vx null');
    assert.equal(S.decodeScene(withObj((o) => (o.bodies[0].tag = 'a'))), null, '2: body tag text');
    assert.equal(S.decodeScene(withObj((o) => (o.galaxy = 'x'))), null, '2: galaxy text');
    assert.equal(S.decodeScene(withObj((o) => (o.galaxy = undefined))), null, '2: galaxy missing');
    // NaN / Infinity have no text form: encode makes text decode refuses (JSON writes null).
    for (const bad of [NaN, Infinity, -Infinity]) {
      assert.equal(S.decodeScene(S.encodeScene(makeScene({ clock: { t: bad, rate: 1 } }))), null, `2: clock ${bad}`);
      assert.equal(S.decodeScene(S.encodeScene(makeScene({ knobs: { a: bad } }))), null, `2: knob ${bad}`);
      assert.equal(S.decodeScene(S.encodeScene(makeScene({ bodies: [{ x: bad, y: 0, z: 0, m: 1 }] }))), null, `2: body ${bad}`);
      assert.equal(S.decodeScene(S.encodeScene(makeScene({ savedAt: bad }))), null, `2: savedAt ${bad}`);
    }
    // Caps.
    const bodies = (n) => Array.from({ length: n }, (_, i) => ({ x: i, y: 0, z: 0, m: 1 }));
    assert.equal(S.MAX_BODIES, Number(/MOST_FREE_EVER = (\d+)/.exec(fs.readFileSync(path.join(ROOT, 'app', 'lib', 'backdrops', 'starfieldplus', 'powers.ts'), 'utf8'))[1]), '2: as many bodies as a galaxy may hold');
    assert.ok(S.decodeScene(S.encodeScene(makeScene({ bodies: bodies(S.MAX_BODIES) }))), '2: exactly the body cap is fine');
    assert.equal(S.decodeScene(S.encodeScene(makeScene({ bodies: bodies(S.MAX_BODIES + 1) }))), null, '2: one body over the cap');
    assert.equal(S.decodeScene(JSON.stringify({ ...obj, bodies: bodies(S.MAX_BODIES + 1) })), null, '2: hand-made text over the cap');
    const knobs = (n) => Object.fromEntries(Array.from({ length: n }, (_, i) => [`k${i}`, i]));
    assert.ok(S.decodeScene(S.encodeScene(makeScene({ knobs: knobs(S.MAX_KNOBS) }))), '2: the knob cap is fine');
    assert.equal(S.decodeScene(S.encodeScene(makeScene({ knobs: knobs(S.MAX_KNOBS + 1) }))), null, '2: over the knob cap');
    let deep = 1;
    for (let i = 0; i < S.MAX_DEPTH + 2; i += 1) deep = { a: deep };
    assert.equal(S.decodeScene(S.encodeScene(makeScene({ knobs: { deep } }))), null, '2: too deep');
    assert.equal(S.decodeScene('x'.repeat(S.MAX_TEXT + 1)), null, '2: text over the IndexedDB cap');
    const big = makeScene({ knobs: { pad: 'p'.repeat(S.MAX_TEXT) } });
    assert.equal(S.decodeScene(S.encodeScene(big)), null, '2: text over MAX_TEXT refused');
    // Unknown body fields are dropped; a prototype-bearing or non-plain scene is refused.
    assert.equal(S.decodeScene(withObj((o) => (o.bodies[0].zzz = 1))).bodies[0].zzz, undefined, '2: unknown body field dropped');
    assert.equal(S.cleanScene(new Map()), null);
    assert.equal(S.cleanScene(makeScene({ knobs: { f: () => 1 } })), null, '2: a function knob');
    assert.equal(S.cleanScene(makeScene({ knobs: { u: undefined } })), null, '2: an undefined knob');
    // Random mangling of good text never throws.
    for (let i = 0; i < 400; i += 1) {
      const chars = good.split('');
      for (let k = 0; k < 1 + (rand() * 5) | 0; k += 1) chars[(rand() * chars.length) | 0] = String.fromCharCode((rand() * 128) | 0);
      assert.doesNotThrow(() => S.decodeScene(chars.join('')), '2: mangled text');
    }
  }

  // 3. The store.
  {
    const mem = S.memoryBackend();
    const store = S.newSceneStore(mem);
    assert.deepEqual(await store.list(), [], '3: starts empty');
    assert.equal(await store.load('NOPE'), null);
    assert.equal(await store.remove('NOPE'), false, '3: removing nothing');
    const a = deepFreeze(makeScene({ name: 'alpha', savedAt: 100 }));
    assert.equal(await store.save(a), true);
    assert.deepEqual(await store.list(), [{ name: 'ALPHA', savedAt: 100 }], '3: name shown upper case');
    const got = await store.load('alpha');
    assert.ok(got);
    assert.equal(got.name, 'ALPHA');
    assert.deepEqual(got.bodies, JSON.parse(JSON.stringify(a.bodies)).map((b, i) => (i === 1 ? { ...b, x: -0 } : b)));
    assert.ok(await store.load('  Alpha  '), '3: load cleans the name');
    assert.equal(await store.save(makeScene({ name: 'beta', savedAt: 300 })), true);
    assert.equal(await store.save(makeScene({ name: 'gamma', savedAt: 200 })), true);
    assert.deepEqual((await store.list()).map((i) => i.name), ['BETA', 'GAMMA', 'ALPHA'], '3: newest first');
    assert.equal(await store.save(makeScene({ name: 'zeta', savedAt: 300 })), true);
    assert.deepEqual((await store.list()).map((i) => i.name), ['BETA', 'ZETA', 'GAMMA', 'ALPHA'], '3: ties by name');
    // Replace by name.
    assert.equal(await store.save(makeScene({ name: ' Alpha ', savedAt: 999, galaxy: 7 })), true);
    const list = await store.list();
    assert.equal(list.length, 4, '3: replaced, not added');
    assert.equal((await store.load('ALPHA')).galaxy, 7);
    assert.equal(list[0].name, 'ALPHA');
    // Remove.
    assert.equal(await store.remove('beta'), true);
    assert.equal(await store.load('BETA'), null);
    assert.equal(await store.remove('beta'), false);
    assert.equal((await store.list()).length, 3);
    // Refused saves leave the store as it was.
    const before = JSON.stringify(await store.list());
    assert.equal(await store.save(makeScene({ name: '???' })), false, '3: no usable name');
    assert.equal(await store.save(makeScene({ v: 2 })), false);
    assert.equal(await store.save(makeScene({ clock: { t: NaN, rate: 1 } })), false);
    assert.equal(await store.save(null), false);
    assert.equal(await store.save(makeScene({ bodies: Array.from({ length: S.MAX_BODIES + 1 }, () => ({ x: 0, y: 0, z: 0, m: 1 })) })), false, '3: too many bodies');
    assert.equal(await store.save(makeScene({ name: 'huge', knobs: { pad: 'p'.repeat(S.MAX_TEXT) } })), false, '3: too big for IndexedDB');
    assert.equal(JSON.stringify(await store.list()), before, '3: refusals changed nothing');
    // A scene too big for the row but under the IndexedDB cap is saved.
    const wide = makeScene({ name: 'wide', knobs: { pad: 'p'.repeat(10000) } });
    assert.equal(S.fitsRow(wide), false);
    assert.equal(await store.save(wide), true, '3: bigger than the row, still saveable');
    assert.equal((await store.load('wide')).knobs.pad.length, 10000);
    // Names.
    assert.equal(S.NAME_MAX, 24);
    assert.equal(S.cleanName('  hello   world  '), 'HELLO WORLD');
    assert.equal(S.cleanName('a'.repeat(40)), 'A'.repeat(24));
    assert.equal(S.cleanName('a'.repeat(23) + ' b'), 'A'.repeat(23), '3: a cut leaves no trailing space');
    assert.equal(S.cleanName('my-scene_1.2'), 'MY-SCENE_1.2');
    assert.equal(S.cleanName('<b>x</b>/\\"é'), 'BXB', '3: characters outside the set go');
    assert.equal(S.cleanName(''), null);
    assert.equal(S.cleanName('   '), null);
    assert.equal(S.cleanName('###'), null);
    assert.equal(S.cleanName(5), null);
    assert.equal(S.cleanName(undefined), null);
    for (let i = 0; i < 300; i += 1) {
      const raw = Array.from({ length: (rand() * 40) | 0 }, () => String.fromCharCode((rand() * 600) | 0)).join('');
      const c = S.cleanName(raw);
      if (c !== null) {
        assert.ok(c.length <= 24 && /^[A-Z0-9_.-]+( [A-Z0-9_.-]+)*$/.test(c), `3: clean name ${JSON.stringify(c)}`);
        assert.equal(S.cleanName(c), c, '3: cleaning is idempotent');
      }
    }
    // Store cap: a new name beyond MAX_SCENES is refused, replacing one is not.
    assert.equal(S.MAX_SCENES, 50, '3: the stated scene cap');
    const full = S.newSceneStore(S.memoryBackend());
    for (let i = 0; i < S.MAX_SCENES; i += 1) assert.equal(await full.save(makeScene({ name: `s${i}`, savedAt: i })), true);
    assert.equal(await full.save(makeScene({ name: 'one more' })), false, '3: store full');
    assert.equal(await full.save(makeScene({ name: 's3', galaxy: 1 })), true, '3: replacing when full');
    assert.equal((await full.list()).length, S.MAX_SCENES);
    // Corrupt entries and entries under the wrong key are skipped, never thrown on.
    const dirty = S.memoryBackend();
    const ds = S.newSceneStore(dirty);
    await ds.save(makeScene({ name: 'ok' }));
    await dirty.put('JUNK', 'not json');
    await dirty.put('OTHER', S.encodeScene(makeScene({ name: 'something else' })));
    await dirty.put('FOREIGN', JSON.stringify({ k: 'starfieldplus-scene', v: 1 }));
    assert.deepEqual((await ds.list()).map((i) => i.name), ['OK'], '3: list skips corrupt entries');
    assert.equal(await ds.load('JUNK'), null);
    assert.equal(await ds.load('OTHER'), null, '3: a text under another key is not that scene');
    // A backend that throws or rejects never makes the store throw.
    const boom = { get: async () => { throw new Error('x'); }, put: async () => { throw new Error('x'); }, delete: async () => { throw new Error('x'); }, keys: async () => { throw new Error('x'); } };
    const bs = S.newSceneStore(boom);
    assert.deepEqual(await bs.list(), []);
    assert.equal(await bs.save(makeScene()), false);
    assert.equal(await bs.load('a'), null);
    assert.equal(await bs.remove('a'), false);
  }

  // 4. Database names; no IndexedDB; the fake.
  {
    assert.equal(S.DEFAULT_DB.includes('starfieldplus'), false, '4: not starfieldplus');
    assert.notEqual(S.DEFAULT_DB, 'debaser-starfieldplus');
    assert.ok(S.DEFAULT_DB.startsWith('debaser-cyclical'), '4: CYCLICAL own name');
    assert.notEqual(S.DEFAULT_DB, 'debaser-cyclical', '4: not the atlas database (omega-atlas.ts opens it at version 1 with its own table)');
    assert.equal(S.DEFAULT_STORE, 'scenes');
    assert.equal(/debaser-starfieldplus/.test(source.replace(/\/\*[\s\S]*?\*\/|\/\/.*$/gm, '')), false, '4: the code never names the STARFIELDPLUS database');

    assert.equal(typeof globalThis.indexedDB, 'undefined', 'node has no IndexedDB here');
    const none = S.idbBackend();
    assert.equal(await none.get('X'), undefined);
    assert.deepEqual(await none.keys(), []);
    assert.equal(await none.put('X', 'y'), false, '4: refused save with no IndexedDB');
    await assert.doesNotReject(none.delete('X'));
    const ns = S.newSceneStore(none);
    assert.deepEqual(await ns.list(), []);
    assert.equal(await ns.save(makeScene()), false);
    assert.equal(await ns.load('A'), null);
    assert.equal(await ns.remove('A'), false);

    // A fake IndexedDB: records which databases and stores are opened.
    const opened = [];
    const dbs = new Map();
    const later = (f) => queueMicrotask(f);
    const makeReq = () => ({ onsuccess: null, onerror: null, result: undefined });
    const fire = (req, result) => later(() => { req.result = result; req.onsuccess && req.onsuccess({}); });
    globalThis.indexedDB = {
      open(name, version) {
        opened.push([name, version]);
        const req = { onsuccess: null, onerror: null, onupgradeneeded: null, onblocked: null, result: null };
        later(() => {
          let rec = dbs.get(name);
          const fresh = !rec;
          if (fresh) dbs.set(name, (rec = { stores: new Map() }));
          const db = {
            objectStoreNames: { contains: (s) => rec.stores.has(s) },
            createObjectStore: (s) => { opened.push(['store', s]); rec.stores.set(s, new Map()); },
            transaction(storeName, mode) {
              const m = rec.stores.get(storeName);
              if (!m) throw new Error('NotFoundError');
              const tx = { oncomplete: null, onerror: null, onabort: null };
              const wrap = (f, write) => { const r = makeReq(); later(() => { const v = f(); fire(r, v); if (write) later(() => later(() => tx.oncomplete && tx.oncomplete())); }); return r; };
              tx.objectStore = () => ({
                get: (k) => wrap(() => m.get(k), false),
                put: (v, k) => { assert.ok(mode === 'readwrite'); return wrap(() => { m.set(k, v); return k; }, true); },
                delete: (k) => { assert.ok(mode === 'readwrite'); return wrap(() => { m.delete(k); }, true); },
                getAllKeys: () => wrap(() => [...m.keys()].sort(), false),
              });
              return tx;
            },
          };
          req.result = db;
          if (fresh && req.onupgradeneeded) req.onupgradeneeded({});
          req.onsuccess && req.onsuccess({});
        });
        return req;
      },
    };
    try {
      const lazy = S.idbBackend();
      assert.equal(opened.length, 0, '4: opened lazily, not at construction');
      const st = S.newSceneStore(lazy);
      assert.deepEqual(await st.list(), []);
      assert.equal(await st.save(makeScene({ name: 'real', savedAt: 5 })), true, '4: saves through IndexedDB');
      assert.equal(await st.save(makeScene({ name: 'real', savedAt: 6, galaxy: 3 })), true);
      assert.equal(await st.save(makeScene({ name: 'two', savedAt: 7 })), true);
      assert.deepEqual((await st.list()).map((i) => [i.name, i.savedAt]), [['TWO', 7], ['REAL', 6]]);
      assert.equal((await st.load('real')).galaxy, 3);
      assert.equal(await st.remove('real'), true);
      assert.equal(await st.load('real'), null);
      // A second backend object over the same database sees the same scenes.
      assert.equal((await S.newSceneStore(S.idbBackend()).list()).length, 1);
      for (const [n] of opened) if (n !== 'store') assert.equal(n, 'debaser-cyclical-scenes', `4: opened ${n}`);
      assert.ok(opened.length >= 1);
      assert.ok(opened.every((o) => o[0] !== 'debaser-starfieldplus'), '4: never opened STARFIELDPLUS');
      assert.deepEqual([...dbs.keys()], ['debaser-cyclical-scenes']);
      assert.deepEqual([...dbs.get('debaser-cyclical-scenes').stores.keys()], ['scenes']);
      // Own names are used when given.
      await S.newSceneStore(S.idbBackend('some-db', 'tbl')).save(makeScene());
      assert.ok(dbs.has('some-db') && dbs.get('some-db').stores.has('tbl'), '4: own names honoured');
      // A failed open resolves to nothing, once.
      globalThis.indexedDB = { open: () => { const r = { onerror: null }; later(() => r.onerror && r.onerror({})); return r; } };
      const failing = S.newSceneStore(S.idbBackend('x'));
      assert.deepEqual(await failing.list(), []);
      assert.equal(await failing.save(makeScene()), false);
      globalThis.indexedDB = { open: () => { throw new Error('SecurityError'); } };
      assert.equal(await S.newSceneStore(S.idbBackend('y')).save(makeScene()), false, '4: open throwing is caught');
    } finally {
      delete globalThis.indexedDB;
    }
  }

  // 5. fitsRow: measured as store.ts measures a row.
  {
    const storeSrc = fs.readFileSync(path.join(ROOT, 'app', 'lib', 'backdrops', 'store.ts'), 'utf8');
    const room = Number(/export const ROW_ROOM = (\d+);/.exec(storeSrc)?.[1]);
    assert.equal(room, 3400, '5: store.ts ROW_ROOM is 3400');
    assert.equal(S.SCENE_ROW_ROOM, room, '5: scenes.ts uses the same room');
    assert.ok(/JSON\.stringify\(row\)\.length <= ROW_ROOM/.test(storeSrc), '5: store.ts still measures a row as JSON.stringify(row).length <= ROW_ROOM');
    const pad = (n) => makeScene({ knobs: { pad: 'p'.repeat(n) } });
    const base = JSON.stringify(JSON.parse(S.encodeScene(pad(0)))).length;
    assert.equal(S.sceneBytes(pad(0)), base, '5: sceneBytes is the text length');
    assert.equal(S.sceneBytes(pad(0)), S.encodeScene(pad(0)).length);
    const exact = pad(room - base);
    assert.equal(S.sceneBytes(exact), room, '5: built to exactly the room');
    assert.equal(S.fitsRow(exact), true, '5: exactly the room fits');
    assert.equal(S.sceneBytes(pad(room - base + 1)), room + 1);
    assert.equal(S.fitsRow(pad(room - base + 1)), false, '5: one over does not fit');
    assert.equal(S.fitsRow(pad(0)), true);
    // The line counts characters, as .length does (a two-byte letter counts once, an astral one twice).
    const wide = makeScene({ knobs: { pad: 'é'.repeat(room - base) } });
    assert.equal(S.fitsRow(wide), JSON.stringify(JSON.parse(S.encodeScene(wide))).length <= room);
    // A scene with a name that cleans to another length is measured as saved.
    assert.equal(S.sceneBytes(makeScene({ name: 'a' })), S.sceneBytes(makeScene({ name: 'A' })));
    // Realistic scene: 20 knobs and 6 bodies fit; 256 bodies do not.
    assert.equal(S.fitsRow(makeScene({ bodies: Array.from({ length: 256 }, (_, i) => ({ x: i * 0.123456789, y: 1.23456789, z: 0.1, m: 5 })) })), false);
  }

  // 6. Inputs never mutated; no random, no clocks.
  {
    const s = deepFreeze(makeScene());
    const snap = JSON.stringify(s);
    S.encodeScene(s);
    S.cleanScene(s);
    S.sceneBytes(s);
    S.fitsRow(s);
    const st = S.newSceneStore(S.memoryBackend());
    await st.save(s);
    await st.load('MY SETUP');
    assert.equal(JSON.stringify(s), snap, '6: inputs untouched');
    const frozenText = Object.freeze(S.encodeScene(s));
    S.decodeScene(frozenText);
    const out = S.decodeScene(frozenText);
    assert.equal(Object.isFrozen(out), false, '6: a decoded scene is a fresh object');
    assert.notEqual(out.knobs, s.knobs);
    assert.notEqual(out.bodies[0], s.bodies[0]);
    const stripped = source.replace(/\/\*[\s\S]*?\*\/|\/\/.*$/gm, '');
    assert.equal(/Math\.random|Date\.now|new Date|performance\.now|Date\(/.test(stripped), false, '6: no random, no clock in the source');
    assert.equal(/\bdocument\b|\bwindow\b|localStorage|fetch\(/.test(stripped), false, '6: no DOM or network');
    assert.equal(/^import (?!type)/m.test(source), false, '6: only type imports');
    // Same input, same text (no hidden state).
    assert.equal(S.encodeScene(makeScene()), S.encodeScene(makeScene()));
  }

  // A scene saved on a pace clock keeps its pace (REAL TIME, 1 MINUTE/S); a broken one is dropped, the scene kept.
  {
    const slow = S.decodeScene(S.encodeScene(makeScene({ clock: { t: 5, rate: 1e-8, pace: 1 } })));
    assert.equal(slow.clock.pace, 1, 'pace: kept');
    assert.equal('pace' in S.decodeScene(S.encodeScene(makeScene({ clock: { t: 5, rate: 1 } }))).clock, false, 'pace: none when there was none');
    assert.equal('pace' in S.cleanScene(makeScene({ clock: { t: 5, rate: 1, pace: 'x' } })).clock, false, 'pace: a broken one dropped');
  }

  console.log('check-cyclical-scenes: OK');
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
