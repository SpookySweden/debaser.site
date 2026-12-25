/*
 * R1201-34, everyone's starting look (Luke, 2026-12-01: "identify these preferances and default them for all users", then
 * "The look only" and "Everyone once"): TIGERBREAD CRUMB, LIQUID GLASS, STARFIELDPLUS. Since 2026-12-25 OBSERVATORY, ORIGINAL, CYCLICAL OMEGA (Sweden's preferences). Driven on a LOCAL mock dev server only
 * (sign-in mock, Supabase address empty; live hosts blocked and counted). The mock's "database" is the browser's storage, so a
 * second machine is a second browser context handed the first one's rows.
 *
 *   1. FRESH: a browser with nothing stored opens in the look, on the page and before any script runs (first paint).
 *   2. OLD KEYS: a browser with old choices lands on the look once (the old keys lie unread); a new choice stays through a reload.
 *   3. TWO BROWSERS, ONE ACCOUNT: choices made on one follow to the other; an account row from before is left unread, and its
 *      STARFIELDPLUS numbers are kept.
 *   4. PREFERENCES at 1366 x 768 in the look: fits the screen, scrolls inside, nothing cut off, Tab reaches every control.
 *   5. 390 wide: no sideways scroll.
 *   6. FRAMES (--frames): frames a second and the main thread's busy share at 1366 and 1920, for today's pair (NIGROSINE,
 *      ORIGINAL, FLUID), the new look with STARFIELDPLUS as it comes, and the new look with Luke's POP numbers, and those two under ORIGINAL (what the glass
 *      itself costs).
 *
 *   node scripts/drive-new-defaults.cjs [--only fresh,old,two,fit,phone,frames] [--frames]
 *       starts its own mock dev server (every data source mock, sign-in mock, Supabase address empty) and stops it after,
 *       so heavy-step can send it to a worker
 *   node scripts/drive-new-defaults.cjs --base http://localhost:<port> ...   a mock dev server already up
 */
const { chromium } = require('playwright-core');
const { spawn, spawnSync } = require('node:child_process');
const { mkdirSync, writeFileSync } = require('node:fs');
const { join, resolve } = require('node:path');
const { findChrome } = require('./browser.cjs');

const ROOT = resolve(__dirname, '..');
const PORT = 3352;
const args = process.argv.slice(2);
const opt = (name, fallback) => (args.includes(name) ? args[args.indexOf(name) + 1] : fallback);
const OWN_SERVER = !args.includes('--base');
const BASE = opt('--base', `http://localhost:${PORT}`);

/** Every data-source switch the app reads, set to mock, with the Supabase address and key empty (Next keeps an empty name). */
function mockEnv() {
  const env = { ...process.env, NEXT_PUBLIC_SUPABASE_URL: '', NEXT_PUBLIC_SUPABASE_ANON_KEY: '', NEXT_PUBLIC_AUTH_BACKEND: 'mock' };
  // The app's switches on 2026-12-02 (a new one left out falls back to mock anyway with no Supabase address).
  const switches = 'AQUARIUM BEATBOX BOOKS COMIC COMMS DOCS FORUM GAMES HISTORY LEAGUEBOT LETTERS LORE MEDIA MUSIC NOTIFICATIONS PROFILE_CHARACTER PROFILE RECOMMENDATIONS SEEING WATCH WEB WINDOWS';
  for (const name of switches.split(' ')) env[`NEXT_PUBLIC_${name}_DATA_SOURCE`] = 'mock';
  return env;
}

/** Its own `next dev` on PORT, ready once /forum answers (the first compile is slow). */
async function startServer() {
  const server = spawn(process.execPath, [join(ROOT, 'node_modules/next/dist/bin/next'), 'dev', '-p', String(PORT)], { cwd: ROOT, env: mockEnv(), stdio: 'ignore', windowsHide: true });
  for (let attempt = 0; attempt < 120; attempt += 1) {
    try {
      if ((await fetch(`${BASE}/forum`)).ok) return server;
    } catch {
      /* not up yet */
    }
    await new Promise((done) => setTimeout(done, 2000));
  }
  stopServer(server);
  throw new Error(`its own dev server never answered on ${BASE}`);
}

