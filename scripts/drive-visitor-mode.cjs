/*
 * VISITOR / OPERATOR (SPEC-visitor-operator.md, push 2), driven on a LOCAL mock server only; live hosts are blocked.
 *
 *   node Temp/run-mock-drive.cjs scripts/drive-visitor-mode.cjs              the whole drive
 *   node Temp/run-mock-drive.cjs scripts/drive-visitor-mode.cjs --capture x  only write what OPERATOR draws to
 *                                                                            Temp/shots/operator-x.html, to compare two builds
 *
 * A fresh browser sees COMIC, BOARD, ROOMS, YOU and [ FULL DESKTOP ], from the first paint; the key brings everything and it
 * stays; a browser that has been here, and an older account, see the full desktop; a new account the simple one; PREFERENCES
 * switches both ways; two tabs agree; a room keeps a newcomer's player bar; storage refused is the full desktop; no sideways
 * scroll at 390. Pictures for Luke land in Temp/shots.
 */
const { chromium } = require('playwright-core');
const { mkdirSync, writeFileSync } = require('node:fs');
const { join } = require('node:path');
const { findChrome } = require('./browser.cjs');

const args = process.argv.slice(2);
const opt = (name, fallback) => (args.includes(name) ? args[args.indexOf(name) + 1] : fallback);
const BASE = opt('--base', 'http://localhost:3362');
const CAPTURE = opt('--capture', '');
const OUT = join('Temp', 'shots');
mkdirSync(OUT, { recursive: true });
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
let passed = 0;
let failed = 0;
const check = (ok, what, detail = '') => {
  if (ok) passed += 1;
  else failed += 1;
  console.log(`  ${ok ? 'ok  ' : 'FAIL'} ${what}${detail ? ` :: ${detail}` : ''}`);
};

const OLD = '2026-01-10T12:00:00.000Z';
const NEW = '2027-02-01T12:00:00.000Z';
const account = (createdAt) => ({ id: createdAt === OLD ? 'vm-old' : 'vm-new', name: createdAt === OLD ? 'OLD HAND' : 'NEWCOMER', createdAt });

/**
 * Runs before every page. A newcomer's browser must hold nothing of the site's before its first page draws, so the only keys
 * written for one are test switches (`*.drive`), and "already seeded" is remembered in sessionStorage.
 */
function seed({ who, been, tour, fifth }) {
  window.localStorage.setItem('debaser.mode.drive', '1');
  if (tour) window.localStorage.setItem('debaser.tour.drive', '1');
  if (window.sessionStorage.getItem('vm-seeded') !== null) return;
  window.sessionStorage.setItem('vm-seeded', '1');
  if (been) window.localStorage.setItem('debaser.tour.v2', 'done');
  // A newcomer's browser on its fifth day: four days already counted, today makes five.
  if (fifth) {
    window.localStorage.setItem('debaser.site.mode-start.v1', 'visitor');
    window.localStorage.setItem('debaser.site.visit-days.v1', JSON.stringify(['2027-01-01', '2027-01-02', '2027-01-03', '2027-01-04']));
  }
  if (who === null) return;
  const user = { id: who.id, email: `${who.id}@debaser.site`, displayName: who.name, createdAt: who.createdAt, salt: '', secretHash: '', hidden: true };
  window.localStorage.setItem('debaser.auth.mock.v1', JSON.stringify({ users: [user], sessionUserId: who.id, bannedIds: [] }));
  const profile = { userId: who.id, displayName: who.name, bio: '', tags: [], comments: [], updatedAt: who.createdAt, privacySeen: true };
  window.localStorage.setItem('debaser.profile.mock.v1', JSON.stringify({ version: 1, profiles: { [who.id]: profile } }));
}

async function open(browser, { who = null, been = false, tour = false, fifth = false, width = 1440, height = 900, noScripts = false, blocked = false } = {}) {
  const context = await browser.newContext({ viewport: { width, height } });
  await context.route(/supabase\.(co|in)\/|api\.debaser\.site|\/\/debaser\.site|vercel\.app/, (route) => route.abort());
  // Only the script written into the page runs: what is on screen then is the first paint.
  if (noScripts) await context.route(/\/_next\/.*\.js(\?.*)?$/, (route) => route.abort());
  await context.addInitScript(seed, { who, been, tour, fifth });
  if (blocked) {
    await context.addInitScript(() => {
      Storage.prototype.getItem = Storage.prototype.setItem = () => {
        throw new DOMException('blocked', 'SecurityError');
      };
    });
  }
  const page = await context.newPage();
  return { context, page };
}

