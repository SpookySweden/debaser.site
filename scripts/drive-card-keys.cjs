/*
 * R1206-18 (coordinator-1206, 2026-12-06): on a MEDIA window card the keys on the picture (UP NEXT, DOWNLOAD and, since
 * offline push 1, KEEP OFFLINE) stacked down past the picture's middle, where a press plays, and on narrow cards onto the
 * bottom row (the SERIES mark, the length). KEEP OFFLINE now lives in the card's DETAILS (MORE), off the picture.
 *   node Temp/run-mock-drive.cjs scripts/drive-card-keys.cjs [--shots <dir>]
 *
 * Signed in (the mock), the MEDIA window from the dock, narrowed by its left edge from about 760 to about 520 wide:
 *   a. at every width, on every card: no key on the picture covers the picture's middle, and none overlaps the bottom row
 *   b. no KEEP OFFLINE on a card's picture; the card's MORE > DETAILS has it
 *   c. pictures: the window at 760 and 640 in a 1366 screen, and the page at 390 wide: nothing sideways, the keys (tap-sized
 *      there, the phone rule) clear of the bottom row
 */
const assert = require('node:assert/strict');
const { mkdirSync } = require('node:fs');
const { join } = require('node:path');
const { chromium } = require('playwright-core');
const { findChrome } = require('./browser.cjs');

const args = process.argv.slice(2);
const opt = (name, fallback) => (args.includes(name) ? args[args.indexOf(name) + 1] : fallback);
const BASE = opt('--base', 'http://localhost:3362').replace(/\/$/, '');
if (!/^http:\/\/(localhost|127\.0\.0\.1):\d+$/.test(BASE)) throw new Error('Local mock servers only.');
const SHOTS = opt('--shots', join('Temp', 'browse', 'card-keys'));
mkdirSync(SHOTS, { recursive: true });

const WIN = '[data-dock-window="media-medium"]';
const OWNER = { id: 'card-keys-owner', name: 'CARD KEYS' };
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
let passed = 0;
const failed = [];
const pageErrors = [];
const pass = (what) => {
  passed += 1;
  console.log(`  ok  ${what}`);
};

function seed(owner) {
  if (!/^localhost$|^127\.0\.0\.1$/.test(window.location.hostname)) return;
  const at = new Date(Date.now() - 3600000).toISOString();
  window.localStorage.setItem('debaser.lost-account.never.v1', '1');
  window.localStorage.setItem('debaser.tour.v2', 'skipped');
  window.sessionStorage.setItem('debaser.audio.love-buzz.v1', 'skipped');
  if (window.localStorage.getItem('debaser.auth.mock.v1') === null) {
    const user = { id: owner.id, email: `${owner.id}@debaser.site`, displayName: owner.name, createdAt: at, salt: '', secretHash: '', hidden: true };
    window.localStorage.setItem('debaser.auth.mock.v1', JSON.stringify({ users: [user], sessionUserId: owner.id, bannedIds: [] }));
  }
}

async function open(browser, viewport) {
  const context = await browser.newContext({ viewport });
  await context.route((url) => !['localhost', '127.0.0.1'].includes(url.hostname), (route) => route.abort());
  await context.addInitScript(seed, OWNER);
  const page = await context.newPage();
  page.on('pageerror', (error) => pageErrors.push(String(error.message ?? error).split('\n')[0]));
  return { context, page };
}

const cardCount = (page) => page.evaluate((at) => document.querySelectorAll(`${at} [data-media-card]`).length, WIN).catch(() => 0);

