/*
 * WATCH LATER's rest of step 2 (SPEC-bring-your-history.md; builder later-1, 2026-12-22), used as Luke would, in a real browser on a local mock
 * dev server, signed in on the mock account, its list seeded here (the same rows the file import and the card key write):
 *   node Temp/run-mock-drive.cjs scripts/drive-watch-later-2.cjs [--theme signal|dark] [--shots <folder>] [--red]
 *   1 DONE: a ✓ on a card moves it to the DONE part (kept 30 days, said so); NOT DONE puts it back; a reload keeps both; × there takes it out
 *   2 QUEUE ALL and PLAY ALL: to your own queue only, said in words (the status names what was done); then the QUEUE window's SOURCE
 *     WATCH LATER lists what is still to watch (not the DONE one), drawn as QUEUE draws any row
 *   3 HISTORY: a YouTube visit and a Vimeo play each have the WATCH LATER key (the one a MEDIA card has); a press puts the video on the list
 *   4 no page errors, and no sideways scroll at 390 wide
 * YouTube is never called: every outside address is refused here, and pictures are answered with a plain rectangle.
 * --red: the ✓ key's action is swallowed, so step 1 must fail.
 */
const { mkdirSync } = require('node:fs');
const { join } = require('node:path');
const { chromium } = require('playwright-core');
const { findChrome } = require('./browser.cjs');

const args = process.argv.slice(2);
const opt = (name, fallback) => (args.includes(name) ? args[args.indexOf(name) + 1] : fallback);
const BASE = opt('--base', 'http://localhost:3362').replace(/\/$/, '');
if (!/^http:\/\/(localhost|127\.0\.0\.1):\d+$/.test(BASE)) throw new Error('Local mock servers only.');
const THEME = opt('--theme', 'signal');
const SHOTS = opt('--shots', null);
const RED = args.includes('--red');
if (SHOTS !== null) mkdirSync(SHOTS, { recursive: true });
const OWNER = { id: 'watch-later-owner', name: 'WATCH LATER' };
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const PICTURE = '<svg xmlns="http://www.w3.org/2000/svg" width="480" height="270"><rect width="100%" height="100%" fill="#557"/></svg>';

const results = [];
const pageErrors = [];
const check = (ok, what) => {
  results.push(ok);
  console.log(`  ${ok ? 'ok  ' : 'FAIL'} ${what}`);
};
let current = null;
async function step(number, name, body) {
  console.log(`${number}. ${name}`);
  try {
    await body();
  } catch (error) {
    if (SHOTS !== null && current !== null) await current.screenshot({ path: join(SHOTS, `failed-step-${number}.png`) }).catch(() => undefined);
    check(false, `could not do step ${number}: ${String(error.message ?? error).split('\n')[0]}`);
  }
}

const IDS = ['laterAAAAA1', 'laterBBBBB2', 'laterCCCCC3'];
const NAMES = ['LATER ONE', 'LATER TWO', 'LATER THREE'];

function seed({ owner, theme, ids, names }) {
  if (!/^localhost$|^127\.0\.0\.1$/.test(window.location.hostname)) return;
  const now = Date.now();
  const at = new Date(now - 3600000).toISOString();
  window.localStorage.setItem('debaser.lost-account.never.v1', '1');
  window.localStorage.setItem('debaser.tour.v2', 'skipped');
  window.localStorage.setItem('debaser.site.theme.v3', theme);
  window.sessionStorage.setItem('debaser.audio.love-buzz.v1', 'skipped');
  if (window.localStorage.getItem('debaser.auth.mock.v1') === null) {
    const user = { id: owner.id, email: `${owner.id}@debaser.site`, displayName: owner.name, createdAt: at, salt: '', secretHash: '', hidden: true };
    window.localStorage.setItem('debaser.auth.mock.v1', JSON.stringify({ users: [user], sessionUserId: owner.id, bannedIds: [] }));
  }
  if (window.localStorage.getItem('drive2.seeded') === '1') return;
  window.localStorage.setItem('drive2.seeded', '1');
  window.localStorage.setItem(
    'debaser.watch-later.mock.v1',
    JSON.stringify(ids.map((id, n) => ({ address: `https://www.youtube.com/watch?v=${id}`, addedAt: now - 1000 * (n + 1), removed: false, source: 'youtube', kind: 'video', title: names[n], maker: 'DRIVE CHANNEL', picture: null, seconds: 300, gone: false }))),
  );
  window.localStorage.setItem(
    'debaser.visits.mock.v1',
    JSON.stringify({ visits: [{ id: '1', source: 'youtube', browser: 'EDGE', address: 'https://www.youtube.com/watch?v=histVISIT1x', site: 'youtube.com', title: 'A HISTORY VISIT', maker: 'HIST CHANNEL', visitedAt: new Date(now - 60000).toISOString(), dayOnly: false }], rules: [], next: 2 }),
  );
  window.localStorage.setItem(
    'debaser.plays.mock.v1',
    JSON.stringify([{ id: 'p2', kind: 'video', ref: 'https://vimeo.com/76979871', title: 'A VIMEO PLAYED HERE', maker: 'SOMEONE', picture: null, how: 'yourself', whereLabel: 'MEDIA', whereHref: '/media', addedBy: null, addedByName: '', roomId: null, queueEntryId: null, letterId: null, sourceRef: null, playedAt: new Date(now - 7200000).toISOString(), stoppedAt: null, leftAtSeconds: 20, lengthSeconds: 200 }]),
  );
}

