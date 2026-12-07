/**
 * CYCLICAL OMEGA's keep-loaded LRU (app/lib/backdrops/cyclical/keep.ts, D9 (c)). Held:
 *   1. under the budget nothing goes; over it, the least recently used go first, one by one, until it fits (an exact fit stays);
 *   2. a `get` makes a seed recent; `peek` and `has` do not;
 *   3. the pinned seed is never evicted (even oldest, even alone over the budget); `unpin` then evicts what is owed;
 *      pinning another lets the first go; a seed can be pinned before it is kept;
 *   4. every eviction is reported (seed, the very state, its bytes), oldest first, after it has left the keep, to a callback
 *      that may itself read the keep; `drop` and `clear` report nothing;
 *   5. the size is the caller's function: read once per put and per resize, junk (NaN, negative) counts as 0; replacing a seed
 *      does not count it twice; `resize` re-measures;
 *   6. states and options are never mutated (frozen ones go through);
 *   7. a random run of 200k operations keeps the invariants: total = the sum of what is kept, over budget only by the pin,
 *      the pinned seed never reported, a reported seed gone.
 * The module is transpiled in memory. KEEP_SRC names another source to test (the mutate script's plants).
 * Run: node Temp/check-cyclical-keep.cjs
 */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const ts = require('typescript');

const SRC = process.env.KEEP_SRC || path.join(__dirname, '..', 'app', 'lib', 'backdrops', 'cyclical', 'keep.ts');
const js = ts.transpileModule(fs.readFileSync(SRC, 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 } }).outputText;
const mod = { exports: {} };
new Function('module', 'exports', js)(mod, mod.exports);
const K = mod.exports;

/** A keep whose states are frozen { id, bytes } and which records its evictions. */
function make(budgetBytes) {
  const log = { evicted: [], sized: 0 };
  const opts = Object.freeze({
    budgetBytes,
    size: (s) => {
      log.sized += 1;
      return s.bytes;
    },
    onEvict: (seed, state, bytes) => log.evicted.push({ seed, state, bytes }),
  });
  return { k: K.newKeep(opts), log, opts };
}
const st = (id, bytes) => Object.freeze({ id, bytes });
const ids = (log) => log.evicted.map((e) => e.seed);

// 1. Budget and order.
{
  const { k, log } = make(100);
  K.put(k, 1, st(1, 40));
  K.put(k, 2, st(2, 40));
  assert.deepEqual(ids(log), [], 'under the budget nothing goes');
  K.put(k, 3, st(3, 20));
  assert.deepEqual(ids(log), [], 'an exact fit stays (100 of 100)');
  assert.equal(K.bytesOf(k), 100);
  K.put(k, 4, st(4, 10));
  assert.deepEqual(ids(log), [1], 'over by 10: the oldest goes, and only it');
  assert.equal(K.bytesOf(k), 70);
  K.put(k, 5, st(5, 90));
  assert.deepEqual(ids(log), [1, 2, 3], 'one big arrival evicts oldest first, and stops as soon as it fits (4 stays at 100 of 100)');
  assert.deepEqual(K.seedsOf(k), [4, 5]);
  assert.equal(K.bytesOf(k), 100);
  assert.equal(K.countOf(k), 2);
  K.put(k, 6, st(6, 500));
  assert.deepEqual(K.seedsOf(k), [], 'a state bigger than the whole budget does not stay');
  assert.equal(K.bytesOf(k), 0);
}

// 2. Recency.
{
  const { k, log } = make(100);
  K.put(k, 1, st(1, 40));
  K.put(k, 2, st(2, 40));
  assert.equal(K.get(k, 1).id, 1);
  assert.equal(K.get(k, 99), undefined);
  K.put(k, 3, st(3, 40));
  assert.deepEqual(ids(log), [2], 'a get made 1 recent, so 2 went');
  assert.deepEqual(K.seedsOf(k), [1, 3]);
  // peek and has leave the order alone.
  assert.equal(K.peek(k, 1).id, 1);
  assert.equal(K.has(k, 1), true);
  assert.equal(K.has(k, 7), false);
  assert.deepEqual(K.seedsOf(k), [1, 3], 'peek and has do not touch');
  K.put(k, 4, st(4, 40));
  assert.deepEqual(ids(log), [2, 1], 'so 1 was still the oldest');
  // A put of a seed already kept makes it recent too.
  const b = make(100);
  K.put(b.k, 1, st(1, 30));
  K.put(b.k, 2, st(2, 30));
  K.put(b.k, 1, st(1, 30));
  K.put(b.k, 3, st(3, 50));
  assert.deepEqual(ids(b.log), [2], 'replacing 1 made it recent');
}