async function openMedia(page) {
  await page.goto(`${BASE}/forum`, { waitUntil: 'load', timeout: 180000 });
  await page.waitForSelector('[data-dock-key][aria-label^="MEDIA"]', { timeout: 120000 });
  for (let attempt = 0; attempt < 6 && (await page.locator(WIN).count()) === 0; attempt += 1) {
    await page.click('[data-dock-key][aria-label^="MEDIA"]');
    for (let i = 0; i < 12 && (await page.locator(WIN).count()) === 0; i += 1) await sleep(250);
  }
  for (let i = 0; i < 160 && (await cardCount(page)) < 6; i += 1) await sleep(250);
  assert.ok((await cardCount(page)) >= 6, 'the MEDIA window opens with cards');
  // The keys on the cards are drawn once the account is read: wait for a DOWNLOAD key.
  await page.waitForSelector(`${WIN} [data-media-card-key="download"]`, { timeout: 30000 });
  await sleep(800);
}

/** Drags the window's left edge from `from` to `to` px inside its frame (as drive-media-window.cjs does). */
async function edge(page, from, to) {
  const frame = await page.$eval(WIN, (node) => node.getBoundingClientRect().toJSON());
  const y = frame.top + frame.height / 2;
  await page.mouse.move(frame.left + from, y);
  await page.mouse.down();
  await page.mouse.move(frame.left + from + (to - from) / 2, y, { steps: 4 });
  await page.mouse.move(frame.left + to, y, { steps: 4 });
  await page.mouse.up();
  await sleep(700);
}

/**
 * Every card's keys on the picture against its middle and its bottom row. A key is every drawn box inside the picture's top
 * row of keys (`[data-media-card-key]` and what it holds): its middle is the picture's centre point.
 */
const measure = (page) =>
  page.evaluate((at) => {
    const drawn = (node) => {
      const box = node.getBoundingClientRect();
      const style = getComputedStyle(node);
      return box.width > 0.5 && box.height > 0.5 && style.display !== 'none' && style.visibility !== 'hidden' ? box : null;
    };
    const meets = (a, b) => Math.min(a.right, b.right) - Math.max(a.left, b.left) > 0.5 && Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 0.5;
    const frame = document.querySelector(at);
    const cards = [...frame.querySelectorAll('[data-media-card]')];
    const bad = [];
    let keyed = 0;
    let lowest = 0;
    for (const card of cards) {
      const press = card.querySelector('[data-media-card-press]');
      if (press === null) continue;
      const picture = press.parentElement.getBoundingClientRect();
      const middle = { x: picture.left + picture.width / 2, y: picture.top + picture.height / 2 };
      const foot = card.querySelector('[data-media-card-foot]');
      const footBox = foot === null ? null : drawn(foot);
      const keys = [...card.querySelectorAll('[data-media-card-key], [data-media-card-key] *')].map((node) => ({ node, box: drawn(node) })).filter((one) => one.box !== null);
      if (keys.length > 0) keyed += 1;
      for (const { node, box } of keys) {
        lowest = Math.max(lowest, (box.bottom - picture.top) / picture.height);
        const overMiddle = box.left <= middle.x && box.right >= middle.x && box.top <= middle.y && box.bottom >= middle.y;
        const overFoot = footBox !== null && meets(box, footBox);
        if (overMiddle || overFoot) {
          bad.push({ card: card.getAttribute('data-media-card'), what: [overMiddle ? 'the middle' : '', overFoot ? 'the bottom row' : ''].filter(Boolean).join(' and '), key: `${node.tagName.toLowerCase()}${[...node.attributes].map((one) => `[${one.name}]`).join('')} ${(node.innerText ?? '').trim().slice(0, 40)}`, box: [Math.round(box.top - picture.top), Math.round(box.bottom - picture.top)], picture: Math.round(picture.height) });
          break;
        }
      }
    }
    const keepOnPicture = [...frame.querySelectorAll('[data-media-card-key] [data-keep-thing], [data-media-card-key] [data-web-keep] *')].filter((node) => drawn(node) !== null).length;
    return { width: Math.round(frame.getBoundingClientRect().width), cards: cards.length, keyed, bad, keepOnPicture, card: Math.round(cards[0]?.getBoundingClientRect().width ?? 0), lowest: Math.round(lowest * 100) };
  }, WIN);

