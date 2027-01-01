/*
 * The person's theme and the Android app (R1201-21, docs/android/BRIDGE.md section 13): in a real browser on a LOCAL
 * dev server with mock data, a pretend app object stands where the app's bridge would be (`window.debaserShell`). It
 * answers `hello` as the app does and writes down every message. The phone's own SETTINGS picks a theme the way a
 * person does, and the app must hear the new theme's id, and only its id. No sign-in, no database.
 * Not in `npm run checks`: it needs a running site.
 *
 *   node scripts/drive-shell-theme.cjs --serve          (starts and stops its own mock dev server on port 3362)
 *   node scripts/drive-shell-theme.cjs --base http://localhost:<port>
 *
 * Also proves the other sides: a plain browser has no app object and the theme still changes; an app that does not
 * list `theme` is never told. What it cannot show: the real app repainting, or the phone itself.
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
const PORT = 3362;
const BASE = opt('--base', `http://localhost:${PORT}`).replace(/\/$/, '');
if (!/localhost|127\.0\.0\.1/.test(BASE)) {
  console.log('This drive is for a local dev server on mock data only (core.md: test locally, not on the live site).');
  process.exit(2);
}
const PHONE_UA = 'Mozilla/5.0 (Linux; Android 14; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36';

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

function seed() {
  window.localStorage.setItem('debaser.lost-account.never.v1', '1');
  window.localStorage.setItem('debaser.tour.v2', 'skipped');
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
    postMessage(text) {
      let m;
      try {
        m = JSON.parse(text);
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

async function openSettings(browser, can) {
  const context = await browser.newContext({ storageState: require('./browser.cjs').olderPhone(BASE), viewport: { width: 390, height: 844 }, userAgent: PHONE_UA, isMobile: true, hasTouch: true });
  await context.addInitScript(seed);
  if (can) await context.addInitScript(pretendApp, { can });
  await context.route((url) => !['localhost', '127.0.0.1'].includes(url.hostname), (route) => {
    const host = new URL(route.request().url()).hostname;
    if (/(^|\.)(debaser\.site|supabase\.co)$/.test(host)) reachedOut.push(host);
    return route.abort();
  });
  const page = await context.newPage();
  page.on('pageerror', (error) => pageErrors.push(String(error).slice(0, 300)));
  await page.goto(`${BASE}/m/settings`, { waitUntil: 'domcontentloaded', timeout: 180000 });
  await page.locator('#phone-theme-title').waitFor({ timeout: 60000 });
  await sleep(2500);
  return { context, page };
}

const onPage = (page) => page.evaluate(() => document.documentElement.dataset.theme ?? null);
const themes = (page) => page.evaluate(() => (window.__shell ? window.__shell.sent.filter((m) => m.kind === 'theme').map((m) => m.data) : []));

/** Presses the first theme in SETTINGS that is not worn now; returns its id as the page then wears it. */
async function pickAnother(page) {
  const was = await onPage(page);
  const choices = page.locator('section[aria-labelledby="phone-theme-title"] button[aria-pressed="false"]');
  await choices.first().click({ timeout: 20000 });
  for (let i = 0; i < 20 && (await onPage(page)) === was; i += 1) await sleep(150);
  return onPage(page);
}

async function plainBrowser(browser) {
  console.log('A plain browser: no app');
  const { context, page } = await openSettings(browser, null);
  check(!(await page.evaluate(() => 'debaserShell' in window)), 'there is no app object on a plain browser');
  const was = await onPage(page);
  const now = await pickAnother(page);
  check(now !== null && now !== was, 'SETTINGS still changes the theme as before', JSON.stringify({ was, now }));
  await context.close();
}

async function appWithoutTheme(browser) {
  console.log('An app that does not list theme');
  const { context, page } = await openSettings(browser, ['hello', 'playing']);
  const hello = await page.evaluate(() => window.__shell.sent.some((m) => m.kind === 'hello'));
  check(hello, 'the page says hello to the app');
  await pickAnother(page);
  await sleep(800);
  check((await themes(page)).length === 0, 'it is never told a theme', JSON.stringify(await themes(page)));
  await context.close();
}

async function appWithTheme(browser) {
  console.log('An app that lists theme');
  const { context, page } = await openSettings(browser, ['hello', 'playing', 'theme']);
  const first = await onPage(page);
  const told = await themes(page);
  check(told.length === 1 && told[0]?.id === first, 'after hello the app is told the theme on the page, once', JSON.stringify({ first, told }));
  const now = await pickAnother(page);
  await sleep(500);
  const after = await themes(page);
  check(now !== first && after.at(-1)?.id === now, 'picking a theme in SETTINGS tells the app its id', JSON.stringify({ now, after }));
  check(after.length === 2, 'one message for one pick', JSON.stringify(after));
  check(after.every((d) => d && Object.keys(d).length === 1 && typeof d.id === 'string'), 'only the id crosses, never a colour', JSON.stringify(after));
  const pressed = page.locator('section[aria-labelledby="phone-theme-title"] button[aria-pressed="true"]');
  await pressed.first().click({ timeout: 20000 });
  await sleep(600);
  check((await themes(page)).length === 2, 'pressing the theme already worn sends nothing more');
  const kinds = await page.evaluate(() => window.__shell.sent.map((m) => m.kind));
  check(!kinds.includes('not-json'), 'everything the page sent was a proper message');
  await context.close();
}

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
          http.get(`${BASE}/m/settings`, { timeout: 180000, headers: { 'user-agent': PHONE_UA, cookie: 'debaser-layout=phone-always' } }, (res) => (res.resume(), resolve(res.statusCode))).on('error', () => resolve(0));
        });
        if (status !== 200) await sleep(2000);
      }
      assert.equal(status, 200, 'the dev server answers');
    }
    browser = await chromium.launch({ executablePath: findChrome(), headless: !flag('--headed'), args: ['--no-first-run'] });
    await plainBrowser(browser);
    await appWithoutTheme(browser);
    await appWithTheme(browser);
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
