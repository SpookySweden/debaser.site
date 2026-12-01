/*
 * R1130-42, on the real database, short: GO LIVE, END FOR EVERYBODY, GO LIVE again: the second one opens a room. The mock
 * store never refuses a write and never reads a room as it joins, so only the real one shows the fault. Offline half:
 * Temp/check-room-wipe.cjs.
 *
 *   node "<heavy-step folder>/heavy-step.cjs" QUICK --live-check -- node scripts/drive-golive-again-live.cjs --base http://localhost:<port>
 *
 * --slow <ms> holds every request the page makes to the database back that long (the live line's socket is not held),
 * to stand in for somebody far from the server; the second GO LIVE is then pressed on the green key and, if that
 * gives no room, on the player bar's key, as the visitor tester did.
 *
 * The page must be built on the live database (.env.local). Kept test account A only (password from the gitignored
 * .env.test). It writes what the keys write: A's own room is made, then ended, up to twice. The room stays private (the
 * WHO CAN JOIN step is never pressed). It deletes nothing; the ended rooms are listed at the end.
 */
const assert = require('node:assert/strict');
const { chromium } = require('playwright-core');
const { mkdirSync } = require('node:fs');
const { join } = require('node:path');
const { findChrome, installSession, signInTestAccount, testAccountClient } = require('./browser.cjs');

const args = process.argv.slice(2);
const BASE = args.includes('--base') ? args[args.indexOf('--base') + 1] : 'https://debaser.site';
const SHOTS = join('Temp', 'browse', 'golive-again');
mkdirSync(SHOTS, { recursive: true });
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const SLOW = 120000;
const started = new Date(Date.now() - 60000).toISOString();

const roomWindow = (page) => page.locator('[data-dock-window="stream"]');

async function clearTheWay(page) {
  for (const words of ['NOT NOW', '[ KEEP THESE SETTINGS ]', '[ KEEP IT PRIVATE ]']) {
    const key = page.getByText(words, { exact: false });
    if (await key.count()) await key.first().click().catch(() => undefined);
  }
}

const SLOWED = args.includes('--slow') ? Number(args[args.indexOf('--slow') + 1]) : 0;

/** The player bar's own GO LIVE: the one that stands beside the bar's QUEUE key. */
const barKey = (page) => page.locator('[data-bar-queue]:visible').first().locator('xpath=ancestor::*[.//*[@data-go-live-key]][1]').locator('[data-go-live-key]:visible').first();

/** What came of a press, watched for up to 45 s. */
async function whatCameUp(page) {
  const end = Date.now() + 45000;
  while (Date.now() < end) {
    if ((await page.locator('[data-main-room-end]').count()) > 0) return 'room';
    if ((await page.getByText('NO SUCH STREAM.', { exact: true }).count()) > 0) return 'NO SUCH STREAM.';
    const cog = roomWindow(page).locator('[data-room-settings-key]');
    if ((await cog.count()) > 0 && Date.now() > end - 30000) await cog.first().click().catch(() => undefined);
    await sleep(500);
  }
  const alerts = await page.getByRole('alert').allInnerTexts().catch(() => []);
  const asking = await page.locator('[data-go-live-window]').count();
  return `nothing in 45 s (${asking > 0 ? 'the GO LIVE window is open; ' : ''}${alerts.join(' | ').slice(0, 160)})`;
}

/** Presses /stream's GO LIVE and says what came up: a room with its cog, or the door's "no such stream". */
async function goLive(page, { load }) {
  // The tester pressed again on the page they were standing on, after END, with no reload between (a reload starts the
  // room's keeper afresh and hides the fault).
  if (load) await page.goto(`${BASE}/stream`, { waitUntil: 'domcontentloaded', timeout: SLOW });
  const key = page.locator('[data-cytube-go-live]');
  await key.waitFor({ timeout: SLOW });
  await sleep(4000);
  await clearTheWay(page);
  const was = await key.getAttribute('data-cytube-go-live');
  await key.click();
  return { was, saw: await whatCameUp(page) };
}

async function endForEverybody(page) {
  const key = page.locator('[data-main-room-end]').first();
  await key.click();
  await page.locator('[data-main-room-end="confirm"]').first().click();
  await page.locator('[data-main-room-end]').first().waitFor({ state: 'detached', timeout: 45000 });
  await sleep(6000);
}

