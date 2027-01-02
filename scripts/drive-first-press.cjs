/*
 * Nobody signed in, a page just loaded: a link pressed in the first second goes where it says (app/lib/ui/guest-room.ts). Until 2027-01-02
 * the guest strip came about a second in and pushed the whole window down, out from under the pointer. In a real browser on the built mock
 * site, with the processor as it is and four times slower: where the bar's link stands from half a second on, and the presses themselves.
 *   node Temp/run-mock-drive.cjs scripts/drive-first-press.cjs --built
 */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require('playwright-core');
const { findChrome } = require('./browser.cjs');

const args = process.argv.slice(2);
const BASE = (args.includes('--base') ? args[args.indexOf('--base') + 1] : 'http://localhost:3362').replace(/\/$/, '');
const SHOTS = path.join(__dirname, '..', 'Temp', 'shots');
let bad = 0;
const check = (good, what) => {
  console.log(`  ${good ? 'ok  ' : 'FAIL'} ${what}`);
  if (!good) bad += 1;
};

/** Every place the bar's MEDIA (or, on MEDIA, DOCS) link stood, with when. */
function watch() {
  window.__stood = [];
  const look = () => {
    const link = [...document.querySelectorAll('a')].find((one) => /^\s*DOCS\s*$/.test(one.textContent ?? '') && one.getClientRects().length > 0);
    if (link !== undefined) {
      const y = Math.round(link.getBoundingClientRect().y);
      if (window.__stood.at(-1)?.y !== y) window.__stood.push({ at: Math.round(performance.now()), y });
    }
    requestAnimationFrame(look);
  };
  requestAnimationFrame(look);
}

(async () => {
  fs.mkdirSync(SHOTS, { recursive: true });
  const browser = await chromium.launch({ executablePath: findChrome(), headless: true });
  const open = async (slow) => {
    const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    await context.addInitScript(() => localStorage.setItem('debaser.tour.v2', 'skipped'));
    await context.addInitScript(watch);
    const page = await context.newPage();
    await (await context.newCDPSession(page)).send('Emulation.setCPUThrottlingRate', { rate: slow });
    return page;
  };
  try {
    for (const slow of [1, 4]) {
      for (const from of ['/forum', '/media']) {
        const page = await open(slow);
        await page.goto(`${BASE}${from}`, { waitUntil: 'commit' });
        await page.locator('[data-top-bar]').waitFor({ timeout: 60_000 });
        const before = await page.screenshot().catch(() => null);
        if (before !== null) fs.writeFileSync(path.join(SHOTS, `first-press-${slow}-${from.slice(1)}.png`), before);
        await page.waitForTimeout(1500);
        const stood = await page.evaluate(() => window.__stood);
        const moves = stood.slice(1).map((one, n) => ({ by: one.y - stood[n].y, at: one.at }));
        check(moves.every((one) => Math.abs(one.by) < 40), `x${slow} ${from}: the strip comes and the window stays (${JSON.stringify(stood)})`);
        await page.context().close();

        for (const wait of [0, 400, 1000]) {
          const pressed = await open(slow);
          await pressed.goto(`${BASE}${from}`, { waitUntil: 'commit' });
          const link = pressed.locator('a:visible').filter({ hasText: /^\s*DOCS\s*$/ }).first();
          await link.waitFor({ state: 'visible', timeout: 60_000 });
          await pressed.waitForTimeout(wait);
          const box = await link.boundingBox();
          await pressed.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
          const there = await pressed.waitForURL(/\/docs$/, { timeout: 30_000, waitUntil: 'commit' }).then(() => true, () => false);
          check(there, `x${slow} ${from}: DOCS pressed ${wait} ms after it shows opens DOCS`);
          await pressed.context().close();
        }
      }
    }
  } finally {
    await browser.close();
  }
  assert.equal(bad, 0, `${bad} failed`);
  process.exit(0);
})().catch((error) => {
  console.error(error);
  process.exit(1);
});
