/*
 * USERS and a profile on the phone (SPEC-android-app.md, step 9a; android-step9-plan.md), against a LOCAL mock dev server only:
 *   node scripts/drive-phone-people.cjs --serve [--port 3377] [--also scripts/drive-new-letter.cjs]
 *   node scripts/drive-phone-people.cjs --base http://localhost:3377
 * `--also`: after its own steps, runs those desktop drives against the same mock server (each with `--base <it>`), so the
 * desktop's own drives are proved green on the same code. Never point it at the live site: every request to another host
 * is stopped.
 *
 * Seeded in this browser: DRIVE B and DRIVE C (each has seen the phone's PRIVACY first look). Steps:
 *   1. The forward: a phone asking for /users and /profile/drive-b is sent (307) to /m/users and /m/profile/drive-b; a
 *      computer is not; a profile address with a window's word (`?music=1`) or a deeper one stays the desktop page.
 *   2. As C, /m/users lists DRIVE B and DRIVE C with [ MESSAGE ]; wholly on the screen, no sideways scroll at 390 and 360.
 *   3. A tap on DRIVE B's name opens /m/profile/drive-b without loading a page; it shows B's name and no [ EDIT PROFILE ].
 *   4. As the visitor C: comment, then the profile in general, opens the comment pop-up wholly on the screen at 390/360;
 *      a line and [ FILE COMMENT ] stores the comment on B's profile.
 *   5. As B, the owner: [ EDIT PROFILE ] is there; [ + NEW LETTER ] opens the NEW LETTER pop-up wholly on the screen at
 *      390/360; a name and MAKE LETTER opens the phone's letter screen (/m/letters/<id>) on that letter, no page load.
 *   6. As C, [ MESSAGE ] on DRIVE B's row on /m/users opens the phone's COMMS (/m/comms), not the desktop page.
 *   7. Keys 44 px on /m/users and on the profile, no desktop window on /m, no page errors.
 * Proved red by hand (docs/phone.md): with /users and the profile out of the forward (forward.ts and proxy.ts as before
 * 9a), steps 1, 3 and 4 fail (3/7; step 6 rides 8c's /comms forward). Step 7 failed on a USERS row's 20-28 px links,
 * then (with step 4's comment filed) on the comment wire's and comment line's 20 px links, before phone.css gave them a
 * thumb's height.
 */
const { chromium } = require('playwright-core');
const { spawn, spawnSync, execSync } = require('node:child_process');
const { mkdirSync } = require('node:fs');
const { join } = require('node:path');
const { findChrome } = require('./browser.cjs');

const args = process.argv.slice(2);
const opt = (name, fallback) => (args.includes(name) ? args[args.indexOf(name) + 1] : fallback);
const PORT = opt('--port', '3377');
const BASE = opt('--base', `http://localhost:${PORT}`).replace(/\/$/, '');
const SERVE = args.includes('--serve');
const ALSO = opt('--also', '').split(',').filter(Boolean);
if (!/^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(BASE)) {
  console.error('drive-phone-people: local dev servers only');
  process.exit(2);
}
const SHOTS = join('Temp', 'drive-phone-people');
mkdirSync(SHOTS, { recursive: true });
const PHONE_UA = 'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36';
const DESKTOP_UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36';
const HOUSE = 'debaser-site';
const B = 'drive-b';
const C = 'drive-c';
const COMMENT = 'drive: hello from a phone';
const LETTER = 'PHONE DRIVE LETTER';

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
    return [...root.querySelectorAll('a[href], button, input:not([type="hidden"]), textarea, select')]
      .filter((node) => node.getClientRects().length > 0)
      .filter((node) => node.getBoundingClientRect().height < 43.5)
      .map((node) => `${(node.textContent || node.getAttribute('placeholder') || node.getAttribute('aria-label') || node.tagName).trim().slice(0, 24)}=${Math.round(node.getBoundingClientRect().height)}`);
  }, scope);
const onScreen = (page, selector) =>
  page.evaluate((sel) => {
    const node = document.querySelector(sel);
    if (node === null) return false;
    const r = node.getBoundingClientRect();
    return r.width > 0 && r.left >= 0 && r.right <= window.innerWidth + 1;
  }, selector);
const pathOf = (page) => {
  const url = new URL(page.url());
  return url.pathname + url.search + url.hash;
};
const mark = (page) => page.evaluate(() => { window.__driveMark = 'kept'; });
const marked = (page) => page.evaluate(() => window.__driveMark === 'kept').catch(() => false);
const words = (page, selector) => page.locator(selector).first().textContent({ timeout: 15000 }).then((text) => (text ?? '').replace(/\s+/g, ' ').trim(), () => '');
/** Whether a pop-up (by its title) is wholly on the screen at 390 and at 360 wide. */
async function fitsBoth(page, selector) {
  const at390 = await onScreen(page, selector);
  await page.setViewportSize({ width: 360, height: 800 });
  await sleep(300);
  const at360 = await onScreen(page, selector);
  await page.setViewportSize({ width: 390, height: 800 });
  return at390 && at360;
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
        for (const warm of ['/m/users', `/m/profile/${B}`, '/m/comms', '/m/letters/x', '/users', `/profile/${B}`]) await fetch(`${BASE}${warm}`, warm.startsWith('/m') ? { headers: { cookie: 'debaser-layout=phone-always' } } : undefined).catch(() => null);
        return true;
      }
    } catch {
      // not up yet
    }
    await sleep(2000);
  }
  return false;
}

