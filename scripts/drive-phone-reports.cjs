/*
 * REPORT and REPORTS on the phone (SPEC-android-app.md, step 8d; android-step8-plan.md), against a LOCAL mock dev server only:
 *   node scripts/drive-phone-reports.cjs --serve [--port 3376] [--also scripts/drive-moderation.cjs]
 *   node scripts/drive-phone-reports.cjs --base http://localhost:3376
 * `--also`: after its own steps, runs those desktop drives against the same mock server (each with `--base <it>`), so the
 * desktop's moderation drive is proved green on the same code. Never point it at the live site: every request to another
 * host is stopped.
 *
 * Seeded in this browser (the desktop moderation drive's own seed): DRIVE B and DRIVE C, and B's post on the board. The mock
 * house account is the mock store's moderator. Steps:
 *   1. As C, [ REPORT ] on B's post opens the phone's sheet with the report form: B's name, the post's words, the reasons;
 *      wholly on the screen at 390 and 360, its keys 44 px.
 *   2. A reason, a line and SEND REPORT: REPORT SENT, the report stored about B; [ CLOSE ] shuts the sheet, the reader is
 *      still on the post and no dead step is left in the history.
 *   3. C is not a moderator: /m/reports says it is for moderators and lists nothing.
 *   4. As the house account, a link to REPORTS (`/forum?reports=1`, where the bell's report alert leads) opens /m/reports
 *      without loading a page; OPEN lists B's report with its reason.
 *   5. A reason typed and DISMISS: OPEN says NOTHING WAITING, DONE lists the report, LOG has the dismissal.
 *   6. No sideways scroll (390/360) on /m/reports, its keys 44 px, no desktop window on /m, no page errors.
 * Proved red by hand (docs/phone.md): with the bridge's old sheet (words only) steps 1 and 2 fail; with the `?reports=`
 * rule out of phone-href.ts step 4 fails.
 */
const { chromium } = require('playwright-core');
const { spawn, spawnSync, execSync } = require('node:child_process');
const { mkdirSync } = require('node:fs');
const { join } = require('node:path');
const { findChrome } = require('./browser.cjs');

const args = process.argv.slice(2);
const opt = (name, fallback) => (args.includes(name) ? args[args.indexOf(name) + 1] : fallback);
const PORT = opt('--port', '3376');
const BASE = opt('--base', `http://localhost:${PORT}`).replace(/\/$/, '');
const SERVE = args.includes('--serve');
const ALSO = opt('--also', '').split(',').filter(Boolean);
if (!/^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(BASE)) {
  console.error('drive-phone-reports: local dev servers only');
  process.exit(2);
}
const SHOTS = join('Temp', 'drive-phone-reports');
mkdirSync(SHOTS, { recursive: true });
const PHONE_UA = 'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36';
const HOUSE = 'debaser-site';
const B = 'drive-b';
const C = 'drive-c';
const POST = 'drive-thread-1';
const POST_TITLE = 'MODERATION DRIVE POST';

const results = [];
const ok = (name, pass, detail = '') => {
  results.push({ name, pass });
  console.log(`${pass ? 'PASS' : 'FAIL'}  ${name}${detail ? '  -- ' + detail : ''}`);
};
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const now = new Date().toISOString();
const person = (id, name) => ({ id, email: `${id}@example.test`, displayName: name, createdAt: now, salt: 'drive', secretHash: 'drive' });
const SEED = {
  'debaser.auth.mock.v1': { users: [person(B, 'DRIVE B'), person(C, 'DRIVE C')], sessionUserId: C, bannedIds: [] },
  'debaser.forum.ugc.v2': {
    version: 2,
    threads: [{ id: POST, title: POST_TITLE, body: 'a post for the phone moderation drive', author: { id: B, displayName: 'DRIVE B' }, createdAt: now, anchor: { kind: 'board', id: 'board-general', label: 'GENERAL BOARD' }, tags: [], comments: [], origin: 'user' }],
    pins: [],
  },
  'debaser.tour.v2': 'skipped',
  'debaser.lost-account.never.v1': '1',
  // The phone's PRIVACY first look covers the screen after a first sign-in; each account here has seen it (as drive-phone-forum).
  'debaser.profile.mock.v1': {
    version: 1,
    profiles: Object.fromEntries(
      [[B, 'DRIVE B'], [C, 'DRIVE C'], [HOUSE, 'DEBASER']].map(([userId, displayName]) => [userId, { userId, displayName, bio: '', tags: [], comments: [], updatedAt: now, privacySeen: true }]),
    ),
  },
};

