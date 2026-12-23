/*
 * Drives Luke's list-4 room window items (ROOMUI, 2026-11-16) in a real browser, on a local dev server with mock data only:
 *
 *   1. Your room opens smaller than the page, in the upper corner; its title line has [ _ ] [ □ ] [ × ]; [ □ ] fills the
 *      page (above the bar) and, pressed again, puts it back to the same box.
 *   3. Fullscreen on the blank screen (BOOKS / VIDEO / MUSIC): [ EXIT ] is on the bar, and it leaves fullscreen.
 *   2. The embedded players' own controls: a Vimeo video is made with `controls: false` (Vimeo's script is answered here by a
 *      stand-in that records what it is asked, so no Vimeo account or network is needed), and the room's own keys drive it;
 *      a PeerTube player is asked for no title, warning or PeerTube link.
 *   4. Folding the room ([ _ ]): its key above the player says PRIVATE and the bar is the room's; after a reload it comes
 *      back folded with both, paused; after END ROOM a reload brings nothing back.
 *   5. An Internet Archive video (filed as the Archive's embed) plays as its own file in the room's player with the room's
 *      keys, and fullscreen keeps the background; an item whose listing cannot be read keeps the Archive's player. The
 *      site's own series route and the file are answered here, so the Archive is never asked.
 *
 *   6. The room window fits its picture: by itself when a 16:9 video gives way to a 4:3 one, in a few hard steps (sampled);
 *      after a hand resize it still fits whatever comes on next (a new shape, the same shape again) and when it is unfolded,
 *      as if [ FIT ] were pressed (Luke, 2026-11-20); a maximised window stays so; one jump under reduced motion. The 4:3
 *      clip is made in the browser at the start.
 *   7. [ □ ] fills the whole page down to the bar, even with a companion out (it asks the room for room above itself), at
 *      Luke's 3440x1440 and a laptop's 1366x768; the bar still works; [ ❐ ] puts it back.
 *
 *   8. The room window's title line (Luke, 2026-12-06, R1206-04): VIS, CANVAS (REMOTE and DEVICES when they show) and the new
 *      [ CHAT ] right after the room's name, no ruled lines; CHAT folds the chat column away and a reload keeps it; full screen
 *      keeps VIS and CANVAS in the picture's corner.
 *
 *   9. That line in a narrow window (600 and 560 wide, with VIS, CANVAS, REMOTE, DEVICES, CHAT and the cog all there): the
 *      window's own keys, and every key, are inside it and can be pressed, and the name keeps its place; [ FIT ] there leaves
 *      no bars. (REMOTE: "is the engine there?" is answered here. DEVICES: a second tab of the same account.)
 *  10. Folded, [ CHAT ] counts what others say ([ CHAT 2 ], filled, said in its name), over a reload too; unfolding clears it
 *      and shows the newest line.
 *  11. No ruled line after the keys in DITHERED, BEVEL and RISOGRAPH either, which draw that line their own way.
 *  12. The count's two faults (2026-12-22): lines that arrive while the chat is open but cannot be seen (the page in the background, the
 *      room window folded) are not read, and the phone's room (no CHAT key) reads lines as the desktop's open chat does, so they do not
 *      come back as new. The background page is made by overriding document.visibilityState: no second browser window is used.
 *
 *   node scripts/drive-roomui.cjs --base http://localhost:3317 [--only 1,3,2,4,5,6,7,8,9,10,11,12] [--keep-going]
 * --keep-going: a claim of steps 9 to 11 that fails is printed as RED and the next one still runs (the run fails at its end).
 *
 * Start the server with Temp/browse/dev-mock-rooms.cjs (every data source on mock, Supabase empty): nothing reaches the
 * live database, and the "account" is a made-up one in the browser's mock store. From the network it asks only a
 * five-second public test video. Chrome is started with --disable-audio-output (a headless Chrome's media clock froze on
 * the desktop's own sound output, 2026-11-16).
 */
const assert = require('node:assert/strict');
const { chromium } = require('playwright-core');
const { mkdirSync } = require('node:fs');
const { join } = require('node:path');
const { findChrome } = require('./browser.cjs');

const args = process.argv.slice(2);
const opt = (name, fallback) => (args.includes(name) ? args[args.indexOf(name) + 1] : fallback);
const BASE = opt('--base', 'http://localhost:3317');
const ONLY = opt('--only', null);
const wants = (item) => ONLY === null || ONLY.split(',').includes(String(item));
const KEEP_GOING = args.includes('--keep-going');
const SHOTS = join('Temp', 'browse', 'roomui');
mkdirSync(SHOTS, { recursive: true });
const VIDEO = 'https://interactive-examples.mdn.mozilla.net/media/cc0-videos/flower.webm';
const VIMEO = 'https://vimeo.com/76979871';
const PEERTUBE = 'https://framatube.org/videos/embed/9c9de5e8-0a1e-484a-b099-e80766180a6d';
const ROOM = '[data-dock-window="stream"]';
/** Item 5: an Archive embed whose listing the drive answers with one test file, and one whose listing fails. */
const ARCHIVE_EMBED = 'https://archive.org/embed/debaser-drive-ia';
const ARCHIVE_FILE = 'https://archive.org/download/debaser-drive-ia/clip.webm';
const ARCHIVE_UNREADABLE = 'https://archive.org/embed/debaser-drive-unreadable';
/** ...and one whose first read is refused for now (503) and second answered. */
const ARCHIVE_FLAKY = 'https://archive.org/embed/debaser-drive-flaky';
const ARCHIVE_FLAKY_FILE = 'https://archive.org/download/debaser-drive-flaky/clip.webm';
/** Item 6: a 4:3 clip, made in the browser at the start and served here (never fetched from anywhere). */
const FOUR_THREE = 'https://interactive-examples.mdn.mozilla.net/media/debaser-drive/four-three.webm';

/** Records a six-second 320x240 clip with a moving picture in a page of its own, as webm bytes. */
async function makeFourThree(context) {
  const maker = await context.newPage();
  await maker.setContent('<canvas id="c" width="320" height="240"></canvas>');
  const clip = await maker.evaluate(async () => {
    const canvas = document.getElementById('c');
    const pen = canvas.getContext('2d');
    let t = 0;
    const paint = () => {
      pen.fillStyle = '#7a8ea0';
      pen.fillRect(0, 0, 320, 240);
      pen.fillStyle = '#f2e9c8';
      pen.fillRect(20 + ((t * 9) % 200), 60, 80, 80);
    };
    paint();
    const recorder = new MediaRecorder(canvas.captureStream(20), { mimeType: 'video/webm;codecs=vp8' });
    const parts = [];
    recorder.ondataavailable = (event) => parts.push(event.data);
    const timer = setInterval(() => {
      t += 1;
      paint();
    }, 50);
    recorder.start();
    await new Promise((resolve) => setTimeout(resolve, 6000));
    const stopped = new Promise((resolve) => (recorder.onstop = resolve));
    recorder.stop();
    await stopped;
    clearInterval(timer);
    const bytes = new Uint8Array(await new Blob(parts, { type: 'video/webm' }).arrayBuffer());
    let binary = '';
    for (let at = 0; at < bytes.length; at += 0x8000) binary += String.fromCharCode.apply(null, bytes.subarray(at, at + 0x8000));
    return btoa(binary);
  });
  await maker.close();
  return Buffer.from(clip, 'base64');
}

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
let passed = 0;
const pass = (what) => {
  passed += 1;
  console.log(`  ok  ${what}`);
};
/** One claim of steps 9 to 11: passed, or (with --keep-going) printed as RED so one run shows every claim that fails. */
const red = [];
async function claim(what, prove) {
  try {
    await prove();
  } catch (error) {
    if (!KEEP_GOING) throw error;
    red.push(what);
    console.log(`  RED ${what}\n        ${error.message.split('\n')[0]}`);
    return;
  }
  pass(what);
}

const SEED = `(() => {
  try {
    const kept = JSON.parse(localStorage.getItem('debaser.auth.mock.v1') ?? '{"users":[],"bannedIds":[]}');
    if (!kept.sessionUserId) {
      const user = { id: 'drive-user', email: 'test-drive@debaser.site', displayName: 'TEST DRIVE', createdAt: new Date().toISOString(), salt: '', secretHash: '', hidden: true };
      localStorage.setItem('debaser.auth.mock.v1', JSON.stringify({ ...kept, users: [...(kept.users ?? []).filter((held) => held.id !== user.id), user], sessionUserId: user.id }));
      // A new account's PRIVACY window opens in front of the room's lower right corner, where step 6 takes hold of it: already seen.
      const store = JSON.parse(localStorage.getItem('debaser.profile.mock.v1') ?? '{"version":1,"profiles":{}}');
      localStorage.setItem('debaser.profile.mock.v1', JSON.stringify({ ...store, profiles: { ...store.profiles, [user.id]: { userId: user.id, displayName: user.displayName, privacySeen: true, updatedAt: user.createdAt } } }));
    }
    const items = JSON.parse(localStorage.getItem('debaser.media.items.v1') ?? '[]');
    if (!items.some((item) => item.id === 'drive-video')) {
      items.push({ id: 'drive-video', kind: 'video', bucket: '', path: '', src: '${VIDEO}', sha256: 'drive-video', bytes: 1, mime: 'video/webm', length: '0:05', title: 'DRIVE VIDEO', credit: 'THE DRIVE', tags: [], source: 'upload', uploadedBy: null, uploadedByLabel: 'THE DRIVE', createdAt: new Date().toISOString() });
      localStorage.setItem('debaser.media.items.v1', JSON.stringify(items));
    }
  } catch {}
})()`;

/** Vimeo's player script, answered here: a stand-in player that records the options it is made with and plays on request. */
const VIMEO_STAND_IN = `(() => {
  window.__vimeoOptions = window.__vimeoOptions || [];
  class Player {
    constructor(element, options) {
      window.__vimeoOptions.push(options);
      this.handlers = {};
      this.time = 0;
      const face = document.createElement('div');
      face.setAttribute('data-vimeo-stand-in', '');
      face.style.cssText = 'width:100%;height:100%;background:#335';
      element.appendChild(face);
      if (options.autoplay) setTimeout(() => this.play(), 50);
    }
    on(type, handler) { (this.handlers[type] = this.handlers[type] || []).push(handler); }
    fire(type, data) { for (const handler of this.handlers[type] || []) handler(data || { seconds: this.time, duration: 60 }); }
    ready() { return Promise.resolve(); }
    play() { setTimeout(() => { this.fire('play'); this.fire('playing'); }, 30); clearInterval(this.ticker); this.ticker = setInterval(() => { this.time += 0.25; this.fire('timeupdate'); }, 250); return Promise.resolve(); }
    pause() { clearInterval(this.ticker); setTimeout(() => this.fire('pause'), 30); return Promise.resolve(); }
    setCurrentTime(seconds) { this.time = seconds; setTimeout(() => this.fire('seeked', { seconds }), 30); return Promise.resolve(seconds); }
    getDuration() { return Promise.resolve(60); }
    setVolume(volume) { return Promise.resolve(volume); }
    setMuted(muted) { return Promise.resolve(muted); }
    setPlaybackRate(rate) { return Promise.resolve(rate); }
    getQualities() { return Promise.resolve([]); }
    getTextTracks() { return Promise.resolve([]); }
    enableTextTrack() { return Promise.resolve(); }
    disableTextTrack() { return Promise.resolve(); }
    destroy() { clearInterval(this.ticker); return Promise.resolve(); }
  }
  window.Vimeo = { Player };
})();`;

