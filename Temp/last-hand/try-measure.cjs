// Opens measure.html as a double-click does (file://, no server) and prints what it says. `node Temp/last-hand/try-measure.cjs [--quick]`
const path = require('node:path');
const { chromium } = require('playwright-core');
const { findChrome } = require('../../scripts/browser.cjs');
(async () => {
  const browser = await chromium.launch({ executablePath: findChrome(), args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  try {
    const page = await browser.newPage({ viewport: { width: 1280, height: 1000 } });
    page.on('pageerror', (e) => console.log('ERROR', e.message));
    await page.goto(`file://${path.join(__dirname, 'measure.html')}${process.argv.includes('--quick') ? '#quick' : ''}`);
    await page.waitForFunction(() => window.done, null, { timeout: 90_000 });
    console.log(await page.evaluate(() => window.done.failed ?? window.done.text));
    if (process.env.SHOT) await page.screenshot({ path: process.env.SHOT, fullPage: true });
  } finally {
    await browser.close();
  }
})();
