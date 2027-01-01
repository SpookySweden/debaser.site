/* eslint-disable @typescript-eslint/no-require-imports */
/*
 * The two sketches of a room on the phone (app/components/phone/rooms/try/), driven as a phone against a LOCAL mock dev server only:
 *   node Temp/run-mock-drive.cjs scripts/drive-room-try.cjs --part <look|use|sizes|speed|film> [--which a|b] [--theme dark|default] [--film real]
 *   look    pictures of every evening, upright, on its side, with the keyboard, with each sheet
 *   use     play, hold, say, next, leave, the phone's back; the player is never made again, and nothing ever lies on the picture
 *   sizes   360, 390, 412, 430 upright and 640 to 932 on its side: nothing sideways, 44 px to touch, words 16 px and more
 *   speed   the processor slowed four times, the film going: late pictures while one reads, opens a sheet, is talked to by six, and turns (judge it on the gaming PC only)
 *   film    under half a minute of one thumb in each: watch, read, back, leave a comment at a moment (with `--film real`, on the gaming PC)
 * The film is a stand-in that moves (GitHub's computers can't play YouTube); `--film real` leaves YouTube alone, for a picture at home.
 */
const { writeFileSync } = require('node:fs');
const { join } = require('node:path');
const { phone, until, sleep, ok, look, sheetOf, sideways, results, errors, SHOTS, THEME, PART, args, findChrome, chromium } = require('./drive-disc.cjs');

const WHICH = args.includes('--which') ? [args[args.indexOf('--which') + 1]] : ['a', 'b'];
const REAL = args.includes('--film') && args[args.indexOf('--film') + 1] === 'real';
const EVENINGS = ['two', 'alone', 'six', 'nothing', 'song', 'guest'];

/** YouTube's player as the site asks for it, with a film of our own: plain fields that move. */
const STAND_IN = `(() => {
  const film = '<style>html,body{margin:0;height:100%;overflow:hidden;background:#123}i{position:absolute;inset:0;background:linear-gradient(90deg,#234 50%,#465 50%);background-size:120px 100%;animation:m 2s linear infinite}b{position:absolute;left:40%;top:30%;width:20%;height:40%;background:#db8;animation:n 3s ease-in-out infinite alternate}@keyframes m{to{background-position:120px 0}}@keyframes n{to{transform:translateX(120%)}}body.held *{animation-play-state:paused}</style><i></i><b></b>';
  class Player {
    constructor(mount, options) {
      window.__made = (window.__made ?? 0) + 1;
      this.options = options; this.at = 0; this.since = 0; this.state = -1; this.quiet = false; this.loud = 100;
      this.frame = document.createElement('iframe');
      this.frame.srcdoc = film; this.frame.width = options.width; this.frame.height = options.height; this.frame.style.border = '0';
      mount.replaceWith(this.frame);
      this.frame.addEventListener('load', () => this.held(this.state !== 1));
      setTimeout(() => { options.events.onReady?.({ target: this }); if (options.playerVars.autoplay) this.playVideo(); }, 60);
    }
    held(yes) { this.frame.contentDocument?.body?.classList.toggle('held', yes); }
    say(state) { this.state = state; this.held(state !== 1); this.options.events.onStateChange?.({ data: state, target: this }); }
    playVideo() { this.since = performance.now(); this.say(1); }
    pauseVideo() { this.at = this.getCurrentTime(); this.say(2); }
    stopVideo() { this.pauseVideo(); }
    getCurrentTime() { return this.state === 1 ? this.at + (performance.now() - this.since) / 1000 : this.at; }
    seekTo(to) { this.at = to; this.since = performance.now(); }
    getDuration() { return 888; } getPlayerState() { return this.state; } getIframe() { return this.frame; }
    mute() { this.quiet = true; } unMute() { this.quiet = false; } isMuted() { return this.quiet; }
    setVolume(to) { this.loud = to; } getVolume() { return this.loud; }
    setPlaybackRate() {} getPlaybackRate() { return 1; } getVideoData() { return { isLive: false }; } setSize() {}
    getOption() { return undefined; } setOption() {} loadModule() {} unloadModule() {} getAvailableQualityLevels() { return []; } getPlaybackQuality() { return 'auto'; } getVideoLoadedFraction() { return 1; }
    destroy() { this.frame.remove(); }
  }
  window.YT = { Player, PlayerState: { UNSTARTED: -1, ENDED: 0, PLAYING: 1, PAUSED: 2, BUFFERING: 3, CUED: 5 }, ready: (then) => then() };
  window.onYouTubeIframeAPIReady?.();
})();`;

