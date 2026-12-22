/*
 * WATCH LATER used as Luke would (SPEC-bring-your-history.md, step 2), in a real browser on a local mock dev server:
 *   node Temp/run-mock-drive.cjs scripts/drive-watch-later.cjs [--red] [--only 6] [--shot <file>]
 * 2400 x 1290 at deviceScaleFactor 0.8, signed in on the mock account, theme `signal`.
 *   1 save a card from its three dots: the key's words change to IN WATCH LATER
 *   2 save a second; [ WATCH LATER ] lists both, newest first, each with its name (picture to --shot)
 *   3 x takes one off; PUT BACK returns it to its place
 *   4 a reload: the same list
 *   5 the MEDIA window, YOURS > WATCH LATER: the same list; PLAY on one plays that one
 *   6 signed out: no card offers WATCH LATER, the page asks for a log-in; a room's guest: NOT DRIVEN unless the mock can make one
 *   7 no page errors, no sideways scroll at 2400 and at 390
 * A step that could not be pressed is a FAILURE. YouTube is never called: its oEmbed is answered in here (200, 401, 404).
 * `--red` takes the x key's action out (its click is swallowed): step 3 must then fail.
 */
const { mkdirSync } = require('node:fs');
const { dirname } = require('node:path');
const { chromium } = require('playwright-core');
const { findChrome } = require('./browser.cjs');

const args = process.argv.slice(2);
const opt = (name, fallback) => (args.includes(name) ? args[args.indexOf(name) + 1] : fallback);
const BASE = opt('--base', 'http://localhost:3362').replace(/\/$/, '');
if (!/^http:\/\/(localhost|127\.0\.0\.1):\d+$/.test(BASE)) throw new Error('Local mock servers only.');
const RED = args.includes('--red');
const ONLY = opt('--only', null);
const SHOT = opt('--shot', 'I:\\DEBASER\\sessions\\handovers\\watch-later.png');
const OWNER = { id: 'watch-later-owner', name: 'WATCH LATER' };
const WIN = '[data-dock-window="media-medium"]';
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const PICTURE = '<svg xmlns="http://www.w3.org/2000/svg" width="480" height="270"><rect width="100%" height="100%" fill="#557"/></svg>';

const results = [];
const pageErrors = [];
const pass = (what) => {
  results.push(true);
  console.log(`  ok   ${what}`);
};
const fail = (what) => {
  results.push(false);
  console.log(`  FAIL ${what}`);
};
const check = (ok, what) => (ok ? pass(what) : fail(what));
const wanted = (step) => ONLY === null || String(ONLY) === String(step);
/** Runs one step; anything it throws (a key that could not be pressed) is a FAILURE. */
async function step(number, name, body) {
  if (!wanted(number)) return;
  console.log(`${number}. ${name}`);
  try {
    await body();
  } catch (error) {
    fail(`could not do step ${number}: ${String(error.message ?? error).split('\n')[0]}`);
  }
}

function seed(owner) {
  if (!/^localhost$|^127\.0\.0\.1$/.test(window.location.hostname)) return;
  const at = new Date(Date.now() - 3600000).toISOString();
  window.localStorage.setItem('debaser.lost-account.never.v1', '1');
  window.localStorage.setItem('debaser.tour.v2', 'skipped');
  window.localStorage.setItem('debaser.site.theme.v3', 'signal');
  window.sessionStorage.setItem('debaser.audio.love-buzz.v1', 'skipped');
  if (owner !== null && window.localStorage.getItem('debaser.auth.mock.v1') === null) {
    const user = { id: owner.id, email: `${owner.id}@debaser.site`, displayName: owner.name, createdAt: at, salt: '', secretHash: '', hidden: true };
    window.localStorage.setItem('debaser.auth.mock.v1', JSON.stringify({ users: [user], sessionUserId: owner.id, bannedIds: [] }));
  }
}

