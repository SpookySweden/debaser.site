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
 *  11b ARCADE (its own context: ZEPHYRFRIEND's waiting paddle-duel invitation and the bell's line about it; --arcade-only
 *  skips 11a)
 *   8. A real invitation link, /m/arcade?invite=inv-1, leads with INVITATION // ZEPHYRFRIEND, ACCEPT, DECLINE; 390/360 fit.
 *   9. A real challenge link, /m/arcade?challenge=desk-other&game=tic-tac-toe, leads with CHALLENGE // ZEPHYRFRIEND.
 *  10. The bell's invitation (/m/notifications) opens /m/arcade?invite=inv-1, no page load, one history step.
 *  11. [ CHALLENGE ] on USERS (the arcade window asked for on a phone screen) opens /m/arcade?challenge=...&game=...
 *  12. HOME's ARCADE tile is /m/arcade.
 *  13. The floor fits; PLAY SOLO on the duel draws the court full width, and a finger (Chromium touch events) dragged
 *      down the court moves your paddle down.
 *  14. Keys 44 px on the floor, no desktop window on /m, no page errors.
 *  11c LEAGUEBOT (its own context; LEAGUEBOT's data on mock, Riot's Data Dragon and Community Dragon read for real as on the
 *  site; --leaguebot-only skips 11a and 11b)
 *  15. A phone asking for /leaguebot (plain, or ?id=&server=) lands on /m/leaguebot with them; ?music=1 and a computer don't.
 *  16. /m/leaguebot shows the look-up box (wide enough to type in at 360) and FIND A BUILD; 390/360 fit.
 *  17. A look-up from the box (MOCK PLAYER#EUW) brings the tabs and writes ?id=&server= on /m/leaguebot, no page load.
 *  18. Each of the six tabs, tapped, is chosen and its panel shows; 390/360 fit on every one.
 *  19. HOME's LEAGUEBOT tile (under MORE: it starts unticked) is /m/leaguebot.
 *  20. Keys 44 px on the first screen, no desktop window on /m, no page errors.
 *  12 DESKTOP ONLY, SAID HONESTLY (its own context; --honest-only skips 11a to 11c)
 *  21. /m/beatbox, /m/animate and /m/browser (Luke kept them on the desktop: Q12, Q13) say DESKTOP ONLY FOR NOW, that the
 *      place is made for a computer, promise nothing, and their key opens the desktop page; 390/360 fit.
 *  22. An /m address no place owns says NOTHING HERE, and GO HOME lands on HOME.
 *  23. HOME's BEATBOX, ANIMATE and BROWSER tiles (under MORE) wear the DESKTOP tag and open the desktop page.
 *  24. A phone asking for /beatbox, /animate, /browser, /specimen or /admin/ops stays there (no forward); keys 44 px on
 *      both cards, no desktop window on /m, no page errors.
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
const DESKTOP_UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36';

const results = [];
const ok = (name, pass, detail = '') => {
  results.push({ name, pass });
  console.log(`${pass ? 'PASS' : 'FAIL'}  ${name}${detail ? '  -- ' + detail : ''}`);
};
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const ME = { id: 'desk-me', name: 'DESKREADER' };
const OTHER = { id: 'desk-other', name: 'ZEPHYRFRIEND' };

/** The browser's stores before the first page (an init script, so every page of the context starts from it once). */
function seed({ me, other, arcade = false }) {
  if (window.localStorage.getItem('dp-seeded') !== null) return;
  window.localStorage.setItem('dp-seeded', '1');
  const now = Date.now();
  const at = (minutes) => new Date(now - minutes * 60000).toISOString();
  if (arcade) {
    // 11b: ZEPHYRFRIEND's waiting invitation to a paddle duel, and the bell's line about it.
    window.localStorage.setItem('debaser.games.mock.v1', JSON.stringify({ version: 1, invites: [
      { id: 'inv-1', game: 'paddle-duel', fromUserId: other.id, fromName: other.name, toUserId: me.id, toName: me.name, status: 'pending', createdAt: at(1), updatedAt: at(1) },
    ] }));
  }
  window.localStorage.setItem('debaser.lost-account.never.v1', '1');
  window.localStorage.setItem('debaser.tour.v2', 'skipped');
  // 11b: ZEPHYRFRIEND is an ordinary member, so USERS lists them with their [ CHALLENGE ] key.
  const user = (person) => ({ id: person.id, email: `${person.id}@debaser.site`, displayName: person.name, createdAt: at(1000), salt: '', secretHash: '', hidden: !(arcade && person.id === other.id) });
  window.localStorage.setItem('debaser.auth.mock.v1', JSON.stringify({ users: [user(me), user(other)], sessionUserId: me.id, bannedIds: [] }));
  const profile = (person) => ({ userId: person.id, displayName: person.name, bio: '', tags: [], comments: [], updatedAt: at(1), privacySeen: true });
  window.localStorage.setItem('debaser.profile.mock.v1', JSON.stringify({ version: 1, profiles: { [me.id]: profile(me), [other.id]: profile(other) } }));
  window.localStorage.setItem('debaser.notifications.mock.v1', JSON.stringify({ version: 1, items: [
    { id: 'n1', userId: me.id, kind: 'reply', actorId: other.id, actorName: other.name, threadId: 'mine', threadTitle: 'Panel thumbnails', body: 'the third one reads best', gameId: null, inviteId: null, recommendationId: null, createdAt: at(5), readAt: null },
    ...(arcade ? [{ id: 'n2', userId: me.id, kind: 'invite', actorId: other.id, actorName: other.name, threadId: null, threadTitle: '', body: 'PADDLE DUEL', gameId: 'paddle-duel', inviteId: 'inv-1', recommendationId: null, createdAt: at(1), readAt: null }] : []),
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
      const response = await fetch(`${BASE}/m`, { headers: { cookie: 'debaser-layout=phone-always' } });
      if (response.ok) {
        for (const warm of ['/m/desk', '/m/thread/mine', '/m/room/room-live', '/m/notifications', '/m/arcade', '/m/users', '/m/leaguebot', '/m/browser', '/m/nowhere-at-all']) await fetch(`${BASE}${warm}`, warm.startsWith('/m') ? { headers: { cookie: 'debaser-layout=phone-always' } } : undefined).catch(() => null);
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
  const phone = await browser.newContext({ storageState: require('./browser.cjs').olderPhone(BASE), viewport: { width: 390, height: 800 }, userAgent: PHONE_UA, isMobile: true, hasTouch: true });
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

async function arcadeSteps(browser) {
  const outside = (url) => /^https?:$/.test(url.protocol) && !/^(localhost|127\.0\.0\.1)$/.test(url.hostname);
  const phone = await browser.newContext({ storageState: require('./browser.cjs').olderPhone(BASE), viewport: { width: 390, height: 800 }, userAgent: PHONE_UA, isMobile: true, hasTouch: true });
  await phone.route(outside, (route) => route.abort());
  await phone.addInitScript(seed, { me: ME, other: OTHER, arcade: true });
  const page = await phone.newPage();
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message.split('\n')[0]));
  const arcade = 'main.phone-screen .phone-arcade';
  const titleOf = () => page.locator('main.phone-screen h1.phone-title').textContent().catch(() => '');
  const searchOf = () => new URL(page.url()).searchParams;

  /* 8. A real invitation link, at 390. */
  let invite = false;
  let inviteWide = false;
  let inviteWords = '';
  try {
    await page.goto(`${BASE}/m/arcade?invite=inv-1`, { waitUntil: 'domcontentloaded', timeout: 90000 });
    const asked = page.locator(`${arcade} [data-asked-invite]`);
    await asked.waitFor({ timeout: 60000 });
    inviteWords = ((await asked.textContent()) ?? '').replace(/\s+/g, ' ').trim();
    invite = /INVITATION \/\/ ZEPHYRFRIEND/.test(inviteWords) && /ACCEPT/.test(inviteWords) && /DECLINE/.test(inviteWords) && (await titleOf()) === 'ARCADE';
    inviteWide = await bothWidths(page);
    await page.screenshot({ path: join(SHOTS, 'arcade-invite-390.png'), fullPage: true });
  } catch (error) {
    inviteWords = `${inviteWords} ${error.message.split('\n')[0]}`;
  }
  ok('8 /m/arcade?invite=inv-1 (a real invitation link) leads with INVITATION // ZEPHYRFRIEND, ACCEPT and DECLINE; no sideways scroll at 390/360', invite && inviteWide, `${inviteWords.slice(0, 120)} wide=${inviteWide}`);

  /* 9. A real challenge link, at 390. */
  let challenge = false;
  let challengeWide = false;
  let challengeWords = '';
  try {
    await page.goto(`${BASE}/m/arcade?challenge=${OTHER.id}&game=tic-tac-toe`, { waitUntil: 'domcontentloaded', timeout: 90000 });
    // Signed in and the directory read (the panel says SIGN IN FIRST and the bare id until both are).
    const panel = page.locator(`${arcade} section`, { hasText: 'CHALLENGE // ZEPHYRFRIEND' }).first();
    await panel.waitFor({ timeout: 60000 });
    await page.waitForFunction((sel) => !/SIGN IN FIRST/.test([...document.querySelectorAll(sel)].map((n) => n.textContent).join(' ')), `${arcade} section`, { timeout: 30000 }).catch(() => undefined);
    challengeWords = ((await panel.textContent()) ?? '').replace(/\s+/g, ' ').trim();
    // The mock live room holds this tab alone, so every other member reads OFFLINE on mock data and INVITE is off with the
    // arcade's own sentence, exactly as the desktop window shows it; the key being there under the right card is what this proves.
    const inviteKey = panel.locator('button', { hasText: 'INVITE' }).first();
    challenge = /CHALLENGE \/\/ ZEPHYRFRIEND/.test(challengeWords) && /TIC-TAC-TOE|NOUGHTS/i.test(challengeWords) && (await inviteKey.count()) === 1 && !/SIGN IN FIRST/.test(challengeWords);
    challengeWide = await bothWidths(page);
    await page.screenshot({ path: join(SHOTS, 'arcade-challenge-390.png'), fullPage: true });
  } catch (error) {
    challengeWords = `${challengeWords} ${error.message.split('\n')[0]}`;
  }
  ok('9 /m/arcade?challenge=desk-other&game=tic-tac-toe (a real challenge link) leads with CHALLENGE // ZEPHYRFRIEND and its INVITE key; no sideways scroll at 390/360', challenge && challengeWide, `${challengeWords.slice(0, 120)} wide=${challengeWide}`);

  /* 10. The bell's invitation lands on the phone's arcade, one step back. */
  let bell = false;
  let steps = -1;
  try {
    await page.goto(`${BASE}/m/notifications`, { waitUntil: 'domcontentloaded', timeout: 90000 });
    const row = page.locator('.phone-notifications a[href*="invite=inv-1"]').first();
    await row.waitFor({ timeout: 30000 });
    await hydrated(page, '.phone-notifications a[href*="invite=inv-1"]');
    await mark(page);
    const before = await page.evaluate(() => window.history.length);
    await row.click();
    const landed = (await waitPath(page, '/m/arcade')) && searchOf().get('invite') === 'inv-1';
    await page.locator(`${arcade} [data-asked-invite]`).waitFor({ timeout: 30000 });
    await sleep(500);
    steps = (await page.evaluate(() => window.history.length)) - before;
    bell = landed && (await marked(page)) && steps === 1;
  } catch (error) {
    console.log(`      bell: ${error.message.split('\n')[0]}`);
  }
  ok('10 the bell\'s invitation opens /m/arcade?invite=inv-1 with no page load, one history step', bell, `at ${pathOf(page)} steps=${steps}`);

  /* 11. CHALLENGE on USERS (the arcade window asked for on a phone screen) lands on /m/arcade with the same words. */
  let bridged = false;
  try {
    await page.goto(`${BASE}/m/users`, { waitUntil: 'domcontentloaded', timeout: 90000 });
    // ZEPHYRFRIEND's row (ChallengeControl's title names them, or says they are offline); the site's own account has a row too.
    // The mock live room holds this tab alone, so their key is off as offline on mock data: the drive takes the off-state away,
    // as an online member's key has none, and presses the real key (its own onClick, the real openArcade and bridge).
    const sel = `.phone-users button[title="Challenge ${OTHER.name}"], .phone-users button[title^="${OTHER.name} IS OFFLINE"]`;
    const key = page.locator(sel).first();
    await key.waitFor({ timeout: 60000 });
    await hydrated(page, sel);
    await mark(page);
    await key.evaluate((button) => button.removeAttribute('disabled'));
    await key.click();
    bridged =
      (await waitPath(page, '/m/arcade')) &&
      searchOf().get('challenge') === OTHER.id &&
      searchOf().get('game') === 'tic-tac-toe' &&
      (await page.locator(`${arcade} section`, { hasText: 'CHALLENGE // ZEPHYRFRIEND' }).waitFor({ timeout: 30000 }).then(() => true, () => false)) &&
      (await marked(page));
  } catch (error) {
    const keys = await page.evaluate(() => [...document.querySelectorAll('.phone-users button')].filter((b) => /CHALLENGE/.test(b.textContent)).map((b) => `${b.title}${b.disabled ? ' (off)' : ''}`)).catch(() => []);
    console.log(`      challenge: ${error.message.split('\n')[0]} keys=${JSON.stringify(keys)}`);
  }
  ok('11 [ CHALLENGE ] on USERS opens /m/arcade?challenge=desk-other&game=tic-tac-toe with no page load', bridged, `at ${pathOf(page)}`);

  /* 12. HOME's tile. */
  let tile = '';
  try {
    await page.goto(`${BASE}/m`, { waitUntil: 'domcontentloaded', timeout: 90000 });
    const home = page.locator('a.phone-tile', { hasText: 'ARCADE' }).first();
    await home.waitFor({ timeout: 30000 });
    tile = (await home.getAttribute('href')) ?? '';
  } catch (error) {
    console.log(`      tile: ${error.message.split('\n')[0]}`);
  }
  ok('12 HOME\'s ARCADE tile is /m/arcade', tile === '/m/arcade', tile);

  /* 13. The floor: PLAY SOLO on the paddle duel draws the court full width, and a finger dragged down it moves the paddle. */
  let court = { width: 0 };
  let moved = { before: null, after: null };
  let short = ['(not reached)'];
  let floorWide = false;
  try {
    await page.goto(`${BASE}/m/arcade`, { waitUntil: 'domcontentloaded', timeout: 90000 });
    // The duel's own card (the innermost box holding the DUEL badge; the catalogue's grid holds both cards).
    const card = page.locator(`${arcade} div.p-2`).filter({ has: page.locator('span', { hasText: /^DUEL$/ }) }).last();
    const solo = card.locator('button', { hasText: 'PLAY SOLO' });
    await solo.waitFor({ timeout: 60000 });
    await hydrated(page, `${arcade} button`);
    short = await shortKeys(page, 'main.phone-screen');
    floorWide = await bothWidths(page);
    await solo.click();
    const field = page.locator(`${arcade} .touch-none`).first();
    await field.waitFor({ timeout: 30000 });
    await field.scrollIntoViewIfNeeded();
    const box = await field.boundingBox();
    court = { width: Math.round(box.width) };
    const mine = () => page.evaluate(() => {
      const node = document.querySelector('.phone-arcade .touch-none span.bg-ena');
      return node === null ? null : Math.round((node.getBoundingClientRect().top - node.parentElement.getBoundingClientRect().top) / node.parentElement.getBoundingClientRect().height * 100);
    });
    moved.before = await mine();
    const cdp = await phone.newCDPSession(page);
    const x = box.x + box.width * 0.2;
    const touch = (type, y) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y }] });
    await touch('touchStart', box.y + box.height * 0.3);
    for (let i = 1; i <= 10; i += 1) {
      await touch('touchMove', box.y + box.height * (0.3 + 0.06 * i));
      await sleep(40);
    }
    await sleep(900);
    moved.after = await mine();
    await touch('touchEnd');
    await page.screenshot({ path: join(SHOTS, 'arcade-duel-390.png'), fullPage: true });
  } catch (error) {
    console.log(`      floor: ${error.message.split('\n')[0]}`);
  }
  ok(
    '13 the floor fits 390/360; PLAY SOLO on the duel draws the court full width, and a finger dragged down it moves your paddle down',
    floorWide && court.width >= 330 && moved.before !== null && moved.after !== null && moved.after >= moved.before + 15,
    `wide=${floorWide} court=${court.width}px paddle top ${moved.before}% -> ${moved.after}%`,
  );

  const windowsHere = await desktopWindow(page);
  ok('14 keys 44 px on the arcade floor, no desktop window on /m, no page errors', short.length === 0 && windowsHere.length === 0 && errors.length === 0, `short=${JSON.stringify(short)} windows=${JSON.stringify(windowsHere)} errors=${JSON.stringify(errors.slice(0, 3))}`);
  await phone.close();
}

/** Where the server sends this address for this browser: the 307's target, or null when it answers the page itself. */
async function forwardOf(address, userAgent) {
  const response = await fetch(`${BASE}${address}`, { redirect: 'manual', headers: { 'user-agent': userAgent, ...(userAgent === PHONE_UA ? { cookie: 'debaser-layout=phone-always' } : {}) } });
  if (response.status !== 307) return null;
  const to = new URL(response.headers.get('location'), BASE);
  return to.pathname + to.search;
}

async function leaguebotSteps(browser) {
  // Riot's Data Dragon and Community Dragon are read for real, as on the site and in drive-leaguebot-20.cjs (champion
  // names, items: FIND A BUILD waits for them); every other outside host is stopped. LEAGUEBOT's own data is on mock.
  const riot = /^(ddragon\.leagueoflegends\.com|raw\.communitydragon\.org)$/;
  const outside = (url) => /^https?:$/.test(url.protocol) && !/^(localhost|127\.0\.0\.1)$/.test(url.hostname) && !riot.test(url.hostname);
  const phone = await browser.newContext({ storageState: require('./browser.cjs').olderPhone(BASE), viewport: { width: 390, height: 800 }, userAgent: PHONE_UA, isMobile: true, hasTouch: true });
  await phone.route(outside, (route) => route.abort());
  await phone.addInitScript(seed, { me: ME, other: OTHER });
  const page = await phone.newPage();
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message.split('\n')[0]));
  const bot = 'main.phone-screen .phone-leaguebot';
  const PLAYER = 'MOCK PLAYER#EUW';

  /* 15. The forward: a phone asking for /leaguebot (and with the player's two words) lands on /m/leaguebot with them. */
  const asked = {};
  try {
    asked.plain = await forwardOf('/leaguebot', PHONE_UA);
    asked.player = await forwardOf(`/leaguebot?id=${encodeURIComponent(PLAYER)}&server=EUW`, PHONE_UA);
    asked.windowWord = await forwardOf('/leaguebot?music=1', PHONE_UA);
    asked.computer = await forwardOf('/leaguebot', DESKTOP_UA);
  } catch (error) {
    asked.error = error.message.split('\n')[0];
  }
  ok(
    '15 a phone asking for /leaguebot (plain, or ?id=&server=) lands on /m/leaguebot with them; ?music=1 and a computer stay on the desktop page',
    asked.plain === '/m/leaguebot' &&
      (asked.player ?? '').startsWith('/m/leaguebot?') &&
      new URLSearchParams((asked.player ?? '').split('?')[1]).get('id') === PLAYER &&
      new URLSearchParams((asked.player ?? '').split('?')[1]).get('server') === 'EUW' &&
      asked.windowWord === null &&
      asked.computer === null,
    JSON.stringify(asked),
  );

  /* 16. The first screen: the look-up box and FIND A BUILD (Riot's data read), at 390 and 360 with no sideways scroll. */
  let first = false;
  let firstWide = false;
  let firstWords = '';
  let boxWidth = 0;
  let short = ['(not reached)'];
  try {
    await page.goto(`${BASE}/m/leaguebot`, { waitUntil: 'domcontentloaded', timeout: 90000 });
    await page.locator(`${bot} [data-leaguebot-find]`).waitFor({ timeout: 60000 });
    await page.locator(`${bot} section`, { hasText: 'FIND A BUILD' }).first().waitFor({ timeout: 60000 });
    await hydrated(page, `${bot} [data-leaguebot-find] button[type="submit"]`);
    firstWords = ((await page.locator('main.phone-screen h1.phone-title').textContent()) ?? '').trim();
    first = /LEAGUEBOT/.test(firstWords);
    firstWide = await bothWidths(page);
    // The RIOT ID box is wide enough to type a name in at 360 (the row once squeezed it to a sliver beside SERVER).
    await page.setViewportSize({ width: 360, height: 800 });
    await sleep(300);
    boxWidth = Math.round((await page.locator(`${bot} [data-leaguebot-id]`).boundingBox())?.width ?? 0);
    await page.setViewportSize({ width: 390, height: 800 });
    short = await shortKeys(page, 'main.phone-screen');
    await page.screenshot({ path: join(SHOTS, 'leaguebot-first-390.png'), fullPage: true });
  } catch (error) {
    console.log(`      first: ${error.message.split('\n')[0]}`);
  }
  ok('16 /m/leaguebot shows LEAGUEBOT with the look-up box (wide enough to type in at 360) and FIND A BUILD; no sideways scroll at 390/360', first && firstWide && boxWidth >= 200, `title=${firstWords} wide=${firstWide} riot-id box=${boxWidth}px at 360`);

  /* 17. A look-up from the box: the player's tabs come, and the address takes the player on /m/leaguebot (no page load). */
  let looked = false;
  try {
    await mark(page);
    await page.locator(`${bot} [data-leaguebot-id]`).fill(PLAYER);
    await page.locator(`${bot} [data-leaguebot-find] button[type="submit"]`).click();
    await page.locator(`${bot} [role="tablist"]`).waitFor({ timeout: 60000 });
    const here = new URL(page.url());
    looked = here.pathname === '/m/leaguebot' && here.searchParams.get('id') === PLAYER && here.searchParams.get('server') === 'EUW' && (await marked(page));
  } catch (error) {
    console.log(`      look-up: ${error.message.split('\n')[0]}`);
  }
  ok('17 a look-up from the box brings the tabs and writes ?id=&server= on /m/leaguebot, no page load', looked, `at ${pathOf(page)}`);

  /* 18. Every tab by a tap: it is chosen and its panel shows, with no sideways scroll at 390 or 360. */
  const tabs = {};
  try {
    for (const word of ['STATS', 'LIVE', 'REVIEW', 'TIME', 'BUILD', 'IMPROVE']) {
      const key = page.locator(`${bot} [role="tab"]`, { hasText: `[ ${word} ]` }).first();
      await key.tap();
      await page.waitForFunction((w) => document.querySelector(`#lb-tab-${w.toLowerCase()}`)?.getAttribute('aria-selected') === 'true', word, { timeout: 15000 });
      await page.locator(`${bot} #lb-panel-${word.toLowerCase()}`).waitFor({ timeout: 15000 });
      await sleep(800);
      tabs[word] = await bothWidths(page);
      if (!tabs[word]) {
        tabs[`${word}-wide`] = await page.evaluate(() => [...document.querySelectorAll('.phone-leaguebot *')].filter((n) => n.getBoundingClientRect().right > window.innerWidth + 1).slice(0, 4).map((n) => `${n.tagName.toLowerCase()}.${String(n.className).split(' ').slice(0, 3).join('.')}=${Math.round(n.getBoundingClientRect().right)}`));
      }
      await page.screenshot({ path: join(SHOTS, `leaguebot-${word.toLowerCase()}-390.png`), fullPage: true });
    }
  } catch (error) {
    tabs.error = error.message.split('\n')[0];
  }
  const allTabs = ['STATS', 'LIVE', 'REVIEW', 'TIME', 'BUILD', 'IMPROVE'].every((word) => tabs[word] === true);
  ok('18 each of the six tabs, tapped, is chosen and its panel shows, with no sideways scroll at 390/360', allTabs, JSON.stringify(tabs).slice(0, 600));

  /* 19. HOME's tile (under MORE). */
  let tile = '';
  try {
    await page.goto(`${BASE}/m`, { waitUntil: 'domcontentloaded', timeout: 90000 });
    // LEAGUEBOT starts unticked in MODULOS, so its tile waits folded under MORE.
    await hydrated(page, 'main.phone-home .phone-more .phone-fold-key');
    await page.locator('main.phone-home .phone-more .phone-fold-key').click();
    const home = page.locator('a.phone-tile', { hasText: 'LEAGUEBOT' }).first();
    await home.waitFor({ timeout: 30000 });
    tile = (await home.getAttribute('href')) ?? '';
  } catch (error) {
    console.log(`      tile: ${error.message.split('\n')[0]}`);
  }
  ok('19 HOME\'s LEAGUEBOT tile is /m/leaguebot', tile === '/m/leaguebot', tile);

  const windowsHere = await desktopWindow(page);
  ok('20 keys 44 px on /m/leaguebot\'s first screen, no desktop window on /m, no page errors', short.length === 0 && windowsHere.length === 0 && errors.length === 0, `short=${JSON.stringify(short.slice(0, 8))} windows=${JSON.stringify(windowsHere)} errors=${JSON.stringify(errors.slice(0, 3))}`);
  await phone.close();
}

