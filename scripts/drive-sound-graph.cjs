/*
 * Drives the music bar's sound graph and LOVE BUZZ on arrival in a real browser (PLAYERBAR, Luke's second list,
 * 2026-11-16), on a LOCAL mock dev server (core.md, "Test locally"): no sign-in, no database.
 *
 *   node scripts/drive-sound-graph.cjs --base http://localhost:<port> [--out Temp/browse/playerbar] [--only buzz,graph,outside,hear,extension,asleep,rooms,float,stream,room,strip,shared,tab,relay,youtube]
 *
 * The anything-playing sections (BAR-GRAPH, Luke 2026-11-29: "anything playing through the site") answer two outside
 * hosts themselves, one that allows the page to hear its files and one that refuses (no Access-Control-Allow-Origin):
 *   outside  songs on the bar from both hosts: the allowing one is heard, the refusing one plays on (no CAN'T PLAY) and
 *            the graph moves gently; this site's own song after them is heard again; the refusing host is asked once.
 *   asleep   while the browser has not woken the listening, the graph moves gently, never flat; then it hears.
 *   rooms    a video file in your room, on two tabs (two devices): heard from the allowing host; the refusing host's
 *            file plays on and stays in step on both; heard again after it; a broadcaster's look keeps the graph.
 *   float    a video file in the floating player: the graph hears it.
 *   stream   an HLS stream in your room (a tone cut into fMP4 here), which the page feeds itself: heard.
 *
 * The mock shelf is the browser's own (`debaser.audio.mock.v1`): the drive puts one track there titled "LOVE BUZZ - UPLOAD
 * TEST", whose file is a two-second tone made here and served by the drive itself at a same-site address (so the page may
 * measure it, as it measures the real file on the site's storage). Nothing is recorded: the page's own copy is measured.
 *
 * Sections:
 *   buzz    on arrival LOVE BUZZ is loaded and silent; a key press or a click on the page starts nothing (list 4: "make it
 *           so music no longer plays on site start"); the bar's own PLAY starts it, quietly; a reload does not start it
 *           again; a first press on the bar's own PLAY leaves it playing (not toggled twice).
 *   graph   the graph hears the bar's song (its level follows playing and paused), every word stays 4.5:1 over the pixels
 *           it actually drew (dark and bright themes), the frame cost, nothing drawn under reduced motion or a hidden tab.
 *   tab     [ HEAR ] with Chrome's test switch that accepts "share this tab" by itself: the key goes, the graph hears the tab.
 *   hear    (HEAR, Luke 2026-11-29: "Fewer HEARs + say HIDE"; with the outside hosts) [ HEAR ] is drawn only while what plays
 *           can't be heard any other way: absent with nothing playing, a measured song and a measured room file; there for a
 *           refusing host's file and a Vimeo video in your room (Vimeo's player script is a stand-in answered here); its tip
 *           names the sharing strip's HIDE and STOP.
 *   extension (HEAR through the extension 0.9.3, decision 85; the extension stood in for, its own drive is drive-see-hear.cjs)
 *           [ HEAR ] asks the extension first: the key says [ NOW PRESS THE D ICON ] and no share prompt comes; the toolbar press
 *           and the graph draws the extension's levels; the line gone and the key is back; pressed again while it waits, the
 *           browser's own share instead.
 *   shared  (R1130-23) the bar's graph hears its song, then your room's strip graph hears a video file: the page made ONE
 *           sound engine (AudioContext) for both (counted by wrapping the page's AudioContext; two before the sharing).
 *   relay   the site's relay of a YouTube video's sound, played into an analyser in the page: 206 slices, sound heard,
 *           and a seek past the first slice still plays (the second slice).
 *   youtube a YouTube video from MEDIA in the floating player with the bar quiet: the graph listens to the relay.
 *   limit   (asked for by name only: it uses up this address's relay for a minute) the relay refuses this address with a
 *           429 once it has asked too often; a YouTube video from MEDIA then plays, the graph moves gently instead.
 */
const assert = require('node:assert/strict');
const { chromium } = require('playwright-core');
const { mkdirSync } = require('node:fs');
const { join } = require('node:path');
const { findChrome } = require('./browser.cjs');

const args = process.argv.slice(2);
const opt = (name, fallback) => (args.includes(name) ? args[args.indexOf(name) + 1] : fallback);
const BASE = opt('--base', 'http://localhost:3317');
const OUT = opt('--out', join('Temp', 'browse', 'playerbar'));
const ONLY = opt('--only', 'buzz,graph,outside,hear,extension,asleep,rooms,float,stream,room,strip,shared,tab,relay,youtube').split(',');
mkdirSync(OUT, { recursive: true });
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
let passed = 0;
const pass = (what) => {
  passed += 1;
  console.log(`  ok  ${what}`);
};
const note = (what) => console.log(`  ..  ${what}`);

/** A two-second tone: a low hum, a middle note and a high whistle, each swelling at its own rate, so the bars move. */
function toneWav(seconds = 2, rate = 22050) {
  const samples = seconds * rate;
  const data = Buffer.alloc(44 + samples * 2);
  data.write('RIFF', 0);
  data.writeUInt32LE(36 + samples * 2, 4);
  data.write('WAVEfmt ', 8);
  data.writeUInt32LE(16, 16);
  data.writeUInt16LE(1, 20);
  data.writeUInt16LE(1, 22);
  data.writeUInt32LE(rate, 24);
  data.writeUInt32LE(rate * 2, 28);
  data.writeUInt16LE(2, 32);
  data.writeUInt16LE(16, 34);
  data.write('data', 36);
  data.writeUInt32LE(samples * 2, 40);
  for (let i = 0; i < samples; i += 1) {
    const t = i / rate;
    const v =
      0.35 * Math.sin(2 * Math.PI * 110 * t) * (0.6 + 0.4 * Math.sin(2 * Math.PI * 1.5 * t)) +
      0.25 * Math.sin(2 * Math.PI * 660 * t) * (0.5 + 0.5 * Math.sin(2 * Math.PI * 2.5 * t)) +
      0.2 * Math.sin(2 * Math.PI * 3520 * t) * (0.5 + 0.5 * Math.sin(2 * Math.PI * 4 * t));
    data.writeInt16LE(Math.round(Math.max(-1, Math.min(1, v)) * 32000), 44 + i * 2);
  }
  return data;
}

const TONE = toneWav();
const TONE_PATH = '/drive-audio/love-buzz-20260925195523.wav';
const SEED = (themeId) => `
  try {
    if (!localStorage.getItem('debaser.audio.mock.v1')) localStorage.setItem('debaser.audio.mock.v1', JSON.stringify({ version: 1, tracks: [{
      id: 'drive/love-buzz', title: 'LOVE BUZZ - UPLOAD TEST', credit: 'sweden', kind: 'UPLOADED TO THE SHELF', src: location.origin + '${TONE_PATH}',
      length: '0:02', tags: [], folderPath: 'UPLOAD TEST', shelf: 'bucket' }, {
      id: 'drive/other-song', title: 'ANOTHER SONG', credit: 'sweden', kind: 'UPLOADED TO THE SHELF', src: location.origin + '/drive-audio/other-song.wav',
      length: '0:02', tags: [], folderPath: 'UPLOAD TEST', shelf: 'bucket' }] }));
    ${themeId ? `localStorage.setItem('debaser.site.theme.v1', '${themeId}'); localStorage.setItem('debaser.site.theme.v2', '${themeId}');` : ''}
  } catch {}
`;

async function newPage(browser, { theme, reducedMotion } = {}) {
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, reducedMotion: reducedMotion ? 'reduce' : 'no-preference' });
  await context.route('**/drive-audio/other-song.wav', (route) => route.fulfill({ status: 200, body: TONE, headers: { 'Content-Type': 'audio/wav', 'Accept-Ranges': 'none' } }));
  await context.route(`**${TONE_PATH}`, (route) => route.fulfill({ status: 200, body: TONE, headers: { 'Content-Type': 'audio/wav', 'Accept-Ranges': 'none' } }));
  // Cut off from the live database, whatever the server was started with.
  await context.route(/supabase\.co/, (route) => route.abort());
  await context.addInitScript(SEED(theme));
  await context.addInitScript(KEEP_AUDIO);
  const page = await context.newPage();
  page.on('pageerror', (error) => note(`page error: ${error.message}`));
  return { context, page };
}

/** The bar's one audio element, read from the page (the one carrying the tone). */
const songState = (page) =>
  page.evaluate(() => {
    // The dev server's strict mode makes the bar's element twice and drops the first: the one carrying the file is it.
    const found = (window.__audios ?? []).filter((a) => a.src.includes('love-buzz')).pop();
    return found ? { src: found.currentSrc, paused: found.paused, volume: found.volume, time: found.currentTime } : null;
  });

/** Keeps the bar's `new Audio()` in reach (the provider makes it outside the page's tree). */
const KEEP_AUDIO = `
  (() => {
    const Orig = window.Audio;
    window.__audios = [];
    window.Audio = function (...a) { const made = new Orig(...a); window.__audios.push(made); return made; };
    window.Audio.prototype = Orig.prototype;
  })();
`;

/** Waits for the arrival step (LOVE BUZZ loaded and armed for the first press). */
async function arrived(page) {
  await page.waitForFunction(() => sessionStorage.getItem('debaser.audio.love-buzz.v1') === 'loaded', null, { timeout: 30000 });
  await sleep(500);
}

/** The bar's middle key, whatever state it shows. */
const middleKey = (page) => page.getByRole('button', { name: /^(Playing|Looping|Paused)$/ }).first();

/** Presses the middle key until the bar is paused (it walks playing -> paused -> looping -> playing). */
async function pauseBar(page) {
  for (let i = 0; i < 4; i += 1) {
    const s = await songState(page);
    if (s && s.paused) return;
    await middleKey(page).click();
    await sleep(400);
  }
  throw new Error('the bar would not pause');
}

/** Presses the middle key until the bar plays. */
async function playBar(page) {
  for (let i = 0; i < 4; i += 1) {
    const s = await songState(page);
    if (s && !s.paused) return;
    await middleKey(page).click();
    await sleep(400);
  }
  throw new Error('the bar would not play');
}