async function run(browser) {
  const { context, page } = await open(browser, { width: 1366, height: 900 });
  await openMedia(page);

  // a. 760 down to about 520, 60 px at a time.
  const widths = [];
  for (let step = 0; step < 6; step += 1) {
    const now = await measure(page);
    widths.push(`${now.width} (cards ${now.card}, keys to ${now.lowest}% down)`);
    assert.ok(now.keyed >= 3, `at ${now.width}: cards with keys on their pictures to measure (${now.keyed} of ${now.cards})`);
    assert.deepEqual(now.bad, [], `at ${now.width}: no key on a picture covers its middle or its bottom row`);
    assert.equal(now.keepOnPicture, 0, `at ${now.width}: no KEEP OFFLINE on a card's picture`);
    if (now.width >= 740 && now.width <= 780) await page.screenshot({ path: join(SHOTS, 'card-keys-760-1366.png') });
    if (now.width >= 620 && now.width <= 660) await page.screenshot({ path: join(SHOTS, 'card-keys-640-1366.png') });
    if (now.width <= 540) break;
    await edge(page, 1, 61);
  }
  const last = await measure(page);
  assert.ok(last.width <= 560, `the walk reached about 520 (${widths.join(', ')})`);
  pass(`a. the window at ${widths.join(', ')}: no key on any card's picture covers its middle (where a press plays) or its bottom row`);

  // b. KEEP OFFLINE in the card's DETAILS.
  const card = page.locator(`${WIN} [data-media-card]:has([data-media-card-key="download"])`).first();
  await card.scrollIntoViewIfNeeded();
  await card.locator('[data-media-card-menu-key]').click();
  await card.locator('[data-media-menu-item="details"]').click();
  const keep = page.locator('[role="dialog"] [data-keep-thing], [data-popout-window] [data-keep-thing]');
  await keep.first().waitFor({ timeout: 15000 });
  pass('b. no KEEP OFFLINE on the cards\' pictures; a card\'s MORE > DETAILS has it');
  await page.keyboard.press('Escape');
  await context.close();

  // c. The page at 390 wide: the window opens and nothing scrolls sideways.
  const narrow = await open(browser, { width: 390, height: 844 });
  await openMedia(narrow.page);
  const sideways = await narrow.page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  await narrow.page.screenshot({ path: join(SHOTS, 'card-keys-390.png') });
  const small = await measure(narrow.page);
  // Below 640 wide every key is tap-sized (PLATE's max-sm:min-h-tap, 44 px), the site's phone rule, kept: phones get the 1280
  // desktop today (layout.tsx), so this width is held to the bottom row and nothing sideways, and the keys' reach is said.
  assert.deepEqual(small.bad.filter((one) => one.what.includes('bottom row')), [], 'at 390: no key overlaps a picture\'s bottom row');
  assert.ok(sideways <= 1, `at 390: nothing scrolls sideways (${sideways} px)`);
  pass(`c. at 390 wide (window ${small.width}, cards ${small.card}): the tap-sized keys reach ${small.lowest}% down, clear of the bottom row; nothing sideways`);
  await narrow.context.close();
}

(async () => {
  let browser = null;
  try {
    browser = await chromium.launch({ executablePath: findChrome(), headless: true, args: ['--no-first-run', '--mute-audio'] });
    await run(browser);
  } catch (error) {
    failed.push(String(error.message ?? error).split('\n')[0]);
    console.log(`  STOPPED ${String(error.stack ?? error).slice(0, 1600)}`);
  } finally {
    if (browser !== null) await browser.close();
  }
  for (const line of pageErrors.slice(0, 8)) console.log(`  page error: ${line}`);
  console.log(`\n${passed} passed, ${failed.length} failed. Pictures in ${SHOTS}`);
  for (const what of failed) console.log(`  failed: ${what}`);
  process.exitCode = failed.length === 0 ? 0 : 1;
})();
