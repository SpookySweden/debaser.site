/*
 * DOWNLOAD under a MEDIA row (SPEC-downloads-playlists.md part 2, card R1201-41; Luke, 2026-12-01: "the ability to download
 * any media visible through the site, in the media tab this will be under the expandable options under any content
 * served"). On a local dev server on MOCK data and mock sign-in only; it touches no database. The server fetches one small
 * public picture from Wikimedia Commons (e0); every other refusal and host rule is proved with a stand-in web by
 * `scripts/check-web-download.cjs`.
 *
 *   node scripts/drive-web-download.cjs --serve [--port 3372] [--headed]
 *   node scripts/drive-web-download.cjs --base http://localhost:<port>   (a mock server already running)
 *
 *   a. signed out: rows open, and no DOWNLOAD key anywhere;
 *   b. the route on this server: no sign-in 401, a YouTube press 422 with its plain line, a made-up ticket 410;
 *   c. signed in: the opened area of an Internet Archive row and of a YouTube row has [ DOWNLOAD ], after PLAY's row;
 *   d. a YouTube row's press says it isn't set up on this server yet, and asks the server nothing;
 *   e0. the real route, signed in: Commons' Example.jpg (9,022 bytes) answers a ticket and its name, and leaves its claim
 *       cookie for the download address only; another browser with the ticket alone gets 410;
 *   e. an Internet Archive row's press asks the route as the signed-in account; its answer is stood in by e0's real ticket
 *      (the mock row's own file is a whole film), so the browser's own download fetches the real file from this server:
 *      the name, every byte, the key says SENT TO YOUR BROWSER, and the ticket then refuses a second fetch;
 *   f. at 390 wide, an opened row does not scroll the page sideways.
 */
const assert = require('node:assert/strict');
const http = require('node:http');
const { spawn, execSync } = require('node:child_process');
const { mkdirSync, readFileSync } = require('node:fs');
const { join } = require('node:path');
const { chromium } = require('playwright-core');
const { findChrome } = require('./browser.cjs');

const args = process.argv.slice(2);
const opt = (name, fallback) => (args.includes(name) ? args[args.indexOf(name) + 1] : fallback);
const flag = (name) => args.includes(name);
const PORT = Number(opt('--port', '3372'));
const BASE = opt('--base', `http://localhost:${PORT}`).replace(/\/$/, '');
if (!/^http:\/\/(localhost|127\.0\.0\.1):\d+$/.test(BASE)) throw new Error('Local mock servers only.');
const SERVE = flag('--serve');
const SHOTS = join('Temp', 'browse', 'web-download');
mkdirSync(SHOTS, { recursive: true });

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
let passed = 0;
const failed = [];
const pageErrors = [];
const pass = (what) => {
  passed += 1;
  console.log(`  ok  ${what}`);
};
const step = async (what, fn) => {
  try {
    await fn();
    pass(what);
  } catch (error) {
    failed.push(`${what}: ${String(error.message ?? error).split('\n')[0]}`);
    console.log(`  FAIL ${what}: ${String(error.message ?? error).split('\n').slice(0, 3).join(' ')}`);
  }
};

const PERSON = 'mock-download-test';
function seed({ person, signedIn }) {
  if (!/^localhost$|^127\.0\.0\.1$/.test(window.location.hostname)) return;
  window.localStorage.setItem('debaser.lost-account.never.v1', '1');
  window.localStorage.setItem('debaser.tour.v2', 'skipped');
  window.sessionStorage.setItem('debaser.audio.love-buzz.v1', 'skipped');
  window.localStorage.setItem('debaser.media.view.v1', 'list');
  window.localStorage.setItem(
    'debaser.auth.mock.v1',
    JSON.stringify({
      users: [{ id: person, email: `${person}@debaser.site`, displayName: 'TEST ACCOUNT (MOCK)', createdAt: '2026-11-14T00:00:00.000Z', salt: '', secretHash: '', hidden: true }],
      sessionUserId: signedIn ? person : null,
      bannedIds: [],
    }),
  );
}

let supabaseHit = false;
async function open(browser, { signedIn, width = 1440 }) {
  const context = await browser.newContext({ viewport: { width, height: 1000 }, acceptDownloads: true });
  await context.route(/supabase\.(co|in)\/|api\.debaser\.site/, (route) => ((supabaseHit = true), route.abort()));
  await context.addInitScript(seed, { person: PERSON, signedIn });
  const page = await context.newPage();
  page.on('pageerror', (error) => pageErrors.push(String(error.message ?? error).slice(0, 200)));
  await page.goto(`${BASE}/media`, { waitUntil: 'domcontentloaded' });
  await page.waitForSelector('[data-more-keys]', { timeout: 180_000 });
  await page.waitForTimeout(1500);
  return { context, page };
}

