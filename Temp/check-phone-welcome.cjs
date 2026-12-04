/*
 * Check for the phone's first-visit welcome store (SPEC-android-app.md step 9c; card R1130-71), run from the root:
 *   npx tsc app/lib/phone/welcome.ts --rootDir app --outDir Temp/phone-welcome-render --module commonjs --target es2020 --moduleResolution node --skipLibCheck --esModuleInterop --strictNullChecks
 *   node Temp/check-phone-welcome.cjs
 *
 * `app/lib/phone/welcome.ts` decides whether the welcome sheet is owed in this browser: neither its own key nor the desktop
 * tour's (seen or skipped, which follows the account). Here the real store runs against a faked browser storage: owed in a
 * fresh browser, not for a browser that has had the desktop tour, gone for good once finished (skipped or done), its
 * listeners told, closed for the visit even when the browser refuses to store it, and never for a scripted test browser
 * unless it asks (the desktop tour's rule, so drives about other screens never meet the sheet). (What the phone draws:
 * check-phone-screens-render.cjs, "the first-visit welcome".)
 */
const assert = require('node:assert/strict');

const kept = new Map();
let refuse = false;
const heard = { storage: [] };
global.window = {
  localStorage: {
    getItem: (key) => (kept.has(key) ? kept.get(key) : null),
    setItem: (key, value) => {
      if (refuse) throw new Error('QuotaExceededError');
      kept.set(key, String(value));
    },
    removeItem: (key) => kept.delete(key),
  },
  addEventListener: (type, fn) => heard.storage.push(fn),
  removeEventListener: (type, fn) => {
    heard.storage = heard.storage.filter((f) => f !== fn);
  },
};

const fresh = () => {
  for (const key of Object.keys(require.cache)) if (key.includes('phone-welcome-render')) delete require.cache[key];
  return require('./phone-welcome-render/lib/phone/welcome.js');
};

const results = [];
function test(name, fn) {
  try {
    fn();
    results.push(true);
    console.log(`ok   ${name}`);
  } catch (error) {
    results.push(false);
    console.log(`FAIL ${name}\n     ${error.message.split('\n')[0]}`);
  }
}

test('the rule: owed only with neither key', () => {
  const { welcomeOwed } = fresh();
  assert.equal(welcomeOwed(null, null), true);
  assert.equal(welcomeOwed('done', null), false);
  assert.equal(welcomeOwed('skipped', null), false);
  assert.equal(welcomeOwed(null, 'done'), false, 'toured the desktop');
  assert.equal(welcomeOwed(null, 'skipped'), false, 'skipped the desktop tour');
});

test('a fresh browser owes it; the server never draws it', () => {
  kept.clear();
  const store = fresh();
  assert.equal(store.welcomeState(), true);
  assert.equal(store.welcomeServerState(), false);
});

test('a browser that has had the desktop tour does not owe it', () => {
  kept.clear();
  kept.set('debaser.tour.v2', 'skipped');
  assert.equal(fresh().welcomeState(), false);
});

test('SKIP closes it for good: kept under its own key, listeners told, still closed on the next visit', () => {
  kept.clear();
  const store = fresh();
  let told = 0;
  const off = store.subscribeToWelcome(() => {
    told += 1;
  });
  store.finishWelcome('skipped');
  assert.equal(kept.get(store.WELCOME_KEY), 'skipped');
  assert.equal(store.WELCOME_KEY, 'debaser.phone-welcome.v1');
  assert.equal(told, 1);
  assert.equal(store.welcomeState(), false);
  off();
  assert.equal(fresh().welcomeState(), false, 'a reload (the module read again) keeps it closed');
});

test('DONE is kept as done', () => {
  kept.clear();
  const store = fresh();
  store.finishWelcome('done');
  assert.equal(kept.get('debaser.phone-welcome.v1'), 'done');
  assert.equal(fresh().welcomeState(), false);
});

test('another tab finishing it (a storage event) tells this one; unsubscribing stops listening', () => {
  kept.clear();
  heard.storage = [];
  const store = fresh();
  let told = 0;
  const off = store.subscribeToWelcome(() => {
    told += 1;
  });
  assert.equal(heard.storage.length, 1);
  kept.set('debaser.phone-welcome.v1', 'done');
  heard.storage[0]({ key: 'debaser.phone-welcome.v1' });
  heard.storage[0]({ key: 'something.else' });
  assert.equal(told, 1, 'only its own keys');
  assert.equal(store.welcomeState(), false);
  off();
  assert.equal(heard.storage.length, 0);
});

test('a browser that refuses storage: closed for this visit all the same, owed again on the next', () => {
  kept.clear();
  refuse = true;
  try {
    const store = fresh();
    assert.equal(store.welcomeState(), true);
    store.finishWelcome('skipped');
    assert.equal(store.welcomeState(), false, 'closed now');
    assert.equal(fresh().welcomeState(), true, 'nothing kept, so the next visit asks again');
  } finally {
    refuse = false;
  }
});

test('once up, it stays up when the account\'s desktop tour mark lands in this browser after sign-in', () => {
  kept.clear();
  const store = fresh();
  assert.equal(store.welcomeState(), true, 'shown to a fresh browser');
  kept.set('debaser.tour.v2', 'done');
  assert.equal(store.welcomeState(), true, 'the sheet does not vanish mid-read');
  store.finishWelcome('done');
  assert.equal(store.welcomeState(), false);
  kept.clear();
  kept.set('debaser.tour.v2', 'done');
  assert.equal(fresh().welcomeState(), false, 'a browser holding the mark before it is shown is still never welcomed');
});

test('a scripted browser (navigator.webdriver) is not welcomed unless it asks, as the desktop tour', () => {
  kept.clear();
  global.window.navigator = { webdriver: true };
  try {
    assert.equal(fresh().welcomeState(), false, 'a drive about something else never meets the sheet');
    kept.set('debaser.tour.drive', '1');
    assert.equal(fresh().welcomeState(), true, 'the welcome drive asks with the tour drive key');
    global.window.navigator = { webdriver: false };
    kept.clear();
    assert.equal(fresh().welcomeState(), true, 'a person\'s browser is welcomed');
  } finally {
    delete global.window.navigator;
  }
});

const failed = results.filter((pass) => !pass).length;
console.log(failed === 0 ? `check-phone-welcome: all passed (${results.length} tests)` : `check-phone-welcome: ${failed} of ${results.length} failed`);
process.exit(failed === 0 ? 0 : 1);
