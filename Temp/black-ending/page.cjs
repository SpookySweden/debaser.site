/*
 * THE BLACK ENDING on the BUILT site, in a real browser: the page's and the sky's clocks put to moments round 51:00 to 58:50 of cycle 460, and a picture of each. Nothing of the site is patched.
 *   (a mock build, its server started) node Temp/black-ending/page.cjs http://localhost:3123 out-folder
 */
'use strict';
const path = require('node:path');
const fs = require('node:fs');
const { chromium } = require('playwright');
const [BASE, OUT] = process.argv.slice(2);
const [EPOCH, HOUR, N] = [Date.UTC(2026, 11, 5), 3_600_000, 460];
const at = (m) => EPOCH + (N + m / 60) * HOUR;
const hold = (t) => { globalThis.__held = t; const real = globalThis.__real ??= Date.now.bind(Date); Date.now = () => globalThis.__held ?? real(); };

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--hide-scrollbars'] });
  const context = await browser.newContext({ viewport: { width: 1920, height: 1080 } });
  await context.addInitScript(hold, at(50.2));
  await context.addInitScript(() => {
    localStorage.setItem('debaser.site.backdrop.v3', 'cyclical');
    localStorage.setItem('debaser.site.backdrop.cyclical.v1', JSON.stringify({ _d: 4, minutes: 60, detail: 'high', cell: 4, colours: 'true' }));
    const Real = window.Worker;
    window.Worker = class extends Real {
      constructor(...args) {
        super(...args);
        this.addEventListener('message', ({ data }) => { if (data?.type === 'drawn') window.__drawn = (window.__drawn ?? 0) + 1; if (data?.type === 'failed') console.error(`THE SKY FAILED: ${data.message}`); });
        // Nothing is told to the sky before its clock has been set.
        const kept = [];
        this.postMessage = (m, ...rest) => (window.__clockSet === true ? Real.prototype.postMessage.call(this, m, ...rest) : void kept.push([m, ...rest]));
        const go = setInterval(() => { if (window.__clockSet === true) { clearInterval(go); for (const each of kept.splice(0)) Real.prototype.postMessage.call(this, ...each); } }, 10);
        setTimeout(() => { window.__clockSet = true; }, 15_000);
      }
    };
  });
  await context.route((url) => url.hostname !== 'localhost', (route) => route.abort());
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('console', (m) => /SKY FAILED/.test(m.text()) && errors.push(m.text()));
  page.on('worker', (w) => w.evaluate(hold, at(50.2)).catch(() => {}).then(() => page.evaluate(() => { window.__clockSet = true; })).catch(() => {}));
  await page.goto(`${BASE}/forum`, { waitUntil: 'load' });
  await page.waitForSelector('.backdrop-canvas');
  await page.waitForFunction(() => window.__drawn > 20, null, { timeout: 60_000 });
  await page.evaluate(() => document.documentElement.setAttribute('data-site-hidden', 'on'));
  await page.addStyleTag({ content: '.bars-foot, .dock { visibility: hidden !important }' });
  await page.mouse.move(960, 540);
  const put = async (m) => {
    await Promise.all([page.evaluate(hold, at(m)), ...page.workers().map((w) => w.evaluate(hold, at(m)).catch(() => {}))]);
    const was = await page.evaluate(() => window.__drawn);
    await page.waitForFunction((n) => window.__drawn >= n + 4, was, { timeout: 20_000 });
  };
  for (const m of [50.2, 50.8, 50.99, 51.01, 53, 56, 58, 58.35, 58.55, 58.8]) {
    await put(m);
    await page.waitForTimeout(1300); // (the corner's clock ticks once a second)
    const file = path.join(OUT, `page-${String(m).replace('.', '_')}.png`);
    await page.screenshot({ path: file });
    const corner = await page.evaluate(() => ['title', 'clock', 'line'].map((n) => document.querySelector(`[data-cyclical-${n}]`)?.textContent ?? '').join(' | '));
    // How many of the sky's own cells differ from the commonest colour, away from the corner's words.
    const cells = await page.evaluate(async (data) => {
      const image = await createImageBitmap(await (await fetch(`data:image/png;base64,${data}`)).blob());
      const c = new OffscreenCanvas(image.width, image.height).getContext('2d');
      c.drawImage(image, 0, 0);
      const { data: d } = c.getImageData(0, 0, image.width, image.height);
      const seen = new Map();
      for (let y = 2; y < 880; y += 4) for (let x = 2; x < 1920; x += 4) { const k = (y * image.width + x) * 4; const v = (d[k] << 16) | (d[k + 1] << 8) | d[k + 2]; seen.set(v, (seen.get(v) ?? 0) + 1); }
      const all = [...seen.values()];
      return all.reduce((a, b) => a + b, 0) - Math.max(...all);
    }, (await page.screenshot()).toString('base64'));
    console.log(m, 'cells lit:', cells, '|', corner);
  }
  console.log(errors.length === 0 ? 'no errors' : errors);
  await browser.close();
})().catch((e) => { console.error(e); process.exit(1); });
