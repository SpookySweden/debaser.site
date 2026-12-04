/*
 * Saving a file in the Android app (R1202-13, docs/android/BRIDGE.md section 14): the three save buttons that make a file
 * in the page (BEATBOX's song file, ANIMATE's SAVE FILE, the sky's PHOTO) in a real browser on a LOCAL dev server with
 * mock data. Each is pressed twice:
 *   - in a plain browser: it still downloads, as before, with the same file name;
 *   - with a pretend app object where the app's bridge would be (`window.debaserShell`, listing `save-file`): the app is
 *     told the file's name, type and size, then gets its bytes as one binary message of exactly that size, and the
 *     browser makes no download.
 * No sign-in, no database. Not in `npm run checks`: it needs a running site.
 *
 *   node scripts/drive-shell-save.cjs --serve          (starts and stops its own mock dev server on port 3363)
 *   node scripts/drive-shell-save.cjs --base http://localhost:<port>
 *
 * ANIMATE uses the browser's own save dialog where there is one (Chrome); the app's web view has none, so the drive
 * takes it away in both runs, as `drive-animate.cjs` does. What it cannot show: the phone writing the file to Downloads.
 */
const assert = require('node:assert/strict');
const { chromium } = require('playwright-core');
const { spawn, execSync } = require('node:child_process');
const http = require('node:http');
const { findChrome } = require('./browser.cjs');

const args = process.argv.slice(2);
const flag = (name) => args.includes(name);
const opt = (name, fallback) => (args.includes(name) ? args[args.indexOf(name) + 1] : fallback);
const SERVE = flag('--serve');
const PORT = 3363;
const BASE = opt('--base', `http://localhost:${PORT}`).replace(/\/$/, '');
if (!/localhost|127\.0\.0\.1/.test(BASE)) {
  console.log('This drive is for a local dev server on mock data only (core.md: test locally, not on the live site).');
  process.exit(2);
}

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
let passed = 0;
const failed = [];
const check = (condition, what, detail = '') => {
  if (condition) {
    passed += 1;
    console.log(`  ok  ${what}`);
  } else {
    failed.push(what);
    console.log(`  FAIL ${what} ${detail}`);
  }
};

function seed(backdrop) {
  window.localStorage.setItem('debaser.lost-account.never.v1', '1');
  window.localStorage.setItem('debaser.tour.v2', 'skipped');
  window.localStorage.setItem('debaser.site.backdrop.v3', backdrop);
  // The app's web view has no save dialog; Chrome's would stop ANIMATE's save before the download.
  delete window.showSaveFilePicker;
  window.showSaveFilePicker = undefined;
  document.addEventListener('DOMContentLoaded', () => {
    const style = document.createElement('style');
    style.textContent = 'nextjs-portal{display:none !important}';
    document.head.appendChild(style);
  });
}

/** What Android's web view puts on the page, played by the drive: answers every question yes, writes everything down. */
function pretendApp({ can }) {
  const sent = [];
  const carrier = {
    onmessage: null,
    postMessage(message) {
      if (typeof message !== 'string') {
        sent.push({ kind: 'bytes', size: message instanceof ArrayBuffer ? message.byteLength : -1, head: message instanceof ArrayBuffer ? Array.from(new Uint8Array(message.slice(0, 4))) : [] });
        return;
      }
      let m;
      try {
        m = JSON.parse(message);
      } catch {
        sent.push({ kind: 'not-json' });
        return;
      }
      sent.push({ kind: m.kind, data: m.data });
      if (typeof m.id !== 'string') return;
      const reply = m.kind === 'hello' ? { v: 1, kind: 'answer', id: m.id, ok: true, data: { can } } : { v: 1, kind: 'answer', id: m.id, ok: true };
      setTimeout(() => carrier.onmessage?.({ data: JSON.stringify(reply) }), 5);
    },
  };
  window.debaserShell = carrier;
  window.__shell = { sent };
}

const reachedOut = [];
const pageErrors = [];

