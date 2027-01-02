/*
 * What somebody is called until they have chosen a name (app/lib/auth/neutral-name.ts), run from the root:
 *   npx tsc app/lib/auth/supabase-auth.ts app/lib/auth/author.ts app/lib/profile/supabase-profile-repository.ts app/lib/profile/profile-title.ts app/lib/notifications/digest.ts app/lib/push/message.ts --rootDir app --outDir Temp/neutral-name-out --module commonjs --target es2020 --moduleResolution node --skipLibCheck --esModuleInterop
 *   node Temp/check-neutral-name.cjs
 *
 * Everybody in it is made up. A name somebody chose is drawn as it is; an e-mail address is never drawn as a name, in any place a name
 * goes through; and the neutral name stays until its owner chooses one.
 */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const Module = require('node:module');
const path = require('node:path');

const OUT = path.join(__dirname, 'neutral-name-out', 'lib');
const at = (...parts) => require(path.join(OUT, ...parts));
const made = '2027-01-01T10:00:00Z';
const PEOPLE = {
  onlyGoogle: { id: '00000000-0000-4000-8000-000000000001', email: 'wilma.testperson@example.test', created_at: made, user_metadata: { full_name: 'Wilma Testperson', name: 'Wilma Testperson', email: 'wilma.testperson@example.test' } },
  onlyAddress: { id: '00000000-0000-4000-8000-000000000002', email: 'only.address@example.test', created_at: made, user_metadata: { name: 'only.address@example.test' } },
  addressChosen: { id: '00000000-0000-4000-8000-000000000003', email: 'third@example.test', created_at: made, user_metadata: { display_name: 'third@example.test' } },
  blank: { id: '00000000-0000-4000-8000-000000000004', email: 'fourth@example.test', created_at: made, user_metadata: { display_name: '   ' } },
  nothing: { id: '00000000-0000-4000-8000-000000000005', email: 'fifth@example.test', created_at: made, user_metadata: null },
  chosen: { id: '00000000-0000-4000-8000-000000000006', email: 'sixth@example.test', created_at: made, user_metadata: { display_name: 'PENNY @ NIGHT', full_name: 'Penelope Madeup' } },
};
const SECRET = /@example|wilma|testperson|only\.address|penelope|third|fourth|fifth|sixth/i;

// The database, as far as the code asks it here.
let signedIn = null;
let heard = null;
const rows = [
  { id: PEOPLE.onlyAddress.id, display_name: 'only.address@example.test', created_at: made, banned_at: null, hidden: false },
  { id: PEOPLE.chosen.id, display_name: 'PENNY @ NIGHT', created_at: made, banned_at: null, hidden: false },
];
const client = {
  auth: {
    getUser: async () => ({ data: { user: signedIn }, error: null }),
    getSession: async () => ({ data: { session: signedIn === null ? null : { user: signedIn } }, error: null }),
    updateUser: async ({ data }) => { signedIn = { ...signedIn, user_metadata: { ...signedIn.user_metadata, ...data } }; return { data: { user: signedIn }, error: null }; },
    onAuthStateChange: (listener) => { heard = listener; return { data: { subscription: { unsubscribe() {} } } }; },
  },
  rpc: () => Object.assign(Promise.resolve({ data: rows, error: null }), { select: () => ({ eq: (_, id) => ({ maybeSingle: async () => ({ data: rows.find((row) => row.id === id) ?? null, error: null }) }) }) }),
};
const load = Module._load;
Module._load = function (request, parent, isMain) {
  if (request.endsWith('supabase/client')) return { __esModule: true, getSupabaseBrowserClient: () => client, supabaseAuthStorageKey: () => 'made-up-session' };
  if (request === '@supabase/supabase-js') return { __esModule: true, createClient: () => client, isAuthRetryableFetchError: () => false };
  return load.call(this, request, parent, isMain);
};
let stored = null;
global.window = { location: { search: '', hash: '', origin: 'http://localhost' }, localStorage: { getItem: () => stored, setItem() {}, removeItem() {} }, addEventListener() {}, removeEventListener() {} };
process.env.NEXT_PUBLIC_SUPABASE_URL = 'http://localhost';
process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY = 'made-up';
process.env.NEXT_PUBLIC_PROFILE_DATA_SOURCE = 'supabase';

const { NEUTRAL_NAME, holdsAddress, shownName, accountName } = at('auth', 'neutral-name.js');
const { getSupabaseAuthRepository } = at('auth', 'supabase-auth.js');
const { authorFromAccount } = at('auth', 'author.js');
const { validateDisplayName } = at('auth', 'validation.js');
const { profileTitle } = at('profile', 'profile-title.js');
const { buildDigests, renderDigest } = at('notifications', 'digest.js');
const { pingFrom } = at('push', 'message.js');

