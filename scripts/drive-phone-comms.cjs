/*
 * COMMS on the phone and its comms line (SPEC-android-app.md, step 8c; android-step8-plan.md), against a LOCAL mock dev
 * server only:
 *   node scripts/drive-phone-comms.cjs --serve [--port 3374]     (starts and stops its own mock dev server)
 *   node scripts/drive-phone-comms.cjs --base http://localhost:3374   (a mock server already running)
 * Never point it at the live site. Nothing it asks for leaves this machine: every request to another host is stopped.
 *
 * Seeded in this browser: two mock accounts (TEST DRIVE, signed in, and OTHER ACCOUNT) and one conversation between them
 * with two messages from OTHER ACCOUNT (`debaser.comms.mock.v2`). A message "arrives" the way it does from another tab of
 * this browser: a second page of the drive files it in the store, and the mock store hears the browser's storage event.
 * Steps:
 *   1. A phone asking for /comms is sent to /m/comms: the list of conversations, one pane (no open conversation beside it).
 *   2. A tap on the conversation opens it on its own pane with [ <- LIST ]; with the keyboard up (390 x 420) the reply box
 *      is in view, and a message typed and sent is drawn in the conversation.
 *   3. [ <- LIST ] goes back to the list.
 *   4. On the FORUM, a message from OTHER ACCOUNT shows the comms line under the top line: who, and the first words. The
 *      desktop's pop-up window is not drawn.
 *   5. A press on the line opens COMMS without loading a page, with that conversation the one picked in the list.
 *   6. × hides the line and the reader stays where they were; on COMMS itself an arrival shows no line.
 *   7. No sideways scroll at 390 and 360 wide (list, conversation, the line); the keys are 44 px tall; no desktop window
 *      on /m; no page errors.
 * Proved red by hand (docs/phone.md): with PhoneCommsBanner drawing nothing steps 4 to 6 fail, and with /comms out of
 * the phone's forwards step 1 fails.
 */
const { chromium } = require('playwright-core');
const { spawn, execSync } = require('node:child_process');
const { mkdirSync } = require('node:fs');
const { join } = require('node:path');
const { findChrome } = require('./browser.cjs');

const args = process.argv.slice(2);
const opt = (name, fallback) => (args.includes(name) ? args[args.indexOf(name) + 1] : fallback);
const PORT = opt('--port', '3374');
const BASE = opt('--base', `http://localhost:${PORT}`).replace(/\/$/, '');
const SERVE = args.includes('--serve');
if (!/^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(BASE)) {
  console.error('drive-phone-comms: local dev servers only');
  process.exit(2);
}
const SHOTS = join('Temp', 'drive-phone-comms');
mkdirSync(SHOTS, { recursive: true });
const PHONE_UA = 'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36';
const ME = 'drive-user';
const THEM = 'other-user';
const THREAD = `dm:${ME}|${THEM}`;

const results = [];
const ok = (name, pass, detail = '') => {
  results.push({ name, pass });
  console.log(`${pass ? 'PASS' : 'FAIL'}  ${name}${detail ? '  -- ' + detail : ''}`);
};
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

function seedThread() {
  const now = Date.now();
  const at = (minutes) => new Date(now - minutes * 60000).toISOString();
  const message = (id, body, minutes) => ({ id, threadId: THREAD, authorId: THEM, authorName: 'OTHER ACCOUNT', body, createdAt: at(minutes) });
  return {
    id: THREAD,
    participants: [ME, THEM],
    kind: 'dm',
    name: '',
    ownerId: null,
    createdAt: at(30),
    updatedAt: at(10),
    messages: [message('seed-1', 'ARE YOU ON THE PHONE NOW?', 20), message('seed-2', 'THE HARBOUR LIGHT IS OUT AGAIN.', 10)],
    readAt: { [ME]: at(30), [THEM]: at(10) },
  };
}