/** The page up and the dock woken. */
async function go(page, path = '/forum') {
  await page.goto(`${BASE}${path}`, { waitUntil: 'domcontentloaded', timeout: 240000 });
  await page.locator('[data-dock][data-dock-settled]').waitFor({ timeout: 240000 });
  await sleep(1500);
}

/** What is on screen now. */
function screen(page) {
  return page.evaluate(() => {
    const seen = (element) => {
      const box = element.getBoundingClientRect();
      return box.width > 0 && box.height > 0 && getComputedStyle(element).visibility !== 'hidden';
    };
    const words = (selector) => [...document.querySelectorAll(selector)].filter(seen).map((element) => element.textContent.trim());
    return {
      mark: document.documentElement.getAttribute('data-site-mode'),
      bar: words('nav[aria-label="Modules"] .module-key'),
      dock: words('[data-dock] .dock-word'),
      full: words('[data-visitor-full]').length > 0,
      shelf: words('[data-side-panel] [data-tour="shelf"]').length > 0,
      comms: words('[data-side-panel] [aria-controls="sidebar-comms-list"]').length > 0,
      music: words('[data-tour="music"]').length > 0,
      under: (document.querySelector('[data-site-window="frame"]')?.getBoundingClientRect().bottom ?? 0) > (document.querySelector('[data-dock] nav')?.getBoundingClientRect().top ?? Infinity) + 2,
      emptyLine: [...document.querySelectorAll('[data-side-panel] section')].some((section) => section.querySelector('[aria-controls="sidebar-comms-list"]') !== null && seen(section)),
      path: location.pathname,
      wide: document.documentElement.scrollWidth,
    };
  });
}

const SIMPLE = 'COMIC,BOARD,ROOMS,YOU';
const isSimple = (now) => now.mark === 'visitor' && now.dock.join() === SIMPLE && now.full && now.bar.filter((word) => !word.includes('SEARCH')).join() === SIMPLE && !now.shelf && !now.comms;
const isFull = (now) => now.mark === null && now.dock.includes('OS') && now.dock.includes('MODULES') && !now.full && now.bar.includes('MEDIA') && now.shelf;
const said = (now) => JSON.stringify({ mark: now.mark, bar: now.bar, dock: now.dock, shelf: now.shelf, music: now.music });

/** What OPERATOR draws, for comparing two builds byte for byte. */
async function capture(browser, label) {
  const parts = [];
  for (const [name, options] of [['signed-out', { been: true }], ['old-account', { who: account(OLD), been: true }]]) {
    const { context, page } = await open(browser, options);
    await go(page);
    const html = await page.evaluate(() => ['nav[aria-label="Modules"]', '[data-dock]', '[data-side-panel] [data-tour="shelf"]'].map((selector) => document.querySelector(selector)?.outerHTML ?? `MISSING ${selector}`));
    parts.push(`== ${name}`, ...html);
    await context.close();
  }
  // A regular whose saved MEDIA view is SHELVES: the same chrome, and the same page under it, element by element.
  {
    const { context, page } = await open(browser, { who: account(OLD), been: true });
    await context.addInitScript(() => window.localStorage.setItem('debaser.media.view.v1', 'shelves'));
    await go(page, '/media');
    await sleep(6000);
    const html = await page.evaluate(() => [
      ...['nav[aria-label="Modules"]', '[data-dock]', '[data-side-panel] [data-tour="shelf"]'].map((selector) => document.querySelector(selector)?.outerHTML ?? `MISSING ${selector}`),
      [...document.querySelectorAll('[data-scroll-pane="page"] *')].slice(0, 400).map((element) => `${element.tagName}.${element.getAttribute('class') ?? ''}`).join('\n'),
    ]);
    parts.push('== old-account, SHELVES on /media', ...html);
    await context.close();
  }
  writeFileSync(join(OUT, `operator-${label}.html`), `${parts.join('\n')}\n`);
  console.log(`captured operator-${label}.html (${parts.join('\n').length} bytes)`);
}

