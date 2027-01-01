/* eslint-disable @typescript-eslint/no-require-imports */
/*
 * THE DOOR's two sketches (`?try=a|b`, app/components/door/**), driven as a stranger against a LOCAL mock dev server only. Each part
 * is its own run, so that they can go side by side:
 *   node Temp/run-mock-drive.cjs scripts/drive-door.cjs --try <a|b> --part <phone|desk|film|deskfilm|ways> [--theme dark|default]
 *
 *   phone     a stranger comes in on a phone and makes the page their own: every step looked at, 360 to 430 wide, the keyboard up
 *   desk      the same on a desktop
 *   film      the phone as a film, under 30 seconds   deskfilm  the desktop as a film
 *   ways      who meets the door and who does not: the list in app/lib/door/ways.ts, a site without `?try=`, Escape and back
 * Pictures and films: Temp/shots/door/. Everybody in them is made up.
 */
const { mkdirSync, writeFileSync } = require('node:fs');
const { join } = require('node:path');
const { phone, until, sleep, ok, sideways, results, errors, PART, THEME, args, findChrome, chromium } = require('./drive-disc.cjs');

const opt = (name, fallback) => (args.includes(name) ? args[args.indexOf(name) + 1] : fallback);
const TRY = opt('--try', 'a');
const BASE = opt('--base', 'http://localhost:3362').replace(/\/$/, '');
const SHOTS = join(__dirname, '..', 'Temp', 'shots', 'door');
mkdirSync(SHOTS, { recursive: true });
const PICTURE = join(__dirname, '..', 'assets', 'concepts', 'concept-sheet-01.png');
const SCHEME = THEME === 'dark' ? 'dark' : 'light';

let n = 0;
async function look(page, name) {
  n += 1;
  await page.screenshot({ path: join(SHOTS, `${TRY}-${PART}-${SCHEME}-${String(n).padStart(2, '0')}-${name}.png`) });
}
const standing = (page) => page.locator('.door').count().then((count) => count > 0);
const inside = (page) => until(async () => !(await standing(page)), 6000);
/** Everything one can press or write in, that is smaller than a thumb. */
const small = (page, where) =>
  page.evaluate((scope) => [...document.querySelectorAll(`${scope} :is(button, input:not(.sr-only), textarea, a, label.door-file)`)].filter((each) => each.checkVisibility() && each.getBoundingClientRect().height > 0 && each.getBoundingClientRect().height < 43.5).map((each) => `${each.className || each.tagName} ${Math.round(each.getBoundingClientRect().height)}`), where);

async function desk(browser) {
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  await context.addInitScript((theme) => {
    if (window.location.protocol !== 'http:' || window.localStorage.getItem('debaser.tour.v2') !== null) return;
    for (const [key, value] of Object.entries({ 'debaser.tour.v2': 'skipped', 'debaser.lost-account.never.v1': '1', 'debaser.site.theme.v3': theme })) window.localStorage.setItem(key, value);
  }, THEME);
  await context.addInitScript(() => document.addEventListener('DOMContentLoaded', () => {
    const style = document.createElement('style');
    style.textContent = 'nextjs-portal { display: none !important; }';
    document.head.appendChild(style);
  }));
  const page = await context.newPage();
  page.setDefaultTimeout(30000);
  page.on('pageerror', (error) => { errors.push(error.message); console.log(`PAGE ERROR  ${String(error.stack).split('\n').slice(0, 2).join(' ')}`); });
  return { page, cdp: await context.newCDPSession(page), go: (address) => page.goto(`${BASE}${address}`, { waitUntil: 'domcontentloaded' }) };
}
const door = (page) => page.waitForSelector('.door [data-door-name]', { timeout: 90000 });

/** The picture put in by hand; the sheet of sketch A is open for it. */
const givePicture = (page) => page.locator('[data-door-file]').first().setInputFiles(PICTURE);

