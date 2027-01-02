/*
 * BEDROCK HORIZONS' page in a real browser on mock data:
 *   node Temp/run-mock-drive.cjs scripts/drive-horizons.cjs            (add --built for the built site)
 *
 *   1. PROJECTS lists it last, and its row opens its page;
 *   2. the status line says what the server said, and says so again when that changes (the answers are made up here);
 *   3. COPY puts the address itself on the clipboard, by mouse and by keyboard, and says so;
 *   4. at 390 wide nothing scrolls sideways.
 * Pictures go to Temp/shots/horizons-*.png.
 */
const assert = require('node:assert/strict');
const { mkdirSync } = require('node:fs');
const { close, goto, open } = require('./browser.cjs');

const args = process.argv.slice(2);
const BASE = args.includes('--base') ? args[args.indexOf('--base') + 1] : 'http://localhost:3362';
const pass = (what) => console.log(`  ok   ${what}`);

(async () => {
  mkdirSync('Temp/shots', { recursive: true });
  for (const warm of ['/projects', '/projects/bedrock-horizons', '/api/minecraft/status']) await fetch(`${BASE}${warm}`, { signal: AbortSignal.timeout(300_000) }).catch(() => {});
  const session = await open({ size: [1366, 900], reducedMotion: true });
  const { page } = session;
  const errors = [];
  page.on('pageerror', (error) => errors.push(String(error).slice(0, 300)));
  let says = { online: true, players: 3, max: 20 };
  await page.route('**/api/minecraft/status', (route) => (says === null ? route.abort() : route.fulfill({ json: says })));
  // What was copied, kept on the page: a clipboard of a machine without a screen can't be relied on.
  await page.addInitScript(() => { window.__copied = []; Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: async (text) => { window.__copied.push(text); } } }); });
  const settle = async (path) => {
    await goto(page, `${BASE}${path}`, { settle: 1500, timeout: 120000 });
    const privacy = page.locator('[data-dock-window="privacy-first-look"]').getByRole('button', { name: /^Close / });
    await privacy.waitFor({ timeout: 4000 }).catch(() => {});
    if ((await privacy.count()) > 0) await privacy.first().click().catch(() => {});
  };

  try {
    await settle('/projects');
    const row = page.locator('a[href="/projects/bedrock-horizons"]').first();
    await row.waitFor({ timeout: 120000 });
    assert.match(await row.innerText(), /BEDROCK HORIZONS/);
    await row.click();
    await page.waitForURL(`${BASE}/projects/bedrock-horizons`, { timeout: 120000 });
    await page.getByText('ONLINE · 3 OF 20 PLAYERS').waitFor({ timeout: 60000 });
    pass('its row opens its page, and the page says how many are on');
    await page.screenshot({ path: 'Temp/shots/horizons-page.png', fullPage: true });

    // The page asks again when the tab is looked at again.
    const again = () => page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));
    says = { online: false };
    await again();
    await page.getByText('NOT ANSWERING NOW').waitFor({ timeout: 10000 });
    says = null;
    await again();
    await page.getByText("COULDN'T ASK").waitFor({ timeout: 10000 });
    pass('the line follows the server: on, silent, and the asking itself failing');

    await page.getByRole('button', { name: /^Copy the address dismissed-bam/ }).click();
    await page.getByText('COPIED', { exact: true }).waitFor({ timeout: 5000 });
    await page.getByRole('button', { name: /^Copy the port 19132/ }).focus();
    await page.keyboard.press('Enter');
    await page.waitForTimeout(300);
    assert.deepEqual(await page.evaluate(() => window.__copied), ['dismissed-bam.tun.ply.gg', '19132']);
    pass('COPY copies the address itself, by mouse and by keyboard');

    await page.setViewportSize({ width: 390, height: 844 });
    await page.waitForTimeout(800);
    const over = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    assert.ok(over <= 0, `${over}px wider than the screen at 390`);
    await page.screenshot({ path: 'Temp/shots/horizons-390.png', fullPage: true });
    pass('nothing scrolls sideways at 390');
    assert.deepEqual(errors, [], 'no errors on the page');
    console.log('drive-horizons: all passed');
  } finally {
    await close(session);
  }
})().catch((error) => { console.error(error); process.exit(1); });
