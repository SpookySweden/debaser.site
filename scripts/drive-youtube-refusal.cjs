/*
 * Drives what a room says when YouTube's player refuses a video (R1130-39): the note carries the number YouTube gave
 * (THIS LINK WON'T PLAY HERE · YOUTUBE ERROR 150). When the player's script never loads (blocked here by aborting the
 * request, R1130-73) it says that instead. The note must lie inside the room's picture, wide and narrow.
 * Not in `npm run checks`: it needs a running site.
 *
 *   node scripts/drive-youtube-refusal.cjs --base http://localhost:3337
 *
 * For a local dev server on mock data only. YouTube is never asked: its script is a stand-in served here, which plays
 * until the page is told what to refuse with. A visitor's own room, so nothing is signed in and nothing is written.
 */
const assert = require('node:assert/strict');
const { chromium } = require('playwright-core');
const { findChrome } = require('./browser.cjs');

const args = process.argv.slice(2);
const BASE = args.includes('--base') ? args[args.indexOf('--base') + 1] : 'http://localhost:3337';
const SONG = '/drive-refusal.wav';
const LINK = 'https://www.youtube.com/watch?v=aqz-KE-bpKQ';
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const FAKE_YT = `(() => {
  const STATE = { unstarted: -1, ended: 0, playing: 1, paused: 2, buffering: 3, cued: 5 };
  window.YT = {
    PlayerState: STATE,
    Player: function (element, options) {
      const player = this;
      let since = null, gone = false;
      const refuses = window.__youtubeRefuses;
      const say = (data) => setTimeout(() => !gone && options.events.onStateChange({ data }), 30);
      Object.assign(player, {
        playVideo() { if (since === null) { since = Date.now(); say(STATE.playing); } },
        pauseVideo() { if (since !== null) { since = null; say(STATE.paused); } },
        seekTo() {},
        getCurrentTime: () => (since === null ? 0 : (Date.now() - since) / 1000),
        getDuration: () => 600,
        setVolume() {}, mute() {}, unMute() {}, setPlaybackRate() {},
        getVideoData: () => ({ isLive: false }),
        destroy() { gone = true; },
      });
      const frame = document.createElement('iframe');
      element.replaceWith(frame);
      setTimeout(() => {
        if (gone) return;
        if (refuses === undefined) options.events.onReady();
        else options.events.onError({ data: refuses });
      }, 60);
    },
  };
  if (typeof window.onYouTubeIframeAPIReady === 'function') window.onYouTubeIframeAPIReady();
})()`;

/** Three quarters of a minute of silence, so the bar has a song to start the room with. Nothing is written to disk. */
function silence() {
  const data = 8000 * 45;
  const wav = Buffer.alloc(44 + data, 128);
  wav.write('RIFF', 0);
  wav.writeUInt32LE(36 + data, 4);
  wav.write('WAVEfmt ', 8);
  wav.writeUInt32LE(16, 16);
  wav.writeUInt16LE(1, 20);
  wav.writeUInt16LE(1, 22);
  wav.writeUInt32LE(8000, 24);
  wav.writeUInt32LE(8000, 28);
  wav.writeUInt16LE(1, 32);
  wav.writeUInt16LE(8, 34);
  wav.write('data', 36);
  wav.writeUInt32LE(data, 40);
  return wav;
}

/** In the page: while your room's window is open the bar along the foot is the room's; its TV key turns it to the music player. */
async function musicFace(page) {
  await page.evaluate(() => document.querySelector('[data-stream-bar-swap="stream"]')?.click());
  await page.waitForSelector('[data-bar-queue]', { timeout: 10000 });
}