async function newcomer(browser) {
  console.log('A fresh browser, signed out');
  const { context, page } = await open(browser);
  await go(page);
  let now = await screen(page);
  check(isSimple(now), 'COMIC, BOARD, ROOMS, YOU on the bar and the dock, FULL DESKTOP at its end; no shelf, no comms', said(now));
  check(!now.music, 'no player bar while nothing has played', said(now));
  check(!now.under && !now.emptyLine, 'the page stands clear of the dock, and no empty COMMS line', JSON.stringify({ under: now.under, emptyLine: now.emptyLine }));
  await page.screenshot({ path: join(OUT, 'newcomer-desktop.png') });

  for (const [word, path] of [['ROOMS', '/stream'], ['BOARD', '/forum'], ['COMIC', '/comic'], ['YOU', '/account']]) {
    await page.locator('[data-dock] .dock-tile', { hasText: word }).click();
    await page.waitForURL((url) => url.pathname === path, { timeout: 120000 }).catch(() => undefined);
    await sleep(1500);
    now = await screen(page);
    check(now.path === path && now.mark === 'visitor', `${word} opens ${path}`, now.path);
  }
  await page.screenshot({ path: join(OUT, 'you-signed-out.png') });
  await go(page, '/media');
  now = await screen(page);
  check(now.path === '/media' && (await page.locator('main').count()) > 0, 'a link to /media still opens MEDIA');

  await go(page);
  check(isSimple(await screen(page)), 'the next visit is still the simple one, though the site has written its keys by now');
  await page.locator('[data-visitor-full]').click();
  await sleep(1500);
  now = await screen(page);
  check(isFull(now), 'FULL DESKTOP brings the whole bar, dock and shelf', said(now));
  check(now.music, 'and the player bar', said(now));
  check(!now.under, 'and the page window moves up clear of the dock, without a reload');
  await page.screenshot({ path: join(OUT, 'full-desktop-pressed.png') });
  await page.reload();
  await go(page);
  check(isFull(await screen(page)), 'and it survives a reload');
  await context.close();
}

async function firstPaint(browser) {
  console.log('The first paint (only the script written into the page runs)');
  for (const [name, options, simple] of [['a newcomer', {}, true], ['a regular', { been: true }, false]]) {
    const { context, page } = await open(browser, { ...options, noScripts: true });
    await page.goto(`${BASE}/forum`, { waitUntil: 'load', timeout: 240000 });
    const now = await screen(page);
    if (simple) check(now.mark === 'visitor' && !now.bar.includes('MEDIA') && !now.shelf && !now.music, `${name}: the full desktop is never painted`, said(now));
    else check(now.mark === null && now.bar.includes('MEDIA') && now.shelf && now.music, `${name}: never the simple one`, said(now));
    await context.close();
  }
}

async function regulars(browser) {
  console.log('Regulars, accounts and storage');
  let { context, page } = await open(browser, { been: true });
  await go(page);
  check(isFull(await screen(page)), 'a browser with the tour mark sees the full desktop');
  await context.close();

  ({ context, page } = await open(browser, { who: account(OLD) }));
  await go(page);
  check(isFull(await screen(page)), 'an older account, on a fresh browser, sees the full desktop');
  await page.evaluate(() => {
    const auth = JSON.parse(localStorage.getItem('debaser.auth.mock.v1'));
    localStorage.setItem('debaser.auth.mock.v1', JSON.stringify({ ...auth, sessionUserId: null }));
  });
  await page.reload();
  await go(page);
  check(isFull(await screen(page)), 'and signing out does not shrink it');
  await context.close();

  ({ context, page } = await open(browser));
  await go(page);
  const simple = isSimple(await screen(page));
  await page.evaluate((who) => {
    const user = { id: who.id, email: `${who.id}@debaser.site`, displayName: who.name, createdAt: who.createdAt, salt: '', secretHash: '', hidden: true };
    localStorage.setItem('debaser.auth.mock.v1', JSON.stringify({ users: [user], sessionUserId: who.id, bannedIds: [] }));
  }, account(OLD));
  await page.reload();
  await go(page);
  check(simple && isFull(await screen(page)), 'a signed-out newcomer who signs in to an older account becomes OPERATOR');
  await context.close();

  ({ context, page } = await open(browser, { blocked: true }));
  await go(page);
  check(isFull(await screen(page)), 'storage refused: the full desktop');
  await context.close();
}