function stopServer(server) {
  if (server === null || server.pid === undefined) return;
  if (process.platform === 'win32') spawnSync('taskkill', ['/PID', String(server.pid), '/T', '/F'], { stdio: 'ignore' });
  else server.kill();
}
const OUT = opt('--out', join('Temp', 'browse', 'new-defaults'));
const ONLY = opt('--only', null);
const want = (name) => ONLY === null || ONLY.split(',').includes(name);
const FRAMES = args.includes('--frames') || (ONLY !== null && want('frames'));
mkdirSync(OUT, { recursive: true });
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
let passed = 0;
let failed = 0;
let live = 0;
const check = (ok, what, detail = '') => {
  if (ok) passed += 1;
  else failed += 1;
  console.log(`  ${ok ? 'ok  ' : 'FAIL'} ${what}${detail ? ` :: ${detail}` : ''}`);
};

const LOOK = { theme: 'observatory', constitution: 'original', backdrop: 'cyclical' };
const KEYS = { theme: 'debaser.site.theme.v3', constitution: 'debaser.site.constitution.v2', backdrop: 'debaser.site.backdrop.v3' };
const OLD = { 'debaser.site.theme.v2': 'sherbet-pink', 'debaser.site.constitution.v1': 'bevel', 'debaser.site.backdrop.v2': 'tile' };
const ME = { id: 'look-me', name: 'LOOKREADER' };
const ROW_KEY = 'debaser.user-settings.mock.v1';
const AQUARIUM_KEY = 'debaser.aquarium.mock.v1';
// Luke's POP settings (the coordinator's card, R1201-34): seeded into STARFIELDPLUS's own browser key for the third look.
const POP = { drift: 76, spin: -40, time: 1, systems: 320, planets: 7, moons: true, orbits: 35, stars: 360, twinkle: 100, glow: 100, size: 5, cell: 2, colours: 'rainbow', dust: 0, nebulae: 0 };

/** Runs in the page before its own scripts, once per context (a reload keeps what the page changed). */
function seed({ me, signedIn, browser, rows, preferences }) {
  if (window.localStorage.getItem('look-seeded') !== null) return;
  window.localStorage.setItem('look-seeded', '1');
  const now = Date.now();
  const at = (minutes) => new Date(now - minutes * 60000).toISOString();
  window.localStorage.setItem('debaser.lost-account.never.v1', '1');
  window.localStorage.setItem('debaser.tour.v2', 'skipped');
  const today = new Date();
  const pad = (n) => String(n).padStart(2, '0');
  window.localStorage.setItem('debaser.desk.opened-day.v1', `${today.getFullYear()}-${pad(today.getMonth() + 1)}-${pad(today.getDate())}`);
  const user = { id: me.id, email: `${me.id}@debaser.site`, displayName: me.name, createdAt: at(1000), salt: '', secretHash: '', hidden: true };
  window.localStorage.setItem('debaser.auth.mock.v1', JSON.stringify({ users: [user], sessionUserId: signedIn ? me.id : null, bannedIds: [] }));
  window.localStorage.setItem('debaser.profile.mock.v1', JSON.stringify({ version: 1, profiles: { [me.id]: { userId: me.id, displayName: me.name, bio: '', tags: [], comments: [], updatedAt: at(1), privacySeen: true } } }));
  if (preferences) {
    const w = window.innerWidth;
    const h = window.innerHeight;
    const ratio = w / h;
    const bucket = ratio < 1.45 ? 'tall' : ratio < 1.95 ? 'standard' : 'wide';
    const rect = { x: w - 392, y: 60, w: 384, h: 620 };
    const layouts = { [bucket]: { screen: { w, h }, windows: { preferences: { rect, group: null, open: true, restore: null } }, order: ['preferences'] } };
    // A visitor's windows, and a signed-in person's (the mock keeps one entry per account).
    window.localStorage.setItem('debaser.windows.guest.v1', JSON.stringify(layouts));
    window.localStorage.setItem('debaser.windows.mock.v1', JSON.stringify({ [me.id]: layouts }));
  }
  for (const [key, value] of Object.entries(browser ?? {})) window.localStorage.setItem(key, value);
  for (const [key, value] of Object.entries(rows ?? {})) window.localStorage.setItem(key, value);
}