async function as(page, who) {
  await page.evaluate(([key, id]) => {
    const state = JSON.parse(window.localStorage.getItem(key) ?? '{}');
    state.sessionUserId = id;
    window.localStorage.setItem(key, JSON.stringify(state));
  }, ['debaser.auth.mock.v1', who]);
}
const noSideways = (page) => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1);
const desktopWindow = (page) => page.evaluate(() => [...document.querySelectorAll('[data-dock-window]')].filter((node) => node.getClientRects().length > 0).map((node) => node.getAttribute('data-dock-window')));
const shortKeys = (page, scope) =>
  page.evaluate((selector) => {
    const root = document.querySelector(selector);
    if (root === null) return ['(none)'];
    return [...root.querySelectorAll('a[href], button, input, textarea')]
      .filter((node) => node.getClientRects().length > 0)
      .filter((node) => node.getBoundingClientRect().height < 43.5)
      .map((node) => `${(node.textContent || node.getAttribute('placeholder') || node.getAttribute('aria-label') || node.tagName).trim().slice(0, 24)}=${Math.round(node.getBoundingClientRect().height)}`);
  }, scope);
const onScreen = (page, selector) =>
  page.evaluate((sel) => {
    const node = document.querySelector(sel);
    if (node === null) return false;
    const r = node.getBoundingClientRect();
    return r.left >= 0 && r.right <= window.innerWidth + 1;
  }, selector);
const pathOf = (page) => {
  const url = new URL(page.url());
  return url.pathname + url.search + url.hash;
};
const mark = (page) => page.evaluate(() => { window.__driveMark = 'kept'; });
const marked = (page) => page.evaluate(() => window.__driveMark === 'kept').catch(() => false);
const stored = (page) => page.evaluate(() => JSON.parse(window.localStorage.getItem('debaser.moderation.mock.v1') ?? '{}'));
const words = (page, selector) => page.locator(selector).first().textContent({ timeout: 15000 }).then((text) => (text ?? '').replace(/\s+/g, ' ').trim(), () => '');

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
        for (const warm of [`/m/thread/${POST}`, '/m/reports', '/forum', `/profile/${B}`]) await fetch(`${BASE}${warm}`, warm.startsWith('/m') ? { headers: { cookie: 'debaser-layout=phone-always' } } : undefined).catch(() => null);
        return true;
      }
    } catch {
      // not up yet
    }
    await sleep(2000);
  }
  return false;
}

