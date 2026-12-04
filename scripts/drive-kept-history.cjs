/*
 * The history kept in the browser (R1130-64 step 1), in a real browser on its own local mock server. Luke, 2026-11-30:
 * "Store history locally and have it cached ready for quick results before someone clicks media ... make sure it all
 * hooks up". The coordinator's conditions (2026-12-02): the recommenders may use the kept rows; the PRIVACY panel, and
 * anything that lists history to the person, shows only the fresh read, never kept rows.
 *
 *   H1. A member opens MEDIA: their history is kept in this browser (IndexedDB `debaser-kept`, `<account>:media.history`).
 *   H2. ERASED ON ANOTHER DEVICE: the history store is emptied behind this browser's back (on the mock site the store in
 *       this browser's localStorage stands for the database, and another device's ERASE empties it). PRIVACY opened here
 *       lists none of the erased rows and says NOTHING KEPT, although this browser still holds the kept copy.
 *   H3. ERASE MY HISTORY pressed here: the kept copy goes with it.
 * Red first: `--mutant keptpanel` makes PRIVACY read the kept rows first (app/components/HistoryPanel.tsx changed in this
 * copy for the run, put back after); H2 must then fail, and the run passes only if it does.
 *
 *   node scripts/drive-kept-history.cjs [--mutant keptpanel]     (its own mock server on 3352, stopped after)
 */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { spawn, execSync } = require('node:child_process');
const { chromium } = require('playwright-core');
const { findChrome } = require('./browser.cjs');

const args = process.argv.slice(2);
const PORT = '3352';
const BASE = `http://localhost:${PORT}`;
const MUTANT = args.includes('--mutant') ? args[args.indexOf('--mutant') + 1] : null;
const PERSON = 'mock-test-account';
const KEY = `${PERSON}:media.history`;
const TITLES = ['KEPT HISTORY ONE', 'KEPT HISTORY TWO', 'KEPT HISTORY THREE'];
const PANEL_FILE = path.join(__dirname, '..', 'app', 'components', 'HistoryPanel.tsx');

let passed = 0;
const pass = (what) => {
  passed += 1;
  console.log(`  ok  ${what}`);
};

function seed({ person, titles, now }) {
  window.localStorage.setItem('debaser.lost-account.never.v1', '1');
  window.localStorage.setItem('debaser.tour.v2', 'skipped');
  window.localStorage.setItem(
    'debaser.auth.mock.v1',
    JSON.stringify({ users: [{ id: person, email: 'test-mock@debaser.site', displayName: 'TEST ACCOUNT (MOCK)', createdAt: '2026-11-14T00:00:00.000Z', salt: '', secretHash: '', hidden: true }], sessionUserId: person, bannedIds: [] }),
  );
  if (window.localStorage.getItem('drive.seeded') === '1') return;
  window.localStorage.setItem('drive.seeded', '1');
  const at = (days) => new Date(now - days * 86_400_000).toISOString();
  window.localStorage.setItem(
    'debaser.history.mock.v1',
    JSON.stringify(titles.map((title, n) => ({ kind: 'media', ref: `youtube:kept-history-${n}`, title, maker: 'Mock Channel', words: ['science'], action: 'played', firstAt: at(1 + n), lastAt: at(1 + n) }))),
  );
}

/** What is kept in this browser under that key, without creating the database. */
const kept = (page, key) =>
  page.evaluate(async (key) => {
    const all = await indexedDB.databases();
    if (!all.some((db) => db.name === 'debaser-kept')) return null;
    return new Promise((resolve) => {
      const request = indexedDB.open('debaser-kept');
      request.onsuccess = () => {
        const db = request.result;
        if (!db.objectStoreNames.contains('kept')) {
          db.close();
          resolve(null);
          return;
        }
        const got = db.transaction('kept', 'readonly').objectStore('kept').get(key);
        got.onsuccess = () => {
          db.close();
          resolve(got.result ?? null);
        };
        got.onerror = () => {
          db.close();
          resolve(null);
        };
      };
      request.onerror = () => resolve(null);
    });
  }, key);

