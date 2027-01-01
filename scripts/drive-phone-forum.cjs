/*
 * FORUM on the phone (SPEC-android-app.md, step 8a; android-step8-plan.md), against a LOCAL mock dev server only:
 *   node scripts/drive-phone-forum.cjs --serve [--port 3372] [--red]     (starts and stops its own mock dev server)
 *   node scripts/drive-phone-forum.cjs --base http://localhost:3372 [--red]   (a mock server already running)
 * Never point it at the live site. Nothing it asks for leaves this machine.
 *
 * The mock board is seeded in this browser (`debaser.forum.ugc.v2`): 24 posts by another account, one wearing the tag LORE,
 * one with a reply. Steps:
 *   1. The desktop (1440 wide): + NEW POST on /forum still opens the NEW POST window (PopoutWindow), not the bare form
 *      (ASK 1: NewPostForm's `bare` is absent there).
 *   2. A phone asking for /forum lands on /m/forum: 20 rows of the desktop's own cards, closed, and MORE for the rest.
 *   3. A tap on a row's title opens /m/thread/<id> with the post open, marked read; BACK returns to the board.
 *   4. A tag on a card narrows the board (/m/forum?tags=lore, one row, a chip) without loading a page: PhoneLinks moved it.
 *   5. + NEW POST: a sheet with the bare form (no window); filing a post opens it at its own phone address.
 *   6. REPLY on the post: the reply box is on screen with the keyboard up (390 x 420), and FILE REPLY files it.
 *   7. Shared links: /forum#thread-<id> opens that post, /forum#comment-<id> opens its post at the reply, /forum?music=1 stays
 *      the desktop board.
 *   8. REPORT on somebody's card opens the phone's sheet (the bridge), and BACK closes it.
 *   9. No sideways scroll at 390 and 360 wide on the board and on a post; the board's keys are 44 px; no desktop window on /m.
 *  10. The four tabs and every sort (14b): /forum?view=gallery|streams|activity and ?sort=replies forward to /m/forum with it;
 *      GALLERY shows post 7 (the one with a picture) as a tile, STREAMS the stream record, ACTIVITY the MADE row, FEED the 24
 *      posts, MOST REPLIES leads with post 5, each a tap with no page load; an empty GALLERY says the desktop's line and
 *      CLEAR TAGS clears it; STREAMS says the tags don't apply; no sideways scroll, chips 44 px, no desktop window.
 * --red: the drive stops every tap on a tag before the page's own handlers see it (a listener of the drive's, never the
 * app's), so the tag's link loads a page the old way and step 4 must FAIL: the proof that step 4 tests PhoneLinks.
 */
const { chromium } = require('playwright-core');
const { spawn, execSync } = require('node:child_process');
const { mkdirSync } = require('node:fs');
const { join } = require('node:path');
const { findChrome } = require('./browser.cjs');

const args = process.argv.slice(2);
const opt = (name, fallback) => (args.includes(name) ? args[args.indexOf(name) + 1] : fallback);
const PORT = opt('--port', '3372');
const BASE = opt('--base', `http://localhost:${PORT}`).replace(/\/$/, '');
const SERVE = args.includes('--serve');
if (!/^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(BASE)) {
  console.error('drive-phone-forum: local dev servers only');
  process.exit(2);
}
const RED = args.includes('--red');
const SHOTS = join('Temp', 'drive-phone-forum');
mkdirSync(SHOTS, { recursive: true });
const PHONE_UA = 'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36';

const results = [];
const ok = (name, pass, detail = '') => {
  results.push({ name, pass });
  console.log(`${pass ? 'PASS' : 'FAIL'}  ${name}${detail ? '  -- ' + detail : ''}`);
};
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

/**
 * The board: 24 posts by OTHER ACCOUNT, one month apart in minutes, the 3rd wearing LORE, the 5th with a reply, the 7th with a
 * picture (GALLERY); and two rows off FEED: an unanswered stream record (STREAMS) and a MADE row (ACTIVITY).
 */
