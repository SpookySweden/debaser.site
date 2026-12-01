/*
 * FORUM opens on the board seen last time (R1130-65, 2026-12-01), in a real browser on a local dev server with mock
 * data only. Luke, 2026-11-30: "Yes, per account (Recommended)" (kept only in that browser, cleared on sign-out; a
 * removed post may flash briefly).
 *
 *   K1. A first visit reads the board and keeps it (IndexedDB `debaser-kept`, key `<account>:forum.board`).
 *   K2. A thread is removed from the store; a reload's first board already has the threads, while the fresh read is
 *       still out (the line says UPDATING...); once it lands the removed thread is gone. RED on today's code: there the
 *       first threads come with the fresh read (`--expect-red` runs this step alone and passes only if it fails).
 *   K3. SIGN OUT on /account: nothing is kept under that account afterwards.
 *   K4. Two tabs: the session is ended in tab A (its stored session, as a sign-out in another tab is heard); tab B
 *       forgets that account's copy, and the stale tab B, still drawn signed in, writes nothing back.
 *   K5. A browser that refuses IndexedDB: the board loads as today, nothing on screen about it, no page error.
 *
 *   node scripts/drive-kept-board.cjs --base http://localhost:3331 [--expect-red]
 *
 * The server: `NEXT_PUBLIC_MOCK_DELAY_MS=1500 node scripts/dev-mock-live.cjs 3331` (every data source on mock, the
 * Supabase address and key EMPTY: nothing reaches the live database; the delay is the mock stores' test-only knob).
 */
const assert = require('node:assert/strict');
const { chromium } = require('playwright-core');
const { findChrome } = require('./browser.cjs');

const args = process.argv.slice(2);
const opt = (name, fallback) => (args.includes(name) ? args[args.indexOf(name) + 1] : fallback);
const BASE = opt('--base', 'http://localhost:3331');
const EXPECT_RED = args.includes('--expect-red');
const USER = 'drive-kept-user';

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
let passed = 0;
const pass = (what) => {
  passed += 1;
  console.log(`  ok  ${what}`);
};

const thread = (n, minutesAgo) => ({
  id: `kept-drive-${n}`,
  title: `KEPT DRIVE ${n}`,
  body: `A post the kept-board drive filed (${n}).`,
  author: { id: USER, displayName: 'TEST DRIVE' },
  createdAt: new Date(Date.now() - minutesAgo * 60000).toISOString(),
  anchor: { kind: 'board', id: 'board-general', label: 'GENERAL BOARD', href: '/forum' },
  tags: [],
  comments: [],
  origin: 'user',
});

/** Signs the mock account in (and files the board) in this browser's storage. */
const seed = (page, threads) =>
  page.evaluate(
    ({ user, threads }) => {
      const auth = JSON.parse(localStorage.getItem('debaser.auth.mock.v1') ?? '{"users":[],"bannedIds":[]}');
      const account = { id: user, email: 'test-kept@debaser.site', displayName: 'TEST DRIVE', createdAt: new Date().toISOString(), salt: '', secretHash: '', hidden: true };
      localStorage.setItem('debaser.auth.mock.v1', JSON.stringify({ ...auth, users: [...(auth.users ?? []).filter((held) => held.id !== user), account], sessionUserId: user }));
      if (threads !== null) localStorage.setItem('debaser.forum.ugc.v2', JSON.stringify({ version: 2, threads, pins: [] }));
    },
    { user: USER, threads },
  );

/** The keys kept in this browser, without ever creating the database (that would leave it with no store). */
const keptKeys = (page) =>
  page.evaluate(async () => {
    const all = await indexedDB.databases();
    if (!all.some((db) => db.name === 'debaser-kept')) return [];
    return new Promise((resolve) => {
      const request = indexedDB.open('debaser-kept');
      request.onsuccess = () => {
        const db = request.result;
        if (!db.objectStoreNames.contains('kept')) {
          db.close();
          resolve([]);
          return;
        }
        const keys = db.transaction('kept', 'readonly').objectStore('kept').getAllKeys();
        keys.onsuccess = () => {
          db.close();
          resolve(keys.result.map(String));
        };
      };
      request.onerror = () => resolve(null);
    });
  });