const PARTS = {
  async phone(browser) {
    const { page, go } = await phone(browser, { signedIn: false });
    await go(`/m/disc?try=${TRY}`);
    await door(page);
    await sleep(1500);
    await look(page, 'door');
    ok('a stranger meets the door', await standing(page));
    ok('everything on it is a thumb high', (await small(page, '.door')).length === 0, (await small(page, '.door')).join(', '));
    for (const width of [360, 412, 430]) {
      await page.setViewportSize({ width, height: 800 });
      await sleep(300);
      ok(`nothing sideways at ${width}`, (await sideways(page)) <= 0);
      if (width === 360) await look(page, 'door-360');
    }
    // The keyboard takes its part of the screen.
    await page.setViewportSize({ width: 390, height: 500 });
    await page.fill('[data-door-name]', 'sol');
    await sleep(600);
    ok('a name somebody has is said, with the way for who it is', await page.locator('[data-door-thats-me]').isVisible());
    await look(page, 'keyboard-taken');
    await page.fill('[data-door-name]', 'mara');
    await sleep(500);
    const key = await page.locator('[data-door-go]').boundingBox();
    const field = await page.locator('[data-door-name]').boundingBox();
    ok('with the keyboard up both the name and the key are on the screen', key.y + key.height <= 500 && field.y >= 0 && field.y + field.height <= key.y, `name ${Math.round(field.y)}, key ${Math.round(key.y)} to ${Math.round(key.y + key.height)}`);
    await look(page, 'keyboard');
    await page.setViewportSize({ width: 390, height: 844 });
    await sleep(600);
    await look(page, 'named');
    await page.click('[data-door-go]');
    ok('one touch and they are in', await inside(page));
    await sleep(900);
    await look(page, 'in');
    await page.click('[data-door-me]');
    await page.waitForSelector('[data-door-person="me"]');
    await sleep(1600);
    await look(page, 'own');
    ok('everything on one’s own page is a thumb high', (await small(page, '.door-person[data-own]')).length === 0, (await small(page, '.door-person[data-own]')).join(', '));
    await PARTS.dress(page, look);
    await page.evaluate(() => document.querySelector('.disc-page[data-up]')?.scrollTo(0, 0));
    await sleep(400);
    await look(page, 'own-dressed');
    ok('nothing sideways on one’s own page', (await sideways(page)) <= 0);
    await page.reload({ waitUntil: 'domcontentloaded' });
    await page.waitForSelector('[data-door-person="me"]', { timeout: 90000 });
    ok('what was changed is still there after loading again', (await page.locator('[data-door-person="me"] textarea').nth(1).inputValue()) === 'here for the trams');
    await page.locator('[data-door-change="keep"]').last().click();
    await sleep(500);
    await look(page, 'keep');
    ok('the sheet is a thumb high throughout', (await small(page, '.door-sheet')).length === 0, (await small(page, '.door-sheet')).join(', '));
    await page.goBack();
    ok('the phone’s back shuts the sheet and nothing else', (await until(async () => (await page.locator('.door-sheet').count()) === 0, 3000)) === true && page.url().includes('/m/disc/you'), page.url());
    await go('/m/disc/profile/sol');
    await page.waitForSelector('[data-door-person="sol"]');
    await sleep(1600);
    await look(page, 'somebody');
    await go('/m/disc/profile/nova');
    await page.waitForSelector('[data-door-person="nova"]');
    await sleep(1600);
    await look(page, 'somebody-picture');
    const at = await page.evaluate(() => { const on = document.querySelector('.disc-page[data-up]'); on.scrollTo(0, 500); return Math.round(on.scrollTop); });
    await sleep(400);
    await page.locator('[data-door-person="nova"] .door-said a').first().evaluate((link) => link.click());
    await until(async () => page.url().includes('/profile/sol'), 4000);
    await sleep(900);
    await page.goBack();
    await until(async () => page.url().includes('/profile/nova'), 4000);
    await sleep(1500);
    const back = await page.evaluate(() => Math.round(document.querySelector('.disc-page[data-up]').scrollTop));
    ok('from a name to the person and back to the same spot', Math.abs(back - at) < 4, `${at} then ${back}`);
  },

  /** A picture, a line, a song: each way of the two sketches. */
  async dress(page, shot, wait = 350) {
    if (TRY === 'a') {
      await page.click('[data-door-change="face"]');
      await sleep(wait * 2);
      await page.click('[data-door-dye="brilliant-pink"]');
      await sleep(wait * 2);
      await shot(page, 'face');
      await givePicture(page);
      await sleep(wait * 3);
      await page.click('[data-door-shut]');
      await sleep(wait);
    } else {
      await page.locator('[data-own] [data-door-strip] button').nth(1).click();
      await sleep(wait * 3);
      await shot(page, 'colour');
      await givePicture(page);
      await sleep(wait * 3);
    }
    const words = page.locator('[data-door-words="Your words"]');
    await words.click();
    await words.pressSequentially('here for the trams', { delay: wait / 7 });
    await words.press('Enter');
    await sleep(wait);
    if (TRY === 'a') {
      await page.click('[data-door-change="song"]');
      await sleep(wait * 2);
      await page.click('[data-door-song="2"]');
      await sleep(wait * 2);
      await shot(page, 'song');
      await page.click('[data-door-shut]');
    } else {
      await page.locator('[data-own] [data-door-wear="song"]').click();
      await sleep(wait * 2);
      await page.locator('[data-own] [data-door-strip] button').nth(3).click();
      await sleep(wait * 3);
      await shot(page, 'song');
    }
    await sleep(wait * 2);
  },

  async desk(browser) {
    const { page, go } = await desk(browser);
    await go(`/forum?try=${TRY}`);
    await door(page);
    await sleep(2500);
    await look(page, 'door');
    await page.keyboard.type('mara', { delay: 40 });
    await sleep(600);
    ok('the cursor is in the name from the start', (await page.inputValue('[data-door-name]')) === 'mara');
    await look(page, 'named');
    await page.keyboard.press('Enter');
    ok('Enter, and they are in', await inside(page));
    await sleep(900);
    await look(page, 'in');
    await page.click('[data-door-me]');
    await page.waitForSelector('[data-door-person="me"]', { timeout: 60000 });
    await sleep(1500);
    await look(page, 'own');
    await PARTS.dress(page, look);
    await page.evaluate(() => document.querySelector('.door-desk-page')?.scrollTo(0, 0));
    await sleep(400);
    await look(page, 'own-dressed');
    await go('/profile/sol');
    await page.waitForSelector('[data-door-person="sol"]', { timeout: 60000 });
    await sleep(1200);
    await look(page, 'somebody');
    ok('nothing sideways', (await page.evaluate(() => document.scrollingElement.scrollWidth - window.innerWidth)) <= 0);
  },

  async film(browser) {
    const { page, cdp, go } = await phone(browser, { signedIn: false, dpr: 1 });
    await go(`/m/disc?try=${TRY}`);
    await door(page);
    await filmed(browser, page, cdp, { maxWidth: 585, maxHeight: 1266 }, async () => {
      await sleep(2200);
      await page.tap('[data-door-name]');
      await sleep(500);
      await page.locator('[data-door-name]').pressSequentially('mara', { delay: 170 });
      await sleep(900);
      await page.tap('[data-door-go]');
      await inside(page);
      await sleep(1700);
      await page.tap('[data-door-me]');
      await page.waitForSelector('[data-door-person="me"]');
      await sleep(1700);
      await PARTS.dress(page, async () => {}, 480);
      await page.evaluate(() => document.querySelector('.disc-page[data-up]')?.scrollTo({ top: 0, behavior: 'smooth' }));
      await sleep(1600);
    });
  },

  async deskfilm(browser) {
    const { page, cdp, go } = await desk(browser);
    await go(`/forum?try=${TRY}`);
    await door(page);
    await filmed(browser, page, cdp, { maxWidth: 1440, maxHeight: 900 }, async () => {
      await sleep(2200);
      await page.keyboard.type('mara', { delay: 170 });
      await sleep(900);
      await page.keyboard.press('Enter');
      await inside(page);
      await sleep(1700);
      await page.click('[data-door-me]');
      await page.waitForSelector('[data-door-person="me"]', { timeout: 60000 });
      await sleep(1700);
      await PARTS.dress(page, async () => {}, 480);
      await sleep(1500);
    });
  },

  async ways(browser) {
    const { page, go } = await phone(browser, { signedIn: false });
    await go('/m/disc');
    await sleep(1500);
    ok('without the word in the address nobody meets a door', (await page.locator('.door-root, .door').count()) === 0);
    for (const sibling of ['forum', 'media']) {
      await go(`/m/disc/${sibling}?try=${TRY}`);
      await sleep(1200);
      ok(`${sibling}’s own sketches are left alone`, (await page.locator('.door-root').count()) === 0);
    }
    await go(`/m/disc/comic?try=${TRY}`);
    await page.waitForSelector('[data-door-folded]', { timeout: 60000 });
    await sleep(1200);
    ok('a page somebody was sent can be read', !(await standing(page)));
    await look(page, 'sent');
    await page.click('[data-disc-home]');
    ok('going on from it meets the door', await until(() => standing(page), 5000));
    await go('/m/disc/stream');
    await sleep(1500);
    ok('the rooms stay open', !(await standing(page)) && (await page.locator('[data-door-folded]').count()) === 0);
    await go('/m/disc');
    await door(page);
    ok('what lies behind the door cannot be reached by the keyboard', await page.evaluate(() => document.querySelector('[data-disc]')?.closest('[inert]') !== null));
    await page.fill('[data-door-name]', 'Sol ');
    await page.click('[data-door-thats-me]');
    await sleep(600);
    await look(page, 'back');
    await page.click('[data-door-google]');
    ok('somebody who was here before is themselves again', (await inside(page)) === true && (await page.locator('[data-door-me]').textContent()).includes('SOL'));
  },
};

