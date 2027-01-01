/*
 * THE APPROACH's page (/omega/approach) in a real browser on a LOCAL mock server. The woven cloth must lie in a folder of OMEGA_CLOTH_DIR (90-1).
 *   node Temp/run-mock-drive.cjs scripts/drive-omega-approach.cjs [--built] [--by compute|card|kernel|own] [--only open,hand,...]
 *   open   a first visit with nothing kept: the words in the corner change, the picture comes and is no black sheet, nothing red in the console
 *   rest   the moving background rests while it is open, its own choice isn't written over, and comes back on the way out, when the page's workers are gone
 *   hand   the wheel goes in, the same way out again ends on the first picture; a drag and the arrow keys go round
 *   size   a larger window is filled; nothing scrolls sideways, at 390 wide either
 *   larger a card that doesn't hold an even thirty in a large window: larger dots, once, the window still filled; the next visit begins with them;
 *          kept in the browser only when they came under the hand; a small window keeps its fine ones
 *   slow   over a slow line (8 Mbit, 80 ms) the web stands there early and coarse, and becomes the whole picture
 *   lost   the cloth doesn't answer: it says so, in words
 *   door   the address gives the cloth's own files to this site only
 * Pictures of the page: Temp/shots/approach-*.png.
 */
'use strict';
const assert = require('node:assert/strict');
const { mkdirSync, writeFileSync } = require('node:fs');
const path = require('node:path');
const { chromium } = require('playwright-core');
const { findChrome } = require('./browser.cjs');

const args = process.argv.slice(2);
const opt = (name, or) => (args.includes(name) ? args[args.indexOf(name) + 1] : or);
const BASE = opt('--base', 'http://localhost:3362').replace(/\/$/, '');
if (!/^http:\/\/(localhost|127\.0\.0\.1):\d+$/.test(BASE)) throw new Error('Local servers only.');
const BY = opt('--by', 'own');
const ONLY = opt('--only', 'open,rest,hand,size,larger,slow,lost,door').split(',');
const OUT = path.join(__dirname, '../Temp/shots');
mkdirSync(OUT, { recursive: true });
const ADDRESS = `${BASE}/omega/approach${BY === 'own' ? '' : `?by=${BY}`}`;
const sleep = (ms) => new Promise((done) => setTimeout(done, ms));

/** The canvas as the visitor sees it: one number in three a screen dot, read in the page from a screenshot. */
async function seen(page, name) {
  const png = await page.screenshot();
  if (name) writeFileSync(path.join(OUT, `approach-${BY}-${name}.png`), png);
  return page.evaluate(async (text) => {
    const bytes = Uint8Array.from(atob(text), (c) => c.charCodeAt(0));
    const picture = await createImageBitmap(new Blob([bytes], { type: 'image/png' }));
    const c = new OffscreenCanvas(picture.width, picture.height);
    const g = c.getContext('2d');
    g.drawImage(picture, 0, 0);
    const d = g.getImageData(0, 0, c.width, c.height - 48).data;
    const out = [];
    for (let y = 1; y < c.height - 48; y += 3) for (let x = 1; x < c.width; x += 3) { const o = (y * c.width + x) * 4; out.push(d[o] + d[o + 1] + d[o + 2]); }
    return out;
  }, png.toString('base64'));
}
const off = (a, b) => { assert.equal(a.length, b.length, 'two pictures of one size'); let n = 0; a.forEach((v, i) => { if (Math.abs(v - b[i]) > 48) n += 1; }); return (100 * n) / a.length; };
const lit = (a) => (100 * a.filter((v) => v > 90).length) / a.length;
/** When nothing moves any more. */
async function still(page, name, most = 120000) {
  const t0 = Date.now();
  let was = await seen(page);
  for (;;) {
    await sleep(1500);
    const now = await seen(page);
    if (off(was, now) === 0) return seen(page, name);
    if (Date.now() - t0 > most) throw new Error(`${name}: it never came to rest (${off(was, now).toFixed(2)} cells in 100 still change)`);
    was = now;
  }
}
const said = (page) => page.locator('[data-said]').getAttribute('data-said');
async function opened(page) { await page.waitForFunction(() => ['open', 'floor', 'failed'].includes(document.querySelector('[data-said]')?.getAttribute('data-said') ?? ''), null, { timeout: 90000 }); return said(page); }
const workers = (page) => page.workers().length;

