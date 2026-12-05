/*
 * PLAY AND TOOLS on the phone (SPEC-android-app.md step 11; android-step11-plan.md), against a LOCAL mock dev server only:
 *   node scripts/drive-phone-play.cjs --serve [--port 3381]
 *   node scripts/drive-phone-play.cjs --base http://localhost:3381
 * Never point it at the live site: every request to another host is stopped.
 *
 * Seeded in this browser (the desktop desk drive's seed, drive-desk-search.cjs): DESKREADER signed in, a reply from
 * ZEPHYRFRIEND on DESKREADER's post "Panel thumbnails" in the bell, and ZEPHYRFRIEND's open room live. Steps:
 *  11a YOUR DESK
 *   1. /m/desk shows the desk's REPLIES TO YOU (the reply) and LIVE NOW (the room) as cards; no sideways scroll at 390, 360.
 *   2. The reply's row opens the phone's post (/m/thread/mine) with no page load.
 *   3. LIVE NOW's room row opens the phone's room (/m/room/room-live) with no page load.
 *   4. The bell's [ DESK ] on /m/notifications opens /m/desk (the window bridge), and HOME's YOUR DESK tile is /m/desk.
 *   5. A section's [ - ] folds it, and it stays folded on the next visit (the desk's own memory).
 *   6. Signed out, /m/desk says so with LOG IN to /m/account.
 *   7. Keys 44 px on /m/desk, no desktop window on /m, no page errors.
 */
const { chromium } = require('playwright-core');
const { spawn, execSync } = require('node:child_process');
const { mkdirSync } = require('node:fs');
const { join } = require('node:path');
const { findChrome } = require('./browser.cjs');

const args = process.argv.slice(2);
const opt = (name, fallback) => (args.includes(name) ? args[args.indexOf(name) + 1] : fallback);
const PORT = opt('--port', '3381');
const BASE = opt('--base', `http://localhost:${PORT}`).replace(/\/$/, '');
const SERVE = args.includes('--serve');
if (!/^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(BASE)) {
  console.error('drive-phone-play: local dev servers only');
  process.exit(2);
}
const SHOTS = join('Temp', 'drive-phone-play');
mkdirSync(SHOTS, { recursive: true });
const PHONE_UA = 'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36';

const results = [];
const ok = (name, pass, detail = '') => {
  results.push({ name, pass });
  console.log(`${pass ? 'PASS' : 'FAIL'}  ${name}${detail ? '  -- ' + detail : ''}`);
};
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const ME = { id: 'desk-me', name: 'DESKREADER' };
const OTHER = { id: 'desk-other', name: 'ZEPHYRFRIEND' };

