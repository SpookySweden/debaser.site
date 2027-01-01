/*
 * LIVE on /admin/ops, looked at in a real browser on a mock server (made-up files): pictures at 1280 and 390 wide, and
 * nothing may scroll sideways at either. A phone is emulated as a phone, so the page's own width setting is what counts.
 *   node Temp/run-mock-drive.cjs scripts/drive-ops-live.cjs   (the server needs SCREENS_DEV_OPEN = '1': it is said here)
 * Pictures go to Temp/shots/ops-live-*.png.
 */
const { mkdirSync } = require('node:fs');
const path = require('node:path');
const { chromium } = require('playwright-core');
const { findChrome } = require('./browser.cjs');

const at = process.argv.indexOf('--base');
const BASE = at === -1 ? 'http://localhost:3000' : process.argv[at + 1];
const SHOTS = path.join(__dirname, '..', 'Temp', 'shots');

const SIZES = [
  { name: '1280', viewport: { width: 1280, height: 900 }, phone: false },
  { name: '390', viewport: { width: 390, height: 760 }, phone: true },
];

(async () => {
  mkdirSync(SHOTS, { recursive: true });
  const browser = await chromium.launch({ executablePath: findChrome() });
  let failed = 0;
  for (const size of SIZES) {
    const context = await browser.newContext({ viewport: size.viewport, isMobile: size.phone, hasTouch: size.phone, deviceScaleFactor: 1 });
    // Signed in (a made-up mock account), as the page is read: no guest strip, nothing to dismiss.
    await context.addInitScript(() => {
      const at = new Date().toISOString();
      localStorage.setItem('debaser.auth.mock.v1', JSON.stringify({ users: [{ id: 'drive-ops-a', email: 'drive-ops-a@debaser.site', displayName: 'DRIVE OPS', createdAt: at, salt: '', secretHash: '', hidden: false }], bannedIds: [], sessionUserId: 'drive-ops-a' }));
      for (const key of ['debaser.tour.v2', 'debaser.lost-account.never.v1']) localStorage.setItem(key, key.includes('tour') ? 'skipped' : '1');
    });
    const page = await context.newPage();
    const errors = [];
    page.on('pageerror', (error) => errors.push(String(error)));
    await page.goto(`${BASE}/admin/ops`, { waitUntil: 'domcontentloaded' });
    await page.waitForSelector('[data-verdict]', { timeout: 60_000 });
    await page.waitForSelector('[data-share]', { timeout: 60_000 });
    await page.waitForSelector('[data-state]', { timeout: 60_000 });
    // One part of the wishes opened, as a reader would.
    await page.locator('[data-area] summary').first().click();
    // A signed-in account's first visit shows the PRIVACY first look over the page: shut it.
    const privacy = page.locator('[data-dock-window="privacy-first-look"]').getByRole('button', { name: /^Close / });
    await page.waitForTimeout(2_000);
    if ((await privacy.count()) > 0) await privacy.first().click().catch(() => undefined);
    // The page scrolls inside its window: the whole of LIVE is taken by making the screen as tall as it.
    const tall = await page.evaluate(() => {
      const pane = document.querySelector('[data-scroll-pane="page"]');
      return pane ? pane.scrollHeight - pane.clientHeight : 0;
    });
    const measure = () =>
      page.evaluate(() => {
        const pane = document.querySelector('[data-scroll-pane="page"]');
        const over = [document.documentElement, pane].filter(Boolean).map((el) => el.scrollWidth - el.clientWidth);
        const wide = [...document.querySelectorAll('section[aria-label="Live"] *')].filter((el) => el.getBoundingClientRect().right > window.innerWidth + 1).length;
        const heading = document.querySelector('[data-verdict]');
        return { inner: window.innerWidth, over: Math.max(...over), wide, verdictPx: parseFloat(getComputedStyle(heading).fontSize), textPx: parseFloat(getComputedStyle(document.querySelector('[data-share] p')).fontSize) };
      });
    const first = await measure();
    await page.evaluate(() => document.querySelector('[data-scroll-pane="page"]')?.scrollTo(0, 0));
    await page.screenshot({ path: path.join(SHOTS, `ops-live-${size.name}-top.png`) });
    await page.setViewportSize({ width: size.viewport.width, height: Math.min(12000, Math.ceil((size.viewport.height + tall) / 0.8) + 300) });
    await page.waitForTimeout(400);
    await page.screenshot({ path: path.join(SHOTS, `ops-live-${size.name}-whole.png`) });
    const seen = await measure();
    console.log(`${size.name}: layout ${seen.inner} wide, sideways overflow ${seen.over}px, ${seen.wide} things past the edge, verdict ${first.verdictPx}px, shares ${first.textPx}px`);
    if (seen.inner !== size.viewport.width || seen.over > 0 || seen.wide > 0) failed += 1;
    if (errors.length > 0) {
      failed += 1;
      console.log(errors.join('\n'));
    }
    await context.close();
  }
  await browser.close();
  console.log(failed === 0 ? 'drive-ops-live: PASS' : `drive-ops-live: FAIL ${failed}`);
  process.exit(failed === 0 ? 0 : 1);
})().catch((error) => {
  console.log(`drive-ops-live: FAIL ${error.stack}`);
  process.exit(1);
});
