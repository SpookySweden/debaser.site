/*
 * The DOWNLOADS window, Ctrl+J and the shelf key (SPEC-downloads-playlists.md part 4, card R1201-44; Luke, 2026-12-01: "also
 * for downloads give a downloads tab accessable with ctrl j, and on the side bar"). On a local dev server on MOCK data and
 * mock sign-in only; it touches no database. The server fetches one small public picture from Wikimedia Commons (the
 * same as `drive-web-download.cjs` e0) so a press ends in a real file.
 *
 *   node scripts/drive-downloads.cjs --serve [--port 3374] [--firefox <firefox.exe>] [--headed]
 *   node scripts/drive-downloads.cjs --base http://localhost:<port>   (a mock server already running)
 *   --only <step>        only the steps whose name starts with it (`--only b5`); add --no-firefox to skip h and i
 *   --mutant noaddress   red first for b5: Ctrl+J goes back to a plain toggle that leaves ?downloads=1 in the address
 *                        (planted in DownloadsWindow.tsx for the run, the file put back after; never committed). b5 fails.
 *
 * Chromium (Playwright):
 *   a. signed out: no DOWNLOADS key on the shelf, and Ctrl+J is left to the browser (not taken, no window);
 *   b. signed in: the key sits right under HISTORY; Ctrl+J opens the window (taken from the browser) and shuts it; the key
 *      opens and shuts it too; Ctrl+J while typing in a box opens it; `?downloads=1` opens it; empty, it says so, with the
 *      browser's own list's line;
 *   c. a DOWNLOAD press on MEDIA puts its line on top: title, INTERNET ARCHIVE, SENT TO YOUR BROWSER, and the file saved;
 *   d. a refused press puts a FAILED line; its FETCH AGAIN takes the line's place (one line, now sent, the file saved);
 *   e. the list outlives a reload; another account on the same browser sees its own (empty) list; back again, it is there;
 *   f. × clears one line; CLEAR ALL asks, then clears every line; a line's title opens its title searched on MEDIA;
 *   g. at 390 wide the open window does not scroll the page sideways;
 *   j. (push 3; SERVER, where the tools are; --no-tools skips it) a YouTube row offers VIDEO, AUDIO and MP3; each, pressed,
 *      is made on the server by the real yt-dlp and FFmpeg: the key and the window's top line say the job's words
 *      (FETCHING FROM YOUTUBE 41%...) with the line's bar, then the browser saves the file (FFmpeg's ffprobe: the right
 *      kind, the whole film), the line says SENT, and nothing of the job is left in C:\DEBASER-TOOLS\tmp. The mock row's
 *      made-up id goes out as a short Creative Commons film (the coordinator's condition, 2026-12-04): "Caminandes 1:
 *      Llama Drama", 90 s, uploaded by its director, labelled CC BY by YouTube. The saved copies go with the test browser.
 * Firefox (Marionette, `scripts/marionette.cjs`; a firefox.exe already on the machine, none fetched):
 *   h. signed in, Ctrl+J opens the window and the browser's own Library window does not open; again shuts it;
 *   i. signed out, Ctrl+J is not taken (the page leaves it to the browser) and no window is drawn.
 */
const assert = require('node:assert/strict');
const http = require('node:http');
const { spawn, execSync } = require('node:child_process');
const { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } = require('node:fs');
const { join } = require('node:path');
const os = require('node:os');
const { chromium } = require('playwright-core');
const { findChrome } = require('./browser.cjs');

const args = process.argv.slice(2);
const opt = (name, fallback) => (args.includes(name) ? args[args.indexOf(name) + 1] : fallback);
const flag = (name) => args.includes(name);
const PORT = Number(opt('--port', '3374'));
const BASE = opt('--base', `http://localhost:${PORT}`).replace(/\/$/, '');
if (!/^http:\/\/(localhost|127\.0\.0\.1):\d+$/.test(BASE)) throw new Error('Local mock servers only.');
const SERVE = flag('--serve');
const ONLY = opt('--only', null);
const MUTANT = opt('--mutant', null);
const MUTANTS = {
  noaddress: {
    file: 'app/components/DownloadsWindow.tsx',
    from: '      if (downloadsWindowState().open) close();\n      else toggleDownloads();\n',
    to: '      toggleDownloads();\n',
  },
};
if (MUTANT !== null && !(MUTANT in MUTANTS)) throw new Error(`no mutant ${MUTANT}; known: ${Object.keys(MUTANTS).join(', ')}`);
if (MUTANT !== null && !SERVE) throw new Error('a mutant needs --serve (its own dev server reads the planted file)');
const SHOTS = join('Temp', 'browse', 'downloads');
// Step j: the short Creative Commons film the YouTube press goes out as, and the tools' folder on SERVER.
const CC_VIDEO = 'JOhiWY7XmoY';
const TOOLS_TMP = 'C:\\DEBASER-TOOLS\\tmp';
const FFPROBE = 'C:\\DEBASER-TOOLS\\ffmpeg\\bin\\ffprobe.exe';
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
  if (ONLY !== null && !what.startsWith(ONLY)) return;
  try {
    await fn();
    pass(what);
  } catch (error) {
    failed.push(`${what}: ${String(error.message ?? error).split('\n')[0]}`);
    console.log(`  FAIL ${what}: ${String(error.message ?? error).split('\n').slice(0, 3).join(' ')}`);
  }
};

