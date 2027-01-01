/* eslint-disable @typescript-eslint/no-require-imports */
/*
 * The two sketches of FORUM on the phone (app/components/phone/forum/try/), driven as a phone against a LOCAL mock dev server only:
 *   node Temp/run-mock-drive.cjs scripts/drive-forum-try.cjs --part <a|b|film-a|film-b|sizes> [--theme dark|default]
 *   a, b    stills of each, and that one can read, answer, post with a picture, go on, and come back with a half-written answer kept
 *   film-*  one thumb: look in, read, answer, go on; under 30 s
 *   sizes   both at 360, 390, 412, 430: nothing sideways, 44 px to touch, words 18 px and more
 */
const { writeFileSync } = require('node:fs');
const { join } = require('node:path');
const { phone, until, sleep, ok, look, sheetOf, sideways, results, errors, SHOTS, PART, THEME, findChrome, chromium } = require('./drive-disc.cjs');

const HEIGHT = 844;
const PICTURE = join(__dirname, '..', 'assets', 'concepts', 'concept-sheet-01.png');
const field = (id) => `[data-ft-field="${id}"]`;
const inSight = (page, id) => page.evaluate((each) => { const r = document.getElementById(`ft-${each}`)?.getBoundingClientRect(); return r !== undefined && r.left > -40 && r.left < 40 && r.top < innerHeight * 0.6 && r.bottom > 120; }, id);

async function ready(browser, which, size = {}) {
  const all = await phone(browser, size);
  await all.context.addInitScript(() => window.localStorage.setItem('debaser.disc.returned.v1', '1'));
  await all.go(`/m/disc/forum?try=${which}`);
  await all.page.waitForSelector(`[data-forum-try="${which}"]`);
  await sleep(1200);
  ok(`${which} says that it is a try`, /MADE-UP PEOPLE/.test(await all.page.locator('[data-forum-try]').textContent()));
  return all;
}

async function newPost(page) {
  await page.locator('.ft-say').first().tap();
  await page.fill(field('new'), 'Found at the market\nTwo coins, and it still smells of paint.');
  await page.locator('.ft-sheet input[type=file]').setInputFiles(PICTURE);
  await page.waitForSelector('.ft-sheet .ft-pictures img');
  await sleep(400);
  await look(page, '8-new-post');
  await page.locator('.ft-sheet .ft-send').tap();
  await sleep(1200);
  ok('a new post with a picture stands on the board and is shown', (await page.locator('#ft-yours-0 .ft-pictures img').count()) === 1 && (await inSight(page, 'yours-0')));
  ok('the head stays, the new post too', (await page.evaluate(() => Math.round(document.querySelector('.disc-head').getBoundingClientRect().top))) === 0);
  await look(page, '9-posted');
}