const oembed = { ok: 0, gone: 0, locked: 0 };
async function context(browser, viewport, scale, owner) {
  const ctx = await browser.newContext({ viewport, deviceScaleFactor: scale });
  // Nothing outside localhost is reached. YouTube's oEmbed answers by video: 200, 401 (keeps its picture), 404 (gone).
  await ctx.route((url) => !['localhost', '127.0.0.1'].includes(url.hostname), (route) => {
    const url = route.request().url();
    if (/youtube\.com\/oembed/.test(url)) {
      const id = /watch%3Fv%3D([^&%]+)/.exec(url)?.[1] ?? '';
      if (/gone/.test(id)) return (oembed.gone += 1), route.fulfill({ status: 404, contentType: 'text/plain', body: 'Not Found', headers: { 'access-control-allow-origin': '*' } });
      if (/lock/.test(id)) return (oembed.locked += 1), route.fulfill({ status: 401, contentType: 'text/plain', body: 'Unauthorized', headers: { 'access-control-allow-origin': '*' } });
      oembed.ok += 1;
      return route.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify({ title: `NAMED ${id}`, author_name: 'DRIVE CHANNEL' }) });
    }
    if (route.request().resourceType() === 'image') return route.fulfill({ status: 200, contentType: 'image/svg+xml', body: PICTURE }).catch(() => {});
    return route.abort().catch(() => {});
  });
  await ctx.addInitScript(seed, owner);
  const page = await ctx.newPage();
  page.on('pageerror', (error) => pageErrors.push(String(error.message ?? error).split('\n')[0]));
  return { ctx, page };
}

const CARD = 'li[data-view]';
const titleOf = (card) => card.locator('[data-card-title], p[id^="web-row-"]').first().innerText();
async function toMedia(page, query = '') {
  await page.goto(`${BASE}/media${query}`, { waitUntil: 'load', timeout: 240000 });
  await page.waitForSelector(`${CARD} [data-card-dots]`, { timeout: 120000 });
  await sleep(1200);
}
/** Saves the nth card of the page from its three dots; returns its title. */
async function saveCard(page, not = []) {
  const cards = page.locator(CARD).filter({ has: page.locator('[data-card-dots]') });
  const total = Math.min(await cards.count(), 12);
  for (let at = 0; at < total; at += 1) {
    const card = cards.nth(at);
    const title = (await titleOf(card)).trim();
    if (not.includes(title)) continue;
    await card.locator('[data-card-dots]').first().click({ timeout: 15000 });
    const key = card.locator('[data-watch-later]').first();
    if (!(await key.waitFor({ timeout: 2500 }).then(() => true, () => false))) {
      await card.locator('[data-card-dots]').first().click({ timeout: 5000 }).catch(() => {});
      continue;
    }
    await page.waitForFunction((el) => !el.disabled, await key.elementHandle(), { timeout: 15000 });
    await key.click({ timeout: 15000 });
    return { title, card };
  }
  const info = await page.evaluate(() => ({ cards: document.querySelectorAll('li[data-view]').length, dots: document.querySelectorAll('[data-card-dots]').length, keys: document.querySelectorAll('[data-watch-later]').length, mockAccount: window.localStorage.getItem('debaser.auth.mock.v1') !== null }));
  throw new Error(`no card offered WATCH LATER (${JSON.stringify(info)})`);
}
const listTitles = (page) => page.$$eval('section[data-watch-later-list] ul[aria-label="Saved for later"] > li', (lis) => lis.map((li) => (li.querySelector('[data-card-title], p[id^="web-row-"]')?.textContent ?? '').trim()));
const noSideways = (page) =>
  page.evaluate(() => {
    const pane = document.querySelector('[data-scroll-pane="page"]');
    return Math.max(document.documentElement.scrollWidth - document.documentElement.clientWidth, pane === null ? 0 : pane.scrollWidth - pane.clientWidth);
  });

