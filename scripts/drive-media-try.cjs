/* eslint-disable @typescript-eslint/no-require-imports */
/*
 * The three MEDIA sketches (`/m/disc/media?try=a|b|c`), driven as a phone against a LOCAL mock dev server only:
 *   node Temp/run-mock-drive.cjs scripts/drive-media-try.cjs --part <look|feel|play|film> [--only a] [--theme dark|default] [--out <folder>] [--width 390]
 * look   every step of each, a picture of each, and what must hold (no sideways scroll, one tap plays, back at the same spot)
 * feel   frames while moving, the processor slowed four times
 * play   PLAY on the film in front, with the real outside player: whether its clock runs (at home only, muted; not on GitHub)
 * film   a thumb finding something, as an MP4 (the finger is drawn for the film only)
 * The sketches run side by side, each in its own context. Throwaway with them.
 */
const { chromium } = require('playwright-core');
const { mkdirSync, writeFileSync } = require('node:fs');
const { join } = require('node:path');
const { findChrome } = require('./browser.cjs');

const args = process.argv.slice(2);
const opt = (name, fallback) => (args.includes(name) ? args[args.indexOf(name) + 1] : fallback);
const BASE = opt('--base', 'http://localhost:3371').replace(/\/$/, '');
if (!/^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(BASE)) throw new Error('local servers only');
const PART = opt('--part', 'look');
const THEMES = opt('--theme', 'dark,default').split(',');
const ONLY = opt('--only', 'abc').split('');
const WIDTH = Number(opt('--width', '390'));
const HEIGHT = Number(opt('--height', '844'));
const OUT = opt('--out', join(__dirname, '..', 'Temp/shots/media-try'));
mkdirSync(OUT, { recursive: true });
const UA = 'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36';
const sleep = (ms) => new Promise((done) => setTimeout(done, ms));
let bad = 0;
const ok = (name, pass, detail = '') => {
  if (!pass) bad += 1;
  console.log(`${pass ? 'PASS' : 'FAIL'}  ${name}${detail === '' ? '' : `  -- ${detail}`}`);
};

async function phone(browser, which, theme, { query = '', still = false } = {}) {
  const context = await browser.newContext({ viewport: { width: WIDTH, height: HEIGHT }, deviceScaleFactor: 2, userAgent: UA, isMobile: true, hasTouch: true, reducedMotion: still ? 'reduce' : 'no-preference' });
  await context.addInitScript((worn) => {
    if (window.location.protocol !== 'http:') return;
    window.localStorage.setItem('debaser.tour.v2', 'skipped');
    window.localStorage.setItem('debaser.disc.turned.v1', '1');
    window.localStorage.setItem('debaser.disc.returned.v1', '1');
    window.localStorage.setItem('debaser.site.theme.v3', worn);
  }, theme);
  const page = await context.newPage();
  const errors = [];
  // (An outside player's own errors, in its own frame, are said and not counted.)
  page.on('pageerror', (error) => {
    const outside = /https?:\/\/(?!localhost|127\.0\.0\.1)/.exec(error.stack ?? '') !== null && !(error.stack ?? '').includes(BASE);
    if (outside) console.log(`NOTE  an outside player's error: ${error.message.slice(0, 120)} ${/https?:\/\/[^\s/)]+/.exec(error.stack)?.[0]}`);
    else errors.push(`${error.message} ${(error.stack ?? '').slice(0, 300)}`);
  });
  const cdp = await context.newCDPSession(page);
  await page.goto(`${BASE}/m/disc/media?try=${which}${query}`, { waitUntil: 'domcontentloaded', timeout: 90000 });
  await page.waitForSelector('.try', { timeout: 60000 });
  await page.waitForSelector('.disc-root[data-ready]', { timeout: 30000 });
  await page.addStyleTag({ content: 'nextjs-portal { display: none }' });
  const touch = (type, x, y, at) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y }], ...(at === undefined ? {} : { timestamp: at / 1000 }) });
  const finger = async (type, x, y, at) => {
    if (PART === 'film') await page.evaluate(([t, a, b]) => window.__finger?.(t, a, b), [type, x, y]).catch(() => undefined);
    await touch(type, x, y, at);
  };
  // (`late`: the last of the way is felt so much later than the rest, as on a phone that stutters.)
  const swipe = async (x0, y0, x1, y1, ms = 220, hold = 0, late = 0) => {
    // Each touch says when a finger would have made it: a busy computer must not turn a flick into a finger that stands still.
    const from = Date.now();
    await finger('touchStart', x0, y0, from);
    for (let t = 0; t < 1; ) {
      await sleep(8);
      t = Math.min(1, (Date.now() - from) / ms);
      await finger('touchMove', x0 + (x1 - x0) * t, y0 + (y1 - y0) * t, from + ms * t);
    }
    if (late > 0) {
      await sleep(late);
      await finger('touchMove', x1 + Math.sign(x1 - x0) * 3, y1, from + ms + late);
    }
    if (hold > 0) await sleep(hold);
    await finger('touchEnd', x1, y1, from + ms + late + hold + 4);
  };
  const tap = async (x, y) => {
    await finger('touchStart', x, y);
    await sleep(70);
    await finger('touchEnd', x, y);
  };
  const tapOn = async (selector) => {
    const box = await page.locator(selector).first().boundingBox();
    if (box === null) throw new Error(`nothing to tap: ${selector}`);
    await tap(box.x + box.width / 2, box.y + box.height / 2);
  };
  const shot = (name) => page.screenshot({ path: join(OUT, `${which}-${theme === 'default' ? 'light' : theme}-${name}${WIDTH === 390 ? '' : `-${WIDTH}`}.png`) });
  const title = () => page.evaluate((w) => (w === 'a' ? document.querySelector('.try-one:not([inert]) h2') : document.querySelector('.try-under h2'))?.textContent ?? '', which);
  return { context, page, cdp, errors, swipe, tap, tapOn, shot, title, finger };
}