/**
 * Your room's END ROOM and WHO CAN JOIN live in the room's cog since ROOMPOLISH (Luke, 2026-11-17): the cog is opened when it
 * is not already, then END ROOM pressed twice. `closeCog` puts the cog away (Escape), back to the room.
 */
async function endInCog(page) {
  if ((await page.locator('[data-room-end-section]').count()) === 0) await page.locator('[data-room-settings-key]').first().click();
  await page.locator('[data-main-room-end="first"]').first().click();
  await page.locator('[data-main-room-end="confirm"]').first().click();
}
async function closeCog(page) {
  if ((await page.locator('[data-room-settings]').count()) === 0) return;
  await page.keyboard.press('Escape');
  await page.waitForFunction(() => document.querySelector('[data-room-settings]') === null, null, { timeout: 5000 });
}
async function open(page, path) {
  await page.goto(`${BASE}${path}`, { waitUntil: 'domcontentloaded' });
  await page.waitForSelector('[data-bar-queue], [data-stream-bar]', { timeout: 120000 });
  for (const text of ['NOT NOW', '[ KEEP THESE SETTINGS ]']) {
    const key = page.getByText(text, { exact: false });
    if (await key.count()) await key.first().click().catch(() => undefined);
  }
  await sleep(800);
}
async function pressPlay(page) {
  await page.waitForFunction(() => {
    const play = document.querySelector('button[aria-label=\'Play "DRIVE VIDEO" here\']');
    if (play !== null) return true;
    const shut = [...document.querySelectorAll('button[aria-expanded="false"]')];
    (shut.find((button) => button.textContent.includes('DRIVE VIDEO')) ?? shut.find((button) => button.textContent.includes('[+] VIDEOS')))?.click();
    return false;
  }, null, { timeout: 60000, polling: 500 });
  await page.evaluate(() => document.querySelector('button[aria-label=\'Play "DRIVE VIDEO" here\']').click());
}
const rectOf = (page, selector) =>
  page.evaluate((sel) => {
    const element = document.querySelector(sel);
    if (element === null) return null;
    const { left, top, right, bottom, width, height } = element.getBoundingClientRect();
    return { left, top, right, bottom, width, height };
  }, selector);
/** The room's title-line keys, left to right: a window key by its mark (THE DOCK step 2: fold, fill, restore, close), any other by its words. */
const titleKeys = (page) => page.evaluate((room) => [...document.querySelectorAll(`${room} .title-line button`)].map((key) => key.dataset.windowKey ?? key.innerText.trim()), ROOM);
/** Adds a link through the room's queue window (opened from the bar or the side column), and shuts it again. */
async function queueLink(page, url) {
  await page.evaluate(() => (document.querySelector('[data-stream-bar-queue]') ?? document.querySelector('[data-watch-queue-key]')).click());
  await page.waitForSelector('#stream-queue-search', { timeout: 15000 });
  await page.fill('#stream-queue-search', url);
  await page.keyboard.press('Enter');
  await page.waitForFunction(() => ['added', 'refused'].includes(document.querySelector('[data-watch-link-state]')?.getAttribute('data-watch-link-state') ?? ''), null, { timeout: 20000 }).catch(() => undefined);
  const said = await page.evaluate(() => {
    const line = document.querySelector('[data-watch-link-state]');
    return line === null ? 'no status line' : `${line.getAttribute('data-watch-link-state')}: ${line.innerText.trim()}`;
  });
  await sleep(500);
  await page.keyboard.press('Escape');
  await page.waitForFunction(() => document.querySelector('#stream-queue-search') === null, null, { timeout: 10000 });
  return said;
}