(async () => {
  const browser = await chromium.launch({ executablePath: findChrome(), headless: true, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--no-sandbox', ...(BY === 'compute' ? ['--enable-unsafe-webgpu', '--use-webgpu-adapter=swiftshader', '--enable-features=Vulkan'] : [])] });
  const red = [];
  const visit = async (size = { width: 1152, height: 648 }, before) => {
    const context = await browser.newContext({ viewport: size });
    const page = await context.newPage();
    page.words = [];
    page.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') page.words.push(`${m.type()}: ${m.text().slice(0, 300)}`); });
    page.on('pageerror', (e) => page.words.push(`page error: ${String(e).slice(0, 300)}`));
    if (before) await before(page);
    page.began = Date.now();
    await page.goto(ADDRESS, { waitUntil: 'domcontentloaded' });
    return page;
  };
  const part = async (name, run) => {
    if (!ONLY.includes(name)) return;
    const t0 = Date.now();
    try { const words = await run(); console.log(`ok   ${name}: ${words} (${((Date.now() - t0) / 1000).toFixed(0)} s)`); } catch (e) { red.push(name); console.log(`RED  ${name}: ${e.message.slice(0, 600)}`); }
  };

  await part('open', async () => {
    const page = await visit();
    const first = await page.locator('p[role=status]').innerText();
    const how = await opened(page);
    const took = Date.now() - page.began;
    const a = await still(page, 'open');
    const after = await page.locator('p[role=status]').innerText();
    console.log(`     words: "${first}" then "${after}"; by ${await page.locator('[data-said]').getAttribute('data-by')}; workers ${workers(page)}; the page's own words: ${JSON.stringify(page.words)}`);
    assert.notEqual(how, 'failed');
    assert.match(after, /WHEEL/);
    assert.ok(lit(a) > 5 && lit(a) < 90, `${lit(a).toFixed(1)} cells in 100 are lit`);
    assert.deepEqual(page.words.filter((w) => !w.startsWith('warning')), []);
    await page.context().close();
    return `the web stood after ${took} ms, ${lit(a).toFixed(1)} cells in 100 lit`;
  });

  await part('rest', async () => {
    const page = await visit();
    await opened(page);
    const worn = await page.evaluate(() => ({ back: document.documentElement.dataset.backdrop, kept: localStorage.getItem('debaser.site.backdrop.v3'), scenes: document.querySelectorAll('[data-backdrop-scene]').length, canvases: document.querySelectorAll('canvas').length }));
    const many = workers(page);
    console.log(`     while open: ${JSON.stringify(worn)}, workers ${many}: ${page.workers().map((w) => w.url().split('/').pop().slice(0, 60)).join(' | ')}`);
    assert.equal(worn.back, 'tile');
    assert.equal(worn.kept, null);
    await page.getByRole('link', { name: 'BACK' }).click();
    await page.waitForURL((u) => u.pathname === '/');
    await sleep(3000);
    const left = await page.evaluate(() => ({ back: document.documentElement.dataset.backdrop, kept: localStorage.getItem('debaser.site.backdrop.v3'), here: document.querySelectorAll('[data-said]').length }));
    console.log(`     after BACK: ${JSON.stringify(left)}, workers ${workers(page)}: ${page.workers().map((w) => w.url().split('/').pop().slice(0, 60)).join(' | ')}`);
    assert.equal(left.back, 'cyclical');
    assert.equal(left.here, 0);
    await page.context().close();
    return 'it rests, and comes back';
  });

  await part('hand', async () => {
    const page = await visit();
    await opened(page);
    const a = await still(page);
    await page.mouse.move(576, 324);
    for (let n = 0; n < 8; n += 1) { await page.mouse.wheel(0, -100); await sleep(60); }
    const b = await still(page, 'in-8');
    assert.ok(off(a, b) > 10, `in: only ${off(a, b).toFixed(1)} cells in 100 changed`);
    for (let n = 0; n < 60; n += 1) { await page.mouse.wheel(0, -100); await sleep(20); }
    const c = await still(page, 'in-all');
    assert.ok(off(b, c) > 10, 'farther in nothing changed');
    await page.mouse.down();
    for (let n = 1; n <= 20; n += 1) { await page.mouse.move(576 + n * 12, 324); await sleep(16); }
    await sleep(200);
    await page.mouse.up();
    const d = await still(page, 'in-all-dragged');
    assert.ok(off(c, d) > 10, 'the drag changed nothing');
    for (let n = 0; n < 5; n += 1) await page.keyboard.press('ArrowLeft');
    const e = await still(page, 'in-all-keys');
    assert.ok(off(d, e) > 5, 'the arrow keys changed nothing');
    for (let n = 0; n < 5; n += 1) await page.keyboard.press('ArrowRight');
    const back = await still(page);
    assert.ok(off(d, back) < 0.5, `there and back by keys: ${off(d, back).toFixed(2)} cells in 100 differ`);
    await page.mouse.down();
    for (let n = 1; n <= 20; n += 1) { await page.mouse.move(816 - n * 12, 324); await sleep(16); }
    await sleep(200);
    await page.mouse.up();
    for (let n = 0; n < 80; n += 1) { await page.mouse.wheel(0, 100); await sleep(10); }
    const home = await still(page, 'out-again');
    console.log(`     in and out again: ${off(a, home).toFixed(2)} cells in 100 differ from the first picture`);
    assert.ok(off(a, home) < 2, `out again it is another picture: ${off(a, home).toFixed(1)}`);
    await page.context().close();
    return 'in, round, by keys, and out again to the same picture';
  });

  await part('size', async () => {
    const page = await visit({ width: 1800, height: 969 });
    await opened(page);
    await still(page, 'large', 180000);
    const fits = async () => page.evaluate(() => { const c = document.querySelector('[data-said] canvas').getBoundingClientRect(); return { dots: Number(document.querySelector('[data-said]').dataset.dots), c: [c.left, c.top, c.width, c.height], w: [innerWidth, innerHeight], side: document.documentElement.scrollWidth - innerWidth }; });
    for (const [width, height] of [[1800, 969], [900, 700], [390, 844]]) {
      await page.setViewportSize({ width, height });
      // (The browser says "resized" only with its next picture, and a card reckoned in software may take seconds for one.)
      const t0 = Date.now();
      let f = await fits();
      while ((f.c[2] !== Math.ceil(width / f.dots) * f.dots || f.c[3] !== Math.ceil(height / f.dots) * f.dots) && Date.now() - t0 < 15000) { await sleep(200); f = await fits(); }
      console.log(`     ${width} x ${height}: ${JSON.stringify(f)} after ${Date.now() - t0} ms`);
      assert.ok(f.c[0] <= 0 && f.c[1] <= 0 && f.c[2] >= width && f.c[3] >= height, 'the picture does not fill the window');
      assert.ok(f.side <= 0, `it scrolls sideways by ${f.side}`);
    }
    await still(page, 'narrow');
    await page.context().close();
    return 'filled at every size';
  });

  await part('larger', async () => {
    const page = await visit({ width: 1800, height: 969 });
    await page.waitForFunction(() => document.querySelector('[data-said]')?.dataset.dots);
    await page.evaluate(() => { const box = document.querySelector('[data-said]'); window.dots = [box.dataset.dots]; new MutationObserver(() => { if (box.dataset.dots !== window.dots.at(-1)) { window.dots.push(box.dataset.dots); window.when = box.dataset.said; } }).observe(box, { attributes: true }); });
    await opened(page);
    await page.mouse.move(900, 484);
    const roll = async (ms) => { const t0 = Date.now(); for (let n = 0; Date.now() - t0 < ms && !(ms > 20000 && (await page.evaluate(() => window.dots.length)) > 1); n += 1) { await page.mouse.wheel(0, n % 60 < 30 ? -100 : 100); await sleep(120); } };
    const t0 = Date.now();
    await roll(60000);
    const took = Date.now() - t0;
    await roll(15000);
    const dots = await page.evaluate(() => window.dots);
    const filled = await page.evaluate(() => { const c = document.querySelector('[data-said] canvas').getBoundingClientRect(); return [c.left, c.top, c.width - innerWidth, c.height - innerHeight]; });
    await seen(page, 'larger');
    console.log(`     dots ${dots.join(', then ')} after ${took} ms; the picture against the window: ${filled}`);
    assert.deepEqual(dots, ['3', '5'], 'not once from 3 to 5');
    assert.ok(filled[0] === 0 && filled[1] === 0 && filled[2] >= 0 && filled[2] < 5 && filled[3] >= 0 && filled[3] < 5, 'the larger dots do not fill the window');
    const [when, kept] = await page.evaluate(() => [window.when, localStorage.getItem('debaser.site.approach.larger-dots.v1') !== null]);
    console.log(`     they came while the page said "${when}"; kept: ${kept}`);
    assert.equal(kept, when !== 'coming', 'kept though found before the web was seen, or the other way round');
    await page.reload({ waitUntil: 'domcontentloaded' });
    await page.waitForFunction(() => document.querySelector('[data-said]')?.dataset.dots);
    // (Kept: from its first moment. Not kept: the card is asked anew, and they are there when the web is seen.)
    if (kept) assert.equal(await page.evaluate(() => document.querySelector('[data-said]').dataset.dots), '5', 'the next visit did not begin with the larger dots');
    await opened(page);
    assert.equal(await page.evaluate(() => document.querySelector('[data-said]').dataset.dots), '5', 'on the next visit the web was seen without the larger dots');
    await page.setViewportSize({ width: 900, height: 700 });
    await page.waitForFunction(() => document.querySelector('[data-said]').dataset.dots === '3', null, { timeout: 15000 });
    await page.context().close();
    return 'once, kept, and a small window keeps its fine ones';
  });

  await part('slow', async () => {
    let free = 0;
    let bytes = 0;
    let asked = 0;
    const page = await visit(undefined, (p) => p.route('**/api/omega/cloth/**', async (route) => {
      const answer = await route.fetch();
      const body = await answer.body();
      bytes += body.length;
      asked += 1;
      free = Math.max(free, Date.now() + 80) + (body.length * 8) / 8000;
      await sleep(free - Date.now());
      await route.fulfill({ response: answer, body }).catch(() => undefined);
    }));
    await opened(page);
    const first = Date.now() - page.began;
    const mb = bytes / 1e6;
    await page.mouse.move(576, 324);
    for (let n = 0; n < 60; n += 1) { await page.mouse.wheel(0, -100); await sleep(10); }
    await sleep(2500);
    const early = await seen(page, 'slow-early');
    const t0 = Date.now();
    const late = await still(page, 'slow-late', 180000);
    console.log(`     the first picture after ${first} ms and ${mb.toFixed(1)} MB; at the end of the way: 2.5 s after the roll ${off(early, late).toFixed(1)} cells in 100 are still otherwise, whole ${((Date.now() - t0) / 1000).toFixed(0)} s later; ${asked} pieces, ${(bytes / 1e6).toFixed(1)} MB`);
    assert.ok(lit(early) > 5, 'while the pieces come it is black');
    await page.context().close();
    return 'it comes from coarse to fine';
  });

  await part('lost', async () => {
    const page = await visit(undefined, (p) => p.route('**/api/omega/cloth/**', (route) => route.fulfill({ status: 503, body: '' })));
    assert.equal(await opened(page), 'failed');
    const words = await page.locator('p[role=status]').innerText();
    await seen(page, 'lost');
    assert.match(words, /DID NOT COME/);
    await page.context().close();
    return `"${words}"`;
  });

  await part('door', async () => {
    const at = (name, headers) => fetch(`${BASE}/api/omega/cloth/${name}`, { headers }).then(async (r) => [r.status, r.headers.get('cache-control'), (await r.arrayBuffer()).byteLength]);
    const index = await at('90-1/cloth.json');
    assert.equal(index[0], 200);
    assert.match(index[1], /immutable/);
    assert.equal((await at('90-1/..%2f..%2fpackage.json'))[0], 404);
    assert.equal((await at('90-1/nothing.bin'))[0], 404);
    assert.equal((await at('90-9/cloth.json'))[0], 404);
    assert.equal((await at('90-1/cloth.json', { 'sec-fetch-site': 'cross-site' }))[0], 403);
    return `cloth.json is ${index[2]} bytes`;
  });

  await browser.close();
  console.log(red.length ? `RED: ${red.join(', ')}` : 'ALL OK');
  process.exit(red.length ? 1 : 0);
})().catch((e) => { console.log('FAIL', e.message); process.exit(1); });
