/*
 * R1204-14: the side panel's DOWNLOADS key shows how far a download the site is making has got, so nobody needs the window
 * open while one runs. On a LOCAL mock dev server; the job's answers come from this drive (the server's
 * /api/web/download/jobs is answered here, step by step), and the list of downloads is seeded into the browser's own store.
 *
 *   node Temp/run-mock-drive.cjs scripts/drive-download-badge.cjs
 *   node scripts/drive-download-badge.cjs --base http://localhost:3362
 *
 * At 1366 x 768, signed in as a made-up account in the browser's mock store, with the DOWNLOADS window shut throughout:
 *   1. One running download: the key says "…" before the server knows how far, then "42%" and "80%" as it answers; when
 *      the job ends (here it fails, so no file is handed to the browser) the figure goes. The key stays one line tall.
 *   2. Two running: "2 · …" while one has no figure, then "2 · 30%", the slowest.
 *   3. With nothing running the key has no figure, and it still opens and shuts the window.
 */
const assert = require('node:assert/strict');
const { chromium } = require('playwright-core');
const { findChrome } = require('./browser.cjs');

const args = process.argv.slice(2);
const opt = (name, fallback) => (args.includes(name) ? args[args.indexOf(name) + 1] : fallback);
const BASE = opt('--base', 'http://localhost:3362');
const ME = 'badge-drive';
const ACCOUNT = JSON.stringify({
  users: [{ id: ME, email: ME, displayName: 'BADGE DRIVE', createdAt: '2026-12-04T00:00:00.000Z', salt: '', secretHash: '', hidden: true }],
  sessionUserId: ME,
  bannedIds: [],
});
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
let passed = 0;
const failures = [];
const check = (ok, what) => {
  if (ok) {
    passed += 1;
    console.log(`  ok    ${what}`);
  } else {
    failures.push(what);
    console.log(`  FAIL  ${what}`);
  }
};

const working = (id, job, percent) => ({
  id,
  title: `BADGE ${id}`,
  from: 'YOUTUBE',
  as: 'VIDEO',
  at: new Date().toISOString(),
  state: 'working',
  words: 'MAKING THE FILE',
  job,
  percent,
  again: { platform: 'youtube', kind: 'video', externalId: id, title: `BADGE ${id}`, choice: 'video' },
});

/** Opens /forum with `lines` in this account's list of downloads, and the job answers `answers[job]()` gives. */
async function open(browser, lines, answers) {
  const context = await browser.newContext({ viewport: { width: 1366, height: 768 } });
  await context.route(/supabase\.(co|in)\/|api\.debaser\.site/, (route) => route.abort());
  await context.route(/\/api\/web\/download\/jobs/, (route) => {
    const job = new URL(route.request().url()).searchParams.get('job') ?? '';
    const answer = answers[job]?.() ?? { state: 'failed', words: 'NO SUCH JOB' };
    return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(answer) });
  });
  await context.addInitScript((account) => {
    if (sessionStorage.getItem('badge-seeded') !== null) return;
    sessionStorage.setItem('badge-seeded', '1');
    localStorage.setItem('debaser.tour.v2', 'done');
    localStorage.setItem('debaser.desk.auto.v1', '0');
    localStorage.setItem('debaser.auth.mock.v1', account);
  }, ACCOUNT);
  const page = await context.newPage();
  // The list is kept in IndexedDB (app/lib/kept/kept.ts: idb-keyval, database debaser-kept, store kept), written on this
  // origin before the site reads it.
  await page.goto(`${BASE}/robots.txt`, { waitUntil: 'domcontentloaded' });
  await page.evaluate(
    ({ key, value }) =>
      new Promise((resolve, reject) => {
        const request = indexedDB.open('debaser-kept');
        request.onupgradeneeded = () => request.result.createObjectStore('kept');
        request.onerror = () => reject(request.error);
        request.onsuccess = () => {
          const tx = request.result.transaction('kept', 'readwrite');
          tx.objectStore('kept').put(value, key);
          tx.oncomplete = () => {
            request.result.close();
            resolve();
          };
          tx.onerror = () => reject(tx.error);
        };
      }),
    { key: `${ME}:downloads`, value: { version: 1, at: new Date().toISOString(), data: lines } },
  );
  await page.goto(`${BASE}/forum`, { waitUntil: 'domcontentloaded' });
  await page.waitForSelector('[data-side-panel]', { state: 'visible', timeout: 120000 });
  const keep = page.getByRole('button', { name: /KEEP THESE SETTINGS|KEEP IT PRIVATE/ });
  await keep.first().waitFor({ state: 'visible', timeout: 12000 }).catch(() => undefined);
  if (await keep.count()) await keep.first().click().catch(() => undefined);
  const key = page.locator('[data-side-panel] button[aria-haspopup="dialog"]').filter({ hasText: /\bDOWNLOADS \]/ });
  await key.waitFor({ state: 'visible', timeout: 30000 });
  return { context, page, key };
}

