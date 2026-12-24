/*
 * KEPT (R1130-65, 2026-12-01): what this browser keeps per account (app/lib/kept/kept.ts), on a fake IndexedDB.
 *   - a copy reads back only under its own account and version;
 *   - writeKept refuses, writing nothing, when the stored session is not that account at that moment (signed out in
 *     another tab, or can't tell), and takes the copy back out if a sign-out lands during the write;
 *   - forgetKept forgets that account's copies only;
 *   - a browser that refuses IndexedDB (a private window): nothing throws, reads are null, writes are false;
 *   - the test-only NEXT_PUBLIC_MOCK_DELAY_MS is named only in the mock stores, in no Supabase store or component, and
 *     in no committed .env file.
 * The coordinator's conditions 1-3 (2026-12-01). The board on screen (kept first paint, UPDATING, sign-out, two tabs,
 * a refusing browser) is scripts/drive-kept-board.cjs on a mock server.
 * Red first: `node Temp/check-kept.cjs --mutant nosession` (the session check taken out) and `--mutant delayname`
 * (a Supabase store naming the delay) must each fail.
 *   npx tsc app/lib/kept/kept.ts --rootDir app --outDir Temp/kept-out --module commonjs --target es2020 --moduleResolution node --jsx react-jsx --skipLibCheck --esModuleInterop
 *   node Temp/check-kept.cjs
 */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { execSync } = require('node:child_process');

const ROOT = path.join(__dirname, '..');
const OUT = path.join(__dirname, 'kept-out');
const mutant = process.argv.includes('--mutant') ? process.argv[process.argv.indexOf('--mutant') + 1] : null;

let passed = 0;
const ok = (label) => {
  passed += 1;
  console.log(`  ok  ${label}`);
};

// The session as the stored one would say it: an id, null for nobody, undefined for can't tell.
let session = undefined;
function stub(file, exports) {
  const resolved = require.resolve(path.join(OUT, file));
  require.cache[resolved] = { id: resolved, filename: resolved, loaded: true, exports: { __esModule: true, ...exports } };
}
stub('lib/auth/auth-repository.js', { USING_MOCK_AUTH: true, getAuthRepository: () => ({}) });
stub('lib/auth/mock-auth.js', { peekMockSessionUserId: () => session });

// A fake idb-keyval: one Map per store, or a browser that refuses.
let idbMode = 'ok';
let duringSet = null;
const data = new Map();
const fakeIdb = {
  createStore: () => {
    if (idbMode === 'no-open') throw new Error('refused');
    return 'store';
  },
  get: async (key) => {
    if (idbMode === 'reject') throw new Error('refused');
    return data.get(key);
  },
  set: async (key, value) => {
    if (idbMode === 'reject') throw new Error('refused');
    data.set(key, structuredClone(value));
    if (duringSet !== null) duringSet();
  },
  del: async (key) => {
    if (idbMode === 'reject') throw new Error('refused');
    data.delete(key);
  },
  keys: async () => {
    if (idbMode === 'reject') throw new Error('refused');
    return [...data.keys()];
  },
};
const idbPath = require.resolve('idb-keyval');
require.cache[idbPath] = { id: idbPath, filename: idbPath, loaded: true, exports: { __esModule: true, ...fakeIdb } };

const keptFile = path.join(OUT, 'lib/kept/kept.js');
function freshKept() {
  delete require.cache[require.resolve(keptFile)];
  if (mutant === 'nosession') {
    const source = fs.readFileSync(keptFile, 'utf8');
    const cut = source.replace(/if \(keptSessionAccount\(\) !== account\)/g, 'if (false)');
    if (cut === source) throw new Error('mutant anchor not found');
    const mutantFile = path.join(OUT, 'lib/kept/kept-mutant.js');
    fs.writeFileSync(mutantFile, cut);
    delete require.cache[require.resolve(mutantFile)];
    return require(mutantFile);
  }
  return require(keptFile);
}

