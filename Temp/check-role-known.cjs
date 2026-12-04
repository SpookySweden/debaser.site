/*
 * Scratch check for ASK 5 (coordinator-1204, 2026-12-04; card R1130-71): whether the reader's moderation role has been read,
 * the rule the phone's REPORTS waits on, with BOTH data sources, run from the root:
 *   npx tsc app/lib/moderation/role-known.ts app/lib/moderation/mock-moderation-repository.ts app/lib/moderation/supabase-moderation-repository.ts --rootDir app --outDir Temp/role-known-render --module commonjs --target es2020 --moduleResolution node --skipLibCheck --esModuleInterop --strictNullChecks
 *   node Temp/check-role-known.cjs
 *
 * The provider (app/components/ModerationProvider.tsx) asks the store for `myRole` in an effect and keeps the answer with the
 * reader it was read for; `roleKnown(me, read)` is what it hands out. Here the real mock store (this browser's storage, faked)
 * and the real Supabase store (its client faked, answering a moment later: no network, no database) are each asked exactly as
 * the provider asks, and the rule is read before and after the answer: unknown before, known after, with the right role, for
 * a moderator, the owner, somebody else, a failed read and a switch of account. (What the phone draws from it:
 * check-phone-screens-render.cjs, "REPORTS while the reader or their role is still being read".)
 */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const OUT = './role-known-render';

function stub(file, exports) {
  const resolved = require.resolve(file);
  require.cache[resolved] = { id: resolved, filename: resolved, loaded: true, exports: { __esModule: true, ...exports } };
}

/* --- the fakes ----------------------------------------------------------------------------------------------------------- */
const kept = new Map();
global.window = {
  localStorage: {
    getItem: (key) => (kept.has(key) ? kept.get(key) : null),
    setItem: (key, value) => kept.set(key, String(value)),
    removeItem: (key) => kept.delete(key),
  },
  addEventListener: () => undefined,
  removeEventListener: () => undefined,
  dispatchEvent: () => true,
};

// The Supabase client: `from('moderators').select(...).eq('user_id', me).maybeSingle()` answers after a tick with `answer`.
let answer = { data: null, error: null };
let noDatabase = false;
const asked = [];
const fakeClient = {
  from(table) {
    const query = {
      select: () => query,
      eq: (column, value) => (asked.push([table, column, value]), query),
      maybeSingle: () => new Promise((resolve) => setTimeout(() => resolve(answer), 5)),
    };
    return query;
  },
};
stub(`${OUT}/lib/supabase/client.js`, { getSupabaseBrowserClient: () => (noDatabase ? null : fakeClient) });

const { roleKnown } = require(`${OUT}/lib/moderation/role-known.js`);
const { getMockModerationStore, MOCK_MODERATION_KEY } = require(`${OUT}/lib/moderation/mock-moderation-repository.js`);
const { getSupabaseModerationStore } = require(`${OUT}/lib/moderation/supabase-moderation-repository.js`);

/* --- the provider's way of asking ------------------------------------------------------------------------------------------ */
const NO_ROLE = { moderator: false, owner: false };
async function asProviderAsks(store, me) {
  let read = null;
  const answered = store
    .myRole(me)
    .catch(() => NO_ROLE)
    .then((role) => {
      read = { me, role };
    });
  const before = roleKnown(me, read);
  await answered;
  return { before, after: roleKnown(me, read), role: read.role };
}

let failures = 0;
// One after another: the fakes (the Supabase answer, the kept storage) are shared.
let chain = Promise.resolve();
function test(name, fn) {
  chain = chain.then(() =>
    Promise.resolve()
      .then(fn)
      .then(
        () => console.log(`ok   ${name}`),
        (error) => {
          failures += 1;
          console.log(`FAIL ${name}\n     ${String(error.message).replace(/\s+/g, ' ').slice(0, 900)}`);
        },
      ),
  );
}