async function newContext(browser, options = {}, viewport = { width: 1366, height: 768 }, blockScripts = false) {
  const context = await browser.newContext({ viewport });
  await context.route(/supabase\.(co|in)\/|debaser-site\.vercel\.app|api\.debaser\.site/, (route) => {
    live += 1;
    return route.abort();
  });
  if (blockScripts) await context.route(/\.js(\?|$)/, (route) => route.abort());
  await context.addInitScript(seed, { me: ME, signedIn: false, browser: {}, rows: {}, preferences: false, ...options });
  const page = await context.newPage();
  page.on('pageerror', (error) => console.log(`  ..  page error: ${error.message.slice(0, 160)}`));
  return { context, page };
}

async function ready(page) {
  await page.locator('[data-backdrop-key]').first().waitFor({ state: 'attached', timeout: 180000 });
  await sleep(2500);
}
const look = (page) => page.evaluate(() => ({ theme: document.documentElement.dataset.theme, constitution: document.documentElement.dataset.constitution, backdrop: document.documentElement.dataset.backdrop }));
const same = (got, want) => got.theme === want.theme && got.constitution === want.constitution && got.backdrop === want.backdrop;
const storage = (page, keys) => page.evaluate((list) => Object.fromEntries(list.map((key) => [key, window.localStorage.getItem(key)])), keys);
const PREFS = '[data-dock-window="preferences"]';

/**
 * PREFERENCES, opened by the window layout the seed saved (open: true). Waited for, never pressed: a press on its toggle while
 * the saved layout is still being put back would shut it again.
 */
async function openPreferences(page) {
  try {
    await page.locator(PREFS).waitFor({ timeout: 30000 });
  } catch (error) {
    await page.screenshot({ path: join(OUT, 'preferences-not-open.png') });
    throw new Error(`PREFERENCES did not open from its saved layout (picture: preferences-not-open.png): ${error.message.split('\n')[0]}`);
  }
  await sleep(600);
}

/** Picks SHERBET (its first option), BEVEL and TILE in PREFERENCES, as a reader would. */
async function choose(page) {
  await openPreferences(page);
  await page.locator(`${PREFS} [data-constitution-choice] button`, { hasText: 'BEVEL' }).first().click();
  await page.locator(`${PREFS} [data-theme-section] button`, { hasText: 'SHERBET' }).first().click();
  await page.locator(`${PREFS} [data-backdrop-option="tile"]`).click();
  await sleep(2500);
}

async function fresh(browser) {
  console.log('1. FRESH: NOTHING STORED');
  const { context, page } = await newContext(browser);
  await page.goto(`${BASE}/forum`, { waitUntil: 'domcontentloaded' });
  await ready(page);
  const got = await look(page);
  check(same(got, LOOK), 'a new browser opens in OBSERVATORY, ORIGINAL and CYCLICAL OMEGA', JSON.stringify(got));
  const stored = await storage(page, Object.values(KEYS));
  check(Object.values(stored).every((value) => value === null), 'and stores nothing for it: the look is the default, not a write', JSON.stringify(stored));
  await page.screenshot({ path: join(OUT, 'fresh-1366.png') });
  await context.close();

  // First paint: every script file refused, so only the inline boot scripts in <head> run.
  const blocked = await newContext(browser, {}, { width: 1366, height: 768 }, true);
  await blocked.page.goto(`${BASE}/forum`, { waitUntil: 'domcontentloaded', timeout: 180000 });
  await sleep(800);
  const first = await look(blocked.page);
  check(first.theme === LOOK.theme && first.constitution === LOOK.constitution, 'before any script file runs, the page already wears OBSERVATORY and ORIGINAL', JSON.stringify(first));
  check(first.backdrop === LOOK.backdrop, 'and names CYCLICAL OMEGA as the background', String(first.backdrop));
  const ground = await blocked.page.evaluate(() => getComputedStyle(document.body).backgroundColor);
  console.log(`  ..  first-paint ground: ${ground}`);
  await blocked.page.screenshot({ path: join(OUT, 'first-paint-1366.png') });
  await blocked.context.close();
}