// Once per browser (a localStorage mark, not sessionStorage: the drive's second page is a new tab and must not seed again).
const SEED = `(() => {
  try {
    if (localStorage.getItem('drive-comms-seeded') === '1') return;
    localStorage.setItem('drive-comms-seeded', '1');
    const at = new Date().toISOString();
    const account = (id, name) => ({ id, email: id + '@debaser.site', displayName: name, createdAt: at, salt: '', secretHash: '', hidden: true });
    localStorage.setItem('debaser.auth.mock.v1', JSON.stringify({ users: [account('${ME}', 'TEST DRIVE'), account('${THEM}', 'OTHER ACCOUNT')], bannedIds: [], sessionUserId: '${ME}' }));
    localStorage.setItem('debaser.tour.v2', 'skipped');
    localStorage.setItem('debaser.lost-account.never.v1', '1');
    const profile = (id, name) => ({ userId: id, displayName: name, bio: '', tags: [], comments: [], updatedAt: at, privacySeen: true });
    localStorage.setItem('debaser.profile.mock.v1', JSON.stringify({ version: 1, profiles: { '${ME}': profile('${ME}', 'TEST DRIVE'), '${THEM}': profile('${THEM}', 'OTHER ACCOUNT') } }));
    localStorage.setItem('debaser.comms.mock.v2', JSON.stringify({ version: 2, threads: [${JSON.stringify(seedThread())}] }));
  } catch {}
})()`;

/** Files a message from OTHER ACCOUNT in the store from another page of this browser (its storage event reaches the phone's page). */
async function arrive(other, id, body) {
  await other.evaluate(
    ({ thread, them, id: messageId, body: words }) => {
      const stored = JSON.parse(localStorage.getItem('debaser.comms.mock.v2'));
      const at = new Date().toISOString();
      const held = stored.threads.find((item) => item.id === thread);
      held.messages.push({ id: messageId, threadId: thread, authorId: them, authorName: 'OTHER ACCOUNT', body: words, createdAt: at });
      held.updatedAt = at;
      localStorage.setItem('debaser.comms.mock.v2', JSON.stringify(stored));
    },
    { thread: THREAD, them: THEM, id, body },
  );
}

const noSideways = (page) => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1);
const desktopWindow = (page) =>
  page.evaluate(() =>
    [...document.querySelectorAll('[data-dock-window], body > div > [role="dialog"].frame')]
      .filter((node) => node.getClientRects().length > 0)
      .map((node) => node.getAttribute('data-dock-window') ?? (node.textContent ?? '').slice(0, 30)),
  );
/** Every visible key, link and box in the scope shorter than a thumb (44 px), by its words. */
const shortKeys = (page, scope) =>
  page.evaluate((selector) => {
    const root = document.querySelector(selector);
    if (root === null) return ['(no screen)'];
    return [...root.querySelectorAll('a[href], button, input, textarea')]
      .filter((node) => node.getClientRects().length > 0)
      .filter((node) => node.getBoundingClientRect().height < 43.5)
      .map((node) => `${(node.textContent || node.getAttribute('placeholder') || node.getAttribute('aria-label') || node.tagName).trim().slice(0, 24)}=${Math.round(node.getBoundingClientRect().height)}`);
  }, scope);
const waitPath = (page, test, timeout = 20000) =>
  page
    .waitForURL((url) => test(url), { timeout })
    .then(() => true, () => false);
const pathOf = (page) => {
  const url = new URL(page.url());
  return url.pathname + url.search + url.hash;
};
const mark = (page) => page.evaluate(() => { window.__driveMark = 'kept'; });
const marked = (page) => page.evaluate(() => window.__driveMark === 'kept').catch(() => false);
/** The two panes of the console: is each drawn? */
const panes = (page) =>
  page.evaluate(() => {
    const root = document.querySelector('.phone-comms');
    if (root === null) return { list: false, thread: false };
    const sections = [...root.querySelectorAll('section')];
    const shown = (node) => node !== undefined && node.getClientRects().length > 0;
    return { list: shown(sections[0]), thread: shown(sections[1]) };
  });
