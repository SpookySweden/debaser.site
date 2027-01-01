/*
 * The phone's first-visit welcome (SPEC-android-app.md, step 9c; android-step9c-plan.md), against a LOCAL mock dev server only:
 *   node scripts/drive-phone-welcome.cjs --serve [--port 3379] [--also scripts/drive-phone-people.cjs,scripts/drive-phone-settings.cjs]
 *   node scripts/drive-phone-welcome.cjs --base http://localhost:3379
 * `--also`: after its own steps, runs those drives against the same mock server (each with `--base <it>`). Never point it at
 * the live site: every request to another host is stopped. Each step is a fresh browser (nothing kept), as a first visit.
 *   1. A first visit to /m: the welcome's first screen (1 OF 3) as a sheet, wholly on the screen with no sideways scroll at
 *      390 and 360; its keys 44 px.
 *   2. NEXT shows GETTING AROUND with BACK; BACK goes back; NEXT, NEXT shows YOUR ACCOUNT with SIGN IN and LOOK AROUND (signed
 *      out); LOOK AROUND closes it, kept as done; a reload, and another screen, show nothing.
 *   3. SKIP on the first screen closes it, kept as skipped; a reload shows nothing.
 *   4. A browser that has had the desktop tour (debaser.tour.v2) is never welcomed.
 *   5. Signed in for the first time (the PRIVACY first look owed too): the welcome is in front; its last screen says DONE,
 *      with no SIGN IN; DONE closes it and the PRIVACY first look is there.
 *   6. SIGN IN on the last screen opens /m/account, with the welcome gone.
 *   7. A computer on the desktop board never sees it; no page errors anywhere.
 * Proved red by hand (docs/phone.md): with the welcome out of the phone shell, steps 1, 2, 3, 5 and 6 fail (4 and 7 pass:
 * they prove its absence).
 */
const { chromium } = require('playwright-core');
const { spawn, spawnSync, execSync } = require('node:child_process');
const { mkdirSync } = require('node:fs');
const { join } = require('node:path');
const { findChrome } = require('./browser.cjs');

const args = process.argv.slice(2);
const opt = (name, fallback) => (args.includes(name) ? args[args.indexOf(name) + 1] : fallback);
const PORT = opt('--port', '3379');
const BASE = opt('--base', `http://localhost:${PORT}`).replace(/\/$/, '');
const SERVE = args.includes('--serve');
const ALSO = opt('--also', '').split(',').filter(Boolean);
if (!/^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(BASE)) {
  console.error('drive-phone-welcome: local dev servers only');
  process.exit(2);
}
const SHOTS = join('Temp', 'drive-phone-welcome');
mkdirSync(SHOTS, { recursive: true });
const PHONE_UA = 'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36';
const DESKTOP_UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36';
const KEY = 'debaser.phone-welcome.v1';
const C = 'drive-c';
const SHEET = '[data-phone-welcome]';

const results = [];
const ok = (name, pass, detail = '') => {
  results.push({ name, pass });
  console.log(`${pass ? 'PASS' : 'FAIL'}  ${name}${detail ? '  -- ' + detail : ''}`);
};
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const errors = [];
const now = new Date().toISOString();

const noSideways = (page) => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1);
const kept = (page) => page.evaluate((key) => window.localStorage.getItem(key), KEY);
const screenOf = (page) => page.locator(SHEET).getAttribute('data-phone-welcome', { timeout: 15000 }).catch(() => null);
const sheetGone = (page, ms = 3000) => sleep(ms).then(() => page.locator(SHEET).count()).then((n) => n === 0);
const keyWords = (page) => page.locator(`${SHEET} :is(button, a)`).allTextContents().then((all) => all.map((w) => w.trim()));
const shortKeys = (page) =>
  page.evaluate((sel) => [...document.querySelectorAll(`${sel} :is(a[href], button)`)].filter((n) => n.getBoundingClientRect().height < 43.5).map((n) => `${n.textContent.trim()}=${Math.round(n.getBoundingClientRect().height)}`), SHEET);
