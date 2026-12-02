/**
 * R1202-10, the installed app opens fullscreen (Luke, 2026-12-02: "Installed app opens fullscreen";
 * app/lib/ui/installed-fullscreen.ts, mounted by SiteFullscreenKey). A real Chrome on a mock dev server of its own.
 *
 * An installed app's window is `display-mode: standalone`; the drive answers the page's display-mode question "standalone"
 * (DevTools' media emulation doesn't take that feature), which is as close as a drive gets: a real installed window on
 * Windows is Luke's to see.
 *   1. In a tab nothing changes: a click on MODULOS opens it, the page stays a page.
 *   2. Installed: not fullscreen before a press; Esc changes nothing; the first click (MODULOS) still opens its window AND the
 *      whole site goes fullscreen.
 *   3. A picture fullscreen on top of the site (a stand-in element, asked by a press) works and comes back to the site, still in.
 *   4. [ LEAVE FULLSCREEN ] leaves; a later click and a reload stay a window.
 *   5. A phone-sized touch screen in standalone: a tap changes nothing.
 *
 *   node scripts/drive-installed-fullscreen.cjs            (starts its own mock dev server on 3354)
 *   node scripts/drive-installed-fullscreen.cjs --base http://localhost:3317
 */
const { chromium } = require('playwright-core');
const { spawn, spawnSync } = require('node:child_process');
const { join, resolve } = require('node:path');
const { findChrome } = require('./browser.cjs');

const ROOT = resolve(__dirname, '..');
const PORT = 3354;
const args = process.argv.slice(2);
const OWN_SERVER = !args.includes('--base');
const BASE = args.includes('--base') ? args[args.indexOf('--base') + 1] : `http://localhost:${PORT}`;
const sleep = (ms) => new Promise((done) => setTimeout(done, ms));

function mockEnv() {
  const env = { ...process.env, NEXT_PUBLIC_SUPABASE_URL: '', NEXT_PUBLIC_SUPABASE_ANON_KEY: '', NEXT_PUBLIC_AUTH_BACKEND: 'mock' };
  const switches = 'AQUARIUM BEATBOX BOOKS COMIC COMMS DOCS FORUM GAMES HISTORY LEAGUEBOT LETTERS LORE MEDIA MUSIC NOTIFICATIONS PROFILE_CHARACTER PROFILE RECOMMENDATIONS SEEING WATCH WEB WINDOWS';
  for (const name of switches.split(' ')) env[`NEXT_PUBLIC_${name}_DATA_SOURCE`] = 'mock';
  return env;
}

async function startServer() {
  const server = spawn(process.execPath, [join(ROOT, 'node_modules/next/dist/bin/next'), 'dev', '-p', String(PORT)], { cwd: ROOT, env: mockEnv(), stdio: 'ignore', windowsHide: true });
  for (let attempt = 0; attempt < 120; attempt += 1) {
    try {
      if ((await fetch(`${BASE}/forum`)).ok) return server;
    } catch {
      /* not up yet */
    }
    await sleep(2000);
  }
  stopServer(server);
  throw new Error(`its own dev server never answered on ${BASE}`);
}

function stopServer(server) {
  if (server === null || server.pid === undefined) return;
  if (process.platform === 'win32') spawnSync('taskkill', ['/PID', String(server.pid), '/T', '/F'], { stdio: 'ignore' });
  else server.kill();
}

let passed = 0;
let failed = 0;
const check = (ok, what, detail = '') => {
  if (ok) passed += 1;
  else failed += 1;
  console.log(`  ${ok ? 'ok  ' : 'FAIL'} ${what}${detail ? ` :: ${detail}` : ''}`);
};

/** A visitor past the first-visit windows. */
function seed() {
  if (window.localStorage.getItem('ifs-seeded') !== null) return;
  window.localStorage.setItem('ifs-seeded', '1');
  window.localStorage.setItem('debaser.lost-account.never.v1', '1');
  window.localStorage.setItem('debaser.tour.v2', 'skipped');
}

const MODULOS = '[data-tour="modulos"]';
const state = (page) =>
  page.evaluate((sel) => ({
    full: document.fullscreenElement === null ? null : document.fullscreenElement === document.documentElement ? 'site' : 'picture',
    standalone: window.matchMedia('(display-mode: standalone)').matches,
    modulosOpen: document.querySelector(sel)?.getAttribute('aria-expanded') === 'true',
    left: window.sessionStorage.getItem('debaser.installed-fullscreen.left.v1'),
  }), MODULOS);

async function newPage(browser, { standalone, phone = false }) {
  const context = await browser.newContext(phone ? { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true } : { viewport: { width: 1366, height: 768 } });
  await context.addInitScript(seed);
  const page = await context.newPage();
  if (standalone) {
    // DevTools' media emulation does not take display-mode (tried 2026-12-02: the page still said browser), so the page's own
    // question is answered "standalone" before its scripts run; every other media question goes to the real browser.
    await context.addInitScript(() => {
      const real = window.matchMedia.bind(window);
      window.matchMedia = (query) => {
        if (!/display-mode:\s*standalone/.test(query)) return real(query);
        const answer = real('all');
        return Object.create(answer, { matches: { value: true }, media: { value: query } });
      };
    });
  }
  return { context, page };
}

async function open(page, path) {
  await page.goto(`${BASE}${path}`, { waitUntil: 'domcontentloaded' });
  await page.waitForSelector(MODULOS, { timeout: 60000 });
  await sleep(1500);
}