async function newAccount(browser) {
  console.log('A new account, and PREFERENCES');
  const { context, page } = await open(browser, { who: account(NEW) });
  await go(page);
  check(isSimple(await screen(page)), 'an account made since sees the simple desktop');
  await page.locator('[data-dock] .dock-tile', { hasText: 'YOU' }).click();
  await page.waitForURL((url) => url.pathname.startsWith('/profile/'), { timeout: 120000 }).catch(() => undefined);
  await sleep(2500);
  check((await screen(page)).path === '/profile/vm-new' && (await page.locator('[data-account-window-who="account"]').count()) > 0, 'YOU opens your profile with ACCOUNT over it', (await screen(page)).path);
  await page.screenshot({ path: join(OUT, 'you-signed-in.png') });

  await go(page);
  await page.locator('[data-side-panel] button', { hasText: 'SETTINGS' }).first().click();
  await page.locator('[data-side-panel] button', { hasText: 'PREFERENCES' }).first().click();
  const row = page.locator('[data-preferences-mode]');
  await row.waitFor({ timeout: 30000 });
  await row.scrollIntoViewIfNeeded();
  check((await row.getAttribute('data-preferences-mode')) === 'visitor', 'PREFERENCES shows MODE: VISITOR pressed');
  await page.screenshot({ path: join(OUT, 'mode-row.png') });
  await page.locator('[data-mode-choice="operator"]').click();
  await sleep(2500);
  let now = await screen(page);
  check(isFull(now), 'OPERATOR: the full desktop', said(now));
  const saved = () => page.evaluate(() => JSON.parse(localStorage.getItem('debaser.user-settings.mock.v1') ?? '{}')['vm-new']?.settings?.keys?.mode);
  check((await saved()) === 'operator', 'saved to the account', String(await saved()));
  await page.locator('[data-mode-choice="visitor"]').click();
  await sleep(2500);
  now = await screen(page);
  check(isSimple(now), 'and VISITOR goes back to the simple one', said(now));
  check(!now.under, 'the page clear of the dock there too');
  check((await saved()) === 'visitor', 'saved to the account too', String(await saved()));
  await context.close();
}

async function roomAndTabs(browser) {
  console.log('Two tabs, and a newcomer in a room');
  const { context, page } = await open(browser);
  await go(page);
  await page.locator('[data-visitor-full]').click();
  await sleep(2000);
  await page.locator('[data-dock-key="room"]').click();
  await sleep(6000);
  const other = await context.newPage();
  await go(other);
  await other.evaluate(() => localStorage.setItem('debaser.site.mode.v1', 'visitor'));
  await sleep(2500);
  const now = await screen(page);
  check(isSimple(now), 'a mode pressed in one tab is shown in the other', said(now));
  const room = await page.evaluate(() => [...document.querySelectorAll('[data-tour="music"], [data-stream-bar]')].some((element) => element.getBoundingClientRect().height > 0));
  check(room, 'a newcomer in a room has its bar');
  await page.screenshot({ path: join(OUT, 'newcomer-in-a-room.png') });

  // Folding away must never leave a newcomer with no way back: PLAYER and ROOM stand only while there is something folded.
  const tile = (key) => page.locator(`[data-dock-key="${key}"]`);
  const bar = () => page.evaluate(() => [...document.querySelectorAll('[data-tour="music"], [data-stream-bar]')].some((element) => element.getBoundingClientRect().height > 0));
  check((await tile('player').count()) === 0 && (await tile('room').count()) === 0, 'no PLAYER or ROOM on the dock while nothing is folded');
  await page.locator('button', { hasText: '[ HIDE ]' }).first().click();
  await sleep(2000);
  check((await tile('player').count()) === 1, 'the bar folded: PLAYER is on the newcomer\'s dock');
  await tile('player').click();
  await sleep(2000);
  check((await bar()) && (await tile('player').count()) === 0, 'PLAYER brings the bar back, and leaves the dock');
  await page.locator('button[aria-label*="Fold away"], button[title*="Fold away"]').first().click();
  await sleep(2000);
  check((await tile('room').count()) === 1, 'the room folded: ROOM is on the newcomer\'s dock');
  await page.screenshot({ path: join(OUT, 'newcomer-room-folded.png') });
  await tile('room').click();
  await sleep(2500);
  check((await tile('room').count()) === 0, 'ROOM brings the room back');
  await context.close();
}

