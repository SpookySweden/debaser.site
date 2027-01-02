/* eslint-disable @typescript-eslint/no-require-imports */
/*
 * A room's own link (`/forum?join=<secret>`), opened against a LOCAL mock dev server only:
 *   node Temp/run-mock-drive.cjs scripts/drive-room-link.cjs
 *   bash Temp/room-link-silent.sh    the sign-in itself never answers
 *   NEXT_PUBLIC_GUESTS_BY_LINK=1 node Temp/run-mock-drive.cjs scripts/drive-room-link.cjs --guests    somebody without an account comes in by it, under a name
 *
 * On a phone it opens the phone's own room, on the record (/m/disc) and in the older phone view (/m); on a desktop the room's window.
 * Somebody with an account comes in; signed out it says to log in; a wrong link and one cut short say so in one line, with a way on;
 * with no signal it says the room could not be reached, and TRY AGAIN comes in by the same link; an account is never shown LOG IN on the way;
 * the secret does not stay in the address, back does not return to it, and nothing the page asks another site for carries it.
 * Pictures: Temp/shots/room-link/. Everybody in them is made up.
 */
const { mkdirSync } = require('node:fs');
const { join } = require('node:path');
const { phone, until, sleep, ok, sideways, results, errors, args, findChrome, chromium } = require('./drive-disc.cjs');

const BASE = (args.includes('--base') ? args[args.indexOf('--base') + 1] : 'http://localhost:3362').replace(/\/$/, '');
const SHOTS = join(__dirname, '..', 'Temp', 'shots', 'room-link');
mkdirSync(SHOTS, { recursive: true });
const SECRET = 'a1b2c3d4'.repeat(8);
const ROOM = 'room-by-link';

/** One private room of somebody else's, and its link, in the mock's own tables. */
const room = ([id, secret]) => {
  if (window.location.protocol !== 'http:' || window.localStorage.getItem('debaser.watch.v1') !== null) return;
  const at = new Date().toISOString();
  const host = { userId: 'drive-host', label: 'NIGHT OWL' };
  window.localStorage.setItem('debaser.watch.v1', JSON.stringify({
    rooms: [{ id, originalHostId: host.userId, originalHostLabel: host.label, hostId: host.userId, forumThreadId: null, currentEntryId: null, positionSeconds: 0, isPlaying: false, startedAt: at, updatedAt: at, endedAt: null, origin: 'music', isPublic: false, privacy: 'private', clearedAt: null, name: null, topic: null, addMode: 'anyone', guestsCanTalk: true }],
    queue: [], messages: [], crowns: [], members: [{ roomId: id, ...host, removedAt: null }], passwords: {}, attempts: [], privateRows: [], links: { [id]: secret },
  }));
};
const members = (page) => page.evaluate((id) => (JSON.parse(localStorage.getItem('debaser.watch.v1') ?? '{}').members ?? []).filter((row) => row.roomId === id && row.removedAt === null).length, ROOM);
const address = (page) => page.evaluate(() => location.pathname + location.search);

async function visit(browser, { name, signedIn, desk = false, older = false, link, want, signal = true }) {
  const held = desk ? null : await phone(browser, { signedIn });
  let { context, page } = held ?? {};
  if (desk) {
    // The same made-up people as the phone's, on a desktop.
    const seeded = await phone(browser, { signedIn });
    await seeded.page.goto(`${BASE}/m/disc`, { waitUntil: 'domcontentloaded' });
    const state = await seeded.context.storageState();
    await seeded.context.close();
    context = await browser.newContext({ viewport: { width: 1440, height: 900 }, storageState: { ...state, cookies: [] } });
    page = await context.newPage();
    page.setDefaultTimeout(30000);
    page.on('pageerror', (error) => errors.push(error.message));
  }
  await context.addInitScript(room, [ROOM, SECRET]);
  // Whether there is a signal, and every state the question was in on its way.
  await context.addInitScript((on) => {
    window.signal = on;
    Object.defineProperty(navigator, 'onLine', { configurable: true, get: () => window.signal });
    window.joinSaid = [];
    new MutationObserver(() => {
      const box = document.querySelector('[data-phone-join], [data-join-by-link]');
      const said = box?.getAttribute('data-phone-join') ?? box?.getAttribute('data-join-by-link') ?? null;
      if (said !== null && window.joinSaid.at(-1) !== said) window.joinSaid.push(said);
    }).observe(document, { subtree: true, childList: true, attributes: true, attributeFilter: ['data-phone-join', 'data-join-by-link'] });
  }, signal);
  if (older) await context.addCookies([{ name: 'debaser-layout', value: 'phone-always', url: BASE }]);
  const told = [];
  page.on('request', (request) => { if (!request.url().startsWith(BASE) && `${request.url()} ${request.headers().referer ?? ''} ${request.postData() ?? ''}`.includes(SECRET)) told.push(request.url()); });
  await page.goto(`${BASE}/forum?join=${link}`, { waitUntil: 'domcontentloaded' });
  const there = await page.waitForSelector(want, { timeout: 90000 }).then(() => true, () => false);
  await sleep(1200);
  await page.screenshot({ path: join(SHOTS, `${name}.png`) });
  ok(`${name}: as it should be`, there, `${want} at ${(await address(page)).slice(0, 40)}`);
  ok(`${name}: nobody else is told the secret`, told.length === 0, told[0] ?? '');
  return { context, page };
}

