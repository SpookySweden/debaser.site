/*
 * SEARCH and NOTIFICATIONS on the phone (SPEC-android-app.md, step 8b; android-step8-plan.md), against a LOCAL mock dev
 * server only:
 *   node scripts/drive-phone-search.cjs --serve [--port 3373] [--red]     (starts and stops its own mock dev server)
 *   node scripts/drive-phone-search.cjs --base http://localhost:3373 [--red]   (a mock server already running)
 * Never point it at the live site. Nothing it asks for leaves this machine: every request to another host is stopped.
 *
 * Seeded in this browser: the mock board (`debaser.forum.ugc.v2`, 12 posts by another account) and two notifications
 * for the signed-in mock account (`debaser.notifications.mock.v1`): a reply on PHONE POST 5 and a game invitation, both
 * unread. Steps:
 *   1. The top line's search key and HOME's SEARCH tile open /m/search (the phone screen, not the desktop window).
 *   2. /m/search?q=... draws the desktop's own groups with the post in POSTS & REPLIES; a tap on it opens
 *      /m/thread/<id> without loading a page (PhoneLinks), not the desktop board.
 *   3. New words in the box and [ SEARCH ] search again on the same screen.
 *   4. The bell says 2 NEW and opens /m/notifications: both rows drawn, no desktop title bar.
 *   5. A tap on the reply opens /m/thread/phone-forum-5 without loading a page and marks it read: the bell says 1 NEW.
 *   6. A tap on the invitation opens the desktop arcade's address (/forum?invite=...): the window bridge.
 *   7. DESK on the list opens the desktop desk (/forum?desk=1): the window bridge.
 *   8. No sideways scroll at 390 and 360 wide on both screens; the screens' keys are 44 px tall; no desktop window on /m.
 * --red: the drive stops every tap on a link inside the phone's link catcher before the page's own handlers see it (a
 * listener of the drive's, never the app's), so the link loads a page the old way and steps 2 and 5 must FAIL: the proof
 * that they test PhoneLinks.
 */
const { chromium } = require('playwright-core');
const { spawn, execSync } = require('node:child_process');
const { mkdirSync } = require('node:fs');
const { join } = require('node:path');
const { findChrome } = require('./browser.cjs');

const args = process.argv.slice(2);
const opt = (name, fallback) => (args.includes(name) ? args[args.indexOf(name) + 1] : fallback);
const PORT = opt('--port', '3373');
const BASE = opt('--base', `http://localhost:${PORT}`).replace(/\/$/, '');
const SERVE = args.includes('--serve');
if (!/^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(BASE)) {
  console.error('drive-phone-search: local dev servers only');
  process.exit(2);
}
const RED = args.includes('--red');
const SHOTS = join('Temp', 'drive-phone-search');
mkdirSync(SHOTS, { recursive: true });
const PHONE_UA = 'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36';

const results = [];
const ok = (name, pass, detail = '') => {
  results.push({ name, pass });
  console.log(`${pass ? 'PASS' : 'FAIL'}  ${name}${detail ? '  -- ' + detail : ''}`);
};
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

function seedThreads() {
  const other = { id: 'other-user', displayName: 'OTHER ACCOUNT' };
  const anchor = { kind: 'board', id: 'board-general', label: 'GENERAL BOARD', href: '/forum' };
  const now = Date.now();
  const threads = [];
  for (let i = 1; i <= 12; i += 1) {
    const id = `phone-forum-${i}`;
    threads.push({
      id,
      title: i === 7 ? 'THE LIGHTHOUSE KEEPER' : i === 3 ? 'A HARBOUR AT NIGHT' : `PHONE POST ${i}`,
      body: `The words of phone post ${i}.`,
      author: other,
      createdAt: new Date(now - i * 60000).toISOString(),
      anchor,
      tags: [],
      comments: [],
      origin: 'user',
    });
  }
  return threads;
}