(async () => {
  const auth = getSupabaseAuthRepository();
  const unnamed = ['onlyGoogle', 'onlyAddress', 'addressChosen', 'blank', 'nothing'];

  // 1. Every way the site learns who is signed in, and what they then sign with.
  for (const who of [...unnamed, 'chosen']) {
    const want = who === 'chosen' ? 'PENNY @ NIGHT' : NEUTRAL_NAME;
    signedIn = PEOPLE[who];
    stored = JSON.stringify({ user: signedIn });
    const asked = await auth.getCurrentUser();
    let told = null;
    auth.subscribe((user) => { told = user; });
    heard('SIGNED_IN', { user: signedIn });
    for (const [way, user] of [['asked', asked], ['kept', auth.peekCurrentUser()], ['told', told]]) {
      assert.equal(user.displayName, want, `${who}, ${way}`);
      assert.equal(authorFromAccount(user).displayName, want, `${who} signs, ${way}`);
      assert.ok(!SECRET.test(JSON.stringify(authorFromAccount(user))), `${who}: nothing of the address or of another service's name is signed`);
      assert.equal(user.email, signedIn.email, 'the address is still known to its owner');
    }
  }
  console.log('ok  who has not chosen a name is', NEUTRAL_NAME, 'in all they sign; a chosen name stays');

  // 2. Until they choose one; an address is no name.
  signedIn = PEOPLE.onlyGoogle;
  const named = await auth.updateDisplayName('WIM');
  assert.ok(named.ok && named.user.displayName === 'WIM' && (await auth.getCurrentUser()).displayName === 'WIM');
  assert.equal((await auth.updateDisplayName('wim@example.test')).ok, false);
  assert.match(validateDisplayName('wim@example.test'), /CHOOSE A NAME/);
  for (const fine of ['PENNY @ NIGHT', '@wim', 'WIM.EXE', 'A@B', 'o_O']) assert.equal(holdsAddress(fine), false, fine);
  for (const not of ['a.b@example.test', 'mail me: a@example.test', '<a@example.co.test>']) assert.equal(shownName(not), NEUTRAL_NAME, not);
  assert.equal(shownName(null), null);
  assert.equal(accountName(undefined), NEUTRAL_NAME);
  console.log('ok  a name once chosen is theirs; an address is refused as one');

  // 3. The lists, the title of a page, the weekly mail and the pings.
  const listed = await auth.listAccounts();
  assert.deepEqual(listed.map((each) => each.displayName), [NEUTRAL_NAME, 'PENNY @ NIGHT']);
  assert.match(await profileTitle(PEOPLE.onlyAddress.id), /SOMEBODY NEW$/);
  assert.match(await profileTitle(PEOPLE.chosen.id), /PENNY @ NIGHT$/);
  const line = { kind: 'reply', actor_name: 'only.address@example.test', thread_id: PEOPLE.chosen.id, invite_id: null, recommendation_id: null, room_id: null, href: null };
  const mail = renderDigest(buildDigests([{ ...line, person: PEOPLE.chosen.id, email: 'reader@example.org', unsubscribe_code: 'x', thread_title: 'A thread', created_at: made, kind_total: 1 }])[0]);
  assert.ok(!/only\.address/.test(mail.text + mail.html) && /SOMEBODY NEW/i.test(mail.text), 'the weekly mail');
  const ping = pingFrom({ ...line, words: 'hello', place: 'A thread' }, 'bell', '1');
  assert.ok(!/only\.address/i.test(JSON.stringify(ping)) && /SOMEBODY NEW/.test(ping.title), 'a ping');
  console.log('ok  the lists, the title of a page, the weekly mail and the pings');

  // 4. No reader of a stored name goes round it, and nothing takes the address for a name.
  const ROOT = path.join(__dirname, '..', 'app');
  const files = [];
  (function walk(dir) { for (const each of fs.readdirSync(dir, { withFileTypes: true })) { const on = path.join(dir, each.name); if (each.isDirectory()) walk(on); else if (/\.tsx?$/.test(each.name)) files.push(on); } })(ROOT);
  const round = [];
  let held = 0;
  for (const file of files) {
    for (const [index, words] of fs.readFileSync(file, 'utf8').split('\n').entries()) {
      if (/\b(?:displayName|actorName|senderName):.*\b(?:display_name|actor_name|sender_name)\b/.test(words)) {
        if (words.includes('shownName(')) held += 1;
        else round.push(`${path.relative(ROOT, file)}:${index + 1}`);
      }
      if (/displayName:.*\.email\b/.test(words)) round.push(`${path.relative(ROOT, file)}:${index + 1}`);
    }
  }
  assert.deepEqual(round.filter((each) => !each.includes('export')), []);
  assert.ok(held >= 7, `${held} readers`);
  const editor = fs.readFileSync(path.join(ROOT, 'components', 'ProfileCustomiserWindow.tsx'), 'utf8');
  assert.equal(editor.split('if (nameToKeep) {').length, 3);
  assert.ok(!/saveProfile\(userId, \{ displayName/.test(editor), 'saving a colour or a line chooses no name');
  console.log(`ok  ${held} readers of stored names go through it; saving something else chooses no name`);
})().catch((error) => { console.error(error); process.exit(1); });