async function honestSteps(browser) {
  const outside = (url) => /^https?:$/.test(url.protocol) && !/^(localhost|127\.0\.0\.1)$/.test(url.hostname);
  const phone = await browser.newContext({ storageState: require('./browser.cjs').olderPhone(BASE), viewport: { width: 390, height: 800 }, userAgent: PHONE_UA, isMobile: true, hasTouch: true });
  await phone.route(outside, (route) => route.abort());
  await phone.addInitScript(seed, { me: ME, other: OTHER });
  const page = await phone.newPage();
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message.split('\n')[0]));
  const card = 'main.phone-screen section.phone-card';
  const KEPT = [['beatbox', 'BEATBOX'], ['animate', 'ANIMATE'], ['browser', 'BROWSER']];
  let short = [];

  /* 21. The three places Luke kept on the desktop: an honest card each, with the key to the desktop page. */
  const kept = {};
  try {
    for (const [slug, label] of KEPT) {
      await page.goto(`${BASE}/m/${slug}`, { waitUntil: 'domcontentloaded', timeout: 90000 });
      await page.locator(card).waitFor({ timeout: 60000 });
      const words = ((await page.locator(card).textContent()) ?? '').replace(/\s+/g, ' ');
      const key = page.locator(`${card} a.phone-key`).first();
      kept[slug] = {
        title: /DESKTOP ONLY FOR NOW/.test(words),
        computer: words.includes(`${label} is made for a computer`),
        promise: /being made|no phone screen yet/i.test(words),
        key: (await key.getAttribute('href')) ?? '',
        wide: await bothWidths(page),
      };
      short = short.concat(await shortKeys(page, 'main.phone-screen'));
      if (slug === 'browser') await page.screenshot({ path: join(SHOTS, 'honest-browser-390.png'), fullPage: true });
    }
  } catch (error) {
    kept.error = error.message.split('\n')[0];
  }
  const keptOk = KEPT.every(([slug]) => kept[slug]?.title && kept[slug].computer && !kept[slug].promise && kept[slug].key === `/${slug}` && kept[slug].wide);
  ok('21 /m/beatbox, /m/animate, /m/browser say DESKTOP ONLY FOR NOW, made for a computer, no promise; the key opens the desktop page; 390/360 fit', keptOk, JSON.stringify(kept));

  /* 22. An address no place owns. */
  let none = {};
  try {
    await page.goto(`${BASE}/m/nowhere-at-all`, { waitUntil: 'domcontentloaded', timeout: 90000 });
    await page.locator(card).waitFor({ timeout: 60000 });
    const words = ((await page.locator(card).textContent()) ?? '').replace(/\s+/g, ' ');
    none = { nothing: /NOTHING HERE/.test(words), desktopWords: /DESKTOP ONLY|THIS PAGE|being made/.test(words), wide: await bothWidths(page) };
    short = short.concat(await shortKeys(page, 'main.phone-screen'));
    await page.screenshot({ path: join(SHOTS, 'honest-nothing-390.png'), fullPage: true });
    await hydrated(page, `${card} a.phone-key`);
    await page.locator(`${card} a.phone-key`, { hasText: 'GO HOME' }).first().tap();
    await page.locator('main.phone-home').waitFor({ timeout: 30000 });
    none.landed = pathOf(page);
  } catch (error) {
    none.error = error.message.split('\n')[0];
  }
  ok('22 an /m address no place owns says NOTHING HERE (no desktop-only words), and GO HOME lands on HOME', none.nothing === true && none.desktopWords === false && none.wide === true && none.landed === '/m', JSON.stringify(none));

  /* 23. HOME's tiles for the three (unticked in MODULOS, so under MORE). */
  const tiles = {};
  try {
    if (pathOf(page) !== '/m') await page.goto(`${BASE}/m`, { waitUntil: 'domcontentloaded', timeout: 90000 });
    await hydrated(page, 'main.phone-home .phone-more .phone-fold-key');
    await page.locator('main.phone-home .phone-more .phone-fold-key').click();
    for (const [slug, label] of KEPT) {
      const tile = page.locator('a.phone-tile', { hasText: label }).first();
      await tile.waitFor({ timeout: 30000 });
      // A tile can wear several tags (WIP, ON BAR, DESKTOP): all of them are read.
      tiles[slug] = { href: (await tile.getAttribute('href')) ?? '', tags: (await tile.locator('.phone-tile-tag').allTextContents()).map((t) => t.trim()) };
    }
  } catch (error) {
    tiles.error = error.message.split('\n')[0];
  }
  ok("23 HOME's BEATBOX, ANIMATE, BROWSER tiles wear DESKTOP and open the desktop page", KEPT.every(([slug]) => tiles[slug]?.href === `/${slug}` && tiles[slug].tags.includes('DESKTOP')), JSON.stringify(tiles));

  /* 24. No forward for the desktop's own places, and the cards' keys, windows and errors. */
  const stays = {};
  try {
    for (const address of ['/beatbox', '/animate', '/browser', '/specimen', '/admin/ops']) stays[address] = await forwardOf(address, PHONE_UA);
  } catch (error) {
    stays.error = error.message.split('\n')[0];
  }
  const windowsHere = await desktopWindow(page);
  ok(
    '24 a phone asking for /beatbox, /animate, /browser, /specimen, /admin/ops stays there; keys 44 px on both cards, no desktop window on /m, no page errors',
    Object.keys(stays).length === 5 && Object.values(stays).every((to) => to === null) && short.length === 0 && windowsHere.length === 0 && errors.length === 0,
    `stays=${JSON.stringify(stays)} short=${JSON.stringify(short.slice(0, 8))} windows=${JSON.stringify(windowsHere)} errors=${JSON.stringify(errors.slice(0, 3))}`,
  );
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
      const only = args.includes('--arcade-only') ? 'arcade' : args.includes('--leaguebot-only') ? 'leaguebot' : args.includes('--honest-only') ? 'honest' : null;
      if (only === null) await deskSteps(browser);
      if (only === null || only === 'arcade') await arcadeSteps(browser);
      if (only === null || only === 'leaguebot') await leaguebotSteps(browser);
      if (only === null || only === 'honest') await honestSteps(browser);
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
