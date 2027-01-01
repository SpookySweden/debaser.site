/*
 * PING THIS PHONE (R1130-71 pings; Luke's Q9 "Site's own web pings"), against a LOCAL mock dev server only:
 *   node scripts/drive-phone-pings.cjs --serve [--port 3382]
 *   node scripts/drive-phone-pings.cjs --base http://localhost:3382   (that server needs VAPID_PUBLIC_KEY set)
 * Never point it at the live site: every request to another host is stopped.
 *
 * Headless Chromium has no push service, so the one stand-in is the browser's PushManager (subscribe and getSubscription
 * answer with a made-up Google address). The site's real ping worker (public/sw.js) is registered, and pings are handed
 * to it through Chromium's own ServiceWorker.deliverPushMessage, as a push service would. Steps:
 *   1. Signed in, /m/settings shows PING THIS PHONE: OFF under NOTIFICATIONS, 44 px, no sideways scroll at 390/360.
 *   2. Pressed (the phone's own question answered yes): ON; this phone is in the member's phones (the mock's store) with
 *      its label "Android · Chrome"; the ping worker is registered at /sw.js for the whole site; ON again after a reload.
 *   3. A ping handed to the worker shows REPLY · DRIVE C with the words and opens /m/thread/x; one naming another site
 *      opens /m/notifications instead.
 *   4. Pressed again: OFF, and this phone is gone from the member's phones.
 *   4b. A subscription left in this browser that the member's phones lack (an earlier sign-out that could not reach the
 *      database): OFF, and the browser forgets it, so nobody else's pings reach it.
 *   5. SIGN OUT on /m/account (with pings on) takes this phone off the member's phones too.
 *   6. The phone's question answered no: stays OFF, with a line saying what happened.
 *   7. An iPhone in a browser tab is told to add DEBASER to its home screen first; no switch.
 *   3b. The site's key replaced: a phone subscribed under the old one shows OFF; ON makes it afresh.
 *   7b. Inside the DEBASER Android app (its bridge, window.debaserShell, on the page): a line saying pings come later.
 *   9. The desktop's SIGN OUT (AuthProvider.tsx, the one shared desktop file): no ping worker there, so no 3 s wait.
 *   8. No page errors (all of the above).
 * Not provable here: a real phone's notification tray and its tap (Luke's burst test).
 */
const { chromium } = require('playwright-core');
const { spawn, execSync } = require('node:child_process');
const { mkdirSync } = require('node:fs');
const { join } = require('node:path');
const { findChrome } = require('./browser.cjs');

const args = process.argv.slice(2);
const opt = (name, fallback) => (args.includes(name) ? args[args.indexOf(name) + 1] : fallback);
const PORT = opt('--port', '3382');
const BASE = opt('--base', `http://localhost:${PORT}`).replace(/\/$/, '');
const SERVE = args.includes('--serve');
if (!/^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(BASE)) {
  console.error('drive-phone-pings: local dev servers only');
  process.exit(2);
}
const SHOTS = join('Temp', 'drive-phone-pings');
mkdirSync(SHOTS, { recursive: true });
const PHONE_UA = 'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36';
const IPHONE_UA = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1';
const MOCK_PUSH_KEY = 'debaser:mock-push-subscriptions';
const FAKE_ENDPOINT = 'https://fcm.googleapis.com/fcm/send/drive-phone-pings';

const results = [];
const ok = (name, pass, detail = '') => {
  results.push({ name, pass });
  console.log(`${pass ? 'PASS' : 'FAIL'}  ${name}${detail ? '  -- ' + detail : ''}`);
};
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const ME = { id: 'ping-me', name: 'PINGREADER' };

function seed({ me }) {
  if (window.localStorage.getItem('pp-seeded') !== null) return;
  window.localStorage.setItem('pp-seeded', '1');
  const at = new Date(Date.now() - 60000000).toISOString();
  window.localStorage.setItem('debaser.lost-account.never.v1', '1');
  window.localStorage.setItem('debaser.tour.v2', 'skipped');
  window.localStorage.setItem('debaser.auth.mock.v1', JSON.stringify({ users: [{ id: me.id, email: `${me.id}@debaser.site`, displayName: me.name, createdAt: at, salt: '', secretHash: '', hidden: true }], sessionUserId: me.id, bannedIds: [] }));
  window.localStorage.setItem('debaser.profile.mock.v1', JSON.stringify({ version: 1, profiles: { [me.id]: { userId: me.id, displayName: me.name, bio: '', tags: [], comments: [], updatedAt: at, privacySeen: true } } }));
}

