/*
 * THE FOLD KEY KEEPS YOUR PLACE (Luke, 2026-12-25: "tabs like the media tab here should have a collapse button, which saves
 * your place"). A real Chrome on a mock site, signed in, at his screen size (1906 x 1025). Folded is out of sight and at rest,
 * never closed; the dock's button, or whatever opens the window on something new, brings it back as it was.
 *   1 every window with a dock button: the fold key, the dock button both ways, the × closes
 *   2 MEDIA: size, spot, words, filters and scroll the same    3 MEDIA: an open title stays open
 *   4 a folded MEDIA asks the network for nothing              5 SEARCH: words and results; a hidden dock button; Ctrl+K
 *   6 ESC leaves a folded window alone                         7 a folded window is out of its group's drags
 *   8 folded filled, it comes back filled                      9 after a reload a folded window is shut
 *  10 the top bar's MODULOS word brings it back               11 an ARCADE game alone waits
 *  12 phone width: nothing scrolls sideways
 *
 *   node Temp/run-mock-drive.cjs scripts/drive-window-fold.cjs [--only 2,4] [--shots <folder>]
 */
const { chromium } = require('playwright-core');
const { mkdirSync } = require('node:fs');
const { join } = require('node:path');
const { findChrome } = require('./browser.cjs');

const args = process.argv.slice(2);
const after = (flag, fallback) => (args.includes(flag) ? args[args.indexOf(flag) + 1] : fallback);
const BASE = after('--base', 'http://localhost:3362');
const SHOTS = after('--shots', 'Temp/shots/window-fold');
const ONLY = args.includes('--only') ? new Set(after('--only', '').split(',').map(Number)) : null;
const BIG = { width: 1906, height: 1025 };
const sleep = (ms) => new Promise((done) => setTimeout(done, ms));
const win = (id) => `[data-dock-window="${id}"]`;
const MEDIA = win('media-medium');
const PLAYER_HOSTS = /^https:\/\/(www\.youtube-nocookie\.com|www\.youtube\.com|player\.vimeo\.com|player\.twitch\.tv|tilvids\.com|[^/]*peertube[^/]*|archive\.org\/(embed|download))\//;

/** Every window that has a dock button: the button's key, the window's name on the page, and how it is opened. */
const WINDOWS = [
  { key: 'media', id: 'media-medium', dock: true },
  { key: 'forum', id: 'forum', dock: true },
  { key: 'account', id: 'account-window', dock: true },
  { key: 'modules', id: 'modules', dock: true },
  { key: 'arcade', id: 'arcade', address: 'arcade=1' },
  { key: 'music', id: 'music', address: 'music=1' },
  { key: 'queue', id: 'queue', address: 'queues=1' },
  { key: 'history', id: 'history', address: 'history=1' },
  { key: 'desk', id: 'desk', address: 'desk=1' },
  { key: 'search', id: 'search', address: 'search=1' },
];

let passed = 0;
let failed = 0;
const check = (ok, what, detail = '') => {
  if (ok) passed += 1;
  else failed += 1;
  console.log(`  ${ok ? 'ok  ' : 'FAIL'} ${what}${detail ? ` :: ${detail}` : ''}`);
};
const pageErrors = [];

/** Signed in on the mock, past the first-visit windows, the DESK not opening by itself. */
function seed() {
  if (window.localStorage.getItem('fold-seeded') !== null) return;
  window.localStorage.setItem('fold-seeded', '1');
  window.localStorage.setItem('debaser.lost-account.never.v1', '1');
  window.localStorage.setItem('debaser.tour.v2', 'skipped');
  window.localStorage.setItem('debaser.desk.auto.v1', '0');
  const at = new Date().toISOString();
  window.localStorage.setItem(
    'debaser.auth.mock.v1',
    JSON.stringify({ users: [{ id: 'drive-fold', email: 'drive-fold@debaser.site', displayName: 'DRIVE FOLD', createdAt: at, salt: '', secretHash: '', hidden: false }], bannedIds: [], sessionUserId: 'drive-fold' }),
  );
}

async function shutFirstLook(page) {
  const privacy = page.locator('[data-dock-window="privacy-first-look"]').getByRole('button', { name: /^Close / });
  for (let i = 0; i < 6 && (await privacy.count()) === 0; i += 1) await sleep(250);
  if ((await privacy.count()) > 0) await privacy.first().click().catch(() => undefined);
}