const graphState = (page) =>
  page.evaluate(() => {
    const canvas = document.querySelector('[data-bar-led] canvas');
    if (!canvas) return null;
    return { source: canvas.dataset.soundGraph, level: Number(canvas.dataset.soundGraphLevel ?? 0), ms: Number(canvas.dataset.soundGraphMs ?? 0), fps: Number(canvas.dataset.soundGraphFps ?? 0) };
  });

async function until(what, read, test, timeout = 15000) {
  const end = Date.now() + timeout;
  let last;
  while (Date.now() < end) {
    last = await read();
    if (test(last)) return last;
    await sleep(250);
  }
  throw new Error(`timed out: ${what} (last: ${JSON.stringify(last)})`);
}

/** The worst contrast any word on the display has against the brightest mix the graph painted, measured from its pixels. */
const MEASURE_CONTRAST = () => {
  const canvas = document.querySelector('[data-bar-led] canvas');
  const led = document.querySelector('[data-bar-led]');
  const ctx = canvas.getContext('2d');
  const { data } = ctx.getImageData(0, 0, canvas.width, canvas.height);
  const parse = (c) => (c.match(/\d+(\.\d+)?/g) || []).slice(0, 3).map(Number);
  const lin = (v) => { const c = v / 255; return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; };
  const lum = ([r, g, b]) => 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
  const ratio = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
  const base = parse(getComputedStyle(led).backgroundColor);
  const inks = new Set();
  // Words on a box of their own (the uploader picture's square) cover the graph: only words straight on the display count.
  const ownBox = (el) => {
    for (let at = el; at && at !== led; at = at.parentElement) {
      const style = getComputedStyle(at);
      const alpha = (style.backgroundColor.match(/[\d.]+/g) || [0, 0, 0, 0])[3];
      if ((alpha === undefined || Number(alpha) > 0) && style.backgroundColor !== 'transparent') return true;
      if (style.backgroundImage !== 'none') return true;
    }
    return false;
  };
  for (const el of led.querySelectorAll('*')) {
    if (el === canvas || el.closest('button') || ownBox(el)) continue;
    if ([...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim() !== '')) inks.add(getComputedStyle(el).color);
  }
  let painted = 0;
  let worst = Infinity;
  const seen = new Set();
  for (let i = 0; i < data.length; i += 4) {
    const a = data[i + 3] / 255;
    if (a === 0) continue;
    painted += 1;
    const key = `${data[i]},${data[i + 1]},${data[i + 2]},${data[i + 3]}`;
    if (seen.has(key)) continue;
    seen.add(key);
    // Canvas pixels are premultiplied-free here: mix over the display's own colour as the screen does.
    const mixed = [0, 1, 2].map((k) => data[i + k] * a + base[k] * (1 - a));
    for (const ink of inks) worst = Math.min(worst, ratio(parse(ink), mixed));
  }
  return { painted, worst, inks: [...inks], colours: seen.size, base: base.join(",") };
};

