/*
 * A MEDIA card says what became of a press on its picture, in a real browser on the mock site (media-card/card-sections.tsx `CardThumb`):
 * … FINDING while the sound is asked for, NO PLAYABLE FILE when its platform does not answer, and nothing once it plays.
 *   node Temp/run-mock-drive.cjs scripts/drive-card-says.cjs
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
    for (const silent of [true, false]) {
      const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
      await context.addInitScript(() => localStorage.setItem('debaser.tour.v2', 'skipped'));
      const page = await context.newPage();
      const problems = [];
      page.on('pageerror', (error) => problems.push(String(error).slice(0, 200)));
      await page.route(/\/api\/web\/audio\/podcast\/[^/]+$/, async (route) => {
        await new Promise((resolve) => setTimeout(resolve, 2500));
        if (silent) await route.fulfill({ status: 502, contentType: 'application/json', body: '{"error":"The platform did not answer."}' });
        else await route.fulfill({ status: 200, contentType: 'application/json', body: '{"title":"An episode","creator":"Somebody","files":[{"title":"","seconds":60}]}' });
      });
      await page.goto(`${BASE}/media`, { waitUntil: 'domcontentloaded', timeout: 180_000 });
      const card = page.locator('li[data-view]', { hasText: 'podcast episode' }).first();
      await card.waitFor({ timeout: 120_000 });
      await page.waitForTimeout(1500);
      const said = card.locator('[data-sound-said]');
      assert.equal(await said.count(), 0, 'it says nothing before a press');
      await card.locator('button[data-thumb-play]').click();
      await page.waitForTimeout(800);
      const first = (await said.count()) === 0 ? '' : await said.innerText();
      assert.equal(first, '… FINDING', 'while it is asked for');
      await page.waitForTimeout(3500);
      const then = (await said.count()) === 0 ? '' : await said.innerText();
      if (silent) {
        assert.equal(then, 'NO PLAYABLE FILE', 'when nobody answers');
        ok(true, 'a silent platform: … FINDING, then NO PLAYABLE FILE, on the picture');
        await card.screenshot({ path: path.join(SHOTS, 'card-says-silent.png') });
      } else {
        assert.equal(then, '', 'once it has its sound');
        ok(/An episode|podcast/i.test(await page.locator('[data-foot-strip], [data-tour="music"]').first().innerText()), 'an answering platform: … FINDING, then nothing, and the bar has it');
      }
      ok(problems.length === 0, `no page error (${problems.join(' | ')})`);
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
