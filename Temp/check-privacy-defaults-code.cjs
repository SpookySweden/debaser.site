/*
 * New accounts start private, and the lamp switch means what it says (SPEC-privacy-phase-1.md): everything that can be
 * judged with no database. The real database's own rules are asked at home by check-privacy-defaults.cjs.
 *   npx tsc app/lib/profile/visibility.ts app/lib/profile/mock-profile-repository.ts app/lib/profile/directory.ts app/components/PrivacyFirstLook.tsx --outDir Temp/privacy-defaults-out --module commonjs --target es2020 --moduleResolution node --skipLibCheck --esModuleInterop --jsx react-jsx
 *   node Temp/check-privacy-defaults-code.cjs
 * Its claims are counted by Temp/claims.cjs.
 *
 *   1. The defaults, in the code and in the migration: everything off for a new account, nothing rewritten for an old one.
 *   2. The mock store: a new person has everything off and has not seen the window, a person with the lamp off is left out of the
 *      presence list, and both come right when switched.
 *   3. The window and the switches, drawn: a new account is offered KEEP IT PRIVATE, an account sharing something is told the truth
 *      and offered a way to turn it off, and a window already seen is not drawn.
 */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { claim, done } = require('./claims.cjs').claims('privacy defaults, no database');

const OUT = path.join(__dirname, 'privacy-defaults-out');

function defaultsHold() {
  const { DEFAULT_VISIBILITY } = require(path.join(OUT, 'lib', 'profile', 'visibility.js'));
  // Updated on purpose 2026-11-07 (Luke): the online lamp alone is on for a new account.
  // Updated on purpose 2026-11-16 (Luke, SPEC-room-chat-discuss.md: "change the privacy promise and defaults to accommodate this"):
  // room chat on DISCUSS pages is on too.
  // Updated on purpose 2026-11-16 (Luke: "I want the new defaults for the site to be looser on the privacy where necessary for my intentions regarding
  // the comments"; interview: profile comments and listening on for new accounts): the code and mock defaults. The column defaults and the existing rows are a
  // drafted migration awaiting his typed OK, so the migration assertions below still describe what is live.
  const ON_FOR_NEW = ['showOnline', 'roomChatOnDiscuss', 'showProfileComments', 'showListening'];
  for (const [key, value] of Object.entries(DEFAULT_VISIBILITY)) assert.equal(value, ON_FOR_NEW.includes(key), `${key} is ${ON_FOR_NEW.includes(key) ? 'on' : 'off'} for a new account`);
  assert.ok('showOnline' in DEFAULT_VISIBILITY, 'the lamp is one of the switches');

  const migration = fs.readFileSync(path.join(__dirname, '..', 'supabase', 'migrations', '20261105135310_privacy_tab_and_new_account_defaults.sql'), 'utf8').replace(/\r\n/g, '\n');
  for (const line of [
    'alter column hide_listening set default true',
    'alter column show_profile_comments set default false',
    'alter column show_avatar_comments set default false',
    'alter column show_song_comments set default false',
    'add column if not exists show_online boolean not null default true',
    'alter column show_online set default false',
    'add column if not exists show_name_to_visitors boolean not null default true',
    'alter column show_name_to_visitors set default false',
  ]) {
    assert.ok(migration.includes(line), `the migration says: ${line}`);
  }
  const updates = migration.split('\n').filter((line) => /^\s*update\s/i.test(line));
  assert.deepEqual(updates, ['update public.profiles set privacy_seen = true where is_hidden and not privacy_seen;'], 'the only rows edited are the test accounts');
}

/* --- 2. the mock store ---------------------------------------------------------------------------- */