async function noteAfterRefusal(browser, code) {
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  await context.addInitScript(
    ({ src }) => {
      const Orig = window.Audio;
      window.__audios = [];
      window.Audio = function (...made) {
        const audio = new Orig(...made);
        window.__audios.push(audio);
        return audio;
      };
      window.Audio.prototype = Orig.prototype;
      if (localStorage.getItem('debaser.audio.mock.v1') === null) {
        localStorage.setItem('debaser.audio.mock.v1', JSON.stringify({ tracks: [{ id: 'drive-song', title: 'THE SONG', credit: 'THE DRIVE', kind: 'TEST', src, length: '0:45', tags: [], folderPath: null, shelf: 'bucket' }] }));
      }
    },
    { src: SONG },
  );
  await context.route(/^https?:\/\/([^/]*\.)?(debaser\.site|supabase\.co)(:\d+)?\//, (route) => route.abort());
  await context.route(`**${SONG}`, (route) => route.fulfill({ status: 200, contentType: 'audio/wav', body: silence() }));
  // `blocked` refuses the player's script from the moment the link is in the queue: this browser could not have taken it
  // otherwise (a pasted link is tried first), as with a link queued from another device.
  let refuseScript = false;
  await context.route(/^https:\/\/www\.youtube\.com\/iframe_api/, (route) => (refuseScript ? route.abort('blockedbyclient') : route.fulfill({ status: 200, contentType: 'text/javascript', body: FAKE_YT })));
  // The second way to the script (R1130-74: this site's route, then the player script's own file) fails with it, so
  // YouTube is not asked either way.
  await context.route('**/api/watch/youtube-widget', (route) => route.fulfill({ status: 200, contentType: 'application/json', body: '{"script":null}' }));
  await context.route(/^https:\/\/www\.youtube\.com\/s\/player\//, (route) => route.abort('blockedbyclient'));
  await context.route(/^https:\/\/www\.youtube\.com\/oembed/,(route) => route.fulfill({ status: 200, contentType: 'application/json', headers: { 'Access-Control-Allow-Origin': '*' }, body: '{"title":"THE REFUSED VIDEO"}' }));
  await context.route(/^https:\/\/(i\.ytimg\.com|www\.youtube-nocookie\.com)\//, (route) => route.fulfill({ status: 404, body: '' }));
  const page = await context.newPage();
  page.on('pageerror', (error) => console.log(`  page error: ${String(error).slice(0, 300)}`));
  try {
    await page.goto(`${BASE}/forum`, { waitUntil: 'domcontentloaded', timeout: 180000 });
    await page.waitForSelector('[data-bar-queue]', { timeout: 120000 });
    await sleep(1500);
    const notNow = page.getByText('NOT NOW', { exact: false });
    if (await notNow.count()) await notNow.first().click().catch(() => undefined);
    await page.waitForFunction(() => window.__audios.length > 0, null, { timeout: 20000 });

    // A song starts the room: the middle of the bar's three transport keys, until it sounds.
    for (let press = 0; press < 5; press += 1) {
      if (await page.evaluate(() => !window.__audios[window.__audios.length - 1].paused)) break;
      await page.evaluate(() => document.querySelector('button[aria-label="Previous track"]').parentElement.querySelectorAll('button')[1].click());
      await sleep(700);
    }
    await page.waitForSelector('[data-own-room-door="shut"]', { timeout: 15000 });

    // The video is queued while the stand-in still plays it (a pasted link is tried before it is taken).
    await page.locator('[data-bar-queue]').click();
    await page.waitForSelector('#stream-queue-search', { timeout: 15000 });
    await page.fill('#stream-queue-search', LINK);
    // R1201-03: pasted while the script cannot be had, the queue says it is YouTube that did not answer, not the link.
    if (code === 'paste') refuseScript = true;
    await page.keyboard.press('Enter');
    if (code === 'paste') {
      const line = page.getByText(/YOUTUBE DIDN['’]T ANSWER[^\n]*|THIS LINK WOULDN['’]T LOAD/).first();
      await line.waitFor({ timeout: 45000 });
      return (await line.innerText()).replace(/\s+/g, ' ').trim();
    }
    await page.waitForFunction(() => Number(document.querySelector('[data-bar-queue]')?.getAttribute('data-bar-queue')) === 1, null, { timeout: 30000 });

    if (code === 'blocked') {
      // A fresh load, so the script is asked for again, and this time refused.
      refuseScript = true;
      await page.reload({ waitUntil: 'domcontentloaded', timeout: 180000 });
      await page.waitForSelector('[data-bar-queue]', { timeout: 120000 });
      await sleep(2500);
      await page.waitForFunction(() => Number(document.querySelector('[data-bar-queue]')?.getAttribute('data-bar-queue')) === 1, null, { timeout: 30000 });
    }

    // The room's window open, so the video takes its screen; from here the stand-in refuses.
    await page.locator('[data-own-room-door] button').click();
    await page.waitForSelector('[data-dock-window="stream"] [data-room-picture]', { timeout: 15000 });
    if (code !== 'blocked') await page.evaluate((code) => (window.__youtubeRefuses = code), code);
    await musicFace(page);
    await page.evaluate(() => document.querySelector('button[aria-label="Next track"]').click());
    const note = page.locator('[data-dock-window="stream"] [data-watch-dead] [role="alert"]');
    await note.waitFor({ timeout: 20000 });
    const said = (await note.innerText()).replace(/\s+/g, ' ').trim();
    for (const [width, height] of [[1440, 900], [1024, 700]]) {
      await page.setViewportSize({ width, height });
      await sleep(900);
      const fit = await note.evaluate((box) => {
        const inner = box.getBoundingClientRect();
        const outer = box.closest('[data-watch-dead]').getBoundingClientRect();
        return {
          note: [Math.round(inner.width), Math.round(inner.height)],
          picture: [Math.round(outer.width), Math.round(outer.height)],
          inside: inner.left >= outer.left - 1 && inner.right <= outer.right + 1 && inner.top >= outer.top - 1 && inner.bottom <= outer.bottom + 1,
          cut: box.scrollWidth > box.clientWidth + 1,
        };
      });
      console.log(`    at ${width}: note ${fit.note.join('x')} in a picture ${fit.picture.join('x')}`);
      assert.ok(fit.inside && !fit.cut, `the note fits the room's picture at ${width} (${JSON.stringify(fit)})`);
    }
    return said;
  } finally {
    await context.close();
  }
}

(async () => {
  const browser = await chromium.launch({ executablePath: findChrome(), headless: true, args: ['--autoplay-policy=no-user-gesture-required', '--no-first-run', '--disable-audio-output'] });
  let passed = 0;
  try {
    for (const [what, code, want] of [
      ['YouTube refuses with 150', 150, 'THIS LINK WON’T PLAY HERE · YOUTUBE ERROR 150'],
      ['the player script is blocked', 'blocked', 'THIS LINK WON’T PLAY HERE · YOUTUBE’S PLAYER NEVER LOADED (YOUTUBE DID NOT SEND ITS PLAYER SCRIPT TO THIS BROWSER)'],
      ['a link pasted while the player script cannot load', 'paste', "YOUTUBE DIDN'T ANSWER: TRY AGAIN"],
    ]) {
      const said = await noteAfterRefusal(browser, code);
      assert.equal(said, want, `${what}: the note says "${said}"`);
      passed += 1;
      console.log(`  ok  ${what}: ${said}`);
    }
    console.log(`\n${passed} passed`);
  } catch (failure) {
    console.error(`\nFAILED after ${passed} passed: ${failure.message}`);
    process.exitCode = 1;
  } finally {
    await browser.close();
  }
})();