/**
 * The sign-in itself never answers (--silent, with --base: a server of its own, on the real sign-in, whose address nobody answers).
 * A session lies in the browser that does not say whose it is, so nobody knows who this is: that ends in words too, and TRY AGAIN opens the link again.
 */
async function silent(browser) {
  for (const desk of [false, true]) {
    const kind = desk ? 'desk' : 'phone';
    const context = await browser.newContext(desk ? { viewport: { width: 1440, height: 900 } } : { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, userAgent: 'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Mobile Safari/537.36' });
    const page = await context.newPage();
    await page.route(/nobody\.supabase\.co/, () => {});
    await page.addInitScript(() => {
      localStorage.setItem('sb-nobody-auth-token', JSON.stringify({ access_token: 'a.b.c', refresh_token: 'd', token_type: 'bearer', expires_in: 3600, expires_at: Math.floor(Date.now() / 1000) + 3600 }));
    });
    await page.goto(`${BASE}/forum?join=${SECRET}`, { waitUntil: 'domcontentloaded' });
    const at = desk ? 'data-join-by-link' : 'data-phone-join';
    ok(`${kind}, the sign-in silent: it asks first`, await page.waitForSelector(`[${at}="asking"]`, { timeout: 90000 }).then(() => true, () => false));
    ok(`${kind}, the sign-in silent: then it says the room could not be reached`, await page.waitForSelector(`[${at}="lost"]`, { timeout: 40000 }).then(() => true, () => false));
    await page.screenshot({ path: join(SHOTS, `${kind}-silent.png`) });
    await page.locator('[data-join-again]').click();
    ok(`${kind}, the sign-in silent: TRY AGAIN asks again`, await page.waitForSelector(`[${at}="asking"]`, { timeout: 60000 }).then(() => true, () => false));
    await context.close();
  }
}

/** No signal when the link is opened: the room could not be reached, which is not the link's fault, and TRY AGAIN with the signal back is in. */
async function lost(browser, { kind, desk = false, older = false, inside }) {
  const at = desk ? 'data-join-by-link' : 'data-phone-join';
  const { context, page } = await visit(browser, { name: `${kind}-no-signal`, signedIn: true, desk, older, link: SECRET, want: `[${at}="lost"]`, signal: false });
  ok(`${kind}, no signal: nobody is in, and the link is not called dead`, (await members(page)) === 1 && (await page.locator(`[${at}="dead"]`).count()) === 0);
  if (!desk) {
    const high = await page.locator('[data-join-again]').evaluate((on) => on.offsetHeight);
    ok(`${kind}, no signal: TRY AGAIN is a thumb high`, high >= 44, `${high}`);
  }
  await page.locator('[data-join-again]').click();
  await sleep(600);
  ok(`${kind}, no signal: still none, it says so again`, await until(async () => (await page.locator(`[${at}="lost"]`).count()) === 1, 8000));
  await page.evaluate(() => { window.signal = true; });
  await page.locator('[data-join-again]').click();
  ok(`${kind}, the signal back: TRY AGAIN is in the room`, await page.waitForSelector(inside, { timeout: 60000 }).then(() => true, () => false));
  const seen = await page.evaluate(() => window.joinSaid);
  ok(`${kind}: an account is never shown LOG IN on the way`, seen.includes('asking') && !seen.includes('signed-out') && !seen.includes('dead'), seen.join(' '));
  await context.close();
}

/** Somebody without an account: a name, and they are in, on a phone and on a desktop; a wrong link lets nobody in and is never asked a name for nothing twice. */
async function guests(browser) {
  for (const kind of ['phone', 'older-phone', 'desk']) {
    const desk = kind === 'desk';
    const older = kind === 'older-phone';
    const asks = desk ? '[data-join-by-link="signed-out"] [data-guest-name]' : '[data-phone-join="who"] [data-guest-name]';
    const came = await visit(browser, { name: `guest-${kind}-asked`, signedIn: false, desk, older, link: SECRET, want: asks });
    ok(`guest, ${kind}: nobody is in before they say a name`, (await members(came.page)) === 1);
    await came.page.locator('[data-guest-name]').fill('admin');
    await came.page.locator('[data-guest-name-save]').click();
    ok(`guest, ${kind}: a name of the house is refused, in words`, await until(async () => (await came.page.locator('[data-guest-name-fault]').count()) === 1, 8000));
    await came.page.locator('[data-guest-name]').fill('Moth');
    await came.page.locator('[data-guest-name-save]').click();
    const inside = desk ? '[data-dock-window="stream"]' : `[data-phone-room="${ROOM}"] .phone-room-body`;
    ok(`guest, ${kind}: in the room`, await came.page.waitForSelector(inside, { timeout: 60000 }).then(() => true, () => false));
    await sleep(1200);
    await came.page.screenshot({ path: join(SHOTS, `guest-${kind}-in.png`) });
    const label = await came.page.evaluate((id) => (JSON.parse(localStorage.getItem('debaser.watch.v1') ?? '{}').members ?? []).filter((row) => row.roomId === id).map((row) => row.label).join(), ROOM);
    ok(`guest, ${kind}: under the name they typed`, label === 'NIGHT OWL,Moth [GUEST]', label);
    ok(`guest, ${kind}: no secret in the address`, !came.page.url().includes('join='), came.page.url().slice(0, 60));
    await came.page.goto(`${BASE}/forum?join=${'f'.repeat(64)}`, { waitUntil: 'domcontentloaded' });
    ok(`guest, ${kind}: a wrong link says so, and asks no name again`, await came.page.waitForSelector(desk ? '[data-join-by-link="dead"]' : '[data-phone-join="dead"]', { timeout: 60000 }).then(() => true, () => false));
    await came.context.close();
  }
}