async function openPage(browser, { path, backdrop = 'tile', app }) {
  const context = await browser.newContext({ viewport: { width: 1600, height: 1000 }, acceptDownloads: true });
  await context.addInitScript(seed, backdrop);
  if (app) await context.addInitScript(pretendApp, { can: ['hello', 'save-file'] });
  await context.route((url) => !['localhost', '127.0.0.1'].includes(url.hostname), (route) => {
    const host = new URL(route.request().url()).hostname;
    if (/(^|\.)(debaser\.site|supabase\.co)$/.test(host)) reachedOut.push(host);
    return route.abort();
  });
  const page = await context.newPage();
  page.on('pageerror', (error) => pageErrors.push(String(error).slice(0, 300)));
  await page.goto(`${BASE}${path}`, { waitUntil: 'domcontentloaded', timeout: 180000 });
  return { context, page };
}

/** Presses `press` and returns what happened: the download (or null) and what the pretend app heard. */
async function pressSave(page, press, app) {
  const downloads = [];
  const onDownload = (download) => downloads.push(download);
  page.on('download', onDownload);
  await press();
  for (let i = 0; i < 40 && downloads.length === 0 && !(app && (await bytesHeard(page))); i += 1) await sleep(250);
  await sleep(1500);
  page.off('download', onDownload);
  const heard = app ? await page.evaluate(() => window.__shell.sent.filter((m) => m.kind === 'save-file' || m.kind === 'bytes')) : [];
  return { download: downloads[0] ?? null, downloads: downloads.length, heard };
}
const bytesHeard = (page) => page.evaluate(() => window.__shell.sent.some((m) => m.kind === 'bytes'));
const appListed = (page) => page.waitForFunction(() => window.__shell.sent.some((m) => m.kind === 'hello'), null, { timeout: 30000 });

async function both(browser, label, open, press, namePattern) {
  console.log(`${label}: a plain browser`);
  {
    const { context, page } = await open(browser, false);
    check(!(await page.evaluate(() => 'debaserShell' in window)), `${label}: there is no app object`);
    const got = await pressSave(page, () => press(page), false);
    const name = got.download?.suggestedFilename() ?? '';
    check(got.downloads === 1 && namePattern.test(name), `${label}: it still downloads, named as before`, JSON.stringify({ downloads: got.downloads, name }));
    if (got.download) {
      const size = (await got.download.createReadStream().then((s) => new Promise((resolve) => { let n = 0; s.on('data', (c) => (n += c.length)); s.on('end', () => resolve(n)); }))) ?? 0;
      check(size > 0, `${label}: the downloaded file has bytes`, `${size}`);
    }
    await context.close();
  }
  console.log(`${label}: in the app (save-file listed)`);
  {
    const { context, page } = await open(browser, true);
    await appListed(page);
    await sleep(500);
    const got = await pressSave(page, () => press(page), true);
    const told = got.heard.find((m) => m.kind === 'save-file');
    const bytes = got.heard.find((m) => m.kind === 'bytes');
    check(told !== undefined && namePattern.test(told.data?.name ?? ''), `${label}: the app is told the file's name`, JSON.stringify(told));
    check(told !== undefined && typeof told.data?.type === 'string' && told.data.type.includes('/'), `${label}: and its type`, JSON.stringify(told?.data));
    check(bytes !== undefined && told !== undefined && bytes.size === told.data?.size && bytes.size > 0, `${label}: its bytes follow, exactly the size announced`, JSON.stringify({ told: told?.data?.size, got: bytes?.size }));
    check(got.heard.filter((m) => m.kind === 'save-file').length === 1, `${label}: one press, one file`, JSON.stringify(got.heard.map((m) => m.kind)));
    check(got.downloads === 0, `${label}: the browser makes no download as well`, `${got.downloads}`);
    const kinds = await page.evaluate(() => window.__shell.sent.map((m) => m.kind));
    check(!kinds.includes('not-json'), `${label}: everything else the page sent was a proper message`);
    await context.close();
    return bytes?.head ?? [];
  }
}

const BEATBOX = {
  open: async (browser, app) => {
    const opened = await openPage(browser, { path: '/beatbox', app });
    // The save keys live in the beat box's own Song window (its bar key, `data-window-key="song"`).
    const songKey = opened.page.locator('[data-window-key="song"]');
    await songKey.waitFor({ timeout: 120000 });
    await sleep(1000);
    if ((await songKey.getAttribute('aria-expanded')) !== 'true') await songKey.click();
    await opened.page.getByRole('button', { name: 'Save song file (.json)' }).waitFor({ timeout: 30000 });
    await sleep(1500);
    return opened;
  },
  press: (page) => page.getByRole('button', { name: 'Save song file (.json)' }).click(),
};