(async () => {
  globalThis.window = {};
  globalThis.indexedDB = {};
  let kept = freshKept();
  const board = { threads: [{ id: 't1' }], pins: [] };

  // 1. Per account and version.
  session = 'u1';
  assert.equal(await kept.writeKept('u1', 'forum.board', 1, board), true);
  assert.deepEqual((await kept.readKept('u1', 'forum.board', 1))?.data, board);
  assert.equal(await kept.readKept('u2', 'forum.board', 1), null);
  assert.equal(await kept.readKept('guest', 'forum.board', 1), null);
  assert.equal(await kept.readKept('u1', 'forum.board', 2), null);
  ok('a copy reads back only under its own account and version');
  assert.equal(kept.keptAccountOf(null), 'guest');
  assert.equal(kept.keptAccountOf('u1'), 'u1');
  assert.equal(kept.keptSessionAccount(), 'u1');
  ok('the account is the user id, or guest');

  // 2. The refusal: a stale tab still showing u1 after a sign-out elsewhere.
  session = null;
  assert.equal(kept.keptSessionAccount(), 'guest');
  const before = JSON.stringify([...data]);
  assert.equal(await kept.writeKept('u1', 'forum.board', 1, { threads: [{ id: 'stale' }], pins: [] }), false);
  assert.equal(JSON.stringify([...data]), before);
  ok('signed out elsewhere: writeKept under the member is refused and writes nothing');
  session = 'u2';
  assert.equal(await kept.writeKept('u1', 'forum.board', 1, board), false);
  ok('another account signed in: refused');
  session = undefined;
  assert.equal(kept.keptSessionAccount(), null);
  assert.equal(await kept.writeKept('u1', 'forum.board', 1, board), false);
  assert.equal(await kept.writeKept('guest', 'forum.board', 1, board), false);
  ok("can't tell who is signed in: nothing is written");

  // 3. A sign-out that lands while the copy is being written takes it back out.
  session = 'u1';
  await kept.forgetKept('u1');
  duringSet = () => {
    session = null;
  };
  assert.equal(await kept.writeKept('u1', 'forum.board', 1, board), false);
  duringSet = null;
  assert.equal(data.has('u1:forum.board'), false);
  ok('a sign-out during the write: the copy is taken back out');

  // 4. forgetKept forgets that account only.
  session = 'u1';
  await kept.writeKept('u1', 'forum.board', 1, board);
  await kept.writeKept('u1', 'media.history', 1, ['x']);
  session = null;
  await kept.writeKept('guest', 'forum.board', 1, board);
  await kept.forgetKept('u1');
  assert.deepEqual([...data.keys()].sort(), ['guest:forum.board']);
  ok("forgetKept takes every copy of that account and nobody else's");

  // 4b. What a list showed last (in memory only): per account, never stored, and forgotten with the copies, IndexedDB or none.
  kept.remember('u1', 'docs:recent', ['mine']);
  kept.remember('u2', 'docs:recent', ['theirs']);
  assert.deepEqual(kept.recall('u1', 'docs:recent'), ['mine']);
  assert.equal(kept.recall('u1', 'docs:mine'), null);
  assert.equal(data.has('u1:docs:recent'), false);
  await kept.forgetKept('u1');
  assert.equal(kept.recall('u1', 'docs:recent'), null);
  assert.deepEqual(kept.recall('u2', 'docs:recent'), ['theirs']);
  ok('what a list showed last is remembered per account, never stored, and forgotten with the account');

  // 5. A browser that refuses IndexedDB.
  for (const mode of ['no-open', 'reject']) {
    idbMode = mode;
    kept = freshKept();
    session = 'u1';
    assert.equal(await kept.readKept('u1', 'forum.board', 1), null);
    assert.equal(await kept.writeKept('u1', 'forum.board', 1, board), false);
    await kept.forgetKept('u1');
    ok(`IndexedDB refused (${mode}): nothing throws, reads are null, writes are false`);
  }
  delete globalThis.indexedDB;
  idbMode = 'ok';
  kept = freshKept();
  assert.equal(await kept.readKept('u1', 'forum.board', 1), null);
  assert.equal(await kept.writeKept('u1', 'forum.board', 1, board), false);
  ok('no IndexedDB at all: the same');

  // 6. The test-only delay stays in the mock stores.
  // The mutant plants a real, untracked component naming it, so the search itself is what must catch it.
  const planted = path.join(ROOT, 'app/components/KeptDelayMutant.tsx');
  if (mutant === 'delayname') fs.writeFileSync(planted, 'export const x = process.env.NEXT_PUBLIC_MOCK_DELAY_MS;\n');
  let named;
  try {
    named = execSync('git grep -l --untracked NEXT_PUBLIC_MOCK_DELAY_MS -- app', { cwd: ROOT, encoding: 'utf8' })
      .split('\n')
      .filter(Boolean)
      .map((file) => file.replace(/\\/g, '/'));
  } finally {
    if (mutant === 'delayname') fs.rmSync(planted, { force: true });
  }
  // The watch mock store too (R1201-25: a room key pressed again while a slow add to a room's queue is still going).
  // And app/lib/mock-wait.ts (R1130-64): MEDIA's mock reads wait through it.
  const allowed = new Set(['app/lib/forum/mock-repository.ts', 'app/lib/comms/mock-comms-repository.ts', 'app/lib/watch/mock-watch-repository.ts', 'app/lib/mock-wait.ts']);
  const wrong = named.filter((file) => !allowed.has(file));
  assert.deepEqual(wrong, [], `NEXT_PUBLIC_MOCK_DELAY_MS named outside the mock stores: ${wrong.join(', ')}`);
  ok('NEXT_PUBLIC_MOCK_DELAY_MS is named only in the mock stores');
  // mockWait is called only by mock stores, and in history.ts (a store that is both) only on its mock path.
  const waiting = execSync('git grep -n --untracked "mockWait()" -- app', { cwd: ROOT, encoding: 'utf8' })
    .split('\n')
    .filter(Boolean)
    .map((line) => line.replace(/\\/g, '/'));
  const waitOk = (line) => /^app\/lib\/[a-z-]+\/mock-[a-z-]+\.ts:/.test(line) || line.startsWith('app/lib/mock-wait.ts:') || /^app\/lib\/recommender\/history\.ts:\d+:\s*if \(db === null\) return mockWait\(\)/.test(line);
  const strayWaits = waiting.filter((line) => !waitOk(line));
  assert.deepEqual(strayWaits, [], `mockWait() called off a mock path: ${strayWaits.join(' | ')}`);
  ok(`mockWait() is called only on mock paths (${waiting.length} calls)`);
  const envFiles = execSync('git ls-files -- ".env*"', { cwd: ROOT, encoding: 'utf8' }).split('\n').filter(Boolean);
  for (const file of envFiles) assert.equal(fs.readFileSync(path.join(ROOT, file), 'utf8').includes('NEXT_PUBLIC_MOCK_DELAY_MS'), false, file);
  ok(`and in no committed .env file (${envFiles.length} read)`);

  console.log(`\ncheck-kept: ${passed} passed${mutant ? ` (MUTANT ${mutant}: this run should have failed)` : ''}`);
  if (mutant) process.exit(3);
})().catch((error) => {
  console.error(error);
  process.exit(1);
});
