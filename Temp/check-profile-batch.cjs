/*
 * R1130-53 point 4: a page's profiles are read in one request, not one per account (run from the root):
 *   npx tsc app/lib/profile/profile-cache.ts app/lib/profile/supabase-profile-repository.ts app/lib/profile/mock-profile-repository.ts --outDir Temp/profile-batch-out --module commonjs --target es2020 --moduleResolution node --skipLibCheck --esModuleInterop
 *   node Temp/check-profile-batch.cjs
 *
 * The live board, cold, asked `profiles?id=eq.<one id>` nine times for a guest and ten for a member. What this holds:
 *   1. the Supabase store's getProfiles is ONE read (`in('id', ...)`) with exactly the select getProfile makes, signed in
 *      and not, and gives for every id what getProfile gives: the row, null for a missing id, null for an id the
 *      database's policy hides from this visitor (the fake applies one policy to both kinds of read), no extra rows;
 *      a refusal is the same plain error;
 *   2. the mock store's getProfiles gives what its getProfile gives, missing ids included;
 *   3. the cache sends accounts asked for together as one getProfiles call (never getProfile), hands each reader its
 *      own row, remembers "no row" as an answer, splits past PROFILE_BATCH_MAX, never asks again for an account
 *      already read, marks every account in a refused batch as failed (so they are asked again), and rereadProfiles
 *      (sign-in) is one read for everything held;
 *   4. a store without getProfiles (a hand-made stand-in) is still asked one by one.
 */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const Module = require('node:module');
const path = require('node:path');

const OUT = path.join(__dirname, 'profile-batch-out');
const find = (tail) => {
  for (const base of [OUT, path.join(OUT, 'lib'), path.join(OUT, 'app', 'lib')]) {
    const file = path.join(base, tail);
    if (fs.existsSync(file)) return file;
  }
  throw new Error(`not compiled: ${tail} (run the header's npx tsc line)`);
};

// --- A fake Supabase client: one table, one visibility policy for every kind of read. --------------------------------
const reads = [];
let signedIn = false;
let refuse = false;
const TABLE = {
  u1: { id: 'u1', display_name: 'ONE', hidden_from_visitors: false },
  u2: { id: 'u2', display_name: 'TWO', hidden_from_visitors: false },
  u3: { id: 'u3', display_name: 'HIDDEN', hidden_from_visitors: true },
};
const policy = (row) => !(row.hidden_from_visitors && !signedIn);
const asRow = (row) => ({
  id: row.id, display_name: row.display_name, name_colour: null, bio: 'b', status: '', show_tags: true, show_profile_comments: true,
  show_avatar_comments: true, show_song_comments: true, hide_listening: false, current_version_id: null, avatar_crop: null,
  avatar_crop_x: null, avatar_crop_y: null, current_song_version_id: null,
  ...(signedIn ? { country_code: 'SE', updated_at: '2026-12-01T00:00:00Z', show_online: true, privacy_seen: true, room_chat_on_discuss: true } : {}),
  profile_avatar_versions: [], profile_song_versions: [], profile_tags: [], profile_comments: [],
});
const fakeClient = {
  auth: { getSession: async () => ({ data: { session: signedIn ? { access_token: 't' } : null } }) },
  from(table) {
    return {
      select(columns) {
        const answer = (rows) => (refuse ? { data: null, error: { message: 'permission denied for table profiles' } } : { data: rows, error: null });
        return {
          eq(column, value) {
            reads.push({ table, columns, kind: 'eq', column, value });
            return { maybeSingle: async () => { const r = answer(Object.values(TABLE).filter((row) => row[column] === value && policy(row)).map(asRow)); return { data: r.data?.[0] ?? null, error: r.error }; } };
          },
          in(column, values) {
            reads.push({ table, columns, kind: 'in', column, values: [...values] });
            return Promise.resolve(answer(Object.values(TABLE).filter((row) => values.includes(row[column]) && policy(row)).map(asRow)));
          },
        };
      },
    };
  },
};
const realLoad = Module._load;
Module._load = function load(request, parent, isMain) {
  if (/supabase\/client(\.js)?$/.test(request)) return { getSupabaseBrowserClient: () => fakeClient, hasSupabaseBrowserConfig: () => true };
  return realLoad.call(this, request, parent, isMain);
};