/** The browser's stores before the first page (an init script, so every page of the context starts from it once). */
function seed({ me, other }) {
  if (window.localStorage.getItem('dp-seeded') !== null) return;
  window.localStorage.setItem('dp-seeded', '1');
  const now = Date.now();
  const at = (minutes) => new Date(now - minutes * 60000).toISOString();
  window.localStorage.setItem('debaser.lost-account.never.v1', '1');
  window.localStorage.setItem('debaser.tour.v2', 'skipped');
  const user = (person) => ({ id: person.id, email: `${person.id}@debaser.site`, displayName: person.name, createdAt: at(1000), salt: '', secretHash: '', hidden: true });
  window.localStorage.setItem('debaser.auth.mock.v1', JSON.stringify({ users: [user(me), user(other)], sessionUserId: me.id, bannedIds: [] }));
  const profile = (person) => ({ userId: person.id, displayName: person.name, bio: '', tags: [], comments: [], updatedAt: at(1), privacySeen: true });
  window.localStorage.setItem('debaser.profile.mock.v1', JSON.stringify({ version: 1, profiles: { [me.id]: profile(me), [other.id]: profile(other) } }));
  window.localStorage.setItem('debaser.notifications.mock.v1', JSON.stringify({ version: 1, items: [
    { id: 'n1', userId: me.id, kind: 'reply', actorId: other.id, actorName: other.name, threadId: 'mine', threadTitle: 'Panel thumbnails', body: 'the third one reads best', gameId: null, inviteId: null, recommendationId: null, createdAt: at(5), readAt: null },
  ] }));
  const board = (id, title, author, minutes, comments = []) => ({
    id, title, body: `Words of ${title}.`, author, createdAt: at(minutes),
    anchor: { kind: 'board', id: 'board-general', label: 'GENERAL BOARD' }, tags: [], comments, origin: 'user',
  });
  window.localStorage.setItem('debaser.forum.ugc.v2', JSON.stringify({ version: 2, pins: [], threads: [
    board('mine', 'Panel thumbnails', { id: me.id, displayName: me.name }, 60, [
      { id: 'mine-r1', threadId: 'mine', body: 'the third one reads best', author: { id: other.id, displayName: other.name }, createdAt: at(5), tags: [] },
    ]),
    board('theirs', 'Marmalade sketches', { id: other.id, displayName: other.name }, 30),
  ] }));
  const room = { id: 'room-live', originalHostId: other.id, originalHostLabel: other.name, hostId: other.id, forumThreadId: null, currentEntryId: null, positionSeconds: 0, isPlaying: true, startedAt: at(10), updatedAt: new Date(now).toISOString(), endedAt: null, origin: 'stream', isPublic: true, privacy: 'open', clearedAt: null, name: null, topic: null, addMode: 'anyone', guestsCanTalk: true };
  window.localStorage.setItem('debaser.watch.v1', JSON.stringify({ rooms: [room], queue: [], messages: [], crowns: [], members: [], passwords: {}, attempts: [], privateRows: [] }));
}

const noSideways = (page) => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1);
const desktopWindow = (page) => page.evaluate(() => [...document.querySelectorAll('[data-dock-window]')].filter((node) => node.getClientRects().length > 0).map((node) => node.getAttribute('data-dock-window')));
const shortKeys = (page, scope) =>
  page.evaluate((selector) => {
    const root = document.querySelector(selector);
    if (root === null) return ['(none)'];
    return [...root.querySelectorAll('a[href], button, input:not([type="hidden"]), textarea, select')]
      .filter((node) => node.getClientRects().length > 0)
      .filter((node) => node.getBoundingClientRect().height < 43.5)
      .map((node) => `${(node.textContent || node.getAttribute('aria-label') || node.tagName).trim().slice(0, 24)}=${Math.round(node.getBoundingClientRect().height)}`);
  }, scope);
const mark = (page) => page.evaluate(() => { window.__driveMark = 'kept'; });
const marked = (page) => page.evaluate(() => window.__driveMark === 'kept').catch(() => false);
const hydrated = (page, selector) =>
  page
    .waitForFunction((sel) => {
      const node = document.querySelector(sel);
      return node !== null && Object.keys(node).some((key) => key.startsWith('__reactProps'));
    }, selector, { timeout: 30000 })
    .then(() => true, () => false);
const waitPath = (page, path) => page.waitForURL((url) => url.pathname === path, { timeout: 30000 }).then(() => true, () => false);
const pathOf = (page) => {
  const url = new URL(page.url());
  return url.pathname + url.search + url.hash;
};
async function bothWidths(page) {
  const w390 = await noSideways(page);
  await page.setViewportSize({ width: 360, height: 800 });
  await sleep(300);
  const w360 = await noSideways(page);
  await page.setViewportSize({ width: 390, height: 800 });
  return w390 && w360;
}

