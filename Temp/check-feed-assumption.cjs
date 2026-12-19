/*
 * The feed's assumption kept in this browser (SPEC-media-redesign.md, phase 4; l2-discovery-1): app/lib/web/feed-assumption.ts against a stand-in
 * localStorage. A missing, garbled or throwing store is BALANCED (today's feed); a choice is kept and read back; a store that refuses the write
 * still holds the choice for the visit; the server's first draw is BALANCED.
 *   npx tsc app/lib/web/feed-assumption.ts --outDir Temp/out-feed-assumption --rootDir app --module commonjs --target es2022 --lib es2022,dom --skipLibCheck --esModuleInterop --moduleResolution node --strictNullChecks
 */
const assert = require('node:assert/strict');
const { join } = require('node:path');

const KEY = 'debaser.media.feed-assumption.v1';
let store = new Map();
let mode = 'works';
global.window = {
  localStorage: {
    getItem: (key) => {
      if (mode === 'throws') throw new Error('storage is off');
      return store.has(key) ? store.get(key) : null;
    },
    setItem: (key, value) => {
      if (mode === 'throws' || mode === 'refuses') throw new Error('storage is full');
      store.set(key, value);
    },
  },
  addEventListener() {},
  removeEventListener() {},
};
const a = require(join(__dirname, 'out-feed-assumption', 'lib', 'web', 'feed-assumption.js'));

let steps = 0;
const step = (name, fn) => {
  fn();
  steps += 1;
  console.log(`  ok  ${name}`);
};

step('nothing stored: BALANCED', () => {
  assert.equal(a.readAssumption(), 'balanced');
  assert.equal(a.currentAssumption(), 'balanced');
});
step('garbage stored (an unknown word, an empty string, a number): BALANCED', () => {
  for (const bad of ['bogus', '', '3', 'NEW', 'null']) {
    store.set(KEY, bad);
    assert.equal(a.readAssumption(), 'balanced', JSON.stringify(bad));
  }
});
step('a throwing store reads as BALANCED', () => {
  mode = 'throws';
  assert.equal(a.readAssumption(), 'balanced');
  mode = 'works';
});
step('a choice is kept and read back, and a listener hears it', () => {
  let heard = 0;
  const off = a.subscribeToAssumption(() => (heard += 1));
  a.setAssumption('new');
  assert.equal(store.get(KEY), 'new');
  assert.equal(a.currentAssumption(), 'new');
  assert.equal(heard, 1);
  off();
  a.setAssumption('familiar');
  assert.equal(heard, 1, 'a listener that left hears nothing');
  assert.equal(a.currentAssumption(), 'familiar');
});
step('a store that refuses the write still holds the choice for the visit; a later good write wins again', () => {
  mode = 'refuses';
  a.setAssumption('new');
  assert.equal(a.currentAssumption(), 'new');
  mode = 'works';
  a.setAssumption('balanced');
  assert.equal(a.currentAssumption(), 'balanced');
  assert.equal(store.get(KEY), 'balanced');
});
step("the server's first draw is BALANCED", () => {
  assert.equal(a.serverAssumption(), 'balanced');
});

console.log(`${steps} steps passed`);