/** The kept copy once it holds `count` rows (or null after ~20 s). */
async function keptWith(page, count) {
  for (let i = 0; i < 40; i += 1) {
    const copy = await kept(page, KEY);
    if (copy !== null && Array.isArray(copy.data?.rows) && copy.data.rows.length === count) return copy;
    await page.waitForTimeout(500);
  }
  return kept(page, KEY);
}

function startServer() {
  const switches = 'AQUARIUM BEATBOX BOOKS COMMS DOCS FORUM GAMES HISTORY LEAGUEBOT LETTERS LORE MEDIA MUSIC NOTIFICATIONS PROFILE_CHARACTER PROFILE RECOMMENDATIONS WATCH WEB WINDOWS'.split(' ');
  const env = { ...process.env, NEXT_PUBLIC_SUPABASE_URL: '', NEXT_PUBLIC_SUPABASE_ANON_KEY: '', NEXT_PUBLIC_AUTH_BACKEND: 'mock', NEXT_PUBLIC_MOCK_DELAY_MS: '300' };
  for (const s of switches) env[`NEXT_PUBLIC_${s}_DATA_SOURCE`] = 'mock';
  const child = spawn('npx', ['next', 'dev', '-p', PORT], { env, stdio: ['ignore', 'pipe', 'pipe'], shell: true });
  child.stdout.on('data', () => {});
  child.stderr.on('data', () => {});
  return child;
}

function stopServer(child) {
  if (!child) return;
  try {
    if (process.platform === 'win32') execSync(`taskkill /pid ${child.pid} /T /F`, { stdio: 'ignore' });
    else child.kill('SIGTERM');
  } catch {
    // already gone
  }
}

async function waitForServer() {
  for (let i = 0; i < 180; i += 1) {
    try {
      if ((await fetch(`${BASE}/forum`)).ok) return true;
    } catch {
      // not up yet
    }
    await new Promise((r) => setTimeout(r, 2000));
  }
  return false;
}

/** PRIVACY on /account, once its history list has answered: the lines it lists, and whether it says NOTHING KEPT. */
async function privacy(page) {
  await page.goto(`${BASE}/account?tab=privacy`, { waitUntil: 'domcontentloaded', timeout: 180_000 });
  const panel = page.locator('[data-history-panel]');
  await panel.waitFor({ timeout: 90_000 });
  await page.waitForFunction(
    () => {
      const at = document.querySelector('[data-history-panel]');
      return at !== null && (at.textContent.includes('NOTHING KEPT.') || at.querySelector('li') !== null);
    },
    null,
    { timeout: 60_000 },
  );
  return { lines: await panel.locator('li').allTextContents(), empty: (await panel.textContent()).includes('NOTHING KEPT.') };
}

