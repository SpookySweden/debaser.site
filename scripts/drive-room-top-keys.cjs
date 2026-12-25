/*
 * THE TOP KEYS REST (Luke, 2026-12-23: "make it so that the buttons on the top of a fullscreen room dissapear after the mouse
 * isnt moved for a while, and come back when it is"), in a real browser, on a local dev server with mock data only:
 *
 *   1. A video's fullscreen: the pointer at rest for 4 s, the keys along the top (VIS, CANVAS, REMOTE, BKG) are gone and take
 *      no press, and the pointer is gone with them. A move brings them back at once, and so does a key.
 *   2. They stay while the pointer is over them, while the REMOTE list is open, and while the keyboard is on one of them
 *      (Tab). A key pressed with the MOUSE and another key pressed later don't keep them up for good.
 *   3. The REMOTE view's fullscreen: the same for its own SETTINGS keys, which stay while the settings panel is open. The
 *      pointer stays there (it is how the PC is watched and worked).
 *   4. Out of fullscreen they show as before.
 *
 *   node Temp/run-mock-drive.cjs scripts/drive-room-top-keys.cjs
 *
 * The "account" is a made-up one in the browser's mock store, the video is a quiet tone the drive answers itself, and "is the
 * engine there" is answered by the drive too (as scripts/drive-room-remote-refresh.cjs does). No engine runs.
 */
const assert = require('node:assert/strict');
const { chromium } = require('playwright-core');
const { mkdirSync } = require('node:fs');
const { join } = require('node:path');
const { findChrome } = require('./browser.cjs');

const args = process.argv.slice(2);
const BASE = args.includes('--base') ? args[args.indexOf('--base') + 1] : 'http://localhost:3321';
const SHOTS = join('Temp', 'shots', 'room-top-keys');
mkdirSync(SHOTS, { recursive: true });

/** A quiet tone as a WAV file (8 kHz, 8-bit mono): three minutes, so the room has something on for the whole drive. */
function tone(seconds, pitch) {
  const rate = 8000;
  const samples = rate * seconds;
  const header = Buffer.alloc(44);
  header.write('RIFF', 0);
  header.writeUInt32LE(36 + samples, 4);
  header.write('WAVEfmt ', 8);
  header.writeUInt32LE(16, 16);
  header.writeUInt16LE(1, 20);
  header.writeUInt16LE(1, 22);
  header.writeUInt32LE(rate, 24);
  header.writeUInt32LE(rate, 28);
  header.writeUInt16LE(1, 32);
  header.writeUInt16LE(8, 34);
  header.write('data', 36);
  header.writeUInt32LE(samples, 40);
  const body = Buffer.alloc(samples);
  for (let i = 0; i < samples; i += 1) body[i] = 128 + Math.round(6 * Math.sin((2 * Math.PI * pitch * i) / rate));
  return Buffer.concat([header, body]);
}
const LONG = tone(180, 220);
const SOUND = 'https://drive-media.example.org/room-top-keys';

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
let passed = 0;
let failed = 0;
const pass = (what) => {
  passed += 1;
  console.log(`  ok  ${what}`);
};

const SEED = `(() => {
  try {
    const kept = JSON.parse(localStorage.getItem('debaser.auth.mock.v1') ?? '{"users":[],"bannedIds":[]}');
    if (!kept.sessionUserId) {
      const user = { id: 'drive-user', email: 'test-drive@debaser.site', displayName: 'TEST DRIVE', createdAt: new Date().toISOString(), salt: '', secretHash: '', hidden: true };
      localStorage.setItem('debaser.auth.mock.v1', JSON.stringify({ ...kept, users: [...(kept.users ?? []).filter((held) => held.id !== user.id), user], sessionUserId: user.id }));
    }
    const items = JSON.parse(localStorage.getItem('debaser.media.items.v1') ?? '[]').filter((held) => held.id !== 'top-keys-video');
    items.push({ id: 'top-keys-video', kind: 'video', bucket: '', path: '', src: '${SOUND}/one.wav', sha256: 'top-keys-video', bytes: 1, mime: 'video/webm', length: '3:00', title: 'TOP KEYS VIDEO', credit: 'THE DRIVE', tags: [], source: 'upload', uploadedBy: null, uploadedByLabel: 'THE DRIVE', createdAt: new Date().toISOString() });
    localStorage.setItem('debaser.media.items.v1', JSON.stringify(items));
    localStorage.setItem('debaser-companion', JSON.stringify({ computer: false, phone: false }));
  } catch {}
})()`;

const ROOM = '[data-dock-window="stream"]';
const VIS = '[data-room-corner-keys] [data-visualiser-toggle]';
const REMOTE = '[data-room-corner-keys] [data-screen-toggle]';
const BKG = '[data-stage-bkg]';
const SETTINGS = '[data-screen-settings-key]';
/** A spot over the picture with nothing on it. */
const CLEAR = { x: 620, y: 520 };

