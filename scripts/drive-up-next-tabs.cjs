/*
 * Drives UP NEXT steps 8 and 9 (SPEC-up-next.md; Luke, 2026-11-30: "Build both (Recommended)") on a local dev server with mock
 * data only. The site's half, with a pretend DEBASER extension standing in the page (`window.chrome.runtime`):
 *
 *   tabs     MEDIA IN ORDINARY TABS on the PRIVACY tab: the page takes what the extension holds (media sites, 30 s or more;
 *            the rest is refused by the page), lists it, tells the extension to forget what it took; TURN IT OFF switches
 *            the extension off and never on; CLEAR and ERASE MY HISTORY empty it; a paused history keeps nothing new;
 *            without the extension it says so and offers no switch.
 *   lists    YOUR YOUTUBE in your room's queue search: [ READ WATCH LATER AND HISTORY ] says plainly why when youtube.com
 *            could not be read (nothing listed, nothing guessed), lists both when it could, keeps them for this browser,
 *            and FORGET THEM drops them.
 *
 *   node scripts/drive-up-next-tabs.cjs --serve [--port 3361] [--only tabs,lists] [--headed]
 *
 * --serve starts the dev server itself, cut off from the live site (mock sign-in, every data switch on mock, the database's
 * address empty) and stops it after. The browser reaches nothing but this computer.
 */
const assert = require('node:assert/strict');
const http = require('node:http');
const { spawn, execSync } = require('node:child_process');
const { mkdirSync } = require('node:fs');
const { join } = require('node:path');
const { chromium } = require('playwright-core');
const { findChrome } = require('./browser.cjs');

const args = process.argv.slice(2);
const opt = (name, fallback) => (args.includes(name) ? args[args.indexOf(name) + 1] : fallback);
const flag = (name) => args.includes(name);
const PORT = Number(opt('--port', '3361'));
const BASE = opt('--base', `http://localhost:${PORT}`);
const SERVE = flag('--serve');
const ONLY = opt('--only', null);
const SHOTS = join('Temp', 'browse', 'up-next-tabs');
mkdirSync(SHOTS, { recursive: true });

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
let passed = 0;
const failed = [];
const pass = (what) => {
  passed += 1;
  console.log(`  ok  ${what}`);
};
const note = (what) => console.log(`  NOTE ${what}`);
const pageErrors = [];
const reachedOut = [];

const account = (id, name) => ({ id, email: `${id}@debaser.site`, displayName: name, createdAt: new Date().toISOString(), salt: '', secretHash: '', hidden: true });
const SEED = `(() => {
  try {
    if (localStorage.getItem('debaser.auth.mock.v1') === null) localStorage.setItem('debaser.auth.mock.v1', JSON.stringify({ users: ${JSON.stringify([account('drive-user', 'TEST DRIVE')])}, bannedIds: [], sessionUserId: 'drive-user' }));
    sessionStorage.setItem('debaser.audio.love-buzz.v1', 'skipped');
  } catch {}
})()`;

/** What the pretend extension holds in its tabs' list: two media lines it may hand over, two the page must refuse. */
const HELD = `(() => {
  const hour = 3600000;
  const at = Date.now() - hour;
  return [
    { address: 'https://www.youtube.com/watch?v=abcdefghijk', title: 'Harbour Walk - YouTube', seconds: 300, length: 600, first: at, last: at },
    { address: 'https://soundcloud.com/ann/tide-song', title: 'Tide Song', seconds: 200, length: 200, first: at - hour, last: at - hour },
    { address: 'https://mail.google.com/mail/u/0/', title: 'Inbox (3)', seconds: 120, length: null, first: at, last: at },
    { address: 'https://www.youtube.com/watch?v=short000000', title: 'Too Short', seconds: 10, length: 600, first: at, last: at },
  ];
})()`;

/**
 * The pretend extension, as the page meets it: `chrome.runtime.sendMessage`. Its state lives in this browser's storage so a
 * reload keeps it, and the drive reads and sets it there (`__drive_ext`). Only the messages steps 8 and 9 send are answered;
 * anything else gets no answer, as an extension that knows nothing of it.
 */
