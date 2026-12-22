/*
 * A visitor's PAUSE against a browser storage that works, refuses a write, or throws (review of l2-polish-4: S-f): app/lib/history/visitor-pause.ts.
 *   npx tsc app/lib/history/visitor-pause.ts --outDir Temp/out-visitor-pause --rootDir app --module commonjs --target es2022 --lib es2022,dom --skipLibCheck --esModuleInterop --moduleResolution node --strictNullChecks
 *
 * - nothing stored: not paused; '1': paused; any other value: not paused
 * - a storage that cannot be read: PAUSED (fails closed), and `window.localStorage` itself throwing counts the same
 * - a storage that refuses the write: the key can still be flipped for the visit, and flipped back (RESUME is never stuck)
 * - a write that works again takes over from the memory
 */
const assert = require('node:assert/strict');
const { join } = require('node:path');

const v = require(join(__dirname, 'out-visitor-pause', 'lib', 'history', 'visitor-pause.js'));

let steps = 0;
const step = (name, fn) => {
  fn();
  v.forgetVisitorPauseMemory();
  steps += 1;
  console.log(`  ok  ${name}`);
};
const store = (over = {}) => {
  const held = new Map();
  return { held, getItem: (k) => (held.has(k) ? held.get(k) : null), setItem: (k, x) => held.set(k, x), ...over };
};

step('nothing stored is not paused; 1 is paused; anything else is not', () => {
  const s = store();
  assert.equal(v.readVisitorPaused(() => s), false);
  s.held.set(v.VISITOR_PAUSED_KEY, '1');
  assert.equal(v.readVisitorPaused(() => s), true);
  s.held.set(v.VISITOR_PAUSED_KEY, '0');
  assert.equal(v.readVisitorPaused(() => s), false);
  s.held.set(v.VISITOR_PAUSED_KEY, 'true');
  assert.equal(v.readVisitorPaused(() => s), false);
});

step('a storage that cannot be read says PAUSED, and so does one that throws when it is reached at all', () => {
  const unreadable = store({ getItem: () => { throw new Error('storage is off'); } });
  assert.equal(v.readVisitorPaused(() => unreadable), true);
  assert.equal(v.readVisitorPaused(() => { throw new Error('no localStorage'); }), true);
});

step('a write is kept in the storage', () => {
  const s = store();
  assert.equal(v.writeVisitorPaused(() => s, true), true);
  assert.equal(s.held.get(v.VISITOR_PAUSED_KEY), '1');
  assert.equal(v.readVisitorPaused(() => s), true);
  v.writeVisitorPaused(() => s, false);
  assert.equal(v.readVisitorPaused(() => s), false);
});

step('a storage that refuses the write: the key still flips for the visit, and back', () => {
  const refuses = store({ setItem: () => { throw new Error('storage is full'); } });
  assert.equal(v.writeVisitorPaused(() => refuses, true), true, 'the choice holds');
  assert.equal(v.readVisitorPaused(() => refuses), true, 'PAUSE reads paused');
  v.writeVisitorPaused(() => refuses, false);
  assert.equal(v.readVisitorPaused(() => refuses), false, 'RESUME works: the key is not stuck');
});

step('a storage that cannot be read or written: the key still flips, from the memory', () => {
  const dead = store({ getItem: () => { throw new Error('off'); }, setItem: () => { throw new Error('off'); } });
  assert.equal(v.readVisitorPaused(() => dead), true, 'unknown reads as paused');
  v.writeVisitorPaused(() => dead, false);
  assert.equal(v.readVisitorPaused(() => dead), false, 'RESUME holds for the visit');
  v.writeVisitorPaused(() => dead, true);
  assert.equal(v.readVisitorPaused(() => dead), true);
});

step('a write that works again takes over from the memory', () => {
  const s = store({ setItem: () => { throw new Error('full'); } });
  v.writeVisitorPaused(() => s, true);
  const fine = store();
  v.writeVisitorPaused(() => fine, false);
  assert.equal(v.readVisitorPaused(() => fine), false);
});

console.log(`${steps} steps passed`);
