#!/usr/bin/env node
/**
 * THE DOTS REMEMBERED (`app/lib/backdrops/cyclical/dots-kept.ts`), in a real browser, in a window so large that the computer is too slow for the whole map in it (GitHub's keeps up with 2400 x 1292). Nothing live.
 *
 *   node Temp/run-mock-drive.cjs scripts/drive-omega-dots-kept.cjs --built
 *
 *   1 the first visit begins with dots of 4 pixels; they grow to 5 by themselves, and this browser remembers it
 *   2 the next visit begins with 5: not one grid of 4 before it
 *   3 another window is judged anew: it begins with 4; back in the first one, 5 at once
 *   4 after a week it is asked again: 4
 *   5 a DOT SIZE or a DETAIL picked by hand is kept to, whatever is remembered
 */
const assert = require('node:assert/strict');
const { chromium } = require('playwright-core');
const { findChrome } = require('./browser.cjs');
const opt = (name, or) => (process.argv.includes(name) ? process.argv[process.argv.indexOf(name) + 1] : or);
const BASE = opt('--base', 'http://localhost:3000'), KEY = 'debaser.site.omega.dots.v1', WIDE = { width: 4800, height: 2584 }, SMALL = { width: 2400, height: 1292 };
const sleep = (ms) => new Promise((done) => setTimeout(done, ms));
const settings = (own) => JSON.stringify({ _d: 4, minutes: 10, detail: 'auto', cell: 4, colours: 'true', ...own });
/** In the page, before its own scripts: the settings, and every size of dot the sky's canvas ever has. */
function watcher({ mine }) {
  localStorage.setItem('debaser.site.backdrop.v3', 'cyclical');
  localStorage.setItem('debaser.site.backdrop.cyclical.v1', mine);
  localStorage.setItem('debaser.site.theme.v3', 'signal');
  const seen = (window.__cells = []);
  const look = () => { const cell = Number(document.querySelector('.backdrop-canvas')?.dataset.cell); if (cell > 0 && seen.at(-1) !== cell) seen.push(cell); };
  new MutationObserver(look).observe(document, { subtree: true, childList: true, attributes: true, attributeFilter: ['data-cell'] });
}
(async () => {
  const browser = await chromium.launch({ executablePath: findChrome(), args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--hide-scrollbars'] });
  let red = 0;
  const claim = async (name, body) => { try { console.log(`ok  ${name}: ${await body()}`); } catch (error) { red += 1; console.log(`RED ${name}: ${String(error.message).split('\n')[0]}`); } };
  const errors = [];
  /** A visit by the one browser that remembers (`context`), in a window, with settings of its own. */
  const visit = async (context, size, own = {}) => {
    const page = await context.newPage();
    page.on('pageerror', (error) => errors.push(String(error)));
    await page.setViewportSize(size);
    await page.addInitScript(watcher, { mine: settings(own) });
    await page.goto(`${BASE}/forum`, { waitUntil: 'load', timeout: 120_000 });
    await page.waitForFunction(() => (window.__cells ?? []).length > 0, null, { timeout: 60_000 });
    return page;
  };
  const cells = (page) => page.evaluate(() => window.__cells.slice());
  const kept = (page) => page.evaluate((key) => JSON.parse(localStorage.getItem(key) ?? '[]'), KEY);
  const context = await browser.newContext({ viewport: WIDE, deviceScaleFactor: 1 });
  await context.route(/supabase\.co|api\.debaser\.site/, (route) => route.abort());
  await claim('1 the first visit', async () => {
    const page = await visit(context, WIDE), from = Date.now();
    assert.deepEqual(await cells(page), [4], 'it does not begin with 4');
    await page.waitForFunction(() => window.__cells.at(-1) === 5, null, { timeout: 150_000 }).catch(() => assert.fail('the dots never grew: this computer keeps up, and nothing is proved'));
    const took = ((Date.now() - from) / 1000).toFixed(0);
    await sleep(1500);
    const notes = await kept(page);
    assert.equal(notes.length, 1, `remembered ${notes.length} times`);
    await page.close();
    return `4 pixels, 5 after ${took} s, remembered for a window of ${notes[0].size}`;
  });
  await claim('2 the next visit', async () => {
    const page = await visit(context, WIDE);
    await sleep(4000);
    assert.deepEqual(await cells(page), [5], `its dots were ${(await cells(page)).join(', then ')}`);
    await page.close();
    return '5 pixels from its first grid on';
  });
  await claim('3 another window', async () => {
    const page = await visit(context, WIDE);
    await page.setViewportSize(SMALL);
    await page.waitForFunction(() => window.__cells.at(-1) === 4, null, { timeout: 20_000 }).catch(() => assert.fail('a window half the size keeps the large dots'));
    await page.setViewportSize(WIDE);
    await page.waitForFunction(() => window.__cells.at(-1) === 5, null, { timeout: 20_000 }).catch(() => assert.fail('back in the first window it does not remember'));
    await page.close();
    return 'judged anew when smaller, 5 at once when back';
  });
  await claim('4 after a week', async () => {
    const before = await visit(context, WIDE);
    await before.evaluate((key) => localStorage.setItem(key, JSON.stringify(JSON.parse(localStorage.getItem(key)).map((one) => ({ ...one, at: one.at - 8 * 86_400_000 })))), KEY);
    await before.close();
    const page = await visit(context, WIDE), first = (await cells(page))[0];
    await page.evaluate((key) => localStorage.setItem(key, JSON.stringify([{ size: `${Math.round(innerWidth / 160)}x${Math.round(innerHeight / 160)}`, at: Date.now() }])), KEY);
    await page.close();
    assert.equal(first, 4);
    return 'asked again';
  });
  await claim('5 picked by hand', async () => {
    const said = [];
    for (const [own, want] of [[{ cell: 3 }, 3], [{ detail: 'high' }, 5], [{ detail: 'medium' }, 4]]) {
      const page = await visit(context, WIDE, own);
      await sleep(3000);
      const list = await cells(page);
      await page.close();
      assert.deepEqual(list, [want], `${JSON.stringify(own)}: ${list.join(', then ')}`);
      said.push(`${JSON.stringify(own)} ${want}`);
    }
    return said.join(', ');
  });
  // (A browser that knows nothing yet, and DETAIL HIGH picked: where the computer falls behind its dots grow too, once.)
  await claim('6 HIGH, too slow', async () => {
    const fresh = await browser.newContext({ viewport: WIDE, deviceScaleFactor: 1 });
    await fresh.route(/supabase\.co|api\.debaser\.site/, (route) => route.abort());
    const page = await visit(fresh, WIDE, { detail: 'high' }), from = Date.now();
    assert.deepEqual(await cells(page), [4], 'it does not begin with 4');
    await page.waitForFunction(() => window.__cells.at(-1) === 5, null, { timeout: 150_000 }).catch(() => assert.fail('the dots never grew on HIGH: this computer keeps up, and nothing is proved'));
    const took = ((Date.now() - from) / 1000).toFixed(0);
    await sleep(40_000);
    const list = await cells(page), notes = await kept(page);
    await fresh.close();
    assert.deepEqual(list, [4, 5], `its dots were ${list.join(', then ')}`);
    assert.equal(notes.length, 1, `remembered ${notes.length} times`);
    return `4 pixels, 5 after ${took} s, once, and remembered`;
  });
  await browser.close();
  if (errors.length) { red += 1; console.log(`RED the page threw: ${errors[0]}`); }
  console.log(red ? 'RED' : 'GREEN');
  process.exit(red ? 1 : 0);
})().catch((error) => { console.error(error); process.exit(1); });