/** The one stand-in: the browser's push service, answering with a made-up Google address kept across reloads. */
function fakePushService({ endpoint }) {
  if (typeof PushManager === 'undefined') return;
  const KEY = 'drive-fake-push';
  const make = () => ({
    endpoint,
    expirationTime: null,
    options: { userVisibleOnly: true, applicationServerKey: Uint8Array.from(JSON.parse(window.localStorage.getItem(KEY) ?? '[]')).buffer },
    toJSON: () => ({ endpoint, expirationTime: null, keys: { p256dh: 'B'.repeat(87), auth: 'A'.repeat(22) } }),
    unsubscribe: async () => {
      window.localStorage.removeItem(KEY);
      return true;
    },
  });
  PushManager.prototype.subscribe = async function subscribe(options) {
    if (!options || options.userVisibleOnly !== true || !options.applicationServerKey) throw new Error('drive: subscribe asked wrongly');
    window.localStorage.setItem(KEY, JSON.stringify([...new Uint8Array(options.applicationServerKey.buffer ?? options.applicationServerKey)]));
    return make();
  };
  PushManager.prototype.getSubscription = async function getSubscription() {
    return window.localStorage.getItem(KEY) === null ? null : make();
  };
}

const noSideways = (page) => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1);
const phonesKept = (page) => page.evaluate((key) => JSON.parse(window.localStorage.getItem(key) ?? '[]'), MOCK_PUSH_KEY);
const pingKey = (page) => page.locator('[data-phone-pings] button');
const pingState = (page) => page.locator('[data-phone-pings]').first().getAttribute('data-phone-pings').catch(() => null);
async function waitState(page, want) {
  return page
    .waitForFunction((w) => document.querySelector('[data-phone-pings]')?.getAttribute('data-phone-pings') === w && !document.querySelector('[data-phone-pings] button')?.disabled, want, { timeout: 30000 })
    .then(() => true, () => false);
}

function startServer(vapidPublic) {
  const switches = 'AQUARIUM BEATBOX BOOKS COMIC COMMS DOCS FORUM GAMES HISTORY LEAGUEBOT LETTERS LORE MEDIA MODERATION MUSIC NOTIFICATIONS PROFILE_CHARACTER PROFILE RECOMMENDATIONS SEEING WATCH WEB WINDOWS'.split(' ');
  const env = { ...process.env, NEXT_PUBLIC_SUPABASE_URL: '', NEXT_PUBLIC_SUPABASE_ANON_KEY: '', NEXT_PUBLIC_AUTH_BACKEND: 'mock', VAPID_PUBLIC_KEY: vapidPublic, VAPID_PRIVATE_KEY: '' };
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
        for (const warm of ['/m/settings', '/m/account', '/api/push/key', '/sw.js']) await fetch(`${BASE}${warm}`, warm.startsWith('/m') ? { headers: { cookie: 'debaser-layout=phone-always' } } : undefined).catch(() => null);
        return true;
      }
    } catch {
      // not up yet
    }
    await sleep(2000);
  }
  return false;
}

async function vapidPublicKey() {
  const pair = await crypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign']);
  return Buffer.from(await crypto.subtle.exportKey('raw', pair.publicKey)).toString('base64url');
}

async function phoneContext(browser, { ua = PHONE_UA, allow = true } = {}) {
  const outside = (url) => /^https?:$/.test(url.protocol) && !/^(localhost|127\.0\.0\.1)$/.test(url.hostname);
  const context = await browser.newContext({ storageState: require('./browser.cjs').olderPhone(BASE), viewport: { width: 390, height: 800 }, userAgent: ua, isMobile: true, hasTouch: true });
  if (allow) await context.grantPermissions(['notifications'], { origin: BASE });
  await context.route(outside, (route) => route.abort());
  await context.addInitScript(seed, { me: ME });
  await context.addInitScript(fakePushService, { endpoint: FAKE_ENDPOINT });
  return context;
}