const keptBoard = (page, account) =>
  page.evaluate(
    (key) =>
      new Promise((resolve) => {
        const request = indexedDB.open('debaser-kept');
        request.onsuccess = () => {
          const db = request.result;
          const get = db.transaction('kept', 'readonly').objectStore('kept').get(key);
          get.onsuccess = () => {
            db.close();
            resolve(get.result ?? null);
          };
        };
      }),
    `${account}:forum.board`,
  );

const boardText = (page) => page.evaluate(() => document.body.innerText);

async function dismiss(page) {
  for (const label of ['NOT NOW', '[ KEEP THESE SETTINGS ]']) {
    const key = page.getByText(label, { exact: false });
    if (await key.count()) await key.first().click().catch(() => undefined);
  }
}

async function waitFresh(page) {
  await page.waitForFunction(() => /KEPT DRIVE/.test(document.body.innerText) && !/SYNCING\.\.\.|UPDATING\.\.\./.test(document.body.innerText), null, { timeout: 120000 });
}

/**
 * Loads /forum and watches its first frames: the first moment a drive thread is on screen, and whether the board
 * still said it was reading (UPDATING... or SYNCING...) at that moment.
 */
async function firstSight(page) {
  await page.goto(`${BASE}/forum`, { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => window.__keptSight !== undefined, null, { timeout: 120000 });
  return page.evaluate(() => window.__keptSight);
}

/** Installed before any page script: records the first frame a drive thread is on screen. */
const SIGHT = () => {
  const started = performance.now();
  const look = () => {
    const text = document.body?.innerText ?? '';
    if (/KEPT DRIVE/.test(text)) {
      window.__keptSight = { at: Math.round(performance.now() - started), reading: /UPDATING\.\.\.|SYNCING\.\.\./.test(text), updating: /UPDATING\.\.\./.test(text), text };
      return;
    }
    requestAnimationFrame(look);
  };
  requestAnimationFrame(look);
};

(async () => {
  const browser = await chromium.launch({ executablePath: findChrome(), headless: true, args: ['--disable-audio-output'] });
  const errors = [];
  try {
    const context = await browser.newContext({ viewport: { width: 1280, height: 900 } });
    await context.addInitScript(SIGHT);
    const page = await context.newPage();
    page.on('pageerror', (error) => errors.push(String(error)));

    // K1. First visit: reads and keeps.
    await page.goto(`${BASE}/forum`, { waitUntil: 'domcontentloaded' });
    await seed(page, [thread(1, 1), thread(2, 2), thread(3, 3)]);
    await page.reload({ waitUntil: 'domcontentloaded' });
    await dismiss(page);
    await waitFresh(page);
    if (!EXPECT_RED) {
      await page.waitForFunction(async () => (await indexedDB.databases()).some((db) => db.name === 'debaser-kept'), null, { timeout: 15000 });
      await sleep(2500);
      const kept = await keptBoard(page, USER);
      assert.ok(kept !== null, 'nothing kept after the first visit');
      assert.deepEqual(kept.data.threads.map((one) => one.id).sort(), ['kept-drive-1', 'kept-drive-2', 'kept-drive-3']);
      pass(`K1 the first visit kept the board under ${USER} (${kept.data.threads.length} threads)`);
    }

    // K2. Removed since: the kept board first, then the fresh one without it.
    await seed(page, [thread(1, 1), thread(3, 3)]);
    const sight = await firstSight(page);
    assert.ok(sight !== null, 'no drive thread ever showed');
    const red = !sight.reading;
    if (EXPECT_RED) {
      console.log(`  first threads at ${sight.at} ms, board still reading then: ${sight.reading}`);
      assert.ok(red, 'expected RED (threads only with the fresh read), but the kept board showed first');
      pass('K2 is RED on this code: the first threads come only with the fresh read');
      return;
    }
    assert.ok(sight.reading && sight.updating, `the first threads came with the fresh read (at ${sight.at} ms, UPDATING shown: ${sight.updating})`);
    assert.ok(/KEPT DRIVE 2/.test(sight.text), 'the kept board should still hold the thread removed since');
    pass(`K2 the kept board is on screen at ${sight.at} ms while the fresh read is out, saying UPDATING...`);
    await waitFresh(page);
    assert.ok(!/KEPT DRIVE 2/.test(await boardText(page)), 'the removed thread outlived the fresh read');
    pass('K2 once the fresh read lands, the removed thread is gone');
    await sleep(2500);
    assert.deepEqual((await keptBoard(page, USER)).data.threads.map((one) => one.id).sort(), ['kept-drive-1', 'kept-drive-3']);
    pass('K2 and the kept copy is the fresh board');

    // K3. SIGN OUT on /account.
    await page.goto(`${BASE}/account`, { waitUntil: 'domcontentloaded' });
    await dismiss(page);
    const signOut = page.getByText('[ SIGN OUT ]', { exact: false });
    await signOut.first().waitFor({ timeout: 120000 });
    await signOut.first().click();
    await sleep(3000);
    const afterSignOut = await keptKeys(page);
    assert.ok(afterSignOut !== null, 'the kept database could not be read');
    assert.deepEqual(afterSignOut.filter((key) => key.startsWith(`${USER}:`)), [], `kept after sign-out: ${afterSignOut.join(', ')}`);
    pass(`K3 after SIGN OUT nothing is kept under ${USER} (left: ${afterSignOut.join(', ') || 'nothing'})`);

    // K4. Two tabs: the session ends in tab A, tab B forgets, and stays forgotten.
    await seed(page, null);
    await page.goto(`${BASE}/forum`, { waitUntil: 'domcontentloaded' });
    await waitFresh(page);
    const tabB = await context.newPage();
    tabB.on('pageerror', (error) => errors.push(String(error)));
    await tabB.goto(`${BASE}/forum`, { waitUntil: 'domcontentloaded' });
    await waitFresh(tabB);
    await sleep(2500);
    assert.ok((await keptKeys(tabB)).includes(`${USER}:forum.board`), 'nothing kept before the two-tab step');
    await page.evaluate(() => {
      const auth = JSON.parse(localStorage.getItem('debaser.auth.mock.v1'));
      localStorage.setItem('debaser.auth.mock.v1', JSON.stringify({ ...auth, sessionUserId: null }));
    });
    await sleep(1500);
    assert.deepEqual((await keptKeys(tabB)).filter((key) => key.startsWith(`${USER}:`)), [], 'tab B did not forget on the other tab\'s sign-out');
    pass('K4 a sign-out heard from the other tab: tab B forgot that account\'s copy');
    // Tab B is still drawn signed in. Its write attempt under that account is refused in Temp/check-kept.cjs; here: it
    // has written nothing back after the board's write delay has passed twice over.
    await sleep(4000);
    assert.deepEqual((await keptKeys(tabB)).filter((key) => key.startsWith(`${USER}:`)), [], 'a stale tab wrote the member\'s board back');
    pass('K4 and the stale tab, idle, has written nothing back (its write attempt is refused in Temp/check-kept.cjs, not here)');
    await tabB.close();

    // K5. A browser that refuses IndexedDB.
    const refusing = await browser.newContext({ viewport: { width: 1280, height: 900 } });
    await refusing.addInitScript(() => {
      IDBFactory.prototype.open = function open() {
        const request = {};
        setTimeout(() => {
          request.error = new DOMException('refused', 'InvalidStateError');
          if (typeof request.onerror === 'function') request.onerror({ target: request });
        });
        return request;
      };
    });
    const shut = await refusing.newPage();
    const shutErrors = [];
    shut.on('pageerror', (error) => shutErrors.push(String(error)));
    shut.on('console', (message) => {
      if (message.type() === 'error' && /kept|idb|indexeddb/i.test(message.text())) shutErrors.push(message.text());
    });
    await shut.goto(`${BASE}/forum`, { waitUntil: 'domcontentloaded' });
    await seed(shut, [thread(1, 1), thread(3, 3)]);
    await shut.reload({ waitUntil: 'domcontentloaded' });
    await dismiss(shut);
    await waitFresh(shut);
    await sleep(2500);
    const shown = await boardText(shut);
    assert.ok(!/COULD NOT BE READ|REFUSED|INDEXEDDB/i.test(shown), 'something about the refusal is on screen');
    assert.deepEqual(shutErrors, [], `page errors: ${shutErrors.join(' | ')}`);
    pass('K5 IndexedDB refused: the board loads as today, nothing on screen about it, no page error');
    await refusing.close();

    assert.deepEqual(errors.filter((error) => /kept|idb|indexeddb/i.test(error)), [], `page errors: ${errors.join(' | ')}`);
    console.log(`\ndrive-kept-board: ${passed} passed`);
  } finally {
    await browser.close();
  }
})().catch((error) => {
  console.error(error);
  process.exit(1);
});