function seedNotifications() {
  const now = Date.now();
  const base = { userId: 'drive-user', actorId: 'other-user', actorName: 'OTHER ACCOUNT', gameId: null, inviteId: null, recommendationId: null, href: null, roomId: null, readAt: null };
  return [
    { ...base, id: 'n-reply', kind: 'reply', threadId: 'phone-forum-5', threadTitle: 'PHONE POST 5', body: 'A REPLY FOR THE PHONE.', createdAt: new Date(now - 60000).toISOString() },
    { ...base, id: 'n-invite', kind: 'invite', threadId: null, threadTitle: '', body: '', gameId: 'tic-tac-toe', inviteId: 'invite-drive-1', createdAt: new Date(now - 120000).toISOString() },
  ];
}

const SEED = `(() => {
  try {
    const kept = JSON.parse(localStorage.getItem('debaser.auth.mock.v1') ?? '{"users":[],"bannedIds":[]}');
    if (!kept.sessionUserId) {
      const user = { id: 'drive-user', email: 'test-drive@debaser.site', displayName: 'TEST DRIVE', createdAt: new Date().toISOString(), salt: '', secretHash: '', hidden: true };
      localStorage.setItem('debaser.auth.mock.v1', JSON.stringify({ ...kept, users: [...(kept.users ?? []).filter((held) => held.id !== user.id), user], sessionUserId: user.id }));
    }
    localStorage.setItem('debaser.tour.v2', 'skipped');
    localStorage.setItem('debaser.lost-account.never.v1', '1');
    const profiles = JSON.parse(localStorage.getItem('debaser.profile.mock.v1') ?? '{"version":1,"profiles":{}}');
    if (!profiles.profiles?.['drive-user']?.privacySeen) {
      profiles.profiles = { ...(profiles.profiles ?? {}), 'drive-user': { userId: 'drive-user', displayName: 'TEST DRIVE', bio: '', tags: [], comments: [], updatedAt: new Date().toISOString(), privacySeen: true } };
      localStorage.setItem('debaser.profile.mock.v1', JSON.stringify({ version: 1, ...profiles }));
    }
    if (!sessionStorage.getItem('drive-search-seeded')) {
      sessionStorage.setItem('drive-search-seeded', '1');
      localStorage.setItem('debaser.forum.ugc.v2', JSON.stringify({ version: 2, threads: ${JSON.stringify(seedThreads())}, pins: [] }));
      localStorage.setItem('debaser.notifications.mock.v1', JSON.stringify({ version: 1, items: ${JSON.stringify(seedNotifications())} }));
    }
  } catch {}
})()`;

/** --red only: the drive's own listener swallows taps on links in the phone's link catcher before React hears them. */
const DEAF_LINKS = `(() => {
  window.addEventListener('click', (event) => {
    const link = event.target instanceof Element ? event.target.closest('[data-phone-links] a[href]') : null;
    if (link !== null) event.stopPropagation();
  }, true);
})()`;

const noSideways = (page) => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1);
const desktopWindow = (page) =>
  page.evaluate(() =>
    [...document.querySelectorAll('[data-dock-window], body > div > [role="dialog"].frame')]
      .filter((node) => node.getClientRects().length > 0)
      .map((node) => node.getAttribute('data-dock-window') ?? (node.textContent ?? '').slice(0, 30)),
  );
/** Every visible key and link in the screen's own body shorter than a thumb (44 px), by its words. */
const shortKeys = (page, scope) =>
  page.evaluate((selector) => {
    const root = document.querySelector(selector);
    if (root === null) return ['(no screen)'];
    return [...root.querySelectorAll('a[href], button, input')]
      .filter((node) => node.getClientRects().length > 0)
      .filter((node) => node.getBoundingClientRect().height < 43.5)
      .map((node) => `${(node.textContent || node.getAttribute('placeholder') || node.tagName).trim().slice(0, 24)}=${Math.round(node.getBoundingClientRect().height)}`);
  }, scope);
const waitPath = (page, test, timeout = 20000) =>
  page
    .waitForURL((url) => test(url), { timeout })
    .then(() => true, () => false);