const cache = require(find('profile/profile-cache.js'));
const supabaseModule = require(find('profile/supabase-profile-repository.js'));
const mockModule = require(find('profile/mock-profile-repository.js'));
const pick = (mod, source) => {
  for (const value of Object.values(mod)) {
    const made = typeof value === 'function' && value.length === 0 ? (() => { try { return value(); } catch { return null; } })() : null;
    if (made && made.source === source && typeof made.getProfile === 'function') return made;
    if (value && value.source === source && typeof value.getProfile === 'function') return value;
  }
  throw new Error(`no ${source} profile repository exported`);
};
const supabase = pick(supabaseModule, 'supabase');
const mock = pick(mockModule, 'mock');

let passed = 0;
const ok = (what) => { passed += 1; console.log(`  ok  ${what}`); };
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

(async () => {
  // 1. The Supabase store.
  assert.equal(typeof supabase.getProfiles, 'function', 'the Supabase store has getProfiles');
  for (const who of [false, true]) {
    signedIn = who;
    const label = who ? 'signed in' : 'a visitor';
    reads.length = 0;
    const batch = await supabase.getProfiles(['u1', 'u3', 'u9', 'u1', 'u2']);
    assert.equal(reads.length, 1, `${label}: one read for five ids`);
    assert.equal(reads[0].kind, 'in');
    assert.deepEqual(reads[0].values, ['u1', 'u3', 'u9', 'u2'], 'each id asked once');
    const batchColumns = reads[0].columns;
    reads.length = 0;
    const single = {};
    for (const id of ['u1', 'u2', 'u3', 'u9']) single[id] = await supabase.getProfile(id);
    assert.ok(reads.every((r) => r.columns === batchColumns && r.table === 'profiles'), `${label}: the batch selects exactly what getProfile selects`);
    assert.deepEqual([...batch.keys()].sort(), ['u1', 'u2', 'u3', 'u9'], 'every id asked is in the answer, and nothing else');
    for (const id of ['u1', 'u2', 'u3', 'u9']) assert.deepEqual(batch.get(id), single[id], `${label}: ${id} is what getProfile gives`);
    assert.equal(batch.get('u9'), null, 'a missing id is null, not a crash');
    assert.equal(batch.get('u3') === null, !who, 'the policy-hidden id is null for a visitor, its row when signed in (as getProfile)');
    ok(`Supabase getProfiles, ${label}: one in() read, getProfile's select, the same answer per id (missing and hidden null where getProfile is)`);
  }
  reads.length = 0;
  assert.equal((await supabase.getProfiles([])).size, 0);
  assert.equal(reads.length, 0, 'no ids, no read');
  refuse = true;
  const [one, many] = await Promise.all([supabase.getProfile('u1').catch((e) => e.message), supabase.getProfiles(['u1']).catch((e) => e.message)]);
  refuse = false;
  assert.equal(many, one, 'a refusal is the same plain error');
  ok('Supabase getProfiles: no ids asks nothing; a refusal throws getProfile\'s error');

  // 2. The mock store.
  assert.equal(typeof mock.getProfiles, 'function', 'the mock store has getProfiles');
  const houseish = (await mock.getProfiles(['nobody-here'])).get('nobody-here');
  assert.equal(houseish, null);
  await mock.saveProfile('mock-u1', { displayName: 'MOCK ONE' });
  const mockBatch = await mock.getProfiles(['mock-u1', 'nobody-here']);
  assert.deepEqual(mockBatch.get('mock-u1'), await mock.getProfile('mock-u1'));
  assert.equal(mockBatch.get('nobody-here'), await mock.getProfile('nobody-here'));
  ok('mock getProfiles: what getProfile gives, a missing id null');

  // 3. The cache.
  const row = (id) => ({ userId: id, displayName: id.toUpperCase() });
  const store = (seed, options = {}) => {
    const batches = [];
    const singles = [];
    return {
      batches, singles,
      async getProfile(id) { singles.push(id); return seed[id] ?? null; },
      async getProfiles(ids) {
        batches.push([...ids]);
        if (options.refuse) throw new Error('offline');
        return new Map(ids.map((id) => [id, seed[id] ?? null]));
      },
    };
  };
  cache.forgetProfiles();
  const seed = Object.fromEntries(['a', 'b', 'c', 'd', 'e'].map((id) => [id, row(id)]));
  const s = store(seed);
  const got = await Promise.all(['a', 'b', 'c', 'd', 'e', 'a', 'zz'].map((id) => cache.readProfile(s, id)));
  assert.equal(s.batches.length, 1, 'seven readers, six accounts, together: one read');
  assert.deepEqual(s.batches[0].slice().sort(), ['a', 'b', 'c', 'd', 'e', 'zz']);
  assert.equal(s.singles.length, 0, 'never one by one');
  assert.deepEqual(got.map((p) => p?.displayName ?? null), ['A', 'B', 'C', 'D', 'E', 'A', null], 'each reader gets its own account');
  assert.deepEqual(cache.profileRecord('zz'), { profile: null, status: 'read' }, 'no row is remembered as an answer');
  ok('cache: accounts asked together are one getProfiles read; each reader its own row; "no row" kept');

  await Promise.all(['a', 'zz', 'f'].map((id) => cache.readProfile(s, id)));
  assert.equal(s.batches.length, 2);
  assert.deepEqual(s.batches[1], ['f'], 'accounts already read (or read as none) are not asked again');
  ok('cache: a later read asks only for accounts it does not know');

  await sleep(cache.PROFILE_BATCH_MS + 20);
  const spaced = store(seed);
  await cache.readProfile(spaced, 'g');
  await sleep(cache.PROFILE_BATCH_MS + 20);
  await cache.readProfile(spaced, 'h');
  assert.equal(spaced.batches.length, 2, 'asks far apart are separate reads (nobody waits for a later one)');
  ok('cache: reads asked apart are not held for each other');

  const big = store({});
  const ids = Array.from({ length: cache.PROFILE_BATCH_MAX * 2 + 3 }, (_, n) => `big-${n}`);
  await Promise.all(ids.map((id) => cache.readProfile(big, id)));
  assert.deepEqual(big.batches.map((b) => b.length), [cache.PROFILE_BATCH_MAX, cache.PROFILE_BATCH_MAX, 3], 'split past the cap');
  ok(`cache: ${ids.length} accounts go as reads of at most ${cache.PROFILE_BATCH_MAX}`);

  const down = store(seed, { refuse: true });
  const failed = await Promise.all(['r1', 'r2'].map((id) => cache.readProfile(down, id)));
  assert.deepEqual(failed, [null, null]);
  assert.equal(cache.profileRecord('r1').status, 'failed');
  assert.equal(cache.profileRecord('r2').status, 'failed', 'every account in a refused read is failed, so it is asked again');
  ok('cache: a refused batch fails each of its accounts (retried later), no exception');

  const again = store(seed);
  cache.rereadProfiles(again);
  await sleep(cache.PROFILE_BATCH_MS + 20);
  assert.equal(again.batches.length, Math.ceil(again.batches.flat().length / cache.PROFILE_BATCH_MAX), 'sign-in: everything held in as few reads as the cap allows');
  assert.ok(again.batches.flat().includes('a') && again.batches.flat().includes('zz'));
  assert.equal(again.singles.length, 0);
  ok(`cache: rereadProfiles (sign-in) re-reads ${again.batches.flat().length} accounts in ${again.batches.length} reads`);

  // 4. A stand-in store with no getProfiles.
  cache.forgetProfiles();
  const plainCalls = [];
  const plain = { getProfile: async (id) => { plainCalls.push(id); return row(id); } };
  await Promise.all(['p1', 'p2'].map((id) => cache.readProfile(plain, id)));
  assert.deepEqual(plainCalls.sort(), ['p1', 'p2']);
  ok('cache: a store without getProfiles is asked one by one');

  console.log(`profile batch checks passed (${passed})`);
})().catch((failure) => {
  console.error(`FAIL ${failure.message}`);
  process.exitCode = 1;
});