const PARTS = {
  async a(browser) {
    const { page, go } = await ready(browser, 'a');
    await look(page, '1-look-in');
    const place = (id) => page.evaluate((each) => document.getElementById(`ft-${each}`).scrollIntoView({ behavior: 'instant' }), id);
    for (const [i, id] of ['figure', 'walk', 'song', 'three', 'one'].entries()) { await place(id); await sleep(350); await look(page, `${i + 2}-${id}`); }
    await place('walk');
    await page.locator('#ft-walk .ft-earlier').tap();
    ok('forty answers unfold where they are', (await page.locator('#ft-walk .ft-said').count()) === 40);
    await page.fill(field('lights'), 'Half of an answ');
    await go('/m/disc/forum?try=a');
    await page.waitForSelector(field('lights'));
    ok('a half-written answer is kept over a reload', (await until(async () => (await page.inputValue(field('lights'))) === 'Half of an answ')) === true);
    await page.fill(field('lights'), 'I will stand there tonight.');
    await page.locator('#ft-lights .ft-send').tap();
    await sleep(400);
    ok('an answer stands at the end of its post', /stand there tonight/.test(await page.locator('#ft-lights .ft-said').last().textContent()));
    await look(page, '7-answered');
    await page.locator('#ft-lights .ft-said .ft-name').first().tap();
    await sleep(400);
    await look(page, '7b-a-name');
    await page.goBack();
    await sleep(400);
    ok("the phone's back shuts the sheet only", (await page.locator('.ft-sheet').count()) === 0 && /try=a/.test(page.url()));
    await page.evaluate(() => document.querySelector('.disc-page[data-up]').scrollTo({ top: 0, behavior: 'instant' }));
    await newPost(page);
  },

  async b(browser) {
    const { page, swipe, go } = await ready(browser, 'b');
    await look(page, '1-look-in');
    await page.locator('.ft-row').first().tap();
    await sleep(900);
    ok('a line on the cover opens its post', await inSight(page, 'lights'));
    await look(page, '2-lights');
    for (const [i, id] of ['figure', 'walk', 'song', 'three', 'one'].entries()) {
      await swipe([330, 500], [60, 490], 220);
      await sleep(900);
      ok(`a swipe goes on to ${id}`, await inSight(page, id));
      await look(page, `${i + 3}-${id}`);
    }
    await page.goBack();
    await sleep(900);
    ok("the phone's back leads to the cover", (await page.evaluate(() => document.querySelector('.ft-track').scrollLeft)) === 0 && /try=b/.test(page.url()), page.url());
    await page.locator('.ft-row').first().tap();
    await sleep(900);
    await page.fill(field('lights'), 'Half of an answ');
    await go('/m/disc/forum?try=b');
    await page.locator('.ft-row').first().tap();
    await sleep(900);
    ok('a half-written answer is kept over a reload', (await page.inputValue(field('lights'))) === 'Half of an answ');
    await page.fill(field('lights'), 'I will stand there tonight.');
    await page.locator('.ft-foot .ft-send').tap();
    await sleep(900);
    ok('an answer stands at the end of its post', /stand there tonight/.test(await page.locator('#ft-lights .ft-said').last().textContent()));
    ok('the head stays', (await page.evaluate(() => Math.round(document.querySelector('.disc-head').getBoundingClientRect().top))) === 0);
    await look(page, '7b-answered');
    await page.goBack();
    await sleep(900);
    await newPost(page);
  },

  async film(browser, which) {
    const { page, cdp, touch, swipe } = await ready(browser, which, { dpr: 1 });
    await page.evaluate(() => {
      const dot = document.createElement('div');
      dot.style.cssText = 'position:fixed;left:0;top:0;width:46px;height:46px;margin:-23px;border-radius:50%;background:rgba(255,255,255,.55);border:3px solid #000;z-index:9999;pointer-events:none;opacity:0';
      document.body.appendChild(dot);
      const put = (event) => { const at = event.touches[0]; dot.style.opacity = '1'; dot.style.transform = `translate(${at.clientX}px,${at.clientY}px)`; };
      for (const each of ['touchstart', 'touchmove']) addEventListener(each, put, { capture: true, passive: true });
      for (const each of ['touchend', 'touchcancel']) addEventListener(each, () => setTimeout(() => { dot.style.opacity = '0'; }, 120), true);
    });
    const frames = [];
    cdp.on('Page.screencastFrame', (shot) => {
      frames.push({ at: shot.metadata.timestamp, data: shot.data });
      cdp.send('Page.screencastFrameAck', { sessionId: shot.sessionId }).catch(() => {});
    });
    await cdp.send('Page.startScreencast', { format: 'jpeg', quality: 88, maxWidth: 585, maxHeight: 1266, everyNthFrame: 1 });
    const press = async (what) => { const box = await page.locator(what).first().boundingBox(); await touch('touchStart', box.x + Math.min(90, box.width / 2), box.y + box.height / 2); await sleep(70); await touch('touchEnd'); };
    const write = async (words) => { for (const each of words) { await page.keyboard.type(each); await sleep(38); } };
    const up = async (by = 330) => { await swipe([250, 660], [250, 660 - by], 420, 60); await sleep(800); };
    await sleep(1500);
    if (which === 'a') {
      await up();
      for (let i = 0; i < 4 && ((await page.locator(field('lights')).boundingBox()).y > 620); i += 1) await up();
      await press(field('lights'));
      await sleep(300);
      await write('I will stand there tonight.');
      await sleep(300);
      await press('#ft-lights .ft-send');
      await sleep(1100);
      for (let i = 0; i < 6; i += 1) await up(430);
    } else {
      await press('.ft-row');
      await sleep(1500);
      await up();
      await swipe([250, 420], [250, 500], 260, 60);
      await sleep(600);
      await press(`.ft-foot ${field('lights')}`);
      await sleep(300);
      await write('I will stand there tonight.');
      await sleep(300);
      await press('.ft-foot .ft-send');
      await sleep(1500);
      for (let i = 0; i < 4; i += 1) { await swipe([330, 560], [70, 548], 320); await sleep(1300); }
      await page.goBack();
      await sleep(1300);
    }
    await cdp.send('Page.stopScreencast');
    const made = await filmOf(browser, frames);
    const film = join(SHOTS, `forum-${which}-${THEME}.${made.type.includes('mp4') ? 'mp4' : 'webm'}`);
    writeFileSync(film, Buffer.from(made.data, 'base64'));
    const long = frames.at(-1).at - frames[0].at;
    ok('a film under 30 s', long < 30 && frames.length > 60 && made.data.length > 50000, `${long.toFixed(1)} s, ${frames.length} pictures, ${film}`);
  },
  'film-a': (browser) => PARTS.film(browser, 'a'),
  'film-b': (browser) => PARTS.film(browser, 'b'),

  async sizes(browser) {
    await Promise.all(['a', 'b'].flatMap((which) => [[360, 640], [390, HEIGHT], [412, 915], [430, 932]].map(async ([width, height]) => {
      const { context, page } = await ready(browser, which, { width, height });
      const wide = await sideways(page);
      const small = await page.evaluate(() => {
        const box = document.querySelector('[data-forum-try]');
        const keys = [...box.querySelectorAll('button, textarea')].filter((each) => each.offsetParent !== null);
        return [
          ...keys.filter((each) => each.offsetHeight < 44 || each.offsetWidth < 44).map((each) => `${each.className || each.tagName} ${each.offsetWidth}x${each.offsetHeight}`),
          ...[...box.querySelectorAll('.ft-words, .ft-title, textarea')].filter((each) => parseFloat(getComputedStyle(each).fontSize) < 18).map((each) => `small words ${getComputedStyle(each).fontSize}`),
          ...[...box.querySelectorAll('.ft-sleeve')].filter((each) => each.scrollWidth > each.clientWidth + 1).map((each) => `${each.id} ${each.scrollWidth} wide`),
        ];
      });
      ok(`${which} at ${width}x${height}: nothing sideways, 44 px to touch, words 18 px`, wide <= 1 && small.length === 0, `${wide} ${[...new Set(small)].slice(0, 5).join('; ')}`);
      if (width === 360) await look(page, `${which}-360`);
      await context.close();
    })));
  },
};