async function covers(page) {
  // The pictures near the front have come (or eight seconds are over: then the picture says so).
  await page.waitForFunction(() => [...document.querySelectorAll('.try-one:not([inert]) .try-cover, .try-stand .try-cover')].every((image) => image.complete), null, { timeout: 8000 }).catch(() => undefined);
}

async function look(browser, which, theme) {
  const p = await phone(browser, which, theme);
  const { page, swipe, tapOn, tap, shot, title } = p;
  const say = (name, pass, detail) => ok(`${which} ${theme} ${WIDTH}: ${name}`, pass, detail);
  await sleep(which === 'b' ? 5000 : 1500);
  await covers(page);
  await shot('1-open');
  const mid = WIDTH / 2;
  if (which !== 'b') say('what stands in front runs from one touch', (await page.locator(which === 'a' ? '.try-one:not([inert])' : '.try-stand:not([aria-hidden])').first().getAttribute('data-starts')) !== null, await title());
  if (which === 'a') {
    const first = await title();
    await swipe(mid, HEIGHT * 0.6, mid, HEIGHT * 0.3, 130);
    await sleep(900);
    const second = await title();
    say('a flick brings the next', first !== second && second !== '', `${first} > ${second}`);
    await covers(page);
    await shot('2-next');
    await tapOn('.try-one:not([inert]) .try-words p:last-child button');
    await sleep(700);
    say('holding a word keeps the thing', (await title()) === second);
    await shot('3-held');
    await swipe(mid, HEIGHT * 0.6, mid, HEIGHT * 0.3, 130);
    await sleep(900);
    await covers(page);
    await shot('4-held-next');
    const here = await title();
    await tapOn('.try-held');
    await sleep(500);
    say('letting go keeps the thing', (await title()) === here && (await page.locator('.try-held').count()) === 0, `${here} > ${await title()}`);
  } else if (which === 'b') {
    await tap(mid - 90, 330);
    await sleep(2200);
    await shot('2-nearer');
    await swipe(mid, 560, mid, 260, 160);
    await sleep(2500);
    await shot('3-along');
    await tap(mid, 400);
    await sleep(2500);
    await shot('4-one');
    const first = await title();
    say('two taps stand before one thing', first !== '');
    await swipe(300, 400, 80, 400, 160, 0, 90);
    await sleep(1500);
    say('a push brings its neighbour, across an empty stretch and with a stutter', (await title()) !== first, `${first} > ${await title()}`);
    await shot('5-neighbour');
    const stands = () => page.evaluate(() => `level ${document.querySelector('.try-wall')?.dataset.level}, steps ${window.history.state?.tryDepth ?? 0}`);
    const levels = [await stands()];
    for (let n = 0; n < 2 && (await page.locator('.try-further').count()) > 0; n += 1) {
      await tapOn('.try-further');
      await sleep(1400);
      levels.push(await stands());
    }
    say('STEP BACK goes one level at a time', levels.join(' > ') === 'level 2, steps 2 > level 1, steps 1 > level 0, steps 0', levels.join(' > '));
    // A finger on a wall that still glides: fast, it only stops it; slow, it means what it touches.
    await swipe(mid, HEIGHT * 0.7, mid, HEIGHT * 0.35, 150);
    await sleep(200);
    await tap(mid, HEIGHT * 0.45);
    await sleep(900);
    const stopped = await stands();
    await swipe(mid, HEIGHT * 0.7, mid, HEIGHT * 0.35, 150);
    await sleep(1550);
    await tap(mid, HEIGHT * 0.45);
    await sleep(1400);
    const touched = await stands();
    say('a touch stops a fast wall, and comes nearer on a slow one', stopped.startsWith('level 0') && touched.startsWith('level 1'), `${stopped} > ${touched}`);
  } else {
    const first = await title();
    await swipe(mid, HEIGHT * 0.66, mid, HEIGHT * 0.36, 180);
    await sleep(1600);
    await covers(page);
    const second = await title();
    say('a riffle goes on', first !== second, `${first} > ${second}`);
    await shot('2-riffled');
    await tapOn('.try-far button:last-child');
    await sleep(1700);
    await covers(page);
    await shot('3-divider');
    const here = await title();
    await swipe(290, 520, 90, 520, 200);
    await sleep(900);
    await covers(page);
    say('pulled out, it stands first in its own crate', (await page.locator('.try-held').count()) === 1 && (await title()) === here);
    await shot('4-like');
    await swipe(mid, HEIGHT * 0.66, mid, HEIGHT * 0.45, 200);
    await sleep(1200);
    await covers(page);
    await shot('5-like-on');
    await tapOn('.try-held');
    await sleep(600);
    say('put back, one is where one was', (await title()) === here, here);
  }
  const wide = await page.evaluate(() => [...document.querySelectorAll('.try, .disc-page[data-up]')].map((each) => each.scrollWidth - each.clientWidth));
  say('nothing sideways', wide.every((over) => over <= 0), wide.join(','));
  const small = await page.evaluate(() => [...document.querySelectorAll('.try button')].filter((each) => each.offsetParent !== null && each.tabIndex >= 0 && !each.closest('[inert]')).map((each) => [each.textContent?.slice(0, 20), Math.round(each.getBoundingClientRect().height)]).filter(([, h]) => h > 0 && h < 43));
  say('every key 44 px', small.length === 0, JSON.stringify(small.slice(0, 4)));
  // FIND, and one tap to what is found; then play, close, and the same spot.
  await tapOn('.try-find-key');
  await page.keyboard.type('space', { delay: 30 });
  await sleep(1500);
  await shot('6-find');
  const rows = await page.locator('.try-find li button').count();
  say('FIND finds', rows > 0, `${rows}`);
  const wanted = await page.locator('.try-find li button b').last().evaluate(() => document.querySelector('.try-find li button span:last-child b').textContent);
  await tapOn('.try-find li button');
  await sleep(1800);
  const at = await title();
  say('a touch on what FIND found goes there', at === wanted, `${wanted} > ${at}`);
  await shot('7-found');
  if (which === 'b') await tap(mid, 400);
  else await tapOn(which === 'a' ? '.try-one:not([inert]) .try-one-pic' : '.try-stand:not([aria-hidden])');
  await sleep(2500);
  say('one tap plays', (await page.locator('.try-screen').count()) === 1, at);
  await shot('8-playing');
  await page.goBack();
  await sleep(700);
  say("the phone's back closes it, at the same spot", (await title()) === at && (await page.locator('.try-screen').count()) === 0 && (await page.locator('.disc-page[data-up] .try').count()) === 1);
  // Home to the whole record, and in again: the same spot.
  await page.tap('[data-disc-home]');
  const home = await page.waitForSelector('.disc-root[data-near="deck"]', { timeout: 5000 }).then(() => true, () => false);
  await sleep(500);
  await page.locator('.disc-name', { hasText: /^media$/i }).evaluate((element) => element.click());
  await page.waitForSelector('.disc-root[data-near="open"]', { timeout: 5000 }).catch(() => undefined);
  await sleep(1500);
  say('HOME and in again, at the same spot', home && (await title()) === at, `${at} / ${await title()}`);
  if (which === 'a') {
    await page.locator('.disc-part', { hasText: 'MUSIC' }).evaluate((element) => element.click());
    await sleep(2200);
    await covers(page);
    await shot('9-music');
    await page.locator('.disc-part', { hasText: 'FOR YOU' }).evaluate((element) => element.click());
    await sleep(1800);
    say('over to MUSIC and back, at the same spot', (await title()) === at, `${at} / ${await title()}`);
  }
  say('no page errors', p.errors.length === 0, p.errors.slice(0, 2).join(' | ').slice(0, 300));
  await p.context.close();
}