const pathOf = (page) => {
  const url = new URL(page.url());
  return url.pathname + url.search + url.hash;
};
/** A mark on this page's window: still there after a tap only if the tap moved without loading a page. */
const mark = (page) => page.evaluate(() => { window.__driveMark = 'kept'; });
const marked = (page) => page.evaluate(() => window.__driveMark === 'kept').catch(() => false);
const bellWords = (page) => page.locator('.phone-top-bell').first().textContent({ timeout: 15000 }).then((t) => t.replace(/\s+/g, ' ').trim(), () => null);

/** A mock dev server of its own (--serve): every data switch on mock, Supabase pointed at nothing, mock sign-in. */
function startServer() {
  const switches = 'AQUARIUM BEATBOX BOOKS COMIC COMMS DOCS FORUM GAMES HISTORY LEAGUEBOT LETTERS LORE MEDIA MUSIC NOTIFICATIONS PROFILE_CHARACTER PROFILE RECOMMENDATIONS SEEING WATCH WEB WINDOWS'.split(' ');
  const env = { ...process.env, NEXT_PUBLIC_SUPABASE_URL: '', NEXT_PUBLIC_SUPABASE_ANON_KEY: '', NEXT_PUBLIC_AUTH_BACKEND: 'mock' };
  for (const s of switches) env[`NEXT_PUBLIC_${s}_DATA_SOURCE`] = 'mock';
  const child = spawn('npx', ['next', 'dev', '-p', PORT], { env, stdio: ['ignore', 'pipe', 'pipe'], shell: true });
  child.stdout.on('data', () => {});
  child.stderr.on('data', () => {});
  return child;
}
function stopServer(child) {
  if (!child) return;
  try {
    if (process.platform === 'win32') execSync(`taskkill /pid ${child.pid} /T /F`, { stdio: 'ignore' });
    else child.kill('SIGTERM');
  } catch {
    // already gone
  }
}
async function waitForServer() {
  for (let i = 0; i < 180; i += 1) {
    try {
      const response = await fetch(`${BASE}/m`, { headers: { cookie: 'debaser-layout=phone-always' } });
      if (response.ok) {
        // The first visit to each page compiles it: done here, before any step's clock starts.
        for (const warm of ['/m/search', '/m/notifications', '/m/thread/warm', '/m/forum', '/forum']) await fetch(`${BASE}${warm}`, warm.startsWith('/m') ? { headers: { cookie: 'debaser-layout=phone-always' } } : undefined).catch(() => null);
        return true;
      }
    } catch {
      // not up yet
    }
    await sleep(2000);
  }
  return false;
}