/** How a key inside the fullscreen box shows: the opacity it ends up with, and whether it takes a press. */
const look = (page, selector) =>
  page.evaluate((s) => {
    const key = document.fullscreenElement?.querySelector(s) ?? null;
    if (key === null) return null;
    let opacity = 1;
    for (let el = key; el !== null; el = el.parentElement) opacity *= Number(getComputedStyle(el).opacity);
    return { seen: opacity > 0.05, press: getComputedStyle(key).pointerEvents !== 'none' };
  }, selector);
const pointerGone = (page) => page.evaluate(({ x, y }) => getComputedStyle(document.elementFromPoint(x, y)).cursor === 'none', CLEAR);

async function assertShown(page, keys, what) {
  for (const key of keys) {
    const state = await look(page, key);
    assert.ok(state !== null && state.seen && state.press, `${what}: ${key} shows and takes a press (${JSON.stringify(state)})`);
  }
}
async function assertGone(page, keys, what) {
  for (const key of keys) {
    const state = await look(page, key);
    assert.ok(state !== null && !state.seen && !state.press, `${what}: ${key} is gone and takes no press (${JSON.stringify(state)})`);
  }
}
const moveTo = async (page, spot) => {
  await page.mouse.move(spot.x - 8, spot.y - 8);
  await page.mouse.move(spot.x, spot.y);
};
const middleOf = async (page, selector) => {
  const box = await page.locator(selector).first().boundingBox();
  return { x: box.x + box.width / 2, y: box.y + box.height / 2 };
};
async function goFull(page) {
  await page.locator('[data-room-full="enter"]:visible').first().click();
  await page.waitForFunction(() => document.fullscreenElement !== null, null, { timeout: 10000 });
  await sleep(400);
}
async function leaveFull(page) {
  await page.evaluate(() => document.fullscreenElement && document.exitFullscreen());
  await page.waitForFunction(() => document.fullscreenElement === null, null, { timeout: 10000 });
  await sleep(400);
}