async function fresh(browser, { size = BIG, address = '' } = {}) {
  const context = await browser.newContext({ viewport: size });
  await context.addInitScript(seed);
  await context.route(PLAYER_HOSTS, (route) => (route.request().resourceType() === 'document' ? route.fulfill({ status: 200, contentType: 'text/html', body: '<!doctype html><title>player</title>' }) : route.abort()));
  const page = await context.newPage();
  page.on('pageerror', (error) => pageErrors.push(error.message.split('\n')[0]));
  await page.goto(`${BASE}/forum${address ? `?${address}` : ''}`, { waitUntil: 'load', timeout: 120000 });
  await page.waitForSelector('[data-dock-key="modules"]', { timeout: 90000 });
  await shutFirstLook(page);
  return { context, page };
}

const state = (page, id) =>
  page.evaluate((selector) => {
    const node = document.querySelector(selector);
    if (node === null) return null;
    const rect = node.getBoundingClientRect();
    return {
      box: { x: Math.round(rect.left), y: Math.round(rect.top), w: Math.round(rect.width), h: Math.round(rect.height) },
      folded: node.getAttribute('data-minimized') === 'true',
      inert: node.hasAttribute('inert'),
      seen: [node, ...node.querySelectorAll('*')].filter((each) => getComputedStyle(each).visibility !== 'hidden' && each.getClientRects().length > 0).length,
    };
  }, win(id));

const tile = (page, key) =>
  page.evaluate((key) => {
    const button = document.querySelector(`[data-dock-key="${key}"]`);
    if (button === null) return null;
    const bar = button.parentElement.querySelector('.dock-lit');
    return { name: button.getAttribute('aria-label'), pressed: button.getAttribute('aria-pressed'), lit: bar.getAttribute('data-on'), pattern: getComputedStyle(bar).backgroundImage !== 'none' };
  }, key);

const same = (a, b) => a !== null && b !== null && ['x', 'y', 'w', 'h'].every((key) => Math.abs(a[key] - b[key]) <= 1);
const say = (s) => (s === null ? 'no window' : `${s.box.w}x${s.box.h} at ${s.box.x},${s.box.y}${s.folded ? ' folded' : ''}`);

async function until(page, id, test, tries = 60) {
  let now = null;
  for (let i = 0; i < tries; i += 1) {
    now = await state(page, id);
    if (test(now)) break;
    await sleep(200);
  }
  return now;
}

const pressDock = async (page, key) => {
  await page.click(`[data-dock-key="${key}"]`);
  await sleep(450);
  await page.mouse.move(4, 500);
};
const foldKey = async (page, id) => {
  await page.click(`${win(id)} [data-window-fold]`);
  await sleep(450);
  await page.mouse.move(4, 500);
};

async function openByDock(page, key, id) {
  for (let attempt = 0; attempt < 6 && (await state(page, id)) === null; attempt += 1) {
    await page.click(`[data-dock-key="${key}"]`);
    await until(page, id, (s) => s !== null, 12);
  }
  await sleep(700);
  await page.mouse.move(4, 500);
}

async function drag(page, from, to) {
  await page.mouse.move(from.x, from.y);
  await page.mouse.down();
  await page.mouse.move((from.x + to.x) / 2, (from.y + to.y) / 2, { steps: 4 });
  await page.mouse.move(to.x, to.y, { steps: 4 });
  await page.mouse.up();
  await sleep(300);
}
async function moveWindow(page, id, x, y) {
  const s = await state(page, id);
  await drag(page, { x: s.box.x + 60, y: s.box.y + 14 }, { x: x + 60, y: y + 14 });
}

const mediaPlace = (page) =>
  page.evaluate((selector) => {
    const root = document.querySelector(selector);
    const area = root.querySelector('[data-media-window-scroll]');
    return {
      words: root.querySelector('[data-media-window-search] input').value,
      filters: root.querySelector('[data-media-window-filters-key]').getAttribute('aria-expanded'),
      scroll: Math.round(area.scrollTop),
      cards: [...area.querySelectorAll('[data-media-card]')].map((card) => card.getAttribute('data-media-card')).join(' '),
      title: root.querySelector('[data-media-window-title]')?.getAttribute('data-media-window-title') ?? null,
    };
  }, MEDIA);