/** THE FOOT HIDES with a newcomer: never hidden unless somebody in this browser pressed it, and always a way back. */
async function theFoot(browser) {
  console.log('The hiding foot, and a newcomer');
  const seen = (page) => page.evaluate(() => ({ hides: document.documentElement.hasAttribute('data-foot-hide'), opacity: Number(getComputedStyle(document.querySelector('[data-dock]')).opacity) }));
  let { context, page } = await open(browser);
  await go(page);
  let dock = await seen(page);
  check(!dock.hides && dock.opacity === 1 && (await page.locator('[data-dock-hide="stays"]').count()) === 1, 'a newcomer starts with the dock standing, the arrow at its end', JSON.stringify(dock));
  await page.reload();
  await go(page);
  dock = await seen(page);
  check(!dock.hides && dock.opacity === 1, 'and on the next visit', JSON.stringify(dock));
  await page.locator('[data-dock-hide]').click();
  await page.mouse.move(700, 200);
  await sleep(1800);
  dock = await seen(page);
  check(dock.hides && dock.opacity === 0, 'their own press of the arrow hides it', JSON.stringify(dock));
  await page.mouse.move(700, 899);
  await sleep(1500);
  check((await seen(page)).opacity === 1, 'the bottom edge brings it up');
  // The whole site fullscreen, as Luke's installed app has it: a newcomer's hidden dock must still rise.
  await page.mouse.move(700, 200);
  await sleep(1500);
  const full = await page.evaluate(() => document.documentElement.requestFullscreen().then(() => true, () => false));
  await sleep(800);
  await page.mouse.move(700, (await page.evaluate(() => window.innerHeight)) - 1);
  await sleep(1500);
  check(full && (await seen(page)).opacity === 1, 'and with the whole site fullscreen too', JSON.stringify({ full, ...(await seen(page)) }));
  await page.evaluate(() => document.exitFullscreen()).catch(() => undefined);
  await sleep(800);
  await page.screenshot({ path: join(OUT, 'newcomer-foot-risen.png') });
  await page.locator('[data-dock-hide]').click();
  await page.mouse.move(700, 200);
  await sleep(1800);
  dock = await seen(page);
  check(!dock.hides && dock.opacity === 1, 'the arrow again: it stays', JSON.stringify(dock));
  await context.close();

  ({ context, page } = await open(browser, { who: account(NEW) }));
  await go(page);
  await page.locator('[data-side-panel] button', { hasText: 'SETTINGS' }).first().click();
  await page.locator('[data-side-panel] button', { hasText: 'PREFERENCES' }).first().click();
  const row = page.locator('[data-preferences-foot]');
  await row.waitFor({ timeout: 30000 });
  await row.locator('button', { hasText: 'HIDES' }).click();
  await sleep(1500);
  check((await seen(page)).hides, "PREFERENCES' HIDES works in VISITOR");
  await row.locator('button', { hasText: 'STAYS' }).click();
  await sleep(1500);
  dock = await seen(page);
  check(!dock.hides && dock.opacity === 1, 'and STAYS brings it back', JSON.stringify(dock));
  await context.close();

  // A short laptop screen tucks the dock to a lip for everyone (Luke, 2026-12-04): a newcomer must be able to raise it.
  ({ context, page } = await open(browser, { width: 1366, height: 700 }));
  await go(page);
  const lip = await page.locator('[data-dock]').boundingBox();
  check(lip !== null && lip.y < 700 && !(await seen(page)).hides, 'on a short screen the dock shows its lip, not hidden', JSON.stringify(lip));
  await page.mouse.move(683, 698);
  await sleep(1000);
  const risen = await page.locator('[data-visitor-full]').boundingBox();
  check(risen !== null && risen.y + risen.height <= 700, 'pointed at, it rises with FULL DESKTOP on screen', JSON.stringify(risen));
  await page.screenshot({ path: join(OUT, 'newcomer-short-screen.png') });
  await context.close();
}