async function filmed(browser, page, cdp, size, act) {
  const frames = [];
  await page.evaluate(() => {
    const dot = document.createElement('div');
    dot.popover = 'manual';
    dot.style.cssText = 'position:fixed;inset:auto;left:0;top:0;width:46px;height:46px;margin:-23px;border-radius:50%;background:rgba(255,255,255,.55);border:3px solid #000;pointer-events:none;opacity:0;padding:0';
    document.documentElement.appendChild(dot);
    dot.showPopover();
    addEventListener('pointerdown', (event) => { dot.style.opacity = '1'; dot.style.transform = `translate(${event.clientX}px,${event.clientY}px)`; setTimeout(() => { dot.style.opacity = '0'; }, 380); }, { capture: true, passive: true });
  });
  cdp.on('Page.screencastFrame', (shot) => {
    frames.push({ at: shot.metadata.timestamp, data: shot.data });
    cdp.send('Page.screencastFrameAck', { sessionId: shot.sessionId }).catch(() => {});
  });
  await cdp.send('Page.startScreencast', { format: 'jpeg', quality: 88, everyNthFrame: 1, ...size });
  await act();
  await cdp.send('Page.stopScreencast');
  await sleep(300);
  const seconds = frames.at(-1).at - frames[0].at;
  const made = await filmOf(browser, frames);
  const file = join(SHOTS, `film-${TRY}-${PART === 'film' ? 'phone' : 'desktop'}-${SCHEME}.${made.type.includes('mp4') ? 'mp4' : 'webm'}`);
  writeFileSync(file, Buffer.from(made.data, 'base64'));
  ok('the film is there, under 30 seconds', seconds < 30 && frames.length > 60, `${seconds.toFixed(1)} s, ${frames.length} pictures`);
}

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
  if (PARTS[PART] === undefined || PART === 'dress') {
    console.error(`drive-door: no part ${PART}`);
    process.exit(2);
  }
  const browser = await chromium.launch({ executablePath: findChrome(), headless: true, args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  try {
    await PARTS[PART](browser);
  } catch (error) {
    ok('the run came to its end', false, String(error.stack ?? error.message).split('\n').slice(0, 5).join(' '));
    for (const context of browser.contexts()) for (const page of context.pages()) await look(page, 'where-it-stopped').catch(() => {});
  }
  ok('no page errors', errors.length === 0, `${errors.length}`);
  await browser.close();
  console.log(`${results.filter(Boolean).length} of ${results.length}`);
  process.exit(results.every(Boolean) ? 0 : 1);
})();