async function context(browser, viewport) {
  const ctx = await browser.newContext({ viewport, deviceScaleFactor: 1 });
  await ctx.route((url) => !['localhost', '127.0.0.1'].includes(url.hostname), (route) => {
    if (route.request().resourceType() === 'image') return route.fulfill({ status: 200, contentType: 'image/svg+xml', body: PICTURE }).catch(() => {});
    return route.abort().catch(() => {});
  });
  await ctx.addInitScript(seed, { owner: OWNER, theme: THEME, ids: IDS, names: NAMES });
  const page = await ctx.newPage();
  page.on('pageerror', (error) => pageErrors.push(String(error.message ?? error).split('\n')[0]));
  return { ctx, page };
}

const LIST = 'section[data-watch-later-list]';
const titlesOnList = (page) => page.$$eval(`${LIST} ul[aria-label="Saved for later"] > li`, (lis) => lis.map((li) => (li.querySelector('[data-card-title], [data-media-card-title], p[id^="web-row-"], p')?.textContent ?? '').trim()));
async function toList(page) {
  await page.goto(`${BASE}/media?home=later`, { waitUntil: 'load', timeout: 240000 });
  await page.waitForSelector(`${LIST}[data-watch-later-list="ready"]`, { timeout: 120000 });
  await sleep(800);
}
const shot = async (page, name) => {
  if (SHOTS !== null) await page.screenshot({ path: join(SHOTS, `${name}-${THEME}.png`) });
};
const press = (locator) => locator.evaluate((element) => element.click());