// 3. Pin.
{
  const { k, log } = make(100);
  K.put(k, 1, st(1, 60));
  K.pin(k, 1);
  K.put(k, 2, st(2, 30));
  K.put(k, 3, st(3, 30));
  assert.deepEqual(ids(log), [2], 'the pinned one is the oldest but 2 goes');
  assert.equal(K.has(k, 1), true);
  K.put(k, 4, st(4, 100));
  assert.deepEqual(ids(log), [2, 3, 4], 'everything else goes before the pin');
  assert.deepEqual(K.seedsOf(k), [1]);
  // The pin alone over the budget stays; unpin evicts it.
  K.put(k, 1, st(1, 150));
  assert.deepEqual(K.seedsOf(k), [1], 'the pin stays though over the budget');
  assert.equal(K.bytesOf(k), 150);
  assert.deepEqual(ids(log), [2, 3, 4], 'and is not reported');
  K.unpin(k, 5);
  assert.equal(K.has(k, 1), true, 'unpinning another seed does nothing');
  K.unpin(k, 1);
  assert.deepEqual(ids(log), [2, 3, 4, 1], 'unpin evicts what the pin was holding over the budget');
  assert.equal(K.bytesOf(k), 0);

  // Pinning another lets the first go.
  const p = make(100);
  K.put(p.k, 1, st(1, 60));
  K.put(p.k, 2, st(2, 30));
  K.pin(p.k, 1);
  K.put(p.k, 3, st(3, 30));
  assert.deepEqual(ids(p.log), [2]);
  K.pin(p.k, 3);
  K.put(p.k, 4, st(4, 30));
  assert.deepEqual(ids(p.log), [2, 1], 'the first pin is no longer safe');
  assert.equal(K.has(p.k, 3), true);

  // Pinning another seed evicts the old pin at once if it was only there by the pin's grace.
  const o = make(100);
  K.pin(o.k, 1);
  K.put(o.k, 1, st(1, 150));
  K.put(o.k, 2, st(2, 10));
  assert.deepEqual(ids(o.log), [2], 'the arrival goes, the pin stays');
  K.pin(o.k, 3);
  assert.deepEqual(ids(o.log), [2, 1], 'pinning 3 evicts the old, over-budget pin at once, before 3 is even kept');
  K.put(o.k, 3, st(3, 10));
  assert.deepEqual(ids(o.log), [2, 1], 'pinning 3 evicts the old, over-budget pin');
  assert.deepEqual(K.seedsOf(o.k), [3]);

  // Pinned ahead of its put.
  const a = make(100);
  K.pin(a.k, 7);
  K.put(a.k, 1, st(1, 50));
  K.put(a.k, 7, st(7, 40));
  K.put(a.k, 2, st(2, 50));
  assert.deepEqual(ids(a.log), [1], 'a seed pinned before it was kept is safe once it is');
  K.put(a.k, 3, st(3, 50));
  assert.deepEqual(ids(a.log), [1, 2]);
  assert.equal(K.has(a.k, 7), true);
}

// 4. Reporting.
{
  const { k, log } = make(50);
  const s1 = st(1, 30);
  K.put(k, 1, s1);
  K.put(k, 2, st(2, 30));
  assert.equal(log.evicted.length, 1);
  assert.equal(log.evicted[0].state, s1, 'the very state is handed back');
  assert.equal(log.evicted[0].bytes, 30);
  assert.equal(K.has(k, 1), false);
  // The callback sees the keep already whole, and may read it.
  const seen = [];
  const r = K.newKeep({
    budgetBytes: 50,
    size: (s) => s.bytes,
    onEvict: (seed) => seen.push({ seed, has: K.has(r, seed), total: K.bytesOf(r), count: K.countOf(r) }),
  });
  K.put(r, 1, st(1, 30));
  K.put(r, 2, st(2, 30));
  K.put(r, 3, st(3, 10));
  K.put(r, 4, st(4, 45));
  assert.deepEqual(seen.map((s) => s.seed), [1, 2, 3], 'oldest first');
  for (const s of seen) assert.equal(s.has, false, 'already out of the keep when reported');
  assert.deepEqual([seen[0].total, seen[0].count], [30, 1], 'put 2 evicted 1: reported with 2 kept');
  assert.deepEqual([seen[1].total, seen[1].count, seen[2].total, seen[2].count], [45, 1, 45, 1], 'put 4 evicted 2 and 3: both reported once the keep was whole (only 4 left)');
  // drop and clear report nothing.
  const d = make(100);
  K.put(d.k, 1, st(1, 10));
  K.put(d.k, 2, st(2, 10));
  assert.equal(K.drop(d.k, 1), true);
  assert.equal(K.drop(d.k, 1), false);
  assert.equal(K.bytesOf(d.k), 10, 'drop gives its bytes back');
  K.pin(d.k, 2);
  K.clear(d.k);
  assert.deepEqual(d.log.evicted, [], 'drop and clear report nothing');
  assert.equal(K.countOf(d.k), 0);
  assert.equal(K.bytesOf(d.k), 0);
  K.put(d.k, 2, st(2, 200));
  assert.deepEqual(ids(d.log), [2], 'clear let go of the pin (2 was pinned)');
  // No callback is fine.
  const q = K.newKeep({ budgetBytes: 10, size: (s) => s.bytes });
  assert.doesNotThrow(() => K.put(q, 1, st(1, 99)));
}