const cardsThere = (page) => page.waitForFunction((selector) => document.querySelectorAll(`${selector} [data-media-card]`).length >= 6, MEDIA, { timeout: 60000 }).catch(() => undefined);

const WORDS = 'fake title over a real';
async function searchMedia(page) {
  await page.mouse.move(4, 500);
  await page.fill(`${MEDIA} [data-media-window-search] input`, WORDS);
  await page.press(`${MEDIA} [data-media-window-search] input`, 'Enter');
  // Settled: the same cards for a second and a half.
  let seen = '';
  for (let i = 0, still = 0; i < 100 && still < 6; i += 1) {
    const now = await mediaPlace(page);
    still = now.cards === seen && seen !== '' ? still + 1 : 0;
    seen = now.cards;
    await sleep(250);
  }
}

const steps = [];
const step = (n, what, run) => steps.push({ n, what, run });

step(1, 'every window with a dock button folds, comes back from the dock and closes', async (browser) => {
  for (const each of WINDOWS) {
    const { context, page } = await fresh(browser, { address: each.address });
    if (each.dock) await openByDock(page, each.key, each.id);
    const open = await until(page, each.id, (s) => s !== null);
    if (open === null) {
      check(false, `${each.key}: it opens`);
      await context.close();
      continue;
    }
    await sleep(900);
    const before = await state(page, each.id);
    check((await page.$(`${win(each.id)} [data-window-fold]`)) !== null, `${each.key}: a fold key in its title line`);
    if ((await page.$(`${win(each.id)} [data-window-fold]`)) === null) {
      await context.close();
      continue;
    }
    await foldKey(page, each.id);
    const away = await state(page, each.id);
    check(away !== null && away.folded && away.inert && away.seen === 0, `${each.key}: folded, still there, nothing of it seen or reached`, JSON.stringify(away && { folded: away.folded, inert: away.inert, seen: away.seen }));
    const lit = await tile(page, each.key);
    check(lit !== null && lit.lit === 'folded' && lit.pressed === 'false' && lit.pattern && /FOLDED/.test(lit.name), `${each.key}: its dock button says folded, by its broken bar and its name`, JSON.stringify(lit));
    if (each.key === 'media') await page.screenshot({ path: join(SHOTS, 'fold-1-folded.png') });
    await pressDock(page, each.key);
    const back = await state(page, each.id);
    check(back !== null && !back.folded && same(back.box, before.box), `${each.key}: the dock button brings it back where and as it was`, `${say(back)} for ${say(before)}`);
    // A button unticked in MODULES stands only while its window is folded: with the window back, there is none to press.
    if (each.dock) {
      await pressDock(page, each.key);
      const again = await state(page, each.id);
      check(again !== null && again.folded, `${each.key}: the dock button of the open window folds it`, say(again));
      await pressDock(page, each.key);
    } else check((await tile(page, each.key)) === null, `${each.key}: back, its unticked button is gone again`);
    await page.click(`${win(each.id)} [data-window-key="close"]`);
    await sleep(600);
    check((await state(page, each.id)) === null, `${each.key}: the × closes it`);
    const shut = await tile(page, each.key);
    check(shut === null || (shut.lit === null && !/FOLDED|OPEN/.test(shut.name)), `${each.key}: and its button reads shut`, JSON.stringify(shut));
    await context.close();
  }
});

