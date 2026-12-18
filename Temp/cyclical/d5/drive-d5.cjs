// D5's browser look (mock data only): OMEGA's DETAIL key, pressed as a visitor's stored copy says.
//   node Temp/run-mock-drive.cjs Temp/cyclical/d5/drive-d5.cjs
// 1. a fresh visitor: AUTO; 2. a copy of ONE LOOK's days (`_d: 2`) that moved a setting: HIGH; 3. one that moved nothing: AUTO;
// 4. one written since (`_d: 3`) holding a setting and no DETAIL: AUTO.
const path = require('path');
const { chromium } = require('playwright-core');
const { findChrome } = require(path.join(__dirname, '..', '..', '..', 'scripts', 'browser.cjs'));
const BASE = process.argv[process.argv.indexOf('--base') + 1];
if (!BASE || BASE.startsWith('--')) throw new Error('--base <a local mock dev server> (Temp/run-mock-drive.cjs gives it)');
if (!/^http:\/\/localhost:\d+$/.test(BASE)) throw new Error('local only');
const sleep = (ms) => new Promise((done) => setTimeout(done, ms));
const CASES = [
  { name: 'a fresh visitor', held: null, want: 'auto' },
  { name: 'a copy of ONE LOOK\'s days with STARS moved (_d 2)', held: { _d: 2, stars: 120 }, want: 'high' },
  { name: 'a copy of ONE LOOK\'s days with nothing moved', held: {}, want: 'auto' },
  { name: 'a copy written since D5 with STARS moved (_d 3)', held: { _d: 3, stars: 120 }, want: 'auto' },
];
(async () => {
  const browser = await chromium.launch({ executablePath: findChrome(), headless: true, args: ['--use-angle=swiftshader', '--no-first-run'] });
  let bad = 0;
  let live = 0;
  try {
    for (const c of CASES) {
      const context = await browser.newContext({ viewport: { width: 1366, height: 768 } });
      await context.route(/supabase\.(co|in)\/|api\.debaser\.site/, (route) => {
        live += 1;
        return route.abort();
      });
      await context.addInitScript((held) => {
        if (sessionStorage.getItem('d5.seeded') !== null) return;
        sessionStorage.setItem('d5.seeded', '1');
        localStorage.setItem('debaser.site.backdrop.v3', 'cyclical');
        if (held !== null) localStorage.setItem('debaser.site.backdrop.cyclical.v1', held);
      }, c.held === null ? null : JSON.stringify(c.held));
      const page = await context.newPage();
      const errors = [];
      page.on('pageerror', (error) => errors.push(error.message.slice(0, 160)));
      await page.goto(`${BASE}/forum`, { waitUntil: 'domcontentloaded' });
      await page.locator('[data-backdrop-key]').first().waitFor({ state: 'attached', timeout: 180000 });
      await sleep(1200);
      await page.evaluate(() => document.querySelector('[data-backdrop-key]').click());
      await page.locator('[data-dock-window="aquarium"]').waitFor({ timeout: 20000 });
      await sleep(600);
      const pressed = await page.evaluate(() =>
        [...document.querySelectorAll('[data-dock-window="aquarium"] button[data-backdrop-knob^="detail-"]')]
          .filter((b) => b.getAttribute('aria-pressed') === 'true')
          .map((b) => b.dataset.backdropKnob.slice('detail-'.length)),
      );
      const ok = pressed.length === 1 && pressed[0] === c.want && errors.length === 0;
      if (!ok) bad += 1;
      console.log(`  ${ok ? 'ok ' : 'BAD'} ${c.name}: DETAIL ${pressed.join(',') || '(no key pressed)'} (want ${c.want.toUpperCase()})${errors.length ? ' errors: ' + errors.join(' | ') : ''}`);
      await context.close();
    }
  } finally {
    await browser.close();
  }
  console.log(`  requests to the live database: ${live}`);
  if (bad > 0 || live > 0) {
    console.log(`drive-d5: ${bad} BAD`);
    process.exit(1);
  }
  console.log('drive-d5: ok');
})();
