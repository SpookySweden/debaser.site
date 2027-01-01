/*
 * The OPS key on the top bar: the owner has it and it opens /admin/ops; a stranger and an ordinary account never see it.
 *   node Temp/run-mock-drive.cjs scripts/drive-ops-key.cjs      (a local mock server; the mock house account is the owner there)
 * Two widths: 1280, and 1700, what the installed app shows at 80% on a wide screen. The bar may not spill at either.
 * Pictures: Temp/shots/ops-key-*.png.
 */
const assert = require('node:assert/strict');
const { mkdirSync } = require('node:fs');
const path = require('node:path');
const { chromium } = require('playwright-core');
const { findChrome } = require('./browser.cjs');

const at = process.argv.indexOf('--base');
const BASE = at === -1 ? 'http://localhost:3000' : process.argv[at + 1];
const SHOTS = path.join(__dirname, '..', 'Temp', 'shots');
const KEY = '[data-ops-key]';
let passed = 0;
const pass = (what) => {
  passed += 1;
  console.log(`  ok    ${what}`);
};

(async () => {
  mkdirSync(SHOTS, { recursive: true });
  const browser = await chromium.launch({ executablePath: findChrome() });
  const open = async (who, width) => {
    const context = await browser.newContext({ viewport: { width, height: 900 }, deviceScaleFactor: 1 });
    await context.addInitScript((id) => {
      const now = new Date().toISOString();
      const users = [{ id: 'drive-ops-key', email: 'drive-ops-key@example.test', displayName: 'DRIVE KEY', createdAt: now, salt: 'drive', secretHash: 'drive' }];
      if (id !== null) localStorage.setItem('debaser.auth.mock.v1', JSON.stringify({ users, sessionUserId: id, bannedIds: [] }));
      localStorage.setItem('debaser.tour.v2', 'skipped');
      localStorage.setItem('debaser.lost-account.never.v1', '1');
    }, who);
    const page = await context.newPage();
    await page.goto(`${BASE}/forum`, { waitUntil: 'domcontentloaded' });
    await page.locator("nav[aria-label='Modules'] .module-key").first().waitFor({ state: 'attached', timeout: 90_000 });
    return { page, context };
  };

  for (const width of [1280, 1700]) {
    const { page, context } = await open('debaser-site', width);
    const key = page.locator(KEY);
    await key.waitFor({ state: 'visible', timeout: 30_000 });
    pass(`the owner sees OPS on the bar at ${width}`);
    await page.waitForTimeout(1500);
    const fits = await page.evaluate((selector) => {
      const box = document.querySelector(selector).getBoundingClientRect();
      const on = document.elementFromPoint(box.x + box.width / 2, box.y + box.height / 2);
      return { inside: box.left >= 0 && box.right <= window.innerWidth, over: document.documentElement.scrollWidth - window.innerWidth, pressable: on !== null && on.closest(selector) !== null };
    }, KEY);
    await page.screenshot({ path: path.join(SHOTS, `ops-key-${width}.png`) });
    console.log(`        ${JSON.stringify(fits)}`);
    assert.ok(fits.inside && fits.over <= 0, `the key is inside the window at ${width}, and nothing scrolls sideways`);
    pass(`it is inside the window at ${width}`);
    await page.evaluate(() => document.querySelector('[data-dock-window="privacy-first-look"]')?.remove());
    await key.click();
    await page.waitForURL('**/admin/ops', { timeout: 60_000 });
    pass(`a press opens /admin/ops at ${width}`);
    await context.close();
  }

  // Long enough for the role to be read: the owner above had his key well within it.
  for (const [who, name] of [['drive-ops-key', 'an ordinary account'], [null, 'a stranger']]) {
    const { page, context } = await open(who, 1280);
    await page.waitForTimeout(6000);
    assert.equal(await page.locator(KEY).count(), 0, `${name} has no OPS key`);
    pass(`${name} has no OPS key`);
    await context.close();
  }
  await browser.close();
  console.log(`ops key: ${passed} passed`);
})().catch((error) => {
  console.error(error);
  process.exit(1);
});
