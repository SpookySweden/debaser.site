/* eslint-disable @typescript-eslint/no-require-imports */
/*
 * Looks once at the one-page profile on the LIVE site, as somebody in the door's sketch (`?try=a`): four pictures, and what the site's
 * database refused. Reads only: no account, nothing typed, nothing sent.
 *   node scripts/live-door-blocks.cjs        Pictures: Temp/shots/live-door-blocks/
 */
const { mkdirSync } = require('node:fs');
const { join } = require('node:path');
const { chromium } = require('playwright-core');
const { findChrome } = require('./browser.cjs');
const SHOTS = join(__dirname, '..', 'Temp', 'shots', 'live-door-blocks');
mkdirSync(SHOTS, { recursive: true });
const ME = { name: 'MARA', dye: 'tangerine', picture: null, words: 'new here', song: null, kept: true };

(async () => {
  const browser = await chromium.launch({ executablePath: findChrome(), headless: true, args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  let bad = 0;
  for (const [name, path, size] of [['sol-phone', '/m/disc/profile/sol', 'phone'], ['own-phone', '/m/disc/you', 'phone'], ['sol-desktop', '/profile/sol', 'desk'], ['own-desktop', '/profile/me', 'desk']]) {
    const context = await browser.newContext(size === 'phone' ? { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true } : { viewport: { width: 1440, height: 900 } });
    await context.addInitScript((me) => {
      if (window.location.hostname !== 'debaser.site') return;
      localStorage.setItem('debaser.tour.v2', 'skipped');
      if (sessionStorage.getItem('debaser.door.try.v2') === null) sessionStorage.setItem('debaser.door.try.v2', JSON.stringify({ which: 'a', me, draft: { step: 'name', name: '', picture: null, song: null } }));
    }, ME);
    const page = await context.newPage();
    const refused = [];
    page.on('response', (answer) => { if (answer.status() === 400) refused.push(new URL(answer.url()).pathname); });
    await page.goto(`https://debaser.site${path}?try=a`, { waitUntil: 'domcontentloaded' });
    await page.waitForSelector('[data-blocks-grid] [data-block-id]', { timeout: 60000 });
    await page.waitForTimeout(6000);
    await page.screenshot({ path: join(SHOTS, `${name}-head.png`) });
    await page.evaluate(() => document.querySelector('.door-blocks').scrollIntoView({ behavior: 'instant' }));
    await page.waitForTimeout(1500);
    await page.screenshot({ path: join(SHOTS, `${name}-blocks.png`) });
    bad += refused.length;
    console.log(`${refused.length === 0 ? 'PASS' : 'FAIL'}  ${name}: nothing was refused by the database  -- ${refused.join(', ')}`);
    await context.close();
  }
  await browser.close();
  process.exit(bad === 0 ? 0 : 1);
})();