(async () => {
  const browser = await chromium.launch({ executablePath: findChrome(), headless: true, args: ['--autoplay-policy=no-user-gesture-required', '--mute-audio', '--disable-audio-output'] });
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  await context.addInitScript(SEED);
  const blocked = [];
  await context.route(/supabase\.(co|in)/, (route) => {
    blocked.push(route.request().url());
    return route.abort();
  });
  await context.route('https://player.vimeo.com/api/player.js', (route) => route.fulfill({ status: 200, contentType: 'text/javascript', body: VIMEO_STAND_IN }));
  await context.route(/https:\/\/vimeo\.com\/api\/oembed\.json/, (route) =>
    route.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify({ title: 'DRIVE VIMEO', width: 640, height: 360 }) }),
  );
  // Item 5: our own series route answered here for the two test items, and the test file served at its Archive address.
  let flakyAsks = 0;
  await context.route(/\/api\/web\/series\?ia=debaser-drive-/, (route) => {
    const asked = route.request().url();
    const answer = (file) => ({ status: 200, contentType: 'application/json', body: JSON.stringify({ title: 'DRIVE ARCHIVE', episodes: [{ title: 'clip', url: file, kind: 'file', seconds: 5 }], partial: false }) });
    if (asked.includes('unreadable')) return route.fulfill({ status: 404, contentType: 'application/json', body: JSON.stringify({ error: 'NOTHING HERE PLAYS IN A ROOM.' }) });
    if (asked.includes('flaky')) {
      flakyAsks += 1;
      return route.fulfill(flakyAsks === 1 ? { status: 503, contentType: 'application/json', body: '{"error":"The platform did not answer."}' } : answer(ARCHIVE_FLAKY_FILE));
    }
    return route.fulfill(answer(ARCHIVE_FILE));
  });
  const clip = Buffer.from(await (await fetch(VIDEO)).arrayBuffer());
  if (wants(6)) {
    const fourThree = await makeFourThree(context);
    await context.route(FOUR_THREE, (route) => route.fulfill({ status: 200, contentType: 'video/webm', headers: { 'access-control-allow-origin': '*' }, body: fourThree }));
  }
  await context.route(ARCHIVE_FLAKY_FILE, (route) => route.fulfill({ status: 200, contentType: 'video/webm', headers: { 'access-control-allow-origin': '*' }, body: clip }));
  await context.route(ARCHIVE_FILE, (route) => route.fulfill({ status: 200, contentType: 'video/webm', headers: { 'access-control-allow-origin': '*' }, body: clip }));
  await context.route(/https:\/\/archive\.org\/embed\//, (route) => route.fulfill({ status: 200, contentType: 'text/html', body: '<!doctype html><title>stand-in</title><body style="background:#533"></body>' }));
  await context.route(/https:\/\/framatube\.org\//, (route) => route.fulfill({ status: 200, contentType: 'text/html', body: '<!doctype html><title>stand-in</title><body style="background:#353"></body>' }));
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));

  try {
    console.log('YOUR ROOM, OPENED BY PLAY IN FILES');
    await open(page, '/files?kind=video');
    await pressPlay(page);
    await page.waitForSelector('[data-main-room-live]', { timeout: 30000 });
    // The five-second clip goes round until step 3 lets it end.
    await page.waitForFunction(() => document.querySelector('[data-dock-window="stream"] video[data-watch-video]') !== null, null, { timeout: 30000 });
    await page.evaluate(() => {
      document.querySelector('[data-dock-window="stream"] video[data-watch-video]').loop = true;
    });
    await sleep(1500);

    if (wants(1)) {
      console.log('1. SMALLER TO START; [ □ ] FILLS THE PAGE AND BACK');
      const viewport = page.viewportSize();
      const start = await rectOf(page, ROOM);
      assert.ok(start.width < viewport.width * 0.8, `it starts narrower than the page (${Math.round(start.width)} of ${viewport.width})`);
      assert.ok(start.left > viewport.width * 0.15, `in the upper right corner, the page showing to its left (${Math.round(start.left)})`);
      const keys = await titleKeys(page);
      const fold = keys.indexOf('fold');
      assert.ok(fold >= 0 && keys[fold + 1] === 'fill' && keys[fold + 2] === 'close', `the title line has fold, fill and close together (${keys.join(' ')})`);
      await page.screenshot({ path: join(SHOTS, '1-start.png') });
      await page.locator(`${ROOM} [data-window-maximise="off"]`).click();
      await page.waitForSelector(`${ROOM} [data-window-maximise="on"]`, { timeout: 5000 });
      await sleep(300);
      const full = await rectOf(page, ROOM);
      const barTop = await page.evaluate(() => window.innerHeight - Number.parseFloat(document.documentElement.style.getPropertyValue('--music-top') || '0'));
      assert.ok(full.left <= 1 && full.width >= viewport.width - 1, `[ □ ]: it is the page's whole width (${Math.round(full.left)}, ${Math.round(full.width)})`);
      assert.ok(full.bottom <= barTop + 1 && full.bottom >= barTop - 12, `down to the music bar, not under it (foot ${Math.round(full.bottom)}, bar ${Math.round(barTop)})`);
      assert.equal(await page.locator(`${ROOM} [data-window-maximise="on"]`).getAttribute('aria-pressed'), 'true', 'the key says it is pressed in');
      assert.equal((await titleKeys(page)).includes('restore'), true, 'and shows the way back');
      await page.screenshot({ path: join(SHOTS, '1-filled.png') });
      await page.locator(`${ROOM} [data-window-maximise="on"]`).click();
      await page.waitForSelector(`${ROOM} [data-window-maximise="off"]`, { timeout: 5000 });
      await sleep(300);
      const back = await rectOf(page, ROOM);
      assert.ok(['left', 'top', 'width', 'height'].every((side) => Math.abs(back[side] - start[side]) < 2), `pressed again, it is back where it was (${JSON.stringify(back)})`);
      pass('your room starts smaller than the page; [ _ ] [ □ ] [ × ]; [ □ ] fills the page above the bar and back again');
    }

    if (wants(3)) {
      console.log('3. FULLSCREEN ON THE BLANK SCREEN: [ EXIT ] STAYS');
      // The bar's FULL (the room's keys sit on the music bar while it shows the room).
      // Not the site's own [ FULLSCREEN ] at the top right (whole-site, since 2026-11-23), which comes first in the page.
      const ROOM_FULL = 'button[aria-label="Fullscreen"]:not([data-site-fullscreen-key])';
      await page.waitForFunction((sel) => document.querySelector(sel) !== null, ROOM_FULL, { timeout: 20000 });
      await page.evaluate((sel) => document.querySelector(sel).click(), ROOM_FULL);
      await page.waitForFunction(() => document.fullscreenElement !== null, null, { timeout: 8000 });
      assert.notEqual(await page.evaluate(() => document.fullscreenElement.tagName), 'HTML', 'the room\'s FULL fills the screen with the room, not the whole site');
      // The five-second video ends with nothing queued: the screen goes blank, BOOKS / VIDEO / MUSIC.
      await page.evaluate(() => {
        const video = document.querySelector('[data-dock-window="stream"] video[data-watch-video]');
        video.loop = false;
        if (Number.isFinite(video.duration)) video.currentTime = Math.max(0, video.duration - 0.5);
      });
      await page.waitForSelector('[data-watch-blank="shown"]', { timeout: 30000 });
      assert.ok(await page.evaluate(() => document.fullscreenElement !== null), 'still fullscreen on the blank screen');
      const exit = await page.evaluate(() => {
        const full = document.fullscreenElement;
        const key = full === null ? null : full.querySelector('[data-room-exit-full]');
        if (key === null) return null;
        const box = key.getBoundingClientRect();
        return { inside: full.contains(key), seen: box.width > 0 && box.height > 0 && box.bottom <= window.innerHeight && box.top >= 0, text: key.innerText.trim() };
      });
      assert.deepEqual(exit, { inside: true, seen: true, text: '[ ⤡ ]' }, 'the leave-fullscreen key (⤡ since ROOMPOLISH) is in the fullscreen box, on screen');
      await page.screenshot({ path: join(SHOTS, '3-blank-fullscreen.png') });
      // The bar fades after a few still seconds in fullscreen (Luke, 2026-11-19/21): a mouse move over it wakes it first.
      const exitBox = await page.locator('[data-room-exit-full]').boundingBox();
      await page.mouse.move(exitBox.x + exitBox.width / 2 - 20, exitBox.y + exitBox.height / 2);
      await page.mouse.move(exitBox.x + exitBox.width / 2, exitBox.y + exitBox.height / 2, { steps: 4 });
      await page.waitForSelector('[data-watch-bar-awake="awake"]', { timeout: 5000 });
      await page.locator('[data-room-exit-full]').click();
      await page.waitForFunction(() => document.fullscreenElement === null, null, { timeout: 8000 });
      // The key goes with the next draw, not in the same instant as the browser's own fullscreenchange: asked for in a moment, never at once.
      await page.waitForFunction(() => document.querySelector('[data-room-exit-full]') === null, null, { timeout: 3000 }).catch(() => undefined);
      assert.equal(await page.locator('[data-room-exit-full]').count(), 0, 'out of fullscreen, the extra key is gone');
      pass('fullscreen on the BOOKS / VIDEO / MUSIC screen keeps [ EXIT ] on its bar, and it leaves fullscreen');
    }

    if (wants(2)) {
      console.log('2. THE EMBEDDED PLAYERS\' OWN CONTROLS');
      const said = await queueLink(page, VIMEO);
      assert.match(said, /^added/, `the Vimeo link is queued (${said})`);
      await page.waitForSelector(`${ROOM} [data-vimeo-stand-in]`, { timeout: 30000 }).catch(async () => {
        // Not started by itself: the host's skip puts it on.
        await page.evaluate(() => document.querySelector('button[aria-label="Skip to the next video"]')?.click());
        await page.waitForSelector(`${ROOM} [data-vimeo-stand-in]`, { timeout: 15000 });
      });
      const options = await page.evaluate(() => window.__vimeoOptions.filter((made) => made.url && made.url.includes('76979871')));
      assert.ok(options.length > 0, 'the room made a Vimeo player');
      assert.ok(options.every((made) => made.controls === false), `every Vimeo player is asked for no controls (${JSON.stringify(options.map((made) => made.controls))})`);
      const room = options[options.length - 1];
      assert.equal(room.title === false && room.byline === false && room.portrait === false, true, 'and no title, byline or portrait');
      // The room's own keys drive it: its play/pause key on the bar.
      assert.ok(await page.locator('[data-stream-bar] button[aria-label="Pause"], [data-stream-bar] button[aria-label="Play"]').count(), 'the room\'s own play key is on the bar');
      await page.screenshot({ path: join(SHOTS, '2-vimeo.png') });
      pass('a Vimeo video in your room is made with controls: false (and no title, byline, portrait); the room\'s keys drive it');

      // A PeerTube player: put on the screen in the mock store, as a WEB row's would be, and the room read again.
      const changed = await page.evaluate((peertube) => {
        const store = JSON.parse(localStorage.getItem('debaser.watch.v1'));
        const row = (store.queue ?? []).find((entry) => entry.link && entry.link.kind === 'vimeo');
        if (!row) return false;
        row.link = { url: peertube, kind: 'embed', title: 'DRIVE PEERTUBE' };
        localStorage.setItem('debaser.watch.v1', JSON.stringify(store));
        return true;
      }, PEERTUBE);
      assert.ok(changed, 'the Vimeo row was found in the mock store to turn into a PeerTube one');
      await open(page, '/forum');
      const shelf = page.locator('[data-room-shelf-key] button, [data-own-room-door] button');
      if (await shelf.count()) await shelf.first().click();
      await page.waitForSelector(`${ROOM} iframe[data-watch-embed="embed"]`, { timeout: 30000 });
      const src = await page.locator(`${ROOM} iframe[data-watch-embed="embed"]`).getAttribute('src');
      const asked = new URL(src);
      assert.equal(asked.origin + asked.pathname, PEERTUBE, `the PeerTube player is its own embed address (${src})`);
      assert.deepEqual(['title', 'warningTitle', 'peertubeLink'].map((name) => asked.searchParams.get(name)), ['0', '0', '0'], 'asked for no title, no warning and no PeerTube link');
      pass('a PeerTube player in your room is asked for no title, warning line or PeerTube link (its play bar stays: the room cannot drive it)');
    }

    if (wants(4)) {
      console.log('4. FOLDED: WHAT STANDS IN ABOVE AND ON THE BAR');
      if ((await page.locator(ROOM).getAttribute('data-minimized')) === 'true') await page.locator('[data-room-shelf-key] button').click();
      await page.locator(`${ROOM} button[aria-label^="Fold"]`).click();
      await page.waitForSelector('[data-room-shelf-key]', { timeout: 10000 });
      await sleep(500);
      const folded = await page.evaluate(() => ({
        key: document.querySelector('[data-room-shelf-key]')?.innerText.replace(/\s+/g, ' ').trim() ?? null,
        bar: document.querySelector('[data-stream-bar]')?.innerText.replace(/\s+/g, ' ').trim().slice(0, 160) ?? null,
      }));
      console.log(`     folded: key ${JSON.stringify(folded.key)}; bar ${JSON.stringify(folded.bar)}`);
      await page.screenshot({ path: join(SHOTS, '4-folded.png') });
      assert.match(folded.key ?? '', /PRIVATE/, 'the folded key says what the room is: PRIVATE (the word ROOM was dropped from the dock key), not LIVE (beside the TV, R1201-33)');
      assert.match(folded.bar ?? '', /PRIVATE/, 'and the bar along the foot is still the room\'s');
      pass('folded: the key above the player says PRIVATE beside the TV and the bar is the room\'s');

      console.log('4. A RELOAD WITH YOUR ROOM FOLDED: IT COMES BACK FOLDED, ITS BAR ON, PAUSED');
      // A video playing in your room, folded, then the page loaded again.
      await open(page, '/files?kind=video');
      // A room already there (the one before this step) comes back a moment after the page: let it settle, not a fixed 800 ms.
      await page.waitForSelector('[data-room-shelf-key], [data-stream-bar-screen], [data-dock-window="stream"]', { timeout: 10000 }).catch(() => undefined);
      await sleep(1500);
      await pressPlay(page);
      // R1202-07: with --only 2,4 the room from step 2 comes back with this page, so its come-back waits for presence (R1201-45) while
      // PLAY is pressed. The press wins: it plays, and the decision once presence has answered neither pauses nor writes it paused.
      const pressedPlays = await page.waitForFunction(() => {
        const video = document.querySelector('[data-dock-window="stream"] video[data-watch-video]');
        return video !== null && !video.paused && video.currentTime > 0.3;
      }, null, { timeout: 30000 }).then(() => true, () => false);
      const pressedAt = await page.evaluate(() => {
        const video = document.querySelector('[data-dock-window="stream"] video[data-watch-video]');
        return video === null ? null : { paused: video.paused, at: video.currentTime };
      });
      assert.ok(pressedPlays, `a PLAY pressed while the room comes back plays (R1202-07: ${JSON.stringify(pressedAt)})`);
      await page.evaluate(() => {
        document.querySelector('[data-dock-window="stream"] video[data-watch-video]').loop = true;
      });
      // Your account's presence is heard within 10 s at most (heardWait): watched past it, the pressed video never stops.
      const stopped = await page.waitForFunction(() => document.querySelector('[data-dock-window="stream"] video[data-watch-video]')?.paused !== false, null, { timeout: 12000 }).then(() => true, () => false);
      assert.equal(stopped, false, 'and it is still playing once the room has heard who is in it (the come-back did not pause it, R1202-07)');
      pass('a PLAY pressed while your room comes back with the page plays, and stays playing after presence answers (R1202-07)');
      await page.locator(`${ROOM} button[aria-label^="Fold"]`).click();
      await page.waitForSelector('[data-room-shelf-key]', { timeout: 10000 });
      // From the new page's first moment, write down whether the room's video ever plays (R1201-45: it started on its own, out of
      // sight, and a clip this short had ended before a later sample).
      await page.addInitScript(() => {
        window.__roomRan = false;
        setInterval(() => {
          const video = document.querySelector('video[data-watch-video]');
          if (video !== null && !video.paused && !video.ended) window.__roomRan = true;
        }, 40);
      });
      await open(page, '/forum');
      await page.waitForSelector('[data-corner-shelf] [data-room-shelf-key]', { timeout: 30000 });
      await page.waitForSelector('[data-stream-bar] [data-stream-bar-screen]', { timeout: 15000 });
      assert.equal(await page.locator(ROOM).getAttribute('data-minimized'), 'true', 'back folded, the window out of sight');
      assert.match(await page.locator('[data-room-shelf-key]').innerText(), /PRIVATE/, 'its key above the player');
      assert.match(await page.locator('[data-stream-bar]').innerText(), /PRIVATE[\s\S]*DRIVE VIDEO/, 'the room\'s bar along the foot, naming the video');
      assert.equal(await page.locator('[data-own-room-door]').count(), 0, 'not the shut room\'s [ ▲ ROOM ] door');
      const still = async () => page.evaluate(() => {
        const video = document.querySelector('[data-dock-window="stream"] video[data-watch-video]');
        return video === null ? null : { paused: video.paused, at: video.currentTime };
      });
      // Loaded first: a video still loading is put at the room's place when it has loaded, which is a move, not a play.
      await page.waitForFunction(() => (document.querySelector('[data-dock-window="stream"] video[data-watch-video]')?.readyState ?? 0) > 0, null, { timeout: 15000 });
      await sleep(800);
      const first = await still();
      await sleep(2500);
      const later = await still();
      assert.ok(first !== null && later !== null && later.paused && Math.abs(later.at - first.at) < 0.05, `paused: nothing plays out of sight (${JSON.stringify(first)} -> ${JSON.stringify(later)})`);
      assert.equal(await page.evaluate(() => window.__roomRan), false, 'after the reload the room\'s video never played, not even for a moment');
      await page.screenshot({ path: join(SHOTS, '4-reloaded.png') });
      // The bar's PLAY starts it again, out of sight, as before the reload.
      await page.locator('[data-stream-bar] button[aria-label="Play"]').click();
      await page.waitForFunction(() => !document.querySelector('[data-dock-window="stream"] video[data-watch-video]').paused, null, { timeout: 10000 });
      await page.locator('[data-room-shelf-key] button').click();
      await page.waitForFunction(() => document.querySelector('[data-dock-window="stream"]')?.getAttribute('data-minimized') !== 'true', null, { timeout: 10000 });
      pass('a reload with your room folded: it comes back folded with its key and its bar, paused; PLAY on the bar starts it; the key opens it');

      console.log('4. END ROOM: A RELOAD BRINGS NOTHING BACK');
      await endInCog(page);
      await page.waitForFunction(() => document.querySelector('[data-dock-window="stream"]') === null, null, { timeout: 15000 });
      await open(page, '/forum');
      await sleep(3000);
      assert.equal(await page.locator(ROOM).count(), 0, 'after END ROOM and a reload, no room window comes back');
      assert.equal(await page.locator('[data-stream-bar]').count(), 0, 'and the bar is the music player');
      pass('after END ROOM a reload brings no room back');
    }

    if (wants(5)) {
      console.log('5. AN INTERNET ARCHIVE VIDEO PLAYS IN THE ROOM\'S OWN PLAYER, AND FULLSCREEN KEEPS THE BACKGROUND');
      // The room's current row becomes an Archive embed, as a MEDIA row files one, and the page is loaded again.
      const putOn = async (embed) => {
        await page.evaluate((url) => {
          const store = JSON.parse(localStorage.getItem('debaser.watch.v1'));
          const room = store.rooms.find((held) => held.origin === 'music' && held.endedAt === null && held.originalHostId === 'drive-user');
          const row = store.queue.find((entry) => entry.id === room.currentEntryId);
          row.link = { url, kind: 'embed', title: 'DRIVE ARCHIVE VIDEO' };
          row.mediaItemId = null;
          localStorage.setItem('debaser.watch.v1', JSON.stringify(store));
        }, embed);
        await open(page, '/forum');
        // THE DOCK (R1202-12): the dock's ROOM button opens your room or brings a folded one back; already open, it is left.
        const back = page.locator('[data-dock-key="room"]');
        await back.waitFor({ timeout: 30000 });
        if ((await back.getAttribute('aria-pressed')) !== 'true') await back.click();
        await page.waitForFunction(() => document.querySelector('[data-dock-window="stream"]')?.getAttribute('data-minimized') !== 'true', null, { timeout: 10000 });
      };
      if ((await page.locator('[data-main-room-live]').count()) === 0) {
        await open(page, '/files?kind=video');
        await pressPlay(page);
        await page.waitForSelector('[data-main-room-live]', { timeout: 30000 });
      }
      await putOn(ARCHIVE_EMBED);
      await page.waitForSelector(`${ROOM} video[data-watch-video]`, { timeout: 30000 });
      const shown = await page.evaluate((room) => ({
        src: document.querySelector(`${room} video[data-watch-video]`).currentSrc || document.querySelector(`${room} video[data-watch-video]`).src,
        frames: document.querySelectorAll(`${room} iframe[data-watch-embed]`).length,
      }), ROOM);
      assert.deepEqual(shown, { src: ARCHIVE_FILE, frames: 0 }, 'the Archive video is its own file in the room\'s <video>, with no Archive player frame');
      assert.match(await page.locator('[data-stream-bar]').innerText(), /DRIVE ARCHIVE VIDEO/, 'the bar names the row as it was filed');
      // The room's own keys drive it.
      await page.locator('[data-stream-bar] button[aria-label="Play"]').click();
      await page.waitForFunction((room) => {
        const video = document.querySelector(`${room} video[data-watch-video]`);
        return !video.paused && video.currentTime > 0.3;
      }, ROOM, { timeout: 15000 });
      await page.locator('[data-stream-bar] button[aria-label="Pause"]').click();
      await page.waitForFunction((room) => document.querySelector(`${room} video[data-watch-video]`).paused, ROOM, { timeout: 10000 });
      await page.locator('[data-stream-bar] button[aria-label="Play"]').click();
      pass('an Internet Archive video plays as its own file in the room\'s player, PLAY and PAUSE on the room\'s bar driving it; no Archive player');

      await page.evaluate(() => document.querySelector('[data-stream-bar] button[aria-label="Fullscreen"]').click());
      await page.waitForFunction(() => document.fullscreenElement !== null, null, { timeout: 8000 });
      await page.waitForSelector('[data-room-picture][data-backdrop-press]', { timeout: 8000 });
      const full = await page.evaluate(() => {
        const video = document.querySelector('[data-dock-window="stream"] video[data-watch-video]');
        const box = video.getBoundingClientRect();
        return {
          backdrop: document.querySelector('[data-room-picture] [data-stage-backdrop], [data-room-picture] canvas') !== null,
          solid: video.hasAttribute('data-backdrop-solid'),
          bkg: document.fullscreenElement.querySelector('button')?.innerText.includes('BKG') ?? false,
          size: `${Math.round(box.width)}x${Math.round(box.height)}`,
        };
      });
      assert.ok(full.solid, `fullscreen: the picture is its own shape on the chosen background (${JSON.stringify(full)})`);
      await page.screenshot({ path: join(SHOTS, '5-archive-fullscreen.png') });
      await page.evaluate(() => document.exitFullscreen());
      await page.waitForFunction(() => document.fullscreenElement === null, null, { timeout: 8000 });
      pass(`fullscreen on the Archive video: the picture its own shape (${full.size}) with the background round it, as YouTube's`);

      // An item whose listing cannot be read keeps the Archive's own player.
      await putOn(ARCHIVE_UNREADABLE);
      await page.waitForSelector(`${ROOM} iframe[data-watch-embed="embed"]`, { timeout: 30000 });
      assert.equal(await page.locator(`${ROOM} iframe[data-watch-embed="embed"]`).getAttribute('src'), ARCHIVE_UNREADABLE, 'an item that cannot be read: the Archive\'s own player, as before');
      pass('an Archive item that cannot be read still plays, in the Archive\'s own player');

      // A read refused for now (too many asks, the Archive down): the Archive's player meanwhile, then the file once it answers.
      await putOn(ARCHIVE_FLAKY);
      await page.waitForSelector(`${ROOM} iframe[data-watch-embed="embed"]`, { timeout: 30000 });
      await page.waitForSelector(`${ROOM} video[data-watch-video]`, { timeout: 30000 });
      assert.equal(await page.evaluate((room) => document.querySelector(`${room} video[data-watch-video]`).getAttribute('src'), ROOM), ARCHIVE_FLAKY_FILE, 'asked again, it plays as its file');
      assert.equal(await page.locator(`${ROOM} iframe[data-watch-embed]`).count(), 0, 'and the Archive player is gone');
      pass('an Archive read refused for now: the Archive\'s player meanwhile, then the room\'s own player once it answers');
    }

    if (wants(6)) {
      console.log('6. THE ROOM WINDOW FITS ITS PICTURE: [ FIT ], AND BY ITSELF WHEN THE SHAPE CHANGES');
      // A fresh room with the 16:9 test video on, playing.
      await open(page, '/files?kind=video');
      await pressPlay(page);
      await page.waitForSelector('[data-main-room-live]', { timeout: 30000 });
      if ((await page.locator(ROOM).getAttribute('data-minimized')) === 'true') await page.locator('[data-room-shelf-key] button').click();
      await page.waitForFunction((room) => (document.querySelector(`${room} video[data-watch-video]`)?.videoWidth ?? 0) > 0, ROOM, { timeout: 30000 });
      // The five-second clip goes round, so the screen never goes blank (and FIT away) between the checks.
      await page.evaluate((room) => {
        document.querySelector(`${room} video[data-watch-video]`).loop = true;
      }, ROOM);
      await sleep(800);
      const shapeNow = () =>
        page.evaluate((room) => {
          const box = document.querySelector(`${room} [data-room-picture]`).getBoundingClientRect();
          const win = document.querySelector(room).getBoundingClientRect();
          return { shape: box.width / box.height, w: Math.round(win.width), h: Math.round(win.height) };
        }, ROOM);
      const wide = await shapeNow();
      assert.ok(Math.abs(wide.shape - 16 / 9) < 0.04, `a 16:9 video: the picture's box is 16:9 (${wide.shape.toFixed(3)})`);
      assert.ok(await page.locator(`${ROOM} [data-room-fit]`).count(), '[ FIT ] is on the title line');
      // Every size the window passes through, sampled far faster than its steps.
      const startSampling = () =>
        page.evaluate((room) => {
          window.__sizes = [];
          clearInterval(window.__sampler);
          window.__sampler = setInterval(() => {
            const win = document.querySelector(room).getBoundingClientRect();
            const size = `${Math.round(win.width)}x${Math.round(win.height)}`;
            if (window.__sizes[window.__sizes.length - 1] !== size) window.__sizes.push(size);
          }, 4);
        }, ROOM);
      const sizesSeen = () => page.evaluate(() => (clearInterval(window.__sampler), window.__sizes));
      const nextVideo = async (url) => {
        await queueLink(page, url);
        await page.evaluate(() => document.querySelector('[data-stream-bar] button[aria-label="Skip to the next video"]')?.click());
        await page.waitForFunction(([room, wanted]) => {
          const video = document.querySelector(`${room} video[data-watch-video]`);
          return video !== null && (video.currentSrc || video.src) === wanted && video.videoWidth > 0;
        }, [ROOM, url], { timeout: 30000 });
        await sleep(800);
      };

      await startSampling();
      await nextVideo(FOUR_THREE);
      const square = await shapeNow();
      const steps = await sizesSeen();
      assert.ok(Math.abs(square.shape - 4 / 3) < 0.04, `the next video is 4:3: the window fits itself to it (${square.shape.toFixed(3)}, ${square.w}x${square.h})`);
      assert.ok(steps.length >= 4 && steps.length <= 6, `in a few hard steps, not one jump and not a glide (${steps.join(' -> ')})`);
      await page.screenshot({ path: join(SHOTS, '6-four-three.png') });
      pass(`16:9 then 4:3: the room window refits itself to the picture in ${steps.length - 1} hard steps (${steps.join(' -> ')})`);

      // Sized by hand, it still fits whatever comes on next, as if FIT were pressed (Luke, 2026-11-20: "make stream room 'fit'
      // by default as if fit button was pressed each time media changes or is opened"): a new shape, and the same shape again.
      // The drag is sideways: on a page 900 high the window stands close to its least height (420), so a drag upwards would be stopped
      // there with the picture still in shape.
      const byHandResize = async () => {
        const grip = await rectOf(page, ROOM);
        const before = await shapeNow();
        const [x, y] = [grip.right - 1, grip.bottom - 1];
        const held = await page.evaluate(([across, down]) => document.elementFromPoint(across, down)?.closest('[data-dock-window]')?.getAttribute('data-dock-window') ?? 'the page', [x, y]);
        assert.equal(held, 'stream', `the room's own corner is in front, to take hold of (${x}, ${y})`);
        await page.mouse.move(x, y);
        await page.mouse.down();
        await page.mouse.move(x - 160, y, { steps: 6 });
        await page.mouse.up();
        await sleep(300);
        const after = await shapeNow();
        assert.ok(Math.abs(before.w - 160 - after.w) <= 2, `dragged by its corner, the window is 160 narrower (${before.w}x${before.h} -> ${after.w}x${after.h})`);
        return after;
      };
      const byHand = await byHandResize();
      assert.ok(Math.abs(byHand.shape - 4 / 3) > 0.04, `the hand resize put the picture out of shape (${byHand.shape.toFixed(3)})`);
      await nextVideo(VIDEO);
      const refit = await shapeNow();
      assert.ok(Math.abs(refit.shape - 16 / 9) < 0.04, `sized by hand, the next video (16:9 after 4:3) fits it anyway (${byHand.w}x${byHand.h} -> ${refit.w}x${refit.h}, ${refit.shape.toFixed(3)})`);
      const byHandAgain = await byHandResize();
      assert.ok(Math.abs(byHandAgain.shape - 16 / 9) > 0.04, `the hand resize put the picture out of shape (${byHandAgain.shape.toFixed(3)})`);
      await queueLink(page, VIDEO);
      await page.evaluate(() => document.querySelector('[data-stream-bar] button[aria-label="Skip to the next video"]')?.click());
      await page.waitForFunction((room) => Math.abs(document.querySelector(`${room} [data-room-picture]`).getBoundingClientRect().width / document.querySelector(`${room} [data-room-picture]`).getBoundingClientRect().height - 16 / 9) < 0.04, ROOM, { timeout: 15000 }).catch(() => undefined);
      await sleep(400);
      const sameShape = await shapeNow();
      assert.ok(Math.abs(sameShape.shape - 16 / 9) < 0.04, `the same shape again (the same file queued and put on) fits it too (${sameShape.shape.toFixed(3)})`);
      pass('a window sized by hand fits itself to whatever comes on next, a new shape or the same one again');

      // Opened again (folded, then unfolded) after a hand resize: it fits.
      await byHandResize();
      await page.locator(`${ROOM} button[aria-label^="Fold"]`).click();
      await page.waitForSelector('[data-room-shelf-key]', { timeout: 10000 });
      await page.locator('[data-room-shelf-key] button').click();
      await page.waitForFunction(() => document.querySelector('[data-dock-window="stream"]')?.getAttribute('data-minimized') !== 'true', null, { timeout: 10000 });
      await sleep(500);
      const unfolded = await shapeNow();
      assert.ok(Math.abs(unfolded.shape - 16 / 9) < 0.04, `unfolded, it fits itself (${unfolded.shape.toFixed(3)})`);
      // [ FIT ] itself, after a hand resize.
      await byHandResize();
      await page.locator(`${ROOM} [data-room-fit]`).click();
      await sleep(400);
      const fitted = await shapeNow();
      assert.ok(Math.abs(fitted.shape - 16 / 9) < 0.04, `[ FIT ]: the picture is 16:9 again (${fitted.shape.toFixed(3)})`);
      pass('opened again (unfolded) the room fits itself; [ FIT ] fits it too');

      // Maximised: it stays so.
      await page.locator(`${ROOM} [data-window-maximise="off"]`).click();
      await page.waitForSelector(`${ROOM} [data-window-maximise="on"]`, { timeout: 5000 });
      await nextVideo(FOUR_THREE);
      assert.equal(await page.locator(`${ROOM} [data-window-maximise="on"]`).count(), 1, 'maximised, a new shape leaves it maximised');
      assert.ok((await rectOf(page, ROOM)).width >= page.viewportSize().width - 1, 'still the page\'s whole width');
      await page.locator(`${ROOM} [data-window-maximise="on"]`).click();
      await sleep(300);
      pass('a maximised room window stays maximised when the shape changes');

      // Reduced motion: one jump.
      await page.emulateMedia({ reducedMotion: 'reduce' });
      const again = await rectOf(page, ROOM);
      await page.mouse.move(again.right - 1, again.bottom - 1);
      await page.mouse.down();
      await page.mouse.move(again.right - 30, again.bottom - 80, { steps: 6 });
      await page.mouse.up();
      await sleep(300);
      await startSampling();
      await page.locator(`${ROOM} [data-room-fit]`).click();
      await sleep(400);
      const still = await sizesSeen();
      const stillShape = await shapeNow();
      assert.ok(still.length === 2 && Math.abs(stillShape.shape - 4 / 3) < 0.04, `under reduced motion, [ FIT ] is one jump (${still.join(' -> ')})`);
      await page.emulateMedia({ reducedMotion: null });
      pass('under reduced motion the fit is one jump, no steps');
    }

    if (wants(7)) {
      console.log('7. FILL THE PAGE: THE WHOLE PAGE DOWN TO THE BAR, WITH A COMPANION OUT, AT 3440x1440 AND 1366x768');
      // Luke, 2026-11-20: "the fill the page button needs to fill the whole page now, in the room, except the bottom bar". A
      // companion out asks the room for room above itself to stand on (`ledge.ts`); filled, the room leaves none.
      await page.evaluate(() => localStorage.setItem('debaser-companion', JSON.stringify({ computer: true, phone: false })));
      for (const size of [{ width: 3440, height: 1440 }, { width: 1366, height: 768 }]) {
        await page.setViewportSize(size);
        await open(page, '/files?kind=video');
        await pressPlay(page);
        await page.waitForSelector('[data-main-room-live]', { timeout: 30000 });
        if ((await page.locator(ROOM).getAttribute('data-minimized')) === 'true') await page.locator('[data-room-shelf-key] button').click();
        await page.waitForSelector('[data-companion="own"]', { timeout: 20000 });
        if (await page.locator(`${ROOM} [data-window-maximise="on"]`).count()) await page.locator(`${ROOM} [data-window-maximise="on"]`).click();
        await sleep(600);
        const before = await rectOf(page, ROOM);
        await page.locator(`${ROOM} [data-window-maximise="off"]`).click();
        await page.waitForSelector(`${ROOM} [data-window-maximise="on"]`, { timeout: 5000 });
        await page.waitForFunction((room) => Number(document.querySelector(room).getAttribute('data-headroom')) > 0, ROOM, { timeout: 10000 }).catch(() => undefined);
        await sleep(500);
        const filled = await page.evaluate((room) => {
          const box = document.querySelector(room).getBoundingClientRect();
          const bar = document.querySelector('[data-stream-bar]').getBoundingClientRect();
          const covered = (x, y) => document.elementFromPoint(x, y)?.closest(room) !== null;
          return {
            box: { left: box.left, top: box.top, width: box.width, bottom: box.bottom },
            barTop: bar.top,
            headroom: Number(document.querySelector(room).getAttribute('data-headroom')),
            corners: [covered(2, 2), covered(innerWidth - 3, 2), covered(innerWidth / 2, 1), covered(2, box.bottom - 3)],
          };
        }, ROOM);
        await page.screenshot({ path: join(SHOTS, `7-filled-${size.width}x${size.height}.png`) });
        assert.ok(filled.headroom > 0, `a companion is out and asks the room for room above it (${filled.headroom}px)`);
        assert.ok(filled.box.top <= 0.5 && filled.box.left <= 0.5 && filled.box.width >= size.width - 1, `${size.width}x${size.height}: filled, the room starts at the very top and is the page's whole width (${JSON.stringify(filled.box)})`);
        assert.ok(filled.box.bottom <= filled.barTop + 0.5 && filled.box.bottom >= filled.barTop - 8, `and reaches down to the bar, not under it (foot ${Math.round(filled.box.bottom)}, bar ${Math.round(filled.barTop)})`);
        assert.deepEqual(filled.corners, [true, true, true, true], 'nothing of the page shows at its corners or along its top');
        // The bar stays in sight and in use. (The mock's first-visit PRIVACY window, a docked window under the filled room, can
        // hang over the bar's end at this size: kept as it is, pressed in the page because the room covers its key.)
        await page.evaluate(() => [...document.querySelectorAll('button')].find((key) => key.textContent.includes('KEEP THESE SETTINGS'))?.click());
        await page.waitForFunction(() => ![...document.querySelectorAll('button')].some((key) => key.textContent.includes('KEEP THESE SETTINGS')), null, { timeout: 5000 }).catch(() => undefined);
        await page.locator('[data-stream-bar-queue]').click();
        await page.waitForSelector('#stream-queue-search', { timeout: 10000 });
        await page.keyboard.press('Escape');
        await page.waitForFunction(() => document.querySelector('#stream-queue-search') === null, null, { timeout: 10000 });
        // The same key puts it back.
        await page.locator(`${ROOM} [data-window-maximise="on"]`).click();
        await page.waitForSelector(`${ROOM} [data-window-maximise="off"]`, { timeout: 5000 });
        await sleep(400);
        const back = await rectOf(page, ROOM);
        assert.ok(['left', 'top', 'width', 'height'].every((side) => Math.abs(back[side] - before[side]) < 3), `pressed again, it is back where it was (${Math.round(before.width)}x${Math.round(before.height)} -> ${Math.round(back.width)}x${Math.round(back.height)})`);
        pass(`${size.width}x${size.height}: [ □ ] fills the whole page down to the bar (a companion out), the bar works, [ ❐ ] puts it back`);
      }
      await page.evaluate(() => localStorage.removeItem('debaser-companion'));
      await page.setViewportSize({ width: 1440, height: 900 });
    }

    if (wants(8)) {
      console.log('8. THE TITLE LINE: VIS, CANVAS (REMOTE, DEVICES) AND CHAT RIGHT OF THE NAME, NO RULES; CHAT FOLDS AND IS KEPT; FULL SCREEN KEEPS THE CORNER');
      // Luke, 2026-12-06 (R1206-04): "the vis, canvas and remote, need to be moved into the top bar when not in fulslcreen, to the
      // right of "swedens room" remove also the ---- . chat needs to be collapsable with a new button that sits with those ones,
      // devices is effectively also included with them now". At his laptop's width.
      await page.setViewportSize({ width: 1366, height: 768 });
      await open(page, '/files?kind=video');
      if ((await page.locator('[data-main-room-live]').count()) === 0) await pressPlay(page);
      await page.waitForSelector('[data-main-room-live]', { timeout: 30000 });
      if ((await page.locator(ROOM).getAttribute('data-minimized')) === 'true') await page.locator('[data-room-shelf-key] button').click();
      await page.evaluate(() => localStorage.removeItem('debaser.site.room-chat-folded.v1'));
      await page.waitForSelector(`${ROOM} .title-line [data-visualiser-toggle]`, { timeout: 15000 });
      const line = await page.evaluate((room) => {
        const title = document.querySelector(`${room} .title-line`);
        const box = (element) => (element === null ? null : element.getBoundingClientRect());
        const name = box(title.firstElementChild);
        const keyOf = (selector) => box(title.querySelector(selector));
        const style = (which) => getComputedStyle(title, which);
        return {
          name: title.firstElementChild.innerText.trim(),
          nameRight: name.right,
          vis: keyOf('[data-visualiser-toggle]'),
          canvas: keyOf('[data-canvas-toggle]'),
          chat: keyOf('[data-room-chat-key]'),
          chatText: title.querySelector('[data-room-chat-key]')?.innerText.trim() ?? null,
          fold: keyOf('[data-window-key="fold"]') ?? keyOf('button[aria-label^="Fold"]'),
          // Every room key, wherever it is, must sit in the place after the name (REMOTE and DEVICES show only with a PC or another device).
          strays: [...title.querySelectorAll('[data-visualiser-toggle], [data-canvas-toggle], [data-screen-toggle], [data-room-devices-key], [data-room-chat-key]')].filter((key) => key.closest('[data-title-after]') === null).length,
          inCorner: document.querySelectorAll(`${room} [data-room-corner-keys]`).length,
          before: style('::before').display,
          after: style('::after').visibility,
        };
      }, ROOM);
      console.log(`     title line: ${JSON.stringify({ name: line.name, nameRight: Math.round(line.nameRight), vis: Math.round(line.vis.left), canvas: Math.round(line.canvas.left), chat: Math.round(line.chat.left), fold: Math.round(line.fold.left), before: line.before, after: line.after })}`);
      await page.screenshot({ path: join(SHOTS, '8-title-line.png') });
      assert.match(line.name, /'S ROOM$/, `the title line starts with the room's own name (${line.name})`);
      assert.ok(line.vis.left > line.nameRight && line.vis.left - line.nameRight < 40, `[ VIS ] sits right after the name (name ends ${Math.round(line.nameRight)}, VIS at ${Math.round(line.vis.left)})`);
      assert.ok(line.canvas.left > line.vis.left && line.chat.left > line.canvas.left, 'then [ CANVAS ], then [ CHAT ], in that order');
      assert.equal(line.chatText, '[ CHAT ]', 'the new key reads [ CHAT ]');
      assert.ok(line.chat.right < line.fold.left, 'and all of them before the window\'s own keys at the right end');
      assert.equal(line.strays, 0, 'no room key (VIS, CANVAS, REMOTE, DEVICES, CHAT) anywhere else on the title line');
      assert.equal(line.inCorner, 0, 'not in the picture\'s corner any more while the window is not full screen');
      assert.equal(line.before, 'none', 'no ruled line before the name');
      assert.equal(line.after, 'hidden', 'no ruled line after it either (its place is a clear gap)');
      pass('your room\'s title line: NAME\'S ROOM [ VIS ] [ CANVAS ] [ CHAT ], no ruled lines, the window\'s keys at the right');

      // The keys still work from the title line: VIS on, then off.
      await page.locator(`${ROOM} .title-line [data-visualiser-toggle]`).click();
      await page.waitForSelector(`${ROOM} .title-line [data-visualiser-toggle="on"]`, { timeout: 5000 });
      await page.locator(`${ROOM} .title-line [data-visualiser-toggle]`).click();
      await page.waitForSelector(`${ROOM} .title-line [data-visualiser-toggle="off"]`, { timeout: 5000 });
      assert.equal(await page.locator(`${ROOM}[data-dock-window]`).getAttribute('data-minimized'), null, 'pressing it moved nothing and folded nothing');
      pass('[ VIS ] on the title line switches the visualiser on and off');

      // [ CHAT ]: folds the chat column away, the picture takes the width; kept after a reload; pressed again it is back.
      const pictureWidth = async () => (await rectOf(page, `${ROOM} [data-room-picture]`))?.width ?? 0;
      const openWidth = await pictureWidth();
      const chatAt = (await rectOf(page, `${ROOM} [data-room-chat-key]`)).left;
      await page.locator(`${ROOM} [data-room-chat-key]`).click();
      await page.waitForSelector(`${ROOM} [data-room-chat-column="folded"]`, { state: 'attached', timeout: 5000 });
      await sleep(400);
      const folded = { chat: await page.locator(`${ROOM} #watch-chat`).isVisible(), picture: await pictureWidth(), key: await page.locator(`${ROOM} [data-room-chat-key]`).getAttribute('aria-expanded') };
      await page.screenshot({ path: join(SHOTS, '8-chat-folded.png') });
      assert.equal(folded.chat, false, 'folded: the chat box is out of sight');
      assert.ok(folded.picture > openWidth + 100, `and the picture is wider for it (${Math.round(openWidth)} -> ${Math.round(folded.picture)})`);
      assert.equal(folded.key, 'false', 'the key says the chat is folded');
      const chatAfter = (await rectOf(page, `${ROOM} [data-room-chat-key]`)).left;
      assert.ok(Math.abs(chatAfter - chatAt) < 1, `[ CHAT ] stayed under the pointer, so a second press unfolds (${Math.round(chatAt)} -> ${Math.round(chatAfter)})`);
      // The cog lived in the chat column: folded, it is on the title line, and it opens the room's settings.
      const titleCog = page.locator(`${ROOM} .title-line [data-room-settings-key="title"]`);
      assert.equal(await titleCog.isVisible(), true, 'folded: the room\'s cog is on the title line');
      await titleCog.click();
      await page.waitForSelector('[data-room-settings]', { timeout: 5000 });
      await closeCog(page);
      await open(page, '/files?kind=video');
      if ((await page.locator(ROOM).getAttribute('data-minimized')) === 'true') await page.locator('[data-room-shelf-key] button').click();
      await page.waitForSelector(`${ROOM} [data-room-chat-key]`, { timeout: 30000 });
      assert.equal(await page.locator(`${ROOM} [data-room-chat-column]`).getAttribute('data-room-chat-column'), 'folded', 'after a reload the chat is still folded (kept in this browser)');
      await page.locator(`${ROOM} [data-room-chat-key]`).click();
      await page.waitForSelector(`${ROOM} [data-room-chat-column="open"]`, { timeout: 5000 });
      assert.equal(await page.locator(`${ROOM} #watch-chat`).isVisible(), true, 'pressed again, the chat is back');
      assert.equal(await page.evaluate(() => localStorage.getItem('debaser.site.room-chat-folded.v1')), null, 'and the browser keeps it open');
      pass('[ CHAT ] folds the chat away (the picture wider), a reload keeps it folded, and it comes back');

      // Full screen keeps what it had: the keys in the picture's corner. Out of it, they are back on the title line.
      // The test clip is a few seconds long and may have ended by now, and a reload leaves an ended room as it is (main,
      // 2026-12-19, the room keeps its place): it is put on again if so, going round, so there is a picture to fill the screen.
      const gone = await page.evaluate((room) => document.querySelector(`${room} video[data-watch-video]`)?.ended !== false, ROOM);
      if (gone) await pressPlay(page);
      await page.waitForFunction((room) => {
        const video = document.querySelector(`${room} video[data-watch-video]`);
        if (video === null || video.videoWidth === 0) return false;
        video.loop = true;
        return true;
      }, ROOM, { timeout: 30000 });
      const ROOM_FULL ='button[aria-label="Fullscreen"]:not([data-site-fullscreen-key])';
      await page.waitForFunction((sel) => document.querySelector(sel) !== null, ROOM_FULL, { timeout: 20000 });
      await page.evaluate((sel) => document.querySelector(sel).click(), ROOM_FULL);
      await page.waitForFunction(() => document.fullscreenElement !== null, null, { timeout: 8000 });
      await page.waitForFunction(() => document.fullscreenElement.querySelector('[data-room-corner-keys] [data-visualiser-toggle]') !== null, null, { timeout: 5000 });
      const full = await page.evaluate((room) => ({
        corner: document.fullscreenElement.querySelectorAll('[data-room-corner-keys] [data-visualiser-toggle], [data-room-corner-keys] [data-canvas-toggle]').length,
        onTitle: document.querySelectorAll(`${room} .title-line [data-visualiser-toggle]`).length,
      }), ROOM);
      await page.screenshot({ path: join(SHOTS, '8-fullscreen.png') });
      assert.deepEqual(full, { corner: 2, onTitle: 0 }, 'full screen: VIS and CANVAS are in the picture\'s corner, as before');
      await page.evaluate(() => document.exitFullscreen());
      await page.waitForFunction(() => document.fullscreenElement === null, null, { timeout: 8000 });
      await page.waitForSelector(`${ROOM} .title-line [data-visualiser-toggle]`, { timeout: 5000 });
      assert.equal(await page.locator(`${ROOM} [data-room-corner-keys]`).count(), 0, 'out of full screen they are back on the title line, not the corner');
      pass('full screen keeps VIS and CANVAS in the picture\'s corner; out of it they are on the title line again');
      await page.setViewportSize({ width: 1440, height: 900 });
    }

    /** The room window open with the test video going round (so the screen never goes blank, and FIT with it). */
    const roomAgain = async () => {
      await open(page, '/files?kind=video');
      await page.waitForFunction((room) => document.querySelector(`${room} video[data-watch-video]`) !== null, ROOM, { timeout: 8000 }).catch(() => pressPlay(page));
      await page.waitForFunction((room) => (document.querySelector(`${room} video[data-watch-video]`)?.videoWidth ?? 0) > 0, ROOM, { timeout: 30000 });
      if ((await page.locator(ROOM).getAttribute('data-minimized')) === 'true') await page.locator('[data-room-shelf-key] button').click();
      await page.evaluate((room) => {
        document.querySelector(`${room} video[data-watch-video]`).loop = true;
      }, ROOM);
      await page.waitForSelector(`${ROOM} .title-line [data-visualiser-toggle]`, { timeout: 15000 });
      await page.waitForSelector(`${ROOM} [data-room-fit]`, { timeout: 15000 });
    };
    const foldChat = async (away) => {
      const key = page.locator(`${ROOM} [data-room-chat-key]`);
      if (((await key.getAttribute('data-room-chat-key')) === 'folded') !== away) await key.click();
      await page.waitForSelector(`${ROOM} [data-room-chat-column="${away ? 'folded' : 'open'}"]`, { state: 'attached', timeout: 5000 });
      await page.mouse.move(5, 5);
    };

    if (wants(9)) {
      console.log('9. THE TITLE LINE IN A NARROW WINDOW: EVERY KEY INSIDE AND PRESSABLE, THE NAME STILL THERE');
      // The review of R1206-04: at about 600 wide the new keys pushed the window's own ([ FIT ], hide, fill, close) out of it.
      await page.setViewportSize({ width: 1440, height: 900 });
      // "Is the engine there?" answered yes for THE PC, so REMOTE is drawn; nothing is connected to.
      await context.route(/\/api\/screens\//, (route) => {
        const url = new URL(route.request().url());
        if (url.pathname === '/api/screens/host' && !url.search.includes('server')) return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ available: true, settings: null, drive: false }) });
        return route.fulfill({ status: 404, contentType: 'application/json', body: '{}' });
      });
      await page.evaluate(() => localStorage.removeItem('debaser.site.room-chat-folded.v1'));
      await roomAgain();
      // Another device of the same account in the room: DEVICES is drawn.
      const second = await context.newPage();
      second.on('pageerror', (error) => errors.push(`second tab: ${error.message}`));
      await open(second, '/files?kind=video');
      await page.waitForSelector(`${ROOM} .title-line [data-room-devices-key]`, { timeout: 30000 });
      await page.waitForSelector(`${ROOM} .title-line [data-screen-toggle]`, { timeout: 15000 });

      /** Drags the window's left edge until it is `width` wide (its right edge stays). */
      const makeWide = async (width) => {
        for (let attempt = 0; attempt < 4; attempt += 1) {
          const now = await rectOf(page, ROOM);
          if (Math.abs(now.width - width) < 1) return;
          const y = now.top + now.height / 2;
          await page.mouse.move(now.left + 1, y);
          await page.mouse.down();
          await page.mouse.move(now.left + 1 + (now.width - width), y, { steps: 5 });
          await page.mouse.up();
          await page.mouse.move(5, 5);
        }
        assert.fail(`the window would not go to ${width} wide (${Math.round((await rectOf(page, ROOM)).width)})`);
      };
      const titleLine = () =>
        page.evaluate((room) => {
          const win = document.querySelector(room);
          const box = win.getBoundingClientRect();
          const title = win.querySelector('.title-line');
          const name = title.firstElementChild;
          const keys = [...title.querySelectorAll('button')]
            .filter((key) => key.getClientRects().length > 0 && getComputedStyle(key).visibility === 'visible')
            .map((key) => {
              const at = key.getBoundingClientRect();
              const hit = document.elementFromPoint(at.left + at.width / 2, at.top + at.height / 2);
              return {
                key: key.dataset.windowKey ?? key.innerText.trim(),
                left: at.left,
                top: at.top,
                right: at.right,
                bottom: at.bottom,
                inside: at.left >= box.left && at.right <= box.right && at.top >= box.top && at.bottom <= title.getBoundingClientRect().bottom + 1,
                pressable: hit !== null && (hit === key || key.contains(hit)),
              };
            });
          return { width: box.width, name: name.innerText.trim(), nameWidth: name.getBoundingClientRect().width, nameWhole: name.scrollWidth <= name.clientWidth, keys, line: title.getBoundingClientRect().height };
        }, ROOM);
      const overlapping = (keys) => keys.flatMap((a, at) => keys.slice(at + 1).filter((b) => a.left < b.right - 0.5 && b.left < a.right - 0.5 && a.top < b.bottom - 0.5 && b.top < a.bottom - 0.5).map((b) => `${a.key} and ${b.key}`));
      const shot = async (name) => {
        const at = await rectOf(page, ROOM);
        await page.screenshot({ path: join(SHOTS, `${name}.png`), clip: { x: at.left - 4, y: at.top - 4, width: at.width + 8, height: at.height + 8 } });
      };
      const ROOM_KEYS = ['[ VIS ]', '[ CANVAS ]', '[ REMOTE ]', '[ DEVICES ]', '[ CHAT ]'];
      const OWN_KEYS = ['[ FIT ]', 'fold', 'fill', 'close'];
      for (const width of [600, 560]) {
        for (const away of [false, true]) {
          const what = `${width} wide, the chat ${away ? 'folded (the cog on the line too)' : 'open'}`;
          await claim(`${what}: all five of the room's keys and the window's own are inside it and pressable, and the name shows`, async () => {
            await foldChat(away);
            await makeWide(width);
            const line = await titleLine();
            console.log(`     ${what}: name "${line.name}" ${Math.round(line.nameWidth)}px${line.nameWhole ? '' : ' (cut short)'}, the line ${Math.round(line.line)}px tall, outside the window: ${line.keys.filter((key) => !key.inside).map((key) => key.key).join(' ') || 'nothing'}`);
            await shot(`9-${width}-${away ? 'folded' : 'open'}`);
            const wanted = [...ROOM_KEYS, ...(away ? ['[ ⚙︎ ]'] : []), ...OWN_KEYS];
            assert.deepEqual(line.keys.map((key) => key.key), wanted, 'every key is on the line, in order');
            assert.deepEqual(line.keys.filter((key) => !key.inside).map((key) => key.key), [], `keys outside the window at ${what}`);
            assert.deepEqual(line.keys.filter((key) => !key.pressable).map((key) => key.key), [], `keys that cannot be pressed at ${what}`);
            assert.deepEqual(overlapping(line.keys), [], `no key lies over another at ${what}`);
            assert.ok(line.nameWhole || line.nameWidth >= 100, `the name keeps its place (${Math.round(line.nameWidth)}px of "${line.name}")`);
            assert.ok(line.line < 60, `and the line is two rows at most (${Math.round(line.line)}px)`);
          });
        }
      }
      await claim('at every width from 920 down to 780, and at 560, folding the chat leaves [ CHAT ] where it was pressed, so a second press brings it back', async () => {
        // The cog comes onto the line as the chat folds: near the width where the keys take their own row, that alone would move them.
        const rows = new Set();
        for (const width of [920, 900, 880, 860, 840, 820, 800, 780, 560]) {
          await makeWide(width);
          await foldChat(false);
          const before = await rectOf(page, `${ROOM} [data-room-chat-key]`);
          await foldChat(true);
          const after = await rectOf(page, `${ROOM} [data-room-chat-key]`);
          rows.add((await titleLine()).line < 45 ? 1 : 2);
          assert.ok(Math.abs(before.left - after.left) < 1 && Math.abs(before.top - after.top) < 1, `${width} wide: it moved from ${Math.round(before.left)},${Math.round(before.top)} to ${Math.round(after.left)},${Math.round(after.top)}`);
        }
        assert.deepEqual([...rows].sort(), [1, 2], 'the widths looked at have the line in one row and in two');
      });
      await claim('560 wide: the whole of REMOTE\'s list is inside the window', async () => {
        await page.locator(`${ROOM} [data-screen-toggle]`).click({ timeout: 5000 });
        await page.waitForSelector(`${ROOM} [data-remote-choices] [data-remote-choice="engine"]`, { timeout: 10000 });
        const [win, list] = [await rectOf(page, ROOM), await rectOf(page, `${ROOM} [data-remote-choices]`)];
        await shot('9-560-remote');
        await page.locator(`${ROOM} [data-screen-toggle]`).click({ timeout: 5000 });
        await page.mouse.move(5, 5);
        assert.ok(list.left >= win.left && list.right <= win.right, `the list is ${Math.round(list.left - win.left)} to ${Math.round(list.right - win.left)} in a window ${Math.round(win.width)} wide`);
      });
      await claim('560 wide: fill, its way back and hide are pressed and do what they say', async () => {
        await page.locator(`${ROOM} [data-window-key="fill"]`).click({ timeout: 5000 });
        await page.locator(`${ROOM} [data-window-key="restore"]`).click({ timeout: 5000 });
        await page.waitForSelector(`${ROOM} [data-window-key="fill"]`, { timeout: 5000 });
        assert.ok(Math.abs((await rectOf(page, ROOM)).width - 560) < 2, 'filled and back to 560');
        await page.locator(`${ROOM} [data-window-key="fold"]`).click({ timeout: 5000 });
        await page.waitForSelector(`${ROOM}[data-minimized="true"]`, { state: 'attached', timeout: 5000 });
        await page.locator('[data-room-shelf-key] button').click();
        await page.waitForFunction((room) => document.querySelector(room).getAttribute('data-minimized') === null, ROOM, { timeout: 5000 });
      });
      await claim('[ FIT ] in a narrow window leaves no bars, though the title line takes another row or gives one back', async () => {
        for (const away of [true, false]) {
          await foldChat(away);
          await makeWide(away ? 560 : 900);
          await page.locator(`${ROOM} [data-room-fit]`).click({ timeout: 5000 });
          await page.mouse.move(5, 5);
          // Its four steps done and the box still: the same size twice, a quarter of a second apart.
          await page.waitForFunction((room) => {
            const at = document.querySelector(room).getBoundingClientRect();
            const said = `${at.width}x${at.height}`;
            const since = window.__fitStill?.said === said ? window.__fitStill.since : performance.now();
            window.__fitStill = { said, since };
            return performance.now() - since > 250;
          }, ROOM, { timeout: 5000, polling: 50 });
          const fit = await page.evaluate((room) => {
            const picture = document.querySelector(`${room} [data-room-picture]`).getBoundingClientRect();
            return { shape: picture.width / picture.height, width: document.querySelector(room).getBoundingClientRect().width, line: document.querySelector(`${room} .title-line`).getBoundingClientRect().height };
          }, ROOM);
          console.log(`     fitted with the chat ${away ? 'folded' : 'open'}: ${Math.round(fit.width)} wide, the line ${Math.round(fit.line)}px, the picture ${fit.shape.toFixed(3)}`);
          assert.ok(Math.abs(fit.shape - 16 / 9) < 0.02, `a 16:9 video's box is 16:9 (${fit.shape.toFixed(3)})`);
        }
      });
      await foldChat(false);
      await second.close();
    }

    if (wants(10)) {
      console.log('10. THE CHAT FOLDED: [ CHAT ] COUNTS WHAT OTHERS SAY, AND UNFOLDING SHOWS THE NEWEST LINE');
      await page.setViewportSize({ width: 1440, height: 900 });
      await page.evaluate(() => localStorage.removeItem('debaser.site.room-chat-folded.v1'));
      await roomAgain();
      /** Lines said in your room by somebody else (or by you, on another device), written into the mock store and told to this tab as another tab's are. */
      const say = (words, by = 'somebody-else') =>
        page.evaluate(
          ([said, author]) => {
            const tables = JSON.parse(localStorage.getItem('debaser.watch.v1'));
            const room = tables.rooms.find((held) => held.hostId === 'drive-user' && held.origin === 'music' && held.endedAt === null);
            const last = tables.messages.reduce((latest, message) => Math.max(latest, Date.parse(message.createdAt)), 0);
            said.forEach((body, at) =>
              tables.messages.push({ id: crypto.randomUUID(), roomId: room.id, queueEntryId: null, mediaItemId: null, authorId: author, authorLabel: author === 'drive-user' ? 'TEST DRIVE' : 'SOMEBODY', body, mediaSeconds: 0, createdAt: new Date(Math.max(Date.now(), last + 1) + at).toISOString() }),
            );
            localStorage.setItem('debaser.watch.v1', JSON.stringify(tables));
            const wire = new BroadcastChannel('debaser-watch');
            wire.postMessage({ type: 'changed', roomId: room.id });
            wire.close();
          },
          [words, by],
        );
      const inList = (words) => page.waitForFunction(([room, text]) => [...document.querySelectorAll(`${room} [data-watch-message]`)].some((line) => line.textContent.includes(text)), [ROOM, words], { timeout: 10000 });
      const chatKey = () =>
        page.evaluate((room) => {
          const key = document.querySelector(`${room} [data-room-chat-key]`);
          const paint = getComputedStyle(key).backgroundColor;
          return { words: key.innerText.trim(), name: key.getAttribute('aria-label'), filled: paint !== 'rgba(0, 0, 0, 0)' && paint !== 'transparent' };
        }, ROOM);
      /** The last line of the chat is in sight inside the list, not under its foot. */
      const newestInView = () =>
        page.evaluate((room) => {
          const lines = [...document.querySelectorAll(`${room} [data-watch-message]`)];
          const last = lines[lines.length - 1];
          const list = last.closest('ol').getBoundingClientRect();
          const at = last.getBoundingClientRect();
          return { said: last.textContent.match(/LINE \d+|FOLDED \w+|AFTER \w+/)?.[0], inView: at.bottom <= list.bottom + 1 && at.top >= list.top - 1 && at.height > 0, below: Math.round(at.bottom - list.bottom) };
        }, ROOM);

      await say(Array.from({ length: 40 }, (_, at) => `LINE ${at + 1}`));
      await inList('LINE 40');
      assert.equal((await newestInView()).inView, true, 'with the chat open, the newest line is in view as it comes');
      await claim('open, the key reads [ CHAT ] and is filled; folded with nothing new, it reads [ CHAT ] and is not', async () => {
        await page.mouse.move(5, 5);
        assert.deepEqual(await chatKey(), { words: '[ CHAT ]', name: 'Hide the chat', filled: true });
        await foldChat(true);
        assert.deepEqual(await chatKey(), { words: '[ CHAT ]', name: 'Show the chat', filled: false });
      });
      await foldChat(true);
      await say(['FOLDED MINE'], 'drive-user');
      await say(['FOLDED ONE', 'FOLDED TWO']);
      await inList('FOLDED TWO');
      await claim('folded, two lines from somebody else (and one of yours) make it [ CHAT 2 ], filled, and its name says so', async () => {
        const key = await chatKey();
        await page.screenshot({ path: join(SHOTS, '10-chat-2.png') });
        assert.deepEqual(key, { words: '[ CHAT 2 ]', name: 'Show the chat: 2 new lines', filled: true });
      });
      await roomAgain();
      await inList('FOLDED TWO');
      await claim('after a reload it still says 2; one more line makes it 3', async () => {
        assert.equal((await chatKey()).words, '[ CHAT 2 ]');
        await say(['FOLDED THREE']);
        await inList('FOLDED THREE');
        assert.equal((await chatKey()).words, '[ CHAT 3 ]');
      });
      await claim('unfolded, the newest line is in view', async () => {
        await foldChat(false);
        const seen = await newestInView();
        await page.screenshot({ path: join(SHOTS, '10-unfolded.png') });
        assert.ok(seen.inView, `the last line (${seen.said}) is ${seen.below}px below the list's foot`);
        await page.setViewportSize({ width: 1440, height: 760 });
        await page.waitForFunction(() => window.innerHeight === 760, null, { timeout: 5000 });
        await page.evaluate(() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))));
        const shorter = await newestInView();
        await page.setViewportSize({ width: 1440, height: 900 });
        assert.ok(shorter.inView, `and on a shorter page the last line (${shorter.said}) is ${shorter.below}px below the list's foot`);
      });
      await claim('and folding and unfolding with nothing new said in between does too', async () => {
        await foldChat(true);
        await foldChat(false);
        const seen = await newestInView();
        assert.ok(seen.inView, `the last line (${seen.said}) is ${seen.below}px below the list's foot`);
      });
      await claim('a picture sent while it was folded loads once it is open, and the newest line is still in view', async () => {
        // The picture itself is a plain test rectangle answered here; GIPHY is never asked.
        await context.route(/giphy\.com/, (route) => route.fulfill({ status: 200, contentType: 'image/svg+xml', body: '<svg xmlns="http://www.w3.org/2000/svg" width="300" height="150"><rect width="300" height="150" fill="#357"/></svg>' }));
        await foldChat(true);
        await say(['https://media.giphy.com/media/debaserdrive/giphy.gif', 'AFTER PICTURE']);
        await inList('AFTER PICTURE');
        await foldChat(false);
        await page.waitForFunction((room) => { const picture = document.querySelector(`${room} [data-watch-message] img[src*="giphy"]`); return picture !== null && picture.complete && picture.getBoundingClientRect().height > 100; }, ROOM, { timeout: 10000 });
        await page.evaluate(() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))));
        const seen = await newestInView();
        assert.ok(seen.inView, `the last line (${seen.said}) is ${seen.below}px below the list's foot`);
      });
      await claim('unfolding cleared the count: folded again it is [ CHAT ], not filled', async () => {
        await foldChat(true);
        assert.deepEqual(await chatKey(), { words: '[ CHAT ]', name: 'Show the chat', filled: false });
      });
      await claim('a room first met with the chat folded counts only what is said from then on', async () => {
        await page.evaluate(() => localStorage.removeItem('debaser.site.room-chat-seen.v1'));
        await roomAgain();
        await inList('FOLDED THREE');
        assert.equal((await chatKey()).words, '[ CHAT ]', 'the lines from before are not new');
        await say(['AFTER ONE']);
        await inList('AFTER ONE');
        assert.equal((await chatKey()).words, '[ CHAT 1 ]');
      });
      await foldChat(false);
    }

    if (wants(11)) {
      console.log('11. NO RULED LINE AFTER THE KEYS IN THE MATERIALS THAT DRAW THEIR OWN');
      await page.setViewportSize({ width: 1440, height: 900 });
      await roomAgain();
      await foldChat(false);
      const worn = await page.evaluate(() => document.documentElement.getAttribute('data-constitution'));
      for (const material of ['original', 'dithered', 'bevel', 'riso']) {
        await claim(`${material}: the title line's clear gap has nothing painted in it`, async () => {
          await page.evaluate((id) => document.documentElement.setAttribute('data-constitution', id), material);
          // From the last of the room's keys to the window's own: where the second ruled line stood.
          const gap = await page.evaluate((room) => {
            const title = document.querySelector(`${room} .title-line`);
            const keys = title.querySelector('[data-title-after]').getBoundingClientRect();
            const own = title.lastElementChild.getBoundingClientRect();
            const line = title.getBoundingClientRect();
            return { x: Math.ceil(keys.right) + 3, y: Math.ceil(line.top) + 1, width: Math.floor(own.left - keys.right) - 8, height: Math.floor(line.height) - 2 };
          }, ROOM);
          assert.ok(gap.width > 60, `there is a gap to look at (${gap.width}px)`);
          const asIs = await page.screenshot({ clip: gap });
          // The same gap with that line taken away altogether: the two pictures are the same, dot for dot.
          const without = await page.addStyleTag({ content: `${ROOM} .title-line::after { opacity: 0 !important; }` });
          const bare = await page.screenshot({ clip: gap });
          await without.evaluate((style) => style.remove());
          await page.screenshot({ path: join(SHOTS, `11-${material}.png`), clip: await page.evaluate((room) => { const at = document.querySelector(`${room} .title-line`).getBoundingClientRect(); return { x: at.left, y: at.top, width: at.width, height: at.height }; }, ROOM) });
          assert.ok(asIs.equals(bare), 'something is painted where the ruled line was');
        });
      }
      await page.evaluate((id) => (id === null ? document.documentElement.removeAttribute('data-constitution') : document.documentElement.setAttribute('data-constitution', id)), worn);
    }

    if (wants(12)) {
      console.log("12. THE CHAT COUNT (2026-12-22): LINES THAT CANNOT BE SEEN ARE NOT READ, AND THE PHONE'S ROOM READS THEM AS THE DESKTOP'S DOES");
      await page.setViewportSize({ width: 1440, height: 900 });
      await page.evaluate(() => localStorage.removeItem('debaser.site.room-chat-folded.v1'));
      await page.evaluate(() => localStorage.removeItem('debaser.site.room-chat-seen.v1'));
      await roomAgain();
      const say = (words, by = 'somebody-else') =>
        page.evaluate(
          ([said, author]) => {
            const tables = JSON.parse(localStorage.getItem('debaser.watch.v1'));
            const room = tables.rooms.find((held) => held.hostId === 'drive-user' && held.origin === 'music' && held.endedAt === null);
            const last = tables.messages.reduce((latest, message) => Math.max(latest, Date.parse(message.createdAt)), 0);
            said.forEach((body, at) =>
              tables.messages.push({ id: crypto.randomUUID(), roomId: room.id, queueEntryId: null, mediaItemId: null, authorId: author, authorLabel: 'SOMEBODY', body, mediaSeconds: 0, createdAt: new Date(Math.max(Date.now(), last + 1) + at).toISOString() }),
            );
            localStorage.setItem('debaser.watch.v1', JSON.stringify(tables));
            const wire = new BroadcastChannel('debaser-watch');
            wire.postMessage({ type: 'changed', roomId: room.id });
            wire.close();
          },
          [words, by],
        );
      const inList = (words) => page.waitForFunction(([room, text]) => [...document.querySelectorAll(`${room} [data-watch-message]`)].some((line) => line.textContent.includes(text)), [ROOM, words], { timeout: 10000 });
      const chatWords = () => page.evaluate((room) => document.querySelector(`${room} [data-room-chat-key]`).innerText.trim(), ROOM);
      /** Where this browser has had the room's chat in sight to, and the newest line said there. */
      const marks = () =>
        page.evaluate(() => {
          const tables = JSON.parse(localStorage.getItem('debaser.watch.v1'));
          const room = tables.rooms.find((held) => held.hostId === 'drive-user' && held.origin === 'music' && held.endedAt === null);
          const newest = tables.messages.filter((message) => message.roomId === room.id).reduce((latest, message) => (message.createdAt > latest ? message.createdAt : latest), '');
          return { room: room.id, seen: JSON.parse(localStorage.getItem('debaser.site.room-chat-seen.v1') ?? '{}')[room.id] ?? null, newest };
        });
      const caughtUp = () => page.waitForFunction(() => {
        const tables = JSON.parse(localStorage.getItem('debaser.watch.v1'));
        const room = tables.rooms.find((held) => held.hostId === 'drive-user' && held.origin === 'music' && held.endedAt === null);
        const newest = tables.messages.filter((message) => message.roomId === room.id).reduce((latest, message) => (message.createdAt > latest ? message.createdAt : latest), '');
        return (JSON.parse(localStorage.getItem('debaser.site.room-chat-seen.v1') ?? '{}')[room.id] ?? '') >= newest;
      }, null, { timeout: 8000 });
      const hidePage = (hidden) =>
        page.evaluate((away) => {
          if (away) Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => 'hidden' });
          else delete document.visibilityState;
          document.dispatchEvent(new Event('visibilitychange'));
        }, hidden);

      await foldChat(false);
      await say(['SIGHT ONE']);
      await inList('SIGHT ONE');
      await claim('open and in sight, a new line is read: it moves "seen" up to it', async () => {
        await caughtUp();
      });
      await claim('the page in the background (a tab behind another): lines that come are not read; folding the chat then counts them', async () => {
        await hidePage(true);
        await page.waitForFunction((room) => document.querySelector(`${room} [data-chat-in-sight]`)?.getAttribute('data-chat-in-sight') === 'no', ROOM, { timeout: 5000 });
        await say(['HIDDEN ONE', 'HIDDEN TWO']);
        await inList('HIDDEN TWO');
        await sleep(1000);
        const held = await marks();
        const sight = await page.evaluate(() => [document.visibilityState, document.querySelector('[data-chat-in-sight]')?.getAttribute('data-chat-in-sight')]);
        assert.ok(held.seen !== null && held.seen < held.newest, `seen ${held.seen} is behind the newest line ${held.newest} (page ${sight[0]}, chat in sight: ${sight[1]})`);
        await foldChat(true);
        assert.equal(await chatWords(), '[ CHAT 2 ]', 'the two lines nobody saw are counted');
        await hidePage(false);
        await foldChat(false);
        await caughtUp();
        await foldChat(true);
        assert.equal(await chatWords(), '[ CHAT ]', 'seen once the chat is open and the page is in front: nothing is new');
        await foldChat(false);
      });
      await claim('the room window folded away ([ _ ]) with the chat open: lines are not read until the window is shown again', async () => {
        await page.locator(`${ROOM} [data-window-key="fold"]`).click({ timeout: 5000 });
        await page.waitForSelector(`${ROOM}[data-minimized="true"]`, { state: 'attached', timeout: 5000 });
        await page.waitForFunction((room) => document.querySelector(`${room} [data-chat-in-sight]`)?.getAttribute('data-chat-in-sight') === 'no', ROOM, { timeout: 5000 });
        await say(['WINDOW ONE']);
        await sleep(1200);
        const held = await marks();
        const sight = await page.evaluate(() => [document.visibilityState, document.querySelector('[data-chat-in-sight]')?.getAttribute('data-chat-in-sight')]);
        assert.ok(held.seen !== null && held.seen < held.newest, `seen ${held.seen} is behind the newest line ${held.newest} (page ${sight[0]}, chat in sight: ${sight[1]})`);
        await page.locator('[data-room-shelf-key] button').click();
        await page.waitForFunction((room) => document.querySelector(room).getAttribute('data-minimized') === null, ROOM, { timeout: 5000 });
        await caughtUp();
      });
      await claim("the phone's room: lines read there are seen here, though the desktop has the chat folded", async () => {
        await foldChat(true);
        await say(['PHONE ONE']);
        await inList('PHONE ONE');
        assert.equal(await chatWords(), '[ CHAT 1 ]', 'folded here, the line is new');
        const { room } = await marks();
        const phone = await context.newPage();
        phone.on('pageerror', (error) => errors.push(`phone: ${error.message}`));
        await phone.setViewportSize({ width: 390, height: 844 });
        // The phone's layout is asked for by a cookie (a desktop browser is sent to the desktop's room otherwise); the same browser store, so "seen" is shared.
        await context.addCookies([{ name: 'debaser-layout', value: 'phone-always', url: BASE }]);
        await phone.goto(`${BASE}/m/room/${room}`, { waitUntil: 'domcontentloaded' });
        await phone.waitForFunction((text) => [...document.querySelectorAll('[data-watch-message]')].some((line) => line.textContent.includes(text)), 'PHONE ONE', { timeout: 30000 });
        await phone.screenshot({ path: join(SHOTS, '12-phone.png') });
        await caughtUp();
        assert.equal(await phone.locator('[data-room-chat-key]').count(), 0, 'it is the phone\'s room: no CHAT key to fold');
        await phone.close();
        await context.clearCookies({ name: 'debaser-layout' });
        await page.waitForFunction((room) => document.querySelector(`${room} [data-room-chat-key]`).innerText.trim() === '[ CHAT ]', ROOM, { timeout: 8000 });
        assert.equal(await chatWords(), '[ CHAT ]', 'back on the desktop nothing comes back as new');
      });
      await foldChat(false);
    }

    assert.deepEqual(errors, [], `no page errors (${errors.join(' | ')})`);
    assert.deepEqual(blocked, [], 'nothing went to the live database');
    assert.deepEqual(red, [], `${red.length} RED`);
    console.log(`\nDRIVE ROOMUI PASSED: ${passed} steps`);
  } catch (error) {
    await page.screenshot({ path: join(SHOTS, 'failed.png') }).catch(() => undefined);
    console.error(`\nDRIVE ROOMUI FAILED after ${passed} steps: ${error.message}`);
    if (errors.length) console.error(`page errors: ${errors.join(' | ')}`);
    process.exitCode = 1;
  } finally {
    await browser.close();
  }
})();