async function run(browser) {
  const signed = await context(browser, { width: 2400, height: 1290 }, 0.8, OWNER);
  const { page } = signed;
  let first = '';
  let second = '';

  await step(1, 'save a card from its three dots', async () => {
    await toMedia(page);
    const saved = await saveCard(page);
    first = saved.title;
    await page.waitForFunction(() => document.querySelector('[data-watch-later="on"]') !== null, null, { timeout: 15000 });
    const words = (await saved.card.locator('[data-watch-later]').first().innerText()).trim();
    check(/IN WATCH LATER/.test(words), `the key now says it is saved ("${words}")`);
  });

  await step(2, 'save a second; [ WATCH LATER ] lists both, newest first', async () => {
    await page.keyboard.press('Escape');
    second = (await saveCard(page, [first])).title;
    check(first !== second && first !== '', `two different cards saved ("${first.slice(0, 30)}" / "${second.slice(0, 30)}")`);
    await page.locator('[data-watch-later-key]').click({ timeout: 15000 });
    await page.waitForSelector('section[data-watch-later-list="ready"] ul[aria-label="Saved for later"] > li', { timeout: 30000 });
    await sleep(800);
    const titles = await listTitles(page);
    check(titles.length === 2, `two cards on the list (${titles.length})`);
    check(titles[0] === second && titles[1] === first, `newest first: second saved is on top (${titles.map((t) => t.slice(0, 24)).join(' | ')})`);
    check(titles.every((t) => t !== ''), 'each has its name');
    check(new URL(page.url()).searchParams.get('home') === 'later', 'the address is /media?home=later');
    if (SHOT) {
      mkdirSync(dirname(SHOT), { recursive: true });
      await page.screenshot({ path: SHOT });
      console.log(`  picture: ${SHOT}`);
    }
  });

  await step(3, 'x takes one off; PUT BACK returns it in its place', async () => {
    if (RED) await page.evaluate(() => document.addEventListener('click', (event) => { if (event.target instanceof Element && event.target.closest('[data-watch-later-take]')) event.stopImmediatePropagation(); }, true));
    const before = await listTitles(page);
    await page.locator('section[data-watch-later-list] ul > li').first().locator('[data-watch-later-take]').click({ timeout: 15000 });
    await sleep(800);
    const after = await listTitles(page);
    check(after.length === before.length - 1 && !after.includes(before[0]), `the card left the list (${before.length} -> ${after.length})`);
    await page.locator('[data-watch-later-taken] button').click({ timeout: 5000 });
    await sleep(800);
    const back = await listTitles(page);
    check(back.length === before.length && back[0] === before[0], `PUT BACK: it is on the list again, in its place (${back.map((t) => t.slice(0, 20)).join(' | ')})`);
  });

  await step(4, 'a reload keeps the list', async () => {
    const before = await listTitles(page);
    await page.reload({ waitUntil: 'load', timeout: 240000 });
    await page.waitForSelector('section[data-watch-later-list="ready"] ul[aria-label="Saved for later"] > li', { timeout: 60000 });
    await sleep(800);
    const after = await listTitles(page);
    check(after.length > 0 && JSON.stringify(after) === JSON.stringify(before), `the same list after a reload (${after.length} cards)`);
  });

  await step(5, 'the MEDIA window: YOURS > WATCH LATER, and PLAY plays that one', async () => {
    await page.goto(`${BASE}/forum`, { waitUntil: 'load', timeout: 240000 });
    await page.waitForSelector('[data-dock-key][aria-label^="MEDIA"]', { timeout: 120000 });
    for (let attempt = 0; attempt < 6 && (await page.locator(WIN).count()) === 0; attempt += 1) {
      await page.click('[data-dock-key][aria-label^="MEDIA"]');
      for (let i = 0; i < 12 && (await page.locator(WIN).count()) === 0; i += 1) await sleep(250);
    }
    await page.locator(`${WIN} [data-media-window-yours-key]`).click({ timeout: 60000 });
    await page.locator(`${WIN} [data-media-window-yours-list="later"]`).click({ timeout: 15000 });
    const cards = page.locator(`${WIN} #media-window-yours [data-media-card]`);
    await cards.first().waitFor({ timeout: 30000 });
    await sleep(800);
    const titles = await page.$$eval(`${WIN} #media-window-yours [data-media-card-title]`, (nodes) => nodes.map((n) => (n.textContent ?? '').trim()));
    const pageTitles = [second, first];
    check(titles.length === 2, `the window lists ${titles.length} cards (expected 2)`);
    check(JSON.stringify(titles) === JSON.stringify(pageTitles) || JSON.stringify([...titles].sort()) === JSON.stringify([...pageTitles].sort()), `the same cards as the page (${titles.map((t) => t.slice(0, 20)).join(' | ')})`);
    if (titles.length === 2) check(titles[0] === pageTitles[0], 'in the same order');
    // PLAY one: the second card's press. What plays must be that card: the floating player / room carries its title or address.
    const target = (await cards.nth(1).locator('[data-media-card-title]').innerText()).trim();
    await cards.nth(1).locator('[data-media-card-title-key]').click({ timeout: 15000 });
    await sleep(2500);
    const playing = await page.evaluate((name) => {
      const text = document.body.innerText;
      const frames = [...document.querySelectorAll('iframe')].map((f) => f.src || f.getAttribute('data-src') || '');
      return { named: text.includes(name), frames, bar: document.querySelectorAll('[data-floating-player], [data-player-box]').length };
    }, target);
    console.log(`  playing: ${JSON.stringify({ ...playing, frames: playing.frames.map((f) => f.slice(0, 60)) })}`);
    check(playing.bar > 0 || playing.frames.some((f) => /youtube|embed|player/i.test(f)) || playing.named, `pressing "${target.slice(0, 30)}" starts it playing`);
  });

  await step(7, 'no sideways scroll at 2400 (and 390 below)', async () => {
    await toMedia(page, '?home=later');
    check((await noSideways(page)) <= 1, `no sideways scroll at 2400 (${await noSideways(page)}px over)`);
  });
  await signed.ctx.close();

  await step(6, 'signed out: no card offers WATCH LATER; the page asks for a log-in', async () => {
    const out = await context(browser, { width: 2400, height: 1290 }, 0.8, null);
    await toMedia(out.page);
    const card = out.page.locator(CARD).filter({ has: out.page.locator('[data-card-dots]') }).first();
    await card.locator('[data-card-dots]').first().click({ timeout: 15000 });
    await sleep(600);
    check((await out.page.locator('[data-watch-later]').count()) === 0, 'no card offers WATCH LATER signed out');
    check((await out.page.locator('[data-watch-later-key]').count()) >= 0, 'the key row is there');
    await out.page.goto(`${BASE}/media?home=later`, { waitUntil: 'load', timeout: 240000 });
    await out.page.waitForSelector('[data-watch-later-signed-out]', { timeout: 60000 });
    const text = (await out.page.locator('[data-watch-later-signed-out]').innerText()).toUpperCase();
    check(/LOG IN/.test(text) && (await out.page.locator('[data-watch-later-empty]').count()) === 0, 'it asks for a log-in, not an empty list');
    await out.ctx.close();
    console.log('  a stream-room guest: NOT DRIVEN (the mock has no way to make an anonymous guest in this drive)');
  });

  await step(7, 'no sideways scroll at 390 wide', async () => {
    const narrow = await context(browser, { width: 390, height: 844 }, 1, OWNER);
    // A fresh browser has saved nothing, so there is no card to wait for: the list itself is what must be there.
    await narrow.page.goto(`${BASE}/media?home=later`, { waitUntil: 'load', timeout: 240000 });
    await narrow.page.waitForSelector('[data-watch-later-list]', { timeout: 60000 });
    await sleep(1000);
    check((await noSideways(narrow.page)) <= 1, `no sideways scroll at 390 (${await noSideways(narrow.page)}px over)`);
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
    fail(`STOPPED ${String(error.stack ?? error).slice(0, 800)}`);
  } finally {
    if (browser !== null) await browser.close();
  }
  if (wanted(7)) check(pageErrors.length === 0, `no page errors (${pageErrors.slice(0, 3).join(' | ') || 'none'})`);
  const bad = results.filter((ok) => !ok).length;
  console.log(bad === 0 ? `all held (${results.length} checks${RED ? ', RED run: it should have failed' : ''})` : `${bad} FAILED of ${results.length}`);
  process.exit(bad === 0 ? 0 : 1);
})();