// 5. The caller's size.
{
  const { k, log } = make(100);
  K.put(k, 1, st(1, 30));
  K.put(k, 2, st(2, 30));
  K.get(k, 1);
  K.peek(k, 2);
  K.has(k, 2);
  assert.equal(log.sized, 2, 'size is read once per put, not on a get');
  K.put(k, 1, st(1, 50));
  assert.equal(K.bytesOf(k), 80, 'replacing a seed does not count it twice');
  assert.equal(K.countOf(k), 2);
  // resize re-measures a state that grew.
  const grown = { bytes: 10 };
  const g = make(100);
  K.put(g.k, 1, st(1, 50));
  K.put(g.k, 2, grown);
  grown.bytes = 80;
  assert.equal(K.bytesOf(g.k), 60, 'not measured again by itself');
  K.resize(g.k, 2);
  assert.equal(K.bytesOf(g.k), 80, 'resize measured it again, and evicted the oldest to fit');
  assert.deepEqual(ids(g.log), [1]);
  K.resize(g.k, 42);
  // Junk sizes count as 0.
  const j = make(100);
  K.put(j.k, 1, st(1, NaN));
  K.put(j.k, 2, st(2, -50));
  K.put(j.k, 3, st(3, Infinity));
  assert.equal(K.bytesOf(j.k), 0);
  assert.equal(K.countOf(j.k), 3);
}

// 6. Nothing is mutated (the states and the options are frozen: a write would throw in strict mode).
{
  const { k, log, opts } = make(60);
  assert.doesNotThrow(() => {
    for (let i = 0; i < 20; i += 1) {
      K.put(k, i, st(i, 10));
      K.get(k, i - 2);
      K.pin(k, i);
    }
    K.unpin(k, 19);
    K.resize(k, 19);
    K.drop(k, 18);
  });
  assert.ok(log.evicted.length > 0);
  assert.equal(Object.isFrozen(opts), true);
  assert.equal(k.budgetBytes, 60);
}

// 7. Random run: the invariants after every operation.
{
  let s = 12345;
  const rand = () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 4294967296;
  };
  const evicted = [];
  const k = K.newKeep({ budgetBytes: 1000, size: (st_) => st_.bytes, onEvict: (seed, state) => evicted.push({ seed, state }) });
  const model = new Map(); // seed -> bytes, as the keep should hold them
  let pinned = null;
  for (let i = 0; i < 200_000; i += 1) {
    const seed = Math.floor(rand() * 40);
    const op = rand();
    evicted.length = 0;
    if (op < 0.45) {
      const state = st(seed, Math.floor(rand() * 400));
      K.put(k, seed, state);
      model.set(seed, state.bytes);
    } else if (op < 0.65) K.get(k, seed);
    else if (op < 0.75) {
      K.pin(k, seed);
      pinned = seed;
    } else if (op < 0.82) {
      K.unpin(k, seed);
      if (pinned === seed) pinned = null;
    } else if (op < 0.9) {
      if (K.drop(k, seed)) model.delete(seed);
      else assert.equal(model.has(seed), false);
    } else if (op < 0.95) K.resize(k, seed);
    else K.peek(k, seed);
    for (const e of evicted) {
      assert.notEqual(e.seed, pinned, `7: op ${i}: the pinned seed ${pinned} was evicted`);
      assert.equal(K.has(k, e.seed), false, `7: op ${i}: a reported seed is still kept`);
      model.delete(e.seed);
    }
    // total = the sum of what is kept
    let sum = 0;
    for (const seedKept of K.seedsOf(k)) {
      assert.ok(model.has(seedKept), `7: op ${i}: seed ${seedKept} kept but not in the model`);
      sum += model.get(seedKept);
    }
    assert.equal(K.countOf(k), model.size, `7: op ${i}: count`);
    assert.equal(K.bytesOf(k), sum, `7: op ${i}: total is not the sum`);
    // over the budget only by the pin: without the pinned one it fits
    if (sum > 1000) {
      assert.ok(pinned !== null && K.has(k, pinned), `7: op ${i}: over budget (${sum}) with nothing pinned`);
      assert.ok(sum - model.get(pinned) <= 1000, `7: op ${i}: over budget by more than the pin`);
    }
  }
}

console.log('check-cyclical-keep: OK');
