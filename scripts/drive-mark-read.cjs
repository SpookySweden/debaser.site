/*
 * [ MARK AS READ ] (SPEC-book-editions.md), in a real browser on the mock site; the book's details are made up here, nobody is asked:
 *   1. a visitor marks a book never opened here: the page says FINISHED TODAY, /read lists it under READ and not under CONTINUE READING;
 *   2. it holds after a reload; [ NOT READ ] takes it off, and it stands nowhere;
 *   3. a book part-way through: MARK AS READ in CONTINUE READING moves it to READ with its place kept, NOT FINISHED brings it back;
 *   4. the same as a signed-in person, on the account; no sideways scroll at 390 wide. Pictures for the eye.
 *   node Temp/run-mock-drive.cjs scripts/drive-mark-read.cjs
 */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require('playwright-core');
const { findChrome } = require('./browser.cjs');

const args = process.argv.slice(2);
const BASE = (args.includes('--base') ? args[args.indexOf('--base') + 1] : 'http://localhost:3362').replace(/\/$/, '');
const SHOTS = path.join(__dirname, '..', 'Temp', 'shots');
const WORK = 'books:OL999999991W';
const ok = (value, what) => {
  assert.ok(value, what);
  console.log(`  ok  ${what}`);
};
const ITEM = { id: WORK, platform: 'books', externalId: 'OL999999991W', kind: 'text', title: 'A Made Up Book', creator: 'Nobody Real', url: 'https://openlibrary.org/works/OL999999991W', canonicalUrl: 'https://openlibrary.org/works/OL999999991W', publishedAt: '2001-01-01T00:00:00.000Z', fetchedAt: '2027-01-02T00:00:00.000Z' };

function seed(person) {
  localStorage.setItem('debaser.tour.v2', 'skipped');
  localStorage.setItem('debaser.lost-account.never.v1', '1');
  if (!person) return;
  localStorage.setItem('debaser.auth.mock.v1', JSON.stringify({ users: [{ id: person, email: 'test-mock@debaser.site', displayName: 'TEST ACCOUNT (MOCK)', createdAt: '2026-11-14T00:00:00.000Z', salt: '', secretHash: '', hidden: true }], sessionUserId: person, bannedIds: [] }));
  localStorage.setItem('debaser.profile.mock.v1', JSON.stringify({ version: 1, profiles: { [person]: { userId: person, displayName: 'TEST ACCOUNT (MOCK)', bio: '', tags: [], comments: [], updatedAt: '2026-11-14T00:00:00.000Z', privacySeen: true } } }));
}

(async () => {
  fs.mkdirSync(SHOTS, { recursive: true });
  const browser = await chromium.launch({ executablePath: findChrome(), headless: true });
  const problems = [];
  try {
    for (const person of [null, 'mock-test-account']) {
      const who = person ? 'signed in' : 'visitor';
      const context = await browser.newContext({ viewport: { width: 1280, height: 900 } });
      await context.addInitScript(seed, person);
      await context.route(/\/api\/web\/book\//, (route) => route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(route.request().url().includes('/info') ? { item: ITEM } : {}) }));
      const page = await context.newPage();
      page.on('pageerror', (error) => problems.push(String(error).slice(0, 200)));
      const row = page.locator('[data-mark-read]');
      await page.goto(`${BASE}/media/book/${WORK}`, { waitUntil: 'domcontentloaded', timeout: 180_000 });
      await page
        .locator('[data-mark-read="unread"]')
        .waitFor({ timeout: 120_000 })
        .catch(async (error) => {
          await page.screenshot({ path: path.join(SHOTS, 'mark-read-fault.png') });
          throw new Error(`${error.message}; page errors: ${problems.join(' | ')}; the page says: ${(await page.locator('main, body').first().innerText()).slice(0, 600)}`);
        });
      await row.getByRole('button', { name: 'MARK AS READ' }).click();
      await page.locator('[data-mark-read="read"]').waitFor({ timeout: 15_000 });
      ok(/NOT READ/.test(await row.innerText()) && /FINISHED TODAY/.test(await row.innerText()), `1 ${who}: marked, FINISHED TODAY`);
      if (!person) await page.screenshot({ path: path.join(SHOTS, 'mark-read-book.png') });

      if (!person) {
        await page.goto(`${BASE}/read`, { waitUntil: 'domcontentloaded', timeout: 180_000 });
        const read = page.locator('[data-shelf="read"]');
        await read.getByText('A MADE UP BOOK').waitFor({ timeout: 60_000 });
        ok((await page.locator('[data-shelf="reading"]').count()) === 0, '1 visitor: under READ on /read, and nothing under CONTINUE READING');
        await page.reload({ waitUntil: 'domcontentloaded' });
        await read.getByText('A MADE UP BOOK').waitFor({ timeout: 60_000 });
        ok(true, '2 visitor: still there after a reload');
        await page.goto(`${BASE}/media/book/${WORK}`, { waitUntil: 'domcontentloaded' });
        await page.locator('[data-mark-read="read"]').waitFor({ timeout: 60_000 });
        await row.getByRole('button', { name: 'NOT READ' }).click();
        await page.locator('[data-mark-read="unread"]').waitFor({ timeout: 15_000 });
        await page.evaluate(() => localStorage.setItem('debaser-reader-place:books:OL999999992W-pg1', JSON.stringify({ cfi: 'epubcfi(/6/14!/4/2/10)', page: 0, title: 'Half Read', progress: 42, finishedAt: null, updatedAt: new Date().toISOString() })));
        await page.goto(`${BASE}/read`, { waitUntil: 'domcontentloaded' });
        const reading = page.locator('[data-shelf="reading"]');
        await reading.getByText('HALF READ').waitFor({ timeout: 60_000 });
        ok((await page.getByText('A MADE UP BOOK').count()) === 0, '2 taken off: it stands nowhere');
        await page.screenshot({ path: path.join(SHOTS, 'mark-read-shelf.png') });
        await reading.getByRole('button', { name: /MARK AS READ/ }).click();
        await read.getByText('HALF READ').waitFor({ timeout: 15_000 });
        const kept = await page.evaluate(() => JSON.parse(localStorage.getItem('debaser-reader-place:books:OL999999992W-pg1')));
        ok(kept.cfi === 'epubcfi(/6/14!/4/2/10)' && kept.progress === 42 && kept.finishedAt !== null, '3 part-way through: now under READ, its place kept');
        await read.getByRole('button', { name: /NOT FINISHED/ }).click();
        await reading.getByText('HALF READ').waitFor({ timeout: 15_000 });
        ok(true, '3 NOT FINISHED brings it back');
        await page.setViewportSize({ width: 390, height: 844 });
        await page.waitForTimeout(500);
        ok(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1), '4 no sideways scroll at 390 wide');
      } else {
        await row.getByRole('button', { name: 'NOT READ' }).click();
        await page.locator('[data-mark-read="unread"]').waitFor({ timeout: 15_000 });
        ok((await page.evaluate(() => Object.keys(localStorage).filter((key) => key.startsWith('debaser-reader-place:')).length)) === 0, '4 signed in: kept with the account, nothing left in this browser');
      }
      await context.close();
    }
    ok(problems.length === 0, `no page error (${problems.join(' | ')})`);
  } finally {
    await browser.close();
  }
  process.exit(0);
})().catch((error) => {
  console.error(error);
  process.exit(1);
});
