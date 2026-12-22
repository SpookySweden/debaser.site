/**
 * VISITOR / OPERATOR modes (SPEC-visitor-operator.md; Luke, 2026-12-05), push 1: the rule of who sees which, the four
 * places, the offer's trigger, and the synced `mode` setting on the mock store.
 *   npx tsc app/lib/ui/visitor-mode.ts app/lib/settings/account-settings.ts app/lib/settings/settings-rules.ts app/lib/settings/settings-bus.ts app/lib/forum/read-state.ts --rootDir app --outDir Temp/out-visitor-mode --module commonjs --target es2022 --lib es2022,dom --skipLibCheck --esModuleInterop --moduleResolution node
 *   node Temp/check-visitor-mode.cjs
 */
const assert = require('node:assert/strict');
const path = require('node:path');

const OUT = path.join(__dirname, 'out-visitor-mode');
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

function fakeStorage() {
  const map = new Map();
  return {
    getItem: (key) => (map.has(key) ? map.get(key) : null),
    setItem: (key, value) => void map.set(key, String(value)),
    removeItem: (key) => void map.delete(key),
  };
}
function stub(file, exports) {
  const resolved = require.resolve(file);
  require.cache[resolved] = { id: resolved, filename: resolved, loaded: true, exports: { __esModule: true, ...exports } };
}

global.window = { localStorage: fakeStorage() };
stub(path.join(OUT, 'lib/auth/auth-repository.js'), { USING_MOCK_AUTH: true });
stub(path.join(OUT, 'lib/supabase/client.js'), { getSupabaseBrowserClient: () => null });

const rule = require(path.join(OUT, 'lib/ui/visitor-mode.js'));
const bus = require(path.join(OUT, 'lib/settings/settings-bus.js'));
const rules = require(path.join(OUT, 'lib/settings/settings-rules.js'));
const sync = require(path.join(OUT, 'lib/settings/account-settings.js'));

const SHIP = '2027-01-01T00:00:00Z';
const OLD = '2026-10-01T12:00:00Z';
const NEW = '2027-01-02T12:00:00Z';

/** The mode for one reader, as of the ship day above. */
const mode = ({ storage = true, chosen = null, createdAt = null, keys = [] } = {}) =>
  rule.siteMode({ storage, chosen, account: createdAt === null ? null : { createdAt }, start: rule.startFor(keys) }, SHIP);