async function phoneSteps(browser) {
  const outside = (url) => /^https?:$/.test(url.protocol) && !/^(localhost|127\.0\.0\.1)$/.test(url.hostname);
  const phone = await browser.newContext({ storageState: require('./browser.cjs').olderPhone(BASE), viewport: { width: 390, height: 800 }, userAgent: PHONE_UA, isMobile: true, hasTouch: true });
  await phone.route(outside, (route) => route.abort());
  const page = await phone.newPage();
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message.split('\n')[0]));
  await page.goto(`${BASE}/m`, { waitUntil: 'domcontentloaded' });
  await page.evaluate((seed) => {
    window.localStorage.clear();
    for (const [key, value] of Object.entries(seed)) window.localStorage.setItem(key, typeof value === 'string' ? value : JSON.stringify(value));
  }, SEED);

  /* 1. The report form in the sheet. */
  let form = false;
  let fits = false;
  let sheetShort = ['(not reached)'];
  try {
    await page.goto(`${BASE}/m/thread/${POST}`, { waitUntil: 'domcontentloaded' });
    await page.locator('[data-phone-thread] button', { hasText: '[ REPORT ]' }).first().click({ timeout: 30000 });
    await page.locator('.phone-sheet [role="radiogroup"][aria-label="Reason"]').waitFor({ timeout: 10000 });
    const said = await words(page, '.phone-sheet');
    form = said.includes('DRIVE B') && (await page.locator('.phone-sheet [role="radio"]').count()) >= 2 && (await page.locator('.phone-sheet').getByRole('button', { name: 'SEND REPORT' }).isVisible());
    const fit390 = await onScreen(page, '.phone-sheet');
    await page.setViewportSize({ width: 360, height: 800 });
    const fit360 = await onScreen(page, '.phone-sheet');
    sheetShort = await shortKeys(page, '.phone-sheet');
    await page.setViewportSize({ width: 390, height: 800 });
    fits = fit390 && fit360;
    await page.screenshot({ path: join(SHOTS, 'report-sheet-390.png') });
  } catch (error) {
    console.log(`      form: ${error.message.split('\n')[0]}`);
  }
  ok('1 as C, [ REPORT ] on the post opens the sheet with the report form, on the screen at 390/360, keys 44 px', form && fits && sheetShort.length === 0, `form=${form} fits=${fits} short=${JSON.stringify(sheetShort)}`);

  /* 2. Send it, close. */
  let sent = false;
  let kept = false;
  let closed = false;
  try {
    await page.locator('.phone-sheet').getByRole('radio', { name: /SPAM/ }).click();
    await page.locator('.phone-sheet textarea').fill('drive: the same thing everywhere');
    await page.locator('.phone-sheet').getByRole('button', { name: 'SEND REPORT' }).click();
    sent = await page.locator('.phone-sheet').getByText('REPORT SENT.').waitFor({ timeout: 10000 }).then(() => true, () => false);
    const state = await stored(page);
    kept = state.reports?.length === 1 && state.reports[0].accountId === B;
    await page.locator('.phone-sheet').getByRole('button', { name: '[ CLOSE ]' }).click();
    await page.locator('.phone-sheet').waitFor({ state: 'detached', timeout: 10000 });
    await sleep(400);
    const still = new URL(page.url()).pathname === `/m/thread/${POST}`;
    const dead = await page.evaluate(() => window.history.state?.phoneSheet === true);
    closed = still && !dead;
  } catch (error) {
    console.log(`      send: ${error.message.split('\n')[0]}`);
  }
  ok('2 SEND REPORT says REPORT SENT and stores the report about B; [ CLOSE ] shuts the sheet, still on the post, no dead back step', sent && kept && closed, `sent=${sent} stored=${kept} closed=${closed} at ${pathOf(page)}`);

  /* 3. Not a moderator. */
  await page.goto(`${BASE}/m/reports`, { waitUntil: 'domcontentloaded' });
  const refused = await page.locator('.phone-reports').getByText('REPORTS IS FOR MODERATORS.').waitFor({ timeout: 20000 }).then(() => true, () => false);
  const noList = (await page.locator('.phone-reports [role="tablist"]').count()) === 0;
  ok('3 C is not a moderator: /m/reports says so and lists nothing', refused && noList, `said=${refused} no list=${noList}`);

  /* 4. The house account, by the alert's address. */
  let reached = false;
  let listed = false;
  try {
    await as(page, HOUSE);
    await page.goto(`${BASE}/m/thread/${POST}`, { waitUntil: 'domcontentloaded' });
    await page.locator('[data-phone-links]').first().waitFor({ timeout: 30000 });
    await mark(page);
    await page.evaluate(() => {
      const link = document.createElement('a');
      link.href = '/forum?reports=1';
      link.textContent = 'REPORTS';
      link.id = 'drive-reports-link';
      document.querySelector('[data-phone-links]').prepend(link);
    });
    await page.locator('#drive-reports-link').click();
    reached = (await page.waitForURL((url) => url.pathname === '/m/reports', { timeout: 20000 }).then(() => true, () => false)) && (await marked(page));
    await page.locator('.phone-reports [role="tablist"]').waitFor({ timeout: 20000 });
    const open = await words(page, '.phone-reports ul');
    listed = open.includes('DRIVE B') && /SPAM/.test(open);
    await page.screenshot({ path: join(SHOTS, 'reports-390.png') });
  } catch (error) {
    console.log(`      reports: ${error.message.split('\n')[0]}`);
  }
  ok('4 as the house account, the alert\'s address opens /m/reports without loading a page; OPEN lists B\'s report', reached && listed, `reached=${reached} listed=${listed} at ${pathOf(page)}`);

  /* 6's numbers, with the report showing. */
  const wide390 = await noSideways(page);
  await page.setViewportSize({ width: 360, height: 800 });
  const wide360 = await noSideways(page);
  const short = await shortKeys(page, '.phone-body');
  await page.setViewportSize({ width: 390, height: 800 });
  const windowsHere = await desktopWindow(page);

  /* 5. DISMISS. */
  let emptied = false;
  let done = false;
  let logged = false;
  try {
    const reason = page.locator('.phone-reports ul textarea, .phone-reports ul input[type="text"]').first();
    if (await reason.count()) await reason.fill('drive: nothing to do');
    await page.locator('.phone-reports').getByRole('button', { name: '[ DISMISS ]' }).click({ timeout: 10000 });
    emptied = await page.locator('.phone-reports').getByText('NOTHING WAITING.').waitFor({ timeout: 10000 }).then(() => true, () => false);
    await page.locator('.phone-reports [role="tab"]', { hasText: 'DONE' }).click();
    done = await page.locator('.phone-reports ul').getByText('DRIVE B').first().waitFor({ timeout: 10000 }).then(() => true, () => false);
    await page.locator('.phone-reports [role="tab"]', { hasText: 'LOG' }).click();
    logged = (await page.locator('.phone-reports ul li').count()) >= 1;
  } catch (error) {
    console.log(`      dismiss: ${error.message.split('\n')[0]}`);
  }
  ok('5 DISMISS: OPEN says NOTHING WAITING, DONE lists the report, LOG has the dismissal', emptied && done && logged, `emptied=${emptied} done=${done} logged=${logged}`);

  ok(
    '6 no sideways scroll on /m/reports (390/360), keys 44 px, no desktop window on /m, no page errors',
    wide390 && wide360 && short.length === 0 && windowsHere.length === 0 && errors.length === 0,
    `wide ${wide390}/${wide360} short=${JSON.stringify(short)} windows=${JSON.stringify(windowsHere)} errors=${JSON.stringify(errors.slice(0, 3))}`,
  );
  await phone.close();
}

(async () => {
  const server = SERVE ? startServer() : null;
  if (!(await waitForServer())) {
    stopServer(server);
    console.error(`drive-phone-reports: no dev server at ${BASE}`);
    process.exit(2);
  }
  const alsoFailed = [];
  try {
    const browser = await chromium.launch({ executablePath: findChrome(), headless: true, args: ['--mute-audio'] });
    try {
      await phoneSteps(browser);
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
  console.log(`\ndrive-phone-reports: ${results.length - failed}/${results.length} passed${ALSO.length > 0 ? `; desktop drives: ${alsoFailed.length === 0 ? 'all green' : `FAILED ${alsoFailed.join(', ')}`}` : ''}`);
  process.exit(failed > 0 || alsoFailed.length > 0 ? 1 : 0);
})().catch((error) => {
  console.error(error);
  process.exit(1);
});