step(2, 'MEDIA comes back with its size, spot, words, filters and scroll', async (browser) => {
  const { context, page } = await fresh(browser);
  await openByDock(page, 'media', 'media-medium');
  await cardsThere(page);
  await moveWindow(page, 'media-medium', 940, 150);
  await searchMedia(page);
  await page.click(`${MEDIA} [data-media-window-filters-key]`);
  await sleep(500);
  await page.$eval(`${MEDIA} [data-media-window-scroll]`, (node) => node.scrollTo(0, 260));
  await sleep(900);
  const box = (await state(page, 'media-medium')).box;
  const before = await mediaPlace(page);
  check(before.words === WORDS && before.filters === 'true' && before.scroll > 100, 'searched, filters open, scrolled down', JSON.stringify({ ...before, cards: before.cards.split(' ').length }));
  await page.screenshot({ path: join(SHOTS, 'fold-2-before.png') });
  for (const how of ['the fold key', 'the dock button']) {
    if (how === 'the fold key') await foldKey(page, 'media-medium');
    else await pressDock(page, 'media');
    await sleep(2500);
    check((await state(page, 'media-medium')).folded, `folded by ${how}`);
    await pressDock(page, 'media');
    await sleep(900);
    const back = await state(page, 'media-medium');
    const now = await mediaPlace(page);
    check(!back.folded && same(back.box, box), `${how}: same size and spot`, say(back));
    check(now.words === before.words && now.filters === before.filters, `${how}: same words and filters`, `${now.words} / ${now.filters}`);
    check(Math.abs(now.scroll - before.scroll) <= 2, `${how}: same scroll`, `${now.scroll} for ${before.scroll}`);
    check(now.cards.startsWith(before.cards), `${how}: the same cards`, `${now.cards.split(' ').length} for ${before.cards.split(' ').length}`);
  }
  await page.screenshot({ path: join(SHOTS, 'fold-3-back.png') });
  await context.close();
});

step(3, 'MEDIA comes back with the title that was open', async (browser) => {
  const { context, page } = await fresh(browser);
  await openByDock(page, 'media', 'media-medium');
  await cardsThere(page);
  const card = page.locator(`${MEDIA} [data-media-card]`).filter({ hasText: 'MOCK SHOW' }).first();
  await card.locator('[data-media-card-title-key]').click();
  await page.waitForSelector(`${MEDIA} [data-media-window-title]`, { timeout: 30000 }).catch(() => undefined);
  await sleep(900);
  const before = (await mediaPlace(page)).title;
  check(before !== null, 'a title is open', String(before));
  await foldKey(page, 'media-medium');
  await sleep(1000);
  await pressDock(page, 'media');
  const now = (await mediaPlace(page)).title;
  check(now === before, 'and is still open', String(now));
  await context.close();
});

step(4, 'a folded MEDIA asks the network for nothing', async (browser) => {
  const { context, page } = await fresh(browser);
  let heard = null;
  page.on('request', (request) => {
    if (heard === null) return;
    const url = new URL(request.url());
    // The dev server's own wiring is not the window's.
    if (url.pathname.startsWith('/_next/') || url.protocol === 'data:' || url.protocol === 'blob:') return;
    heard.push(`${url.origin === new URL(BASE).origin ? '' : url.origin}${url.pathname}`);
  });
  const listen = async (ms) => {
    heard = [];
    await sleep(ms);
    const out = heard;
    heard = null;
    return out;
  };
  await sleep(3000);
  // What the page asks for with the window shut: none of that is the window's doing.
  const shut = new Set(await listen(35000));
  await openByDock(page, 'media', 'media-medium');
  await cardsThere(page);
  await searchMedia(page);
  await page.$eval(`${MEDIA} [data-media-window-scroll]`, (node) => node.scrollTo(0, node.scrollHeight - node.clientHeight - 300));
  await sleep(2500);
  await foldKey(page, 'media-medium');
  await sleep(5000);
  const before = (await mediaPlace(page)).cards.split(' ').length;
  const asked = (await listen(35000)).filter((url) => !shut.has(url));
  check(asked.length === 0, 'nothing asked for in 35 seconds folded', asked.slice(0, 12).join(' | '));
  check((await mediaPlace(page)).cards.split(' ').length === before, 'and no more cards read', String(before));
  // Even the foot of the list coming into view reads nothing while it rests.
  heard = [];
  await page.$eval(`${MEDIA} [data-media-window-scroll]`, (node) => node.scrollTo(0, node.scrollHeight));
  await sleep(4000);
  check((await mediaPlace(page)).cards.split(' ').length === before, 'not even with its foot in view', String((await mediaPlace(page)).cards.split(' ').length));
  await context.close();
});