/** The row (its `li`) of the first result from a platform, opened. */
async function openRow(page, platform) {
  const row = page.locator(`li[data-view]:has(p[id^="web-row-${platform}-"])`).first();
  if ((await row.count()) === 0) return null;
  await row.scrollIntoViewIfNeeded();
  const arrow = row.locator('[data-more-keys="shut"]').first();
  if ((await arrow.count()) > 0) await arrow.click();
  await row.locator('[data-row-more]').first().waitFor({ timeout: 10_000 });
  return row;
}

async function run(browser) {
  /* a. signed out */
  const out = await open(browser, { signedIn: false });
  await step('a. signed out: rows open, and no DOWNLOAD key anywhere', async () => {
    await out.page.$$eval('[data-more-keys="shut"]', (arrows) => arrows.forEach((a) => a.click()));
    await out.page.waitForTimeout(500);
    const opened = await out.page.locator('[data-row-more]').count();
    assert.ok(opened >= 3, `rows opened (${opened})`);
    assert.equal(await out.page.locator('[data-download-key]').count(), 0, 'no key');
  });

  /* b. the route on this server */
  await step('b. the route: no sign-in 401, a YouTube press 422 with its line, a made-up ticket 410', async () => {
    const body = { platform: 'youtube', externalId: 'dQw4w9WgXcQ', kind: 'video', title: 'A video', choice: 'video' };
    const none = await out.page.request.post(`${BASE}/api/web/download`, { data: body });
    assert.equal(none.status(), 401, 'no sign-in');
    assert.equal((await none.json()).error, 'SIGN IN TO DOWNLOAD.');
    assert.equal(none.headers()['cache-control'], 'private, no-store');
    const tools = await out.page.request.post(`${BASE}/api/web/download`, { data: body, headers: { 'x-debaser-mock-user': PERSON } });
    assert.equal(tools.status(), 422, 'YouTube');
    assert.equal((await tools.json()).error, "DOWNLOADS FROM YOUTUBE AREN'T SET UP ON THIS SERVER YET.");
    const ticket = await out.page.request.get(`${BASE}/api/web/download?ticket=${'A'.repeat(32)}`);
    assert.equal(ticket.status(), 410, 'a made-up ticket');
  });
  await out.context.close();

  /* c-e. signed in */
  const inn = await open(browser, { signedIn: true });
  const presses = [];
  // A real ticket from this server's real route, for a small picture (Wikimedia Commons' own Example.jpg, 9,022 bytes):
  // the browser's own download goes around any stand-in (measured: a stood-in ticket reached the real route and was
  // refused), so the press below is answered this real ticket and the browser fetches the file from this server.
  let real = null;
  await step('e0. the real route: a signed-in press for a Commons picture answers a ticket and a name', async () => {
    const answer = await inn.page.request.post(`${BASE}/api/web/download`, {
      data: { platform: 'wikimedia_commons', externalId: '6428847', kind: 'image', title: 'Example', choice: 'image' },
      headers: { 'x-debaser-mock-user': PERSON },
    });
    const body = await answer.json();
    assert.equal(answer.status(), 200, JSON.stringify(body));
    assert.equal(body.name, 'Example.jpg');
    assert.match(body.ticket, /^[A-Za-z0-9_-]{32}$/);
    // Its claim cookie went into this browser's jar (the page's requests share it), for the download address only.
    const claim = (await inn.context.cookies(`${BASE}/api/web/download`)).find((cookie) => cookie.name.startsWith('debaser-dl-'));
    assert.ok(claim && claim.httpOnly && claim.sameSite === 'Strict' && claim.path === '/api/web/download', `the claim cookie (${JSON.stringify(claim)})`);
    assert.equal((await inn.context.cookies(`${BASE}/media`)).filter((cookie) => cookie.name.startsWith('debaser-dl-')).length, 0, 'never sent to a page');
    // Another browser with the ticket alone gets nothing, and leaves it for this one (e).
    const stranger = await browser.newContext();
    const theirs = await stranger.request.get(`${BASE}/api/web/download?ticket=${body.ticket}`);
    await stranger.close();
    assert.equal(theirs.status(), 410, 'another browser with the ticket');
    real = body;
  });
  await inn.context.route('**/api/web/download', async (route) => {
    const request = route.request();
    presses.push({ method: request.method(), url: request.url(), headers: request.headers(), body: request.postData() });
    if (request.method() === 'POST' && real !== null) return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(real) });
    return route.continue();
  });

  const archive = await openRow(inn.page, 'internet_archive');
  const youtube = await openRow(inn.page, 'youtube');
  await step('c. signed in: an Archive row and a YouTube row have [ DOWNLOAD ] in the opened area', async () => {
    assert.ok(archive !== null, 'an Internet Archive row in the mock feed');
    assert.ok(youtube !== null, 'a YouTube row in the mock feed');
    for (const row of [archive, youtube]) {
      const key = row.locator('[data-row-more] [data-download-key]');
      assert.equal(await key.count(), 1, 'one key, inside the opened area');
      assert.equal((await key.innerText()).trim(), '[ DOWNLOAD ]');
    }
    // Never before PLAY: the folded row's own keys hold no download key.
    assert.equal(await inn.page.locator('[data-download-key]:not([data-row-more] [data-download-key])').count(), 0, 'none outside an opened area');
  });

  await step("d. a YouTube row's press says it isn't set up yet, and asks the server nothing", async () => {
    const before = presses.length;
    await youtube.locator('[data-download-key]').click();
    const said = youtube.locator('[data-download-said="refused"]');
    await said.waitFor({ timeout: 5000 });
    assert.equal((await said.innerText()).trim(), "DOWNLOADS FROM YOUTUBE AREN'T SET UP ON THIS SERVER YET.");
    assert.equal(presses.length, before, 'no request');
  });

  await step("e. an Archive row's press asks as the signed-in account; the browser's own download saves the ticket's file from this server", async () => {
    assert.ok(real !== null, 'a real ticket (e0)');
    const download = inn.page.waitForEvent('download', { timeout: 30_000 });
    await archive.locator('[data-download-key]').click();
    const saved = await download;
    const post = presses.find((each) => each.method === 'POST');
    assert.ok(post, 'the route was asked');
    assert.equal(post.headers['x-debaser-mock-user'], PERSON, 'as the signed-in account');
    const sent = JSON.parse(post.body);
    assert.equal(sent.platform, 'internet_archive');
    assert.ok(typeof sent.externalId === 'string' && sent.externalId.length > 0, 'the item id');
    assert.ok(['video', 'audio', 'image', 'book', 'file'].includes(sent.choice), `a choice (${sent.choice})`);
    assert.equal(saved.suggestedFilename(), 'Example.jpg');
    const got = readFileSync(await saved.path());
    assert.equal(got.length, 9022, `the whole picture saved (${got.length} bytes)`);
    assert.ok(got[0] === 0xff && got[1] === 0xd8, 'a JPEG');
    const said = archive.locator('[data-download-said="sent"]');
    await said.waitFor({ timeout: 5000 });
    assert.equal((await said.innerText()).trim(), 'SENT TO YOUR BROWSER ✓');
    const again = await inn.page.request.get(`${BASE}/api/web/download?ticket=${real.ticket}`);
    assert.equal(again.status(), 410, 'the ticket works once only');
  });
  await archive?.screenshot({ path: join(SHOTS, 'archive-row-sent.png') }).catch(() => undefined);
  await youtube?.screenshot({ path: join(SHOTS, 'youtube-row-refused.png') }).catch(() => undefined);
  await inn.context.close();

  /* f. phone width */
  const phone = await open(browser, { signedIn: true, width: 390 });
  await step('f. at 390 wide an opened row does not scroll the page sideways', async () => {
    const row = await openRow(phone.page, 'internet_archive');
    assert.ok(row !== null, 'an Archive row');
    await row.locator('[data-download-key]').waitFor({ timeout: 5000 });
    const wide = await phone.page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    assert.ok(wide <= 1, `${wide}px over`);
  });
  await phone.context.close();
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
      for (let i = 0; i < 120 && status !== 200; i += 1) {
        status = await new Promise((resolve) => {
          http.get(`${BASE}/media`, { timeout: 180000 }, (res) => (res.resume(), resolve(res.statusCode))).on('error', () => resolve(0));
        });
        if (status !== 200) await sleep(2000);
      }
      assert.equal(status, 200, 'the dev server answers');
    }
    browser = await chromium.launch({ executablePath: findChrome(), headless: !flag('--headed'), args: ['--no-first-run', '--mute-audio'] });
    await run(browser);
    if (supabaseHit) failed.push('a request tried the database');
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
