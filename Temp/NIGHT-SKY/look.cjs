/*
 * NIGHT SKY in a real browser, as Luke has it (SIGNAL, 2400 x 1290 at 0.8, CYCLE 10, DETAIL HIGH): a galaxy on the map clicked, then
 * the wheel, in to a star, a world, its ground, and out again. A picture at each stop; any error on the page or in the worker is BAD.
 *   node Temp/run-mock-drive.cjs Temp/NIGHT-SKY/look.cjs --built       (GitHub's Windows computers; pictures: --keep Temp/shots)
 */
const fs = require('node:fs'), path = require('node:path');
const { chromium } = require('playwright-core');
const { findChrome } = require('../../scripts/browser.cjs');
const at = process.argv.indexOf('--base'); const BASE = process.argv[at + 1]; const OUT = path.join(__dirname, '..', 'shots'); fs.mkdirSync(OUT, { recursive: true });
const sleep = (ms) => new Promise((done) => setTimeout(done, ms)); let bad = 0; const say = (ok, what) => { if (!ok) bad += 1; console.log(`  ${ok ? 'ok  ' : 'BAD '} ${what}`); };
setTimeout(() => { console.log('look: stopped at its 9 minutes'); process.exit(3); }, 9 * 60_000).unref();
(async () => {
  const browser = await chromium.launch({ executablePath: findChrome(), args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const [W, H] = [2400, 1290]; const context = await browser.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: 0.8 });
  await context.addInitScript(() => { localStorage.setItem('debaser.site.backdrop.v3', 'cyclical'); localStorage.setItem('debaser.site.backdrop.cyclical.v1', JSON.stringify({ detail: 'high', minutes: 10 })); try { localStorage.setItem('debaser.site.theme.v3', 'signal'); } catch {} });
  await context.route(/supabase\.co|api\.debaser\.site/, (route) => route.abort());
  const page = await context.newPage(); const errors = []; page.on('pageerror', (e) => errors.push(String(e))); page.on('worker', (w) => w.on('console', (m) => { if (m.type() === 'error') errors.push('worker: ' + m.text()); }));
  const words = () => page.evaluate(() => ['title', 'galaxy', 'where'].map((n) => document.querySelector(`[data-cyclical-${n}]`)?.textContent).filter(Boolean).join(' | '));
  const stop = async () => (await words()).split(' | ')[0].split(' · ').pop();
  let n = 0; const shot = async (name) => { n += 1; await page.screenshot({ path: path.join(OUT, `${n}-${name}.png`) }); console.log(`       ${n}-${name}: ${(await words()).slice(0, 200)}`); };
  await page.goto(`${BASE}/forum`, { waitUntil: 'load', timeout: 180000 }); await page.waitForSelector('.backdrop-canvas', { timeout: 60000 });
  await page.waitForFunction(() => document.documentElement.getAttribute('data-gate') !== 'up', null, { timeout: 60000 }).catch(() => {});
  await page.locator('[data-hide-window-key]').first().click({ timeout: 15000 }).catch(() => {}); await sleep(3000); await shot('map');
  console.log('       theme', await page.evaluate(() => document.documentElement.getAttribute('data-theme')));
  for (const [x, y] of [[0.5, 0.5], [0.4, 0.45], [0.6, 0.4], [0.35, 0.6], [0.62, 0.62], [0.45, 0.3]]) { if ((await stop()) !== 'COSMOS') break; await page.mouse.move(W * x, H * y); await sleep(500); await page.mouse.click(W * x, H * y); await sleep(3500); await page.mouse.move(W / 2, H / 2); await sleep(400); await page.mouse.click(W / 2, H / 2); for (let k = 0; k < 24 && (await stop()) === 'COSMOS'; k += 1) await sleep(500); for (let k = 0; k < 14 && (await stop()) === 'COSMOS'; k += 1) { await page.mouse.wheel(0, -100); await sleep(500); } }
  say((await stop()) !== 'COSMOS', `into a galaxy: ${await words()}`); await sleep(2500); await shot('galaxy');
  await page.mouse.move(W / 2, H / 2); const seen = new Set(); let last = await stop();
  for (let k = 0; k < 130; k += 1) { await page.mouse.wheel(0, -100); await sleep(220); const now = await stop(); if (now !== last || k % 18 === 17) { await sleep(1800); await shot(`in-${k + 1}-${now.toLowerCase().replace(/[^a-z]+/g, '-')}`); seen.add(now); last = now; } }
  await sleep(2500); await shot('deepest'); say(seen.size >= 2, `the stops on the way in: ${[...seen].join(', ')}`);
  for (let k = 0; k < 60; k += 1) { await page.mouse.wheel(0, 100); await sleep(150); } await sleep(2500); await shot('out-again');
  say(errors.length === 0, `no error on the page or in its worker${errors.length ? ': ' + errors.slice(0, 3).join(' / ') : ''}`);
  await browser.close(); console.log(`look: ${bad} BAD`); process.exit(bad ? 1 : 0);
})().catch((e) => { console.log('  BAD  ' + String(e).slice(0, 400)); process.exit(1); });