const PERSON = 'mock-downloads-test';
const OTHER = 'mock-downloads-other';
function seed({ person, other, signedIn }) {
  if (!/^localhost$|^127\.0\.0\.1$/.test(window.location.hostname)) return;
  window.localStorage.setItem('debaser.lost-account.never.v1', '1');
  window.localStorage.setItem('debaser.tour.v2', 'skipped');
  window.sessionStorage.setItem('debaser.audio.love-buzz.v1', 'skipped');
  window.localStorage.setItem('debaser.media.view.v1', 'list');
  // A drive that switches account sets this itself, and a reload keeps it.
  if (window.localStorage.getItem('debaser.auth.mock.v1') !== null && window.sessionStorage.getItem('drive.keep-session') === '1') return;
  window.sessionStorage.setItem('drive.keep-session', '1');
  const user = (id, name) => ({ id, email: `${id}@debaser.site`, displayName: name, createdAt: '2026-11-14T00:00:00.000Z', salt: '', secretHash: '', hidden: true });
  window.localStorage.setItem(
    'debaser.auth.mock.v1',
    JSON.stringify({ users: [user(person, 'TEST ACCOUNT (MOCK)'), user(other, 'TEST ACCOUNT B (MOCK)')], sessionUserId: signedIn ? person : null, bannedIds: [] }),
  );
}
/** Puts the mock session on another account (or none), as signing in there would. */
async function switchTo(page, id) {
  await page.evaluate((who) => {
    const saved = JSON.parse(window.localStorage.getItem('debaser.auth.mock.v1'));
    saved.sessionUserId = who;
    window.localStorage.setItem('debaser.auth.mock.v1', JSON.stringify(saved));
  }, id);
  await page.reload({ waitUntil: 'domcontentloaded' });
}

/** Whether the page took the last Ctrl+J from the browser: read after every listener has had it. */
function watchKeys() {
  window.__lastJ = null;
  window.addEventListener('keydown', (event) => {
    if (event.key.toLowerCase() !== 'j') return;
    setTimeout(() => (window.__lastJ = { taken: event.defaultPrevented }), 0);
  });
}

let supabaseHit = false;
async function open(browser, { signedIn, width = 1440, path = '/forum' }) {
  const context = await browser.newContext({ viewport: { width, height: 1000 }, acceptDownloads: true });
  await context.route(/supabase\.(co|in)\/|api\.debaser\.site/, (route) => ((supabaseHit = true), route.abort()));
  await context.addInitScript(seed, { person: PERSON, other: OTHER, signedIn });
  await context.addInitScript(watchKeys);
  const page = await context.newPage();
  page.on('pageerror', (error) => pageErrors.push(String(error.message ?? error).slice(0, 200)));
  await page.goto(`${BASE}${path}`, { waitUntil: 'domcontentloaded' });
  await page.waitForSelector('aside', { state: 'attached', timeout: 180_000 });
  await page.waitForTimeout(1500);
  return { context, page };
}

const WINDOW = '[data-dock-window="downloads"]';
/** Presses the side panel's DOWNLOADS key as a hand would: the mouse, at the middle of the key's own box. */
async function pressShelfKey(page) {
  const box = await page.evaluate(() => {
    const key = [...document.querySelectorAll('[data-side-panel] button')].find((one) => /DOWNLOADS/.test(one.textContent));
    if (!key) return null;
    const r = key.getBoundingClientRect();
    const x = r.x + r.width / 2;
    const y = r.y + r.height / 2;
    const top = document.elementFromPoint(x, y);
    return { x, y, onTop: key.contains(top), top: top ? top.outerHTML.slice(0, 120) : null };
  });
  assert.ok(box !== null, 'the key is there');
  assert.ok(box.onTop, `the key is on top at its middle; covered by ${box.top}`);
  await page.mouse.click(box.x, box.y);
}
/** The same key from the keyboard: focused, then Enter; answers whether it said it was pressed before the Enter. */
async function enterShelfKey(page) {
  const focused = await page.evaluate(() => {
    const key = [...document.querySelectorAll('[data-side-panel] button')].find((one) => /DOWNLOADS/.test(one.textContent));
    key?.focus();
    return key !== undefined && document.activeElement === key ? key.getAttribute('aria-pressed') : null;
  });
  assert.ok(focused !== null, 'the key takes the focus');
  await page.keyboard.press('Enter');
  return focused;
}
async function pressJ(page) {
  await page.evaluate(() => (window.__lastJ = null));
  await page.keyboard.press('Control+KeyJ');
  await page.waitForFunction(() => window.__lastJ !== null, null, { timeout: 5000 });
  await page.waitForTimeout(300);
  return page.evaluate(() => window.__lastJ.taken);
}
const lines = (page) => page.locator(`${WINDOW} [data-downloads-line]`);