const ANIMATE = {
  open: async (browser, app) => {
    const opened = await openPage(browser, { path: '/animate', app });
    await opened.page.waitForSelector('[data-animate-stage]', { timeout: 180000 });
    await opened.page.waitForFunction(() => window.__animate !== undefined && window.__animate.stage !== null, null, { timeout: 60000 });
    await sleep(800);
    return opened;
  },
  press: async (page) => {
    await page.keyboard.press('?');
    await page.locator('[data-animate-menu-item="file.save"]').click();
  },
};

const SKY_WINDOW = '[data-dock-window="aquarium"]';
const SKY = {
  open: async (browser, app) => {
    const opened = await openPage(browser, { path: '/forum', backdrop: 'starfieldplus', app });
    await opened.page.waitForSelector('.backdrop-canvas', { timeout: 120000 });
    await sleep(2500);
    await opened.page.evaluate(() => document.querySelector('[data-backdrop-key]').click());
    await opened.page.locator(SKY_WINDOW).waitFor({ timeout: 30000 });
    await sleep(500);
    return opened;
  },
  press: (page) => page.locator(`${SKY_WINDOW} [data-backdrop-knob="photo"]`).click(),
};

(async () => {
  let server = null;
  let browser = null;
  try {
    if (SERVE) {
      // Cut off from the live site, as `scripts/dev-mock-live.cjs` does it: mock sign-in, every data switch on mock, and
      // the database's address and key EMPTY, so nothing that missed a switch can reach it.
      const env = { ...process.env, NEXT_PUBLIC_SUPABASE_URL: '', NEXT_PUBLIC_SUPABASE_ANON_KEY: '', NEXT_PUBLIC_AUTH_BACKEND: 'mock' };
      for (const name of 'AQUARIUM BEATBOX BOOKS COMMS DOCS FORUM GAMES HISTORY LETTERS LORE MEDIA MUSIC NOTIFICATIONS PROFILE_CHARACTER PROFILE RECOMMENDATIONS SEEING WATCH WEB WINDOWS'.split(' ')) {
        env[`NEXT_PUBLIC_${name}_DATA_SOURCE`] = 'mock';
      }
      server = spawn(process.execPath, [require.resolve('next/dist/bin/next'), 'dev', '-p', String(PORT)], { env, stdio: 'ignore' });
      let status = 0;
      for (let i = 0; i < 90 && status !== 200; i += 1) {
        status = await new Promise((resolve) => {
          http.get(`${BASE}/beatbox`, { timeout: 180000 }, (res) => (res.resume(), resolve(res.statusCode))).on('error', () => resolve(0));
        });
        if (status !== 200) await sleep(2000);
      }
      assert.equal(status, 200, 'the dev server answers');
    }
    browser = await chromium.launch({ executablePath: findChrome(), headless: !flag('--headed'), args: ['--no-first-run', '--use-angle=swiftshader'] });
    const json = await both(browser, 'BEATBOX song file', BEATBOX.open, BEATBOX.press, /^debaser-beatbox\.json$/);
    check(json[0] === 0x7b, 'BEATBOX: the bytes the app gets are the song file (it starts with {)', JSON.stringify(json));
    const zip = await both(browser, 'ANIMATE SAVE FILE', ANIMATE.open, ANIMATE.press, /\.zip$/);
    check(zip[0] === 0x50 && zip[1] === 0x4b, 'ANIMATE: the bytes the app gets are a zip (PK)', JSON.stringify(zip));
    const png = await both(browser, 'SKY PHOTO', SKY.open, SKY.press, /^debaser-sky-\d{4}-\d{2}-\d{2}-\d{6}\.png$/);
    check(png[0] === 0x89 && png[1] === 0x50, 'SKY: the bytes the app gets are a PNG', JSON.stringify(png));
    check(reachedOut.length === 0, 'nothing asked the live site or a database', JSON.stringify([...new Set(reachedOut)]));
    check(pageErrors.length === 0, 'no page errors', JSON.stringify(pageErrors.slice(0, 3)));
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
  console.log(`\n${passed} passed, ${failed.length} failed.`);
  for (const what of failed) console.log(`  failed: ${what}`);
  process.exitCode = failed.length === 0 ? 0 : 1;
})();