function seedThreads() {
  const other = { id: 'other-user', displayName: 'OTHER ACCOUNT' };
  const anchor = { kind: 'board', id: 'board-general', label: 'GENERAL BOARD', href: '/forum' };
  const now = Date.now();
  const threads = [];
  for (let i = 1; i <= 24; i += 1) {
    const id = `phone-forum-${i}`;
    threads.push({
      id,
      title: `PHONE POST ${i}`,
      body: `The words of phone post ${i}, long enough to wrap on a phone screen and show the row's own band of text.`,
      author: other,
      createdAt: new Date(now - i * 60000).toISOString(),
      anchor,
      tags: i === 3 ? [{ id: 'tag-lore', kind: 'user', label: 'LORE' }] : [],
      comments:
        i === 5
          ? [
              { id: 'phone-reply-1', threadId: id, body: 'A REPLY ON POST FIVE.', author: other, createdAt: new Date(now - 30000).toISOString(), tags: [] },
              // Two replies, so MOST REPLIES (step 10) leads with it even after step 6 files one on post 2.
              { id: 'phone-reply-2', threadId: id, body: 'A SECOND REPLY ON POST FIVE.', author: other, createdAt: new Date(now - 20000).toISOString(), tags: [] },
            ]
          : [],
      origin: 'user',
      ...(i === 7 ? { media: { src: '/app-icon-192.png', alt: 'A PICTURE ON POST SEVEN', width: 192, height: 192 } } : {}),
    });
  }
  const off = (id, title, anchorId, minutes) => ({ id, title, body: '', author: other, createdAt: new Date(now - minutes * 60000).toISOString(), anchor: { kind: 'board', id: anchorId, label: 'GENERAL BOARD', href: '/forum' }, tags: [], comments: [], origin: 'user' });
  threads.push(off('phone-forum-stream', 'STREAM :: DRIVE ROOM :: 2026-12-05', 'watch:drive-room', 2));
  threads.push(off('phone-forum-made', 'MADE :: OTHER ACCOUNT :: 2026-12-05', 'made:other-user:2026-12-05', 3));
  return threads;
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
    if (!sessionStorage.getItem('drive-forum-seeded')) {
      sessionStorage.setItem('drive-forum-seeded', '1');
      localStorage.setItem('debaser.forum.ugc.v2', JSON.stringify({ version: 2, threads: ${JSON.stringify(seedThreads())}, pins: [] }));
      localStorage.removeItem('debaser.forum.sort');
    }
  } catch {}
})()`;

/** --red only: the drive's own listener swallows tag taps before React hears them (never the app's doing). */
const DEAF_TAGS = `(() => {
  window.addEventListener('click', (event) => {
    const link = event.target instanceof Element ? event.target.closest('a[href*="#tag-"]') : null;
    if (link !== null) event.stopPropagation();
  }, true);
})()`;

const rows = (page) => page.locator('[data-phone-forum] article[id^="thread-"]');
const noSideways = (page) => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1);
const desktopWindow = (page) =>
  page.evaluate(() =>
    [...document.querySelectorAll('[data-dock-window], body > div > [role="dialog"].frame')]
      .filter((node) => node.getClientRects().length > 0)
      .map((node) => node.getAttribute('data-dock-window') ?? (node.textContent ?? '').slice(0, 30)),
  );
const waitPath = (page, test, timeout = 20000) =>
  page
    .waitForURL((url) => test(url), { timeout })
    .then(() => true, () => false);
const pathOf = (page) => {
  const url = new URL(page.url());
  return url.pathname + url.search + url.hash;
};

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
        for (const warm of ['/forum', '/m/forum', '/m/thread/warm']) await fetch(`${BASE}${warm}`, warm.startsWith('/m') ? { headers: { cookie: 'debaser-layout=phone-always' } } : undefined).catch(() => null);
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
    console.error(`drive-phone-forum: no dev server at ${BASE}`);
    process.exit(2);
  }
  const browser = await chromium.launch({ executablePath: findChrome(), headless: true, args: ['--mute-audio'] });
  const local = (url) => /^https?:$/.test(url.protocol) && !/^(localhost|127\.0\.0\.1)$/.test(url.hostname);
  try {
    /* 1. The desktop's NEW POST is still the window. */
    const desk = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    await desk.addInitScript(SEED);
    await desk.route(local, (route) => route.abort());
    const deskPage = await desk.newPage();
    await deskPage.goto(`${BASE}/forum`, { waitUntil: 'domcontentloaded' });
    try {
      const key = deskPage.locator('button[data-main-key]', { hasText: '+ NEW POST' }).first();
      await key.waitFor({ timeout: 60000 });
      for (let tries = 0; tries < 10 && (await key.getAttribute('aria-expanded')) !== 'true'; tries += 1) {
        await key.click({ timeout: 10000 });
        await deskPage.waitForTimeout(1000);
      }
      const field = deskPage.locator('#new-post-body, #new-post-title').first();
      await field.waitFor({ timeout: 20000 });
      const where = await field.evaluate((node) => {
        const dialog = node.closest('[role="dialog"]');
        return { window: dialog !== null && dialog.classList.contains('frame') && dialog.parentElement?.parentElement === document.body, bare: node.closest('[data-new-post-bare]') !== null, words: dialog?.textContent.slice(0, 40) ?? '' };
      });
      ok('1 desktop: + NEW POST opens the NEW POST window, not the bare form', where.window && !where.bare && /NEW POST/.test(where.words) && new URL(deskPage.url()).pathname === '/forum', JSON.stringify(where));
    } catch (error) {
      const said = await deskPage.evaluate(() => ({ expanded: document.querySelector('button[data-main-key]')?.getAttribute('aria-expanded'), dialogs: [...document.querySelectorAll('[role="dialog"]')].map((d) => d.textContent.slice(0, 30)) })).catch(() => null);
      ok('1 desktop: + NEW POST opens the NEW POST window, not the bare form', false, `${error.message.split('\n')[0]} ${JSON.stringify(said)}`);
    }
    await desk.close();

    /* The phone. */
    const phone = await browser.newContext({ storageState: require('./browser.cjs').olderPhone(BASE), viewport: { width: 390, height: 800 }, userAgent: PHONE_UA, isMobile: true, hasTouch: true });
    await phone.addInitScript(SEED);
    if (RED) await phone.addInitScript(DEAF_TAGS);
    await phone.route(local, (route) => route.abort());
    const page = await phone.newPage();

    /* 2. /forum lands on /m/forum. */
    await page.goto(`${BASE}/forum`, { waitUntil: 'domcontentloaded' });
    const landed = await waitPath(page, (url) => url.pathname === '/m/forum');
    await rows(page).first().waitFor({ timeout: 30000 }).catch(() => null);
    const shown = await rows(page).count();
    const more = await page.locator('[data-phone-forum-more]').innerText().catch(() => '');
    const closed = await page.evaluate(() => [...document.querySelectorAll('[data-phone-forum] details')].every((d) => !d.open));
    ok('2 a phone asking for /forum lands on /m/forum: 20 closed rows and MORE', landed && shown === 20 && /4 LEFT/.test(more) && closed, `at ${pathOf(page)}, ${shown} rows, more "${more}", closed=${closed}`);
    await page.screenshot({ path: join(SHOTS, 'board-390.png') });
    const boardWide390 = await noSideways(page);
    const keysTall = await page.evaluate(() =>
      [...document.querySelectorAll('[data-phone-new-post], [data-phone-forum] .phone-chip, [data-phone-forum-more]')].every((key) => key.getBoundingClientRect().height >= 43.5),
    );

    /* 3. A row's title opens the post. */
    const firstId = (await rows(page).first().getAttribute('id')).slice('thread-'.length);
    await rows(page).first().locator('summary').click({ position: { x: 30, y: 12 } });
    const opened = await waitPath(page, (url) => url.pathname === `/m/thread/${firstId}`);
    const isOpen = await page.locator(`[data-phone-thread="${firstId}"] details[open]`).count().catch(() => 0);
    await page.screenshot({ path: join(SHOTS, 'thread-390.png') });
    const threadWide390 = await noSideways(page);
    await page.setViewportSize({ width: 360, height: 800 });
    const threadWide360 = await noSideways(page);
    await page.setViewportSize({ width: 390, height: 800 });
    await page.locator('.phone-back-key').click();
    const back = await waitPath(page, (url) => url.pathname === '/m/forum');
    ok('3 a row opens /m/thread/<id> with the post open; BACK returns to the board', opened && isOpen === 1 && back, `at ${pathOf(page)}, open=${isOpen}`);

    /* 4. A tag narrows the board, moved by PhoneLinks (no page load). */
    await rows(page).first().waitFor({ timeout: 15000 });
    await page.evaluate(() => {
      window.__driveStillHere = true;
    });
    const tag = page.locator('[data-phone-forum] a[href*="#tag-lore"]').first();
    let tagged = false;
    let chip = '';
    let tagRows = 0;
    let stayed = false;
    try {
      await tag.click({ timeout: 10000 });
      tagged = await waitPath(page, (url) => url.pathname === '/m/forum' && url.searchParams.get('tags') === 'lore');
      await page.waitForFunction(() => document.querySelectorAll('[data-phone-forum] article[id^="thread-"]').length === 1, null, { timeout: 10000 }).catch(() => null);
      tagRows = await rows(page).count();
      chip = await page.locator('[data-phone-forum-tags]').innerText().catch(() => '');
      stayed = await page.evaluate(() => window.__driveStillHere === true);
    } catch (error) {
      chip = error.message.split('\n')[0];
    }
    ok('4 a tag on a card narrows the board in place (/m/forum?tags=lore, one row, a chip, no page load)', tagged && tagRows === 1 && /LORE/.test(chip) && stayed, `at ${pathOf(page)}, ${tagRows} rows, chip "${chip}", same page=${stayed}`);

    /* 5. + NEW POST: the bare form in a sheet; filing opens the post. */
    await page.goto(`${BASE}/m/forum`, { waitUntil: 'domcontentloaded' });
    await rows(page).first().waitFor({ timeout: 30000 });
    await page.locator('[data-phone-new-post]').click();
    let filedAt = '';
    let sheetOk = false;
    try {
      await page.locator('.phone-sheet [data-new-post-bare]').waitFor({ timeout: 15000 });
      sheetOk = (await page.locator('.z-popout').count()) === 0;
      const sheetWide = await noSideways(page);
      sheetOk = sheetOk && sheetWide;
      await page.locator('#new-post-title').fill('A POST FROM THE PHONE');
      await page.locator('#new-post-body').fill('Written on a phone, in the sheet, with the bare form.');
      await page.locator('.phone-sheet button[type="submit"]').click();
      await waitPath(page, (url) => url.pathname.startsWith('/m/thread/'));
      await page.locator('[data-phone-thread] details[open]').waitFor({ timeout: 15000 });
      filedAt = pathOf(page);
    } catch (error) {
      filedAt = `${pathOf(page)} (${error.message.split('\n')[0]})`;
    }
    const filedTitle = await page.locator('[data-phone-thread]').innerText().catch(() => '');
    ok('5 + NEW POST opens the bare form in a sheet (no window); filing opens the new post at its phone address', sheetOk && filedAt.startsWith('/m/thread/') && /A POST FROM THE PHONE/.test(filedTitle), `at ${filedAt}, sheet=${sheetOk}`);

    /* 6. REPLY with the keyboard up. */
    await page.goto(`${BASE}/m/thread/phone-forum-2`, { waitUntil: 'domcontentloaded' });
    let replied = false;
    let inView = false;
    let attachOpens = false;
    try {
      await page.locator('[data-phone-thread] button', { hasText: '[ REPLY ]' }).first().click({ timeout: 30000 });
      const box = page.locator('[data-phone-thread] textarea[placeholder="Reply..."]').first();
      await box.waitFor({ timeout: 10000 });
      const attach = page.locator('[data-phone-thread] summary', { hasText: '[ + ATTACH ]' }).first();
      if ((await attach.count()) > 0) {
        await attach.click();
        attachOpens = await attach.evaluate((node) => node.parentElement.open === true);
      } else attachOpens = 'none';
      await page.setViewportSize({ width: 390, height: 420 });
      await box.focus();
      await sleep(400);
      inView = await box.evaluate((node) => {
        const r = node.getBoundingClientRect();
        if (r.top < 0 || r.top >= window.innerHeight) return false;
        const hit = document.elementFromPoint(r.left + 10, Math.min(r.top + 10, window.innerHeight - 1));
        return hit === node || node.contains(hit);
      });
      await box.fill('A REPLY FROM THE PHONE.');
      await page.locator('[data-phone-thread] button', { hasText: '[ FILE REPLY ]' }).first().click();
      replied = await page
        .waitForFunction(() => document.querySelector('[data-phone-thread]')?.textContent.includes('A REPLY FROM THE PHONE.') && document.querySelector('[data-phone-thread]')?.textContent.includes('REPLY FILED.'), null, { timeout: 15000 })
        .then(() => true, () => false);
    } catch (error) {
      console.log(`      reply: ${error.message.split('\n')[0]}`);
    }
    await page.setViewportSize({ width: 390, height: 800 });
    ok('6 REPLY: [ + ATTACH ] opens inside the post, the box is on screen and uncovered with the keyboard up (390 x 420), and FILE REPLY files it', attachOpens === true && inView && replied, `attach=${attachOpens} inView=${inView} replied=${replied}`);

    /* 7. Shared links. */
    await page.goto(`${BASE}/forum#thread-phone-forum-7`, { waitUntil: 'domcontentloaded' });
    const sharedPost = await waitPath(page, (url) => url.pathname === '/m/thread/phone-forum-7');
    await page.goto(`${BASE}/forum#comment-phone-reply-1`, { waitUntil: 'domcontentloaded' });
    const sharedReply = await waitPath(page, (url) => url.pathname === '/m/thread/phone-forum-5' && url.hash === '#comment-phone-reply-1');
    const replyThere = await page.locator('#comment-phone-reply-1').count().catch(() => 0);
    await page.goto(`${BASE}/forum?music=1`, { waitUntil: 'domcontentloaded' });
    await sleep(1500);
    const stayedDesktop = new URL(page.url()).pathname === '/forum';
    ok('7 shared links: #thread- opens that post, #comment- opens its post at the reply, ?music=1 stays the desktop board', sharedPost && sharedReply && replyThere === 1 && stayedDesktop, `post=${sharedPost} reply=${sharedReply}/${replyThere} desktop=${stayedDesktop}`);

    /* 8. REPORT through the bridge. */
    await page.goto(`${BASE}/m/thread/phone-forum-4`, { waitUntil: 'domcontentloaded' });
    let reportSheet = false;
    let reportGone = false;
    try {
      await page.locator('[data-phone-thread] button', { hasText: '[ REPORT ]' }).first().click({ timeout: 30000 });
      // Step 8d: the sheet holds the real REPORT form (signed in) or SIGN IN TO REPORT. (signed out); either way the sheet itself.
      reportSheet = await page.locator('.phone-sheet').filter({ hasText: 'REPORT' }).first().waitFor({ timeout: 10000 }).then(() => true, () => false);
      await page.goBack();
      reportGone = await page.locator('.phone-sheet').waitFor({ state: 'detached', timeout: 10000 }).then(() => true, () => false);
    } catch (error) {
      console.log(`      report: ${error.message.split('\n')[0]}`);
    }
    const stillPost = new URL(page.url()).pathname === '/m/thread/phone-forum-4';
    ok('8 REPORT on a card opens the phone sheet; BACK closes it and stays on the post', reportSheet && reportGone && stillPost, `sheet=${reportSheet} gone=${reportGone} at ${pathOf(page)}`);

    /* 9. Widths, keys, no desktop window. */
    await page.goto(`${BASE}/m/forum`, { waitUntil: 'domcontentloaded' });
    await rows(page).first().waitFor({ timeout: 30000 });
    await page.setViewportSize({ width: 360, height: 800 });
    const boardWide360 = await noSideways(page);
    await page.screenshot({ path: join(SHOTS, 'board-360.png') });
    await page.setViewportSize({ width: 390, height: 800 });
    const windowsFound = await desktopWindow(page);
    const noWindow = windowsFound.length === 0;
    ok('9 no sideways scroll (board 390/360, post 390/360), keys 44 px, no desktop window on /m', boardWide390 && boardWide360 && threadWide390 && threadWide360 && keysTall && noWindow, `board ${boardWide390}/${boardWide360} post ${threadWide390}/${threadWide360} keys=${keysTall} windows=${JSON.stringify(windowsFound)}`);

    /* 10. The board's four tabs and every sort (14b). */
    const tabsAsked = {};
    for (const search of ['?view=gallery', '?view=streams', '?view=activity', '?sort=replies', '?view=gallery&sort=title']) {
      const response = await fetch(`${BASE}/forum${search}`, { redirect: 'manual', headers: { 'user-agent': PHONE_UA, cookie: 'debaser-layout=phone-always' } });
      const to = response.status === 307 ? new URL(response.headers.get('location'), BASE) : null;
      tabsAsked[search] = to === null ? null : to.pathname + to.search;
    }
    const tabsForwarded = Object.entries(tabsAsked).every(([search, to]) => to === `/m/forum${search}`);
    const tab = (label) => page.locator('[data-phone-forum-views] button', { hasText: label }).first();
    const tabs = { gallery: false, streams: false, activity: false, feed: false, replies: false, empty: false, setAside: false };
    const tabNotes = [];
    let tabKeys = false;
    let tabWide = false;
    try {
      await page.goto(`${BASE}/m/forum`, { waitUntil: 'domcontentloaded' });
      await rows(page).first().waitFor({ timeout: 30000 });
      await page.evaluate(() => { window.__driveMark = 'kept'; });
      const kept = () => page.evaluate(() => window.__driveMark === 'kept').catch(() => false);
      // GALLERY: the one post with a picture, drawn open as a tile.
      await tab('GALLERY').click();
      const toGallery = await waitPath(page, (url) => url.pathname === '/m/forum' && url.searchParams.get('view') === 'gallery');
      await page.locator('[data-phone-forum] ul[data-view="gallery"] > li').first().waitFor({ timeout: 15000 }).catch(() => {});
      const tiles = await page.locator('[data-phone-forum] ul[data-view="gallery"] > li').count();
      const galleryText = await page.locator('[data-phone-forum] ul[data-view="gallery"]').first().textContent().catch(() => '');
      const pressed = await tab('GALLERY').getAttribute('aria-pressed');
      tabWide = (await noSideways(page)) && (await page.setViewportSize({ width: 360, height: 800 }).then(() => sleep(300)).then(() => noSideways(page)));
      await page.setViewportSize({ width: 390, height: 800 });
      await page.screenshot({ path: join(SHOTS, 'gallery-390.png') });
      tabs.gallery = toGallery && tiles === 1 && /PHONE POST 7/.test(galleryText ?? '') && pressed === 'true' && (await kept());
      tabNotes.push(`gallery tiles=${tiles} pressed=${pressed}`);
      // STREAMS: only the stream record (unanswered, so not on FEED).
      await tab('STREAMS').click();
      const toStreams = await waitPath(page, (url) => url.searchParams.get('view') === 'streams');
      await page.waitForFunction(() => document.querySelectorAll('[data-phone-forum] article[id^="thread-"]').length === 1, null, { timeout: 15000 }).catch(() => {});
      const streamIds = await rows(page).evaluateAll((all) => all.map((node) => node.id));
      tabs.streams = toStreams && streamIds.length === 1 && streamIds[0] === 'thread-phone-forum-stream' && (await kept());
      tabNotes.push(`streams=${JSON.stringify(streamIds)}`);
      // ACTIVITY: only the MADE row.
      await tab('ACTIVITY').click();
      const toActivity = await waitPath(page, (url) => url.searchParams.get('view') === 'activity');
      await page.waitForFunction(() => [...document.querySelectorAll('[data-phone-forum] article[id^="thread-"]')].some((node) => node.id === 'thread-phone-forum-made'), null, { timeout: 15000 }).catch(() => {});
      const activityIds = await rows(page).evaluateAll((all) => all.map((node) => node.id));
      tabs.activity = toActivity && activityIds.length === 1 && activityIds[0] === 'thread-phone-forum-made' && (await kept());
      tabNotes.push(`activity=${JSON.stringify(activityIds)}`);
      // FEED: the word leaves the address (the desktop writes none for FEED), and the 24 posts are back (20 and MORE).
      await tab('FEED').click();
      const toFeed = await waitPath(page, (url) => url.pathname === '/m/forum' && url.searchParams.get('view') === null);
      await page.waitForFunction(() => document.querySelectorAll('[data-phone-forum] article[id^="thread-"]').length === 20, null, { timeout: 15000 }).catch(() => {});
      tabs.feed = toFeed && (await rows(page).count()) === 20 && (await kept());
      // MOST REPLIES: the post with a reply leads.
      await page.locator('[data-phone-forum] [role="group"][aria-label="Sort"] button', { hasText: 'MOST REPLIES' }).first().click();
      const toReplies = await waitPath(page, (url) => url.searchParams.get('sort') === 'replies');
      await page.waitForFunction(() => document.querySelector('[data-phone-forum] article[id^="thread-"]')?.id === 'thread-phone-forum-5', null, { timeout: 15000 }).catch(() => {});
      const lead = await rows(page).first().getAttribute('id');
      tabs.replies = toReplies && lead === 'thread-phone-forum-5' && (await kept());
      tabNotes.push(`replies lead=${lead}`);
      tabKeys = await page.evaluate(() => [...document.querySelectorAll('[data-phone-forum] .phone-chip')].every((key) => key.getBoundingClientRect().height >= 43.5));
      // An empty GALLERY says the desktop's own line, and CLEAR TAGS brings the picture back.
      await page.goto(`${BASE}/m/forum?view=gallery&tags=lore`, { waitUntil: 'domcontentloaded' });
      const emptyLine = await page.locator('[data-phone-forum-empty]').first().textContent({ timeout: 30000 }).then((t) => (t ?? '').replace(/\s+/g, ' ').trim(), () => '');
      await page.locator('[data-phone-forum-empty] button', { hasText: 'CLEAR TAGS' }).first().click();
      const cleared = await waitPath(page, (url) => url.searchParams.get('view') === 'gallery' && url.searchParams.get('tags') === null);
      await page.locator('[data-phone-forum] ul[data-view="gallery"] > li').first().waitFor({ timeout: 15000 }).catch(() => {});
      tabs.empty = /^NO PICTURES TAGGED LORE\./.test(emptyLine) && /FEED/.test(emptyLine) && cleared && (await page.locator('[data-phone-forum] ul[data-view="gallery"] > li').count()) === 1;
      tabNotes.push(`empty="${emptyLine}" cleared=${cleared}`);
      // STREAMS sets a tag aside (12A): said, and the record still shows.
      await page.goto(`${BASE}/m/forum?view=streams&tags=lore`, { waitUntil: 'domcontentloaded' });
      await rows(page).first().waitFor({ timeout: 30000 }).catch(() => {});
      const asideNote = await page.locator('[data-phone-forum]').getByText("TAGS DON'T APPLY TO STREAMS.").count();
      tabs.setAside = asideNote === 1 && (await rows(page).count()) === 1 && (await page.locator('[data-phone-forum-tags]').count()) === 0;
    } catch (error) {
      tabNotes.push(`${error.message.split('\n')[0]} at ${pathOf(page)}`);
    }
    const tabWindows = await desktopWindow(page);
    ok(
      '10 the board\'s four tabs and every sort on the phone (14b): a phone asking for /forum?view=<tab> or ?sort=replies lands on /m/forum with it; GALLERY shows the picture post as a tile, STREAMS the stream record, ACTIVITY the MADE row, FEED the 24 posts again, MOST REPLIES leads with the post that has a reply, each with no page load; an empty GALLERY says the desktop\'s line and CLEAR TAGS clears it; STREAMS says the tags don\'t apply; no sideways scroll at 390/360, chips 44 px, no desktop window',
      tabsForwarded && Object.values(tabs).every(Boolean) && tabKeys && tabWide && tabWindows.length === 0,
      `asked=${JSON.stringify(tabsAsked)} ${JSON.stringify(tabs)} keys=${tabKeys} wide=${tabWide} windows=${JSON.stringify(tabWindows)} ${tabNotes.join('; ')}`,
    );
    await phone.close();
  } finally {
    await browser.close();
    stopServer(server);
  }
  const failed = results.filter((r) => !r.pass).length;
  console.log(`\ndrive-phone-forum${RED ? ' (--red)' : ''}: ${results.length - failed}/${results.length} passed`);
  process.exit(failed > 0 ? 1 : 0);
})().catch((error) => {
  console.error(error);
  process.exit(1);
});