const FAKE_EXTENSION = `(() => {
  const KEY = '__drive_ext';
  const read = () => JSON.parse(localStorage.getItem(KEY));
  const write = (state) => localStorage.setItem(KEY, JSON.stringify(state));
  if (localStorage.getItem(KEY) === null) write({ on: true, lines: ${HELD}, next: 1, marks: [], taken: [], asked: 0, lists: null, said: [] });
  const runtime = {
    sendMessage(id, message, answer) {
      const state = read();
      const see = message && message.see;
      let reply;
      if (see === 'tab-watch') {
        if (message.off === true) state.on = false;
        if (message.on !== undefined) state.said.push('asked-on');
        reply = { see: 'tab-watch', on: state.on };
      } else if (see === 'tab-watches') {
        // As the real one: the same hand-over (mark and lines) again until it is told they were taken.
        if (!state.out) {
          state.out = { mark: 'mark-' + state.next++, lines: state.lines };
          state.marks.push(state.out.mark);
        }
        reply = { see: 'tab-watches', mark: state.out.mark, lines: state.out.lines };
      } else if (see === 'tab-watches-taken') {
        state.taken.push(message.mark);
        if (state.loseTaken) {
          // Lost on the way: it goes on holding them.
        } else if (state.out && state.out.mark === message.mark) {
          state.lines = [];
          state.out = null;
        }
        reply = { see: 'tab-watches-taken' };
      } else if (see === 'youtube-lists') {
        state.asked += 1;
        reply = state.lists;
      }
      write(state);
      if (typeof answer === 'function') setTimeout(() => answer(reply), see === 'youtube-lists' ? 600 : 15);
    },
  };
  try {
    if (!window.chrome) Object.defineProperty(window, 'chrome', { value: {}, configurable: true, writable: true });
    Object.defineProperty(window.chrome, 'runtime', { value: runtime, configurable: true, writable: true });
  } catch (error) {
    console.error('the pretend extension could not stand in: ' + error);
  }
})()`;

