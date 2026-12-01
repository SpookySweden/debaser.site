/*
 * Drives FOR YOU on DISCOVER for an account with nothing to go on yet (R1130-58, VISITOR 26), in a real browser on the MOCK site:
 *
 *   node scripts/drive-for-you-cold.cjs --base http://localhost:3001
 *
 * A fresh mock account (no history, no browser taste): the one line says there is nothing to go on yet, SONGS' column is first, and no digit
 * is in the line. Then one history row is added (what opening something writes) and the line goes and the columns return to their order. At 390
 * wide nothing scrolls sideways. Mock site only: it signs in a made-up local account and never touches the live site or its database. The
 * mock keeps no songs, so the SONGS order itself is held by `Temp/check-for-you-cold.cjs`; here it is the line, the column and the flip.
 */
const assert = require('node:assert/strict');
const { chromium } = require('playwright-core');
const { findChrome } = require('./browser.cjs');

const args = process.argv.slice(2);
const BASE = args.includes('--base') ? args[args.indexOf('--base') + 1] : 'http://localhost:3001';
if (!/^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(BASE)) throw new Error('mock site only: --base must be a local address');

const pass = (what) => console.log(`  ok  ${what}`);
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function open(page) {
  await page.goto(`${BASE}/discover`, { waitUntil: 'domcontentloaded' });
  await page.waitForSelector('[data-for-you]', { timeout: 60000 });
  await sleep(2500);
}

(async () => {
  const browser = await chromium.launch({ executablePath: findChrome(), headless: true });
  const context = await browser.newContext({ viewport: { width: 1280, height: 900 } });
  const page = await context.newPage();
  try {
    await page.goto(`${BASE}/forum`, { waitUntil: 'domcontentloaded' });
    await page.evaluate(() => {
      const user = { id: 'drive-cold', email: 'cold-drive@debaser.site', displayName: 'COLD DRIVE', createdAt: new Date().toISOString(), salt: '', secretHash: '', hidden: true };
      localStorage.setItem('debaser.auth.mock.v1', JSON.stringify({ users: [user], sessionUserId: user.id, bannedIds: [] }));
      localStorage.removeItem('debaser.history.mock.v1');
    });

    await open(page);
    const line = await page.locator('[data-for-you-cold]').first().innerText();
    assert.match(line, /^NOTHING TO GO ON YET\./, 'the line says there is nothing to go on yet');
    // The mock site keeps no songs and no live rooms, so nothing leads: the line stops before "FIRST, WHAT PEOPLE HERE ARE PLAYING."
    assert.match(line, /THESE PICKS LEARN FROM THEM\.$/, 'and with nothing to lead with it stops after the picks learn from them');
    assert.ok(!/FIRST|PLAYING/.test(line), 'and does not promise what people play');
    assert.ok(!/\d/.test(line), 'no digit in the line');
    pass('a fresh account is told there is nothing to go on yet');
    const first = await page.evaluate(() => {
      const columns = [...document.querySelectorAll('[data-for-you] > div.flex-wrap > div')].slice(0, 2);
      return columns.map((column) => column.className.includes('order-first'));
    });
    assert.deepEqual(first, [false, true], 'the right-hand column (SONGS) is the one that goes first');
    pass('the SONGS column goes first');

    // 390 wide: nothing scrolls sideways.
    await page.setViewportSize({ width: 390, height: 800 });
    await sleep(500);
    const wide = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1 || document.body.scrollWidth > window.innerWidth + 1);
    assert.equal(wide, false, 'no sideways scroll at 390 wide');
    pass('at 390 wide nothing scrolls sideways');
    await page.setViewportSize({ width: 1280, height: 900 });

    // One thing opened: the line goes and the order is back.
    await page.evaluate(() => {
      const now = new Date().toISOString();
      localStorage.setItem('debaser.history.mock.v1', JSON.stringify([{ kind: 'media', ref: 'drive-one', title: 'ONE THING', maker: '', words: ['jazz'], action: 'opened', firstAt: now, lastAt: now }]));
    });
    await open(page);
    assert.equal(await page.locator('[data-for-you-cold]').count(), 0, 'with one thing opened the line is gone');
    const after = await page.evaluate(() => [...document.querySelectorAll('[data-for-you] > div.flex-wrap > div')].slice(0, 2).map((column) => column.className.includes('order-first')));
    assert.deepEqual(after, [false, false], 'and the columns are in their own order');
    pass('one thing opened: the line is gone and the columns are back in order');
    console.log('drive-for-you-cold: all passed');
  } finally {
    await browser.close();
  }
})().catch((failure) => {
  console.error(`drive-for-you-cold FAILED: ${failure.message}`);
  process.exitCode = 1;
});
