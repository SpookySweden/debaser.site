/**
 * VISITOR / OPERATOR modes (SPEC-visitor-operator.md; Luke, 2026-12-05): the rule of who sees which, the four places, the
 * offer's trigger, the synced `mode` setting on the mock store, and (push 2) this browser's store and the script in <head>,
 * which must answer alike. The screen itself is driven: scripts/drive-visitor-mode.cjs.
 *   npx tsc app/lib/ui/visitor-mode.ts app/lib/ui/visitor-mode-store.ts app/lib/settings/account-settings.ts app/lib/settings/settings-rules.ts app/lib/settings/settings-bus.ts app/lib/forum/read-state.ts app/lib/ui/first-visit-tour.ts app/components/VisitorModeKeeper.tsx app/components/FullDesktopOffer.tsx --jsx react-jsx --rootDir app --outDir Temp/out-visitor-mode --module commonjs --target es2022 --lib es2022,dom,dom.iterable --skipLibCheck --esModuleInterop --moduleResolution node
 *   node Temp/check-visitor-mode.cjs
 */
const assert = require('node:assert/strict');
const path = require('node:path');
const vm = require('node:vm');

const OUT = path.join(__dirname, 'out-visitor-mode');
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

function fakeStorage() {
  const map = new Map();
  return {
    getItem: (key) => (map.has(key) ? map.get(key) : null),
    setItem: (key, value) => void map.set(key, String(value)),
    removeItem: (key) => void map.delete(key),
    key: (at) => [...map.keys()][at] ?? null,
    get length() {
      return map.size;
    },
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
  assert.ok(Number.isFinite(Date.parse(rule.VISITOR_SINCE)), 'the pared-down desktop has a ship day');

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

  /* This browser: the store and the script in <head> answer alike -------------------------------------------------- */
  const store = require(path.join(OUT, 'lib/ui/visitor-mode-store.js'));
  assert.equal(store.MODE_KEY, bus.SYNCED_KEYS.mode, "the store's key is the one that follows the account");
  /** A browser holding `keys`: what the script marks, then what the store says of the same storage. */
  const browser = (keys, { webdriver = false, blocked = false } = {}) => {
    const held = fakeStorage();
    for (const [key, value] of Object.entries(keys)) held.setItem(key, value);
    const localStorage = blocked ? { getItem: () => { throw new Error('blocked'); }, setItem: () => { throw new Error('blocked'); } } : held;
    const marks = {};
    const context = vm.createContext({ window: { localStorage }, navigator: { webdriver }, document: { documentElement: { setAttribute: (name, value) => void (marks[name] = value) } } });
    vm.runInContext(store.visitorModeBootScript(SHIP), context);
    return { held, localStorage, first: marks['data-site-mode'] === 'visitor' ? 'visitor' : 'operator' };
  };
  const tour = 'debaser.tour.v2';
  const cases = [
    ['a fresh browser', {}, 'visitor'],
    ['only a test switch', { 'debaser.gate.drive': '1' }, 'visitor'],
    ['the tour mark', { [tour]: 'done' }, 'operator'],
    ['a key with a dash', { 'debaser-companion': '{}' }, 'operator'],
    ['decided before, a newcomer still', { [store.MODE_START_KEY]: 'visitor', [tour]: 'done' }, 'visitor'],
    ['chosen visitor', { [store.MODE_KEY]: 'visitor', [tour]: 'done' }, 'visitor'],
    ['chosen operator, fresh', { [store.MODE_KEY]: 'operator' }, 'operator'],
    ['an older account signed in', { [store.MODE_ACCOUNT_KEY]: OLD, [store.MODE_START_KEY]: 'visitor' }, 'operator'],
    ['a new account signed in', { [store.MODE_ACCOUNT_KEY]: NEW, [tour]: 'done' }, 'visitor'],
    ['a new account that chose the full desktop', { [store.MODE_ACCOUNT_KEY]: NEW, [store.MODE_KEY]: 'operator' }, 'operator'],
    ['a junk date', { [store.MODE_ACCOUNT_KEY]: 'junk', [tour]: 'done' }, 'operator'],
  ];
  for (const [name, keys, expected] of cases) {
    const run = browser(keys);
    assert.equal(run.first, expected, `the script in <head>: ${name}`);
    global.window = { localStorage: run.localStorage, navigator: { webdriver: false } };
    const start = run.held.getItem(store.MODE_START_KEY);
    const createdAt = run.held.getItem(store.MODE_ACCOUNT_KEY);
    const said = rule.siteMode({ storage: true, chosen: rule.parseMode(run.held.getItem(store.MODE_KEY)), account: createdAt === null ? null : { createdAt }, start }, SHIP);
    assert.equal(said, expected, `the rule, of the same storage: ${name}`);
  }
  assert.equal(browser({}, { blocked: true }).first, 'operator', 'storage refused: no mark');
  assert.equal(browser({}, { webdriver: true }).first, 'operator', "a script's browser is left alone");
  assert.equal(browser({}, { webdriver: true }).held.getItem(store.MODE_START_KEY), null, 'and nothing is written in it');
  assert.equal(browser({ [store.MODE_DRIVE_KEY]: '1' }, { webdriver: true }).first, 'visitor', 'unless a drive asks to be a person');
  assert.equal(browser({}).held.getItem(store.MODE_START_KEY), 'visitor', 'the first answer is kept');
  assert.equal(browser({ [tour]: 'done' }).held.getItem(store.MODE_START_KEY), 'operator');

  /* The store: presses, sign-in, sign-out ------------------------------------------------------------------------- */
  const held = fakeStorage();
  global.window = { localStorage: held, navigator: { webdriver: false } };
  held.setItem(store.MODE_START_KEY, 'visitor');
  assert.equal(store.currentMode(), 'visitor');
  assert.equal(store.serverMode(), 'operator', 'the server always draws the full desktop');
  const older = '2020-01-01T00:00:00Z';
  const newer = '2099-01-01T00:00:00Z';
  store.noteAccount({ createdAt: newer }, false);
  assert.equal(held.getItem(store.MODE_ACCOUNT_KEY), null, "a newcomer's account waits for its saved settings");
  store.noteAccount({ createdAt: newer }, true);
  assert.equal(store.currentMode(), 'visitor');
  store.noteAccount({ createdAt: older }, false);
  assert.equal(store.currentMode(), 'operator', 'sign-in to an older account: the full desktop, at once');
  store.noteAccount(null, false);
  assert.equal(store.currentMode(), 'operator', 'and signing out does not shrink it');
  let heard = 0;
  global.window = { localStorage: held, navigator: { webdriver: false }, addEventListener: () => {}, removeEventListener: () => {} };
  const off = store.subscribeToMode(() => (heard += 1));
  store.chooseMode('visitor');
  off();
  assert.equal(store.currentMode(), 'visitor', 'a press wins');
  assert.equal(held.getItem(store.MODE_KEY), 'visitor');
  assert.equal(heard, 1, 'and is heard');
  global.window = { localStorage: { getItem: () => { throw new Error('blocked'); }, setItem: () => { throw new Error('blocked'); } }, navigator: { webdriver: false } };
  assert.equal(store.currentMode(), 'operator', 'storage refused: what a regular sees');
  store.chooseMode('visitor');
  assert.equal(store.currentMode(), 'visitor', 'and a press still holds for the page');

  /* The tour's words for a newcomer -------------------------------------------------------------------------------- */
  const tourRules = require(path.join(OUT, 'lib/ui/first-visit-tour.js'));
  const bar = (simple) => tourRules.stepsFor(false, () => true, simple).find((step) => step.id === 'modules').line;
  assert.ok(bar(false).includes('MEDIA'), "the full desktop's words are as they were");
  assert.ok(!bar(true).includes('MEDIA'), 'a newcomer is not told of a page they do not see');

  /* The keeper, drawn once in the layout, draws nothing --------------------------------------------------------------- */
  stub(path.join(OUT, 'components/AuthProvider.js'), { useAuth: () => ({ status: 'anonymous', user: null }) });
  stub(path.join(OUT, 'components/MusicPlayer.js'), { usePlayerDock: () => ({ folded: false, inRoom: false, streamOn: false }) });
  stub(path.join(OUT, 'components/MusicPlayerProvider.js'), { useMusicPlayer: () => ({ playing: false }) });
  const React = require('react');
  const { renderToStaticMarkup } = require('react-dom/server');
  const VisitorModeKeeper = require('./out-visitor-mode/components/VisitorModeKeeper.js').default;
  assert.equal(renderToStaticMarkup(React.createElement(VisitorModeKeeper)), '');

  /* The way back, signed out ----------------------------------------------------------------------------------------- */
  const came = fakeStorage();
  global.window = { localStorage: came, navigator: { webdriver: false } };
  assert.equal(store.startedNewcomer(), false, 'a browser with no record was no newcomer');
  came.setItem(store.MODE_START_KEY, 'operator');
  assert.equal(store.startedNewcomer(), false, "a regular's browser is never offered it");
  came.setItem(store.MODE_START_KEY, 'visitor');
  assert.equal(store.startedNewcomer(), true);

  /* The one-time offer, in this browser ------------------------------------------------------------------------------ */
  // The press held in memory above (storage refused) is let go by one that can be stored.
  global.window = { localStorage: fakeStorage(), navigator: { webdriver: false } };
  store.chooseMode('operator');
  const kept = fakeStorage();
  global.window = { localStorage: kept, navigator: { webdriver: false }, addEventListener: () => {}, removeEventListener: () => {} };
  const view = () => JSON.parse(store.offerSnapshot());
  const owedNow = (signedIn) => {
    const now = view();
    return rule.offerOwed({ mode: store.currentMode(), chosen: now.chosen, ended: now.ended, signedIn, posted: now.posted, visitDays: now.visitDays });
  };
  kept.setItem(store.MODE_START_KEY, 'operator');
  store.noteVisit('2027-03-01');
  assert.equal(view().visitDays, 0, "a regular's days are not counted");
  assert.equal(store.notePosted('post'), 'post', 'a post passes through');
  assert.equal(view().posted, false, "and a regular's is not noted");
  kept.setItem(store.MODE_START_KEY, 'visitor');
  for (const day of ['2027-03-01', '2027-03-01', '2027-03-02', '2027-03-03', '2027-03-04']) store.noteVisit(day);
  assert.equal(view().visitDays, 4, 'a day is counted once');
  assert.equal(owedNow(false), false, 'not on the fourth day');
  store.noteVisit('2027-03-05');
  assert.equal(owedNow(false), true, 'on the fifth');
  store.showOffer();
  assert.equal(view().standing, true, 'it stands');
  assert.equal(owedNow(false), false, 'and is marked had the moment it is shown: once');
  store.endOffer();
  assert.equal(view().standing, false, 'NOT NOW or the clock takes it down');
  assert.equal(owedNow(false), false, 'for good');
  kept.removeItem(store.MODE_OFFER_KEY);
  kept.removeItem(store.MODE_DAYS_KEY);
  assert.equal(owedNow(true), false);
  store.notePosted(null);
  assert.equal(owedNow(true), true, "a newcomer account's first post");
  assert.equal(owedNow(false), false, 'not signed out');
  store.chooseMode('visitor');
  assert.equal(owedNow(true), false, 'somebody who chose a mode is not asked');
  const FullDesktopOffer = require('./out-visitor-mode/components/FullDesktopOffer.js').default;
  assert.equal(renderToStaticMarkup(React.createElement(FullDesktopOffer)), '', 'the server draws nothing of it');

  console.log('check-visitor-mode: passed');
})().catch((error) => {
  console.error(error);
  process.exit(1);
});