async function oldKeys(browser) {
  console.log('2. OLD CHOICES: RESET ONCE, THEN KEPT');
  const { context, page } = await newContext(browser, { browser: OLD, preferences: true });
  await page.goto(`${BASE}/forum`, { waitUntil: 'domcontentloaded' });
  await ready(page);
  check(same(await look(page), LOOK), 'a browser with old choices (SHERBET PINK, BEVEL, TILE) lands on the look', JSON.stringify(await look(page)));
  const old = await storage(page, Object.keys(OLD));
  check(JSON.stringify(old) === JSON.stringify(OLD), 'its old choices lie where they were, unread and unrewritten', JSON.stringify(old));
  await choose(page);
  const picked = await look(page);
  check(picked.theme.startsWith('sherbet') && picked.constitution === 'bevel' && picked.backdrop === 'tile', 'choosing again in PREFERENCES puts the new choice on', JSON.stringify(picked));
  await page.reload({ waitUntil: 'domcontentloaded' });
  await ready(page);
  check(same(await look(page), picked), 'and it stays through a reload: the reset happens once', JSON.stringify(await look(page)));
  await context.close();
}

async function twoBrowsers(browser) {
  console.log('3. TWO BROWSERS, ONE ACCOUNT');
  const first = await newContext(browser, { signedIn: true, preferences: true });
  await first.page.goto(`${BASE}/forum`, { waitUntil: 'domcontentloaded' });
  await ready(first.page);
  check(same(await look(first.page), LOOK), 'signed in with nothing saved: the look');
  await choose(first.page);
  const picked = await look(first.page);
  const rows = await storage(first.page, [ROW_KEY, AQUARIUM_KEY]);
  const keys = JSON.parse(rows[ROW_KEY] ?? '{}')[ME.id]?.settings?.keys ?? {};
  const sea = JSON.parse(rows[AQUARIUM_KEY] ?? '{}')[ME.id] ?? {};
  check(keys.theme3 === picked.theme && keys.constitution2 === 'bevel' && keys.backdrop3 === 'tile', 'the account carries the choices under the new names', JSON.stringify(keys).slice(0, 160));
  check(keys.theme === undefined && keys.constitution === undefined && keys.backdrop === undefined, 'and not under the old ones');
  check(sea.v === 2 && sea.backdrop === 'tile', "the backgrounds' row is written new (v 2), TILE on", JSON.stringify({ v: sea.v, backdrop: sea.backdrop }));
  await first.context.close();

  const second = await newContext(browser, { signedIn: true, rows });
  await second.page.goto(`${BASE}/forum`, { waitUntil: 'domcontentloaded' });
  await ready(second.page);
  await sleep(2000);
  check(same(await look(second.page), picked), 'a second browser signed in to the account takes the same look', JSON.stringify(await look(second.page)));
  await second.context.close();

  // An account saved before the reset: its choices under the old names and an old backgrounds row with POP-like numbers.
  const before = JSON.parse(rows[ROW_KEY]);
  before[ME.id].settings.keys = { theme: 'sherbet-pink', constitution: 'bevel', backdrop: 'tile' };
  const oldSea = { [ME.id]: { backdrop: 'tile', scenes: { starfieldplus: { drift: 76, systems: 320 } } } };
  const third = await newContext(browser, { signedIn: true, rows: { [ROW_KEY]: JSON.stringify(before), [AQUARIUM_KEY]: JSON.stringify(oldSea) } });
  await third.page.goto(`${BASE}/forum`, { waitUntil: 'domcontentloaded' });
  await ready(third.page);
  await sleep(2000);
  check(same(await look(third.page), LOOK), 'an account saved before the reset shows the starting look once', JSON.stringify(await look(third.page)));
  const after = JSON.parse((await storage(third.page, [AQUARIUM_KEY]))[AQUARIUM_KEY] ?? '{}')[ME.id] ?? {};
  check(after.scenes?.starfieldplus?.drift === 76 && after.scenes?.starfieldplus?.systems === 320, 'and its STARFIELDPLUS numbers are kept', JSON.stringify(after.scenes?.starfieldplus ?? null));
  await third.context.close();
}