step(5, 'SEARCH keeps its words; its hidden button stands while it is folded; Ctrl+K brings it back', async (browser) => {
  const { context, page } = await fresh(browser, { address: 'search=1' });
  await until(page, 'search', (s) => s !== null);
  await sleep(1200);
  check((await page.$('[data-dock-key="search"]')) === null, 'SEARCH has no dock button unless ticked');
  await page.fill('#site-search-box', 'mock');
  await sleep(2500);
  const read = () =>
    page.evaluate(() => {
      const root = document.querySelector('[data-dock-window="search"]');
      const area = [...root.querySelectorAll('*')].find((each) => each.scrollHeight > each.clientHeight + 40 && /auto|scroll/.test(getComputedStyle(each).overflowY));
      return { words: root.querySelector('#site-search-box').value, scroll: area ? Math.round(area.scrollTop) : null, text: root.textContent.length };
    });
  await page.evaluate(() => {
    const root = document.querySelector('[data-dock-window="search"]');
    [...root.querySelectorAll('*')].find((each) => each.scrollHeight > each.clientHeight + 40 && /auto|scroll/.test(getComputedStyle(each).overflowY))?.scrollTo(0, 140);
  });
  await sleep(600);
  const before = await read();
  await foldKey(page, 'search');
  check((await page.$('[data-dock-key="search"]')) !== null, 'folded, its button stands on the dock');
  await pressDock(page, 'search');
  const back = await read();
  check(back.words === 'mock' && back.scroll === before.scroll && back.text === before.text, 'the same words, results and place', `${JSON.stringify(back)} for ${JSON.stringify(before)}`);
  check((await page.$('[data-dock-key="search"]')) === null, 'back, the unticked button is gone again');
  await foldKey(page, 'search');
  await page.keyboard.press('Control+k');
  await sleep(700);
  const keyed = await state(page, 'search');
  check(keyed !== null && !keyed.folded, 'Ctrl+K brings it back rather than closing it', say(keyed));
  check((await read()).words === 'mock', 'with its words');
  check(await page.evaluate(() => document.activeElement?.id === 'site-search-box'), 'and the keyboard in its box');
  await context.close();
});

step(6, 'ESC closes the front window that is in sight, never a folded one', async (browser) => {
  const { context, page } = await fresh(browser);
  await openByDock(page, 'forum', 'forum');
  await openByDock(page, 'media', 'media-medium');
  await foldKey(page, 'media-medium');
  await page.evaluate(() => document.activeElement?.blur());
  await page.keyboard.press('Escape');
  await sleep(600);
  check((await state(page, 'forum')) === null, 'ESC closed FORUM, which was in sight');
  await page.keyboard.press('Escape');
  await sleep(600);
  const media = await state(page, 'media-medium');
  check(media !== null && media.folded, 'and left the folded MEDIA alone', say(media));
  await context.close();
});

step(7, 'a folded window is out of its group', async (browser) => {
  const { context, page } = await fresh(browser);
  await openByDock(page, 'forum', 'forum');
  // Moved first: ACCOUNT opens over FORUM's title line, and would take the drag.
  await moveWindow(page, 'forum', 300, 150);
  await openByDock(page, 'account', 'account-window');
  const forum = (await state(page, 'forum')).box;
  await moveWindow(page, 'account-window', forum.x + forum.w + 4, 152);
  const joined = (await state(page, 'account-window')).box;
  check(joined.x === forum.x + forum.w, 'the two are snapped', `${joined.x} against ${forum.x + forum.w}`);
  await foldKey(page, 'account-window');
  await moveWindow(page, 'forum', 200, 300);
  check(!same((await state(page, 'forum')).box, forum), 'FORUM drags');
  check(same((await state(page, 'account-window')).box, joined), 'without the folded ACCOUNT');
  await pressDock(page, 'account');
  const back = (await state(page, 'account-window')).box;
  check(same(back, joined), 'which comes back where it was', JSON.stringify(back));
  const moved = (await state(page, 'forum')).box;
  await moveWindow(page, 'forum', moved.x + 60, moved.y);
  check(same((await state(page, 'account-window')).box, joined), 'and, no longer touching, stays where it is when FORUM moves');
  await context.close();
});

