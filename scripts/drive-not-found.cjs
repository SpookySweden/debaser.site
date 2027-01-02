/*
 * A wrong address (app/not-found.tsx), in a real browser on the mock site: the site's own window says so, with the address, a way to the
 * board and to SEARCH; the answer stays 404; the same at 390 wide with no sideways scroll; a right address is untouched.
 *   node Temp/run-mock-drive.cjs scripts/drive-not-found.cjs
 */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require('playwright-core');
const { findChrome } = require('./browser.cjs');

const args = process.argv.slice(2);
const BASE = (args.includes('--base') ? args[args.indexOf('--base') + 1] : 'http://localhost:3362').replace(/\/$/, '');
const SHOTS = path.join(__dirname, '..', 'Temp', 'shots');
const ok = (value, what) => {
  assert.ok(value, what);
  console.log(`  ok  ${what}`);
};

(async () => {
  fs.mkdirSync(SHOTS, { recursive: true });
  const browser = await chromium.launch({ executablePath: findChrome(), headless: true });
  try {
    for (const [name, size] of [['desktop', { width: 1280, height: 900 }], ['narrow', { width: 390, height: 844 }]]) {
      const context = await browser.newContext({ viewport: size });
      await context.addInitScript(() => localStorage.setItem('debaser.tour.v2', 'skipped'));
      const page = await context.newPage();
      const problems = [];
      page.on('pageerror', (error) => problems.push(String(error).slice(0, 200)));
      // The server's page and the browser's must be the same one, or it is built anew under the pointer.
      page.on('console', (message) => message.type() === 'error' && /hydrat|did not match|didn't match|#418/i.test(message.text()) && problems.push(message.text().slice(0, 200)));
      const answer = await page.goto(`${BASE}/streams`, { waitUntil: 'domcontentloaded', timeout: 180_000 });
      const said = page.locator('[data-no-such-page]');
      await said.waitFor({ timeout: 60_000 });
      // The address comes once the page is alive.
      await said.getByText('/streams', { exact: true }).waitFor({ timeout: 30_000 });
      ok(answer.status() === 404 && /NOTHING IS AT THIS ADDRESS\.\s+\/streams/.test(await said.innerText()), `${name}: it says so, with the address; still a 404`);
      await page.waitForTimeout(1500);
      ok(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1), `${name}: no sideways scroll`);
      await page.screenshot({ path: path.join(SHOTS, `not-found-${name}.png`) });
      if (name === 'desktop') {
        await said.getByRole('button', { name: /SEARCH/ }).click();
        await page.locator('#site-search-box').first().waitFor({ timeout: 15_000 });
        ok(true, 'SEARCH opens');
        await page.goto(`${BASE}/streams`, { waitUntil: 'domcontentloaded' });
        // A press in the first instant, before the page is alive, is lost (so on any page): a person's pause first.
        await said.waitFor({ timeout: 60_000 });
        await page.waitForTimeout(4000);
        await said.getByRole('link', { name: /THE BOARD/ }).click();
        await page.waitForURL(/\/forum$/, { timeout: 120_000, waitUntil: 'commit' });
        await said.waitFor({ state: 'detached', timeout: 60_000 });
        ok(/FORUM BOARD/.test(await page.locator('main').last().innerText()), 'THE BOARD goes there');
      }
      ok(problems.length === 0, `${name}: no page error (${problems.join(' | ')})`);
      await context.close();
    }
  } finally {
    await browser.close();
  }
  process.exit(0);
})().catch((error) => {
  console.error(error);
  process.exit(1);
});