(async () => {
  /* Signed out ---------------------------------------------------------------------------------------------------- */
  assert.equal(mode(), 'visitor', 'a fresh browser, signed out: a newcomer');
  assert.equal(mode({ keys: ['debaser.tour.v2'] }), 'operator', 'the tour mark: this browser has been here');
  assert.equal(mode({ keys: ['debaser.site.theme.v3'] }), 'operator', 'a setting of the site: this browser has been here');
  assert.equal(mode({ keys: ['sb-api-auth-token'] }), 'operator', 'a stored sign-in: not a newcomer');
  assert.equal(mode({ keys: ['debaser-companion'] }), 'operator', 'the names with a dash are the site\'s too');
  assert.equal(mode({ keys: ['tag-station-text-size'] }), 'operator', 'and the ones with neither');
  assert.equal(mode({ keys: ['debaser.tour.drive', 'debaser.gate.drive'] }), 'visitor', "a test's switches are not a visit");
  assert.equal(mode({ storage: false }), 'operator', 'storage refused: what a regular sees');

  /* Signed in ----------------------------------------------------------------------------------------------------- */
  assert.equal(mode({ createdAt: OLD, keys: ['sb-api-auth-token'] }), 'operator', 'an older account keeps the full desktop');
  assert.equal(mode({ createdAt: OLD }), 'operator', 'a fresh browser signing in to an older account: VISITOR becomes OPERATOR');
  assert.equal(mode({ createdAt: NEW, keys: ['debaser.tour.v2'] }), 'visitor', 'an account made since is a newcomer, whatever the browser');
  assert.equal(mode({ createdAt: SHIP }), 'visitor', 'made on the ship instant counts');
  assert.equal(mode({ createdAt: 'not a date' }), 'operator', 'a date that cannot be read moves nobody');
  assert.equal(rule.accountIsNew(NEW, null), false, 'before the pared-down desktop ships, no account is new');
  assert.equal(rule.VISITOR_SINCE, null, 'push 1 puts nothing on screen: the ship day is set with push 2');

  /* A chosen mode ------------------------------------------------------------------------------------------------- */
  for (const createdAt of [null, OLD, NEW]) {
    for (const chosen of ['visitor', 'operator']) {
      assert.equal(mode({ chosen, createdAt }), chosen, `chosen ${chosen} wins (account ${createdAt})`);
      assert.equal(mode({ chosen, createdAt, keys: ['debaser.tour.v2'] }), chosen, `chosen ${chosen} wins in an old browser`);
    }
  }
  assert.equal(mode({ storage: false, chosen: 'visitor' }), 'visitor', 'a press is honoured even where nothing can be stored');
  assert.equal(rule.parseMode('visitor'), 'visitor');
  assert.equal(rule.parseMode('OPERATOR'), null);
  assert.equal(rule.parseMode(null), null);

  /* What signing in does to the browser afterwards ----------------------------------------------------------------- */
  assert.equal(rule.startAfterSignIn('visitor', OLD, SHIP), 'operator', 'after an older account, signing out does not shrink the desktop');
  assert.equal(rule.startAfterSignIn('visitor', NEW, SHIP), 'visitor', "a newcomer's account changes nothing");
  assert.equal(rule.startAfterSignIn('operator', NEW, SHIP), 'operator', "a regular's browser never becomes a newcomer's");

  /* The four places ----------------------------------------------------------------------------------------------- */
  assert.deepEqual(rule.VISITOR_PLACES.map((place) => place.label), ['COMIC', 'BOARD', 'ROOMS', 'YOU']);
  assert.deepEqual(rule.VISITOR_PLACES.map((place) => place.href), ['/comic', '/forum', '/stream', null]);
  assert.deepEqual(rule.VISITOR_PLACES.map((place) => place.module), ['comic', 'forum', 'cytube', null]);
  assert.equal(rule.visitorShowsModule('forum'), true);
  assert.equal(rule.visitorShowsModule('web'), false, 'MEDIA is reachable only in the full desktop');

  /* The one-time offer -------------------------------------------------------------------------------------------- */
  const offer = (facts) => rule.offerOwed({ mode: 'visitor', chosen: null, ended: false, signedIn: false, posted: false, visitDays: 1, ...facts });
  assert.equal(offer({}), false, 'not on a first visit');
  assert.equal(offer({ visitDays: 4 }), false, 'not on the fourth day');
  assert.equal(offer({ visitDays: 5 }), true, 'on the fifth day');
  assert.equal(offer({ signedIn: true, posted: true }), true, "after a newcomer's first post");
  assert.equal(offer({ signedIn: false, posted: true }), false, 'a post counts only for the account that made it');
  assert.equal(offer({ visitDays: 5, ended: true }), false, 'once ended, never again');
  assert.equal(offer({ visitDays: 5, chosen: 'visitor' }), false, 'somebody who chose VISITOR is not asked');
  assert.equal(offer({ visitDays: 5, mode: 'operator' }), false, 'the full desktop needs no offer');
  let days = [];
  for (const day of ['d1', 'd1', 'd2', 'd2', 'd3']) days = rule.withVisitDay(days, day);
  assert.deepEqual(days, ['d1', 'd2', 'd3'], 'a day is counted once');
  for (const day of ['d4', 'd5', 'd6', 'd7']) days = rule.withVisitDay(days, day);
  assert.equal(days.length, rule.OFFER_VISIT_DAYS, 'no more days are kept than the offer needs');
  assert.equal(rule.OFFER_STANDS_MS, 20000);

  /* `mode` follows the account, on the mock store ----------------------------------------------------------------- */
  const storage = global.window.localStorage;
  const rowOf = (person) => JSON.parse(storage.getItem(sync.MOCK_SETTINGS_KEY) ?? '{}')[person];
  assert.equal(bus.SYNCED_KEYS.mode, 'debaser.site.mode.v1');
  assert.deepEqual(rules.parseAccountSettings({ keys: { mode: 'operator' } }).keys, { mode: 'operator' }, 'the account row is read for it');

  await sync.setSettingsAccount('p1');
  assert.equal(rowOf('p1')?.settings?.keys?.mode, undefined, 'nobody chose: nothing is saved for it');
  storage.setItem(bus.SYNCED_KEYS.mode, 'visitor');
  bus.noteSettingChanged('mode');
  await sleep(1200);
  assert.equal(rowOf('p1').settings.keys.mode, 'visitor', 'a press is saved to the account');

  await sync.setSettingsAccount(null);
  storage.removeItem(bus.SYNCED_KEYS.mode);
  await sync.setSettingsAccount('p1');
  assert.equal(storage.getItem(bus.SYNCED_KEYS.mode), 'visitor', 'and arrives on another computer at sign-in');

  console.log('check-visitor-mode: passed');
})().catch((error) => {
  console.error(error);
  process.exit(1);
});