step(8, 'folded while filled, it comes back filled, the old size still waiting', async (browser) => {
  const { context, page } = await fresh(browser);
  await openByDock(page, 'media', 'media-medium');
  await moveWindow(page, 'media-medium', 940, 150);
  const home = (await state(page, 'media-medium')).box;
  await page.click(`${MEDIA} [data-window-maximise]`);
  await sleep(600);
  const full = (await state(page, 'media-medium')).box;
  await foldKey(page, 'media-medium');
  await pressDock(page, 'media');
  check(same((await state(page, 'media-medium')).box, full), 'back filled');
  await page.click(`${MEDIA} [data-window-maximise]`);
  await sleep(600);
  check(same((await state(page, 'media-medium')).box, home), 'and the fill key gives the old size', say(await state(page, 'media-medium')));
  await context.close();
});

step(9, 'after a reload a folded window is shut, and opens where it was', async (browser) => {
  const { context, page } = await fresh(browser);
  await openByDock(page, 'media', 'media-medium');
  await moveWindow(page, 'media-medium', 940, 150);
  const home = (await state(page, 'media-medium')).box;
  await foldKey(page, 'media-medium');
  await sleep(1800);
  await page.reload({ waitUntil: 'load', timeout: 120000 });
  await page.waitForSelector('[data-dock-key="media"]', { timeout: 90000 });
  await sleep(3000);
  check((await state(page, 'media-medium')) === null, 'nothing pops up');
  const lit = await tile(page, 'media');
  check(lit.lit === null, 'its button reads shut', JSON.stringify(lit));
  await openByDock(page, 'media', 'media-medium');
  const now = await state(page, 'media-medium');
  check(!now.folded && same(now.box, home), 'pressed, it opens in its old spot and size', say(now));
  await context.close();
});

step(10, "the top bar's MODULOS word brings the folded MODULES back", async (browser) => {
  const { context, page } = await fresh(browser);
  await openByDock(page, 'modules', 'modules');
  await foldKey(page, 'modules');
  await page.click('[data-tour="modulos"]');
  await sleep(700);
  const now = await state(page, 'modules');
  check(now !== null && !now.folded, 'it comes back rather than closing', say(now));
  await context.close();
});

step(11, 'an ARCADE game played alone waits while folded', async (browser) => {
  const { context, page } = await fresh(browser, { address: 'arcade=1' });
  await until(page, 'arcade', (s) => s !== null);
  await sleep(1500);
  await page.locator(`${win('arcade')} button`).filter({ hasText: 'PLAY SOLO' }).last().click();
  await sleep(1500);
  const court = () => page.$$eval(`${win('arcade')} span[style*="top"]`, (nodes) => nodes.map((node) => node.getAttribute('style')).join(' '));
  const playing = await court();
  await sleep(700);
  check(playing !== '' && (await court()) !== playing, 'the duel is running', playing.slice(0, 80));
  await foldKey(page, 'arcade');
  await sleep(400);
  const held = await court();
  await sleep(2000);
  check((await court()) === held, 'folded, it holds still');
  await pressDock(page, 'arcade');
  await sleep(900);
  check((await court()) !== held, 'back, it goes on');
  await context.close();
});

step(12, 'phone width: no sideways scroll, no fold key on a sheet', async (browser) => {
  const { context, page } = await fresh(browser, { size: { width: 390, height: 800 }, address: 'mediawin=1' });
  await until(page, 'media-medium', (s) => s !== null);
  await sleep(1200);
  const wide = await page.evaluate(() => document.documentElement.scrollWidth);
  check(wide <= 390, 'nothing scrolls sideways', String(wide));
  check((await page.$(`${MEDIA} [data-window-fold]`)) === null, 'and the sheet has no fold key');
  await context.close();
});

(async () => {
  mkdirSync(SHOTS, { recursive: true });
  const browser = await chromium.launch({ executablePath: findChrome(), headless: true });
  for (const { n, what, run } of steps) {
    if (ONLY !== null && !ONLY.has(n)) continue;
    console.log(`${n}. ${what}`);
    try {
      await run(browser);
    } catch (error) {
      check(false, `step ${n} stopped`, error.message.split('\n')[0]);
    }
  }
  await browser.close();
  check(pageErrors.length === 0, 'no page errors', pageErrors.slice(0, 5).join(' | '));
  console.log(`\ndrive-window-fold: ${passed} ok, ${failed} failed`);
  process.exit(failed === 0 ? 0 : 1);
})();