let server = null;
let panelSource = null;
(async () => {
  if (MUTANT !== null) {
    if (MUTANT !== 'keptpanel') throw new Error(`no mutant called ${MUTANT}`);
    panelSource = fs.readFileSync(PANEL_FILE, 'utf8');
    const cut = panelSource
      .replace('readHistory, readPaused,', 'readHistory, readHistoryKept, readPaused,')
      .replace('Promise.all([readHistory(3000),', 'Promise.all([readHistoryKept(3000).then((k) => k ?? readHistory(3000)),');
    if (cut === panelSource || !cut.includes('readHistoryKept(3000).then')) throw new Error('mutant anchor not found');
    fs.writeFileSync(PANEL_FILE, cut);
  }
  server = startServer();
  if (!(await waitForServer())) throw new Error(`the mock server on ${PORT} never answered`);
  const browser = await chromium.launch({ executablePath: findChrome(), headless: true });
  const problems = [];
  let supabaseTried = 0;
  try {
    const context = await browser.newContext({ viewport: { width: 1440, height: 1000 } });
    await context.route(/supabase\.(co|in)\//, (route) => {
      supabaseTried += 1;
      return route.abort();
    });
    await context.route(/\/api\/web\/live(\?|$)/, (route) => route.fulfill({ status: 200, contentType: 'application/json', body: '{"items":[]}' }));
    await context.addInitScript(seed, { person: PERSON, titles: TITLES, now: Date.now() });
    const page = await context.newPage();
    page.on('pageerror', (error) => problems.push(String(error)));

    // H1.
    await page.goto(`${BASE}/media`, { waitUntil: 'domcontentloaded', timeout: 180_000 });
    const copy = await keptWith(page, TITLES.length);
    assert.ok(copy !== null && Array.isArray(copy.data?.rows), `MEDIA kept the history under ${KEY}`);
    assert.deepEqual(copy.data.rows.map((row) => row.title).sort(), [...TITLES].sort(), 'the kept copy is the history read');
    pass(`H1 MEDIA keeps the member's history in this browser (${KEY}, ${copy.data.rows.length} rows)`);

    // H2: erased on another device; this browser still holds the kept copy.
    await page.evaluate(() => window.localStorage.setItem('debaser.history.mock.v1', '[]'));
    const before = await kept(page, KEY);
    assert.ok(before !== null && before.data.rows.length === TITLES.length, 'the kept copy is still here before PRIVACY opens');
    const shown = await privacy(page);
    const leaked = TITLES.filter((title) => shown.lines.some((line) => line.includes(title)));
    const h2 = leaked.length === 0 && shown.empty;
    if (MUTANT !== null) {
      assert.ok(!h2, `RED expected under --mutant ${MUTANT}, but PRIVACY listed none of the erased rows`);
      console.log(`  ok  (red as expected) under --mutant ${MUTANT} PRIVACY listed the erased rows from the kept copy: ${leaked.join(', ')}`);
    } else {
      assert.ok(h2, `PRIVACY lists only the fresh read: erased rows shown ${JSON.stringify(leaked)}, NOTHING KEPT ${shown.empty}`);
      pass('H2 erased on another device: PRIVACY here lists none of it and says NOTHING KEPT, though the kept copy was still here');

      // H3: ERASE MY HISTORY here takes the kept copy with it.
      await page.evaluate(({ titles, now }) => {
        const at = new Date(now - 86_400_000).toISOString();
        window.localStorage.setItem('debaser.history.mock.v1', JSON.stringify(titles.map((title, n) => ({ kind: 'media', ref: `youtube:kept-history-${n}`, title, maker: 'Mock Channel', words: [], action: 'played', firstAt: at, lastAt: at }))));
      }, { titles: TITLES, now: Date.now() });
      await page.goto(`${BASE}/media`, { waitUntil: 'domcontentloaded', timeout: 180_000 });
      const again = await keptWith(page, TITLES.length);
      assert.ok(again !== null && again.data.rows.length === TITLES.length, 'MEDIA kept the history again');
      const listed = await privacy(page);
      assert.equal(listed.lines.length >= TITLES.length, true, 'PRIVACY lists the history before the erase');
      const erase = page.locator('[data-history-erase]');
      await erase.click();
      await page.waitForFunction(() => document.querySelector('[data-history-erase]')?.textContent.includes('YES, ERASE IT'), null, { timeout: 10_000 });
      await erase.click();
      await page.waitForFunction(() => document.querySelector('[data-history-panel]')?.textContent.includes('NOTHING KEPT.'), null, { timeout: 30_000 });
      let after = await kept(page, KEY);
      for (let i = 0; i < 10 && after !== null && after.data.rows.length > 0; i += 1) {
        await page.waitForTimeout(500);
        after = await kept(page, KEY);
      }
      assert.ok(after === null || after.data.rows.length === 0, `ERASE took the kept copy with it (${after === null ? 'gone' : `${after.data.rows.length} rows left`})`);
      pass(`H3 ERASE MY HISTORY here: the kept copy goes with it (${after === null ? 'dropped' : 'kept empty by the fresh read after'})`);
    }
    await context.close();
  } finally {
    await browser.close();
  }
  assert.equal(supabaseTried, 0, 'nothing tried to reach Supabase');
  assert.deepEqual(problems, [], 'no page errors');
  console.log(`\ndrive-kept-history: ${MUTANT !== null ? `red as expected under --mutant ${MUTANT}` : `${passed} passed`}`);
})()
  .catch((error) => {
    console.error(`DRIVE KEPT HISTORY FAILED: ${error.message}`);
    process.exitCode = 1;
  })
  .finally(() => {
    stopServer(server);
    if (panelSource !== null) fs.writeFileSync(PANEL_FILE, panelSource);
  });