async function run(browser) {
  const { ctx, page } = await context(browser, { width: 1600, height: 1000 });
  current = page;

  await step(1, 'DONE: ✓ moves a card to the DONE part, NOT DONE puts it back, a reload keeps both, × takes it out', async () => {
    await toList(page);
    check((await titlesOnList(page)).length === 3, `three cards to watch (${(await titlesOnList(page)).length})`);
    check((await page.locator('[data-watch-later-done]').count()) >= 3, 'each card has its DONE key');
    check((await page.locator('[data-watch-later-done-part]').count()) === 0, 'no DONE part while nothing is done');
    await shot(page, 'later-before');
    if (RED) await page.evaluate(() => document.addEventListener('click', (event) => { if (event.target instanceof Element && event.target.closest('[data-watch-later-done]')) event.stopImmediatePropagation(); }, true));
    await press(page.locator(`${LIST} ul[aria-label="Saved for later"] > li`).first().locator('[data-watch-later-done]'));
    await sleep(800);
    const after = await titlesOnList(page);
    check(after.length === 2, `the card left the to-watch list (${after.length} left)`);
    const part = page.locator('[data-watch-later-done-part]');
    await part.waitFor({ timeout: 10000 });
    const said = (await part.innerText()).toUpperCase();
    check(/DONE · 1 · KEPT 30 DAYS/.test(said) && said.includes('LATER ONE') && /30 DAYS LEFT|29 DAYS LEFT/.test(said), `the DONE part names it and says how long it is kept (${said.replace(/\s+/g, ' ').slice(0, 90)})`);
    await shot(page, 'later-done');
    await page.reload({ waitUntil: 'load', timeout: 240000 });
    await page.waitForSelector(`${LIST}[data-watch-later-list="ready"]`, { timeout: 60000 });
    await sleep(800);
    check((await titlesOnList(page)).length === 2 && (await page.locator('[data-watch-later-done-part] [data-watch-later-done-line]').count()) === 1, 'a reload keeps it in DONE');
    await press(page.locator('[data-watch-later-not-done]').first());
    await sleep(800);
    check((await titlesOnList(page)).length === 3 && (await page.locator('[data-watch-later-done-part]').count()) === 0, 'NOT DONE puts it back on the list');
    await press(page.locator(`${LIST} ul[aria-label="Saved for later"] > li`).first().locator('[data-watch-later-done]'));
    await sleep(600);
    await press(page.locator('[data-watch-later-done-take]').first());
    await sleep(800);
    check((await page.locator('[data-watch-later-done-part]').count()) === 0 && (await titlesOnList(page)).length === 2, '× on a DONE line takes it off the list');
    // PUT BACK after that: it is DONE again (not a line to watch), on the screen and after a reload.
    await press(page.locator('[data-watch-later-taken] button'));
    await sleep(800);
    check((await page.locator('[data-watch-later-done-part] [data-watch-later-done-line]').count()) === 1 && (await titlesOnList(page)).length === 2, 'PUT BACK: the line is in DONE again, not on the to-watch list');
    await page.reload({ waitUntil: 'load', timeout: 240000 });
    await page.waitForSelector(`${LIST}[data-watch-later-list="ready"]`, { timeout: 60000 });
    await sleep(800);
    check((await page.locator('[data-watch-later-done-part] [data-watch-later-done-line]').count()) === 1 && (await titlesOnList(page)).length === 2, 'and after a reload it is still DONE');
    await press(page.locator('[data-watch-later-done-take]').first());
    await sleep(800);
    check((await page.locator('[data-watch-later-done-part]').count()) === 0, 'taken out again for good, for the steps that follow');
    // One back to DONE, for the QUEUE step.
    await press(page.locator(`${LIST} ul[aria-label="Saved for later"] > li`).first().locator('[data-watch-later-done]'));
    await sleep(600);
  });

  await step(2, 'QUEUE ALL and PLAY ALL: your own queue only, said in words; then the QUEUE window with SOURCE WATCH LATER', async () => {
    await toList(page);
    const remaining = await titlesOnList(page);
    check(remaining.length === 1, `one card is left to watch (${remaining.length})`);
    // Put the others back so there are enough to queue.
    for (let at = 0; at < 3; at += 1) {
      if ((await page.locator('[data-watch-later-not-done]').count()) === 0) break;
      await press(page.locator('[data-watch-later-not-done]').first());
      await sleep(500);
    }
    const listed = (await titlesOnList(page)).length;
    await press(page.locator('[data-watch-later-queue-all]'));
    await page.waitForSelector('[data-watch-later-said]', { timeout: 20000 });
    const queued = (await page.locator('[data-watch-later-said]').innerText()).toUpperCase();
    check(new RegExp(`^${listed} VIDEOS? ADDED TO YOUR QUEUE`).test(queued), `QUEUE ALL says what it did: "${queued}"`);
    const held = await page.evaluate((ids) => {
      const book = window.localStorage.getItem('debaser.watch.v1') ?? '';
      return ids.filter((id) => book.includes(id)).length;
    }, IDS);
    check(held === listed, `they are in your own room's queue (${held} of ${listed} found in this browser's rooms)`);
    await shot(page, 'later-queued');
    // LATER TWO watched: it is DONE, so PLAY ALL does not play it again and the QUEUE window does not list it.
    await press(page.locator(`${LIST} ul[aria-label="Saved for later"] > li`).first().locator('[data-watch-later-done]'));
    await sleep(800);
    await press(page.locator('[data-watch-later-play-all]'));
    await sleep(1500);
    const playing = (await page.locator('[data-watch-later-said]').innerText()).toUpperCase();
    check(/^PLAYING \d+: THE FIRST NOW, THE REST NEXT IN YOUR QUEUE/.test(playing), `PLAY ALL says what it did: "${playing}"`);
    check((await page.locator('[data-dock-window="stream"]').count()) > 0, 'your own room opened with it');
    // The room's own QUEUE key opens the window every addition is made in.
    await page.locator('[data-dock-window="stream"]').getByRole('button', { name: /QUEUE/ }).first().click({ timeout: 15000 });
    await page.waitForSelector('#stream-queue-search', { timeout: 20000 });
    await page.locator('[data-queue-advanced-key]').click();
    await page.getByRole('button', { name: 'Source: WATCH LATER' }).click({ timeout: 10000 });
    await page.waitForSelector('[data-watch-results="found"]', { timeout: 30000 });
    await sleep(800);
    const bar = await page.$eval('#stream-queue-search', (input) => input.value);
    check(bar.trim() === 'in:watch-later', `the key writes its word into the bar ("${bar}")`);
    const box = (await page.locator('[data-watch-results="found"]').innerText()).toUpperCase();
    check(box.includes('LATER THREE') && !box.includes('LATER TWO'), 'it lists what is still to watch, and not what is DONE');
    await shot(page, 'later-queue');
    await page.fill('#stream-queue-search', 'zzzz in:watch-later');
    await page.keyboard.press('Enter');
    await sleep(1200);
    const none = (await page.locator('[data-watch-results]').first().innerText()).toUpperCase();
    check(!none.includes('LATER THREE'), 'words that match nothing narrow it to nothing');
    await page.fill('#stream-queue-search', 'three in:watch-later');
    await page.keyboard.press('Enter');
    await sleep(1200);
    const narrowed = (await page.locator('[data-watch-results="found"]').innerText()).toUpperCase();
    check(narrowed.includes('LATER THREE'), 'and words that match keep the row');
    check((await page.locator('[data-watch-results="found"] button', { hasText: /ADD|QUEUE/ }).count()) > 0, 'a row has its ADD key, as any QUEUE result does');
  });

  await step(3, 'HISTORY: the WATCH LATER key on a YouTube visit and on a Vimeo play', async () => {
    await page.goto(`${BASE}/forum?history=1`, { waitUntil: 'load', timeout: 240000 });
    await page.locator('[data-history-log]').waitFor({ timeout: 120000 });
    await sleep(1000);
    const visit = page.locator('[data-history-line="v:1"] [data-watch-later]');
    const play = page.locator('[data-history-line="p2"] [data-watch-later]');
    await visit.waitFor({ timeout: 30000 });
    check((await visit.count()) === 1 && (await play.count()) === 1, 'both lines have the key');
    await page.waitForFunction(() => [...document.querySelectorAll('[data-history-line] [data-watch-later]')].every((key) => !key.disabled), null, { timeout: 20000 });
    await shot(page, 'later-history');
    await press(visit);
    await press(play);
    await page.waitForFunction(() => document.querySelectorAll('[data-history-line="v:1"] [data-watch-later="on"], [data-history-line="p2"] [data-watch-later="on"]').length === 2, null, { timeout: 20000 }).catch(async () => {
      console.log(`  states: ${JSON.stringify(await page.$$eval('[data-history-line] [data-watch-later]', (keys) => keys.map((key) => [key.closest('[data-history-line]').getAttribute('data-history-line'), key.getAttribute('data-watch-later'), key.disabled, key.innerText.trim()])))}`);
      console.log(`  stored: ${await page.evaluate(() => window.localStorage.getItem('debaser.watch-later.mock.v1')?.slice(-400))}`);
    });
    check(/IN WATCH LATER/.test(await visit.innerText()), 'a press: the key reads IN WATCH LATER');
    await toList(page);
    const titles = (await titlesOnList(page)).join(' | ').toUpperCase();
    check(titles.includes('A HISTORY VISIT') && titles.includes('A VIMEO PLAYED HERE'), `both are on the list (${titles.slice(0, 120)})`);
    await page.goto(`${BASE}/forum?history=1`, { waitUntil: 'load', timeout: 240000 });
    await page.locator('[data-history-line="v:1"] [data-watch-later]').waitFor({ timeout: 30000 });
    await page.waitForFunction(() => document.querySelector('[data-history-line="v:1"] [data-watch-later]')?.disabled === false, null, { timeout: 20000 });
    await press(page.locator('[data-history-line="v:1"] [data-watch-later]'));
    await page.waitForFunction(() => document.querySelector('[data-history-line="v:1"] [data-watch-later]')?.getAttribute('data-watch-later') === 'off', null, { timeout: 20000 });
    check(true, 'the same press takes it off again');
  });
  await ctx.close();

  await step(4, 'no sideways scroll at 390 wide', async () => {
    const narrow = await context(browser, { width: 390, height: 844 });
    await toList(narrow.page);
    const over = await narrow.page.evaluate(() => {
      const pane = document.querySelector('[data-scroll-pane="page"]');
      return Math.max(document.documentElement.scrollWidth - document.documentElement.clientWidth, pane === null ? 0 : pane.scrollWidth - pane.clientWidth);
    });
    check(over <= 1, `no sideways scroll at 390 (${over}px over)`);
    await narrow.ctx.close();
  });
}

(async () => {
  await fetch(`${BASE}/media`, { signal: AbortSignal.timeout(300_000) }).then((answer) => answer.text());
  let browser = null;
  try {
    browser = await chromium.launch({ executablePath: findChrome(), headless: true, args: ['--no-first-run', '--mute-audio'] });
    await run(browser);
  } catch (error) {
    check(false, `STOPPED ${String(error.stack ?? error).slice(0, 800)}`);
  } finally {
    if (browser !== null) await browser.close();
  }
  check(pageErrors.length === 0, `no page errors (${pageErrors.slice(0, 3).join(' | ') || 'none'})`);
  const bad = results.filter((ok) => !ok).length;
  console.log(bad === 0 ? `all held (${results.length} checks${RED ? ', RED run: it should have failed' : ''})` : `${bad} FAILED of ${results.length}`);
  process.exit(bad === 0 ? 0 : 1);
})();