async function drive(browser) {
  console.log('1. A BROWSER TAB: NOTHING CHANGES');
  {
    const { context, page } = await newPage(browser, { standalone: false });
    await open(page, '/forum');
    await page.click(MODULOS);
    await sleep(800);
    const s = await state(page);
    check(!s.standalone && s.modulosOpen && s.full === null, 'a tab: MODULOS opens, the page stays a page', JSON.stringify(s));
    await context.close();
  }

  console.log('2. INSTALLED: THE FIRST PRESS GOES FULLSCREEN AND STILL ACTS');
  const { context, page } = await newPage(browser, { standalone: true });
  await open(page, '/forum');
  let s = await state(page);
  check(s.standalone, 'the page sees display-mode: standalone (an installed window)', JSON.stringify(s));
  check(s.full === null, 'before any press: a window, not fullscreen', JSON.stringify(s));
  await page.keyboard.press('Escape');
  await sleep(500);
  s = await state(page);
  check(s.full === null, 'Esc first changes nothing', JSON.stringify(s));
  await page.click(MODULOS);
  await page.waitForFunction(() => document.fullscreenElement !== null, null, { timeout: 5000 }).catch(() => undefined);
  await sleep(600);
  s = await state(page);
  check(s.modulosOpen, 'the first click still reached its target: MODULOS opened', JSON.stringify(s));
  check(s.full === 'site', 'and the whole site went fullscreen', JSON.stringify(s));

  console.log('3. A PICTURE FULLSCREEN ON TOP AND BACK');
  await page.evaluate(() => {
    const box = document.createElement('div');
    box.id = 'ifs-picture';
    box.style.cssText = 'position:fixed;left:40%;top:40%;width:120px;height:80px;z-index:2147483647;background:#000';
    box.addEventListener('click', () => {
      if (document.fullscreenElement === box) void document.exitFullscreen();
      else void box.requestFullscreen();
    });
    document.body.append(box);
  });
  await page.click('#ifs-picture');
  await page.waitForFunction(() => document.fullscreenElement?.id === 'ifs-picture', null, { timeout: 5000 }).catch(() => undefined);
  s = await state(page);
  check(s.full === 'picture', 'a picture goes fullscreen on top of the site', JSON.stringify(s));
  await page.click('#ifs-picture');
  await page.waitForFunction(() => document.fullscreenElement === document.documentElement, null, { timeout: 5000 }).catch(() => undefined);
  s = await state(page);
  check(s.full === 'site' && s.left === null, 'and comes back to the site, still in (not counted as leaving)', JSON.stringify(s));
  await page.evaluate(() => document.getElementById('ifs-picture')?.remove());

  console.log('4. LEAVE: A WINDOW FOR THE REST OF THE RUN');
  // MODULOS, opened by the first click, lies over the top bar's end: shut it first (a second press on it).
  await page.click(MODULOS);
  await page.waitForFunction((sel) => document.querySelector(sel)?.getAttribute('aria-expanded') !== 'true', MODULOS, { timeout: 5000 }).catch(() => undefined);
  await sleep(500);
  const where = await page.evaluate(() => {
    const key = document.querySelector('[data-site-fullscreen-key]');
    if (key === null) return 'no key';
    const r = key.getBoundingClientRect();
    const top = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2);
    return `${key.getAttribute('data-site-fullscreen-key')} at ${Math.round(r.x)},${Math.round(r.y)} ${Math.round(r.width)}x${Math.round(r.height)}; on top: ${top === null ? 'null' : `${top.tagName}.${String(top.className).slice(0, 60)}`}; inner ${window.innerWidth}x${window.innerHeight}`;
  });
  console.log(`  .. the key: ${where}`);
  await page.click('[data-site-fullscreen-key="leave"]', { timeout: 8000 });
  await page.waitForFunction(() => document.fullscreenElement === null, null, { timeout: 5000 }).catch(() => undefined);
  // Chromium tells the page "fullscreenchange" a moment after fullscreenElement has changed: wait for the note, up to 3 s.
  await page.waitForFunction(() => window.sessionStorage.getItem('debaser.installed-fullscreen.left.v1') === '1', null, { timeout: 3000 }).catch(() => undefined);
  s = await state(page);
  check(s.full === null && s.left === '1', '[ LEAVE FULLSCREEN ] leaves, and it is remembered', JSON.stringify(s));
  await page.click(MODULOS);
  await sleep(800);
  s = await state(page);
  check(s.full === null, 'a later click stays a window', JSON.stringify(s));
  await open(page, '/forum');
  await page.click(MODULOS);
  await sleep(800);
  s = await state(page);
  check(s.full === null, 'after a reload, a click stays a window', JSON.stringify(s));
  await context.close();

  console.log('5. A PHONE IN STANDALONE: NOTHING');
  {
    const phone = await newPage(browser, { standalone: true, phone: true });
    await phone.page.goto(`${BASE}/forum`, { waitUntil: 'domcontentloaded' });
    await sleep(4000);
    await phone.page.tap('body');
    await sleep(600);
    const full = await phone.page.evaluate(() => document.fullscreenElement !== null);
    const wide = await phone.page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1);
    check(!full, 'a tap on a touch screen in standalone: not fullscreen');
    check(wide, 'and no sideways scroll at 390');
    await phone.context.close();
  }
}

(async () => {
  const server = OWN_SERVER ? await startServer() : null;
  const browser = await chromium.launch({ executablePath: findChrome(), args: ['--use-angle=swiftshader'] });
  try {
    await drive(browser);
  } catch (error) {
    failed += 1;
    console.log(`  FAIL the drive stopped: ${error.message.split('\n')[0]}`);
  } finally {
    await browser.close();
    stopServer(server);
  }
  console.log(`${passed} passed, ${failed} failed`);
  process.exit(failed === 0 ? 0 : 1);
})();