const line = (page) => page.locator('[data-phone-comms-banner]');
const lineWords = (page) => line(page).first().textContent({ timeout: 10000 }).then((t) => t.replace(/\s+/g, ' ').trim(), () => null);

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
        for (const warm of ['/m/comms', '/m/forum', '/comms']) await fetch(`${BASE}${warm}`, warm.startsWith('/m') ? { headers: { cookie: 'debaser-layout=phone-always' } } : undefined).catch(() => null);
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
    console.error(`drive-phone-comms: no dev server at ${BASE}`);
    process.exit(2);
  }
  const browser = await chromium.launch({ executablePath: findChrome(), headless: true, args: ['--mute-audio'] });
  const outside = (url) => /^https?:$/.test(url.protocol) && !/^(localhost|127\.0\.0\.1)$/.test(url.hostname);
  try {
    const phone = await browser.newContext({ storageState: require('./browser.cjs').olderPhone(BASE), viewport: { width: 390, height: 800 }, userAgent: PHONE_UA, isMobile: true, hasTouch: true });
    await phone.addInitScript(SEED);
    await phone.route(outside, (route) => route.abort());
    const page = await phone.newPage();
    const errors = [];
    page.on('pageerror', (error) => errors.push(error.message.split('\n')[0]));

    /* 1. /comms on a phone, the list alone. */
    await page.goto(`${BASE}/comms`, { waitUntil: 'domcontentloaded' });
    const forwarded = new URL(page.url()).pathname === '/m/comms';
    const row = page.locator('.phone-comms section').first().locator('li button').first();
    const listed = await row.waitFor({ timeout: 30000 }).then(async () => /OTHER ACCOUNT/.test(await row.textContent()), () => false);
    const first = await panes(page);
    ok('1 /comms on a phone opens /m/comms: the list of conversations alone', forwarded && listed && first.list && !first.thread, `at ${pathOf(page)} listed=${listed} panes=${JSON.stringify(first)}`);
    const listWide390 = await noSideways(page);
    await page.setViewportSize({ width: 360, height: 800 });
    const listWide360 = await noSideways(page);
    const listShort = await shortKeys(page, '.phone-body');
    await page.setViewportSize({ width: 390, height: 800 });
    await page.screenshot({ path: join(SHOTS, 'list-390.png') });

    /* 2. Open the conversation; the box with the keyboard up; send. */
    let opened = false;
    let boxInView = false;
    let sent = false;
    let threadShort = ['(not reached)'];
    let threadWide390 = false;
    let threadWide360 = false;
    try {
      await row.click({ timeout: 20000 });
      await page.locator('#comms-page-body').waitFor({ timeout: 20000 });
      const shown = await panes(page);
      const words = (await page.locator('.phone-comms section').nth(1).textContent()) ?? '';
      opened = !shown.list && shown.thread && /THE HARBOUR LIGHT IS OUT AGAIN/.test(words) && (await page.getByText('[ ← LIST ]').isVisible());
      threadWide390 = await noSideways(page);
      await page.setViewportSize({ width: 360, height: 800 });
      threadWide360 = await noSideways(page);
      threadShort = await shortKeys(page, '.phone-body');
      // The keyboard up: the screen is about half as tall.
      await page.setViewportSize({ width: 390, height: 420 });
      const box = page.locator('#comms-page-body');
      await box.focus();
      await sleep(400);
      // A phone's browser brings the field with the keyboard into view itself; headless Chrome does not, so do what it does.
      boxInView = await box.evaluate((node) => {
        node.scrollIntoView({ block: 'nearest' });
        const rect = node.getBoundingClientRect();
        if (rect.top < 0 || rect.bottom > window.innerHeight + 1) return false;
        // Nothing of the phone's own (the top line, the foot) lies over it.
        const hit = document.elementFromPoint(rect.left + rect.width / 2, rect.top + rect.height / 2);
        return hit === node || node.contains(hit);
      });
      await page.screenshot({ path: join(SHOTS, 'thread-keyboard-390x420.png') });
      for (let tries = 0; tries < 3 && !sent; tries += 1) {
        await box.fill('ON MY WAY WITH A TORCH.');
        await page.getByRole('button', { name: '[ SEND ]' }).click();
        sent = await page.locator('.phone-comms section').nth(1).getByText('ON MY WAY WITH A TORCH.').first().waitFor({ timeout: 8000 }).then(() => true, () => false);
      }
    } catch (error) {
      console.log(`      open: ${error.message.split('\n')[0]}`);
    }
    await page.setViewportSize({ width: 390, height: 800 });
    ok('2 a tap opens the conversation on its own pane; with the keyboard up the box is in view; a sent message is drawn', opened && boxInView && sent, `opened=${opened} box=${boxInView} sent=${sent}`);

    /* 3. Back to the list. */
    let back = false;
    try {
      await page.getByText('[ ← LIST ]').click({ timeout: 10000 });
      const shown = await panes(page);
      back = shown.list && !shown.thread;
    } catch (error) {
      console.log(`      back: ${error.message.split('\n')[0]}`);
    }
    ok('3 [ <- LIST ] goes back to the list', back);

    /* 4. A message arrives while the reader is on the FORUM. */
    const other = await phone.newPage();
    await other.goto(`${BASE}/app-icon-192.png`, { waitUntil: 'domcontentloaded' }).catch(() => null);
    await page.goto(`${BASE}/m/forum`, { waitUntil: 'domcontentloaded' });
    await page.locator('.phone-top-line').first().waitFor({ timeout: 30000 }).catch(() => null);
    await sleep(2500);
    const before = await line(page).count();
    await arrive(other, 'arrive-1', 'THE BOAT IS IN. COME DOWN TO THE HARBOUR WHEN YOU CAN, BRING THE BIG TORCH AND THE SPARE BATTERIES TOO.');
    const words = await lineWords(page);
    const popups = await desktopWindow(page);
    const lineWide390 = await noSideways(page);
    await page.setViewportSize({ width: 360, height: 800 });
    const lineWide360 = await noSideways(page);
    const lineShort = await shortKeys(page, '[data-phone-comms-banner]');
    await page.setViewportSize({ width: 390, height: 800 });
    if (words !== null) await page.screenshot({ path: join(SHOTS, 'line-390.png') });
    ok(
      '4 a message on the FORUM shows the comms line: who and the first words; no desktop pop-up',
      before === 0 && words !== null && words.startsWith('OTHER ACCOUNT THE BOAT IS IN.') && words.includes('…') && popups.length === 0,
      `before=${before} line="${words}" windows=${JSON.stringify(popups)}`,
    );

    /* 5. A press opens COMMS on that conversation, no page load. */
    let toComms = false;
    let picked = false;
    try {
      await mark(page);
      await page.locator('.phone-comms-banner-open').click({ timeout: 10000 });
      toComms = (await waitPath(page, (url) => url.pathname === '/m/comms')) && (await marked(page));
      const first = page.locator('.phone-comms section').first().locator('li button').first();
      await first.waitFor({ timeout: 20000 });
      picked = /bg-pointed/.test((await first.getAttribute('class')) ?? '') && /THE BOAT IS IN/.test((await first.textContent()) ?? '');
    } catch (error) {
      console.log(`      open line: ${error.message.split('\n')[0]}`);
    }
    const goneOnComms = (await line(page).count()) === 0;
    ok('5 a press on the line opens COMMS without loading a page, that conversation picked', toComms && picked && goneOnComms, `comms=${toComms} picked=${picked} line gone=${goneOnComms} at ${pathOf(page)}`);

    /* 6. × hides it; on COMMS no line. */
    await arrive(other, 'arrive-on-comms', 'SEEN ON COMMS ITSELF.');
    await sleep(2500);
    const noneOnComms = (await line(page).count()) === 0;
    await page.goto(`${BASE}/m/forum`, { waitUntil: 'domcontentloaded' });
    await page.locator('.phone-top-line').first().waitFor({ timeout: 30000 }).catch(() => null);
    await sleep(2500);
    const quietOnLoad = (await line(page).count()) === 0;
    let closed = false;
    try {
      await arrive(other, 'arrive-2', 'ONE MORE THING.');
      await line(page).waitFor({ timeout: 10000 });
      await page.locator('[data-phone-comms-banner] button[aria-label="Close"]').click({ timeout: 10000 });
      await sleep(500);
      closed = (await line(page).count()) === 0 && new URL(page.url()).pathname === '/m/forum';
    } catch (error) {
      console.log(`      close: ${error.message.split('\n')[0]}`);
    }
    ok('6 x hides the line, the reader stays on the FORUM; on COMMS and on a fresh page no line', closed && noneOnComms && quietOnLoad, `closed=${closed} on comms none=${noneOnComms} fresh page quiet=${quietOnLoad} at ${pathOf(page)}`);
    await other.close();

    /* 7. Widths, keys, no desktop window, no page errors. */
    await page.goto(`${BASE}/m/comms`, { waitUntil: 'domcontentloaded' });
    await page.locator('.phone-comms section').first().waitFor({ timeout: 30000 }).catch(() => null);
    const windowsFound = await desktopWindow(page);
    const short = [...listShort, ...threadShort, ...lineShort];
    ok(
      '7 no sideways scroll (list, conversation, line; 390/360), keys 44 px, no desktop window on /m, no page errors',
      listWide390 && listWide360 && threadWide390 && threadWide360 && lineWide390 && lineWide360 && short.length === 0 && windowsFound.length === 0 && errors.length === 0,
      `list ${listWide390}/${listWide360} thread ${threadWide390}/${threadWide360} line ${lineWide390}/${lineWide360} short=${JSON.stringify(short)} windows=${JSON.stringify(windowsFound)} errors=${JSON.stringify(errors.slice(0, 3))}`,
    );
    await phone.close();
  } finally {
    await browser.close();
    stopServer(server);
  }
  const failed = results.filter((r) => !r.pass).length;
  console.log(`\ndrive-phone-comms: ${results.length - failed}/${results.length} passed`);
  process.exit(failed > 0 ? 1 : 0);
})().catch((error) => {
  console.error(error);
  process.exit(1);
});
