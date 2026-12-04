/*
 * R1130-53 point 1: the account list is read once per page, not once per caller (run from the root):
 *   npx tsc app/lib/auth/supabase-auth.ts app/lib/profile/supabase-profile-repository.ts app/lib/auth/account-list-cache.ts --outDir Temp/account-list-out --module commonjs --target es2020 --moduleResolution node --skipLibCheck --esModuleInterop
 *   node Temp/check-account-list-cache.cjs
 *
 * The cold live board asked `rpc/account_list` five times for a member. The real Supabase auth store, on a fake client
 * that counts what it is asked:
 *   1. three callers at once: one read, and each gets its own copy of the same list;
 *   2. a caller 20 s later asks nothing; one past 30 s reads again;
 *   3. a different signed-in account, and signing out, each read again (an answer is never handed to somebody else);
 *   4. the member's own saves drop it at once, so a rename never shows the old name: saveProfile (name), a new
 *      picture (addAvatarVersion; restoreAvatarVersion goes through it), updateDisplayName; a ban and a lifted ban too;
 *   5. a refused read is not kept: the next caller asks again.
 */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const Module = require('node:module');
const path = require('node:path');

const OUT = path.join(__dirname, 'account-list-out');
const find = (tail) => {
  for (const base of [OUT, path.join(OUT, 'lib'), path.join(OUT, 'app', 'lib')]) {
    const file = path.join(base, tail);
    if (fs.existsSync(file)) return file;
  }
  throw new Error(`not compiled: ${tail} (run the header's npx tsc line)`);
};

let me = 'member-a';
let refuse = false;
let names = { 'member-a': 'AMY', 'member-b': 'BO' };
const asked = [];
const profileRow = (id) => ({
  id, display_name: names[id] ?? 'X', name_colour: null, bio: '', status: '', show_tags: true, show_profile_comments: true, show_avatar_comments: true,
  show_song_comments: true, hide_listening: false, current_version_id: null, avatar_crop: null, avatar_crop_x: null, avatar_crop_y: null,
  current_song_version_id: null, profile_avatar_versions: [], profile_song_versions: [], profile_tags: [], profile_comments: [],
});
/** Any chain of builder calls; awaiting it (or .single/.maybeSingle) answers for the table. */
function chain(table) {
  const answer = () => {
    if (table === 'profiles') return { data: profileRow(me), error: null };
    if (table === 'profile_avatar_versions') return { data: { id: 'v1' }, error: null };
    return { data: [], error: null };
  };
  const proxy = new Proxy(function () {}, {
    get(_, key) {
      if (key === 'then') return (ok, no) => Promise.resolve(table === 'profile_avatar_versions' ? { data: [], error: null } : answer()).then(ok, no);
      if (key === 'single' || key === 'maybeSingle') return async () => answer();
      return () => proxy;
    },
  });
  return proxy;
}
const fakeClient = {
  auth: {
    getSession: async () => ({ data: { session: me === null ? null : { access_token: 't', user: { id: me } } } }),
    updateUser: async () => ({ data: { user: { id: me, email: 'a@b.c', user_metadata: { display_name: 'NEW' }, app_metadata: {}, created_at: '2026-01-01T00:00:00Z' } }, error: null }),
    onAuthStateChange: () => ({ data: { subscription: { unsubscribe() {} } } }),
  },
  rpc: async (name) => {
    asked.push(name);
    if (name !== 'account_list') return { data: null, error: null };
    if (refuse) return { data: null, error: { message: 'offline' } };
    return { data: Object.entries(names).map(([id, display_name]) => ({ id, display_name, created_at: '2026-01-01T00:00:00Z', banned_at: null, hidden: false })), error: null };
  },
  from: (table) => chain(table),
};
const realLoad = Module._load;
Module._load = function load(request, parent, isMain) {
  if (/supabase\/client(\.js)?$/.test(request)) return { getSupabaseBrowserClient: () => fakeClient, supabaseAuthStorageKey: () => 'sb-fake', hasSupabaseBrowserConfig: () => true };
  return realLoad.call(this, request, parent, isMain);
};