/** The browser itself makes the film: the pictures are drawn again at their own times and recorded. */
async function filmOf(browser, frames) {
  const maker = await browser.newPage();
  await maker.route('http://film.test/**', (route) => {
    const name = route.request().url().split('/').pop();
    if (name === 'page') return route.fulfill({ status: 200, contentType: 'text/html', body: '<canvas></canvas>' });
    return route.fulfill({ status: 200, contentType: 'image/jpeg', body: Buffer.from(frames[Number(name)].data, 'base64') });
  });
  await maker.goto('http://film.test/page');
  return maker.evaluate(async (times) => {
    const canvas = document.querySelector('canvas');
    const shots = await Promise.all(times.map(async (_, i) => createImageBitmap(await (await fetch(`/${i}`)).blob())));
    canvas.width = shots[0].width - (shots[0].width % 2);
    canvas.height = shots[0].height - (shots[0].height % 2);
    const draw = canvas.getContext('2d');
    draw.drawImage(shots[0], 0, 0);
    const type = ['video/mp4;codecs=avc1.64002A', 'video/mp4', 'video/webm;codecs=vp9'].find((each) => MediaRecorder.isTypeSupported(each));
    const recorder = new MediaRecorder(canvas.captureStream(30), { mimeType: type, videoBitsPerSecond: 3600000 });
    const parts = [];
    recorder.ondataavailable = (event) => parts.push(event.data);
    const over = new Promise((done) => { recorder.onstop = done; });
    recorder.start(1000);
    const from = performance.now();
    for (let i = 0; i < times.length; i += 1) {
      const wait = times[i] * 1000 - (performance.now() - from);
      if (wait > 2) await new Promise((done) => setTimeout(done, wait));
      draw.drawImage(shots[i], 0, 0);
    }
    await new Promise((done) => setTimeout(done, 400));
    recorder.stop();
    await over;
    const bytes = new Uint8Array(await new Blob(parts).arrayBuffer());
    let text = '';
    for (let i = 0; i < bytes.length; i += 32768) text += String.fromCharCode(...bytes.subarray(i, i + 32768));
    return { type, data: btoa(text) };
  }, frames.map((frame) => frame.at - frames[0].at));
}

(async () => {
  if (PARTS[PART] === undefined) {
    console.error(`drive-forum-try: no part ${PART}`);
    process.exit(2);
  }
  const browser = await chromium.launch({ executablePath: findChrome(), headless: true, args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", '--autoplay-policy=no-user-gesture-required'] });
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