const badgeOf = (key) => key.locator('[data-shelf-badge]').evaluateAll((spans) => (spans.length === 0 ? null : spans[0].textContent));
async function waitForBadge(key, expected, ms = 8000) {
  const until = Date.now() + ms;
  let seen = await badgeOf(key);
  while (seen !== expected && Date.now() < until) {
    await sleep(150);
    seen = await badgeOf(key);
  }
  return seen;
}
const windowShut = async (page) => (await page.locator('[data-dock-window="downloads"]').count()) === 0 || !(await page.locator('[data-dock-window="downloads"]').isVisible());

(async () => {
  const browser = await chromium.launch({ executablePath: findChrome(), headless: true, args: ['--no-first-run'] });
  try {
    console.log('1. one running download');
    {
      let answer = { state: 'working', words: 'GETTING READY', percent: null };
      const { context, page, key } = await open(browser, [working('one', 'job-one', null)], { 'job-one': () => answer });
      const tall = async () => Math.round((await key.boundingBox()).height);
      const idleHeight = await page.locator('[data-side-panel] button[aria-haspopup="dialog"]').filter({ hasText: /\bHISTORY \]/ }).evaluate((el) => Math.round(el.getBoundingClientRect().height));
      check((await waitForBadge(key, '…')) === '…', `before the server knows, the key says "…" (it says ${JSON.stringify(await badgeOf(key))})`);
      check(await windowShut(page), 'the DOWNLOADS window is shut');
      answer = { state: 'working', words: 'DOWNLOADING', percent: 42.4 };
      check((await waitForBadge(key, '42%')) === '42%', `at 42.4 the key says "42%" (it says ${JSON.stringify(await badgeOf(key))})`);
      answer = { state: 'working', words: 'DOWNLOADING', percent: 80 };
      check((await waitForBadge(key, '80%')) === '80%', `at 80 the key says "80%" (it says ${JSON.stringify(await badgeOf(key))})`);
      check((await tall()) === idleHeight, `with the figure the key is as tall as the panel's other keys (${await tall()}px, HISTORY ${idleHeight}px)`);
      const text = await key.innerText();
      check(/DOWNLOADS \]\s*80%/.test(text), `the figure sits beside the word (${JSON.stringify(text.replace(/\s+/g, ' '))})`);
      await page.screenshot({ path: 'Temp/browse/download-badge-80.png' }).catch(() => undefined);
      answer = { state: 'failed', words: 'THE DRIVE ENDED IT' };
      check((await waitForBadge(key, null)) === null, `when the job ends the figure goes (it says ${JSON.stringify(await badgeOf(key))})`);
      check(await windowShut(page), 'and the window stayed shut throughout');
      await context.close();
    }

    console.log('2. two running downloads');
    {
      let second = { state: 'working', words: 'GETTING READY', percent: null };
      const { context, key } = await open(browser, [working('a', 'job-a', 80), working('b', 'job-b', null)], {
        'job-a': () => ({ state: 'working', words: 'DOWNLOADING', percent: 80 }),
        'job-b': () => second,
      });
      check((await waitForBadge(key, '2 · …')) === '2 · …', `one with no figure yet: "2 · …" (it says ${JSON.stringify(await badgeOf(key))})`);
      second = { state: 'working', words: 'DOWNLOADING', percent: 30 };
      check((await waitForBadge(key, '2 · 30%')) === '2 · 30%', `then the slowest: "2 · 30%" (it says ${JSON.stringify(await badgeOf(key))})`);
      await context.close();
    }

    console.log('3. nothing running');
    {
      const finished = { ...working('done', 'job-done', 100), state: 'sent' };
      delete finished.job;
      const { context, page, key } = await open(browser, [finished], {});
      await sleep(2000);
      check((await badgeOf(key)) === null, `a finished download shows no figure (it says ${JSON.stringify(await badgeOf(key))})`);
      await key.click();
      const opened = await page.locator('[data-dock-window="downloads"]').waitFor({ state: 'visible', timeout: 15000 }).then(() => true, () => false);
      check(opened, 'the key opens the DOWNLOADS window');
      await sleep(900);
      const shut = await key.click({ timeout: 3000 }).then(() => page.locator('[data-dock-window="downloads"]').waitFor({ state: 'hidden', timeout: 5000 })).then(() => true, () => false);
      check(shut, 'and pressed again shuts it');
      await context.close();
    }
  } catch (failure) {
    failures.push(`stopped: ${failure.message.split('\n')[0]}`);
    console.log(`  FAIL  stopped: ${failure.message.split('\n')[0]}`);
  } finally {
    await browser.close();
  }
  console.log(`\n${passed} passed, ${failures.length} failed`);
  if (failures.length) process.exitCode = 1;
  assert.ok(true);
})();