(async () => {
  const server = SERVE ? startServer() : null;
  if (!(await waitForServer())) {
    stopServer(server);
    console.error(`drive-phone-search: no dev server at ${BASE}`);
    process.exit(2);
  }
  const browser = await chromium.launch({ executablePath: findChrome(), headless: true, args: ['--mute-audio'] });
  const outside = (url) => /^https?:$/.test(url.protocol) && !/^(localhost|127\.0\.0\.1)$/.test(url.hostname);
  try {
    const phone = await browser.newContext({ storageState: require('./browser.cjs').olderPhone(BASE), viewport: { width: 390, height: 800 }, userAgent: PHONE_UA, isMobile: true, hasTouch: true });
    await phone.addInitScript(SEED);
    if (RED) await phone.addInitScript(DEAF_LINKS);
    await phone.route(outside, (route) => route.abort());
    const page = await phone.newPage();
    const errors = [];
    page.on('pageerror', (error) => errors.push(error.message.split('\n')[0]));

    /* 1. The search key and HOME's tile. */
    await page.goto(`${BASE}/m`, { waitUntil: 'domcontentloaded' });
    let byKey = false;
    let byTile = false;
    try {
      await page.locator('a.phone-top-search').click({ timeout: 30000 });
      byKey = await waitPath(page, (url) => url.pathname === '/m/search');
      await page.goto(`${BASE}/m`, { waitUntil: 'domcontentloaded' });
      const tile = page.locator('a.phone-tile[href="/m/search"]').first();
      await tile.click({ timeout: 30000 });
      byTile = await waitPath(page, (url) => url.pathname === '/m/search');
    } catch (error) {
      console.log(`      open: ${error.message.split('\n')[0]}`);
    }
    const searchScreen = await page.locator('[data-phone-links].phone-search [data-site-search]').count().catch(() => 0);
    ok('1 the search key and HOME\'s SEARCH tile open the phone SEARCH screen', byKey && byTile && searchScreen === 1, `key=${byKey} tile=${byTile} screen=${searchScreen} at ${pathOf(page)}`);

    /* 2. Results from the address, and a post opens on its phone screen. */
    await page.goto(`${BASE}/m/search?q=lighthouse`, { waitUntil: 'domcontentloaded' });
    let found = false;
    let opened = false;
    try {
      const row = page.locator('.phone-search a[href="/forum#thread-phone-forum-7"]');
      await row.waitFor({ timeout: 30000 });
      found = (await page.locator('#site-search-box').inputValue()) === 'lighthouse' && /THE LIGHTHOUSE KEEPER/.test(await row.textContent());
      await page.screenshot({ path: join(SHOTS, 'search-390.png') });
      await mark(page);
      await row.click();
      opened = (await waitPath(page, (url) => url.pathname === '/m/thread/phone-forum-7')) && (await marked(page));
    } catch (error) {
      console.log(`      search: ${error.message.split('\n')[0]}`);
    }
    const openPost = opened ? await page.locator('[data-phone-thread="phone-forum-7"]').waitFor({ timeout: 15000 }).then(() => true, () => false) : false;
    ok('2 /m/search?q= draws the post under POSTS & REPLIES; a tap opens /m/thread/<id>, not the desktop board', found && opened && openPost, `found=${found} opened=${opened} post=${openPost} at ${pathOf(page)}`);

    /* 3. New words on the same screen. */
    await page.goto(`${BASE}/m/search`, { waitUntil: 'domcontentloaded' });
    let again = false;
    try {
      const box = page.locator('#site-search-box');
      await box.waitFor({ timeout: 30000 });
      // The box is in the server's page before React takes it over; words typed before then are wiped, so try again.
      for (let tries = 0; tries < 4 && !again; tries += 1) {
        await box.fill('harbour');
        await page.locator('.phone-search button[type="submit"]').click();
        again = await page.locator('.phone-search a[href="/forum#thread-phone-forum-3"]').waitFor({ timeout: 8000 }).then(() => true, () => false);
      }
    } catch (error) {
      console.log(`      again: ${error.message.split('\n')[0]}`);
    }
    const searchWide390 = await noSideways(page);
    await page.setViewportSize({ width: 360, height: 800 });
    const searchWide360 = await noSideways(page);
    const searchShort = await shortKeys(page, '.phone-body');
    await page.setViewportSize({ width: 390, height: 800 });
    ok('3 new words and [ SEARCH ] search again on the same screen', again && new URL(page.url()).pathname === '/m/search', `again=${again} at ${pathOf(page)}`);

    /* 4. The bell and the list. */
    await page.goto(`${BASE}/m/forum`, { waitUntil: 'domcontentloaded' });
    const bellBefore = await bellWords(page);
    let listed = 0;
    let titleBar = -1;
    try {
      await page.locator('a.phone-top-bell').click({ timeout: 30000 });
      await waitPath(page, (url) => url.pathname === '/m/notifications');
      await page.locator('.phone-notifications li').first().waitFor({ timeout: 20000 });
      listed = await page.locator('.phone-notifications li').count();
      titleBar = await page.locator('.phone-notifications .frame').count();
      await page.screenshot({ path: join(SHOTS, 'notifications-390.png') });
    } catch (error) {
      console.log(`      bell: ${error.message.split('\n')[0]}`);
    }
    const listWide390 = await noSideways(page);
    await page.setViewportSize({ width: 360, height: 800 });
    const listWide360 = await noSideways(page);
    const listShort = await shortKeys(page, '.phone-body');
    await page.setViewportSize({ width: 390, height: 800 });
    ok('4 the bell says 2 NEW and opens /m/notifications: both rows, no desktop title bar', bellBefore === '2 NEW' && new URL(page.url()).pathname === '/m/notifications' && listed === 2 && titleBar === 0, `bell="${bellBefore}" rows=${listed} frames=${titleBar} at ${pathOf(page)}`);

    /* 5. The reply opens its post, read. */
    let replyOpened = false;
    try {
      await mark(page);
      await page.locator('.phone-notifications a[href="/forum#thread-phone-forum-5"]').click({ timeout: 20000 });
      replyOpened = (await waitPath(page, (url) => url.pathname === '/m/thread/phone-forum-5')) && (await marked(page));
    } catch (error) {
      console.log(`      reply: ${error.message.split('\n')[0]}`);
    }
    await sleep(800);
    const bellAfter = await bellWords(page);
    ok('5 a tap on the reply opens /m/thread/phone-forum-5 and marks it read (the bell says 1 NEW)', replyOpened && bellAfter === '1 NEW', `opened=${replyOpened} bell="${bellAfter}" at ${pathOf(page)}`);

    /* 6. The invitation goes to the desktop arcade. */
    await page.goto(`${BASE}/m/notifications`, { waitUntil: 'domcontentloaded' });
    let toArcade = false;
    try {
      await page.locator('.phone-notifications a[href^="/forum?invite="]').click({ timeout: 30000 });
      toArcade = await waitPath(page, (url) => url.pathname === '/forum' && url.searchParams.get('invite') === 'invite-drive-1', 30000);
    } catch (error) {
      console.log(`      invite: ${error.message.split('\n')[0]}`);
    }
    ok('6 a tap on the invitation opens the desktop arcade\'s address (the window bridge)', toArcade, `at ${pathOf(page)}`);

    /* 7. DESK goes to the desktop desk. */
    await page.goto(`${BASE}/m/notifications`, { waitUntil: 'domcontentloaded' });
    let toDesk = false;
    try {
      await page.locator('.phone-notifications [data-bell-desk]').click({ timeout: 30000 });
      toDesk = await waitPath(page, (url) => url.pathname === '/forum' && url.searchParams.get('desk') === '1', 30000);
    } catch (error) {
      console.log(`      desk: ${error.message.split('\n')[0]}`);
    }
    ok('7 DESK on the list opens the desktop desk, /forum?desk=1 (the window bridge)', toDesk, `at ${pathOf(page)}`);

    /* 8. Widths, keys, no desktop window, no page errors. */
    await page.goto(`${BASE}/m/search?q=phone`, { waitUntil: 'domcontentloaded' });
    await page.locator('.phone-search [data-site-search]').waitFor({ timeout: 30000 }).catch(() => null);
    const windowsFound = await desktopWindow(page);
    const keysTall = searchShort.length === 0 && listShort.length === 0;
    ok(
      '8 no sideways scroll (search and list, 390/360), keys 44 px, no desktop window on /m, no page errors',
      searchWide390 && searchWide360 && listWide390 && listWide360 && keysTall && windowsFound.length === 0 && errors.length === 0,
      `search ${searchWide390}/${searchWide360} list ${listWide390}/${listWide360} short=${JSON.stringify([...searchShort, ...listShort])} windows=${JSON.stringify(windowsFound)} errors=${JSON.stringify(errors.slice(0, 3))}`,
    );
    await phone.close();
  } finally {
    await browser.close();
    stopServer(server);
  }
  const failed = results.filter((r) => !r.pass).length;
  console.log(`\ndrive-phone-search${RED ? ' (--red)' : ''}: ${results.length - failed}/${results.length} passed`);
  process.exit(failed > 0 ? 1 : 0);
})().catch((error) => {
  console.error(error);
  process.exit(1);
});
