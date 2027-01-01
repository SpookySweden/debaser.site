/*
 * SETTINGS and ACCOUNT on the phone, the rest of PREFERENCES and EDIT PROFILE (SPEC-android-app.md, step 9b;
 * android-step9b-plan.md), against a LOCAL mock dev server only:
 *   node scripts/drive-phone-settings.cjs --serve [--port 3378] [--also scripts/drive-notify.cjs]
 *   node scripts/drive-phone-settings.cjs --base http://localhost:3378
 * `--also`: after its own steps, runs those desktop drives against the same mock server (each with `--base <it>`), so the
 * desktop's own drives are proved green on the same code. Never point it at the live site: every request to another host
 * is stopped.
 *
 * Seeded in this browser: DRIVE C, signed in, who has seen the phone's PRIVACY first look. Steps:
 *   1. /m/settings shows NOTIFICATIONS (the desktop's own switches, with the phone's line: on-site notices, no pings),
 *      OUTSIDE PICTURES and ON THE DESKTOP, wholly on the
 *      screen with no sideways scroll at 390 and 360.
 *   2. A NOTIFICATIONS switch, pressed, is still pressed the other way after a reload (saved to the account).
 *   3. OUTSIDE PICTURES: ALWAYS, pressed, is kept after a reload (this browser's `debaser.outside-pictures.v1`).
 *   4. OPEN THE DESKTOP SITE opens the desktop board for this visit (/forum?layout=desktop, no phone forward).
 *   5. /m/account shows PRIVACY; ONLINE LAMP, pressed, is saved to C's profile and still the other way after a reload.
 *   6. YOUR PROFILE on /m/account opens /m/profile/drive-c without loading a page, with [ EDIT PROFILE ].
 *   7. [ EDIT PROFILE ] opens the EDIT PROFILE pop-up wholly on the screen at 390/360; a new bio, then [ PRIVACY ], asks
 *      (UNSAVED CHANGES); [ KEEP EDITING ] and [ SAVE ] keep the bio on C's profile; [ PRIVACY ] then shows the switches.
 *   8. Back on [ PROFILE ], another bio and the window's close key ask again; [ DISCARD ] closes it and the saved bio stays.
 *   9. Keys 44 px on /m/settings and /m/account, no desktop window on /m, no page errors.
 *  10. EDIT PROFILE on the phone offers [ PROFILE ] and [ PRIVACY ] only (no workbench, Luke 2026-12-04: "Full sideways
 *      editor, later"), with a line that CHAR is built on the desktop, on the screen at 390/360.
 *  11. A computer's EDIT PROFILE on /profile/drive-c is unchanged: [ PROFILE ] [ CHAR 🐰 ] [ PRIVACY ], no phone line; the
 *      window is kept as Temp/drive-phone-settings/desktop-customiser.png, to compare with one taken before the change.
 * Proved red (docs/phone.md): with PhoneSettings.tsx and PhoneAccount.tsx as before 9b, 0/9: steps 1 to 6 for want of the
 * new cards and keys, and 7 and 8 because [ EDIT PROFILE ] did not show within 30 s on the profile's address in that run.
 * R1204-21: not seen again in two exact reruns of that red (7 and 8 green both times) or a cold-server probe (EDIT PROFILE
 * at 4.3 s); a miss now prints what the screen held and saves edit-profile-missing.png. Step 10 red with the customiser
 * as before its phone branch; 11 green on both, the two desktop pictures pixel-for-pixel the same.
 */
const { chromium } = require('playwright-core');
const { spawn, spawnSync, execSync } = require('node:child_process');
const { mkdirSync } = require('node:fs');
const { join } = require('node:path');
const { findChrome } = require('./browser.cjs');

const args = process.argv.slice(2);
const opt = (name, fallback) => (args.includes(name) ? args[args.indexOf(name) + 1] : fallback);
const PORT = opt('--port', '3378');
const BASE = opt('--base', `http://localhost:${PORT}`).replace(/\/$/, '');
const SERVE = args.includes('--serve');
const ALSO = opt('--also', '').split(',').filter(Boolean);
if (!/^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(BASE)) {
  console.error('drive-phone-settings: local dev servers only');
  process.exit(2);
}
const SHOTS = join('Temp', 'drive-phone-settings');
mkdirSync(SHOTS, { recursive: true });
const DESKTOP_UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36';
const PHONE_UA ='Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36';
const HOUSE = 'debaser-site';
const C = 'drive-c';
const BIO = 'drive: a bio written on a phone';
const BIO_DROPPED = 'drive: a bio that is thrown away';
const PROFILES = 'debaser.profile.mock.v1';