/* --- the rule itself ------------------------------------------------------------------------------------------------------- */
test('the rule: nobody signed in is known; a reader is known only once an answer read for that same reader has landed', () => {
  assert.equal(roleKnown(null, null), true, 'signed out: nothing to wait for');
  assert.equal(roleKnown('a', null), false, 'signed in, nothing read');
  assert.equal(roleKnown('b', { me: 'a' }), false, 'an answer read for another account (a switch)');
  assert.equal(roleKnown('a', { me: 'a' }), true, 'their own answer');
});

/* --- the mock store -------------------------------------------------------------------------------------------------------- */
test('mock store: the house account (its owner) is unknown until myRole answers, then a moderator and the owner', async () => {
  kept.clear();
  const store = getMockModerationStore();
  const house = await asProviderAsks(store, 'debaser-site');
  assert.deepEqual(house, { before: false, after: true, role: { moderator: true, owner: true } });
});

test('mock store: a moderator added in this browser and somebody who is not one, each unknown first', async () => {
  kept.clear();
  window.localStorage.setItem(MOCK_MODERATION_KEY, JSON.stringify({ moderators: [{ id: 'debaser-site', owner: true, addedAt: new Date(0).toISOString() }, { id: 'mod-1', owner: false, addedAt: new Date(0).toISOString() }] }));
  const store = getMockModerationStore();
  assert.deepEqual(await asProviderAsks(store, 'mod-1'), { before: false, after: true, role: { moderator: true, owner: false } });
  assert.deepEqual(await asProviderAsks(store, 'reader-1'), { before: false, after: true, role: NO_ROLE });
});

/* --- the Supabase store ---------------------------------------------------------------------------------------------------- */
test('Supabase store: a moderator row is unknown until it answers, then a moderator; asked of moderators by user_id', async () => {
  const store = getSupabaseModerationStore();
  answer = { data: { user_id: 'mod-1', is_owner: false }, error: null };
  asked.length = 0;
  assert.deepEqual(await asProviderAsks(store, 'mod-1'), { before: false, after: true, role: { moderator: true, owner: false } });
  assert.deepEqual(asked, [['moderators', 'user_id', 'mod-1']]);
  answer = { data: { user_id: 'owner-1', is_owner: true }, error: null };
  assert.deepEqual(await asProviderAsks(store, 'owner-1'), { before: false, after: true, role: { moderator: true, owner: true } });
});

test('Supabase store: no row, a refused read and no database at all each end known and not a moderator (never stuck on READING)', async () => {
  const store = getSupabaseModerationStore();
  answer = { data: null, error: null };
  assert.deepEqual(await asProviderAsks(store, 'reader-1'), { before: false, after: true, role: NO_ROLE });
  answer = { data: null, error: { message: 'permission denied' } };
  assert.deepEqual(await asProviderAsks(store, 'reader-1'), { before: false, after: true, role: NO_ROLE });
  noDatabase = true;
  try {
    assert.deepEqual(await asProviderAsks(store, 'reader-1'), { before: false, after: true, role: NO_ROLE });
  } finally {
    noDatabase = false;
  }
});

/* --- the provider hands the rule out ----------------------------------------------------------------------------------------- */
test('ModerationProvider hands out roleKnown(me, read) and nobody-signed-in defaults to known', () => {
  // The provider's effects do not run in a server render, so the live behaviour is the stores' above plus the drive
  // (scripts/drive-phone-reports.cjs); this pins that the provider uses this rule and no other.
  const source = fs.readFileSync(path.join(__dirname, '..', 'app', 'components', 'ModerationProvider.tsx'), 'utf8');
  assert.match(source, /roleKnown: roleKnown\(me, read\)/);
  assert.match(source, /const NOBODY: ModerationContextValue = \{[^}]*roleKnown: true/);
});

chain.then(() => {
  if (failures > 0) {
    console.log(`\n${failures} failed`);
    process.exit(1);
  }
  console.log('\nall role-known checks passed');
});