(async () => {
  const a = await signInTestAccount('A');
  if (a.error) throw new Error(`sign-in: ${a.error}`);
  const browser = await chromium.launch({ executablePath: findChrome(), headless: true, args: ['--mute-audio', '--disable-audio-output'] });
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await context.newPage();
  await installSession(page, a);
  if (SLOWED > 0) {
    await context.route(/api\.debaser\.site/, async (route) => {
      await sleep(SLOWED);
      await route.continue().catch(() => undefined);
    });
    console.log(`  every database request of the page is held ${SLOWED} ms`);
  }
  page.on('response', (response) => {
    if (response.status() >= 400 && /watch_|rpc\//.test(response.url())) console.log(`  refused: ${response.status()} ${response.request().method()} ${response.url().replace(/^https:\/\/[^/]+/, '').split('?')[0]}`);
  });
  await page.addInitScript(() => {
    window.localStorage.setItem('debaser.tour.v2', 'done');
    window.localStorage.setItem('debaser.desk.auto.v1', '0');
  });
  // Which rooms the page read by their id, and how long after the start: a room read before it is written is what wiped it.
  const reads = new Map();
  const begun = Date.now();
  page.on('request', (request) => {
    const id = request.method() === 'GET' ? /\/rest\/v1\/watch_rooms\?.*\bid=eq\.([0-9a-f-]{36})/.exec(request.url())?.[1] : undefined;
    if (id !== undefined) reads.set(id, [...(reads.get(id) ?? []), Math.round((Date.now() - begun) / 1000)]);
  });
  page.on('pageerror', (error) => console.log(`  page error: ${error.message.slice(0, 200)}`));
  let passed = false;
  try {
    const first = await goLive(page, { load: true });
    console.log(`  first GO LIVE (key said ${first.was}): ${first.saw}`);
    assert.equal(first.saw, 'room', 'the first GO LIVE opens your room');
    await endForEverybody(page);
    console.log('  END FOR EVERYBODY: the room is ended');
    console.log(`  rooms read by id before the second press (seconds after the start): ${[...reads].map(([id, at]) => `${id.slice(0, 8)} at ${at.join(',')}`).join('; ') || 'none'}`);
    const second = await goLive(page, { load: false });
    console.log(`  second GO LIVE, the green key (said ${second.was}): ${second.saw}`);
    await page.screenshot({ path: join(SHOTS, 'second-green.png') });
    await sleep(12000);
    let barSaw = null;
    const keys = await page.locator('[data-go-live-key]').count();
    if (second.saw !== 'room' && (await barKey(page).count()) > 0) {
      await barKey(page).click({ timeout: 15000 });
      barSaw = await whatCameUp(page);
      console.log(`  then the player bar's key: ${barSaw}`);
      await page.screenshot({ path: join(SHOTS, 'second-bar.png') });
    } else console.log(`  the player bar's key was not pressed (${second.saw === 'room' ? 'a room is already open' : 'it was not there'}; ${keys} GO LIVE keys on the page)`);
    assert.equal(second.saw, 'room', 'the second GO LIVE opens a room');
    passed = true;
    await endForEverybody(page);
    console.log('  and that room is ended too');
  } catch (error) {
    console.log(`  FAIL ${error.message.split('\n')[0]}`);
    await page.screenshot({ path: join(SHOTS, 'fail.png') }).catch(() => undefined);
    process.exitCode = 1;
  } finally {
    if (!passed && (await page.locator('[data-main-room-end]').count().catch(() => 0)) > 0) {
      await endForEverybody(page).then(() => console.log('  the room left open was ended'), (error) => console.log(`  could not end the open room: ${error.message.split('\n')[0]}`));
    }
    await browser.close();
    try {
      const mine = await testAccountClient('A');
      const rows = await mine.client.from('watch_rooms').select('id, origin, privacy, ended_at, updated_at').eq('original_host_id', mine.id).gte('updated_at', started).order('updated_at');
      if (rows.error !== null) console.log(`  rooms made: could not read (${rows.error.message})`);
      else console.log(`  rooms made by this run: ${rows.data.length === 0 ? 'none' : rows.data.map((row) => `${row.id} (${row.origin}, ${row.privacy}, ${row.ended_at === null ? 'OPEN' : 'ended'})`).join('; ')}`);
      await mine.client.auth.signOut({ scope: 'local' });
    } catch (error) {
      console.log(`  rooms made: could not read (${error.message.slice(0, 160)})`);
    }
    console.log(passed ? 'GO LIVE again: ok' : 'GO LIVE again: FAILED');
  }
})().catch((error) => {
  console.log(`FAILED: ${error.message}`);
  process.exit(1);
});