const results = [];
const ok = (name, pass, detail = '') => {
  results.push({ name, pass });
  console.log(`${pass ? 'PASS' : 'FAIL'}  ${name}${detail ? '  -- ' + detail : ''}`);
};
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const now = new Date().toISOString();
const person = (id, name) => ({ id, email: `${id}@example.test`, displayName: name, createdAt: now, salt: 'drive', secretHash: 'drive' });
const SEED = {
  'debaser.auth.mock.v1': { users: [person(C, 'DRIVE C')], sessionUserId: C, bannedIds: [] },
  'debaser.tour.v2': 'skipped',
  'debaser.lost-account.never.v1': '1',
  // The phone's PRIVACY first look covers the screen after a first sign-in; this account has seen it (as drive-phone-people).
  [PROFILES]: {
    version: 1,
    profiles: Object.fromEntries(
      [[C, 'DRIVE C'], [HOUSE, 'DEBASER']].map(([userId, displayName]) => [userId, { userId, displayName, bio: '', tags: [], comments: [], updatedAt: now, privacySeen: true }]),
    ),
  },
};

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
const pathOf = (page) => {
  const url = new URL(page.url());
  return url.pathname + url.search + url.hash;
};
const mark = (page) => page.evaluate(() => { window.__driveMark = 'kept'; });
const marked = (page) => page.evaluate(() => window.__driveMark === 'kept').catch(() => false);
const stored = (page, key) => page.evaluate((k) => JSON.parse(window.localStorage.getItem(k) ?? 'null'), key);
/** Whether every one of these is wholly across the screen (its left and right edges inside it). */
async function across(page, locators) {
  const width = page.viewportSize().width;
  for (const locator of locators) {
    const box = await locator.boundingBox().catch(() => null);
    if (box === null || box.width === 0 || box.x < 0 || box.x + box.width > width + 1) return false;
  }
  return true;
}
/** Whether these are wholly across the screen and the page does not scroll sideways, at 390 and at 360 wide. */
async function fitsBoth(page, locators) {
  const at390 = (await across(page, locators)) && (await noSideways(page));
  await page.setViewportSize({ width: 360, height: 800 });
  await sleep(300);
  const at360 = (await across(page, locators)) && (await noSideways(page));
  await page.setViewportSize({ width: 390, height: 800 });
  await sleep(200);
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
        for (const warm of ['/m/settings', '/m/account', `/m/profile/${C}`, '/forum?layout=desktop']) await fetch(`${BASE}${warm}`, warm.startsWith('/m') ? { headers: { cookie: 'debaser-layout=phone-always' } } : undefined).catch(() => null);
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

  const notify = page.locator('[data-phone-settings-notify]');
  const outsideCard = page.locator('[data-phone-outside-pictures]');
  const deskCard = page.locator('[data-phone-desktop-settings]');

  /* 1. The three cards. */
  let shown = false;
  let fits = false;
  let settingsShort = ['(not reached)'];
  try {
    await page.goto(`${BASE}/m/settings`, { waitUntil: 'domcontentloaded' });
    await notify.locator('[data-notify-switch]').first().waitFor({ timeout: 30000 });
    await outsideCard.waitFor({ timeout: 10000 });
    await deskCard.waitFor({ timeout: 10000 });
    const said = [await notify.textContent(), await outsideCard.textContent(), await deskCard.textContent()].join(' ');
    shown = said.includes('NOTIFICATIONS') && said.includes('OUTSIDE PICTURES') && said.includes('ON THE DESKTOP') && said.includes('what PING THIS PHONE pops up');
    fits = await fitsBoth(page, [notify, outsideCard, deskCard]);
    settingsShort = await shortKeys(page, '.phone-screen');
    await page.screenshot({ path: join(SHOTS, 'settings-390.png'), fullPage: true });
  } catch (error) {
    console.log(`      settings: ${error.message.split('\n')[0]}`);
  }
  ok('1 /m/settings shows NOTIFICATIONS, OUTSIDE PICTURES and ON THE DESKTOP, on the screen, no sideways scroll at 390/360', shown && fits, `shown=${shown} fits=${fits}`);

  /* 2. A NOTIFICATIONS switch saves. */
  let notifySaved = false;
  let notifyDetail = '';
  try {
    const key = notify.locator('[data-notify-switch="replies"]');
    await page.waitForFunction(() => document.querySelector('[data-notify-switch="replies"]')?.hasAttribute('disabled') === false, null, { timeout: 15000 });
    const before = await key.getAttribute('aria-pressed');
    await key.click({ timeout: 10000 });
    await page.waitForFunction((was) => document.querySelector('[data-notify-switch="replies"]')?.getAttribute('aria-pressed') !== was, before, { timeout: 10000 });
    await sleep(500);
    await page.reload({ waitUntil: 'domcontentloaded' });
    await page.waitForFunction(() => document.querySelector('[data-notify-switch="replies"]')?.hasAttribute('disabled') === false, null, { timeout: 30000 });
    const after = await key.getAttribute('aria-pressed');
    notifySaved = before !== null && after !== null && before !== after;
    notifyDetail = `before=${before} after reload=${after}`;
  } catch (error) {
    notifyDetail = error.message.split('\n')[0];
  }
  ok('2 a NOTIFICATIONS switch, pressed, is still the other way after a reload', notifySaved, notifyDetail);

  /* 3. OUTSIDE PICTURES keeps its choice. */
  let outsideKept = false;
  let outsideDetail = '';
  try {
    await outsideCard.locator('[data-outside-mode="always"]').click({ timeout: 10000 });
    await page.waitForFunction(() => document.querySelector('[data-phone-outside-pictures]')?.getAttribute('data-phone-outside-pictures') === 'always', null, { timeout: 10000 });
    await page.reload({ waitUntil: 'domcontentloaded' });
    await outsideCard.waitFor({ timeout: 30000 });
    await page.waitForFunction(() => document.querySelector('[data-phone-outside-pictures]')?.getAttribute('data-phone-outside-pictures') === 'always', null, { timeout: 10000 }).catch(() => null);
    const state = await outsideCard.getAttribute('data-phone-outside-pictures');
    const pressed = await outsideCard.locator('[data-outside-mode="always"]').getAttribute('aria-pressed');
    const kept = await stored(page, 'debaser.outside-pictures.v1');
    outsideKept = state === 'always' && pressed === 'true' && kept?.mode === 'always';
    outsideDetail = `state=${state} pressed=${pressed} stored=${kept?.mode}`;
  } catch (error) {
    outsideDetail = error.message.split('\n')[0];
  }
  ok('3 OUTSIDE PICTURES: ALWAYS, pressed, is kept after a reload (this browser only)', outsideKept, outsideDetail);

  /* 4. The way to the desktop's PREFERENCES. */
  let desk = false;
  try {
    await deskCard.getByRole('link', { name: 'OPEN THE DESKTOP SITE' }).click({ timeout: 10000 });
    desk = await page.waitForURL((url) => url.pathname === '/forum', { timeout: 30000 }).then(() => true, () => false);
  } catch (error) {
    console.log(`      desktop: ${error.message.split('\n')[0]}`);
  }
  ok('4 OPEN THE DESKTOP SITE opens the desktop board for this visit (/forum, not forwarded to /m)', desk, `at ${pathOf(page)}`);

  /* 5. PRIVACY on ACCOUNT. */
  const privacy = page.locator('[data-phone-account-privacy]');
  const lamp = privacy.locator('button[aria-label^="ONLINE LAMP:"]');
  let privacySaved = false;
  let privacyDetail = '';
  let accountShort = ['(not reached)'];
  try {
    await page.goto(`${BASE}/m/account`, { waitUntil: 'domcontentloaded' });
    await lamp.waitFor({ timeout: 30000 });
    await page.waitForFunction(() => {
      const key = document.querySelector('[data-phone-account-privacy] button[aria-label^="ONLINE LAMP:"]');
      return key !== null && !key.hasAttribute('disabled');
    }, null, { timeout: 15000 });
    const privacyFits = await fitsBoth(page, [privacy]);
    accountShort = await shortKeys(page, '.phone-screen');
    await page.screenshot({ path: join(SHOTS, 'account-390.png'), fullPage: true });
    const before = await lamp.getAttribute('aria-pressed');
    await lamp.click({ timeout: 10000 });
    await page.waitForFunction((was) => document.querySelector('[data-phone-account-privacy] button[aria-label^="ONLINE LAMP:"]')?.getAttribute('aria-pressed') !== was, before, { timeout: 10000 });
    const kept = await stored(page, PROFILES);
    const keptOn = kept?.profiles?.[C]?.visibility?.showOnline;
    await page.reload({ waitUntil: 'domcontentloaded' });
    await lamp.waitFor({ timeout: 30000 });
    await sleep(800);
    const after = await lamp.getAttribute('aria-pressed');
    privacySaved = privacyFits && before !== null && after !== null && before !== after && String(keptOn) === after;
    privacyDetail = `fits=${privacyFits} before=${before} stored=${keptOn} after reload=${after}`;
  } catch (error) {
    privacyDetail = error.message.split('\n')[0];
  }
  ok('5 /m/account shows PRIVACY on the screen at 390/360; ONLINE LAMP, pressed, is saved to C\'s profile and kept after a reload', privacySaved, privacyDetail);

  /* 6. YOUR PROFILE. */
  let reached = false;
  let owner = false;
  try {
    await mark(page);
    await page.getByRole('link', { name: 'YOUR PROFILE' }).click({ timeout: 10000 });
    reached = (await page.waitForURL((url) => url.pathname === `/m/profile/${C}`, { timeout: 20000 }).then(() => true, () => false)) && (await marked(page));
    owner = await page.locator('.phone-profile').getByRole('button', { name: '[ EDIT PROFILE ]' }).waitFor({ timeout: 20000 }).then(() => true, () => false);
  } catch (error) {
    console.log(`      your profile: ${error.message.split('\n')[0]}`);
  }
  ok('6 YOUR PROFILE opens /m/profile/drive-c without loading a page, with [ EDIT PROFILE ]', reached && owner, `reached=${reached} owner=${owner} at ${pathOf(page)}`);

  /* 7. EDIT PROFILE: it fits, it asks, a bio saves, PRIVACY shows. */
  const editor = page.locator('[role="dialog"][data-popout-window]').filter({ has: page.locator('#customise-bio, [aria-label^="ONLINE LAMP:"]') }).first();
  const prompt = page.locator('[role="dialog"][data-popout-window]').filter({ hasText: 'UNSAVED CHANGES' }).first();
  let editFits = false;
  let asked = false;
  let bioSaved = false;
  let privacyTab = false;
  try {
    // A full load of the profile's address (step 6 came by the link), so the owner's EDIT PROFILE is proved both ways.
    await page.goto(`${BASE}/m/profile/${C}`, { waitUntil: 'domcontentloaded' });
    await page.locator('.phone-profile').getByRole('button', { name: '[ EDIT PROFILE ]' }).click({ timeout: 30000 });
    await editor.locator('#customise-bio').waitFor({ timeout: 20000 });
    editFits = await fitsBoth(page, [editor]);
    await page.screenshot({ path: join(SHOTS, 'edit-profile-390.png') });
    await editor.locator('#customise-bio').fill(BIO);
    await editor.getByRole('button', { name: '[ PRIVACY ]' }).click({ timeout: 10000 });
    asked = await prompt.waitFor({ timeout: 10000 }).then(() => true, () => false);
    if (asked) {
      await page.screenshot({ path: join(SHOTS, 'unsaved-390.png') });
      await prompt.getByRole('button', { name: '[ KEEP EDITING ]' }).click({ timeout: 10000 });
      await prompt.waitFor({ state: 'detached', timeout: 10000 }).catch(() => null);
    }
    await editor.getByRole('button', { name: '[ SAVE ]' }).click({ timeout: 10000 });
    for (let i = 0; i < 20 && !bioSaved; i += 1) {
      await sleep(300);
      bioSaved = (await stored(page, PROFILES))?.profiles?.[C]?.bio === BIO;
    }
    await editor.getByRole('button', { name: '[ PRIVACY ]' }).click({ timeout: 10000 });
    privacyTab = await editor.locator('[aria-label^="ONLINE LAMP:"]').waitFor({ timeout: 10000 }).then(() => true, () => false);
  } catch (error) {
    console.log(`      edit profile: ${error.message.split('\n').slice(0, 8).join('\n        ')}`);
    // R1204-21: what the screen held when EDIT PROFILE did not come (once, on the 9b red run, unexplained).
    const held = await page
      .evaluate(() => ({
        at: window.location.pathname,
        who: document.querySelector('.phone-top-who')?.textContent ?? null,
        profile: document.querySelector('.phone-profile')?.textContent?.replace(/\s+/g, ' ').slice(0, 240) ?? '(no .phone-profile)',
        dialogs: [...document.querySelectorAll('[role="dialog"], [aria-modal="true"]')].map((node) => `${node.className}`.slice(0, 80)),
        buttons: [...document.querySelectorAll('.phone-profile button')].map((node) => node.textContent.trim()).slice(0, 12),
      }))
      .catch((why) => ({ unreadable: why.message.split('\n')[0] }));
    console.log(`      edit profile, the screen: ${JSON.stringify(held)}`);
    await page.screenshot({ path: join(SHOTS, 'edit-profile-missing.png') }).catch(() => null);
  }
  ok(
    '7 [ EDIT PROFILE ] opens its pop-up on the screen at 390/360; a new bio then [ PRIVACY ] asks; [ KEEP EDITING ] and [ SAVE ] keep the bio; [ PRIVACY ] shows the switches',
    editFits && asked && bioSaved && privacyTab,
    `fits=${editFits} asked=${asked} saved=${bioSaved} privacy=${privacyTab}`,
  );

  /* 8. Unsaved work asks before the window closes. */
  let askedClose = false;
  let closed = false;
  let kept = false;
  try {
    await editor.getByRole('button', { name: '[ PROFILE ]' }).click({ timeout: 10000 });
    await editor.locator('#customise-bio').fill(BIO_DROPPED);
    await editor.getByRole('button', { name: 'Close window' }).click({ timeout: 10000 });
    askedClose = await prompt.waitFor({ timeout: 10000 }).then(() => true, () => false);
    if (askedClose) await prompt.getByRole('button', { name: '[ DISCARD ]' }).click({ timeout: 10000 });
    closed = await page.locator('#customise-bio').waitFor({ state: 'detached', timeout: 10000 }).then(() => true, () => false);
    kept = (await stored(page, PROFILES))?.profiles?.[C]?.bio === BIO;
  } catch (error) {
    console.log(`      close: ${error.message.split('\n')[0]}`);
  }
  ok('8 another bio, then the close key, asks; [ DISCARD ] closes the pop-up and the saved bio stays', askedClose && closed && kept, `asked=${askedClose} closed=${closed} kept=${kept}`);

  /* 10. No workbench on the phone: EDIT PROFILE offers [ PROFILE ] and [ PRIVACY ], and a line says CHAR is built on the desktop. */
  let tabKeys = [];
  let charLine = false;
  try {
    await page.goto(`${BASE}/m/profile/${C}`, { waitUntil: 'domcontentloaded' });
    await page.locator('.phone-profile').getByRole('button', { name: '[ EDIT PROFILE ]' }).click({ timeout: 30000 });
    await editor.locator('#customise-bio').waitFor({ timeout: 20000 });
    tabKeys = (await editor.locator('button').allTextContents()).map((w) => w.trim()).filter((w) => /^\[ (PROFILE|CHAR|PRIVACY)/.test(w));
    const line = editor.locator('[data-phone-char-desktop]');
    charLine = (await line.isVisible().catch(() => false)) && /built on the desktop/.test((await line.textContent()) ?? '') && (await fitsBoth(page, [line]));
    await page.screenshot({ path: join(SHOTS, 'edit-profile-no-char-390.png') });
    await editor.getByRole('button', { name: 'Close window' }).click({ timeout: 10000 });
    await page.locator('#customise-bio').waitFor({ state: 'detached', timeout: 10000 }).catch(() => null);
  } catch (error) {
    console.log(`      no char: ${error.message.split('\n')[0]}`);
  }
  ok(
    '10 EDIT PROFILE on the phone: [ PROFILE ] and [ PRIVACY ], no [ CHAR ]; a line says CHAR is built on the desktop, on the screen at 390/360',
    JSON.stringify(tabKeys) === JSON.stringify(['[ PROFILE ]', '[ PRIVACY ]']) && charLine,
    `tabs=${JSON.stringify(tabKeys)} line=${charLine}`,
  );

  const windowsHere = await desktopWindow(page);
  ok(
    '9 keys 44 px on /m/settings and /m/account, no desktop window on /m, no page errors',
    settingsShort.length === 0 && accountShort.length === 0 && windowsHere.length === 0 && errors.length === 0,
    `settings short=${JSON.stringify(settingsShort)} account short=${JSON.stringify(accountShort)} windows=${JSON.stringify(windowsHere)} errors=${JSON.stringify(errors.slice(0, 3))}`,
  );
  await phone.close();
}

/** 11. The desktop's EDIT PROFILE is unchanged: [ CHAR 🐰 ] between PROFILE and PRIVACY, no phone line; the window kept as a picture. */
async function desktopSteps(browser) {
  const outside = (url) => /^https?:$/.test(url.protocol) && !/^(localhost|127\.0\.0\.1)$/.test(url.hostname);
  const desk = await browser.newContext({ viewport: { width: 1366, height: 768 }, userAgent: DESKTOP_UA, reducedMotion: 'reduce' });
  await desk.route(outside, (route) => route.abort());
  const page = await desk.newPage();
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message.split('\n')[0]));
  let tabKeys = [];
  let noLine = false;
  try {
    await page.goto(`${BASE}/forum`, { waitUntil: 'domcontentloaded' });
    await page.evaluate((seed) => {
      window.localStorage.clear();
      for (const [key, value] of Object.entries(seed)) window.localStorage.setItem(key, typeof value === 'string' ? value : JSON.stringify(value));
    }, SEED);
    await page.goto(`${BASE}/profile/${C}`, { waitUntil: 'domcontentloaded' });
    await page.getByRole('button', { name: '[ EDIT PROFILE ]' }).first().click({ timeout: 30000 });
    const editor = page.locator('[role="dialog"][data-popout-window]').filter({ has: page.locator('#customise-bio') }).first();
    await editor.locator('#customise-bio').waitFor({ timeout: 20000 });
    tabKeys = (await editor.locator('button').allTextContents()).map((w) => w.trim()).filter((w) => /^\[ (PROFILE|CHAR|PRIVACY)/.test(w));
    noLine = (await page.locator('[data-phone-char-desktop]').count()) === 0;
    await page.mouse.move(0, 0);
    await sleep(500);
    await editor.screenshot({ path: join(SHOTS, 'desktop-customiser.png'), animations: 'disabled', caret: 'hide' });
  } catch (error) {
    console.log(`      desktop: ${error.message.split('\n')[0]}`);
  }
  ok(
    '11 a computer\'s EDIT PROFILE is unchanged: [ PROFILE ] [ CHAR 🐰 ] [ PRIVACY ], no phone line, no page errors (the window kept as desktop-customiser.png)',
    JSON.stringify(tabKeys) === JSON.stringify(['[ PROFILE ]', '[ CHAR 🐰 ]', '[ PRIVACY ]']) && noLine && errors.length === 0,
    `tabs=${JSON.stringify(tabKeys)} noLine=${noLine} errors=${JSON.stringify(errors.slice(0, 3))}`,
  );
  await desk.close();
}

(async () => {
  const server = SERVE ? startServer() : null;
  if (!(await waitForServer())) {
    stopServer(server);
    console.error(`drive-phone-settings: no dev server at ${BASE}`);
    process.exit(2);
  }
  const alsoFailed = [];
  try {
    const browser = await chromium.launch({ executablePath: findChrome(), headless: true, args: ['--mute-audio'] });
    try {
      await phoneSteps(browser);
      await desktopSteps(browser);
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
  console.log(`\ndrive-phone-settings: ${results.length - failed}/${results.length} passed${ALSO.length > 0 ? `; desktop drives: ${alsoFailed.length === 0 ? 'all green' : `FAILED ${alsoFailed.join(', ')}`}` : ''}`);
  process.exit(failed > 0 || alsoFailed.length > 0 ? 1 : 0);
})().catch((error) => {
  console.error(error);
  process.exit(1);
});