async function newContext(browser, { extension = true } = {}) {
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  await context.addInitScript(SEED);
  if (extension) await context.addInitScript(FAKE_EXTENSION);
  await context.route(
    (url) => !['localhost', '127.0.0.1'].includes(url.hostname),
    (route) => {
      reachedOut.push(new URL(route.request().url()).hostname);
      return route.abort();
    },
  );
  await context.route(/\/api\/web\//, (route) => route.fulfill({ status: 404, contentType: 'application/json', body: '{}' }));
  return context;
}
async function newPage(context, who) {
  const page = await context.newPage();
  page.on('pageerror', (error) => pageErrors.push(`${who}: ${error.message}`));
  page.setDefaultNavigationTimeout(180000);
  return page;
}
async function visit(page, path) {
  await page.goto(`${BASE}${path}`, { waitUntil: 'domcontentloaded' });
  await page.waitForSelector('[data-bar-queue], [data-stream-bar]', { timeout: 180000 });
  for (const words of ['NOT NOW', '[ KEEP THESE SETTINGS ]']) {
    const key = page.getByText(words, { exact: false });
    if (await key.count()) await key.first().click().catch(() => undefined);
  }
  await sleep(1200);
}
const extension = (page) => page.evaluate(() => JSON.parse(localStorage.getItem('__drive_ext')));
const keptMock = (page) => page.evaluate(() => JSON.parse(localStorage.getItem('debaser.tab-watches.mock.v1') ?? '[]'));

const PANEL = '[data-tab-watches-panel]';
const rows = async (page) => (await page.locator(`${PANEL} li`).allInnerTexts()).map((text) => text.replace(/\s+/g, ' ').trim());
const rowCount = (page, count) => page.waitForFunction(([panel, wanted]) => document.querySelectorAll(`${panel} li`).length === wanted, [PANEL, count], { timeout: 20000 });
async function privacyTab(page) {
  await visit(page, '/account?tab=privacy');
  await page.addStyleTag({ content: '[data-bar-up-next], [data-dock-window="privacy-first-look"] { display: none !important; }' });
  await page.locator(PANEL).waitFor({ timeout: 60000 });
}

async function tabs(browser) {
  console.log('MEDIA IN ORDINARY TABS, ON THE PRIVACY TAB');
  const context = await newContext(browser);
  const page = await newPage(context, 'tabs');
  await privacyTab(page);
  await rowCount(page, 2);
  const listed = await rows(page);
  assert.match(listed.join(' | '), /YOUTUBE · 5 MIN OF 10 MIN/, `the YouTube line (${listed.join(' | ')})`);
  assert.match(listed.join(' | '), /SOUNDCLOUD · 3 MIN OF 3 MIN/, `the SoundCloud line (${listed.join(' | ')})`);
  assert.match(listed.join(' | '), /Harbour Walk/);
  assert.ok(!listed.join(' ').includes('Inbox') && !listed.join(' ').includes('Too Short'), 'another site and a play under 30 s are refused by the page');
  await page.waitForSelector(`${PANEL} [data-tab-watch-here="on"]`, { timeout: 10000 });
  let held = await extension(page);
  assert.deepEqual(held.lines, [], 'the extension was told to forget what the page took');
  assert.ok(held.taken.length >= 1 && held.taken.every((mark) => held.marks.includes(mark)), 'with the mark it handed over');
  assert.equal((await keptMock(page)).length, 2, 'kept on the (mock) account: two lines');
  await page.locator(PANEL).screenshot({ path: join(SHOTS, '1-privacy-tabs.png') });
  pass(`the page took the extension's lines, refused the rest, listed them: ${listed.length} lines; IN THIS BROWSER: ON`);

  // The "taken" is lost on the way (the extension's worker asleep): the same hand-over comes again and is not kept twice.
  await page.evaluate(() => {
    const state = JSON.parse(localStorage.getItem('__drive_ext'));
    const at = Date.now() - 60000;
    localStorage.setItem('__drive_ext', JSON.stringify({ ...state, loseTaken: true, lines: [{ address: 'https://www.youtube.com/shorts/Lmnopqrstuv?feature=share', title: 'Pier Short', seconds: 95, length: 400, first: at, last: at }] }));
  });
  await privacyTab(page);
  await rowCount(page, 3);
  await sleep(1500);
  assert.equal((await extension(page)).lines.length, 1, 'the "taken" was lost: the extension still holds the line');
  assert.equal((await keptMock(page)).find((watch) => watch.title === 'Pier Short')?.seconds, 95, 'kept once, however often it was handed over on this visit');
  await page.evaluate(() => {
    const state = JSON.parse(localStorage.getItem('__drive_ext'));
    localStorage.setItem('__drive_ext', JSON.stringify({ ...state, loseTaken: false }));
  });
  await privacyTab(page);
  await page.waitForFunction(() => JSON.parse(localStorage.getItem('__drive_ext')).lines.length === 0, null, { timeout: 20000 });
  const pier = (await keptMock(page)).filter((watch) => watch.title === 'Pier Short');
  assert.deepEqual(
    pier.map((watch) => [watch.address, watch.seconds]),
    [['https://www.youtube.com/watch?v=Lmnopqrstuv', 95]],
    `handed over twice, kept once, under the video's one address (${JSON.stringify(pier)})`,
  );
  pass('a hand-over seen again (its "taken" lost) is kept once; a YouTube short is kept as watch?v=<id>');

  await page.locator(`${PANEL} [data-tab-watch-off]`).click();
  await page.waitForSelector(`${PANEL} [data-tab-watch-here="off"]`, { timeout: 10000 });
  held = await extension(page);
  assert.equal(held.on, false, 'the extension is off');
  assert.equal(await page.locator(`${PANEL} [data-tab-watch-off]`).count(), 0, 'no key to switch it on from the site');
  assert.equal(await rows(page).then((list) => list.length), 3, 'what was kept stays');
  pass('TURN IT OFF IN THIS BROWSER switched the extension off; the site offers no way back on; the list stays');

  const clear = page.locator(`${PANEL} [data-tab-watches-clear]`);
  await clear.click();
  assert.match(await clear.innerText(), /YES, CLEAR IT/);
  await clear.click();
  await rowCount(page, 0);
  assert.match(await page.locator(PANEL).innerText(), /NOTHING KEPT\./);
  assert.deepEqual(await keptMock(page), [], 'CLEAR emptied what is kept');
  pass('CLEAR asks once, then empties the list and what is kept');

  // New plays come in while it is on again (switched on at the extension, as only it can be).
  await page.evaluate((lines) => {
    const state = JSON.parse(localStorage.getItem('__drive_ext'));
    localStorage.setItem('__drive_ext', JSON.stringify({ ...state, on: true, lines }));
  }, await page.evaluate(() => [{ address: 'https://vimeo.com/76979871', title: 'Lighthouse Film', seconds: 95, length: 400, first: Date.now() - 60000, last: Date.now() - 60000 }]));
  await privacyTab(page);
  await rowCount(page, 1);
  // Something played since the page took the lines: still in the extension when ERASE is pressed.
  await page.evaluate(() => {
    const state = JSON.parse(localStorage.getItem('__drive_ext'));
    localStorage.setItem('__drive_ext', JSON.stringify({ ...state, lines: [{ address: 'https://vimeo.com/1084537', title: 'Late Film', seconds: 60, length: 600, first: Date.now() - 30000, last: Date.now() - 30000 }] }));
  });
  const erase = page.locator('[data-history-panel] [data-history-erase]');
  await erase.click();
  await erase.click();
  await rowCount(page, 0);
  assert.deepEqual(await keptMock(page), [], 'ERASE MY HISTORY emptied it');
  assert.deepEqual((await extension(page)).lines, [], 'what the extension still held went too');
  await privacyTab(page);
  await sleep(1500);
  assert.equal((await rows(page)).length, 0, 'and it does not come back on the next visit');
  pass('a new play is taken on the next visit; ERASE MY HISTORY empties the list, what the extension still held included');

  const pause = page.locator('[data-history-panel] [data-history-pause]');
  await pause.click();
  await page.waitForSelector('[data-history-panel] [data-history-pause][aria-pressed="true"]', { timeout: 10000 });
  await page.evaluate(() => {
    const state = JSON.parse(localStorage.getItem('__drive_ext'));
    localStorage.setItem('__drive_ext', JSON.stringify({ ...state, lines: [{ address: 'https://vimeo.com/22439234', title: 'Paused Film', seconds: 300, length: 300, first: Date.now() - 60000, last: Date.now() - 60000 }] }));
  });
  await privacyTab(page);
  await page.waitForFunction(() => JSON.parse(localStorage.getItem('__drive_ext')).lines.length === 0, null, { timeout: 20000 });
  await sleep(1000);
  assert.equal((await rows(page)).length, 0, 'nothing kept while paused');
  assert.deepEqual(await keptMock(page), [], 'and nothing stored');
  await page.locator('[data-history-panel] [data-history-pause]').click();
  await page.waitForSelector('[data-history-panel] [data-history-pause][aria-pressed="false"]', { timeout: 10000 });
  pass('with history paused the page takes the lines from the extension and keeps none of them');

  // Width: one look that nothing scrolls sideways at phone width.
  await page.setViewportSize({ width: 390, height: 844 });
  await sleep(800);
  const sideways = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  note(`sideways scroll at 390 on the PRIVACY tab: ${sideways}`);
  await context.close();

  const bare = await newContext(browser, { extension: false });
  const plain = await newPage(bare, 'tabs, no extension');
  await privacyTab(plain);
  await plain.waitForSelector(`${PANEL} [data-tab-watch-here="none"]`, { timeout: 20000 });
  assert.equal(await plain.locator(`${PANEL} [data-tab-watch-off]`).count(), 0, 'no switch without the extension');
  assert.match(await plain.locator(PANEL).innerText(), /NO DEBASER EXTENSION THAT DOES THIS/);
  pass('without the extension: it says so, and offers no switch');
  await bare.close();
}

/** Your room's queue search on YOUR YOUTUBE. */
async function mine(page) {
  // The music bar's [ QUEUE ]: your room's queue window, on any page.
  await page.locator('[data-bar-queue]').first().click();
  await page.locator('#stream-queue-search').waitFor({ timeout: 60000 });
  await page.locator('#stream-queue-search').fill('in:your-youtube');
  await page.locator('#stream-queue-search').press('Enter');
  await page.waitForSelector('[data-watch-results="mine"]:not([data-mine-state="reading"])', { timeout: 30000 });
}
const MINE = '[data-watch-results="mine"]';
const mineRowsShown = (page) => page.locator(`${MINE} ul li`).allInnerTexts();

async function lists(browser) {
  console.log('WATCH LATER AND HISTORY IN YOUR YOUTUBE');
  const context = await newContext(browser);
  const page = await newPage(context, 'lists');
  await visit(page, '/forum');
  await page.evaluate(() => {
    const state = JSON.parse(localStorage.getItem('__drive_ext'));
    localStorage.setItem('__drive_ext', JSON.stringify({ ...state, lists: { see: 'youtube-lists', ok: false, why: 'signed-out' } }));
  });
  await mine(page);
  assert.equal(await page.locator(MINE).getAttribute('data-mine-state'), 'unlinked', 'nothing of YouTube here yet');
  const key = page.locator(`${MINE} [data-own-lists-read]`);
  assert.equal(await key.innerText(), '[ READ WATCH LATER AND HISTORY ]');
  assert.equal((await extension(page)).asked, 0, 'nothing is read from youtube.com before the press');

  await key.click();
  await page.waitForSelector(`${MINE} [data-own-lists="fault"]`, { timeout: 20000 });
  assert.match(await page.locator(`${MINE} [role="alert"]`).innerText(), /NOBODY IS SIGNED IN/);
  assert.equal(await page.locator(MINE).getAttribute('data-mine-state'), 'unlinked', 'nothing listed, nothing guessed');
  assert.equal(await page.evaluate(() => localStorage.getItem('debaser.youtube-own-lists.v1')), null, 'nothing kept');
  pass('signed out of youtube.com: it says so plainly and lists nothing');

  await page.evaluate(() => {
    const state = JSON.parse(localStorage.getItem('__drive_ext'));
    localStorage.setItem('__drive_ext', JSON.stringify({ ...state, lists: { see: 'youtube-lists', ok: false, why: 'unread' } }));
  });
  await key.click();
  await page.waitForFunction((mine) => /COULD NOT BE READ/.test(document.querySelector(`${mine} [role="alert"]`)?.textContent ?? ''), MINE, { timeout: 20000 });
  pass("youtube.com's page changed shape: it says nothing was guessed");

  await page.evaluate(() => {
    const state = JSON.parse(localStorage.getItem('__drive_ext'));
    localStorage.setItem('__drive_ext', JSON.stringify({ ...state, said: [], lists: { see: 'youtube-lists', ok: true, watchLater: [{ id: 'bad id!', title: 'Never' }], history: 'nonsense' } }));
  });
  await key.click();
  await page.waitForSelector(`${MINE} [data-own-lists="reading"]`, { timeout: 5000 });
  await page.waitForFunction((mine) => /COULD NOT BE READ/.test(document.querySelector(`${mine} [role="alert"]`)?.textContent ?? ''), MINE, { timeout: 20000 });
  assert.equal(await page.evaluate(() => localStorage.getItem('debaser.youtube-own-lists.v1')), null, 'a malformed answer keeps nothing');
  pass('an answer that says ok but holds no list it can read is taken as unread, never as two empty lists');

  await page.evaluate(() => {
    const state = JSON.parse(localStorage.getItem('__drive_ext'));
    localStorage.setItem('__drive_ext', JSON.stringify({
      ...state,
      lists: {
        see: 'youtube-lists',
        ok: true,
        watchLater: [
          { id: 'abcdefghijk', title: 'Harbour Talk', channel: 'Ann', seconds: 600 },
          { id: 'bad id!', title: 'Never Shown' },
          { id: 'ccccccccccc', title: 'Kite Lesson', channel: 'Cid', seconds: 300 },
        ],
        history: [{ id: 'bbbbbbbbbbb', title: 'Tide Song', channel: 'Bob', seconds: 200 }],
        account: 'Ann Smith',
      },
    }));
  });
  await key.click();
  await page.waitForSelector(`${MINE}[data-mine-state="ready"]`, { timeout: 20000 });
  await page.waitForFunction((mine) => document.querySelectorAll(`${mine} ul li`).length === 3, MINE, { timeout: 20000 });
  const shown = (await mineRowsShown(page)).join(' | ');
  assert.match(shown, /Harbour Talk/);
  assert.match(shown, /Kite Lesson/);
  assert.match(shown, /Tide Song/);
  assert.ok(!shown.includes('Never Shown'), 'a malformed id is never listed');
  assert.match(await page.locator(`${MINE} [data-own-lists]`).innerText(), /WATCH LATER 2 · HISTORY 1 · READ/);
  assert.match(await page.locator(`${MINE} [role="status"]`).innerText(), /READ FROM THE YOUTUBE ACCOUNT ANN SMITH: 2 IN WATCH LATER, 1 FROM ITS HISTORY. KEPT IN THIS BROWSER FOR A WEEK./);
  assert.equal(await page.locator(`${MINE} [data-mine-link]`).count(), 1, 'LINK YOUTUBE still offered (Google link not made)');
  assert.equal(await page.locator(`${MINE} [data-mine-refresh]`).count(), 0, 'no REFRESH for a link that was never made');
  await page.locator(MINE).screenshot({ path: join(SHOTS, '2-your-youtube-lists.png') });
  pass('read: Watch Later and history listed (a malformed id refused), with their counts; LINK YOUTUBE still on offer');

  await page.locator('#stream-queue-search').fill('in:your-youtube kite');
  await page.locator('#stream-queue-search').press('Enter');
  await page.waitForFunction((mine) => document.querySelectorAll(`${mine} ul li`).length === 1, MINE, { timeout: 20000 });
  assert.match((await mineRowsShown(page)).join(' '), /Kite Lesson/);
  pass('typing narrows them like the rest of YOUR YOUTUBE');

  const asked = (await extension(page)).asked;
  await page.reload({ waitUntil: 'domcontentloaded' });
  await page.waitForSelector('[data-bar-queue], [data-stream-bar]', { timeout: 180000 });
  await mine(page);
  await page.waitForFunction((mine) => document.querySelectorAll(`${mine} ul li`).length === 3, MINE, { timeout: 20000 });
  assert.equal((await extension(page)).asked, asked, 'kept in this browser: youtube.com was not read again');
  pass('a new visit lists them from this browser, without asking youtube.com again');

  await page.locator(`${MINE} [data-own-lists-forget]`).click();
  await page.waitForSelector(`${MINE}[data-mine-state="unlinked"]`, { timeout: 20000 });
  assert.equal(await page.evaluate(() => localStorage.getItem('debaser.youtube-own-lists.v1')), null, 'FORGET THEM dropped the copy');
  pass('FORGET THEM drops them from this browser');

  await page.setViewportSize({ width: 390, height: 844 });
  await sleep(800);
  note(`sideways scroll at 390 with the queue open: ${await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)}`);
  await context.close();

  const bare = await newContext(browser, { extension: false });
  const plain = await newPage(bare, 'lists, no extension');
  await visit(plain, '/forum');
  await mine(plain);
  await plain.locator(`${MINE} [data-own-lists-read]`).click();
  await plain.waitForFunction((mine) => /NEEDS THE DEBASER EXTENSION/.test(document.querySelector(`${mine} [role="alert"]`)?.textContent ?? ''), MINE, { timeout: 20000 });
  pass('without the extension: it says the extension is needed');
  await bare.close();
}

(async () => {
  let server = null;
  let browser = null;
  try {
    if (SERVE) {
      const env = { ...process.env, NEXT_PUBLIC_SUPABASE_URL: '', NEXT_PUBLIC_SUPABASE_ANON_KEY: '', NEXT_PUBLIC_AUTH_BACKEND: 'mock' };
      for (const name of 'AQUARIUM BEATBOX BOOKS COMMS DOCS FORUM GAMES HISTORY LETTERS LORE MEDIA MUSIC NOTIFICATIONS PROFILE_CHARACTER PROFILE RECOMMENDATIONS SEEING WATCH WEB WINDOWS'.split(' ')) {
        env[`NEXT_PUBLIC_${name}_DATA_SOURCE`] = 'mock';
      }
      server = spawn(process.execPath, [require.resolve('next/dist/bin/next'), 'dev', '-p', String(PORT)], { env, stdio: 'ignore' });
      let status = 0;
      for (let i = 0; i < 90 && status !== 200; i += 1) {
        status = await new Promise((resolve) => {
          http.get(`${BASE}/forum`, { timeout: 180000 }, (res) => (res.resume(), resolve(res.statusCode))).on('error', () => resolve(0));
        });
        if (status !== 200) await sleep(2000);
      }
      assert.equal(status, 200, 'the dev server answers');
    }
    browser = await chromium.launch({ executablePath: findChrome(), headless: !flag('--headed'), args: ['--no-first-run', '--mute-audio'] });
    for (const [name, run] of [['tabs', tabs], ['lists', lists]]) {
      if (ONLY !== null && !ONLY.split(',').includes(name)) continue;
      try {
        await run(browser);
      } catch (error) {
        failed.push(`${name}: ${String(error.message ?? error).split('\n')[0]}`);
        console.log(`  STOPPED ${name}: ${String(error.stack ?? error).slice(0, 1200)}`);
      }
    }
    if (reachedOut.length > 0) note(`outside addresses cut off: ${[...new Set(reachedOut)].join(', ')}`);
  } catch (error) {
    failed.push(String(error.message ?? error).split('\n')[0]);
    console.log(`  STOPPED ${String(error.stack ?? error).slice(0, 1200)}`);
  } finally {
    if (browser !== null) await browser.close();
    if (server !== null) {
      try {
        execSync(`taskkill /PID ${server.pid} /T /F`, { stdio: 'ignore' });
      } catch {}
    }
  }
  for (const line of pageErrors.slice(0, 8)) console.log(`  page error: ${line}`);
  console.log(`\n${passed} passed, ${failed.length} failed. Screenshots in ${SHOTS}`);
  for (const what of failed) console.log(`  failed: ${what}`);
  process.exitCode = failed.length === 0 && pageErrors.length === 0 ? 0 : 1;
})();