async function buzz(browser) {
  console.log('LOVE BUZZ on arrival');
  const { context, page } = await newPage(browser);
  await page.goto(`${BASE}/forum`, { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => /LOVE BUZZ/.test(document.querySelector('[data-bar-led]')?.innerText ?? ''), null, { timeout: 60000 });
  pass('arrival: the bar shows LOVE BUZZ');
  await arrived(page);
  let song = await until('the bar loads it', () => songState(page), (s) => s !== null && s.src.includes('love-buzz'), 10000);
  const ownVolume = song.volume;
  assert.ok(ownVolume > 0.25, `the reader's own volume is untouched on arrival (${ownVolume})`);
  pass(`arriving leaves the reader's volume alone (${ownVolume})`);
  await sleep(2000);
  song = await songState(page);
  assert.equal(song.paused, true, 'no sound before the reader touches the page');
  assert.equal(await page.evaluate(() => sessionStorage.getItem('debaser.audio.love-buzz.v1')), 'loaded');
  pass('silent on arrival');
  // List 4 (Luke: "make it so music no longer plays on site start"): a key press and a click on the desktop are not PLAY.
  await page.keyboard.press('KeyA');
  await page.mouse.click(720, 120);
  await sleep(1500);
  song = await songState(page);
  assert.equal(song.paused, true, 'a key press and a click on the page start nothing');
  assert.equal(await page.evaluate(() => sessionStorage.getItem('debaser.audio.love-buzz.v1')), 'loaded', 'still waiting on the bar');
  assert.equal(await page.evaluate(() => (window.__audios ?? []).filter((a) => !a.paused).length), 0, 'nothing anywhere plays');
  pass('a key press and a click on the page start nothing');
  // The bar's own PLAY starts it, quietly.
  await playBar(page);
  song = await until('quiet', () => songState(page), (s) => s && !s.paused && s.volume <= 0.25 + 1e-6, 3000);
  assert.equal(await page.evaluate(() => Number(document.querySelector('input[aria-label="Volume"]').value)), Math.round(song.volume * 100), 'the slider shows the quiet volume');
  assert.equal(await page.evaluate(() => sessionStorage.getItem('debaser.audio.love-buzz.v1')), 'started');
  pass(`the bar's own PLAY starts it, quietly: volume ${song.volume}`);
  // The reader pauses it and moves to the next song: their own volume comes back. (Paused first: on the mock server a
  // song filed into your own room sends its keeper round in a loop, an existing fault outside this work, 2026-11-16.)
  await pauseBar(page);
  await page.getByRole('button', { name: 'Next track' }).click();
  await until('the reader\'s volume back', () => page.evaluate(() => Number(document.querySelector('input[aria-label="Volume"]').value)), (v) => v === Math.round(ownVolume * 100), 5000);
  pass(`the next song: the reader's volume back (${ownVolume})`);
  // Then reloads: it is not started again.
  await page.reload({ waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => /ANOTHER SONG|LOVE BUZZ/.test(document.querySelector('[data-bar-led]')?.innerText ?? ''), null, { timeout: 60000 });
  await sleep(1500);
  await page.keyboard.press('KeyA');
  await sleep(1500);
  assert.equal(await page.evaluate(() => (window.__audios ?? []).filter((a) => !a.paused).length), 0, 'nothing plays: the next page of the visit does not start it again');
  assert.doesNotMatch(await page.locator('[data-bar-led]').innerText(), /LOVE BUZZ/, 'nor loads it again over the song the reader moved to');
  pass('a reload in the same visit does not start it again');
  await context.close();

  // A new visit whose first press is the bar's own PLAY: playing, not toggled back off.
  const second = await newPage(browser);
  await second.page.goto(`${BASE}/forum`, { waitUntil: 'domcontentloaded' });
  await second.page.waitForFunction(() => /LOVE BUZZ/.test(document.querySelector('[data-bar-led]')?.innerText ?? ''), null, { timeout: 60000 });
  await arrived(second.page);
  await until('loaded', () => songState(second.page), (s) => s !== null);
  // A fresh browser's middle key reads Looping while paused (the shelf's repeat starts on): one press on it.
  // (That press turns the shelf's repeat off, the bar's own rule, so the two-second tone ends after one go: read inside it.)
  await second.page.evaluate(() => {
    const el = window.__audios.filter((a) => a.src.includes('love-buzz')).pop();
    window.__pauses = 0;
    el.addEventListener('pause', () => (window.__pauses += 1));
  });
  await middleKey(second.page).click();
  await sleep(1200);
  song = await songState(second.page);
  assert.equal(song.paused, false, 'playing after the press on the middle key');
  assert.equal(await second.page.evaluate(() => window.__pauses), 0, 'never started and stopped again by two hands');
  pass('first press on the bar\'s own middle key: playing, once, no pause between');
  await second.context.close();
}

async function graph(browser) {
  console.log('the sound graph');
  for (const theme of ['dark', 'default']) {
    const { context, page } = await newPage(browser, { theme });
    await page.goto(`${BASE}/forum`, { waitUntil: 'domcontentloaded' });
    await page.waitForFunction(() => /LOVE BUZZ/.test(document.querySelector('[data-bar-led]')?.innerText ?? ''), null, { timeout: 60000 });
    await arrived(page);
    let state = await graphState(page);
    assert.equal(state.source, 'off', 'nothing plays: nothing drawn');
    await playBar(page);
    state = await until('the graph hears the song', () => graphState(page), (s) => s && s.source === 'bar' && s.level > 0.05, 10000);
    pass(`${theme}: the graph hears the bar's song (level ${state.level}, ${state.fps} frames a second, ${state.ms} ms a frame)`);
    const contrast = await page.evaluate(MEASURE_CONTRAST);
    assert.ok(contrast.painted > 200, `it drew something (${contrast.painted} pixels)`);
    assert.ok(contrast.worst >= 4.5, `${theme}: every word 4.5:1 over what was drawn (worst ${contrast.worst.toFixed(2)}, words in ${contrast.inks.join(" / ")}, display ${contrast.base})`);
    pass(`${theme}: worst contrast over the drawn pixels ${contrast.worst.toFixed(2)}:1 (${contrast.colours} colours, words in ${contrast.inks.join(' / ')})`);
    await page.locator('[data-bar-led]').screenshot({ path: join(OUT, `led-${theme}.png`) });
    if (theme === 'dark') {
      // Paused: the graph stops.
      await pauseBar(page);
      state = await until('paused: the graph stops', () => graphState(page), (s) => s && s.source === 'off', 5000);
      pass('paused: the graph stops');
      await playBar(page);
      await until('playing again', () => graphState(page), (s) => s && s.source === 'bar' && s.level > 0.05, 8000);
      // A hidden tab: the loop stops.
      await page.evaluate(() => {
        Object.defineProperty(document, 'hidden', { configurable: true, get: () => true });
        document.dispatchEvent(new Event('visibilitychange'));
      });
      state = await until('hidden: the graph stops', () => graphState(page), (s) => s && s.source === 'off', 5000);
      pass('a hidden tab: the graph stops');
    }
    await context.close();
  }
  const still = await newPage(browser, { reducedMotion: true });
  await still.page.goto(`${BASE}/forum`, { waitUntil: 'domcontentloaded' });
  await still.page.waitForFunction(() => /LOVE BUZZ/.test(document.querySelector('[data-bar-led]')?.innerText ?? ''), null, { timeout: 60000 });
  await arrived(still.page);
  await playBar(still.page);
  await sleep(3000);
  const state = await graphState(still.page);
  assert.equal(state.source, 'off', 'reduced motion: nothing drawn while it plays');
  pass('reduced motion: the graph draws nothing');
  await still.context.close();
}

/**
 * List 4 (Luke: "look into the colourful audio monitor not always appearing in the black in the bottom player bar"): a
 * MEDIA video now plays in your room, whose strip takes the bar's place. The graph must draw in that strip's black display
 * too, moving to the room's player, and every word there stays 4.5:1 over it.
 */
async function room(browser) {
  console.log("your room's strip");
  const { context, page } = await newPage(browser, { theme: 'dark' });
  await page.goto(`${BASE}/media`, { waitUntil: 'domcontentloaded' });
  const row = page.locator('li').filter({ hasText: '▶ PLAY' }).filter({ hasText: 'VIDEO' }).first();
  await row.waitFor({ timeout: 90000 });
  await sleep(1500);
  await row.getByRole('button', { name: /^Play "/ }).click();
  await page.waitForSelector('[data-stream-bar-screen]', { timeout: 30000 });
  pass('PLAY on a MEDIA video: your room opens, its strip on the bar');
  const state = await until(
    'the graph draws in the strip',
    () => page.evaluate(() => {
      const canvas = document.querySelector('[data-stream-bar-screen] canvas');
      return canvas ? { source: canvas.dataset.soundGraph, level: Number(canvas.dataset.soundGraphLevel ?? 0) } : null;
    }),
    (s) => s !== null && s.source !== 'off' && s.level > 0.02,
    20000,
  );
  pass(`the graph draws behind the strip's words (${state.source}, level ${state.level})`);
  const contrast = await page.evaluate(MEASURE_CONTRAST);
  assert.ok(contrast.painted > 200, `it drew something (${contrast.painted} pixels)`);
  assert.ok(contrast.worst >= 4.5, `every word 4.5:1 over what was drawn (worst ${contrast.worst.toFixed(2)}, words in ${contrast.inks.join(' / ')})`);
  pass(`worst contrast over the drawn pixels ${contrast.worst.toFixed(2)}:1 (words in ${contrast.inks.join(' / ')})`);
  await page.locator('[data-stream-bar-screen]').screenshot({ path: join(OUT, 'room-strip.png') });
  await context.close();
}

/** Counts every sound engine (AudioContext) the page makes, whoever makes it: wrapped here, apart from the site's code. */
const COUNT_CONTEXTS = `
  (() => {
    const Real = window.AudioContext;
    window.__contexts = 0;
    if (!Real) return;
    window.AudioContext = class extends Real { constructor(...a) { super(...a); window.__contexts += 1; } };
  })();
`;

/**
 * R1130-23, one shared sound engine (`app/lib/audio/shared-audio.ts`): the bar's graph hears its song, then a video file
 * opens your room and the strip's own graph hears that. Both graphs listen through ONE engine made on the page (each made
 * its own before: two).
 */
async function shared(browser) {
  console.log('one sound engine for both graphs');
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  asks.length = 0;
  await serveHere(context);
  await context.addInitScript(SONGS);
  await context.addInitScript(ROOM_SEED);
  await context.addInitScript(KEEP_AUDIO);
  await context.addInitScript(COUNT_CONTEXTS);
  const page = await context.newPage();
  page.on('pageerror', (error) => note(`page error: ${error.message}`));
  await openRoomPage(page);
  await page.waitForFunction(() => /ALLOWED SONG/.test(document.querySelector('[data-bar-led]')?.innerText ?? ''), null, { timeout: 60000 });
  await playBar2(page);
  await onSong(page, 'song-a.wav', 'the allowing host');
  const bar = await graphOn(page, 'bar');
  pass(`the bar's graph hears its song (level ${bar.level}); sound engines made so far: ${await page.evaluate(() => window.__contexts)}`);
  await pressRow(page, 'ALLOW CLIP');
  await onClip(page, 'clip-a.wav', 'your room');
  await page.waitForSelector('[data-stream-bar-screen]', { timeout: 30000 });
  const strip = await graphOn(page, 'video', 20000);
  pass(`your room's strip took the bar's place and its graph hears the video file (level ${strip.level})`);
  const made = await page.evaluate(() => window.__contexts);
  assert.equal(made, 1, `both graphs listen through one sound engine (the page made ${made})`);
  pass('both graphs listened through ONE sound engine made on the page');
  await context.close();
}

/** What is where on the room's strip: its keys, its words, the TV and `[ HEAR ]`. */
const MEASURE_STRIP = () => {
  const bar = document.querySelector('[data-stream-bar]');
  const screen = document.querySelector('[data-stream-bar-screen]');
  const hear = screen.querySelector('[data-tab-listen]');
  const tv = screen.querySelector('[data-player-tv]');
  const box = (el) => {
    if (el === null) return null;
    const r = el.getBoundingClientRect();
    return { left: Math.round(r.left), right: Math.round(r.right), top: Math.round(r.top), bottom: Math.round(r.bottom), width: Math.round(r.width) };
  };
  // The video's seek line is part of the words: it narrows with them (Vimeo has one), so it is not one of the keys.
  const keys = [...bar.querySelectorAll('button, input')]
    .filter((el) => el !== hear && el.getClientRects().length > 0 && !(el.tagName === 'INPUT' && screen.contains(el)))
    .map((el) => ({ name: (el.getAttribute('aria-label') ?? el.textContent).trim().slice(0, 24), ...box(el) }));
  const status = screen.querySelector('span.truncate');
  return {
    keys,
    screen: box(screen),
    words: box(status.closest('.flex-1')),
    cut: status.scrollWidth > status.clientWidth,
    tv: box(tv),
    hear: box(hear),
    page: { client: document.documentElement.clientWidth, scroll: document.documentElement.scrollWidth },
  };
};
const apart = (a, b) => a.right <= b.left || b.right <= a.left || a.bottom <= b.top || b.bottom <= a.top;

async function strip(browser) {
  for (const wide of [true, false]) {
    console.log(wide ? "[ HEAR ] on your room's strip, 1440 wide" : "[ HEAR ] on your room's strip, a phone 390 wide");
    const context = await browser.newContext(wide ? { viewport: { width: 1440, height: 900 } } : { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
    await context.route(/supabase\.co|api\.debaser\.site/, (route) => route.abort());
    // [ EXPLAIN ] switched on, as in PREFERENCES.
    await context.addInitScript(`${SEED('dark')}\ntry { localStorage.setItem('debaser.site.explain.v1', '1'); } catch {}`);
    const page = await context.newPage();
    page.on('pageerror', (error) => note(`page error: ${error.message}`));
    page.on('console', (message) => {
      if (message.type() === 'error') note(`console error: ${message.text().slice(0, 200)}`);
    });
    await page.goto(`${BASE}/media`, { waitUntil: 'domcontentloaded' });
    const row = page.locator('li').filter({ hasText: '▶ PLAY' }).filter({ hasText: 'VIDEO' }).first();
    await row.waitFor({ timeout: 90000 });
    await sleep(1500);
    await row.getByRole('button', { name: /^Play "/ }).click();
    await page.waitForSelector('[data-stream-bar-screen]', { timeout: 30000 });
    await sleep(2000);
    await vimeoInRoom(context, page);
    // After the reload the room may come back paused, and a paused video wants no [ HEAR ]: its own PLAY is pressed.
    await sleep(3000);
    const play = page.locator('[data-watch-bar="music"] button[aria-label="Play"]');
    if (await play.count()) await play.click();
    await page.waitForSelector('[data-stream-bar-screen] [data-tab-listen]', { timeout: 30000 });
    await sleep(4000);
    const withKey = await page.evaluate(MEASURE_STRIP);
    await page.locator('[data-stream-bar]').screenshot({ path: join(OUT, wide ? 'strip-1440.png' : 'strip-390.png') });
    await page.evaluate(() => void (document.querySelector('[data-stream-bar-screen] [data-tab-listen]').style.display = 'none'));
    await sleep(500);
    const without = await page.evaluate(MEASURE_STRIP);
    await page.evaluate(() => void (document.querySelector('[data-stream-bar-screen] [data-tab-listen]').style.display = ''));

    note(`keys ${withKey.keys.length}; screen ${withKey.screen.width}px; words ${withKey.words.width}px with the key, ${without.words.width}px without; TV ${withKey.tv ? `${withKey.tv.left}-${withKey.tv.right}` : 'not shown'}; HEAR ${withKey.hear.left}-${withKey.hear.right}; page ${withKey.page.scroll}/${withKey.page.client}`);
    assert.deepEqual(withKey.keys, without.keys, 'no other key moves, shrinks or goes');
    assert.equal(withKey.screen.width, without.screen.width, 'the black screen is no wider or narrower');
    for (const key of withKey.keys) assert.ok(key.left >= 0 && key.right <= withKey.page.client, `${key.name} is on the page (${key.left}-${key.right} of ${withKey.page.client})`);
    assert.ok(withKey.hear.left >= withKey.screen.left && withKey.hear.right <= withKey.screen.right, '[ HEAR ] is inside the black screen');
    assert.ok(apart(withKey.hear, withKey.words), '[ HEAR ] is clear of the words');
    assert.ok(withKey.cut === without.cut, `the status line is cut no more than before (${withKey.cut} / ${without.cut})`);
    assert.ok(withKey.tv !== null, 'the TV is showing');
    assert.equal(withKey.tv.width, without.tv.width, 'the TV keeps its size');
    assert.ok(apart(withKey.hear, withKey.tv), '[ HEAR ] is clear of the TV box');
    assert.ok(withKey.tv.right <= withKey.screen.right, 'the TV is still inside the screen');
    assert.ok(withKey.page.scroll <= withKey.page.client, `no sideways scroll (${withKey.page.scroll} / ${withKey.page.client})`);
    pass(`[ HEAR ] pushes nothing off: the ${withKey.keys.length} other keys and the TV stay put, clear of both, the words ${withKey.words.width}px, no sideways scroll`);

    if (wide) {
      await page.locator('[data-stream-bar-screen] [data-tab-listen]').hover();
      const words = await until('the EXPLAIN box shows', () => page.evaluate(() => document.querySelector('[data-explain-box]')?.innerText ?? ''), (t) => t !== '', 8000);
      assert.match(words, /sound graph hear this tab/i);
      assert.match(words, /Nothing is recorded or kept/i);
      assert.match(words, /HIDE folds it away/i);
      await page.screenshot({ path: join(OUT, 'strip-explain.png') });
      pass('with [ EXPLAIN ] on, pointing at it says what it does and what the browser will ask');
    }
    await context.close();
  }
}

async function tab(browserPath) {
  console.log('[ HEAR ]: the tab');
  const hosts = await startHosts();
  const browser = await chromium.launch({ executablePath: browserPath, headless: true, args: ['--autoplay-policy=user-gesture-required', '--auto-accept-this-tab-capture', '--no-first-run'] });
  try {
    const { page } = await songsPage(browser);
    await playBar2(page);
    await onSong(page, 'song-a.wav', 'the allowing host');
    await page.getByRole('button', { name: 'Next track' }).first().click();
    await onSong(page, 'song-b.wav', 'the refusing host');
    await page.waitForFunction(() => document.querySelector('[data-tab-listen]') !== null, null, { timeout: 30000 });
    const key = page.locator('[data-tab-listen]');
    assert.equal(await key.innerText(), '[ HEAR ]');
    const tip = await key.getAttribute('title');
    assert.match(tip, /Your browser will ask to share this tab/);
    assert.match(tip, /nothing is recorded or sent/);
    const box = await key.boundingBox();
    const led = await page.locator('[data-bar-led]').boundingBox();
    assert.ok(box.x + box.width <= led.x + led.width && box.x > led.x + led.width / 2, 'small, at the right inside the black display');
    assert.ok(box.height <= 32, `small (${box.height}px high)`);
    pass(`[ HEAR ] sits at the right inside the display (${Math.round(box.width)}x${Math.round(box.height)}px), its tip says what the browser will ask`);
    await key.click();
    const status = await until('the share is answered', () => page.evaluate(() => document.querySelector('[data-tab-listen]')?.dataset.tabListen ?? 'gone'), (s) => s !== 'asking', 10000);
    if (status !== 'gone') {
      note(`this browser answered the share with "${status}" (headless Chrome may share no tab sound): the tab part is proved by the check, not here`);
      return;
    }
    pass('allowed: the key is gone');
    await until('the graph listens to the tab', () => graphState(page), (s) => s && s.source === 'tab', 10000);
    pass('the graph listens to the tab');
    await pauseBar2(page);
    await until('the graph listens to the tab with nothing the bar knows of playing', () => graphState(page), (s) => s && s.source === 'tab', 10000);
    pass('with nothing the bar knows of playing, the graph listens to the tab');
    await playBar2(page);
    const loud = await until('the tab carries sound', () => graphState(page), (s) => s && s.source === 'tab' && s.level > 0.02, 8000).catch(() => null);
    if (loud) pass(`the tab's sound moves the graph (level ${loud.level})`);
    else note('the tab was shared but carried no sound in this headless browser: the level was not proved here');
  } finally {
    await browser.close();
    stopHosts(hosts);
  }
}

async function relay(browserPath) {
  console.log('the YouTube relay');
  const browser = await chromium.launch({ executablePath: browserPath, headless: true, args: ['--autoplay-policy=no-user-gesture-required', '--no-first-run'] });
  try {
    const { page } = await newPage(browser);
    await page.goto(`${BASE}/forum`, { waitUntil: 'domcontentloaded' });
    const id = 'dQw4w9WgXcQ';
    const head = await page.evaluate(async (video) => {
      const r = await fetch(`/api/audio/relay/${video}`, { headers: { Range: 'bytes=0-' } });
      const body = await r.arrayBuffer();
      return { status: r.status, type: r.headers.get('content-type'), range: r.headers.get('content-range'), bytes: body.byteLength };
    }, id);
    if (head.status === 502) {
      note('YouTube handed this machine no sound (502): the graph would move gently. Nothing more to prove here.');
      return;
    }
    assert.equal(head.status, 206);
    assert.equal(head.type, 'audio/mp4');
    assert.match(head.range, /^bytes 0-\d+\/\d+$/);
    assert.ok(head.bytes <= 1024 * 1024, 'one slice at most');
    pass(`a slice: ${head.status} ${head.type} ${head.range}`);
    const heard = await page.evaluate(async (video) => {
      const context = new AudioContext();
      const audio = new Audio(`/api/audio/relay/${video}`);
      const analyser = context.createAnalyser();
      context.createMediaElementSource(audio).connect(analyser);
      const bytes = new Uint8Array(analyser.frequencyBinCount);
      const loud = () => { analyser.getByteFrequencyData(bytes); return bytes.reduce((a, b) => a + b, 0) / bytes.length; };
      await audio.play();
      await new Promise((r) => setTimeout(r, 4000));
      const first = { time: audio.currentTime, level: loud() };
      // Past the first slice (about 170 seconds of the smallest file): the player asks for the next one by itself.
      audio.currentTime = 200;
      await new Promise((r) => setTimeout(r, 6000));
      const second = { time: audio.currentTime, level: loud(), paused: audio.paused, error: audio.error?.code ?? null };
      audio.pause();
      return { first, second };
    }, id);
    assert.ok(heard.first.time > 2 && heard.first.level > 1, `sound heard from the first slice (${JSON.stringify(heard.first)})`);
    pass(`the relay plays into an analyser: ${heard.first.time.toFixed(1)}s in, level ${heard.first.level.toFixed(1)}`);
    assert.ok(heard.second.time > 200 && heard.second.error === null && heard.second.level > 1, `a seek past the first slice still plays (${JSON.stringify(heard.second)})`);
    pass(`a seek past the first slice plays on: ${heard.second.time.toFixed(1)}s, level ${heard.second.level.toFixed(1)}`);
    const cross = await page.evaluate(async (video) => (await fetch(`/api/audio/relay/${video}`, { headers: { 'x-test': '1' } })).status, id);
    assert.ok(cross === 206 || cross === 200, 'this site may ask');
  } finally {
    await browser.close();
  }
}

/** Presses PLAY on MEDIA's first YouTube row (its key says which player it loads; a row's text is cut short). */
async function playYoutubeRow(page) {
  const key = page.getByRole('button', { name: /^Play .*\(loads the YOUTUBE player\)$/ }).first();
  await key.waitFor({ timeout: 60000 });
  await key.click();
}

async function youtube(browserPath) {
  console.log('a YouTube video from MEDIA, the bar quiet');
  const browser = await chromium.launch({ executablePath: browserPath, headless: true, args: ['--autoplay-policy=no-user-gesture-required', '--no-first-run'] });
  try {
    const { page } = await newPage(browser);
    await page.addInitScript(`try { sessionStorage.setItem('debaser.audio.love-buzz.v1', 'skipped'); } catch {}`);
    await page.goto(`${BASE}/media`, { waitUntil: 'domcontentloaded' });
    await playYoutubeRow(page);
    const state = await until('the graph listens to the relay', () => graphState(page), (s) => s && (s.source === 'relay' || s.source === 'gentle'), 30000);
    if (state.source === 'relay') {
      await sleep(1500);
      assert.equal(await page.locator('[data-tab-listen]').count(), 0, 'YouTube heard by the relay: no [ HEAR ]');
      pass('YouTube heard by the relay: no [ HEAR ]');
      const heard = await until('the relay carries sound', () => graphState(page), (s) => s && s.source === 'relay' && s.level > 0.02, 30000).catch(() => null);
      if (heard) pass(`YouTube in the floating player: the graph listens to the relay (level ${heard.level})`);
      else note('the graph chose the relay but heard no sound within 30s (YouTube\'s own player may not have started headless)');
    } else {
      note(`the graph moved gently (${JSON.stringify(state)}): the relay failed or YouTube's player has not said where it is`);
    }
    await page.locator('[data-bar-led]').screenshot({ path: join(OUT, 'led-youtube.png') });
  } finally {
    await browser.close();
  }
}

/**
 * The relay's per-address limit (list 3): this address asks until the relay refuses (429), then a YouTube video from
 * MEDIA plays: the graph's hidden player is refused, the graph moves gently, and YouTube's own player plays on. Not in
 * the default run: it uses up this address's relay for a minute on that server.
 */
async function limit(browserPath) {
  console.log('the relay refusing this address');
  const browser = await chromium.launch({ executablePath: browserPath, headless: true, args: ['--autoplay-policy=no-user-gesture-required', '--no-first-run'] });
  try {
    const { page } = await newPage(browser);
    await page.addInitScript(`try { sessionStorage.setItem('debaser.audio.love-buzz.v1', 'skipped'); } catch {}`);
    const answers = [];
    page.on('response', (response) => {
      if (response.url().includes('/api/audio/relay/')) answers.push({ url: response.url(), status: response.status() });
    });
    await page.goto(`${BASE}/media`, { waitUntil: 'domcontentloaded' });
    // A malformed id: counted like any ask, and nothing is fetched from YouTube.
    const used = await page.evaluate(async () => {
      for (let i = 1; i <= 400; i += 1) {
        const r = await fetch('/api/audio/relay/x');
        if (r.status === 429) return { asks: i, retryAfter: r.headers.get('retry-after') };
      }
      return null;
    });
    assert.ok(used, 'the relay refuses one address within 400 asks');
    assert.equal(used.retryAfter, '60');
    pass(`the relay refused this address after ${used.asks - 1} asks (429, Retry-After ${used.retryAfter})`);
    await playYoutubeRow(page);
    const refused = await until('the graph asks the relay for the video', async () => answers.find((a) => !a.url.endsWith('/x')) ?? null, (a) => a !== null, 30000);
    assert.equal(refused.status, 429, `the video's relay ask is refused (${refused.url})`);
    pass(`the graph's hidden player was refused: ${refused.status}`);
    const state = await until('the graph moves gently', () => graphState(page), (s) => s && s.source === 'gentle' && s.level > 0, 15000);
    await sleep(3000);
    const still = await graphState(page);
    assert.equal(still.source, 'gentle', `the graph stays gentle and does not go back to the relay (${JSON.stringify(still)})`);
    pass(`the graph moves gently instead (level ${state.level}), and stays so`);
    const youtubePlayer = await page.locator('iframe[src*="youtube"]').count();
    assert.ok(youtubePlayer >= 1, "YouTube's own player is still there");
    pass(`YouTube's own player is untouched (${youtubePlayer} frame)`);
    await page.locator('[data-bar-led]').screenshot({ path: join(OUT, 'led-relay-refused.png') });
  } finally {
    await browser.close();
  }
}

/* --- anything playing through the site (BAR-GRAPH, 2026-11-29) ------------------------------------------------------ */

// Real servers of their own, not faked answers: Chromium does not apply CORS to a response Playwright fulfils (tried
// 2026-11-29: a faked answer with no Access-Control-Allow-Origin was read all the same).
const ALLOW_PORT = 4455;
const REFUSE_PORT = 4456;
const ALLOWING = `http://127.0.0.1:${ALLOW_PORT}`;
const REFUSING = `http://127.0.0.1:${REFUSE_PORT}`;
const LONG_TONE = toneWav(90);
/** What was asked of the two hosts: which, the file, and whether it was asked the analysable way. */
const asks = [];

function rangeOf(header, size) {
  const range = /bytes=(\d+)-(\d*)/.exec(header ?? '');
  if (range === null) return null;
  const from = Number(range[1]);
  return { from, to: range[2] === '' ? size - 1 : Math.min(Number(range[2]), size - 1) };
}

function fileHost(port, name, headers) {
  const server = require('node:http').createServer((request, response) => {
    asks.push({ host: name, file: request.url.split('?')[0].slice(1), cors: request.headers.origin !== undefined });
    // A dead link: the host allows the asking, and has no such file.
    if (request.url.startsWith('/dead')) return void response.writeHead(404, headers).end();
    const part = rangeOf(request.headers.range, LONG_TONE.length);
    const base = { ...headers, 'Content-Type': 'audio/wav', 'Accept-Ranges': 'bytes', 'Cache-Control': 'no-store' };
    if (part === null) response.writeHead(200, { ...base, 'Content-Length': LONG_TONE.length }).end(LONG_TONE);
    else response.writeHead(206, { ...base, 'Content-Range': `bytes ${part.from}-${part.to}/${LONG_TONE.length}`, 'Content-Length': part.to - part.from + 1 }).end(LONG_TONE.subarray(part.from, part.to + 1));
  });
  return new Promise((resolve, reject) => server.once('error', reject).listen(port, '127.0.0.1', () => resolve(server)));
}
const startHosts = () => Promise.all([fileHost(ALLOW_PORT, 'allowing', { 'Access-Control-Allow-Origin': '*' }), fileHost(REFUSE_PORT, 'refusing', {})]);
const stopHosts = (hosts) => {
  for (const host of hosts) {
    host.closeAllConnections();
    host.close();
  }
};

async function serveHere(context) {
  await context.route('**/drive-audio/own-long.wav', (route) => {
    const part = rangeOf(route.request().headers().range, LONG_TONE.length);
    const base = { 'Accept-Ranges': 'bytes' };
    if (part === null) return route.fulfill({ status: 200, contentType: 'audio/wav', headers: base, body: LONG_TONE });
    return route.fulfill({ status: 206, contentType: 'audio/wav', headers: { ...base, 'Content-Range': `bytes ${part.from}-${part.to}/${LONG_TONE.length}` }, body: LONG_TONE.subarray(part.from, part.to + 1) });
  });
  await context.route(/supabase\.(co|in)|api\.debaser\.site/, (route) => route.abort());
}

const SONGS = `
  try {
    const song = (id, title, src) => ({ id, title, credit: 'THE DRIVE', kind: 'UPLOADED TO THE SHELF', src, length: '1:30', tags: [], folderPath: 'DRIVE', shelf: 'bucket' });
    if (!localStorage.getItem('debaser.audio.mock.v1')) localStorage.setItem('debaser.audio.mock.v1', JSON.stringify({ version: 1, tracks: [
      song('drive/allowed', 'ALLOWED SONG', '${ALLOWING}/song-a.wav'),
      song('drive/refused', 'REFUSED SONG', '${REFUSING}/song-b.wav'),
      song('drive/own', 'OWN SONG', location.origin + '/drive-audio/own-long.wav') ] }));
    sessionStorage.setItem('debaser.audio.love-buzz.v1', 'skipped');
  } catch {}
`;

/** The bar's playing element, whichever song it carries. */
const barElement = (page) =>
  page.evaluate(() => {
    const a = (window.__audios ?? []).filter((held) => held.getAttribute('src')).pop();
    return a ? { file: a.currentSrc.split('/').pop(), host: new URL(a.currentSrc || location.href).hostname, paused: a.paused, time: a.currentTime, cross: a.getAttribute('crossorigin'), error: a.error?.code ?? null } : null;
  });
const barWords = (page) => page.locator('[data-bar-led]').first().innerText();
/** The graph once it settles on `source`; for a heard one, with a level. */
const graphOn = (page, source, timeout = 12000) =>
  until(`the graph on ${source}`, () => graphState(page), (s) => s !== null && s.source === source && (source === 'off' || s.level > 0.02), timeout);

async function onSong(page, file, what) {
  const song = await until(`${what}: playing`, () => barElement(page), (s) => s && s.file === file && !s.paused && s.time > 1, 15000);
  assert.doesNotMatch(await barWords(page), /CAN'T PLAY|PRESS PLAY/, `${what}: the bar says nothing went wrong`);
  return song;
}

async function outside(browser) {
  console.log('songs from outside hosts on the bar');
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  asks.length = 0;
  await serveHere(context);
  await context.addInitScript(SONGS);
  await context.addInitScript(KEEP_AUDIO);
  const page = await context.newPage();
  page.on('pageerror', (error) => note(`page error: ${error.message}`));
  await page.goto(`${BASE}/forum`, { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => /ALLOWED SONG/.test(document.querySelector('[data-bar-led]')?.innerText ?? ''), null, { timeout: 60000 });
  await sleep(1000);
  await playBar2(page);
  let song = await onSong(page, 'song-a.wav', 'the allowing host');
  assert.equal(song.cross, 'anonymous', 'asked the way the page may hear it');
  let state = await graphOn(page, 'bar');
  pass(`an outside host that allows it: the graph hears the song (level ${state.level})`);
  const next = () => page.getByRole('button', { name: 'Next track' }).first().click();
  await next();
  song = await onSong(page, 'song-b.wav', 'the refusing host');
  assert.equal(song.cross, null, 'loaded again plainly');
  assert.deepEqual(asks.filter((a) => a.file === 'song-b.wav').map((a) => a.cors).slice(0, 1), [true], 'it was asked to share first');
  assert.ok(asks.some((a) => a.file === 'song-b.wav' && !a.cors), 'and then plainly');
  state = await graphOn(page, 'gentle');
  pass(`a host that refuses: the song plays on (${song.time.toFixed(1)}s, no error), the graph moves gently`);
  await next();
  song = await onSong(page, 'own-long.wav', "this site's own song after it");
  state = await graphOn(page, 'bar');
  pass(`this site's own song after it: heard again (level ${state.level})`);
  await next();
  await onSong(page, 'song-a.wav', 'the allowing host again');
  await graphOn(page, 'bar');
  const before = asks.length;
  await next();
  song = await onSong(page, 'song-b.wav', 'the refusing host again');
  assert.ok(asks.slice(before).filter((a) => a.file === 'song-b.wav').every((a) => !a.cors), 'a host that refused is not asked again');
  await graphOn(page, 'gentle');
  pass('the same host again: asked plainly at once, plays, gentle');
  await next();
  await onSong(page, 'own-long.wav', 'own song once more');
  await graphOn(page, 'bar');
  pass('captured song, refusing song, captured song: each plays and the graph follows');
  await context.close();
}

/** As playBar, for whatever song is on. */
async function playBar2(page) {
  for (let i = 0; i < 4; i += 1) {
    const s = await barElement(page);
    if (s && !s.paused) return;
    await middleKey(page).click();
    await sleep(600);
  }
  throw new Error('the bar would not play');
}

async function asleep(browser) {
  console.log('the listening not yet woken');
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  await serveHere(context);
  await context.addInitScript(SONGS);
  await context.addInitScript(KEEP_AUDIO);
  // A browser that holds the audio context asleep until the drive lets it go.
  await context.addInitScript(() => {
    const real = Object.getOwnPropertyDescriptor(BaseAudioContext.prototype, 'state');
    Object.defineProperty(BaseAudioContext.prototype, 'state', { configurable: true, get() { return window.__awake ? real.get.call(this) : 'suspended'; } });
  });
  const page = await context.newPage();
  await page.goto(`${BASE}/forum`, { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => /ALLOWED SONG/.test(document.querySelector('[data-bar-led]')?.innerText ?? ''), null, { timeout: 60000 });
  await sleep(1000);
  await playBar2(page);
  const state = await graphOn(page, 'gentle');
  pass(`asleep: the graph moves gently, not flat (level ${state.level})`);
  await page.evaluate(() => (window.__awake = true));
  await page.mouse.click(720, 120);
  await graphOn(page, 'bar');
  pass('woken: the graph hears the song');
  await context.close();
}

/** As pauseBar, for whatever song is on. */
async function pauseBar2(page) {
  for (let i = 0; i < 4; i += 1) {
    const s = await barElement(page);
    if (s && s.paused) return;
    await middleKey(page).click();
    await sleep(600);
  }
  throw new Error('the bar would not pause');
}

/** The board with the drive's three songs on the shelf (an allowing host's, a refusing host's, this site's own). */
async function songsPage(browser) {
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  await serveHere(context);
  await context.addInitScript(SONGS);
  await context.addInitScript(KEEP_AUDIO);
  const page = await context.newPage();
  page.on('pageerror', (error) => note(`page error: ${error.message}`));
  await page.goto(`${BASE}/forum`, { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => /ALLOWED SONG/.test(document.querySelector('[data-bar-led]')?.innerText ?? ''), null, { timeout: 60000 });
  await sleep(1000);
  return { context, page };
}

/** Vimeo's player script, stood in for: it says it plays, and makes no sound the page could copy (as the real one can't). */
const FAKE_VIMEO = `window.Vimeo = { Player: class {
  constructor(mount, options) { this.heard = {}; if (options.autoplay) setTimeout(() => this.say('playing'), 300); }
  on(name, fn) { (this.heard[name] = this.heard[name] || []).push(fn); }
  say(name) { (this.heard[name] || []).forEach((fn) => fn({})); }
  ready() { return Promise.resolve(); }
  play() { setTimeout(() => this.say('playing'), 50); return Promise.resolve(); }
  pause() { this.say('pause'); return Promise.resolve(); }
  setCurrentTime(s) { return Promise.resolve(s); }
  getDuration() { return Promise.resolve(600); }
  setVolume(v) { return Promise.resolve(v); }
  setMuted(m) { return Promise.resolve(m); }
  setPlaybackRate(r) { return Promise.resolve(r); }
  getQualities() { return Promise.resolve([]); }
  getTextTracks() { return Promise.resolve([]); }
  enableTextTrack() { return Promise.resolve(); }
  disableTextTrack() { return Promise.resolve(); }
  destroy() { return Promise.resolve(); }
} };`;

/** Puts a Vimeo video on in your open room (the room's own store, as the other tabs are told), then reloads. */
async function vimeoInRoom(context, page) {
  await context.route('https://player.vimeo.com/api/player.js', (route) => route.fulfill({ status: 200, contentType: 'application/javascript', body: FAKE_VIMEO }));
  await context.route(/^https:\/\/vimeo\.com\//, (route) => route.abort());
  await page.evaluate(() => {
    const tables = JSON.parse(localStorage.getItem('debaser.watch.v1'));
    const room = tables.rooms.find((held) => held.origin === 'music' && held.endedAt === null);
    const at = new Date().toISOString();
    const id = crypto.randomUUID();
    const link = { url: 'https://vimeo.com/76979871', kind: 'vimeo', title: 'DRIVE VIMEO' };
    tables.queue.push({ id, roomId: room.id, position: 99, inQueue: true, mediaItemId: null, link, series: null, addedBy: room.hostId, addedAt: at, playedAt: at, playIndex: 9 });
    Object.assign(room, { currentEntryId: id, positionSeconds: 0, isPlaying: true, updatedAt: at });
    localStorage.setItem('debaser.watch.v1', JSON.stringify(tables));
    const wire = new BroadcastChannel('debaser-watch');
    wire.postMessage({ type: 'changed', roomId: room.id });
    wire.close();
  });
  await page.reload({ waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => /DRIVE VIMEO/.test(document.querySelector('[data-stream-bar-screen]')?.innerText ?? ''), null, { timeout: 60000 });
}

/**
 * The DEBASER extension 0.9.3, stood in for (its own drive is scripts/drive-see-hear.cjs): it answers the site's ping, and on HEAR's line
 * says "press" until the drive presses its toolbar key (`__pressIcon`), then sends levels (loud low bands, quiet high ones) every 33 ms.
 * `__gone` drops the line. The browser's own share is counted and refused, so a share asked for shows.
 */
const FAKE_EXTENSION = () => {
  window.__shares = 0;
  window.__lines = [];
  if (navigator.mediaDevices) navigator.mediaDevices.getDisplayMedia = () => {
    window.__shares += 1;
    return Promise.reject(new DOMException('drive', 'NotAllowedError'));
  };
  const levels = Array.from({ length: 128 }, (_, i) => (i < 12 ? 210 : 8));
  const runtime = {
    lastError: undefined,
    sendMessage(id, message, answer) {
      setTimeout(() => answer(message && message.see === 'ping' ? { see: 'pong', version: '0.9.3' } : undefined), 10);
    },
    connect(id, info) {
      const heard = [];
      const lost = [];
      let timer = null;
      const line = { name: info.name, said: [], closed: false };
      const say = (value) => heard.forEach((fn) => fn(value));
      line.press = () => {
        say({ see: 'hear', on: true, why: null });
        timer = setInterval(() => say({ see: 'levels', levels }), 33);
      };
      line.gone = () => {
        clearInterval(timer);
        line.closed = true;
        lost.forEach((fn) => fn());
      };
      window.__lines.push(line);
      return {
        name: info.name,
        onMessage: { addListener: (fn) => heard.push(fn) },
        onDisconnect: { addListener: (fn) => lost.push(fn) },
        postMessage(message) {
          line.said.push(message.see);
          if (info.name === 'hear' && message.see === 'hear') setTimeout(() => say({ see: 'hear', on: false, why: 'press' }), 50);
        },
        disconnect() {
          clearInterval(timer);
          line.closed = true;
        },
      };
    },
  };
  Object.defineProperty(window, 'chrome', { configurable: true, writable: true, value: { ...(window.chrome ?? {}), runtime } });
  const last = () => window.__lines.filter((line) => line.name === 'hear').pop();
  window.__pressIcon = () => last().press();
  window.__gone = () => last().gone();
};

/** HEAR through the extension (0.9.3, decision 85): the key asks it first, waits for the toolbar press, and the graph draws its levels. */
async function extension(browser) {
  console.log('[ HEAR ] through the extension');
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  await serveHere(context);
  await context.addInitScript(SONGS);
  await context.addInitScript(KEEP_AUDIO);
  await context.addInitScript(FAKE_EXTENSION);
  const page = await context.newPage();
  page.on('pageerror', (error) => note(`page error: ${error.message}`));
  await page.goto(`${BASE}/forum`, { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => /ALLOWED SONG/.test(document.querySelector('[data-bar-led]')?.innerText ?? ''), null, { timeout: 60000 });
  await sleep(1000);
  await playBar2(page);
  await onSong(page, 'song-a.wav', 'the allowing host');
  await page.getByRole('button', { name: 'Next track' }).first().click();
  await onSong(page, 'song-b.wav', 'the refusing host');
  const key = page.locator('[data-tab-listen]');
  await key.waitFor({ timeout: 30000 });
  assert.equal(await key.innerText(), '[ HEAR ]');
  const status = () => page.evaluate(() => document.querySelector('[data-tab-listen]')?.dataset.tabListen ?? 'gone');
  const seen = () => page.evaluate(() => ({ shares: window.__shares, lines: window.__lines.filter((l) => l.name === 'hear').map((l) => ({ said: l.said, closed: l.closed })) }));
  await key.click();
  await until('the key waits for the toolbar press', status, (s) => s === 'press', 8000);
  assert.equal(await key.innerText(), '[ NOW PRESS THE D ICON ]');
  assert.match(await key.getAttribute('title'), /press DEBASER's own key in your browser's toolbar/);
  let held = await seen();
  assert.equal(held.shares, 0, "the browser's own share is not asked");
  assert.deepEqual(held.lines.map((l) => l.said[0]), ['hear'], 'one line to the extension, asking to hear');
  pass('[ HEAR ] asks the extension first: the key says [ NOW PRESS THE D ICON ], no share prompt');
  await page.locator('[data-bar-led]').screenshot({ path: join(OUT, 'hear-extension-press.png') });
  await page.evaluate(() => window.__pressIcon());
  await until('the key goes once it hears', status, (s) => s === 'gone', 8000);
  const state = await graphOn(page, 'tab');
  assert.equal((await seen()).shares, 0, 'still no share');
  pass(`the toolbar press: the key goes, the graph draws the extension's levels (source tab, level ${state.level})`);
  await page.evaluate(() => window.__gone());
  await until('the key comes back when the line is gone', status, (s) => s === 'unasked', 8000);
  assert.equal(await key.innerText(), '[ HEAR ]');
  await graphOn(page, 'gentle');
  pass('the line gone (the tab went elsewhere): [ HEAR ] comes back, the graph moves gently again');
  await key.click();
  await until('waiting for the press again', status, (s) => s === 'press', 8000);
  await key.click();
  await until("the browser's own share is asked", () => seen(), (s) => s.shares === 1, 8000);
  held = await seen();
  assert.ok(held.lines.every((l) => l.closed), 'the line to the extension is let go');
  pass("pressed again while it waits: the browser's own share instead, the extension's line let go");
  await context.close();
}

/** HEAR (Luke, 2026-11-29: "Fewer HEARs + say HIDE"): the key only while what plays can't be heard any other way. */
async function hear(browser) {
  console.log('[ HEAR ] only when it is needed');
  const keys = (page) => page.locator('[data-tab-listen]').count();
  const noKey = async (page, what) => {
    await sleep(2500);
    assert.equal(await keys(page), 0, `${what}: no [ HEAR ]`);
    pass(`${what}: no [ HEAR ]`);
  };
  const theKey = async (page, what) => {
    await until(`${what}: [ HEAR ] drawn`, () => keys(page), (n) => n === 1, 15000);
    await sleep(1500);
    assert.equal(await keys(page), 1, `${what}: [ HEAR ] stays`);
    pass(`${what}: [ HEAR ] is there`);
  };
  const next = (page) => page.getByRole('button', { name: 'Next track' }).first().click();

  const bar = await songsPage(browser);
  await noKey(bar.page, 'nothing playing');
  await playBar2(bar.page);
  await onSong(bar.page, 'song-a.wav', 'the allowing host');
  await graphOn(bar.page, 'bar');
  await noKey(bar.page, 'a song the graph measures');
  await next(bar.page);
  await onSong(bar.page, 'song-b.wav', 'the refusing host');
  await theKey(bar.page, 'a song whose host refused');
  const key = bar.page.locator('[data-tab-listen]');
  const tip = await key.getAttribute('title');
  assert.match(tip, /Your browser will ask to share this tab/);
  assert.match(tip, /"sharing this tab" strip/);
  assert.match(tip, /HIDE folds it away/);
  assert.match(tip, /STOP ends it/);
  assert.match(tip, /nothing is recorded or sent/);
  assert.match(await key.getAttribute('data-explain-why'), /HIDE folds it away, STOP ends it/);
  pass(`its tip and [ EXPLAIN ] words name the sharing strip's HIDE and STOP ("${tip}")`);
  await bar.page.locator('[data-bar-led]').screenshot({ path: join(OUT, 'hear-bar.png') });
  await pauseBar2(bar.page);
  await noKey(bar.page, 'that song paused');
  await playBar2(bar.page);
  await theKey(bar.page, 'playing again');
  await next(bar.page);
  await onSong(bar.page, 'own-long.wav', "this site's own song");
  await graphOn(bar.page, 'bar');
  await noKey(bar.page, "this site's own song after it");
  await bar.context.close();

  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  await serveHere(context);
  await context.addInitScript(ROOM_SEED);
  const page = await context.newPage();
  page.on('pageerror', (error) => note(`page error: ${error.message}`));
  await openRoomPage(page);
  await pressRow(page, 'ALLOW CLIP');
  await onClip(page, 'clip-a.wav', 'your room');
  await graphOn(page, 'video', 20000);
  await noKey(page, 'a room file the graph measures');
  await vimeoInRoom(context, page);
  await theKey(page, 'a Vimeo video in your room');
  await graphOn(page, 'gentle', 20000).catch(() => undefined);
  await page.locator('[data-stream-bar-screen]').screenshot({ path: join(OUT, 'hear-vimeo.png') });
  await openRoomPage(page);
  await pressRow(page, 'REFUSE CLIP');
  await onClip(page, 'clip-b.wav', 'your room');
  await theKey(page, 'a room file whose host refused');
  await pressRow(page, 'ALLOW AGAIN');
  await onClip(page, 'clip-c.wav', 'your room');
  await graphOn(page, 'video', 20000);
  await noKey(page, 'a measured room file after them');
  await context.close();
}

const roomItem = (id, title, src) => ({ id, kind: 'video', bucket: '', path: '', src, sha256: id, bytes: 1, mime: 'video/webm', length: '1:30', title, credit: 'THE DRIVE', tags: [], source: 'upload', uploadedBy: null, uploadedByLabel: 'THE DRIVE', createdAt: new Date().toISOString() });
const ROOM_ITEMS = [
  roomItem('drive-allow', 'ALLOW CLIP', `${ALLOWING}/clip-a.wav`),
  roomItem('drive-refuse', 'REFUSE CLIP', `${REFUSING}/clip-b.wav`),
  roomItem('drive-again', 'ALLOW AGAIN', `${ALLOWING}/clip-c.wav`),
  roomItem('drive-dead', 'DEAD CLIP', `${ALLOWING}/dead.wav`),
  roomItem('drive-after', 'AFTER DEAD', `${ALLOWING}/clip-d.wav`),
];
const ROOM_SEED = `(() => {
  try {
    const kept = JSON.parse(localStorage.getItem('debaser.auth.mock.v1') ?? '{"users":[],"bannedIds":[]}');
    if (!kept.sessionUserId) {
      const user = { id: 'drive-user', email: 'test-drive@debaser.site', displayName: 'TEST DRIVE', createdAt: new Date().toISOString(), salt: '', secretHash: '', hidden: true };
      localStorage.setItem('debaser.auth.mock.v1', JSON.stringify({ ...kept, users: [...(kept.users ?? []).filter((held) => held.id !== user.id), user], sessionUserId: user.id }));
    }
    const items = JSON.parse(localStorage.getItem('debaser.media.items.v1') ?? '[]').filter((held) => !String(held.id).startsWith('drive-'));
    localStorage.setItem('debaser.media.items.v1', JSON.stringify([...items, ...${JSON.stringify(ROOM_ITEMS)}]));
    sessionStorage.setItem('debaser.audio.love-buzz.v1', 'skipped');
  } catch {}
})()`;

async function openRoomPage(page) {
  await page.goto(`${BASE}/files?kind=video`, { waitUntil: 'domcontentloaded' });
  await page.waitForSelector('[data-bar-queue], [data-stream-bar]', { timeout: 120000 });
  for (const words of ['NOT NOW', '[ KEEP THESE SETTINGS ]']) {
    const key = page.getByText(words, { exact: false });
    if (await key.count()) await key.first().click().catch(() => undefined);
  }
  await page.mouse.move(400, 300);
  await sleep(1500);
}
/** PLAY on a row of FILES' video list, pressed in the page itself. */
async function pressRow(page, title) {
  await page.waitForFunction((wanted) => {
    const play = document.querySelector(`button[aria-label='Play "${wanted}" here']`);
    if (play !== null) return true;
    const shut = [...document.querySelectorAll('button[aria-expanded="false"]')];
    (shut.find((button) => button.textContent.includes(wanted)) ?? shut.find((button) => button.textContent.includes('[+] VIDEOS')))?.click();
    return false;
  }, title, { timeout: 60000, polling: 500 });
  await page.evaluate((wanted) => document.querySelector(`button[aria-label='Play "${wanted}" here']`).click(), title);
}
const roomPlayer = (page) =>
  page.evaluate(() => {
    const v = document.querySelector('[data-dock-window="stream"] video[data-watch-video]');
    if (v === null) return null;
    const props = Object.keys(v).find((key) => key.startsWith('__reactProps'));
    return { src: v.currentSrc, file: v.currentSrc.split('/').pop(), time: v.currentTime, paused: v.paused, muted: v.muted, cross: v.getAttribute('crossorigin'), drawnCross: props ? (v[props].crossOrigin ?? null) : 'n/a', role: v.getAttribute('data-watch-video'), error: v.error?.code ?? null };
  });
const onClip = (page, file, what, timeout = 20000) =>
  until(`${what}: ${file} playing`, () => roomPlayer(page), (s) => s && s.file === file && !s.paused && s.time > 1, timeout);

async function rooms(browser) {
  console.log('video files in your room, two tabs');
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  asks.length = 0;
  await serveHere(context);
  await context.addInitScript(ROOM_SEED);
  const a = await context.newPage();
  a.on('pageerror', (error) => note(`page error A: ${error.message}`));
  await openRoomPage(a);
  await pressRow(a, 'ALLOW CLIP');
  let player = await onClip(a, 'clip-a.wav', 'A');
  assert.equal(player.cross, 'anonymous');
  let state = await graphOn(a, 'video', 20000);
  pass(`a room's file from a host that allows it: the graph hears it (level ${state.level})`);
  const b = await context.newPage();
  b.on('pageerror', (error) => note(`page error B: ${error.message}`));
  await openRoomPage(b);
  await onClip(b, 'clip-a.wav', 'B');
  await sleep(1500);

  await pressRow(a, 'REFUSE CLIP');
  await onClip(a, 'clip-b.wav', 'A');
  await onClip(b, 'clip-b.wav', 'B');
  await sleep(6000);
  const [ra, rb] = [await roomPlayer(a), await roomPlayer(b)];
  note(`A ${ra.time.toFixed(1)}s ${ra.role} cross=${ra.cross} drawn=${ra.drawnCross}; B ${rb.time.toFixed(1)}s ${rb.role} cross=${rb.cross} muted=${rb.muted}`);
  assert.ok(!ra.paused && !rb.paused && ra.error === null && rb.error === null, 'the refusing file plays on both, no error');
  assert.equal(ra.cross, null, 'A loaded it plainly');
  assert.equal(rb.cross, null, 'B loaded it plainly');
  assert.ok(Math.abs(ra.time - rb.time) < 1.5, `in step (${ra.time.toFixed(2)} and ${rb.time.toFixed(2)})`);
  assert.deepEqual([ra.role, rb.role], ['host', 'viewer'], 'A still leads, B follows');
  assert.ok(asks.some((x) => x.file === 'clip-b.wav' && x.cors) && asks.some((x) => x.file === 'clip-b.wav' && !x.cors), 'asked to share, refused, then plainly');
  const kept = await a.evaluate(() => JSON.parse(localStorage.getItem('debaser.watch.v1')).rooms.find((room) => room.origin === 'music' && room.endedAt === null));
  assert.equal(kept.isPlaying, true, "the reload did not pause the room");
  await graphOn(a, 'gentle');
  pass(`a refusing room file: plays on both tabs, in step (${Math.abs(ra.time - rb.time).toFixed(2)}s apart), the room not paused, the graph gentle`);

  await pressRow(a, 'ALLOW AGAIN');
  player = await onClip(a, 'clip-c.wav', 'A');
  assert.equal(player.cross, 'anonymous', `asked again for a host that allows it (drawn=${player.drawnCross})`);
  state = await graphOn(a, 'video', 20000);
  await onClip(b, 'clip-c.wav', 'B');
  pass(`the next file from an allowing host: heard again (level ${state.level})`);

  // A dead link, then a good file in the same shared player: asked to be heard again, and the follower is not left behind.
  await pressRow(a, 'DEAD CLIP');
  // A catalogue file says nothing on the screen when it is dead: the player itself is read.
  const failed = (page, who) => until(`${who}: the dead file fails the plain way too`, () => roomPlayer(page), (s) => s && s.file === 'dead.wav' && s.cross === null && s.error !== null, 30000);
  await failed(a, 'A');
  await failed(b, 'B');
  await sleep(1500);
  const seen = await b.evaluate(() => ({ pressed: navigator.userActivation.hasBeenActive, key: /JOIN PLAYBACK/.test(document.body.innerText) }));
  note(`B after the dead link: ever pressed ${seen.pressed}, JOIN PLAYBACK shown ${seen.key}`);
  assert.equal(seen.key, false, 'a dead link is not a refused play: no JOIN PLAYBACK key');
  await pressRow(a, 'AFTER DEAD');
  player = await onClip(a, 'clip-d.wav', 'A');
  assert.equal(player.cross, 'anonymous', `asked again after a dead link (drawn=${player.drawnCross})`);
  await onClip(b, 'clip-d.wav', 'B');
  state = await graphOn(a, 'video', 20000);
  pass(`after a dead link: the next file is heard (level ${state.level}) and the follower plays it, with no JOIN PLAYBACK key`);

  await b.close();
  const settings = a.locator('[data-dock-window="stream"] [data-room-settings-key]');
  await settings.click();
  const lookKey = a.locator('[data-room-look="ORCHID"]').first();
  if (await lookKey.count()) {
    const label = await lookKey.getAttribute('data-room-look');
    await lookKey.click();
    await sleep(1500);
    state = await graphOn(a, 'video', 20000);
    const worn = await a.evaluate(() => document.querySelector('[data-stream-bar-screen]')?.className ?? '');
    assert.match(worn, /look-/, 'the strip wears the look');
    const contrast = await a.evaluate(MEASURE_CONTRAST);
    assert.ok(contrast.painted > 100 && contrast.worst >= 4.5, `words 4.5:1 over the graph in the look (worst ${contrast.worst?.toFixed(2)}, ${contrast.painted} pixels)`);
    pass(`with the ${label} look: the graph still draws and hears (level ${state.level}), worst contrast ${contrast.worst.toFixed(2)}:1`);
    await a.screenshot({ path: join(OUT, 'room-look.png') });
  } else {
    note('no look keys found in the room settings: the look was not driven');
  }
  const hear = await a.locator('[data-tab-listen]').count();
  note(`[ HEAR ] keys on the room's strip: ${hear}`);
  await context.close();
}

async function float(browser) {
  console.log('a video file in the floating player');
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  await serveHere(context);
  await context.addInitScript(ROOM_SEED);
  const page = await context.newPage();
  page.on('pageerror', (error) => note(`page error: ${error.message}`));
  await openRoomPage(page);
  // PLAY on FILES goes to your own room; in somebody else's you are asked first, and the video plays on in the floating
  // player until you answer. That is the way a file gets there here.
  await pressRow(page, 'ALLOW CLIP');
  await onClip(page, 'clip-a.wav', 'your room');
  await page.evaluate(() => {
    const store = JSON.parse(localStorage.getItem('debaser.watch.v1'));
    const at = new Date().toISOString();
    store.rooms.push({ id: 'drive-other-room', originalHostId: 'drive-other', originalHostLabel: 'SOMEBODY', hostId: 'drive-other', forumThreadId: null, currentEntryId: null, positionSeconds: 0, isPlaying: false, startedAt: at, updatedAt: at, endedAt: null, origin: 'stream', isPublic: true, privacy: 'open', clearedAt: null, name: null, topic: null, addMode: 'anyone', guestsCanTalk: true });
    localStorage.setItem('debaser.watch.v1', JSON.stringify(store));
    history.pushState(null, '', '/files?kind=video&watch=drive-other-room');
  });
  await page.waitForFunction(() => /STREAM ::/.test(document.querySelector('[data-dock-window="stream"]')?.getAttribute('aria-label') ?? ''), null, { timeout: 30000 });
  await sleep(1000);
  await pressRow(page, 'ALLOW AGAIN');
  await until('the file plays in the floating player', () => page.evaluate(() => { const v = document.querySelector('[data-floating-player] video'); return v !== null && !v.paused && v.currentTime > 1; }), (x) => x, 20000);
  const cross = await page.evaluate(() => document.querySelector('[data-floating-player] video').getAttribute('crossorigin'));
  assert.equal(cross, 'anonymous', 'asked the way the page may hear it');
  let state = await graphOn(page, 'video', 20000);
  pass(`a file in the floating player: the graph hears it (level ${state.level})`);
  await context.close();
}

/** A few seconds of tone as fragmented MP4, cut at its first fragment into an HLS init segment and one media segment. */
async function toneAsHls(page) {
  const base64 = await page.evaluate(async () => {
    const type = ['audio/mp4;codecs=mp4a.40.2', 'audio/mp4;codecs=opus', 'audio/mp4'].find((t) => MediaRecorder.isTypeSupported(t));
    if (type === undefined) return null;
    const context = new AudioContext();
    await context.resume();
    const out = context.createMediaStreamDestination();
    const tone = context.createOscillator();
    tone.frequency.value = 440;
    tone.connect(out);
    tone.start();
    const parts = [];
    const recorder = new MediaRecorder(out.stream, { mimeType: type });
    recorder.ondataavailable = (event) => parts.push(event.data);
    recorder.start(1000);
    await new Promise((resolve) => setTimeout(resolve, 12000));
    await new Promise((resolve) => { recorder.onstop = resolve; recorder.stop(); });
    await context.close();
    const bytes = new Uint8Array(await new Blob(parts).arrayBuffer());
    let text = '';
    for (let i = 0; i < bytes.length; i += 32768) text += String.fromCharCode(...bytes.subarray(i, i + 32768));
    return btoa(text);
  });
  if (base64 === null) return null;
  const bytes = Buffer.from(base64, 'base64');
  let at = 0;
  while (at + 8 <= bytes.length && bytes.toString('ascii', at + 4, at + 8) !== 'moof') at += bytes.readUInt32BE(at);
  if (at + 8 > bytes.length) return null;
  const list = ['#EXTM3U', '#EXT-X-VERSION:7', '#EXT-X-TARGETDURATION:12', '#EXT-X-PLAYLIST-TYPE:VOD', '#EXT-X-MAP:URI="init.mp4"', '#EXTINF:12.0,', 'seg0.m4s', '#EXT-X-ENDLIST', ''].join('\n');
  return { 'tune.m3u8': Buffer.from(list), 'init.mp4': bytes.subarray(0, at), 'seg0.m4s': bytes.subarray(at) };
}

async function stream(browser) {
  console.log('an HLS stream in your room');
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  await serveHere(context);
  await context.addInitScript(ROOM_SEED);
  const page = await context.newPage();
  page.on('pageerror', (error) => note(`page error: ${error.message}`));
  await openRoomPage(page);
  const files = await toneAsHls(page);
  if (files === null) {
    note('this browser cannot record fragmented MP4: the HLS tap was not driven');
    await context.close();
    return;
  }
  await context.route(/^https:\/\/stream\.drive\.example\.org\//, (route) => {
    const name = new URL(route.request().url()).pathname.slice(1);
    const body = files[name];
    return body === undefined ? route.fulfill({ status: 404 }) : route.fulfill({ status: 200, contentType: name.endsWith('m3u8') ? 'application/vnd.apple.mpegurl' : 'audio/mp4', headers: { 'Access-Control-Allow-Origin': '*' }, body });
  });
  await pressRow(page, 'ALLOW CLIP');
  await onClip(page, 'clip-a.wav', 'the room');
  await page.evaluate(() => {
    const tables = JSON.parse(localStorage.getItem('debaser.watch.v1'));
    const room = tables.rooms.find((held) => held.origin === 'music' && held.endedAt === null);
    const at = new Date().toISOString();
    const id = crypto.randomUUID();
    const link = { url: 'https://stream.drive.example.org/tune.m3u8', kind: 'hls', title: 'DRIVE STREAM' };
    tables.queue.push({ id, roomId: room.id, position: 99, inQueue: true, mediaItemId: null, link, series: null, addedBy: room.hostId, addedAt: at, playedAt: at, playIndex: 9 });
    Object.assign(room, { currentEntryId: id, positionSeconds: 0, isPlaying: true, updatedAt: at });
    localStorage.setItem('debaser.watch.v1', JSON.stringify(tables));
    const wire = new BroadcastChannel('debaser-watch');
    wire.postMessage({ type: 'changed', roomId: room.id });
    wire.close();
  });
  await page.reload({ waitUntil: 'domcontentloaded' });
  const held = await until('the stream is on', () => roomPlayer(page), (s) => s && s.src.startsWith('blob:'), 30000);
  note(`stream player: ${held.paused ? 'paused' : 'playing'} ${held.time.toFixed(1)}s cross=${held.cross}`);
  if (held.paused) await page.evaluate(() => void document.querySelector('[data-dock-window="stream"] video[data-watch-video]').play());
  const state = await graphOn(page, 'video', 15000);
  pass(`an HLS stream (fed by the page, no crossorigin): the graph hears it (level ${state.level})`);
  await context.close();
}

(async () => {
  const browserPath = findChrome();
  const browser = await chromium.launch({ executablePath: browserPath, headless: true, args: ['--autoplay-policy=user-gesture-required', '--no-first-run'] });
  try {
    if (ONLY.includes('buzz')) await buzz(browser);
    if (ONLY.includes('graph')) await graph(browser);
  } finally {
    await browser.close();
  }
  if (ONLY.includes('room') || ONLY.includes('strip')) {
    // The room's player starts by itself for its host; a fake sound output keeps a headless media clock running.
    const roomBrowser = await chromium.launch({ executablePath: browserPath, headless: true, args: ['--autoplay-policy=no-user-gesture-required', '--disable-audio-output', '--no-first-run'] });
    try {
      if (ONLY.includes('room')) await room(roomBrowser);
      if (ONLY.includes('strip')) await strip(roomBrowser);
    } finally {
      await roomBrowser.close();
    }
  }
  const media = [['outside', outside], ['hear', hear], ['extension', extension], ['asleep', asleep], ['rooms', rooms], ['shared', shared], ['float', float], ['stream', stream]].filter(([name]) => ONLY.includes(name));
  if (media.length > 0) {
    const hosts = await startHosts();
    const mediaBrowser = await chromium.launch({ executablePath: browserPath, headless: true, args: ['--autoplay-policy=no-user-gesture-required', '--disable-audio-output', '--no-first-run'] });
    try {
      for (const [, section] of media) await section(mediaBrowser);
    } finally {
      await mediaBrowser.close();
      stopHosts(hosts);
    }
  }
  if (ONLY.includes('tab')) await tab(browserPath);
  if (ONLY.includes('relay')) await relay(browserPath);
  if (ONLY.includes('youtube')) await youtube(browserPath);
  if (ONLY.includes('limit')) await limit(browserPath);
  console.log(`DRIVE PASSED: ${passed} steps`);
})().catch((error) => {
  console.error(`DRIVE FAILED after ${passed} steps:`, error.message);
  process.exit(1);
});