/** Where the server sends this address for this browser: the 307's target, or null when it answers the page itself. */
async function forwardOf(address, userAgent) {
  const response = await fetch(`${BASE}${address}`, { redirect: 'manual', headers: { 'user-agent': userAgent, ...(userAgent === PHONE_UA ? { cookie: 'debaser-layout=phone-always' } : {}) } });
  if (response.status !== 307) return null;
  return new URL(response.headers.get('location'), BASE).pathname + new URL(response.headers.get('location'), BASE).search;
}

async function phoneSteps(browser) {
  /* 1. The forward. */
  const asked = {
    users: await forwardOf('/users', PHONE_UA),
    profile: await forwardOf(`/profile/${B}`, PHONE_UA),
    computerUsers: await forwardOf('/users', DESKTOP_UA),
    computerProfile: await forwardOf(`/profile/${B}`, DESKTOP_UA),
    windowWord: await forwardOf(`/profile/${B}?music=1`, PHONE_UA),
    usersWord: await forwardOf('/users?arcade=1', PHONE_UA),
  };
  ok(
    '1 a phone asking for /users and /profile/drive-b is sent to /m/users and /m/profile/drive-b; a computer, a window\'s word and a deeper address are not',
    asked.users === '/m/users' && asked.profile === `/m/profile/${B}` && asked.computerUsers === null && asked.computerProfile === null && asked.windowWord === null && asked.usersWord === null,
    JSON.stringify(asked),
  );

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

  /* 2. The directory. */
  let listed = false;
  let wide = false;
  try {
    await page.goto(`${BASE}/m/users`, { waitUntil: 'domcontentloaded' });
    await page.locator('.phone-users ul').getByText('DRIVE B').first().waitFor({ timeout: 30000 });
    const said = await words(page, '.phone-users ul');
    listed = said.includes('DRIVE B') && said.includes('DRIVE C') && (await page.locator('.phone-users').getByRole('button', { name: /MESSAGE/ }).count()) >= 1;
    const w390 = await noSideways(page);
    await page.setViewportSize({ width: 360, height: 800 });
    const w360 = await noSideways(page);
    await page.setViewportSize({ width: 390, height: 800 });
    wide = w390 && w360 && (await onScreen(page, '.phone-users ul'));
    await page.screenshot({ path: join(SHOTS, 'users-390.png') });
  } catch (error) {
    console.log(`      users: ${error.message.split('\n')[0]}`);
  }
  ok('2 as C, /m/users lists DRIVE B and DRIVE C with [ MESSAGE ]; on the screen, no sideways scroll at 390/360', listed && wide, `listed=${listed} fits=${wide}`);
  const usersShort = await shortKeys(page, '.phone-users');

  /* 3. A name opens the phone's profile. */
  let reached = false;
  let visitor = false;
  try {
    await mark(page);
    await page.locator(`.phone-users a[href="/profile/${B}"]`).first().click({ timeout: 10000 });
    reached = (await page.waitForURL((url) => url.pathname === `/m/profile/${B}`, { timeout: 20000 }).then(() => true, () => false)) && (await marked(page));
    await page.locator('.phone-profile').getByText('DRIVE B').first().waitFor({ timeout: 20000 });
    visitor = (await page.locator('.phone-profile').getByRole('button', { name: '[ EDIT PROFILE ]' }).count()) === 0;
    await page.screenshot({ path: join(SHOTS, 'profile-visitor-390.png') });
  } catch (error) {
    console.log(`      profile: ${error.message.split('\n')[0]}`);
  }
  ok('3 a tap on DRIVE B\'s name opens /m/profile/drive-b without loading a page; B\'s name, no [ EDIT PROFILE ]', reached && visitor, `reached=${reached} visitor=${visitor} at ${pathOf(page)}`);

  /* 4. A comment from the visitor. */
  let fits = false;
  let filed = false;
  try {
    await page.locator('.phone-profile').getByRole('button', { name: 'comment', exact: true }).click({ timeout: 10000 });
    await page.locator('.phone-profile [role="menuitem"]').filter({ hasText: /general/i }).first().click({ timeout: 10000 });
    const pop = '[role="dialog"][data-popout-window]';
    await page.locator(pop).first().waitFor({ timeout: 10000 });
    fits = await fitsBoth(page, pop);
    await page.screenshot({ path: join(SHOTS, 'comment-390.png') });
    await page.locator(pop).locator('textarea').first().fill(COMMENT);
    await page.locator(pop).getByRole('button', { name: '[ FILE COMMENT ]' }).click();
    for (let i = 0; i < 20 && !filed; i += 1) {
      await sleep(300);
      filed = await page.evaluate(([b, line]) => {
        const kept = JSON.parse(window.localStorage.getItem('debaser.profile.mock.v1') ?? '{}');
        return (kept.profiles?.[b]?.comments ?? []).some((comment) => comment.body === line || comment.text === line);
      }, [B, COMMENT]);
    }
    await page.keyboard.press('Escape');
  } catch (error) {
    console.log(`      comment: ${error.message.split('\n').slice(0, 12).join('\n        ')}`);
  }
  ok('4 as C, comment on the profile opens the comment pop-up on the screen at 390/360; [ FILE COMMENT ] stores it on B\'s profile', fits && filed, `fits=${fits} filed=${filed}`);

  /* 5. The owner's NEW LETTER. */
  let editKey = false;
  let letterFits = false;
  let opened = false;
  let profileShort = ['(not reached)'];
  try {
    await as(page, B);
    await page.goto(`${BASE}/m/profile/${B}`, { waitUntil: 'domcontentloaded' });
    await page.locator('.phone-profile').getByRole('button', { name: '[ EDIT PROFILE ]' }).waitFor({ timeout: 30000 });
    editKey = true;
    profileShort = await shortKeys(page, '.phone-profile');
    await page.locator('.phone-profile [data-new-letter-key]').click({ timeout: 10000 });
    const pop = '[role="dialog"]:has([data-new-letter-window])';
    await page.locator(pop).waitFor({ timeout: 10000 });
    letterFits = await fitsBoth(page, pop);
    await page.screenshot({ path: join(SHOTS, 'new-letter-390.png') });
    await mark(page);
    await page.locator('#new-letter-name').fill(LETTER);
    await page.locator(pop).getByRole('button', { name: 'MAKE LETTER' }).click();
    const landed = await page.waitForURL((url) => url.pathname.startsWith('/m/letters/'), { timeout: 20000 }).then(() => true, () => false);
    const named = await page.locator('.phone-letter').getByText(LETTER).first().waitFor({ timeout: 20000 }).then(() => true, () => false);
    opened = landed && named && (await marked(page));
  } catch (error) {
    console.log(`      letter: ${error.message.split('\n')[0]}`);
  }
  ok('5 as B, [ EDIT PROFILE ] is there; [ + NEW LETTER ] opens its pop-up on the screen at 390/360; MAKE LETTER opens /m/letters/<id> on it, no page load', editKey && letterFits && opened, `edit=${editKey} fits=${letterFits} opened=${opened} at ${pathOf(page)}`);

  /* 6. MESSAGE goes to the phone's COMMS. */
  let comms = false;
  try {
    await as(page, C);
    await page.goto(`${BASE}/m/users`, { waitUntil: 'domcontentloaded' });
    const row = page.locator('.phone-users li').filter({ hasText: 'DRIVE B' }).first();
    await row.getByRole('button', { name: /MESSAGE/ }).click({ timeout: 30000 });
    comms = await page.waitForURL((url) => url.pathname === '/m/comms', { timeout: 20000 }).then(() => true, () => false);
    if (comms) await page.locator('.phone-comms').first().waitFor({ timeout: 20000 });
  } catch (error) {
    console.log(`      message: ${error.message.split('\n')[0]}`);
  }
  ok('6 as C, [ MESSAGE ] on DRIVE B\'s row opens the phone\'s COMMS (/m/comms)', comms, `at ${pathOf(page)}`);

  const windowsHere = await desktopWindow(page);
  ok(
    '7 keys 44 px on /m/users and the profile, no desktop window on /m, no page errors',
    usersShort.length === 0 && profileShort.length === 0 && windowsHere.length === 0 && errors.length === 0,
    `users short=${JSON.stringify(usersShort)} profile short=${JSON.stringify(profileShort)} windows=${JSON.stringify(windowsHere)} errors=${JSON.stringify(errors.slice(0, 3))}`,
  );
  await phone.close();
}

(async () => {
  const server = SERVE ? startServer() : null;
  if (!(await waitForServer())) {
    stopServer(server);
    console.error(`drive-phone-people: no dev server at ${BASE}`);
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
  console.log(`\ndrive-phone-people: ${results.length - failed}/${results.length} passed${ALSO.length > 0 ? `; desktop drives: ${alsoFailed.length === 0 ? 'all green' : `FAILED ${alsoFailed.join(', ')}`}` : ''}`);
  process.exit(failed > 0 || alsoFailed.length > 0 ? 1 : 0);
})().catch((error) => {
  console.error(error);
  process.exit(1);
});
