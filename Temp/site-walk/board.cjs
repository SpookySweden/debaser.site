/* A press on THE BOARD the moment the page for a wrong address appears: in a fresh window, and with SEARCH open before the page was loaded again. */
const { chromium } = require('playwright-core');
const { findChrome } = require('../../scripts/browser.cjs');
const args = process.argv.slice(2);
const BASE = (args.includes('--base') ? args[args.indexOf('--base') + 1] : 'http://localhost:3362').replace(/\/$/, '');
require('node:fs').mkdirSync('Temp/shots', { recursive: true });
(async () => {
  const browser = await chromium.launch({ executablePath: findChrome(), headless: true });
  for (const [what, search, wait] of [['warm up', false, 9000], ['at once', false, 0], ['SEARCH was open, then 6 s', true, 6000], ['SEARCH was open, at once', true, 0]]) {
    const context = await browser.newContext({ viewport: { width: 1280, height: 900 } });
    await context.addInitScript(() => localStorage.setItem('debaser.tour.v2', 'skipped'));
    const page = await context.newPage();
    page.on('request', (asked) => /\/forum(\?|$)/.test(asked.url()) && console.log('   ASKED', asked.url().slice(0, 120), asked.resourceType()));
    page.on('requestfailed', (asked) => /\/forum(\?|$)/.test(asked.url()) && console.log('   FAILED', asked.failure()?.errorText));
    page.on('framenavigated', (frame) => frame === page.mainFrame() && console.log('   WENT', frame.url().replace(BASE, '')));
    const wrong = async () => {
      await page.goto(`${BASE}/streams`, { waitUntil: 'domcontentloaded', timeout: 180_000 });
      await page.locator('[data-no-such-page]').waitFor({ timeout: 60_000 });
    };
    await wrong();
    if (search) {
      await page.waitForTimeout(3000);
      await page.locator('[data-no-such-page]').getByRole('button', { name: /SEARCH/ }).click();
      await page.locator('#site-search-box').first().waitFor({ timeout: 15_000 });
      await wrong();
    }
    await page.waitForTimeout(wait);
    console.log('LINK', what, 'search open:', await page.locator('#site-search-box').count());
    await page.locator('[data-no-such-page] a').click({ timeout: 15_000 }).catch((error) => console.log('   CLICK', String(error).slice(0, 400)));
    for (const n of [1, 4, 10, 25]) {
      await page.waitForTimeout(n * 1000);
      console.log('   AT +', n, 's', page.url().replace(BASE, ''), 'still there:', await page.locator('[data-no-such-page]').count().catch(() => 'moving'), 'search open:', await page.locator('#site-search-box').count().catch(() => 'moving'));
    }
    await page.screenshot({ path: `Temp/shots/board-${what.replace(/\W+/g, '-')}.png` });
    await context.close();
  }
  await browser.close();
  process.exit(0);
})().catch((error) => { console.error(error); process.exit(1); });