function startServer() {
  const switches = 'AQUARIUM BEATBOX BOOKS COMIC COMMS DOCS FORUM GAMES HISTORY LEAGUEBOT LETTERS LORE MEDIA MODERATION MUSIC NOTIFICATIONS PROFILE_CHARACTER PROFILE RECOMMENDATIONS SEEING WATCH WEB WINDOWS'.split(' ');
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
      const response = await fetch(`${BASE}/m`);
      if (response.ok) {
        for (const warm of ['/m/desk', '/m/thread/mine', '/m/room/room-live', '/m/notifications']) await fetch(`${BASE}${warm}`).catch(() => null);
        return true;
      }
    } catch {
      // not up yet
    }
    await sleep(2000);
  }
  return false;
}

async function deskSteps(browser) {
  const outside = (url) => /^https?:$/.test(url.protocol) && !/^(localhost|127\.0\.0\.1)$/.test(url.hostname);
  const phone = await browser.newContext({ viewport: { width: 390, height: 800 }, userAgent: PHONE_UA, isMobile: true, hasTouch: true });
  await phone.route(outside, (route) => route.abort());
  await phone.addInitScript(seed, { me: ME, other: OTHER });
  const page = await phone.newPage();
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message.split('\n')[0]));
  const desk = '.phone-desk [data-desk]';
  const openDesk = async () => {
    await page.goto(`${BASE}/m/desk`, { waitUntil: 'domcontentloaded', timeout: 90000 });
    await page.locator(`${desk} [data-desk-section="replies"]`).waitFor({ timeout: 60000 });
  };

  /* 1. The desk as cards. */
  let shows = false;
  let wide = false;
  let shown = '';
  let short = ['(not reached)'];
  try {
    await openDesk();
    await page.locator(`${desk} [data-desk-section="live"]`).waitFor({ timeout: 30000 });
    shown = ((await page.locator(desk).textContent()) ?? '').replace(/\s+/g, ' ').trim();
    shows = /REPLIES TO YOU/.test(shown) && /the third one reads best|Panel thumbnails/i.test(shown) && /LIVE NOW/.test(shown) && (await page.locator('main.phone-screen h1.phone-title').textContent()) === 'YOUR DESK';
    wide = await bothWidths(page);
    short = await shortKeys(page, 'main.phone-screen');
    await page.screenshot({ path: join(SHOTS, 'desk-390.png') });
  } catch (error) {
    shown = `${shown} ${error.message.split('\n')[0]}`;
  }
  ok('1 /m/desk shows YOUR DESK with REPLIES TO YOU (the reply) and LIVE NOW (the room) as cards; no sideways scroll at 390/360', shows && wide, shown.slice(0, 200));

  /* 2. A reply's row. */
  let reply = false;
  try {
    await openDesk();
    const row = page.locator(`${desk} [data-desk-section="replies"] a[href]`).first();
    await hydrated(page, `${desk} [data-desk-section="replies"] a[href]`);
    await mark(page);
    await row.click();
    reply = (await waitPath(page, '/m/thread/mine')) && (await marked(page));
  } catch (error) {
    console.log(`      reply: ${error.message.split('\n')[0]}`);
  }
  ok('2 the reply\'s row opens the phone\'s post (/m/thread/mine) with no page load', reply, `at ${pathOf(page)}`);

  /* 3. LIVE NOW's room. */
  let room = false;
  try {
    await openDesk();
    const row = page.locator(`${desk} [data-desk-section="live"] a[href*="watch="]`).first();
    await row.waitFor({ timeout: 30000 });
    await hydrated(page, `${desk} [data-desk-section="live"] a[href*="watch="]`);
    await mark(page);
    await row.click();
    room = (await waitPath(page, '/m/room/room-live')) && (await marked(page));
  } catch (error) {
    console.log(`      room: ${error.message.split('\n')[0]}`);
  }
  ok('3 LIVE NOW\'s room row opens the phone\'s room (/m/room/room-live) with no page load', room, `at ${pathOf(page)}`);

  /* 4. The bell's DESK and HOME's tile. */
  let bell = false;
  let tile = '';
  try {
    await page.goto(`${BASE}/m/notifications`, { waitUntil: 'domcontentloaded', timeout: 90000 });
    const key = page.locator('[data-bell-desk]').first();
    await key.waitFor({ timeout: 30000 });
    await hydrated(page, '[data-bell-desk]');
    await key.click();
    bell = (await waitPath(page, '/m/desk')) && (await page.locator(`${desk} [data-desk-section="replies"]`).waitFor({ timeout: 30000 }).then(() => true, () => false));
    await page.goto(`${BASE}/m`, { waitUntil: 'domcontentloaded', timeout: 90000 });
    const home = page.locator('a', { hasText: 'YOUR DESK' }).first();
    await home.waitFor({ timeout: 30000 });
    tile = (await home.getAttribute('href')) ?? '';
  } catch (error) {
    console.log(`      bell: ${error.message.split('\n')[0]}`);
  }
  ok('4 the bell\'s [ DESK ] opens /m/desk, and HOME\'s YOUR DESK tile is /m/desk', bell && tile === '/m/desk', `bell=${bell} tile=${tile} at ${pathOf(page)}`);

  /* 5. A fold kept. */
  let folded = false;
  try {
    await openDesk();
    const fold = page.locator(`${desk} [data-desk-section="replies"] button[aria-controls="desk-section-replies"]`);
    await hydrated(page, `${desk} [data-desk-section="replies"] button[aria-controls="desk-section-replies"]`);
    await fold.click();
    await page.locator(`${desk} [data-desk-section="replies"][data-folded="true"]`).waitFor({ timeout: 15000 });
    await openDesk();
    folded = (await page.locator(`${desk} [data-desk-section="replies"][data-folded="true"]`).count()) === 1;
    await page.locator(`${desk} [data-desk-section="replies"] button[aria-controls="desk-section-replies"]`).click();
  } catch (error) {
    console.log(`      fold: ${error.message.split('\n')[0]}`);
  }
  ok('5 [ - ] folds REPLIES TO YOU and it stays folded on the next visit', folded);

  const windowsHere = await desktopWindow(page);
  /* 6. Signed out. */
  let out = '';
  try {
    await page.evaluate(() => {
      const state = JSON.parse(window.localStorage.getItem('debaser.auth.mock.v1') ?? '{}');
      state.sessionUserId = null;
      window.localStorage.setItem('debaser.auth.mock.v1', JSON.stringify(state));
    });
    await page.goto(`${BASE}/m/desk`, { waitUntil: 'domcontentloaded', timeout: 90000 });
    const line = page.locator('.phone-desk [data-desk-signed-out]');
    await line.waitFor({ timeout: 30000 });
    out = (await line.locator('a').first().getAttribute('href')) ?? '';
  } catch (error) {
    console.log(`      signed out: ${error.message.split('\n')[0]}`);
  }
  ok('6 signed out, /m/desk says so with LOG IN to /m/account', out === '/m/account', out);

  ok('7 keys 44 px on /m/desk, no desktop window on /m, no page errors', short.length === 0 && windowsHere.length === 0 && errors.length === 0, `short=${JSON.stringify(short)} windows=${JSON.stringify(windowsHere)} errors=${JSON.stringify(errors.slice(0, 3))}`);
  await phone.close();
}

(async () => {
  const server = SERVE ? startServer() : null;
  if (!(await waitForServer())) {
    stopServer(server);
    console.error(`drive-phone-play: no dev server at ${BASE}`);
    process.exit(2);
  }
  try {
    const browser = await chromium.launch({ executablePath: findChrome(), headless: true, args: ['--mute-audio'] });
    try {
      await deskSteps(browser);
    } finally {
      await browser.close();
    }
  } finally {
    stopServer(server);
  }
  const failed = results.filter((r) => !r.pass).length;
  console.log(`\ndrive-phone-play: ${results.length - failed}/${results.length} passed`);
  process.exit(failed > 0 ? 1 : 0);
})().catch((error) => {
  console.error(error);
  process.exit(1);
});
