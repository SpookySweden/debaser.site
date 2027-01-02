/* eslint-disable @typescript-eslint/no-require-imports */
/*
 * Sketch A of a room on the phone (app/components/phone/rooms/try/, to be opened until about 9 January 2027; B became the room: drive-phone-seat.cjs), driven as a phone against a LOCAL mock dev server only:
 *   node Temp/run-mock-drive.cjs scripts/drive-room-try.cjs --part <look|use|sizes|speed|film> [--theme dark|default] [--film real]
 *   look    pictures of every evening, upright, on its side, with the keyboard, with each sheet
 *   use     play, hold, say, next, leave, the phone's back; the player is never made again, and nothing ever lies on the picture
 *   sizes   360, 390, 412, 430 upright and 640 to 932 on its side: nothing sideways, 44 px to touch, words 16 px and more
 *   speed   the processor slowed four times, the film going: late pictures while one reads, opens a sheet, is talked to by six, and turns (judge it on the gaming PC only)
 *   film    under half a minute of one thumb in each: watch, read, back, leave a comment at a moment (with `--film real`, on the gaming PC)
 * The film is a stand-in that moves (GitHub's computers can't play YouTube); `--film real` leaves YouTube alone, for a picture at home.
 */
const { phone, until, sleep, ok, look, sheetOf, sideways, results, errors, SHOTS, THEME, PART, args, findChrome, chromium } = require('./drive-disc.cjs');
const { standIn, keyboard, onPicture, read, filmFrom } = require('./phone-room-kit.cjs');

const WHICH = args.includes('--which') ? [args[args.indexOf('--which') + 1]] : ['a'];
const REAL = args.includes('--film') && args[args.indexOf('--film') + 1] === 'real';
const EVENINGS = ['two', 'alone', 'six', 'nothing', 'song', 'guest'];

const SIDE = { width: 844, height: 390 };
const room = (which, evening) => `/m/disc/room?try=${which}&with=${evening}`;
async function ready(browser, which, evening, size = {}) {
  // (At double sharpness a headless Chrome draws a foreign player at a quarter of its place: with the real film, single.)
  const all = await phone(browser, { ...(REAL ? { dpr: 1 } : {}), ...size });
  if (!REAL) {
    await standIn(all.context);
  }
  await all.context.addInitScript(() => {
    if (window.location.protocol === 'http:') window.localStorage.setItem('debaser.disc.returned.v1', '1');
  });
  await all.go(room(which, evening));
  await all.page.waitForSelector(`[data-room-try="${which}"]`);
  await sleep(1500);
  return all;
}
const made = (page) => page.evaluate(() => window.__made ?? 0);
const playing = (page) => page.evaluate(() => document.querySelector('[data-room-try]').hasAttribute('data-rt-playing'));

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