const pick = (mod, test) => {
  for (const value of Object.values(mod)) {
    const made = typeof value === 'function' && value.length === 0 ? (() => { try { return value(); } catch { return null; } })() : null;
    if (made && test(made)) return made;
  }
  throw new Error('no repository exported');
};
const auth = pick(require(find('auth/supabase-auth.js')), (r) => typeof r.listAccounts === 'function');
const profiles = pick(require(find('profile/supabase-profile-repository.js')), (r) => typeof r.saveProfile === 'function');

const realNow = Date.now;
let shift = 0;
Date.now = () => realNow() + shift;
const reads = () => asked.filter((name) => name === 'account_list').length;
let passed = 0;
const ok = (what) => { passed += 1; console.log(`  ok  ${what}`); };

(async () => {
  // 1.
  const lists = await Promise.all([auth.listAccounts(), auth.listAccounts(), auth.listAccounts()]);
  assert.equal(reads(), 1, 'three callers at once: one read');
  assert.deepEqual(lists[0], lists[1]);
  assert.notEqual(lists[0], lists[1], 'each caller its own copy');
  lists[0].reverse();
  assert.equal(lists[1][0].displayName, 'AMY', 'one caller re-ordering its copy changes nobody else');
  lists[2][0].displayName = 'CHANGED';
  assert.equal(lists[1][0].displayName, 'AMY', 'one caller changing an account in its copy changes nobody else');
  const again = await auth.listAccounts();
  assert.equal(reads(), 1, 'a later caller is handed the held answer');
  assert.equal(again[0].displayName, 'AMY', 'and the held answer was not changed by a caller (free-model review, 2026-12-04)');
  ok('three callers at once: one account_list read, a copy each (of the list and of every account)');

  // 2.
  shift += 20_000;
  await auth.listAccounts();
  assert.equal(reads(), 1, 'a caller 20 s later asks nothing');
  shift += 11_000;
  await auth.listAccounts();
  assert.equal(reads(), 2, 'past 30 s it reads again');
  ok('held 30 s: asked again 20 s later reads nothing, 31 s later reads once');

  // 3.
  me = 'member-b';
  await auth.listAccounts();
  assert.equal(reads(), 3, 'another account signed in reads again');
  me = null;
  await auth.listAccounts();
  assert.equal(reads(), 4, 'signed out reads again');
  await auth.listAccounts();
  assert.equal(reads(), 4);
  me = 'member-a';
  await auth.listAccounts();
  assert.equal(reads(), 5);
  ok('an answer belongs to one account: sign-in as another and sign-out each read again');

  // 4.
  names['member-a'] = 'AMY RENAMED';
  await profiles.saveProfile('member-a', { displayName: 'AMY RENAMED' });
  const renamed = await auth.listAccounts();
  assert.equal(reads(), 6, 'the own save of a name drops the held list');
  assert.equal(renamed.find((a) => a.id === 'member-a').displayName, 'AMY RENAMED', 'and the new name shows at once');
  await profiles.addAvatarVersion('member-a', { src: '/assets/x.png', note: '' });
  await auth.listAccounts();
  assert.equal(reads(), 7, 'a new picture drops it');
  await auth.updateDisplayName('NEW NAME');
  await auth.listAccounts();
  assert.equal(reads(), 8, 'updateDisplayName drops it');
  await auth.banAccount('member-b', 'a reason');
  await auth.listAccounts();
  assert.equal(reads(), 9, 'a ban drops it');
  await auth.unbanAccount('member-b');
  await auth.listAccounts();
  assert.equal(reads(), 10, 'a lifted ban drops it');
  ok('dropped at once by the own name save, a new picture, updateDisplayName, a ban and a lifted ban');

  // 5.
  shift += 31_000;
  refuse = true;
  await assert.rejects(auth.listAccounts());
  refuse = false;
  await auth.listAccounts();
  assert.equal(reads(), 12, 'a refused read is not kept');
  ok('a refused read is not handed out again');

  console.log(`account list cache checks passed (${passed})`);
})().catch((failure) => {
  console.error(`FAIL ${failure.message}`);
  process.exitCode = 1;
}).finally(() => { Date.now = realNow; });