/** The one-time offer: the fifth day, or a newcomer's first post; either press or 20 seconds ends it for good. */
async function theOffer(browser) {
  console.log('The one-time offer');
  const line = (page) => page.locator('[data-full-desktop-offer]');
  const top = (page) => page.evaluate(() => Math.round(document.querySelector('[data-scroll-pane="page"]').getBoundingClientRect().top));

  let { context, page } = await open(browser);
  await go(page);
  check((await line(page).count()) === 0, 'not on a first visit');
  await context.close();

  ({ context, page } = await open(browser, { fifth: true }));
  await go(page);
  await page.locator('[data-offer="yes"]').waitFor({ timeout: 30000 }).catch(() => undefined);
  check((await line(page).count()) === 1 && (await line(page).innerText()).includes('READY FOR THE FULL DESKTOP?'), 'the fifth day: one line under the bar');
  const held = await top(page);
  await page.screenshot({ path: join(OUT, 'offer.png') });
  await page.locator('[data-offer="not-now"]').click();
  await sleep(500);
  check((await line(page).count()) === 0 && (await top(page)) === held, 'NOT NOW takes it away, and the page never moved', String(await top(page)));
  await page.reload();
  await go(page);
  await sleep(3000);
  check((await line(page).count()) === 0 && isSimple(await screen(page)), 'and it never comes back');
  await context.close();

  ({ context, page } = await open(browser, { fifth: true }));
  await go(page);
  await page.locator('[data-offer="yes"]').click({ timeout: 30000 });
  await sleep(1500);
  check(isFull(await screen(page)) && (await line(page).count()) === 0, 'YES, SHOW ME EVERYTHING brings the full desktop');
  await context.close();

  ({ context, page } = await open(browser, { fifth: true }));
  await go(page);
  await page.locator('[data-offer="yes"]').waitFor({ timeout: 30000 }).catch(() => undefined);
  await sleep(21000);
  check((await line(page).count()) === 0, 'left alone, it ends by itself after 20 seconds');
  await page.reload();
  await go(page);
  await sleep(3000);
  check((await line(page).count()) === 0, 'for good');
  await context.close();

  // With the window filled, the head's first row is empty: the line must still sit under the tabs.
  ({ context, page } = await open(browser, { fifth: true }));
  await context.addInitScript(() => window.localStorage.setItem('debaser.shell.fill.v1', 'on'));
  await go(page);
  await page.locator('[data-offer="yes"]').waitFor({ timeout: 30000 }).catch(() => undefined);
  const where = await page.evaluate(() => {
    const tabs = document.querySelector('nav[aria-label="Modules"]').getBoundingClientRect();
    const key = document.querySelector('[data-offer="yes"]')?.getBoundingClientRect();
    const no = document.querySelector('[data-offer="not-now"]');
    return { filled: document.documentElement.getAttribute('data-site-fill'), tabs: Math.round(tabs.bottom), line: key ? Math.round(key.top) : null, ink: no ? getComputedStyle(no).color : null, words: no ? getComputedStyle(no.parentElement).color : null };
  });
  check(where.filled !== null && where.line !== null && where.line >= where.tabs - 1, 'filled window: the line sits under the tabs, not on them', JSON.stringify(where));
  check(where.ink !== null && where.ink === where.words, "NOT NOW is in the line's own ink", JSON.stringify(where));
  await context.close();

  ({ context, page } = await open(browser, { who: account(NEW) }));
  await go(page);
  check((await line(page).count()) === 0, "a new account is not asked before its first post");
  await page.getByRole('button', { name: '+ NEW POST' }).first().click();
  const words = page.getByPlaceholder('Write the post...');
  await words.waitFor({ timeout: 30000 });
  await page.getByLabel('TITLE:').fill('HELLO');
  await words.fill('my first post');
  await page.getByRole('button', { name: '[ FILE POST ]' }).click();
  await page.locator('[data-offer="yes"]').waitFor({ timeout: 30000 }).catch(() => undefined);
  check((await line(page).count()) === 1, 'its first post brings the offer', (await page.locator('text=/^(ERROR|OK):/').allInnerTexts()).join(' '));
  await page.screenshot({ path: join(OUT, 'offer-after-first-post.png') });
  await context.close();

  ({ context, page } = await open(browser, { been: true }));
  await context.addInitScript(() => window.localStorage.setItem('debaser.site.visit-days.v1', JSON.stringify(['a', 'b', 'c', 'd', 'e'])));
  await go(page);
  await sleep(3000);
  check((await line(page).count()) === 0, 'a regular is never asked');
  await context.close();
}