const SIDE = { width: 844, height: 390 };
const room = (which, evening) => `/m/disc/room?try=${which}&with=${evening}`;
async function ready(browser, which, evening, size = {}) {
  // (At double sharpness a headless Chrome draws a foreign player at a quarter of its place: with the real film, single.)
  const all = await phone(browser, { ...(REAL ? { dpr: 1 } : {}), ...size });
  if (!REAL) {
    await all.context.route('**/*youtube*/**', (route) => (/iframe_api/.test(route.request().url()) ? route.fulfill({ status: 200, contentType: 'text/javascript', body: STAND_IN }) : route.abort()));
  }
  await all.context.addInitScript(() => {
    if (window.location.protocol === 'http:') window.localStorage.setItem('debaser.disc.returned.v1', '1');
  });
  await all.go(room(which, evening));
  await all.page.waitForSelector(`[data-room-try="${which}"]`);
  await sleep(1500);
  return all;
}
/** The keyboard, as far as a browser without one can show it: the screen is that much lower while a field is written in. */
const keyboard = async (page, size, up) => { await page.setViewportSize({ width: size.width, height: up ? size.height - 300 : size.height }); await sleep(500); };
/** Whatever an eye would see lying on the picture: at nine spots of it, what is on top there. */
const onPicture = (page) => page.evaluate(() => {
  const box = document.querySelector('[data-rt-picture]');
  const r = box.getBoundingClientRect();
  const found = new Set();
  for (const x of [0.06, 0.5, 0.94]) for (const y of [0.06, 0.5, 0.94]) {
    const top = document.elementFromPoint(r.left + r.width * x, r.top + r.height * y);
    if (top === null || !box.contains(top)) found.add(top === null ? 'off the screen' : `${top.tagName} ${top.className}`);
  }
  return { on: [...found].join(', '), w: Math.round(r.width), h: Math.round(r.height), top: Math.round(r.top) };
});
const read = async (page, to) => { await page.evaluate((top) => document.querySelector('.disc-page[data-up]').scrollTo({ top, behavior: 'instant' }), to); await sleep(350); };
const made = (page) => page.evaluate(() => window.__made ?? 0);
const playing = (page) => page.evaluate(() => document.querySelector('[data-room-try]').hasAttribute('data-rt-playing'));

/** The pictures a page sent, as one film (as drive-disc.cjs makes its own). */
async function filmFrom(browser, frames, name) {
  const maker = await browser.newPage();
  await maker.route('http://film.test/**', (route) => {
    const name = route.request().url().split('/').pop();
    if (name === 'page') return route.fulfill({ status: 200, contentType: 'text/html', body: '<canvas></canvas>' });
    return route.fulfill({ status: 200, contentType: 'image/jpeg', body: Buffer.from(frames[Number(name)].data, 'base64') });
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
    const recorder = new MediaRecorder(canvas.captureStream(30), { mimeType: type, videoBitsPerSecond: 3600000 });
    const parts = [];
    recorder.ondataavailable = (event) => parts.push(event.data);
    const over = new Promise((done) => { recorder.onstop = done; });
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
    let text = '';
    for (let i = 0; i < bytes.length; i += 32768) text += String.fromCharCode(...bytes.subarray(i, i + 32768));
    return { type, data: btoa(text) };
  }, frames.map((frame) => frame.at - frames[0].at));
  const file = join(SHOTS, `${name}-${THEME}.${made.type.includes('mp4') ? 'mp4' : 'webm'}`);
  writeFileSync(file, Buffer.from(made.data, 'base64'));
  await maker.close();
  ok(`a film: ${name}`, frames.length > 60 && made.data.length > 50000, `${file}, ${Math.round(frames.at(-1).at - frames[0].at)} s, ${Math.round((made.data.length * 0.75) / 1e5) / 10} MB`);
}