(async () => {
  const browser = await chromium.launch({ executablePath: findChrome(), headless: true, args: ['--autoplay-policy=no-user-gesture-required', '--mute-audio', '--disable-audio-output'] });
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  await context.addInitScript(SEED);
  await context.route(/supabase\.(co|in)|api\.debaser\.site/, (route) => route.abort());
  await context.route(/drive-media\.example\.org/, (route) => {
    const range = /bytes=(\d+)-(\d*)/.exec(route.request().headers().range ?? '');
    const headers = { 'Access-Control-Allow-Origin': '*', 'Accept-Ranges': 'bytes' };
    if (range === null) return route.fulfill({ status: 200, contentType: 'audio/wav', headers, body: LONG });
    const from = Number(range[1]);
    const to = range[2] === '' ? LONG.length - 1 : Math.min(Number(range[2]), LONG.length - 1);
    return route.fulfill({ status: 206, contentType: 'audio/wav', headers: { ...headers, 'Content-Range': `bytes ${from}-${to}/${LONG.length}` }, body: LONG.subarray(from, to + 1) });
  });
  // "Is the engine there?" answered yes for THE PC only, so the REMOTE view can be chosen with no engine running.
  await context.route(/\/api\/screens\//, (route) => {
    const url = new URL(route.request().url());
    if (url.pathname === '/api/screens/host' && !url.search.includes('server')) return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ available: true, settings: null, drive: false }) });
    return route.fulfill({ status: 404, contentType: 'application/json', body: '{}' });
  });
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  const step = async (what, run) => {
    try {
      await run();
      pass(what);
    } catch (error) {
      failed += 1;
      console.log(`  FAIL ${what}: ${error.message.split('\n')[0]}`);
    }
  };
  const TOP = [VIS, REMOTE, BKG];

  try {
    await page.goto(`${BASE}/files?kind=video`, { waitUntil: 'domcontentloaded' });
    await page.waitForSelector('[data-bar-queue], [data-stream-bar]', { timeout: 120000 });
    for (const words of ['NOT NOW', '[ KEEP THESE SETTINGS ]']) {
      const key = page.getByText(words, { exact: false });
      if (await key.count()) await key.first().click().catch(() => undefined);
    }
    await sleep(800);
    await page.waitForFunction(() => {
      if (document.querySelector('button[aria-label=\'Play "TOP KEYS VIDEO" here\']') !== null) return true;
      const shut = [...document.querySelectorAll('button[aria-expanded="false"]')];
      (shut.find((b) => b.textContent.includes('TOP KEYS VIDEO')) ?? shut.find((b) => b.textContent.includes('[+] VIDEOS')))?.click();
      return false;
    }, null, { timeout: 60000, polling: 500 });
    await page.evaluate(() => document.querySelector('button[aria-label=\'Play "TOP KEYS VIDEO" here\']').click());
    await page.waitForSelector(`${ROOM} video[data-watch-video]`, { timeout: 60000 });
    await sleep(2000);

    console.log('1. A VIDEO IN FULLSCREEN');
    await goFull(page);
    await step('the keys show as fullscreen starts', async () => {
      await moveTo(page, CLEAR);
      await assertShown(page, TOP, 'on entering');
    });
    await step('the pointer at rest for 4 s: the top keys and the pointer are gone', async () => {
      await moveTo(page, CLEAR);
      await sleep(4000);
      await page.screenshot({ path: join(SHOTS, '1-rested.png') });
      await assertGone(page, TOP, 'at rest');
      assert.ok(await pointerGone(page), 'the pointer is hidden with them');
    });
    await step('a move brings them and the pointer back at once', async () => {
      await moveTo(page, { x: CLEAR.x + 40, y: CLEAR.y });
      await sleep(100);
      await page.screenshot({ path: join(SHOTS, '1-moved.png') });
      await assertShown(page, TOP, 'after a move');
      await moveTo(page, CLEAR);
      assert.ok(!(await pointerGone(page)), 'the pointer is back');
    });
    await step('at rest again, a key brings them back', async () => {
      await sleep(4000);
      await assertGone(page, TOP, 'at rest again');
      await page.keyboard.press('Shift');
      await sleep(100);
      await assertShown(page, TOP, 'after a key');
    });

    console.log('2. WHEN THEY STAY');
    await step('the pointer resting on a top key keeps them, and the pointer', async () => {
      await moveTo(page, await middleOf(page, VIS));
      await sleep(4000);
      await assertShown(page, TOP, 'pointer on VIS');
      assert.equal(await page.evaluate(() => getComputedStyle(document.fullscreenElement.querySelector('[data-visualiser-toggle]')).cursor === 'none'), false, 'the pointer is seen over the key');
    });
    await step('the pointer resting on BKG keeps them', async () => {
      await moveTo(page, await middleOf(page, BKG));
      await sleep(4000);
      await assertShown(page, TOP, 'pointer on BKG');
    });
    await step('a key reached with Tab keeps them', async () => {
      await moveTo(page, CLEAR);
      await page.evaluate((s) => document.fullscreenElement.querySelector(s).focus(), VIS);
      await page.keyboard.press('Tab');
      assert.ok(await page.evaluate(() => document.activeElement.closest('[data-room-corner-keys]') !== null), 'Tab moved along the corner keys');
      await sleep(4000);
      await assertShown(page, TOP, 'keyboard on a top key');
    });
    await step('a key pressed with the MOUSE, then any other key, does not keep them for good', async () => {
      await page.locator(BKG).click();
      await page.locator(BKG).click();
      await moveTo(page, CLEAR);
      await page.keyboard.press('Shift');
      await sleep(4000);
      await assertGone(page, TOP, 'after a mouse press and a later key');
    });
    await step('the REMOTE list open keeps them', async () => {
      await moveTo(page, CLEAR);
      await page.locator(REMOTE).click();
      await page.waitForSelector('[data-remote-choices]', { timeout: 5000 });
      await moveTo(page, CLEAR);
      await sleep(4000);
      await assertShown(page, [VIS, BKG], 'the list open');
      await page.locator(REMOTE).click();
      await page.waitForSelector('[data-remote-choices]', { state: 'detached', timeout: 5000 });
    });

    console.log('3. THE REMOTE VIEW IN FULLSCREEN');
    await leaveFull(page);
    await step('out of fullscreen the keys show as before, 4 s at rest or not', async () => {
      await page.mouse.move(5, 5);
      await sleep(4000);
      const state = await page.evaluate((s) => {
        const key = document.querySelector(s);
        if (key === null) return null;
        let opacity = 1;
        for (let el = key; el !== null; el = el.parentElement) opacity *= Number(getComputedStyle(el).opacity);
        return { opacity, press: getComputedStyle(key).pointerEvents };
      }, `${ROOM} [data-visualiser-toggle]`);
      assert.ok(state !== null && state.opacity === 1 && state.press !== 'none', `VIS shows out of fullscreen (${JSON.stringify(state)})`);
    });
    await page.locator(`${ROOM} [data-screen-toggle="off"]`).first().click();
    await page.locator('[data-remote-choice="engine"]').click();
    await page.waitForSelector(`${ROOM} [data-room-screen]`, { timeout: 15000 });
    await goFull(page);
    await step("the REMOTE view's keys go at rest, and the pointer stays", async () => {
      await moveTo(page, CLEAR);
      await assertShown(page, [VIS, SETTINGS], 'moving');
      await sleep(4000);
      await page.screenshot({ path: join(SHOTS, '3-remote-rested.png') });
      await assertGone(page, [VIS, SETTINGS], 'at rest');
      assert.ok(!(await pointerGone(page)), 'the pointer is never hidden over the remote view');
    });
    await step('its SETTINGS open keeps the keys', async () => {
      await moveTo(page, CLEAR);
      await page.locator(SETTINGS).click();
      await page.waitForSelector('[data-screen-panel]', { timeout: 5000 });
      await moveTo(page, CLEAR);
      await sleep(4000);
      await assertShown(page, [VIS, SETTINGS], 'settings open');
    });

    assert.deepEqual(errors, [], `no errors on the page (${errors.join(' | ')})`);
  } finally {
    await browser.close();
  }
  console.log(`\nPASSED ${passed}${failed ? `, FAILED ${failed}` : ''}`);
  process.exit(failed ? 1 : 0);
})().catch((error) => {
  console.error(error);
  process.exit(1);
});