/** The way back for somebody not signed in: PREFERENCES needs an account, so the full dock carries [ SIMPLE DESKTOP ]. */
async function theWayBack(browser) {
  console.log('The way back, signed out');
  const key = (page) => page.locator('[data-visitor-simple]');
  const hides = (page) => page.evaluate(() => ({ hides: document.documentElement.hasAttribute('data-foot-hide'), opacity: Number(getComputedStyle(document.querySelector('[data-dock]')).opacity) }));
  let { context, page } = await open(browser);
  await go(page);
  check((await key(page).count()) === 0, 'no SIMPLE DESKTOP on the simple dock');
  await page.locator('[data-visitor-full]').click();
  await sleep(1500);
  await page.reload();
  await go(page);
  check(isFull(await screen(page)) && (await key(page).count()) === 1, 'FULL DESKTOP, a reload: SIMPLE DESKTOP at the end of the full dock');
  await page.screenshot({ path: join(OUT, 'simple-desktop-key.png') });
  await key(page).click();
  await sleep(1500);
  check(isSimple(await screen(page)), 'it brings the simple desktop back');
  await page.reload();
  await go(page);
  check(isSimple(await screen(page)), 'and that survives a reload');

  // With the dock hidden: risen at the bottom edge, the key is there and works.
  await page.locator('[data-visitor-full]').click();
  await sleep(1500);
  await page.locator('[data-dock-hide]').click();
  await page.mouse.move(700, 200);
  await sleep(1800);
  check((await hides(page)).opacity === 0, 'the full dock hidden');
  await page.mouse.move(700, 899);
  await sleep(1500);
  await key(page).click();
  await sleep(1500);
  const now = await screen(page);
  const dock = await hides(page);
  check(now.mark === 'visitor' && dock.hides, 'risen, SIMPLE DESKTOP works, and their hiding stays as they chose', JSON.stringify({ mark: now.mark, ...dock }));
  await page.mouse.move(700, 899);
  await sleep(1500);
  check((await hides(page)).opacity === 1 && (await page.locator('[data-visitor-full]').count()) === 1, 'the simple dock rises with FULL DESKTOP on it');
  await context.close();

  ({ context, page } = await open(browser, { been: true }));
  await go(page);
  check((await key(page).count()) === 0, 'a regular never sees it');
  await context.close();

  ({ context, page } = await open(browser, { who: account(NEW) }));
  await go(page);
  await page.locator('[data-visitor-full]').click();
  await sleep(2000);
  check((await key(page).count()) === 0, 'signed in there is none: PREFERENCES does it');
  await context.close();
}

async function tourAndNarrow(browser) {
  console.log('The tour, and a narrow window');
  let { context, page } = await open(browser, { tour: true });
  await go(page);
  const card = page.locator('[data-tour-card]');
  await card.waitFor({ timeout: 60000 }).catch(() => undefined);
  const steps = [];
  for (let at = 0; at < 10 && (await card.count()) > 0; at += 1) {
    steps.push(await card.getAttribute('data-tour-card'));
    await page.locator('[data-tour-next]').click();
    await sleep(500);
  }
  check(steps.includes('board') && steps.includes('modules') && !['modulos', 'shelf', 'desk', 'music'].some((step) => steps.includes(step)), 'the tour leaves out what is not on screen', steps.join());
  await context.close();

  ({ context, page } = await open(browser, { width: 390, height: 800 }));
  await go(page);
  const now = await screen(page);
  check(now.wide <= 390, 'no sideways scroll at 390', String(now.wide));
  await context.close();
}

(async () => {
  const browser = await chromium.launch({ executablePath: findChrome(), headless: true, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  try {
    if (CAPTURE) await capture(browser, CAPTURE);
    else {
      for (const part of [newcomer, firstPaint, regulars, newAccount, roomAndTabs, theFoot, theOffer, theWayBack, tourAndNarrow]) {
        try {
          await part(browser);
        } catch (error) {
          check(false, `${part.name} broke off`, String(error.message).split('\n')[0]);
        }
      }
      console.log(`${passed} passed, ${failed} failed`);
    }
  } finally {
    await browser.close();
  }
  process.exit(failed === 0 ? 0 : 1);
})();