async function mock() {
  const store = new Map();
  globalThis.window = {
    localStorage: {
      getItem: (key) => store.get(key) ?? null,
      setItem: (key, value) => store.set(key, value),
      removeItem: (key) => store.delete(key),
    },
    addEventListener: () => undefined,
    removeEventListener: () => undefined,
    dispatchEvent: () => true,
  };
  const { getMockProfileRepository, emptyProfile } = require(path.join(OUT, 'lib', 'profile', 'mock-profile-repository.js'));
  const repository = getMockProfileRepository();

  const fresh = emptyProfile('privacy-person', 'PERSON');
  assert.equal(fresh.privacySeen, false, 'a new person has not seen the window');
  // Updated on purpose 2026-11-07 (Luke): the online lamp is on for a new account now; the others stay off.
  assert.equal(fresh.visibility.showOnline, true);

  await repository.markSeen('privacy-person');
  await repository.saveProfile('privacy-person', { bio: 'x', visibility: { showOnline: false } });
  assert.equal((await repository.listPresence()).some((record) => record.userId === 'privacy-person'), false, 'lamp off: left out of the list');

  await repository.saveProfile('privacy-person', { visibility: { showOnline: true } });
  assert.equal((await repository.listPresence()).some((record) => record.userId === 'privacy-person'), true, 'lamp on: in the list');

  await repository.saveProfile('privacy-person', { privacySeen: true });
  assert.equal((await repository.getProfile('privacy-person')).privacySeen, true, 'the window is remembered');
  assert.equal((await repository.getProfile('privacy-person')).visibility.showOnline, true, 'and saving that moved no switch');
  delete globalThis.window;
}

/* --- 3. the window, drawn ------------------------------------------------------------------------- */

function windowDrawn() {
  const React = require('react');
  const { renderToStaticMarkup } = require('react-dom/server');
  const { DEFAULT_VISIBILITY: defaults } = require(path.join(OUT, 'lib', 'profile', 'visibility.js'));
  // Updated on purpose 2026-11-07 (Luke): a new account shares its lamp, so all-off is a choice now, and the window says what they have.
  // Updated on purpose 2026-11-16 (SPEC-room-chat-discuss.md): room chat on DISCUSS pages is a seventh switch, on by default.
  // Updated on purpose 2026-11-16 (Luke): profile comments and listening start on too, so all-off now turns four switches off.
  const off = { ...defaults, showOnline: false, roomChatOnDiscuss: false, showProfileComments: false, showListening: false };
  let profile = { visibility: { ...off }, privacySeen: false };

  const stub = (file, exports) => {
    const resolved = require.resolve(path.join(OUT, file));
    require.cache[resolved] = { id: resolved, filename: resolved, loaded: true, exports };
  };
  stub('components/AuthProvider.js', { useAuth: () => ({ user: { id: 'person' } }) });
  stub('lib/profile/use-public-profile.js', { usePublicProfile: () => ({ profile, ready: true, read: true, repository: {}, refresh: async () => undefined }) });
  const FirstLook = require('./privacy-defaults-out/components/PrivacyFirstLook.js').default;
  const draw = () => renderToStaticMarkup(React.createElement(FirstLook));

  const fresh = draw();
  assert.match(fresh, /\[ KEEP IT PRIVATE \]/, 'a new account is offered the one key');
  assert.doesNotMatch(fresh, /TURN EVERYTHING OFF/, 'and nothing to turn off');
  assert.equal((fresh.match(/\[ OFF \]/g) ?? []).length, 7, 'seven switches, all off');
  assert.match(fresh, /ONLINE LAMP/, 'the lamp is one of them');

  profile = { visibility: { ...defaults }, privacySeen: false };
  const sharing = draw();
  assert.doesNotMatch(sharing, /KEEP IT PRIVATE/, 'an account sharing something is not told it is private');
  assert.match(sharing, /\[ KEEP THESE SETTINGS \]/, 'it keeps what it has');
  assert.match(sharing, /\[ TURN EVERYTHING OFF \]/, 'or turns it off');
  assert.equal((sharing.match(/\[ ON \]/g) ?? []).length, 4, 'and the switches that are on (the lamp, room chat on DISCUSS, profile comments, listening) say so');

  profile = { visibility: { ...off }, privacySeen: true };
  assert.equal(draw(), '', 'seen once is seen');
}

(async () => {
  claim('the defaults, in the code and in the migration', defaultsHold);
  await claim('the mock store', mock);
  claim('the window and its switches, drawn', windowDrawn);
  done();
})().catch((error) => {
  console.error(`FAILED: ${error.message}`);
  process.exit(1);
});