async function across(page) {
  // The sheet slides up (phone-sheet-up, 160 ms): measured mid-slide it hangs off the foot, so let it land first.
  await page.locator(SHEET).evaluate((node) => Promise.all(node.getAnimations().map((a) => a.finished))).catch(() => null);
  const box = await page.locator(SHEET).boundingBox().catch(() => null);
  return box !== null && box.x >= 0 && box.x + box.width <= page.viewportSize().width + 1 && box.y >= 0 && box.y + box.height <= page.viewportSize().height + 1;
}

/** A fresh phone browser (nothing kept), optionally seeded before its first look at /m. */
async function fresh(browser, seed = null) {
  const outside = (url) => /^https?:$/.test(url.protocol) && !/^(localhost|127\.0\.0\.1)$/.test(url.hostname);
  const context = await browser.newContext({ storageState: require('./browser.cjs').olderPhone(BASE), viewport: { width: 390, height: 800 }, userAgent: PHONE_UA, isMobile: true, hasTouch: true });
  await context.route(outside, (route) => route.abort());
  // A scripted browser is not welcomed unless it asks (welcome.ts, the desktop tour's `automatedWithoutTour`): this
  // drive asks, as drive-first-visit does. Next's dev badge sits over the sheet's bottom-left key (SKIP) in a dev build only.
  await context.addInitScript(() => {
    window.localStorage.setItem('debaser.tour.drive', '1');
    document.addEventListener('DOMContentLoaded', () => {
      const style = document.createElement('style');
      style.textContent = 'nextjs-portal { display: none !important; }';
      document.head.appendChild(style);
    });
  });
  if (seed !== null) {
    await context.addInitScript((pairs) => {
      if (window.sessionStorage.getItem('drive-seeded') === '1') return;
      window.sessionStorage.setItem('drive-seeded', '1');
      for (const [key, value] of Object.entries(pairs)) window.localStorage.setItem(key, typeof value === 'string' ? value : JSON.stringify(value));
    }, seed);
  }
  const page = await context.newPage();
  page.on('pageerror', (error) => errors.push(error.message.split('\n')[0]));
  await page.goto(`${BASE}/m`, { waitUntil: 'domcontentloaded' });
  return { context, page };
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
        for (const warm of ['/m/forum', '/m/account', '/forum']) await fetch(`${BASE}${warm}`, warm.startsWith('/m') ? { headers: { cookie: 'debaser-layout=phone-always' } } : undefined).catch(() => null);
        return true;
      }
    } catch {
      // not up yet
    }
    await sleep(2000);
  }
  return false;
}