/** Tab through PREFERENCES: each control whole inside the scrolling body as it is reached, every control reached. */
async function fit(browser) {
  console.log('4. PREFERENCES AT 1366 x 768 IN THE LOOK');
  const { context, page } = await newContext(browser, { preferences: true });
  await page.goto(`${BASE}/forum`, { waitUntil: 'domcontentloaded' });
  await ready(page);
  await openPreferences(page);
  check((await look(page)).theme === LOOK.theme, 'in OBSERVATORY, its family rows open');
  const m = await page.evaluate((sel) => {
    const win = document.querySelector(sel);
    const body = win.querySelector('.overflow-y-auto');
    const reach = Number.parseFloat(document.documentElement.style.getPropertyValue('--music-top'));
    const r = win.getBoundingClientRect();
    return { top: r.top, bottom: r.bottom, left: r.left, right: r.right, musicTop: innerHeight - (Number.isFinite(reach) ? reach : 0), scrollH: body.scrollHeight, clientH: body.clientHeight, scrollW: body.scrollWidth, clientW: body.clientWidth };
  }, PREFS);
  check(m.top >= 0 && m.bottom <= m.musicTop + 1 && m.left >= 0 && m.right <= 1366, 'the window fits the screen, above the music bar', `${Math.round(m.top)} to ${Math.round(m.bottom)}, bar at ${Math.round(m.musicTop)}`);
  check(m.scrollW <= m.clientW + 1, 'nothing runs past its side', `${m.scrollW} in ${m.clientW}`);
  console.log(`  ..  content ${m.scrollH}px in ${m.clientH}px: ${m.scrollH > m.clientH + 1 ? 'scrolls inside' : 'nothing scrolls'}`);
  const tabbable = 'button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), a[href], [tabindex]:not([tabindex="-1"])';
  const all = await page.evaluate(([sel, q]) => {
    const body = document.querySelector(sel).querySelector('.overflow-y-auto');
    const list = [...body.querySelectorAll(q)].filter((el) => el.offsetParent !== null && el.getAttribute('tabindex') !== '-1');
    list.forEach((el, i) => el.setAttribute('data-reach', String(i)));
    list[0]?.focus();
    return list.length;
  }, [PREFS, tabbable]);
  const seen = new Set();
  const cut = [];
  for (let step = 0; step < all + 5; step += 1) {
    const now = await page.evaluate((sel) => {
      const el = document.activeElement;
      const body = document.querySelector(sel).querySelector('.overflow-y-auto');
      if (el === null || !body.contains(el)) return null;
      const r = el.getBoundingClientRect();
      const b = body.getBoundingClientRect();
      return { at: el.getAttribute('data-reach'), name: (el.getAttribute('aria-label') ?? el.textContent ?? '').trim().slice(0, 40), whole: r.top >= b.top - 1 && r.bottom <= b.bottom + 1 && r.right <= b.right + 1 };
    }, PREFS);
    if (now === null) break;
    if (now.at !== null) {
      seen.add(now.at);
      if (!now.whole) cut.push(now.name);
    }
    await page.keyboard.press('Tab');
  }
  check(cut.length === 0, 'every control Tab reaches is shown whole as it is reached', cut.join(' | '));
  check(seen.size === all && all > 20, `Tab reaches all ${all} controls`, `${seen.size} reached`);
  const lastWhole = await page.evaluate((sel) => {
    const body = document.querySelector(sel).querySelector('.overflow-y-auto');
    body.scrollTop = body.scrollHeight;
    const sections = [...body.querySelectorAll('section')].filter((s) => s.offsetParent !== null);
    return sections[sections.length - 1].getBoundingClientRect().bottom <= body.getBoundingClientRect().bottom + 1;
  }, PREFS);
  check(lastWhole, 'scrolled to its foot, the last section (WINDOWS) ends inside it');
  await page.evaluate((sel) => { document.querySelector(sel).querySelector('.overflow-y-auto').scrollTop = 0; }, PREFS);
  await page.screenshot({ path: join(OUT, 'preferences-1366x768-crumb.png') });
  await context.close();
}

async function phone(browser) {
  console.log('5. 390 WIDE');
  const { context, page } = await newContext(browser, {}, { width: 390, height: 844 });
  // A computer's user agent on /m is sent to the desktop page since R1205-28: ask as PHONE VIEW saved.
  await context.addCookies([{ name: 'debaser-layout', value: 'phone-always', url: BASE }]);
  await page.goto(`${BASE}/m`, { waitUntil: 'domcontentloaded' });
  await sleep(6000);
  const got = await page.evaluate(() => ({ theme: document.documentElement.dataset.theme, constitution: document.documentElement.dataset.constitution, wide: document.documentElement.scrollWidth, inner: innerWidth }));
  check(got.theme === LOOK.theme, '/m opens in OBSERVATORY', String(got.theme));
  console.log(`  ..  /m wears CONSTITUTION ${got.constitution}`);
  check(got.wide <= got.inner, 'and nothing scrolls sideways', `${got.wide} in ${got.inner}`);
  await page.screenshot({ path: join(OUT, 'phone-390.png') });
  await context.close();
}