(async () => {
  const browser = await chromium.launch({ executablePath: findChrome(), headless: true, args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  try {
    if (args.includes('--silent')) await silent(browser);
    else if (args.includes('--guests')) await guests(browser);
    else for (const older of [false, true]) {
      const kind = older ? 'older-phone' : 'phone';
      const at = older ? '/m' : '/m/disc';
      const inside = await visit(browser, { name: `${kind}-in`, signedIn: true, older, link: SECRET, want: `[data-phone-room="${ROOM}"] .phone-room-body` });
      ok(`${kind}: the phone's own room, and no secret in the address`, (await address(inside.page)) === `${at}/room/${ROOM}`, await address(inside.page));
      ok(`${kind}: they belong to it`, (await members(inside.page)) === 2);
      ok(`${kind}: no desktop window over it`, (await inside.page.locator('[data-dock-window="stream"], [data-join-by-link]').count()) === 0);
      ok(`${kind}: nothing wider than the phone`, (await sideways(inside.page)) <= 0, `${await sideways(inside.page)}`);
      await inside.page.goBack().catch(() => null);
      await sleep(1500);
      ok(`${kind}: back does not return to the link`, !inside.page.url().includes('join='), inside.page.url().slice(0, 60));
      await inside.context.close();

      await lost(browser, { kind, older, inside: `[data-phone-room="${ROOM}"] .phone-room-body` });

      const out = await visit(browser, { name: `${kind}-signed-out`, signedIn: false, older, link: SECRET, want: '[data-phone-join="signed-out"]' });
      ok(`${kind}: signed out, nobody is let in`, (await members(out.page)) === 1);
      await out.page.locator('[data-phone-join] a').click();
      ok(`${kind}: LOG IN goes to ACCOUNT`, await until(async () => (await address(out.page)).startsWith(`${at}/account`), 20000), await address(out.page));
      await out.context.close();

      for (const [what, link] of [['wrong', 'f'.repeat(64)], ['cut-short', SECRET.slice(0, 20)]]) {
        const dead = await visit(browser, { name: `${kind}-${what}`, signedIn: what === 'wrong', older, link, want: '[data-phone-join="dead"]' });
        ok(`${kind}, ${what}: nobody is let in`, (await members(dead.page)) === 1);
        // (Its own height: the box on the screen is a little smaller while the screen still slides in.)
        const high = await dead.page.locator('[data-phone-join] a').evaluate((on) => on.offsetHeight);
        ok(`${kind}, ${what}: the way on is a thumb high`, high >= 44, `${high}`);
        await dead.page.locator('[data-phone-join] a').click();
        ok(`${kind}, ${what}: and leads to the open rooms`, await until(async () => (await address(dead.page)) === `${at}/stream`, 20000), await address(dead.page));
        await dead.context.close();
      }
    }
    if (!args.includes('--guests') && !args.includes('--silent')) {
    const desk = await visit(browser, { name: 'desk-in', desk: true, signedIn: true, link: SECRET, want: '[data-dock-window="stream"]' });
    ok('desk: the room\'s window over the board, and no secret in the address', (await address(desk.page)) === '/forum' && (await members(desk.page)) === 2, await address(desk.page));
    await desk.context.close();
    await lost(browser, { kind: 'desk', desk: true, inside: '[data-dock-window="stream"]' });
    await (await visit(browser, { name: 'desk-signed-out', desk: true, signedIn: false, link: SECRET, want: '[data-join-by-link="signed-out"]' })).context.close();
    await (await visit(browser, { name: 'desk-wrong', desk: true, signedIn: true, link: 'f'.repeat(64), want: '[data-join-by-link="dead"]' })).context.close();
    await (await visit(browser, { name: 'desk-cut-short', desk: true, signedIn: false, link: SECRET.slice(0, 20), want: '[data-join-by-link="dead"]' })).context.close();
    }
  } catch (error) {
    ok('the run came to its end', false, String(error.stack ?? error.message).split('\n').slice(0, 5).join(' '));
  }
  ok('no page errors', errors.length === 0, `${errors.slice(0, 2).join(' | ')}`);
  await browser.close();
  console.log(`${results.filter(Boolean).length} of ${results.length}`);
  process.exit(results.every(Boolean) ? 0 : 1);
})();