async function feel(browser, which, theme) {
  const p = await phone(browser, which, theme);
  const { page, cdp, swipe, tap } = p;
  await sleep(4500);
  await covers(page);
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
  await page.evaluate(() => {
    window.__frames = [];
    let last = performance.now();
    const tick = (now) => {
      window.__frames.push(now - last);
      last = now;
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  });
  const mid = WIDTH / 2;
  const measured = async (name, act) => {
    await page.evaluate(() => void (window.__frames.length = 0));
    await act();
    const frames = (await page.evaluate(() => window.__frames.slice(1))).sort((a, b) => a - b);
    const of = (q) => frames[Math.min(frames.length - 1, Math.floor(frames.length * q))]?.toFixed(1);
    console.log(`FEEL  ${which} ${name}: ${frames.length} frames, middle ${of(0.5)} ms, 95th ${of(0.95)} ms, worst ${of(1)} ms, over 34 ms: ${frames.filter((each) => each > 34).length}`);
  };
  for (let round = 1; round <= 3; round += 1) await measured(`moving ${round}`, async () => {
    for (let n = 0; n < 3; n += 1) {
      await swipe(mid, 600, mid, 260, 200);
      await sleep(600);
    }
  });
  if (which === 'b') await measured('coming nearer', async () => {
    await tap(mid, 400);
    await sleep(900);
    await tap(mid, 400);
    await sleep(900);
  });
  await p.context.close();
}

async function play(browser, which, theme) {
  const p = await phone(browser, which, theme);
  const { page } = p;
  // (Hosts only: an outside player's addresses are nobody's business in a log.)
  const clock = async () => (await Promise.all(page.frames().map((frame) => Promise.race([frame.evaluate(() => [...document.querySelectorAll('video')].map((v) => ({ at: Math.round(v.currentTime * 10) / 10, paused: v.paused, muted: v.muted, touched: navigator.userActivation?.hasBeenActive, seen: document.visibilityState }))).catch(() => []), sleep(1500).then(() => [])])))).flat()[0] ?? null;
  const over = () => page.evaluate(() => {
    const box = document.querySelector('.try-screen-box')?.getBoundingClientRect();
    if (box === undefined) return 'no player';
    return document.elementsFromPoint(box.x + box.width / 2, box.y + box.height / 2).slice(0, 4).map((each) => `${each.tagName}.${String(each.className).slice(0, 24)}`).join(' > ');
  });
  await sleep(2500);
  await covers(page);
  const wanted = opt('--find', '');
  if (wanted !== '') {
    await p.tapOn('.try-find-key');
    await page.keyboard.type(wanted, { delay: 30 });
    await sleep(500);
    await p.tapOn('.try-find li button');
    await sleep(1800);
  }
  const name = which === 'b' ? 'the wall' : await p.title();
  if (which === 'b') for (let n = 0; n < 3; n += 1) {
    await p.tap(WIDTH / 2, 400);
    await sleep(1500);
  } else await p.tapOn(which === 'a' ? '.try-one:not([inert]) .try-one-pic' : '.try-stand:not([aria-hidden])');
  const seen = [];
  for (let n = 0; n < 6; n += 1) {
    await sleep(3000);
    seen.push(await clock());
  }
  let last = seen[seen.length - 1];
  // Stood still: how many touches on the player it takes, adverts shut as they open.
  let adverts = 0;
  p.context.on('page', (other) => {
    adverts += 1;
    other.close().catch(() => undefined);
  });
  for (let n = 1; n <= 4 && (last === null || last.at < 1); n += 1) {
    await p.tapOn('.try-screen-box');
    await sleep(5000);
    last = await clock();
    console.log(`TOUCH  ${which}: after ${n} on the player: ${last === null ? '-' : `${last.at}${last.paused ? ' paused' : ''}`}, ${adverts} advert(s)`);
  }
  ok(`${which}: PLAY runs the film in front`, seen.some((each) => each !== null && each.at > 2), `${name}: ${seen.map((each) => (each === null ? '-' : `${each.at}${each.paused ? ' paused' : ''}`)).join(', ')}; ${JSON.stringify(last)}; over the player's middle: ${await over()}`);
  await p.shot('play');
  await p.context.close();
}

async function film(browser, which, theme) {
  const p = await phone(browser, which, theme);
  const { page, cdp, swipe, tap, tapOn } = p;
  await page.evaluate(() => {
    const dot = document.createElement('div');
    dot.style.cssText = 'position:fixed;left:0;top:0;width:46px;height:46px;margin:-23px;border-radius:50%;background:rgba(255,255,255,.5);border:2px solid rgba(0,0,0,.6);z-index:2147483647;pointer-events:none;opacity:0;transition:opacity .15s';
    document.body.append(dot);
    window.__finger = (type, x, y) => {
      dot.style.transform = `translate(${x}px,${y}px)`;
      dot.style.opacity = type === 'touchEnd' ? '0' : '1';
    };
  });
  await sleep(which === 'b' ? 6000 : 2500);
  await covers(page);
  const frames = [];
  cdp.on('Page.screencastFrame', ({ data, metadata, sessionId }) => {
    frames.push({ data: Buffer.from(data, 'base64'), at: metadata.timestamp });
    void cdp.send('Page.screencastFrameAck', { sessionId }).catch(() => undefined);
  });
  await cdp.send('Page.startScreencast', { format: 'jpeg', quality: 88, maxWidth: WIDTH * 2, maxHeight: HEIGHT * 2 });
  const mid = WIDTH / 2;
  await sleep(1500);
  if (which === 'a') {
    for (let n = 0; n < 3; n += 1) {
      await swipe(mid, 560, mid, 300, 150);
      await sleep(1700);
    }
    await tapOn('.try-one:not([inert]) .try-words p:last-child button');
    await sleep(1800);
    for (let n = 0; n < 2; n += 1) {
      await swipe(mid, 560, mid, 300, 150);
      await sleep(1700);
    }
    await tapOn('.try-one:not([inert]) .try-words p:first-child button:nth-child(2)').catch(() => undefined);
    await sleep(1700);
    await swipe(mid, 560, mid, 300, 150);
    await sleep(1800);
    await tapOn('.try-one:not([inert]) .try-one-pic');
  } else if (which === 'b') {
    let at = 0;
    // (Where the wall stands after each touch: a film that stops says where.)
    const stood = async (step) => console.log(`WALL  ${theme} ${step}: ${await page.evaluate(() => `level ${document.querySelector('.try-wall')?.dataset.level ?? 'no wall'}, steps ${window.history.state?.tryDepth ?? 0}, ${document.querySelector('.try-under h2')?.textContent ?? '-'}${document.querySelector('.try-screen') === null ? '' : ', playing'}, ${window.location.pathname}`)}`);
    at = 1;
    await swipe(mid, 620, mid, 260, 200);
    await sleep(1900);
    await stood(at);
    at = 2;
    await tap(mid - 110, 380);
    await sleep(2000);
    await stood(at);
    at = 3;
    await swipe(mid, 620, mid, 280, 200);
    await sleep(2100);
    await stood(at);
    at = 4;
    await tap(mid, 380);
    await sleep(1900);
    await stood(at);
    at = 5;
    await swipe(310, 400, 70, 400, 200);
    await sleep(1700);
    await stood(at);
    at = 6;
    await tapOn('.try-further');
    await sleep(1400);
    await stood(at);
    at = 7;
    await tapOn('.try-further');
    await sleep(1700);
    await stood(at);
    at = 8;
    await tap(mid - 110, 520);
    await sleep(1600);
    await stood(at);
    at = 9;
    await tap(mid - 40, 420);
    await sleep(1900);
    await stood(at);
    at = 10;
    await tap(mid, 400);
  } else {
    await swipe(mid, 620, mid, 420, 260);
    await sleep(1400);
    for (let n = 0; n < 2; n += 1) {
      await swipe(mid, 620, mid, 260, 150);
      await sleep(1700);
    }
    await tapOn('.try-far button:last-child');
    await sleep(2300);
    await swipe(mid, 620, mid, 440, 260);
    await sleep(1500);
    await swipe(300, 520, 70, 520, 420, 120);
    await sleep(1900);
    for (let n = 0; n < 2; n += 1) {
      await swipe(mid, 620, mid, 430, 240);
      await sleep(1500);
    }
    await tapOn('.try-stand:not([aria-hidden])');
  }
  await sleep(4500);
  await cdp.send('Page.stopScreencast');
  await p.context.close();
  // The browser itself makes the film: the pictures are drawn again at their own times and recorded (as in drive-disc.cjs).
  const maker = await browser.newPage();
  await maker.route('http://film.test/**', (route) => {
    const name = route.request().url().split('/').pop();
    if (name === 'page') return route.fulfill({ status: 200, contentType: 'text/html', body: '<canvas></canvas>' });
    return route.fulfill({ status: 200, contentType: 'image/jpeg', body: frames[Number(name)].data });
  });
  await maker.goto('http://film.test/page');
  const made = await maker.evaluate(async (times) => {
    const canvas = document.querySelector('canvas');
    const picture = async (i) => createImageBitmap(await (await fetch(`/${i}`)).blob());
    const ahead = new Map();
    for (let i = 0; i < 40 && i < times.length; i += 1) ahead.set(i, picture(i));
    const firstOne = await ahead.get(0);
    canvas.width = firstOne.width - (firstOne.width % 2);
    canvas.height = firstOne.height - (firstOne.height % 2);
    const draw = canvas.getContext('2d');
    draw.drawImage(firstOne, 0, 0);
    const type = ['video/mp4;codecs=avc1.64002A', 'video/mp4', 'video/webm;codecs=vp9'].find((each) => MediaRecorder.isTypeSupported(each));
    const recorder = new MediaRecorder(canvas.captureStream(30), { mimeType: type, videoBitsPerSecond: 5000000 });
    const parts = [];
    recorder.ondataavailable = (event) => parts.push(event.data);
    const over = new Promise((done) => {
      recorder.onstop = done;
    });
    recorder.start(1000);
    const from = performance.now();
    for (let i = 0; i < times.length; i += 1) {
      if (i + 40 < times.length) ahead.set(i + 40, picture(i + 40));
      const shot = await ahead.get(i);
      ahead.delete(i);
      const wait = times[i] * 1000 - (performance.now() - from);
      if (wait > 2) await new Promise((done) => setTimeout(done, wait));
      draw.drawImage(shot, 0, 0);
      shot.close();
    }
    await new Promise((done) => setTimeout(done, 400));
    recorder.stop();
    await over;
    const bytes = new Uint8Array(await new Blob(parts).arrayBuffer());
    let words = '';
    for (let i = 0; i < bytes.length; i += 32768) words += String.fromCharCode(...bytes.subarray(i, i + 32768));
    return { type, data: btoa(words) };
  }, frames.map((frame) => frame.at - frames[0].at));
  await maker.close();
  const seconds = frames[frames.length - 1].at - frames[0].at;
  const name = join(OUT, `${which}-${theme === 'default' ? 'light' : theme}.${made.type.includes('mp4') ? 'mp4' : 'webm'}`);
  writeFileSync(name, Buffer.from(made.data, 'base64'));
  ok(`${which} ${theme}: film`, seconds < 30 && frames.length > 150, `${seconds.toFixed(1)} s, ${frames.length} pictures, ${(made.data.length * 0.75 / 1e6).toFixed(1)} MB, ${name}`);
}

(async () => {
  const browser = await chromium.launch({ executablePath: findChrome(), headless: true, args: ['--mute-audio', ...(args.includes('--gpu') ? [] : ['--use-angle=swiftshader'])] });
  const run = { look, feel, play, film }[PART];
  const jobs = THEMES.flatMap((theme) => ONLY.map((which) => [which, theme]));
  const one = ([which, theme]) => run(browser, which, theme).catch((error) => ok(`${which} ${theme}: ran to its end`, false, error.message.slice(0, 400)));
  // What is timed goes alone; what is only looked at goes three at a time.
  const lanes = PART === 'look' ? 3 : 1;
  await Promise.all(Array.from({ length: lanes }, async () => {
    for (let job = jobs.shift(); job !== undefined; job = jobs.shift()) await one(job);
  }));
  await browser.close();
  console.log(bad === 0 ? 'ALL GOOD' : `${bad} FAILED`);
  process.exit(bad === 0 ? 0 : 1);
})();