/** Frames a second and the main thread's busy share over a few seconds (the STARFIELDPLUS drive's own measure). */
async function cost(page, seconds = 6) {
  const cdp = await page.context().newCDPSession(page);
  await cdp.send('Performance.enable');
  const metric = async () => Object.fromEntries((await cdp.send('Performance.getMetrics')).metrics.map((m) => [m.name, m.value]));
  const before = await metric();
  const frames = await page.evaluate(
    (ms) =>
      new Promise((resolve) => {
        const gaps = [];
        let last = performance.now();
        const end = last + ms;
        const tick = (now) => {
          gaps.push(now - last);
          last = now;
          if (now < end) requestAnimationFrame(tick);
          else resolve(gaps);
        };
        requestAnimationFrame(tick);
      }),
    seconds * 1000,
  );
  const after = await metric();
  const busy = ((after.TaskDuration - before.TaskDuration) / (after.Timestamp - before.Timestamp)) * 100;
  frames.sort((a, b) => a - b);
  const mean = frames.reduce((s, g) => s + g, 0) / frames.length;
  await cdp.detach();
  return { fps: 1000 / mean, p95: frames[Math.floor(frames.length * 0.95)], busy };
}

async function frames(browser) {
  console.log('6. FRAMES');
  const looks = [
    ['today (NIGROSINE, ORIGINAL, FLUID)', { [KEYS.theme]: 'dark', [KEYS.constitution]: 'original', [KEYS.backdrop]: 'fluid' }],
    ['new look, STARFIELDPLUS as it comes', {}],
    ['new look, STARFIELDPLUS with POP', { 'debaser.site.backdrop.starfieldplus.v1': JSON.stringify(POP) }],
    // The same two under ORIGINAL, so what the glass itself costs is read apart from what STARFIELDPLUS and POP cost.
    ['as it comes, but ORIGINAL', { [KEYS.constitution]: 'original' }],
    ['with POP, but ORIGINAL', { [KEYS.constitution]: 'original', 'debaser.site.backdrop.starfieldplus.v1': JSON.stringify(POP) }],
  ];
  const rows = [];
  for (const viewport of [{ width: 1366, height: 768 }, { width: 1920, height: 1080 }]) {
    for (const [name, seeded] of looks) {
      const { context, page } = await newContext(browser, { browser: seeded, preferences: true }, viewport);
      await page.goto(`${BASE}/forum`, { waitUntil: 'domcontentloaded' });
      await ready(page);
      await sleep(4000);
      const worn = await look(page);
      const c = await cost(page);
      const row = { screen: `${viewport.width}x${viewport.height}`, look: name, worn: `${worn.theme}/${worn.constitution}/${worn.backdrop}`, fps: Number(c.fps.toFixed(1)), p95: Number(c.p95.toFixed(1)), busy: Number(c.busy.toFixed(0)) };
      rows.push(row);
      console.log(`  ..  ${row.screen}  ${name.padEnd(38)} ${String(row.fps).padStart(5)} fps  p95 ${String(row.p95).padStart(5)} ms  main thread busy ${String(row.busy).padStart(3)}%   (${row.worn})`);
      await context.close();
    }
  }
  writeFileSync(join(OUT, 'frames.json'), JSON.stringify(rows, null, 2));
}

(async () => {
  const server = OWN_SERVER ? await startServer() : null;
  const browser = await chromium.launch({ executablePath: findChrome(), headless: true, args: ['--no-first-run'] });
  try {
    if (want('fresh')) await fresh(browser);
    if (want('old')) await oldKeys(browser);
    if (want('two')) await twoBrowsers(browser);
    if (want('fit')) await fit(browser);
    if (want('phone')) await phone(browser);
    if (FRAMES) await frames(browser);
  } finally {
    await browser.close();
    stopServer(server);
  }
  check(live === 0, 'nothing reached a live host', `${live} asked`);
  console.log(`DRIVE NEW DEFAULTS: ${passed} passed, ${failed} failed`);
  process.exit(failed === 0 ? 0 : 1);
})().catch((error) => {
  console.error(`DRIVE NEW DEFAULTS FAILED: ${error.message}`);
  process.exit(1);
});