async function steps(browser) {
  const context = await phoneContext(browser);
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));

  /* 1. The switch, off. */
  let off = false;
  let fits = false;
  let height = 0;
  try {
    await page.goto(`${BASE}/m/settings`, { waitUntil: 'domcontentloaded' });
    off = await waitState(page, 'off');
    height = await pingKey(page).evaluate((node) => node.getBoundingClientRect().height);
    fits = await noSideways(page);
    await page.setViewportSize({ width: 360, height: 800 });
    await sleep(300);
    fits = fits && (await noSideways(page));
    await page.setViewportSize({ width: 390, height: 800 });
  } catch (error) {
    console.log(`      off: ${error.message.split('\n')[0]}`);
  }
  const offWords = off ? await pingKey(page).textContent() : '';
  ok('1 /m/settings shows PING THIS PHONE: OFF, 44 px, no sideways scroll at 390/360', off && offWords === 'PING THIS PHONE: OFF' && height >= 43.5 && fits, `words=${offWords} height=${height} fits=${fits}`);

  /* 2. On. */
  let on = false;
  let kept = [];
  let worker = null;
  let onAfterReload = false;
  try {
    await pingKey(page).click({ timeout: 10000 });
    on = await waitState(page, 'on');
    kept = await phonesKept(page);
    worker = await page.evaluate(async () => {
      const r = await navigator.serviceWorker.getRegistration('/sw.js');
      return r ? { scope: new URL(r.scope).pathname, script: new URL((r.active || r.waiting || r.installing).scriptURL).pathname } : null;
    });
    await page.reload({ waitUntil: 'domcontentloaded' });
    onAfterReload = await waitState(page, 'on');
    await page.screenshot({ path: join(SHOTS, 'pings-on-390.png'), fullPage: true });
  } catch (error) {
    console.log(`      on: ${error.message.split('\n')[0]}`);
  }
  const one = kept.length === 1 ? kept[0] : null;
  ok(
    '2 pressed: ON, this phone in the member\'s phones as "Android · Chrome", the ping worker at /sw.js for the whole site, ON after a reload',
    on && one !== null && one.endpoint === FAKE_ENDPOINT && one.label === 'Android · Chrome' && worker?.scope === '/' && worker?.script === '/sw.js' && onAfterReload,
    `on=${on} kept=${JSON.stringify(kept.map((k) => [k.endpoint.slice(-20), k.label]))} worker=${JSON.stringify(worker)} reload=${onAfterReload}`,
  );

  /* 3. Pings handed to the worker, as a push service would. */
  let shown = [];
  try {
    const cdp = await context.newCDPSession(page);
    const registrationId = await new Promise((resolve, reject) => {
      const timer = setTimeout(() => reject(new Error('no registration seen')), 15000);
      cdp.on('ServiceWorker.workerRegistrationUpdated', ({ registrations }) => {
        const mine = registrations.find((r) => new URL(r.scopeURL).origin === BASE && !r.isDeleted);
        if (mine) {
          clearTimeout(timer);
          resolve(mine.registrationId);
        }
      });
      cdp.send('ServiceWorker.enable').catch(reject);
    });
    const deliver = (ping) => cdp.send('ServiceWorker.deliverPushMessage', { origin: BASE, registrationId, data: JSON.stringify(ping) });
    await deliver({ title: 'REPLY · DRIVE C', body: 'the third one reads best', url: '/m/thread/x', tag: 'bell:one' });
    await deliver({ title: 'TAG · DRIVE D', body: 'look', url: 'https://evil.example/', tag: 'bell:two' });
    for (let i = 0; i < 20 && shown.length < 2; i += 1) {
      await sleep(500);
      shown = await page.evaluate(async () => {
        const r = await navigator.serviceWorker.getRegistration('/sw.js');
        const list = r ? await r.getNotifications() : [];
        return list.map((n) => ({ title: n.title, body: n.body, url: n.data && n.data.url, tag: n.tag }));
      });
    }
  } catch (error) {
    console.log(`      pings: ${error.message.split('\n')[0]}`);
  }
  const reply = shown.find((n) => n.tag === 'bell:one');
  const away = shown.find((n) => n.tag === 'bell:two');
  ok(
    '3 a ping shows REPLY · DRIVE C with its words, opening /m/thread/x; one naming another site opens /m/notifications',
    reply?.title === 'REPLY · DRIVE C' && reply?.body === 'the third one reads best' && reply?.url === '/m/thread/x' && away?.url === '/m/notifications',
    JSON.stringify(shown),
  );

  /* 3b. The site's key replaced (Luke re-runs the key step): this phone shows OFF, and ON makes it afresh with the new key. */
  let staleOff = false;
  let remade = false;
  let keptRemade = [];
  try {
    await page.evaluate(() => {
      const bytes = JSON.parse(window.localStorage.getItem('drive-fake-push'));
      bytes[10] = (bytes[10] + 1) % 256;
      window.localStorage.setItem('drive-fake-push', JSON.stringify(bytes));
    });
    await page.reload({ waitUntil: 'domcontentloaded' });
    staleOff = await waitState(page, 'off');
    await pingKey(page).click({ timeout: 10000 });
    remade = await waitState(page, 'on');
    keptRemade = await phonesKept(page);
  } catch (error) {
    console.log(`      key replaced: ${error.message.split('\n')[0]}`);
  }
  ok('3b a phone subscribed under an old site key shows OFF; ON makes it afresh', staleOff && remade && keptRemade.length === 1, `off=${staleOff} on=${remade} kept=${keptRemade.length}`);

  /* 4. Off. */
  let offAgain = false;
  let keptAfter = null;
  const keyNow = await page.evaluate(() => JSON.parse(window.localStorage.getItem('drive-fake-push') ?? '[]')).catch(() => []);
  try {
    await pingKey(page).click({ timeout: 10000 });
    offAgain = await waitState(page, 'off');
    keptAfter = await phonesKept(page);
  } catch (error) {
    console.log(`      off again: ${error.message.split('\n')[0]}`);
  }
  ok('4 pressed again: OFF, and this phone is gone from the member\'s phones', offAgain && Array.isArray(keptAfter) && keptAfter.length === 0, `off=${offAgain} kept=${JSON.stringify(keptAfter)}`);

  /* 4b. A subscription left in this browser that the member's phones lack (an earlier sign-out that could not reach the
     database): SETTINGS shows OFF and the browser forgets it. */
  let leftOff = false;
  let leftGone = false;
  try {
    await page.evaluate((bytes) => window.localStorage.setItem('drive-fake-push', JSON.stringify(bytes)), keyNow);
    await page.reload({ waitUntil: 'domcontentloaded' });
    leftOff = await waitState(page, 'off');
    leftGone = await page.evaluate(() => window.localStorage.getItem('drive-fake-push') === null);
  } catch (error) {
    console.log(`      left behind: ${error.message.split('\n')[0]}`);
  }
  ok('4b a subscription left in this browser that the member\'s phones lack: OFF, and the browser forgets it', keyNow.length === 65 && leftOff && leftGone, `key=${keyNow.length} off=${leftOff} forgotten=${leftGone}`);

  /* 5. SIGN OUT takes this phone off too. */
  let beforeOut = [];
  let afterOut = null;
  try {
    await pingKey(page).click({ timeout: 10000 });
    await waitState(page, 'on');
    beforeOut = await phonesKept(page);
    await page.goto(`${BASE}/m/account`, { waitUntil: 'domcontentloaded' });
    const out = page.locator('button', { hasText: 'SIGN OUT' });
    await out.waitFor({ timeout: 30000 });
    await page.waitForFunction(() => [...document.querySelectorAll('button')].some((b) => b.textContent.trim() === 'SIGN OUT' && Object.keys(b).some((k) => k.startsWith('__reactProps'))), null, { timeout: 30000 });
    await out.click();
    await page.waitForFunction(() => ![...document.querySelectorAll('button')].some((b) => b.textContent.trim() === 'SIGN OUT'), null, { timeout: 30000 });
    afterOut = await phonesKept(page);
  } catch (error) {
    console.log(`      sign out: ${error.message.split('\n')[0]}`);
  }
  ok('5 SIGN OUT on /m/account takes this phone off the member\'s phones', beforeOut.length === 1 && Array.isArray(afterOut) && afterOut.length === 0, `before=${beforeOut.length} after=${JSON.stringify(afterOut)}`);
  await context.close();

  /* 6. The phone's question answered no. */
  const noContext = await phoneContext(browser, { allow: false });
  const noPage = await noContext.newPage();
  noPage.on('pageerror', (error) => errors.push(error.message));
  let refused = false;
  let line = '';
  try {
    await noPage.goto(`${BASE}/m/settings`, { waitUntil: 'domcontentloaded' });
    await waitState(noPage, 'off');
    await pingKey(noPage).click({ timeout: 10000 });
    await noPage.waitForFunction(() => /THE PHONE SAID NO|NOTHING WAS TURNED ON/.test(document.querySelector('[data-phone-pings] [role="status"]')?.textContent ?? ''), null, { timeout: 30000 });
    refused = (await pingState(noPage)) === 'off' && (await phonesKept(noPage)).length === 0;
    line = (await noPage.locator('[data-phone-pings] [role="status"]').textContent()) ?? '';
  } catch (error) {
    console.log(`      refused: ${error.message.split('\n')[0]}`);
  }
  ok('6 the phone\'s question answered no: stays OFF, nothing added, a line says so', refused, line);
  await noContext.close();

  /* 7. An iPhone in a browser tab. */
  const ios = await phoneContext(browser, { ua: IPHONE_UA });
  const iosPage = await ios.newPage();
  iosPage.on('pageerror', (error) => errors.push(error.message));
  let told = '';
  let noSwitch = false;
  try {
    await iosPage.goto(`${BASE}/m/settings`, { waitUntil: 'domcontentloaded' });
    const note = iosPage.locator('[data-phone-pings="home-screen-first"]');
    await note.waitFor({ timeout: 30000 });
    told = (await note.textContent()) ?? '';
    noSwitch = (await iosPage.locator('[data-phone-pings] button').count()) === 0;
  } catch (error) {
    console.log(`      iphone: ${error.message.split('\n')[0]}`);
  }
  ok('7 an iPhone in a browser tab is told to add DEBASER to its home screen first; no switch', told.includes('home screen') && noSwitch, told.slice(0, 80));
  await ios.close();

  /* 7b. Inside the DEBASER Android app (its bridge on the page; its WebView has no web pings): a line, no switch. */
  const app = await phoneContext(browser);
  await app.addInitScript(() => {
    window.debaserShell = { postMessage() {}, onmessage: null };
  });
  const appPage = await app.newPage();
  appPage.on('pageerror', (error) => errors.push(error.message));
  let appLine = '';
  let appNoSwitch = false;
  try {
    await appPage.goto(`${BASE}/m/settings`, { waitUntil: 'domcontentloaded' });
    const note = appPage.locator('[data-phone-pings="in-app"]');
    await note.waitFor({ timeout: 30000 });
    appLine = (await note.textContent()) ?? '';
    appNoSwitch = (await appPage.locator('[data-phone-pings] button').count()) === 0;
  } catch (error) {
    console.log(`      in the app: ${error.message.split('\n')[0]}`);
  }
  ok('7b inside the DEBASER app: pings come later, said in a line; no switch', appLine.includes('inside the DEBASER app, pings come later') && appNoSwitch, appLine.slice(0, 80));
  await app.close();

  /* 9. The desktop's sign-out (the one shared desktop file, AuthProvider.tsx): no ping worker there, so it does not wait. */
  const desk = await browser.newContext({ viewport: { width: 1280, height: 800 } });
  await desk.route((url) => /^https?:$/.test(url.protocol) && !/^(localhost|127\.0\.0\.1)$/.test(url.hostname), (route) => route.abort());
  await desk.addInitScript(seed, { me: ME });
  const deskPage = await desk.newPage();
  deskPage.on('pageerror', (error) => errors.push(error.message));
  let noWorker = false;
  let took = -1;
  let signedOut = false;
  try {
    await deskPage.goto(`${BASE}/account`, { waitUntil: 'domcontentloaded' });
    const out = deskPage.getByText('[ SIGN OUT ]', { exact: false }).first();
    await out.waitFor({ timeout: 120000 });
    await deskPage.waitForFunction(() => [...document.querySelectorAll('button')].some((b) => b.textContent.includes('SIGN OUT') && Object.keys(b).some((k) => k.startsWith('__reactProps'))), null, { timeout: 30000 });
    noWorker = await deskPage.evaluate(async () => (await navigator.serviceWorker.getRegistration('/sw.js')) === undefined);
    const started = Date.now();
    await out.click();
    await deskPage.waitForFunction(() => ![...document.querySelectorAll('button')].some((b) => b.textContent.includes('SIGN OUT')), null, { timeout: 30000 });
    took = Date.now() - started;
    signedOut = true;
  } catch (error) {
    console.log(`      desktop sign-out: ${error.message.split('\n')[0]}`);
  }
  ok('9 the desktop\'s SIGN OUT (no ping worker there) signs out at once, without the pings\' 3 s wait', noWorker && signedOut && took >= 0 && took < 1500, `worker=${!noWorker} took=${took} ms`);
  await desk.close();

  ok('8 no page errors', errors.length === 0, JSON.stringify(errors.slice(0, 3)));
}

(async () => {
  const vapid = await vapidPublicKey();
  const server = SERVE ? startServer(vapid) : null;
  if (!(await waitForServer())) {
    stopServer(server);
    console.error(`drive-phone-pings: no dev server at ${BASE}`);
    process.exit(2);
  }
  try {
    const browser = await chromium.launch({ executablePath: findChrome(), headless: true, args: ['--mute-audio'] });
    try {
      await steps(browser);
    } finally {
      await browser.close();
    }
  } finally {
    stopServer(server);
  }
  const failed = results.filter((r) => !r.pass).length;
  console.log(`\ndrive-phone-pings: ${results.length - failed}/${results.length} passed`);
  process.exit(failed > 0 ? 1 : 0);
})().catch((error) => {
  console.error(error);
  process.exit(1);
});