async function steps(browser) {
  /* 1. A first visit. */
  {
    let first = false;
    let fits = false;
    let short = ['(not reached)'];
    const { context, page } = await fresh(browser);
    try {
      first = (await screenOf(page)) === '1' && (await page.locator(SHEET).textContent()).includes('1 OF 3');
      const at390 = (await across(page)) && (await noSideways(page));
      await page.setViewportSize({ width: 360, height: 800 });
      await sleep(300);
      fits = at390 && (await across(page)) && (await noSideways(page));
      await page.setViewportSize({ width: 390, height: 800 });
      short = await shortKeys(page);
      await page.screenshot({ path: join(SHOTS, 'welcome-1-390.png') });
    } catch (error) {
      console.log(`      first: ${error.message.split('\n')[0]}`);
    }
    ok('1 a first visit to /m: the welcome\'s first screen (1 OF 3), on the screen with no sideways scroll at 390/360; keys 44 px', first && fits && short.length === 0, `first=${first} fits=${fits} short=${JSON.stringify(short)}`);
    await context.close();
  }

  /* 2. Through the three screens, then LOOK AROUND. */
  {
    let walked = false;
    let closed = false;
    let detail = '';
    const { context, page } = await fresh(browser);
    try {
      await page.locator(SHEET).waitFor({ timeout: 15000 });
      await page.locator(SHEET).getByRole('button', { name: 'NEXT' }).click();
      const second = (await screenOf(page)) === '2' && (await page.locator(SHEET).textContent()).includes('GETTING AROUND');
      const secondKeys = await keyWords(page);
      await page.locator(SHEET).getByRole('button', { name: 'BACK' }).click();
      const back = (await screenOf(page)) === '1';
      await page.locator(SHEET).getByRole('button', { name: 'NEXT' }).click();
      await page.locator(SHEET).getByRole('button', { name: 'NEXT' }).click();
      const third = (await screenOf(page)) === '3' && (await page.locator(SHEET).textContent()).includes('YOUR ACCOUNT');
      const thirdKeys = await keyWords(page);
      await page.screenshot({ path: join(SHOTS, 'welcome-3-signed-out-390.png') });
      walked = second && secondKeys.join(',') === 'NEXT,BACK,SKIP' && back && third && thirdKeys.join(',') === 'SIGN IN,LOOK AROUND,BACK';
      await page.locator(SHEET).getByRole('button', { name: 'LOOK AROUND' }).click();
      const gone = await sheetGone(page, 500);
      const said = await kept(page);
      await page.reload({ waitUntil: 'domcontentloaded' });
      const afterReload = await sheetGone(page);
      await page.goto(`${BASE}/m/forum`, { waitUntil: 'domcontentloaded' });
      const elsewhere = await sheetGone(page);
      closed = gone && said === 'done' && afterReload && elsewhere;
      detail = `second=${second} keys2=${secondKeys} back=${back} third=${third} keys3=${thirdKeys} gone=${gone} kept=${said} reload=${afterReload} forum=${elsewhere}`;
    } catch (error) {
      detail = error.message.split('\n')[0];
    }
    ok('2 NEXT, BACK, NEXT, NEXT walk the three screens (signed out: SIGN IN and LOOK AROUND); LOOK AROUND closes it for good', walked && closed, detail);
    await context.close();
  }

  /* 3. SKIP. */
  {
    let skipped = false;
    let detail = '';
    const { context, page } = await fresh(browser);
    try {
      await page.locator(SHEET).getByRole('button', { name: 'SKIP' }).click({ timeout: 15000 });
      const gone = await sheetGone(page, 500);
      const said = await kept(page);
      await page.reload({ waitUntil: 'domcontentloaded' });
      const afterReload = await sheetGone(page);
      skipped = gone && said === 'skipped' && afterReload;
      detail = `gone=${gone} kept=${said} reload=${afterReload}`;
    } catch (error) {
      detail = error.message.split('\n')[0];
    }
    ok('3 SKIP on the first screen closes it, kept as skipped; a reload shows nothing', skipped, detail);
    await context.close();
  }

  /* 4. Toured the desktop. */
  {
    const { context, page } = await fresh(browser, { 'debaser.tour.v2': 'done' });
    await page.reload({ waitUntil: 'domcontentloaded' });
    const none = await sheetGone(page, 4000);
    ok('4 a browser that has had the desktop tour is never welcomed', none, `sheet=${!none}`);
    await context.close();
  }

  /* 5. Signed in for the first time, PRIVACY owed too. */
  {
    let front = false;
    let done = false;
    let privacyNext = false;
    let detail = '';
    const person = { id: C, email: `${C}@example.test`, displayName: 'DRIVE C', createdAt: now, salt: 'drive', secretHash: 'drive' };
    const { context, page } = await fresh(browser, {
      'debaser.auth.mock.v1': { users: [person], sessionUserId: C, bannedIds: [] },
      'debaser.profile.mock.v1': { version: 1, profiles: { [C]: { userId: C, displayName: 'DRIVE C', bio: '', tags: [], comments: [], updatedAt: now, privacySeen: false } } },
    });
    try {
      await page.reload({ waitUntil: 'domcontentloaded' });
      await page.locator(SHEET).waitFor({ timeout: 15000 });
      await page.locator('.phone-privacy').waitFor({ timeout: 15000 });
      front = await page.evaluate((sel) => {
        const title = document.querySelector(`${sel} #phone-welcome-title`);
        if (title === null) return false;
        const r = title.getBoundingClientRect();
        const top = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
        return top !== null && top.closest(sel) !== null;
      }, SHEET);
      await page.locator(SHEET).getByRole('button', { name: 'NEXT' }).click();
      await page.locator(SHEET).getByRole('button', { name: 'NEXT' }).click();
      const keys = await keyWords(page);
      await page.screenshot({ path: join(SHOTS, 'welcome-3-signed-in-390.png') });
      await page.locator(SHEET).getByRole('button', { name: 'DONE' }).click();
      done = keys.join(',') === 'DONE,BACK' && (await sheetGone(page, 500)) && (await kept(page)) === 'done';
      privacyNext = await page.locator('.phone-privacy').isVisible();
      detail = `front=${front} keys=${keys} done=${done} privacy=${privacyNext}`;
    } catch (error) {
      detail = error.message.split('\n')[0];
    }
    ok('5 signed in for the first time: the welcome is in front of the PRIVACY first look; its last screen says DONE (no SIGN IN); then PRIVACY', front && done && privacyNext, detail);
    await context.close();
  }

  /* 6. SIGN IN. */
  {
    let landed = false;
    let detail = '';
    const { context, page } = await fresh(browser);
    try {
      for (let i = 0; i < 2; i += 1) await page.locator(SHEET).getByRole('button', { name: 'NEXT' }).click({ timeout: 15000 });
      await page.locator(SHEET).getByRole('link', { name: 'SIGN IN' }).click();
      const at = await page.waitForURL((url) => url.pathname === '/m/account', { timeout: 20000 }).then(() => true, () => false);
      landed = at && (await sheetGone(page, 1000)) && (await kept(page)) === 'done';
      detail = `at=${new URL(page.url()).pathname} landed=${landed}`;
    } catch (error) {
      detail = error.message.split('\n')[0];
    }
    ok('6 SIGN IN on the last screen opens /m/account, the welcome gone for good', landed, detail);
    await context.close();
  }

  /* 7. The desktop. */
  {
    const context = await browser.newContext({ viewport: { width: 1366, height: 768 }, userAgent: DESKTOP_UA });
    await context.route((url) => /^https?:$/.test(url.protocol) && !/^(localhost|127\.0\.0\.1)$/.test(url.hostname), (route) => route.abort());
    const page = await context.newPage();
    page.on('pageerror', (error) => errors.push(error.message.split('\n')[0]));
    await page.goto(`${BASE}/forum`, { waitUntil: 'domcontentloaded' });
    const none = await sheetGone(page, 4000);
    await context.close();
    ok('7 a computer on the desktop board never sees it; no page errors in any step', none && errors.length === 0, `sheet=${!none} errors=${JSON.stringify(errors.slice(0, 3))}`);
  }
}

(async () => {
  const server = SERVE ? startServer() : null;
  if (!(await waitForServer())) {
    stopServer(server);
    console.error(`drive-phone-welcome: no dev server at ${BASE}`);
    process.exit(2);
  }
  const alsoFailed = [];
  try {
    const browser = await chromium.launch({ executablePath: findChrome(), headless: true, args: ['--mute-audio'] });
    try {
      await steps(browser);
    } finally {
      await browser.close();
    }
    for (const script of ALSO) {
      console.log(`\n--- ${script} --base ${BASE}`);
      const run = spawnSync(process.execPath, [script, '--base', BASE], { stdio: 'inherit' });
      if (run.status !== 0) alsoFailed.push(`${script} (exit ${run.status})`);
    }
  } finally {
    stopServer(server);
  }
  const failed = results.filter((r) => !r.pass).length;
  console.log(`\ndrive-phone-welcome: ${results.length - failed}/${results.length} passed${ALSO.length > 0 ? `; other drives: ${alsoFailed.length === 0 ? 'all green' : `FAILED ${alsoFailed.join(', ')}`}` : ''}`);
  process.exit(failed > 0 || alsoFailed.length > 0 ? 1 : 0);
})().catch((error) => {
  console.error(error);
  process.exit(1);
});
