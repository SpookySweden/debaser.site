#!/usr/bin/env node
/**
 * THE DEVICE: after PROTECT THIS SYSTEM one stands within, and stays there, however one came to it. A real browser on mock data, nothing live.
 *
 *   node Temp/run-mock-drive.cjs scripts/drive-omega-device-inside.cjs --built [--shots Temp/shots]
 *
 * The page says each second what it holds. Said between the key and the sky's answer, "nothing" made the sky let go of what it had just protected, and one stood outside at another sun (live on 2 January 2027). Here that second is
 * a fiftieth, so it always falls in between. The same with that guard taken out must be red: `node Temp/THE-DEVICE/plant-inside.cjs`, then this.
 *
 * Each way: DETAIL, whether the strip was put there by hand (and the page loaded again), whether the key is pressed with a mouse, and which universe.
 */
const fs = require('node:fs'), path = require('node:path');
const { chromium } = require('playwright-core');
const { findChrome } = require('./browser.cjs');
const opt = (name, or) => (process.argv.includes(name) ? process.argv[process.argv.indexOf(name) + 1] : or);
const BASE = opt('--base', 'http://localhost:3000'), SHOTS = opt('--shots', null), sleep = (ms) => new Promise((done) => setTimeout(done, ms));
setTimeout(() => { console.error('stopped at its 12-minute limit'); process.exit(3); }, 12 * 60_000).unref();
const WAYS = [
  { name: 'as the long drive', detail: 'medium', n: 3950, f: 0.4, strip: false, mouse: false, slow: true },
  { name: 'DETAIL HIGH', detail: 'high', n: 3950, f: 0.4, strip: false, mouse: false },
  { name: 'a mouse', detail: 'medium', n: 3950, f: 0.4, strip: false, mouse: true },
  { name: 'the strip moved, loaded again', detail: 'medium', n: 4131, f: 0.9, strip: true, mouse: false },
  { name: 'all three', detail: 'high', n: 4131, f: 0.9, strip: true, mouse: true },
];
(async () => {
  const browser = await chromium.launch({ executablePath: findChrome(), args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--hide-scrollbars'] });
  let red = 0;
  for (const [i, way] of WAYS.entries()) {
    const context = await browser.newContext({ viewport: { width: 1600, height: 900 }, deviceScaleFactor: 1 });
    const by = Date.UTC(2026, 11, 5) + (way.n + way.f) * 600_000 - Date.now(), late = `;{ const real = Date.now.bind(Date); Date.now = () => real() + ${by}; }\n`;
    await context.addInitScript(`${late}localStorage.setItem('debaser.site.backdrop.v3', 'cyclical'); localStorage.setItem('debaser.site.backdrop.cyclical.v1', JSON.stringify({ _d: 4, minutes: 10, detail: '${way.detail}', cell: 4, colours: 'true' }));`);
    await context.route(/\/_next\/.*\.js(\?|$)/, async (route) => { const answer = await route.fetch(); await route.fulfill({ response: answer, body: `;if (typeof document === 'undefined' && !self.__late) { self.__late = true; ${late} }\n${await answer.text()}` }); });
    await context.route(/supabase\.co|api\.debaser\.site/, (route) => route.abort());
    if (!way.slow) await context.addInitScript('{ const each = window.setInterval.bind(window); window.setInterval = (act, ms, ...more) => each(act, ms === 1000 ? 20 : ms, ...more); }');
    const page = await context.newPage();
    const open = async () => { await page.goto(`${BASE}/forum?device=1`, { waitUntil: 'load', timeout: 120_000 }); await page.waitForSelector('[data-device-shelf]', { timeout: 60_000 }); await sleep(6000); };
    const press = (key) => (way.mouse ? page.locator(`[data-sandbox-key="${key}"]`).click({ timeout: 20_000 }) : page.evaluate((name) => document.querySelector(`[data-sandbox-key="${name}"]`).click(), key));
    const read = () => page.evaluate(() => { const shelf = document.querySelector('[data-device-shelf]'); return { state: shelf?.dataset.deviceState, where: Number(shelf?.dataset.deviceWhere), word: document.querySelector('[data-device-word]')?.textContent ?? '', heart: document.body.innerText.match(/([\d,.]+) LY TO THE HEART/)?.[1] ?? null }; });
    try {
      await open();
      if (way.strip) {
        const box = await page.locator('[data-sandbox-phase]', { hasText: 'FRICTION' }).first().boundingBox();
        await page.mouse.click(box.x + box.width * 0.35, box.y + box.height / 2);
        await sleep(4000);
        await open();
      }
      await press('device-find'); await sleep(8000);
      const found = await read(), from = Date.now(), seen = [];
      await press('device-seal');
      while (Date.now() - from < 12_000) { const now = await read(), said = `${now.state}/${now.where}/${now.heart}`; if (seen.length === 0 || seen[seen.length - 1].said !== said) seen.push({ ms: Date.now() - from, said }); await sleep(200); }
      const now = await read(), good = now.state === 'sealed' && now.where === 1 && found.heart !== null && seen.every((one) => one.said.endsWith(`/${found.heart}`));
      if (!good) red += 1;
      console.log(`${good ? 'ok ' : 'RED'} ${way.name}: found at ${found.heart} ly; ${seen.map((one) => `${one.ms} ms ${one.said}`).join(', ')} ${now.word}`);
      if (SHOTS !== null) { fs.mkdirSync(SHOTS, { recursive: true }); await page.screenshot({ path: path.join(SHOTS, `inside-${i}.png`) }); }
    } catch (error) { red += 1; console.log(`RED ${way.name}: ${String(error.message).split('\n')[0]}`); }
    await context.close();
  }
  await browser.close();
  console.log(red === 0 ? 'GREEN' : `${red} RED`);
  process.exit(red === 0 ? 0 : 1);
})().catch((error) => { console.error(error); process.exit(1); });