async function realTicket(page) {
  const answer = await page.request.post(`${BASE}/api/web/download`, {
    data: { platform: 'wikimedia_commons', externalId: '6428847', kind: 'image', title: 'Example', choice: 'image' },
    headers: { 'x-debaser-mock-user': PERSON },
  });
  const body = await answer.json();
  assert.equal(answer.status(), 200, JSON.stringify(body));
  return body;
}

async function openRow(page, platform) {
  const row = page.locator(`li[data-view]:has(p[id^="web-row-${platform}-"])`).first();
  if ((await row.count()) === 0) return null;
  await row.scrollIntoViewIfNeeded();
  const arrow = row.locator('[data-more-keys="shut"]').first();
  if ((await arrow.count()) > 0) await arrow.click();
  await row.locator('[data-row-more]').first().waitFor({ timeout: 10_000 });
  return row;
}

async function runChromium(browser) {
  /* a. signed out */
  const out = await open(browser, { signedIn: false });
  await step('a. signed out: no DOWNLOADS key, and Ctrl+J is left to the browser', async () => {
    assert.ok((await out.page.locator('aside button', { hasText: /HISTORY/ }).count()) > 0, 'the shelf is drawn (HISTORY there)');
    assert.equal(await out.page.locator('aside button', { hasText: /DOWNLOADS/ }).count(), 0, 'no key');
    assert.equal(await pressJ(out.page), false, 'not taken');
    assert.equal(await out.page.locator(WINDOW).count(), 0, 'no window');
  });
  await out.context.close();

  /* b. signed in */
  const inn = await open(browser, { signedIn: true });
  const page = inn.page;
  await step('b1. signed in: the DOWNLOADS key sits right under HISTORY', async () => {
    // The key is drawn once the sign-in has settled; read the panel after that.
    await page.waitForFunction(() => [...document.querySelectorAll('[data-side-panel] button')].some((key) => /DOWNLOADS/.test(key.textContent)), null, { timeout: 15_000 });
    const words = await page.locator('[data-side-panel] button').evaluateAll((keys) => keys.map((key) => key.textContent.replace(/\s+/g, ' ').trim()));
    const history = words.findIndex((one) => /HISTORY/.test(one));
    assert.ok(history >= 0, 'HISTORY there');
    assert.match(words[history + 1] ?? '', /⤓\s*DOWNLOADS/, `the next key (${words[history + 1]})`);
  });
  await step('b2. Ctrl+J opens the window (taken from the browser), and shuts it again', async () => {
    assert.equal(await pressJ(page), true, 'taken');
    await page.locator(WINDOW).waitFor({ timeout: 5000 });
    assert.equal((await page.locator(`${WINDOW} [data-downloads-empty]`).innerText()).trim(), 'NOTHING DOWNLOADED THROUGH THE SITE IN THIS BROWSER YET.');
    assert.equal((await page.locator(`${WINDOW} [data-downloads-browser-note]`).innerText()).trim(), "THE BROWSER'S OWN LIST: ITS ⋯ MENU, DOWNLOADS");
    assert.equal(await pressJ(page), true, 'taken again');
    await page.locator(WINDOW).waitFor({ state: 'detached', timeout: 5000 });
  });
  await step('b3. the shelf key opens it and shuts it (mouse: the window opens beside the panel, its key still in sight), the keyboard does too, and the window\'s own close shuts it', async () => {
    // Standing alone (`--only b3`): the key is drawn once the sign-in has settled, and a first sign-in's PRIVACY window
    // may still arrive after it.
    await page.waitForFunction(() => [...document.querySelectorAll('[data-side-panel] button')].some((key) => /DOWNLOADS/.test(key.textContent)), null, { timeout: 15_000 });
    await page.locator('button[aria-label="Close PRIVACY"]').first().waitFor({ timeout: 3000 }).catch(() => undefined);
    const where = await page.locator('aside button').evaluateAll((keys) =>
      keys
        .filter((key) => /DOWNLOADS|HISTORY/.test(key.textContent))
        .map((key) => {
          const box = key.getBoundingClientRect();
          return `${key.textContent.replace(/\s+/g, ' ').trim()} in ${key.closest('aside')?.getAttribute('aria-label') ?? key.closest('aside')?.getAttribute('data-side-panel') ?? '?'} ${Math.round(box.width)}x${Math.round(box.height)}`;
        }),
    );
    console.log(`      shelf keys: ${where.join(' | ')}`);
    // A first sign-in's PRIVACY window stands over the side panel: shut it, as a reader would.
    const privacy = page.locator('button[aria-label="Close PRIVACY"]');
    if ((await privacy.count()) > 0) await privacy.first().click();
    await page.screenshot({ path: join(SHOTS, 'b3-before.png') });
    await pressShelfKey(page);
    await page.locator(WINDOW).waitFor({ timeout: 5000 });
    await sleep(400);
    // Beside the panel (R1204-04): the key is still on top and pressable with the window open.
    await pressShelfKey(page);
    await page.locator(WINDOW).waitFor({ state: 'detached', timeout: 5000 });
    assert.equal(await enterShelfKey(page), 'false', 'from the keyboard: not pressed while shut');
    await page.locator(WINDOW).waitFor({ timeout: 5000 });
    await sleep(400);
    assert.equal(await enterShelfKey(page), 'true', 'the key says it is pressed while the window is open');
    await page.locator(WINDOW).waitFor({ state: 'detached', timeout: 5000 });
    assert.equal(await enterShelfKey(page), 'false', 'and not pressed once shut');
    await page.locator(WINDOW).waitFor({ timeout: 5000 });
    await page.locator('button[aria-label="Close DOWNLOADS"]').click();
    await page.locator(WINDOW).waitFor({ state: 'detached', timeout: 5000 });
  });
  await step('b4. Ctrl+J while typing in a box opens it (it types nothing there)', async () => {
    await page.evaluate(() => {
      const box = document.createElement('input');
      box.id = 'drive-box';
      document.body.appendChild(box);
      box.focus();
    });
    assert.equal(await pressJ(page), true, 'taken');
    await page.locator(WINDOW).waitFor({ timeout: 5000 });
    assert.equal(await page.inputValue('#drive-box'), '', 'nothing typed');
    await page.evaluate(() => document.getElementById('drive-box').remove());
    await pressJ(page);
    await page.locator(WINDOW).waitFor({ state: 'detached', timeout: 5000 });
  });
  await step('b5. ?downloads=1 opens it; shut by Ctrl+J or its close key, the address drops downloads=1', async () => {
    await page.goto(`${BASE}/forum?downloads=1`, { waitUntil: 'domcontentloaded' });
    await page.locator(WINDOW).waitFor({ timeout: 60_000 });
    assert.equal(await pressJ(page), true, 'taken');
    await page.locator(WINDOW).waitFor({ state: 'detached', timeout: 5000 });
    await page.waitForFunction(() => !new URLSearchParams(window.location.search).has('downloads'), null, { timeout: 5000 });
    await page.goto(`${BASE}/forum?downloads=1`, { waitUntil: 'domcontentloaded' });
    await page.locator(WINDOW).waitFor({ timeout: 60_000 });
    await page.locator(`${WINDOW} button[aria-label*="Close" i], ${WINDOW} [data-dock-close]`).first().click();
    await page.locator(WINDOW).waitFor({ state: 'detached', timeout: 5000 });
    await page.waitForFunction(() => !new URLSearchParams(window.location.search).has('downloads'), null, { timeout: 5000 });
  });

  /* c. a press on MEDIA */
  let posts = [];
  let answer = null;
  await inn.context.route('**/api/web/download', async (route) => {
    const request = route.request();
    if (request.method() !== 'POST') return route.continue();
    posts.push(JSON.parse(request.postData() ?? '{}'));
    if (answer === null) return route.continue();
    return route.fulfill({ status: answer.status, contentType: 'application/json', body: JSON.stringify(answer.body) });
  });
  await page.goto(`${BASE}/media`, { waitUntil: 'domcontentloaded' });
  await page.waitForSelector('[data-more-keys]', { timeout: 180_000 });
  await page.waitForTimeout(1500);
  const row = await openRow(page, 'internet_archive');
  let rowTitle = '';
  await step('c. a DOWNLOAD press on MEDIA puts its line on top: title, where from, SENT, and the file saved', async () => {
    assert.ok(row !== null, 'an Internet Archive row');
    answer = { status: 200, body: await realTicket(page) };
    const download = page.waitForEvent('download', { timeout: 30_000 });
    await row.locator('[data-download-key]').click();
    const saved = await download;
    assert.equal(readFileSync(await saved.path()).length, 9022, 'the file saved');
    await row.locator('[data-download-said="sent"]').waitFor({ timeout: 5000 });
    rowTitle = posts.at(-1).title;
    await pressJ(page);
    await page.locator(WINDOW).waitFor({ timeout: 5000 });
    await lines(page).first().waitFor({ timeout: 5000 });
    assert.equal(await lines(page).count(), 1, 'one line');
    const first = lines(page).first();
    assert.equal(await first.getAttribute('data-downloads-state'), 'sent');
    assert.equal((await first.locator('[data-downloads-open]').innerText()).trim(), rowTitle.trim());
    const text = await first.innerText();
    assert.match(text, /INTERNET ARCHIVE · \w+ · TODAY \d\d:\d\d/, text);
    assert.match(text, /SENT TO YOUR BROWSER ✓/);
  });

  /* d. a refusal, then FETCH AGAIN */
  await step('d. a refused press puts a FAILED line; its FETCH AGAIN takes its place, sent, and the file saved', async () => {
    answer = { status: 503, body: { error: 'BUSY: THE SERVER IS FULL OF DOWNLOADS RIGHT NOW. TRY AGAIN IN A FEW MINUTES.' } };
    await row.locator('[data-download-key]').click();
    await row.locator('[data-download-said="refused"]').waitFor({ timeout: 5000 });
    await page.waitForFunction((selector) => document.querySelectorAll(selector).length === 2, `${WINDOW} [data-downloads-line]`, { timeout: 5000 });
    const top = lines(page).first();
    assert.equal(await top.getAttribute('data-downloads-state'), 'refused');
    assert.match(await top.innerText(), /FAILED: BUSY: THE SERVER IS FULL/);
    const failedId = await top.getAttribute('data-downloads-line');
    answer = { status: 200, body: await realTicket(page) };
    const before = posts.length;
    const download = page.waitForEvent('download', { timeout: 30_000 });
    await top.locator('[data-downloads-again]').click();
    const saved = await download;
    assert.equal(readFileSync(await saved.path()).length, 9022, 'the file saved again');
    assert.equal(posts.length, before + 1, 'asked once');
    assert.deepEqual(posts.at(-1), posts.at(-2), 'the same body as the press it came from');
    await page.waitForFunction(
      ([selector, gone]) => document.querySelector(`${selector}[data-downloads-line="${gone}"]`) === null && document.querySelectorAll(selector).length === 2,
      [`${WINDOW} [data-downloads-line]`, failedId],
      { timeout: 5000 },
    );
    assert.equal(await lines(page).first().getAttribute('data-downloads-state'), 'sent', 'now sent, on top');
  });
  await page.locator(WINDOW).screenshot({ path: join(SHOTS, 'downloads-window.png') }).catch(() => undefined);

  /* e. kept per account */
  await step('e. the list outlives a reload; another account sees its own; back again it is there', async () => {
    await page.goto(`${BASE}/forum?downloads=1`, { waitUntil: 'domcontentloaded' });
    await page.locator(WINDOW).waitFor({ timeout: 60_000 });
    await page.waitForFunction((selector) => document.querySelectorAll(selector).length === 2, `${WINDOW} [data-downloads-line]`, { timeout: 10_000 });
    await switchTo(page, OTHER);
    await page.locator(`${WINDOW} [data-downloads-empty]`).waitFor({ timeout: 60_000 });
    assert.equal(await lines(page).count(), 0, 'the other account\'s list is empty');
    await switchTo(page, PERSON);
    await page.waitForFunction((selector) => document.querySelectorAll(selector).length === 2, `${WINDOW} [data-downloads-line]`, { timeout: 60_000 });
  });

  /* f. × and CLEAR ALL, and opening a line */
  await step("f. × clears one line; CLEAR ALL asks, then clears every line; a line's title opens it on MEDIA", async () => {
    const href = await lines(page).first().locator('[data-downloads-open]').getAttribute('href');
    assert.equal(href, `/media?q=${encodeURIComponent(rowTitle.trim())}`);
    await lines(page).nth(1).locator('[data-downloads-forget]').click();
    await page.waitForFunction((selector) => document.querySelectorAll(selector).length === 1, `${WINDOW} [data-downloads-line]`, { timeout: 5000 });
    const clear = page.locator(`${WINDOW} [data-downloads-clear]`);
    await clear.click();
    assert.equal((await clear.innerText()).trim(), '[ YES, CLEAR THE LIST ]', 'it asks first');
    assert.equal(await lines(page).count(), 1, 'nothing cleared on the first press');
    await clear.click();
    await page.locator(`${WINDOW} [data-downloads-empty]`).waitFor({ timeout: 5000 });
    await page.reload({ waitUntil: 'domcontentloaded' });
    await page.locator(`${WINDOW} [data-downloads-empty]`).waitFor({ timeout: 60_000 });
  });
  await inn.context.close();

  /* g. phone width */
  const phone = await open(browser, { signedIn: true, width: 390, path: '/forum?downloads=1' });
  await step('g. at 390 wide the open window does not scroll the page sideways', async () => {
    await phone.page.locator(WINDOW).waitFor({ timeout: 60_000 });
    const wide = await phone.page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    assert.ok(wide <= 1, `${wide}px over`);
  });
  await phone.context.close();

  /* j. a YouTube row, made on the server by the real yt-dlp and FFmpeg (push 3) */
  if (flag('--no-tools')) return;
  const yt = await open(browser, { signedIn: true, path: '/media' });
  const askedFor = [];
  // The mock row's id is made up: the press goes out as the short Creative Commons film instead (nothing else changes).
  await yt.context.route('**/api/web/download', async (route) => {
    const request = route.request();
    if (request.method() !== 'POST') return route.continue();
    const body = JSON.parse(request.postData() ?? '{}');
    askedFor.push(body);
    return route.continue({ postData: JSON.stringify({ ...body, externalId: CC_VIDEO }) });
  });
  await yt.page.waitForSelector('[data-more-keys]', { timeout: 180_000 });
  await yt.page.waitForTimeout(1500);
  const one = (names) => (got) => got.length === 1 && names.includes(got[0]);
  const none = (got) => got.length === 0;
  for (const [choice, word, want] of [
    ['mp3', 'MP3', { audio: one(['mp3']), video: none }],
    ['video', 'VIDEO', { audio: one(['aac', 'opus']), video: one(['h264', 'av1', 'vp9']) }],
    ['audio', 'AUDIO', { audio: one(['aac', 'opus']), video: none }],
  ]) {
    await step(`j. a YouTube row as ${word}: the job's words and bar while the server makes it, then the file saved and deleted from the server`, async () => {
      // DOWNLOADS opens beside the side panel (R1204-04), over the stream: shut it before pressing the row's key, as a
      // reader would, and open the row's keys again if they folded.
      if (await yt.page.locator(WINDOW).isVisible()) {
        await pressJ(yt.page);
        await yt.page.locator(WINDOW).waitFor({ state: 'detached', timeout: 5000 });
      }
      const ytRow = await openRow(yt.page, 'youtube');
      assert.ok(ytRow !== null, 'a YouTube row');
      const startedAt = Date.now();
      await ytRow.locator('[data-download-key]').click({ timeout: 10_000 }).catch(async (error) => {
        await yt.page.screenshot({ path: join(SHOTS, `j-${choice}-key.png`) }).catch(() => undefined);
        throw new Error(String(error.message).replace(/\u001b\[[0-9;]*m/g, '').split('\n').slice(0, 8).join(' | '));
      });
      const offered = await ytRow.locator('[data-download-choice]').evaluateAll((keys) => keys.map((key) => key.getAttribute('data-download-choice')));
      assert.deepEqual(offered, ['video', 'audio', 'mp3'], 'VIDEO, AUDIO and MP3 offered');
      const download = yt.page.waitForEvent('download', { timeout: 600_000 });
      await ytRow.locator(`[data-download-choice="${choice}"]`).click();
      if (!(await yt.page.locator(WINDOW).isVisible())) await pressJ(yt.page);
      await yt.page.locator(WINDOW).waitFor({ timeout: 5000 });
      // Watched as it goes: the key's words, the window's top line and its bar, until the browser is handed the file.
      const seen = { key: new Set(), line: new Set(), bar: false, states: new Set() };
      let saved = null;
      download.then((one) => (saved = one)).catch(() => undefined);
      while (saved === null && Date.now() - startedAt < 600_000) {
        const now = await yt.page.evaluate((selector) => {
          const key = document.querySelector('[data-download-said="working"]');
          const top = document.querySelector(`${selector} [data-downloads-line]`);
          const state = top ? top.getAttribute('data-downloads-state') : null;
          return {
            key: key ? key.textContent : null,
            state,
            said: top ? top.querySelector('[data-downloads-said]')?.textContent ?? null : null,
            bar: top ? top.querySelector('[data-downloads-bar]') !== null : false,
          };
        }, WINDOW);
        if (now.key) seen.key.add(now.key);
        if (now.state === 'working' && now.said) seen.line.add(now.said);
        if (now.state) seen.states.add(now.state);
        if (now.bar) seen.bar = true;
        // A line that ends without a file says why at once, rather than waiting out the ten minutes.
        if (now.state === 'failed') {
          await yt.page.screenshot({ path: join(SHOTS, `j-${choice}-failed.png`) }).catch(() => undefined);
          assert.fail(`the line failed: "${now.said}" (words seen: ${[...seen.line].join(' / ')})`);
        }
        await yt.page.waitForTimeout(250);
      }
      if (saved === null) {
        await yt.page.screenshot({ path: join(SHOTS, `j-${choice}-stalled.png`) }).catch(() => undefined);
        assert.fail(`no file in 10 minutes (line states ${[...seen.states].join(' / ')}; words ${[...seen.line].join(' / ')}; key ${[...seen.key].join(' / ')})`);
      }
      const file = await download;
      const words = /^(STARTING|ASKING YOUTUBE|FETCHING FROM YOUTUBE \d{1,3}%|PUTTING IT TOGETHER|MAKING THE MP3)$/;
      assert.ok(seen.key.size > 0 && [...seen.key].every((one) => words.test(one)), `the key said the job's words: ${[...seen.key].join(' / ')}`);
      assert.ok(seen.line.size > 0 && [...seen.line].every((one) => words.test(one)), `the line said them too: ${[...seen.line].join(' / ')}`);
      assert.ok(seen.bar, 'the line had its bar while it was made');
      // The film's sound alone (about 1 MB) arrives inside one second's ask; its picture is big enough to be seen going.
      if (choice === 'video') assert.ok([...seen.line].some((one) => /FETCHING FROM YOUTUBE \d+%/.test(one)), `and how far it had got (${[...seen.line].join(' / ')})`);
      const path = await file.path();
      const probe = JSON.parse(execSync(`"${FFPROBE}" -v error -show_entries format=duration:stream=codec_type,codec_name -of json "${path}"`, { encoding: 'utf8' }));
      const codecs = (type) => probe.streams.filter((one) => one.codec_type === type).map((one) => one.codec_name);
      assert.ok(want.audio(codecs('audio')) && want.video(codecs('video')), `the file is ${word}: audio ${codecs('audio')}, video ${codecs('video')}`);
      const seconds = Number(probe.format.duration);
      assert.ok(seconds > 85 && seconds < 95, `the whole film (${seconds} s)`);
      assert.match(file.suggestedFilename(), choice === 'mp3' ? /\.mp3$/ : choice === 'video' ? /\.mp4$/ : /\.(m4a|webm|opus)$/, file.suggestedFilename());
      await yt.page.waitForFunction((selector) => document.querySelector(`${selector} [data-downloads-line]`)?.getAttribute('data-downloads-state') === 'sent', WINDOW, { timeout: 10_000 });
      assert.match(await lines(yt.page).first().innerText(), new RegExp(`YOUTUBE · ${choice === 'audio' ? 'AUDIO' : word} · TODAY`));
      await ytRow.locator('[data-download-said="sent"]').waitFor({ timeout: 5000 });
      // Fetched once, so deleted from the server: nothing of this job is left in the tools' folder.
      await yt.page.waitForTimeout(1500);
      const left = readdirSync(TOOLS_TMP).filter((name) => statSync(join(TOOLS_TMP, name)).mtimeMs >= startedAt - 1000);
      assert.deepEqual(left, [], 'nothing left in the server folder');
      assert.equal(askedFor.at(-1).choice, choice, 'asked for that choice');
    });
  }
  await yt.context.close();
}

function findFirefox() {
  const given = opt('--firefox', null);
  if (given !== null) return given;
  const places = [
    join(process.env.ProgramFiles ?? 'C:\\Program Files', 'Mozilla Firefox', 'firefox.exe'),
    join(process.env['ProgramFiles(x86)'] ?? 'C:\\Program Files (x86)', 'Mozilla Firefox', 'firefox.exe'),
    join(process.env.LOCALAPPDATA ?? '', 'Mozilla Firefox', 'firefox.exe'),
    // SERVER's own copy for the drives (drive-see-firefox's Firefox 161).
    'C:\\DRIVES\\G\\debaser-browsers\\firefox\\core\\firefox.exe',
    'G:\\debaser-browsers\\firefox\\core\\firefox.exe',
  ];
  return places.find((place) => existsSync(place)) ?? null;
}

async function runFirefox() {
  const exe = findFirefox();
  if (exe === null) {
    failed.push('Firefox: no firefox.exe on this machine (--firefox <path>)');
    console.log('  FAIL Firefox: no firefox.exe on this machine');
    return;
  }
  const { launchFirefox } = require('./marionette.cjs');
  const dir = mkdtempSync(join(os.tmpdir(), 'drive-downloads-ff-'));
  const { client, version, close } = await launchFirefox({ exe, dir });
  console.log(`  Firefox ${version}`);
  // The page's own keys, as a hand's: Marionette's actions go through the browser's own input, as a key press would.
  const pressJ = async () => {
    await client.read('window.__lastJ = null; window.__watching || (window.__watching = true, window.addEventListener("keydown", (e) => { if (e.key.toLowerCase() === "j") setTimeout(() => (window.__lastJ = { taken: e.defaultPrevented }), 0); }));');
    await client.send('WebDriver:PerformActions', {
      actions: [{ type: 'key', id: 'keys', actions: [{ type: 'keyDown', value: '\uE009' }, { type: 'keyDown', value: 'j' }, { type: 'keyUp', value: 'j' }, { type: 'keyUp', value: '\uE009' }] }],
    });
    await client.send('WebDriver:ReleaseActions');
    for (let i = 0; i < 20; i += 1) {
      const got = await client.read('return window.__lastJ;');
      if (got !== null) return got.taken;
      await sleep(150);
    }
    throw new Error('the page never heard Ctrl+J');
  };
  const libraryOpen = () => client.script("arguments[0](Services.wm.getMostRecentWindow('Places:Organizer') !== null)", [], true);
  const closeLibrary = () => client.script("const w = Services.wm.getMostRecentWindow('Places:Organizer'); if (w) w.close(); arguments[0](true)", [], true);
  const windowDrawn = () => client.read(`return document.querySelector('${WINDOW}') !== null;`);
  const goSigned = async (signedIn) => {
    await client.send('WebDriver:Navigate', { url: `${BASE}/forum` });
    await client.read(
      `localStorage.setItem('debaser.lost-account.never.v1','1'); localStorage.setItem('debaser.tour.v2','skipped');
       const user = (id) => ({ id, email: id + '@debaser.site', displayName: 'TEST ACCOUNT (MOCK)', createdAt: '2026-11-14T00:00:00.000Z', salt: '', secretHash: '', hidden: true });
       localStorage.setItem('debaser.auth.mock.v1', JSON.stringify({ users: [user(arguments[0])], sessionUserId: arguments[1] ? arguments[0] : null, bannedIds: [] }));`,
      [PERSON, signedIn],
    );
    await client.send('WebDriver:Navigate', { url: `${BASE}/forum` });
    for (let i = 0; i < 240; i += 1) {
      if (await client.read("return [...document.querySelectorAll('aside button')].some((b) => /HISTORY/.test(b.textContent));")) break;
      await sleep(500);
    }
    await sleep(1500);
  };
  try {
    await step('h. Firefox, signed in: Ctrl+J opens the window and the Library does not open; again shuts it', async () => {
      await goSigned(true);
      assert.equal(await pressJ(), true, 'taken');
      await sleep(500);
      assert.equal(await windowDrawn(), true, 'the window');
      assert.equal(await libraryOpen(), false, 'no Library window');
      assert.equal(await pressJ(), true, 'taken again');
      await sleep(500);
      assert.equal(await windowDrawn(), false, 'shut');
    });
    await step('i. Firefox, signed out: Ctrl+J is not taken, and no window is drawn', async () => {
      await goSigned(false);
      assert.equal(await pressJ(), false, 'left to the browser');
      await sleep(500);
      assert.equal(await windowDrawn(), false, 'no window');
      // What the browser does with it is its own (its Library); said, not asserted.
      console.log(`      the browser's own Library window ${(await libraryOpen()) ? 'opened' : 'did not open (headless)'}`);
      await closeLibrary();
    });
  } finally {
    await close();
    rmSync(dir, { recursive: true, force: true });
  }
}

(async () => {
  let server = null;
  let browser = null;
  let planted = null;
  try {
    if (MUTANT !== null) {
      const { file, from, to } = MUTANTS[MUTANT];
      const text = readFileSync(file, 'utf8');
      const eol = text.includes('\r\n') ? '\r\n' : '\n';
      const was = from.replace(/\n/g, eol);
      if (text.split(was).length !== 2) throw new Error(`mutant ${MUTANT}: its line is not in ${file} once`);
      planted = { file, text };
      writeFileSync(file, text.replace(was, to.replace(/\n/g, eol)));
      console.log(`  MUTANT ${MUTANT} planted in ${file} (put back at the end)`);
    }
    if (SERVE) {
      const env = { ...process.env, NEXT_PUBLIC_SUPABASE_URL: '', NEXT_PUBLIC_SUPABASE_ANON_KEY: '', NEXT_PUBLIC_AUTH_BACKEND: 'mock' };
      for (const name of 'AQUARIUM BEATBOX BOOKS COMMS DOCS FORUM GAMES HISTORY LETTERS LORE MEDIA MUSIC NOTIFICATIONS PROFILE_CHARACTER PROFILE RECOMMENDATIONS SEEING WATCH WEB WINDOWS'.split(' ')) {
        env[`NEXT_PUBLIC_${name}_DATA_SOURCE`] = 'mock';
      }
      server = spawn(process.execPath, [require.resolve('next/dist/bin/next'), 'dev', '-p', String(PORT)], { env, stdio: 'ignore' });
      let status = 0;
      for (let i = 0; i < 120 && status !== 200; i += 1) {
        status = await new Promise((resolve) => {
          http.get(`${BASE}/forum`, { timeout: 180000 }, (res) => (res.resume(), resolve(res.statusCode))).on('error', () => resolve(0));
        });
        if (status !== 200) await sleep(2000);
      }
      assert.equal(status, 200, 'the dev server answers');
    }
    browser = await chromium.launch({ executablePath: findChrome(), headless: !flag('--headed'), args: ['--no-first-run', '--mute-audio'] });
    await runChromium(browser);
    await browser.close();
    browser = null;
    if (!flag('--no-firefox')) await runFirefox();
    if (supabaseHit) failed.push('a request tried the database');
  } catch (error) {
    failed.push(String(error.message ?? error).split('\n')[0]);
    console.log(`  STOPPED ${String(error.stack ?? error).slice(0, 1200)}`);
  } finally {
    if (planted !== null) {
      writeFileSync(planted.file, planted.text);
      console.log(`  MUTANT ${MUTANT}: ${planted.file} put back`);
    }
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