const PARTS = {
  async look(browser) {
    for (const which of WHICH) {
      for (const evening of EVENINGS) {
        const { context, page } = await ready(browser, which, evening);
        if (!['nothing', 'song'].includes(evening)) await page.locator('[data-rt-picture]').tap();
        await sleep(REAL ? 9000 : 600);
        if (!['nothing', 'song'].includes(evening)) ok(`${which}-${evening}: it plays`, await playing(page));
        await look(page, `${which}-${evening}`);
        if (evening === 'two') {
          if (which === 'a') {
            await page.evaluate(() => document.querySelector('.disc-page[data-up]').scrollTo({ top: 620, behavior: 'instant' }));
            await sleep(400);
            await look(page, 'a-two-further-down');
            await page.evaluate(() => document.querySelector('.disc-page[data-up]').scrollTo({ top: 0, behavior: 'instant' }));
          }
          await page.locator('[data-rt-more]').tap();
          await sleep(500);
          await look(page, `${which}-two-more`);
          await page.goBack();
          await sleep(400);
          if (which === 'b') {
            await page.locator('[data-rt-then]').tap();
            await sleep(500);
            await look(page, 'b-two-next');
            await page.goBack();
            await sleep(400);
          }
          await page.locator('[data-rt-say]').tap();
          await keyboard(page, { width: 390, height: 844 }, true);
          await page.fill('[data-rt-field]', 'Look at the snow');
          await sleep(200);
          await look(page, `${which}-two-writing`);
          await page.locator('[data-rt-pin]').tap();
          await sleep(300);
          await keyboard(page, { width: 390, height: 844 }, false);
          await look(page, `${which}-two-pinned`);
        }
        if (evening === 'six' && which === 'b') {
          await read(page, 500);
          await look(page, 'b-six-reading');
          await page.setViewportSize(SIDE);
          await sleep(900);
          await read(page, 330);
          await look(page, 'b-six-side-reading');
          await read(page, 0);
          await page.setViewportSize({ width: 390, height: 844 });
          await sleep(600);
        }
        if (['two', 'six', 'nothing'].includes(evening)) {
          await page.setViewportSize(SIDE);
          await sleep(900);
          await look(page, `${which}-${evening}-side`);
          if (evening === 'two') {
            const more = page.locator('[data-rt-more]');
            if ((await more.count()) > 0) { await more.tap(); await sleep(500); await look(page, `${which}-two-side-more`); }
          }
        }
        await context.close();
      }
    }
  },

  async use(browser) {
    for (const which of WHICH) {
      const { context, page, swipe } = await ready(browser, which, 'two');
      await page.locator('.rt-time [data-rt-play]').tap();
      ok(`${which}: one touch plays`, (await until(() => playing(page), 4000)) === true);
      await page.locator('.rt-time [data-rt-play]').tap();
      ok(`${which}: held, it says for whom`, (await until(async () => /HELD FOR EVERYBODY/.test(await page.locator('.rt-at').innerText()), 4000)) === true);
      await page.locator('.rt-time [data-rt-play]').tap();
      await until(() => playing(page), 4000);
      const clear = async (when) => { const there = await onPicture(page); ok(`${which}: nothing lies on the picture, ${when}`, there.on === '', `${there.w}x${there.h} at ${there.top} ${there.on}`); return there; };
      const still = await clear('as one comes in');
      if (which === 'a') {
        await page.evaluate(() => document.querySelector('.disc-page[data-up]').scrollTo({ top: 700, behavior: 'instant' }));
        await sleep(300);
        const down = await clear('far down the page');
        ok('a: the picture stands still while one reads', down.top === still.top, `${still.top} then ${down.top}`);
        await page.evaluate(() => document.querySelector('.disc-page[data-up]').scrollTo({ top: 0, behavior: 'instant' }));
      }
      await page.locator('[data-rt-more]').tap();
      await page.waitForSelector('[data-rt-sheet]');
      await sleep(400);
      const under = await clear('with MORE open');
      ok(`${which}: the picture stands still as MORE opens`, under.top === still.top && under.h === still.h);
      await page.goBack();
      ok(`${which}: the phone's back shuts MORE and stays in the room`, (await until(async () => (await page.locator('[data-rt-sheet]').count()) === 0, 3000)) === true && /\/m\/disc\/room/.test(page.url()), page.url());
      await page.locator('[data-rt-more]').tap();
      await page.waitForSelector('[data-rt-sheet]');
      await sleep(400);
      const header = await page.evaluate(() => { const r = document.querySelector('[data-rt-shut]').getBoundingClientRect(); const top = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return top?.textContent ?? 'nothing'; });
      ok(`${which}: CLOSE is on top where it stands`, header === 'CLOSE', header);
      await page.locator('[data-rt-shut]').tap();
      ok(`${which}: and a touch on it shuts MORE`, (await until(async () => (await page.locator('[data-rt-sheet]').count()) === 0, 3000)) === true && (await page.evaluate(() => document.fullscreenElement === null)));
      await page.locator('[data-rt-say]').tap();
      ok(`${which}: one touch and one can write`, (await until(() => page.evaluate(() => document.activeElement?.hasAttribute('data-rt-field')), 3000)) === true);
      await keyboard(page, { width: 390, height: 844 }, true);
      await clear('with the keyboard up');
      const line = await page.evaluate(() => { const r = document.querySelector('.rt-writer').getBoundingClientRect(); return [Math.round(r.bottom), window.innerHeight]; });
      ok(`${which}: the line one writes on stands on the keyboard`, Math.abs(line[0] - line[1]) < 2, line.join(' of '));
      await page.fill('[data-rt-field]', 'Is that her dragon?');
      await page.locator('[data-rt-send]').tap();
      await keyboard(page, { width: 390, height: 844 }, false);
      const newest = '.rt-page > .rt-said li:first-child';
      // (TESS says her one line nine seconds in: if that is just now, hers is the newer and stands above.)
      const top = () => page.evaluate(() => [...document.querySelectorAll('.rt-page > .rt-said > li')].slice(0, 2).map((each) => each.innerText));
      const mineFirst = (lines) => /YOU at 21:03[\s\S]*Is that her dragon\?/.test(/^(EARLIER\s*)?TESS at 21:04/.test(lines[0]) ? lines[1] : lines[0]);
      ok(`${which}: what one said stands first, right under the picture`, (await until(async () => mineFirst(await top()), 3000)) === true, (await top()).join(' / '));
      // A remark: the same words, left at the moment one began to write them.
      await page.locator('[data-rt-say]').tap();
      ok(`${which}: nothing stands beside the field while nothing is written`, (await page.locator('[data-rt-pin], [data-rt-send]').count()) === 0);
      await page.fill('[data-rt-field]', 'L');
      const pin = await page.locator('[data-rt-pin]').innerText();
      await sleep(2500);
      await page.fill('[data-rt-field]', 'Look at the snow');
      ok(`${which}: the moment is the one at which one began, and the film goes on`, /^COMMENT AT \d+:\d\d$/.test(pin) && (await page.locator('[data-rt-pin]').innerText()) === pin && (await playing(page)), pin);
      const row = await page.evaluate(() => ['[data-rt-back]', '[data-rt-pin]', '[data-rt-send]'].map((each) => Math.round(document.querySelector(each).getBoundingClientRect().top + document.querySelector(each).offsetHeight / 2)));
      ok(`${which}: BACK, the moment and SEND stand in one row`, Math.max(...row) - Math.min(...row) < 3, row.join(' '));
      await page.locator('[data-rt-pin]').tap();
      const at = Number(/(\d+):(\d\d)/.exec(pin)[1]) * 60 + Number(/(\d+):(\d\d)/.exec(pin)[2]);
      ok(`${which}: the remark stands in the talk with its moment in front`, (await until(async () => (await page.locator(newest).getAttribute('data-rt-remark')) === String(at), 3000)) === true, await page.locator(newest).innerText());
      ok(`${which}: what somebody left here another evening comes again at its moment`, (await until(async () => (await page.locator('[data-rt-remark="12"]').count()) === 1, 15000)) === true);
      await sleep(800);
      await page.locator(`[data-rt-remark="${at}"] [data-rt-moment]`).tap();
      const now = () => page.evaluate(() => Number(document.querySelector('.rt-at input').value));
      ok(`${which}: touching a moment goes there`, (await until(async () => Math.abs((await now()) - at) < 4, 3000)) === true, `${at}, now ${await now()}`);
      if (which === 'b') {
        await read(page, 0);
        const large = await onPicture(page);
        const steps = [];
        for (const top of [60, 120, 180, 206, 900]) { await read(page, top); const there = await onPicture(page); steps.push(`${there.w}x${there.h}`); if (there.on !== '') ok(`b: nothing lies on the picture ${top} px down`, false, there.on); }
        const less = await onPicture(page);
        const rests = [];
        for (const way of [50, 90, 130, 170]) { await read(page, 0); await swipe([250, 640], [250, 640 - way], 200); await sleep(1100); rests.push((await onPicture(page)).h); }
        ok('b: let go of anywhere on the way, it comes to rest large or small', rests.every((high) => Math.abs(high - large.h) < 3 || Math.abs(high - large.h / 2) < 3), `${rests.join(' ')} of ${large.h}`);
        await read(page, 900);
        ok('b: reading, the picture gives way, half as large, at the top and in sight', Math.abs(less.h - large.h / 2) < 2 && less.top > 50 && less.top < 64, `${large.w}x${large.h}, then ${steps.join(', ')} at ${less.top}`);
        await page.locator('[data-rt-picture]').tap();
        ok('b: a touch on the small picture makes it large again, and the film goes on', (await until(async () => (await onPicture(page)).h === large.h, 3000)) === true && (await playing(page)));
      }
      // Said while one was reading further down: one sees it.
      await read(page, 420);
      await page.locator('[data-rt-say]').tap();
      await page.fill('[data-rt-field]', 'From further down');
      await page.locator('[data-rt-send]').tap();
      await sleep(1200);
      const mine = await page.evaluate(() => { const r = document.querySelector('.rt-page > .rt-said > li').getBoundingClientRect(); const over = document.elementFromPoint(r.left + 30, r.top + r.height / 2); return { words: over?.closest('li')?.innerText ?? String(over?.className), top: Math.round(r.top) }; });
      ok(`${which}: what one says from further down is in sight at once`, /From further down/.test(mine.words), `${mine.words} at ${mine.top}`);
      if (which === 'b') await read(page, 420);
      const before = await made(page);
      await page.setViewportSize(SIDE);
      await sleep(700);
      const turned = await clear('on its side');
      ok(`${which}: on its side the picture is larger than upright`, turned.h > still.h, `${still.w}x${still.h} then ${turned.w}x${turned.h}`);
      const full = page.locator('[data-rt-full]:visible');
      ok(`${which}: FULL is there on its side, once`, (await full.count()) === 1);
      await full.first().tap();
      const filled = (await until(() => page.evaluate(() => document.fullscreenElement?.hasAttribute('data-rt-picture') === true), 3000)) === true;
      await page.evaluate(() => document.exitFullscreen().catch(() => undefined));
      await until(() => page.evaluate(() => document.fullscreenElement === null), 3000);
      await sleep(500);
      ok(`${which}: and a touch on it fills the screen with the picture`, filled);
      ok(`${which}: nothing sideways on its side`, (await sideways(page)) <= 1);
      if (which === 'b') {
        await read(page, 330);
        const beside = await clear('on its side, reading');
        const words = await page.evaluate(() => Math.round(document.querySelector('.rt-page .rt-said').getBoundingClientRect().left));
        ok('b: on its side the talk stands beside the picture', words >= beside.w && beside.w > 250, `the picture ${beside.w}x${beside.h}, the words from ${words}`);
        await read(page, 0);
      }
      await page.setViewportSize({ width: 390, height: 844 });
      await sleep(700);
      ok(`${which}: turning, writing and sheets never made the player again, and it plays on`, (await made(page)) === before && before === 1 && (await playing(page)), `${before} then ${await made(page)}`);
      if (which === 'b') await page.locator('[data-rt-then]').tap();
      await page.locator('[data-rt-next]').first().tap();
      ok(`${which}: what comes next plays at a touch in one's own room`, (await until(async () => /Tears of Steel/.test(await page.locator('[data-room-try] .rt-title').first().innerText()) && (await playing(page)), 6000)) === true);
      await context.close();

      const guest = await ready(browser, which, 'guest');
      ok(`${which}: in somebody else's room it says whose, and holding the film is not offered`, /TESS’S ROOM/.test(await guest.page.locator('[data-rt-people]').innerText()) && (await guest.page.locator('[data-rt-play]').count()) === 0 && (await guest.page.locator('[data-rt-mute]').count()) > 0, await guest.page.locator('[data-rt-people]').innerText());
      await guest.page.locator('[data-rt-say]').tap();
      await guest.page.fill('[data-rt-field]', 'Hello');
      await guest.page.locator('[data-rt-send]').tap();
      ok(`${which}: somebody without a name is asked for one, the words kept`, /CALL YOU/.test(await guest.page.locator('.rt-writer').innerText()) && (await guest.page.inputValue('[data-rt-field]')) === 'Hello');
      await guest.page.locator('[data-rt-leave]').tap();
      ok(`${which}: LEAVE is in sight and leaves`, (await until(async () => /\/m\/disc\/stream/.test(guest.page.url()), 5000)) === true, guest.page.url());
      await guest.context.close();
    }
  },

  async film(browser) {
    for (const which of WHICH) {
      const { context, page, cdp, touch, swipe } = await ready(browser, which, 'two', { dpr: 1 });
      await page.evaluate(() => {
        const dot = document.createElement('div');
        dot.style.cssText = 'position:fixed;left:0;top:0;width:46px;height:46px;margin:-23px;border-radius:50%;background:rgba(255,255,255,.55);border:3px solid #000;z-index:9999;pointer-events:none;opacity:0';
        document.body.appendChild(dot);
        const put = (event) => { dot.style.opacity = '1'; dot.style.transform = `translate(${event.touches[0].clientX}px,${event.touches[0].clientY}px)`; };
        for (const each of ['touchstart', 'touchmove']) addEventListener(each, put, { capture: true, passive: true });
        for (const end of ['touchend', 'touchcancel']) addEventListener(end, () => setTimeout(() => { dot.style.opacity = '0'; }, 160), true);
      });
      const press = async (what) => { const box = await page.locator(what).first().boundingBox(); await touch('touchStart', box.x + box.width / 2, box.y + box.height / 2); await sleep(110); await touch('touchEnd'); };
      const frames = [];
      cdp.on('Page.screencastFrame', (shot) => { frames.push({ at: shot.metadata.timestamp, data: shot.data }); cdp.send('Page.screencastFrameAck', { sessionId: shot.sessionId }).catch(() => {}); });
      await press('[data-rt-picture]');
      await until(() => playing(page), 12000);
      if (REAL) await sleep(5000);
      await cdp.send('Page.startScreencast', { format: 'jpeg', quality: 85, maxWidth: 585, maxHeight: 1266, everyNthFrame: 1 });
      await sleep(3000);
      await swipe([250, 690], [250, 330], 320);
      await sleep(2200);
      await swipe([250, 690], [250, 420], 320);
      await sleep(1800);
      if (which === 'b') await press('[data-rt-picture]');
      else for (let i = 0; i < 2; i += 1) { await swipe([250, 440], [250, 720], 260); await sleep(350); }
      await sleep(1700);
      await press('[data-rt-say]');
      await sleep(900);
      await page.locator('[data-rt-field]').pressSequentially('Look at the snow', { delay: 110 });
      await sleep(1300);
      await press('[data-rt-pin]');
      await sleep(2600);
      await press('[data-rt-more]');
      await sleep(1700);
      await press('[data-rt-shut]');
      await sleep(1800);
      await cdp.send('Page.stopScreencast');
      await context.close();
      await filmFrom(browser, frames, `room-${which}`);
    }
  },

  async speed(browser) {
    for (const which of WHICH) {
      const { context, page, cdp, swipe } = await ready(browser, which, 'six');
      await page.locator('.rt-time [data-rt-play]').tap();
      await until(() => playing(page), 4000);
      await sleep(1500);
      await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
      await page.evaluate(() => {
        window.__gaps = [];
        let last = 0;
        const step = (at) => { if (last !== 0) window.__gaps.push(at - last); last = at; requestAnimationFrame(step); };
        requestAnimationFrame(step);
      });
      const during = async (name, act) => {
        await sleep(600);
        const from = await page.evaluate(() => window.__gaps.length);
        await act();
        const gaps = await page.evaluate((start) => window.__gaps.slice(start), from);
        const late = gaps.filter((gap) => gap > 25).length;
        const longest = Math.max(0, ...gaps);
        ok(`${which}, slowed four times, ${name}`, late / Math.max(1, gaps.length) < 0.1 && longest < 120, `${late} of ${gaps.length} pictures late, the longest wait ${Math.round(longest)} ms`);
      };
      await during('sitting while six talk', () => sleep(6000));
      await during('reading down and up', async () => { for (let i = 0; i < 4; i += 1) { await swipe([200, 740], [200, 420], 160); await sleep(350); } for (let i = 0; i < 4; i += 1) { await swipe([200, 420], [200, 740], 160); await sleep(350); } });
      await during('opening MORE and back', async () => { for (let i = 0; i < 3; i += 1) { await page.locator('[data-rt-more]').tap(); await sleep(450); await page.goBack(); await sleep(450); } });
      await cdp.send('Emulation.setCPUThrottlingRate', { rate: 1 });
      await context.close();
    }
  },

  async sizes(browser) {
    for (const which of WHICH) {
      for (const [width, height] of [[360, 640], [390, 844], [412, 915], [430, 932], [640, 360], [844, 390], [932, 430]]) {
        const { context, page } = await ready(browser, which, 'six', { width, height });
        const found = await page.evaluate(() => {
          const box = document.querySelector('[data-room-try]');
          const seen = (each) => each.offsetParent !== null && getComputedStyle(each).visibility !== 'hidden';
          const keys = [...box.querySelectorAll('button')].filter(seen);
          const words = [...box.querySelectorAll('p, span, strong, small, em, h2, h3, button, input')].filter((each) => seen(each) && !each.classList.contains('sr-only') && each.textContent.trim() !== '');
          const row = box.querySelector('.rt-at > span:last-child');
          const bar = box.querySelector('.rt-at');
          if (row !== null && seen(row) && (row.offsetHeight > 26 || row.scrollWidth > bar.clientWidth + 1)) words.push(row);
          const here = box.querySelector('[data-rt-people]');
          if (here !== null && seen(here) && here.scrollWidth > here.clientWidth + 1) keys.push(here);
          const foot = box.querySelector('.disc-foot').getBoundingClientRect();
          return { small: keys.filter((each) => each === here && here.scrollWidth > here.clientWidth + 1 || each.offsetHeight < 44 || each.offsetWidth < 44).map((each) => `${each.className} ${each.offsetWidth}x${each.offsetHeight}`), words: words.filter((each) => parseFloat(getComputedStyle(each).fontSize) < 16 || each === row && (row.offsetHeight > 26 || row.scrollWidth > bar.clientWidth + 1)).map((each) => `${each.className} ${getComputedStyle(each).fontSize}`), foot: Math.round(window.innerHeight - foot.bottom) };
        });
        const wide = await sideways(page);
        const there = await onPicture(page);
        ok(`${which} ${width}x${height}: nothing sideways, 44 px to touch, words 16 px, the foot line at the foot, the picture free`, wide <= 1 && found.small.length === 0 && found.words.length === 0 && Math.abs(found.foot) < 2 && there.on === '', `${wide} ${[...new Set([...found.small, ...found.words])].slice(0, 4).join('; ')} foot ${found.foot} picture ${there.w}x${there.h} ${there.on}`);
        if (width === 360 || width === 640) await look(page, `${which}-${width}`);
        await context.close();
      }
    }
  },
};

(async () => {
  if (PARTS[PART] === undefined) {
    console.error(`drive-room-try: no part ${PART}`);
    process.exit(2);
  }
  const browser = await chromium.launch({ executablePath: findChrome(), headless: true, args: ['--mute-audio', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required'] });
  try {
    await PARTS[PART](browser);
  } catch (error) {
    ok('the run came to its end', false, String(error.stack ?? error.message).split('\n').slice(0, 4).join(' '));
  }
  ok('no page errors', errors.length === 0, `${errors.length}`);
  await sheetOf(browser).catch((error) => console.log(`no sheet: ${error.message}`));
  await browser.close();
  console.log(`${results.filter(Boolean).length} of ${results.length}`);
  process.exit(results.every(Boolean) ? 0 : 1);
})();
